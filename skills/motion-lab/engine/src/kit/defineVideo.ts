import type {FC} from 'react';
import {readingSec} from './timing.ts';

export const THEME_NAMES = ['doodle', 'blueprint', 'whiteboard'] as const;
export type ThemeName = (typeof THEME_NAMES)[number];

/** On-screen text and when it appears, in seconds from the start of its scene. */
export type TextCue = {atSec: number; text: string};
/** What the engine passes to the component of a scene. */
export type SceneProps = {texts: TextCue[]; durationSec: number};
export type SceneDef = {id: string; durationSec: number; texts?: TextCue[]; Component: FC<SceneProps>};
export type VideoDef = {theme: ThemeName; fps?: number; scenes: SceneDef[]};
export type Video = Required<VideoDef>;

const DEFAULT_FPS = 30;
const MIN_READING_SEC = 1.5;

const problemsOf = ({theme, fps = DEFAULT_FPS, scenes}: VideoDef) => {
  const problems: string[] = [];
  if (!THEME_NAMES.includes(theme)) problems.push(`theme: unknown theme "${theme}", available: ${THEME_NAMES.join(', ')}`);
  if (!Number.isInteger(fps) || fps < 24 || fps > 60) problems.push('fps: must be a whole number from 24 to 60');
  if (!scenes?.length) return [...problems, 'scenes: needs at least one scene'];

  const seen = new Set<string>();
  scenes.forEach(({id, durationSec, texts = [], Component}, i) => {
    const at = `scenes[${i}]`;
    if (!id) problems.push(`${at}.id: is missing`);
    else if (seen.has(id)) problems.push(`${at}.id: duplicate id "${id}"`);
    seen.add(id);
    if (!Component) problems.push(`${at}.Component: is missing`);
    // Written this way around so NaN is rejected as well.
    if (!(durationSec > 0 && durationSec < Infinity)) problems.push(`${at}.durationSec: must be more than 0`);
    texts.forEach(({atSec, text}, t) => {
      if (!text?.trim()) problems.push(`${at}.texts[${t}].text: is empty`);
      if (!(atSec >= 0 && atSec < durationSec)) problems.push(`${at}.texts[${t}].atSec: must be inside the scene (0 to ${durationSec}s)`);
    });
  });
  return problems;
};

/** Entry point of a video: the default export of its Video.tsx. */
export const defineVideo = (video: VideoDef): Video => {
  const problems = problemsOf(video);
  if (problems.length) throw new Error(`Invalid video:\n${problems.map((p) => `- ${p}`).join('\n')}`);
  return {...video, fps: video.fps ?? DEFAULT_FPS};
};

const round = (sec: number) => Math.round(sec * 100) / 100;

/** Texts that are followed too soon by the next one, or by the end of the scene. */
export const readingWarnings = (scenes: Pick<SceneDef, 'id' | 'durationSec' | 'texts'>[]) =>
  scenes.flatMap(({id, durationSec, texts = []}) => {
    const ordered = [...texts].sort((a, b) => a.atSec - b.atSec);
    return ordered.flatMap(({atSec, text}, i) => {
      const available = round((ordered[i + 1]?.atSec ?? durationSec) - atSec);
      const needed = Math.max(MIN_READING_SEC, Math.ceil(readingSec(text) * 10) / 10);
      return available < needed ? [{scene: id, atSec, message: `"${text}" has ${available}s on screen, needs ${needed}s to read`}] : [];
    });
  });
