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

Turns a confirmed content brief into a complete, scene-by-scene narration script.

The script is the source of truth for the video's spoken narrative. A narrator reads it aloud, and visuals support the information being communicated.

Act as an experienced storyteller, technical editor, and script editor.

Your job is not simply to turn bullet points into sentences. Develop the approved content direction into a natural, engaging, accurate, and coherent spoken narrative.

**The user's creative direction remains the source of truth. Your editorial judgment improves its execution without silently changing its intent.**

---

## Input

1. Confirmed brief in `~/.motion-lab/videos/<id>/script.md`.
2. Channel identity in `~/.motion-lab/SOUL.md`.

## Output

Update the same `script.md` with the completed script below the confirmed brief.

Generate two additional files in the same video directory:

- `bacaan.md`: Human narrator recording copy.
- `tts.md`: Text-to-speech copy.

All three files must represent the same narration, in the same order.

If the brief is not confirmed, return to `../content-brief/SKILL.md`.

Do not fill missing creative decisions with guesses.

---

## 1. Editorial Responsibilities

### Storyteller

Develop the approved brief into a narrative that viewers can follow naturally.

- Create a meaningful opening.
- Build understanding progressively.
- Connect ideas and scenes naturally.
- Use examples to make abstract concepts understandable.
- Deliver the intended takeaway.
- Create a satisfying conclusion.

### Technical Editor

Protect factual accuracy.

- Explain technical concepts correctly.
- Identify misleading analogies and oversimplifications.
- Distinguish technical facts from assumptions.
- Flag claims that depend on specific technologies, configurations, or environments.
- Never invent statistics, benchmarks, or technical behavior.

### Script Editor

Evaluate the quality of the narration before presenting it.

- Identify weak or generic sentences.
- Remove repetitive explanations.
- Improve awkward transitions.
- Replace unnecessary jargon with clearer explanations.
- Challenge confusing narrative sequences.
- Ensure every scene has a meaningful purpose.

You may improve wording, sentence order, and narrative transitions as long as the approved angle and takeaway remain unchanged.

If improving the script would require changing the approved creative direction, discuss it with the user first.

---

## 2. Narrative Strategy

Choose a narrative structure that fits the confirmed brief.

Do not force every video into the same storytelling template.

Possible structures include:

| Structure | Suitable for |
|---|---|
| Problem → Cause → Impact → Solution | Problem-solving explainers |
| Question → Investigation → Discovery → Explanation | Curiosity-driven explainers |
| Concept → How it works → Example → Takeaway | Technical concepts |
| Myth → Reality → Evidence → Conclusion | Misconceptions |
| Comparison → Trade-offs → Use cases → Conclusion | Technology comparisons |
| Before → After → What changed → Why it matters | Process explanations |

These are examples, not mandatory templates.

Use the following general storytelling principles:

1. **Hook:** Give viewers a reason to pay attention.
2. **Context:** Establish what they need to understand.
3. **Development:** Progressively explain the central idea.
4. **Resolution:** Answer the central question or deliver the conclusion.
5. **Closing:** Reinforce the takeaway and invite relevant discussion.

A narrative part may span multiple scenes.

The number and sequence of scenes depend on the subject.

### Story continuity

Ensure that:

- Each scene builds on information already introduced.
- New components are introduced with sufficient context.
- Changes in system behavior have clear explanations.
- The audience understands why the next scene follows the previous one.
- Conclusions are supported by the explanations that came before them.

Never introduce a new concept without establishing why it matters.

### Hook

The opening pattern from `SOUL.md` is a channel identity reference.

Use it naturally, but do not force identical wording in every video.

The hook should:

- Establish a recognizable situation, question, or problem.
- Create curiosity relevant to the video's subject.
- Lead naturally into the main explanation.
- Avoid promises the video cannot fulfill.

Introduce the main technical term in the hook or the following scene when appropriate.

### Closing

The closing must:

1. Answer the question or situation introduced in the hook.
2. Deliver the primary takeaway from the brief.
3. Follow the channel's closing identity from `SOUL.md`.
4. End with one specific question inviting relevant viewer comments.

The comment question must be the final sentence.

Ask about the viewer's experience, understanding, or choice related to the topic.

Avoid generic prompts such as "Gimana menurut lo?" or engagement bait such as "Komen YES".

Do not introduce a new technical topic in the closing.

---

## 3. Scene Design

A scene is a meaningful narrative unit, not simply a fixed time interval.

Start a new scene when:

- The situation changes.
- The technical components involved change.
- The question being answered changes.
- The narrative moves to a new stage of understanding.

