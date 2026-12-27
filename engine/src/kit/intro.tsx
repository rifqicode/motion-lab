/** The character cover of the channel, the narrated first scene of a video that sets `intro`. */
import {AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import type {FC, ReactNode} from 'react';
import type {Font} from '../styles/types.ts';
import type {Intro, Sentence} from './defineVideo.ts';
import {mouthOpen, type Pause} from './speech.ts';
import mono from './fonts/DejaVuSansMono-Bold.ttf';
import hand from './fonts/PatrickHand-Regular.ttf';
import sans from './fonts/Arimo-Bold.ttf';

export const MONO = 'Intro Mono';
export const HAND = 'Intro Hand';
export const SANS = 'Intro Sans';
export const INTRO_FONTS: Font[] = [
  {family: MONO, src: mono, descriptors: {weight: 'bold'}},
  {family: HAND, src: hand},
  {family: SANS, src: sans, descriptors: {weight: 'bold'}},
];

// The motion is timed in frames at this rate, whatever the rate of the video.
export const BASE_FPS = 30;
export const useBaseFrame = () => (useCurrentFrame() * BASE_FPS) / useVideoConfig().fps;

export const INK = '#2B2140', CREAM = '#F6EFE8', SKIN = '#FFD3AE', HAIR = '#3B2A5C', BLUE = '#5B6CFF';
export const O = {stroke: INK, strokeWidth: 14, strokeLinejoin: 'round', strokeLinecap: 'round'} as const;

type Mood = 'panic' | 'serious' | 'smile' | 'grin';

/** talk is how far the mouth is open while speaking, or 0 when silent. */
const Mouth = ({mood, talk}: {mood: Mood; talk: number}) => {
  if (talk > 0) return <ellipse cx="540" cy="670" rx="55" ry={8 + 54 * talk} fill="#7A2E45" {...O} />;
  if (mood === 'panic') return <path d="M485 675Q512 652 540 675T595 675" fill="none" {...O} />;
  if (mood === 'serious') return <path d="M475 665Q540 685 605 655" fill="none" {...O} />;
  if (mood === 'grin') {
    return (
      <g>
        <path d="M432 628Q540 650 648 628Q635 722 540 724Q445 722 432 628Z" fill="#fff" {...O} />
        <path d="M441 667Q540 690 639 667M492 645V674M540 650V678M588 645V674M495 682V712M540 685V720M585 682V712" fill="none" stroke={INK} strokeWidth="6" />
      </g>
    );
  }
  return <path d="M485 660Q540 698 595 660" fill="none" {...O} />;
};

const Head = ({mood, talk, children}: {mood: Mood; talk: number; children?: ReactNode}) => {
  const f = useBaseFrame();
  const blink = f % 55 > 51 ? 0.12 : 1;
  return (
    <g transform={`rotate(${Math.sin(f / 14) * 2} 540 760)`}>
      <circle cx="292" cy="535" r="58" fill={SKIN} {...O} /><circle cx="788" cy="535" r="58" fill={SKIN} {...O} />
      <path d="M310 390C310 250 770 250 770 390V540C770 680 660 760 540 760S310 680 310 540Z" fill={SKIN} {...O} />
      <path d="M309 550C295 450 296 390 312 340L400 350L385 420Q355 440 352 500L338 555Z" fill="#8A7BA8" {...O} />
      <path d="M771 550C785 450 784 390 768 340L680 350L695 420Q725 440 728 500L742 555Z" fill="#8A7BA8" {...O} />
      <path d="M290 410C260 370 262 330 285 305L240 292C280 270 290 240 325 225L300 180C345 195 370 180 400 165L405 112C440 140 465 140 490 132C515 100 555 85 605 90C585 105 580 118 578 132C625 115 670 130 695 155L750 130C740 165 750 185 770 200C805 215 825 240 825 270L868 285C835 300 830 320 830 340C835 375 815 400 790 410C775 385 755 370 730 362L722 425Q690 395 665 355C640 420 585 460 505 475Q540 440 545 400C500 440 450 455 390 452Q420 425 425 395C385 385 340 390 290 410Z" fill={HAIR} {...O} />
      <path d="M330 285Q360 230 430 205M490 165Q520 148 548 148M680 195Q735 220 765 270M520 255Q475 320 420 345M640 240Q630 310 585 370" fill="none" stroke="#7559A8" strokeWidth="18" strokeLinecap="round" />
      <path d={mood === 'panic' ? 'M375 470L462 450M618 450L705 470' : 'M375 478Q420 455 462 473M618 473Q660 455 705 478'} fill="none" {...O} strokeWidth="12" />
      {[422, 658].map((x) => (
        <g key={x} transform={`translate(${x} 540) scale(1 ${blink})`}><ellipse rx="30" ry="37" fill={INK} /><circle cx="11" cy="-14" r="11" fill="#fff" /></g>
      ))}
      {[370, 710].map((x) => <ellipse key={x} cx={x} cy="612" rx="40" ry="25" fill="#FF9C9C" opacity=".75" />)}
      <path d="M522 590Q540 604 558 590" fill="none" stroke="#E99E7E" strokeWidth="11" strokeLinecap="round" />
      <Mouth mood={mood} talk={talk} />
      {children}
    </g>
  );
};

const Body = ({fill}: {fill: string}) => (
  <g>
    <path d="M180 1100C190 920 250 830 390 790L690 790C830 830 890 920 900 1100Z" fill={fill} {...O} />
    <path d="M470 700V810Q540 860 610 810V700Z" fill={SKIN} {...O} />
  </g>
);

// x, y, delay in frames, rotation
const BUGS = [[330, 180, 8, -30], [730, 170, 14, 35], [850, 520, 20, 70], [215, 610, 25, -60], [280, 900, 30, 20], [800, 880, 34, -20], [560, 120, 40, 10], [150, 380, 44, -80], [930, 720, 48, 40], [905, 330, 52, -35]];

const Bug = ({x, y, delay, rot, leaveAt}: {x: number; y: number; delay: number; rot: number; leaveAt?: number}) => {
  const f = useBaseFrame();
  const p = leaveAt === undefined
    ? spring({frame: f - delay, fps: BASE_FPS, config: {damping: 14}})
    : 1 - spring({frame: f - leaveAt, fps: BASE_FPS, config: {damping: 200}});
  const wig = Math.sin((f + delay) * 0.7) * 9;
  return (
    <g transform={`translate(${interpolate(p, [0, 1], [x < 540 ? -400 : 1480, x])} ${y + wig / 2}) rotate(${rot + wig})`}>
      <path d="M-35-20L-70-40M-38 5L-75 8M-35 28L-65 55M35-20L70-40M38 5L75 8M35 28L65 55M-12-55L-28-80M12-55L28-80" fill="none" stroke={INK} strokeWidth="9" strokeLinecap="round" />
      <ellipse rx="40" ry="50" fill="#FF7B8A" stroke={INK} strokeWidth="10" />
      <circle cy="-42" r="24" fill={INK} /><path d="M0-18V48" stroke={INK} strokeWidth="8" />
    </g>
  );
};

/** done is the outro: the same character after the story. still is the thumbnail. */
type ArtProps = Intro & {talk: number; done?: boolean; still?: boolean};

const BugArt = ({bugs = BUGS.length, talk, done}: ArtProps) => (
  <g>
    <Body fill={BLUE} /><Head mood={done ? 'smile' : 'panic'} talk={talk} />
    {BUGS.slice(0, bugs).map(([x, y, delay, rot], i) => <Bug key={delay} x={x} y={y} delay={delay} rot={rot} leaveAt={done ? 18 + i * 8 : undefined} />)}
  </g>
);

const BreakingArt = ({title, ticker = title, talk, done, still}: ArtProps) => {
  const f = useBaseFrame();
  const running = done ? 'SEKIAN • KOMEN DI BAWAH' : `BREAKING • ${ticker.replace(/\s+/g, ' ')} •`;
  // Loops once the text has left the screen; a monospace letter is about 0.6 of the size wide.
  const x = 1080 - ((f * 11) % (1080 + running.length * 26));
  return (
    <g>
      <Body fill="#3A3F66" />
      <path d="M440 800L540 1000L640 800Z" fill="#fff" {...O} />
      <path d="M515 825H565L585 950L540 1000L495 950Z" fill="#F2B824" {...O} />
      <Head mood="serious" talk={talk} />
      <rect x="60" y="1070" width="960" height="70" rx="16" fill="#C9986B" {...O} />
      <path d="M250 1070V950" fill="none" {...O} /><rect x="205" y="860" width="90" height="120" rx="45" fill={INK} />
      <g transform="translate(-60 1215) scale(1.111 1)" data-decorative="">
        <rect width="1080" height="80" fill={INK} />
        <clipPath id="ticker-bar"><rect width="1080" height="80" /></clipPath>
        <g clipPath="url(#ticker-bar)">
          <text x={done ? 540 : still ? 200 : x} textAnchor={done ? 'middle' : 'start'} y="54" fontSize="42" fontWeight="bold" fill="#F2B824" fontFamily={MONO}>{running}</text>
        </g>
      </g>
    </g>
  );
};

const ExplainArt = ({talk, done, still}: ArtProps) => {
  const f = useBaseFrame();
  const raise = done ? -30 * Math.sin(Math.PI * Math.min(1, Math.max(0, (f - 120) / 24))) : 0;
  return (
  <g>
    <Body fill="#D96C5F" />
    <path d="M440 795L540 1100L640 795Z" fill="#fff" {...O} />
    <path d="M290 850V1100M790 850V1100M180 990H360M720 990H900" fill="none" stroke="#A8483F" strokeWidth="14" />
    <Head mood={still ? 'grin' : 'smile'} talk={talk}>
      <g transform={`translate(0 ${raise})`} fill="none" {...O}><circle cx="422" cy="540" r="72" /><circle cx="658" cy="540" r="72" /><path d="M494 530Q540 505 586 530" /></g>
    </Head>
    <g transform="translate(850 970)"><rect width="120" height="130" rx="20" fill={BLUE} {...O} /><path d="M120 30Q175 60 120 100" fill="none" {...O} /></g>
  </g>
  );
};

const NewArt = ({talk, done, still}: ArtProps) => {
  const f = useBaseFrame();
  const open = done ? 1 : spring({frame: f - 20, fps: BASE_FPS, config: {damping: 10}});
  return (
    <g>
      <Body fill="#3BB273" /><Head mood={still ? 'grin' : 'smile'} talk={talk} />
      <g opacity={done ? 0 : open} fill="#F2B824">
        {[[150, 720], [930, 690], [240, 560], [860, 500], [540, 830]].map(([x, y], i) => (
          <path key={i} transform={`translate(${x} ${y - Math.sin((f + i * 9) / 6) * 15}) scale(${open})`} d="M0-55L14-14L55 0L14 14L0 55L-14 14L-55 0L-14-14Z" />
        ))}
      </g>
      <rect x="260" y="900" width="560" height="300" rx="20" fill="#C9986B" {...O} />
      <g transform={`rotate(${-125 * open} 260 900)`}><rect x="260" y="860" width="280" height="50" fill="#B7845A" {...O} /></g>
      <g transform={`rotate(${125 * open} 820 900)`}><rect x="540" y="860" width="280" height="50" fill="#B7845A" {...O} /></g>
      {done ? (
        <>
          <rect x="290" y="912" width="500" height="55" rx="14" fill={INK} />
        </>
      ) : (
        <text data-decorative="" x="540" y="1085" textAnchor="middle" fontSize="90" fontWeight="bold" fontFamily={MONO} fill={INK}>NEW!</text>
      )}
    </g>
  );
};

export const SERIES: Record<Intro['series'], {color: string; Art: FC<ArtProps>}> = {
  BUG: {color: '#FF7B8A', Art: BugArt},
  BREAKING: {color: '#F2B824', Art: BreakingArt},
  EXPLAIN: {color: BLUE, Art: ExplainArt},
  NEW: {color: '#3BB273', Art: NewArt},
};

const LINE_CHARS = 18;
const longest = (lines: string[]) => Math.max(...lines.map((line) => line.length));

/** The lines of a title: as written if it has line breaks, else split into lines of about equal length. */
export const linesOf = (title: string) => {
  if (title.trim().includes('\n')) return title.trim().split('\n');
  const words = title.trim().split(/\s+/);
  const split = (from: number, count: number): string[] => {
    if (count === 1) return [words.slice(from).join(' ')];
    const options = Array.from({length: words.length - count + 1 - from}, (_, i) =>
      [words.slice(from, from + i + 1).join(' '), ...split(from + i + 1, count - 1)]);
    return options.reduce((best, lines) => (longest(lines) < longest(best) ? lines : best));
  };
  return split(0, Math.min(words.length, Math.ceil(words.join(' ').length / LINE_CHARS)));
};

export const clamp = (n: number) => Math.min(1, Math.max(0, n));

/** Greedy lines of at most chars letters. */
export const wrap = (text: string, chars: number) =>
  text.trim().split(/\s+/).reduce<string[]>((lines, word) => {
    const last = lines.at(-1);
    if (last !== undefined && last.length + word.length < chars) return [...lines.slice(0, -1), `${last} ${word}`];
    return [...lines, word];
  }, []);

/** Lines that are written one after another; t goes from 0 to 1. */
export const Handwritten = ({id, lines, y, size, lineHeight, t}: {id: string; lines: string[]; y: number; size: number; lineHeight: number; t: number}) => {
  const written = t * lines.reduce((sum, line) => sum + line.length, 0);
  return (
    <>
      {lines.map((line, i) => {
        const before = lines.slice(0, i).reduce((sum, l) => sum + l.length, 0);
        const shown = clamp((written - before) / line.length);
        if (shown <= 0) return null;
        const width = line.length * size * 0.5;
        const top = y + i * lineHeight - size;
        return (
          <g key={i}>
            <clipPath id={`${id}-${i}`}><rect x={540 - width / 2} y={top} width={width * shown} height={size * 1.4} /></clipPath>
            <text x="540" y={y + i * lineHeight} textAnchor="middle" fontSize={size} fontFamily={HAND} fill={INK} clipPath={shown < 1 ? `url(#${id}-${i})` : undefined}>{line}</text>
          </g>
        );
      })}
    </>
  );
};

const SPOKEN_SIZE = 52;
const SPOKEN_CHARS = 32;
const SPOKEN_LINES = 3;

/** The sentence being said, smaller if it would need more than SPOKEN_LINES. */
const spokenLines = (text: string) => {
  let size = SPOKEN_SIZE;
  let lines = wrap(text, SPOKEN_CHARS);
  while (lines.length > SPOKEN_LINES && size > 32) {
    size -= 4;
    lines = wrap(text, Math.floor((SPOKEN_CHARS * SPOKEN_SIZE) / size));
  }
  return {size, lines};
};

export type CoverProps = Intro & {durationSec: number; sentences: Sentence[]; pauses: Pause[]};

export const IntroCover = ({durationSec, sentences, pauses, ...intro}: CoverProps) => {
  const frame = useBaseFrame();
  const now = frame / BASE_FPS;
  const inn = spring({frame, fps: BASE_FPS, config: {damping: 13}});
  const {color, Art} = SERIES[intro.series];
  const tag = `[${intro.series}]`;
  const index = sentences.findLastIndex(({atSec}) => now >= atSec);
  const said = sentences[index];
  const saidEnd = said && (said.endSec ?? sentences[index + 1]?.atSec ?? durationSec);
  const spoken = said && spokenLines(said.text);
  return (
    <AbsoluteFill style={{background: CREAM}}>
      <svg width="100%" height="100%" viewBox="0 0 1080 1920">
        {/* The tag and the logo sit above the safe area on purpose, as in the channel design. */}
        <g data-decorative="" transform={`translate(0 ${(1 - inn) * -120})`} opacity={inn}>
          <rect x={540 - tag.length * 23 - 30} y="170" width={tag.length * 46 + 60} height="110" rx="55" fill={color} />
          <text x="540" y="248" textAnchor="middle" fontSize="66" fontWeight="bold" fontFamily={MONO} fill={INK}>{tag}</text>
        </g>
        <Handwritten id="intro-title" lines={linesOf(intro.title)} y={390} size={82} lineHeight={86} t={clamp((now - 0.2) / 1.2)} />
        {spoken && <Handwritten key={index} id={`intro-said-${index}`} lines={spoken.lines} y={600} size={spoken.size} lineHeight={spoken.size + 8} t={clamp((now - said.atSec) / ((saidEnd - said.atSec) * 0.85))} />}
        <g transform={`translate(54 ${720 + (1 - inn) * 600}) scale(0.9)`}>
          <g transform={`translate(540 1100) scale(1 ${1 + Math.sin(frame / 9) * 0.008}) translate(-540 -1100)`}>
            <Art {...intro} talk={mouthOpen(now, sentences, pauses, durationSec)} />
          </g>
          {intro.series !== 'BREAKING' && <path d="M90 1100H990" fill="none" {...O} />}
        </g>
        <text data-decorative="" x="540" y="100" textAnchor="middle" fontSize="44" fontWeight="bold" fontFamily={MONO} fill={INK}>changelog<tspan fill={BLUE}>.id</tspan></text>
      </svg>
    </AbsoluteFill>
  );
};
