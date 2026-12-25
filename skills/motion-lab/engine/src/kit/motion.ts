import {Easing} from 'remotion';
import {clamp01} from '../styles/types.ts';

export type Point = {x: number; y: number};

export const ease = {
  smooth: Easing.inOut(Easing.sin),
  out: Easing.out(Easing.cubic),
  /** Goes slightly past the end and comes back. */
  pop: Easing.out(Easing.back(1.6)),
  linear: (t: number) => t,
};

/** 0 before fromSec, 1 after fromSec + durationSec, eased in between. */
export const progress = (nowSec: number, fromSec: number, durationSec: number, easing = ease.smooth) => {
  const t = durationSec > 0 ? clamp01((nowSec - fromSec) / durationSec) : Number(nowSec >= fromSec);
  // Easings are not exact at their ends.
  return t === 0 || t === 1 ? t : easing(t);
};

export const mix = (from: number, to: number, t: number) => from + (to - from) * t;

/** Position at t (0 to 1) on the line through the points, at constant speed; angle is in degrees, 0 to the right. */
export const along = (points: Point[], t: number): Point & {angle: number} => {
  if (!points.length) throw new Error('along: needs at least one point');
  const parts = points.slice(1).map((to, i) => ({from: points[i], to, length: Math.hypot(to.x - points[i].x, to.y - points[i].y)})).filter((p) => p.length > 0);
  if (!parts.length) return {...points[0], angle: 0};
  let left = clamp01(t) * parts.reduce((sum, p) => sum + p.length, 0);
  const part = parts.find((p, i) => {
    if (left <= p.length || i === parts.length - 1) return true;
    left -= p.length;
    return false;
  })!;
  const at = Math.min(1, left / part.length);
  return {
    x: mix(part.from.x, part.to.x, at), y: mix(part.from.y, part.to.y, at),
    angle: (Math.atan2(part.to.y - part.from.y, part.to.x - part.from.x) * 180) / Math.PI,
  };
};

/** Props that draw an SVG shape gradually, from nothing at 0 to complete at 1. */
export const drawn = (t: number) =>
  t <= 0 ? {opacity: 0} : t < 1 ? {pathLength: 1, strokeDasharray: '1 1', strokeDashoffset: 1 - t} : {};
