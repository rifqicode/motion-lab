/** A lock file that names its owner, so one left by a dead process can be cleared. */
import {randomUUID} from 'node:crypto';
import {linkSync, readFileSync, rmSync, writeFileSync} from 'node:fs';

type Owner = {pid: number; started?: string; token: string};

// Tells a reused pid apart from the process that wrote the lock; Linux only.
const startTime = (pid: number) => {
  try {
    const stat = readFileSync(`/proc/${pid}/stat`, 'utf8');
    return stat.slice(stat.lastIndexOf(')') + 2).split(' ')[19];
  } catch {
    return undefined;
  }
};

const isAlive = ({pid, started}: Owner) => {
  try {
    process.kill(pid, 0);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'EPERM') return false;
  }
  return !started || startTime(pid) === started;
};

const readOwner = (file: string): Owner | undefined => {
  try {
    return JSON.parse(readFileSync(file, 'utf8'));
  } catch {
    return undefined;
  }
};

/** Creates file with its content in one step, or returns false if it exists. */
const create = (source: string, file: string) => {
  try {
    linkSync(source, file);
    return true;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'EEXIST') return false;
    throw error;
  }
};

/** Returns the function that releases the lock, or throws if a living process holds it. */
export const acquireLock = (file: string, busyMessage = 'Another `voice` run is already running for this video') => {
  const token = randomUUID();
  const mine = `${file}.${token}`;
  writeFileSync(mine, JSON.stringify({pid: process.pid, started: startTime(process.pid), token} satisfies Owner));
  const busy = () => new Error(`${busyMessage} (lock: ${file}).`);
  try {
    for (let attempt = 0; attempt < 5; attempt++) {
      if (create(mine, file)) return () => rmSync(file, {force: true});
      const owner = readOwner(file);
      if (!owner) continue;
      if (isAlive(owner)) throw busy();
      // Only the holder of this claim may remove the dead lock, so a new lock is never removed by mistake.
      const claim = `${file}.claim-${owner.token}`;
      if (!create(mine, claim)) {
        const claimant = readOwner(claim);
        if (claimant && isAlive(claimant)) throw busy();
        rmSync(claim, {force: true});
        continue;
      }
      try {
        if (readOwner(file)?.token === owner.token) rmSync(file, {force: true});
      } finally {
        rmSync(claim, {force: true});
      }
    }
    throw busy();
  } finally {
    rmSync(mine, {force: true});
  }
};
