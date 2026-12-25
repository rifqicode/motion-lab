import {spawn} from 'node:child_process';
import {accessSync, constants, existsSync, mkdirSync, readdirSync, readFileSync, realpathSync, renameSync, rmSync, statfsSync, statSync, writeFileSync} from 'node:fs';
import {homedir} from 'node:os';
import {delimiter, dirname, join, resolve} from 'node:path';

export const INSTALL_SIZE = '650 MB';
export const LICENSE_URL = 'https://huggingface.co/Supertone/supertonic-3/blob/main/LICENSE';
// The installed size plus room for the download cache and temporary files.
const NEEDED_BYTES = 1.2e9;
/** Written before anything else in a new installation, so only our own folders are ever resumed or changed. */
const MARKER = '.motion-lab-tts.json';
const REQUIREMENTS = join(import.meta.dirname, 'requirements.txt');
const VERIFY = join(import.meta.dirname, 'verify.py');
export const MODEL_FILES = [
  'onnx/duration_predictor.onnx', 'onnx/text_encoder.onnx', 'onnx/vector_estimator.onnx', 'onnx/vocoder.onnx',
  'onnx/tts.json', 'onnx/unicode_indexer.json', 'voice_styles/M1.json',
];

export type SetupOptions = {
  folder: string;
  home?: string;
  env?: NodeJS.ProcessEnv;
  freeBytes?: (dir: string) => number;
  /** Receives progress and the output of uv and Python. */
  log?: (text: string) => void;
};
export type SetupResult = {action: 'installed' | 'registered'; folder: string; config: string; size: string; license: string};

export const readConfig = (file: string): Record<string, unknown> => {
  if (!existsSync(file)) return {};
  let config: unknown;
  try {
    config = JSON.parse(readFileSync(file, 'utf8'));
  } catch (error) {
    throw new Error(`${file} is not valid JSON (${(error as Error).message}). Fix or remove it, then run this again.`);
  }
  if (typeof config !== 'object' || config === null || Array.isArray(config))
    throw new Error(`${file} must contain a JSON object. Fix or remove it, then run this again.`);
  return config as Record<string, unknown>;
};

const writeAtomic = (file: string, value: unknown) => {
  // Keeps a symlinked config a symlink.
  const target = existsSync(file) ? realpathSync(file) : file;
  const temp = `${target}.${process.pid}.tmp`;
  try {
    writeFileSync(temp, `${JSON.stringify(value, null, 2)}\n`);
    renameSync(temp, target);
  } finally {
    rmSync(temp, {force: true});
  }
};

const onPath = (tool: string, env: NodeJS.ProcessEnv) =>
  (env.PATH ?? '').split(delimiter).some((dir) => {
    try {
      accessSync(join(dir, tool), constants.X_OK);
      return statSync(join(dir, tool)).isFile();
    } catch {
      return false;
    }
  });

/** Runs a program with both its outputs sent to log, and resolves to its stdout. */
const exec = (command: string, args: string[], env: NodeJS.ProcessEnv, log: (text: string) => void) =>
  new Promise<string>((done, fail) => {
    const child = spawn(command, args, {env, stdio: ['ignore', 'pipe', 'pipe']});
    let stdout = '';
    let tail = '';
    const seen = (data: Buffer) => {
      log(data.toString());
      tail = (tail + data).slice(-2000);
    };
    child.stdout.on('data', (data) => {
      stdout += data;
      seen(data);
    });
    child.stderr.on('data', seen);
    child.on('error', fail);
    child.on('close', (status) => (status === 0 ? done(stdout) : fail(new Error(`${command} ${args[0]} failed:\n${tail.trim()}`))));
  });

const inspectFolder = (folder: string) => {
  if (!existsSync(folder)) return 'empty';
  if (!statSync(folder).isDirectory()) throw new Error(`${folder} is not a folder.`);
  if (existsSync(join(folder, MARKER))) return 'ours';
  if (!readdirSync(folder).length) return 'empty';
  const complete = existsSync(join(folder, 'venv/bin/python')) && MODEL_FILES.every((file) => existsSync(join(folder, 'model', file)));
  if (complete) return 'foreign';
  throw new Error(`${folder} is not empty and is not a complete Supertonic installation. Choose an empty or new folder; nothing was changed.`);
};

