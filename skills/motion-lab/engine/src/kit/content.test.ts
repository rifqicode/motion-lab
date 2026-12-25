import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {after, describe, test} from 'node:test';

const engine = join(import.meta.dirname, '../..');
const root = mkdtempSync(join(tmpdir(), 'motion-lab-test-'));
after(() => rmSync(root, {recursive: true, force: true}));

const OLD = 'previous video';
const videoFolder = (name: string, code: string) => {
  const dir = join(root, name);
  mkdirSync(dir);
  writeFileSync(join(dir, 'Video.tsx'), code);
  writeFileSync(join(dir, 'doodle.mp4'), OLD);
  return dir;
};
const run = (command: 'check' | 'render', dir: string) =>
  new Promise<{status: number | null; output: string}>((done) => {
    const child = spawn(process.execPath, [`${command}.ts`, dir], {cwd: engine});
    let output = '';
    child.stdout.on('data', (data) => (output += data));
    child.stderr.on('data', (data) => (output += data));
    child.on('close', (status) => done({status, output}));
  });
const code = (body: string, durationSec = '0.2') => `import {useCurrentFrame} from 'remotion';
import {defineVideo} from 'motion-lab';
const A = () => { const frame = useCurrentFrame(); ${body} };
export default defineVideo({theme: 'doodle', scenes: [{id: 'a', durationSec: ${durationSec}, Component: A}]});`;

