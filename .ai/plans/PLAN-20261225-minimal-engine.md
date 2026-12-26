# Technical Implementation Plan — Engine tanpa subtitle dan presenter

> Status: DONE (approved dan selesai 2026-12-25) · Plan ID: PLAN-20261225-minimal-engine · Version: 0.3 · Owner: Orchestrator
> Lanjutan dari: PLAN-20261225-voice-and-studio.

## 1. Overview

**Problem:** Engine memaksa setiap video menampilkan narasi sebagai subtitle (`check` error kalau ada `texts` yang tidak tampil), guide mewajibkan judul di tiap scene, dan ada presenter bawaan. Bentuk video jadi seragam dan ruang kreatif agent sempit.

**Target outcome:** Engine hanya menyediakan background, timing suara, utility, check teknis, studio, dan render. Isi layar, termasuk ada tidaknya judul, ditentukan script dan konsep visual.

**Scope:** API engine (`SceneProps`, `defineVideo`, narration, check), hapus `Caption` dan `Presenter`, update test dan guide skill.

**Non-goals:** migrasi video lama, theme atau font baru, komponen title bawaan, aturan apa pun soal judul, subtitle opsional atau flag untuk menyalakannya lagi, perubahan TTS (`voice`, `tts:setup`) dan format `voice.json`.

## 2. Temuan

| Area | Temuan | Dampak |
| --- | --- | --- |
| `src/kit/narration.ts` | `texts` harus sama kata per kata dengan narasi; dari situ waktu `atSec` dihitung | Subtitle sekaligus jadi satu-satunya jangkar animasi di tengah kalimat. Perlu pengganti |
| `src/kit/check.ts` | Ada error "in texts but never on screen", warning waktu baca, warning presenter | Dihapus |
| `src/kit/stage.tsx`, `src/styles/DoodleKid.tsx` | `Presenter` hanya dipakai theme `doodle` | Dihapus beserta `speechLevel` dan `sinceLatest` |
| `src/kit/objects.tsx` | `Icon`, `Packet`, `Arrow`, `Card`, `Code`, `Table`, `Label` sudah opsional | Dipertahankan (lihat Q-01) |
| `tts/script.ts` | Parser hanya membaca heading scene dan baris tabel | Field judul bisa diubah tanpa ubah parser |
| `references/script-writer.md` | `**Judul:**` ada di setiap scene | Field judul dihapus |
| `~/.motion-lab/videos/kenapa-ai-makin-aneh` | Memakai `Presenter`, `Caption`, dan `at(texts, ...)` | Tidak bisa di-render ulang setelah perubahan ini. MP4 yang ada tetap |

**Grill Me:** readiness confidence 80% (heuristic). Q-01 dijawab user: opsi A.

## 3. Design

### 3.1 API scene

Dengan `voice.json`, scene cukup `{id, Component}`. Engine memberikan:

```ts
type Sentence = {atSec: number; endSec?: number; text: string};
type SceneProps = {
  durationSec: number;
  sentences: Sentence[];          // dari voice.json, detik relatif ke awal scene
  at: (phrase: string) => number; // kapan frasa itu diucapkan
};
```

- `at()` mencari frasa di narasi scene (kata utuh, case-insensitive), memperkirakan waktu dari posisi karakter, lalu menempel ke akhir jeda terdekat (maksimal 0,6 detik), sama seperti logika `cuesOf` sekarang.
- Frasa yang tidak ada, muncul lebih dari sekali, atau melewati batas kalimat: error dengan pesan jelas, dilaporkan `check` sebagai crash di scene itu.
- Tanpa `voice.json`: scene menulis `durationSec` dan `sentences: [{atSec, text}]`. `at()` tetap jalan tanpa data jeda.
- `texts` dan pencocokan subtitle dihapus.

### 3.2 Check

| Tetap | Dihapus | Diubah |
| --- | --- | --- |
| crash, gambar rusak, CSS animation, `Math.random`/timer/clock, teks terpotong atau tidak muat, safe area, overlap | teks wajib tampil, waktu baca, presenter | font di luar theme: error jadi warning |

Sampling frame memakai awal tiap kalimat, menggantikan awal tiap subtitle.

### 3.3 Guide

- `script-writer.md`: hapus field `**Judul:**`, section "Scene title", dan sebutan subtitle. Tidak ada aturan pengganti.
- `coding.md`: contoh baru dengan `at()`; teks di layar mengikuti konsep visual.
- `visual-concept.md`: hapus section Presenter dan checklist terkait; tegaskan kit bersifat opsional.
- `init.md`, `recording.md`, `SKILL.md`: bersihkan sebutan presenter dan subtitle.

**Simplest option considered:** cukup ubah guide agar agent tidak memakai `Caption` dan `Presenter`. Tidak dipilih karena `narration.ts` dan `check` tetap mewajibkan subtitle (gagal AC-01).

**Contracts affected:** `SceneProps`, `VideoDef`, export `motion-lab`. `voice.json` tidak berubah.

