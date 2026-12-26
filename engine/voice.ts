// Usage: npm run voice -- <video-folder> [--engine supertonic|voxcpm] [--voice <name>] [--json]
import {parseArgs} from 'node:util';
import {userPath} from './cli.ts';
import {ENGINES, generateVoice, VoiceError, type VoiceResult} from './tts/voice.ts';

const usage = 'Usage: npm run voice -- <video-folder> [--engine supertonic|voxcpm] [--voice <name>] [--json]';
const json = process.argv.includes('--json');
const fail = (error: string, status: number, extra = {}) => {
  if (json) console.log(JSON.stringify({ok: false, error, ...extra}));
  else console.error(error);
  process.exitCode = status;
};

const argumentsOf = () => {
  try {
    const {positionals, values} = parseArgs({allowPositionals: true, options: {engine: {type: 'string'}, voice: {type: 'string'}, json: {type: 'boolean'}}});
    const engine = ENGINES.find((name) => name === values.engine);
    if (positionals.length !== 1 || (values.engine !== undefined && !engine)) return undefined;
    return {folder: positionals[0], engine, voice: values.voice};
  } catch {
    return undefined;
  }
};

const table = ({scenes, generated, reused, durationSec, voice}: VoiceResult) =>
  [
    'Scene  Start    End      Sentence starts',
    ...scenes.map(
      ({scene, start, end, sentences}) =>
        `${String(scene).padEnd(7)}${start.toFixed(1).padEnd(9)}${end.toFixed(1).padEnd(9)}${sentences.map((s) => s.start.toFixed(1)).join(', ')}`,
    ),
    `Voice ${voice}, ${durationSec.toFixed(1)}s`,
    `Generated: ${generated.join(', ') || 'none'}`,
    `Reused: ${reused.join(', ') || 'none'}`,
  ].join('\n');

const args = argumentsOf();
if (!args) fail(usage, 2);
else {
  try {
    const folder = userPath(args.folder);
    const result = await generateVoice({folder, engine: args.engine, voice: args.voice});
    console.log(json ? JSON.stringify({ok: true, ...result}) : table(result));
  } catch (error) {
    fail(`Voice failed.\n${(error as Error).message}`, 1, error instanceof VoiceError ? {sentences: error.sentences} : {});
  }
}
