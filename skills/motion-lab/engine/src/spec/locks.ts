export type LockCue =
  | {action: 'request'; process: string; resource: string}
  | {action: 'abort' | 'commit'; process: string}
  | {action: 'deadlock'};

export type LockState = {
  /** resource -> process holding it */
  holder: ReadonlyMap<string, string>;
  /** process -> resource it waits for */
  waiting: ReadonlyMap<string, string>;
  done: ReadonlyMap<string, 'abort' | 'commit'>;
  deadlock: boolean;
};

export const NO_LOCKS: LockState = {holder: new Map(), waiting: new Map(), done: new Map(), deadlock: false};

const problemOf = (cue: LockCue, {holder, waiting, done}: LockState): string | undefined => {
  // With two processes, both waiting means each one waits for the other.
  if (cue.action === 'deadlock') return waiting.size === 2 ? undefined : '"deadlock" needs both processes waiting for each other';
  if (done.has(cue.process)) return `"${cue.process}" has already finished`;
  if (cue.action === 'abort') return undefined;
  if (waiting.has(cue.process)) return `"${cue.process}" is still waiting for "${waiting.get(cue.process)}"`;
  if (cue.action === 'request' && holder.get(cue.resource) === cue.process) return `"${cue.process}" already holds "${cue.resource}"`;
  return undefined;
};

const apply = (cue: LockCue, state: LockState): LockState => {
  if (cue.action === 'deadlock') return {...state, deadlock: true};
  const holder = new Map(state.holder);
  const waiting = new Map(state.waiting);
  if (cue.action === 'request') {
    if (holder.has(cue.resource)) waiting.set(cue.process, cue.resource);
    else holder.set(cue.resource, cue.process);
    return {...state, holder, waiting};
  }
  waiting.delete(cue.process);
  for (const [resource, process] of state.holder) if (process === cue.process) holder.delete(resource);
  // A released resource goes straight to the process waiting for it.
  for (const [process, resource] of [...waiting]) {
    if (holder.has(resource)) continue;
    holder.set(resource, process);
    waiting.delete(process);
  }
  return {holder, waiting, done: new Map(state.done).set(cue.process, cue.action), deadlock: false};
};

/** State after each cue, in playback order. An impossible cue gets an error and changes nothing. */
export const replayLocks = (cues: LockCue[]) => {
  let state = NO_LOCKS;
  return cues.map((cue) => {
    const error = problemOf(cue, state);
    if (!error) state = apply(cue, state);
    return {state, error};
  });
};
