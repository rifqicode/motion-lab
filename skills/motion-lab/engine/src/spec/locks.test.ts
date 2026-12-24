import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import {replayLocks, type LockCue} from './locks.ts';
import {parseSpec} from './schema.ts';

const load = () => {
  const spec = JSON.parse(readFileSync(new URL('../../specs/deadlock.json', import.meta.url), 'utf8'));
  return {...spec, scenes: spec.scenes.filter((s: any) => s.id === 'deadlock')};
};
const request = (process: string, resource: string): LockCue => ({action: 'request', process, resource});

test('accepts the deadlock spec', () => {
  assert.equal(parseSpec(JSON.parse(readFileSync(new URL('../../specs/deadlock.json', import.meta.url), 'utf8'))).scenes.length, 5);
});

test('abort breaks a deadlock and hands the lock to the waiting process', () => {
  const steps = replayLocks([request('t1', 'a'), request('t2', 'b'), request('t1', 'b'), request('t2', 'a'), {action: 'deadlock'}, {action: 'abort', process: 't2'}]);
  assert.ok(steps.every((s) => !s.error));
  assert.deepEqual([...steps[3].state.waiting], [['t1', 'b'], ['t2', 'a']]);
  assert.equal(steps[4].state.deadlock, true);
  assert.deepEqual([...steps[5].state.holder], [['a', 't1'], ['b', 't1']]);
  assert.equal(steps[5].state.waiting.size, 0);
  assert.equal(steps[5].state.deadlock, false);
});

test('commit releases every lock of the process', () => {
  const {state} = replayLocks([request('t1', 'a'), request('t1', 'b'), request('t2', 'a'), {action: 'commit', process: 't1'}]).at(-1)!;
  assert.deepEqual([...state.holder], [['a', 't2']]);
});

const invalid: [string, (scene: any) => void, RegExp][] = [
  ['a single process', (s) => s.processes.pop(), /scenes\[0\]\.processes/],
  ['duplicate resource id', (s) => (s.resources[1].id = 'a'), /resources\[1\]\.id: duplicate id "a"/],
  ['a label too long', (s) => (s.processes[0].label = 'x'.repeat(13)), /processes\[0\]\.label/],
  ['an unknown process', (s) => (s.cues[0].process = 'ghost'), /cues\[0\]\.process: unknown process "ghost"/],
  ['an unknown resource', (s) => (s.cues[0].resource = 'ghost'), /cues\[0\]\.resource: unknown resource "ghost"/],
  ['a request without resource', (s) => delete s.cues[0].resource, /cues\[0\]\.resource/],
  ['a cue before the scene is drawn', (s) => (s.cues[0].atSec = 1), /cues\[0\]\.atSec: the scene is not drawn/],
  ['a cue at scene end', (s) => (s.cues[5].atSec = s.durationSec), /cues\[5\]\.atSec: must be before/],
  ['a deadlock without a cycle', (s) => s.cues.splice(3, 1), /cues\[3\]\.action: "deadlock" needs both/],
  ['a request while waiting', (s) => (s.cues[3].process = 't1'), /cues\[3\]\.action: "t1" is still waiting for "b"/],
  ['a commit while waiting', (s) => (s.cues[5].action = 'commit'), /cues\[5\]\.action: "t2" is still waiting/],
  ['a request for a held lock', (s) => (s.cues[2].resource = 'a'), /cues\[2\]\.action: "t1" already holds "a"/],
  ['a request after finishing', (s) => s.cues.push({atSec: 15, action: 'request', process: 't2', resource: 'a'}), /cues\[6\]\.action: "t2" has already finished/],
];
for (const [name, mutate, expected] of invalid) {
  test(`rejects lock with ${name}`, () => {
    const spec = load();
    mutate(spec.scenes[0]);
    assert.throws(() => parseSpec(spec), expected);
  });
}

test('lock errors point at the spec order of unsorted cues', () => {
  const spec = load();
  spec.scenes[0].cues.reverse();
  assert.doesNotThrow(() => parseSpec(spec));
  spec.scenes[0].cues[0].action = 'commit';
  assert.throws(() => parseSpec(spec), /cues\[0\]\.action: "t2" is still waiting/);
});
