import {Easing} from 'remotion';
import {DoodleKid} from './DoodleKid.tsx';
import {FitText} from './FitText.tsx';
import {loadFont} from './fonts.ts';
import {alongLink, clamp01, ICONS, type Style} from './types.ts';

const FONT = 'Patrick Hand';
export const font = loadFont(FONT, 'PatrickHand-Regular.ttf');

export const C = {paper: '#FAF8F2', ink: '#17181C', mint: '#BDF3CC', green: '#1E9E63', blue: '#3B7DDD', red: '#E2493B', orange: '#D07A0C', gray: '#8D9097'};
export const TINT = {client: '#CFE2FC', service: '#DDD8FA', cache: '#FFE9A8', database: '#C9F0D6', lock: '#FFDDBB', queue: '#FAD3E2'} as const;
const ease = Easing.inOut(Easing.sin);
const pop = Easing.out(Easing.back(1.6));
const wipe = (age: number, sec: number) => `inset(-10% ${100 - ease(clamp01(age / sec)) * 105}% -30% -5%)`;
// Patrick Hand has a single weight; a thin outline gives the marker look.
const bold = (px: number) => ({WebkitTextStroke: `${px}px ${C.ink}`});
const drawn = (progress: number) => (progress < 1 ? {pathLength: 1, strokeDasharray: '1 1', strokeDashoffset: 1 - progress} : {});

