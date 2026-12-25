# Voice and timing

Turns the approved script into a voice-over with text-to-speech. The engine measures when every sentence is spoken.

**Input:** the approved `script.md` and `tts.md` in `~/.motion-lab/videos/<id>/`.
**Output:** `voice.wav` and `voice.json` in the same folder, approved by the user.

If the user records their own voice, follow `recording.md` instead.

## First use

If `voice` reports that TTS is not set up:

1. Ask the user where to install it, or where an existing installation is. A new one takes about 650 MB and needs 1.2 GB of free space during the installation. Mention the license of the model: https://huggingface.co/Supertone/supertonic-3/blob/main/LICENSE
2. **STOP:** Wait for their permission and the folder.
3. Run `tts:setup` with that folder. If it reports that `uv`, `ffmpeg`, or `ffprobe` is missing, let the user install it.

## Making the voice

1. Run `voice` from `SKILL.md`. It uses the voice the video already has, or else `M1`. Pass `--voice <name>` when `SOUL.md`, the brief, or the user names another one.
2. If sentences fail, run it again; sentences that succeeded are reused. If the same sentence fails 3 times, show the error to the user. A different spelling in `tts.md` may help, but changing the words needs a new script approval.
3. If it refuses a file that it did not make, do not delete that file. It may be the user's own recording, so ask first.

Give the user the path of `voice.wav`, its duration, and the time of each scene. You cannot hear it: do not claim that the pronunciation or pacing is right.

**STOP:** Wait for the user to listen and approve the voice. Changes to the narration after this point move the visuals.

## Corrections

- **A term sounds wrong:** fix its spelling in `tts.md` and `pengucapan.json`, then run `voice` again.
- **Another voice:** run `voice` with `--voice <name>`.
- **Different words:** go back to `script-writer.md`.

Every new version must be approved again.

## Timing

`voice.json` is the only source of timing. Never edit it, and do not write a `Timing` section in `script.md`.

- `scenes[].start` and `end`, and the `start` and `end` of each sentence, are in seconds from the start of `voice.wav`.
- The time inside a scene is the time of the sentence minus the `start` of its scene.

Once the voice is approved, continue with `visual-concept.md`.
