---
name: render
description: 'Motion Lab stage: render the MP4, review it, and hand it over.'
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

After a successful render, do the video review in `../review/SKILL.md`. Then report:

1. The rendered MP4 path.
2. Whether rendering completed successfully.
3. The validation result from `check`.
4. Any remaining warnings.
5. Any unresolved `Perlu dicek` items.
6. The review result: verdict, findings, and what was not checked.
7. The audio status and next step.

Explain the audio status that applies:

- **With `voice.json`:** The MP4 already contains the voice-over.
- **With an own recording or estimated timing:** The MP4 is silent. The user can add their recording using a video editor, with both the video and the recording starting at 0.

Say the video is fit to publish only if the review's verdict is `Layak tayang`, and name what it did not check. Do not add praise of your own; the user judges the final result.

**STOP:** Wait for the user to approve the video or choose what to fix. For problems the review missed, the user only needs to identify the scene or second.
