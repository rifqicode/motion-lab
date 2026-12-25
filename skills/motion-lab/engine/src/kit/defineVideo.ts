import type {FC} from 'react';
import {readingSec} from './timing.ts';

export const THEME_NAMES = ['doodle', 'blueprint', 'whiteboard'] as const;
export type ThemeName = (typeof THEME_NAMES)[number];

/** On-screen text and when it appears, in seconds from the start of its scene. */
export type TextCue = {atSec: number; text: string; /** When its speech ends; only known from a voice. */ endSec?: number};
/** What the engine passes to the component of a scene. */
export type SceneProps = {texts: TextCue[]; durationSec: number};
export type SceneDef = {id: string; durationSec: number; texts?: TextCue[]; Component: FC<SceneProps>};
/** A scene of a video with a voice.json, which provides all its times. */
export type NarratedSceneDef = {id: string; durationSec?: never; texts: string[]; Component: FC<SceneProps>};
export type VideoDef = {theme: ThemeName; fps?: number; scenes: (SceneDef | NarratedSceneDef)[]};
export type Video = Required<VideoDef>;

const DEFAULT_FPS = 30;
const MIN_READING_SEC = 1.5;
// The voice sets the pace of its subtitles, so only one that flashes by is worth a warning.
const MIN_SPOKEN_SEC = 0.7;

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
    // Whether a duration and times are needed depends on the voice, see narration.ts.
    const timed = durationSec !== undefined;
    // Written this way around so NaN is rejected as well.
    if (timed && !(durationSec > 0 && durationSec < Infinity)) problems.push(`${at}.durationSec: must be more than 0`);
    texts.forEach((cue: string | TextCue, t) => {
      if (typeof cue === 'string') return;
      if (!cue.text?.trim()) problems.push(`${at}.texts[${t}].text: is empty`);
      if (timed && !(cue.atSec >= 0 && cue.atSec < durationSec)) problems.push(`${at}.texts[${t}].atSec: must be inside the scene (0 to ${durationSec}s)`);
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
    return ordered.flatMap(({atSec, endSec, text}, i) => {
      const available = round((ordered[i + 1]?.atSec ?? durationSec) - atSec);
      const needed = endSec === undefined ? Math.max(MIN_READING_SEC, Math.ceil(readingSec(text) * 10) / 10) : MIN_SPOKEN_SEC;
      return available < needed ? [{scene: id, atSec, message: `"${text}" has ${available}s on screen, needs ${needed}s to read`}] : [];
    });
  });
