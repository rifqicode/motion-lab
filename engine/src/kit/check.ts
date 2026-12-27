import {sceneRanges} from './timing.ts';
import type {SceneDef} from './defineVideo.ts';
import type {Style} from '../styles/types.ts';

/** left, top, right, bottom on the 1080 x 1920 grid. */
export type Rect = [number, number, number, number];
export type SeenText = {
  text: string;
  /** One per line. */
  lines: Rect[];
  font: string;
  /** Font size as it appears on the grid, after all scaling. */
  size: number;
  /** Share of the letters with a solid object on top, 0 to 1. */
  covered: number;
  clipped: boolean;
  /** Too long for its Text box, even at the smallest size. */
  tooLong: boolean;
  /** Sticks out of the Card it is in. */
  outsideCard: boolean;
};
/** What the probe saw in one frame. */
export type Sample = {frame: number; texts: SeenText[]; brokenImages: string[]; animations: number};
export type Crash = {frame: number; crash: string};
export type Outline = Pick<SceneDef, 'id' | 'durationSec' | 'sentences'>[];
export type Problem = {level: 'error' | 'warning'; where?: string; message: string};

export const PROBE_PREFIX = 'MOTION-LAB-CHECK ';
const SCREEN: Rect = [0, 0, 1080, 1920];
// Conservative margins that keep text clear of the Shorts/Reels/TikTok UI.
const SAFE_RECT: Rect = [150, 260, 930, 1440];
const EVERY_SEC = 0.5;
// A position must stay wrong for about two samples, so text that only passes by is not reported.
const STEADY_SEC = 0.4;
const TOLERANCE = 3;
// Smaller text is hard to read on a phone.
const MIN_FONT_SIZE = 28;
const TOO_SMALL = `is smaller than ${MIN_FONT_SIZE}px`;
// High enough that a line striking a text through is not reported.
const MAX_COVERED = 0.4;
// Text on background, and the least contrast ratio it needs.
const CONTRASTS = [
  ['ink', 'paper', 4.5], ['ink', 'surface', 4.5], ['ink', 'highlight', 4.5],
  ['muted', 'paper', 3], ['muted', 'surface', 3],
] as const;

/** Every half second, plus the middle and end of the time each sentence has. */
export const sampleFrames = (scenes: Outline, fps: number) => {
  const ranges = sceneRanges(scenes, fps);
  return scenes.flatMap(({durationSec, sentences = []}, i) => {
    const {from, durationInFrames} = ranges[i];
    const secs = [durationSec];
    for (let sec = 0; sec < durationSec; sec += EVERY_SEC) secs.push(sec);
    const starts = sentences.map(({atSec}) => atSec);
    starts.forEach((start, n) => {
      const end = starts[n + 1] ?? durationSec;
      secs.push((start + end) / 2, end - 1 / fps);
    });
    const frames = secs.map((sec) => Math.max(0, Math.min(Math.round(sec * fps), durationInFrames - 1)));
    return [...new Set(frames)].sort((a, b) => a - b).map((frame) => from + frame);
  });
};

/** Line boxes are taller than their letters. */
const letters = ([l, t, r, b]: Rect): Rect => [l, t + (b - t) * 0.2, r, b - (b - t) * 0.2];
export const isInside = (line: Rect, area: Rect) => {
  const [l, t, r, b] = letters(line);
  return l >= area[0] - TOLERANCE && t >= area[1] - TOLERANCE && r <= area[2] + TOLERANCE && b <= area[3] + TOLERANCE;
};
const touches = (a: Rect, b: Rect) => {
  const [p, q] = [letters(a), letters(b)];
  return Math.min(p[2], q[2]) - Math.max(p[0], q[0]) > TOLERANCE && Math.min(p[3], q[3]) - Math.max(p[1], q[1]) > TOLERANCE;
};
const isOnScreen = ({lines}: SeenText) => lines.some(([l, t, r, b]) => r > SCREEN[0] && l < SCREEN[2] && b > SCREEN[1] && t < SCREEN[3]);

type Finding = {level: Problem['level']; message: string; steady?: boolean};

const findingsOf = (sample: Sample, fonts: string[]) => {
  const found: Finding[] = [];
  const error = (message: string, steady = false) => found.push({level: 'error', message, steady});
  const warning = (message: string, steady = false) => found.push({level: 'warning', message, steady});
  const texts = sample.texts.filter(isOnScreen);
  texts.forEach((seen, i) => {
    const name = `"${seen.text}"`;
    if (!fonts.includes(seen.font)) warning(`${name} uses the font ${seen.font}, the style has ${fonts.join(', ')}`);
    if (seen.size < MIN_FONT_SIZE - 0.5) warning(`${name} ${TOO_SMALL}`, true);
    if (seen.covered >= MAX_COVERED) warning(`${name} is covered by an object`, true);
    if (seen.tooLong) error(`${name} does not fit its box`, true);
    if (seen.clipped) error(`${name} is cut off by its container`, true);
    if (seen.lines.some((line) => !isInside(line, SCREEN))) error(`${name} is cut off by the edge of the screen`, true);
    else if (seen.lines.some((line) => !isInside(line, SAFE_RECT))) warning(`${name} is outside the safe area`, true);
    if (seen.outsideCard) warning(`${name} sticks out of its card`, true);
    texts.slice(i + 1).forEach((other) => {
      // The same text twice is usually a shadow or outline.
      if (other.text !== seen.text && seen.lines.some((a) => other.lines.some((b) => touches(a, b)))) warning(`${name} overlaps "${other.text}"`, true);
    });
  });
  sample.brokenImages.forEach((src) => error(`image cannot be loaded: ${src}`));
  if (sample.animations) error('uses a CSS animation or transition, which renders unpredictably; use the frame instead');
  return found;
};

