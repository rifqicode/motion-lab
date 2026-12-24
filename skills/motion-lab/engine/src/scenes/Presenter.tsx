import type {Pose} from '../spec/schema.ts';
import {sinceLatest, speechLevel} from '../spec/timing.ts';
import type {Style} from '../styles/types.ts';
import {PRESENTER} from './layout.ts';

const TITLE_SPEECH_SEC = 0.4;

/** Small character below all text that reads the title and the texts; nothing in styles without a character. */
export const Presenter = ({scene, texts, style, pose, now, introSec = 0}: {
  scene: {id: string; title: string}; texts: {atSec: number; text: string}[];
  style: Style; pose: Pose; now: number; introSec?: number;
}) => {
  const {Character} = style;
  if (!Character) return null;
  const spoken = [{atSec: TITLE_SPEECH_SEC, text: scene.title}, ...texts];
  return <Character id={`${scene.id}-character`} pose={pose} {...PRESENTER} age={now - introSec} talk={speechLevel(spoken, now)} textAge={sinceLatest(spoken, now)} />;
};
