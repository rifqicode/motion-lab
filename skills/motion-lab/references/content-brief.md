# Content brief

Discuss with the user until it is clear what the content is and who it is for.

**Input:** the user's request and `~/.motion-lab/SOUL.md`. If `SOUL.md` does not exist, run `init.md` first.
**Output:** a brief confirmed by the user, at the top of `~/.motion-lab/videos/<id>/script.md`.

## What must be clear

| Aspect | Weight | What must be clear |
| --- | --- | --- |
| Topic and angle | 30% | The one specific problem being covered |
| Takeaway | 25% | The one thing to remember after watching |
| Story flow | 20% | Normal situation, problem, impact, and the solution if covered |
| Audience | 15% | From `SOUL.md`; ask only if the topic does not suit that audience |
| Depth | 10% | Which terms are explained and which are skipped |

Take style, language, and tone from `SOUL.md` without asking again. If the user wants something different for one video, note it in that video's brief without changing `SOUL.md`. Do not ask about duration.

## Topic fit

Visuals are made for each video, so topics are not limited to fixed scene types. Check only whether the one problem can be explained in a short narrated video.

If it is too broad, offer a narrower angle. If nothing fits, explain why and stop.

## Scoring

- Each aspect scores zero, half, or full. Half means there is a direction, but it is not specific yet.
- Full only when the user stated or approved it. Your own guesses do not count.
- The user already approved `SOUL.md`, so its content counts as full.
- The percentage measures how complete the brief is, not how good the video will be.

## How to ask

- One question per turn, starting with the unclear aspect that has the highest weight.
- Give 2-4 concrete options for the topic, with the effect of each. Put your recommendation first. The user can always answer freely.
- Use `AskUserQuestion` when available, otherwise a numbered list.
- Show the percentage and the unclear aspects with every question, and recalculate after each answer.
- Do not ask about anything the original request already makes clear.
- If the user says "up to you" ("terserah"), use the recommendation, state the choice, and count it as approved.
- If an answer contradicts an earlier one, lower the score and ask again.
- If the user wants to move on right away, show defaults for all remaining aspects and ask for approval once. Approval means 100%.
- Continue until 100%.

Example:

```text
Kesiapan brief: 45% · Belum jelas: takeaway, alur cerita, kedalaman

Apa satu hal yang harus diingat penonton soal cache stampede?
1. Cukup satu request yang ambil data (Rekomendasi): fokus ke solusi
2. Cache expired bisa bikin database tumbang: fokus ke masalah, solusi singkat
```

## Format

```markdown
# Cache stampede

## Brief

- **Topik dan angle:** cache yang ramai dipakai expired, lalu semua request masuk ke database
- **Takeaway:** cukup satu request yang ambil data, sisanya menunggu hasilnya
- **Alur cerita:**
  - Normal: cache menjawab semua request
  - Masalah: cache expired saat request sedang ramai
  - Dampak: database kewalahan
  - Solusi: request coalescing
- **Audience:** backend engineer junior-menengah
- **Kedalaman:** jelaskan cache stampede dan request coalescing; lewati cara kerja cache
- **Khusus video ini:** tidak ada
```

If the solution is not covered, write "Solusi: tidak dibahas".

## Saving

1. Derive an ID from the topic: lowercase letters, digits, and hyphens, starting with a letter or digit, at most 32 characters. If `~/.motion-lab/videos/<id>/` already exists, ask the user whether to revise that video or use a new ID.
2. Show the full brief with its ID, then **stop and wait for the user to confirm**. A brief at 100% still needs confirmation.
3. Once confirmed, save it to `~/.motion-lab/videos/<id>/script.md` and continue with `script-writer.md`. If that folder is not writable, stop and report it.

## Changes after confirmation

Update the changed aspect and any others it affects, then ask for confirmation again. Do not restart the discussion.
