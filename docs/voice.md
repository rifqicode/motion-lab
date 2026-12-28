# Voice

[← README](../README.md)

The `voice` command speaks every sentence of `tts.md`, joins them into `voice.wav`, and writes their times to `voice.json`. The video takes its timing from that file.

```bash
npm --prefix engine run voice -- <video-folder> [--engine supertonic|voxcpm] [--voice <name>]
```

## Engines

| | Supertonic (default) | VoxCPM2 |
| --- | --- | --- |
| Runs on | Your machine | A Google Colab T4 GPU |
| Setup | `tts:setup`, about 650 MB | `colab` CLI and a login |
| Default voice | `M1` | `confident` |
| Custom voice | No | Yes, from a reference recording |
| Privacy and cost | Narration stays local | Narration is uploaded to Google; uses Colab compute units |

Installation: [SETUP.md](../SETUP.md).

A video keeps its engine and voice until you pass `--engine` or `--voice`. Switching either one generates every sentence again.

### Colab session

VoxCPM2 uses one session, `motion-lab-voxcpm2`. It **stays running after the command ends**, also after Ctrl+C or an error, so the next run does not download the model again. Stop it when you are done:

```bash
colab sessions
colab stop -s motion-lab-voxcpm2
```

## VoxCPM voices

Bundled voices are in `engine/tts/voices/`: `confident` (the default) and `soft`.

To add your own, create `~/.motion-lab/voices/<name>/` with:

- `ref.wav`: a recording of the voice
- `ref.txt`: the words spoken in it

Then pass `--engine voxcpm --voice <name>`. Names use lowercase letters, digits, and `-`. Your voice is used instead of a bundled one with the same name. Only use a recording of someone who agreed to it.

## Changing the narration

Each sentence has an ID made of its scene and sentence number:

```text
01-1 | Pernah kepikiran nggak, kenapa query bisa lambat?
01-2 | Padahal datanya cuma sedikit.
```

- The IDs in `tts.md` must match the `Narasi` tables in `script.md`, in the same order.
- Finished sentences are kept in `voice/`. Running `voice` again generates only new or changed ones.
- If some sentences fail, `voice.wav` and `voice.json` stay unchanged. Run it again; the finished sentences are reused.
- Do not edit `voice.json`.
- `voice` never overwrites audio it did not make. Move or delete that file first.

## Own recording

Record from `bacaan.md` and save the file in the video folder as `voice.wav`, `voice.m4a`, or `voice.mp3`. The engine does not add it to the video: timing is written by hand and the MP4 is silent. See the [recording guide](../skills/voice/recording.md).

## Common errors

| Message | What to do |
| --- | --- |
| `TTS is not set up` | Run `tts:setup` |
| `Unknown voice` | Pick one of the voices it lists |
| `tts.md does not match script.md` | Make the sentence IDs the same in both files |
| `The voice is out of date` | Run `voice` again |
| `was not made by voice` | Move or delete the named file |
| `colab is not installed` | Follow step 4 of [SETUP.md](../SETUP.md) |
