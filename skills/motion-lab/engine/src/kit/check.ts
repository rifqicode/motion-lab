import {SAFE} from '../scenes/layout.ts';
import {sceneRanges} from '../spec/timing.ts';
import {readingWarnings, type SceneDef} from './defineVideo.ts';

/** left, top, right, bottom on the 1080 x 1920 grid. */
export type Rect = [number, number, number, number];
export type SeenText = {
  text: string;
  /** One per line. */
  lines: Rect[];
  font: string;
  clipped: boolean;
  /** Too long for its Text box, even at the smallest size. */
  tooLong: boolean;
  /** Sticks out of the Card it is in. */
  outsideCard: boolean;
};
/** What the probe saw in one frame. */
export type Sample = {frame: number; texts: SeenText[]; shown: string; brokenImages: string[]; animations: number; presenter: boolean};
export type Crash = {frame: number; crash: string};
export type Outline = Pick<SceneDef, 'id' | 'durationSec' | 'texts'>[];
export type Problem = {level: 'error' | 'warning'; where?: string; message: string};

export const PROBE_PREFIX = 'MOTION-LAB-CHECK ';
const SCREEN: Rect = [0, 0, 1080, 1920];
const SAFE_RECT: Rect = [SAFE.x, SAFE.y, SAFE.x + SAFE.w, SAFE.y + SAFE.h];
const EVERY_SEC = 0.5;
// A position must stay wrong for about two samples, so text that only passes by is not reported.
const STEADY_SEC = 0.4;
const TOLERANCE = 3;

/** Every half second, plus the middle and end of the time each text has. */
export const sampleFrames = (scenes: Outline, fps: number) => {
  const ranges = sceneRanges(scenes, fps);
  return scenes.flatMap(({durationSec, texts = []}, i) => {
    const {from, durationInFrames} = ranges[i];
    const secs = [durationSec];
    for (let sec = 0; sec < durationSec; sec += EVERY_SEC) secs.push(sec);
    const starts = texts.map(({atSec}) => atSec).sort((a, b) => a - b);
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
export const touches = (a: Rect, b: Rect) => {
  const [p, q] = [letters(a), letters(b)];
  return Math.min(p[2], q[2]) - Math.max(p[0], q[0]) > TOLERANCE && Math.min(p[3], q[3]) - Math.max(p[1], q[1]) > TOLERANCE;
};
const isOnScreen = ({lines}: SeenText) => lines.some(([l, t, r, b]) => r > SCREEN[0] && l < SCREEN[2] && b > SCREEN[1] && t < SCREEN[3]);
const compact = (text: string) => text.replace(/\s+/g, '');

type Finding = {level: Problem['level']; message: string; steady?: boolean};

const findingsOf = (sample: Sample, font: string, middleScene: boolean) => {
  const found: Finding[] = [];
  const error = (message: string, steady = false) => found.push({level: 'error', message, steady});
  const warning = (message: string, steady = false) => found.push({level: 'warning', message, steady});
  const texts = sample.texts.filter(isOnScreen);
  texts.forEach((seen, i) => {
    const name = `"${seen.text}"`;
    if (seen.font !== font) error(`${name} uses the font ${seen.font}, the theme uses ${font}`);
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
  if (sample.presenter && middleScene) warning('the presenter is only meant for the first and last scene');
  return found;
};

const sec = (value: number) => `${Math.round(value * 10) / 10}s`;

/** Everything wrong with a video, based on what was seen in the sampled frames. */
export const findProblems = ({scenes, fps, font, samples, crashes}: {scenes: Outline; fps: number; font: string; samples: Sample[]; crashes: Crash[]}): Problem[] => {
  const ranges = sceneRanges(scenes, fps);
  const problems = scenes.flatMap((scene, i): Problem[] => {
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
      const findings = new Map(findingsOf(sample, font, i > 0 && i < scenes.length - 1).map((f) => [f.message, f]));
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
      return real.length ? [{level: real[0].level, where: place(time(real[0].start), time(real.at(-1)!.end)), message: real[0].message}] : [];
    });

    const missing = (scene.texts ?? [])
      .filter(({text}) => !own.some(({shown}) => shown.includes(compact(text))))
      .map(({atSec, text}): Problem => ({level: 'error', where: place(atSec), message: `"${text}" is in texts but never on screen`}));
    const onScreen = new Set(own.flatMap(({texts}) => texts.filter(isOnScreen).map(({text}) => text)));
    const declared = new Set((scene.texts ?? []).map(({text}) => text));
    const outside = [...new Set(own.flatMap(({texts}) => texts.map(({text}) => text)))]
      .filter((text) => !onScreen.has(text) && !declared.has(text))
      .map((text): Problem => ({level: 'error', where: place(0), message: `"${text}" is outside the screen for the whole scene`}));
    const reading = readingWarnings([scene]).map(({atSec, message}): Problem => ({level: 'warning', where: place(atSec), message}));
    return [...seen, ...missing, ...outside, ...reading];
  });
  return [...problems.filter(({level}) => level === 'error'), ...problems.filter(({level}) => level === 'warning')];
};

const UNPREDICTABLE: [RegExp, string][] = [
  [/\bMath\s*\.\s*random\b/, 'Math.random; use random(seed) from remotion'],
  [/\bDate\s*\.\s*now\b|\bnew\s+Date\s*\(\s*\)|\bperformance\s*\.\s*now\b/, 'the clock; use useSeconds()'],
  [/\b(setTimeout|setInterval|requestAnimationFrame)\s*\(/, 'a timer; use useSeconds()'],
  [/\bfetch\s*\(/, 'fetch; put the data in the video folder'],
];
// Comments and strings, since a video may well show code that contains these calls.
const NOT_CODE = /\/\*[\s\S]*?\*\/|\/\/[^\n]*|'(?:\\.|[^'\\\n])*'|"(?:\\.|[^"\\\n])*"|`(?:\\[\s\S]|[^`\\])*`/g;

/** Calls that can give a different result for every frame or render. */
export const sourceProblems = (file: string, source: string): Problem[] => {
  const code = source.replace(NOT_CODE, (part) => {
    const kept = part.startsWith('`') ? (part.match(/\$\{[^}]*\}/g) ?? []).join(' ') : '';
    return kept + '\n'.repeat(Math.max(0, part.split('\n').length - kept.split('\n').length));
  });
  return code.split('\n').flatMap((line, i) =>
    UNPREDICTABLE.filter(([pattern]) => pattern.test(line)).map(([, name]): Problem => ({level: 'error', where: `${file}:${i + 1}`, message: `uses ${name}`})),
  );
};

export const formatProblem = ({level, where, message}: Problem) => `- ${level}${where ? ` [${where}]` : ''}: ${message}`;
