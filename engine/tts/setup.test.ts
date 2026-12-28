import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {chmodSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {dirname, join} from 'node:path';
import {after, describe, test} from 'node:test';
import {setupTts} from './setup.ts';

const engine = join(import.meta.dirname, '..');
const root = mkdtempSync(join(tmpdir(), 'motion-lab-tts-'));
after(() => rmSync(root, {recursive: true, force: true}));

const MODEL_FILES = [
  'onnx/duration_predictor.onnx', 'onnx/text_encoder.onnx', 'onnx/vector_estimator.onnx', 'onnx/vocoder.onnx',
  'onnx/tts.json', 'onnx/unicode_indexer.json', 'voice_styles/M1.json',
];

const script = (path: string, body: string) => {
  mkdirSync(dirname(path), {recursive: true});
  writeFileSync(path, `#!${process.execPath}\n${body}`);
  chmodSync(path, 0o755);
};

/** A temporary HOME and a PATH holding only fake uv, ffmpeg, and ffprobe. control.json steers the fakes. */
const world = (name: string, control: Record<string, unknown> = {}) => {
  const base = join(root, name);
  const home = join(base, 'home');
  const bin = join(base, 'bin');
  const controlFile = join(base, 'control.json');
  const log = join(base, 'calls.jsonl');
  mkdirSync(home, {recursive: true});
  const steer = (next: Record<string, unknown>) => writeFileSync(controlFile, JSON.stringify(next));
  steer(control);
  const prelude = `const fs = require('node:fs'), path = require('node:path');
const control = JSON.parse(fs.readFileSync(${JSON.stringify(controlFile)}, 'utf8'));
const args = process.argv.slice(2);
const record = (tool) => fs.appendFileSync(${JSON.stringify(log)}, JSON.stringify({tool, args, hf: process.env.HF_HOME, uvCache: process.env.UV_CACHE_DIR, uvPython: process.env.UV_PYTHON_INSTALL_DIR}) + '\\n');
`;
  const python = `${prelude}record('python');
const model = args[args.indexOf('-B') + 2];
if (control.versions) { console.error(control.versions); process.exit(3); }
if (args.includes('--versions-only')) process.exit(0);
if (control.synth === 'fail') { console.error('synthesis exploded'); process.exit(1); }
if (args.includes('--download')) for (const file of ${JSON.stringify(MODEL_FILES)}) {
  fs.mkdirSync(path.dirname(path.join(model, file)), {recursive: true});
  fs.writeFileSync(path.join(model, file), 'x');
}
console.log('library noise');
console.log(JSON.stringify({peak: control.synth === 'silent' ? 0 : 0.5, durationSec: 1.2}));
`;
  script(join(bin, 'uv'), `${prelude}record('uv');
if (args[0] === '--version') process.exit(0);
if (control.uvFail === args[0]) { console.error('uv broke'); process.exit(1); }
console.log('uv noise on stdout');
if (args[0] === 'venv') {
  const python = path.join(args.at(-1), 'bin/python');
  fs.mkdirSync(path.dirname(python), {recursive: true});
  fs.writeFileSync(python, ${JSON.stringify(`#!${process.execPath}\n${python}`)});
  fs.chmodSync(python, 0o755);
}
`);
  for (const tool of ['ffmpeg', 'ffprobe']) script(join(bin, tool), '');

  /** A complete installation that this command did not make: no marker. */
  const existing = (folder: string) => {
    script(join(folder, 'venv/bin/python'), python);
    for (const file of MODEL_FILES) {
      mkdirSync(dirname(join(folder, 'model', file)), {recursive: true});
      writeFileSync(join(folder, 'model', file), 'x');
    }
  };
  const configFile = join(home, '.motion-lab/config.json');
  const env = {HOME: home, PATH: bin};
  const run = (args: string[], cwd = base) =>
    new Promise<{status: number | null; stdout: string; stderr: string}>((done) => {
      const child = spawn(process.execPath, [join(engine, 'tts-setup.ts'), ...args], {env: {...env, INIT_CWD: cwd}});
      let stdout = '';
      let stderr = '';
      child.stdout.on('data', (data) => (stdout += data));
      child.stderr.on('data', (data) => (stderr += data));
      child.on('close', (status) => done({status, stdout, stderr}));
    });
  const calls = () =>
    existsSync(log)
      ? readFileSync(log, 'utf8').trim().split('\n').map((line) => JSON.parse(line) as {tool: string; args: string[]; hf?: string; uvCache?: string; uvPython?: string})
      : [];
  const config = () => JSON.parse(readFileSync(configFile, 'utf8'));
  const installs = () => calls().filter(({tool, args}) => tool === 'uv' && args[0] !== '--version').length;
  const downloads = () => calls().filter(({args}) => args.includes('--download')).length;
  return {base, home, bin, env, steer, existing, run, calls, config, configFile, installs, downloads};
};

describe('tts:setup', {concurrency: 4}, () => {
  test('installs into a new folder with spaces, and registers it', async () => {
    const w = world('fresh');
    const folder = join(w.base, 'my tts/super tonic');
    const {status, stdout, stderr} = await w.run([folder]);
    assert.equal(status, 0, stderr);
    assert.ok(stdout.includes(folder));
    assert.match(stdout + stderr, /650 MB/);
    assert.match(stdout + stderr, /huggingface\.co\/Supertone\/supertonic-3\/blob\/main\/LICENSE/);
    assert.deepEqual(w.config(), {tts: {engine: 'supertonic', dir: folder}});
    assert.equal(JSON.parse(readFileSync(join(folder, '.motion-lab-tts.json'), 'utf8')).complete, true);
    const [venv, pip] = w.calls().filter(({tool, args}) => tool === 'uv' && args[0] !== '--version');
    assert.deepEqual(venv.args, ['venv', '--python', '3.11', '--managed-python', '--clear', join(folder, 'venv')]);
    assert.deepEqual(pip.args, ['pip', 'install', '--python', join(folder, 'venv/bin/python'), '-r', join(engine, 'tts/requirements.txt')]);
    assert.equal(pip.hf, join(folder, 'hf'));
    assert.equal(pip.uvCache, join(folder, '.uv-cache'));
    assert.equal(pip.uvPython, join(folder, 'python'));
    assert.equal(w.downloads(), 1);
    assert.deepEqual(readdirSync(join(w.home, '.motion-lab')), ['config.json']);
  });

  test('registers a complete installation without installing, downloading, or writing into it', async () => {
    const w = world('register');
    const folder = join(w.base, 'tts');
    w.existing(folder);
    const before = readdirSync(folder, {recursive: true}).sort();
    const {status, stdout, stderr} = await w.run([folder, '--json']);
    assert.equal(status, 0, stderr);
    const result = JSON.parse(stdout);
    assert.equal(result.ok, true);
    assert.equal(result.action, 'registered');
    assert.equal(result.folder, folder);
    assert.equal(result.config, w.configFile);
    assert.match(result.license, /LICENSE$/);
    assert.equal(w.installs(), 0);
    assert.equal(w.downloads(), 0);
    assert.deepEqual(readdirSync(folder, {recursive: true}).sort(), before);
  });

  test('expands ~ and resolves relative paths from where the command ran', async () => {
    const w = world('paths');
    w.existing(join(w.home, 'tts'));
    w.existing(join(w.base, 'here/tts'));
    assert.equal((await w.run(['~/tts'])).status, 0);
    assert.equal(w.config().tts.dir, join(w.home, 'tts'));
    assert.equal((await w.run(['tts'], join(w.base, 'here'))).status, 0);
    assert.equal(w.config().tts.dir, join(w.base, 'here/tts'));
  });

  test('keeps other keys of config.json', async () => {
    const w = world('keys');
    w.existing(join(w.base, 'tts'));
    mkdirSync(dirname(w.configFile), {recursive: true});
    writeFileSync(w.configFile, JSON.stringify({theme: 'x', tts: {dir: '/old', extra: 1}}));
    assert.equal((await w.run(['tts'])).status, 0);
    assert.deepEqual(w.config(), {theme: 'x', tts: {dir: join(w.base, 'tts'), extra: 1, engine: 'supertonic'}});
  });

  for (const [name, text] of [['broken', '{oops'], ['array', '[1]']]) {
    test(`stops before installing when config.json is ${name}`, async () => {
      const w = world(`config-${name}`);
      mkdirSync(dirname(w.configFile), {recursive: true});
      writeFileSync(w.configFile, text);
      const {status, stdout} = await w.run(['tts', '--json']);
      assert.equal(status, 1);
      assert.match(JSON.parse(stdout).error, /config\.json/);
      assert.equal(readFileSync(w.configFile, 'utf8'), text);
      assert.equal(w.installs(), 0);
      assert.equal(existsSync(join(w.base, 'tts')), false);
    });
  }

  test('names every missing tool and installs nothing', async () => {
    const w = world('tools');
    for (const tool of ['uv', 'ffprobe']) rmSync(join(w.bin, tool));
    const {status, stdout} = await w.run(['tts', '--json']);
    assert.equal(status, 1);
    const {ok, error} = JSON.parse(stdout);
    assert.equal(ok, false);
    assert.match(error, /uv, ffprobe/);
    assert.doesNotMatch(error, /ffmpeg/);
    assert.equal(existsSync(join(w.base, 'tts')), false);
  });

  test('refuses before downloading when the disk is too full', async () => {
    const w = world('disk');
    const folder = join(w.base, 'deep/tts');
    await assert.rejects(setupTts({folder, home: w.home, env: w.env, freeBytes: () => 500e6, log: () => {}}), /disk space/);
    assert.equal(existsSync(join(w.base, 'deep')), false);
    assert.equal(existsSync(w.configFile), false);
    assert.equal(w.installs(), 0);
  });

  test('refuses a folder with unrelated files and deletes nothing', async () => {
    const w = world('unrelated');
    const folder = join(w.base, 'photos');
    mkdirSync(join(folder, 'venv'), {recursive: true});
    writeFileSync(join(folder, '.keep'), 'mine');
    const before = readdirSync(folder, {recursive: true}).sort();
    const {status, stderr} = await w.run(['photos']);
    assert.equal(status, 1);
    assert.match(stderr, /not empty/);
    assert.deepEqual(readdirSync(folder, {recursive: true}).sort(), before);
    assert.equal(w.installs(), 0);
    assert.equal(existsSync(w.configFile), false);
  });

  test('refuses a path that is a file', async () => {
    const w = world('file');
    writeFileSync(join(w.base, 'tts'), 'mine');
    const {status, stderr} = await w.run(['tts']);
    assert.equal(status, 1);
    assert.match(stderr, /not a folder/);
    assert.equal(readFileSync(join(w.base, 'tts'), 'utf8'), 'mine');
  });

  for (const [name, control] of [['uv fails', {uvFail: 'pip'}], ['synthesis fails', {synth: 'fail'}], ['the test sentence is silent', {synth: 'silent'}]] as const) {
    test(`does not register when ${name}, and resumes on the next run`, async () => {
      const w = world(`resume-${name.replaceAll(' ', '-')}`, control);
      const failed = await w.run(['tts', '--json']);
      assert.equal(failed.status, 1, failed.stderr);
      assert.equal(JSON.parse(failed.stdout).ok, false);
      assert.equal(existsSync(w.configFile), false);
      w.steer({});
      const again = await w.run(['tts', '--json']);
      assert.equal(again.status, 0, again.stderr);
      assert.equal(JSON.parse(again.stdout).action, 'installed');
      assert.equal(w.config().tts.dir, join(w.base, 'tts'));
    });
  }

  test('a second run of a finished installation only verifies it', async () => {
    const w = world('twice');
    assert.equal((await w.run(['tts'])).status, 0);
    const installs = w.installs();
    const {status, stdout} = await w.run(['tts', '--json']);
    assert.equal(status, 0);
    assert.equal(JSON.parse(stdout).action, 'registered');
    assert.equal(w.installs(), installs);
    assert.equal(w.downloads(), 1);
  });

  test('resumes when the marker was cut off', async () => {
    const w = world('cut-marker');
    mkdirSync(join(w.base, 'tts'));
    writeFileSync(join(w.base, 'tts/.motion-lab-tts.json'), '{"comp');
    const {status, stdout, stderr} = await w.run(['tts', '--json']);
    assert.equal(status, 0, stderr);
    assert.equal(JSON.parse(stdout).action, 'installed');
  });

  test('reinstalls its own installation when the locked versions changed', async () => {
    const w = world('upgrade');
    assert.equal((await w.run(['tts'])).status, 0);
    const installs = w.installs();
    w.steer({versions: 'numpy 1 != 2'});
    // The fake keeps reporting the mismatch, so only the reinstall itself can be seen here.
    assert.equal((await w.run(['tts'])).status, 1);
    assert.equal(w.installs(), installs + 2);
  });

  test('never changes a foreign installation with other versions', async () => {
    const w = world('foreign', {versions: 'numpy 1.0 instead of 2.4.6'});
    w.existing(join(w.base, 'tts'));
    const {status, stdout} = await w.run(['tts', '--json']);
    assert.equal(status, 1);
    assert.match(JSON.parse(stdout).error, /version/i);
    assert.equal(w.installs(), 0);
    assert.equal(existsSync(join(w.base, 'tts/.motion-lab-tts.json')), false);
    assert.equal(existsSync(w.configFile), false);
  });

  for (const args of [['--json'], ['a', 'b', '--json'], ['--nope', '--json']]) {
    test(`reports bad arguments as JSON: ${args.join(' ')}`, async () => {
      const {status, stdout} = await world(`usage-${args.join('')}`).run(args);
      assert.equal(status, 2);
      assert.equal(JSON.parse(stdout).ok, false);
    });
  }
});
