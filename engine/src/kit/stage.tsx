import type {CSSProperties, ReactNode} from 'react';
import {AbsoluteFill, useCurrentFrame, useVideoConfig} from 'remotion';
import {FitText} from '../styles/FitText.tsx';
import type {Box} from '../styles/types.ts';
import {useFontsReady, useStyle} from './style.ts';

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
  const {fonts, colors} = useStyle();
  const fontsReady = useFontsReady();
  if (reveal <= 0) return null;
  const clipPath = reveal < 1 ? `inset(-10% ${100 - reveal * 100}% -30% -5%)` : undefined;
  return (
    <div style={{position: 'absolute', left: box.x, top: box.y, width: box.w, height: box.h, display: 'flex', alignItems: valign === 'center' ? 'center' : `flex-${valign}`, fontFamily: JSON.stringify(fonts[0].family), color: color ?? colors.ink}}>
      <FitText text={text} font={fontsReady} width={box.w} height={box.h} max={size} style={{lineHeight: 1.12, textAlign: align, clipPath, ...style}}>{text}</FitText>
    </div>
  );
};
