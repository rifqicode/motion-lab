---
name: render
description: 'Motion Lab stage: render the MP4 and hand it over.'
argument-hint: '[video id]'
disable-model-invocation: true
---

# Render

`<plugin-root>` is the `../..` folder. Paths starting with `../` are relative to this skill's folder.

## When run as `/motion-lab:render`

Skip this section if you are reading this file as part of the full workflow.

Run only this stage for: $ARGUMENTS

1. Read `../motion-lab/SKILL.md` for the shared rules.
2. The argument is a video ID. With no argument, list `~/.motion-lab/videos/` and ask which one. If there are no videos, ask the user to run `/motion-lab:content-brief` first.
3. Required input: `Video.tsx` in the video folder. If it is missing, ask the user to run `/motion-lab:code <id>` first.
4. Run `check`, then `render`, as described in "Commands" in `../motion-lab/SKILL.md`. Do not render while `check` reports errors.
5. Follow "Render handover" below, including its STOP point. After approval, offer to save a new or adjusted style as a preset.

## Render handover

After a successful render, if `Video.tsx` sets `intro`, make the thumbnail with `npm --prefix <plugin-root>/engine run -s thumbnail -- ~/.motion-lab/videos/<id>`. Then report the following. Do not start a video review; the user can ask for one with `/motion-lab:review <id> video`.

1. The rendered MP4 path, and the `thumbnail.png` path if made.
2. Whether rendering completed successfully.
3. The validation result from `check`.
4. Any remaining warnings.
5. Any unresolved `Perlu dicek` items.
6. The audio status and next step.

Explain the audio status that applies:

- **With `voice.json`:** The MP4 already contains the voice-over.
- **With an own recording or estimated timing:** The MP4 is silent. The user can add their recording using a video editor, with both the video and the recording starting at 0.

Do not say the video is fit to publish, and do not add praise of your own; the user judges the final result.

**STOP:** Wait for the user to approve the video or choose what to fix. For a problem, the user only needs to identify the scene or second.
