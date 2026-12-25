import type {CSSProperties, ReactNode} from 'react';
import {AbsoluteFill, useCurrentFrame, useVideoConfig} from 'remotion';
import {FitText} from '../styles/FitText.tsx';
import type {Box, CharacterProps} from '../styles/types.ts';
import {sinceLatest, speechLevel} from './timing.ts';
import type {TextCue} from './defineVideo.ts';
import {ease, progress} from './motion.ts';
import {useTheme} from './themes.ts';

/** Seconds since the scene started. */
export const useSeconds = () => useCurrentFrame() / useVideoConfig().fps;

/** Full-screen SVG with a 1080 x 1920 grid. */
export const Canvas = ({children}: {children: ReactNode}) => (
  <AbsoluteFill><svg viewBox="0 0 1080 1920" width="100%" height="100%">{children}</svg></AbsoluteFill>
);

/** Moves everything inside a Canvas so that x, y is in the middle of the screen. */
export const Camera = ({x = 540, y = 960, zoom = 1, rotate = 0, children}: {x?: number; y?: number; zoom?: number; rotate?: number; children: ReactNode}) => (
  <g transform={`translate(540 960) rotate(${rotate}) scale(${zoom}) translate(${-x} ${-y})`}>{children}</g>
);

/** Text that shrinks to stay inside its box. reveal goes from 0 (hidden) to 1 and uncovers it from the left. */
export const Text = ({text, box, size = 64, align = 'left', valign = 'center', color, reveal = 1, style}: {
  text: string; box: Box; size?: number; align?: 'left' | 'center' | 'right'; valign?: 'start' | 'center' | 'end'; color?: string; reveal?: number; style?: CSSProperties;
}) => {
  const {font, fontFamily, colors} = useTheme();
  if (reveal <= 0) return null;
  const clipPath = reveal < 1 ? `inset(-10% ${100 - reveal * 100}% -30% -5%)` : undefined;
  return (
    <div style={{position: 'absolute', left: box.x, top: box.y, width: box.w, height: box.h, display: 'flex', alignItems: valign === 'center' ? 'center' : `flex-${valign}`, fontFamily, color: color ?? colors.ink}}>
      <FitText text={text} font={font} width={box.w} height={box.h} max={size} style={{lineHeight: 1.12, textAlign: align, clipPath, ...style}}>{text}</FitText>
    </div>
  );
};

/** Shows the latest of the scene's texts; each one replaces the previous. */
export const Caption = ({texts, ...rest}: {texts: TextCue[]} & Omit<Parameters<typeof Text>[0], 'text' | 'reveal'>) => {
  const now = useSeconds();
  const cue = texts.filter(({atSec}) => atSec <= now).sort((a, b) => a.atSec - b.atSec).at(-1);
  // Starts slightly uncovered, so the text is there from its first frame.
  return cue ? <Text key={cue.atSec} text={cue.text} reveal={0.02 + 0.98 * progress(now, cue.atSec, 0.4)} {...rest} /> : null;
};

const LEAVE_SEC = 0.4;

/**
 * The channel's character, inside a Canvas. Its mouth moves while one of the texts would be read aloud.
 * x and y are the center of the head; the body is cut off at floorY.
 */
export const Presenter = ({id = 'presenter', texts = [], pose = 'talk', x = 540, y = 1300, scale = 1, floorY = y + 480 * scale, enterSec = 0, leaveSec = Infinity}: {
  id?: string; texts?: TextCue[]; pose?: CharacterProps['pose']; x?: number; y?: number; scale?: number; floorY?: number; enterSec?: number; leaveSec?: number;
}) => {
  const now = useSeconds();
  const {Character} = useTheme();
  if (!Character || now < enterSec || now >= leaveSec + LEAVE_SEC) return null;
  const sink = progress(now, leaveSec, LEAVE_SEC, ease.smooth) * (floorY - y + 240 * scale);
  return (
    <g data-presenter="">
      <Character id={id} pose={pose} x={x} y={y + sink} scale={scale} floorY={floorY} age={now - enterSec} talk={speechLevel(texts, now)} textAge={sinceLatest(texts, now)} />
    </g>
  );
};
