# Technical Implementation Plan — Prototype 3 Scene x 2 Style

> Status: APPROVED (tahap 1) · Plan ID: PLAN-20261224-style-prototype · Version: 0.5 · Owner: Orchestrator

## 1. Overview

**Problem:** Bikin video explainer tech faceless yang style visualnya bisa diganti tanpa nulis ulang animasi per video.

**Target outcome:** Satu Scene Spec (JSON) tentang cache stampede dirender jadi dua MP4 dengan karakter visual yang jelas beda, dan dua-duanya layak upload menurut user.

**Yang diuji:** Apakah pemisahan konten dan style menghasilkan visual yang bagus. Kalau gagal di sini, LLM dan TTS belum perlu dikerjakan.

**Scope:**
- Scene type: `hook`, `architecture-flow`, `comparison`
- Style: `blueprint`, `whiteboard`
- Satu spec tulisan tangan, Bahasa Indonesia, durasi target 30-45 detik
- Timing cue manual, video tanpa suara
- Preview lewat Remotion Studio, export MP4 lewat CLI

**Non-goals:** LLM, TTS, caption, musik, cache render, web UI, editor, database, 16:9, plugin system untuk style, scene type lain, upload otomatis.

**Constraints:**
- Mulai dari nol. Tidak memakai kode, workflow, atau hasil visual dari `motion-lab` lama.
- Tool pribadi, jalan di local.
- Produk akhirnya skill Claude Code; Codex menyusul. Engine tidak bergantung pada agent tertentu.

## 2. Existing system & research

| Area | Temuan | Impact |
| --- | --- | --- |
| `motion-lab-v2` | Belum ada source code | Struktur bebas ditentukan |
| `termvid` | Folder kosong | Tidak ada yang bisa dipakai ulang |
| Environment | Node 22.23.4, npm 10.9.9, ffmpeg 4.2.7, Google Chrome tersedia | Pakai npm |
| Resource | 16 core, RAM available sekitar 6 GB, tanpa swap | Concurrency render perlu dibatasi |
| MoneyPrinterTurbo | Visual dicari dari keyword stock footage | Cuma jadi referensi pipeline fase berikutnya |

**Pelajaran MoneyPrinterTurbo untuk fase berikutnya:** fingerprint per tahap, timestamp per kata, durasi dari file audio asli, tulis ke file sementara lalu replace.

**Lisensi (dicek 2026-12-24):** Remotion 4.0.551 gratis untuk individu dan perusahaan profit sampai 3 karyawan, termasuk video komersial. React, Zod, Rough.js, dan type definitions MIT; TypeScript Apache-2.0. Remotion 5.0 akan sedikit mengubah lisensi, jadi versi dikunci di 4.x.

## 3. Technical design & decisions

```text
spec JSON -> validasi (zod) -> hitung frame -> Scene (layout + logic) -> primitives milik style -> Remotion -> MP4
```

**Pembagian tanggung jawab:**
- **Spec:** isi dan urutan kejadian. Tidak menyebut warna, font, atau koordinat.
- **Scene:** posisi elemen dan kapan sesuatu terjadi.
- **Style:** bagaimana elemen digambar dan bergerak.

**Kontrak style:** tiap style menyediakan token (warna, font, ukuran teks), primitives (`Background`, `Node`, `Edge`, `Packet`, `Label`, `Panel`), dan karakter motion (enter, exit, emphasis).

| | `blueprint` | `whiteboard` |
| --- | --- | --- |
| Background | Gelap dengan grid | Terang, tekstur kertas halus |
| Garis | Lurus dan presisi | Sketchy, tidak rata |
| Elemen muncul | Garis tersusun mekanis | Seolah digambar tangan |
| Gerakan | Cepat, berhenti tegas | Lebih santai, sedikit overshoot |
| Font | Technical/monospace | Handwriting yang tetap terbaca |

**Contoh spec:**

