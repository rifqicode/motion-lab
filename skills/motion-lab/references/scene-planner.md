# Scene planner

Mengubah script yang sudah disetujui user menjadi Scene Spec JSON yang bisa dirender.

**Input:** script di `~/.motion-lab/videos/<id>/script.md`.
**Output:** `~/.motion-lab/videos/<id>/spec.json`.

Kalau script belum disetujui, kembali ke `script-writer.md`.

## Baca dulu

1. `engine/src/spec/schema.ts`: semua field, batas, dan aturan. Kalau beda dengan panduan ini, schema yang benar.
2. Satu contoh di `engine/specs/` yang jenis scene-nya paling mirip:

| Contoh | Jenis scene |
| --- | --- |
| `cache-stampede.json` | `hook`, `diagram` lurus, `comparison` |
| `load-balancer.json` | `hook`, `diagram` bercabang dengan node mati |
| `deadlock.json` | `hook`, `lock` |

## Dari script ke spec

| Di script | Di spec |
| --- | --- |
| Scene dan jenisnya | Satu item di `scenes` dengan `type` yang sama dan urutan yang sama |
| Judul | `title` |
| Teks layar | `lines[].text` di `hook`, `cues[].note` di jenis lain |
| Tampilan | `visual` di `hook`, `nodes`, `rows`, dan `edges` di `diagram`, `node` dan `panels` di `comparison`, `processes` dan `resources` di `lock` |
| Yang terjadi di visual | `action` beserta `path`, `target`, `process`, atau `resource` |

- Salin judul dan teks persis seperti di script. Kalau tidak muat atau kejadiannya tidak bisa digambar, kembali ke user. Jangan mengubahnya diam-diam.
- Satu kalimat boleh butuh beberapa cue. Taruh `note` di cue pertama, cue berikutnya tanpa `note`.
- `id` spec sama dengan nama folder video. Pakai `version` 1 dan `fps` 30.
- Jangan menambah warna, font, ukuran, atau koordinat. Semua itu diatur engine.

## Catatan per jenis scene

**`hook`**
- `pose`: `talk` untuk pembuka, `think` untuk definisi atau masalah, `thumbs-up` untuk closing.
- Request sudah berdatangan ke ikon tanpa action. `flood` membuatnya membanjir. `expire` lalu `flood` membuat request tembus ke database.

**`diagram`**
- `rows` berisi ID node dari atas ke bawah. Pilih susunan paling sederhana yang cukup untuk ceritanya. Empat baris dengan cabang paling sempit, jadi pakai hanya kalau perlu.
- Satu request dari awal sampai tujuan cukup satu `send` dengan `path` lengkap. `path` untuk `reply` dimulai dari node yang menjawab.
- `flood` jalan terus sampai node di `path`-nya mati atau scene habis.

**`comparison`**
- Panel pertama tanpa solusi, panel kedua dengan solusi. Panel kedua muncul setelah cerita panel pertama selesai.
- `coalesce` harus diikuti `reply` di panel yang sama.

**`lock`**
- Status pegang dan tunggu dihitung engine dari urutan cue. Tulis `request` saja; engine yang menentukan dapat atau menunggu.
- `deadlock` hanya menyorot. Dua proses itu harus sudah saling menunggu.

## Timing

`atSec` dihitung dari awal scene, bukan awal video.

1. Mulai teks pertama sekitar detik 1-2, setelah gambarnya selesai muncul.
2. Tiap teks butuh waktu baca minimal jumlah karakter / 16 detik, dan tidak kurang dari 1,5 detik. Teks berikutnya baru muncul setelah itu.
3. Beri jeda minimal 1 detik antara request dan akibatnya, misalnya `flood` lalu `overload`.
4. `durationSec` adalah waktu teks terakhir ditambah waktu bacanya, minimal 2 detik. Kalau animasi terakhir selesai lebih lama, ikuti animasinya.

Tidak ada target durasi. Kalau satu scene lewat 60 detik, kembali ke script dan usulkan pemecahan scene.

## Contoh

Baris script:

| # | Teks layar | Yang terjadi di visual |
| --- | --- | --- |
| 1 | Request masuk lewat load balancer | Request jalan ke Server 1 dan jawabannya balik |
| 2 | Tiba-tiba server 1 mati | Server 1 mati |

Scene-nya:

```json
{
  "id": "server-down",
  "type": "diagram",
  "durationSec": 7.5,
  "title": "Kalau satu server mati?",
  "nodes": [
    { "id": "client", "label": "Client", "kind": "client" },
    { "id": "lb", "label": "Load balancer", "kind": "service" },
    { "id": "s1", "label": "Server 1", "kind": "service" },
    { "id": "s2", "label": "Server 2", "kind": "service" }
  ],
  "rows": [["client"], ["lb"], ["s1", "s2"]],
  "edges": [
    { "from": "client", "to": "lb" },
    { "from": "lb", "to": "s1" },
    { "from": "lb", "to": "s2" }
  ],
  "cues": [
    { "atSec": 2, "action": "send", "path": ["client", "lb", "s1"], "note": "Request masuk lewat load balancer" },
    { "atSec": 3.2, "action": "reply", "path": ["s1", "lb", "client"] },
    { "atSec": 5, "action": "down", "target": "s1", "note": "Tiba-tiba server 1 mati" }
  ]
}
```

## Validasi

Jalankan command `validate` di `SKILL.md`.

- **Error:** perbaiki field yang disebut. Setelah 2 kali perbaikan masih gagal, berhenti dan tunjukkan error-nya ke user.
- **Warning waktu baca:** geser cue atau perpanjang scene sampai warning-nya hilang. Jangan memendekkan teks.
- Kalau perbaikannya butuh mengubah teks atau kejadian, kembali ke script dan minta persetujuan.

Setelah valid, cocokkan lagi semua judul, teks, dan urutannya dengan script.
