import type {Box} from '../styles/types.ts';
import {SAFE} from './layout.ts';

const AREA = {top: 480, bottom: 1240};
const CENTER_X = 540;
const NODE_W = 640;
const TILE_H = 240;

type Place = {box: Box; x: number; row: number; wide: boolean};

/** Position of every node and link. A row with one node gets a full-width node, other rows get tiles. */
export const layoutDiagram = (rows: string[][], edges: {from: string; to: string}[]) => {
  const branched = rows.some((ids) => ids.length > 1);
  const nodeH = rows.length === 4 ? (branched ? 110 : 130) : branched ? 130 : 160;
  const heights = rows.map((ids) => (ids.length > 1 ? TILE_H : nodeH));
  const gap = (AREA.bottom - AREA.top - heights.reduce((sum, h) => sum + h, 0)) / (rows.length - 1);

  const places = new Map<string, Place>();
  let y = AREA.top;
  rows.forEach((ids, row) => {
    const wide = ids.length > 1;
    const w = !wide ? NODE_W : ids.length === 3 ? 240 : 280;
    ids.forEach((id, i) => {
      const left = wide ? SAFE.x + (i * (SAFE.w - w)) / (ids.length - 1) : CENTER_X - w / 2;
      places.set(id, {box: {x: left, y, w, h: heights[row]}, x: left + w / 2, row, wide});
    });
    y += heights[row] + gap;
  });

  // Links meet a node at separate points, so they never share a line. Small gaps need steeper links to stay readable.
  const nodeSpread = gap < 100 ? 0.8 : 0.4;
  const anchorX = ({x, wide}: Place, otherX: number, linkCount: number) =>
    x + (otherX - x) * (!wide ? nodeSpread : linkCount > 1 ? 0.15 : 0);
  const links = edges.map(({from, to}) => {
    const a = places.get(from)!;
    const b = places.get(to)!;
    return {
      id: `${from}-${to}`, from, to, row: b.row, straight: !a.wide && !b.wide,
      start: {x: anchorX(a, b.x, edges.filter((e) => e.from === from).length), y: a.box.y + a.box.h},
      end: {x: anchorX(b, a.x, edges.filter((e) => e.to === to).length), y: b.box.y},
    };
  });
  return {places, links};
};
