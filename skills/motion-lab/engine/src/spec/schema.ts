import {z} from 'zod';
import {replayLocks} from './locks.ts';
import {hopSec} from './timing.ts';

const id = z.string().regex(/^[a-z0-9][a-z0-9-]{0,31}$/, 'use lowercase letters, digits and hyphens (max 32)');

// Limited to characters both bundled fonts have, so a glyph never falls back to a system font.
const text = (max: number) =>
  z.string().trim().min(1).max(max).regex(/^[\x20-\x7E\u00C0-\u00FF\u2013\u2014\u2018\u2019\u201C\u201D\u2026]*$/, 'use plain text without emoji, arrows or line breaks');

const kind = z.enum(['client', 'service', 'cache', 'database', 'lock', 'queue']);
const node = z.strictObject({id, label: text(16), kind});
// Half-width node, for rows with more than one.
const TILE_LABEL_MAX = 12;
const tile = z.strictObject({id, label: text(TILE_LABEL_MAX), kind});

const atSec = z.number().min(0);
// On-screen explanation; the note of a cue is shown until the next cue that has one.
const shortText = text(60);
const title = text(48);
const durationSec = z.number().min(1).max(60);

type Report = (path: (string | number)[], message: string) => void;

const reportDuplicates = (
  items: {id: string}[],
  path: string,
  report: Report,
) => {
  const seen = new Set<string>();
  items.forEach((item, i) => {
    if (seen.has(item.id)) report([path, i, 'id'], `duplicate id "${item.id}"`);
    seen.add(item.id);
  });
};

const reportLate = (items: {atSec: number}[], path: string, sceneSec: number, report: Report) =>
  items.forEach((item, i) => {
    if (item.atSec >= sceneSec) report([path, i, 'atSec'], `must be before the scene ends (${sceneSec}s)`);
  });

// Time an element needs to be drawn, or a request to travel, before the next thing happens to it.
const SETTLE_SEC = 1;
const isBefore = (a: number, b: number) => a < b - 1e-6;

const pose = z.enum(['talk', 'think', 'thumbs-up']);

/** A headline, then lines that appear one by one and stay. An optional picture reacts to the lines. */
const hook = z
  .strictObject({
    id,
    type: z.literal('hook'),
    durationSec,
    title,
    visual: z.strictObject({kind}).optional(),
    // Only shown by styles that have a character.
    pose: pose.optional(),
    lines: z
      .array(z.strictObject({
        atSec,
        text: shortText,
        // flood: requests rush in from everywhere, or through an expired cache into a database.
        action: z.enum(['expire', 'flood']).optional(),
      }))
      .min(1)
      .max(3),
  })
  .superRefine((scene, ctx) => {
    const report: Report = (path, message) => ctx.addIssue({code: 'custom', path, message});
    reportLate(scene.lines, 'lines', scene.durationSec, report);
    const flood = scene.lines.find((l) => l.action === 'flood');
    scene.lines.forEach((l, i) => {
      if (!l.action) return;
      if (!scene.visual) report(['lines', i, 'action'], `"${l.action}" needs a "visual" on the scene`);
      else if (l.action === 'expire' && scene.visual.kind !== 'cache') report(['lines', i, 'action'], '"expire" needs a "cache" visual');
      if (isBefore(l.atSec, SETTLE_SEC)) report(['lines', i, 'atSec'], `an action must not start before the visual is drawn (${SETTLE_SEC}s)`);
      if (scene.lines.findIndex((o) => o.action === l.action) !== i) report(['lines', i, 'action'], `"${l.action}" can be used once per scene`);
      if (l.action === 'expire' && flood && flood.atSec <= l.atSec) report(['lines', i, 'action'], '"expire" must come before "flood"');
    });
  });

