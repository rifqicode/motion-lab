// Usage: npm run tts:setup -- <folder> [--json]
import {parseArgs} from 'node:util';
import {userPath} from './cli.ts';
import {setupTts} from './tts/setup.ts';

const usage = 'Usage: npm run tts:setup -- <folder> [--json]';
const json = process.argv.includes('--json');
const fail = (error: string, status: number) => {
  if (json) console.log(JSON.stringify({ok: false, error}));
  else console.error(error);
  process.exitCode = status;
};

const folderArgument = () => {
  try {
    const {positionals} = parseArgs({allowPositionals: true, options: {json: {type: 'boolean'}}});
    return positionals.length === 1 ? positionals[0] : undefined;
  } catch {
    return undefined;
  }
};

const folder = folderArgument();
if (!folder) fail(usage, 2);
else {
  try {
    const result = await setupTts({folder: userPath(folder)});
    console.log(
      json
        ? JSON.stringify({ok: true, ...result})
        : `Supertonic ${result.action} in ${result.folder} (about ${result.size})\nSaved to ${result.config}\nLicense: ${result.license}`,
    );
  } catch (error) {
    fail(`TTS setup failed.\n${(error as Error).message}`, 1);
  }
}