**Rollout & rollback:** satu branch, tanpa data yang ditulis ulang. Rollback dengan revert commit.

## 4. Acceptance criteria

| ID | Behavior | Priority |
| --- | --- | --- |
| AC-01 | Video bernarasi tanpa teks apa pun di layar lolos `check` dan bisa di-render | MUST |
| AC-02 | `at('frasa')` mengembalikan waktu di dalam kalimat yang memuat frasa itu | MUST |
| AC-03 | Frasa salah atau ambigu menghasilkan error yang menyebut scene dan frasanya | MUST |
| AC-04 | `Caption`, `Presenter`, `DoodleKid` tidak ada lagi; theme `doodle` tetap punya background dan font | MUST |
| AC-05 | Guide tidak lagi meminta judul, subtitle, atau presenter | MUST |
| AC-06 | `typecheck` dan `test` lolos | MUST |
| AC-07 | Tidak ada file, export, type, atau helper tanpa pemakai di `skills/motion-lab` | MUST |

### 4.1 Edge cases

| ID | Case | Applies | Expected behavior | Test |
| --- | --- | --- | --- | --- |
| EC-01 | Input kosong | Y | `at('')` error; tanpa `voice.json`, scene tanpa `sentences` tetap valid | T-02, T-03 |
| EC-02 | Duplikat | Y | Frasa muncul dua kali di satu scene: error, minta frasa lebih panjang | T-02 |
| EC-03 | Out-of-order | Y | `sentences` manual di luar durasi scene ditolak; `voice.json` rusak tetap ditolak | T-03 |
| EC-04 | Retries | N/A: tidak ada operasi jaringan yang berubah | | |
| EC-05 | Idempotency | N/A: render deterministik dari input yang sama | | |
| EC-06 | Partial failure | N/A: perilaku render (MP4 lama diganti hanya kalau sukses) tidak berubah | | |
| EC-07 | Rollback | Y | Revert commit; video lama kembali bisa di-render | manual |
| EC-08 | Timeouts | N/A: tidak ada perubahan proses atau jaringan | | |
| EC-09 | Concurrency | N/A: tidak ada shared state baru | | |
| EC-10 | Precision | Y | Waktu dibulatkan ke 3 desimal dan tetap di dalam scene | T-01 |

## 5. Risks dan open questions

| ID | Scenario | Impact | Mitigation | Status |
| --- | --- | --- | --- | --- |
| R-01 | `at()` hanya estimasi di tengah kalimat tanpa jeda | Animasi bisa meleset sedikit | Cek di `studio`; akurasi per kata butuh alignment, di luar scope | OPEN |
| R-02 | Video lama rusak kalau di-render ulang | Perlu tulis ulang `Video.tsx` | Sudah non-goal; MP4 lama aman | ACCEPTED |
| Q-01 | Apakah objek siap pakai (`Card`, `Table`, dll.) ikut dihapus? | Mengubah scope IMP-02 dan guide | Keputusan user: dipertahankan sebagai opsional | CLOSED |

## 6. Tasks

| Task ID | Owner | Deliverable | Dependencies | Criteria |
| --- | --- | --- | --- | --- |
| IMP-01 | Coder | `SceneProps` baru, `at()`, narration, `defineVideo`, entry, check, beserta test | — | AC-01..03 |
| IMP-02 | Coder | Hapus `Caption`, `Presenter`, `DoodleKid`, `Character`, helper terkait | IMP-01 | AC-04 |
| IMP-03 | Coder | Update guide dan `SKILL.md` | IMP-01 | AC-05 |
| IMP-05 | Coder | Hapus dead code di `skills/motion-lab`: file, export, type, field, dan helper yang tidak dipakai lagi | IMP-01, IMP-02 | AC-07 |
| IMP-04 | Coder | `typecheck`, `test`, dan smoke render satu video contoh bersuara | IMP-01..03 | AC-01, AC-06 |

## 7. Test strategy

| Test ID | AC / EC | Scenario | Layer |
| --- | --- | --- | --- |
| T-01 | AC-02, EC-10 | `at()` di awal dan tengah kalimat, dengan dan tanpa jeda | Unit |
| T-02 | AC-03, EC-01, EC-02 | Frasa kosong, tidak ada, ganda, lintas kalimat | Unit |
| T-03 | EC-01, EC-03 | Validasi `sentences` manual dan `voice.json` rusak | Unit |
| T-04 | AC-01, AC-04 | Fixture video tanpa teks lolos `check` | Integration |

**Coverage gaps:** AC-05 hanya bisa dinilai lewat review guide dan video berikutnya. Sinkron audio dinilai dengan telinga oleh user.

## 8. Revisions

| Version | Reason | Change | Approval |
| --- | --- | --- | --- |
| 0.3 | Permintaan user | Tambah IMP-05 dan AC-07 (dead code). Objek siap pakai tetap ada karena itu API untuk video, bukan dead code. Dependency yang tidak terpakai dilaporkan dulu | APPROVED |
