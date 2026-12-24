import {random} from 'remotion';
import {clamp01} from '../styles/types.ts';

const FLOOD_EVERY_SEC = 0.1;
const LANES = 7;

/** Spreads consecutive requests over lanes from -3 to 3. */
export const laneOf = (i: number) => ((i * 3) % LANES) - (LANES - 1) / 2;

/** Requests of a flood that are on their way right now. jitter goes from -0.5 to 0.5. */
export const floodRequests = (floodId: string, floodAge: number, travelSec: number, lastLaunchSec = Infinity) => {
  const requests: {id: string; age: number; lane: number; jitter: number}[] = [];
  const first = Math.max(0, Math.ceil((floodAge - travelSec) / FLOOD_EVERY_SEC));
  for (let i = first; i * FLOOD_EVERY_SEC <= Math.min(floodAge, lastLaunchSec); i++) {
    const id = `${floodId}-${i}`;
    requests.push({id, age: floodAge - i * FLOOD_EVERY_SEC, lane: laneOf(i), jitter: random(id) - 0.5});
  }
  return requests;
};

/** 1 when a request has just arrived, decaying to 0; 0 before that. */
export const arrivalPulse = (sinceArrival: number) => (sinceArrival < 0 ? 0 : 1 - clamp01(sinceArrival / 0.35));
