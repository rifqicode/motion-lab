/** Turns the tts.md of a video folder into voice/NN-N.wav, voice.wav, and voice.json. */
import {spawn} from 'node:child_process';
import {accessSync, constants, existsSync, linkSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync} from 'node:fs';
import {availableParallelism, homedir} from 'node:os';
import {join} from 'node:path';
import {analyze, layout, limit, problemOf, readWav, writeWav} from './audio.ts';
import {acquireLock} from './lock.ts';
import {fingerprintOf, readSentences, sha256, VOICE_VERSION, type Sentence, type VoiceData, type VoiceScene, RECORDING} from './script.ts';
import {MODEL_FILES, readConfig} from './setup.ts';
import {readReferenceVoice, speakWithVoxcpm, stopLeftoverSession, voxcpmKey, type ColabTimeouts} from './voxcpm.ts';

const SYNTH = join(import.meta.dirname, 'synth.py');
const THREADS = 4;
const MAX_WORKERS = 3;
const IDLE_TIMEOUT_MS = 5 * 60_000;
const LANG = 'na';
// Everything that changes how a sentence sounds; part of its cache key.
const SETTINGS = {total_steps: 8, speed: 1.05, max_chunk_length: 300, silence_duration: 0.3};
const OUTPUT_RATE = 48000;
const TARGET_LUFS = -16;
const TARGET_PEAK_DB = -1.5;
// Only the starting point for equalizing; the joined audio is normalized afterwards.
const SENTENCE_LEVEL = 0.1;
export const ENGINES = ['supertonic', 'voxcpm'] as const;
type Engine = (typeof ENGINES)[number];
const DEFAULT_VOICES: Record<Engine, string> = {supertonic: 'M1', voxcpm: 'soft'};
/** Marks a VoxCPM voice in voice.json. */
const VOXCPM_PREFIX = 'voxcpm:';

type VoiceOptions = {
  folder: string;
  /** Defaults to the engine the folder already uses, then to Supertonic. */
  engine?: Engine;
  /** Defaults to the voice the folder already has for that engine, then to M1 or soft. */
  voice?: string;
  /** For the `colab` CLI. */
  env?: NodeJS.ProcessEnv;
  colabTimeouts?: Partial<ColabTimeouts>;
  home?: string;
  /** Receives progress and the output of Python. */
  log?: (text: string) => void;
  /** Runs between replacing voice.wav and voice.json, so tests can interrupt exactly there. */
  beforeJsonReplace?: () => void;
};
export type VoiceResult = {
  folder: string;
  voice: string;
  durationSec: number;
  generated: string[];
  reused: string[];
  scenes: VoiceScene[];
};
type SentenceFailure = {id: string; error: string};

export class VoiceError extends Error {
  sentences: SentenceFailure[];
  constructor(sentences: SentenceFailure[]) {
    super(
      `${sentences.length} sentence(s) failed; voice.wav and voice.json were not changed. Sentences that succeeded are kept.\n${sentences
        .map(({id, error}) => `- ${id}: ${error}`)
        .join('\n')}`,
    );
    this.sentences = sentences;
  }
}

/** What this command made in a folder: sha256 per relative path, and the audio belonging to each cache key. */
type Manifest = {owned: Record<string, string[]>; keys: Record<string, string>};
const MANIFEST = 'voice/cache.json';

const installation = (home: string, voice: string) => {
  const config = join(home, '.motion-lab/config.json');
  const setup = 'Run `npm run tts:setup -- <folder>` first.';
  const dir = (readConfig(config).tts as {dir?: unknown} | undefined)?.dir;
  if (typeof dir !== 'string') throw new Error(`TTS is not set up: ${config} has no tts.dir. ${setup}`);
  const python = join(dir, 'venv/bin/python');
  try {
    accessSync(python, constants.X_OK);
  } catch {
    throw new Error(`TTS is not set up: ${python} is missing. ${setup}`);
  }
  const missing = MODEL_FILES.filter((file) => !existsSync(join(dir, 'model', file)));
  if (missing.length) throw new Error(`TTS model files are missing in ${join(dir, 'model')}: ${missing.join(', ')}. ${setup}`);
  const voices = readdirSync(join(dir, 'model/voice_styles'))
    .filter((file) => file.endsWith('.json'))
    .map((file) => file.slice(0, -5))
    .sort();
  if (voice === RECORDING) throw new Error(`"${RECORDING}" is not a TTS voice; it marks a voice.json made for your own recording.`);
  if (!voices.includes(voice)) throw new Error(`Unknown voice "${voice}". Available: ${voices.join(', ')}`);
  return {dir, python};
};