```json
{
  "version": 1,
  "id": "cache-stampede",
  "fps": 30,
  "scenes": [
    {
      "id": "stampede",
      "type": "architecture-flow",
      "durationSec": 16,
      "nodes": [
        { "id": "client", "label": "Client", "kind": "client" },
        { "id": "cache", "label": "Cache", "kind": "cache" },
        { "id": "db", "label": "Database", "kind": "database" }
      ],
      "edges": [
        { "id": "client-cache", "from": "client", "to": "cache" },
        { "id": "cache-db", "from": "cache", "to": "db" }
      ],
      "cues": [
        { "atSec": 2, "action": "send", "target": "client-cache" },
        { "atSec": 6, "action": "expire", "target": "cache" },
        { "atSec": 7, "action": "flood", "target": "cache-db" },
        { "atSec": 11, "action": "overload", "target": "db" }
      ]
    }
  ]
}
```

**Alur cerita:**
1. `hook`: "Pernah denger istilah cache stampede?" -> "Kalau belum, sini gue jelasin"
2. `hook` (definisi, muncul bertahap): cache sering dipakai -> tiba-tiba expired -> semua request nyerbu database
3. `architecture-flow`: request normal -> cache expired -> semua request miss -> database overload
4. `comparison`: tanpa proteksi vs request coalescing (satu request ambil data, sisanya menunggu)
5. `hook` (closing): "Jadi, intinya..." -> cukup satu request yang jalan, sisanya nunggu hasilnya

`hook` punya field opsional `visual` (jenis node) dan `action` per kalimat (`expire`, `flood`), disetujui user setelah GATE-01.

Gaya cerita ngobrol dan bertahap, sesuai feedback user di GATE-01.

**Struktur file:**

```text
skills/motion-lab/
  SKILL.md               (tahap 2)
  references/            (tahap 2) script-writer.md, scene-planner.md
  engine/
    package.json
    src/
      index.ts, Root.tsx, Video.tsx
      spec/      schema.ts, timing.ts
      scenes/    Hook.tsx, ArchitectureFlow.tsx, Comparison.tsx
      styles/    types.ts, blueprint.tsx, whiteboard.tsx
    specs/       cache-stampede.json
    public/fonts/
```

**Dependency (disetujui user):** `remotion`, `@remotion/cli`, `react`, `react-dom`, `zod`, `roughjs` (garis sketchy), serta dev dependency `typescript` dan type definitions. Font di-bundle lokal dan lisensinya dicatat. Unit test memakai `node --test` bawaan.

**Simplest option considered:** Dua komponen video terpisah, satu per style. Lebih cepat, tapi gagal di AC-02 karena tidak membuktikan satu konten bisa ganti style.

| Decision | Status | Rationale |
| --- | --- | --- |
| Remotion + React/SVG | PROPOSED | Teks tajam, deterministic, mudah dipreview |
| Style berisi primitives, bukan cuma token warna | PROPOSED | Supaya style benar-benar terasa beda |
| Layout flow otomatis atas ke bawah, maksimal 4 node | PROPOSED | Pas untuk layar vertikal, tidak perlu layout engine |
| `comparison` disusun atas-bawah | PROPOSED | Dua kolom terlalu sempit di 9:16 |
| Format 9:16 (1080x1920) | APPROVED | Dipilih user |
| Dikemas sebagai skill di `skills/motion-lab`, kode di `engine/` | APPROVED | Claude Code jadi LLM-nya, tidak perlu integrasi LLM API |
| 30 fps | ASSUMPTION | Default, mudah diubah |
| `atSec` relatif ke awal scene | PROPOSED | Nanti sumbernya diganti timestamp TTS |

## 4. Acceptance criteria

| ID | Behavior | Priority |
| --- | --- | --- |
| AC-01 | Spec valid menghasilkan MP4 1080x1920 dengan durasi sesuai total scene | MUST |
| AC-02 | Spec yang sama dirender ke dua style tanpa mengubah spec atau kode scene | MUST |
| AC-03 | Spec tidak valid gagal sebelum render, dengan pesan yang menunjuk lokasi field | MUST |
| AC-04 | Teks tidak terpotong atau bertabrakan di kedua style, dan elemen penting berada di dalam safe area UI Shorts/Reels/TikTok | MUST |
| AC-05 | Tanpa narasi pun, alur cache expired sampai database overload bisa dipahami | MUST |
| AC-06 | User menilai kedua video layak upload secara visual | MUST |