// Two at a time: every render starts its own browser.
describe('video folder', {concurrency: 2}, () => {
  test('replaces the previous video', async () => {
    const dir = videoFolder('ok', code('return <div>Halo {frame}</div>;'));
    const {status, output} = await run('render', dir);
    assert.equal(status, 0, output);
    assert.ok(statSync(join(dir, 'doodle.mp4')).size > 1000);
    assert.deepEqual(readdirSync(dir).sort(), ['Video.tsx', 'doodle.mp4']);
  });

  test('keeps the previous video when a frame crashes', async () => {
    const dir = videoFolder('crash', code("if (frame > 2) throw new Error('boom'); return null;"));
    const {status, output} = await run('render', dir);
    assert.equal(status, 1);
    assert.match(output, /boom/);
    assert.equal(readFileSync(join(dir, 'doodle.mp4'), 'utf8'), OLD);
    assert.deepEqual(readdirSync(dir).sort(), ['Video.tsx', 'doodle.mp4']);
  });

  test('keeps the previous video when the code has a type error', async () => {
    const dir = videoFolder('types', code('return null;', "'x'"));
    const {status, output} = await run('render', dir);
    assert.equal(status, 1);
    assert.match(output, /Video\.tsx\(4,\d+\): error TS2322/);
    assert.equal(readFileSync(join(dir, 'doodle.mp4'), 'utf8'), OLD);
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

  for (const theme of ['blueprint', 'whiteboard']) {
    test(`check accepts the same video in ${theme}`, async () => {
      const {status, output} = await run('check', videoFolder(theme, GOOD.replace("theme: 'doodle'", `theme: '${theme}'`)));
      assert.equal(status, 0, output);
      assert.match(output, /no problems/);
    });
  }

  test('check names the scene of every kind of problem', async () => {
    const {status, output} = await run('check', videoFolder('bad', BAD));
    assert.equal(status, 1);
    for (const expected of BAD_REPORT) assert.match(output, expected);
    assert.doesNotMatch(output, /\[(open|end) /, 'the good scenes must not be reported');
  });
});

const GOOD = `import {Camera, Canvas, Caption, Card, defineVideo, Label, Presenter, progress, Text, useSeconds, type SceneProps} from 'motion-lab';
const Open = ({texts}: SceneProps) => <><Canvas><Presenter texts={texts} y={1250} /></Canvas><Caption texts={texts} box={{x: 150, y: 400, w: 780, h: 200}} /></>;
const Pan = () => {
  const now = useSeconds();
  // The first label leaves the screen and the second one enters it.
  return <Canvas><Camera x={540 + 1500 * progress(now, 0.6, 0.4)}>
    <Card box={{x: 300, y: 800, w: 480, h: 140}}><Label text="Pertama" x={240} y={70} /></Card><Label text="Kedua" x={2040} y={900} />
  </Camera></Canvas>;
};
const Split = () => <Text text="setTimeout(() => fetch('/api'))" box={{x: 150, y: 500, w: 780, h: 200}} />;
export default defineVideo({theme: 'doodle', scenes: [
  {id: 'open', durationSec: 2.5, texts: [{atSec: 0.2, text: 'Halo semuanya'}], Component: Open},
  {id: 'pan', durationSec: 2, Component: Pan},
  {id: 'split', durationSec: 1, Component: Split},
]});`;

const BAD = `import {Canvas, Card, defineVideo, Label, Presenter, Text} from 'motion-lab';
const at = (left: number, top: number) => ({position: 'absolute', left, top, fontSize: 60, whiteSpace: 'nowrap'} as const);
const Fine = () => <div style={at(200, 600)}>Aman</div>;
export default defineVideo({theme: 'doodle', scenes: [
  {id: 'open', durationSec: 1, Component: Fine},
  {id: 'clip', durationSec: 1, Component: () => <div style={{...at(200, 600), width: 100, overflow: 'hidden'}}>Teks kepotong</div>},
  {id: 'edge', durationSec: 1, Component: () => <div style={at(900, 600)}>Lewat pinggir layar</div>},
  {id: 'outside', durationSec: 1, Component: () => <div style={at(1300, 600)}>Di luar layar</div>},
  {id: 'missing', durationSec: 2, texts: [{atSec: 0, text: 'Lupa ditampilin'}], Component: Fine},
  {id: 'font', durationSec: 1, Component: () => <div style={{...at(200, 600), fontFamily: 'monospace'}}>Font lain</div>},
  {id: 'long', durationSec: 1, Component: () => <Text text="Kalimat ini jelas nggak muat di kotak sekecil itu" box={{x: 200, y: 600, w: 120, h: 60}} />},
  {id: 'safe', durationSec: 1, Component: () => <div style={at(200, 1700)}>Ketutup tombol</div>},
  {id: 'overlap', durationSec: 1, Component: () => <><div style={at(200, 600)}>Satu dua tiga</div><div style={at(260, 610)}>Empat lima</div></>},
  {id: 'card', durationSec: 1, Component: () => <Canvas><Card box={{x: 300, y: 600, w: 120, h: 90}}><Label text="Kepanjangan" x={60} y={45} /></Card></Canvas>},
  {id: 'reading', durationSec: 1, texts: [{atSec: 0, text: 'Aman'}], Component: Fine},
  {id: 'kid', durationSec: 1, Component: () => <Canvas><Presenter /></Canvas>},
  {id: 'css', durationSec: 1, Component: () => <div style={{...at(200, 600), animation: 'geser 1s infinite'}}><style>{'@keyframes geser { to { margin-left: 50px } }'}</style>Gerak</div>},
  {id: 'image', durationSec: 1, Component: () => <img src="/ghost.png" />},
  {id: 'crash', durationSec: 1, Component: () => { throw new Error('boom'); }},
  {id: 'random', durationSec: 1, Component: () => <div style={at(200 + Math.random(), 600)}>Acak</div>},
  {id: 'end', durationSec: 1, Component: Fine},
]});`;

const BAD_REPORT = [
  /error \[clip 0s-1s, .*cut off by its container/,
  /error \[edge .*cut off by the edge of the screen/,
  /error \[outside .*outside the screen for the whole scene/,
  /error \[missing .*never on screen/,
  /error \[font .*uses the font monospace/,
  /error \[long .*does not fit its box/,
  /warning \[safe .*outside the safe area/,
  /warning \[overlap .*overlaps/,
  /warning \[card .*sticks out of its card/,
  /warning \[reading .*needs 1\.5s to read/,
  /warning \[kid .*presenter/,
  /error \[css .*CSS animation/,
  /error \[image .*ghost\.png/,
  /error \[crash 0s, video 15s\]: crashes: boom/,
  /error \[Video\.tsx:\d+\]: uses Math\.random/,
];
