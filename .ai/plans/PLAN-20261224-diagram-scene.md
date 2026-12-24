# Technical Implementation Plan — Scene `diagram`

> Status: APPROVED (2026-12-24) · Plan ID: PLAN-20261224-diagram-scene · Version: 0.1 · Owner: Orchestrator
> Terkait: PLAN-20261224-claude-skill (dikerjakan sebelum IMP-05)

## 1. Overview

**Problem:** Susunan node dikunci di kode. `architecture-flow` cuma bisa lurus, `fan-out` cuma bisa satu bentuk cabang, dan action keduanya beda.

**Target outcome:** Satu scene `diagram` yang susunannya diatur di JSON lewat `rows`. Posisi, ukuran, dan panah tetap dihitung engine.

**Scope:** schema dan validasi `diagram`, komponen `Diagram.tsx`, state tambahan di 3 style, migrasi `cache-stampede` dan `load-balancer`, hapus `architecture-flow` dan `fan-out`.

**Non-goals:** koordinat atau ukuran di JSON, panah dalam satu baris, panah yang melompati baris, perubahan pada `hook`, `comparison`, dan `lock`, dependency baru.

## 2. Format JSON

```json
{
  "id": "failure",
  "type": "diagram",
  "durationSec": 12,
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
    { "atSec": 2, "action": "send", "path": ["client", "lb", "s2"], "note": "Awalnya semua normal" },
    { "atSec": 4.5, "action": "down", "target": "s2", "note": "Tiba-tiba server 2 mati" },
    { "atSec": 7, "action": "send", "path": ["client", "lb", "s1"], "note": "Request-nya dialihkan" }
  ]
}
```

| Action | Field | Yang terjadi |
| --- | --- | --- |
| `send` | `path` | Satu request jalan ke bawah lewat node di `path` |
| `reply` | `path` | Satu jawaban jalan ke atas; `path` ditulis dari node yang menjawab |
| `flood` | `path` | Request membanjir sampai ada node di `path` yang mati atau scene habis |
| `expire` | `target` | Cache expired |
| `overload` | `target` | Node kewalahan |
| `down` / `up` | `target` | Node mati / hidup lagi |

`path` dipakai supaya satu request yang melewati load balancer cukup ditulis sebagai satu cue. Edge jadi tidak butuh ID.

## 3. Layout

Area diagram tetap y 480-1240 (760 px). Baris berisi 1 node memakai `Node`, baris berisi 2-3 node memakai `Tile` (tinggi 240). Sisa ruang dibagi rata jadi jarak antar baris.

| Susunan | Tinggi `Node` | Jarak antar baris |
| --- | --- | --- |
| 2 atau 3 baris, semua lurus | 160 | 440 atau 140 |
| 4 baris lurus | 130 | 80 |
| 3 baris, 1 bercabang | 130 | 130 |
| 3 baris, 2 bercabang | 130 | 75 |
| 4 baris, 1 bercabang | 110 | 63 |

Dua baris bercabang di 4 baris, atau tiga di 3 baris, hanya menyisakan sekitar 20 px untuk panah, jadi ditolak validasi.

- Panah antara dua baris berisi 1 node memakai `Edge`; selain itu memakai `Link`.
- Posisi node untuk contoh yang ada sama dengan sekarang. Animasi masuk `load-balancer` mundur 0,2 detik karena intro kedua scene lama disamakan.

## 4. Validasi

- 2-4 baris, 1-3 node per baris, dengan batas cabang di section 3.
- Tiap node ada tepat sekali di `rows` dan punya minimal satu edge.
- Edge menghubungkan baris ke baris tepat di bawahnya, tidak dobel, dan tidak saling menyilang.
- Label maksimal 16 karakter, atau 12 di baris bercabang.
- Tiap langkah `path` mengikuti edge yang ada: ke bawah untuk `send` dan `flood`, ke atas untuk `reply`.
- `path` tidak boleh melewati node yang sedang mati.
- `down` menunggu request terakhir yang lewat node itu selesai jalan; `up` hanya untuk node yang mati.
- `expire` hanya untuk node `cache`, sama seperti di `hook`.
- Cue tidak boleh jalan sebelum node dan panahnya selesai digambar: 1 detik + 0,4 detik per baris, sama seperti sekarang.

