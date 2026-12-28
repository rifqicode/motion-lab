import assert from 'node:assert/strict';
import {execFileSync, spawn} from 'node:child_process';
import {once} from 'node:events';
import {cpSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {test} from 'node:test';
import {setTimeout as sleep} from 'node:timers/promises';

const code = (word: string) => `import {defineVideo} from 'motion-lab';
import {style} from './style';
export default defineVideo({style, scenes: [{id: 'a', durationSec: 1, Component: () => <div>${word}</div>}]});`;

/** The process and everything it started. */
const tree = (pid: number): number[] => {
  const parents = readdirSync('/proc').filter((name) => /^\d+$/.test(name)).flatMap((name) => {
    try {
      return [[Number(name), Number(readFileSync(`/proc/${name}/stat`, 'utf8').split(') ').pop()!.split(' ')[1])]];
    } catch {
      return [];
    }
  });
  const under = (id: number): number[] => [id, ...parents.filter(([, parent]) => parent === id).flatMap(([child]) => under(child))];
  return under(pid);
};
const alive = (pid: number) => {
  try {
    return !readFileSync(`/proc/${pid}/stat`, 'utf8').includes(') Z ');
  } catch {
    return false;
  }
};

test('studio listens on 127.0.0.1 only, picks up a saved change, and stops cleanly', {timeout: 120_000}, async (t) => {
  const root = mkdtempSync(join(tmpdir(), 'motion-lab-test-'));
  const temp = join(root, 'temp');
  const dir = join(root, 'video');
  for (const folder of [temp, dir]) mkdirSync(folder);
  for (const file of ['style.tsx', 'fonts']) cpSync(join(import.meta.dirname, '../presets/doodle', file), join(dir, file), {recursive: true});
  writeFileSync(join(dir, 'Video.tsx'), code('sebelum-disimpan'));
  const studio = spawn(process.execPath, ['studio.ts', dir], {cwd: import.meta.dirname, env: {...process.env, TMPDIR: temp}});
  const closed = once(studio, 'close');
  t.after(async () => {
    studio.kill();
    await closed;
    rmSync(root, {recursive: true, force: true});
  });

  let output = '';
  const url = await new Promise<string>((found, failed) => {
    for (const stream of [studio.stdout, studio.stderr])
      stream.on('data', (data) => {
        output += data;
        const address = output.match(/Studio: (\S+)/)?.[1];
        if (address) found(address);
      });
    studio.on('close', () => failed(new Error(output)));
  });
  assert.match(url, /^http:\/\/127\.0\.0\.1:\d+$/);

  const pids = tree(studio.pid!);
  const listening = execFileSync('ss', ['-ltnpH'], {encoding: 'utf8'}).split('\n')
    .filter((line) => pids.some((pid) => line.includes(`pid=${pid},`)))
    .map((line) => line.split(/\s+/)[3]);
  assert.deepEqual(listening, [new URL(url).host]);

  const served = async (word: string) => {
    for (let i = 0; i < 100; i++) {
      if ((await (await fetch(`${url}/bundle.js`)).text()).includes(word)) return true;
      await sleep(200);
    }
    return false;
  };
  assert.ok(await served('sebelum-disimpan'));
  writeFileSync(join(dir, 'Video.tsx'), code('sesudah-disimpan'));
  assert.ok(await served('sesudah-disimpan'));

  studio.kill('SIGINT');
  const [status] = await closed;
  assert.equal(status, 0, output);
  assert.deepEqual(pids.filter(alive), []);
  assert.deepEqual(readdirSync(temp), []);
});
