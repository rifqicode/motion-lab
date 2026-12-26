---
name: motion-lab
description: 'Creates short vertical tech explainer videos (MP4, 9:16) from a topic through a collaborative workflow: channel identity, content brief, narration script, voice-over (text-to-speech or the user''s recording), visual concept, video code, and rendering. Visual preferences are saved as reusable style presets. Use when the user asks to create a video, Shorts/Reels/TikTok content, or an animated explanation of a backend or system design concept (in any language, e.g. "bikin video", "buatin konten"), when revising an existing Motion Lab video''s script, visuals, timing, or code, when creating or changing the channel identity in SOUL.md, or when creating or changing a visual style or style preset (STYLE.md).'
---

# motion-lab

Turns a topic into a short explainer video through a collaborative, staged production workflow.

Every video has its own code, visuals, and style. The user's preferences live in two documents: `SOUL.md` (who the channel is for and how it speaks) and `STYLE.md` (how a video looks, saved as presets). The engine provides tools, validation, and rendering.

`<skill-dir>` below refers to the folder containing this `SKILL.md`.

The `engine/`, `references/`, and `presets/` directories are relative to `<skill-dir>`.

Read each stage's reference guide only when that stage begins. Do not read all reference guides upfront.

## Language

The reference guides are written in English, but the output language depends on the user and channel identity.

- Talk to the user in the language they use.
- Write narration and on-screen text in the language and tone defined in `SOUL.md`.
- Keep the headings and field names of `SOUL.md`, `STYLE.md`, `script.md`, `bacaan.md`, and `tts.md` exactly as defined in their templates.
- Write the content inside those sections in the user's language.
- Keep technical terms in their commonly recognized form unless the channel's language conventions require otherwise.

## User data

All video production data is stored under `~/.motion-lab/`, not in the skill folder or the currently open project.

```text
~/.motion-lab/
  SOUL.md                  channel identity
  config.json              location of the TTS installation, written by tts:setup
  styles/<name>/           the user's style presets: STYLE.md, style.tsx, fonts/
  videos/<id>/
    script.md              brief, script, visual concept, and timing of an own recording
    bacaan.md              reading copy of the narration
    tts.md                 text-to-speech narration copy
    voice/                 one audio file per sentence, made by the voice command
    voice.wav              voice-over made by the voice command
    voice.json             timing of that voice-over; the engine reads it
    voice.<ext>            or the user's own recording: wav, m4a, or mp3, without voice.json
    STYLE.md               visual preferences of this video
    style.tsx              their implementation
    fonts/                 font files of the style, with their licenses
    Video.tsx              video entry point; may be split into more files
    assets/                assets used by this video only (optional)
    video.mp4              rendered video

<skill-dir>/
  SKILL.md
  references/
  engine/
  presets/<name>/          built-in style presets, only read
  pengucapan.json          shared TTS pronunciation dictionary
```

The pronunciation dictionary is the only shared production file that may be updated while making a video.

Do not save video-specific files in the skill folder or the currently open project.

## Workflow

### Creating a new video

Follow these stages in order:

1. **Channel identity**
   - Read `~/.motion-lab/SOUL.md`.
   - If it is missing or incomplete, follow `references/init.md`.
   - If it already exists and is complete, use it as the channel's editorial and language reference.

2. **Content brief**
   - Follow `references/content-brief.md` until the brief reaches 100%.
   - The brief must clearly establish the topic, audience, content angle, and takeaway.
   - **STOP:** Wait for the user to confirm the brief.

3. **Script, reading copy, and TTS copy**
   - Follow `references/script-writer.md`.
   - Produce the narration script, `bacaan.md`, and `tts.md` as defined in the guide.
   - **STOP:** Wait for the user to approve the script.

4. **Voice and timing**
   - Default: text-to-speech. Follow `references/voice.md`.
   - Only if the user wants to use their own voice, in `SOUL.md` or for this video: follow `references/recording.md` instead.
   - **STOP:** Wait for the user to approve the generated voice, or to provide their recording. With an own recording, they may explicitly choose to continue with estimated timing.

