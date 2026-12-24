import {useMemo} from 'react';
import {Easing, random} from 'remotion';
import rough from 'roughjs';
import {FitText} from './FitText.tsx';
import {loadFont} from './fonts.ts';
import {alongLink, clamp01, ICONS, type Style} from './types.ts';

const FONT = 'Patrick Hand';
const font = loadFont(FONT, 'PatrickHand-Regular.ttf');

const C = {paper: '#FBF8F0', ink: '#2A2C33', blue: '#2F6FC4', green: '#2E9560', red: '#D9432F', yellow: '#FFE27A', orange: '#C9730A', gray: '#8B8E96'};
const FILL = {client: '#BFD9F7', service: '#D8CCF3', cache: '#FFE08A', database: '#BFE5CD', lock: '#F9CFA6', queue: '#F7C8DC'} as const;
const generator = rough.generator();
const hand = Easing.inOut(Easing.sin);
const settle = Easing.out(Easing.back(1.6));

type SketchProps = {d: string; seed: string; stroke?: string; strokeWidth?: number; fill?: string; progress?: number; roughness?: number};

/** Hand-drawn path. The seed is fixed per element, otherwise the line would flicker on every frame. */
const Sketch = ({d, seed, stroke = C.ink, strokeWidth = 5, fill, progress = 1, roughness = 1.8}: SketchProps) => {
  const paths = useMemo(
    () => generator.toPaths(generator.path(d, {seed: 1 + Math.floor(random(seed) * 1e9), stroke, strokeWidth, fill, fillStyle: 'hachure', fillWeight: 5, hachureGap: 13, roughness})),
    [d, seed, stroke, strokeWidth, fill, roughness],
  );
  if (progress <= 0) return null;
  const dash = progress < 1 ? {pathLength: 1, strokeDasharray: '1 1', strokeDashoffset: 1 - progress} : {};
  return (
    <>
      {paths.map((path, i) => (
        <path key={i} d={path.d} stroke={path.stroke} strokeWidth={path.strokeWidth} fill="none" strokeLinecap="round" {...dash} />
      ))}
    </>
  );
};

const wipe = (age: number, sec: number) => `inset(-10% ${100 - hand(clamp01(age / sec)) * 105}% -30% -5%)`;

