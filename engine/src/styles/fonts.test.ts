import assert from 'node:assert/strict';
import {beforeEach, mock, test} from 'node:test';
import {loadFonts} from './fonts.ts';

const remotion = {
  delayRender: mock.fn(() => 1),
  continueRender: mock.fn(),
  cancelRender: mock.fn((error: unknown): never => {
    throw error;
  }),
};
const added: string[] = [];
const created: unknown[][] = [];

/** A source named "broken" cannot be loaded, and one named "slow" never finishes. */
class MockFontFace {
  family: string;
  source: string;
  constructor(family: string, source: string, descriptors?: FontFaceDescriptors) {
    created.push([family, source, descriptors]);
    this.family = family;
    this.source = source;
  }
  load() {
    if (this.source.includes('slow')) return new Promise(() => {});
    return this.source.includes('broken') ? Promise.reject(new Error('bad file')) : Promise.resolve(this);
  }
}
Object.assign(globalThis, {FontFace: MockFontFace, document: {fonts: {add: (font: MockFontFace) => added.push(font.family)}}});

beforeEach(() => {
  added.length = created.length = 0;
  Object.values(remotion).forEach((fn) => fn.mock.resetCalls());
});

test('every font is loaded before rendering continues', async () => {
  await loadFonts([{family: 'A', src: 'a.ttf'}, {family: 'B', src: 'b.woff2', descriptors: {weight: '100 800'}}], remotion);
  assert.deepEqual(created, [['A', 'url("a.ttf")', undefined], ['B', 'url("b.woff2")', {weight: '100 800'}]]);
  assert.deepEqual(added, ['A', 'B']);
  assert.equal(remotion.delayRender.mock.callCount(), 1);
  assert.deepEqual(remotion.continueRender.mock.calls.map((call) => call.arguments), [[1]]);
  assert.equal(remotion.cancelRender.mock.callCount(), 0);
});

test('a font that cannot load cancels the render at once and is named', async () => {
  await assert.rejects(loadFonts([{family: 'Slow', src: 'slow.ttf'}, {family: 'Rusak', src: 'broken.ttf'}], remotion), /Cannot load font Rusak: Error: bad file/);
  assert.equal(remotion.cancelRender.mock.callCount(), 1);
  assert.equal(remotion.continueRender.mock.callCount(), 0);
});
