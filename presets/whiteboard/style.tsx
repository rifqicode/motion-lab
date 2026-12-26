import type {PacketProps, Style} from 'motion-lab';
import type {FC} from 'react';
import {random} from 'remotion';
import rough from 'roughjs';
import patrickHand from './fonts/PatrickHand-Regular.ttf';

const C = {paper: '#FBF8F0', ink: '#2A2C33', blue: '#2F6FC4', green: '#2E9560', red: '#D9432F', yellow: '#FFE27A', orange: '#C9730A', gray: '#8B8E96'};
const generator = rough.generator();
// The seed is fixed, otherwise the lines would flicker on every frame.
const ENVELOPE = generator.toPaths(generator.path('M-27 -19H27V19H-27Z M-27 -19 L0 4 L27 -19', {seed: 1, roughness: 1.1}));

export const style: Style = {
  fonts: [{family: 'Patrick Hand', src: patrickHand}],
  colors: {paper: C.paper, surface: '#FFFFFF', ink: C.ink, muted: C.gray, highlight: C.yellow, good: C.green, bad: C.red, warn: C.orange, info: C.blue},
  strokeWidth: 5,

  Background: () => (
    <>
      <rect width={1080} height={1920} fill={C.paper} />
      {Array.from({length: 260}, (_, i) => (
        <circle key={i} cx={random(`px${i}`) * 1080} cy={random(`py${i}`) * 1920} r={1 + random(`pr${i}`) * 2} fill="#B9AD93" opacity={0.28} />
      ))}
    </>
  ),
};

/** Soft fill per kind of component, for the fill of an Icon. */
export const tints = {client: '#BFD9F7', service: '#D8CCF3', cache: '#FFE08A', database: '#BFE5CD', lock: '#F9CFA6', queue: '#F7C8DC'};

/** The packet of this style; the Packet of motion-lab is a neutral one. */
export const Packet: FC<PacketProps> = ({x, y, kind}) => {
  const color = {send: C.blue, reply: C.green, flood: C.red, wait: C.gray, done: C.green}[kind];
  return (
    <g transform={`translate(${x} ${y})`} fill="none" stroke={color} strokeWidth={5} strokeLinecap="round">
      <path d="M-27 -19H27V19H-27Z" fill="#FFFFFF" stroke="none" />
      {ENVELOPE.map(({d}, i) => <path key={i} d={d} />)}
    </g>
  );
};
