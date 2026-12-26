import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {createHash} from 'node:crypto';
import {chmodSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {dirname, join} from 'node:path';
import {after, describe, test} from 'node:test';
import {analyze, layout, problemOf, readWav, writeWav} from './audio.ts';
import {matchSentences, voiceStatus, type VoiceData} from './script.ts';
import {generateVoice} from './voice.ts';

const engine = join(import.meta.dirname, '..');
const root = mkdtempSync(join(tmpdir(), 'motion-lab-voice-'));
after(() => rmSync(root, {recursive: true, force: true}));

const SENTENCES = [
  ['Pernah kepikiran kenapa app bisa tumbang?', 'Padahal code-nya nggak berubah sama sekali.'],
  ['Bayangin app lo jalan di satu server saja.'],
];
const TTS = [
  ['Pernah kepikiran kenapa ep bisa tumbang?', 'Padahal kod-nya nggak berubah sama sekali.'],
  ['Bayangin ep lo jalan di satu server saja.'],
];
const IDS = ['01-1', '01-2', '02-1'];

const scriptMd = (scenes: string[][]) =>
  `# T\n\n## Brief\n\n## Script\n\n${scenes
    .map((rows, s) => `### Scene ${s + 1} - N\n\n**Judul:** x\n\n| # | Narasi | Yang terjadi |\n| --- | --- | --- |\n${rows.map((text, i) => `| ${i + 1} | ${text} | e |`).join('\n')}\n`)
    .join('\n')}\n### Perlu dicek\n\n| 9 | bukan narasi | x |\n\n## Timing\n\n| Scene | Mulai |\n| --- | --- |\n| 1 | 0.0 |\n`;
const ttsMd = (scenes: string[][]) =>
  `# TTS: T\n\n${scenes.flatMap((rows, s) => rows.map((text, i) => `0${s + 1}-${i + 1} | ${text}`)).join('\n')}\n`;

// Writes a tone whose length follows the text, or the broken variant control.json asks for.
const FAKE = (control: string, log: string) => `#!${process.execPath}
const fs = require('node:fs'), path = require('node:path');
const args = process.argv.slice(2);
const job = JSON.parse(fs.readFileSync(args.at(-1), 'utf8'));
fs.appendFileSync(${JSON.stringify(log)}, JSON.stringify({args, hf: process.env.HF_HOME, job}) + '\\n');
const RATE = 44100;
const tone = (sec, step = 20) => Array.from({length: Math.round(sec * RATE)}, (_, i) => Math.round(8000 * Math.sin(i / step)));
const quiet = (sec) => new Array(Math.round(sec * RATE)).fill(0);
const wav = (samples) => {
  const b = Buffer.alloc(44 + samples.length * 2);
  b.write('RIFF', 0); b.writeUInt32LE(36 + samples.length * 2, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16);
  b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(RATE, 24); b.writeUInt32LE(RATE * 2, 28);
  b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(samples.length * 2, 40);
  samples.forEach((s, i) => b.writeInt16LE(s, 44 + i * 2));
  return b;
};
(async () => {
  for (const item of job.items) {
    const control = JSON.parse(fs.readFileSync(${JSON.stringify(control)}, 'utf8'));
    const mode = control[item.id];
    const sec = item.text.length / 17;
    const step = 10 + [...job.voice + item.text].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 9973, 7) / 1000 + (control.random ? Math.random() : 0);
    if (mode === 'crash') { console.error('python exploded'); process.exit(1); }
    if (mode === 'hang') { const parent = process.ppid; while (process.ppid === parent) await new Promise((r) => setTimeout(r, 20)); process.exit(1); }
    if (control.delay) await new Promise((r) => setTimeout(r, control.delay));
    if (mode === 'fail') { console.log('@@voice ' + JSON.stringify({id: item.id, error: 'synthesis exploded'})); continue; }
    const samples = mode === 'silent' ? quiet(sec) : mode === 'empty' ? []
      : mode === 'pause' ? [...tone(sec / 2, step), ...quiet(1.5), ...tone(sec / 2, step)]
      : mode === 'short' ? tone(0.3)
      : [...quiet(0.2), ...tone(sec / 2, step), ...quiet(0.3), ...tone(sec / 2, step), ...quiet(0.4)];
    fs.writeFileSync(item.out, wav(samples));
    console.log('library noise');
    console.log('@@voice ' + JSON.stringify({id: item.id}));
  }
})();
`;

