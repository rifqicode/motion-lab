import {NO_LOCKS, replayLocks, type LockState} from '../spec/locks.ts';
import type {LockScene, Pose} from '../spec/schema.ts';
import type {Box, TileState} from '../styles/types.ts';
import {SAFE} from './layout.ts';
import {SceneFrame, type SceneProps} from './SceneFrame.tsx';
import {useCues} from './useCues.ts';

const TILE = {w: 280, h: 240};
const ROWS = [490, 980];
const INTRO_SEC = 0.2;
// Keeps a straight and a diagonal link apart where they meet the same tile.
const ANCHOR_DY = 50;
const LINK_GAP = 14;

const processState = (id: string, {waiting, done, deadlock}: LockState): TileState => {
  const end = done.get(id);
  if (end) return end === 'abort' ? 'aborted' : 'done';
  if (waiting.has(id)) return deadlock ? 'stuck' : 'waiting';
  return 'ready';
};

export const Lock = ({scene, style, fps, durationInFrames}: SceneProps<LockScene>) => {
  const {Tile, Link} = style;
  const {now, past, note} = useCues(scene.cues, fps, durationInFrames);
  const history = [{age: now, state: NO_LOCKS}, ...replayLocks(past).map(({state}, i) => ({age: past[i].age, state}))];

  /** Current value and how long it has been that way. */
  const track = <T,>(pick: (state: LockState) => T): {value: T; age: number} => {
    const value = pick(history[history.length - 1].state);
    let start = history.length - 1;
    while (start > 0 && pick(history[start - 1].state) === value) start--;
    return {value, age: history[start].age};
  };

  const processX = SAFE.x;
  const resourceX = SAFE.x + SAFE.w - TILE.w;
  const boxAt = (x: number, row: number): Box => ({x, y: ROWS[row], ...TILE});
  const anchorY = (row: number, straight: boolean) => ROWS[row] + TILE.h / 2 + ((row === 0) === straight ? -ANCHOR_DY : ANCHOR_DY);
  const deadlock = track((s) => s.deadlock);
  const pose = track((s): Pose => (s.waiting.size > 0 ? 'think' : [...s.done.values()].includes('commit') ? 'thumbs-up' : 'talk')).value;

  const links = scene.processes.flatMap((process, p) =>
    scene.resources.flatMap((resource, r) => {
      const {value, age} = track((s) =>
        s.holder.get(resource.id) === process.id ? 'hold' : s.waiting.get(process.id) === resource.id ? 'wait' : undefined);
      if (!value) return [];
      const from = {x: processX + TILE.w + LINK_GAP, y: anchorY(p, p === r)};
      const to = {x: resourceX - LINK_GAP, y: anchorY(r, p === r)};
      return [{id: `${scene.id}-${process.id}-${resource.id}-${value}`, from, to, kind: value, age, stuckAge: deadlock.value ? deadlock.age : -1} as const];
    }),
  );

  return (
    <SceneFrame scene={scene} style={style} pose={pose} now={now} note={note}>
      {links.map((link) => <Link key={link.id} {...link} />)}
      {scene.processes.map((process, i) => {
        const {value, age} = track((s) => processState(process.id, s));
        return <Tile key={process.id} id={`${scene.id}-process-${process.id}`} tile={process} box={boxAt(processX, i)} age={now - INTRO_SEC} state={value} stateAge={age} />;
      })}
      {scene.resources.map((resource, i) => {
        const {value, age} = track((s): TileState => (s.holder.has(resource.id) ? 'locked' : 'free'));
        return <Tile key={resource.id} id={`${scene.id}-resource-${resource.id}`} tile={resource} box={boxAt(resourceX, i)} age={now - INTRO_SEC - style.staggerSec} state={value} stateAge={age} />;
      })}
    </SceneFrame>
  );
};
