# STYLE

## Mood dan kesan

Teknis, tenang, presisi, seperti gambar teknik di atas kertas biru gelap. Cocok untuk arsitektur dan cara kerja sistem.

## Warna

| Role | Hex | Pemakaian |
| --- | --- | --- |
| paper | `#071626` | latar |
| surface | `#0C2238` | isi panel |
| ink | `#EAF6FF` | teks dan garis |
| muted | `#7FA6C2` | teks sekunder, packet yang menunggu |
| highlight | `#1B4F72` | sorotan |
| good | `#5DF2B0` | berhasil |
| bad | `#FF5D5D` | gagal |
| warn | `#FFC857` | peringatan |
| info | `#5CC8FF` | aksen cyan |

Warna isi per jenis komponen (export `tints`): client `#123A5C`, service `#2A2F63`, cache `#4A3D17`, database `#124536`, lock `#4F3319`, queue `#4A2340`.

## Font

JetBrains Mono (`fonts/JetBrainsMono.ttf`, weight 100-800, lisensi OFL), monospace untuk semua teks dan code.

## Background

Latar `#071626` dengan grid kecil 36px dan grid besar 180px warna `#12304B`, plus cahaya radial `#14476E` di tengah layar.

## Bentuk dan garis

Garis tipis dan rapi (`strokeWidth` 4), bentuk geometris. Packet khas style ini berupa kotak bercahaya dengan ekor yang mengikuti arah gerak (export `Packet`).

## Gaya ilustrasi

Diagram teknik: node, panel, dan panah yang sejajar dengan grid. Line icon tanpa dekorasi.

## Gaya motion

Presisi dan linear untuk aliran data, easing halus untuk kamera dan panel. Tanpa pantulan.

## Teks di layar

Label singkat seperti anotasi diagram, nama komponen, dan potongan code. Perhatikan panjang teks karena font monospace lebar.

## Hal yang dihindari

Bentuk coretan tangan, warna pastel terang, animasi memantul, dan paragraf panjang.