export const doodle: Style = {
  staggerSec: 0.3,
  travel: ease,
  Character: DoodleKid,

  Background: () => (
    <>
      <rect width={1080} height={1920} fill={C.paper} />
      <path d="M0 0H330C300 90 190 70 150 150C110 220 40 200 0 230Z" fill={C.mint} opacity={0.45} />
      <path d="M1080 1500C1000 1530 1010 1640 930 1690C850 1740 860 1850 800 1920H1080Z" fill={C.mint} opacity={0.45} />
      <path d="M960 130v44M938 152h44M70 860v32M54 876h32" stroke={C.ink} strokeWidth={6} strokeLinecap="round" />
    </>
  ),

  Headline: ({text, box, age}) => (
    <div style={{position: 'absolute', left: box.x, top: box.y, width: box.w, height: box.h, display: 'flex', flexDirection: 'column', justifyContent: 'flex-end', fontFamily: FONT, lineHeight: 1.04, color: C.ink}}>
      <FitText text={text} font={font} width={box.w} height={box.h - 48} max={116} style={{...bold(2.5), clipPath: wipe(age, 0.9)}}>{text}</FitText>
      <svg width={330} height={34} style={{flexShrink: 0, marginTop: 14}}>
        <path d="M6 20C70 8 120 24 180 14S280 12 322 16" fill="none" stroke={C.green} strokeWidth={8} strokeLinecap="round" opacity={age > 0.7 ? 1 : 0} {...drawn(ease(clamp01((age - 0.7) / 0.4)))} />
      </svg>
    </div>
  ),

  Title: ({text, box, age}) => (
    <div style={{position: 'absolute', left: box.x, top: box.y, width: box.w, fontFamily: FONT, lineHeight: 1.36, color: C.ink}}>
      <FitText text={text} font={font} width={box.w} height={box.h} max={70} style={{...bold(1.6), clipPath: wipe(age, 0.7)}}>
        <span style={{background: C.mint, borderRadius: 30, padding: '4px 26px', boxDecorationBreak: 'clone', WebkitBoxDecorationBreak: 'clone'}}>{text}</span>
      </FitText>
    </div>
  ),

  Note: ({text, box, age}) => (
    <div style={{position: 'absolute', left: box.x, top: box.y, width: box.w, height: box.h, display: 'flex', alignItems: 'center', fontFamily: FONT, lineHeight: 1.12, color: C.ink}}>
      <FitText text={text} font={font} width={box.w} height={box.h} max={58} style={{...bold(0.6), clipPath: wipe(age, 0.5)}}>{text}</FitText>
    </div>
  ),

  Node: ({node, box, age, state, stateAge, pulse}) => {
    if (age <= 0) return null;
    const {w, h} = box;
    const bad = state === 'overloaded';
    const off = state === 'expired' || state === 'down';
    const wobble = bad ? Math.sin(stateAge * 22) * 1.2 * clamp01(1.5 - stateAge) : 0;
    const icon = h * 0.36;
    // Low nodes have no room for the badge above their label.
    const badgeY = Math.min(0, h - 130);
    return (
      <g transform={`translate(${box.x + w / 2} ${box.y + h / 2}) rotate(${wobble}) scale(${pop(clamp01(age / 0.45)) * (1 + pulse * 0.04)}) translate(${-w / 2} ${-h / 2})`}>
        <rect width={w} height={h} rx={34} fill={bad ? '#FDE3DF' : '#FFFFFF'} stroke={bad ? C.red : off ? C.gray : C.ink} strokeWidth={6} strokeDasharray={off ? '16 14' : undefined} />
        <g opacity={off ? 0.45 : 1}>
          <circle cx={88} cy={h / 2} r={h * 0.36} fill={TINT[node.kind]} />
          <path d={ICONS[node.kind]} transform={`translate(${88 - icon * 0.68} ${h / 2 - icon * 0.68}) scale(${(icon * 1.36) / 100})`} fill="none" stroke={C.ink} strokeWidth={8} strokeLinejoin="round" strokeLinecap="round" />
          <text x={170} y={h / 2 + 20} fill={C.ink} stroke={C.ink} strokeWidth={1.4} fontFamily={FONT} fontSize={62}>{node.label}</text>
        </g>
        {state === 'ok' ? null : (
          <g transform={`translate(${w - 120} ${badgeY}) scale(${pop(clamp01(stateAge / 0.35))})`}>
            <rect x={-100} y={-30} width={200} height={60} rx={30} fill={bad ? C.red : state === 'down' ? '#E4E4E4' : '#FFE2B3'} stroke={bad ? C.red : C.ink} strokeWidth={5} />
            <text textAnchor="middle" y={14} fill={bad ? '#FFFFFF' : C.ink} fontFamily={FONT} fontSize={44}>{bad ? 'overload!' : state === 'down' ? 'down' : 'expired!'}</text>
          </g>
        )}
      </g>
    );
  },

  Edge: ({x, y1, y2, age}) => {
    if (age <= 0) return null;
    const tip = y2 - 16;
    return (
      <g stroke={C.ink} strokeWidth={8} strokeLinecap="round" strokeLinejoin="round" fill="none">
        <path d={`M${x} ${y1 + 16}V${tip}`} {...drawn(ease(clamp01(age / 0.4)))} />
        {age > 0.35 ? <path d={`M${x - 18} ${tip - 22}L${x} ${tip}L${x + 18} ${tip - 22}`} /> : null}
      </g>
    );
  },

  Panel: ({label, box, age, highlightAge}) => {
    if (age <= 0) return null;
    const {w, h} = box;
    const on = ease(clamp01(highlightAge / 0.4));
    return (
      <g transform={`translate(${box.x + w / 2} ${box.y + h / 2}) scale(${pop(clamp01(age / 0.45))}) translate(${-w / 2} ${-h / 2})`}>
        <rect width={w} height={h} rx={36} fill="#FFFFFF" stroke={C.ink} strokeWidth={5} />
        <rect width={w} height={h} rx={36} fill={C.mint} fillOpacity={0.35} stroke={C.green} strokeWidth={9} opacity={on} />
        <text x={36} y={64} fill={C.ink} stroke={C.ink} strokeWidth={1.2} fontFamily={FONT} fontSize={52}>{label}</text>
      </g>
    );
  },

  Icon: ({kind, box, age, expiredAge, pulse}) => {
    if (age <= 0) return null;
    const {w, h} = box;
    const mark = ease(clamp01(expiredAge / 0.4));
    return (
      <g transform={`translate(${box.x + w / 2} ${box.y + h / 2}) scale(${pop(clamp01(age / 0.45)) * (1 + pulse * 0.06)})`}>
        <circle r={w * 0.62} fill={TINT[kind]} />
        <path d={ICONS[kind]} transform={`scale(${w / 125}) translate(-50 -50)`} fill="none" stroke={C.ink} strokeWidth={7} strokeLinejoin="round" strokeLinecap="round" opacity={1 - 0.55 * mark} />
        {expiredAge >= 0 ? (
          <>
            <path d={`M${-w * 0.42} ${-h * 0.42}L${w * 0.42} ${h * 0.42}`} stroke={C.red} strokeWidth={16} strokeLinecap="round" {...drawn(mark)} />
            <g transform={`translate(0 ${h * 0.62}) scale(${pop(clamp01((expiredAge - 0.3) / 0.3))})`}>
              <rect x={-120} y={-40} width={240} height={80} rx={24} fill={C.red} />
              <text textAnchor="middle" y={19} fill="#FFFFFF" fontFamily={FONT} fontSize={62}>expired!</text>
            </g>
          </>
        ) : null}
      </g>
    );
  },

  Packet: ({x, y, kind}) => {
    const color = {send: C.blue, reply: C.green, flood: C.red, wait: C.gray, done: C.green}[kind];
    return (
      <g transform={`translate(${x} ${y})`} fill="#FFFFFF" stroke={color} strokeWidth={6} strokeLinejoin="round" strokeLinecap="round">
        <rect x={-26} y={-18} width={52} height={36} rx={7} />
        <path d="M-22 -13L0 5L22 -13" fill="none" />
      </g>
    );
  },

  Tile: ({tile, box, age, state, stateAge, pulse = 0}) => {
    if (age <= 0) return null;
    const {w, h} = box;
    const hot = state === 'stuck' || state === 'overloaded';
    const off = state === 'aborted' || state === 'expired' || state === 'down';
    const status = {ready: 'ready', free: 'free', locked: 'locked', waiting: 'waiting...', stuck: 'deadlock!', aborted: 'aborted', done: 'done!', online: 'online', expired: 'expired!', overloaded: 'overload!', down: 'down'}[state];
    const [pill, ink] = hot ? [C.red, '#FFFFFF'] : state === 'waiting' || state === 'expired' ? ['#FFE2B3', C.ink] : off ? ['#E4E4E4', C.ink] : state === 'locked' || state === 'done' ? [C.mint, C.ink] : ['#EFEEE9', C.ink];
    const wobble = hot ? Math.sin(stateAge * 22) * 1.6 * clamp01(1.5 - stateAge) : 0;
    const bump = age > 1 && stateAge < 0.35 ? pop(clamp01(stateAge / 0.35)) : 1;
    return (
      <g transform={`translate(${box.x + w / 2} ${box.y + h / 2}) rotate(${wobble}) scale(${pop(clamp01(age / 0.45)) * (1 + pulse * 0.05)}) translate(${-w / 2} ${-h / 2})`}>
        <rect width={w} height={h} rx={30} fill={hot ? '#FDE3DF' : '#FFFFFF'} stroke={hot ? C.red : off ? C.gray : C.ink} strokeWidth={6} strokeDasharray={off ? '16 14' : undefined} />
        <g opacity={off ? 0.4 : 1}>
          <circle cx={w / 2} cy={66} r={50} fill={TINT[tile.kind]} />
          <path d={ICONS[tile.kind]} transform={`translate(${w / 2 - 36} 30) scale(0.72)`} fill="none" stroke={C.ink} strokeWidth={8} strokeLinejoin="round" strokeLinecap="round" />
          <text x={w / 2} y={160} textAnchor="middle" fill={C.ink} stroke={C.ink} strokeWidth={1} fontFamily={FONT} fontSize={Math.min(48, w * 0.172)}>{tile.label}</text>
        </g>
        <g transform={`translate(${w / 2} 201) scale(${bump})`}>
          <rect x={-94} y={-25} width={188} height={50} rx={25} fill={pill} />
          <text textAnchor="middle" y={13} fill={ink} fontFamily={FONT} fontSize={38}>{status}</text>
        </g>
      </g>
    );
  },

  Link: ({from, to, kind, age, stuckAge}) => {
    if (age <= 0) return null;
    const {length, transform} = alongLink({from, to});
    const color = stuckAge >= 0 ? C.red : {hold: C.green, wait: C.orange, route: C.ink, cut: C.gray}[kind];
    const end = length * ease(clamp01(age / 0.4));
    const dash = kind === 'wait' ? {strokeDasharray: '16 18', strokeDashoffset: -age * 40} : kind === 'cut' ? {strokeDasharray: '4 18'} : {};
    return (
      <g transform={transform} stroke={color} strokeWidth={stuckAge >= 0 ? 10 : 8} strokeLinecap="round" strokeLinejoin="round" fill="none">
        <path d={`M0 0H${end}`} {...dash} />
        {age < 0.35 || kind === 'cut' ? null : kind === 'hold'
          ? <circle cx={length} r={14 * pop(clamp01((age - 0.35) / 0.25))} fill={color} stroke="none" />
          : <path d={`M${length - 22} -18L${length} 0L${length - 22} 18`} />}
      </g>
    );
  },
};
