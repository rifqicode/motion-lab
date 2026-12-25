import assert from 'node:assert/strict';
import {test} from 'node:test';
import type {VoiceData, VoiceScene, VoiceSentence} from '../../tts/script.ts';
import {defineVideo, type SceneDef, type Video} from './defineVideo.ts';
import {timedVideo} from './narration.ts';
import {sceneRanges, totalFrames} from './timing.ts';

const sentence = (id: string, text: string, start: number, end: number, pauses: [number, number][] = []): VoiceSentence =>
  ({id, text, start, end, pauses: pauses.map(([from, to]) => ({start: from, end: to}))});
const scene = (number: number, start: number, end: number, sentences: VoiceSentence[]): VoiceScene => ({scene: number, start, end, sentences});
const voice = (...scenes: VoiceScene[]): VoiceData =>
  ({version: 1, voice: 'M1', durationSec: scenes.at(-1)!.end, fingerprint: '', audioSha256: '', scenes});
const narrated = (...texts: string[][]) =>
  defineVideo({theme: 'doodle', scenes: texts.map((t, i) => ({id: `s${i + 1}`, Component: () => null, texts: t}))});

const ONE = voice(scene(1, 0, 6, [sentence('01-1', 'satu dua tiga empat', 0.3, 5.3)]));
const cues = (data: VoiceData, ...texts: string[][]) => timedVideo(narrated(...texts), data).scenes.map((s) => s.texts!);
const starts = (data: VoiceData, ...texts: string[]) => cues(data, texts)[0].map(({atSec}) => atSec);

test('scenes, sentence starts, and speech ends come from the voice, relative to the scene', () => {
  const data = voice(
    scene(1, 0, 2.5, [sentence('01-1', 'Halo semuanya', 0.3, 2.1)]),
    scene(2, 2.5, 7.001, [sentence('02-1', 'Apa kabar?', 2.8, 4), sentence('02-2', 'Baik.', 4.5, 5.201)]),
  );
  const {scenes} = timedVideo(narrated(['Halo semuanya'], ['Apa kabar?', 'Baik.']), data);
  assert.deepEqual(scenes.map(({id, durationSec, texts}) => ({id, durationSec, texts})), [
    {id: 's1', durationSec: 2.5, texts: [{atSec: 0.3, endSec: 2.1, text: 'Halo semuanya'}]},
    {id: 's2', durationSec: 4.501, texts: [{atSec: 0.3, endSec: 1.5, text: 'Apa kabar?'}, {atSec: 2, endSec: 2.701, text: 'Baik.'}]},
  ]);
});

test('whitespace is normalized, and the text stays as written', () => {
  assert.equal(cues(ONE, ['  satu   dua\n', 'tiga empat '])[0][0].text, '  satu   dua\n');
});

test('a split inside a sentence is estimated from its character position', () => {
  // "tiga" starts after 9 of the 19 characters: 0.3 + 5 * 9 / 19
  assert.deepEqual(starts(ONE, 'satu dua', 'tiga empat'), [0.3, 2.668]);
});

test('a split moves to the end of a nearby pause, and speech stops where that pause begins', () => {
  const data = voice(scene(1, 0, 6, [sentence('01-1', 'satu dua tiga empat', 0.3, 5.3, [[2.6, 2.9]])]));
  assert.deepEqual(cues(data, ['satu dua', 'tiga empat'])[0].map(({atSec, endSec}) => [atSec, endSec]), [[0.3, 2.6], [2.9, 5.3]]);
  const far = voice(scene(1, 0, 6, [sentence('01-1', 'satu dua tiga empat', 0.3, 5.3, [[3.6, 3.9]])]));
  assert.deepEqual(cues(far, ['satu dua', 'tiga empat'])[0].map(({atSec, endSec}) => [atSec, endSec]), [[0.3, 5.3], [2.668, 5.3]]);
});

test('one pause moves only the closest split, and cues stay in order inside the sentence', () => {
  const data = voice(scene(1, 0, 6, [sentence('01-1', 'satu dua tiga empat', 0.3, 5.3, [[2.3, 2.5]])]));
  const times = starts(data, 'satu', 'dua', 'tiga', 'empat');
  assert.equal(times.filter((t) => t === 2.5).length, 1);
  assert.equal(times[2], 2.5);
  times.forEach((t, i) => assert.ok(t > (times[i - 1] ?? 0) && t < 5.3, `${times}`));
});

test('repeated words are told apart by their position', () => {
  const data = voice(scene(1, 0, 6, [sentence('01-1', 'lagi dan lagi dan lagi', 0, 4.4)]));
  assert.deepEqual(starts(data, 'lagi dan', 'lagi dan', 'lagi'), [0, 1.8, 3.6]);
});

