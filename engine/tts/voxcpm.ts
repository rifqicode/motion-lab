/** Speaks sentences with VoxCPM2 on a Colab T4, through the `colab` CLI. */
import {spawn, type ChildProcess} from 'node:child_process';
import {existsSync, mkdirSync, readFileSync, writeFileSync} from 'node:fs';
import {dirname, join} from 'node:path';
import {acquireLock} from './lock.ts';
import {sha256} from './script.ts';

const SYNTH = join(import.meta.dirname, 'synth_voxcpm.py');
const BUNDLED_VOICES = join(import.meta.dirname, 'voices');
const PACKAGES = ['voxcpm==2.0.3', 'soundfile'];
const MODEL = 'openbmb/VoxCPM2';
const SETTINGS = {cfg_value: 2.0, inference_timesteps: 10};
const SEEDS = [42, 43, 44];
/** Shared Colab runtime so model weights stay cached between voice generations. */
const SESSION_NAME = 'motion-lab-voxcpm2';
const LEGACY_SESSION_NAME = /^motion-lab-[0-9a-f]{8}$/;
const INSTALL_HINT = 'Install it with `uv tool install --python 3.12 google-colab-cli==0.8.1`, then run `colab sessions` once to log in.';

export type ColabTimeouts = {new: number; install: number; exec: number; execPerSentence: number; file: number};
const TIMEOUTS: ColabTimeouts = {
  new: 5 * 60_000,
  install: 10 * 60_000,
  exec: 10 * 60_000,
  execPerSentence: 60_000,
  file: 2 * 60_000,
};

export type ReferenceVoice = {wav: string; text: string; hash: string};

/** The user's own voice of that name, else the bundled one. */
export const readReferenceVoice = (home: string, name: string): ReferenceVoice => {
  if (!/^[a-z0-9-]+$/.test(name)) throw new Error(`Unknown VoxCPM voice "${name}": use lowercase letters, digits, and "-".`);
  const own = join(home, '.motion-lab/voices', name);
  const dir = existsSync(own) ? own : join(BUNDLED_VOICES, name);
  const wav = join(dir, 'ref.wav');
  try {
    const text = readFileSync(join(dir, 'ref.txt'), 'utf8').trim();
    if (!text) throw new Error('ref.txt is empty');
    return {wav, text, hash: sha256(readFileSync(wav))};
  } catch (error) {
    throw new Error(`Cannot use VoxCPM voice "${name}": ${dir} needs ref.wav and ref.txt, the words spoken in it (${(error as Error).message}).`);
  }
};

/** Everything that changes how a sentence sounds. */
export const voxcpmKey = ({hash, text}: ReferenceVoice, spoken: string) =>
  sha256(JSON.stringify([MODEL, PACKAGES[0], hash, text, SETTINGS, SEEDS[0], spoken]));

type Run = {env: NodeJS.ProcessEnv; log: (text: string) => void};

/** Runs one colab command with stdin closed, so it never waits for input. */
const colab = ({env, log}: Run, args: string[], timeoutMs: number, options: {detached?: boolean; onChild?: (child: ChildProcess) => void} = {}) =>
  new Promise<{stdout: string; output: string; error?: string}>((done) => {
    const child = spawn('colab', args, {env, stdio: ['ignore', 'pipe', 'pipe'], detached: options.detached});
    options.onChild?.(child);
    let stdout = '';
    let output = '';
    let timedOut = false;
    const timer = setTimeout(() => {
      timedOut = true;
      child.kill('SIGKILL');
    }, timeoutMs);
    const seen = (data: string) => {
      log(data);
      output = (output + data).slice(-2000);
    };
    child.stdout.setEncoding('utf8').on('data', (data: string) => {
      stdout += data;
      seen(data);
    });
    child.stderr.setEncoding('utf8').on('data', seen);
    child.on('error', (error: NodeJS.ErrnoException) => {
      clearTimeout(timer);
      done({stdout, output, error: error.code === 'ENOENT' ? `\`colab\` is not installed. ${INSTALL_HINT}` : error.message});
    });
    child.on('close', (status) => {
      clearTimeout(timer);
      const failed = `colab ${args[0]} ${timedOut ? `gave no answer within ${Math.round(timeoutMs / 1000)}s` : 'failed'}:\n${output.trim()}`;
      done({stdout, output, error: status === 0 && !timedOut ? undefined : failed});
    });
  });

/** Finds our persistent T4 runtime. Never attach to an unrelated Colab session. */
const reusableSession = (stdout: string) => {
  const sessions = stdout.split(/[\r\n]+/).flatMap((line) => {
    const match = line.match(/^\[([^\]]+)\]\s+\S+\s+\|\s+Hardware:\s*([^|]+)\s*\|/);
    return match ? [{name: match[1], hardware: match[2].trim().toUpperCase()}] : [];
  });
  const stable = sessions.find(({name}) => name === SESSION_NAME);
  if (stable) {
    if (stable.hardware !== 'T4') throw new Error(`Colab session ${SESSION_NAME} exists but uses ${stable.hardware}, not T4.`);
    return stable.name;
  }
  const legacy = sessions.filter(({name, hardware}) => LEGACY_SESSION_NAME.test(name) && hardware === 'T4');
  if (legacy.length === 1) return legacy[0].name;
  if (legacy.length > 1) throw new Error(`Found multiple legacy MotionLab T4 sessions: ${legacy.map(({name}) => name).join(', ')}. Stop all but the one to keep, then retry.`);
  return undefined;
};

