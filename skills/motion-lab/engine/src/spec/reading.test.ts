import assert from 'node:assert/strict';
import {readdirSync, readFileSync} from 'node:fs';
import {test} from 'node:test';
import {readingWarnings} from './reading.ts';
import {parseSpec} from './schema.ts';

const specs = new URL('../../specs/', import.meta.url);
const load = (file: string) => parseSpec(JSON.parse(readFileSync(new URL(file, specs), 'utf8')));

for (const file of readdirSync(specs)) {
  test(`${file} is valid and leaves enough time to read`, () => assert.deepEqual(readingWarnings(load(file)), []));
}

const hook = (lines: {atSec: number; text: string}[], durationSec = 10) =>
  readingWarnings(parseSpec({version: 1, id: 'x', fps: 30, scenes: [{id: 'a', type: 'hook', title: 'x', durationSec, lines}]}));

test('warns when the next text or the scene end comes too soon', () => {
  const text = 'x'.repeat(32);
  assert.deepEqual(hook([{atSec: 1, text}, {atSec: 3, text}], 5), []);
  assert.match(hook([{atSec: 1, text}, {atSec: 2.9, text}]).join(), /^scenes\[0\]\.lines\[0\]\.text: has 1\.9s .* needs 2s/);
  assert.match(hook([{atSec: 1, text}], 2.5).join(), /has 1\.5s .* needs 2s/);
});

test('short texts still need the minimum time', () => {
  assert.match(hook([{atSec: 1, text: 'x'}], 2).join(), /needs 1\.5s/);
});

test('a cue without a note does not end the previous note', () => {
  const spec = load('cache-stampede.json');
  const scene = spec.scenes[2];
  assert.ok(scene.type === 'diagram');
  scene.cues[4].atSec = 3.5;
  assert.match(readingWarnings(spec).join(), /scenes\[2\]\.cues\[0\]\.note: has 1\.5s/);
});
