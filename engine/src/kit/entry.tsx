import source from 'motion-lab-content';
import voiceSrc from 'motion-lab-voice';
import voiceData from 'motion-lab-voice-data';
import {AbsoluteFill, Composition, Html5Audio, registerRoot, Sequence, useCurrentFrame} from 'remotion';
import {loadFonts} from '../styles/fonts.ts';
import {withIntroScene, withOutroScene, type SceneProps} from './defineVideo.ts';
import {INTRO_FONTS, IntroCover} from './intro.tsx';
import {OutroCover} from './outro.tsx';
import {POSE_FRAME, Thumbnail} from './thumbnail.tsx';
import {timedVideo} from './narration.ts';
import {sceneRanges, totalFrames} from './timing.ts';
import type {Outline} from './check.ts';
import {CrashCatcher, Probe} from './Probe.tsx';
import {StyleContext} from './style.ts';
import type {Style} from '../styles/types.ts';

const {intro, outro} = source;
const OutroScene = () => <OutroCover {...outro!} series={intro!.series} bugs={intro!.bugs} />;
const IntroScene = (props: SceneProps) => <IntroCover {...intro!} durationSec={props.durationSec} sentences={props.sentences} pauses={pauses} />;
const video = timedVideo(withOutroScene(withIntroScene(source, IntroScene, voiceData !== ''), OutroScene, voiceData !== ''), voiceData);
// The intro starts the video, so the times in the voice are its own.
const pauses = intro && voiceData ? voiceData.scenes[0].sentences.flatMap((s) => s.pauses) : [];
const {Background} = video.style;
// The fonts of the style come first, so the first one stays the default.
const fonts = intro ? [...video.style.fonts, ...INTRO_FONTS] : video.style.fonts;
// Outside the component, so the fonts are loaded once and not for every frame.
const styleContext = {style: video.style, fontsReady: loadFonts(fonts)};

type ContentProps = {fonts: string[]; colors: Style['colors']; scenes: Outline; check: boolean};

const Content = ({check}: ContentProps) => {
  const frame = useCurrentFrame();
  const ranges = sceneRanges(video.scenes, video.fps);
  const content = (
    <StyleContext value={styleContext}>
      <AbsoluteFill style={{fontFamily: JSON.stringify(fonts[0].family)}}>
        <svg viewBox="0 0 1080 1920" width="100%" height="100%"><Background /></svg>
        {video.scenes.map(({id, durationSec, sentences, at, Component}, i) => {
          const scene = <Component durationSec={durationSec} sentences={sentences} at={at} />;
          return <Sequence key={id} name={id} {...ranges[i]}>{check ? <CrashCatcher frame={frame}>{scene}</CrashCatcher> : scene}</Sequence>;
        })}
      </AbsoluteFill>
    </StyleContext>
  );
  // The check only looks, so it needs no sound.
  if (check) return <Probe>{content}</Probe>;
  return <>{content}{voiceSrc ? <Html5Audio src={voiceSrc} /> : null}</>;
};

// The props also tell the command line what is in the video.
const props: ContentProps = {
  fonts: fonts.map(({family}) => family),
  colors: video.style.colors,
  scenes: video.scenes.map(({id, durationSec, sentences}) => ({id, durationSec, sentences})),
  check: false,
};
const Still = () => (
  <StyleContext value={styleContext}>
    <Thumbnail {...intro!} />
  </StyleContext>
);
registerRoot(() => (
  <>
    <Composition id="content" component={Content} width={1080} height={1920} fps={video.fps}
      durationInFrames={totalFrames(video.scenes, video.fps)} defaultProps={props} />
    {intro ? <Composition id="thumbnail" component={Still} width={1080} height={1920} fps={30} durationInFrames={POSE_FRAME + 1} /> : null}
  </>
));