/** Two panels with the same burst of requests in front of the same node. */
const comparison = z
  .strictObject({
    id,
    type: z.literal('comparison'),
    durationSec,
    title,
    node,
    panels: z.array(z.strictObject({id, label: text(24), atSec})).length(2),
    cues: z
      .array(z.strictObject({
        atSec,
        // flood: all requests go; coalesce: one goes, the rest wait; reply: its answer serves everyone.
        action: z.enum(['flood', 'overload', 'coalesce', 'reply', 'highlight']),
        target: id,
        note: shortText.optional(),
      }))
      .min(1),
  })
  .superRefine((scene, ctx) => {
    const report: Report = (path, message) => ctx.addIssue({code: 'custom', path, message});
    reportDuplicates(scene.panels, 'panels', report);
    reportLate(scene.panels, 'panels', scene.durationSec, report);
    reportLate(scene.cues, 'cues', scene.durationSec, report);
    scene.cues.forEach((c, i) => {
      const panel = scene.panels.find((p) => p.id === c.target);
      if (!panel) report(['cues', i, 'target'], `unknown panel "${c.target}"`);
      else if (isBefore(c.atSec, panel.atSec + SETTLE_SEC)) {
        report(['cues', i, 'atSec'], `must be at least ${SETTLE_SEC}s after panel "${panel.id}" appears (${panel.atSec}s)`);
      }
    });
    // Each of these moves the same requests, so it has to wait for the previous one to finish.
    scene.panels.forEach((panel) => {
      const moves = scene.cues
        .map((c, i) => ({...c, i}))
        .filter((c) => c.target === panel.id && ['flood', 'coalesce', 'reply'].includes(c.action))
        .sort((a, b) => a.atSec - b.atSec);
      moves.forEach((c, n) => {
        const previous = moves[n - 1];
        if (c.action === 'reply' && previous?.action !== 'coalesce') {
          report(['cues', c.i, 'action'], '"reply" must directly follow a "coalesce" on the same panel');
        }
        if (previous && isBefore(c.atSec, previous.atSec + SETTLE_SEC)) {
          report(['cues', c.i, 'atSec'], `must be at least ${SETTLE_SEC}s after "${previous.action}" (${previous.atSec}s)`);
        }
      });
    });
  });

// Tiles are 240 high, so more branched rows would leave no room for the links between them.
const MAX_BRANCHED_ROWS: Record<number, number> = {2: 2, 3: 2, 4: 1};

