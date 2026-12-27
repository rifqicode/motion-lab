---
name: motion-lab
description: 'Creates short vertical tech explainer videos (MP4, 9:16) from a topic through a collaborative workflow: channel identity, content brief, visual style, narration script, voice-over (text-to-speech or the user''s recording), visual concept, video code, rendering, and reviews of the script, the visual concept, and the finished video. Visual preferences are saved as reusable style presets. Use when the user asks to create a video, Shorts/Reels/TikTok content, or an animated explanation of a backend or system design concept (in any language, e.g. "bikin video", "buatin konten"), when revising an existing Motion Lab video''s script, visuals, timing, or code, when reviewing a video''s script or visual concept or whether it is fit to publish, when creating or changing the channel identity in SOUL.md, or when creating or changing a visual style or style preset (STYLE.md).'
---

# motion-lab

Turns a topic into a short explainer video in stages. Every video has its own code, visuals, and style.

`<plugin-root>` is two levels above the folder of this file; `engine/` and `presets/` are there. Paths starting with `../` are relative to this file's folder.

## Language

- Talk to the user in their language.
- Write narration and on-screen text in the language and tone of `SOUL.md`; keep technical terms in their usual form.
- Keep the headings and field names of `SOUL.md`, `STYLE.md`, `script.md`, `visual-concept.md`, `bacaan.md`, and `tts.md` exactly as in their templates; write their content in the user's language.

## User data

All video data is under `~/.motion-lab/`, never in the plugin folder or the open project.

```text
~/.motion-lab/
  SOUL.md                  channel identity
  config.json              TTS installation, written by tts:setup
  styles/<name>/           the user's style presets: STYLE.md, style.tsx, fonts/
  videos/<id>/
    script.md              brief, script, and timing of an own recording
    visual-concept.md      visual concept
    bacaan.md              reading copy
    tts.md                 text-to-speech copy
    voice/                 one audio file per sentence
    voice.wav, voice.json  voice-over and its timing, made by the voice command
    voice.<ext>            or the user's own recording (wav, m4a, mp3), without voice.json
    STYLE.md, style.tsx, fonts/
    Video.tsx              video entry point; may be split into more files
    assets/                optional
    video.mp4
```

### Visual concept file

The visual concept of a video is in `visual-concept.md`, or in an older video without that file, the `## Konsep visual` section of `script.md` and any file it points to. If both exist, `visual-concept.md` wins. Never move an older concept unless the user asks.

## Workflow

Read a stage's guide only when that stage begins.

| Stage | Guide | STOP: wait for the user to |
| --- | --- | --- |
| 1. Channel identity, only if `SOUL.md` is missing or incomplete | `../init/SKILL.md` | approve `SOUL.md` |
| 2. Content brief and style | `../content-brief/SKILL.md`, with `../style/SKILL.md` | approve the brief and `STYLE.md` together |
| 3. Script, `bacaan.md`, `tts.md`; script review | `../script/SKILL.md`, then `../review/SKILL.md` | approve the reviewed script |
| 4. Voice and timing (text-to-speech) | `../voice/SKILL.md` | approve the voice |
| 4. Own recording, only if the user wants their own voice | `../voice/recording.md` | provide it, or accept estimated timing |
| 5. Visual concept; concept review | `../visual-concept/SKILL.md`, then `../review/SKILL.md` | approve the reviewed concept |
| 6. Code, by the `motion-lab:video-coder` agent; `check` must pass; offer `studio` | "Calling the coder" in `../code/SKILL.md` | |
| 7. Render, video review, and handover | `../render/SKILL.md`, then `../review/SKILL.md` | approve the video |

After the video is approved, offer to save a new or adjusted style as a preset.

## Revisions

Find the video in `~/.motion-lab/videos/` (if unclear, list them and ask). Read its `script.md`, visual concept, and `STYLE.md`, then resume at the earliest affected stage:

