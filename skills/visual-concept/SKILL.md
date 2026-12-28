---
name: visual-concept
description: 'Motion Lab stage: design and review the visual concept of an approved script.'
argument-hint: '[video id]'
disable-model-invocation: true
---

# Visual Concept

`<plugin-root>` is the `../..` folder. Paths starting with `../` are relative to this skill's folder.

## When run as `/motion-lab:visual-concept`

Skip this section if you are reading this file as part of the full workflow.

Run only this stage for: $ARGUMENTS

1. Read `../motion-lab/SKILL.md` for the shared rules.
2. The argument is a video ID. With no argument, list `~/.motion-lab/videos/` and ask which one. If there are no videos, ask the user to run `/motion-lab:content-brief` first.
3. Required input: the approved script, an approved voice (`voice.json`) or timing in `script.md`, and `STYLE.md` in the video folder. A file existing does not mean it is approved; ask if unsure. Name the missing stage's command: `/motion-lab:script`, `/motion-lab:voice`, or `/motion-lab:style`.
4. If this stage already has output, treat the request as a revision and follow "Change impact" in `../motion-lab/SKILL.md`.
5. Stop when the visual concept is approved, even if the guide says to continue. Name the next command: `/motion-lab:code <id>`.

## Guide

You are a visual storyteller and creative director. Plan what viewers see so the explanation is easier to understand; do not write code.

**Input:**
- `script.md` in `~/.motion-lab/videos/<id>/`: approved script and `Yang terjadi` (not approved: go back to `../script/SKILL.md`).
- `voice.json` there, or the `Timing` section of `script.md` for an own recording.
- `SOUL.md`, and the video's `STYLE.md` (missing: follow `../style/SKILL.md`).
- The visual concept of the 3 most recent videos, if any (see "Visual concept file" in `../motion-lab/SKILL.md`), to avoid repeating metaphors, compositions, sequences, and transitions. Clarity still comes before novelty.

## Design

Treat the video as one continuous story: find the core message, what the audience does not know yet, and the moments that deserve emphasis.

- **Approach**, mixed as needed: direct (the real process; preferred when it can be seen), metaphor, comparison, or abstract shapes and movement. A metaphor must map back to the real mechanism and say where it stops being accurate; never force one.
- Show the most important idea of each sentence, not every word. Use movement for relationships, changes, and processes; no purposeless decoration.
- One focal point per moment. Reveal progressively and keep text and diagrams readable. Do not turn everything into boxes and arrows, or copy the narration as text.
- Keep recurring objects consistent and connect scenes (move, expand, transform, follow) instead of resetting. Vary composition when the story needs it.
- `STYLE.md` sets mood, colors, fonts, background, shapes, motion, and text. If a scene needs something else, propose an adjustment (`../style/SKILL.md`); never change it silently. Engine objects are optional helpers, not templates.
- **Story progression:** visuals follow the evolution of the audience's understanding, not a sentence-by-sentence illustration of the narration. Each visual change must advance the explanation: establish the question, expose the conflict, reveal the mechanism, or clarify the consequence.
- **Visual payoff:** identify the strongest visual payoff in the story. The closing visual should resolve or complete the visual idea by showing the outcome, consequence, or causal relationship. Prefer transforming or recomposing existing elements over introducing unrelated new ones. Do not force a dramatic finale when a clear, quiet resolution works better.
- **Flexible visual language:** the selected style is an identity, not a restriction on how accurately a concept can be represented. Technical diagrams may use precise geometry, alignment, timelines, lanes, or spatial relationships even in a hand-drawn style. Use monospace labels when they improve code or technical notation readability. Let diagram density follow the complexity of the mechanism; never sacrifice accuracy or readability to preserve a decorative look.

## Timing

The voice is the source of truth: never change narration or duration, or invent times. Tie each visual beat to the sentence that causes it, allow time to understand, and use still moments. If too much happens in a scene, cut visual events.

## Output

Write it in `visual-concept.md` in the video folder, never in `script.md`. To revise an older video that still keeps its concept in `script.md`, edit it there in its existing format; move it to `visual-concept.md` only if the user asks.

