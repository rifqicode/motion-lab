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
3. Stop when `SOUL.md` is saved. Name the next command: `/motion-lab:content-brief <topic>`.

## Guide

Creates `~/.motion-lab/SOUL.md`, the channel identity used by every video: who it is for and how it speaks. How it looks belongs in `STYLE.md`, see `../style/SKILL.md`.

Run this when the file does not exist, or when the user asks to change the channel identity. If the file exists but a required section is empty, ask about that section only.

## Sections

Required, 25% each:

- Audience utama
- Bahasa dan nada
- Pola pembuka dan penutup
- Hal yang dihindari

Optional: Posisi channel, Suara narator, Style default. Offer them once when creating a new `SOUL.md` and leave out the ones the user does not need. Without them, `SOUL.md` is still complete.

Do not ask about duration; the length of a video follows its content. Visual preferences do not belong here. If an existing `SOUL.md` has sections about looks, offer to move their content into a style preset (`../style/SKILL.md`) and remove them after approval.

## How to ask

These rules also apply to `../style/SKILL.md`.

- Ask one question per turn, starting with the emptiest required section.
- Give 2-4 concrete options, the recommended one first, with the effect of each. The user may always answer in their own words.
- Score each section as in "Scoring" of `../content-brief/SKILL.md`, and show `Kesiapan: XX% · Belum jelas: [sections]`.
- A vague answer such as "yang modern aja" does not fill a section. Ask a follow-up that turns it into something concrete.
- "Terserah" means use the recommendation. Say which one that is and count it as approved.
- If the user wants to move on, propose defaults for all remaining sections in one message and let them approve them at once.
- The user may give a reference, such as an image, link, or channel name. Translate it into concrete traits and have the user confirm them. If you cannot open it, say so and ask them to describe it. Do not guess what it contains.
- Do not ask what the user already answered.

## Questions per section

### Audience utama

- **Must be clear:** who watches, what they already understand, and what they struggle with or want to learn.
- **Ask:** "Penonton utama channel ini siapa?"
  1. (Rekomendasi) Backend engineer junior-menengah: konsep dijelaskan dari masalah nyata.
  2. Senior yang pegang production: dasar dilewati, fokus ke trade-off.
  3. Pemula atau mahasiswa: banyak analogi, istilah dijelaskan.
- **Strong:** "Backend engineer 1-3 tahun yang sudah bisa bikin API tapi belum pernah menangani traffic tinggi."
- **Weak:** "Developer."
- **Follow-up:** "Developer yang mana? Apa yang sudah mereka kuasai, dan apa yang masih bikin mereka bingung?"

### Bahasa dan nada

- **Must be clear:** language, how the narrator refers to themselves and the viewer, how casual, and how technical terms are treated.
- **Ask:** "Naratornya mau ngomong seperti apa?"
  1. (Rekomendasi) Indonesia semi-santai, "saya" dan "kamu": akrab tapi tetap rapi.
  2. Indonesia santai, "gue" dan "lo": seperti ngobrol di tongkrongan.
  3. Indonesia formal: seperti materi kelas.
- **Strong:** "Indonesia santai, pakai 'gue', istilah teknis tetap English, tanpa bahasa gaul berlebihan."
- **Weak:** "Yang modern aja."
- **Follow-up:** "Modern yang mana: santai seperti ngobrol sama teman kantor, atau ringkas dan lugas seperti dokumentasi?"

### Pola pembuka dan penutup

- **Must be clear:** recurring patterns for the start and end of a video. The wording may adapt to each story.
- **Ask:** "Video biasanya dibuka dan ditutup bagaimana?" Offer complete example sentences in the chosen tone.
  1. (Rekomendasi) Buka dengan kejadian production, tutup dengan trade-off.
  2. Buka dengan anggapan yang keliru, tutup dengan cara pandang baru.
  3. Buka dengan pertanyaan inti, tutup dengan rangkuman.
- **Strong:** "Buka dengan kejadian nyata seperti 'Jam 2 pagi, database lo tiba-tiba penuh', tutup dengan biaya solusinya."
- **Weak:** "Yang bikin penasaran."
- **Follow-up:** "Penasaran karena masalahnya terasa dekat, atau karena klaimnya mengejutkan? Pilih contoh kalimat yang paling cocok."