const world = (name: string) => {
  const base = join(root, name);
  const home = join(base, 'home');
  const tts = join(base, 'tts');
  const dir = join(base, 'video dir');
  const controlFile = join(base, 'control.json');
  const log = join(base, 'calls.jsonl');
  const put = (file: string, content: string | Buffer) => {
    mkdirSync(dirname(file), {recursive: true});
    writeFileSync(file, content);
  };
  const steer = (next: Record<string, unknown>) => put(controlFile, JSON.stringify(next));
  steer({});
  put(join(tts, 'venv/bin/python'), FAKE(controlFile, log));
  chmodSync(join(tts, 'venv/bin/python'), 0o755);
  for (const file of ['onnx/duration_predictor.onnx', 'onnx/text_encoder.onnx', 'onnx/vector_estimator.onnx', 'onnx/vocoder.onnx', 'onnx/tts.json', 'onnx/unicode_indexer.json', 'voice_styles/M1.json', 'voice_styles/F1.json'])
    put(join(tts, 'model', file), 'x');
  put(join(home, '.motion-lab/config.json'), JSON.stringify({tts: {engine: 'supertonic', dir: tts}}));
  const write = (script = SENTENCES, spoken = TTS) => {
    put(join(dir, 'script.md'), scriptMd(script));
    put(join(dir, 'tts.md'), ttsMd(spoken));
  };
  write();
  const run = (options: Partial<Parameters<typeof generateVoice>[0]> = {}) => generateVoice({folder: dir, home, log: () => {}, ...options});
  const calls = () =>
    existsSync(log) ? readFileSync(log, 'utf8').trim().split('\n').map((l) => JSON.parse(l) as {args: string[]; hf: string; job: {voice: string; lang: string; items: {id: string}[]}}) : [];
  const synthesized = () => calls().flatMap(({job}) => job.items.map(({id}) => id)).sort();
  const forget = () => rmSync(log, {force: true});
  /** Every file below the video folder with its content, to prove nothing changed. */
  const snapshot = () =>
    Object.fromEntries(
      readdirSync(dir, {recursive: true, encoding: 'utf8'})
        .filter((f) => statSync(join(dir, f)).isFile())
        .sort()
        .map((f) => [f, createHash('sha256').update(readFileSync(join(dir, f))).digest('hex')]),
    );
  const leftovers = () => readdirSync(dir).filter((f) => f.startsWith('.voice'));
  const json = () => JSON.parse(readFileSync(join(dir, 'voice.json'), 'utf8')) as VoiceData;
  const cli = (args: string[]) =>
    new Promise<{status: number | null; stdout: string; stderr: string}>((done) => {
      const child = spawn(process.execPath, [join(engine, 'voice.ts'), ...args], {env: {...process.env, HOME: home, INIT_CWD: base}});
      let stdout = '';
      let stderr = '';
      child.stdout.on('data', (d) => (stdout += d));
      child.stderr.on('data', (d) => (stderr += d));
      child.on('close', (status) => done({status, stdout, stderr}));
    });
  return {base, home, tts, dir, put, steer, write, run, calls, synthesized, forget, snapshot, leftovers, json, cli};
};

describe('input', () => {
  const match = (script: string[][], spoken: string) => () => matchSentences(scriptMd(script), spoken);
  test('reads scene tables only, stopping at Perlu dicek', () => {
    const sentences = matchSentences(scriptMd(SENTENCES), ttsMd(TTS));
    assert.deepEqual(sentences.map(({id}) => id), IDS);
    assert.equal(sentences[0].narration, SENTENCES[0][0]);
    assert.equal(sentences[0].spoken, TTS[0][0]);
  });
  const [a, b, c] = ttsMd(TTS).trim().split('\n').slice(2);
  for (const [name, lines, error] of [
    ['missing', [a, c], /missing.*01-2/i],
    ['extra', [a, b, c, '02-2 | x'], /extra.*02-2/i],
    ['duplicate', [a, b, b, c], /duplicate.*01-2/i],
    ['out of order', [b, a, c], /order.*01-2/i],
    ['empty text', [a, '01-2 |', c], /01-2/],
    ['malformed', [a, b, c, '02-2 x'], /02-2 x/],
  ] as const) {
    test(`refuses a ${name} line in tts.md`, () => assert.throws(match(SENTENCES, `# TTS\n\n${lines.join('\n')}\n`), error));
  }
  test('refuses a script without scenes', () => assert.throws(() => matchSentences('## Script\n', ttsMd(TTS)), /no sentences/i));
});

