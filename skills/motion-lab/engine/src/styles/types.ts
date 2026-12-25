import type {FC} from 'react';

export type Box = {x: number; y: number; w: number; h: number};
export type IconKind = 'client' | 'service' | 'cache' | 'database' | 'lock' | 'queue';
export type Pose = 'talk' | 'think' | 'thumbs-up';

/** angle is the travel direction in degrees, 0 to the right and clockwise, like the one from along(). */
export type PacketProps = {x: number; y: number; angle?: number; kind: 'send' | 'reply' | 'flood' | 'wait' | 'done'};
/** x and y are the center of the head; the figure is cut off at floorY. talk goes from 0 (silent) to 1 (speaking); textAge is Infinity before the first text. */
export type CharacterProps = {id: string; pose: Pose; x: number; y: number; scale: number; floorY: number; age: number; talk: number; textAge: number};

/** What stays the same in every video of a channel. */
export type Theme = {
  fontFamily: string;
  /** Resolves once text can be measured. */
  font: Promise<void>;
  colors: {paper: string; surface: string; ink: string; muted: string; highlight: string; good: string; bad: string; warn: string; info: string};
  /** Soft fill per kind of component. */
  tints: Record<IconKind, string>;
  strokeWidth: number;
  Background: FC;
  Packet: FC<PacketProps>;
  /** Themes without one show no presenter. */
  Character?: FC<CharacterProps>;
};

export const clamp01 = (n: number) => Math.min(1, Math.max(0, n));

/** Line icons on a 100x100 grid. */
export const ICONS: Record<IconKind, string> = {
  client: 'M12 18 H88 V68 H12 Z M50 68 V84 M30 84 H70',
  service: 'M50 8 L88 30 V70 L50 92 L12 70 V30 Z M34 50 H66 M50 34 V66',
  cache: 'M56 6 L20 56 H46 L40 94 L80 40 H54 Z',
  database: 'M14 22 A36 14 0 0 1 86 22 A36 14 0 0 1 14 22 M14 22 V78 A36 14 0 0 0 86 78 V22 M14 50 A36 14 0 0 0 86 50',
  lock: 'M18 44 H82 V92 H18 Z M30 44 V30 A20 20 0 0 1 70 30 V44 M50 60 V76',
  queue: 'M8 26 H92 V74 H8 Z M36 26 V74 M64 26 V74',
};
