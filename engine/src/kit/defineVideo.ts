import type {FC} from 'react';
import {COLOR_NAMES, type Style} from '../styles/types.ts';

/** One sentence of the narration, in seconds from the start of its scene. */
export type Sentence = {atSec: number; /** When its speech ends; known from a voice. */ endSec?: number; text: string};
/** What the engine passes to the component of a scene; at() is when a phrase of the narration is spoken. */
export type SceneProps = {durationSec: number; sentences: Sentence[]; at: (phrase: string) => number};
export type SceneDef = {id: string; durationSec: number; sentences?: Sentence[]; Component: FC<SceneProps>};
/** A scene of a video with a voice.json, which provides its times and sentences. */
type NarratedSceneDef = {id: string; durationSec?: never; sentences?: never; Component: FC<SceneProps>};
export type VideoDef = {style: Style; fps?: number; scenes: (SceneDef | NarratedSceneDef)[]};
export type Video = Required<VideoDef>;

const DEFAULT_FPS = 30;

const styleProblems = (style: Style | undefined) => {
  if (!style) return ['style: is missing'];
  const {fonts, colors, strokeWidth, Background} = style;
  const problems: string[] = [];
  if (!fonts?.length) problems.push('style.fonts: needs at least one font');
  fonts?.forEach((font, i) => {
    if (!font?.family) problems.push(`style.fonts[${i}].family: is missing`);
    if (!font?.src) problems.push(`style.fonts[${i}].src: is missing`);
  });
  COLOR_NAMES.forEach((name) => {
    if (!colors?.[name]) problems.push(`style.colors.${name}: is missing`);
  });
  if (!(strokeWidth > 0 && strokeWidth < Infinity)) problems.push('style.strokeWidth: must be more than 0');
  if (!Background) problems.push('style.Background: is missing');
  return problems;
};

const problemsOf = ({style, fps = DEFAULT_FPS, scenes}: VideoDef) => {
  const problems = styleProblems(style);
  if (!Number.isInteger(fps) || fps < 24 || fps > 60) problems.push('fps: must be a whole number from 24 to 60');
  if (!scenes?.length) return [...problems, 'scenes: needs at least one scene'];

  const seen = new Set<string>();
  scenes.forEach(({id, durationSec, sentences = [], Component}, i) => {
    const at = `scenes[${i}]`;
    if (!id) problems.push(`${at}.id: is missing`);
    else if (seen.has(id)) problems.push(`${at}.id: duplicate id "${id}"`);
    seen.add(id);
    if (!Component) problems.push(`${at}.Component: is missing`);
    // Whether a duration and times are needed depends on the voice, see narration.ts.
    const timed = durationSec !== undefined;
    // Written this way around so NaN is rejected as well.
    if (timed && !(durationSec > 0 && durationSec < Infinity)) problems.push(`${at}.durationSec: must be more than 0`);
    sentences.forEach(({atSec, endSec, text}, s) => {
      const sentence = `${at}.sentences[${s}]`;
      if (!text?.trim()) problems.push(`${sentence}.text: is empty`);
      if (!timed) return;
      if (!(atSec >= 0 && atSec < durationSec)) problems.push(`${sentence}.atSec: must be inside the scene (0 to ${durationSec}s)`);
      else if (s && !(atSec > sentences[s - 1].atSec)) problems.push(`${sentence}.atSec: must be after the previous sentence`);
      else if (endSec !== undefined && !(endSec > atSec && endSec <= (sentences[s + 1]?.atSec ?? durationSec))) {
        problems.push(`${sentence}.endSec: must be after atSec, and not after the next sentence or the scene`);
      }
    });
  });
  return problems;
};

export const refuseInvalid = (problems: string[]) => {
  if (problems.length) throw new Error(`Invalid video:\n${problems.map((p) => `- ${p}`).join('\n')}`);
};

/** Entry point of a video: the default export of its Video.tsx. */
export const defineVideo = (video: VideoDef): Video => {
  refuseInvalid(problemsOf(video));
  return {...video, fps: video.fps ?? DEFAULT_FPS};
};
