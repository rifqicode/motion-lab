# Skills

[← README](../README.md)

Each stage of a video is a skill. This page is an overview; the linked `SKILL.md` files are the full guides Claude follows.

## Using them

- **Full workflow:** ask for a video in your own words, or run `/motion-lab:motion-lab`. Claude goes through the stages and stops at each approval.
- **One stage:** run its command. It does only that stage, then names the next command. Claude does not start these commands by itself.

| # | Stage | Argument | Output | Stops for |
| --- | --- | --- | --- | --- |
| 1 | [init](#init) | what to change | `SOUL.md` | approval of the identity |
| 2 | [content-brief](#content-brief) | topic or video ID | brief in `script.md` | confirmation of the brief |
| 3 | [script](#script) | video ID | `script.md`, `bacaan.md`, `tts.md` | approval of the script |
| 4 | [voice](#voice) | video ID | `voice.wav`, `voice.json` | approval of the voice |
| 5a | [style](#style) | video ID or preset name | `STYLE.md` | approval of the style |
| 5b | [visual-concept](#visual-concept) | video ID | concept in `script.md` | approval of the concept |
| 6 | [code](#code) | video ID | `Video.tsx`, `style.tsx` | — (`check` must pass) |
| 7 | [render](#render) | video ID | `video.mp4` | your review |

Without a video ID, the stage commands list your videos and ask which one; `style` first asks whether it is for a video or a preset.

## motion-lab

Runs the whole workflow and holds the rules all stages share: language, file locations, approvals, and commands. It also handles revisions by resuming at the earliest stage a change affects:

| Change | Resumes at |
| --- | --- |
| Topic, audience, angle, takeaway, duration | content-brief |
| Narration or story order | script |
| Voice or pronunciation | voice |
| Layout or visual approach | visual-concept |
| Colors, font, background | style |
| Animation or visual bugs | code |

Guide: [skills/motion-lab/SKILL.md](../skills/motion-lab/SKILL.md)

## init

Creates or changes `~/.motion-lab/SOUL.md`, the identity of your channel: audience, tone, opening and closing patterns, things to avoid, usual duration, narrator voice, and default style. Claude asks one question at a time.

Run it once before the first video. Changes apply to future videos only.

Guide: [skills/init/SKILL.md](../skills/init/SKILL.md)

## content-brief

Turns a topic into a brief: angle, one main takeaway, story flow, audience, depth, and target duration. Claude acts as a content consultant and shows how complete the brief is (`Kesiapan brief`) after each answer.

Needs: a complete `SOUL.md`.

Guide: [skills/content-brief/SKILL.md](../skills/content-brief/SKILL.md)

## script

Writes the narration scene by scene and lists claims that still need checking under `Perlu dicek`. The same sentences go into three files:

| File | For |
| --- | --- |
| `script.md` | The script, with what happens in each sentence |
| `bacaan.md` | Reading aloud, with pauses and emphasis marked |
| `tts.md` | Text-to-speech, one numbered sentence per line |

Needs: a confirmed brief.

Guide: [skills/script/SKILL.md](../skills/script/SKILL.md)

## voice

Makes the voice-over and measures when each sentence is spoken. Only changed sentences are generated again. See [Voice](voice.md) for engines and voices.

You can also record your own voice. Timing is then written by hand and the MP4 is silent, so you add the recording in a video editor.

Needs: an approved script.

Guides: [skills/voice/SKILL.md](../skills/voice/SKILL.md), [own recording](../skills/voice/recording.md)

## style

Chooses, adjusts, creates, or saves the look of a video. It also works without a video, to manage presets. See [Styles](styles.md).

Guide: [skills/style/SKILL.md](../skills/style/SKILL.md)

## visual-concept

Plans what viewers see: approach, layout, objects, transitions, and a table that ties each visual event to a sentence. No code is written yet.

Needs: an approved script, voice or timing, and `STYLE.md`.

Guide: [skills/visual-concept/SKILL.md](../skills/visual-concept/SKILL.md)

## code

Writes `Video.tsx` from the approved concept and fixes it until `check` reports no errors. Claude offers `studio` so you can watch the video in the browser. See [Engine](engine.md).

Needs: an approved visual concept and `STYLE.md`.

Guide: [skills/code/SKILL.md](../skills/code/SKILL.md)

## render

Runs `check`, renders the MP4, and reports remaining warnings and open `Perlu dicek` items. Tell Claude the scene or second to fix, if any. After you approve the video, a new or adjusted style can be saved as a preset.

Needs: `Video.tsx`.

Guide: [skills/render/SKILL.md](../skills/render/SKILL.md)

## Where files are saved

```text
~/.motion-lab/
  SOUL.md                  channel identity
  config.json              text-to-speech installation
  styles/<name>/           your style presets
  voices/<name>/           your VoxCPM voices
  videos/<id>/
    script.md              brief, script, and visual concept
    bacaan.md, tts.md      reading and text-to-speech copies
    voice/                 one audio file per sentence
    voice.wav, voice.json  voice-over and its timing
    STYLE.md, style.tsx, fonts/
    Video.tsx              video code
    assets/                optional
    video.mp4
```
