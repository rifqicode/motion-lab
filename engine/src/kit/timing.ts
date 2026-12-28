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
