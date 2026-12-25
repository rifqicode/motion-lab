/** Sample-level work on mono audio: WAV files, quality checks, timing, and a peak limiter. */
export type Span = {from: number; to: number};
export type Analysis = {
  rate: number;
  length: number;
  peak: number;
  /** The part to keep, with KEEP_SEC of silence at both ends. */
  from: number;
  to: number;
  /** Silences inside the kept part, relative to from. */
  pauses: Span[];
  longestSilence: number;
  /** RMS of the frames that are not silent, the measure used to equalize sentences. */
  level: number;
};

const FRAME_SEC = 0.02;
const SILENT_RATIO = 0.02;
const KEEP_SEC = 0.06;
// Shorter silences are mostly the closures of consonants, not pauses.
const PAUSE_SEC = 0.15;
const MIN_PEAK = 0.01;
// Good sentences had at most 0.38s of inner silence.
export const MAX_SILENCE_SEC = 1;
// Good sentences ran at 14.5 to 21.3 characters per second.
const MAX_CHARS_PER_SEC = 30;
const MIN_CHARS_PER_SEC = 8;
const SLOW_ALLOWANCE_SEC = 1.5;

export const analyze = (samples: Float32Array, rate: number): Analysis => {
  const size = Math.max(1, Math.round(rate * FRAME_SEC));
  const rms: number[] = [];
  let peak = 0;
  for (let start = 0; start < samples.length; start += size) {
    const end = Math.min(samples.length, start + size);
    let sum = 0;
    for (let i = start; i < end; i++) {
      sum += samples[i] * samples[i];
      peak = Math.max(peak, Math.abs(samples[i]));
    }
    rms.push(Math.sqrt(sum / (end - start)));
  }
  const threshold = rms.reduce((max, value) => Math.max(max, value), 0) * SILENT_RATIO;
  const loud = rms.flatMap((value, i) => (value > 0 && value >= threshold ? [i] : []));
  const result = {rate, length: samples.length, peak, from: 0, to: 0, pauses: [] as Span[], longestSilence: 0, level: 0};
  if (!loud.length) return result;

  const keep = Math.round(rate * KEEP_SEC);
  result.from = Math.max(0, loud[0] * size - keep);
  result.to = Math.min(samples.length, (loud.at(-1)! + 1) * size + keep);
  for (let i = 1; i < loud.length; i++) {
    const from = (loud[i - 1] + 1) * size;
    const to = loud[i] * size;
    result.longestSilence = Math.max(result.longestSilence, (to - from) / rate);
    if (to - from >= PAUSE_SEC * rate) result.pauses.push({from: from - result.from, to: to - result.from});
  }
  result.level = Math.sqrt(loud.reduce((sum, i) => sum + rms[i] * rms[i], 0) / loud.length);
  return result;
};

/** Why a sentence with this many characters cannot be used, if it cannot. */
export const problemOf = ({rate, length, peak, from, to, longestSilence}: Analysis, chars: number) => {
  if (!length) return 'the audio is empty';
  if (peak < MIN_PEAK || to <= from) return 'the audio is silent';
  if (longestSilence > MAX_SILENCE_SEC) return `the audio has a ${longestSilence.toFixed(1)}s pause in the middle`;
  const sec = (to - from) / rate;
  if (sec < chars / MAX_CHARS_PER_SEC) return `the audio is too short for its text (${sec.toFixed(1)}s for ${chars} characters)`;
  if (sec > chars / MIN_CHARS_PER_SEC + SLOW_ALLOWANCE_SEC) return `the audio is too long for its text (${sec.toFixed(1)}s for ${chars} characters)`;
  return undefined;
};

const BEFORE_SEC = 0.3;
const BETWEEN_SEC = 0.5;
const AFTER_SEC = 0.4;
const END_SEC = 1.8;

