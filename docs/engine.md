# Engine

[← README](../README.md)

`engine/` turns a video folder into an MP4. It is built on [Remotion](https://www.remotion.dev/) and React, and runs TypeScript directly with Node.js 22.18+.

```text
script.md + tts.md ──► voice ──► voice.wav + voice.json ─┐
                                                         ├─► check ──► render ──► video.mp4
Video.tsx + style.tsx + fonts/ ──────────────────────────┘
```

## Commands

Run from the repository folder. `<video-folder>` is usually `~/.motion-lab/videos/<id>`.

| Command | What it does |
| --- | --- |
| `npm --prefix engine run tts:setup -- <folder>` | Installs or registers Supertonic, once |
| `npm --prefix engine run voice -- <video-folder>` | Makes `voice.wav` and `voice.json` |
| `npm --prefix engine run check -- <video-folder>` | Reports problems without rendering |
| `npm --prefix engine run studio -- <video-folder>` | Plays the video in the browser; Ctrl+C stops it |
| `npm --prefix engine run render -- <video-folder>` | Checks the video, then renders `video.mp4` |

Options:

- `check --sheet` also writes `sheet.html` with the sampled frames.
- `voice --engine supertonic|voxcpm --voice <name>`: see [Voice](voice.md).
- `--json` prints one JSON result (every command except `studio`). Add `-s` after `run` to hide npm's own output.

Exit codes: `0` success, `1` failed or errors found, `2` wrong arguments.

`check`, `studio`, and `render` refuse a voice that no longer matches `script.md` or `tts.md`. Run `voice` again.

## Video code

`Video.tsx` exports its style and scenes. Scenes import what they need from `motion-lab`:

```tsx
import {Canvas, defineVideo, Icon, mix, progress, useSeconds, useStyle, type SceneProps} from 'motion-lab';
import {style} from './style.tsx';

const Hook = ({at}: SceneProps) => {
  const now = useSeconds();
  const {colors} = useStyle();
  const slow = progress(now, at('bisa lambat'), 0.6);
  return (
    <Canvas>
      <circle cx={540} cy={850} r={mix(80, 240, slow)} fill={colors.warn} />
      <Icon kind="database" x={540} y={850} size={160} />
    </Canvas>
  );
};

export default defineVideo({style, scenes: [{id: 'hook', Component: Hook}]});
```

- The screen is 1080 x 1920, at 30 fps by default (`fps` accepts 24 to 60).
- Times are in seconds from the start of the scene.
- With a `voice.json`, scene lengths and sentence times come from the voice. Without one, each scene sets its own `durationSec`.
- `at('phrase')` is when that phrase is spoken. It must occur exactly once in the scene, inside one sentence. Within a sentence the time is an estimate.

### Intro

`intro` adds the channel character cover as the first scene. It is narrated by the first scene of the script (`Scene 1 - Intro`), so `scenes` lists only the scenes after it and `voice.json` has one scene more. The mouth moves while a sentence is spoken, and the title and the sentence are written out by hand. The id `intro` is taken.

```tsx
export default defineVideo({style, intro: {series: 'BUG', title: 'Production lagi dikerubutin bug'}, scenes: [...]});
```

| Field | Value |
| --- | --- |
| `series` | `BUG`, `BREAKING`, `EXPLAIN`, or `NEW` |
| `title` | 1 to 8 words; `\n` forces a line break |
| `bugs` | `BUG` only: 1 to 10, default 10 |
| `ticker` | `BREAKING` only: the running text, default the title |
| `version` | Optional label on the thumbnail, such as `v1.3` |
| `durationSec` | Only without `voice.json`: the length of the cover. It then has no spoken caption and the mouth stays closed |

The cover looks the same in every style, with its own colors and fonts ([engine/src/kit/fonts](../engine/src/kit/fonts)).

### Thumbnail

`npm --prefix engine run thumbnail -- <video-folder>` writes `thumbnail.png` (1080 x 1920) from `intro`: logo, `version`, series tag, title, and the character. It needs no extra code in the video.

### Kit

| Need | Exports |
| --- | --- |
| Time and motion | `useSeconds`, `progress`, `mix`, `ease`, `along`, `drawn` |
| Screen | `Canvas`, `Camera` |
| Text | `Text`, `Label` |
| Objects | `Icon`, `Packet`, `Arrow`, `Card`, `Code`, `Table` |
| Style | `useStyle` |

`Icon` kinds: `client`, `service`, `cache`, `database`, `lock`, `queue`. The full list of exports is in [engine/src/kit/index.ts](../engine/src/kit/index.ts).

## What check finds

`check` typechecks and bundles the video, then looks at frames every half second and around each sentence.

| Level | Problems |
| --- | --- |
| Error | A scene that crashes; text that does not fit its box, is cut off, or stays off screen; images that do not load; CSS animations; random values, clocks, timers, or `fetch` in the code |
| Warning | Text outside the safe area (x 150-930, y 260-1440), overlapping other text, or sticking out of its card; a font the style does not have; text that stays smaller than 28px (reported once per text); `ink` under 4.5:1 contrast on `paper`, `surface`, or `highlight`, and `muted` under 3:1 on `paper` or `surface` (only `#rgb` and `#rrggbb` are checked); text that stays covered by a solid shape or panel |

A type error, or an `at()` phrase that is missing or occurs more than once, also fails the check.

It does not notice objects that cover each other, or text covered by images or see-through paint. Look at those in `studio`.

## Rendering

`render` runs the same checks first and stops on errors; warnings do not stop it. The previous `video.mp4` is replaced only after a complete render. The MP4 has sound if the folder has a `voice.json`.

## Folder structure

```text
engine/
  check.ts, render.ts, studio.ts, voice.ts, tts-setup.ts   commands
  content.ts          typecheck, bundle, inspect, and render
  studio-process.ts   starts and stops Remotion Studio
  src/kit/            what videos import, plus timing and checks
  src/styles/         style types and font loading
  tts/                text-to-speech
```

## Development

```bash
npm --prefix engine test
npm --prefix engine run typecheck
```