type Job = {
  home: string;
  /** A folder for the files of this run. */
  temp: string;
  voice: ReferenceVoice;
  items: {id: string; text: string}[];
  /** Keeps a downloaded sentence, or returns what is wrong with it. */
  accept: (id: string, file: string) => string | undefined;
  env: NodeJS.ProcessEnv;
  log: (text: string) => void;
  timeouts?: Partial<ColabTimeouts>;
};

/** Returns the sentences that failed. The session is left running for the next run. */
export const speakWithVoxcpm = async ({home, temp, voice, items, accept, env, log, timeouts}: Job) => {
  const limits = {...TIMEOUTS, ...timeouts};
  const run = {env, log};
  let name = SESSION_NAME;
  let interrupted = false;
  let current: ChildProcess | undefined;
  const interrupt = () => {
    interrupted = true;
    log('Interrupted; leaving the Colab session running for reuse.\n');
    current?.kill('SIGKILL');
  };
  const checkInterrupted = () => {
    if (interrupted) throw new Error('Interrupted; the Colab session was left running for reuse. Sentences that succeeded are kept.');
  };
  const step = async (args: string[], timeoutMs: number) => {
    checkInterrupted();
    const result = await colab(run, args, timeoutMs, {onChild: (child) => (current = child)});
    current = undefined;
    checkInterrupted();
    return result;
  };
  const must = async (args: string[], timeoutMs: number) => {
    const {error} = await step(args, timeoutMs);
    if (error) throw new Error(error);
  };

  // Every video uses the same session and the same files in /content, so only one run at a time may use it.
  const lockFile = join(home, '.motion-lab/voxcpm.lock');
  mkdirSync(dirname(lockFile), {recursive: true});
  const release = acquireLock(lockFile, 'Another `voice` run is using the Colab session; run this again when it is done');
  const signals = ['SIGINT', 'SIGTERM', 'SIGHUP'] as const;
  for (const signal of signals) process.on(signal, interrupt);
  try {
    // List server-side assignments first and reuse our persistent T4 runtime when available.
    const listed = await step(['sessions'], limits.file);
    if (listed.error) throw new Error(`${listed.error}\nIf you are not logged in, run \`colab sessions\` yourself once.`);
    const existing = reusableSession(listed.stdout);
    name = existing ?? SESSION_NAME;
    if (existing) {
      log(`Reusing active Colab T4 session ${name}; downloaded model files remain cached.\n`);
    } else {
      log(`Creating persistent Colab T4 session ${name}. It will remain available for future runs. Stop it manually with: colab stop -s ${name}\n`);
      const allocation = await colab(run, ['new', '-s', name, '--gpu', 'T4'], limits.new, {detached: true});
      if (allocation.error) throw new Error(`${allocation.error}\nCheck \`colab sessions\` for a session left running.`);
    }
    await must(['install', '-s', name, ...PACKAGES], limits.install);
    await must(['upload', '-s', name, voice.wav, '/content/ref.wav'], limits.file);

    const failures = new Map<string, string>();
    let todo = items;
    for (const seed of SEEDS) {
      if (!todo.length) break;
      const jobFile = join(temp, 'job.json');
      writeFileSync(jobFile, JSON.stringify({model: MODEL, seed, settings: SETTINGS, ref_text: voice.text, items: todo}));
      await must(['upload', '-s', name, jobFile, '/content/job.json'], limits.file);
      const limit = limits.exec + limits.execPerSentence * todo.length;
      const exec = await step(['exec', '-s', name, '-f', SYNTH, '--timeout', String(Math.ceil(limits.exec / 1000))], limit);
      const results = new Map<string, string | undefined>();
      for (const line of exec.stdout.split(/[\r\n]+/)) {
        if (!line.startsWith('@@voice ')) continue;
        const {id, error} = JSON.parse(line.slice(8)) as {id: string; error?: string};
        results.set(id, error);
      }
      const retry: typeof todo = [];
      for (const item of todo) {
        failures.delete(item.id);
        let problem = results.has(item.id) ? results.get(item.id) : (exec.error ?? 'Colab returned no result');
        if (!problem) {
          const file = join(temp, `${item.id}.wav`);
          const download = await step(['download', '-s', name, `/content/${item.id}.wav`, file], limits.file);
          if (download.error) {
            failures.set(item.id, download.error);
            continue;
          }
          problem = accept(item.id, file);
        }
        if (!problem) continue;
        failures.set(item.id, problem);
        if (results.has(item.id)) retry.push(item);
      }
      // What was finished is saved; a broken exec is not tried again.
      if (exec.error) break;
      todo = retry;
    }
    return items.flatMap(({id}) => (failures.has(id) ? [{id, error: failures.get(id)!}] : []));
  } finally {
    release();
    for (const signal of signals) process.off(signal, interrupt);
    // A signal during `new` or the last step must still end the run.
    checkInterrupted();
  }
};
