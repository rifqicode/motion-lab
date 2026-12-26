// Usage: npm run check -- <video-folder> [--sheet] [--json]
import {parseArgs} from 'node:util';
import {jsonResult, userPath} from './cli.ts';
import {checkContent} from './content.ts';
import {formatProblem} from './src/kit/check.ts';

const usage = 'Usage: npm run check -- <video-folder> [--sheet] [--json]';
const json = process.argv.includes('--json') ? jsonResult() : undefined;
const fail = (error: string, status: number) => {
  if (json) json({ok: false, error});
  else console.error(error);
  process.exit(status);
};

const argumentsOf = () => {
  try {
    const {values, positionals: [dir]} = parseArgs({allowPositionals: true, options: {sheet: {type: 'boolean'}, json: {type: 'boolean'}}});
    return dir ? {dir, sheet: values.sheet} : undefined;
  } catch {
    return undefined;
  }
};

const args = argumentsOf();
if (!args) fail(usage, 2);
else {
  try {
    const folder = userPath(args.dir);
    const problems = await checkContent(folder, args.sheet);
    const errors = problems.filter(({level}) => level === 'error').length;
    const warnings = problems.length - errors;
    if (json) json({ok: !errors, ...(errors ? {error: `${errors} errors`} : {}), folder, errors, warnings, problems});
    else {
      console.log(problems.length ? `${args.dir}: ${errors} errors, ${warnings} warnings` : `${args.dir}: no problems`);
      problems.forEach((problem) => console.log(formatProblem(problem)));
    }
    process.exit(errors ? 1 : 0);
  } catch (error) {
    fail(`Check failed.\n${(error as Error).message}`, 1);
  }
}
