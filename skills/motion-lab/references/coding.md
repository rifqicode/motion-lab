# Coding a video

Turns the approved script, voice, and visual concept into `Video.tsx`.

**Input:** `script.md` and `voice.json` in `~/.motion-lab/videos/<id>/`. A video with an own recording has no `voice.json`.
**Output:** `~/.motion-lab/videos/<id>/Video.tsx` that passes `check`.

First read `engine/src/kit/index.ts`, then `stage.tsx`, `objects.tsx`, and `motion.ts` in the same folder for the props you use. If they differ from this guide, the code is right.

## Skeleton

```tsx
import {Canvas, Caption, defineVideo, Presenter, progress, Text, useSeconds, type SceneProps} from 'motion-lab';

const Hook = ({texts}: SceneProps) => {
  const now = useSeconds();
  const question = texts[1].atSec;
  return (
    <>
      <Canvas><Presenter texts={texts} x={380} y={1050} scale={0.8} /></Canvas>
      <Text text="Query lambat?" box={{x: 150, y: 270, w: 780, h: 230}} size={112} reveal={progress(now, question, 0.6)} />
      <Caption texts={texts} box={{x: 150, y: 520, w: 780, h: 160}} />
    </>
  );
};

export default defineVideo({theme: 'doodle', scenes: [
  {id: 'hook', Component: Hook, texts: ['Pernah kepikiran nggak,', 'kenapa query bisa lambat?']},
]});
```

- The screen is 1080 x 1920. Keep important text within x 150-930 and y 260-1440, clear of the Shorts, Reels, and TikTok UI.
- `texts` holds the subtitles: the narration with the same words in the same order. Split a long sentence at a natural pause into parts of about 3 to 8 words. A part never spans two sentences. All of them must appear on screen.
- With a `voice.json`, write `texts` as plain strings and leave out `durationSec`. The engine fills in both, and rejects times written by hand. The video needs exactly the scenes of the script, in the same order.
- A component receives `texts` with `atSec`. Start animations from `texts[i].atSec`, not from fixed seconds, so they still fit after the voice changes.
- `theme` matches the style in `SOUL.md`. The engine adds the background and font, so do not recreate them.
- Take colors from `useTheme().colors` and `tints`. Extra colors are fine if they suit the theme.
- All times are in seconds from the start of the scene.

### Without voice.json

Only for an own recording or estimated timing. Write the times yourself, from "Timing" in `script.md`:

```tsx
{id: 'hook', durationSec: 4, Component: Hook, texts: [{atSec: 0.3, text: 'Pernah kepikiran nggak,'}, {atSec: 1.8, text: 'kenapa query bisa lambat?'}]},
```

`atSec` is the start of the sentence minus the start of its scene. For later parts of a split sentence, use a pause found in the recording, or estimate from the number of characters.

## What is in the kit

| Need | Tools |
| --- | --- |
| Time and motion | `useSeconds`, `progress`, `mix`, `ease`, `along`, `drawn` |
| Screen | `Canvas` for SVG, with `Camera` inside it to pan and zoom |
| Text | `Text` shrinks to fit, `Caption` shows `texts`, `Label` is text inside SVG |
| Optional objects | `Icon`, `Packet`, `Arrow`, `Card`, `Code`, `Table` |
| Character | `Presenter`, inside a `Canvas` |

The kit is only a set of helpers. Draw the main objects of the visual concept yourself, with SVG in the video folder. When `Video.tsx` gets long, move reused objects to another file in that folder.

## Animation rules

- What is on screen depends only on the scene time. Do not use CSS animations, timers, `Math.random`, or `Date.now`. For random variation, use `random(seed)` from `remotion`.
- Start each scene with something already on screen, so scene changes do not look empty.
- Show each event when the narrator mentions it. Leave about 1 second between a cause and its effect where the narration allows it.
- The voice sets the length of a scene. Never move a sentence away from its time in the voice.
- `check` warns when a subtitle is shown for less than (number of characters / 16) seconds, or less than 1.5 seconds. With a `voice.json`, it only warns below 0.7 seconds. Join short parts to fix it; if the narrator simply talks fast, leave the warning and report it.

## Check

Run `check` from `SKILL.md`. It reports the scene, the second, and the problem.

- **Errors** must be fixed. If it still fails after 3 attempts, stop and show the errors to the user.
- **Warnings** are fixed where possible. Tell the user which ones remain and why.
- Do not change script text to make it fit. Change its box or size, or split it into more parts. If that is not enough, go back to the user.
- Text that is only part of the picture, such as labels on a dimmed branch, may get `data-decorative`. Do not use it to hide problems.

`check` cannot see objects that collide with text or other objects. Work out their positions from the coordinates, especially while the camera moves, while objects grow, and near the caption.

Once `check` passes, offer `studio` so the user can judge the motion and sync before rendering.