| Requested change | Start from |
| --- | --- |
| Topic, audience, angle, takeaway, target duration | Content brief |
| Narration or story order | Script |
| Voice, pronunciation, or recording | Voice and timing |
| Visual approach, layout, composition | Visual concept |
| Colors, font, background, other style | Style, then visual concept and code |
| Visual bugs, animation, implementation | Code |
| Only a review of the script, visual concept, or video | Review |
| Channel identity | Updating channel identity |
| Presets or the default style | Updating a style |

### Change impact

Revisit every affected downstream stage in order, with its approval. Never silently reuse outdated outputs.

- Brief or script changes can affect everything after them. A changed script needs new `bacaan.md`, `tts.md`, and voice or recording.
- Voice changes: with text-to-speech the engine takes the new times from `voice.json`; check that the visuals still fit. A new recording needs new manual timing.
- Visual concept changes need code changes.
- Style changes: update the video's `STYLE.md` and `style.tsx` together, then check the concept and code. Script and voice are unaffected.
- Channel identity changes apply to future videos only, unless asked.

### Legacy videos

A folder with only `spec.json`, or a `Video.tsx` that passes no `style` to `defineVideo`, is from an older engine. For `spec.json`, write a new `Video.tsx` from its `script.md` under a new video ID and keep the old video. Otherwise choose a style and update the code.

### Updating channel identity

Follow `../init/SKILL.md`. Change only what was asked, show the changes, and save after approval.

### Updating a style

Follow `../style/SKILL.md`. The default style is `Style default` in `SOUL.md`. Existing videos keep their own copy.

## Agents

The main agent talks to the user, holds the approvals, and does every stage except two:

- `motion-lab:video-coder` writes and fixes the code; the same one is kept for revisions.
- `motion-lab:reviewer` does every review; always a new one.

They see only the files and what you send them. Record what the user decides in the video's files, not only in the conversation.

## Approval and prerequisites

- Before a stage, read its guide and check that its inputs exist and are approved. A file existing does not mean it is approved.
- The user owns the creative decisions. Silence is not approval, and neither passing `check` nor a review verdict is creative approval.
- Skip a STOP only if the user explicitly asks; they may authorize several stages at once. Skipping a STOP does not skip the reviews; if one ends in `Perlu revisi`, stop there.
- A material change to an approved result needs approval again.

## Commands

```bash
npm --prefix <plugin-root>/engine run -s tts:setup -- <folder>
npm --prefix <plugin-root>/engine run -s voice -- ~/.motion-lab/videos/<id>
npm --prefix <plugin-root>/engine run -s check -- ~/.motion-lab/videos/<id>
npm --prefix <plugin-root>/engine run -s studio -- ~/.motion-lab/videos/<id>
npm --prefix <plugin-root>/engine run -s render -- ~/.motion-lab/videos/<id>
```

- `tts:setup`: installs or registers text-to-speech, once; see `../voice/SKILL.md`.
- `voice`: makes `voice.wav` and `voice.json` from `script.md` and `tts.md`, regenerating only changed sentences.
- `check`: validates the video; `check --sheet` also writes `sheet.html` with sampled frames.
- `studio`: plays the video in the browser. Run it in the background, give the address, and stop it when the user is done.
- `render`: renders the MP4, with sound if there is a `voice.json`.

Rules:

- If `engine/node_modules` is missing, ask before running `npm --prefix <plugin-root>/engine ci`.
- `check`, `studio`, and `render` refuse a voice that no longer matches `script.md` or `tts.md`; run `voice` again.
- Fix all errors before rendering. Render in the background, one video at a time, and wait; do not restart it for being slow.
- The old MP4 is replaced only on success. Never claim a render succeeded unless the command confirms it.

## Global rules

- Do not modify the plugin folder while producing a video.
- Move a video's object into the shared kit only if at least two videos use it and the user agrees.
- Do not read rendered images or videos unless the user asks or a stage requires it.
- Never invent technical facts, timings, approvals, or results. Flag what you cannot verify.
