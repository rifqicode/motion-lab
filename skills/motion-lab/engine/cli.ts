import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {parseSpec, type Spec} from './src/spec/schema.ts';

/** Resolves a path argument from where the user ran the command; npm itself moves to the engine folder. */
export const userPath = (path: string) => resolve(process.env.INIT_CWD ?? '.', path);

/** Reads and validates a spec, or prints what is wrong and exits with 1. */
export const loadSpec = (path: string): Spec => {
  try {
    return parseSpec(JSON.parse(readFileSync(userPath(path), 'utf8')));
  } catch (error) {
    console.error(`${path}: ${(error as Error).message}`);
    process.exit(1);
  }
};
