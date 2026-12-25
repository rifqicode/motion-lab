import type {VoiceData, VoiceScene, VoiceSentence} from '../../tts/script.ts';
import type {SceneDef, TextCue, Video} from './defineVideo.ts';

export type TimedVideo = Omit<Video, 'scenes'> & {scenes: SceneDef[]};

// How far a split may move from its estimate to the end of a pause.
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

/** A subtitle and the position in its sentence where it starts. */
type Part = {text: string; at: number};

/** Divides the subtitles of a scene over its sentences; together they must be the narration, word for word. */
const match = (id: string, texts: string[], sentences: VoiceSentence[]) => {
  const narration = sentences.map(({text}) => normalize(text));
  const parts: Part[][] = sentences.map(() => []);
  let k = 0;
  let at = 0;
  const fail = (problem: string) => {
    throw new Error(`Subtitles do not match voice.json, scene "${id}", sentence ${sentences[Math.min(k, sentences.length - 1)].id}: ${problem}`);
  };
  texts.forEach((text, i) => {
    const words = normalize(text);
    if (!words) fail(`texts[${i}] is empty`);
    if (k === sentences.length) fail(`subtitle "${words}" comes after the narration of the scene`);
    const rest = narration[k].slice(at);
    if (rest !== words && !rest.startsWith(`${words} `)) {
      if (!words.startsWith(`${rest} `)) fail(`subtitle "${words}" does not match the narration, which continues "${rest}"`);
      const over = words.slice(rest.length + 1);
      const next = narration[k + 1];
      if (next && (`${next} `.startsWith(`${over} `) || over.startsWith(`${next} `))) {
        fail(`subtitle "${words}" spans two sentences, ${sentences[k].id} and ${sentences[k + 1].id}`);
      }
      fail(`subtitle "${words}" has words that are not in the narration`);
    }
    parts[k].push({text, at});
    if (rest === words) {
      k++;
      at = 0;
    } else at += words.length + 1;
  });
  if (k < sentences.length) fail(`the subtitles stop before "${narration[k].slice(at)}"`);
  return parts;
};

/** Cues of one sentence, in the seconds of voice.wav. */
const cuesOf = ({text, start, end, pauses}: VoiceSentence, parts: Part[]): TextCue[] => {
  const {length} = normalize(text);
  const estimates = parts.map(({at}) => start + ((end - start) * at) / length);
  const times = [...estimates];
  const snapped: (number | undefined)[] = [];
  const used = new Set<number>();
  // Closest first, so each pause goes to the split that most likely made it.
  estimates
    .flatMap((estimate, i) => (i ? pauses.map((pause, p) => ({i, p, pause, distance: Math.abs(pause.end - estimate)})) : []))
    .filter(({distance}) => distance <= SNAP_SEC)
    .sort((a, b) => a.distance - b.distance)
    .forEach(({i, p, pause}) => {
      // The previous cue must still be speaking before this pause, and the next one must start after it, also once rounded.
      if (snapped[i] !== undefined || used.has(p) || !(pause.start > times[i - 1] && pause.end < (times[i + 1] ?? end) - 0.001)) return;
      times[i] = pause.end;
      snapped[i] = pause.start;
      used.add(p);
    });
  // Speech goes on until the next split that has a pause, or to the end of the sentence.
  let speechEnd = end;
  return parts.map((_, i) => i).reverse().map((i) => {
    const cue = {atSec: times[i], endSec: speechEnd, text: parts[i].text};
    speechEnd = snapped[i] ?? speechEnd;
    return cue;
  }).reverse();
};

const timedScene = ({id, Component}: Video['scenes'][number], texts: string[], {start, end, sentences}: VoiceScene): SceneDef => ({
  id,
  Component,
  durationSec: round(end - start),
  texts: match(id, texts, sentences)
    .flatMap((parts, i) => cuesOf(sentences[i], parts))
    .map(({atSec, endSec, text}) => ({atSec: round(atSec - start), endSec: round(endSec! - start), text})),
});

const invalid = (problems: string[]) => {
  if (problems.length) throw new Error(`Invalid video:\n${problems.map((p) => `- ${p}`).join('\n')}`);
};

/** The video with all its times: from voice.json if there is one (data is '' if not), else as written. */
export const timedVideo = (video: Video, data: VoiceData | ''): TimedVideo => {
  const scenes = video.scenes.map((scene, i) => ({scene, at: `scenes[${i}]`, texts: (scene.texts ?? []) as (string | TextCue)[]}));
  if (data === '') {
    invalid(scenes.flatMap(({scene, at, texts}) => [
      ...(scene.durationSec === undefined ? [`${at}.durationSec: is missing`] : []),
      ...(texts.some((cue) => typeof cue === 'string') ? [`${at}.texts: plain strings need voice.json; write {atSec, text}`] : []),
    ]));
    return video as TimedVideo;
  }
  invalid(scenes.flatMap(({scene, at, texts}) => [
    ...(scene.durationSec !== undefined ? [`${at}.durationSec: remove it, voice.json provides it`] : []),
    ...(texts.some((cue) => typeof cue !== 'string') ? [`${at}.texts: write only the text, voice.json provides the times`] : []),
  ]));
  if (!isSound(data)) throw new Error('voice.json is damaged: its scene or sentence times are missing or out of order. Run `npm run voice` again.');
  if (data.scenes.length !== scenes.length) {
    throw new Error(`Invalid video: ${scenes.length} scenes in Video.tsx, voice.json has ${data.scenes.length}`);
  }
  return {...video, scenes: scenes.map(({scene, texts}, i) => timedScene(scene, texts as string[], data.scenes[i]))};
};