### Hal yang dihindari

- **Must be clear:** words, topics, claims, or editorial approaches that are off limits. "Tidak ada" also fills it.
- **Ask:** "Ada yang tidak boleh muncul?"
  1. (Rekomendasi) Clickbait, angka tanpa sumber, dan solusi tanpa trade-off.
  2. Hanya clickbait.
  3. Tidak ada.
- **Strong:** "Tidak pakai '99% developer nggak tau', tidak menyebut angka performa tanpa sumber."
- **Weak:** "Yang jelek-jelek."
- **Follow-up:** "Konten seperti apa yang pernah bikin lo males nonton?"

### Posisi channel (optional)

- **Must be clear:** what the channel is about, the value for viewers, and what makes it distinct.
- **Ask:** "Apa yang bikin orang follow channel ini?"
  1. (Rekomendasi) Kasus production dan keputusan desainnya.
  2. Konsep fundamental yang dijelaskan secara visual.
  3. Perbandingan teknologi dan kapan memakainya.
- **Strong:** "Menjelaskan trade-off system design dari kasus production, bukan sekadar definisi."
- **Weak:** "Channel edukasi teknologi."
- **Follow-up:** "Banyak channel edukasi teknologi. Apa yang penonton dapat di sini tapi tidak di tempat lain?"

### Suara narator (optional)

- **Must be clear:** `TTS` with a voice name, or `rekam sendiri`. Without this section, videos use TTS with voice `M1`.
- **Ask:** "Narasinya pakai suara apa?"
  1. (Rekomendasi) TTS `M1`: timing otomatis.
  2. TTS suara lain.
  3. Rekam sendiri: timing ditulis manual dan MP4 tanpa suara.
- **Strong:** "TTS M1."
- **Weak:** "Suara yang enak."
- **Follow-up:** "Mau dicoba dulu dengan M1, atau lo mau rekam sendiri?"

### Style default (optional)

- **Must be clear:** the name of an existing preset, listed as in "Choosing a style" of `../style/SKILL.md`.
- **Ask:** "Preset style mana yang jadi default?" Describe each preset from its "Mood dan kesan".
  1. (Rekomendasi) The preset that fits the audience and tone best.
  2. Other presets.
  3. Tanpa default: dipilih di setiap video.
- **Strong:** "doodle."
- **Weak:** "Yang keren."
- **Follow-up:** "Lebih ke catatan santai, gambar teknik yang presisi, atau papan tulis pengajar?"

## Template

```markdown
# SOUL

## Audience utama

[Who, what they know, what they want to learn]

## Bahasa dan nada

[Language, form of address, how casual]

## Pola pembuka dan penutup

- Pembuka: [pattern]
- Penutup: [pattern]

## Hal yang dihindari

[List, or "Tidak ada"]
```

Add the optional sections below these, with their names as headings.

## Example

```markdown
# SOUL

## Audience utama

Backend engineer junior-menengah yang sudah pernah membuat API, tapi belum pernah menangani traffic tinggi.

## Bahasa dan nada

Bahasa Indonesia santai, pakai "gue" dan "lo". Istilah teknis tetap English.

## Pola pembuka dan penutup

- Pembuka: kejadian production, misalnya "Jam 2 pagi, database lo tiba-tiba penuh."
- Penutup: trade-off, misalnya "Cepat iya, tapi data lo bisa basi."

## Hal yang dihindari

- Clickbait dan klaim lebay.
- Angka performa tanpa sumber.

## Posisi channel

Menjelaskan keputusan system design dari kasus production, lengkap dengan biayanya.

## Suara narator

TTS, M1

## Style default

doodle
```

## Saving

1. Show the full content of `SOUL.md`, then **STOP** and wait for the user to approve it. Do not write any file before that.
2. Once approved, save it to `~/.motion-lab/SOUL.md`. If that folder is not writable, stop and report it. Do not pick another location.
3. Continue with the user's original request.

When editing an existing `SOUL.md`, change only what was asked. Changes apply to future videos.

## Principles

- `SOUL.md` holds stable decisions that apply to many videos. Decisions for one video belong in its brief.
- Keep the audience focused. An audience that is too broad gives no direction.
- Only update `SOUL.md` when the user explicitly asks to change the channel identity.
