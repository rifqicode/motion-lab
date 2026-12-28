import type {VoiceData, VoiceScene, VoiceSentence} from '../../tts/script.ts';
import {refuseInvalid, type SceneProps, type Sentence, type Video} from './defineVideo.ts';

type TimedScene = SceneProps & Pick<Video['scenes'][number], 'id' | 'Component'>;
type Pause = VoiceSentence['pauses'][number];

// How far a pause may be from the estimated start of the word it belongs to.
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
const AFTER_PUNCTUATION = /[^\p{L}\p{M}\p{N}] $/u;

type Anchor = Pause & {position: number};
type Plan = {cost: number; anchors: Anchor[]};
const cheapest = (plans: Plan[]) => plans.reduce((best, plan) => (plan.cost < best.cost ? plan : best));

/**
 * The points of a sentence whose time is known: its ends, and the word after each pause.
 * A pause belongs to one word, preferably after punctuation, or else phrases around it would share its time.
 * All pauses are matched together, because the best word for one may belong to the next.
 */
const anchorsOf = (text: string, atSec: number, endSec: number, pauses: Pause[]): Anchor[] => {
  const inner = pauses.filter(({start, end}) => start > atSec && end < endSec - 0.001);
  const silence = inner.reduce((sum, {start, end}) => sum + end - start, 0);
  const secPerChar = (endSec - atSec - silence) / text.length;
  const words = [...text.matchAll(/(?<= )\S/g)].map(({index}) => ({position: index, punctuated: AFTER_PUNCTUATION.test(text.slice(0, index))}));
  let plans: Plan[] = [{cost: 0, anchors: [{position: 0, start: atSec, end: atSec}]}];
  let silent = 0;
  for (const {start, end} of inner) {
    const spoken = start - atSec - silent;
    silent += end - start;
    const matched = words.flatMap(({position, punctuated}) => {
      const distance = Math.abs(position * secPerChar - spoken);
      if (distance > SNAP_SEC) return [];
      const {cost, anchors} = cheapest(plans.filter((plan) => plan.anchors.at(-1)!.position < position));
      return [{cost: cost + distance + (punctuated ? 0 : SNAP_SEC), anchors: [...anchors, {position, start, end}]}];
    });
    // Leaving a pause without a word costs more than any match.
    plans = [...plans.map(({cost, anchors}) => ({cost: cost + 3 * SNAP_SEC, anchors})), ...matched];
  }
  return [...cheapest(plans).anchors, {position: text.length, start: endSec, end: endSec}];
};

/** When a phrase is spoken: estimated from its position between the known points of its sentence. */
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
  const anchors = anchorsOf(narration[n], atSec, endSec, pauses[n] ?? []);
  const next = anchors.findIndex((anchor) => anchor.position > position);
  const [from, to] = [anchors[next - 1], anchors[next]];
  return round(from.end + ((to.start - from.end) * (position - from.position)) / (to.position - from.position));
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

/** The video with all its times: from voice.json if there is one (data is '' if not), else as written. */
export const timedVideo = (video: Video, data: VoiceData | ''): Omit<Video, 'scenes'> & {scenes: TimedScene[]} => {
  const scenes = video.scenes.map((scene, i) => ({scene, at: `scenes[${i}]`}));
  if (data === '') {
    refuseInvalid(scenes.flatMap(({scene, at}) => (scene.durationSec === undefined ? [`${at}.durationSec: is missing`] : [])));
    return {...video, scenes: video.scenes.map((scene) => timedScene(scene, scene.durationSec!, scene.sentences ?? []))};
  }
  refuseInvalid(scenes.flatMap(({scene, at}) => [
    ...(scene.durationSec !== undefined ? [`${at}.durationSec: remove it, voice.json provides it`] : []),
    ...(scene.sentences !== undefined ? [`${at}.sentences: remove it, voice.json provides them`] : []),
  ]));
  if (!isSound(data)) throw new Error('voice.json is damaged: its scene or sentence times are missing or out of order. Run `npm run voice` again.');
  if (data.scenes.length !== scenes.length) {
    throw new Error(`Invalid video: ${scenes.length} scenes in Video.tsx, voice.json has ${data.scenes.length}`);
  }
  return {...video, scenes: video.scenes.map((scene, i) => voicedScene(scene, data.scenes[i]))};
};
