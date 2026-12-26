import {useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode} from 'react';
import {continueRender, delayRender} from 'remotion';

type Fit = {fontSize: number; overflowWrap: 'normal' | 'anywhere'; tooLong?: boolean};

/** Largest size that fits; words are only broken when shrinking to half size is not enough. */
const measure = (el: HTMLElement, width: number, height: number, max: number): Fit => {
  for (const overflowWrap of ['normal', 'anywhere'] as const) {
    for (let fontSize = max; fontSize >= max / 2; fontSize -= 2) {
      el.style.fontSize = `${fontSize}px`;
      el.style.overflowWrap = overflowWrap;
      if (el.scrollWidth <= width && el.offsetHeight <= height) return {fontSize, overflowWrap};
    }
  }
  return {fontSize: max / 2, overflowWrap: 'anywhere', tooLong: true};
};

/** Text that shrinks to stay inside width x height. Children must always contain the full text. */
export const FitText = ({text, font, width, height, max, style, children}: {
  text: string; font: Promise<void>; width: number; height: number; max: number; style?: CSSProperties; children: ReactNode;
}) => {
  const ref = useRef<HTMLDivElement>(null);
  const [fit, setFit] = useState<Fit | null>(null);
  const [handle] = useState(() => delayRender(`Fitting text "${text}"`));

  useLayoutEffect(() => {
    let active = true;
    font.then(() => {
      if (active && ref.current) setFit(measure(ref.current, width, height, max));
    });
    return () => {
      active = false;
    };
  }, [text, font, width, height, max]);

  // The frame is captured only after the fitted size is on screen.
  useLayoutEffect(() => {
    if (fit) continueRender(handle);
  }, [fit, handle]);
  useLayoutEffect(() => () => continueRender(handle), [handle]);

  return <div ref={ref} data-fit={!fit ? 'pending' : fit.tooLong ? 'too-long' : 'ok'} style={{...style, width, flexShrink: 0, fontSize: fit?.fontSize ?? max, overflowWrap: fit?.overflowWrap}}>{children}</div>;
};