Error tetap menyebut path field dan alasannya.

## 5. Perubahan style

`Node` belum punya tampilan `down`, dan `Tile` belum punya tampilan `expired`. Keduanya ditambah di `blueprint`, `whiteboard`, dan `doodle`, memakai gaya yang sudah ada di primitive satunya. Tidak ada primitive baru.

## 6. Keputusan

| Decision | Status | Rationale |
| --- | --- | --- |
| Susunan diatur lewat JSON, tanpa koordinat | APPROVED | Permintaan user |
| `diagram` menggantikan dua scene lama, bukan menambah | APPROVED | Dua cara untuk hal yang sama membingungkan agent |
| `path` berisi node, edge tanpa ID | PROPOSED | Satu request cukup satu cue |
| Edge yang menyilang ditolak | PROPOSED | Susah dibaca di layar HP; bisa dilonggarkan nanti |
| Waktu jalan: 0,85 detik untuk satu langkah, 0,5 detik per langkah kalau lebih | PROPOSED | Sama dengan dua scene sekarang |
| `version` tetap 1 | PROPOSED | Belum ada spec user; yang dimigrasi cuma dua contoh bawaan |

## 7. Edge cases

| Case | Expected behavior |
| --- | --- |
| Cue di waktu yang sama | Diproses sesuai urutan di spec |
| Cue tidak berurutan di JSON | Diurutkan dulu, baru divalidasi |
| Node di tengah `path` mati saat `flood` jalan | Request terakhir sampai dulu, lalu flood berhenti |
| `flood` lagi setelah node `up` | Boleh, harus ditulis sebagai cue baru |
| `overload` lalu `down` lalu `up` | Node kembali normal |
| Spec memakai scene type lama | Ditolak dengan error di `scenes[n].type` |

## 8. Acceptance criteria

| ID | Behavior |
| --- | --- |
| AC-01 | Bentuk lurus, bercabang, dan menyatu lagi bisa dirender hanya dengan mengubah JSON |
| AC-02 | Susunan yang tidak muat ditolak dan menyebut field yang salah |
| AC-03 | Teks tidak terpotong dan node tidak bertabrakan di semua susunan pada section 3, di 3 style |
| AC-04 | Cerita, teks, dan timing dua spec contoh tidak berubah |
| AC-05 | Tidak ada sisa `architecture-flow` dan `fan-out` di kode engine |

## 9. Task

| ID | Deliverable | Dependency | Status |
| --- | --- | --- | --- |
| IMP-01 | Schema dan validasi `diagram`, beserta test | Approval | DONE |
| IMP-02 | State `down` di `Node` dan `expired` di `Tile`, di 3 style | Approval | DONE |
| IMP-03 | `Diagram.tsx` dan pendaftarannya di `Video.tsx` | IMP-01, IMP-02 | DONE |
| IMP-04 | Migrasi dua spec contoh, hapus dua scene lama, pindahkan test-nya | IMP-03 | DONE |
| IMP-05 | Perbarui bagian scene di PLAN-20261224-claude-skill | IMP-04 | DONE |
| GATE-01 | **User review** hasil render `doodle` | IMP-04 | DONE, user minta lanjut |

**Verifikasi:** typecheck, semua test, `validate` semua spec, still tiap susunan di section 3 di 3 style, dan perbandingan frame dua spec contoh sebelum dan sesudah migrasi. Goresan `whiteboard` dan sebaran `flood` bisa sedikit beda karena seed-nya memakai ID; posisi node harus sama.

## 10. Risiko

| ID | Risiko | Mitigasi |
| --- | --- | --- |
| R-01 | Jarak 63 px membuat panah dan paket kurang terlihat | Dicek lewat still di IMP-03; kalau jelek, 4 baris dibatasi untuk susunan lurus |
| R-02 | Spec valid tapi diagramnya terlalu ramai | Batas `rows` ketat, panduan memilih susunan ditulis di `scene-planner.md` |
| R-03 | Komponen jadi terlalu kompleks | Hitungan posisi dipisah ke fungsi murni yang bisa dites |

**Rollback:** repo belum punya commit, jadi salin `engine/src` dan `engine/specs` ke folder temp sebelum IMP-01.
