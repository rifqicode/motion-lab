import assert from 'node:assert/strict';
import {test} from 'node:test';
import type {VoiceData, VoiceScene, VoiceSentence} from '../../tts/script.ts';
import {defineVideo, type Video} from './defineVideo.ts';
import {timedVideo} from './narration.ts';
import {sceneRanges, totalFrames} from './timing.ts';

const sentence = (id: string, text: string, start: number, end: number, pauses: [number, number][] = []): VoiceSentence =>
  ({id, text, start, end, pauses: pauses.map(([from, to]) => ({start: from, end: to}))});
const scene = (number: number, start: number, end: number, sentences: VoiceSentence[]): VoiceScene => ({scene: number, start, end, sentences});
const voice = (...scenes: VoiceScene[]): VoiceData =>
  ({version: 1, voice: 'M1', durationSec: scenes.at(-1)!.end, fingerprint: '', audioSha256: '', scenes});
const style: Video['style'] = {
  fonts: [{family: 'F', src: 'f.ttf'}],
  colors: {paper: '#fff', surface: '#fff', ink: '#000', muted: '#888', highlight: '#ff0', good: '#0f0', bad: '#f00', warn: '#fa0', info: '#00f'},
  strokeWidth: 4,
  Background: () => null,
};
const narrated = (count = 1) =>
  defineVideo({style, scenes: Array.from({length: count}, (_, i) => ({id: `s${i + 1}`, Component: () => null}))});

const ONE = voice(scene(1, 0, 6, [sentence('01-1', 'satu dua tiga empat', 0.3, 5.3)]));
const sceneOf = (data: VoiceData) => timedVideo(narrated(), data).scenes[0];
const paused = (from: number, to: number) => voice(scene(1, 0, 6, [sentence('01-1', 'satu dua tiga empat', 0.3, 5.3, [[from, to]])]));

test('scenes and sentences come from the voice, relative to the scene', () => {
  const data = voice(
    scene(1, 0, 2.5, [sentence('01-1', 'Halo semuanya', 0.3, 2.1)]),
    scene(2, 2.5, 7.001, [sentence('02-1', 'Apa kabar?', 2.8, 4), sentence('02-2', 'Baik.', 4.5, 5.201)]),
  );
  const {scenes} = timedVideo(narrated(2), data);
  assert.deepEqual(scenes.map(({id, durationSec, sentences}) => ({id, durationSec, sentences})), [
    {id: 's1', durationSec: 2.5, sentences: [{atSec: 0.3, endSec: 2.1, text: 'Halo semuanya'}]},
    {id: 's2', durationSec: 4.501, sentences: [{atSec: 0.3, endSec: 1.5, text: 'Apa kabar?'}, {atSec: 2, endSec: 2.701, text: 'Baik.'}]},
  ]);
  assert.equal(scenes[1].at('baik'), 2);
});

test('a VoxCPM voice name is accepted', () => {
  assert.equal(sceneOf({...ONE, voice: 'voxcpm:soft'}).durationSec, 6);
});

test('at() estimates a time from the character position, rounded to milliseconds', () => {
  // "tiga" starts after 9 of the 19 characters: 0.3 + 5 * 9 / 19
  assert.equal(sceneOf(ONE).at('tiga'), 2.668);
  assert.equal(sceneOf(ONE).at('satu'), 0.3);
});

test('at() ignores case and spacing, and matches next to punctuation', () => {
  const {at} = sceneOf(voice(scene(1, 0, 6, [sentence('01-1', 'Halo,  semua. Apa kabar?', 0, 4.6)])));
  assert.equal(at(' HALO, semua '), 0);
  assert.equal(at('semua'), 1.2);
});

test('at() starts the word after a pause at its end, and fits the other words around it', () => {
  assert.equal(sceneOf(paused(2.6, 2.9)).at('tiga'), 2.9);
  // The pause is before "empat", 14 characters in: 0.3 + 3.3 * 9 / 14
  assert.equal(sceneOf(paused(3.6, 3.9)).at('tiga'), 2.421);
  assert.equal(sceneOf(paused(3.6, 3.9)).at('empat'), 3.9);
});

test('at() ignores a pause that is far from every word start', () => {
  const {at} = sceneOf(paused(0.5, 0.8));
  assert.deepEqual([at('satu'), at('tiga')], [0.3, 2.668]);
});

test('at() gives a pause to one phrase only, preferably after punctuation', () => {
  const {at} = sceneOf(voice(scene(1, 0, 5, [
    sentence('01-1', 'Jawabannya lewat API, pintu resmi buat satu program ngomong ke program lain.', 0.3, 4.62, [[1.7, 2.04]]),
  ])));
  assert.equal(at('pintu resmi'), 2.04);
  assert.ok(at('buat satu') > at('resmi') && at('resmi') > 2.04);
});