### 4.1 Edge cases & failure modes

| ID | Case | Applies | Expected behavior | Test |
| --- | --- | --- | --- | --- |
| EC-01 | Input kosong / field hilang | Y | Ditolak validasi | T-02 |
| EC-02 | ID scene, node, atau edge duplikat | Y | Ditolak, ID disebutkan | T-02 |
| EC-03 | Cue tidak berurutan | Y | Diurutkan berdasarkan `atSec`, urutan spec jadi tie-breaker | T-03 |
| EC-04 | Retry render | Y | Aman dijalankan ulang | T-05 |
| EC-05 | Idempotency | Y | Frame yang sama identik di environment yang sama; random memakai seed | T-05 |
| EC-06 | Render gagal di tengah | Y | Output final lama tidak tertimpa | T-06 |
| EC-07 | Rollback / compensation | N/A: tidak ada state eksternal | - | - |
| EC-08 | Font lambat atau gagal dimuat | Y | Font lokal; render gagal, bukan diam-diam fallback | T-06 |
| EC-09 | Dua render bersamaan | Y | Output dipisah per spec dan style; render target yang sama secara paralel tidak didukung | T-04 |
| EC-10 | Pembulatan detik ke frame | Y | Batas scene dihitung kumulatif, tanpa gap atau overlap | T-03 |
| EC-11 | Cue di luar durasi atau target tidak ada | Y | Ditolak validasi | T-02 |
| EC-12 | Label terlalu panjang | Y | Batas karakter di schema dan wrap di layout | T-02, T-04 |

## 5. Execution & progress

| Task ID | Deliverable | Dependencies | Criteria | Work status | Verification |
| --- | --- | --- | --- | --- | --- |
| SETUP-01 | Cek versi dan lisensi, setup project minimal | Approval | AC-01 | IN_PROGRESS (sisa R-05) | NOT_RUN |
| IMP-01 | Schema, timing, dan unit test | SETUP-01 | AC-03 | DONE | PASS: typecheck, 29/29 test |
| IMP-02 | `architecture-flow` dengan style `blueprint` | IMP-01 | AC-01, AC-05 | DONE | PASS: render |
| IMP-03 | `architecture-flow` dengan style `whiteboard` | IMP-02 | AC-02 | DONE | PASS: render |
| GATE-01 | **User review** satu scene di dua style | IMP-03 | AC-05, AC-06 | DONE | PASS: engine dan gaya cerita disetujui user; AC-06 dinilai lagi di video utuh |
| IMP-04 | `hook` dan `comparison` di dua style | GATE-01 | AC-02, AC-04 | DONE | PASS: typecheck, 39/39 test, dua MP4 50 detik (termasuk visual hook dan closing) |
| REVIEW-01 | Code review gabungan | IMP-04 | Semua | DONE (review manual oleh user) | Review agent pertama FAIL (1 HIGH, 4 MEDIUM), sudah diperbaiki; re-review agent dihentikan user tanpa verdict; user menyatakan oke |
| QA-01 | Render penuh dan cek visual | REVIEW-01 | Semua | TODO | NOT_RUN |

GATE-01 ditaruh sebelum dua scene lain supaya arah visual bisa dikoreksi atau dihentikan lebih awal.

**Worktree:** Tidak dipakai; repository baru tanpa commit. `git init` disetujui user.

## 6. Test strategy

