import {useCurrentFrame} from 'remotion';
import {cueFrames} from '../spec/timing.ts';

/** Cues in playback order with their age in seconds, the ones that already started, and the note on screen. */
export const useCues = <T extends {atSec: number; note?: string}>(all: T[], fps: number, durationInFrames: number) => {
  const frame = useCurrentFrame();
  const cues = cueFrames(all, fps, durationInFrames).map((cue) => ({...cue, age: (frame - cue.frame) / fps}));
  const past = cues.filter((cue) => cue.age >= 0);
  return {now: frame / fps, cues, past, note: past.findLast((cue) => cue.note)};
};