/** The engine and voice the folder has now, so running again does not change them unnoticed. */
const currentVoice = (folder: string): {engine: Engine; voice: string} | undefined => {
  try {
    const {voice} = JSON.parse(readFileSync(join(folder, 'voice.json'), 'utf8'));
    if (typeof voice !== 'string' || voice === RECORDING) return undefined;
    return voice.startsWith(VOXCPM_PREFIX) ? {engine: 'voxcpm', voice: voice.slice(VOXCPM_PREFIX.length)} : {engine: 'supertonic', voice};
  } catch {
    return undefined;
  }
};

const readManifest = (folder: string): Manifest | undefined => {
  try {
    const manifest = JSON.parse(readFileSync(join(folder, MANIFEST), 'utf8'));
    return manifest?.owned && manifest.keys ? manifest : undefined;
  } catch {
    return undefined;
  }
};

const isWav = (file: Buffer) => {
  try {
    readWav(file);
    return true;
  } catch {
    return false;
  }
};

/** Throws before anything is changed if a file this command would write was made by someone else. */
const refuseForeign = (folder: string, ids: string[], manifest: Manifest | undefined) => {
  const refuse = (path: string) => {
    throw new Error(`${join(folder, path)} was not made by \`voice\` (or was changed since). Nothing was changed; move or delete it, then run this again.`);
  };
  if (!manifest && existsSync(join(folder, 'voice')) && readdirSync(join(folder, 'voice')).length) refuse('voice');
  for (const path of ['voice.wav', 'voice.json', ...ids.map((id) => `voice/${id}.wav`)]) {
    if (!existsSync(join(folder, path))) continue;
    const content = readFileSync(join(folder, path));
    const owned = manifest?.owned[path];
    if (owned?.includes(sha256(content))) continue;
    // A sentence file of ours that no longer parses is damaged, not someone's recording.
    if (owned && path.startsWith('voice/') && !isWav(content)) continue;
    refuse(path);
  }
};

const workspace = (folder: string, manifest: Manifest) => {
  const temp = mkdtempSync(join(folder, '.voice-tmp-'));
  const write = (path: string, content: string | Buffer) => {
    const file = join(temp, 'write');
    writeFileSync(file, content);
    renameSync(file, join(folder, path));
  };
  const save = () => write(MANIFEST, `${JSON.stringify(manifest, null, 2)}\n`);
  /** Records ownership before the file exists, so an interruption never leaves a file that looks foreign. */
  const claim = (path: string, hash: string) => {
    manifest.owned[path] = [...new Set([...(manifest.owned[path] ?? []), hash])];
    save();
  };
  const publish = (id: string, key: string, content: Buffer) => {
    const hash = sha256(content);
    manifest.keys[key] = hash;
    claim(`voice/${id}.wav`, hash);
    write(`voice/${id}.wav`, content);
  };
  return {temp, write, save, claim, publish};
};

type Item = {id: string; text: string; out: string};

/** One Python process; onResult is called for each sentence it finishes. Resolves to why it ended early, if it did. */
const runPython = (python: string, dir: string, jobFile: string, onResult: (result: {id: string; error?: string}) => void, log: (text: string) => void) =>
  new Promise<string | undefined>((done) => {
    const env = {...process.env, HF_HOME: join(dir, 'hf'), PYTHONPATH: undefined, PYTHONHOME: undefined};
    const child = spawn(python, ['-I', '-B', SYNTH, join(dir, 'model'), jobFile], {env, stdio: ['ignore', 'pipe', 'pipe']});
    let pending = '';
    let tail = '';
    let timedOut = false;
    let timer: NodeJS.Timeout;
    const alive = () => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        timedOut = true;
        child.kill('SIGKILL');
      }, IDLE_TIMEOUT_MS);
    };
    alive();
    child.stdout.setEncoding('utf8');
    child.stdout.on('data', (data: string) => {
      const lines = (pending + data).split('\n');
      pending = lines.pop()!;
      for (const line of lines) {
        if (!line.startsWith('@@voice ')) log(`${line}\n`);
        else {
          alive();
          try {
            onResult(JSON.parse(line.slice(8)));
          } catch (error) {
            tail = (error as Error).message;
            child.kill('SIGKILL');
          }
        }
      }
    });
    child.stderr.on('data', (data) => {
      log(data.toString());
      tail = (tail + data).slice(-1000);
    });
    child.on('error', (error) => done(error.message));
    child.on('close', (status) => {
      clearTimeout(timer);
      if (timedOut) done(`Python gave no result for ${IDLE_TIMEOUT_MS / 60_000} minutes`);
      else done(status === 0 ? undefined : `Python stopped: ${tail.trim() || `exit ${status}`}`);
    });
  });

