import {drawn, ease, mix, progress, useSeconds, type PacketProps, type Style} from 'motion-lab';
import {useId, type FC, type ReactNode} from 'react';
import {random} from 'remotion';
import tinos from './fonts/Tinos-Regular.ttf';

const FONT = 'Tinos';
const C = {paper: '#FBF8F1', ink: '#24211F', sketch: '#8A8580', shadow: '#E9E5D9', yellow: '#FFD95A'};

type Faces = {top: string; left: string; right: string};
export const faces = {
  blue: {top: '#CFE3FB', left: '#A9C9F2', right: '#8DB5EA'},
  green: {top: '#CDF1D9', left: '#A6E3BC', right: '#86D4A4'},
  red: {top: '#FFC9C2', left: '#F59A8F', right: '#EA7B6E'},
  grey: {top: '#ECE9E2', left: '#D6D2C8', right: '#C4BFB3'},
} satisfies Record<string, Faces>;

export const style: Style = {
  fonts: [{family: FONT, src: tinos}],
  colors: {paper: C.paper, surface: '#FFFFFF', ink: C.ink, muted: C.sketch, highlight: C.yellow, good: faces.green.right, bad: faces.red.right, warn: C.yellow, info: faces.blue.right},
  strokeWidth: 6,

  Background: () => <rect width={1080} height={1920} fill={C.paper} />,
};

/** Soft fill per kind of component, for the fill of an Icon. */
export const tints = {client: C.yellow, service: faces.blue.top, cache: faces.green.top, database: faces.blue.top, lock: '#FFD0C8', queue: faces.grey.top};

const stroke = {stroke: C.ink, strokeWidth: 5, strokeLinejoin: 'round', strokeLinecap: 'round'} as const;

// Motion

/** Easing that shoots past the end and settles; for things that appear or open. */
export const snap = (t: number) => 1 + 3.2 * (t - 1) ** 3 + 2.2 * (t - 1) ** 2;

/** A hit that wobbles out within about half a second; sec is the time since the hit. */
export const bump = (sec: number) => (sec <= 0 ? 0 : 1.6 * Math.exp(-7 * sec) * Math.sin(18 * sec));

const FALL_SEC = 0.22;

/** Props for a Body that falls from height, starting at fromSec, and squashes when it lands. */
export const drop = (now: number, fromSec: number, height = 360) => {
  const fall = progress(now, fromSec, FALL_SEC, (t) => t * t);
  return {
    dy: -height * (1 - fall),
    sy: fall < 1 ? 1.06 : 1 - bump(now - fromSec - FALL_SEC) * 0.18,
    grow: progress(now, fromSec, 0.1, ease.out),
  };
};

/** Colors of a component on its way from one state to another. */
export const blend = (from: Faces, to: Faces, t: number): Faces => {
  const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  const color = (a: string, b: string) => {
    const end = rgb(b);
    return `rgb(${rgb(a).map((v, i) => Math.round(mix(v, end[i], t))).join(' ')})`;
  };
  return {top: color(from.top, to.top), left: color(from.left, to.left), right: color(from.right, to.right)};
};

/** Gives an object weight: it stands on x, base, breathes, and gets wider when it is pressed flat (sy below 1). */
export const Body = ({x, base, dy = 0, sy = 1, grow = 1, seed = 0, children}: {
  x: number; base: number; dy?: number; sy?: number; grow?: number; seed?: number; children: ReactNode;
}) => {
  const now = useSeconds();
  if (grow <= 0) return null;
  const breath = Math.sin(now * 3 + seed * 1.7) * 0.008;
  return (
    <g transform={`translate(${x} ${base + dy}) scale(${grow * (1 + (1 - sy) * 0.5)} ${grow * (sy + breath)}) translate(${-x} ${-base})`}>{children}</g>
  );
};

/** Fades what the story is not about right now. */
export const Dim = ({t, children}: {t: number; children: ReactNode}) => (
  <g opacity={mix(1, 0.35, t)} {...(t > 0.5 ? {'data-decorative': ''} : {})}>{children}</g>
);

