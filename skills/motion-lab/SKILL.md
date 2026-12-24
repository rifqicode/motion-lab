---
name: motion-lab
description: Membuat video explainer tech pendek format vertikal (MP4 9:16) dari sebuah topik, lewat diskusi brief, script per scene, lalu render. Pakai saat user minta dibuatkan video, konten Shorts/Reels/TikTok, atau animasi penjelasan tentang konsep backend atau system design, dan saat user mau merevisi script, scene, timing, atau style video motion-lab yang sudah ada, atau mengubah identitas channel di SOUL.md.
---

# motion-lab

Dari topik menjadi video explainer pendek. User menyetujui tiap tahap sebelum lanjut.

`<skill-dir>` di bawah adalah folder tempat `SKILL.md` ini berada. Path `engine/` dan `references/` dihitung dari folder itu. Baca panduan tiap tahap saat tahapnya dimulai, tidak perlu semuanya di awal.

## Data user

```text
~/.motion-lab/
  SOUL.md                  identitas channel
  videos/<id>/script.md    brief dan script
  videos/<id>/spec.json    Scene Spec
  videos/<id>/<style>.mp4  hasil render
```

Semua hasil produksi disimpan di sini, bukan di folder skill atau project yang sedang dibuka.

## Alur video baru

1. **Identitas channel.** Baca `~/.motion-lab/SOUL.md`. Kalau belum ada atau tidak lengkap, ikuti `references/init.md`.
2. **Brief.** Ikuti `references/content-brief.md` sampai 100%.
   **STOP: tunggu user mengonfirmasi brief.**
3. **Script.** Ikuti `references/script-writer.md`.
   **STOP: tunggu user menyetujui script.**
4. **Scene Spec.** Ikuti `references/scene-planner.md` sampai `validate` lolos tanpa warning.
5. **Render** satu video dengan style dari `SOUL.md`, atau style khusus di brief.
6. **Serahkan** path MP4 dan daftar "Perlu dicek" yang masih terbuka.
   **STOP: tunggu review user.** Style lain hanya dirender kalau diminta.

## Revisi video yang ada

Baca `script.md` dan `spec.json` video itu dulu, lalu mulai dari tahap yang sesuai:

| Yang berubah | Mulai dari |
| --- | --- |
| Topik, audience, atau takeaway | Brief |
| Teks, urutan cerita, atau kejadian | Script |
| Timing saja | Scene Spec |
| Style saja | Render |

Tahap setelahnya tetap dijalankan, termasuk titik STOP-nya. Kalau tidak jelas video mana yang dimaksud, tampilkan isi `~/.motion-lab/videos/` dan tanya user.

## Command

```bash
npm --prefix <skill-dir>/engine run -s validate -- ~/.motion-lab/videos/<id>/spec.json
npm --prefix <skill-dir>/engine run -s render -- ~/.motion-lab/videos/<id>/spec.json <style> ~/.motion-lab/videos/<id>
```

- Kalau `engine/node_modules` belum ada, minta izin user sebelum menjalankan `npm --prefix <skill-dir>/engine ci`.
- Selalu isi folder output. Tanpa itu, video tersimpan di dalam folder skill.
- Jalankan render di background dan tunggu sampai selesai. Jangan diulang hanya karena lama, dan jangan render beberapa video bersamaan.
- Render ulang mengganti MP4 lama dengan style yang sama setelah berhasil. Kalau gagal, MP4 lama tetap utuh; tunjukkan error-nya ke user.

## Aturan

- Jangan mengubah isi folder skill saat membuat video. Scene, action, atau style baru adalah pekerjaan terpisah; sampaikan ke user kalau dibutuhkan.
- Jangan melewati titik STOP, kecuali user jelas meminta tahap itu dilewati.
- Jangan bilang videonya bagus atau layak upload. Sebutkan apa yang sudah dicek dan biarkan user menilai.