Each scene has two parts, in this order:

1. **`Visual`:** the whole scene drawn as text, from its first frame to its last. The user must be able to follow the scene from the drawings alone, without reading the explanation.
2. **`Penjelasan untuk coder`:** what the drawings cannot show, so the coder understands the visual goal and can build it.

````markdown
# Konsep visual

## Visual Direction

- **Core message:** Main idea viewers should understand.
- **Audience consideration:** What the audience already knows and what needs visual explanation.
- **Visual approach:** Direct, metaphorical, comparative, abstract, or a combination.
- **Visual language:** Main objects, visual representations, and design principles.
- **Visual continuity:** Elements that persist across scenes.
- **Creative direction:** Overall visual storytelling approach.
- **Previous video differentiation:** How this video avoids unnecessary repetition.
- **User preferences:** What the user asked for or ruled out in the conversation, or `Tidak ada`.

## Scene 1 - [Scene Title]

### Visual

```text
[F1] 0.0s | -
+--------------------------------+
|                                |
|            [Client]            |
|                                |
+--------------------------------+
                |
                v  request leaves the client
[F2] 0.3s | 01-1 "First words of the sentence"
+--------------------------------+
|            [Client]            |
|               o  request       |
|               v                |
|         [API Gateway]          |
+--------------------------------+
                |
                v  gateway forwards it, camera follows down
[F3] 1.8s | 01-1 "words being spoken now"
+--------------------------------+
|         [API Gateway]          |
|               o                |
|               v                |
|       [Backend Service]        |
+--------------------------------+
```

### Penjelasan untuk coder

- **Visual purpose:** What viewers should understand from this scene.
- **Focal point:** What viewers should look at first.
- **Layout:** The composition and spatial arrangement, with positions on the 1080 x 1920 screen.
- **Objects:** The important objects, their purpose, size, and color.
- **Transition:** How this scene connects to the next one.

| Frame | Detik | Kalimat | Visual event | Motion / behavior |
| --- | --- | --- | --- | --- |
| F1 | 0.0-0.3 | - | What is already on screen | How it moves or changes |
| F2 | 0.3-1.8 | 01-1 | What appears or happens | How it moves or changes |
| F3 | 1.8-3.1 | 01-1 | What appears or happens | How it moves or changes |

## Perlu dicek

- [Simplifications, misleading representations, unclear timing, or implementation limits]
````

### Drawing the frames

- Draw a frame for the first screen, for every visible change, and for the last screen of the scene. Never skip one with "same as before" or "and so on".
- Each frame shows the whole screen at that moment, with every object still visible, in about its real position and relative size. Write on-screen text exactly as it appears.
- The header is the frame number (restarting in each scene), the second it starts, and the sentence number with the words being spoken.
- Label the arrow between two frames with what moves or changes. Add an in-between frame when the path matters, for example an object passing near text.
- Keep frames at most 60 characters wide, with at most 3 elements side by side where possible.

### Rules

- When `script.md` has `## Intro`, copy that section into `visual-concept.md` under `Visual Direction`. The engine draws the cover for `Scene 1 - Intro`: do not design it. Give that scene only the line `[intro cover]`, with no frames or table, and design from `Scene 2`.
- The code is written by an agent that sees only the files, not the conversation. Write down everything it needs, including preferences the user gives during approval.
- `Detik` counts from the start of the scene: subtract the scene start from the audio time.
- `Kalimat` is the sentence number from `tts.md`, or `-` when nothing is said.
- Every frame has one row in the table, and every row has a frame.
- List simplifications, possibly misleading visuals, unclear timing, and implementation limits under `Perlu dicek`, or `Tidak ada`.

## Approval

First do the concept review in `../review/SKILL.md`. Then present the concept, the creative direction, the key choices and why, the review result with what you changed because of it, and anything unclear, and **STOP** for approval. Challenge choices that reduce clarity or accuracy, but the user decides. On revision, change only the relevant parts, review the concept again, and get approval again. Write no code before approval.
