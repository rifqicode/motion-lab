/** Runs Remotion Studio for one video folder. */
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {mkdtempSync, rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {stripVTControlCharacters} from 'node:util';
import {refuseUnusableFolder} from './content.ts';

const engine = import.meta.dirname;
const START_TIMEOUT_MS = 120_000;

/** Resolves once the video can be opened at url, or to undefined if signal stopped it first. Aborting signal stops Studio. */
export const startStudio = async (dir: string, signal: AbortSignal) => {
  refuseUnusableFolder(dir);
  if (signal.aborted) return;
  const temp = mkdtempSync(join(tmpdir(), 'motion-lab-studio-'));
  // Its own process group, so that stopping it also stops whatever it started.
  const child = spawn(process.execPath, [
    join(engine, 'node_modules/@remotion/cli/remotion-cli.js'), 'studio', 'src/kit/entry.tsx',
    `--config=${join(engine, 'studio.config.cjs')}`,
    '--no-open', '--force-new', '--disable-interactivity', '--disable-git-source', '--disable-ask-ai',
  ], {
    cwd: engine,
    detached: true,
    stdio: ['ignore', 'pipe', 'pipe', 'ipc'],
    // A busy PORT would make Studio fail instead of taking another one.
    env: {...process.env, PORT: undefined, TMPDIR: temp, MOTION_LAB_VIDEO: dir},
  });
  const kill = (name: NodeJS.Signals) => {
    try {
      process.kill(-child.pid!, name);
    } catch {
      // Already gone.
    }
  };
  let force: NodeJS.Timeout | undefined;
  const stop = () => {
    kill('SIGTERM');
    force ??= setTimeout(() => kill('SIGKILL'), 5000);
  };
  signal.addEventListener('abort', stop);

  let output = '';
  const address = new Promise<string>((found) => {
    for (const stream of [child.stdout!, child.stderr!]) {
      stream.on('data', (data) => {
        output = (output + data).slice(-20_000);
        const port = stripVTControlCharacters(output).match(/Server ready.*?localhost:(\d+)/)?.[1];
        if (port) found(`http://127.0.0.1:${port}`);
      });
    }
  });
  // Remotion also logs an address on the local network, where Studio does not listen.
  const log = () => stripVTControlCharacters(output).split('\n').filter((line) => line.trim() && !line.includes('Network:')).slice(-30).join('\n');

  child.on('exit', () => kill('SIGKILL'));
  const exited = once(child, 'close').then(() => {
    clearTimeout(force);
    signal.removeEventListener('abort', stop);
    rmSync(temp, {recursive: true, force: true});
  });

  const timeout = setTimeout(stop, START_TIMEOUT_MS);
  // The page is only answered once the video is bundled.
  const url = await Promise.race([
    address.then(async (url) => ((await fetch(url, {signal})).ok ? url : undefined)).catch(() => undefined),
    exited.then(() => undefined),
  ]);
  clearTimeout(timeout);
  if (!url || signal.aborted) {
    stop();
    await exited;
    if (signal.aborted) return;
    throw new Error(`Studio did not start.\n${log()}`);
  }
  const closed = exited.then(() => {
    if (!signal.aborted) throw new Error(`Studio stopped unexpectedly.\n${log()}`);
  });
  return {url, closed};
};
