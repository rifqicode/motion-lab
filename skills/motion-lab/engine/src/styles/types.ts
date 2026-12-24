import type {FC} from 'react';
import type {FlowNode, Pose} from '../spec/schema.ts';

export type Box = {x: number; y: number; w: number; h: number};
export type NodeState = 'ok' | 'expired' | 'overloaded' | 'down';
export type TileState = 'ready' | 'waiting' | 'stuck' | 'aborted' | 'done' | 'free' | 'locked' | 'online' | 'expired' | 'overloaded' | 'down';

// Every age is in seconds since the element appeared, so styles own their motion at any fps.
export type NodeProps = {
  node: FlowNode;
  box: Box;
  index: number;
  age: number;
  state: NodeState;
  stateAge: number;
  /** 1 when a request has just arrived, decaying to 0. */
  pulse: number;
};
export type EdgeProps = {id: string; x: number; y1: number; y2: number; age: number};
/** angle is the travel direction in degrees, clockwise from straight down. */
export type PacketProps = {id: string; x: number; y: number; angle?: number; kind: 'send' | 'reply' | 'flood' | 'wait' | 'done'};
/** highlightAge is negative until the panel is highlighted. */
export type PanelProps = {id: string; label: string; box: Box; age: number; highlightAge: number};
/** expiredAge is negative until the element expires. */
export type IconProps = {id: string; kind: FlowNode['kind']; box: Box; age: number; expiredAge: number; pulse: number};
export type TileProps = {id: string; tile: FlowNode; box: Box; age: number; state: TileState; stateAge: number; pulse?: number};
type Point = {x: number; y: number};
/** stuckAge is negative unless the link is part of a deadlock. */
export type LinkProps = {id: string; from: Point; to: Point; kind: 'hold' | 'wait' | 'route' | 'cut'; age: number; stuckAge: number};
/** x and y are the center of the head; the figure is cut off at floorY. talk goes from 0 (silent) to 1 (speaking); textAge is Infinity before the first text. */
export type CharacterProps = {id: string; pose: Pose; x: number; y: number; scale: number; floorY: number; age: number; talk: number; textAge: number};
export type TextProps = {text: string; box: Box; age: number};

export type Style = {
  staggerSec: number;
  travel: (t: number) => number;
  Background: FC;
  /** Opening text of a hook; grows upward from the bottom of its box. */
  Headline: FC<TextProps>;
  Title: FC<TextProps>;
  Note: FC<TextProps>;
  Node: FC<NodeProps>;
  /** Large unlabeled picture of a node. */
  Icon: FC<IconProps>;
  Edge: FC<EdgeProps>;
  Packet: FC<PacketProps>;
  Panel: FC<PanelProps>;
  /** Half-width node with its state written under the label. */
  Tile: FC<TileProps>;
  /** Line in any direction: hold and wait are lock states, route leads to a target, cut to one that is down. */
  Link: FC<LinkProps>;
  /** Presenter; styles without one ignore poses. */
  Character?: FC<CharacterProps>;
};

/** Placement that turns the line between two points into a horizontal one of the given length. */
export const alongLink = ({from, to}: Pick<LinkProps, 'from' | 'to'>) => {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  return {length: Math.hypot(dx, dy), transform: `translate(${from.x} ${from.y}) rotate(${(Math.atan2(dy, dx) * 180) / Math.PI})`};
};

export const clamp01 = (n: number) => Math.min(1, Math.max(0, n));

/** Line icons on a 100x100 grid. */
export const ICONS: Record<FlowNode['kind'], string> = {
  client: 'M12 18 H88 V68 H12 Z M50 68 V84 M30 84 H70',
  service: 'M50 8 L88 30 V70 L50 92 L12 70 V30 Z M34 50 H66 M50 34 V66',
  cache: 'M56 6 L20 56 H46 L40 94 L80 40 H54 Z',
  database: 'M14 22 A36 14 0 0 1 86 22 A36 14 0 0 1 14 22 M14 22 V78 A36 14 0 0 0 86 78 V22 M14 50 A36 14 0 0 0 86 50',
  lock: 'M18 44 H82 V92 H18 Z M30 44 V30 A20 20 0 0 1 70 30 V44 M50 60 V76',
  queue: 'M8 26 H92 V74 H8 Z M36 26 V74 M64 26 V74',
};
