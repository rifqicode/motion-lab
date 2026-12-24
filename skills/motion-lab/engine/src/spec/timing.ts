type Timed = {durationSec: number};

/** Scene ranges as [from, from + durationInFrames), rounded cumulatively so scenes never gap or overlap. */
export const sceneRanges = (scenes: Timed[], fps: number) => {
  let elapsedSec = 0;
  return scenes.map(({durationSec}) => {
    const from = Math.round(elapsedSec * fps);
    elapsedSec += durationSec;
    return {from, durationInFrames: Math.round(elapsedSec * fps) - from};
  });
};

export const totalFrames = (scenes: Timed[], fps: number) =>
  sceneRanges(scenes, fps).reduce((sum, range) => sum + range.durationInFrames, 0);

export const TRAVEL_SEC = 0.85;

/** Time a request takes per edge; a longer path moves faster. */
export const hopSec = (hops: number) => (hops === 1 ? TRAVEL_SEC : 0.5);

/** Cues in playback order with scene-relative frames; ties keep spec order. */
export const cueFrames = <T extends {atSec: number}>(cues: T[], fps: number, durationInFrames: number) =>
  cues
    .map((cue) => ({...cue, frame: Math.min(Math.round(cue.atSec * fps), durationInFrames - 1)}))
    .sort((a, b) => a.atSec - b.atSec);

/** Seconds since the latest text started; Infinity before the first one. */
export const sinceLatest = (texts: {atSec: number}[], nowSec: number) =>
  texts.reduce((min, {atSec}) => (nowSec >= atSec ? Math.min(min, nowSec - atSec) : min), Infinity);

// Estimated reading speed, until a voice-over provides real timestamps.
const CHARS_PER_SEC = 16;
const FADE_SEC = 0.1;

export const readingSec = (text: string) => text.length / CHARS_PER_SEC;

/** 1 while one of the texts would be read aloud, 0 in the pauses, with a short fade in between. */
export const speechLevel = (texts: {atSec: number; text: string}[], nowSec: number) =>
  texts.reduce((max, {atSec, text}) => {
    const endSec = atSec + readingSec(text);
    return Math.max(max, Math.min(1, (nowSec - atSec) / FADE_SEC, (endSec - nowSec) / FADE_SEC));
  }, 0);