| Test ID | Criterion | Scenario | Layer | Status |
| --- | --- | --- | --- | --- |
| T-01 | AC-01 | Resolusi, fps, dan durasi MP4 sesuai spec | `ffprobe` | PASS: 1080x1920, 30 fps, 50 detik |
| T-02 | AC-03 | Kumpulan spec tidak valid ditolak dengan pesan jelas | Unit | PASS |
| T-03 | AC-01 | Konversi waktu, urutan cue, dan batas scene | Unit | PASS |
| T-04 | AC-02, AC-04 | Still awal, tengah, akhir, dan tiap cue di dua style | Visual | PASS: frame setelah tiap cue di dua style, plus sampel closing dan spec ekstrem |
| T-05 | AC-01 | Still yang sama dirender dua kali menghasilkan gambar identik | Integration | PASS: frame 390 di dua style, setelah FitText |
| T-06 | AC-01 | Font hilang atau render gagal tidak menimpa output lama | Integration | PASS: font hilang, output lama utuh |

**Coverage gap:** Kualitas visual dan kelancaran gerak tetap dinilai manusia lewat playback.

## 7. Risks & open questions

| ID | Scenario | Impact | Mitigation | Status |
| --- | --- | --- | --- | --- |
| R-01 | Dua style terasa cuma beda warna | Ide utama gagal | Style punya primitives dan motion sendiri; cek di GATE-01 | OPEN |
| R-02 | Garis sketchy berubah tiap frame | Gambar berkedip | Seed tetap per elemen | OPEN |
| R-03 | RAM habis saat render | Render gagal | Mulai dengan concurrency 4 lalu ukur | OPEN |
| R-04 | Kontrak style kebesaran | Lambat dan susah diubah | Tambah primitive hanya saat scene membutuhkannya | OPEN |
| Q-01 | Format 16:9 atau 9:16 | Menentukan layout | User memilih 9:16 | RESOLVED |
| R-05 | Ukuran safe area tiap platform berbeda | Teks tertutup UI | Cek ukuran terbaru di SETUP-01, pakai batas paling ketat | OPEN |

## 8. Delivery gate

- [ ] Typecheck dan test dijalankan, hasilnya dicatat
- [ ] Tidak ada finding CRITICAL/HIGH yang terbuka
- [ ] Dua MP4 sudah ditonton user
- [ ] Keputusan: lanjut ke TTS, revisi style, atau berhenti

**Final disposition:** NOT_READY

## 9. Setelah prototype lolos

Masing-masing butuh plan sendiri:
1. Skill Claude Code: `SKILL.md` + dua prompt (topik -> script -> review user -> Scene Spec), symlink ke `~/.claude/skills/`
2. TTS, timestamp per kata, dan caption; cue pindah dari detik ke kata
3. Cache per scene
4. Scene `code-walkthrough`, `terminal`, dan `sequence`

## 10. Rancangan agent prompt (tahap skill, di luar scope prototype)

Status: PROPOSED. Isi prompt ditulis setelah schema stabil di GATE-01, supaya tidak ditulis ulang tiap schema berubah.

| Prompt | Input | Output | Aturan utama |
| --- | --- | --- | --- |
| `references/script-writer.md` | Topik, audience, target durasi | Script: hook, penjelasan, penutup | Satu ide per video; buka dengan "pernah denger X?", definisikan istilahnya bertahap, baru masuk ke alur dan solusi; bahasa ngobrol, jangan langsung ke inti; klaim yang belum pasti ditandai untuk dicek user |
| `references/scene-planner.md` | Script yang disetujui user, schema, daftar scene type | Scene Spec JSON | Hanya memakai scene type dan action yang tersedia; tidak menyebut warna, font, atau koordinat |

```text
topik -> script-writer -> user review -> scene-planner -> validasi zod -> preview -> user review
                                              ^                |
                                              +-- error field -+  (maksimal 2 kali perbaikan, lalu berhenti)
```

- Saat produksi video, agent hanya menulis script dan spec, tidak mengedit engine. Menambah scene atau style adalah mode terpisah atas permintaan user.
- Agent berhenti untuk review user setelah script dan setelah preview.
- Style dipilih user lewat parameter render, bukan oleh LLM.
- Daftar field di prompt diambil dari schema, bukan disalin manual, supaya tidak berbeda versi.
- `specs/cache-stampede.json` yang lolos review menjadi contoh output di `scene-planner`.
- Tidak ada agent reviewer: aturan struktur dicek kode, isi dan visual direview user.