describe('audio', () => {
  const rate = 1000;
  const signal = (...parts: [number, number][]) => Float32Array.from(parts.flatMap(([sec, level]) => Array.from({length: Math.round(sec * rate)}, (_, i) => (i % 2 ? level : -level))));
  test('lays out sentences and scenes with the fixed gaps', () => {
    assert.deepEqual(layout([[1000, 2000], [500]], rate), {
      total: 6800,
      scenes: [
        {start: 0, end: 4200, sentences: [{start: 300, end: 1300}, {start: 1800, end: 3800}]},
        {start: 4200, end: 6800, sentences: [{start: 4500, end: 5000}]},
      ],
    });
  });
  test('trims the ends keeping 60 ms and finds inner pauses', () => {
    const found = analyze(signal([0.5, 0], [1, 0.5], [0.3, 0], [1, 0.5], [0.8, 0]), rate);
    assert.deepEqual([found.from, found.to], [440, 2860]);
    assert.deepEqual(found.pauses, [{from: 1060, to: 1360}]);
  });
  test('rejects empty, silent, long pauses, and implausible speed', () => {
    const problem = (samples: Float32Array, chars = 30) => problemOf(analyze(samples, rate), chars);
    assert.match(problem(signal())!, /empty/);
    assert.match(problem(signal([2, 0.001]))!, /silent/);
    assert.match(problem(signal([1, 0.5], [1.2, 0], [1, 0.5]))!, /pause/);
    assert.match(problem(signal([0.4, 0.5]))!, /short/);
    assert.match(problem(signal([9, 0.5]))!, /long/);
    assert.equal(problem(signal([1, 0.5], [0.72, 0], [1, 0.5])), undefined);
    assert.equal(problem(signal([0.5, 0.5]), 3), undefined);
  });
  test('reads what it writes and rejects a cut off file', () => {
    const file = writeWav(signal([0.1, 0.5]), rate);
    assert.equal(readWav(file).samples.length, 100);
    assert.throws(() => readWav(file.subarray(0, 100)));
  });
});

