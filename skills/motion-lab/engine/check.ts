// Usage: npm run check -- <video-folder> [--sheet]
import {parseArgs} from 'node:util';
import {userPath} from './cli.ts';
import {checkContent} from './content.ts';
import {formatProblem} from './src/kit/check.ts';

const {values, positionals: [dir]} = parseArgs({allowPositionals: true, options: {sheet: {type: 'boolean'}}});
if (!dir) {
  console.error('Usage: npm run check -- <video-folder> [--sheet]');
  process.exit(2);
}

try {
  const problems = await checkContent(userPath(dir), values.sheet);
  const errors = problems.filter(({level}) => level === 'error').length;
  console.log(problems.length ? `${dir}: ${errors} errors, ${problems.length - errors} warnings` : `${dir}: no problems`);
  problems.forEach((problem) => console.log(formatProblem(problem)));
  process.exit(errors ? 1 : 0);
} catch (error) {
  console.error(`Check failed.\n${(error as Error).message}`);
  process.exit(1);
}
