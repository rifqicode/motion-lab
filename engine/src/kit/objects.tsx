import type {ReactNode} from 'react';
import {ICONS, type Box, type IconKind, type PacketProps} from '../styles/types.ts';
import {drawn, mix, type Point} from './motion.ts';
import {useStyle} from './style.ts';

// Optional SVG objects for inside a Canvas. Anything only one video needs belongs in that video.

export const Icon = ({kind, x, y, size = 120, color, fill}: {kind: IconKind; x: number; y: number; size?: number; color?: string; /** Circle behind the icon. */ fill?: string}) => {
  const {colors} = useStyle();
  return (
    <g transform={`translate(${x} ${y}) scale(${size / 100})`}>
      {fill ? <circle r={72} fill={fill} /> : null}
      <path d={ICONS[kind]} transform="translate(-50 -50)" fill="none" stroke={color ?? colors.ink} strokeWidth={7} strokeLinejoin="round" strokeLinecap="round" />
    </g>
  );
};

/** A request or answer on its way. */
export const Packet = ({x, y, kind, angle = 0, scale = 1}: PacketProps & {scale?: number}) => {
  const {colors, strokeWidth} = useStyle();
  const color = {send: colors.info, reply: colors.good, flood: colors.bad, wait: colors.muted, done: colors.good}[kind];
  return (
    <g transform={`translate(${x} ${y}) scale(${scale}) rotate(${angle})`}>
      <rect x={-26} y={-18} width={52} height={36} rx={18} fill={colors.surface} stroke={color} strokeWidth={strokeWidth} />
    </g>
  );
};

/** Curved when bend is not 0: the distance of the middle from the straight line. */
export const Arrow = ({from, to, bend = 0, t = 1, color, dashed = false}: {from: Point; to: Point; bend?: number; t?: number; color?: string; dashed?: boolean}) => {
  const {colors, strokeWidth} = useStyle();
  if (t <= 0) return null;
  const length = Math.hypot(to.x - from.x, to.y - from.y) || 1;
  const middle = {
    x: mix(from.x, to.x, 0.5) - ((to.y - from.y) / length) * bend * 2,
    y: mix(from.y, to.y, 0.5) + ((to.x - from.x) / length) * bend * 2,
  };
  const angle = (Math.atan2(to.y - middle.y, to.x - middle.x) * 180) / Math.PI;
  return (
    <g fill="none" stroke={color ?? colors.ink} strokeWidth={strokeWidth + 2} strokeLinecap="round" strokeLinejoin="round">
      <path d={`M${from.x} ${from.y}Q${middle.x} ${middle.y} ${to.x} ${to.y}`} {...(dashed ? {strokeDasharray: '16 18', opacity: t} : drawn(t))} />
      {t > 0.9 ? <path transform={`translate(${to.x} ${to.y}) rotate(${angle})`} d="M-24 -18L0 0L-24 18" /> : null}
    </g>
  );
};

/** Rounded box; children use coordinates from its top left corner. */
export const Card = ({box, fill, stroke, t = 1, children}: {box: Box; fill?: string; stroke?: string; t?: number; children?: ReactNode}) => {
  const {colors, strokeWidth} = useStyle();
  if (t <= 0) return null;
  return (
    <g data-card="" transform={`translate(${box.x + box.w / 2} ${box.y + box.h / 2}) scale(${t}) translate(${-box.w / 2} ${-box.h / 2})`}>
      <rect width={box.w} height={box.h} rx={Math.min(28, box.h / 4)} fill={fill ?? colors.surface} stroke={stroke ?? colors.ink} strokeWidth={strokeWidth} />
      {children}
    </g>
  );
};

/** Single line of SVG text, for labels that move with an object. */
export const Label = ({text, x, y, size = 48, color, anchor = 'middle'}: {text: string; x: number; y: number; size?: number; color?: string; anchor?: 'start' | 'middle' | 'end'}) => {
  const {colors, fonts} = useStyle();
  return <text x={x} y={y} textAnchor={anchor} dominantBaseline="central" fill={color ?? colors.ink} fontFamily={JSON.stringify(fonts[0].family)} fontSize={size}>{text}</text>;
};

/** Lines of code; active is the index of the highlighted line. */
export const Code = ({lines, box, size = 44, active, shown = lines.length, font}: {lines: string[]; box: Box; size?: number; active?: number; shown?: number; /** A family of the style, the first one by default. */ font?: string}) => {
  const {colors, fonts} = useStyle();
  const step = size * 1.45;
  return (
    <Card box={box}>
      {lines.slice(0, shown).map((line, i) => (
        <g key={i} transform={`translate(0 ${32 + i * step})`}>
          {i === active ? <rect x={14} width={box.w - 28} height={step} rx={12} fill={colors.highlight} /> : null}
          <text x={36} y={step / 2} dominantBaseline="central" xmlSpace="preserve" style={{whiteSpace: 'pre'}} fill={colors.ink} fontFamily={JSON.stringify(font ?? fonts[0].family)} fontSize={size}>{line}</text>
        </g>
      ))}
    </Card>
  );
};

/** First row is the header; active is the index of a highlighted row below it. */
export const Table = ({rows, box, size = 42, active, tone = 'highlight'}: {rows: string[][]; box: Box; size?: number; active?: number; tone?: 'highlight' | 'bad'}) => {
  const {colors, strokeWidth} = useStyle();
  const rowH = box.h / rows.length;
  return (
    <Card box={box}>
      {rows.map((cells, r) => (
        <g key={r} transform={`translate(0 ${r * rowH})`}>
          {active !== undefined && r === active + 1 ? <rect x={10} y={8} width={box.w - 20} height={rowH - 16} rx={12} fill={colors[tone]} fillOpacity={tone === 'bad' ? 0.25 : 1} /> : null}
          {r > 0 ? <path d={`M0 0H${box.w}`} stroke={colors.ink} strokeWidth={r === 1 ? strokeWidth : 2} /> : null}
          {cells.map((cell, c) => <Label key={c} text={cell} x={28 + (c * box.w) / cells.length} y={rowH / 2} size={size} anchor="start" color={r === 0 ? colors.muted : undefined} />)}
        </g>
      ))}
    </Card>
  );
};