const ffmpeg = (args: string[], input: Float32Array, rate: number) =>
  new Promise<{stdout: Buffer; stderr: string}>((done, fail) => {
    const child = spawn('ffmpeg', ['-hide_banner', '-nostats', '-f', 'f32le', '-ar', String(rate), '-ac', '1', '-i', 'pipe:0', ...args]);
    const out: Buffer[] = [];
    let stderr = '';
    child.stdout.on('data', (data) => out.push(data));
    child.stderr.on('data', (data) => (stderr += data));
    child.on('error', (error) => fail(new Error(`Cannot run ffmpeg: ${error.message}`)));
    child.stdin.on('error', () => {});
    child.on('close', (status) =>
      status === 0 ? done({stdout: Buffer.concat(out), stderr}) : fail(new Error(`ffmpeg failed:\n${stderr.slice(-1000)}`)),
    );
    child.stdin.end(Buffer.from(input.buffer, input.byteOffset, input.byteLength));
  });

const loudness = async (samples: Float32Array) => {
  const {stderr} = await ffmpeg(['-af', 'ebur128=peak=true:framelog=verbose', '-f', 'null', '-'], samples, OUTPUT_RATE);
  const summary = stderr.slice(stderr.lastIndexOf('Summary:'));
  const lufs = Number(summary.match(/I:\s+(-?[\d.]+) LUFS/)?.[1]);
  const peak = Number(summary.match(/Peak:\s+(-?[\d.]+) dBFS/)?.[1]);
  if (!Number.isFinite(lufs) || !Number.isFinite(peak)) throw new Error('ffmpeg did not report the loudness.');
  return {lufs, peak};
};

const gain = (db: number) => 10 ** (db / 20);

/** Brings samples to TARGET_LUFS with a true peak of at most TARGET_PEAK_DB, without changing their number. */
const normalize = async (samples: Float32Array) => {
  let db = TARGET_LUFS - (await loudness(samples)).lufs;
  let ceilingDb = TARGET_PEAK_DB - 0.3;
  for (let attempt = 0; ; attempt++) {
    const out = limit(samples.map((value) => value * gain(db)), gain(ceilingDb), Math.round(OUTPUT_RATE * 0.0025));
    const {lufs, peak} = await loudness(out);
    const loudEnough = Math.abs(lufs - TARGET_LUFS) <= 0.2;
    if (loudEnough && peak <= TARGET_PEAK_DB) return out;
    // The peak is a promise; the loudness is only a target.
    if (attempt >= 5) return peak <= TARGET_PEAK_DB ? out : out.map((value) => value * gain(TARGET_PEAK_DB - 0.1 - peak));
    if (!loudEnough) db += TARGET_LUFS - lufs;
    if (peak > TARGET_PEAK_DB) ceilingDb -= peak - TARGET_PEAK_DB + 0.1;
  }
};

const seconds = (samples: number, rate: number) => Math.round((samples / rate) * 1000) / 1000;

