# Script writer

Turns the confirmed brief into a narration script per scene. A narrator reads it aloud, the subtitles show the same words, and the visuals support it.

**Input:** the brief in `~/.motion-lab/videos/<id>/script.md` and `~/.motion-lab/SOUL.md`.
**Output:** a script per scene in the same file, below the brief, and two copies in the same folder: `bacaan.md` for a human narrator and `tts.md` for text-to-speech.

If the brief is not confirmed, go back to `content-brief.md`. Do not fill gaps with guesses.

## Story structure

| Part | Content |
| --- | --- |
| Hook | The opening pattern from `SOUL.md`, filled with a situation the audience knows or a question the video answers. Name the term here or in the next scene |
| Definition | What the term means, built up from something familiar |
| Flow | The normal situation, then the problem, then its impact |
| Solution | The same events after the fix |
| Closing | The closing pattern from `SOUL.md`, the answer to the hook with the takeaway from the brief, then one question that invites comments |

- A part may span several scenes. The number of scenes follows the story.
- Start a new scene when the situation, the set of components, or the question being answered changes.
- Skip the Solution part if the brief does not cover one.
- There is no target duration. Do not cut a needed explanation or add sentences to reach a length. Still drop sentences that do not support the takeaway, except the comment question.
- The comment question is the last sentence. Ask about the viewer's own experience or choice on this topic, something they can answer in one short comment. Avoid generic prompts such as "Gimana menurut lo?" and bait such as "Komen YES".

## Narration rules

- One idea per video and one event or fact per sentence.
- Language, tone, and things to avoid follow `SOUL.md`, unless the brief says otherwise.
- Write for the ear: full sentences the narrator can say in one breath, the way people talk. Keep technical terms in English.
- Connect each sentence to the previous one, so a scene sounds like one story instead of a list of captions.
- Explain a term before using it, to the depth set in the brief.
- No emoji, arrow symbols, line breaks, or notes to the narrator inside the narration. Everything in it is read aloud.
- The narration carries the story and must be clear without seeing the screen. Avoid phrases such as "kayak di gambar ini".
- The title is a short on-screen heading and is not read aloud, so the opening and closing patterns must be in the narration itself.
- List numbers, tool-specific behavior, and other uncertain claims under "Perlu dicek". Do not hide them or present them as certain.

## Format

Start with a summary of the structure, then the narration of each scene. Do not describe the visuals here; the visual concept decides those.

```markdown
## Script

**Susunan:** 6 scene
1. Hook: dua transfer barengan, kok malah macet?
2. Definisi: deadlock, dua proses saling nunggu
3. Alur normal: satu transfer ngunci dua akun, lalu selesai
4. Alur masalah: dua transfer saling mengunci, satu dibatalkan
5. Solusi: urutan lock disamakan, dua-duanya selesai
6. Closing: jawab pertanyaan di hook, takeaway, lalu pancing komentar

### Scene 1 - Hook

**Judul:** Transfer barengan, kok macet?

| # | Narasi | Yang terjadi |
| --- | --- | --- |
| 1 | Pernah kepikiran nggak, kenapa dua transfer yang jalan barengan malah bisa macet? | Dua transfer berhenti di tengah jalan |
| 2 | Padahal saldonya cukup, dan query-nya juga udah bener. | Tidak ada error di data maupun query |
| 3 | Nah, penyebabnya bisa jadi yang namanya deadlock. | Istilah deadlock diperkenalkan |

### Scene 4 - Alur masalah

**Judul:** Dua transfer jalan barengan

| # | Narasi | Yang terjadi |
| --- | --- | --- |
| 1 | Sekarang ada dua transfer, dan transfer pertama langsung ngunci akun A. | Transfer 1 memegang akun A |
| 2 | Di saat yang sama, transfer kedua ngunci akun B. | Transfer 2 memegang akun B |
| 3 | Habis itu transfer pertama butuh akun B, tapi akunnya masih dikunci, jadi dia nunggu. | Transfer 1 menunggu transfer 2 |
| 4 | Transfer kedua juga sama, dia butuh akun A yang lagi dipegang transfer pertama. | Transfer 2 menunggu transfer 1 |
| 5 | Akhirnya mereka saling nunggu, sampai database ngebatalin salah satunya. | Database membatalkan satu transfer |

### Scene 6 - Closing

**Judul:** Samain urutan lock-nya

| # | Narasi | Yang terjadi |
| --- | --- | --- |
| 1 | Nah, sekarang lo tau, dua transfer tadi macet karena saling nunggu lock. | Pertanyaan di hook terjawab |
| 2 | Jadi samain aja urutan lock-nya, biar mereka nggak saling ngunci. | Dua transfer mengunci akun dengan urutan sama |
| 3 | Kalau lo sendiri, pernah kena deadlock pas ngerjain fitur apa? | Penonton diajak cerita di komentar |

### Perlu dicek

- Scene 4: cara database menangani deadlock bisa beda, tergantung database dan konfigurasinya.
```