/** Places sentences, given their lengths in samples per scene, on one timeline in samples. */
export const layout = (lengths: number[][], rate: number) => {
  let at = 0;
  const scenes = lengths.map((sentences, s) => {
    const start = at;
    at += Math.round(BEFORE_SEC * rate);
    const placed = sentences.map((length, i) => {
      if (i) at += Math.round(BETWEEN_SEC * rate);
      const sentence = {start: at, end: at + length};
      at += length;
      return sentence;
    });
    at += Math.round((s === lengths.length - 1 ? END_SEC : AFTER_SEC) * rate);
    return {start, end: at, sentences: placed};
  });
  return {total: at, scenes};
};

/** 16-bit mono PCM. */
export const writeWav = (samples: Float32Array, rate: number) => {
  const file = Buffer.alloc(44 + samples.length * 2);
  file.write('RIFF', 0);
  file.writeUInt32LE(36 + samples.length * 2, 4);
  file.write('WAVEfmt ', 8);
  file.writeUInt32LE(16, 16);
  file.writeUInt16LE(1, 20);
  file.writeUInt16LE(1, 22);
  file.writeUInt32LE(rate, 24);
  file.writeUInt32LE(rate * 2, 28);
  file.writeUInt16LE(2, 32);
  file.writeUInt16LE(16, 34);
  file.write('data', 36);
  file.writeUInt32LE(samples.length * 2, 40);
  samples.forEach((sample, i) => file.writeInt16LE(Math.max(-32768, Math.min(32767, Math.round(sample * 32768))), 44 + i * 2));
  return file;
};

/** Reads 16-bit PCM and throws on anything else, including a cut off file. Returns the first channel. */
export const readWav = (file: Buffer) => {
  const bad = () => new Error('not a complete 16-bit PCM WAV file');
  if (file.length < 12 || file.toString('ascii', 0, 4) !== 'RIFF' || file.toString('ascii', 8, 12) !== 'WAVE') throw bad();
  let channels = 0;
  let rate = 0;
  for (let at = 12; at + 8 <= file.length; ) {
    const id = file.toString('ascii', at, at + 4);
    const size = file.readUInt32LE(at + 4);
    if (at + 8 + size > file.length) throw bad();
    if (id === 'fmt ') {
      if (file.readUInt16LE(at + 22) !== 16) throw bad();
      channels = file.readUInt16LE(at + 10);
      rate = file.readUInt32LE(at + 12);
    } else if (id === 'data') {
      if (!channels || !rate) throw bad();
      const samples = new Float32Array(Math.floor(size / (2 * channels)));
      for (let i = 0; i < samples.length; i++) samples[i] = file.readInt16LE(at + 8 + i * 2 * channels) / 32768;
      return {rate, channels, samples};
    }
    at += 8 + size + (size % 2);
  }
  throw bad();
};

/** Keeps every sample under ceiling by lowering the gain smoothly around peaks. Never shifts or resizes the audio. */
export const limit = (samples: Float32Array, ceiling: number, radius: number) => {
  const wanted = Float32Array.from(samples, (value) => Math.min(1, ceiling / Math.abs(value)));
  // Lowest gain wanted within radius, then averaged over the same radius, so it still never exceeds what a sample wants.
  const low = new Float32Array(samples.length);
  const queue = new Int32Array(samples.length);
  let head = 0;
  let tail = 0;
  for (let i = 0, next = 0; i < samples.length; i++) {
    for (; next < samples.length && next <= i + radius; next++) {
      while (tail > head && wanted[queue[tail - 1]] >= wanted[next]) tail--;
      queue[tail++] = next;
    }
    while (queue[head] < i - radius) head++;
    low[i] = wanted[queue[head]];
  }
  const out = new Float32Array(samples.length);
  let sum = 0;
  let count = 0;
  for (let i = 0, next = 0; i < samples.length; i++) {
    for (; next < samples.length && next <= i + radius; next++, count++) sum += low[next];
    if (i - radius - 1 >= 0) {
      sum -= low[i - radius - 1];
      count--;
    }
    out[i] = samples[i] * Math.min(wanted[i], sum / count);
  }
  return out;
};