/** Joins the sentence files into the audio of voice.wav and the timing that describes it. */
const assemble = async (folder: string, sentences: Sentence[]) => {
  const clips = sentences.map((sentence) => {
    const {samples, rate} = readWav(readFileSync(join(folder, `voice/${sentence.id}.wav`)));
    const found = analyze(samples, rate);
    const factor = SENTENCE_LEVEL / found.level;
    return {...sentence, rate, pauses: found.pauses, audio: samples.slice(found.from, found.to).map((value) => value * factor)};
  });
  const {rate} = clips[0];
  if (clips.some((clip) => clip.rate !== rate)) throw new Error('The sentence files have different sample rates. Delete voice/ and run this again.');
  const sceneNumbers = [...new Set(clips.map(({scene}) => scene))];
  const byScene = sceneNumbers.map((number) => clips.filter(({scene}) => scene === number));
  const timeline = layout(byScene.map((scene) => scene.map(({audio}) => audio.length)), rate);

  const joined = new Float32Array(timeline.total);
  const scenes: VoiceScene[] = byScene.map((scene, s) => ({
    scene: sceneNumbers[s],
    start: seconds(timeline.scenes[s].start, rate),
    end: seconds(timeline.scenes[s].end, rate),
    sentences: scene.map(({id, narration, audio, pauses}, i) => {
      const {start, end} = timeline.scenes[s].sentences[i];
      joined.set(audio, start);
      return {
        id,
        text: narration,
        start: seconds(start, rate),
        end: seconds(end, rate),
        pauses: pauses.map(({from, to}) => ({start: seconds(start + from, rate), end: seconds(start + to, rate)})),
      };
    }),
  }));

  const {stdout} = await ffmpeg(['-ar', String(OUTPUT_RATE), '-f', 'f32le', 'pipe:1'], joined, rate);
  // The resampler may round by a few samples; the timing decides the length.
  const resampled = new Float32Array(Math.round((timeline.total * OUTPUT_RATE) / rate));
  resampled.set(new Float32Array(stdout.buffer, stdout.byteOffset, stdout.byteLength / 4).subarray(0, resampled.length));
  return {wav: writeWav(await normalize(resampled), OUTPUT_RATE), durationSec: seconds(timeline.total, rate), scenes};
};

