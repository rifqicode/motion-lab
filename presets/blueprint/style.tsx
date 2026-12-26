import type {PacketProps, Style} from 'motion-lab';
import type {FC} from 'react';
import jetBrainsMono from './fonts/JetBrainsMono.ttf';

const C = {bg: '#071626', panel: '#0C2238', grid: '#12304B', line: '#5CC8FF', text: '#EAF6FF', dim: '#7FA6C2', ok: '#5DF2B0', warn: '#FFC857', bad: '#FF5D5D'};

export const style: Style = {
  fonts: [{family: 'JetBrains Mono', src: jetBrainsMono, descriptors: {weight: '100 800'}}],
  colors: {paper: C.bg, surface: C.panel, ink: C.text, muted: C.dim, highlight: '#1B4F72', good: C.ok, bad: C.bad, warn: C.warn, info: C.line},
  strokeWidth: 4,

  Background: () => (
    <>
      <defs>
        <pattern id="bp-small" width={36} height={36} patternUnits="userSpaceOnUse">
          <path d="M36 0H0V36" fill="none" stroke={C.grid} strokeWidth={1} opacity={0.55} />
        </pattern>
        <pattern id="bp-large" width={180} height={180} patternUnits="userSpaceOnUse">
          <path d="M180 0H0V180" fill="none" stroke={C.grid} strokeWidth={3} />
        </pattern>
        <radialGradient id="bp-light" cy="45%">
          <stop offset="0" stopColor="#14476E" stopOpacity={0.55} />
          <stop offset="1" stopColor={C.bg} stopOpacity={0} />
        </radialGradient>
      </defs>
      <rect width={1080} height={1920} fill={C.bg} />
      <rect width={1080} height={1920} fill="url(#bp-small)" />
      <rect width={1080} height={1920} fill="url(#bp-large)" />
      <rect width={1080} height={1920} fill="url(#bp-light)" />
    </>
  ),
};

/** Soft fill per kind of component, for the fill of an Icon. */
export const tints = {client: '#123A5C', service: '#2A2F63', cache: '#4A3D17', database: '#124536', lock: '#4F3319', queue: '#4A2340'};

/** The packet of this style; the Packet of motion-lab is a neutral one. */
export const Packet: FC<PacketProps> = ({x, y, kind, angle = 90}) => {
  const color = {send: C.text, reply: C.ok, flood: C.bad, wait: C.dim, done: C.ok}[kind];
  const still = kind === 'wait' || kind === 'done';
  return (
    <g transform={`translate(${x} ${y}) rotate(${angle})`} fill={color}>
      {still ? null : <rect x={-56} y={-4} width={44} height={8} opacity={0.35} />}
      <rect x={-24} y={-24} width={48} height={48} rx={8} opacity={0.18} />
      <rect x={-14} y={-14} width={28} height={28} rx={3} />
    </g>
  );
};
