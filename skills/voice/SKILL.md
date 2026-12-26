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

Turns the approved script into a voice-over with text-to-speech. The engine measures when every sentence is spoken.

**Input:** the approved `script.md` and `tts.md` in `~/.motion-lab/videos/<id>/`.
**Output:** `voice.wav` and `voice.json` in the same folder, approved by the user.

If the user records their own voice, follow `../voice/recording.md` instead.

## First use

If `voice` reports that TTS is not set up:

1. Ask the user where to install it, or where an existing installation is. A new one takes about 650 MB and needs 1.2 GB of free space during the installation. Mention the license of the model: https://huggingface.co/Supertone/supertonic-3/blob/main/LICENSE
2. **STOP:** Wait for their permission and the folder.
3. Run `tts:setup` with that folder. If it reports that `uv`, `ffmpeg`, or `ffprobe` is missing, let the user install it.

## Making the voice

1. Run `voice` from `../motion-lab/SKILL.md`. It uses the voice the video already has, or else `M1`. Pass `--voice <name>` when `SOUL.md`, the brief, or the user names another one.
2. If sentences fail, run it again; sentences that succeeded are reused. If the same sentence fails 3 times, show the error to the user. A different spelling in `tts.md` may help, but changing the words needs a new script approval.
3. If it refuses a file that it did not make, do not delete that file. It may be the user's own recording, so ask first.

Give the user the path of `voice.wav`, its duration, and the time of each scene. You cannot hear it: do not claim that the pronunciation or pacing is right.

**STOP:** Wait for the user to listen and approve the voice. Changes to the narration after this point move the visuals.

## Corrections

- **A term sounds wrong:** fix its spelling in `tts.md`, then run `voice` again.
- **Another voice:** run `voice` with `--voice <name>`.
- **Different words:** go back to `../script/SKILL.md`.

Every new version must be approved again.

## Timing

`voice.json` is the only source of timing. Never edit it, and do not write a `Timing` section in `script.md`.

- `scenes[].start` and `end`, and the `start` and `end` of each sentence, are in seconds from the start of `voice.wav`.
- The time inside a scene is the time of the sentence minus the `start` of its scene.

Once the voice is approved, continue with `../visual-concept/SKILL.md`.
