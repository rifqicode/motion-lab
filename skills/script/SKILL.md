---
name: script
description: 'Motion Lab stage: write or revise the narration script, reading copy, and TTS copy.'
argument-hint: '[video id]'
disable-model-invocation: true
---

# Script Writer

`<plugin-root>` is the `../..` folder. Paths starting with `../` are relative to this skill's folder.

## When run as `/motion-lab:script`

Skip this section if you are reading this file as part of the full workflow.

Run only this stage for: $ARGUMENTS

1. Read `../motion-lab/SKILL.md` for the shared rules.
2. The argument is a video ID. With no argument, list `~/.motion-lab/videos/` and ask which one. If there are no videos, ask the user to run `/motion-lab:content-brief` first.
3. Required input: the confirmed brief in `script.md`. A file existing does not mean it is approved; ask if unsure. If it is missing, ask the user to run `/motion-lab:content-brief` first.
4. If this stage already has output, treat the request as a revision and follow "Change impact" in `../motion-lab/SKILL.md`.
5. Stop when the script is approved, even if the guide says to continue. Name the next command: `/motion-lab:voice <id>`.

## Guide

Turns a confirmed brief into a scene-by-scene narration. Act as storyteller, technical editor, and script editor: develop the approved direction into natural, accurate speech, not rephrased bullet points. You may improve wording, order, and transitions; a change to the approved angle or takeaway is discussed first.

**Input:**
- The confirmed brief in `~/.motion-lab/videos/<id>/script.md` (not confirmed: go to `../content-brief/SKILL.md`) and `SOUL.md`. Do not guess missing creative decisions.
- The `Narasi` in `script.md` of the 3 most recent other videos, if any, only to avoid repeating their hooks, analogies, and closings. Patterns that `SOUL.md` asks for may recur. Clarity still comes before novelty.

**Output:** the script below the brief in `script.md`, plus `bacaan.md` and `tts.md` with the same sentences in the same order.

## Story

- Follow the brief's `Alur cerita` and `Narrative engine`; `Alur informasi` supports the story and is not read out as a list. If they do not work in narration, discuss it first.
- Without them in the brief, choose a fitting structure; usually hook, context, development, resolution, closing.
- Each scene builds on the previous one. Introduce a concept only after showing why it matters.
- **Hook:** a recognizable situation, question, or problem, following the `SOUL.md` pattern without copying it word for word. No promise the video cannot keep.
- **Closing:** resolve the central question, conflict, or situation established by the story. Deliver the strongest payoff, insight, consequence, or takeaway.
- The final sentence should feel like the natural destination of the story, not an appended engagement prompt.
- A viewer question is optional. Use one only when it creates a meaningful discussion directly related to the topic.
- Do not mechanically repeat the takeaway or summarize everything already explained.
- Do not introduce a new topic or unrelated information.

A scene is a narrative unit: start one when the situation, components, question, or stage of understanding changes, not because a sentence is long.

## Narration

