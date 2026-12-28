---
name: code
description: 'Motion Lab stage: implement or fix the video code and validate it.'
argument-hint: '[video id]'
disable-model-invocation: true
---

# Coding a video

`<plugin-root>` is the `../..` folder. Paths starting with `../` are relative to this skill's folder.

## When run as `/motion-lab:code`

Skip this section if you are reading this file as part of the full workflow.

Run only this stage for: $ARGUMENTS

1. Read `../motion-lab/SKILL.md` for the shared rules.
2. The argument is a video ID. With no argument, list `~/.motion-lab/videos/` and ask which one. If there are no videos, ask the user to run `/motion-lab:content-brief` first.
3. Required input: the approved visual concept and `STYLE.md`. A file existing does not mean it is approved; ask if unsure. If they are missing, ask the user to run `/motion-lab:visual-concept <id>` first.
4. Follow "Calling the coder". Offer `studio`. If this stage already has output, treat the request as a revision and follow "Change impact" in `../motion-lab/SKILL.md`.
5. Stop when `check` passes, without rendering. Name the next command: `/motion-lab:render <id>`.

## Calling the coder

Skip this section if you are the coder.

The code is written by the `motion-lab:video-coder` agent, so the kit, the code, and the `check` rounds stay out of the main conversation. Do not read or edit the code yourself.

- **Before calling:** the coder sees only files, not the conversation. Make sure every visual preference the user gave is in the visual concept (see "Visual concept file" in `../motion-lab/SKILL.md`) or `STYLE.md`.
- **Give it** the video folder, the absolute path of `<plugin-root>`, and the task. For a revision, also give the scene or second and the user's request in their own words.
- **Revisions go to the same coder**, by sending it a message, so it still knows its code. If it can no longer be reached, start a new one; it continues from the existing files.
- **A change to the approved concept** goes into the visual concept file first, with approval, and then to the coder. A small fix that fits the concept goes to the coder directly.
- **Questions and deviations** in its report go to the user; do not answer them yourself unless an approved file already does. Send the answer to the same coder.
- **When it reports that `check` passes,** run `check` once yourself, then give the user the remaining warnings, the deviations, and the seconds to look at, and offer `studio`.
- If `motion-lab:video-coder` is not available, start a fresh general-purpose agent and tell it to follow `<plugin-root>/agents/video-coder.md`. If no subagent can be started, follow the guide below yourself and say so.

## Guide

Turns the approved script, voice, visual concept, and style into `Video.tsx`.

**Input:** `script.md`, the visual concept, `STYLE.md`, and `voice.json` in `~/.motion-lab/videos/<id>/`. The visual concept is in `visual-concept.md`, or in an older video without that file, the `## Konsep visual` section of `script.md` and any file it points to. In each scene, the `Visual` frames show what the screen must look like, and `Penjelasan untuk coder` gives positions, timing, and motion. A video with an own recording has no `voice.json`.
**Output:** `Video.tsx` and `style.tsx` in that folder that pass `check`.

If the folder has no `style.tsx`, write it first, following "Writing style.tsx" in `../style/SKILL.md`.

First read `<plugin-root>/engine/src/kit/index.ts`, then `stage.tsx`, `objects.tsx`, and `motion.ts` in the same folder for the props you use. If they differ from this guide, the code is right.

## Skeleton

```tsx
import {Canvas, defineVideo, Icon, mix, progress, useSeconds, useStyle, type SceneProps} from 'motion-lab';
import {style, tints} from './style.tsx';

const Hook = ({at}: SceneProps) => {
  const now = useSeconds();
  const {colors} = useStyle();
  const slow = progress(now, at('bisa lambat'), 0.6);
  return (
    <Canvas>
      <circle cx={540} cy={850} r={mix(80, 240, slow)} fill={colors.warn} />
      <Icon kind="database" x={540} y={850} size={160} fill={tints.database} />
    </Canvas>
  );
};

export default defineVideo({style, scenes: [
  {id: 'hook', Component: Hook},
]});
```

