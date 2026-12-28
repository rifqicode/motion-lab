import {Component, useLayoutEffect, useRef, type ReactNode} from 'react';
import {AbsoluteFill, cancelRender, continueRender, delayRender, useCurrentFrame} from 'remotion';
import {isInside, PROBE_PREFIX, type Rect, type Sample, type SeenText} from './check.ts';

const VISIBLE_OPACITY = 0.1;
const images = new Map<string, Promise<boolean>>();

const canLoad = (src: string) => {
  const known = images.get(src);
  if (known) return known;
  const image = new Image();
  image.src = src;
  const result = image.decode().then(() => true, () => false);
  images.set(src, result);
  return result;
};

const ownText = (el: Element) => [...el.childNodes].filter((n) => n instanceof Text).filter((n) => n.data.trim());

// Only paint that hides what is under it; anything doubtful counts as see-through.
const SOLID = 0.9;
const alphaOf = (paint: string) => {
  if (paint === 'none' || paint === 'transparent' || paint.startsWith('url(')) return 0;
  const alpha = paint.match(/^rgba\([^,]+,[^,]+,[^,]+,\s*([\d.]+)\)$|\/\s*([\d.]+)\)$/);
  return alpha ? Number(alpha[1] ?? alpha[2]) : 1;
};
const opacityOf = (el: Element) => {
  let opacity = 1;
  for (let e: Element | null = el; e; e = e.parentElement) {
    const style = getComputedStyle(e);
    if (style.maskImage !== 'none' || style.mixBlendMode !== 'normal') return 0;
    opacity *= Number(style.opacity);
  }
  return opacity;
};
const hides = (el: Element, x: number, y: number) => {
  const style = getComputedStyle(el);
  const opacity = opacityOf(el);
  if (el instanceof SVGGeometryElement) {
    const matrix = el.getScreenCTM();
    if (!matrix) return false;
    const point = new DOMPoint(x, y).matrixTransform(matrix.inverse());
    return (opacity * Number(style.fillOpacity) * alphaOf(style.fill) >= SOLID && el.isPointInFill(point))
      || (opacity * Number(style.strokeOpacity) * alphaOf(style.stroke) >= SOLID && el.isPointInStroke(point));
  }
  return el instanceof HTMLElement && opacity * alphaOf(style.backgroundColor) >= SOLID;
};

/** Share of points over the letters of a text where a solid object is drawn on top of it. */
const coveredShare = (el: Element, lines: DOMRect[]) => {
  let covered = 0;
  let total = 0;
  for (const {left, top, width, height} of lines) {
    for (const row of [0.35, 0.5, 0.65]) {
      for (let column = 0; column < 7; column++) {
        const x = left + (width * (column + 0.5)) / 7;
        const y = top + height * row;
        const stack = document.elementsFromPoint(x, y);
        const own = stack.findIndex((e) => el.contains(e));
        total++;
        // Text over text is reported as an overlap.
        if (stack.slice(0, Math.max(own, 0)).some((e) => !e.contains(el) && !ownText(e).length && hides(e, x, y))) covered++;
      }
    }
  }
  return total ? covered / total : 0;
};