/** A dot becomes a line, and the line opens into the children. x, y is their middle. */
export const Unfold = ({x, y, width, t, children}: {x: number; y: number; width: number; t: number; children: ReactNode}) => {
  const line = progress(t, 0, 0.4, ease.out);
  const open = progress(t, 0.4, 0.6, snap);
  if (open <= 0) return <path d={`M${x - (width / 2) * line} ${y}H${x + (width / 2) * line + 0.1}`} {...stroke} strokeWidth={mix(26, 10, line)} />;
  return <g transform={`translate(${x} ${y}) scale(1 ${open}) translate(${-x} ${-y})`}>{children}</g>;
};

// Objects

const Words = ({x, y, size, children}: {x: number; y: number; size: number; children: string}) => (
  <text x={x} y={y} textAnchor="middle" fontFamily={FONT} fontSize={size} fill={C.ink}>{children}</text>
);

/** x is the middle and y the top of a component, about 265 wide and 250 high. */
type ComponentProps = {x: number; y: number; faces: Faces; label?: string};

const BOX = {w: 190, h: 95, d: 110};

/** 2.5D box, for any component that has no shape of its own. */
export const IsoBox = ({x, y, faces, label = ''}: ComponentProps) => {
  const {w, h, d} = BOX;
  const edge = {...stroke, strokeWidth: 6};
  return (
    <g transform={`translate(${x} ${y + 10}) scale(0.7)`}>
      <ellipse cx={0} cy={2 * h + d + 20} rx={w + 5} ry={36} fill={C.shadow} />
      <polygon points={`0,0 ${w},${h} 0,${2 * h} ${-w},${h}`} fill={faces.top} {...edge} />
      <polygon points={`${-w},${h} 0,${2 * h} 0,${2 * h + d} ${-w},${h + d}`} fill={faces.left} {...edge} />
      <polygon points={`${w},${h} 0,${2 * h} 0,${2 * h + d} ${w},${h + d}`} fill={faces.right} {...edge} />
      <path d={`M${-w} ${h - 4}L0 -9L${w} ${h - 3}`} fill="none" stroke={C.sketch} strokeWidth={3} />
      <Words x={0} y={h + 20} size={60}>{label}</Words>
    </g>
  );
};

/** The empty place of an IsoBox with the same x and y. */
export const Slot = ({x, y, t}: {x: number; y: number; t: number}) => {
  const {w, h, d} = BOX;
  if (t <= 0) return null;
  return (
    <path transform={`translate(${x} ${y + 10}) scale(0.7)`} opacity={t} fill="none" stroke={C.sketch} strokeWidth={6} strokeDasharray="18 16" strokeLinejoin="round" strokeLinecap="round"
      d={`M0 0L${w} ${h}V${h + d}L0 ${2 * h + d}L${-w} ${h + d}V${h}ZM${-w} ${h}L0 ${2 * h}L${w} ${h}M0 ${2 * h}V${2 * h + d}`} />
  );
};

export const Database = ({label = 'DB', ...box}: ComponentProps) => <IsoBox {...box} label={label} />;

/** charged: whether it holds data; without it the bolt is gone. */
export const Cache = ({label = 'Cache', charged = true, ...box}: ComponentProps & {charged?: boolean}) => (
  <g>
    <IsoBox {...box} label={label} />
    {charged ? <path transform={`translate(${box.x} ${box.y + 40})`} d="M8 98L-30 148H-2L-12 188L32 134H4Z" fill={C.yellow} {...stroke} /> : null}
  </g>
);

export const ServerShadow = ({x, y}: {x: number; y: number}) => <ellipse cx={x} cy={y + 228} rx={140} ry={28} fill={C.shadow} />;

/** Three stacked slabs. With shadow off, draw a ServerShadow below the packets that pass behind it. */
export const Server = ({x, y, faces, label = 'App', shadow = true}: ComponentProps & {shadow?: boolean}) => {
  const w = 125;
  const h = 48;
  const d = 42;
  return (
    <g>
      {shadow ? <ServerShadow x={x} y={y} /> : null}
      {[100, 52, 4].map((offset) => {
        const t = y + offset;
        return (
          <g key={offset}>
            <polygon points={`${x - w},${t + h} ${x},${t + 2 * h} ${x},${t + 2 * h + d} ${x - w},${t + h + d}`} fill={faces.left} {...stroke} />
            <polygon points={`${x + w},${t + h} ${x},${t + 2 * h} ${x},${t + 2 * h + d} ${x + w},${t + h + d}`} fill={faces.right} {...stroke} />
            <polygon points={`${x},${t} ${x + w},${t + h} ${x},${t + 2 * h} ${x - w},${t + h}`} fill={faces.top} {...stroke} />
            <circle cx={x - 98} cy={t + h + 31} r={7} fill={C.ink} />
            <circle cx={x - 74} cy={t + h + 40} r={7} {...stroke} fill="#FFFFFF" strokeWidth={4} />
            <path d={`M${x + 40} ${t + 2 * h + 6}L${x + 100} ${t + 2 * h - 17}`} {...stroke} />
          </g>
        );
      })}
      <Words x={x} y={y + 4 + h + 15} size={46}>{label}</Words>
    </g>
  );
};

