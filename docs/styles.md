# Styles

[← README](../README.md)

A style is how a video looks: colors, fonts, background, lines, and motion. A preset is a style saved for reuse.

## Built-in presets

| Preset | Mood | Font |
| --- | --- | --- |
| [`blueprint`](../presets/blueprint/STYLE.md) | Technical and precise, like an engineering drawing on dark blue paper | JetBrains Mono |
| [`doodle`](../presets/doodle/STYLE.md) | Relaxed and friendly, like handwritten notes on cream paper | Patrick Hand |
| [`remo`](../presets/remo/STYLE.md) | Calm and tidy like a book, with spontaneous sticky notes | Tinos |
| [`whiteboard`](../presets/whiteboard/STYLE.md) | Warm and spontaneous, like teaching at a whiteboard | Patrick Hand |

## Using a style

Run `/motion-lab:style`:

| Goal | Argument |
| --- | --- |
| Choose or adjust the style of a video | the video ID |
| Create or change a preset | the preset name |

The default for new videos is `Style default` in `~/.motion-lab/SOUL.md`.

- Every video has its own copy of its style, so changing a preset does not change existing videos.
- Your presets are in `~/.motion-lab/styles/<name>/`. One with the same name as a built-in preset is used instead of it.
- To change a built-in preset, Claude copies it to your presets first.

## What a preset contains

```text
<name>/
  STYLE.md    the preferences, in words; the source of truth
  style.tsx   their implementation
  fonts/      font files with their licenses
```

Update `STYLE.md` and `style.tsx` together.

`style.tsx` exports `style`:

| Field | Content |
| --- | --- |
| `fonts` | At least one font; the first is the default |
| `colors` | The nine roles below |
| `strokeWidth` | Line thickness, above 0 |
| `Background` | A component that draws the background as SVG, 1080 x 1920 |

| Color | Used for |
| --- | --- |
| `paper` | Background |
| `surface` | Panels |
| `ink` | Text and lines |
| `muted` | Secondary text |
| `highlight` | Behind highlighted items |
| `good`, `bad`, `warn` | Success, failure, warning |
| `info` | Accent and requests |

A style may also export `tints` (fill colors per kind of component) or its own `Packet` shape.
