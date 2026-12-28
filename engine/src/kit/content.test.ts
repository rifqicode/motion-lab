import assert from 'node:assert/strict';
import {spawn, spawnSync} from 'node:child_process';
import {cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {after, describe, test} from 'node:test';
import {writeWav} from '../../tts/audio.ts';
import {fingerprintOf, matchSentences, sha256} from '../../tts/script.ts';

const engine = join(import.meta.dirname, '../..');
const root = mkdtempSync(join(tmpdir(), 'motion-lab-test-'));
after(() => rmSync(root, {recursive: true, force: true}));

const OLD = 'previous video';
const videoFolder = (name: string, code: string, preset = 'doodle') => {
  const dir = join(root, name);
  mkdirSync(dir);
  for (const file of ['style.tsx', 'fonts']) cpSync(join(engine, '../presets', preset, file), join(dir, file), {recursive: true});
  writeFileSync(join(dir, 'Video.tsx'), code);
  writeFileSync(join(dir, 'video.mp4'), OLD);
  return dir;
};
const run = (command: 'check' | 'render', ...args: string[]) =>
  new Promise<{status: number | null; output: string; stdout: string}>((done) => {
    const child = spawn(process.execPath, [`${command}.ts`, ...args], {cwd: engine});
    let output = '';
    let stdout = '';
    child.stdout.on('data', (data) => ((stdout += data), (output += data)));
    child.stderr.on('data', (data) => (output += data));
    child.on('close', (status) => done({status, output, stdout}));
  });
const code = (body: string, durationSec = '0.2') => `import {useCurrentFrame} from 'remotion';
import {defineVideo} from 'motion-lab';
import {style} from './style';
const A = () => { const frame = useCurrentFrame(); ${body} };
export default defineVideo({style, scenes: [{id: 'a', durationSec: ${durationSec}, Component: A}]});`;

// Two at a time: every render starts its own browser.
describe('video folder', {concurrency: 2}, () => {
  test('replaces the previous video', async () => {
    const dir = videoFolder('ok', code('return <div>Halo {frame}</div>;'));
    const {status, output} = await run('render', dir);
    assert.equal(status, 0, output);
    assert.ok(statSync(join(dir, 'video.mp4')).size > 1000);
    assert.deepEqual(readdirSync(dir).sort(), ['Video.tsx', 'fonts', 'style.tsx', 'video.mp4']);
  });

  test('keeps the previous video when a frame crashes', async () => {
    const dir = videoFolder('crash', code("if (frame > 2) throw new Error('boom'); return null;"));
    const {status, output} = await run('render', dir);
    assert.equal(status, 1);
    assert.match(output, /boom/);
    assert.equal(readFileSync(join(dir, 'video.mp4'), 'utf8'), OLD);
    assert.deepEqual(readdirSync(dir).sort(), ['Video.tsx', 'fonts', 'style.tsx', 'video.mp4']);
  });

  test('keeps the previous video when the code has a type error', async () => {
    const dir = videoFolder('types', code('return null;', "'x'"));
    const {status, output} = await run('render', dir);
    assert.equal(status, 1);
    assert.match(output, /Video\.tsx\(5,\d+\): error TS2322/);
    assert.equal(readFileSync(join(dir, 'video.mp4'), 'utf8'), OLD);
  });

  test('explains a missing Video.tsx', async () => {
    const dir = join(root, 'ghost');
    const {status, output} = await run('render', dir);
    assert.equal(status, 1);
    assert.match(output, /has no Video\.tsx/);
    assert.equal(existsSync(dir), false);
  });

  test('check finds nothing in a good video', async () => {
    const {status, output} = await run('check', videoFolder('good', GOOD));
    assert.equal(status, 0, output);
    assert.match(output, /no problems/);
  });

  for (const preset of ['flipbook']) {
    test(`check accepts the same video in ${preset}`, async () => {
      const {status, output} = await run('check', videoFolder(preset, GOOD, preset));
      assert.equal(status, 0, output);
      assert.match(output, /no problems/);
    });
  }

  test('check names the scene of every kind of problem', async () => {
    const {status, output} = await run('check', videoFolder('bad', BAD));
    assert.equal(status, 1);
    for (const expected of BAD_REPORT) assert.match(output, expected);
    assert.doesNotMatch(output, /\[(open|behind|glass|framed|struck|undrawn|end) /, 'the good scenes must not be reported');
  });
});

const scriptMd = (second: string) =>
  `## Script\n\n${[['Halo semuanya'], [second]]
    .map(([narration], i) => `### Scene ${i + 1}\n\n| # | Narasi | Yang terjadi |\n| --- | --- | --- |\n| 1 | ${narration} | x |\n`)
    .join('\n')}`;
const TTS = '01-1 | Halo semuanya\n02-1 | Sampai jumpa\n';
const NARRATED = `import {defineVideo, useSeconds, type SceneProps} from 'motion-lab';
import dot from './dot.svg';
import {style} from './style';
const Dot = ({from}: {from: number}) => { console.log('noise from the video'); return <img src={dot} style={{position: 'absolute', left: 200, top: 900, width: 40, opacity: useSeconds() >= from ? 1 : 0.5}} />; };
export default defineVideo({style, scenes: [
  {id: 'open', Component: ({at}: SceneProps) => <Dot from={at('semuanya')} />},
  {id: 'end', Component: ({at}: SceneProps) => <Dot from={at('jumpa')} />},
]});`;

/** A voice made of one tone per sentence; every scene lasts sceneSec. */
const putVoice = (dir: string, sceneSec: number) => {
  const rate = 44100;
  const at = (scene: number) => ({scene: scene + 1, start: scene * sceneSec, end: (scene + 1) * sceneSec});
  const samples = Float32Array.from({length: Math.round(2 * sceneSec * rate)}, (_, i) => {
    const sec = (i / rate) % sceneSec;
    return sec >= 0.2 && sec < sceneSec - 0.2 ? 0.3 * Math.sin(i / 20) : 0;
  });
  const audio = writeWav(samples, rate);
  writeFileSync(join(dir, 'script.md'), scriptMd('Sampai jumpa'));
  writeFileSync(join(dir, 'tts.md'), TTS);
  writeFileSync(join(dir, 'dot.svg'), '<svg xmlns="http://www.w3.org/2000/svg" width="40" height="40"><circle cx="20" cy="20" r="20"/></svg>');
  writeFileSync(join(dir, 'voice.wav'), audio);
  writeFileSync(join(dir, 'voice.json'), JSON.stringify({
    version: 1, voice: 'M1', durationSec: 2 * sceneSec, fingerprint: fingerprintOf(matchSentences(scriptMd('Sampai jumpa'), TTS)), audioSha256: sha256(audio),
    scenes: ['Halo semuanya', 'Sampai jumpa'].map((text, i) => ({
      ...at(i), sentences: [{id: `0${i + 1}-1`, text, start: i * sceneSec + 0.2, end: (i + 1) * sceneSec - 0.2, pauses: []}],
    })),
  }));
};

const media = (file: string) => {
  const probe = spawnSync('ffprobe', ['-v', 'error', '-show_entries', 'stream=codec_type,duration', '-of', 'json', file], {encoding: 'utf8'});
  const streams: {codec_type: string; duration: string}[] = JSON.parse(probe.stdout).streams;
  const of = (type: string) => Number(streams.find((s) => s.codec_type === type)?.duration ?? NaN);
  return {video: of('video'), audio: of('audio')};
};

describe('video folder with a voice', {concurrency: 2}, () => {
  test('renders with sound, and another voice changes the length without touching the code', async () => {
    const dir = videoFolder('narrated', NARRATED);
    for (const sceneSec of [1.2, 1.7]) {
      putVoice(dir, sceneSec);
      const {status, output, stdout} = await run('render', dir, '--json');
      assert.equal(status, 0, output);
      assert.deepEqual(JSON.parse(stdout), {ok: true, folder: dir, output: join(dir, 'video.mp4')});
      const {video, audio} = media(join(dir, 'video.mp4'));
      assert.ok(Math.abs(video - 2 * sceneSec) <= 0.1, `video ${video}`);
      assert.ok(Math.abs(audio - video) <= 0.1, `audio ${audio}, video ${video}`);
      const volume = spawnSync('ffmpeg', ['-hide_banner', '-i', join(dir, 'video.mp4'), '-af', 'volumedetect', '-vn', '-f', 'null', '-'], {encoding: 'utf8'});
      assert.ok(Number(volume.stderr.match(/max_volume: (-?[\d.]+) dB/)?.[1]) > -30, volume.stderr);
    }
  });

  test('check and render refuse a voice that no longer fits', async () => {
    const dir = videoFolder('stale', NARRATED);
    const refused = async (command: 'check' | 'render', reason: RegExp) => {
      const {status, output, stdout} = await run(command, dir, '--json');
      assert.equal(status, 1, output);
      const result = JSON.parse(stdout);
      assert.equal(result.ok, false);
      assert.match(result.error, reason);
      assert.match(result.error, /npm run voice/);
      assert.equal(readFileSync(join(dir, 'video.mp4'), 'utf8'), OLD);
    };
    putVoice(dir, 1.2);
    writeFileSync(join(dir, 'script.md'), scriptMd('Sampai nanti'));
    await refused('check', /script\.md or tts\.md changed/);
    await refused('render', /script\.md or tts\.md changed/);
    putVoice(dir, 1.2);
    writeFileSync(join(dir, 'voice.wav'), 'other');
    await refused('render', /voice\.wav does not belong/);
    rmSync(join(dir, 'voice.wav'));
    await refused('check', /voice\.wav is missing/);
    writeFileSync(join(dir, 'voice.json'), '{"version":');
    await refused('render', /missing or unreadable/);
  });

  test('a voice.wav without voice.json leaves the video silent', async () => {
    const dir = videoFolder('old-with-wav', code('return <div>Halo {frame}</div>;'));
    writeFileSync(join(dir, 'voice.wav'), 'not audio');
    const {status, output, stdout} = await run('render', dir);
    assert.equal(status, 0, output);
    assert.equal(stdout, `${join(dir, 'video.mp4')}\n`);
    assert.ok(Number.isNaN(media(join(dir, 'video.mp4')).audio));
  });

  test('check --json returns the problems as data', async () => {
    const dir = videoFolder('json', NARRATED);
    putVoice(dir, 1.2);
    const good = await run('check', dir, '--json');
    assert.equal(good.status, 0, good.output);
    const result = JSON.parse(good.stdout);
    assert.deepEqual([result.ok, result.folder, result.errors, result.warnings], [true, dir, 0, result.problems.length]);
    writeFileSync(join(dir, 'Video.tsx'), NARRATED.replace("'semuanya'", "'semua'"));
    const bad = await run('check', dir, '--json');
    assert.equal(bad.status, 1, bad.output);
    assert.match(JSON.parse(bad.stdout).problems[0].message, /at\("semua"\) in scene "open"/);
  });

  test('check --json lists errors of a video that runs', async () => {
    const dir = videoFolder('json-errors', code('return <div>{Math.random()}</div>;'));
    const {status, output, stdout} = await run('check', dir, '--json');
    assert.equal(status, 1, output);
    const result = JSON.parse(stdout);
    assert.deepEqual([result.ok, result.errors, result.problems[0].level], [false, 1, 'error']);
  });

  test('bad usage with --json is JSON too', async () => {
    for (const command of ['check', 'render'] as const) {
      for (const args of [['--json'], ['x', '--json', '--nope']]) {
        const {status, stdout} = await run(command, ...args);
        assert.equal(status, 2);
        assert.match(JSON.parse(stdout).error, /^Usage:/);
      }
    }
  });
});

const GOOD = `import {Camera, Canvas, Card, defineVideo, Label, progress, Text, useSeconds, type SceneProps} from 'motion-lab';
import {style} from './style';
const Open = ({sentences, at}: SceneProps) => <Text text={sentences[0].text} box={{x: 150, y: 400, w: 780, h: 200}} reveal={progress(useSeconds(), at('semuanya'), 0.4)} />;
const Pan = () => {
  const now = useSeconds();
  // The first label leaves the screen and the second one enters it.
  return <Canvas><Camera x={540 + 1500 * progress(now, 0.6, 0.4)}>
    <Card box={{x: 300, y: 800, w: 480, h: 140}}><Label text="Pertama" x={240} y={70} /></Card><Label text="Kedua" x={2040} y={900} />
  </Camera></Canvas>;
};
const Split = () => <Text text="setTimeout(() => fetch('/api'))" box={{x: 150, y: 500, w: 780, h: 200}} />;
export default defineVideo({style, scenes: [
  {id: 'open', durationSec: 2.5, sentences: [{atSec: 0.2, text: 'Halo semuanya'}], Component: Open},
  {id: 'pan', durationSec: 2, Component: Pan},
  {id: 'split', durationSec: 1, Component: Split},
]});`;

const BAD = `import {Canvas, Card, defineVideo, Label, Text} from 'motion-lab';
import {style} from './style';
const at = (left: number, top: number) => ({position: 'absolute', left, top, fontSize: 60, whiteSpace: 'nowrap'} as const);
const Fine = () => <div style={at(200, 600)}>Aman</div>;
export default defineVideo({style, scenes: [
  {id: 'open', durationSec: 1, Component: Fine},
  {id: 'clip', durationSec: 1, Component: () => <div style={{...at(200, 600), width: 100, overflow: 'hidden'}}>Teks kepotong</div>},
  {id: 'edge', durationSec: 1, Component: () => <div style={at(900, 600)}>Lewat pinggir layar</div>},
  {id: 'outside', durationSec: 1, Component: () => <div style={at(1300, 600)}>Di luar layar</div>},
  {id: 'font', durationSec: 1, Component: () => <div style={{...at(200, 600), fontFamily: 'monospace'}}>Font lain</div>},
  {id: 'long', durationSec: 1, Component: () => <Text text="Kalimat ini jelas nggak muat di kotak sekecil itu" box={{x: 200, y: 600, w: 120, h: 60}} />},
  {id: 'safe', durationSec: 1, Component: () => <div style={at(200, 1700)}>Ketutup tombol</div>},
  {id: 'overlap', durationSec: 1, Component: () => <><div style={at(200, 600)}>Satu dua tiga</div><div style={at(260, 610)}>Empat lima</div></>},
  {id: 'card', durationSec: 1, Component: () => <Canvas><Card box={{x: 300, y: 600, w: 120, h: 90}}><Label text="Kepanjangan" x={60} y={45} /></Card></Canvas>},
  {id: 'css', durationSec: 1, Component: () => <div style={{...at(200, 600), animation: 'geser 1s infinite'}}><style>{'@keyframes geser { to { margin-left: 50px } }'}</style>Gerak</div>},
  {id: 'image', durationSec: 1, Component: () => <img src="/ghost.png" />},
  {id: 'crash', durationSec: 1, Component: () => { throw new Error('boom'); }},
  {id: 'random', durationSec: 1, Component: () => <div style={at(200 + Math.random(), 600)}>Acak</div>},
  {id: 'phrase', durationSec: 1, Component: ({at}) => <div style={at('nggak ada') ? undefined : {}} />},
  {id: 'small', durationSec: 1, Component: () => <div style={{...at(200, 600), fontSize: 20}}>Kekecilan</div>},
  {id: 'shrunk', durationSec: 1, Component: () => <div style={{...at(200, 600), transform: 'scale(0.4)'}}>Diperkecil</div>},
  {id: 'scaled', durationSec: 1, Component: () => <div style={{...at(200, 600), scale: '0.4'}}>Disusutkan</div>},
  {id: 'svg', durationSec: 1, Component: () => <Canvas><g transform="translate(540 700) scale(0.4)"><Label text="Mungil" x={0} y={0} size={60} /></g></Canvas>},
  {id: 'zoom', durationSec: 1, Component: () => <div style={{position: 'absolute', inset: 0, transform: 'scale(0.5)'}}><Canvas><Label text="Jauh" x={540} y={900} size={48} /></Canvas></div>},
  {id: 'grown', durationSec: 1, Component: () => <Canvas><g transform="translate(540 700) scale(3)"><Label text="Besar" x={0} y={0} size={20} /></g></Canvas>},
  {id: 'hidden', durationSec: 1, Component: () => <Canvas><Label text="Tertutup" x={540} y={700} /><circle cx={540} cy={700} r={70} fill="#f00" /></Canvas>},
  {id: 'panel', durationSec: 1, Component: () => <><div style={at(200, 600)}>Ketiban panel</div><div style={{position: 'absolute', left: 200, top: 600, width: 260, height: 90, background: '#00f', pointerEvents: 'none'}} /></>},
  {id: 'behind', durationSec: 1, Component: () => <Canvas><rect x={340} y={660} width={400} height={80} fill="#ff0" /><Label text="Disorot" x={540} y={700} /></Canvas>},
  {id: 'glass', durationSec: 1, Component: () => <Canvas><Label text="Tembus" x={540} y={700} /><rect x={340} y={660} width={400} height={80} fill="#f00" opacity={0.3} /></Canvas>},
  {id: 'framed', durationSec: 1, Component: () => <Canvas><Label text="Dibingkai" x={540} y={700} /><rect x={340} y={660} width={400} height={80} fill="none" stroke="#000" strokeWidth={6} /></Canvas>},
  {id: 'struck', durationSec: 1, Component: () => <Canvas><Label text="Dicoret" x={540} y={700} /><path d="M340 700H740" stroke="#f00" strokeWidth={8} /></Canvas>},
  {id: 'undrawn', durationSec: 1, Component: () => <Canvas><Label text="Belum digambar" x={540} y={700} /><path d="M340 700H740" stroke="#f00" strokeWidth={80} strokeDasharray="400 400" strokeDashoffset={400} /></Canvas>},
  {id: 'end', durationSec: 1, Component: Fine},
]});`;

const BAD_REPORT = [
  /error \[clip 0s-1s, .*cut off by its container/,
  /error \[edge .*cut off by the edge of the screen/,
  /error \[outside .*outside the screen for the whole scene/,
  /warning \[font .*uses the font monospace/,
  /error \[long .*does not fit its box/,
  /warning \[safe .*outside the safe area/,
  /warning \[overlap .*overlaps/,
  /warning \[card .*sticks out of its card/,
  /error \[css .*CSS animation/,
  /error \[image .*ghost\.png/,
  /error \[crash 0s, video 11s\]: crashes: boom/,
  /error \[phrase .*at\("nggak ada"\) in scene "phrase"/,
  /error \[Video\.tsx:\d+\]: uses Math\.random/,
  /warning \[small .*smaller than 28px/,
  /warning \[shrunk .*smaller than 28px/,
  /warning \[scaled .*smaller than 28px/,
  /warning \[svg .*smaller than 28px/,
  /warning \[zoom .*smaller than 28px/,
  /warning \[hidden .*covered by an object/,
  /warning \[panel .*covered by an object/,
];
