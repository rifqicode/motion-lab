import type {FC} from 'react';
import {COLOR_NAMES, type Style} from '../styles/types.ts';

/** One sentence of the narration, in seconds from the start of its scene. */
export type Sentence = {atSec: number; /** When its speech ends; known from a voice. */ endSec?: number; text: string};
/** What the engine passes to the component of a scene; at() is when a phrase of the narration is spoken. */
export type SceneProps = {durationSec: number; sentences: Sentence[]; at: (phrase: string) => number};
export type SceneDef = {id: string; durationSec: number; sentences?: Sentence[]; Component: FC<SceneProps>};
/** A scene of a video with a voice.json, which provides its times and sentences. */
type NarratedSceneDef = {id: string; durationSec?: never; sentences?: never; Component: FC<SceneProps>};
const INTRO_SERIES = ['BUG', 'BREAKING', 'EXPLAIN', 'NEW'] as const;
/**
 * The character cover, narrated by the first scene of the script. title has at most 8 words; a line break in it splits the line.
 * durationSec is only for a video without voice.json. version is the label on the thumbnail, such as v1.3.
 * bugs (1-10) is for BUG: the worse the case, the more. ticker is the running text of BREAKING, else the title.
 */
export type Intro = {series: (typeof INTRO_SERIES)[number]; title: string; bugs?: number; ticker?: string; durationSec?: number; version?: string};
/** The closing card after the last scene; needs an intro, whose series it takes. Silent for now. */
export type Outro = {lesson: string; question: string; durationSec?: number};
export type VideoDef = {style: Style; fps?: number; intro?: Intro; outro?: Outro; scenes: (SceneDef | NarratedSceneDef)[]};
export type Video = Required<Omit<VideoDef, 'intro' | 'outro'>> & Pick<VideoDef, 'intro' | 'outro'>;

const DEFAULT_FPS = 30;
const MAX_TITLE_WORDS = 8;
const MAX_BUGS = 10;
const INTRO_ID = 'intro';
const OUTRO_ID = 'outro';
const OUTRO_SEC = 6;
const MAX_OUTRO_WORDS = 12;

const outroProblems = (outro: Outro | undefined, intro: Intro | undefined) => {
  if (!outro) return [];
  const problems = intro ? [] : ['outro: needs an intro'];
  for (const field of ['lesson', 'question'] as const) {
    const text = outro[field]?.trim();
    if (!text || text.split(/\s+/).length > MAX_OUTRO_WORDS) problems.push(`outro.${field}: must have 1 to ${MAX_OUTRO_WORDS} words`);
  }
  const {durationSec} = outro;
  if (durationSec !== undefined && !(durationSec > 0 && durationSec < Infinity)) problems.push('outro.durationSec: must be more than 0');
  return problems;
};

const introProblems = (intro: Intro | undefined) => {
  if (!intro) return [];
  const {series, title, bugs, ticker, durationSec, version} = intro;
  const problems: string[] = [];
  if (!INTRO_SERIES.includes(series)) problems.push(`intro.series: must be one of ${INTRO_SERIES.join(', ')}`);
  if (!title?.trim() || title.trim().split(/\s+/).length > MAX_TITLE_WORDS) problems.push(`intro.title: must have 1 to ${MAX_TITLE_WORDS} words`);
  if (bugs !== undefined && !(Number.isInteger(bugs) && bugs >= 1 && bugs <= MAX_BUGS)) problems.push(`intro.bugs: must be a whole number from 1 to ${MAX_BUGS}`);
  if (ticker !== undefined && !ticker.trim()) problems.push('intro.ticker: is empty');
  if (version !== undefined && !/^v\d{1,3}\.\d{1,3}$/.test(version)) problems.push('intro.version: must look like v1.0');
  if (durationSec !== undefined && !(durationSec > 0 && durationSec < Infinity)) problems.push('intro.durationSec: must be more than 0');
  return problems;
};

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

const problemsOf = ({style, fps = DEFAULT_FPS, intro, outro, scenes}: VideoDef) => {
  const problems = [...styleProblems(style), ...introProblems(intro), ...outroProblems(outro, intro)];
  if (!Number.isInteger(fps) || fps < 24 || fps > 60) problems.push('fps: must be a whole number from 24 to 60');
  if (!scenes?.length) return [...problems, 'scenes: needs at least one scene'];

  const seen = new Set<string>();
  scenes.forEach(({id, durationSec, sentences = [], Component}, i) => {
    const at = `scenes[${i}]`;
    if (!id) problems.push(`${at}.id: is missing`);
    else if (intro && id === INTRO_ID) problems.push(`${at}.id: "${INTRO_ID}" is taken by the intro`);
    else if (outro && id === OUTRO_ID) problems.push(`${at}.id: "${OUTRO_ID}" is taken by the outro`);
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

/** The video with its intro, if any, as the first scene; with a voice, that scene gets its time from voice.json. */
export const withIntroScene = (video: Video, Component: FC<SceneProps>, voiced: boolean): Video => {
  const {intro, scenes} = video;
  if (!intro) return video;
  if (voiced) return {...video, scenes: [{id: INTRO_ID, Component}, ...scenes]};
  if (intro.durationSec === undefined) refuseInvalid(['intro.durationSec: is missing, and there is no voice.json']);
  return {...video, scenes: [{id: INTRO_ID, durationSec: intro.durationSec!, Component}, ...scenes]};
};

/** The video with its outro, if any, as the last scene. */
export const withOutroScene = (video: Video, Component: FC<SceneProps>, voiced: boolean): Video => {
  const {outro, scenes} = video;
  if (!outro) return video;
  if (voiced) refuseInvalid(['outro: a video with voice.json is not supported yet']);
  return {...video, scenes: [...scenes, {id: OUTRO_ID, durationSec: outro.durationSec ?? OUTRO_SEC, Component}]};
};
