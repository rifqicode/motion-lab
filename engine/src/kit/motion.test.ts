import assert from 'node:assert/strict';
import {test} from 'node:test';
import {along, drawn, progress} from './motion.ts';

test('progress is exact at and outside its ends', () => {
  assert.deepEqual([0, 1, 3, 9].map((now) => progress(now, 1, 2)), [0, 0, 1, 1]);
  assert.deepEqual([0.9, 1].map((now) => progress(now, 1, 0)), [0, 1]);
});

test('along moves at constant speed over all points', () => {
  const points = [{x: 0, y: 0}, {x: 100, y: 0}, {x: 100, y: 300}];
  assert.deepEqual(along(points, 0.25), {x: 100, y: 0, angle: 0});
  assert.deepEqual(along(points, 0.5), {x: 100, y: 100, angle: 90});
  assert.deepEqual(along(points, 2), {x: 100, y: 300, angle: 90});
});

test('along handles repeated points and rejects an empty line', () => {
  assert.deepEqual(along([{x: 5, y: 5}, {x: 5, y: 5}], 0.5), {x: 5, y: 5, angle: 0});
  assert.throws(() => along([], 0), /at least one point/);
});

test('drawn hides a shape that has not started', () => {
  assert.deepEqual(drawn(0), {opacity: 0});
  assert.deepEqual(drawn(1), {});
});
