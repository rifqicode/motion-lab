# Setup on a new machine

Linux or macOS. The VoxCPM engine needs the `colab` CLI, which does not run on Windows.

## 1. Tools

- Node.js 22.18 or newer
- [uv](https://docs.astral.sh/uv/)
- `ffmpeg` and `ffprobe`

## 2. Plugin

Clone or copy this repository, then run these from its folder:

```bash
npm --prefix engine ci
mkdir -p ~/.claude/skills
ln -s "$PWD" ~/.claude/skills/motion-lab
```

Restart Claude Code. `/motion-lab:content-brief` should be listed.

## 3. Voice engine: Supertonic (local, default)

About 650 MB, 1.2 GB free while installing. Model license: https://huggingface.co/Supertone/supertonic-3/blob/main/LICENSE

```bash
npm --prefix engine run tts:setup -- <install-folder>
```

## 4. Voice engine: VoxCPM2 (Colab T4)

The narration is uploaded to Google and each run uses Colab compute units.

```bash
uv tool install --python 3.12 google-colab-cli==0.8.1
colab sessions   # log in once: open the printed URL, paste the code
```

Then:

```bash
npm --prefix engine run voice -- <video-folder> --engine voxcpm
```

The voices `confident` (the default) and `soft` are included. To add your own, put `ref.wav` and `ref.txt` (the words spoken in it) in `~/.motion-lab/voices/<name>/` and pass `--voice <name>`.

The Colab session stays running after a run, so the next one starts faster. Stop it when you are done: `colab stop -s motion-lab-voxcpm2`.

## 5. Existing videos (optional)

Copy `~/.motion-lab/videos/` and `~/.motion-lab/SOUL.md` from the old machine. Do not copy `~/.motion-lab/config.json`; it holds paths of that machine, and step 3 writes a new one.