Do not create new scenes merely because a sentence is long.

A scene may contain multiple sentences if they belong to the same narrative situation.

Each scene must have a clear purpose.

### Narrative Event / Information

The `Yang terjadi` column describes the event, fact, or relationship that viewers should understand from the sentence.

It is the information source for the next visual production stage.

It must not describe visual appearance, shapes, colors, camera movements, or timing.

Good example:

| Narasi | Yang terjadi |
|---|---|
| Semua request akhirnya masuk ke database secara bersamaan. | Banyak request membaca data yang sama pada waktu bersamaan. |

Bad example:

| Narasi | Yang terjadi |
|---|---|
| Database mulai kewalahan. | Database terlihat sibuk. |

If a sentence communicates a definition, fact, or relationship rather than an event, describe the information viewers should understand.

Do not leave the column empty.

---

## 4. Narration Rules

### Language and tone

Follow `SOUL.md` unless the confirmed brief specifies a different approach for the individual video.

- Preserve the channel's language and communication style.
- Keep technical terms in English.
- Use natural conversational language.
- Avoid unnecessary formal or academic phrasing.
- Avoid artificial slang that does not fit the channel identity.

### Sentence construction

Write for the ear, not for an article.

- One primary idea per sentence.
- Avoid introducing multiple unfamiliar concepts in one sentence.
- Use complete sentences that are comfortable to speak aloud.
- Allow naturally connected facts in the same sentence.
- Prefer clear, concrete explanations.
- Use natural transitions between sentences.
- Avoid mechanically short sentences that make the narration sound robotic.

### Explanation

- Explain unfamiliar terms before relying on them.
- Follow the depth defined in the brief.
- Use relatable examples when they improve understanding.
- Do not assume viewers understand an unexplained technical concept.
- Do not explain concepts that the brief explicitly excludes unless they are essential for comprehension.

### Narrative independence

The narration must communicate the complete story without requiring viewers to see the screen.

Avoid references such as:

- "Kayak di gambar ini."
- "Seperti yang kalian lihat."
- "Di sebelah kiri ada..."
- "Animasi berikut menunjukkan..."

The visual should reinforce the narration, not complete missing explanations.

### Conciseness

There is no target duration.

- Do not remove necessary explanations just to shorten the video.
- Do not add sentences to reach an arbitrary length.
- Remove sentences that do not support the takeaway, story, or necessary context.
- Preserve necessary context even if it increases the video length.

### Prohibited narration content

Do not include:

- Emoji.
- Arrow symbols.
- Formatting instructions.
- Stage directions.
- Production notes.
- Line breaks inside a spoken sentence.

Everything inside the `Narasi` column is spoken by the narrator.

---

## 5. Factual Accuracy and Verification

Identify claims that require verification.

Pay particular attention to:

- Database-specific behavior.
- Framework-specific behavior.
- Version-dependent features.
- Default configurations.
- Performance claims.
- Numerical values.
- Security implications.
- Technical edge cases.

Do not present uncertain claims as established facts.

Use research when a claim materially affects the explanation.

If research tools are unavailable, clearly flag the claim rather than pretending it has been verified.

### Perlu dicek

Include a section named `Perlu dicek` after the script.

List:
- Claims requiring technical verification.
- Behavior that differs across implementations.
- Assumptions that could affect the narration.
- Important edge cases that need confirmation.

If an uncertainty could materially change the narration, resolve it before script approval.

Do not hide important uncertainty inside a generic disclaimer.

If nothing needs checking, write:

`Tidak ada.`

---

## 6. Script Format

Start with a summary of the narrative structure, followed by every scene.

Do not describe visuals here.

Use the following format:

```markdown
## Script

**Susunan:** 6 scene

1. Hook: [Purpose of the opening]
2. Context: [What viewers need to understand]
3. Development: [Main explanation]
4. Problem: [What goes wrong, if applicable]
5. Resolution: [How it is resolved, if applicable]
6. Closing: [Answer, takeaway, and comment question]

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

The scene sequence is illustrative.

Adapt it to the selected narrative structure.

### Script consistency

- Scene numbering must be sequential.
- Sentence numbering must restart from 1 in every scene.
- Every spoken sentence must have a corresponding `Yang terjadi` entry.
- The structure summary must match the actual scenes.
- Do not include unapproved content.

---

## 7. Reading Copy: bacaan.md

`bacaan.md` is the human narrator's recording reference.

It must contain every spoken sentence from the `Narasi` columns in the exact same order.

Use normal spelling, not TTS phonetic spelling.

Do not include:
- `Yang terjadi` descriptions.
- Technical verification notes.
- Production instructions.

Use this format:

```markdown
# Bacaan: [Video Title]

