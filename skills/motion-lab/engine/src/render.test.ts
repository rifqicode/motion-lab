import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {join} from 'node:path';
import {test} from 'node:test';

const engine = join(import.meta.dirname, '..');

test('render rejects an unknown style before starting Remotion', () => {
  const result = spawnSync(process.execPath, ['render.ts', 'specs/deadlock.json', 'nope'], {cwd: engine, encoding: 'utf8'});
  assert.equal(result.status, 2);
  assert.equal(result.stderr.trim(), 'Unknown style "nope". Available styles: blueprint, whiteboard, doodle');
});
