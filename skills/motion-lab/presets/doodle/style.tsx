import type {PacketProps, Style} from 'motion-lab';
import type {FC} from 'react';
import patrickHand from './fonts/PatrickHand-Regular.ttf';

const C = {paper: '#FAF8F2', ink: '#17181C', mint: '#BDF3CC', green: '#1E9E63', blue: '#3B7DDD', red: '#E2493B', orange: '#D07A0C', gray: '#8D9097'};

export const style: Style = {
  fonts: [{family: 'Patrick Hand', src: patrickHand}],
  colors: {paper: C.paper, surface: '#FFFFFF', ink: C.ink, muted: C.gray, highlight: C.mint, good: C.green, bad: C.red, warn: C.orange, info: C.blue},
  strokeWidth: 6,

  Background: () => (
    <>
      <rect width={1080} height={1920} fill={C.paper} />
      <path d="M0 0H330C300 90 190 70 150 150C110 220 40 200 0 230Z" fill={C.mint} opacity={0.45} />
      <path d="M1080 1500C1000 1530 1010 1640 930 1690C850 1740 860 1850 800 1920H1080Z" fill={C.mint} opacity={0.45} />
    </>
  ),
};

/** Soft fill per kind of component, for the fill of an Icon. */
export const tints = {client: '#CFE2FC', service: '#DDD8FA', cache: '#FFE9A8', database: '#C9F0D6', lock: '#FFDDBB', queue: '#FAD3E2'};

/** The packet of this style; the Packet of motion-lab is a neutral one. */
export const Packet: FC<PacketProps> = ({x, y, kind}) => {
  const color = {send: C.blue, reply: C.green, flood: C.red, wait: C.gray, done: C.green}[kind];
  return (
    <g transform={`translate(${x} ${y})`} fill="#FFFFFF" stroke={color} strokeWidth={6} strokeLinejoin="round" strokeLinecap="round">
      <rect x={-26} y={-18} width={52} height={36} rx={7} />
      <path d="M-22 -13L0 5L22 -13" fill="none" />
    </g>
  );
};
