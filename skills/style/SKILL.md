---
name: style
description: 'Motion Lab stage: choose, create, adjust, or save a visual style.'
argument-hint: '[video id or preset name]'
disable-model-invocation: true
---

# Style

`<plugin-root>` is the `../..` folder. Paths starting with `../` are relative to this skill's folder.

## When run as `/motion-lab:style`

Skip this section if you are reading this file as part of the full workflow.

Run only this stage for: $ARGUMENTS

1. Read `../motion-lab/SKILL.md` for the shared rules.
2. The argument is a video ID or a preset name. If it is neither, or there is no argument, ask whether this is for a video or for a preset. A preset does not need a video.
3. Stop when the style is approved and saved. For a video, name the next command: `/motion-lab:visual-concept <id>`.

## Guide

A style is how a video looks. `STYLE.md` records the user's visual preferences and is the source of truth; `style.tsx` implements it. A preset is a named folder with `STYLE.md`, `style.tsx`, and `fonts/`.

Use this guide to choose, adjust, create, save, or change a style.

## Choosing a style

Do this at the start of the visual concept stage. Presets are in two places:

- `~/.motion-lab/styles/<name>/`: the user's presets.
- `<plugin-root>/presets/<name>/`: built-in presets. Never edit them.

On the same name, the user's preset wins and is never overwritten by the built-in one.

Ask one question with these options, recommending the `Style default` of `SOUL.md` if there is one:

1. Use the default.
2. Another preset. Describe each from its "Mood dan kesan".
3. A preset with adjustments for this video only.
4. A new style.

If the default names a preset that does not exist, say so and ask. If the video already has a `STYLE.md`, keep it unless the user asks for another.

### Using a preset

1. For a built-in preset that the user does not have yet, copy its whole folder to `~/.motion-lab/styles/<name>/`.
2. Copy `STYLE.md`, `style.tsx`, and `fonts/` from the user's preset into the video folder, keeping the same relative paths. A preset may not have a `style.tsx` yet; it is then written at the code stage.

A video never reads a preset when rendering, so changing a preset does not change existing videos.

### Adjusting for one video

Change `STYLE.md` and `style.tsx` in the video folder only. Ask about the changed sections, show the changes, and **STOP** for approval before writing.

### Creating a new style

Fill in `STYLE.md` with the questions below and save it in the video folder. `style.tsx` and `fonts/` are added there at the code stage.

Outside a video, for example when the user only wants a new preset, ask for its name and save it to `~/.motion-lab/styles/<name>/`. Its `style.tsx` is added after the first video that uses it is approved.

## Saving a preset

After the user approves a video with a new or adjusted style, offer to save it. On yes, copy `STYLE.md`, `style.tsx`, and `fonts/` from the video folder to `~/.motion-lab/styles/<name>/`. A name uses lowercase letters, digits, and hyphens.

If the user already has a preset with that name, ask whether to update it or use another name. Never overwrite it without approval. A preset saved under a built-in name takes its place from then on; tell the user.

## Changing a preset

Change only the user's preset; copy a built-in one first. Always update `STYLE.md` and `style.tsx` together, so they never disagree. Show the changes and **STOP** for approval. A preset without a `style.tsx` yet only needs `STYLE.md`.

## Filling in STYLE.md

Follow "How to ask" in `../init/SKILL.md`, with the nine sections below, which count equally. When a section of an existing `STYLE.md` is empty, ask about it.

- Propose hex values from color descriptions, such as "biru dongker", and show them per role.
- Check the contrast of `ink` against `paper`, `surface`, and `highlight` (at least 4.5:1), and of `muted` against `paper` and `surface` (at least 3:1). If it is too low, say so and propose a fix.

### Mood dan kesan

- **Must be clear:** the feeling the video gives and what it suits.
- **Ask:** "Videonya mau terasa seperti apa?"
  1. (Rekomendasi) Catatan tangan santai: ramah untuk konsep apa pun.
  2. Gambar teknik yang presisi: cocok untuk arsitektur.
  3. Editorial yang bersih: tenang dan minimal.
- **Strong:** "Tenang dan presisi, seperti gambar teknik di kertas biru."
- **Weak:** "Yang modern aja."
- **Follow-up:** "Modern yang mana: putih minimal, gelap dengan aksen terang, atau warna-warni yang playful?"

### Warna

- **Must be clear:** a hex for each role: `paper` (background), `surface` (panels and cards), `ink` (text and lines), `muted` (secondary), `highlight` (behind highlighted items), `good` (success), `bad` (failure), `warn` (warning), `info` (accent and requests).
- **Ask:** "Latar dan warna utamanya mau bagaimana?"
  1. (Rekomendasi) Palet yang mengikuti mood, ditampilkan per role.
  2. Latar terang dengan satu aksen.
  3. Latar gelap dengan aksen terang.
- **Strong:** "Latar krem, teks hampir hitam, sorotan mint."
- **Weak:** "Warnanya yang bagus."
- **Follow-up:** "Latarnya terang atau gelap, dan ada warna brand yang harus dipakai?"

### Font

- **Must be clear:** the font of the text, a second one if code needs it, and where each file comes from.
- **Ask:** "Hurufnya mau seperti apa?"
  1. (Rekomendasi) The built-in font that fits the mood: Patrick Hand (tulisan tangan) or JetBrains Mono (monospace).
  2. File font milik lo.
  3. Font lain, diunduh setelah lo setuju.
