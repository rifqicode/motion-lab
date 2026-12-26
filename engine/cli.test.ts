import assert from 'node:assert/strict';
import {homedir} from 'node:os';
import {join, resolve} from 'node:path';
import {test} from 'node:test';
import {userPath} from './cli.ts';

test('userPath expands only a leading ~ that stands for the home folder', () => {
  const from = process.env.INIT_CWD ?? '.';
  assert.equal(userPath('~'), homedir());
  assert.equal(userPath('~/videos/a b'), join(homedir(), 'videos/a b'));
  for (const path of ['a/~/b', '~name/a', 'a']) assert.equal(userPath(path), resolve(from, path));
  assert.equal(userPath('/tmp/a'), '/tmp/a');
});
