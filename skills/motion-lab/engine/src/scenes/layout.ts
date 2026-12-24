import type {Box} from '../styles/types.ts';

// Conservative margins that keep content clear of the Shorts/Reels/TikTok UI.
export const SAFE: Box = {x: 150, y: 260, w: 780, h: 1180};
export const TITLE: Box = {...SAFE, h: 190};
export const NOTE: Box = {...SAFE, y: 1290, h: 150};
// The character sits below all text and diagrams; platform UI may cover it, but never the explanation.
export const PRESENTER = {x: 510, y: 1610, scale: 0.62, floorY: 1772};