test('at() keeps the words of a sentence with several pauses in order', () => {
  const text = 'Jadi API itu bukan cuma URL, tapi kontrak: apa yang boleh diminta, dan apa yang bakal dibalikin.';
  const {at} = sceneOf(voice(scene(1, 0, 7, [sentence('01-1', text, 0.3, 6.58, [[2.26, 2.6], [3.2, 3.78], [4.86, 5.14]])])));
  assert.deepEqual([at('tapi kontrak'), at('apa yang boleh'), at('dan apa')], [2.6, 3.78, 5.14]);
  const words = text.split(' ');
  const times = words.map((_, i) => at(words.slice(i).join(' ')));
  times.slice(1).forEach((time, i) => assert.ok(time > times[i], `${words[i + 1]} is not after ${words[i]}`));
});

const TWO = voice(scene(1, 0, 8, [sentence('01-1', 'satu dua tiga', 0.3, 3), sentence('01-2', 'lagi lagi lagi dua', 3.5, 7)]));
const refused: [string, string, RegExp][] = [
  ['an empty phrase', ' ', /at\(" "\) in scene "s1": the phrase is empty/],
  ['a missing phrase', 'empat', /at\("empat"\) in scene "s1": is not in the narration/],
  ['part of a word', 'sat', /is not in the narration/],
  ['a phrase used twice', 'dua', /at\("dua"\) in scene "s1": occurs 2 times/],
  ['overlapping occurrences', 'lagi lagi', /occurs 2 times/],
  ['a phrase over two sentences', 'tiga lagi', /at\("tiga lagi"\) in scene "s1": spans two sentences/],
];
for (const [name, phrase, message] of refused) {
  test(`at() refuses ${name}`, () => assert.throws(() => sceneOf(TWO).at(phrase), message));
}

test('the number of scenes must match', () => {
  assert.throws(() => timedVideo(narrated(2), ONE), /2 scenes in Video\.tsx, voice\.json has 1/);
});

test('a damaged voice.json is refused', () => {
  const broken: unknown[] = [
    {version: 1},
    voice(scene(1, 0, NaN, ONE.scenes[0].sentences)),
    voice(scene(1, 1, 6, ONE.scenes[0].sentences)),
    voice(scene(1, 0, 4, ONE.scenes[0].sentences)),
    voice(scene(1, 0, 6, [])),
    voice(scene(1, 0, 6, [{id: '01-1', text: 'satu', start: 0.3, end: 1} as VoiceSentence])),
  ];
  for (const data of broken) assert.throws(() => timedVideo(narrated(), data as VoiceData), /voice\.json is damaged/);
});

const handWritten: Video = defineVideo({style, scenes: [
  {id: 'a', durationSec: 8, Component: () => null, sentences: [{atSec: 1, text: 'satu dua'}, {atSec: 5, text: 'tiga empat'}]},
  {id: 'b', durationSec: 2, Component: () => null},
]});

test('without a voice, at() runs a sentence up to the next one or the end of the scene', () => {
  const [a, b] = timedVideo(handWritten, '').scenes;
  assert.deepEqual([a.at('dua'), a.at('empat')], [3.5, 6.5]);
  assert.deepEqual(b.sentences, []);
  assert.throws(() => b.at('x'), /scene "b": is not in the narration/);
});

test('without a voice, a missing durationSec is explained', () => {
  assert.throws(() => timedVideo(narrated(), ''), /durationSec: is missing/);
});

test('with a voice, hand-written times and sentences are refused', () => {
  assert.throws(() => timedVideo(handWritten, ONE), /durationSec: remove it[\s\S]*sentences: remove it/);
});

test('another voice moves scenes, phrases, and length without changing the video', () => {
  const video = narrated(2);
  const at = (pace: number) => {
    const data = voice(
      scene(1, 0, 2 * pace, [sentence('01-1', 'satu dua', 0.2 * pace, 1.8 * pace)]),
      scene(2, 2 * pace, 3 * pace, [sentence('02-1', 'tiga', 2.2 * pace, 2.8 * pace)]),
    );
    const {scenes} = timedVideo(video, data);
    return {ranges: sceneRanges(scenes, 30), phrases: [scenes[0].at('dua'), scenes[1].at('tiga')], frames: totalFrames(scenes, 30)};
  };
  assert.deepEqual(at(1), {ranges: [{from: 0, durationInFrames: 60}, {from: 60, durationInFrames: 30}], phrases: [1.2, 0.2], frames: 90});
  assert.deepEqual(at(2), {ranges: [{from: 0, durationInFrames: 120}, {from: 120, durationInFrames: 60}], phrases: [2.4, 0.4], frames: 180});
});

test('many short scenes never drift from the audio', () => {
  const ms = (sec: number) => Math.round(sec * 1000) / 1000;
  const data = voice(...Array.from({length: 30}, (_, i) =>
    scene(i + 1, ms(i * 1.017), ms((i + 1) * 1.017), [sentence(`${i}-1`, 'x', ms(i * 1.017), ms(i * 1.017 + 0.5))])));
  sceneRanges(timedVideo(narrated(30), data).scenes, 30).forEach(({from}, i) => assert.equal(from, Math.round(Math.round(i * 1017) / 1000 * 30)));
});