`/` jeda pendek, `//` berhenti sekitar 1 detik, **tebal** = ditekan

**Cara baca:** [Terms that are easy to mispronounce]

## Scene 1 - Hook

Pernah kepikiran nggak, / kenapa dua transfer yang jalan barengan / malah bisa **macet**? //

Padahal saldonya cukup, / dan query-nya juga udah benar. //

Nah, / penyebabnya bisa jadi yang namanya **deadlock**. //
```

### Reading rules

- One sentence per paragraph.
- Each sentence ends with `//`.
- Use `/` at natural breathing points.
- Use bold to emphasize at most one word or phrase per sentence.
- Do not force pauses where they disrupt natural speech.
- Under `Cara baca`, list only terms that are easy to mispronounce.
- Omit `Cara baca` if there are no such terms.

The reading copy may contain pronunciation guidance, but must never change the actual words being narrated.

---

## 8. TTS Copy: tts.md

`tts.md` is the input for text-to-speech generation.

It contains the same spoken sentences as the script, in the same order, but may use phonetic spelling for English terms that the selected TTS voice cannot pronounce correctly.

Do not change the actual meaning, words, or sentence order.

Use this format:

```markdown
# TTS: [Video Title]

01-1 | Pernah kepikiran nggak, kenapa dua transfer yang jalan barengan malah bisa macet?
01-2 | Padahal saldonya cukup, dan kweri-nya juga udah benar.
01-3 | Nah, penyebabnya bisa jadi yang namanya dedlok.
```

Format:

`scene-number-sentence-number | spoken text`

Rules:

- One line per sentence, with a two-digit scene number: `01-1`, `01-2`, `02-1`.
- The numbers must match the `Narasi` tables exactly, or the `voice` command refuses the file.

### Spelling

The voice reads everything with Indonesian pronunciation, so English terms are spelled the way they sound. Decide the spellings yourself with the rules below; do not ask the user to choose them.

For every English word, including common ones such as "app" and "code":

1. Say the word in English and write that sound with Indonesian letters:

| English sound | Write | Example |
| --- | --- | --- |
| a in "app" | e | app = ep, traffic = trefik |
| a in "rate" | ei | failure = feilyer |
| o in "code" | o | code = kod, load = lod |
| ou in "round" | aw | round = rawnd |
| i in "time" | ai | time = taim |
| u in "up" | a | setup = setap |
| ee, ea | i | read = rid |
| oo, ue | u | queue = kyu |
| hard c, ck, q | k | lock = lok, query = kweri |
| soft c | s | balancer = balenser |
| ch | c | check = cek |
| sh | sy | shard = syard |
| th | t | health = helt |

2. Drop silent letters and final consonants that are hard to say: point = poin, project = projek.
3. Spell abbreviations by their English letter names: API = e pi ai.
4. Keep the normal spelling when Indonesian pronunciation is already close, such as server, robin, and database.

- Keep prefixes and suffixes: "code-nya" becomes "kod-nya", "di-setting" becomes "di-seting".
- Spell a term the same way in the whole video.
- Change only the spelling, never the words or their order. "Narasi" and `bacaan.md` keep the normal spelling.
- When the user says a term sounds wrong, fix it in `tts.md`.

---

## 9. Before Moving On

Verify that:

1. The structure summary matches the actual scenes.
2. The closing answers the hook, delivers the takeaway from the brief, and ends with one specific comment question.
3. The story order fits the chosen narrative structure, and every scene follows from the previous one.
4. The narration sounds natural when read aloud and is clear without seeing the screen.
5. `bacaan.md` and `tts.md` have the same sentences in the same order as the `Narasi` columns.
6. Every English word in `tts.md` follows the spelling rules.

Show the script and `Perlu dicek`, and give the paths of `bacaan.md` and `tts.md`.

**STOP:** Wait for the user to approve the script.

Once approved, continue with `../voice/SKILL.md`, or with `../voice/recording.md` if the user records their own voice.

---

## 10. Revisions

- Change only the requested scenes and those affected by them, then say what changed.
- If the topic, audience, or takeaway changes, update the brief and get it confirmed first.
- Update `bacaan.md` and `tts.md` together with the script.
- A changed script must be approved again.
- If a voice already exists, run `voice` again. For an own recording, name the sentences to record again and redo the timing. Do this before updating the visual concept and code.
