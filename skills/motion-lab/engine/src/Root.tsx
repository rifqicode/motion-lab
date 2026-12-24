import {Composition} from 'remotion';
import sample from '../specs/cache-stampede.json';
import {parseSpec} from './spec/schema.ts';
import {totalFrames} from './spec/timing.ts';
import {STYLES, type StyleName} from './styles/index.ts';
import {Video, type VideoProps} from './Video.tsx';

const defaultSpec = parseSpec(sample);

const calculateMetadata = ({props}: {props: VideoProps}) => {
  const spec = parseSpec(props.spec);
  return {fps: spec.fps, durationInFrames: totalFrames(spec.scenes, spec.fps), props: {...props, spec}};
};

/** One composition per style, named after the style. */
export const Root = () => (
  <>
    {(Object.keys(STYLES) as StyleName[]).map((style) => (
      <Composition key={style} id={style} component={Video} width={1080} height={1920} fps={30} durationInFrames={1}
        defaultProps={{spec: defaultSpec, style}} calculateMetadata={calculateMetadata} />
    ))}
  </>
);
