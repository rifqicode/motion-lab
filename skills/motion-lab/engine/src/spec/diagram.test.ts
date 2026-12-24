import assert from 'node:assert/strict';
import {test} from 'node:test';
import {parseSpec} from './schema.ts';

const node = (id: string, kind = 'service') => ({id, label: id, kind});
const link = (from: string, to: string) => ({from, to});
const scene = (rest: object) => ({version: 1, id: 'diagram-test', fps: 30, scenes: [{id: 'd', type: 'diagram', durationSec: 16, title: 'Diagram', ...rest}]});

const load = (): any => scene({
  nodes: [node('client', 'client'), node('lb'), node('s1'), node('s2')],
  rows: [['client'], ['lb'], ['s1', 's2']],
  edges: [link('client', 'lb'), link('lb', 's1'), link('lb', 's2')],
  cues: [
    {atSec: 2, action: 'send', path: ['client', 'lb', 's1']},
    {atSec: 3, action: 'flood', path: ['client', 'lb', 's2']},
    {atSec: 5, action: 'overload', target: 's2'},
    {atSec: 7, action: 'down', target: 's2'},
    {atSec: 10, action: 'up', target: 's2'},
    {atSec: 11, action: 'send', path: ['client', 'lb', 's2']},
    {atSec: 13, action: 'reply', path: ['s2', 'lb', 'client']},
  ],
});

test('accepts a branched diagram, also with unsorted cues', () => {
  const spec = load();
  assert.doesNotThrow(() => parseSpec(spec));
  spec.scenes[0].cues.reverse();
  assert.doesNotThrow(() => parseSpec(spec));
});

/** Every node linked to the first node of the row above, and every row above to the first node below. */
const shaped = (shape: number[]) => {
  const rows = shape.map((count, r) => Array.from({length: count}, (_, i) => `n${r}${i}`));
  const edges = rows.slice(1).flatMap((ids, r) => {
    const above = rows[r];
    return Array.from({length: Math.max(ids.length, above.length)}, (_, i) =>
      link(above[Math.min(i, above.length - 1)], ids[Math.min(i, ids.length - 1)]));
  });
  return scene({nodes: rows.flat().map((id) => node(id)), rows, edges, cues: [{atSec: 3, action: 'overload', target: 'n00'}]});
};
for (const shape of [[1, 1], [3, 3], [1, 3, 1], [1, 2, 3], [1, 1, 1, 1], [1, 1, 3, 1]]) {
  test(`accepts rows ${shape.join('-')}`, () => assert.doesNotThrow(() => parseSpec(shaped(shape))));
}
for (const shape of [[2, 2, 2], [1, 2, 2, 1]]) {
  test(`rejects rows ${shape.join('-')}`, () => assert.throws(() => parseSpec(shaped(shape)), /scenes\[0\]\.rows: at most/));
}

const invalid: [string, (scene: any) => void, RegExp][] = [
  ['a single row', (s) => (s.rows = [['client']]), /scenes\[0\]\.rows/],
  ['four nodes in a row', (s) => (s.rows[2] = ['s1', 's2', 's1', 's2']), /rows\[2\]/],
  ['an unknown node in a row', (s) => (s.rows[2][0] = 'ghost'), /rows\[2\]\[0\]: unknown node "ghost"/],
  ['a node in two rows', (s) => (s.rows[2][0] = 'lb'), /rows\[2\]\[0\]: "lb" is already in a row/],
  ['a node in no row', (s) => (s.rows[2] = ['s1']), /nodes\[3\]\.id: "s2" is missing from "rows"/],
  ['a node without an edge', (s) => s.edges.pop(), /nodes\[3\]\.id: "s2" has no edge/],
  ['a long label in a branched row', (s) => (s.nodes[2].label = 'x'.repeat(13)), /nodes\[2\]\.label: must be at most 12/],
  ['an edge that goes up', (s) => (s.edges[0] = link('lb', 'client')), /edges\[0\]: must connect a node to one in the next row/],
  ['a duplicate edge', (s) => s.edges.push(s.edges[0]), /edges\[3\]: duplicate edge/],
  ['an unknown node in a path', (s) => (s.cues[0].path[2] = 'ghost'), /cues\[0\]\.path\[2\]: unknown node "ghost"/],
  ['a path that skips a node', (s) => (s.cues[0].path = ['client', 's1']), /cues\[0\]\.path\[1\]: no edge from "client" to "s1"/],
  ['a send that goes up', (s) => (s.cues[0].path = ['s1', 'lb']), /cues\[0\]\.path\[1\]: "send" follows edges down/],
  ['a reply that goes down', (s) => (s.cues[6].path = ['lb', 's2']), /cues\[6\]\.path\[1\]: "reply" follows edges up/],
  ['an unknown target', (s) => (s.cues[2].target = 'ghost'), /cues\[2\]\.target: unknown node "ghost"/],
  ['expire on a node that is not a cache', (s) => (s.cues[2].action = 'expire'), /cues\[2\]\.target: "expire" needs a "cache" node/],
  ['a cue before its nodes are drawn', (s) => (s.cues[0].atSec = 1.7), /cues\[0\]\.atSec: "s1" is not drawn before 1\.8s/],
  ['a cue at scene end', (s) => (s.cues[6].atSec = 16), /cues\[6\]\.atSec: must be before/],
  ['a send through a node that is down', (s) => (s.cues[5].atSec = 8), /cues\[5\]\.path\[2\]: "s2" is down/],
  ['a reply from a node that is down', (s) => (s.cues[6].atSec = 8), /cues\[6\]\.path\[0\]: "s2" is down/],
  ['a second down', (s) => (s.cues[4].action = 'down'), /cues\[4\]\.target: "s2" is down/],
  ['an up without down', (s) => s.cues.splice(3, 1), /cues\[3\]\.target: "s2" is not down/],
  ['a down before the request arrives', (s) => (s.cues[3].atSec = 3.5), /cues\[3\]\.atSec: must be at least 4s, when the last request through "s2" arrives/],
];
for (const [name, mutate, expected] of invalid) {
  test(`rejects a diagram with ${name}`, () => {
    const spec = load();
    mutate(spec.scenes[0]);
    assert.throws(() => parseSpec(spec), expected);
  });
}

test('rejects crossing edges', () => {
  const spec = scene({
    nodes: ['a', 'b', 'c', 'd'].map((id) => node(id)), rows: [['a', 'b'], ['c', 'd']],
    edges: [link('a', 'd'), link('b', 'c')], cues: [{atSec: 2, action: 'overload', target: 'a'}],
  });
  assert.throws(() => parseSpec(spec), /edges\[1\]: crosses the edge from "a" to "d"/);
});
