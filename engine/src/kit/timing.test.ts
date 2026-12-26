import assert from 'node:assert/strict';
import {test} from 'node:test';
import {sceneRanges, totalFrames} from './timing.ts';

test('scene ranges stay contiguous with fractional durations', () => {
  const scenes = [{durationSec: 1.55}, {durationSec: 1.55}, {durationSec: 1.55}];
  const ranges = sceneRanges(scenes, 30);
  ranges.slice(1).forEach((r, i) => assert.equal(r.from, ranges[i].from + ranges[i].durationInFrames));
  assert.equal(totalFrames(scenes, 30), Math.round(4.65 * 30));
});
