# STYLE

## Mood dan kesan

Santai, ramah, seperti catatan tangan di kertas krem. Cocok untuk menjelaskan konsep tanpa terasa kaku.

## Warna

| Role | Hex | Pemakaian |
| --- | --- | --- |
| paper | `#FAF8F2` | latar |
| surface | `#FFFFFF` | isi card |
| ink | `#17181C` | teks dan garis |
| muted | `#8D9097` | teks sekunder, packet yang menunggu |
| highlight | `#BDF3CC` | sorotan (mint), blob di latar |
| good | `#1E9E63` | berhasil |
| bad | `#E2493B` | gagal |
| warn | `#D07A0C` | peringatan |
| info | `#3B7DDD` | request yang dikirim |

Warna isi per jenis komponen (export `tints`): client `#CFE2FC`, service `#DDD8FA`, cache `#FFE9A8`, database `#C9F0D6`, lock `#FFDDBB`, queue `#FAD3E2`.

## Font

Patrick Hand (`fonts/PatrickHand-Regular.ttf`, lisensi OFL), dipakai untuk semua teks.

## Background

Kertas krem `#FAF8F2` dengan dua blob mint transparan: satu di pojok kiri atas, satu di pojok kanan bawah.

## Bentuk dan garis

Garis tebal (`strokeWidth` 6), ujung dan sudut membulat, card putih dengan sudut melengkung. Packet khas style ini berbentuk amplop (export `Packet`).

## Gaya ilustrasi

Line icon sederhana dengan lingkaran warna lembut di belakangnya, seperti doodle di buku catatan. Tanpa bayangan dan tanpa efek 3D.

## Gaya motion

Luwes dan sedikit memantul: elemen muncul dengan `pop`, garis digambar bertahap, gerakan memakai easing halus.

## Teks di layar

Pendek, berupa kata kunci atau label. Sorotan mint untuk bagian yang sedang dibahas.

## Hal yang dihindari

Gradient mengkilap, glow, warna neon, latar gelap, dan layar yang penuh teks.