const TWO = voice(scene(1, 0, 8, [sentence('01-1', 'satu dua tiga', 0.3, 3), sentence('01-2', 'empat lima', 3.5, 7)]));
const mismatches: [string, string[], RegExp][] = [
  ['a changed word', ['satu dua', 'tiga', 'empat limo'], /scene "s1", sentence 01-2: subtitle "empat limo".*"empat lima"/],
  ['changed punctuation', ['satu, dua tiga', 'empat lima'], /sentence 01-1/],
  ['a missing word', ['satu tiga', 'empat lima'], /sentence 01-1: subtitle "satu tiga"/],
  ['missing words at the end', ['satu dua tiga', 'empat'], /sentence 01-2: the subtitles stop before "lima"/],
  ['an extra word', ['satu dua tiga', 'empat lima', 'enam'], /scene "s1", sentence 01-2: subtitle "enam" comes after the narration/],
  ['an extra word after a sentence', ['satu dua tiga', 'empat lima enam'], /sentence 01-2: subtitle "empat lima enam" has words that are not in the narration/],
  ['a subtitle over two sentences', ['satu dua', 'tiga empat', 'lima'], /subtitle "tiga empat" spans two sentences, 01-1 and 01-2/],
  ['an empty subtitle', ['satu dua tiga', ' ', 'empat lima'], /scene "s1", sentence 01-2: texts\[1\] is empty/],
  ['no subtitles', [], /sentence 01-1: the subtitles stop before "satu dua tiga"/],
];
for (const [name, texts, message] of mismatches) {
  test(`the narration must be covered: ${name}`, () => assert.throws(() => timedVideo(narrated(texts), TWO), message));
}

test('the number of scenes must match', () => {
  assert.throws(() => timedVideo(narrated(['satu dua tiga empat'], ['lima']), ONE), /2 scenes in Video\.tsx, voice\.json has 1/);
});

test('a damaged voice.json is refused', () => {
  const texts = ['satu dua tiga empat'];
  const broken: unknown[] = [
    {version: 1},
    voice(scene(1, 0, NaN, ONE.scenes[0].sentences)),
    voice(scene(1, 1, 6, ONE.scenes[0].sentences)),
    voice(scene(1, 0, 4, ONE.scenes[0].sentences)),
    voice(scene(1, 0, 6, [])),
    voice(scene(1, 0, 6, [{id: '01-1', text: 'satu', start: 0.3, end: 1} as VoiceSentence])),
  ];
  for (const data of broken) assert.throws(() => timedVideo(narrated(texts), data as VoiceData), /voice\.json is damaged/);
});

const handWritten: Video = defineVideo({theme: 'doodle', scenes: [{id: 'a', durationSec: 4, Component: () => null, texts: [{atSec: 1, text: 'x'}]}]});

test('without a voice a video with hand-written times stays as it is', () => {
  assert.equal(timedVideo(handWritten, ''), handWritten);
});

test('without a voice, plain subtitles and a missing durationSec are explained', () => {
  assert.throws(() => timedVideo(narrated(['x']), ''), /durationSec: is missing[\s\S]*texts: plain strings need voice\.json/);
});

test('with a voice, hand-written times are refused', () => {
  assert.throws(() => timedVideo(handWritten, ONE), /durationSec: remove it[\s\S]*texts: write only the text/);
  const mixed = defineVideo({theme: 'doodle', scenes: [{id: 'a', durationSec: 4, Component: () => null, texts: ['satu dua tiga empat']}]} as unknown as Parameters<typeof defineVideo>[0]);
  assert.throws(() => timedVideo(mixed, ONE), /durationSec: remove it/);
});

test('another voice moves scenes, cues, and length without changing the video', () => {
  const video = narrated(['satu', 'dua'], ['tiga']);
  const at = (pace: number) => {
    const data = voice(
      scene(1, 0, 2 * pace, [sentence('01-1', 'satu dua', 0.2 * pace, 1.8 * pace)]),
      scene(2, 2 * pace, 3 * pace, [sentence('02-1', 'tiga', 2.2 * pace, 2.8 * pace)]),
    );
    const {scenes} = timedVideo(video, data);
    return {ranges: sceneRanges(scenes as Required<SceneDef>[], 30), cues: scenes.map((s) => s.texts!.map((t) => t.atSec)), frames: totalFrames(scenes as Required<SceneDef>[], 30)};
  };
  assert.deepEqual(at(1), {ranges: [{from: 0, durationInFrames: 60}, {from: 60, durationInFrames: 30}], cues: [[0.2, 1.2], [0.2]], frames: 90});
  assert.deepEqual(at(2), {ranges: [{from: 0, durationInFrames: 120}, {from: 120, durationInFrames: 60}], cues: [[0.4, 2.4], [0.4]], frames: 180});
});

test('many short scenes never drift from the audio', () => {
  const data = voice(...Array.from({length: 30}, (_, i) => scene(i + 1, i * 1.017, (i + 1) * 1.017, [sentence(`${i}-1`, 'x', i * 1.017, i * 1.017 + 0.5)].map((s) => s))));
  const {scenes} = timedVideo(narrated(...Array.from({length: 30}, () => ['x'])), {...data, scenes: data.scenes.map((s) => ({...s, start: Math.round(s.start * 1000) / 1000, end: Math.round(s.end * 1000) / 1000, sentences: s.sentences.map((x) => ({...x, start: Math.round(x.start * 1000) / 1000, end: Math.round(x.end * 1000) / 1000}))}))});
  sceneRanges(scenes as Required<SceneDef>[], 30).forEach(({from}, i) => assert.equal(from, Math.round(Math.round(i * 1017) / 1000 * 30)));
});

test('a split does not move past a pause that began before the previous cue', () => {
  const data = voice(scene(1, 0, 6, [sentence('01-1', 'satu dua tiga empat', 0.3, 5.3, [[1.5, 2.9]])]));
  cues(data, ['satu', 'dua', 'tiga empat'])[0].forEach(({atSec, endSec}) => assert.ok(endSec! > atSec, `${atSec} to ${endSec}`));
});
