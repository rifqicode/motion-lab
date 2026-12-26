# STYLE

## Mood dan kesan

Seperti mengajar di depan whiteboard: hangat, spontan, dan jelas.

## Warna

| Role | Hex | Pemakaian |
| --- | --- | --- |
| paper | `#FBF8F0` | latar |
| surface | `#FFFFFF` | isi card |
| ink | `#2A2C33` | teks dan garis |
| muted | `#8B8E96` | teks sekunder, packet yang menunggu |
| highlight | `#FFE27A` | stabilo kuning |
| good | `#2E9560` | berhasil |
| bad | `#D9432F` | gagal |
| warn | `#C9730A` | peringatan |
| info | `#2F6FC4` | request yang dikirim |

Warna isi per jenis komponen (export `tints`): client `#BFD9F7`, service `#D8CCF3`, cache `#FFE08A`, database `#BFE5CD`, lock `#F9CFA6`, queue `#F7C8DC`.

## Font

Patrick Hand (`fonts/PatrickHand-Regular.ttf`, lisensi OFL), dipakai untuk semua teks.

## Background

Putih hangat `#FBF8F0` dengan 260 bintik kecil `#B9AD93` transparan sebagai tekstur, posisinya tetap di setiap frame.

## Bentuk dan garis

Garis sedang (`strokeWidth` 5). Untuk kesan gambar tangan pakai `roughjs` dengan seed tetap supaya garis tidak berkedip. Packet khas style ini berupa amplop sketsa (export `Packet`).

## Gaya ilustrasi

Sketsa spidol: kotak, panah, dan icon sederhana dengan warna isi lembut.

## Gaya motion

Elemen digambar bertahap seperti sedang ditulis, lalu muncul dengan easing halus.

## Teks di layar

Kata kunci pendek seperti tulisan pengajar di papan. Stabilo kuning untuk penekanan.

## Hal yang dihindari

Glow, gradient, latar gelap, bentuk yang terlalu kaku, dan papan yang penuh sesak.
