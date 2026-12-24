# Init

Membuat `~/.motion-lab/SOUL.md`, yaitu identitas channel yang dipakai di semua video.

Jalankan kalau file itu belum ada, atau saat user minta mengubah identitas channel. Kalau file sudah ada tapi ada bagian yang kosong atau style-nya tidak dikenal engine, tanyakan bagian itu saja.

## Yang ditanyakan

Tiap bagian bernilai 20%.

| Bagian | Yang harus jelas |
| --- | --- |
| Style visual | Satu nama style dari `engine/src/styles/names.ts`. Rekomendasi: `doodle` |
| Audience utama | Siapa penontonnya dan apa yang sudah mereka pahami |
| Bahasa dan nada | Bahasa, sapaan, dan seberapa santai |
| Pola pembuka dan penutup | Kalimat yang dipakai berulang di awal dan akhir video |
| Hal yang dihindari | Kata, gaya, atau topik. Dianggap terisi kalau user bilang tidak ada |

Durasi tidak ditanyakan, karena panjang video mengikuti isi.

## Cara bertanya

- Ikuti "Cara menghitung" dan "Cara bertanya" di `content-brief.md`, dengan bagian dan bobot di atas.
- Untuk style visual, cari MP4 contoh di `engine/out/*/<style>.mp4` dan berikan path-nya kalau ada. Kalau tidak ada, jelaskan bedanya dengan singkat. Jangan render contoh tanpa diminta.
- Untuk pola pembuka dan penutup, tawarkan contoh kalimat jadi yang sesuai dengan nada pilihan user.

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

## Menyimpan

1. Tampilkan isi lengkap `SOUL.md`, lalu **berhenti dan tunggu konfirmasi user**. Sebelum itu jangan menulis file apa pun.
2. Setelah dikonfirmasi, simpan ke `~/.motion-lab/SOUL.md`. Kalau folder itu tidak bisa ditulis, berhenti dan lapor. Jangan pindah lokasi.
3. Lanjutkan permintaan awal user, misalnya diskusi konten.

Kalau `SOUL.md` diubah, ubah hanya bagian yang diminta. Perubahannya berlaku untuk video berikutnya; video lama tidak dirender ulang otomatis.
