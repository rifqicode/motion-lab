import type {Sentence} from './defineVideo.ts';

export type Pause = {start: number; end: number};

/** How far a speaking mouth is open at now, from 0 (silent) to 1. It follows the timing of the speech, not its sounds. */
export const mouthOpen = (now: number, sentences: Sentence[], pauses: Pause[], durationSec: number) => {
  const speaking = sentences.some(({atSec, endSec = sentences.find((s) => s.atSec > atSec)?.atSec ?? durationSec}) => now >= atSec && now < endSec)
    && !pauses.some(({start, end}) => now >= start && now < end);
  return speaking ? 0.2 + 0.8 * Math.abs(Math.sin(now * 14)) * (0.7 + 0.3 * Math.sin(now * 5.3)) : 0;
};
