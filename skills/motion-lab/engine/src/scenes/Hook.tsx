import {AbsoluteFill, useCurrentFrame} from 'remotion';
import type {HookScene} from '../spec/schema.ts';
import {cueFrames} from '../spec/timing.ts';
import type {Box} from '../styles/types.ts';
import {HookVisual} from './HookVisual.tsx';
import {SAFE} from './layout.ts';
import {Presenter} from './Presenter.tsx';
import type {SceneProps} from './SceneFrame.tsx';

const layoutOf = (scene: HookScene): {headline: Box; lines: {top: number; step: number; h: number}} => {
  if (!scene.visual) return {headline: {...SAFE, y: 340, h: 500}, lines: {top: 900, step: 175, h: 150}};
  // Under a picture, three lines leave less room for the headline.
  const headline = {...SAFE, y: 750, h: scene.lines.length === 3 ? 205 : 320};
  return {headline, lines: {top: headline.y + headline.h + 25, step: 155, h: 142}};
};

export const Hook = ({scene, style, fps, durationInFrames}: SceneProps<HookScene>) => {
  const frame = useCurrentFrame();
  const {Background, Headline, Note} = style;
  const {headline, lines: area} = layoutOf(scene);
  const lines = cueFrames(scene.lines, fps, durationInFrames);
  const timeOf = (action: 'expire' | 'flood') => {
    const line = lines.find((l) => l.action === action);
    return line && line.frame / fps;
  };
  const visual = scene.visual ? (
    <HookVisual id={scene.id} kind={scene.visual.kind} style={style} now={frame / fps} expireAt={timeOf('expire')} floodAt={timeOf('flood')} />
  ) : null;
  return (
    <AbsoluteFill>
      <svg viewBox="0 0 1080 1920" width="100%" height="100%">
        <Background />
        {visual}
        {scene.pose ? <Presenter scene={scene} texts={scene.lines} style={style} pose={scene.pose} now={frame / fps} /> : null}
      </svg>
      <Headline text={scene.title} box={headline} age={frame / fps} />
      {lines.map((line, i) =>
        frame >= line.frame ? (
          <Note key={i} text={line.text} box={{...SAFE, y: area.top + i * area.step, h: area.h}} age={(frame - line.frame) / fps} />
        ) : null,
      )}
    </AbsoluteFill>
  );
};