- **Strong:** "Patrick Hand untuk teks, JetBrains Mono untuk code."
- **Weak:** "Yang enak dibaca."
- **Follow-up:** "Enak dibaca yang tegas seperti sans-serif, monospace, atau tulisan tangan?"

Font files go into the style's `fonts/` folder. Take one from a built-in preset or from the user, or download it only after the user agrees and you have checked that its license allows this use. Keep the license next to the font.

### Background

- **Must be clear:** what is behind every scene: color, pattern, texture, shapes.
- **Ask:** "Background-nya polos atau ada tekstur?"
  1. (Rekomendasi) Polos dengan aksen tipis di pinggir: teks tetap jelas.
  2. Pola, misalnya grid atau titik.
  3. Polos total.
- **Strong:** "Biru gelap dengan grid tipis dan cahaya di tengah."
- **Weak:** "Jangan sepi."
- **Follow-up:** "Diisi apa: grid, bintik kertas, atau bentuk besar samar di pojok?"

### Bentuk dan garis

- **Must be clear:** line thickness (`strokeWidth`), corners, and the look of shapes, including a packet of its own if wanted.
- **Ask:** "Garis dan bentuknya bagaimana?"
  1. (Rekomendasi) Garis sedang, sudut membulat.
  2. Garis tipis, sudut tajam.
  3. Garis tebal seperti spidol.
- **Strong:** "Garis tebal membulat, card putih dengan sudut melengkung."
- **Weak:** "Yang rapi."
- **Follow-up:** "Rapi yang geometris dan presisi, atau rapi tapi tetap terasa digambar tangan?"

### Gaya ilustrasi

- **Must be clear:** how objects and diagrams are drawn.
- **Ask:** "Objeknya digambar seperti apa?"
  1. (Rekomendasi) Line icon sederhana dengan warna isi lembut.
  2. Diagram teknik: node dan panah sejajar grid.
  3. Sketsa tangan.
- **Strong:** "Sketsa spidol dengan isi warna lembut, tanpa bayangan."
- **Weak:** "Yang lucu."
- **Follow-up:** "Lucu dari bentuk membulat, ekspresi pada objek, atau coretan tangan?"

### Gaya motion

- **Must be clear:** how elements appear and move.
- **Ask:** "Gerakannya mau seperti apa?"
  1. (Rekomendasi) Easing halus, tanpa efek berlebihan.
  2. Luwes dan sedikit memantul.
  3. Digambar bertahap seperti ditulis.
- **Strong:** "Garis digambar bertahap, objek muncul dengan sedikit pantulan."
- **Weak:** "Yang smooth."
- **Follow-up:** "Smooth yang tenang dan linear, atau yang membal dan hidup?"

### Teks di layar

- **Must be clear:** how much text appears and its role. None at all is a valid answer.
- **Ask:** "Seberapa banyak teks di layar?"
  1. (Rekomendasi) Label dan kata kunci pendek.
  2. Label ditambah kalimat singkat untuk poin penting.
  3. Hampir tanpa teks.
- **Strong:** "Hanya nama komponen dan kata kunci, kalimat lengkap tidak ditampilkan."
- **Weak:** "Secukupnya."
- **Follow-up:** "Cukup nama komponen, atau poin pentingnya juga ditulis?"

### Hal yang dihindari

- **Must be clear:** visual choices that are off limits. "Tidak ada" also fills it.
- **Ask:** "Ada tampilan yang tidak lo suka?"
  1. (Rekomendasi) Yang bertentangan dengan mood, disebut satu per satu.
  2. Glow dan gradient.
  3. Tidak ada.
- **Strong:** "Tidak pakai neon, latar gelap, atau layar penuh teks."
- **Weak:** "Yang norak."
- **Follow-up:** "Norak itu yang mana: glow, gradient, warna mencolok, atau animasi yang ramai?"

## Template

```markdown
# STYLE

## Mood dan kesan

## Warna

| Role | Hex | Pemakaian |
| --- | --- | --- |
| paper | | |
| surface | | |
| ink | | |
| muted | | |
| highlight | | |
| good | | |
| bad | | |
| warn | | |
| info | | |

## Font

## Background

## Bentuk dan garis

## Gaya ilustrasi

## Gaya motion

## Teks di layar

## Hal yang dihindari
```

For a complete example, read `<plugin-root>/presets/doodle/STYLE.md`.

Show the full draft, then **STOP** and wait for approval before saving.

## Writing style.tsx

Write it from the approved `STYLE.md`, at the code stage. The built-in presets are working examples.

- Export `style: Style`, with the type imported from `motion-lab`:
  - `fonts`: the first one is the default. Import each file from `./fonts/...` (`.ttf`, `.otf`, `.woff`, or `.woff2`) and use it as `src`.
  - `colors`: all nine roles.
  - `strokeWidth`: more than 0.
  - `Background`: a component that returns SVG for a 1080 x 1920 screen.
- Optionally export extras the style needs, such as `tints` (fill colors per kind of component) or its own `Packet` (props: `PacketProps`). Record them in `STYLE.md`.
- Draw the background in code, since a preset only carries `STYLE.md`, `style.tsx`, and `fonts/`.
- The animation rules of `../code/SKILL.md` apply here too.