5. **Visual concept**
   - First choose the style of this video, following `references/style.md`, so that the video folder has an approved `STYLE.md`.
   - Follow `references/visual-concept.md`.
   - Design the visual storytelling based on the approved script, voice timing, audience, channel identity, and style.
   - **STOP:** Wait for the user to approve the visual concept.

6. **Video implementation**
   - Follow `references/coding.md`.
   - Implement the approved visual concept in the video's own directory.
   - Run the engine's validation command and resolve all errors.
   - Offer `studio`, so the user can play the video before it is rendered.
   - Do not render while validation reports errors.

7. **Render and handover**
   - Render the video after validation passes.
   - Follow the render handover requirements below.
   - **STOP:** Wait for the user's review.
   - Once the user approves the video, and its style is new or adjusted, offer to save it as a preset (`references/style.md`).

### Revising an existing video

Before changing an existing video:

1. Identify the video directory under `~/.motion-lab/videos/`.
2. Read its `script.md`, `STYLE.md`, and `Video.tsx`.
3. Read additional files only when needed to understand the requested change.
4. Identify the earliest production stage affected by the request.
5. Follow that stage's reference guide and all relevant downstream stages.

Use this table to determine where to resume:

| Requested change | Start from |
| --- | --- |
| Topic, audience, angle, or takeaway | Content brief |
| Narration or story order | Script |
| Only the voice, pronunciation, or recording | Voice and timing |
| Visual approach, layout, or scene composition | Visual concept |
| Style of this video, such as colors, font, or background | Style (`references/style.md`), then visual concept and code |
| Visual bugs, animation, or implementation details | Code |
| Channel-wide identity | Channel identity |
| Presets or the default style | Updating a style |

Do not repeat unaffected stages unnecessarily.

All downstream stages affected by a change must be revisited in order. Respect their approval gates.

If it is unclear which video the user means, list the available directories under `~/.motion-lab/videos/` and ask the user to identify the intended video.

#### Legacy videos

Videos that only contain a `spec.json` were created with a previous engine and cannot be rendered again directly.

To revise one, use its existing `script.md` as the source of truth and create a new `Video.tsx` under a new video ID.

A `Video.tsx` that does not pass a `style` to `defineVideo` is also from a previous engine. Choose a style for it and update its code.

Do not overwrite or delete the legacy video or its MP4.

### Updating channel identity

When the user wants to create or change the channel identity:

1. Read the existing `~/.motion-lab/SOUL.md`, if available.
2. Follow `references/init.md`.
3. Preserve existing values unless the user explicitly requests changes.
4. Show the proposed changes and wait for approval.
5. Save the updated `SOUL.md` only after approval.

Channel identity changes apply to future production decisions. They do not automatically modify existing videos.

### Updating a style

When the user wants to create or change a preset, follow `references/style.md`. To change the default style, update `Style default` in `SOUL.md` as described above.

Existing videos keep their own copy of the style. Changing one of them is a separate video revision.

## Execution rules

### Stage prerequisites

Before starting any production stage:

1. Read that stage's reference guide.
2. Verify that all required inputs from previous stages exist.
3. Verify that required inputs are approved or finalized.
4. Resolve missing or incomplete information before proceeding.

The visual concept needs the video's approved `STYLE.md`. The code stage also needs the approved visual concept; it writes `style.tsx` if the video does not have one yet.

Never assume a stage is complete just because its output file exists.

A file may contain an unfinished draft, an outdated version, or content that has not been approved.

Use the actual file contents and the user's latest decisions as the source of truth.

### Change impact

When the user requests a revision, determine which downstream stages are affected.

Examples:

