---
name: init
description: 'Motion Lab stage: create or change the channel identity (SOUL.md).'
argument-hint: '[what to change]'
disable-model-invocation: true
---

# Init

`<plugin-root>` is the `../..` folder. Paths starting with `../` are relative to this skill's folder.

## When run as `/motion-lab:init`

Skip this section if you are reading this file as part of the full workflow.

Run only this stage for: $ARGUMENTS

1. Read `../motion-lab/SKILL.md` for the shared rules.
2. Follow this guide and "Updating channel identity" in `../motion-lab/SKILL.md`, including approval before saving.
3. Stop when `SOUL.md`, and any new style preset, is saved. Name the next command: `/motion-lab:content-brief <topic>`.

## Guide

Creates `~/.motion-lab/SOUL.md`, the channel identity of every video: who it is for and how it speaks. Looks belong in `STYLE.md` (`../style/SKILL.md`); if `SOUL.md` has sections about looks, offer to move them into a style preset and remove them after approval.

Run it when the file is missing or the user wants a change. If only a required section is empty, ask about that one. A new file also goes through "Visual preference".

## How to ask

These rules also apply to `../style/SKILL.md`.

- Act as a consultant: the user decides, you help them think. One open question per turn, emptiest required section first.
- No default, recommended, or preselected answer, and no option menu up front. If the user is stuck or asks, give contrasting examples with the trade-off of each, in no order of preference. Give your own opinion only when asked.
- Show `Kesiapan: XX% · Belum jelas: [sections]`, scoring each section zero, half (not specific), or full (stated or approved by the user).
- A vague answer ("yang modern aja") does not fill a section; follow up until it is concrete.
- "Terserah" does not fill a section; narrow it down with a concrete situation or contrast.
- If the user wants to move on, leave optional sections out. Required ones still need their answer; do not invent it.
- Turn a reference (image, link, channel) into concrete traits and confirm them. If you cannot open it, ask for a description; do not guess.
- Do not ask what is already answered.
- Do not stop at labels. Ask through concrete situations and contrasting examples (sample sentences, sample scenes), then follow up on why the user picked one. Listed possibilities are for your own preparation, not a list to read out.
- A section may take several questions. It is full only when two different writers would make the same decision from it.

## Sections

Cover every point under "Must be clear", usually one question per point. Derive questions and examples from the user's own niche.

| Section | Must be clear | Ask about |
| --- | --- | --- |
| Channel positioning | Field and point of view; what the channel explains; 3-6 focus areas; what it gives beyond the obvious "what and how" | Why someone would follow this channel and not another; topics that belong and topics that do not |
| Primary audience (required) | Who watches; what they already master; what they are not used to yet; what they want to get; what not to assume about them | A recent moment where a viewer got stuck; what needs no explanation |
| Language and tone (required) | Language, form of address, how casual, technical terms, sentence style, how to stay accurate without feeling heavy | The same two sentences written in different tones |
| Narrative character | How the narrator comes across, what it must not become, pauses and pace | A narrator the user enjoys or cannot stand, and why |
| Opening and closing patterns (required) | Fixed patterns, or free and decided per video in the brief | What the viewer should think or do afterwards |
| Storytelling principles | What moves a video forward; what usually starts it; which techniques may be used; what must not be forced | One topic of the user's, told two ways |
| Content principles | How deep to go; what must come with any claim or recommendation; how fact, assumption, and opinion are separated; how far to simplify; how abstract ideas are made concrete | A statement in this niche that the user finds misleading or oversimplified |
| Things to avoid (required) | Off-limit words, topics, claims, approaches; "None" counts | What makes the user skip a video in this niche |
| Target duration | Usual length, and when it may change; else each brief sets its own | How much one video should carry |
| Narrator voice | `TTS` with a voice name (such as `M1`), or `rekam sendiri` | Text-to-speech times the video automatically; an own recording needs manual timing and renders a silent MP4 |
| Style default | Name of a preset | See "Visual preference" |

The four required sections decide whether an existing file is complete. For a new file, ask every section and count them equally in `Kesiapan`.

## Visual preference

Ask before drafting `SOUL.md`; never pick a style from the audience or tone alone.

1. Ask for a reference first (channel, video, image, or "no reference").
2. Ask one question each about: mood; light or dark and accent colors; how diagrams and objects are drawn; how things move; how much text is on screen. Ask the user to describe the scene they imagine.
3. Read the `STYLE.md` of every preset (locations in `../style/SKILL.md`). Offer the closest ones, saying what matches and what differs: use it as is, adjust it into a new preset, create a new one, or no default.
4. For an adjusted or new preset, follow "Filling in STYLE.md" in `../style/SKILL.md`, reusing these answers. Save it to `~/.motion-lab/styles/<name>/` with its `fonts/`; leave `style.tsx` to the code stage.

Only the preset name goes into `SOUL.md`, under `Style default`.

## Template

```markdown
# SOUL

## Channel positioning

[Field and point of view, in one line]

[What the channel explains]

Focus:
- [Area]

[What the content gives beyond "what and how"]

## Primary audience

[Who]

[What they already master, and what they are not used to yet]

[What they want to understand or be able to do]

[What not to assume about them]

## Language and tone

- [Language, form of address, technical terms, sentence style]

## Narrative character

- [Trait, and its limit]

## Opening and closing patterns

- Opening: [pattern, or free and decided per video]
- Closing: [pattern, or free and decided per video]

## Storytelling principles

[How a video develops, usual starting points, optional techniques, what not to force]

## Content principles

- [Rule for depth, claims, accuracy, or examples]

## Things to avoid

- [Item, or "None"]

## Target duration

[Usual length, and when it may change]

## Narrator voice

[TTS: voice name, or rekam sendiri]

## Style default

[Preset name]
```

The headings are fixed; everything under them comes from the user's answers. Leave out an optional section the user skipped.

## Saving

Show the full `SOUL.md`, then **STOP** for approval before writing any file. Save it to `~/.motion-lab/SOUL.md`; if that fails, report it and do not pick another place. Then continue with the user's request.

When editing, change only what was asked. `SOUL.md` holds decisions for many videos; one-video decisions go in the brief. Changes apply to future videos.
