import assert from 'node:assert/strict';
import {test} from 'node:test';
import {findProblems, sampleFrames, type Rect, type Sample} from './check.ts';

const sample = (frame: number, line: Rect): Sample => ({
  frame, brokenImages: [], animations: 0,
  texts: [{text: 'Halo', lines: [line], font: 'F', clipped: false, tooLong: false, outsideCard: false}],
});
const INSIDE: Rect = [200, 600, 400, 660];
const EDGE: Rect = [1000, 600, 1200, 660];
const problems = (lines: Rect[]) =>
  findProblems({scenes: [{id: 'a', durationSec: lines.length / 2}], fps: 30, fonts: ['F'], crashes: [], samples: lines.map((line, i) => sample(i * 15, line))});

test('a text that only passes the edge is not reported, one that stays there is', () => {
  assert.deepEqual(problems([INSIDE, EDGE, INSIDE, EDGE]), []);
  assert.deepEqual(problems([INSIDE, EDGE, EDGE, INSIDE]).map(({level, where}) => [level, where]), [['error', 'a 0.5s-1s, video 0.5s']]);
});

test('a text near the top or bottom of the screen is only outside the safe area', () => {
  for (const line of [[200, 40, 400, 100], [200, 1700, 400, 1760]] as Rect[]) {
    assert.deepEqual(problems([line, line]).map(({level, message}) => [level, message]), [['warning', '"Halo" is outside the safe area']]);
  }
});

test('every font of the style is accepted, and any other is a warning', () => {
  const texts = ['F', 'Mono', 'serif'].map((font, i) => ({...sample(0, INSIDE).texts[0], text: font, font, lines: [[200, 600 + i * 100, 400, 660 + i * 100] as Rect]}));
  const found = findProblems({scenes: [{id: 'a', durationSec: 0.5}], fps: 30, fonts: ['F', 'Mono'], crashes: [], samples: [{...sample(0, INSIDE), texts}]});
  assert.deepEqual(found.map(({level, message}) => [level, message]), [['warning', '"serif" uses the font serif, the style has F, Mono']]);
});

test('sampleFrames stays inside each scene and covers short sentences', () => {
  const frames = sampleFrames([{id: 'a', durationSec: 1, sentences: [{atSec: 0.6, text: 'x'}, {atSec: 0.7, text: 'y'}]}, {id: 'b', durationSec: 0.2}], 30);
  assert.ok(frames.some((f) => f >= 18 && f < 21), String(frames));
  assert.deepEqual(frames.filter((f) => f >= 30), [30, 35]);
  assert.deepEqual(frames, [...new Set(frames)].sort((a, b) => a - b));
});
