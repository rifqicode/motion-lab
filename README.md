# Motion Lab

A Claude Code plugin that turns a topic into a short vertical tech explainer video (MP4, 1080 x 1920). You make the creative decisions; Claude writes the script, voice-over, visuals, and code with you, one stage at a time.

## How it works

```text
init ─► content-brief + style ─► script ─► voice ─► visual-concept ─► code ─► render ─► video.mp4
(once)                           review                 review                review
```

Claude reviews the script before it becomes a voice, the visual concept before it becomes code, and the finished video before you publish it. Stages that need a creative decision stop for your approval. Channel identity (`SOUL.md`) is made once and reused by every video.

## Quick start

You need Node.js 22.18+, [uv](https://docs.astral.sh/uv/), `ffmpeg`, and `ffprobe`. From this folder:

```bash
npm --prefix engine ci
mkdir -p ~/.claude/skills
ln -s "$PWD" ~/.claude/skills/motion-lab
npm --prefix engine run tts:setup -- <install-folder>
```

Restart Claude Code, then ask for a video ("bikin video tentang database index") or start with a stage:

```text
/motion-lab:init
/motion-lab:content-brief database index
```

Full instructions, including the Colab voice engine: [SETUP.md](SETUP.md).

## Documentation

| Topic | What is in it |
| --- | --- |
| [Setup](SETUP.md) | Installing on a new machine |
| [Skills](docs/skills.md) | What each stage does, needs, and produces |
| [Engine](docs/engine.md) | Commands, the video kit, checks, and rendering |
| [Voice](docs/voice.md) | Text-to-speech engines, voices, and timing |
| [Styles](docs/styles.md) | Built-in presets and making your own |

### Skills

| Command | Purpose |
| --- | --- |
| [`/motion-lab:motion-lab`](docs/skills.md#motion-lab) | The full workflow, from topic to MP4 |
| [`/motion-lab:init`](docs/skills.md#init) | Channel identity |
| [`/motion-lab:content-brief`](docs/skills.md#content-brief) | Angle, takeaway, and story flow; then the style |
| [`/motion-lab:style`](docs/skills.md#style) | Colors, fonts, and look |
| [`/motion-lab:script`](docs/skills.md#script) | Narration |
| [`/motion-lab:voice`](docs/skills.md#voice) | Voice-over and timing |
| [`/motion-lab:visual-concept`](docs/skills.md#visual-concept) | What happens on screen |
| [`/motion-lab:code`](docs/skills.md#code) | Video code |
| [`/motion-lab:render`](docs/skills.md#render) | Final MP4 |
| [`/motion-lab:review`](docs/skills.md#review) | Review of a script, visual concept, or finished video |

## Project structure

```text
.claude-plugin/   plugin manifest
skills/           one guide per stage, read by Claude
agents/           the video coder and the independent reviewer
engine/           commands, video kit, and text-to-speech
presets/          built-in visual styles
docs/             documentation
```

Your videos, styles, and channel identity are in `~/.motion-lab/`, not in this repository.
