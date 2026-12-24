import {random} from 'remotion';
import type {ComparisonScene, Pose} from '../spec/schema.ts';
import {TRAVEL_SEC} from '../spec/timing.ts';
import {clamp01, type Box, type PacketProps} from '../styles/types.ts';
import {SAFE} from './layout.ts';
import {arrivalPulse} from './packets.ts';
import {SceneFrame, type SceneProps} from './SceneFrame.tsx';
import {useCues} from './useCues.ts';

const PANEL = {top: 470, h: 380, gap: 30};
const NODE = {x: 220, dy: 235, w: 640, h: 125};
const QUEUE_DY = 118;
const REQUESTS = 7;
const LEADER = 3;
const LANE_W = 82;

export const Comparison = ({scene, style, fps, durationInFrames}: SceneProps<ComparisonScene>) => {
  const {Node, Packet, Panel} = style;
  const {now, past, note} = useCues(scene.cues, fps, durationInFrames);
  const last = past.at(-1)?.action;
  const pose: Pose = last === 'flood' || last === 'overload' ? 'think' : last === 'reply' || last === 'highlight' ? 'thumbs-up' : 'talk';

  const panels = scene.panels.map((panel, index) => {
    const box: Box = {...SAFE, y: PANEL.top + index * (PANEL.h + PANEL.gap), h: PANEL.h};
    const nodeBox: Box = {x: NODE.x, y: box.y + NODE.dy, w: NODE.w, h: NODE.h};
    const age = now - panel.atSec;
    const own = past.filter((cue) => cue.target === panel.id);
    const release = own.findLast((cue) => cue.action === 'flood' || cue.action === 'coalesce');
    const reply = release?.action === 'coalesce' ? own.findLast((cue) => cue.action === 'reply' && cue.age < release.age) : undefined;
    const overload = own.findLast((cue) => cue.action === 'overload');
    const highlight = own.findLast((cue) => cue.action === 'highlight');

    const rest = box.y + QUEUE_DY;
    const inside = nodeBox.y + 30;
    const packets: PacketProps[] = [];
    for (let i = 0; i < REQUESTS; i++) {
      if (age < 0.6 + i * 0.06) continue;
      const id = `${panel.id}-${i}`;
      const x = nodeBox.x + nodeBox.w / 2 + (i - LEADER) * LANE_W;
      const place = (kind: PacketProps['kind'], y: number) => packets.push({id, kind, x, y});
      const moving = release && (release.action === 'flood' || i === LEADER);
      if (reply && reply.age >= TRAVEL_SEC) place('done', rest);
      else if (reply && moving) place('reply', inside + (rest - inside) * style.travel(clamp01(reply.age / TRAVEL_SEC)));
      else if (!moving) place('wait', rest);
      else {
        // A little jitter keeps the burst from moving as one block.
        const delay = release.action === 'flood' ? random(id) * 0.2 : 0;
        const t = clamp01((release.age - delay) / TRAVEL_SEC);
        if (t < 1) place(release.action === 'flood' ? 'flood' : 'send', rest + (inside - rest) * style.travel(t));
      }
    }
    return {
      ...panel, index, box, nodeBox, age, packets,
      highlightAge: highlight?.age ?? -1,
      state: overload ? ('overloaded' as const) : ('ok' as const),
      stateAge: overload?.age ?? 0,
      pulse: release ? arrivalPulse(release.age - TRAVEL_SEC) : 0,
    };
  });

  return (
    <SceneFrame scene={scene} style={style} pose={pose} now={now} note={note}>
      {panels.map((p) => (
        <g key={p.id}>
          <Panel id={p.id} label={p.label} box={p.box} age={p.age} highlightAge={p.highlightAge} />
          {p.packets.map((packet) => <Packet key={packet.id} {...packet} />)}
          <Node node={{...scene.node, id: `${p.id}-${scene.node.id}`}} box={p.nodeBox} index={p.index} age={p.age - 0.3} state={p.state} stateAge={p.stateAge} pulse={p.pulse} />
        </g>
      ))}
    </SceneFrame>
  );
};
