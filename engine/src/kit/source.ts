/** Checks the code of a video. Kept apart from check.ts, which also runs in the browser. */
import {isCallExpression, isNewExpression, isPropertyAccessExpression, type Node} from 'typescript/ast';
import {API} from 'typescript/sync';
import type {Problem} from './check.ts';

const RANDOM = 'use random(seed) from remotion';
const CLOCK = 'the clock; use useSeconds()';
const TIMER = 'a timer; use useSeconds()';

/** Reported wherever they are mentioned, also without a call. */
const MEMBERS = new Map([
  ['Math.random', `Math.random; ${RANDOM}`],
  ['crypto.randomUUID', `crypto.randomUUID; ${RANDOM}`],
  ['crypto.getRandomValues', `crypto.getRandomValues; ${RANDOM}`],
  ['Date.now', CLOCK],
  ['performance.now', CLOCK],
]);
const CALLS = new Map([
  ['Date', CLOCK],
  ['setTimeout', TIMER],
  ['setInterval', TIMER],
  ['requestAnimationFrame', TIMER],
  ['fetch', 'fetch; put the data in the video folder'],
]);

/** Calls that can give a different result for every frame or render. */
export const sourceProblems = (file: string, source: string): Problem[] => {
  const api = new API();
  try {
    const {sourceFile} = api.createSourceFile(`/${file}`, source);
    const nameOf = (node: Node) => node.getText(sourceFile).replace(/\s+/g, '').replace(/^(window|globalThis|self)\./, '');
    const unpredictable = (node: Node) => {
      if (isPropertyAccessExpression(node)) return MEMBERS.get(nameOf(node));
      if (isCallExpression(node)) return CALLS.get(nameOf(node.expression));
      if (isNewExpression(node) && !node.arguments?.length && nameOf(node.expression) === 'Date') return CLOCK;
      return undefined;
    };
    // One per line and kind.
    const found = new Map<string, Problem>();
    const visit = (node: Node) => {
      const name = unpredictable(node);
      if (name) {
        const where = `${file}:${sourceFile.getLineAndCharacterOfPosition(node.getStart(sourceFile)).line + 1}`;
        found.set(`${where} ${name}`, {level: 'error', where, message: `uses ${name}`});
      }
      node.forEachChild(visit);
    };
    visit(sourceFile);
    return [...found.values()];
  } finally {
    api.close();
  }
};
