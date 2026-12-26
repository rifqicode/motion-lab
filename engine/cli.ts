import {homedir} from 'node:os';
import {resolve} from 'node:path';

/** Resolves a path argument from where the user ran the command; npm itself moves to the engine folder. A quoted ~ reaches us unexpanded. */
export const userPath = (path: string) => resolve(process.env.INIT_CWD ?? '.', path.replace(/^~(?=$|\/)/, () => homedir()));

/** Keeps stdout for one JSON result: whatever else is printed from now on goes to stderr. */
export const jsonResult = () => {
  const write = process.stdout.write.bind(process.stdout);
  process.stdout.write = process.stderr.write.bind(process.stderr);
  return (result: object) => void write(`${JSON.stringify(result)}\n`);
};
