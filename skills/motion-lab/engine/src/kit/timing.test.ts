import assert from 'node:assert/strict';
import {test} from 'node:test';
import {sceneRanges, sinceLatest, speechLevel, totalFrames} from './timing.ts';

test('scene ranges stay contiguous with fractional durations', () => {
  const scenes = [{durationSec: 1.55}, {durationSec: 1.55}, {durationSec: 1.55}];
  const ranges = sceneRanges(scenes, 30);
  ranges.slice(1).forEach((r, i) => assert.equal(r.from, ranges[i].from + ranges[i].durationInFrames));
  assert.equal(totalFrames(scenes, 30), Math.round(4.65 * 30));
});

test('speech runs while a text is read and stops in the pauses', () => {
  const texts = [{atSec: 1, text: 'x'.repeat(16)}, {atSec: 3, text: 'x'.repeat(16)}];
  assert.deepEqual([0, 1.5, 2.5, 3.5, 4.5].map((sec) => speechLevel(texts, sec)), [0, 1, 0, 1, 0]);
});

test('time since the latest text restarts with each text', () => {
  const texts = [{atSec: 3}, {atSec: 1}];
  assert.deepEqual([0, 1, 2.5, 3.5].map((sec) => sinceLatest(texts, sec)), [Infinity, 0, 1.5, 0.5]);
});

test('with a voice, speech follows the end of the cue instead of the reading speed', () => {
  const texts = [{atSec: 1, endSec: 4, text: 'x'}, {atSec: 5, endSec: 5.5, text: 'x'.repeat(48)}];
  assert.deepEqual([3.5, 4.5, 5.25, 6].map((sec) => speechLevel(texts, sec)), [1, 0, 1, 0]);
});