- The screen is 1080 x 1920. Keep important text within x 150-930 and y 260-1440, clear of the Shorts, Reels, and TikTok UI.
- When `script.md` has `## Intro`, pass it to `defineVideo` as `intro: {series, title, version?, bugs?, ticker?}` (`Seri`, `Judul cover`, `Versi`, `Jumlah bug`, `Running text`). The engine draws `Scene 1 - Intro` itself: `scenes` starts at `Scene 2`. Without a `voice.json`, also set `intro.durationSec` to the length of that scene.
- With a `voice.json`, a scene is only `{id, Component}`. The engine provides its duration and sentences. The video needs exactly the scenes of the script, in the same order.
- A component receives `durationSec`, `sentences` (`{atSec, text}`, from `voice.json` also `endSec`), and `at`.
- `at('phrase')` returns the second at which that phrase of the narration is spoken. The phrase must occur exactly once in the scene and stay inside one sentence; otherwise `check` reports an error. Only whole words match and a hyphen separates words, so `at('tiba')` finds two occurrences in "tiba-tiba" and fails; use the full `tiba-tiba`. Within a sentence the time is an estimate, so check it in `studio`.
- Start animations from `at()` or `sentences[i].atSec`, not from fixed seconds, so they still fit after the voice changes.
- What text appears on screen, if any, follows the visual concept.
- The engine draws the style's `Background` and applies its first font, so do not recreate them.
- Take colors from `useStyle().colors`. Extra colors are fine if they suit `STYLE.md`.
- `tints` is an extra export of some styles; import only what `style.tsx` exports. `Icon` takes it, or any color, as `fill`.
- `Packet` from `motion-lab` is a neutral shape in the style's colors. If `style.tsx` exports its own `Packet`, import that one from `./style.tsx` instead.
- `Code` uses the first font. For a monospace font, add it to `style.fonts` and pass its family as `font`.
- All times are in seconds from the start of the scene.

### Without voice.json

Only for an own recording or estimated timing. Write the times yourself, from "Timing" in `script.md`:

```tsx
{id: 'hook', durationSec: 4, Component: Hook, sentences: [{atSec: 0.3, text: 'Pernah kepikiran nggak, kenapa query bisa lambat?'}]},
```

`atSec` is the start of the sentence minus the start of its scene. `sentences` is only needed when the component uses it or `at()`.

## What is in the kit

| Need | Tools |
| --- | --- |
| Time and motion | `useSeconds`, `progress`, `mix`, `ease`, `along`, `drawn` |
| Screen | `Canvas` for SVG, with `Camera` inside it to pan and zoom |
| Text | `Text` shrinks to fit, `Label` is text inside SVG |
| Optional objects | `Icon`, `Packet`, `Arrow`, `Card`, `Code`, `Table` |

These are helpers: draw the concept's main objects yourself in SVG, and split a long `Video.tsx` into files in the video folder.

## Animation rules

- What is on screen depends only on the scene time. Do not use CSS animations, timers, `Math.random`, or `Date.now`. For random variation, use `random(seed)` from `remotion`.
- Start each scene with something already on screen, so scene changes do not look empty.
- Show each event when the narrator mentions it. Leave about 1 second between a cause and its effect where the narration allows it.
- The voice sets the length of a scene. Never move a sentence away from its time in the voice.

## Check

Run `check` from `../motion-lab/SKILL.md`. It reports the scene, the second, and the problem.

- **Errors** must be fixed. If it still fails after 3 attempts, stop and show the errors to the user.
- **Warnings** are fixed where possible. Tell the user which ones remain and why.
- Do not change the narration to fix a layout problem. Change the box, size, or composition. If that is not enough, go back to the user.
- Text that is only part of the picture, such as labels on a dimmed branch, may get `data-decorative`. Do not use it to hide problems.

`check` cannot see objects that collide with text or other objects. Work out their positions from the coordinates, especially while the camera moves, and while objects grow.