// A marker cut off while being written means the installation is unfinished.
const isComplete = (marker: string) => {
  try {
    return JSON.parse(readFileSync(marker, 'utf8')).complete === true;
  } catch {
    return false;
  }
};

const freeSpace = (dir: string) => {
  const {bavail, bsize} = statfsSync(existsSync(dir) ? dir : resolveExisting(dirname(dir)));
  return bavail * bsize;
};
const resolveExisting = (dir: string): string => (existsSync(dir) ? dir : resolveExisting(dirname(dir)));

/** Installs Supertonic in folder, or registers the complete installation already there, then records it in ~/.motion-lab/config.json. */
export const setupTts = async (options: SetupOptions): Promise<SetupResult> => {
  const {home = homedir(), env = process.env, freeBytes = freeSpace, log = (text) => void process.stderr.write(text)} = options;
  const folder = resolve(options.folder);
  const configFile = join(home, '.motion-lab/config.json');
  readConfig(configFile);
  const missing = ['uv', 'ffmpeg', 'ffprobe'].filter((tool) => !onPath(tool, env));
  if (missing.length) throw new Error(`Missing on PATH: ${missing.join(', ')}. Install it yourself, then run this again.`);
  const state = inspectFolder(folder);

  // Everything uv and Hugging Face store stays in the folder; PYTHON* would leak other packages into the venv.
  const childEnv = {
    ...env,
    UV_CACHE_DIR: join(folder, '.uv-cache'),
    UV_PYTHON_INSTALL_DIR: join(folder, 'python'),
    HF_HOME: join(folder, 'hf'),
    PYTHONPATH: undefined,
    PYTHONHOME: undefined,
  };
  const python = join(folder, 'venv/bin/python');
  const verify = (...flags: string[]) => exec(python, ['-I', '-B', VERIFY, join(folder, 'model'), REQUIREMENTS, ...flags], childEnv, log);
  const speak = async (...flags: string[]) => {
    const {peak, durationSec} = JSON.parse((await verify(...flags)).trim().split('\n').at(-1)!);
    if (!(peak > 0.01 && durationSec > 0.2)) throw new Error('The test sentence came out silent; the installation was not registered.');
  };

  const marker = join(folder, MARKER);
  const reusable =
    state === 'foreign' ||
    (state === 'ours' &&
      isComplete(marker) &&
      (await verify('--versions-only').then(() => true, () => false)) &&
      MODEL_FILES.every((file) => existsSync(join(folder, 'model', file))));

  log(`Folder: ${folder}\nSize: about ${INSTALL_SIZE}\nLicense of the model: ${LICENSE_URL}\n`);
  if (reusable) {
    try {
      await speak();
    } catch (error) {
      const hint = state === 'foreign' ? '\nThis installation was not made by tts:setup and was not changed. Fix its versions or choose another folder.' : '';
      throw new Error(`${(error as Error).message}${hint}`);
    }
  } else {
    const free = freeBytes(folder);
    if (free < NEEDED_BYTES)
      throw new Error(`Not enough disk space for ${folder}: ${(free / 1e9).toFixed(1)} GB free, ${(NEEDED_BYTES / 1e9).toFixed(1)} GB needed.`);
    mkdirSync(folder, {recursive: true});
    writeFileSync(marker, '{"complete": false}\n');
    await exec('uv', ['venv', '--python', '3.11', '--managed-python', '--clear', join(folder, 'venv')], childEnv, log);
    await exec('uv', ['pip', 'install', '--python', python, '-r', REQUIREMENTS], childEnv, log);
    await speak('--download');
    writeFileSync(marker, '{"complete": true}\n');
  }

  mkdirSync(dirname(configFile), {recursive: true});
  // Read again: the file may have changed during a long download.
  const config = readConfig(configFile);
  writeAtomic(configFile, {...config, tts: {...(config.tts as object | undefined), engine: 'supertonic', dir: folder}});
  return {action: reusable ? 'registered' : 'installed', folder, config: configFile, size: INSTALL_SIZE, license: LICENSE_URL};
};
