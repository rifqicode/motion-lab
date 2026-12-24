import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdtempSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {test} from 'node:test';

const engine = join(import.meta.dirname, '../..');
const validateFrom = (dir: string, ...args: string[]) =>
  spawnSync(process.execPath, ['validate.ts', ...args], {cwd: engine, encoding: 'utf8', env: {...process.env, INIT_CWD: dir}});
const validate = (...args: string[]) => validateFrom(engine, ...args);

test('validate accepts the sample spec and prints its duration', () => {
  const result = validate('specs/cache-stampede.json');
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /valid, 5 scenes, 52\.0s/);
});

test('validate points at the invalid field', () => {
  const dir = mkdtempSync(join(tmpdir(), 'motion-lab-test-'));
  try {
    const path = join(dir, 'spec.json');
    writeFileSync(path, JSON.stringify({version: 1, id: 'x', fps: 30, scenes: []}));
    const result = validate(path);
    assert.equal(result.status, 1);
    assert.match(result.stderr, /- scenes:/);
  } finally {
    rmSync(dir, {recursive: true, force: true});
  }
});

test('validate resolves a relative path from where npm was started', () => {
  assert.equal(validateFrom(join(engine, 'specs'), 'deadlock.json').status, 0);
  assert.equal(validateFrom(tmpdir(), 'specs/deadlock.json').status, 1);
});

test('validate fails on a missing file or argument', () => {
  assert.equal(validate('specs/ghost.json').status, 1);
  assert.equal(validate().status, 2);
});