describe('voice', {concurrency: 4}, () => {
  test('writes sentences, voice.wav, and a matching voice.json', async () => {
    const w = world('fresh');
    const result = await w.run();
    assert.deepEqual(result.generated, IDS);
    assert.deepEqual(result.reused, []);
    assert.deepEqual(readdirSync(join(w.dir, 'voice')).filter((f) => f.endsWith('.wav')).sort(), IDS.map((id) => `${id}.wav`));
    const data = w.json();
    assert.equal(data.version, 1);
    assert.equal(data.voice, 'M1');
    const sentences = data.scenes.flatMap((s) => s.sentences);
    assert.deepEqual(sentences.map((s) => s.id), IDS);
    assert.equal(sentences[0].text, SENTENCES[0][0]);
    assert.equal(sentences[0].start, 0.3);
    assert.ok(Math.abs(sentences[1].start - sentences[0].end - 0.5) < 0.002);
    assert.ok(Math.abs(data.scenes[0].end - sentences[1].end - 0.4) < 0.002);
    assert.equal(data.scenes[0].start, 0);
    assert.equal(data.scenes[1].start, data.scenes[0].end);
    assert.ok(Math.abs(data.durationSec - sentences[2].end - 1.8) < 0.002);
    assert.equal(data.scenes.at(-1)!.end, data.durationSec);
    const [pause] = sentences[0].pauses;
    assert.ok(pause.start > sentences[0].start && pause.end < sentences[0].end);
    const audio = readWav(readFileSync(join(w.dir, 'voice.wav')));
    assert.equal(audio.rate, 48000);
    assert.equal(audio.channels, 1);
    assert.ok(Math.abs(audio.samples.length / 48000 - data.durationSec) < 0.001);
    assert.equal(voiceStatus(w.dir).current, true);
    assert.deepEqual(w.leftovers(), []);
    for (const call of w.calls()) {
      assert.deepEqual(call.args.slice(0, 2), ['-I', '-B']);
      assert.equal(call.hf, join(w.tts, 'hf'));
      assert.equal(call.job.lang, 'na');
    }
  });

  test('regenerates only what changed, a damaged file, or everything for another voice', async () => {
    const w = world('partial');
    await w.run();
    w.forget();
    assert.deepEqual((await w.run()).generated, []);
    assert.deepEqual(w.calls(), []);
    w.write(SENTENCES, [[TTS[0][0], 'Padahal kod-nya nggak diubah sama sekali.'], TTS[1]]);
    const changed = await w.run();
    assert.deepEqual(changed.generated, ['01-2']);
    assert.deepEqual(changed.reused, ['01-1', '02-1']);
    assert.deepEqual(w.synthesized(), ['01-2']);
    w.put(join(w.dir, 'voice/02-1.wav'), readFileSync(join(w.dir, 'voice/02-1.wav')).subarray(0, 500));
    assert.deepEqual((await w.run()).generated, ['02-1']);
    rmSync(join(w.dir, 'voice/01-1.wav'));
    assert.deepEqual((await w.run()).generated, ['01-1']);
    assert.deepEqual((await w.run({voice: 'F1'})).generated, IDS);
    assert.equal(w.json().voice, 'F1');
  });

  test('keeps the audio of sentences that only moved', async () => {
    const w = world('moved');
    await w.run();
    w.forget();
    const first = 'Ini kalimat baru yang disisipkan di depan.';
    w.write([[first, ...SENTENCES[0]], SENTENCES[1]], [[first, ...TTS[0]], TTS[1]]);
    assert.deepEqual((await w.run()).generated, ['01-1']);
    w.write();
    assert.deepEqual((await w.run()).generated, []);
    assert.equal(existsSync(join(w.dir, 'voice/01-3.wav')), false);
  });

  test('runs again when sentences share their text but not their audio', async () => {
    const w = world('same-text');
    const [first, second] = TTS[0];
    w.write([[first, second], [first]], [[first, second], [first]]);
    // The real model never makes the same audio twice.
    w.steer({random: true});
    await w.run();
    assert.notDeepEqual(readFileSync(join(w.dir, 'voice/01-1.wav')), readFileSync(join(w.dir, 'voice/02-1.wav')));
    for (let again = 0; again < 2; again++) {
      assert.deepEqual((await w.run()).generated, []);
      assert.equal(voiceStatus(w.dir).current, true);
    }
  });

  test('keeps the voice of the last run unless another one is asked for', async () => {
    const w = world('keeps-voice');
    await w.run({voice: 'F1'});
    w.write(SENTENCES, [[TTS[0][0], 'Padahal kod-nya nggak diubah sama sekali.'], TTS[1]]);
    const changed = await w.run();
    assert.equal(changed.voice, 'F1');
    assert.deepEqual(changed.generated, ['01-2']);
    assert.equal((await w.run({voice: 'M1'})).voice, 'M1');
  });

  test('changes nothing when voice.json describes a recording', async () => {
    const w = world('recorded');
    w.put(join(w.dir, 'voice.json'), '{"voice": "recording"}');
    const before = w.snapshot();
    await assert.rejects(w.run(), /not made by/);
    assert.deepEqual(w.snapshot(), before);
  });

  for (const mode of ['fail', 'silent', 'empty', 'pause', 'short', 'crash']) {
    test(`keeps the old pair when a sentence is ${mode}, and reuses the good ones`, async () => {
      const w = world(`bad-${mode}`);
      await w.run();
      const wav = readFileSync(join(w.dir, 'voice.wav'));
      const json = readFileSync(join(w.dir, 'voice.json'));
      const changed = [['Kalimat pertama sekarang sudah diganti total.', 'Kalimat kedua juga sudah diganti semuanya.'], ['Kalimat ketiga ikut diganti supaya digenerate.']];
      w.write(changed, changed);
      w.steer({'01-2': mode});
      await assert.rejects(w.run(), /01-2/);
      assert.deepEqual(readFileSync(join(w.dir, 'voice.wav')), wav);
      assert.deepEqual(readFileSync(join(w.dir, 'voice.json')), json);
      assert.deepEqual(w.leftovers(), []);
      w.steer({});
      const again = await w.run();
      assert.ok(again.generated.includes('01-2'));
      if (mode !== 'crash') assert.deepEqual(again.generated, ['01-2']);
    });
  }

  test('runs with --json: one object on success, failure, and bad usage', async () => {
    const w = world('cli');
    const good = await w.cli(['video dir', '--json']);
    assert.equal(good.status, 0, good.stderr);
    const result = JSON.parse(good.stdout);
    assert.equal(result.ok, true);
    assert.deepEqual(result.generated, IDS);
    assert.equal(result.scenes.length, 2);
    const text = await w.cli(['video dir']);
    assert.equal(text.status, 0, text.stderr);
    assert.match(text.stdout, /Scene.*Start.*End/);
    assert.match(text.stdout, /Reused: 01-1, 01-2, 02-1/);
    w.steer({'01-1': 'silent'});
    const bad = await w.cli(['video dir', '--voice', 'F1', '--json']);
    assert.equal(bad.status, 1);
    assert.equal(JSON.parse(bad.stdout).ok, false);
    assert.equal(JSON.parse(bad.stdout).sentences[0].id, '01-1');
    assert.equal((await w.cli(['video dir', '--voice', 'F1'])).status, 1);
    for (const args of [['--json'], ['a', 'b', '--json'], ['--nope', '--json']]) {
      const usage = await w.cli(args);
      assert.equal(usage.status, 2);
      assert.equal(JSON.parse(usage.stdout).ok, false);
    }
  });

  test('refuses an unknown voice with the available ones', async () => {
    const w = world('voice-name');
    await assert.rejects(w.run({voice: 'Z9'}), /Z9.*F1, M1/);
    await assert.rejects(w.run({voice: '../x'}), /F1, M1/);
  });

  for (const [name, breakIt] of [
    ['no config', (w: ReturnType<typeof world>) => rmSync(join(w.home, '.motion-lab/config.json'))],
    ['no tts.dir', (w: ReturnType<typeof world>) => w.put(join(w.home, '.motion-lab/config.json'), '{}')],
    ['no python', (w: ReturnType<typeof world>) => rmSync(join(w.tts, 'venv'), {recursive: true})],
    ['no model', (w: ReturnType<typeof world>) => rmSync(join(w.tts, 'model/onnx/vocoder.onnx'))],
  ] as const) {
    test(`points to tts:setup with ${name}`, async () => {
      const w = world(name.replaceAll(' ', '-'));
      breakIt(w);
      await assert.rejects(w.run(), /tts:setup/);
      assert.deepEqual(Object.keys(w.snapshot()), ['script.md', 'tts.md']);
    });
  }

  for (const [name, files] of [
    ['a voice folder', ['voice/01-1.wav']],
    ['a recording', ['voice.wav']],
    ['a voice.json', ['voice.json']],
  ] as const) {
    test(`changes nothing when the folder has ${name} it did not make`, async () => {
      const w = world(`foreign-${name.replaceAll(' ', '-')}`);
      for (const file of files) w.put(join(w.dir, file), 'mine');
      const before = w.snapshot();
      await assert.rejects(w.run(), /not made by/);
      assert.deepEqual(w.snapshot(), before);
      assert.deepEqual(w.calls(), []);
    });
  }

  for (const file of ['voice.wav', 'voice/01-2.wav', 'voice.json']) {
    test(`changes nothing when ${file} was replaced after a run`, async () => {
      const w = world(`replaced-${file.replace('/', '-')}`);
      await w.run();
      w.put(join(w.dir, file), file.endsWith('json') ? '{"mine": true}' : writeWav(new Float32Array(4000).fill(0.2), 8000));
      const before = w.snapshot();
      await assert.rejects(w.run({voice: 'F1'}), /not made by/);
      assert.deepEqual(w.snapshot(), before);
    });
  }

  test('detects stale audio and a voice.wav that does not belong to voice.json', async () => {
    const w = world('stale');
    assert.equal(voiceStatus(w.dir).current, false);
    await w.run();
    const script = readFileSync(join(w.dir, 'script.md'), 'utf8');
    w.put(join(w.dir, 'script.md'), `${script}\n## Konsep visual\n\nloket\n`);
    assert.equal(voiceStatus(w.dir).current, true);
    const reason = () => {
      const status = voiceStatus(w.dir);
      assert.equal(status.current, false);
      return (status as {reason: string}).reason;
    };
    w.write([['Narasi yang sudah berubah dari sebelumnya.', SENTENCES[0][1]], SENTENCES[1]]);
    assert.match(reason(), /changed/);
    w.write(SENTENCES, [['Ejaan yang sudah berubah dari sebelumnya.', TTS[0][1]], TTS[1]]);
    assert.match(reason(), /changed/);
    w.write();
    w.put(join(w.dir, 'voice.wav'), writeWav(new Float32Array(100), 48000));
    assert.match(reason(), /does not belong/);
    rmSync(join(w.dir, 'voice.wav'));
    assert.match(reason(), /voice\.wav/);
    rmSync(join(w.dir, 'tts.md'));
    assert.match(reason(), /tts\.md/);
  });

  test('restores the old pair when replacing voice.json fails', async () => {
    const w = world('replace-fails');
    await w.run();
    const before = w.snapshot();
    await assert.rejects(
      w.run({voice: 'F1', beforeJsonReplace: () => {
        throw new Error('boom');
      }}),
      /boom/,
    );
    for (const file of ['voice.wav', 'voice.json']) assert.equal(w.snapshot()[file], before[file]);
    assert.equal(voiceStatus(w.dir).current, true);
  });

  test('a kill between the two replacements is detected, and the next run repairs it', async () => {
    const w = world('killed-between');
    await w.run();
    const code = `import {generateVoice} from ${JSON.stringify(join(import.meta.dirname, 'voice.ts'))};
      await generateVoice({folder: ${JSON.stringify(w.dir)}, home: ${JSON.stringify(w.home)}, voice: 'F1', log: () => {}, beforeJsonReplace: () => process.kill(process.pid, 'SIGKILL')});`;
    const signal = await new Promise((done) => spawn(process.execPath, ['--input-type=module', '-e', code]).on('close', (_, s) => done(s)));
    assert.equal(signal, 'SIGKILL');
    const status = voiceStatus(w.dir);
    assert.equal(status.current, false);
    assert.match((status as {reason: string}).reason, /does not belong/);
    const again = await w.run({voice: 'F1'});
    assert.deepEqual(again.generated, []);
    assert.equal(voiceStatus(w.dir).current, true);
    assert.deepEqual(w.leftovers(), []);
  });

  test('refuses a second run, then clears the lock of a killed one and reuses its sentences', async () => {
    const w = world('lock');
    w.steer({'02-1': 'hang'});
    const first = spawn(process.execPath, [join(engine, 'voice.ts'), w.dir], {env: {...process.env, HOME: w.home}, stdio: 'ignore'});
    const closed = new Promise((done) => first.on('close', done));
    const deadline = Date.now() + 10_000;
    while (!(existsSync(join(w.dir, 'voice/01-1.wav')) && existsSync(join(w.dir, 'voice/01-2.wav')))) {
      assert.ok(Date.now() < deadline, 'the first run made no progress');
      await new Promise((r) => setTimeout(r, 20));
    }
    await assert.rejects(w.run(), /already running/);
    first.kill('SIGKILL');
    await closed;
    assert.ok(existsSync(join(w.dir, '.voice.lock')));
    w.steer({});
    const result = await w.run();
    assert.deepEqual(result.generated, ['02-1']);
    assert.deepEqual(w.leftovers(), []);
  });

  test('only one of two simultaneous runs takes over a stale lock', async () => {
    const w = world('stale-race');
    w.put(join(w.dir, '.voice.lock'), JSON.stringify({pid: 2 ** 22 + 1, token: 'dead'}));
    w.steer({delay: 100});
    const results = await Promise.allSettled([w.run(), w.run()]);
    assert.deepEqual(results.map((r) => r.status).sort(), ['fulfilled', 'rejected']);
    assert.deepEqual(w.leftovers(), []);
  });
});

test('"recording" is refused as a TTS voice', async () => {
  const w = world('recording-name');
  await assert.rejects(w.run({voice: 'recording'}), /"recording" is not a TTS voice/);
  assert.deepEqual(w.calls(), []);
  assert.equal(existsSync(join(w.dir, 'voice')), false);
});
