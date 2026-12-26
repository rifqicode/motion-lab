---
name: visual-concept
description: 'Motion Lab stage: design the visual concept of an approved script.'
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
- `Konsep visual` of the 3 most recent videos, if any, to avoid repeating metaphors, compositions, sequences, and transitions. Clarity still comes before novelty.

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

Write it in `script.md`, with one scene part for every scene of the script:

````markdown
## Konsep visual

### Visual Direction

- **Core message:** Main idea viewers should understand.
- **Audience consideration:** What the audience already knows and what needs visual explanation.
- **Visual approach:** Direct, metaphorical, comparative, abstract, or a combination.
- **Visual language:** Main objects, visual representations, and design principles.
- **Visual continuity:** Elements that persist across scenes.
- **Creative direction:** Overall visual storytelling approach.
- **Previous video differentiation:** How this video avoids unnecessary repetition.

### Scene 1 - [Scene Title]

- **Visual purpose:** What viewers should understand from this scene.
- **Focal point:** What viewers should look at first.
- **Layout:** The composition and spatial arrangement.
- **Objects:** The important objects and their purpose.
- **Transition:** How this scene connects to the next one.

| Detik | Kalimat | Visual event | Motion / behavior |
| --- | --- | --- | --- |
| 0.0-0.3 | - | What is already on screen | How it moves or changes |
| 0.3-3.1 | 01-1 | What appears or happens | How it moves or changes |

```text
[Client]
    |
    v
[API Gateway]
    |
    v
[Backend Service]
```

### Perlu dicek

- [Simplifications, misleading representations, unclear timing, or implementation limits]
````

- `Detik` counts from the start of the scene: subtract the scene start from the audio time.
- `Kalimat` is the sentence number from `tts.md`, or `-` when nothing is said.
- The diagram shows composition, at most 3 elements side by side where possible; add one when the composition changes much.
- List simplifications, possibly misleading visuals, unclear timing, and implementation limits under `Perlu dicek`, or `Tidak ada`.

## Approval

Present the concept, the creative direction, the key choices and why, and anything unclear, then **STOP** for approval. Challenge choices that reduce clarity or accuracy, but the user decides. On revision, change only the relevant parts and get approval again. Write no code before approval.
