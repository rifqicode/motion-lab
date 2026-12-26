import source from 'motion-lab-content';
import voiceSrc from 'motion-lab-voice';
import voiceData from 'motion-lab-voice-data';
import {AbsoluteFill, Composition, Html5Audio, registerRoot, Sequence, useCurrentFrame} from 'remotion';
import {timedVideo} from './narration.ts';
import {sceneRanges, totalFrames} from './timing.ts';
import type {Outline} from './check.ts';
import type {ThemeName} from './defineVideo.ts';
import {CrashCatcher, Probe} from './Probe.tsx';
import {ThemeContext, THEMES} from './themes.ts';

const video = timedVideo(source, voiceData);

type ContentProps = {theme: ThemeName; font: string; scenes: Outline; check: boolean};

const Content = ({theme, check}: ContentProps) => {
  const frame = useCurrentFrame();
  const {fontFamily, Background} = THEMES[theme];
  const ranges = sceneRanges(video.scenes, video.fps);
  const content = (
    <ThemeContext value={THEMES[theme]}>
      <AbsoluteFill style={{fontFamily}}>
        <svg viewBox="0 0 1080 1920" width="100%" height="100%"><Background /></svg>
        {video.scenes.map(({id, durationSec, sentences, at, Component}, i) => {
          const scene = <Component durationSec={durationSec} sentences={sentences} at={at} />;
          return <Sequence key={id} name={id} {...ranges[i]}>{check ? <CrashCatcher frame={frame}>{scene}</CrashCatcher> : scene}</Sequence>;
        })}
      </AbsoluteFill>
    </ThemeContext>
  );
  // The check only looks, so it needs no sound.
  if (check) return <Probe>{content}</Probe>;
  return <>{content}{voiceSrc ? <Html5Audio src={voiceSrc} /> : null}</>;
};

// The props also tell the command line what is in the video.
const props: ContentProps = {
  theme: video.theme,
  font: THEMES[video.theme].fontFamily,
  scenes: video.scenes.map(({id, durationSec, sentences}) => ({id, durationSec, sentences})),
  check: false,
};
registerRoot(() => (
  <Composition id="content" component={Content} width={1080} height={1920} fps={video.fps}
    durationInFrames={totalFrames(video.scenes, video.fps)} defaultProps={props} />
));
