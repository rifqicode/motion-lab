import assert from 'node:assert/strict';
import {test} from 'node:test';
import {defineVideo, type SceneDef, type VideoDef} from './defineVideo.ts';

const colors = {paper: '#fff', surface: '#fff', ink: '#000', muted: '#888', highlight: '#ff0', good: '#0f0', bad: '#f00', warn: '#fa0', info: '#00f'};
const style: VideoDef['style'] = {fonts: [{family: 'F', src: 'f.ttf'}], colors, strokeWidth: 4, Background: () => null};
const styled = (over: object) => video({style: {...style, ...over}});
const scene = (over: Partial<SceneDef> = {}): SceneDef => ({id: 'a', durationSec: 5, Component: () => null, ...over});
const video = (over: Partial<VideoDef> = {}): VideoDef => ({style, scenes: [scene()], ...over});

test('defineVideo accepts a valid video and fills in the fps', () => {
  assert.equal(defineVideo(video()).fps, 30);
  assert.equal(defineVideo(video({fps: 60})).fps, 60);
});

const invalid: [string, VideoDef, RegExp][] = [
  ['a missing style', video({style: undefined}), /style: is missing/],
  ['an empty style', video({style: {} as VideoDef['style']}), /style\.fonts:[\s\S]*style\.colors\.paper:[\s\S]*style\.strokeWidth:[\s\S]*style\.Background:/],
  ['a style without fonts', styled({fonts: []}), /style\.fonts: needs at least one/],
  ['a font without a family', styled({fonts: [{src: 'f.ttf'}]}), /style\.fonts\[0\]\.family: is missing/],
  ['a font without a src', styled({fonts: [{family: 'F', src: 'f.ttf'}, {family: 'G'}]}), /style\.fonts\[1\]\.src: is missing/],
  ...Object.keys(colors).map((name): [string, VideoDef, RegExp] =>
    [`a style without the color ${name}`, styled({colors: {...colors, [name]: ''}}), new RegExp(`style\\.colors\\.${name}: is missing`)]),
  ['a zero stroke width', styled({strokeWidth: 0}), /style\.strokeWidth:/],
  ['a missing background', styled({Background: undefined}), /style\.Background: is missing/],
  ['an fps out of range', video({fps: 0}), /fps:/],
  ['no scenes', video({scenes: []}), /scenes: needs at least one/],
  ['a duplicate scene id', video({scenes: [scene(), scene()]}), /scenes\[1\]\.id: duplicate id "a"/],
  ['a zero duration', video({scenes: [scene({durationSec: 0})]}), /scenes\[0\]\.durationSec/],
  ['a NaN duration', video({scenes: [scene({durationSec: NaN})]}), /scenes\[0\]\.durationSec/],
  ['a missing component', video({scenes: [scene({Component: undefined})]}), /scenes\[0\]\.Component/],
  ['a sentence after the scene ends', video({scenes: [scene({sentences: [{atSec: 5, text: 'x'}]})]}), /sentences\[0\]\.atSec: must be inside/],
  ['sentences out of order', video({scenes: [scene({sentences: [{atSec: 2, text: 'x'}, {atSec: 1, text: 'y'}]})]}), /sentences\[1\]\.atSec: must be after/],
  ['a sentence ending after the next one starts', video({scenes: [scene({sentences: [{atSec: 1, endSec: 3, text: 'x'}, {atSec: 2, text: 'y'}]})]}), /sentences\[0\]\.endSec/],
  ['a sentence ending after the scene', video({scenes: [scene({sentences: [{atSec: 1, endSec: 6, text: 'x'}]})]}), /sentences\[0\]\.endSec/],
  ['an empty sentence', video({scenes: [scene({sentences: [{atSec: 1, text: ' '}]})]}), /sentences\[0\]\.text: is empty/],
];
for (const [name, input, message] of invalid) {
  test(`defineVideo rejects ${name}`, () => assert.throws(() => defineVideo(input), message));
}

test('defineVideo reports every problem at once', () => {
  assert.throws(() => defineVideo(video({fps: 1, scenes: [scene({durationSec: -1})]})), /fps:[\s\S]*durationSec:/);
});
