# Script writer

Mengubah brief yang sudah dikonfirmasi user menjadi script per scene yang siap direview.

**Input:** brief di `~/.motion-lab/videos/<id>/script.md` dan `~/.motion-lab/SOUL.md`.
**Output:** script per scene di file yang sama, di bawah brief.

Kalau brief belum dikonfirmasi, kembali ke `content-brief.md`. Jangan mengisi bagian yang kosong dengan tebakan.

## Susunan cerita

| Bagian | Isi |
| --- | --- |
| Hook | Pola pembuka dari `SOUL.md`, menyebut istilahnya |
| Definisi | Arti istilahnya, dibuka bertahap dari hal yang sudah dikenal |
| Alur | Kondisi normal, lalu masalah, lalu dampaknya |
| Solusi | Kejadian yang sama setelah diperbaiki |
| Closing | Pola penutup dari `SOUL.md`, lalu takeaway dari brief |

- Satu bagian boleh terdiri dari beberapa scene. Jumlah scene mengikuti kebutuhan cerita.
- Mulai scene baru saat situasi, susunan komponen, atau pertanyaan yang dijawab berubah.
- Kalau brief tidak membahas solusi, lewati bagian Solusi.
- Tidak ada target durasi. Jangan memotong penjelasan yang dibutuhkan atau menambah kalimat demi mengejar panjang tertentu. Kalimat yang tidak mendukung takeaway tetap dibuang.

## Jenis scene

Tiap scene memakai satu jenis:

| Jenis | Dipakai untuk | Yang bisa terjadi di layar |
| --- | --- | --- |
| `hook` | Pembuka, definisi, closing | 1-3 kalimat muncul bertahap, dengan ikon besar yang bisa diserbu request; ikon cache bisa expired |
| `diagram` | Request dan jawaban antar komponen | 2-4 baris, maksimal 3 komponen per baris. Komponen bisa kewalahan, mati, atau hidup lagi; cache bisa expired |
| `comparison` | Tanpa vs pakai solusi | Dua panel: semua request jalan bareng, dan satu request jalan sementara sisanya menunggu |
| `lock` | Dua proses berebut dua resource | Proses mengambil, menunggu, dan melepas lock; bisa deadlock |

Isi kode, terminal, grafik, dan isi antrean belum bisa digambar. Kalau sebuah kalimat butuh itu, ubah cara menjelaskannya. Kalau tidak bisa tanpa mengubah angle, tanya user.

## Aturan teks

- Satu ide per video dan satu kejadian per kalimat.
- Bahasa, nada, dan hal yang dihindari ikut `SOUL.md`, kecuali brief menyebut lain.
- Tulis seperti ngobrol. Istilah teknis tetap English.
- Jelaskan istilah sebelum memakainya, sesuai kedalaman di brief.
- Judul maksimal 48 karakter, kalimat maksimal 60, termasuk spasi. Hitung dengan command, jangan dikira-kira.
- Tanpa emoji, simbol panah, atau baris baru di dalam satu teks.
- Video belum punya suara, jadi ceritanya harus bisa dipahami dari teks dan gambar saja.
- Angka, perilaku tool tertentu, dan klaim lain yang belum pasti ditulis di "Perlu dicek". Jangan disembunyikan atau ditulis seolah pasti.

## Format

Mulai dengan ringkasan susunan, lalu detail tiap scene:

- **Tampilan:** apa saja yang ada di layar dan susunannya.
- **Tabel:** urutan kejadian, satu baris per kalimat. Kolom visual menceritakan kejadiannya, bukan warna, koordinat, nama action, atau detik.

