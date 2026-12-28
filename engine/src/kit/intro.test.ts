import assert from 'node:assert/strict';
import {test} from 'node:test';
import {defineVideo, withIntroScene, withOutroScene, type Intro, type VideoDef} from './defineVideo.ts';
import {mouthOpen} from './speech.ts';

const colors = {paper: '#fff', surface: '#fff', ink: '#000', muted: '#888', highlight: '#ff0', good: '#0f0', bad: '#f00', warn: '#fa0', info: '#00f'};
const style: VideoDef['style'] = {fonts: [{family: 'F', src: 'f.ttf'}], colors, strokeWidth: 4, Background: () => null};
const video = (intro?: object): VideoDef => ({style, intro: intro as Intro, scenes: [{id: 'a', durationSec: 5, Component: () => null}]});

test('defineVideo accepts a video without an intro', () => {
  assert.equal(defineVideo(video()).intro, undefined);
});

test('defineVideo keeps a valid intro', () => {
  const intro = {series: 'BUG', title: 'satu dua tiga empat lima enam tujuh delapan', bugs: 1};
  assert.deepEqual(defineVideo(video(intro)).intro, intro);
});

const invalid: [string, object, RegExp][] = [
  ['an unknown series', {series: 'NEWS', title: 'x'}, /intro\.series:/],
  ['a missing title', {series: 'BUG'}, /intro\.title:/],
  ['an empty title', {series: 'BUG', title: ' '}, /intro\.title:/],
  ['a title over 8 words', {series: 'BUG', title: '1 2 3 4 5 6 7 8 9'}, /intro\.title:/],
  ['no bugs', {series: 'BUG', title: 'x', bugs: 0}, /intro\.bugs:/],
  ['too many bugs', {series: 'BUG', title: 'x', bugs: 11}, /intro\.bugs:/],
  ['half a bug', {series: 'BUG', title: 'x', bugs: 1.5}, /intro\.bugs:/],
  ['an empty ticker', {series: 'BREAKING', title: 'x', ticker: ''}, /intro\.ticker:/],
  ['a version without v', {series: 'BUG', title: 'x', version: '1.0'}, /intro\.version:/],
  ['a zero duration', {series: 'BUG', title: 'x', durationSec: 0}, /intro\.durationSec:/],
];
for (const [name, intro, message] of invalid) {
  test(`defineVideo rejects ${name}`, () => assert.throws(() => defineVideo(video(intro)), message));
}

const Cover = () => null;
const ids = (intro: object | undefined, voiced: boolean) =>
  withIntroScene(defineVideo(video(intro)), Cover, voiced).scenes.map(({id, durationSec}) => [id, durationSec]);

test('the intro becomes the first scene, timed by the voice or by itself', () => {
  assert.deepEqual(ids({series: 'BUG', title: 'x'}, true), [['intro', undefined], ['a', 5]]);
  assert.deepEqual(ids({series: 'BUG', title: 'x', durationSec: 4}, false), [['intro', 4], ['a', 5]]);
  assert.deepEqual(ids(undefined, false), [['a', 5]]);
});

test('without a voice the intro needs a duration', () => {
  assert.throws(() => ids({series: 'BUG', title: 'x'}, false), /intro\.durationSec: is missing/);
});

test('the scene id "intro" is taken only when there is an intro', () => {
  const scenes = [{id: 'intro', durationSec: 5, Component: Cover}];
  assert.throws(() => defineVideo({...video({series: 'BUG', title: 'x'}), scenes}), /is taken by the intro/);
  defineVideo({...video(), scenes});
});

test('the mouth is open while a sentence is spoken and closed in pauses and silence', () => {
  const sentences = [{atSec: 1, endSec: 3, text: 'satu'}];
  const open = (now: number) => mouthOpen(now, sentences, [{start: 2, end: 2.4}], 5);
  assert.equal(open(0.5), 0);
  assert.equal(open(2.2), 0);
  assert.equal(open(3), 0);
  for (const now of [1, 1.5, 2.5]) assert.ok(open(now) > 0 && open(now) <= 1);
});

const outro = {lesson: 'satu', question: 'dua?'};
const closed = (extra: object = {}) => defineVideo({...video({series: 'BUG', title: 'x'}), outro: {...outro, ...extra}});

test('the outro becomes the last scene of a silent video', () => {
  assert.deepEqual(withOutroScene(closed(), Cover, false).scenes.map(({id, durationSec}) => [id, durationSec]), [['a', 5], ['outro', 6]]);
  assert.throws(() => withOutroScene(closed(), Cover, true), /not supported yet/);
});

test('defineVideo rejects an invalid outro', () => {
  assert.throws(() => closed({lesson: ' '}), /outro\.lesson:/);
  assert.throws(() => closed({question: '1 2 3 4 5 6 7 8 9 10 11 12 13'}), /outro\.question:/);
  assert.throws(() => closed({durationSec: 0}), /outro\.durationSec:/);
  assert.throws(() => defineVideo({...video(), outro}), /outro: needs an intro/);
});