const measure = async (root: HTMLElement): Promise<Omit<Sample, 'frame'>> => {
  const origin = root.getBoundingClientRect();
  const scale = 1080 / origin.width;
  const rectOf = (r: DOMRect): Rect => [(r.left - origin.left) * scale, (r.top - origin.top) * scale, (r.right - origin.left) * scale, (r.bottom - origin.top) * scale];
  const parentsOf = (el: Element) => {
    const parents: Element[] = [];
    for (let p = el.parentElement; p && p !== root; p = p.parentElement) parents.push(p);
    return parents;
  };
  const linesOf = (el: Element) => {
    if (el instanceof SVGElement) return [rectOf(el.getBoundingClientRect())];
    return ownText(el).flatMap((node) => {
      const range = document.createRange();
      range.selectNodeContents(node);
      return [...range.getClientRects()].map(rectOf);
    });
  };
  // CSS font sizes ignore transforms and the SVG viewBox.
  const sizeOf = (el: Element) => {
    let zoom = 1;
    for (let e: Element | null = el; e && e !== root; e = e.parentElement) {
      if (e instanceof SVGGraphicsElement) {
        const matrix = e.getScreenCTM();
        if (matrix) zoom *= Math.hypot(matrix.c, matrix.d) * scale;
        break;
      }
      const {transform, scale: own} = getComputedStyle(e);
      const matrix = new DOMMatrix(transform === 'none' ? undefined : transform);
      const [x, y = x] = own === 'none' ? [1] : own.split(' ').map(Number);
      zoom *= Math.hypot(matrix.c, matrix.d) * Math.abs(y);
    }
    return parseFloat(getComputedStyle(el).fontSize) * zoom;
  };
  const isVisible = (el: Element) =>
    getComputedStyle(el).visibility === 'visible' &&
    [el, ...parentsOf(el)].reduce((opacity, e) => opacity * Number(getComputedStyle(e).opacity), 1) >= VISIBLE_OPACITY;
  const isClipped = (el: Element, lines: Rect[]) =>
    [el, ...parentsOf(el)].some((p) => {
      if (!(p instanceof HTMLElement) || getComputedStyle(p).overflow === 'visible') return false;
      const area = rectOf(p.getBoundingClientRect());
      const fillsScreen = area[0] <= 0 && area[1] <= 0 && area[2] >= 1080 && area[3] >= 1920;
      return !fillsScreen && lines.some((line) => !isInside(line, area));
    });

  const texts: SeenText[] = [];
  // Hit testing skips elements without pointer events, which would hide them from coveredShare.
  const hittable = document.head.appendChild(document.createElement('style'));
  hittable.textContent = '* { pointer-events: auto !important }';
  // Text in a data-decorative element is part of the picture, not something to read.
  root.querySelectorAll('*').forEach((el) => {
    if (!ownText(el).length || el.closest('style, title, desc, defs, [data-decorative]') || !isVisible(el)) return;
    const lines = linesOf(el).filter(([l, t, r, b]) => r - l > 1 && b - t > 1);
    if (!lines.length) return;
    const card = el.closest('[data-card]')?.firstElementChild;
    const clientLines = lines.map(([l, t, r, b]) => new DOMRect(origin.left + l / scale, origin.top + t / scale, (r - l) / scale, (b - t) / scale));
    texts.push({
      text: ownText(el).map((n) => n.data).join('').trim().replace(/\s+/g, ' '),
      lines,
      font: getComputedStyle(el).fontFamily.split(',')[0].replace(/["']/g, '').trim(),
      size: sizeOf(el),
      covered: coveredShare(el, clientLines),
      clipped: isClipped(el, lines),
      tooLong: Boolean(el.closest('[data-fit="too-long"]')),
      outsideCard: card ? lines.some((line) => !isInside(line, rectOf(card.getBoundingClientRect()))) : false,
    });
  });
  hittable.remove();

  const sources = [
    ...[...root.querySelectorAll('img')].map((el) => el.src),
    ...[...root.querySelectorAll('image')].map((el) => new URL(el.href.baseVal, document.baseURI).href),
  ];
  const loaded = await Promise.all(sources.map(canLoad));
  return {
    texts,
    brokenImages: [...new Set(sources.filter((_, i) => !loaded[i]))],
    animations: document.getAnimations().length,
  };
};

const report = (data: object) => console.log(PROBE_PREFIX + JSON.stringify(data));

/** Describes every rendered frame on the console, for the check command. */
export const Probe = ({children}: {children: ReactNode}) => {
  const frame = useCurrentFrame();
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const handle = delayRender(`Checking frame ${frame}`);
    let active = true;
    const run = async () => {
      await document.fonts.ready;
      // The first frame of every browser tab has no size yet, so nothing in it could be measured.
      const isReady = () => ref.current?.getBoundingClientRect().width && !ref.current.querySelector('[data-fit="pending"]');
      while (active && !isReady()) await new Promise((next) => setTimeout(next, 5));
      if (!active || !ref.current) return;
      const seen = await measure(ref.current);
      if (active) report({frame, ...seen});
    };
    run().then(() => continueRender(handle), cancelRender);
    return () => {
      active = false;
      continueRender(handle);
    };
  }, [frame]);
  return <AbsoluteFill ref={ref}>{children}</AbsoluteFill>;
};

type CatcherProps = {frame: number; children: ReactNode};
type CatcherState = {frame: number; failed: boolean};

/** Reports a scene that crashes instead of stopping the check; every frame gets a new try. */
export class CrashCatcher extends Component<CatcherProps, CatcherState> {
  state: CatcherState = {frame: this.props.frame, failed: false};
  static getDerivedStateFromProps = ({frame}: CatcherProps, state: CatcherState) => (frame === state.frame ? null : {frame, failed: false});
  static getDerivedStateFromError = () => ({failed: true});
  componentDidCatch(error: Error) {
    report({frame: this.props.frame, crash: error.message});
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}