/** Nodes in rows from top to bottom, with requests that travel along the edges. The engine computes all positions. */
const diagram = z
  .strictObject({
    id,
    type: z.literal('diagram'),
    durationSec,
    title,
    nodes: z.array(node).min(2),
    // Node ids per row.
    rows: z.array(z.array(id).min(1).max(3)).min(2).max(4),
    edges: z.array(z.strictObject({from: id, to: id})).min(1),
    cues: z
      .array(z.discriminatedUnion('action', [
        // send: one request; flood: a stream that lasts until a node on the path goes down or the scene ends.
        // reply: one answer, with the path starting at the node that answers.
        z.strictObject({atSec, action: z.enum(['send', 'reply', 'flood']), path: z.array(id).min(2).max(4), note: shortText.optional()}),
        z.strictObject({atSec, action: z.enum(['expire', 'overload', 'down', 'up']), target: id, note: shortText.optional()}),
      ]))
      .min(1),
  })
  .superRefine((scene, ctx) => {
    const report: Report = (path, message) => ctx.addIssue({code: 'custom', path, message});
    reportDuplicates(scene.nodes, 'nodes', report);
    reportLate(scene.cues, 'cues', scene.durationSec, report);

    const nodes = new Map(scene.nodes.map((n) => [n.id, n]));
    const places = new Map<string, {row: number; column: number}>();
    scene.rows.forEach((ids, row) =>
      ids.forEach((nodeId, column) => {
        if (!nodes.has(nodeId)) report(['rows', row, column], `unknown node "${nodeId}"`);
        else if (places.has(nodeId)) report(['rows', row, column], `"${nodeId}" is already in a row`);
        else places.set(nodeId, {row, column});
      }),
    );
    const maxBranched = MAX_BRANCHED_ROWS[scene.rows.length];
    if (scene.rows.filter((ids) => ids.length > 1).length > maxBranched) {
      report(['rows'], `at most ${maxBranched} of ${scene.rows.length} rows can have more than one node`);
    }
    scene.nodes.forEach((n, i) => {
      const place = places.get(n.id);
      if (!place) report(['nodes', i, 'id'], `"${n.id}" is missing from "rows"`);
      else if (scene.rows[place.row].length > 1 && n.label.length > TILE_LABEL_MAX) {
        report(['nodes', i, 'label'], `must be at most ${TILE_LABEL_MAX} characters in a row with more than one node`);
      }
      if (!scene.edges.some((e) => e.from === n.id || e.to === n.id)) report(['nodes', i, 'id'], `"${n.id}" has no edge`);
    });

    const hasEdge = (from: string, to: string) => scene.edges.some((e) => e.from === from && e.to === to);
    scene.edges.forEach((e, i) => {
      const from = places.get(e.from);
      const to = places.get(e.to);
      if (!nodes.has(e.from)) report(['edges', i, 'from'], `unknown node "${e.from}"`);
      if (!nodes.has(e.to)) report(['edges', i, 'to'], `unknown node "${e.to}"`);
      if (!from || !to) return;
      if (to.row !== from.row + 1) {
        report(['edges', i], 'must connect a node to one in the next row');
        return;
      }
      const earlier = scene.edges.slice(0, i);
      if (earlier.some((o) => o.from === e.from && o.to === e.to)) report(['edges', i], 'duplicate edge');
      const crossed = earlier.find((o) => {
        const a = places.get(o.from);
        const b = places.get(o.to);
        return a && b && a.row === from.row && b.row === to.row && (a.column - from.column) * (b.column - to.column) < 0;
      });
      if (crossed) report(['edges', i], `crosses the edge from "${crossed.from}" to "${crossed.to}"`);
    });

    const down = new Set<string>();
    const lastArrival = new Map<string, number>();
    // Rows are drawn top to bottom; an edge is done together with the node it points to.
    const reportUndrawn = (nodeId: string, sec: number, i: number) => {
      const ready = SETTLE_SEC + (places.get(nodeId)?.row ?? 0) * 0.4;
      if (isBefore(sec, ready)) report(['cues', i, 'atSec'], `"${nodeId}" is not drawn before ${ready.toFixed(1)}s`);
    };
    scene.cues
      .map((c, i) => ({...c, i}))
      .sort((a, b) => a.atSec - b.atSec)
      .forEach((c) => {
        if ('path' in c) {
          const unknown = c.path.findIndex((nodeId) => !nodes.has(nodeId));
          if (unknown >= 0) {
            report(['cues', c.i, 'path', unknown], `unknown node "${c.path[unknown]}"`);
            return;
          }
          const up = c.action === 'reply';
          c.path.slice(1).forEach((to, n) => {
            const from = c.path[n];
            if (up ? hasEdge(to, from) : hasEdge(from, to)) return;
            const reversed = up ? hasEdge(from, to) : hasEdge(to, from);
            report(['cues', c.i, 'path', n + 1], reversed ? `"${c.action}" follows edges ${up ? 'up' : 'down'}, not from "${from}" to "${to}"` : `no edge from "${from}" to "${to}"`);
          });
          reportUndrawn(up ? c.path[0] : c.path[c.path.length - 1], c.atSec, c.i);
          const hops = c.path.length - 1;
          c.path.forEach((nodeId, n) => {
            if (down.has(nodeId)) report(['cues', c.i, 'path', n], `"${nodeId}" is down, use "up" first`);
            lastArrival.set(nodeId, Math.max(lastArrival.get(nodeId) ?? 0, c.atSec + hops * hopSec(hops)));
          });
          return;
        }
        const target = nodes.get(c.target);
        if (!target) {
          report(['cues', c.i, 'target'], `unknown node "${c.target}"`);
          return;
        }
        reportUndrawn(c.target, c.atSec, c.i);
        if (c.action === 'up') {
          if (!down.delete(c.target)) report(['cues', c.i, 'target'], `"${c.target}" is not down`);
          return;
        }
        if (down.has(c.target)) report(['cues', c.i, 'target'], `"${c.target}" is down, use "up" first`);
        if (c.action === 'expire' && target.kind !== 'cache') report(['cues', c.i, 'target'], '"expire" needs a "cache" node');
        if (c.action === 'down') {
          const arrival = lastArrival.get(c.target) ?? 0;
          if (isBefore(c.atSec, arrival)) {
            report(['cues', c.i, 'atSec'], `must be at least ${Math.round(arrival * 100) / 100}s, when the last request through "${c.target}" arrives`);
          }
          down.add(c.target);
        }
      });
  });

