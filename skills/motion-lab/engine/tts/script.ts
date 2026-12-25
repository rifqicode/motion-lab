/** The sentences of a video folder, and whether its voice.json still belongs to them. */
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';

export const VOICE_VERSION = 1;
/** The voice name of the user's own recording, which has no tts.md. */
export const RECORDING = 'recording';

/** All times are in seconds from the start of voice.wav. */
export type VoiceSentence = {id: string; text: string; start: number; end: number; pauses: {start: number; end: number}[]};
export type VoiceScene = {scene: number; start: number; end: number; sentences: VoiceSentence[]};
export type VoiceData = {
  version: typeof VOICE_VERSION;
  voice: string;
  durationSec: number;
  /** Of the narration in script.md and the text in tts.md. */
  fingerprint: string;
  /** Of the voice.wav these times describe. */
  audioSha256: string;
  scenes: VoiceScene[];
};

export type Sentence = {id: string; scene: number; narration: string; spoken: string};

export const sha256 = (data: string | Buffer) => createHash('sha256').update(data).digest('hex');

const linesOf = (text: string) => text.replace(/^\uFEFF/, '').split(/\r?\n/);

const narrationOf = (script: string) => {
  const sentences: {id: string; scene: number; narration: string}[] = [];
  let inScript = false;
  let scene = 0;
  let row = 0;
  for (const line of linesOf(script)) {
    if (/^## /.test(line)) {
      inScript = /^## Script\s*$/.test(line);
      continue;
    }
    if (!inScript) continue;
    if (/^### Perlu dicek/.test(line)) break;
    const heading = line.match(/^### Scene (\d+)\b/);
    if (heading) {
      if (Number(heading[1]) !== scene + 1) throw new Error(`script.md: expected Scene ${scene + 1}, found Scene ${heading[1]}.`);
      scene++;
      row = 0;
      continue;
    }
    const cells = line.trim().split(/(?<!\\)\|/).map((cell) => cell.trim().replaceAll('\\|', '|'));
    if (!scene || cells.length < 4 || !/^\d+$/.test(cells[1])) continue;
    const id = `${String(scene).padStart(2, '0')}-${cells[1]}`;
    if (Number(cells[1]) !== row + 1) throw new Error(`script.md: sentence ${id} is duplicated or out of order.`);
    row++;
    if (!cells[2]) throw new Error(`script.md: sentence ${id} has no narration.`);
    sentences.push({id, scene, narration: cells[2]});
  }
  if (!sentences.length) throw new Error('script.md has no sentences under "## Script".');
  const silent = Array.from({length: scene}, (_, i) => i + 1).find((n) => !sentences.some((s) => s.scene === n));
  if (silent) throw new Error(`script.md: Scene ${silent} has no sentences.`);
  return sentences;
};

/** Pairs each narration sentence of script.md with its line in tts.md; both must have the same ids in the same order. */
export const matchSentences = (script: string, tts: string): Sentence[] => {
  const sentences = narrationOf(script);
  const lines = linesOf(tts)
    .filter((line) => line.trim() && !line.startsWith('#'))
    .map((line) => {
      const match = line.match(/^\s*(\d{2}-\d+)\s*\|(.*)$/);
      if (!match) throw new Error(`tts.md: this line is not "01-1 | text": ${line}`);
      const spoken = match[2].trim();
      if (!spoken) throw new Error(`tts.md: sentence ${match[1]} has no text.`);
      return {id: match[1], spoken};
    });
  const found = lines.map(({id}) => id);
  const expected = sentences.map(({id}) => id);
  const refuse = (problem: string, ids: string[]) => {
    if (ids.length) throw new Error(`tts.md does not match script.md, ${problem}: ${ids.join(', ')}`);
  };
  refuse('duplicate', found.filter((id, i) => found.indexOf(id) !== i));
  refuse('missing', expected.filter((id) => !found.includes(id)));
  refuse('extra', found.filter((id) => !expected.includes(id)));
  const wrong = found.findIndex((id, i) => id !== expected[i]);
  if (wrong >= 0) throw new Error(`tts.md is out of order: found ${found[wrong]} where ${expected[wrong]} belongs.`);
  return sentences.map((sentence, i) => ({...sentence, spoken: lines[i].spoken}));
};

export const fingerprintOf = (sentences: Sentence[]) =>
  sha256(JSON.stringify(sentences.map(({id, narration, spoken}) => [id, narration, spoken])));

export const recordingFingerprint = (script: string) =>
  sha256(JSON.stringify(narrationOf(script).map(({id, narration}) => [id, narration])));

const read = (folder: string, name: string) => {
  try {
    return readFileSync(join(folder, name), 'utf8');
  } catch (error) {
    throw new Error(`Cannot read ${join(folder, name)} (${(error as NodeJS.ErrnoException).code}).`);
  }
};

export const readSentences = (folder: string) => matchSentences(read(folder, 'script.md'), read(folder, 'tts.md'));

export type VoiceStatus = {current: true; data: VoiceData} | {current: false; reason: string};

/** Whether voice.json still describes script.md, tts.md, and voice.wav in folder. */
export const voiceStatus = (folder: string): VoiceStatus => {
  const stale = (reason: string): VoiceStatus => ({current: false, reason});
  let data: VoiceData;
  try {
    data = JSON.parse(readFileSync(join(folder, 'voice.json'), 'utf8'));
  } catch (error) {
    return stale(`voice.json is missing or unreadable (${(error as Error).message})`);
  }
  if (data?.version !== VOICE_VERSION) return stale(`voice.json has another format version than ${VOICE_VERSION}`);
  try {
    const recording = data.voice === RECORDING;
    const fingerprint = recording ? recordingFingerprint(read(folder, 'script.md')) : fingerprintOf(readSentences(folder));
    if (fingerprint !== data.fingerprint) return stale(`${recording ? 'script.md' : 'script.md or tts.md'} changed after the voice was made`);
  } catch (error) {
    return stale((error as Error).message);
  }
  let audio: Buffer;
  try {
    audio = readFileSync(join(folder, 'voice.wav'));
  } catch {
    return stale('voice.wav is missing');
  }
  if (sha256(audio) !== data.audioSha256) return stale('voice.wav does not belong to voice.json');
  return {current: true, data};
};