/** Sticky note centered on x, y. */
export const Note = ({x, y, width, height, fill, rotate = -3, scale = 1, size, lines}: {
  x: number; y: number; width: number; height: number; fill: string; rotate?: number; scale?: number; size: number; lines: string[];
}) => (
  <g transform={`translate(${x} ${y}) rotate(${rotate}) scale(${scale})`}>
    <rect x={-width / 2} y={-height / 2} width={width} height={height} rx={10} fill={fill} {...stroke} strokeWidth={6} />
    {lines.map((line, i) => (
      <Words key={i} x={0} y={(i - (lines.length - 1) / 2) * size * 1.15 + size * 0.32} size={size}>{line}</Words>
    ))}
  </g>
);

/** The packet of this style is a small note with a word on it; the Packet of motion-lab is a neutral one. */
export const Packet: FC<PacketProps & {label?: string}> = ({x, y, kind, label = ''}) => {
  const fill = {send: C.yellow, reply: faces.green.top, done: faces.green.top, flood: faces.red.top, wait: faces.grey.top}[kind];
  return <Note x={x} y={y} width={Math.max(110, label.length * 17 + 30)} height={46} fill={fill} rotate={-4} size={30} lines={[label]} />;
};

/** A verdict that is slammed onto an object. t from 0 to 1 is the slam, linear. */
export const Stamp = ({x, y, text, t, size = 46}: {x: number; y: number; text: string; t: number; size?: number}) => {
  if (t <= 0) return null;
  const width = text.length * size * 0.45 + 44;
  return (
    <g opacity={Math.min(1, t * 3)}>
      <Note x={x} y={y} width={width} height={size * 1.5} fill={faces.red.top} rotate={-9} scale={mix(2.2, 1, progress(t, 0, 1, snap))} size={size} lines={[text]} />
    </g>
  );
};

/** A whole number from 0 that rolls like a counter while value changes. */
export const Roll = ({x, y, size, value}: {x: number; y: number; size: number; value: number}) => {
  const id = useId().replace(/\W/g, '');
  const baseline = y + size * 0.32;
  if (Number.isInteger(value)) return <Words x={x} y={baseline} size={size}>{String(value).replace(/\B(?=(\d{3})+$)/g, '.')}</Words>;
  const count = String(Math.floor(value)).length;
  const step = size * 0.5;
  return (
    <g data-decorative="">
      <clipPath id={id}><rect x={x - (count * step) / 2} y={y - size * 0.5} width={count * step} height={size} /></clipPath>
      <g clipPath={`url(#${id})`}>
        {Array.from({length: count}, (_, place) => {
          const unit = 10 ** place;
          // A digit only turns while everything to its right goes from 9 to 0.
          const turn = Math.max(0, (value % unit) - (unit - 1));
          const digit = place ? Math.floor(value / unit) % 10 : Math.floor(value % 10);
          const part = place ? turn : value % 1;
          const left = x + ((count - 1) / 2 - place) * step;
          return [0, 1].map((next) => <Words key={`${place}-${next}`} x={left} y={baseline + (next - part) * size} size={size}>{String((digit + next) % 10)}</Words>);
        })}
      </g>
    </g>
  );
};

// Text

/** Heading of a scene, at most about 26 characters; written from the left while t goes from 0 to 1. */
export const Title = ({text, t = 1}: {text: string; t?: number}) => {
  const id = useId().replace(/\W/g, '');
  if (t <= 0) return null;
  return (
    <g>
      <clipPath id={id}><rect x={130} y={250} width={820 * t} height={120} /></clipPath>
      <g clipPath={`url(#${id})`}><Words x={540} y={340} size={66}>{text}</Words></g>
      <path d="M160 375Q540 391 920 371" fill="none" stroke={C.sketch} strokeWidth={3} {...drawn(t)} />
    </g>
  );
};

