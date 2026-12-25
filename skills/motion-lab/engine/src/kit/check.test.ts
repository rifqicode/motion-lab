import assert from 'node:assert/strict';
import {test} from 'node:test';
import {findProblems, sampleFrames, sourceProblems, type Rect, type Sample} from './check.ts';

const sample = (frame: number, line: Rect): Sample => ({
  frame, shown: 'Halo', brokenImages: [], animations: 0, presenter: false,
  texts: [{text: 'Halo', lines: [line], font: 'F', clipped: false, tooLong: false, outsideCard: false}],
});
const INSIDE: Rect = [200, 600, 400, 660];
const EDGE: Rect = [1000, 600, 1200, 660];
const problems = (lines: Rect[]) =>
  findProblems({scenes: [{id: 'a', durationSec: lines.length / 2}], fps: 30, font: 'F', crashes: [], samples: lines.map((line, i) => sample(i * 15, line))});

test('a text that only passes the edge is not reported, one that stays there is', () => {
  assert.deepEqual(problems([INSIDE, EDGE, INSIDE, EDGE]), []);
  assert.deepEqual(problems([INSIDE, EDGE, EDGE, INSIDE]).map(({level, where}) => [level, where]), [['error', 'a 0.5s-1s, video 0.5s']]);
});

test('a text near the top or bottom of the screen is only outside the safe area', () => {
  for (const line of [[200, 40, 400, 100], [200, 1700, 400, 1760]] as Rect[]) {
    assert.deepEqual(problems([line, line]).map(({level, message}) => [level, message]), [['warning', '"Halo" is outside the safe area']]);
  }
});

test('sampleFrames stays inside each scene and covers short texts', () => {
  const frames = sampleFrames([{id: 'a', durationSec: 1, texts: [{atSec: 0.6, text: 'x'}, {atSec: 0.7, text: 'y'}]}, {id: 'b', durationSec: 0.2}], 30);
  assert.ok(frames.some((f) => f >= 18 && f < 21), String(frames));
  assert.deepEqual(frames.filter((f) => f >= 30), [30, 35]);
  assert.deepEqual(frames, [...new Set(frames)].sort((a, b) => a - b));
});

test('sourceProblems ignores comments and strings, but not template expressions', () => {
  const source = ["// Math.random()", "const a = 'fetch(x)';", '/* Date.now()', '*/', 'const b = `${Math.random()}`;', 'fetch("/api");'].join('\n');
  assert.deepEqual(sourceProblems('Video.tsx', source).map(({where}) => where), ['Video.tsx:5', 'Video.tsx:6']);
});
