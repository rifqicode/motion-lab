import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import {parseSpec} from './schema.ts';
import {cueFrames, sceneRanges, sinceLatest, speechLevel, totalFrames} from './timing.ts';

const loadAll = () => JSON.parse(readFileSync(new URL('../../specs/cache-stampede.json', import.meta.url), 'utf8'));
const loadOnly = (type: string) => {
  const spec = loadAll();
  return {...spec, scenes: spec.scenes.filter((s: any) => s.type === type)};
};
const load = () => loadOnly('diagram');

test('accepts the sample spec', () => {
  assert.deepEqual(parseSpec(loadAll()).scenes.map((s) => s.type), ['hook', 'hook', 'diagram', 'comparison', 'hook']);
});

const invalid: [string, (spec: any) => void, RegExp][] = [
  ['missing field', (s) => delete s.scenes[0].title, /scenes\[0\]\.title/],
  ['unknown field', (s) => (s.scenes[0].color = 'red'), /scenes\[0\].*color/],
  ['no scenes', (s) => (s.scenes = []), /- scenes:/],
  ['unknown scene type', (s) => (s.scenes[0].type = 'nope'), /scenes\[0\]\.type/],
  ['duplicate scene id', (s) => s.scenes.push(s.scenes[0]), /scenes\[1\]\.id: duplicate id "stampede"/],
  ['duplicate node id', (s) => s.scenes[0].nodes.push(s.scenes[0].nodes[0]), /nodes\[3\]\.id: duplicate id "client"/],
  ['unknown edge node', (s) => (s.scenes[0].edges[0].from = 'ghost'), /edges\[0\]\.from: unknown node "ghost"/],
  ['edge skipping a node', (s) => (s.scenes[0].edges[0].to = 'db'), /edges\[0\]: must connect/],
  ['cue at scene end', (s) => (s.scenes[0].cues[0].atSec = 16), /cues\[0\]\.atSec: must be before/],
  ['negative cue', (s) => (s.scenes[0].cues[0].atSec = -1), /cues\[0\]\.atSec/],
  ['request with a target instead of a path', (s) => (s.scenes[0].cues[0] = {atSec: 2, action: 'send', target: 'cache'}), /cues\[0\]\.path/],
  ['cue before its edge is drawn', (s) => (s.scenes[0].cues[0].atSec = 0), /cues\[0\]\.atSec: "cache" is not drawn before 1\.4s/],
  ['cue before its node is drawn', (s) => (s.scenes[0].cues[7].atSec = 1), /cues\[7\]\.atSec: "db" is not drawn before 1\.8s/],
  ['characters missing from the fonts', (s) => (s.scenes[0].title = 'Cache \u2192 DB'), /title: use plain text/],
  ['label too long', (s) => (s.scenes[0].nodes[0].label = 'x'.repeat(17)), /nodes\[0\]\.label/],
];
for (const [name, mutate, expected] of invalid) {
  test(`rejects ${name}`, () => {
    const spec = load();
    mutate(spec);
    assert.throws(() => parseSpec(spec), expected);
  });
}

