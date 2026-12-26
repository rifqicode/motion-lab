import type {VoiceData, VoiceScene, VoiceSentence} from '../../tts/script.ts';
import type {SceneProps, Sentence, Video} from './defineVideo.ts';

type TimedScene = SceneProps & Pick<Video['scenes'][number], 'id' | 'Component'>;
type Pause = VoiceSentence['pauses'][number];

// How far a phrase may move from its estimate to the end of a pause.
const SNAP_SEC = 0.6;

const round = (sec: number) => Math.round(sec * 1000) / 1000;
// Only the form of the text is ignored: how accents are encoded and how words are spaced.
const normalize = (text: string) => text.normalize('NFC').replace(/\s+/g, ' ').trim();

/** Scenes follow each other from 0, and sentences follow each other inside their scene. */
const isSound = ({scenes}: VoiceData) => {
  let sceneEnd = 0;
  return Array.isArray(scenes) && scenes.length > 0 && scenes.every(({start, end, sentences}) => {
    if (!(Math.abs(start - sceneEnd) < 0.002 && end > start && end < Infinity) || !sentences?.length) return false;
    sceneEnd = end;
    let spoken = start;
    return sentences.every((s) => {
      const sound = typeof s.text === 'string' && normalize(s.text) !== '' && s.start >= spoken && s.end > s.start && s.end <= end
        && Array.isArray(s.pauses) && s.pauses.every((p) => p.start < p.end);
      spoken = s.end;
      return sound;
    });
  });
};

const WORD = '[\\p{L}\\p{M}\\p{N}]';

/** When a phrase is spoken: estimated from its position in its sentence, then moved to the end of a nearby pause. */
const phraseTimes = (id: string, durationSec: number, sentences: Sentence[], pauses: Pause[][]) => (phrase: string) => {
  const fail = (problem: string): never => {
    throw new Error(`at("${phrase}") in scene "${id}": ${problem}`);
  };
  const wanted = normalize(phrase);
  if (!wanted) fail('the phrase is empty');
  const narration = sentences.map(({text}) => normalize(text));
  // A lookahead, so occurrences that overlap are all counted.
  const pattern = new RegExp(`(?<!${WORD})(?=${wanted.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?!${WORD}))`, 'giu');
  const found = [...narration.join(' ').matchAll(pattern)];
  if (!found.length) fail('is not in the narration of this scene');
  if (found.length > 1) fail(`occurs ${found.length} times in this scene; use a longer phrase`);

  let position = found[0].index;
  let n = 0;
  while (position >= narration[n].length) position -= narration[n++].length + 1;
  if (position + wanted.length > narration[n].length) fail('spans two sentences');

  const {atSec, endSec = sentences[n + 1]?.atSec ?? durationSec} = sentences[n];
  const estimate = atSec + ((endSec - atSec) * position) / narration[n].length;
  const near = (position ? (pauses[n] ?? []) : [])
    .filter(({start, end}) => start > atSec && end < endSec - 0.001 && Math.abs(end - estimate) <= SNAP_SEC)
    .sort((a, b) => Math.abs(a.end - estimate) - Math.abs(b.end - estimate));
  return round(near[0]?.end ?? estimate);
};

const timedScene = ({id, Component}: Video['scenes'][number], durationSec: number, sentences: Sentence[], pauses: Pause[][] = []): TimedScene =>
  ({id, Component, durationSec, sentences, at: phraseTimes(id, durationSec, sentences, pauses)});

const voicedScene = (scene: Video['scenes'][number], {start, end, sentences}: VoiceScene) =>
  timedScene(
    scene,
    round(end - start),
    sentences.map((s) => ({atSec: round(s.start - start), endSec: round(s.end - start), text: s.text})),
    sentences.map((s) => s.pauses.map((p) => ({start: p.start - start, end: p.end - start}))),
  );

const invalid = (problems: string[]) => {
  if (problems.length) throw new Error(`Invalid video:\n${problems.map((p) => `- ${p}`).join('\n')}`);
};

/** The video with all its times: from voice.json if there is one (data is '' if not), else as written. */
export const timedVideo = (video: Video, data: VoiceData | ''): Omit<Video, 'scenes'> & {scenes: TimedScene[]} => {
  const scenes = video.scenes.map((scene, i) => ({scene, at: `scenes[${i}]`}));
  if (data === '') {
    invalid(scenes.flatMap(({scene, at}) => (scene.durationSec === undefined ? [`${at}.durationSec: is missing`] : [])));
    return {...video, scenes: video.scenes.map((scene) => timedScene(scene, scene.durationSec!, scene.sentences ?? []))};
  }
  invalid(scenes.flatMap(({scene, at}) => [
    ...(scene.durationSec !== undefined ? [`${at}.durationSec: remove it, voice.json provides it`] : []),
    ...(scene.sentences !== undefined ? [`${at}.sentences: remove it, voice.json provides them`] : []),
  ]));
  if (!isSound(data)) throw new Error('voice.json is damaged: its scene or sentence times are missing or out of order. Run `npm run voice` again.');
  if (data.scenes.length !== scenes.length) {
    throw new Error(`Invalid video: ${scenes.length} scenes in Video.tsx, voice.json has ${data.scenes.length}`);
  }
  return {...video, scenes: video.scenes.map((scene, i) => voicedScene(scene, data.scenes[i]))};
};