// All tiles of a lock scene are drawn by then.
const LOCK_READY_SEC = 1.5;

/** Two processes that take, wait for and release the same two resources. */
const lock = z
  .strictObject({
    id,
    type: z.literal('lock'),
    durationSec,
    title,
    processes: z.array(tile).length(2),
    resources: z.array(tile).length(2),
    cues: z
      .array(z.discriminatedUnion('action', [
        // Takes the resource when it is free, otherwise waits until it is released.
        z.strictObject({atSec, action: z.literal('request'), process: id, resource: id, note: shortText.optional()}),
        // Both release everything the process holds: abort is a failure, commit a success.
        z.strictObject({atSec, action: z.enum(['abort', 'commit']), process: id, note: shortText.optional()}),
        // Points out that both processes wait for each other.
        z.strictObject({atSec, action: z.literal('deadlock'), note: shortText.optional()}),
      ]))
      .min(1),
  })
  .superRefine((scene, ctx) => {
    const report: Report = (path, message) => ctx.addIssue({code: 'custom', path, message});
    reportDuplicates(scene.processes, 'processes', report);
    reportDuplicates(scene.resources, 'resources', report);
    reportLate(scene.cues, 'cues', scene.durationSec, report);
    let known = true;
    scene.cues.forEach((c, i) => {
      if (isBefore(c.atSec, LOCK_READY_SEC)) report(['cues', i, 'atSec'], `the scene is not drawn before ${LOCK_READY_SEC}s`);
      if ('process' in c && !scene.processes.some((p) => p.id === c.process)) {
        report(['cues', i, 'process'], `unknown process "${c.process}"`);
        known = false;
      }
      if ('resource' in c && !scene.resources.some((r) => r.id === c.resource)) {
        report(['cues', i, 'resource'], `unknown resource "${c.resource}"`);
        known = false;
      }
    });
    if (!known) return;
    const ordered = scene.cues.map((c, i) => ({...c, i})).sort((a, b) => a.atSec - b.atSec);
    replayLocks(ordered).forEach(({error}, n) => {
      if (error) report(['cues', ordered[n].i, 'action'], error);
    });
  });

const spec = z
  .strictObject({
    version: z.literal(1),
    id,
    fps: z.number().int().min(24).max(60),
    scenes: z.array(z.discriminatedUnion('type', [hook, diagram, comparison, lock])).min(1),
  })
  .superRefine((value, ctx) => {
    reportDuplicates(value.scenes, 'scenes', (path, message) => ctx.addIssue({code: 'custom', path, message}));
  });

export type Spec = z.infer<typeof spec>;
export type HookScene = z.infer<typeof hook>;
export type ComparisonScene = z.infer<typeof comparison>;
export type DiagramScene = z.infer<typeof diagram>;
export type LockScene = z.infer<typeof lock>;
export type Pose = z.infer<typeof pose>;
export type FlowNode = z.infer<typeof node>;

const formatPath = (path: PropertyKey[]) =>
  path.reduce<string>((out, key) => (typeof key === 'number' ? `${out}[${key}]` : out ? `${out}.${String(key)}` : String(key)), '') || '(root)';

export const parseSpec = (input: unknown): Spec => {
  const result = spec.safeParse(input);
  if (result.success) return result.data;
  const lines = result.error.issues.map((issue) => `- ${formatPath(issue.path)}: ${issue.message}`);
  throw new Error(`Invalid scene spec:\n${lines.join('\n')}`);
};