/** WCAG relative luminance of a #rgb or #rrggbb color. */
const luminance = (color: string) => {
  const hex = color.match(/^#([\da-f]{3}|[\da-f]{6})$/i)?.[1];
  if (!hex) return undefined;
  const full = hex.length === 3 ? [...hex].map((c) => c + c).join('') : hex;
  const [r, g, b] = [0, 2, 4].map((i) => {
    const value = parseInt(full.slice(i, i + 2), 16) / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

/** Text colors of a style that are hard to read on its backgrounds. */
export const contrastProblems = (colors: Style['colors']): Problem[] =>
  CONTRASTS.flatMap(([text, background, least]): Problem[] => {
    const [a, b] = [luminance(colors[text]), luminance(colors[background])];
    const pair = `style.colors.${text} on ${background}`;
    if (a === undefined || b === undefined) return [{level: 'warning', message: `${pair}: contrast not checked, use #rgb or #rrggbb`}];
    const ratio = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
    // Rounded down, so a failing ratio is never shown as the minimum.
    return ratio >= least ? [] : [{level: 'warning', message: `${pair}: contrast is ${(Math.floor(ratio * 100) / 100).toFixed(2)}:1, needs ${least}:1`}];
  });

const sec = (value: number) => `${Math.round(value * 10) / 10}s`;

/** A small text usually comes back in later scenes and is fixed in one place, so it is reported once. */
const reportSmallOnce = (problems: (Problem & {scene?: string})[]): Problem[] => {
  const scenesOf = new Map<string, string[]>();
  problems.forEach(({message, scene}) => scene && scenesOf.set(message, [...(scenesOf.get(message) ?? []), scene]));
  return problems.flatMap(({scene, ...problem}): Problem[] => {
    if (!problem.message.endsWith(TOO_SMALL)) return [problem];
    const [first, ...others] = scenesOf.get(problem.message)!;
    if (scene !== first) return [];
    return [others.length ? {...problem, message: `${problem.message}, also in ${others.join(', ')}`} : problem];
  });
};

/** Everything wrong with a video, based on what was seen in the sampled frames. */
export const findProblems = ({scenes, fps, fonts, samples, crashes}: {scenes: Outline; fps: number; fonts: string[]; samples: Sample[]; crashes: Crash[]}): Problem[] => {
  const ranges = sceneRanges(scenes, fps);
  const found = scenes.flatMap((scene, i): (Problem & {scene?: string})[] => {
    const {from, durationInFrames} = ranges[i];
    const isOwn = ({frame}: {frame: number}) => frame >= from && frame < from + durationInFrames;
    const own = samples.filter(isOwn).sort((a, b) => a.frame - b.frame);
    const place = (first: number, last = first) =>
      `${scene.id} ${sec(first)}${last > first ? `-${sec(last)}` : ''}, video ${sec(from / fps + first)}`;

    const crash = crashes.filter(isOwn).sort((a, b) => a.frame - b.frame)[0];
    // Nothing else in a crashed scene can be trusted.
    if (crash) return [{level: 'error', where: place((crash.frame - from) / fps), message: `crashes: ${crash.crash}`}];

    const runs = new Map<string, (Finding & {start: number; end: number})[]>();
    own.forEach((sample, n) => {
      const findings = new Map(findingsOf(sample, fonts).map((f) => [f.message, f]));
      findings.forEach((finding, key) => {
        const list = runs.get(key) ?? [];
        const last = list.at(-1);
        if (last?.end === n - 1) last.end = n;
        else list.push({...finding, start: n, end: n});
        runs.set(key, list);
      });
    });
    const time = (n: number) => (own[n].frame - from) / fps;
    const seen = [...runs.values()].flatMap((list) => {
      const real = list.filter((r) => !r.steady || time(r.end) - time(r.start) >= STEADY_SEC || r.end - r.start === own.length - 1);
      return real.length ? [{scene: scene.id, level: real[0].level, where: place(time(real[0].start), time(real.at(-1)!.end)), message: real[0].message}] : [];
    });

    const onScreen = new Set(own.flatMap(({texts}) => texts.filter(isOnScreen).map(({text}) => text)));
    const outside = [...new Set(own.flatMap(({texts}) => texts.map(({text}) => text)))]
      .filter((text) => !onScreen.has(text))
      .map((text): Problem => ({level: 'error', where: place(0), message: `"${text}" is outside the screen for the whole scene`}));
    return [...seen, ...outside];
  });
  const problems = reportSmallOnce(found);
  return [...problems.filter(({level}) => level === 'error'), ...problems.filter(({level}) => level === 'warning')];
};

export const formatProblem = ({level, where, message}: Problem) => `- ${level}${where ? ` [${where}]` : ''}: ${message}`;