export const generateVoice = async (options: VoiceOptions): Promise<VoiceResult> => {
  const {folder, home = homedir(), env = process.env, log = (text) => void process.stderr.write(text)} = options;
  const current = currentVoice(folder);
  const engine = options.engine ?? current?.engine ?? 'supertonic';
  const name = options.voice ?? (current?.engine === engine ? current.voice : DEFAULT_VOICES[engine]);
  const voice = engine === 'voxcpm' ? `${VOXCPM_PREFIX}${name}` : name;
  const sentences = readSentences(folder);
  const ids = sentences.map(({id}) => id);
  const reference = engine === 'voxcpm' ? readReferenceVoice(home, name) : undefined;
  const supertonic = reference ? undefined : installation(home, name);
  const release = acquireLock(join(folder, '.voice.lock'));
  try {
    for (const name of readdirSync(folder)) if (name.startsWith('.voice-tmp-')) rmSync(join(folder, name), {recursive: true, force: true});
    await stopLeftoverSession(folder, env, log, options.colabTimeouts);
    const previous = readManifest(folder);
    refuseForeign(folder, ids, previous);
    const manifest: Manifest = previous ?? {owned: {}, keys: {}};
    mkdirSync(join(folder, 'voice'), {recursive: true});
    const space = workspace(folder, manifest);
    try {
      space.save();
      const keyOf = ({spoken}: Sentence) =>
        reference ? voxcpmKey(reference, spoken) : sha256(JSON.stringify(['supertonic-3', voice, LANG, SETTINGS, spoken]));

      // Cached audio is found by content, so sentences that only moved are not made again.
      const onDisk = new Map<string, Buffer>();
      for (const name of readdirSync(join(folder, 'voice'))) {
        if (!name.endsWith('.wav')) continue;
        const content = readFileSync(join(folder, 'voice', name));
        onDisk.set(sha256(content), content);
      }
      const reused: string[] = [];
      const todo: Sentence[] = [];
      for (const sentence of sentences) {
        const content = onDisk.get(manifest.keys[keyOf(sentence)]);
        if (content && !problemOfFile(content, sentence.spoken)) {
          reused.push(sentence.id);
          space.publish(sentence.id, keyOf(sentence), content);
        } else todo.push(sentence);
      }

      const failures: SentenceFailure[] = [];
      /** Keeps a generated sentence file, or returns what is wrong with it. */
      const accept = (sentence: Sentence, file: string) => {
        try {
          const content = readFileSync(file);
          const problem = problemOfFile(content, sentence.spoken);
          if (problem) return problem;
          space.publish(sentence.id, keyOf(sentence), content);
          log(`${sentence.id} done\n`);
        } catch (cause) {
          return (cause as Error).message;
        }
      };
      log(`Generating ${todo.length} sentence(s), reusing ${reused.length}.\n`);
      if (reference && todo.length) {
        const byId = new Map(todo.map((sentence) => [sentence.id, sentence]));
        failures.push(
          ...(await speakWithVoxcpm({
            folder,
            temp: space.temp,
            voice: reference,
            items: todo.map(({id, spoken}) => ({id, text: spoken})),
            accept: (id, file) => accept(byId.get(id)!, file),
            env,
            log,
            timeouts: options.colabTimeouts,
          })),
        );
      }
      if (supertonic) {
        const {dir, python} = supertonic;
        const workers = Math.min(MAX_WORKERS, todo.length, Math.max(1, Math.floor(availableParallelism() / THREADS)));
        await Promise.all(
          Array.from({length: workers}, async (_, w) => {
            const mine = todo.filter((_, i) => i % workers === w);
            const items: Item[] = mine.map(({id, spoken}) => ({id, text: spoken, out: join(space.temp, `${id}.wav`)}));
            const jobFile = join(space.temp, `job-${w}.json`);
            writeFileSync(jobFile, JSON.stringify({voice, lang: LANG, threads: THREADS, settings: SETTINGS, items}));
            const left = new Map(mine.map((sentence) => [sentence.id, sentence]));
            const crash = await runPython(python, dir, jobFile, ({id, error}) => {
              const sentence = left.get(id);
              if (!sentence) return;
              left.delete(id);
              const problem = error ?? accept(sentence, join(space.temp, `${id}.wav`));
              if (problem) failures.push({id, error: problem});
            }, log);
            for (const id of left.keys()) failures.push({id, error: crash ?? 'Python returned no result'});
          }),
        );
      }
      if (failures.length) throw new VoiceError(failures.sort((a, b) => ids.indexOf(a.id) - ids.indexOf(b.id)));

      const {wav, durationSec, scenes} = await assemble(folder, sentences);
      const data: VoiceData = {version: VOICE_VERSION, voice, durationSec, fingerprint: fingerprintOf(sentences), audioSha256: sha256(wav), scenes};
      const json = Buffer.from(`${JSON.stringify(data, null, 2)}\n`);
      // Someone may have put a file there while Python was working.
      refuseForeign(folder, ids, manifest);
      space.claim('voice.wav', sha256(wav));
      space.claim('voice.json', sha256(json));
      replacePair(folder, space.temp, wav, json, options.beforeJsonReplace);

      // Only now forget the earlier versions, and remove sentence files that no longer exist in the script.
      for (const [path, hashes] of Object.entries(manifest.owned)) {
        const id = path.match(/^voice\/(.+)\.wav$/)?.[1];
        if (!id || ids.includes(id)) continue;
        const file = join(folder, path);
        if (existsSync(file) && hashes.includes(sha256(readFileSync(file)))) rmSync(file);
        delete manifest.owned[path];
      }
      // Sentences with the same text share a key, but each file can have its own audio.
      const hashes = sentences.map((s) => sha256(readFileSync(join(folder, `voice/${s.id}.wav`))));
      manifest.keys = Object.fromEntries(sentences.map((s, i) => [keyOf(s), hashes[i]]));
      manifest.owned = Object.fromEntries([
        ...sentences.map((s, i) => [`voice/${s.id}.wav`, [hashes[i]]]),
        ['voice.wav', [sha256(wav)]],
        ['voice.json', [sha256(json)]],
      ]);
      space.save();
      return {folder, voice, durationSec, generated: todo.map(({id}) => id), reused, scenes};
    } finally {
      rmSync(space.temp, {recursive: true, force: true});
    }
  } finally {
    release();
  }
};

const problemOfFile = (content: Buffer, text: string) => {
  try {
    const {samples, rate} = readWav(content);
    return problemOf(analyze(samples, rate), text.length);
  } catch (error) {
    return (error as Error).message;
  }
};

/** Replaces voice.wav and voice.json, putting the old voice.wav back on failure. A kill in between is caught by audioSha256. */
const replacePair = (folder: string, temp: string, wav: Buffer, json: Buffer, between?: () => void) => {
  const target = join(folder, 'voice.wav');
  const backup = join(temp, 'old-voice.wav');
  writeFileSync(join(temp, 'voice.wav'), wav);
  writeFileSync(join(temp, 'voice.json'), json);
  const hadWav = existsSync(target);
  if (hadWav) linkSync(target, backup);
  renameSync(join(temp, 'voice.wav'), target);
  try {
    between?.();
    renameSync(join(temp, 'voice.json'), join(folder, 'voice.json'));
  } catch (error) {
    if (hadWav) renameSync(backup, target);
    else rmSync(target, {force: true});
    throw error;
  }
};
