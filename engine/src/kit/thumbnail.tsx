/** The thumbnail of a video with an intro: one still with the series, the title, and the character. */
import {AbsoluteFill} from 'remotion';
import type {Intro} from './defineVideo.ts';
import {BLUE, CREAM, INK, linesOf, MONO, O, SANS, SERIES} from './intro.tsx';

// The bugs have landed, the box is open, the head is upright, and the eyes are open.
export const POSE_FRAME = 88;
const TITLE_SIZE = 82;
const TITLE_WIDTH = 940;

export const Thumbnail = ({series, title, version, ...intro}: Intro) => {
  const {color, Art} = SERIES[series];
  const tag = `[${series}]`;
  const lines = linesOf(title);
  const size = Math.min(TITLE_SIZE, Math.floor(TITLE_WIDTH / (Math.max(...lines.map((line) => line.length)) * 0.51)));
  return (
    <AbsoluteFill style={{background: CREAM}}>
      <svg width="100%" height="100%" viewBox="0 0 1080 1920">
        <g fontSize="44" fontWeight="bold" fontFamily={MONO} fill={INK}>
          <text x="80" y="310">changelog<tspan fill={BLUE}>.id</tspan></text>
          {version && <text x="1000" y="310" textAnchor="end">{version}</text>}
        </g>
        <rect x={540 - tag.length * 23 - 30} y="360" width={tag.length * 46 + 60} height="110" rx="55" fill={color} />
        <text x="540" y="438" textAnchor="middle" fontSize="66" fontWeight="bold" fontFamily={MONO} fill={INK}>{tag}</text>
        {lines.map((line, i) => (
          <text key={i} x="540" y={580 + i * size * 1.22} textAnchor="middle" fontSize={size} fontWeight="bold" fontFamily={SANS} fill={INK}>{line}</text>
        ))}
        <g transform="translate(54 705) scale(0.9)">
          <Art {...intro} series={series} title={title} talk={series === 'BUG' ? 1 : 0} still />
          {series !== 'BREAKING' && <path d="M90 1100H990" fill="none" {...O} />}
        </g>
      </svg>
    </AbsoluteFill>
  );
};
