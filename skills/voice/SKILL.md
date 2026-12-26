---
name: voice
description: 'Motion Lab stage: make the voice-over, or time the own recording.'
argument-hint: '[video id]'
disable-model-invocation: true
---

# Voice and timing

`<plugin-root>` is the `../..` folder. Paths starting with `../` are relative to this skill's folder.

## When run as `/motion-lab:voice`

Skip this section if you are reading this file as part of the full workflow.

Run only this stage for: $ARGUMENTS

1. Read `../motion-lab/SKILL.md` for the shared rules.
2. The argument is a video ID. With no argument, list `~/.motion-lab/videos/` and ask which one. If there are no videos, ask the user to run `/motion-lab:content-brief` first.
3. Required input: the approved script in `script.md`, and `tts.md`. A file existing does not mean it is approved; ask if unsure. If they are missing, ask the user to run `/motion-lab:script <id>` first.
4. If this stage already has output, treat the request as a revision and follow "Change impact" in `../motion-lab/SKILL.md`.
5. Stop when the voice or timing is approved, even if the guide says to continue. Name the next command: `/motion-lab:style <id>`.

## Guide

Turns the approved script into a text-to-speech voice-over with measured sentence times. For an own voice follow `../voice/recording.md` instead.

**Input:** approved `script.md` and `tts.md` in `~/.motion-lab/videos/<id>/`. **Output:** approved `voice.wav` and `voice.json`.

## First use

If `voice` reports that TTS is not set up, ask where to install it or where an installation is. A new one takes about 650 MB and needs 1.2 GB free while installing; mention the model license: https://huggingface.co/Supertone/supertonic-3/blob/main/LICENSE. **STOP** for permission and the folder, then run `tts:setup`. If `uv`, `ffmpeg`, or `ffprobe` is missing, let the user install it.

## Making the voice

- Run `voice` (see `../motion-lab/SKILL.md`). It keeps the video's voice, else `M1`; pass `--voice <name>` when `SOUL.md`, the brief, or the user names another.
- If sentences fail, run it again; finished ones are reused. After 3 failures of a sentence, show the error. Changing its words needs script approval.
- If it refuses a file it did not make, do not delete it (it may be the user's recording); ask.

Give the path of `voice.wav`, its duration, and each scene's time. If it misses the brief's `Target durasi` by much, say so and offer to change scope or target. You cannot hear it, so do not claim pronunciation or pacing is right. **STOP** for approval.

## Corrections

A wrong-sounding term: keep the normal spelling; respell it in `tts.md` only if the user asks, then run `voice` again. Another voice: `--voice <name>`. Other words: `../script/SKILL.md`. Each new version needs approval.

## Timing

`voice.json` is the only source of timing: never edit it or write a `Timing` section. Times are seconds from the start of `voice.wav`; time inside a scene is sentence time minus scene `start`.

After approval, continue with `../visual-concept/SKILL.md`.
