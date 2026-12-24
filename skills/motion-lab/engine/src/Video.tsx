import {AbsoluteFill, Sequence} from 'remotion';
import {Comparison} from './scenes/Comparison.tsx';
import {Diagram} from './scenes/Diagram.tsx';
import {Hook} from './scenes/Hook.tsx';
import {Lock} from './scenes/Lock.tsx';
import type {SceneProps} from './scenes/SceneFrame.tsx';
import type {Spec} from './spec/schema.ts';
import {sceneRanges} from './spec/timing.ts';
import {STYLES, type StyleName} from './styles/index.ts';

export type VideoProps = {spec: Spec; style: StyleName};

const Scene = ({scene, ...rest}: SceneProps<Spec['scenes'][number]>) => {
  switch (scene.type) {
    case 'hook':
      return <Hook scene={scene} {...rest} />;
    case 'diagram':
      return <Diagram scene={scene} {...rest} />;
    case 'comparison':
      return <Comparison scene={scene} {...rest} />;
    case 'lock':
      return <Lock scene={scene} {...rest} />;
  }
};

export const Video = ({spec, style}: VideoProps) => {
  const ranges = sceneRanges(spec.scenes, spec.fps);
  return (
    <AbsoluteFill>
      {spec.scenes.map((scene, i) => (
        <Sequence key={scene.id} name={scene.id} {...ranges[i]}>
          <Scene scene={scene} style={STYLES[style]} fps={spec.fps} durationInFrames={ranges[i].durationInFrames} />
        </Sequence>
      ))}
    </AbsoluteFill>
  );
};
