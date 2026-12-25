import video from 'motion-lab-content';
import {AbsoluteFill, Composition, registerRoot, Sequence, useCurrentFrame} from 'remotion';
import {sceneRanges, totalFrames} from '../spec/timing.ts';
import type {Outline} from './check.ts';
import type {ThemeName} from './defineVideo.ts';
import {CrashCatcher, Probe} from './Probe.tsx';
import {ThemeContext, THEMES} from './themes.ts';

type ContentProps = {theme: ThemeName; font: string; scenes: Outline; check: boolean};

const Content = ({theme, check}: ContentProps) => {
  const frame = useCurrentFrame();
  const {fontFamily, Background} = THEMES[theme];
  const ranges = sceneRanges(video.scenes, video.fps);
  const content = (
    <ThemeContext value={THEMES[theme]}>
      <AbsoluteFill style={{fontFamily}}>
        <svg viewBox="0 0 1080 1920" width="100%" height="100%"><Background /></svg>
        {video.scenes.map(({id, durationSec, texts = [], Component}, i) => {
          const scene = <Component texts={texts} durationSec={durationSec} />;
          return <Sequence key={id} name={id} {...ranges[i]}>{check ? <CrashCatcher frame={frame}>{scene}</CrashCatcher> : scene}</Sequence>;
        })}
      </AbsoluteFill>
    </ThemeContext>
  );
  return check ? <Probe>{content}</Probe> : content;
};

// The props also tell the command line what is in the video.
const props: ContentProps = {
  theme: video.theme,
  font: THEMES[video.theme].fontFamily,
  scenes: video.scenes.map(({id, durationSec, texts}) => ({id, durationSec, texts})),
  check: false,
};
registerRoot(() => (
  <Composition id="content" component={Content} width={1080} height={1920} fps={video.fps}
    durationInFrames={totalFrames(video.scenes, video.fps)} defaultProps={props} />
));