```markdown
## Script

**Susunan:** 5 scene
1. Hook: kenalan sama istilah deadlock
2. Definisi: dua proses saling nunggu
3. Alur: dua transfer saling mengunci
4. Solusi: urutan lock disamakan
5. Closing: takeaway

### Scene 1 - Hook (`hook`)

**Judul:** Pernah denger istilah deadlock?
**Tampilan:** ikon lock besar

| # | Teks layar | Yang terjadi di visual |
| --- | --- | --- |
| 1 | Kalau belum, sini gue jelasin | Request berdatangan ke ikon lock |

### Scene 2 - Definisi (`hook`)

**Judul:** Deadlock itu apa sih?
**Tampilan:** ikon lock besar

| # | Teks layar | Yang terjadi di visual |
| --- | --- | --- |
| 1 | Jadi, ada dua proses yang jalan bareng | Kalimat pertama muncul |
| 2 | Masing-masing udah pegang satu lock | Kalimat kedua muncul di bawahnya |
| 3 | Terus dua-duanya nunggu lock yang dipegang lawannya | Kalimat ketiga muncul di bawahnya |

### Scene 3 - Alur (`lock`)

**Judul:** Contohnya, dua transfer barengan
**Tampilan:** Transfer 1 dan Transfer 2 di kiri, Akun A dan Akun B di kanan

| # | Teks layar | Yang terjadi di visual |
| --- | --- | --- |
| 1 | Transfer 1 ngunci akun A dulu | Transfer 1 memegang lock Akun A |
| 2 | Barengan, transfer 2 ngunci akun B | Transfer 2 memegang lock Akun B |
| 3 | Transfer 1 butuh akun B, tapi lagi dikunci | Transfer 1 menunggu Akun B |
| 4 | Transfer 2 butuh akun A, dikunci juga | Transfer 2 menunggu Akun A |
| 5 | Saling nunggu, nggak ada yang bisa lanjut | Deadlock disorot |
| 6 | Biasanya database batalin salah satunya | Transfer 2 batal, Transfer 1 dapat Akun B |

### Scene 4 - Solusi (`lock`)

**Judul:** Terus solusinya gimana?
**Tampilan:** sama seperti Scene 3, mulai dari awal lagi

| # | Teks layar | Yang terjadi di visual |
| --- | --- | --- |
| 1 | Semua transfer wajib ngunci akun A dulu | Transfer 1 memegang lock Akun A |
| 2 | Transfer 2 nunggu, tapi belum pegang apa-apa | Transfer 2 menunggu Akun A |
| 3 | Jadi transfer 1 bebas ngunci akun B | Transfer 1 memegang lock Akun B |
| 4 | Transfer 1 selesai, lock-nya dilepas | Transfer 2 mendapat Akun A |
| 5 | Sekarang giliran transfer 2, aman | Transfer 2 memegang Akun B, lalu selesai |

### Scene 5 - Closing (`hook`)

**Judul:** Jadi, intinya...
**Tampilan:** ikon lock besar

| # | Teks layar | Yang terjadi di visual |
| --- | --- | --- |
| 1 | Deadlock itu saling nunggu yang nggak ada ujungnya | Kalimat pertama muncul |
| 2 | Biar aman, ambil lock-nya selalu dengan urutan yang sama | Kalimat kedua muncul di bawahnya |

### Perlu dicek

- Database membatalkan salah satu transaksi: perilakunya bisa beda tiap database.
```

Contoh ini menunjukkan format, bukan jumlah scene yang wajib. Kalau tidak ada yang perlu dicek, tulis "Tidak ada".

## Sebelum ditunjukkan ke user

1. Ringkasan susunan cocok dengan detail scene-nya.
2. Takeaway di brief tersampaikan di Closing.
3. Kondisi normal muncul sebelum masalahnya.
4. Ceritanya tetap nyambung kalau hanya teks layarnya yang dibaca.
5. Semua batas karakter terpenuhi, dan tiap visual bisa digambar oleh jenis scene-nya.

Tampilkan script lengkap beserta "Perlu dicek", lalu **berhenti dan tunggu review user**. Jangan menulis Scene Spec sebelum script disetujui.

## Revisi

- Ubah hanya scene yang diminta dan scene yang ikut terdampak, lalu sebutkan apa saja yang berubah.
- Kalau topik, audience, atau takeaway berubah, perbarui brief dan minta konfirmasi dulu.
- Script yang berubah harus disetujui lagi sebelum spec-nya diperbarui.
