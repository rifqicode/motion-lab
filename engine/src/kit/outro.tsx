/** The closing card: one lesson, one question, and the character of the intro. */
import {AbsoluteFill, spring} from 'remotion';
import type {Intro, Outro} from './defineVideo.ts';
import {BASE_FPS, BLUE, clamp, CREAM, HAND, Handwritten, INK, MONO, O, SERIES, useBaseFrame, wrap} from './intro.tsx';

export const OutroCover = ({series, lesson, question, bugs}: Outro & Pick<Intro, 'series' | 'bugs'>) => {
  const frame = useBaseFrame();
  const now = frame / BASE_FPS;
  const inn = spring({frame, fps: BASE_FPS, config: {damping: 13}});
  const pop = spring({frame: frame - 66, fps: BASE_FPS, config: {damping: 11}});
  const {color, Art} = SERIES[series];
  const tag = `[${series}]`;
  const lines = wrap(lesson, 24);
  const underline = 400 + lines.length * 76;
  const asked = wrap(question, 26);
  const bubble = asked.length * 64 + 70;
  return (
    <AbsoluteFill style={{background: CREAM}}>
      <svg width="100%" height="100%" viewBox="0 0 1080 1920">
        <g data-decorative="" transform={`translate(0 ${(1 - inn) * -120})`} opacity={inn}>
          <rect x={540 - tag.length * 23 - 30} y="170" width={tag.length * 46 + 60} height="110" rx="55" fill={color} />
          <text x="540" y="248" textAnchor="middle" fontSize="66" fontWeight="bold" fontFamily={MONO} fill={INK}>{tag}</text>
        </g>
        <text x="540" y="360" textAnchor="middle" fontSize="48" fontFamily={HAND} fill={BLUE} opacity={clamp((now - 0.3) / 0.3)}>Pelajarannya:</text>
        <Handwritten id="outro-lesson" lines={lines} y={440} size={70} lineHeight={76} t={clamp((now - 0.5) / 1.4)} />
        <path d={`M250 ${underline}Q400 ${underline - 22} 540 ${underline}T830 ${underline - 6}`} fill="none" stroke={color} strokeWidth="14" strokeLinecap="round"
          pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - clamp((now - 1.9) / 0.3)} opacity={now < 1.9 ? 0 : 1} />
        {now >= 2.2 && (
          <g transform={`translate(540 ${920 - bubble / 2}) scale(${pop}) translate(-540 ${bubble / 2 - 920})`}>
            <path d={`M190 ${920 - bubble}H890Q930 ${920 - bubble} 930 ${960 - bubble}V880Q930 920 890 920H590L540 975L490 920H190Q150 920 150 880V${960 - bubble}Q150 ${920 - bubble} 190 ${920 - bubble}Z`} fill="#fff" {...O} />
            <Handwritten id="outro-question" lines={asked} y={920 - bubble + 82} size={56} lineHeight={64} t={clamp((now - 2.6) / 1.4)} />
          </g>
        )}
        <g transform={`translate(162 ${870 + (1 - inn) * 700}) scale(0.7)`}>
          <g transform={`translate(540 1100) scale(1 ${1 + Math.sin(frame / 9) * 0.008}) translate(-540 -1100)`}>
            <Art series={series} title={lesson} bugs={bugs} talk={0} done />
          </g>
          {series !== 'BREAKING' && <path d="M90 1100H990" fill="none" {...O} />}
        </g>
        <text data-decorative="" x="540" y="1860" textAnchor="middle" fontSize="60" fontFamily={HAND} fill={INK} opacity={clamp((now - 4) / 0.3)}
          transform={`rotate(${Math.sin(now * 5) * 2} 540 1840)`}>Komen di bawah</text>
        <text data-decorative="" x="540" y="100" textAnchor="middle" fontSize="44" fontWeight="bold" fontFamily={MONO} fill={INK}>changelog<tspan fill={BLUE}>.id</tspan></text>
      </svg>
    </AbsoluteFill>
  );
};