export const whiteboard: Style = {
  staggerSec: 0.4,
  travel: hand,

  Background: () => (
    <>
      <rect width={1080} height={1920} fill={C.paper} />
      {Array.from({length: 260}, (_, i) => (
        <circle key={i} cx={random(`px${i}`) * 1080} cy={random(`py${i}`) * 1920} r={1 + random(`pr${i}`) * 2} fill="#B9AD93" opacity={0.28} />
      ))}
    </>
  ),

  Headline: ({text, box, age}) => (
    <div style={{position: 'absolute', left: box.x, top: box.y, width: box.w, height: box.h, display: 'flex', alignItems: 'flex-end', justifyContent: 'center', textAlign: 'center', fontFamily: FONT, lineHeight: 1.02, color: C.ink}}>
      <FitText text={text} font={font} width={box.w} height={box.h} max={124} style={{clipPath: wipe(age, 1.2)}}>{text}</FitText>
    </div>
  ),

  Title: ({text, box, age}) => (
    <div style={{position: 'absolute', left: box.x, top: box.y, width: box.w, textAlign: 'center', fontFamily: FONT, lineHeight: 1.04, color: C.ink}}>
      <FitText text={text} font={font} width={box.w} height={box.h} max={76} style={{clipPath: wipe(age, 0.9)}}>{text}</FitText>
    </div>
  ),

  Note: ({text, box, age}) => (
    <div style={{position: 'absolute', left: box.x, top: box.y, width: box.w, minHeight: 110, display: 'flex', alignItems: 'center', justifyContent: 'center', textAlign: 'center', fontFamily: FONT, lineHeight: 1.3, color: C.ink}}>
      <FitText text={text} font={font} width={box.w} height={box.h} max={56} style={{clipPath: wipe(age, 0.6)}}>
        <span style={{background: `linear-gradient(transparent 45%, ${C.yellow} 45%, ${C.yellow} 90%, transparent 90%)`, boxDecorationBreak: 'clone', WebkitBoxDecorationBreak: 'clone', padding: '0 14px'}}>{text}</span>
      </FitText>
    </div>
  ),

  Node: ({node, box, age, state, stateAge, pulse}) => {
    if (age <= 0) return null;
    const {w, h} = box;
    const p = hand(clamp01(age / 0.8));
    const write = hand(clamp01((age - 0.45) / 0.5));
    const icon = h * 0.6;
    // Low nodes have no room for the badge above their label.
    const badgeY = Math.min(0, h - 130) - 4;
    const wobble = state === 'overloaded' ? Math.sin(stateAge * 26) * 2.2 : 0;
    const scale = 1 + pulse * 0.05;
    const bad = state === 'overloaded';
    const crossed = state === 'expired' || state === 'down';
    const mark = hand(clamp01(stateAge / 0.45));
    const clip = `wb-${node.id}`;
    return (
      <g transform={`translate(${box.x + w / 2} ${box.y + h / 2}) rotate(${wobble}) scale(${scale}) translate(${-w / 2} ${-h / 2})`}>
        <path d={`M0 0H${w}V${h}H0Z`} fill={C.paper} opacity={p} />
        <g opacity={crossed ? 1 - 0.55 * mark : 1}>
          <Sketch d={`M8 4 L${w - 6} 0 L${w} ${h - 6} L0 ${h}Z`} seed={`${node.id}-box`} stroke={bad ? C.red : C.ink} strokeWidth={6} fill={bad ? '#F6B3A8' : FILL[node.kind]} progress={p} />
          <g transform={`translate(34 ${(h - icon) / 2}) scale(${icon / 100})`}>
            <path d="M-6 -4H106V104H-6Z" fill={C.paper} opacity={0.75 * write} />
            <Sketch d={ICONS[node.kind]} seed={`${node.id}-icon`} strokeWidth={5} roughness={1.1} progress={write} />
          </g>
          <clipPath id={clip}>
            <rect x={150} width={(w - 150) * write} height={h} />
          </clipPath>
          <text clipPath={`url(#${clip})`} x={(w + 130) / 2} y={h / 2 + 22} textAnchor="middle" fill={C.ink} stroke={C.paper} strokeWidth={14} strokeLinejoin="round" paintOrder="stroke" fontFamily={FONT} fontSize={68}>{node.label}</text>
        </g>
        {crossed ? (
          <>
            <Sketch d={`M40 ${h - 14} L${w - 40} 14 M40 14 L${w - 40} ${h - 14}`} seed={`${node.id}-x`} stroke={C.red} strokeWidth={9} roughness={2.4} progress={mark} />
            <g transform={`translate(${w - 96} ${badgeY}) rotate(-7) scale(${settle(clamp01((stateAge - 0.4) / 0.35))})`}>
              <rect x={-96} y={-34} width={192} height={64} rx={10} fill={C.paper} stroke={C.red} strokeWidth={5} />
              <text textAnchor="middle" y={14} fill={C.red} fontFamily={FONT} fontSize={46}>{state === 'down' ? 'down!' : 'expired!'}</text>
            </g>
          </>
        ) : null}
        {bad ? (
          <>
            {/* Stress marks around the node. */}
            <Sketch d={`M-22 20 L-58 2 M-26 ${h / 2} L-66 ${h / 2} M-22 ${h - 20} L-58 ${h - 2} M${w + 22} 20 L${w + 58} 2 M${w + 26} ${h / 2} L${w + 66} ${h / 2} M${w + 22} ${h - 20} L${w + 58} ${h - 2}`} seed={`${node.id}-stress`} stroke={C.red} strokeWidth={8} progress={mark} />
            <g transform={`translate(${w - 100} ${badgeY}) rotate(6) scale(${settle(clamp01((stateAge - 0.3) / 0.35))})`}>
              <rect x={-106} y={-34} width={212} height={64} rx={10} fill={C.red} />
              <text textAnchor="middle" y={14} fill={C.paper} fontFamily={FONT} fontSize={46}>overload!</text>
            </g>
          </>
        ) : null}
      </g>
    );
  },

  Icon: ({id, kind, box, age, expiredAge, pulse}) => {
    if (age <= 0) return null;
    const {w, h} = box;
    const p = hand(clamp01(age / 0.7));
    const mark = hand(clamp01(expiredAge / 0.45));
    return (
      <g transform={`translate(${box.x + w / 2} ${box.y + h / 2}) scale(${1 + pulse * 0.05}) translate(${-w / 2} ${-h / 2})`}>
        <path d={`M0 0H${w}V${h}H0Z`} fill={C.paper} opacity={p} />
        <g opacity={1 - 0.55 * mark}>
          <Sketch d={`M8 4 L${w - 6} 0 L${w} ${h - 6} L0 ${h}Z`} seed={`${id}-box`} strokeWidth={7} fill={FILL[kind]} progress={p} />
          <g transform={`translate(${w * 0.18} ${h * 0.18}) scale(${(w * 0.64) / 100})`}>
            <path d="M-6 -4H106V104H-6Z" fill={C.paper} opacity={0.75 * p} />
            <Sketch d={ICONS[kind]} seed={`${id}-icon`} strokeWidth={5} roughness={1.1} progress={hand(clamp01((age - 0.3) / 0.5))} />
          </g>
        </g>
        {expiredAge >= 0 ? (
          <>
            <Sketch d={`M24 ${h - 22} L${w - 24} 22 M24 22 L${w - 24} ${h - 22}`} seed={`${id}-x`} stroke={C.red} strokeWidth={10} roughness={2.4} progress={mark} />
            <g transform={`translate(${w - 50} 0) rotate(-7) scale(${settle(clamp01((expiredAge - 0.4) / 0.35))})`}>
              <rect x={-96} y={-34} width={192} height={64} rx={10} fill={C.paper} stroke={C.red} strokeWidth={5} />
              <text textAnchor="middle" y={14} fill={C.red} fontFamily={FONT} fontSize={46}>expired!</text>
            </g>
          </>
        ) : null}
      </g>
    );
  },

  Edge: ({id, x, y1, y2, age}) => {
    const top = y1 + 16;
    const tip = y2 - 16;
    return (
      <>
        <Sketch d={`M${x} ${top} Q${x + 14} ${(top + tip) / 2} ${x} ${tip}`} seed={`${id}-line`} progress={hand(clamp01(age / 0.4))} />
        <Sketch d={`M${x - 20} ${tip - 24} L${x} ${tip} L${x + 20} ${tip - 24}`} seed={`${id}-head`} progress={hand(clamp01((age - 0.35) / 0.2))} />
      </>
    );
  },

  Packet: ({id, x, y, kind}) => {
    const color = {send: C.blue, reply: C.green, flood: C.red, wait: C.gray, done: C.green}[kind];
    const tilt = (random(`${id}-tilt`) - 0.5) * 30;
    // A small envelope: each packet is one request or response.
    return (
      <g transform={`translate(${x} ${y}) rotate(${tilt})`}>
        <path d="M-27 -19H27V19H-27Z" fill="#FFFFFF" />
        <Sketch d="M-27 -19H27V19H-27Z M-27 -19 L0 4 L27 -19" seed={id} stroke={color} strokeWidth={5} roughness={1.1} />
      </g>
    );
  },

  Panel: ({id, label, box, age, highlightAge}) => {
    if (age <= 0) return null;
    const {w, h} = box;
    const outline = `M6 0 L${w} 5 L${w - 5} ${h} L0 ${h - 4}Z`;
    const clip = `wb-panel-${id}`;
    return (
      <g transform={`translate(${box.x} ${box.y})`}>
        <Sketch d={outline} seed={`${id}-panel`} strokeWidth={4} progress={hand(clamp01(age / 0.8))} />
        <Sketch d={outline} seed={`${id}-highlight`} stroke={C.green} strokeWidth={9} progress={hand(clamp01(highlightAge / 0.8))} />
        <clipPath id={clip}>
          <rect width={w * hand(clamp01((age - 0.3) / 0.5))} height={90} />
        </clipPath>
        <text clipPath={`url(#${clip})`} x={32} y={64} fill={C.ink} fontFamily={FONT} fontSize={54}>{label}</text>
      </g>
    );
  },

  Tile: ({id, tile, box, age, state, stateAge, pulse = 0}) => {
    if (age <= 0) return null;
    const {w, h} = box;
    const p = hand(clamp01(age / 0.8));
    const write = hand(clamp01((age - 0.35) / 0.5));
    const mark = hand(clamp01(stateAge / 0.45));
    const hot = state === 'stuck' || state === 'overloaded';
    const off = state === 'aborted' || state === 'expired' || state === 'down';
    const color = {ready: C.gray, free: C.gray, locked: C.green, waiting: C.orange, stuck: C.red, aborted: C.red, done: C.green, online: C.gray, expired: C.red, overloaded: C.red, down: C.red}[state];
    const status = {ready: 'ready', free: 'free', locked: 'locked', waiting: 'waiting...', stuck: 'deadlock!', aborted: 'aborted', done: 'done!', online: 'online', expired: 'expired!', overloaded: 'overload!', down: 'down'}[state];
    const wobble = hot ? Math.sin(stateAge * 22) * 1.6 : 0;
    return (
      <g transform={`translate(${box.x + w / 2} ${box.y + h / 2}) rotate(${wobble}) scale(${1 + pulse * 0.05}) translate(${-w / 2} ${-h / 2})`}>
        <path d={`M0 0H${w}V${h}H0Z`} fill={C.paper} opacity={p} />
        <g opacity={off ? 1 - 0.55 * mark : 1}>
          <Sketch d={`M6 4 L${w - 5} 0 L${w} ${h - 5} L0 ${h}Z`} seed={`${id}-box`} stroke={hot ? C.red : C.ink} strokeWidth={6} fill={hot ? '#F6B3A8' : FILL[tile.kind]} progress={p} />
          <g transform={`translate(${w / 2 - 45} 18) scale(0.9)`}>
            <path d="M-6 -4H106V104H-6Z" fill={C.paper} opacity={0.75 * write} />
            <Sketch d={ICONS[tile.kind]} seed={`${id}-icon`} strokeWidth={5} roughness={1.1} progress={write} />
          </g>
          <text x={w / 2} y={160} textAnchor="middle" opacity={write} fill={C.ink} stroke={C.paper} strokeWidth={12} strokeLinejoin="round" paintOrder="stroke" fontFamily={FONT} fontSize={Math.min(48, w * 0.172)}>{tile.label}</text>
        </g>
        {off ? <Sketch d={`M30 ${h - 70} L${w - 30} 16 M30 16 L${w - 30} ${h - 70}`} seed={`${id}-x`} stroke={C.red} strokeWidth={9} roughness={2.4} progress={mark} /> : null}
        <g opacity={write} transform={`translate(${w / 2} 202) scale(${stateAge < 0.35 && age > 1 ? settle(clamp01(stateAge / 0.35)) : 1})`}>
          <rect x={-94} y={-25} width={188} height={50} rx={10} fill={C.paper} stroke={color} strokeWidth={4} />
          <text textAnchor="middle" y={13} fill={color} fontFamily={FONT} fontSize={40}>{status}</text>
        </g>
      </g>
    );
  },

  Link: ({id, from, to, kind, age, stuckAge}) => {
    const {length, transform} = alongLink({from, to});
    const stuck = stuckAge >= 0;
    const color = stuck ? C.red : {hold: C.green, wait: C.orange, route: C.ink, cut: C.gray}[kind];
    const strokeWidth = stuck ? 9 : kind === 'route' || kind === 'cut' ? 5 : 7;
    const dashed = kind === 'wait' || kind === 'cut';
    const p = hand(clamp01(age / 0.5));
    const dashes = Math.max(1, Math.round(length / 42));
    const step = length / dashes;
    return (
      <g transform={transform}>
        {!dashed ? (
          <Sketch d={`M0 0 Q${length / 2} 10 ${length} 0`} seed={`${id}-line`} stroke={color} strokeWidth={strokeWidth} progress={p} />
        ) : (
          Array.from({length: dashes}, (_, i) => (
            <Sketch key={i} d={`M${i * step} 0 L${(i + 0.6) * step} 0`} seed={`${id}-${i}`} stroke={color} strokeWidth={strokeWidth} roughness={1.1} progress={clamp01(p * dashes - i)} />
          ))
        )}
        {kind === 'cut' ? null : kind === 'hold'
          ? <circle cx={length} r={13 * settle(clamp01((age - 0.4) / 0.25))} fill={color} />
          : <Sketch d={`M${length - 26} -20 L${length} 0 L${length - 26} 20`} seed={`${id}-head`} stroke={color} strokeWidth={strokeWidth} progress={hand(clamp01((age - 0.4) / 0.2))} />}
      </g>
    );
  },
};