The "Narasi" column holds exactly what the narrator says, and the subtitles copy it. The "Yang terjadi" column describes the technical event, not shapes, colors, or seconds. It is the source for the visual concept; if a sentence has no event, write the fact or relationship the viewer should understand. This example shows only three scenes; a real script contains all of them. If nothing needs checking, write "Tidak ada".

## Reading copy

`bacaan.md` is what the user reads while recording. It contains every scene, with the same words as "Narasi" and no tables or technical notes.

```markdown
# Bacaan: Deadlock

`/` jeda pendek, `//` berhenti sekitar 1 detik, **tebal** = ditekan

**Cara baca:** deadlock = "dedlok", query = "kweri"

## Scene 1 - Hook

Pernah kepikiran nggak, / kenapa dua transfer yang jalan barengan / malah bisa **macet**? //

Padahal saldonya cukup, / dan query-nya juga udah bener. //

Nah, / penyebabnya bisa jadi yang namanya **deadlock**. //
```

- One sentence per paragraph, each ending with `//`. These pauses are used to find the timing.
- Put `/` where the narrator naturally breathes, and stress at most one word or phrase per sentence.
- Under "Cara baca", list only terms that are easy to mispronounce. Leave the line out if there are none.

## TTS copy

`tts.md` is what the text-to-speech voice reads. It has the same sentences as "Narasi", but English terms are spelled the way they sound, because the voice reads everything with Indonesian pronunciation. Decide the spellings yourself with the rules below; do not ask the user to choose them.

```markdown
# TTS: Load balancer

01-3 | Nah, salah satu cara ngatasinnya itu pakai lod balenser.
02-1 | Bayangin ep lo jalan di satu server.
04-3 | Salah satu cara baginya namanya rawnd robin, alias digilir satu-satu.
```

One line per sentence: scene number, sentence number, then the text. The example shows only three sentences.

For every English word, including common ones such as "app" and "code":

1. If the term is in `<skill-dir>/pengucapan.json`, use that spelling. The dictionary is shared by all videos and overrides the rules. Ignore case and match the longest term first.
2. Otherwise, say the word in English, write that sound with Indonesian letters, and add the term to the dictionary:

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

3. Drop silent letters and final consonants that are hard to say: point = poin, project = projek.
4. Spell abbreviations by their English letter names: API = e pi ai.
5. Keep the normal spelling when Indonesian pronunciation is already close, such as server, robin, and database.

- Keep prefixes and suffixes: "code-nya" becomes "kod-nya", "di-setting" becomes "di-seting".
- Spell a term the same way in the whole video.
- Change only the spelling, never the words or their order. "Narasi", subtitles, titles, and `bacaan.md` keep the normal spelling.
- In the dictionary, use the base term in lowercase without prefixes or suffixes, and leave out words that keep their normal spelling. Do not change an existing entry unless the user says it sounds wrong.
- When the user says a term sounds wrong, fix it in both `tts.md` and the dictionary, so it stays right in later videos.

## Before moving on

1. The structure summary matches the scene details.
2. The closing answers the hook, delivers the takeaway from the brief, and ends with one specific comment question.
3. The normal situation comes before the problem.
4. The narration sounds natural when read aloud, and the story is clear without seeing the screen.
5. `bacaan.md` and `tts.md` have the same sentences and order as the "Narasi" columns.
6. Every English word in `tts.md` follows `pengucapan.json` or the spelling rules, and new spellings are in the dictionary.

Show the script and "Perlu dicek", give the paths of `bacaan.md` and `tts.md`, then **stop and wait for the user to approve the script**. Settle "Perlu dicek" items that could change the narration now, because fixing them later means recording again. Once approved, continue with `recording.md`.

## Revisions

- Change only the requested scenes and those affected by them, then say what changed.
- If the topic, audience, or takeaway changes, update the brief and get it confirmed first.
- Update `bacaan.md` and `tts.md` together with the script.
- A changed script must be approved again. If it was already recorded, name the sentences to record again, then redo the timing before updating the visual concept and code.