- Follow `SOUL.md` (or the brief's deviation); keep technical terms in English.
- Write for the ear: one main idea per sentence, natural transitions, no robotic fragments.
- Keep continuity: each sentence picks up from the one before (cause, consequence, contrast, question and answer), across scene breaks too. A sentence that can be moved or removed without breaking the story needs rewriting or cutting. Vary the links; do not start every sentence with the same connector.
- Before showing the script, read the whole `Narasi` in order as one story and fix every jump.
- Punctuate for delivery, since punctuation is the only cue `tts.md` gives the voice for pauses and tone:
  - `,` short breath; `.` full stop; `?` question; `!` rare, for a real surprise.
  - `...` hesitation or suspense before a reveal; `—` a break before the point being stressed.
  - To stress a word, set it apart with a comma or `—`, or move it to the end of the sentence. No capitals, bold, or `/` `//` marks; those marks belong to `bacaan.md` only.
  - Do not overuse them: a sentence full of pauses sounds broken.
- Explain a term before relying on it, at the depth of the brief, with a relatable example where it helps.
- The story must work without the screen: never "seperti yang kalian lihat".
- Write to the brief's `Target durasi` and information budget. Cut what does not serve the takeaway. If the necessary explanation does not fit, say so and recommend a smaller scope; do not cram, silently drop, or pad.
- `Narasi` holds only spoken words: no emoji, arrows, directions, notes, or line breaks.

## Accuracy

Verify claims that matter, especially database or framework behavior, versions, defaults, performance, numbers, security, and edge cases; research if you can. List what is unverified, implementation-dependent, or assumed under `Perlu dicek` (or `Tidak ada.`). Resolve anything that could change the narration before approval.

## Intro cover

When `SOUL.md` has `## Intro`, every script also has this section in `script.md`, directly above `## Script`:

```markdown
## Intro

- **Seri:** BUG
- **Judul cover:** Production lagi dikerubutin bug
- **Versi:** v1.0
```

- `Seri` is `BUG`, `BREAKING`, `EXPLAIN`, or `NEW`, chosen by what the video is about.
- `Judul cover` has 1 to 8 words and promises nothing the video does not deliver.
- `- **Versi:**` is the label on the thumbnail: the next minor number after the highest `Versi` in the `script.md` of other videos, or `v1.0` for the first.
- Optional: `- **Jumlah bug:**` 1 to 10 for `BUG` (the worse the case, the more), and `- **Running text:**` for `BREAKING`.
- The cover is narrated: the first scene under `## Script` is `### Scene 1 - Intro`, 1 or 2 short sentences that lead into the video. The story and its hook follow from `Scene 2`.
- The intro sentences are ordinary narration: they go into `bacaan.md` and `tts.md`, count toward `Target durasi`, and are shown on screen as they are spoken.
- `Judul cover` is not spoken unless an intro sentence says it.

## script.md

```markdown
## Script

**Susunan:** 6 scene

1. Hook: [Purpose of the opening]
2. Context: [What viewers need to understand]
3. Development: [Main explanation]
4. Problem: [What goes wrong, if applicable]
5. Resolution: [How it is resolved, if applicable]
6. Closing: [Story resolution / strongest payoff]

### Scene 1 - Hook

| # | Narasi | Yang terjadi |
| --- | --- | --- |
| 1 | [Spoken sentence] | [Event, fact, or relationship] |
| 2 | [Spoken sentence] | [Event, fact, or relationship] |

### Scene 2 - Context

| # | Narasi | Yang terjadi |
| --- | --- | --- |
| 1 | [Spoken sentence] | [Event, fact, or relationship] |

### Perlu dicek

- [Claims requiring verification]
```

- Scenes are numbered in order; sentences restart at 1 in each scene. The summary matches the scenes.
- `Yang terjadi` is never empty: the event, fact, or relationship viewers should understand, for the visual stage. No appearance, color, camera, or timing. "Banyak request membaca data yang sama bersamaan", not "Database terlihat sibuk".

## bacaan.md

The narrator's recording copy: every `Narasi` sentence, normal spelling, nothing else.

```markdown
# Bacaan: [Video Title]

`/` jeda pendek, `//` berhenti sekitar 1 detik, **tebal** = ditekan

**Cara baca:** [Terms that are easy to mispronounce]

## Scene 1 - Hook

Pernah kepikiran nggak, / kenapa dua transfer yang jalan barengan / malah bisa **macet**? //

Padahal saldonya cukup, / dan query-nya juga udah benar. //

Nah, / penyebabnya bisa jadi yang namanya **deadlock**. //
```

One sentence per paragraph, ending with `//`; `/` at natural breaths; bold at most one word or phrase per sentence. `Cara baca` lists only hard terms; omit it if none.

## tts.md

```markdown
# TTS: [Video Title]

01-1 | Pernah kepikiran nggak, kenapa dua transfer yang jalan barengan malah bisa macet?
01-2 | Padahal saldonya cukup, dan query-nya juga udah benar.
01-3 | Nah, penyebabnya bisa jadi yang namanya deadlock.
```

One line per sentence as `scene-sentence | spoken text`, with a two-digit scene number. Numbers must match the `Narasi` tables, or `voice` refuses the file.

Write each sentence exactly as in `Narasi`: normal spelling, English terms in English. No phonetic respelling.

## Finish

Check that the closing resolves the hook or central conflict, the scenes flow without the screen, and the three files match. A viewer question is not required. Then do the script review in `../review/SKILL.md`. Show the intro cover (if any), the script, the review result with what you changed because of it, and `Perlu dicek`, give the other two paths, and **STOP** for approval. Then continue with `../voice/SKILL.md`, or `../voice/recording.md` for an own voice.

## Revisions

Change only the affected scenes, say what changed, update all three files, review the script again, and get approval again. A change of topic, audience, or takeaway goes to the brief first. If a voice exists, run `voice` again; for a recording, name the sentences to re-record and redo the timing.
