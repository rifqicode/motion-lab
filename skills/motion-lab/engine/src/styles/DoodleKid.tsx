import {Easing, random} from 'remotion';
import {clamp01, type CharacterProps} from './types.ts';

const INK = '#17181C';
const SKIN = '#FFFFFF';
const LINE = 9;
const settle = Easing.out(Easing.back(1.4));

type Part = {d: string; w: number};

/** Thick strokes outlined as one shape: all ink first, then all fill, so the parts merge without inner lines. */
const Limb = ({parts}: {parts: Part[]}) => (
  <g fill="none" strokeLinecap="round" strokeLinejoin="round">
    {parts.map((p, i) => <path key={i} d={p.d} stroke={INK} strokeWidth={p.w + LINE * 2} />)}
    {parts.map((p, i) => <path key={i} d={p.d} stroke={SKIN} strokeWidth={p.w} />)}
  </g>
);

const HAIR = 'M-150 10 C-180 -30 -178 -90 -148 -112 C-150 -150 -105 -178 -78 -168 C-60 -200 0 -205 18 -182 C60 -205 110 -180 112 -152 C155 -145 180 -90 168 -60 C185 -30 172 5 150 14 C146 -10 138 -28 126 -44 C118 -30 108 -24 94 -20 C92 -36 86 -48 76 -58 C62 -36 34 -22 6 -18 C10 -32 8 -44 2 -54 C-18 -30 -52 -18 -84 -18 C-80 -30 -82 -40 -88 -48 C-110 -36 -136 -18 -150 10Z M-10 -178 C-20 -215 20 -228 48 -216 C28 -206 26 -190 42 -174Z';

/** Hides the inner end of the sleeve, so it reads as part of the shirt. */
const Shoulder = () => <path d="M76 200 L110 204" stroke={SKIN} strokeWidth={76} />;

const Arm = ({pose, age}: {pose: CharacterProps['pose']; age: number}) => {
  if (pose === 'talk') return null;
  if (pose === 'think') {
    return (
      <>
        <Limb parts={[{d: 'M125 215 L198 372', w: 42}]} />
        <Limb parts={[{d: 'M116 206 L152 284', w: 72}]} />
        <Shoulder />
        <Limb parts={[{d: 'M198 372 L88 200', w: 42}, {d: 'M78 178 L70 168', w: 54}, {d: 'M62 160 L42 122', w: 20}]} />
        <path d="M62 186 Q74 194 88 188 M60 170 Q70 178 84 172" fill="none" stroke={INK} strokeWidth={6} strokeLinecap="round" />
      </>
    );
  }
  const lift = 1 - settle(clamp01((age - 0.2) / 0.4));
  return (
    <g transform={`translate(0 ${lift * 60})`}>
      <Limb parts={[{d: 'M222 330 L272 226', w: 42}, {d: 'M268 196 L292 196', w: 62}, {d: 'M264 172 L262 116', w: 26}]} />
      <path d="M296 180 H318 M296 198 H320 M296 216 H314" fill="none" stroke={INK} strokeWidth={6} strokeLinecap="round" />
      <Limb parts={[{d: 'M118 210 L222 332', w: 42}]} />
      <Limb parts={[{d: 'M112 204 L166 262', w: 72}]} />
      <Shoulder />
    </g>
  );
};

/** Rises to 1 between two moments, with a short ease on both sides. */
const during = (t: number, from: number, to: number, fade = 0.12) => {
  const v = clamp01(Math.min((t - from) / fade, (to - t) / fade));
  return v * v * (3 - 2 * v);
};

const BLINK_EVERY_SEC = 2.4;
const blinkAt = (t: number) => clamp01(Math.min(t / 0.07, (0.26 - t) / 0.1));

/** 1 when the eyes are closed. Blinks come at uneven moments, sometimes twice, and with every new text. */
const eyesClosed = (id: string, age: number, textAge: number) => {
  const slot = Math.floor(age / BLINK_EVERY_SEC);
  const t = age - slot * BLINK_EVERY_SEC - 0.3 - random(`${id}-blink-${slot}`) * 1.3;
  const twice = random(`${id}-twice-${slot}`) > 0.65;
  return Math.max(blinkAt(t), twice ? blinkAt(t - 0.32) : 0, blinkAt(textAge + 0.07));
};

const SYLLABLES_PER_SEC = 7;

/** Moves between random mouth shapes, one per syllable. */
const mouthShape = (id: string, age: number) => {
  const at = age * SYLLABLES_PER_SEC;
  const n = Math.floor(at);
  const t = (1 - Math.cos((at - n) * Math.PI)) / 2;
  const mix = (key: string) => random(`${id}-${key}-${n}`) * (1 - t) + random(`${id}-${key}-${n + 1}`) * t;
  return {open: mix('open'), wide: mix('wide')};
};

