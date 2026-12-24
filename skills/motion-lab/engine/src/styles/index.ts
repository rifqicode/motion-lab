import {blueprint} from './blueprint.tsx';
import {doodle} from './doodle.tsx';
import type {StyleName} from './names.ts';
import type {Style} from './types.ts';
import {whiteboard} from './whiteboard.tsx';

export const STYLES: Record<StyleName, Style> = {blueprint, whiteboard, doodle};
export type {StyleName};
