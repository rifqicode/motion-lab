# Content brief

Diskusi dengan user sampai jelas konten seperti apa yang mau dibuat dan untuk siapa.

**Input:** permintaan user dan `~/.motion-lab/SOUL.md`. Kalau `SOUL.md` belum ada, jalankan `init.md` dulu.
**Output:** brief yang dikonfirmasi user, di bagian atas `~/.motion-lab/videos/<id>/script.md`.

## Yang harus jelas

| Aspek | Bobot | Yang harus jelas |
| --- | --- | --- |
| Topik dan angle | 30% | Satu masalah spesifik yang dibahas |
| Takeaway | 25% | Satu hal yang harus diingat setelah nonton |
| Alur cerita | 20% | Kondisi normal, masalah, dampak, dan solusi kalau dibahas |
| Audience | 15% | Dari `SOUL.md`; tanyakan hanya kalau topiknya tidak pas untuk audience itu |
| Kedalaman | 10% | Istilah yang dijelaskan dan yang dilewati |

Style, bahasa, dan nada diambil dari `SOUL.md` dan tidak ditanyakan lagi. Kalau user minta beda untuk satu video, catat di brief video itu tanpa mengubah `SOUL.md`. Durasi tidak ditanyakan.

## Cek kecocokan topik

Sebelum menawarkan angle atau alur, cocokkan dengan "Jenis scene" di `script-writer.md`. Tawarkan hanya yang bisa digambar.

Kalau topiknya tidak cocok, jelaskan alasannya dan tawarkan sudut lain yang bisa. Kalau tidak ada, berhenti. Jangan memaksakan topik ke scene yang artinya beda.

## Cara menghitung

- Tiap aspek bernilai nol, setengah, atau penuh. Setengah berarti arahnya sudah ada tapi belum spesifik.
- Penuh hanya kalau user menjawab atau menyetujuinya. Tebakan sendiri tidak dihitung.
- Isi `SOUL.md` sudah disetujui user, jadi dihitung penuh.
- Persentase ini mengukur kelengkapan brief, bukan kualitas video.

## Cara bertanya

- Satu pertanyaan per giliran, mulai dari aspek belum jelas yang bobotnya paling besar.
- Beri 2-4 opsi konkret sesuai topik, dengan dampak tiap opsi. Taruh rekomendasi di urutan pertama. User selalu boleh menjawab bebas.
- Pakai `AskUserQuestion` kalau tersedia, kalau tidak pakai daftar bernomor.
- Tampilkan persentase dan aspek yang belum jelas di tiap pertanyaan, lalu hitung ulang setelah dijawab.
- Jangan menanyakan hal yang sudah jelas dari permintaan awal.
- Kalau user menjawab "terserah", pakai rekomendasi, sebutkan pilihannya, dan hitung sebagai disetujui.
- Kalau jawaban bertentangan dengan jawaban sebelumnya, turunkan nilainya dan tanyakan lagi.
- Kalau user minta langsung lanjut, tampilkan default untuk semua sisa aspek dan minta persetujuan sekali. Disetujui berarti 100%.
- Lanjutkan sampai 100%.

Contoh:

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

Kalau solusi tidak dibahas, tulis "Solusi: tidak dibahas".

## Menyimpan

1. Tentukan ID dari topik: huruf kecil, angka, dan tanda hubung, diawali huruf atau angka, maksimal 32 karakter. Kalau `~/.motion-lab/videos/<id>/` sudah ada, tanya user: revisi video itu atau pakai ID baru.
2. Tampilkan brief lengkap beserta ID-nya, lalu **berhenti dan tunggu konfirmasi user**. Brief 100% tetap harus dikonfirmasi.
3. Setelah dikonfirmasi, simpan ke `~/.motion-lab/videos/<id>/script.md`, lalu lanjut ke `script-writer.md`. Kalau folder itu tidak bisa ditulis, berhenti dan lapor.

## Perubahan setelah dikonfirmasi

Perbarui aspek yang berubah dan aspek lain yang terdampak, lalu minta konfirmasi ulang. Jangan mengulang diskusi dari awal.
