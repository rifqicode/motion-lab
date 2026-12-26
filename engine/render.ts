// Usage: npm run render -- <video-folder> [--json]
import {parseArgs} from 'node:util';
import {jsonResult, userPath} from './cli.ts';
import {renderContent} from './content.ts';

const usage = 'Usage: npm run render -- <video-folder> [--json]';
const json = process.argv.includes('--json') ? jsonResult() : undefined;
const fail = (error: string, status: number) => {
  if (json) json({ok: false, error});
  else console.error(error);
  process.exit(status);
};

const folderOf = () => {
  try {
    return parseArgs({allowPositionals: true, options: {json: {type: 'boolean'}}}).positionals[0];
  } catch {
    return undefined;
  }
};

const dir = folderOf();
if (!dir) fail(usage, 2);
else {
  try {
    const folder = userPath(dir);
    const output = await renderContent(folder);
    if (json) json({ok: true, folder, output});
    else console.log(output);
    process.exit(0);
  } catch (error) {
    fail(`Render failed; the previous video was not changed.\n${(error as Error).message}`, 1);
  }
}
