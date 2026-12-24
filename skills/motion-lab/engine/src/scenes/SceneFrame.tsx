import type {ReactNode} from 'react';
import {AbsoluteFill} from 'remotion';
import type {Pose} from '../spec/schema.ts';
import type {Style} from '../styles/types.ts';
import {NOTE, TITLE} from './layout.ts';
import {Presenter} from './Presenter.tsx';

export type SceneProps<S> = {scene: S; style: Style; fps: number; durationInFrames: number};

const PRESENTER_INTRO_SEC = 0.2;

/** Everything around the diagram of a scene with cues: background, presenter, title and note. Children are SVG. */
export const SceneFrame = ({scene, style, pose, now, note, children}: {
  scene: {id: string; title: string; cues: {atSec: number; note?: string}[]};
  style: Style; pose: Pose; now: number; note?: {note?: string; frame: number; age: number}; children: ReactNode;
}) => {
  const {Background, Title, Note} = style;
  const texts = scene.cues.flatMap(({atSec, note: text}) => (text ? [{atSec, text}] : []));
  return (
    <AbsoluteFill>
      <svg viewBox="0 0 1080 1920" width="100%" height="100%">
        <Background />
        {children}
        <Presenter scene={scene} texts={texts} style={style} pose={pose} now={now} introSec={PRESENTER_INTRO_SEC} />
      </svg>
      <Title text={scene.title} box={TITLE} age={now} />
      {note?.note ? <Note key={note.frame} text={note.note} box={NOTE} age={note.age} /> : null}
    </AbsoluteFill>
  );
};
