---
name: style
description: 'Motion Lab stage: choose, create, adjust, or save a visual style.'
argument-hint: '[video id or preset name]'
disable-model-invocation: true
---

# Style

`<plugin-root>` is the `../..` folder. Paths starting with `../` are relative to this skill's folder.

## When run as `/motion-lab:style`

Skip this section if you are reading this file as part of the full workflow.

Run only this stage for: $ARGUMENTS

1. Read `../motion-lab/SKILL.md` for the shared rules.
2. The argument is a video ID or a preset name. If it is neither, or there is no argument, ask whether this is for a video or for a preset. A preset does not need a video.
3. Stop when the style is approved and saved. For a video, name the next command: `/motion-lab:script <id>`, or `/motion-lab:visual-concept <id>` if its script and voice are already approved.

## Guide

A style is how a video looks. `STYLE.md` records the preferences and is the source of truth; `style.tsx` implements it. A preset is a folder with `STYLE.md`, `style.tsx`, and `fonts/`.

## Choosing

In the content brief stage, once the brief is clear. Show the chosen, adjusted, or new style together with the brief for one approval, instead of the separate STOPs below, and write its files after that. Presets are in `~/.motion-lab/styles/<name>/` (the user's) and `<plugin-root>/presets/<name>/` (built-in, never edit). On the same name the user's wins and is never overwritten by the built-in one.

If the video already has a `STYLE.md`, keep it unless asked. Otherwise ask one question, recommending the `Style default` of `SOUL.md` if any: the default, another preset (describe each by its "Mood and feel"), a preset adjusted for this video, or a new style. A default that does not exist: say so and ask.

- **Using a preset:** copy a built-in one the user lacks to `~/.motion-lab/styles/<name>/` first, then copy `STYLE.md`, `style.tsx`, and `fonts/` into the video folder with the same relative paths. A missing `style.tsx` is written at the code stage. Videos keep their copy, so later preset changes do not affect them.
- **Adjusting one video:** change only the video's files; show the changes and **STOP** for approval before writing.
- **New style:** fill in `STYLE.md` and save it in the video folder; `style.tsx` and `fonts/` come at the code stage. Outside a video, ask for a preset name and save it to `~/.motion-lab/styles/<name>/`.

## Presets

- **Save:** after the user approves a video with a new or adjusted style, offer to copy its `STYLE.md`, `style.tsx`, and `fonts/` to `~/.motion-lab/styles/<name>/` (lowercase letters, digits, hyphens). If the name exists, ask to update or rename. Tell the user when it takes the place of a built-in name.
- **Change:** only the user's preset (copy a built-in one first). Update `STYLE.md` and `style.tsx` together, show the changes, and **STOP** for approval.

## Filling in STYLE.md

Follow "How to ask" in `../init/SKILL.md`. The nine sections count equally; ask about any empty one.

| Section | Must be clear | Possibilities to explore |
| --- | --- | --- |
| Mood and feel | The feeling and what it suits | Casual handwritten notes; precise technical drawing; clean editorial |
| Colors | A hex per role in the table below | Palette from the mood; light with one accent; dark with bright accents |
| Font | Text font, a code font if needed, and each file's source | Built-in Patrick Hand or Tinos; the user's file; another, downloaded after consent |
| Background | What is behind every scene | Plain with thin edge accents; grid or dots; fully plain |
| Shapes and lines | Line thickness (`strokeWidth`), corners, shapes, own packet if wanted | Medium rounded; thin sharp; thick marker |
| Illustration style | How objects and diagrams are drawn | Simple line icons with soft fills; grid-aligned diagrams; hand sketch |
| Motion style | How things appear and move | Smooth easing; slight bounce; drawn progressively |
| On-screen text | How much text and its role; none is valid | Short labels and keywords; plus short key sentences; almost none |
| Things to avoid | Off-limit visual choices; "None" counts | Whatever contradicts the mood, named; glow and gradient; none |

- Roles: `paper` (background), `surface` (panels), `ink` (text and lines), `muted` (secondary), `highlight` (behind highlighted items), `good`, `bad`, `warn`, `info` (accent and requests).
- Propose hex values from color descriptions. `ink` needs at least 4.5:1 contrast on `paper`, `surface`, and `highlight`; `muted` at least 3:1 on `paper` and `surface`. If lower, say so and propose a fix.
- Fonts live in the style's `fonts/` with their license. Take them from a preset or the user, or download only after consent and a license check.

```markdown
# STYLE

## Mood and feel

## Colors

| Role | Hex | Usage |
| --- | --- | --- |
| paper | | |
| surface | | |
| ink | | |
| muted | | |
| highlight | | |
| good | | |
| bad | | |
| warn | | |
| info | | |

## Font

## Background

## Shapes and lines

## Illustration style

## Motion style

## On-screen text

## Things to avoid
```

Example: `<plugin-root>/presets/doodle/STYLE.md`. Show the full draft and **STOP** for approval before saving.

## Writing style.tsx

At the code stage, from the approved `STYLE.md`; built-in presets are working examples.

- Export `style: Style` (type from `motion-lab`): `fonts` (first is the default; import each `.ttf`, `.otf`, `.woff`, or `.woff2` from `./fonts/` as `src`), all nine `colors`, `strokeWidth` above 0, and `Background`, a component returning SVG for 1080 x 1920.
- Optional extras, recorded in `STYLE.md`: `tints` (fills per component kind) or an own `Packet` (props `PacketProps`).
- Draw the background in code, since a preset only carries those three items.
- The animation rules of `../code/SKILL.md` apply.
