import {resolve} from 'node:path';

/** Resolves a path argument from where the user ran the command; npm itself moves to the engine folder. */
export const userPath = (path: string) => resolve(process.env.INIT_CWD ?? '.', path);
