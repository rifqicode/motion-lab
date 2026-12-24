import type {Spec} from './schema.ts';
import {readingSec} from './timing.ts';

const MIN_READING_SEC = 1.5;
const round = (sec: number) => Math.round(sec * 100) / 100;

const textsOf = (scene: Spec['scenes'][number]) =>
  scene.type === 'hook'
    ? scene.lines.map(({atSec, text}, i) => ({atSec, text, path: `lines[${i}].text`}))
    : scene.cues.flatMap(({atSec, note}, i) => (note ? [{atSec, text: note, path: `cues[${i}].note`}] : []));

/** Lines and notes that are followed too soon by the next one, or by the end of the scene. */
export const readingWarnings = (spec: Spec) =>
  spec.scenes.flatMap((scene, s) => {
    const texts = textsOf(scene).sort((a, b) => a.atSec - b.atSec);
    return texts.flatMap(({atSec, text, path}, i) => {
      const available = round((texts[i + 1]?.atSec ?? scene.durationSec) - atSec);
      const needed = Math.max(MIN_READING_SEC, Math.ceil(readingSec(text) * 10) / 10);
      return available < needed ? [`scenes[${s}].${path}: has ${available}s before the next text or scene end, needs ${needed}s to read`] : [];
    });
  });
