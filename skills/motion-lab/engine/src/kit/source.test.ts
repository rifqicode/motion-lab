import assert from 'node:assert/strict';
import {test} from 'node:test';
import {sourceProblems} from './source.ts';

const lines = (...source: string[]) => sourceProblems('scenes/Video.tsx', source.join('\n')).map(({where}) => Number(where!.split(':')[1]));

test('ignores comments, strings, and text on screen, but not template expressions', () => {
  assert.deepEqual(lines('// Math.random()', "const a = 'fetch(x)';", '/* Date.now()', '*/', 'const b = `${Math.random()}`;', 'fetch("/api");'), [5, 6]);
  assert.deepEqual(lines('const a = <p>Math.random() and fetch(x)</p>;'), []);
});

test('is not misled by quotes, URLs, and braces', () => {
  assert.deepEqual(
    lines(
      "const a = <p>Don't {Math.random()} won't</p>;",
      'const b = <p>https://a.b {Math.random()}</p>;',
      'const c = `${[1].map(() => { return {a: 1, b: Math.random()}; })}`;',
      "const d = /['\"]/.test(x) ? Date.now() : 0;",
    ),
    [1, 2, 3, 4],
  );
});

test('finds every unpredictable call', () => {
  const calls = [
    'Math.random()', 'window.Math.random()', '[1].map(Math.random)', 'crypto.randomUUID()', 'crypto.getRandomValues(a)', 'Date.now()', 'performance.now()',
    'Date()', 'new Date()', 'new Date', 'setTimeout(f, 1)', 'window.setTimeout(f, 1)', 'setInterval(f, 1)', 'requestAnimationFrame(f)', 'fetch(x)',
  ];
  assert.deepEqual(lines(...calls.map((call) => `${call};`)), calls.map((_, i) => i + 1));
});

test('allows a fixed date and names that only look alike', () => {
  assert.deepEqual(lines('new Date(0);', 'new Date("2026-01-01");', 'cache.fetch(x);', 'const o = {fetch: 1, random: 2};', 'o.random;'), []);
});

test('reports a line once per kind of problem', () => {
  assert.deepEqual(sourceProblems('Video.tsx', 'Math.random() + Math.random() + Date.now();').map(({message}) => message.split(';')[0]), ['uses Math.random', 'uses the clock']);
});
