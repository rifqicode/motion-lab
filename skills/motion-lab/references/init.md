# Init

Creates `~/.motion-lab/SOUL.md`, the channel identity used by every video.

Run this when the file does not exist, or when the user asks to change the channel identity. If the file exists but a section is empty or its style is unknown to the engine, ask about that section only.

## What to ask

Each section is worth 20%.

| Section | What must be clear |
| --- | --- |
| Style visual | One theme name from `THEME_NAMES` in `engine/src/kit/defineVideo.ts`. Recommend `doodle`, the only one with a presenter |
| Audience utama | Who watches, and what they already understand |
| Bahasa dan nada | Language, form of address, and how casual it is |
| Pola pembuka dan penutup | Sentences reused at the start and end of every video |
| Hal yang dihindari | Words, styles, or topics. Counts as filled when the user says there are none |

Do not ask about duration; the length of a video follows its content.

## How to ask

- Follow "Scoring" and "How to ask" in `content-brief.md`, with the sections and weights above.
- For the visual style, look for sample MP4s at `~/.motion-lab/videos/*/<style>.mp4` and give their paths if there are any. Otherwise, briefly describe the differences. Do not render samples unless asked.
- For the opening and closing patterns, offer complete example sentences in the tone the user chose.

## Format

```markdown
# SOUL

## Style visual

doodle

## Audience utama

Backend engineer junior-menengah yang sudah pernah membuat API

## Bahasa dan nada

Bahasa Indonesia santai, pakai "gue". Istilah teknis tetap English.

## Pola pembuka dan penutup

- Pembuka: "Pernah denger istilah ...?"
- Penutup: "Jadi, intinya..."

## Hal yang dihindari

Tidak ada
```

## Saving

1. Show the full content of `SOUL.md`, then **stop and wait for the user to confirm**. Do not write any file before that.
2. Once confirmed, save it to `~/.motion-lab/SOUL.md`. If that folder is not writable, stop and report it. Do not pick another location.
3. Continue with the user's original request, such as the content discussion.

When editing an existing `SOUL.md`, change only what was asked. Changes apply to future videos; old videos are not rendered again automatically.