/** mark is the word that gets highlighted, at markAt or when it is about to be said. */
export type Chunk = {at: number; text: string; mark?: string; markAt?: number};

/** What is being said, 2 to 5 words at a time. HTML, so it goes next to a Canvas and not inside it. */
export const Caption = ({chunks}: {chunks: Chunk[]}) => {
  const now = useSeconds();
  const chunk = chunks.filter(({at}) => now >= at).at(-1);
  if (!chunk) return null;
  const {at, text, mark = ''} = chunk;
  const from = mark ? text.lastIndexOf(mark) : -1;
  // About 15 letters per second.
  const swipe = progress(now, chunk.markAt ?? at + from * 0.065, 0.2, ease.out);
  const t = progress(now, at, 0.18, ease.out);
  return (
    <div style={{position: 'absolute', left: 150, top: 1350, width: 780, textAlign: 'center', whiteSpace: 'pre', fontFamily: FONT, fontSize: Math.min(66, 760 / (text.length * 0.46)), lineHeight: '84px', color: C.ink, opacity: t, transform: `translateY(${(1 - t) * 18}px)`}}>
      {from < 0 ? text : (
        <>
          {text.slice(0, from)}
          {/* A plain fill; as an image its width can grow. */}
          <span style={{backgroundImage: `linear-gradient(${C.yellow}, ${C.yellow})`, backgroundRepeat: 'no-repeat', backgroundPosition: 'left 65%', backgroundSize: `${swipe * 100}% 62%`}}>{mark}</span>
          {text.slice(from + mark.length)}
        </>
      )}
    </div>
  );
};

// Whole screen

const PAGES = [C.yellow, faces.blue.top, '#FFFFFF'];

/** Pages that sweep over the screen: t from 0 to 1 covers it, at the end of a scene; 1 to 2 uncovers it, at the start of the next. */
export const Sheet = ({t}: {t: number}) => {
  if (t <= 0 || t >= 2) return null;
  const lag = 0.15;
  const last = PAGES.length - 1;
  return (
    <g>
      {PAGES.map((fill, i) => {
        // The first page leads on the way in, the one on top on the way out.
        const wait = (t <= 1 ? i : last - i) * lag;
        const moved = progress((t <= 1 ? t : t - 1) * (1 + last * lag), wait, 1, ease.linear);
        const x = t <= 1 ? (1 - moved) * 1300 : -moved * 1300;
        return <path key={i} transform={`translate(${x} 0)`} d="M-20 -20H1240L1100 1940H-160Z" fill={fill} {...stroke} strokeWidth={6} />;
      })}
    </g>
  );
};

const TEAR = Array.from({length: 28}, (_, i) => `${-100 + i * 48},${Math.round(765 - i * 1.6 + (i % 2 ? 1 : -1) * (10 + random(`tear${i}`) * 16))}`);

/** Tears the paper in two, below the App; t from 0 to 1 is how far, shake 0 to 1 how hard it trembles. At most once in a video. */
export const Torn = ({t, shake = 0, children}: {t: number; shake?: number; children: ReactNode}) => {
  const now = useSeconds();
  const id = useId().replace(/\W/g, '');
  if (t <= 0) return <>{children}</>;
  const jolt = (part: string) => (random(`${part}${Math.floor(now * 20)}`) - 0.5) * 30 * shake;
  const halves = [
    {part: 'top', edge: '1300,-300 -200,-300', dx: -8, dy: -20, turn: -1},
    {part: 'bottom', edge: '1300,2300 -200,2300', dx: 8, dy: 20, turn: 0.7},
  ];
  return (
    <g>
      <rect width={1080} height={1920} fill={faces.grey.left} />
      {halves.map(({part, edge, dx, dy, turn}) => (
        <g key={part} transform={`translate(${dx * t + jolt(part)} ${dy * t}) rotate(${turn * t} 540 760)`}>
          <clipPath id={`${id}${part}`}><polygon points={`-200,765 ${TEAR.join(' ')} 1300,720 ${edge}`} /></clipPath>
          <g clipPath={`url(#${id}${part})`}>
            <rect x={-200} y={-300} width={1500} height={2600} fill={C.paper} />
            {children}
          </g>
          <polyline points={TEAR.join(' ')} fill="none" {...stroke} strokeWidth={4} />
        </g>
      ))}
    </g>
  );
};
