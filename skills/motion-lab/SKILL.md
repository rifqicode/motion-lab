---
name: motion-lab
description: Creates short vertical tech explainer videos (MP4, 9:16) from a topic, through a brief discussion, a narration script the user records, a visual concept, code written for that video, and a render. Use when the user asks for a video, Shorts/Reels/TikTok content, or an animated explanation of a backend or system design concept (in any language, e.g. "bikin video", "buatin konten"), and when the user wants to revise the script, visuals, timing, or style of an existing motion-lab video, or change the channel identity in SOUL.md.
---

# motion-lab

Turns a topic into a short explainer video. Every video has its own code and visuals; the engine provides themes, tools, checks, and rendering.

`<skill-dir>` below is the folder that contains this `SKILL.md`. The paths `engine/` and `references/` are relative to it. Read the guide for a stage when that stage starts, not all of them upfront.

## Language

These guides are in English, but the output is not necessarily:

- Talk to the user in the language they use.
- Write the narration and on-screen text in the language and tone set in `SOUL.md`.
- Keep the headings and field names of `SOUL.md`, `script.md`, `bacaan.md`, and `tts.md` exactly as shown in the templates, so existing files stay readable. Write their content in the user's language.

## User data

```text
~/.motion-lab/
  SOUL.md                  channel identity
  videos/<id>/script.md    brief, script, timing, and visual concept
  videos/<id>/bacaan.md    reading copy of the narration for the narrator
  videos/<id>/tts.md       the narration as text-to-speech should read it
  videos/<id>/voice.<ext>  the user's recording: wav, m4a, or mp3
  videos/<id>/Video.tsx    code of the video, may be split into more files in this folder
  videos/<id>/assets/      images for this video only, optional
  videos/<id>/<theme>.mp4  rendered video
```

Everything you produce is saved here, not in the skill folder or the currently open project. The only exception is `<skill-dir>/pengucapan.json`, the dictionary of TTS spellings shared by all videos.

## Creating a new video

1. **Channel identity.** Read `~/.motion-lab/SOUL.md`. If it is missing or incomplete, follow `references/init.md`.
2. **Brief.** Follow `references/content-brief.md` until it reaches 100%.
   **STOP: wait for the user to confirm the brief.**
3. **Script, reading copy, and TTS copy.** Follow `references/script-writer.md`.
   **STOP: wait for the user to approve the script.**
4. **Recording and timing.** Follow `references/recording.md`.
   **STOP: wait for the user's recording.**
5. **Visual concept.** Follow `references/visual-concept.md`.
   **STOP: wait for the user to approve the visual concept.**
6. **Code.** Follow `references/coding.md` until `check` passes without errors.
7. **Render**, then hand over the MP4 path, any remaining warnings, and the open "Perlu dicek" items. The engine does not add audio yet: say that the MP4 is silent, and that the user can add the recording in a video editor with both starting at 0.
   **STOP: wait for the user's review.** They only need to name the scene or second that needs fixing.

## Revising an existing video

Read the video's `script.md` and `Video.tsx` first, then start from the matching stage:

| What changes | Start from |
| --- | --- |
| Topic, audience, or takeaway | Brief |
| Narration or story order | Script, then a new recording |
| Only the recording | Recording and timing |
| Metaphor or screen layout | Visual concept |
| Visual bugs, timing, or motion | Code |

The stages after it still apply, including their STOP points. If it is unclear which video is meant, list `~/.motion-lab/videos/` and ask the user.

Old videos that only have a `spec.json` were made with a previous engine and cannot be rendered again. To revise one, write a new `Video.tsx` from its `script.md` under a new ID.

## Commands

```bash
npm --prefix <skill-dir>/engine run -s check -- ~/.motion-lab/videos/<id>
npm --prefix <skill-dir>/engine run -s render -- ~/.motion-lab/videos/<id>
```

- `check --sheet` also saves `sheet.html` with sampled frames for the user to look at.
- If `engine/node_modules` is missing, ask the user before running `npm --prefix <skill-dir>/engine ci`.
- Run renders in the background and wait for them to finish. Do not restart one just because it is slow, and do not render several videos at once.
- `render` refuses a video that still has errors. The previous MP4 is replaced only after a successful render.

## Rules

- Do not change the skill folder while making a video, except to add or correct spellings in `pengucapan.json`. Objects the kit lacks are built in the video's own folder.
- Move an object into the kit only when at least 2 videos use it and the user agrees.
- Do not skip a STOP point unless the user clearly asks you to.
- Do not read rendered images or videos unless the user asks, because they cost many tokens. Rely on `check`.
- Do not claim that a video looks good or is ready to upload. Say what was checked and let the user judge.
