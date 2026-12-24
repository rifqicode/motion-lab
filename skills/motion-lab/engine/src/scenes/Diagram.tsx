import type {DiagramScene, Pose} from '../spec/schema.ts';
import {hopSec} from '../spec/timing.ts';
import {clamp01, type NodeState, type PacketProps} from '../styles/types.ts';
import {layoutDiagram} from './diagramLayout.ts';
import {arrivalPulse, floodRequests} from './packets.ts';
import {SceneFrame, type SceneProps} from './SceneFrame.tsx';
import {useCues} from './useCues.ts';

const INTRO_SEC = 0.4;
const LINK_GAP = 14;
const STATES = {expire: 'expired', overload: 'overloaded', down: 'down', up: 'ok'} as const;

export const Diagram = ({scene, style, fps, durationInFrames}: SceneProps<DiagramScene>) => {
  const {Node, Edge, Tile, Link, Packet} = style;
  const {now, cues, past, note} = useCues(scene.cues, fps, durationInFrames);
  const {places, links} = layoutDiagram(scene.rows, scene.edges);

  const nodes = scene.nodes.map((node) => {
    let state: NodeState = 'ok';
    let stateAge = now;
    let pulse = 0;
    past.forEach((cue) => {
      if ('path' in cue) {
        const hops = cue.path.length - 1;
        if (cue.action !== 'flood' && cue.path[hops] === node.id) pulse = Math.max(pulse, arrivalPulse(cue.age - hops * hopSec(hops)));
      } else if (cue.target === node.id) {
        state = STATES[cue.action];
        stateAge = cue.age;
      }
    });
    return {node, ...places.get(node.id)!, state: state as NodeState, stateAge, pulse};
  });
  const isDown = (id: string) => nodes.some((n) => n.node.id === id && n.state === 'down');
  const pose: Pose = nodes.some((n) => n.state !== 'ok') ? 'think' : past.some((c) => c.action === 'up') ? 'thumbs-up' : 'talk';

  const packets: PacketProps[] = [];
  past.forEach((cue, order) => {
    if (!('path' in cue)) return;
    const {action: kind, path} = cue;
    const up = kind === 'reply';
    // Packets are drawn under the nodes, so each hop starts and ends hidden behind them.
    const hops = path.slice(1).map((to, i) => {
      const [upper, lower] = up ? [to, path[i]] : [path[i], to];
      const {start, end, straight} = links.find((l) => l.from === upper && l.to === lower)!;
      const top = {x: start.x, y: start.y - 30};
      const bottom = {x: end.x, y: end.y + 30};
      const angle = (Math.atan2(top.x - bottom.x, bottom.y - top.y) * 180) / Math.PI;
      return {from: up ? bottom : top, to: up ? top : bottom, angle, straight};
    });
    const perHop = hopSec(hops.length);
    const place = (id: string, age: number, lane: number, jitter: number) => {
      const n = Math.min(Math.floor(age / perHop), hops.length - 1);
      const {from, to, angle, straight} = hops[n];
      const t = style.travel(clamp01((age - n * perHop) / perHop));
      const offset = straight ? lane * 82 + jitter * 24 : lane * 24 + jitter * 12;
      packets.push({id, kind, x: from.x + (to.x - from.x) * t + offset, y: from.y + (to.y - from.y) * t, angle});
    };
    const id = `${path.join('-')}-${order}`;
    const travelSec = hops.length * perHop;
    if (kind !== 'flood') {
      if (cue.age <= travelSec) place(id, cue.age, 0, 0);
      return;
    }
    // A flood runs until a node on its path goes down; the last request still arrives before that.
    const down = cues.find((c, i) => i > order && c.action === 'down' && path.includes(c.target));
    const lastLaunch = down ? (down.frame - cue.frame) / fps - travelSec : Infinity;
    floodRequests(id, cue.age, travelSec, lastLaunch).forEach((r) => place(r.id, r.age, r.lane, r.jitter));
  });

  return (
    <SceneFrame scene={scene} style={style} pose={pose} now={now} note={note}>
      {links.map(({id, from, to, row, straight, start, end}) => {
        const age = now - INTRO_SEC - row * style.staggerSec - 0.2;
        const cut = isDown(from) || isDown(to);
        return straight && !cut ? (
          <Edge key={id} id={id} x={start.x} y1={start.y} y2={end.y} age={age} />
        ) : (
          <Link key={id} id={id} from={{x: start.x, y: start.y + LINK_GAP}} to={{x: end.x, y: end.y - LINK_GAP}} kind={cut ? 'cut' : 'route'} age={age} stuckAge={-1} />
        );
      })}
      {packets.map((p) => <Packet key={p.id} {...p} />)}
      {nodes.map(({node, box, row, wide, state, stateAge, pulse}) => {
        const age = now - INTRO_SEC - row * style.staggerSec;
        return wide ? (
          <Tile key={node.id} id={node.id} tile={node} box={box} age={age} state={state === 'ok' ? 'online' : state} stateAge={stateAge} pulse={pulse} />
        ) : (
          <Node key={node.id} node={node} box={box} index={row} age={age} state={state} stateAge={stateAge} pulse={pulse} />
        );
      })}
    </SceneFrame>
  );
};
