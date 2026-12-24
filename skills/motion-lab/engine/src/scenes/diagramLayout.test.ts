import assert from 'node:assert/strict';
import {test} from 'node:test';
import {layoutDiagram} from './diagramLayout.ts';

// Number of nodes per row, for every kind of arrangement the schema accepts.
const shapes = [[1, 1], [1, 3], [3, 3], [1, 1, 1], [1, 1, 3], [1, 3, 1], [2, 1, 2], [1, 2, 3], [1, 1, 1, 1], [3, 1, 1, 1], [1, 1, 3, 1]];

for (const shape of shapes) {
  test(`layout ${shape.join('-')} stays inside the diagram area without overlaps`, () => {
    const {places} = layoutDiagram(shape.map((count, r) => Array.from({length: count}, (_, i) => `n${r}-${i}`)), []);
    const all = [...places.values()];
    assert.equal(all.length, shape.reduce((a, b) => a + b));
    all.forEach(({box: a, row}, i) => {
      assert.ok(a.x >= 150 && a.x + a.w <= 930 && a.y >= 480 && a.y + a.h <= 1240.001);
      all.slice(i + 1).forEach(({box: b, row: other}) =>
        assert.ok(row === other ? b.x - (a.x + a.w) >= 30 - 1e-6 : b.y - (a.y + a.h) >= 60, `${JSON.stringify(a)} ${JSON.stringify(b)}`));
    });
  });
}

test('links of one node start at separate points and end at their targets', () => {
  const {places, links} = layoutDiagram([['lb'], ['a', 'b', 'c']], ['a', 'b', 'c'].map((to) => ({from: 'lb', to})));
  assert.equal(new Set(links.map((l) => l.start.x)).size, 3);
  links.forEach((l) => assert.equal(l.end.x, places.get(l.to)!.x));
});
