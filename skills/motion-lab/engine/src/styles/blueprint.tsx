import {Easing} from 'remotion';
import {FitText} from './FitText.tsx';
import {loadFont} from './fonts.ts';
import {alongLink, clamp01, ICONS, type Style} from './types.ts';

const FONT = 'JetBrains Mono';
const font = loadFont(FONT, 'JetBrainsMono.ttf', {weight: '100 800'});

const C = {bg: '#071626', panel: '#0C2238', grid: '#12304B', line: '#5CC8FF', text: '#EAF6FF', dim: '#7FA6C2', ok: '#5DF2B0', warn: '#FFC857', bad: '#FF5D5D'};
const snap = Easing.out(Easing.cubic);
const draw = (age: number, sec: number) => snap(clamp01(age / sec));
const typed = (text: string, age: number) => text.slice(0, Math.floor(Math.max(0, age) * 45));

/** The untyped rest keeps its space so words never jump between lines. */
const Typed = ({text, age}: {text: string; age: number}) => {
  const shown = typed(text, age);
  return <>{shown}<span style={{opacity: 0}}>{text.slice(shown.length)}</span></>;
};

export const blueprint: Style = {
  staggerSec: 0.25,
  travel: (t) => t,

  Background: () => (
    <>
      <defs>
        <pattern id="bp-small" width={36} height={36} patternUnits="userSpaceOnUse">
          <path d="M36 0H0V36" fill="none" stroke={C.grid} strokeWidth={1} opacity={0.55} />
        </pattern>
        <pattern id="bp-large" width={180} height={180} patternUnits="userSpaceOnUse">
          <path d="M180 0H0V180" fill="none" stroke={C.grid} strokeWidth={3} />
        </pattern>
        <radialGradient id="bp-light" cy="45%">
          <stop offset="0" stopColor="#14476E" stopOpacity={0.55} />
          <stop offset="1" stopColor={C.bg} stopOpacity={0} />
        </radialGradient>
      </defs>
      <rect width={1080} height={1920} fill={C.bg} />
      <rect width={1080} height={1920} fill="url(#bp-small)" />
      <rect width={1080} height={1920} fill="url(#bp-large)" />
      <rect width={1080} height={1920} fill="url(#bp-light)" />
    </>
  ),

  Headline: ({text, box, age}) => (
    <div style={{position: 'absolute', left: box.x, top: box.y, width: box.w, height: box.h, display: 'flex', flexDirection: 'column', justifyContent: 'flex-end', fontFamily: FONT, fontWeight: 800, lineHeight: 1.14, color: C.text}}>
      <div style={{width: 220 * draw(age, 0.3), height: 12, background: C.line, marginBottom: 28}} />
      <FitText text={text} font={font} width={box.w} height={box.h - 40} max={84}><Typed text={text} age={age * 0.6} /></FitText>
    </div>
  ),

  Title: ({text, box, age}) => (
    <div style={{position: 'absolute', left: box.x, top: box.y, width: box.w, fontFamily: FONT, fontWeight: 800, lineHeight: 1.16, color: C.text}}>
      <div style={{width: 120 * draw(age, 0.3), height: 8, background: C.line, marginBottom: 18}} />
      <FitText text={text} font={font} width={box.w} height={box.h - 26} max={52}><Typed text={text} age={age} /></FitText>
    </div>
  ),

  Note: ({text, box, age}) => (
    <div style={{position: 'absolute', left: box.x, top: box.y, width: box.w, minHeight: 110, boxSizing: 'border-box', padding: '16px 28px', borderLeft: `8px solid ${C.line}`, background: C.panel, clipPath: `inset(0 ${100 - draw(age, 0.25) * 100}% 0 0)`, display: 'flex', alignItems: 'center', fontFamily: FONT, fontWeight: 600, lineHeight: 1.25, color: C.text}}>
      <FitText text={text} font={font} width={box.w - 64} height={box.h - 32} max={38}><Typed text={text} age={age - 0.1} /></FitText>
    </div>
  ),

  Node: ({node, box, index, age, state, stateAge, pulse}) => {
    if (age <= 0) return null;
    const p = draw(age, 0.4);
    const show = clamp01((age - 0.3) / 0.15);
    const color = {ok: C.line, expired: C.warn, overloaded: C.bad, down: C.dim}[state];
    // A hard two-step blink reads as a machine changing state.
    const blink = state !== 'ok' && stateAge < 0.6 && Math.floor(stateAge * 10) % 2 === 1 ? 0.35 : 1;
    const shake = state === 'overloaded' ? Math.round(Math.sin(stateAge * 70)) * 5 : 0;
    const {w, h} = box;
    const status = {ok: 'ONLINE', expired: 'EXPIRED', overloaded: 'OVERLOAD', down: 'DOWN'}[state];
    const load = state === 'overloaded' ? Math.ceil(clamp01(stateAge / 0.7) * 8) : 0;
    const icon = h * 0.52;
    return (
      <g transform={`translate(${box.x + shake} ${box.y})`} opacity={blink}>
        <rect width={w} height={h} fill={C.panel} opacity={p} />
        <rect width={w} height={h} fill={color} opacity={pulse * 0.3 + (state === 'overloaded' ? 0.16 : 0)} />
        <rect width={w} height={h} fill="none" stroke={color} strokeWidth={12} opacity={0.14 * show} />
        {state === 'expired' || state === 'down' ? (
          <rect width={w} height={h} fill="none" stroke={color} strokeWidth={4} strokeDasharray="18 14" />
        ) : (
          <rect width={w} height={h} fill="none" stroke={color} strokeWidth={4} pathLength={1} strokeDasharray={1} strokeDashoffset={1 - p} />
        )}
        <path d={`M-14 20V-14H20 M${w - 20} -14H${w + 14}V20 M${w + 14} ${h - 20}V${h + 14}H${w - 20} M20 ${h + 14}H-14V${h - 20}`} fill="none" stroke={C.dim} strokeWidth={3} opacity={show} />
        <g opacity={show}>
          <path d={ICONS[node.kind]} transform={`translate(34 ${(h - icon) / 2}) scale(${icon / 100})`} fill="none" stroke={color} strokeWidth={5} strokeLinejoin="round" />
          <text x={150} y={h * 0.48} fill={state === 'down' ? C.dim : C.text} fontFamily={FONT} fontWeight={800} fontSize={46}>{node.label}</text>
          <circle cx={159} cy={h * 0.75 - 9} r={8} fill={state === 'ok' ? C.ok : color} />
          <text x={180} y={h * 0.75} fill={state === 'ok' ? C.dim : color} fontFamily={FONT} fontWeight={600} fontSize={26}>{status}</text>
          <text x={w - 24} y={38} textAnchor="end" fill={C.dim} fontFamily={FONT} fontSize={22}>{`0${index + 1}`}</text>
          {Array.from({length: load}, (_, i) => (
            <rect key={i} x={w - 210 + i * 23} y={h * 0.75 - 22} width={16} height={26} fill={C.bad} />
          ))}
        </g>
      </g>
    );
  },

  Icon: ({kind, box, age, expiredAge, pulse}) => {
    if (age <= 0) return null;
    const {w, h} = box;
    const p = draw(age, 0.4);
    const show = clamp01((age - 0.2) / 0.15);
    const expired = expiredAge >= 0;
    const color = expired ? C.warn : C.line;
    const blink = expired && expiredAge < 0.6 && Math.floor(expiredAge * 10) % 2 === 1 ? 0.35 : 1;
    return (
      <g transform={`translate(${box.x} ${box.y})`} opacity={blink}>
        <rect width={w} height={h} fill={C.panel} opacity={p} />
        <rect width={w} height={h} fill={color} opacity={pulse * 0.25} />
        <rect width={w} height={h} fill="none" stroke={color} strokeWidth={16} opacity={0.14 * show} />
        <rect width={w} height={h} fill="none" stroke={color} strokeWidth={5} {...(expired ? {strokeDasharray: '20 15'} : {pathLength: 1, strokeDasharray: 1, strokeDashoffset: 1 - p})} />
        <path d={`M-18 26V-18H26 M${w - 26} -18H${w + 18}V26 M${w + 18} ${h - 26}V${h + 18}H${w - 26} M26 ${h + 18}H-18V${h - 26}`} fill="none" stroke={C.dim} strokeWidth={4} opacity={show} />
        <path d={ICONS[kind]} transform={`translate(${w * 0.22} ${h * (expired ? 0.13 : 0.22)}) scale(${(w * 0.56) / 100})`} fill="none" stroke={color} strokeWidth={5} strokeLinejoin="round" opacity={show} />
        {expired ? <text x={w / 2} y={h - 24} textAnchor="middle" fill={color} fontFamily={FONT} fontWeight={800} fontSize={32}>EXPIRED</text> : null}
      </g>
    );
  },

  Edge: ({x, y1, y2, age}) => {
    if (age <= 0) return null;
    const end = y1 + (y2 - 18 - y1) * draw(age, 0.25);
    return (
      <g stroke={C.line} strokeWidth={4} fill="none">
        <path d={`M${x} ${y1 + 14}V${Math.max(end, y1 + 14)}`} opacity={0.65} />
        {age > 0.25 ? <path d={`M${x - 14} ${y2 - 34}L${x} ${y2 - 18}L${x + 14} ${y2 - 34}`} /> : null}
      </g>
    );
  },

  Packet: ({x, y, kind, angle = 0}) => {
    const color = {send: C.text, reply: C.ok, flood: C.bad, wait: C.dim, done: C.ok}[kind];
    const still = kind === 'wait' || kind === 'done';
    const tail = kind === 'reply' ? 1 : -1;
    return (
      <g transform={`translate(${x} ${y}) rotate(${angle})`} fill={color}>
        {still ? null : <rect x={-4} y={tail > 0 ? 12 : -56} width={8} height={44} opacity={0.35} />}
        <rect x={-24} y={-24} width={48} height={48} rx={8} opacity={0.18} />
        <rect x={-14} y={-14} width={28} height={28} rx={3} />
      </g>
    );
  },

  Panel: ({label, box, age, highlightAge}) => {
    if (age <= 0) return null;
    const p = draw(age, 0.4);
    const on = highlightAge >= 0;
    const color = on ? C.ok : C.dim;
    return (
      <g transform={`translate(${box.x} ${box.y})`}>
        <rect width={box.w} height={box.h} fill={C.bg} opacity={0.6 * p} />
        <rect width={box.w} height={box.h} fill={C.ok} opacity={on ? 0.08 + 0.2 * (1 - draw(highlightAge, 0.5)) : 0} />
        <rect width={box.w} height={box.h} fill="none" stroke={color} strokeWidth={on ? 5 : 3} pathLength={1} strokeDasharray={1} strokeDashoffset={1 - p} />
        <rect x={24} y={28} width={10} height={34} fill={color} opacity={p} />
        <text x={50} y={57} fill={C.text} fontFamily={FONT} fontWeight={800} fontSize={36}>{typed(label, age - 0.2)}</text>
      </g>
    );
  },

  Tile: ({tile, box, age, state, stateAge, pulse = 0}) => {
    if (age <= 0) return null;
    const {w, h} = box;
    const p = draw(age, 0.4);
    const show = clamp01((age - 0.3) / 0.15);
    const color = {ready: C.line, free: C.line, locked: C.ok, waiting: C.warn, stuck: C.bad, aborted: C.dim, done: C.ok, online: C.line, expired: C.warn, overloaded: C.bad, down: C.dim}[state];
    const off = state === 'aborted' || state === 'down';
    const hot = state === 'stuck' || state === 'overloaded';
    const dashed = off || state === 'expired';
    const alarm = dashed || hot;
    const blink = alarm && stateAge < 0.6 && Math.floor(stateAge * 10) % 2 === 1 ? 0.35 : 1;
    const status = state === 'stuck' ? 'DEADLOCK' : state === 'overloaded' ? 'OVERLOAD' : state.toUpperCase();
    return (
      <g transform={`translate(${box.x} ${box.y})`} opacity={blink}>
        <rect width={w} height={h} fill={C.panel} opacity={p} />
        <rect width={w} height={h} fill={color} opacity={pulse * 0.3 + (hot ? 0.16 : 0)} />
        <rect width={w} height={h} fill="none" stroke={color} strokeWidth={12} opacity={0.14 * show} />
        <rect width={w} height={h} fill="none" stroke={color} strokeWidth={4} {...(dashed ? {strokeDasharray: '18 14'} : {pathLength: 1, strokeDasharray: 1, strokeDashoffset: 1 - p})} />
        <g opacity={show}>
          <path d={ICONS[tile.kind]} transform={`translate(${w / 2 - 45} 22) scale(0.9)`} fill="none" stroke={color} strokeWidth={5} strokeLinejoin="round" />
          <text x={w / 2} y={160} textAnchor="middle" fill={off ? C.dim : C.text} fontFamily={FONT} fontWeight={800} fontSize={Math.min(35, (w - 24) / (tile.label.length * 0.6))}>{tile.label}</text>
          <text x={w / 2} y={206} textAnchor="middle" fill={color} fontFamily={FONT} fontWeight={800} fontSize={30}>{status}</text>
        </g>
      </g>
    );
  },

  Link: ({from, to, kind, age, stuckAge}) => {
    if (age < 0) return null;
    const {length, transform} = alongLink({from, to});
    const stuck = stuckAge >= 0;
    const color = stuck ? C.bad : {hold: C.ok, wait: C.warn, route: C.line, cut: C.dim}[kind];
    const end = length * draw(age, 0.35);
    const blink = stuck && stuckAge < 0.6 && Math.floor(stuckAge * 10) % 2 === 1 ? 0.35 : 1;
    return (
      <g transform={transform} stroke={color} fill="none" opacity={blink}>
        <path d={`M0 0H${end}`} strokeWidth={18} opacity={0.14} />
        {/* The dashes keep moving: the request is still pending. */}
        <path d={`M0 0H${end}`} strokeWidth={6} {...(kind === 'wait' ? {strokeDasharray: '20 14', strokeDashoffset: -age * 45} : kind === 'cut' ? {strokeDasharray: '8 16'} : {})} />
        {age < 0.3 || kind === 'cut' ? null : kind === 'hold'
          ? <path d={`M${length - 11} -11H${length + 11}V11H${length - 11}Z`} fill={color} />
          : <path d={`M${length - 22} -18L${length} 0L${length - 22} 18`} strokeWidth={6} />}
      </g>
    );
  },
};