const invalidByType: [string, string, (scene: any) => void, RegExp][] = [
  ['hook', 'no lines', (s) => (s.lines = []), /scenes\[0\]\.lines/],
  ['hook', 'too many lines', (s) => (s.lines = Array(4).fill(s.lines[0])), /scenes\[0\]\.lines/],
  ['hook', 'line too long', (s) => (s.lines[0].text = 'x'.repeat(61)), /lines\[0\]\.text/],
  ['hook', 'line at scene end', (s) => (s.lines[0].atSec = s.durationSec), /lines\[0\]\.atSec: must be before/],
  ['hook', 'action without visual', (s) => delete s.visual, /lines\[0\]\.action: "flood" needs a "visual"/],
  ['hook', 'action before the visual is drawn', (s) => (s.lines[0].atSec = 0.5), /lines\[0\]\.atSec: an action must not start/],
  ['hook', 'expire on a visual that is not a cache', (s) => ((s.lines[0].action = 'expire'), (s.visual.kind = 'client')), /"expire" needs a "cache" visual/],
  ['hook', 'a repeated action', (s) => s.lines.push({...s.lines[0], atSec: 3}), /lines\[1\]\.action: "flood" can be used once/],
  ['hook', 'an unknown pose', (s) => (s.pose = 'dance'), /scenes\[0\]\.pose/],
  ['hook', 'expire after flood', (s) => s.lines.push({atSec: 3, text: 'x', action: 'expire'}), /"expire" must come before "flood"/],
  ['comparison', 'a single panel', (s) => s.panels.pop(), /scenes\[0\]\.panels/],
  ['comparison', 'duplicate panel id', (s) => (s.panels[1].id = s.panels[0].id), /panels\[1\]\.id: duplicate id/],
  ['comparison', 'panel at scene end', (s) => (s.panels[1].atSec = s.durationSec), /panels\[1\]\.atSec: must be before/],
  ['comparison', 'cue at scene end', (s) => (s.cues[0].atSec = s.durationSec), /cues\[0\]\.atSec: must be before/],
  ['comparison', 'unknown panel', (s) => (s.cues[0].target = 'ghost'), /cues\[0\]\.target: unknown panel "ghost"/],
  ['comparison', 'cue before its panel', (s) => (s.cues[0].atSec = 0), /cues\[0\]\.atSec: must be at least 1s after panel/],
  ['comparison', 'reply without coalesce', (s) => (s.cues = s.cues.filter((c: any) => c.action !== 'coalesce')), /"reply" must directly follow a "coalesce"/],
  ['comparison', 'flood between coalesce and reply', (s) => s.cues.push({atSec: 7.2, action: 'flood', target: 'with'}), /cues\[3\]\.action: "reply" must directly follow/],
  ['comparison', 'reply before the request arrives', (s) => (s.cues[3].atSec = 6.1), /cues\[3\]\.atSec: must be at least 1s after "coalesce"/],
];
for (const [type, name, mutate, expected] of invalidByType) {
  test(`rejects ${type} with ${name}`, () => {
    const spec = loadOnly(type);
    mutate(spec.scenes[0]);
    assert.throws(() => parseSpec(spec), expected);
  });
}

test('rejects empty input', () => {
  for (const input of [undefined, null, {}]) assert.throws(() => parseSpec(input), /Invalid scene spec/);
});

test('scene ranges stay contiguous with fractional durations', () => {
  const scenes = [{durationSec: 1.55}, {durationSec: 1.55}, {durationSec: 1.55}];
  const ranges = sceneRanges(scenes, 30);
  ranges.slice(1).forEach((r, i) => assert.equal(r.from, ranges[i].from + ranges[i].durationInFrames));
  assert.equal(totalFrames(scenes, 30), Math.round(4.65 * 30));
});

test('cues are sorted, keep spec order on ties and stay inside the scene', () => {
  const cues = [{atSec: 1.999, n: 'c'}, {atSec: 1, n: 'a'}, {atSec: 1, n: 'b'}];
  assert.deepEqual(cueFrames(cues, 30, 60).map((c) => [c.n, c.frame]), [['a', 30], ['b', 30], ['c', 59]]);
});

test('speech runs while a text is read and stops in the pauses', () => {
  const texts = [{atSec: 1, text: 'x'.repeat(16)}, {atSec: 3, text: 'x'.repeat(16)}];
  assert.deepEqual([0, 1.5, 2.5, 3.5, 4.5].map((sec) => speechLevel(texts, sec)), [0, 1, 0, 1, 0]);
});

test('time since the latest text restarts with each text', () => {
  const texts = [{atSec: 3}, {atSec: 1}];
  assert.deepEqual([0, 1, 2.5, 3.5].map((sec) => sinceLatest(texts, sec)), [Infinity, 0, 1.5, 0.5]);
});
