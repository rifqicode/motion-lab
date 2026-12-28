// Usage: npm run studio -- <video-folder>
import {parseArgs} from 'node:util';
import {userPath} from './cli.ts';
import {startStudio} from './studio-process.ts';

const usage = 'Usage: npm run studio -- <video-folder>';

const folderOf = () => {
  try {
    const {positionals} = parseArgs({allowPositionals: true, options: {}});
    return positionals.length === 1 ? positionals[0] : undefined;
  } catch {
    return undefined;
  }
};

const dir = folderOf();
if (!dir) {
  console.error(usage);
  process.exitCode = 2;
} else {
  const stop = new AbortController();
  for (const name of ['SIGINT', 'SIGTERM', 'SIGHUP'] as const) process.on(name, () => stop.abort());
  // A closed terminal must not crash the cleanup.
  for (const stream of [process.stdout, process.stderr]) stream.on('error', () => {});
  try {
    const studio = await startStudio(userPath(dir), stop.signal);
    if (studio) {
      console.log(`Studio: ${studio.url}\nSaved changes show up on their own; restart after adding or removing voice.json.\nPress Ctrl+C to stop.`);
      await studio.closed;
    }
  } catch (error) {
    console.error(`Studio failed.\n${(error as Error).message}`);
    process.exitCode = 1;
  }
}