const Face = ({id, pose, age, talk, textAge}: Pick<CharacterProps, 'id' | 'pose' | 'age' | 'talk' | 'textAge'>) => {
  const closed = eyesClosed(id, age, textAge);
  // Each new text: brows up and a glance at the picture above, then back to the viewer.
  const react = during(textAge, 0.05, 0.85);
  const glance = during(textAge, 0.2, 1.1);
  const drift = Math.sin(age * 0.9) * 2;
  const look = {x: drift + (pose === 'think' ? 6 : 0), y: -9 * glance - (pose === 'think' ? 3 : 0)};
  const eye = {rx: 13 + 2 * react, ry: 19 + 3 * react};
  const laughing = pose === 'thumbs-up' && talk === 0;

  const {open, wide} = mouthShape(id, age);
  const mouth = {x: pose === 'think' ? -10 : 0, w: (pose === 'think' ? 17 : 24) + 12 * wide, h: 3 + 40 * open * talk};
  // The upper lip bends down in a smile and up when worried.
  const lip = pose === 'think' ? -9 : 9;
  const mouthPath = `M${mouth.x - mouth.w} 80 Q${mouth.x} ${80 + lip} ${mouth.x + mouth.w} 80 Q${mouth.x} ${80 + lip + mouth.h * 2} ${mouth.x - mouth.w} 80Z`;
  return (
    <g fill="none" stroke={INK} strokeWidth={7} strokeLinecap="round" strokeLinejoin="round">
      {[-1, 1].map((side) => {
        const x = side * 56 + look.x;
        const y = 38 + look.y;
        // Worried brows have their inner ends up, one a little higher than the other.
        const inner = pose === 'think' ? -7 : 1;
        const browY = 4 - 7 * react - (pose === 'think' && side === 1 ? 4 : 0) - 2 * talk * open;
        return (
          <g key={side}>
            <path d={`M${side * 76} ${browY + (pose === 'think' ? 5 : 2)} Q${side * 58} ${browY - 7} ${side * 38} ${browY + inner}`} />
            {laughing ? <path d={`M${x - 17} ${y + 7} Q${x} ${y - 19} ${x + 17} ${y + 7}`} strokeWidth={8} />
              : closed > 0.8 ? <path d={`M${x - 15} ${y + 2} Q${x} ${y + 11} ${x + 15} ${y + 2}`} />
              : (
                <>
                  <ellipse cx={x} cy={y} rx={eye.rx} ry={eye.ry * (1 - closed)} fill={INK} stroke="none" />
                  {closed < 0.3 ? <circle cx={x + 4} cy={y - 7} r={4.5} fill={SKIN} stroke="none" /> : null}
                </>
              )}
          </g>
        );
      })}
      <path d="M-5 56 Q2 64 8 56" strokeWidth={6} />
      {talk > 0 ? <path d={mouthPath} fill="#F49A8F" />
        : pose === 'think' ? <path d="M-26 90 Q-10 78 6 88" /> : <path d="M-34 78 Q0 114 34 78" />}
    </g>
  );
};

/** Origin is the center of the head; the head is about 300 wide. */
export const DoodleKid = ({id, pose, x, y, scale, floorY, age, talk, textAge}: CharacterProps) => {
  if (age <= 0) return null;
  const rise = 1 - settle(clamp01(age / 0.55));
  // Nods along while speaking, and lifts the head with each new text.
  const bob = Math.sin(age * 2.2) * 3 + Math.sin(age * 6.5) * 3 * talk - 7 * during(textAge, 0.05, 0.6, 0.2);
  const tilt = (pose === 'think' ? 5 : -2) + Math.sin(age * 1.4) * 1.5 + Math.sin(age * 3.1) * 2 * talk;
  return (
    <>
      <clipPath id={`${id}-floor`}><rect width={1080} height={floorY} /></clipPath>
      <g clipPath={`url(#${id}-floor)`}>
        <g transform={`translate(${x} ${y + rise * 420 * scale}) scale(${scale})`} stroke={INK} strokeWidth={LINE} strokeLinecap="round" strokeLinejoin="round">
          {/* Arms that hang down are behind the body; the other poses draw their right arm in front. */}
          {(pose === 'talk' ? [1, -1] : [1]).map((side) => (
            <g key={side} transform={`scale(${side} 1)`}>
              <Limb parts={[{d: 'M-118 210 L-182 340 L-158 480', w: 42}]} />
              <Limb parts={[{d: 'M-114 204 L-156 286', w: 72}]} />
            </g>
          ))}
          <path d="M-58 128 C-100 140 -136 160 -145 205 L-138 760 H138 L145 205 C136 160 100 140 58 128Z" fill={SKIN} />
          <path d="M-62 136 Q0 208 62 136" fill="none" />
          <path d="M-88 250 l14 -24 l14 24Z M36 296 l14 -24 l14 24Z M-30 350 l14 -24 l14 24Z M70 400 l14 -24 l14 24Z M-6 238 a9 9 0 1 0 .1 0Z M-84 346 a9 9 0 1 0 .1 0Z M34 330 a9 9 0 1 0 .1 0Z M-70 460 a9 9 0 1 0 .1 0Z" fill="none" strokeWidth={5} />
          <g transform={`translate(0 ${bob}) rotate(${tilt} 0 130)`}>
            {[-152, 152].map((ear) => <ellipse key={ear} cx={ear} cy={32} rx={27} ry={33} fill={SKIN} />)}
            <ellipse rx={150} ry={138} fill={SKIN} />
            <path d={HAIR} fill={INK} />
            <Face id={id} pose={pose} age={age} talk={talk} textAge={textAge} />
          </g>
          <Arm pose={pose} age={age} />
          <path d="M-196 -118 L-226 -136 M-172 -158 L-194 -188 M-132 -186 L-142 -220" fill="none" strokeWidth={8} opacity={clamp01((age - 0.5) / 0.1)} />
        </g>
      </g>
      <path d={`M${x - 226 * scale} ${floorY}H${x + 298 * scale}`} stroke={INK} strokeWidth={Math.max(6, LINE * scale)} strokeLinecap="round" />
    </>
  );
};
