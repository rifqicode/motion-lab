import assert from 'node:assert/strict';
import {test} from 'node:test';
import {defineVideo, readingWarnings, type SceneDef, type VideoDef} from './defineVideo.ts';

const scene = (over: Partial<SceneDef> = {}): SceneDef => ({id: 'a', durationSec: 5, Component: () => null, ...over});
const video = (over: Partial<VideoDef> = {}): VideoDef => ({theme: 'doodle', scenes: [scene()], ...over});

test('defineVideo accepts a valid video and fills in the fps', () => {
  assert.equal(defineVideo(video()).fps, 30);
  assert.equal(defineVideo(video({fps: 60})).fps, 60);
});

const invalid: [string, VideoDef, RegExp][] = [
  ['an unknown theme', video({theme: 'nope' as 'doodle'}), /theme: unknown theme "nope"/],
  ['an fps out of range', video({fps: 0}), /fps:/],
  ['no scenes', video({scenes: []}), /scenes: needs at least one/],
  ['a duplicate scene id', video({scenes: [scene(), scene()]}), /scenes\[1\]\.id: duplicate id "a"/],
  ['a zero duration', video({scenes: [scene({durationSec: 0})]}), /scenes\[0\]\.durationSec/],
  ['a NaN duration', video({scenes: [scene({durationSec: NaN})]}), /scenes\[0\]\.durationSec/],
  ['a missing component', video({scenes: [scene({Component: undefined})]}), /scenes\[0\]\.Component/],
  ['a text after the scene ends', video({scenes: [scene({texts: [{atSec: 5, text: 'x'}]})]}), /texts\[0\]\.atSec/],
  ['an empty text', video({scenes: [scene({texts: [{atSec: 1, text: ' '}]})]}), /texts\[0\]\.text: is empty/],
];
for (const [name, input, message] of invalid) {
  test(`defineVideo rejects ${name}`, () => assert.throws(() => defineVideo(input), message));
}

test('defineVideo reports every problem at once', () => {
  assert.throws(() => defineVideo(video({fps: 1, scenes: [scene({durationSec: -1})]})), /fps:[\s\S]*durationSec:/);
});

test('readingWarnings compares each text with the next one, in playback order', () => {
  const texts = [{atSec: 3, text: 'kedua'}, {atSec: 2, text: 'pertama'}];
  assert.deepEqual(readingWarnings([scene({texts})]).map(({scene: id, atSec}) => [id, atSec]), [['a', 2]]);
  assert.deepEqual(readingWarnings([scene({texts: [{atSec: 1, text: 'cukup'}]}), scene({texts: undefined})]), []);
});

test('readingWarnings only reports a spoken text when it flashes by', () => {
  const text = 'dua transfer yang jalan barengan';
  const at = (endSec?: number) => [{atSec: 0, endSec, text}, {atSec: 0.7, endSec, text}, {atSec: 1.3, endSec, text}];
  const warned = (endSec?: number) => readingWarnings([scene({durationSec: 3, texts: at(endSec)})]).map(({atSec}) => atSec);
  assert.deepEqual(warned(3), [0.7]);
  assert.deepEqual(warned(), [0, 0.7, 1.3]);
});
