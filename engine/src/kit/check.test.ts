import assert from 'node:assert/strict';
import {test} from 'node:test';
import {contrastProblems, findProblems, sampleFrames, type Rect, type Sample} from './check.ts';

const sample = (frame: number, line: Rect): Sample => ({
  frame, brokenImages: [], animations: 0,
  texts: [{text: 'Halo', lines: [line], font: 'F', size: 48, covered: 0, clipped: false, tooLong: false, outsideCard: false}],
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

test('a text under 28px that stays is a warning', () => {
  const found = (sizes: number[]) =>
    findProblems({scenes: [{id: 'a', durationSec: sizes.length / 2}], fps: 30, fonts: ['F'], crashes: [], samples: sizes.map((size, i) => {
      const seen = sample(i * 15, INSIDE);
      return {...seen, texts: [{...seen.texts[0], size}]};
    })}).map(({level, message}) => [level, message]);
  assert.deepEqual(found([48, 20, 48, 48]), []);
  assert.deepEqual(found([28, 27.6, 28, 28]), []);
  assert.deepEqual(found([20, 24, 48, 48]), [['warning', '"Halo" is smaller than 28px']]);
});

test('a small text is reported once for the whole video', () => {
  const samples = [0, 15, 30, 45, 60, 75].map((frame) => {
    const seen = sample(frame, INSIDE);
    return {...seen, texts: [{...seen.texts[0], size: 20}]};
  });
  const found = findProblems({scenes: ['a', 'b', 'c'].map((id) => ({id, durationSec: 1})), fps: 30, fonts: ['F'], crashes: [], samples});
  assert.deepEqual(found.map(({where, message}) => [where, message]), [['a 0s-0.5s, video 0s', '"Halo" is smaller than 28px, also in b, c']]);
  assert.deepEqual(Object.keys(found[0]).sort(), ['level', 'message', 'where']);
});

test('text colors with too little contrast are warnings', () => {
  const colors = {paper: '#fff', surface: '#FFFFFF', ink: '#000', muted: '#767676', highlight: '#ff0', good: '#0f0', bad: '#f00', warn: '#fa0', info: '#00f'};
  assert.deepEqual(contrastProblems(colors), []);
  assert.deepEqual(contrastProblems({...colors, muted: '#999', highlight: 'yellow'}).map(({message}) => message), [
    'style.colors.ink on highlight: contrast not checked, use #rgb or #rrggbb',
    'style.colors.muted on paper: contrast is 2.84:1, needs 3:1',
    'style.colors.muted on surface: contrast is 2.84:1, needs 3:1',
  ]);
});

test('sampleFrames stays inside each scene and covers short sentences', () => {
  const frames = sampleFrames([{id: 'a', durationSec: 1, sentences: [{atSec: 0.6, text: 'x'}, {atSec: 0.7, text: 'y'}]}, {id: 'b', durationSec: 0.2}], 30);
  assert.ok(frames.some((f) => f >= 18 && f < 21), String(frames));
  assert.deepEqual(frames.filter((f) => f >= 30), [30, 35]);
  assert.deepEqual(frames, [...new Set(frames)].sort((a, b) => a - b));
});