- **Brief changes:** May affect the script, voice, timing, visual concept, and code.
- **Script changes:** Require an updated reading copy, TTS copy, new voice or recording, updated timing, and potentially a revised visual concept and code.
- **Voice changes:** With text-to-speech, the engine takes the new times from `voice.json`; check that the visuals still fit. A new own recording requires new manual timing, and may affect the visual concept and code.
- **Visual concept changes:** Require corresponding code changes.
- **Style changes:** Update the video's `STYLE.md` and `style.tsx` together, then check that the visual concept and code still fit. Script and voice are not affected.
- **Code-only changes:** Do not require repeating earlier stages unless the implementation reveals a conflict with an approved decision.
- **Channel identity changes:** Affect future production decisions. Existing videos change only when explicitly requested.

Do not silently reuse outdated downstream outputs after an upstream change.

### Approval gates

The user owns the final creative decisions.

- Present decisions and recommendations clearly.
- Do not treat silence as approval.
- Do not skip a STOP point unless the user explicitly asks you to.
- A user may explicitly authorize multiple stages to proceed without intermediate approvals.
- When the user requests a change after approval, update the affected stage and obtain approval again where the change materially affects the approved result.

Technical validation does not replace creative approval.

## Commands

Run commands from the skill's engine directory context using the following commands:

```bash
npm --prefix <skill-dir>/engine run -s tts:setup -- <folder>
npm --prefix <skill-dir>/engine run -s voice -- ~/.motion-lab/videos/<id>
npm --prefix <skill-dir>/engine run -s check -- ~/.motion-lab/videos/<id>
npm --prefix <skill-dir>/engine run -s studio -- ~/.motion-lab/videos/<id>
npm --prefix <skill-dir>/engine run -s render -- ~/.motion-lab/videos/<id>
```

What they do:

- `tts:setup`: Installs text-to-speech in a folder, or registers an existing installation. Needed once; see `references/voice.md`.
- `voice`: Makes `voice.wav` and `voice.json` from `script.md` and `tts.md`. Only changed sentences are generated again.
- `studio`: Plays the video with its sound in the browser. It keeps running, so start it in the background, give the user the printed address, and stop it when they are done.
- `render`: Renders the MP4, with sound if there is a `voice.json`.
- `check`: Validates the video's implementation.
- `check --sheet`: Also generates `sheet.html` containing sampled frames for inspection.

Execution rules:

- If `engine/node_modules` is missing, ask the user before running `npm --prefix <skill-dir>/engine ci`.
- Resolve all validation errors before rendering.
- `check`, `studio`, and `render` refuse a voice that no longer matches `script.md` or `tts.md`. Run `voice` again.
- Do not restart a render just because it takes time.
- Run renders in the background and wait for them to finish.
- Do not render multiple videos simultaneously.
- The previous MP4 is replaced only after a successful render.
- Never claim a render succeeded unless the command confirms success.

## Render handover

After a successful render, report:

1. The rendered MP4 path.
2. Whether rendering completed successfully.
3. The validation result from `check`.
4. Any remaining warnings.
5. Any unresolved `Perlu dicek` items.
6. The audio status and next step.

Explain the audio status that applies:

- **With `voice.json`:** The MP4 already contains the voice-over.
- **With an own recording or estimated timing:** The MP4 is silent. The user can add their recording using a video editor, with both the video and the recording starting at 0.

Do not claim that the video looks good, is polished, or is ready to upload.

Report what was technically checked and let the user judge the final visual result.

**STOP:** Wait for the user's review. The user only needs to identify the scene or second that needs fixing.

## Global rules

- Do not modify the skill folder while producing a video, except to add or correct spellings in `pengucapan.json`.
- Do not move video-specific objects into the shared engine kit without both conditions:
  1. At least two videos use the object.
  2. The user explicitly agrees to move it.
- Keep each video's code and assets inside its own video directory.
- Do not read rendered images or videos unless the user asks or the relevant stage explicitly requires visual inspection. Prefer engine validation and `check --sheet` where appropriate.
- Do not invent missing technical facts, recording timings, approvals, or production results.
- If a technical or creative decision cannot be verified, flag it clearly instead of silently assuming.
- Keep the user informed about meaningful decisions, blockers, and changes to the production workflow.
