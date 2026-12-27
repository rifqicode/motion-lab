# Skills

[← README](../README.md)

Each stage of a video is a skill. This page is an overview; the linked `SKILL.md` files are the full guides Claude follows.

## Using them

- **Full workflow:** ask for a video in your own words, or run `/motion-lab:motion-lab`. Claude goes through the stages and stops at each approval.
- **One stage:** run its command. It does only that stage, then names the next command. Claude does not start these commands by itself.

| # | Stage | Argument | Output | Stops for |
| --- | --- | --- | --- | --- |
| 1 | [init](#init) | what to change | `SOUL.md` | approval of the identity |
| 2a | [content-brief](#content-brief) | topic or video ID | brief in `script.md` | approval of the brief and style together |
| 2b | [style](#style) | video ID or preset name | `STYLE.md` | — (approved with the brief; on its own, approval of the style) |
| 3 | [script](#script) | video ID | `script.md`, `bacaan.md`, `tts.md` | approval of the reviewed script |
| 4 | [voice](#voice) | video ID | `voice.wav`, `voice.json` | approval of the voice |
| 5 | [visual-concept](#visual-concept) | video ID | `visual-concept.md` | approval of the reviewed concept |
| 6 | [code](#code) | video ID | `Video.tsx`, `style.tsx` | — (`check` must pass) |
| 7 | [render](#render) | video ID | `video.mp4` | approval of the video |

[review](#review) runs inside stages 3 and 5, and also has its own command.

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

Turns a topic into a brief: angle, one main takeaway, story flow, audience, depth, and target duration. Claude acts as a content consultant and shows how complete the brief is (`Kesiapan brief`) after each answer. Once the brief is clear, you also choose the [style](#style), and approve both together.

Needs: a complete `SOUL.md`.

Guide: [skills/content-brief/SKILL.md](../skills/content-brief/SKILL.md)

## style

Chooses, adjusts, creates, or saves the look of a video. For a new video this happens at the end of the content brief; run the command to change it later. It also works without a video, to manage presets. See [Styles](styles.md).

Guide: [skills/style/SKILL.md](../skills/style/SKILL.md)

## script

Writes the narration scene by scene and lists claims that still need checking under `Perlu dicek`. The same sentences go into three files:

| File | For |
| --- | --- |
| `script.md` | The script, with what happens in each sentence |
| `bacaan.md` | Reading aloud, with pauses and emphasis marked |
| `tts.md` | Text-to-speech, one numbered sentence per line |

The script is [reviewed](#review) before you see it for approval.

Needs: a confirmed brief.

Guide: [skills/script/SKILL.md](../skills/script/SKILL.md)

## voice

Makes the voice-over and measures when each sentence is spoken. Only changed sentences are generated again. See [Voice](voice.md) for engines and voices.

You can also record your own voice. Timing is then written by hand and the MP4 is silent, so you add the recording in a video editor.

Needs: an approved script.

Guides: [skills/voice/SKILL.md](../skills/voice/SKILL.md), [own recording](../skills/voice/recording.md)

## visual-concept

Plans what viewers see and saves it in `visual-concept.md`. Each scene is first drawn as text frames from start to end, then explained for the coder: purpose, layout, objects, transitions, and a table that ties each frame to a sentence. Older videos keep their concept in `script.md`. No code is written yet. The concept is [reviewed](#review) before you see it for approval.

Needs: an approved script, voice or timing, and `STYLE.md`.

Guide: [skills/visual-concept/SKILL.md](../skills/visual-concept/SKILL.md)

## code

Writes `Video.tsx` from the approved concept and fixes it until `check` reports no errors. A separate agent, `motion-lab:video-coder`, does this, so the code does not fill up the main conversation. It works from the files only, asks when the concept is unclear, and also makes later code fixes. Claude offers `studio` so you can watch the video in the browser. See [Engine](engine.md).

Needs: an approved visual concept and `STYLE.md`.

Guide: [skills/code/SKILL.md](../skills/code/SKILL.md), agent: [agents/video-coder.md](../agents/video-coder.md)

## render

Runs `check`, renders the MP4, and reports remaining warnings and open `Perlu dicek` items. It does not [review](#review) the video unless you ask. Tell Claude the scene or second to fix, if any. After you approve the video, a new or adjusted style can be saved as a preset.

Needs: `Video.tsx`.

Guide: [skills/render/SKILL.md](../skills/render/SKILL.md)

## review

Looks for reasons not to continue. A separate agent, `motion-lab:reviewer`, does every review with a clean context: it gets the video folder and the decisions you already made, not the conversation or the opinion of whoever made the work. It only reads and reports.

| Review | When | Verdict |
| --- | --- | --- |
| Script | Before you approve the script | `Siap jadi voice` or `Perlu revisi` |
| Concept | Before you approve the visual concept | `Siap jadi code` or `Perlu revisi` |
| Video | Only when you ask, on frames of the MP4 | `Layak tayang` or `Perlu revisi` |

Findings are `Blocker`, `Perbaikan`, or `Saran`, each with a place and a fix. Script and concept findings are fixed before you see the result; for a video you choose what to fix. The verdict is advice, and you still approve.

It cannot hear the voice or watch the motion, so check pronunciation, intonation, and smoothness yourself.

Run it alone with `/motion-lab:review <id> script`, `concept`, or `video`.

Guide: [skills/review/SKILL.md](../skills/review/SKILL.md), reviewer and criteria: [agents/reviewer.md](../agents/reviewer.md)

## Where files are saved

```text
~/.motion-lab/
  SOUL.md                  channel identity
  config.json              text-to-speech installation
  styles/<name>/           your style presets
  voices/<name>/           your VoxCPM voices
  videos/<id>/
    script.md              brief and script
    visual-concept.md      visual concept
    bacaan.md, tts.md      reading and text-to-speech copies
    voice/                 one audio file per sentence
    voice.wav, voice.json  voice-over and its timing
    STYLE.md, style.tsx, fonts/
    Video.tsx              video code
    assets/                optional
    video.mp4
```
