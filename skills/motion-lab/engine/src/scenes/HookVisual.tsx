import {random} from 'remotion';
import type {FlowNode} from '../spec/schema.ts';
import {TRAVEL_SEC} from '../spec/timing.ts';
import {clamp01, type Box, type PacketProps, type Style} from '../styles/types.ts';
import {laneOf} from './packets.ts';

const CENTER = {x: 540, y: 500};
const REACH = {x: 370, y: 215};
const SIZE = 230;
// Where the expired cache and the database behind it end up.
const SPLIT = {cache: 400, database: 780, start: 170};
const STEADY = {fromSec: 0.8, everySec: 0.35};
const FLOOD_EVERY_SEC = 0.09;

const square = (x: number): Box => ({x: x - SIZE / 2, y: CENTER.y - SIZE / 2, w: SIZE, h: SIZE});
const beat = (sinceArrival: number) => (sinceArrival < 0 ? 0 : 1 - (sinceArrival % 0.35) / 0.35);

/** Requests keep arriving at the icon until it expires; once it has, a flood runs through it into a database. */
export const HookVisual = ({id, kind, style, now, expireAt, floodAt}: {
  id: string; kind: FlowNode['kind']; style: Style; now: number; expireAt?: number; floodAt?: number;
}) => {
  const {Icon, Packet} = style;
  const steadyEnd = Math.min(expireAt ?? Infinity, floodAt ?? Infinity);
  const floodAge = floodAt === undefined ? -1 : now - floodAt;
  const through = floodAge >= 0 && expireAt !== undefined;
  const packets: (PacketProps & {opacity: number})[] = [];

  const launch = (fromSec: number, untilSec: number, everySec: number, place: (i: number, t: number) => Omit<PacketProps, 'id'>) => {
    for (let i = Math.max(0, Math.ceil((now - fromSec - TRAVEL_SEC) / everySec)); fromSec + i * everySec <= now; i++) {
      if (fromSec + i * everySec >= untilSec) break;
      const t = clamp01((now - fromSec - i * everySec) / TRAVEL_SEC);
      const packet = place(i, t);
      packets.push({...packet, id: `${id}-${packet.kind}-${i}`, opacity: clamp01(t * 6)});
    }
  };
  const inward = (packetKind: PacketProps['kind']) => (i: number, t: number) => {
    // The golden angle spreads consecutive requests evenly around the icon.
    const direction = (i * 137.5 * Math.PI) / 180;
    const dx = Math.cos(direction) * REACH.x;
    const dy = Math.sin(direction) * REACH.y;
    const distance = 1 - 0.75 * style.travel(t);
    return {kind: packetKind, x: CENTER.x + dx * distance, y: CENTER.y + dy * distance, angle: (Math.atan2(dx, -dy) * 180) / Math.PI};
  };

  launch(STEADY.fromSec, steadyEnd, STEADY.everySec, inward('send'));
  if (through) {
    launch(floodAt! + 0.3, Infinity, FLOOD_EVERY_SEC, (i, t) => ({
      kind: 'flood',
      x: SPLIT.start + (SPLIT.database - SPLIT.start) * style.travel(t),
      y: CENTER.y + laneOf(i) * 25 + (random(`${id}-${i}`) - 0.5) * 16,
      angle: -90,
    }));
  } else if (floodAge >= 0) {
    launch(floodAt!, Infinity, FLOOD_EVERY_SEC, inward('flood'));
  }

  const steadyPulse = now < steadyEnd + TRAVEL_SEC ? beat(now - STEADY.fromSec - TRAVEL_SEC) : 0;
  const cacheX = through ? CENTER.x + (SPLIT.cache - CENTER.x) * style.travel(clamp01(floodAge / 0.4)) : CENTER.x;
  return (
    <>
      {packets.map(({opacity, ...packet}) => <g key={packet.id} opacity={opacity}><Packet {...packet} /></g>)}
      {through ? <Icon id={`${id}-database`} kind="database" box={square(SPLIT.database)} age={floodAge - 0.1} expiredAge={-1} pulse={beat(floodAge - 0.3 - TRAVEL_SEC)} /> : null}
      <Icon id={`${id}-icon`} kind={kind} box={square(cacheX)} age={now} expiredAge={expireAt === undefined ? -1 : now - expireAt}
        pulse={floodAge >= 0 && !through ? beat(floodAge - TRAVEL_SEC) : steadyPulse} />
    </>
  );
};
