---
name: review
description: 'Motion Lab stage: review a script before the voice, a visual concept before the code, or, only when asked, a rendered video before publishing.'
argument-hint: '[video id] [script|concept|video]'
disable-model-invocation: true
---

# Review

`<plugin-root>` is the `../..` folder. Paths starting with `../` are relative to this skill's folder.

## When run as `/motion-lab:review`

Skip this section if you are reading this file as part of the full workflow.

Run only this stage for: $ARGUMENTS

1. Read `../motion-lab/SKILL.md` for the shared rules.
2. The first argument is a video ID. With no argument, list `~/.motion-lab/videos/` and ask which one.
3. The second argument is `script`, `concept`, or `video`. Without it, review the latest one that exists: `video.mp4`, else the visual concept (see "Visual concept file" in `../motion-lab/SKILL.md`), else the script; say which.
4. Required input: the script in `script.md`, the visual concept, or `video.mp4`. If it is missing, name the command that makes it: `/motion-lab:script <id>`, `/motion-lab:visual-concept <id>`, or `/motion-lab:render <id>`.
5. Report the result and stop. Change nothing unless the user asks; then follow "Revisions" in `../motion-lab/SKILL.md`.

## Guide

Three reviews look for reasons not to continue:

- **Script review**, before the script is shown for approval: is it final enough to become a voice?
- **Concept review**, before the visual concept is shown for approval: is it clear, accurate, and feasible enough to become code?
- **Video review**, only when the user asks for it: is it fit to publish?

The verdict is advice. The user still approves, and may accept a finding and go on.

## Calling the reviewer

The review is always done by the `motion-lab:reviewer` agent, which starts with a clean context and holds the criteria. Never review the work yourself in its place.

- Start a new reviewer for every review, also when repeating one. Do not continue an earlier reviewer, and do not use a fork: both carry old context.
- Give it only the video folder, the review to do (`script`, `concept`, or `video`), and decisions the user already made, including findings they accepted. Leave out your opinion, your reasons, and the findings of earlier reviews.
- If `motion-lab:reviewer` is not available, start a fresh general-purpose agent and tell it to follow `<plugin-root>/agents/reviewer.md`. If no subagent can be started, say that the review was not done and let the user decide.
- Wait for its result before going on.

It returns a verdict, findings (`Blocker`, `Perbaikan`, or `Saran`), and what it could not check.

| Review | Passes with |
| --- | --- |
| Script | `Siap jadi voice` |
| Concept | `Siap jadi code` |
| Video | `Layak tayang` |

Anything else is `Perlu revisi`.

## After the review

Show the reviewer's verdict as it is; do not soften it or change a level. Check each finding against the files before acting on it, and tell the user which ones you reject and why.

- **Script:** fix `Blocker` and `Perbaikan` findings within the approved brief, in all three files, then review again. A fix that changes the angle, takeaway, or a claim's meaning goes to the user first.
- **Concept:** fix `Blocker` and `Perbaikan` findings in the visual concept file, within the approved script, voice, and `STYLE.md`, then review again. A fix that needs a change to one of those goes to the user first.
- **Video:** do not fix anything yet. Show the result with the MP4; the user decides what to fix. Then resume at the earliest affected stage, and render. Code fixes go to the coder; see "Calling the coder" in `../code/SKILL.md`.

After 2 reviews of the same script or concept with a `Blocker` left, stop and let the user decide. Always show the last verdict and what is still open; never present `Perlu revisi` as passed.
