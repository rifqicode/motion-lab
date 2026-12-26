# Technical Implementation Plan — Suara TTS dan Studio

> Status: APPROVED (2026-12-25) · Plan ID: PLAN-20261225-voice-and-studio · Version: 0.3 · Owner: Orchestrator
> Lanjutan dari: PLAN-20261225-creative-engine. TTS dan Studio, yang di sana non-goal, masuk scope di sini.

## 1. Overview

**Problem:** Video load balancer versi TTS dibuat dengan script sekali jalan: generate suara, hitung timing, dan gabung audio. Skill belum bisa mengulanginya untuk video lain, dan panduannya masih menganggap user merekam sendiri. Mengecek sinkron juga harus menunggu render penuh.

**Target outcome:** Dari script yang disetujui, skill menghasilkan MP4 bersuara tanpa langkah manual. User bisa memutar videonya di browser sebelum render.

**Scope:** instalasi TTS di init, command `tts:setup`, `voice`, dan `studio`, timing dan audio di engine, panduan skill, dan satu video baru sekitar 30 detik tentang cache sebagai pembuktian.

**Non-goals:** voice cloning, command `record`, provider TTS lain, musik, edit visual dengan drag di Studio, migrasi video lama, termasuk load balancer.

**Keputusan user:**
- Supertonic 3 dengan suara M1, dipasang di `/tada/tts/supertonic`.
- Mode bahasa auto (`na`). Istilah Inggris ditulis sesuai bunyi di `tts.md`.
- Ejaan ditentukan aturan di prompt dan disimpan di `pengucapan.json` dalam folder skill.
- Instalasi TTS ditangani di proses init.

## 2. Temuan

| Temuan | Dampak |
| --- | --- |
| Supertonic 1.3.1 jalan di CPU dengan glibc 2.31; 25 kalimat selesai dengan 3 proses paralel | Tidak butuh GPU |
| Instalasi sekitar 650 MB; disk home tersisa 6,5 GB, `/tada` 45 GB | Lokasi harus bisa dipilih |
| Package mengunci revision model dan mengunduh lewat folder sementara | Download yang putus bisa diulang |
| Tag `<en>` di tengah kalimat kadang menghasilkan hening | Tidak dipakai; hasil hening harus terdeteksi |
| `@remotion/cli` 4.0.551 masih ada di `node_modules`, tapi tidak tertulis di `package.json` | Perlu dicatat resmi supaya `npm ci` memasangnya |
| Remotion memberi pesan butuh glibc 2.35, tapi render video tanpa audio berhasil | Render dengan audio harus dibuktikan dulu di IMP-01 |
| Animasi load balancer memakai detik yang ditulis manual, lalu digeser lewat `retime` di folder video | Video baru harus mengikuti awal subtitle sejak awal |

Belum diuji: audio di dalam render Remotion, dan auto-refresh Studio untuk kode di luar folder engine.

## 3. Desain

```text
skills/motion-lab/
  pengucapan.json                kamus ejaan, sudah ada
  engine/tts-setup.ts            pasang atau daftarkan Supertonic
  engine/voice.ts                tts.md -> suara dan timing
  engine/studio.ts               buka satu video di browser
  engine/tts/                    helper Python dan requirements dengan versi terkunci

~/.motion-lab/
  config.json                    lokasi instalasi TTS
  videos/<id>/voice/NN-N.wav     satu file per kalimat
  videos/<id>/voice.wav          gabungan semua kalimat
  videos/<id>/voice.json         timing dan sidik jari teks
```

### 3.1 Flow skill

1. Brief → **STOP**.
2. Script dan `tts.md` → **STOP**.
3. `voice`: suara dan timing. User mendengarkan `voice.wav` → **STOP**.
4. Konsep visual, mengikuti durasi scene di `voice.json` → **STOP**.
5. Coding → `check`. User bisa membuka `studio`.
6. Render MP4 bersuara → **STOP**.

Suara disetujui sebelum coding karena mengubah narasi setelahnya menggeser visual.

### 3.2 Instalasi

- Init menanyakan "Suara narator" di `SOUL.md`: TTS beserta nama suaranya, atau rekam sendiri. `SOUL.md` lama yang belum punya bagian ini hanya ditanya bagian itu.
- Sebelum mengunduh, tampilkan lokasi, ukuran, sisa disk, dan link lisensi OpenRAIL-M, lalu minta izin user.
- `npm run tts:setup -- <folder>`: instalasi yang sudah lengkap cukup didaftarkan. Kalau belum ada, buat environment Python 3.11 dengan `uv`, pasang versi terkunci, lalu unduh model.
- Cache dan Python juga disimpan di folder itu.
- `config.json` baru ditulis setelah satu kalimat tes berhasil.
- `uv`, `ffmpeg`, dan `ffprobe` tidak dipasang otomatis. Kalau tidak ada, command berhenti dan menyebutkan apa yang kurang.

### 3.3 `voice`

1. Cocokkan nomor kalimat di `tts.md` dengan tabel Narasi di `script.md`.
2. Generate hanya kalimat yang teks, suara, atau setelannya berubah.
3. Tolak hasil yang kosong, hening, atau punya jeda panjang yang tidak wajar.
4. Potong hening di ujung, samakan volume, lalu gabungkan.
5. Tulis `voice.wav` dan `voice.json` setelah semuanya berhasil, lalu cetak tabel waktu per scene.

`voice.json` jadi satu-satunya sumber timing. Bagian "Timing" di `script.md` tidak dipakai lagi untuk video baru. Untuk rekaman sendiri, format `voice.json` sama; timing dicari dari jeda seperti panduan sekarang dan `bacaan.md` tetap dibuat.

### 3.4 Kontrak konten

```tsx
export default defineVideo({theme: 'doodle', scenes: [
  {id: 'hook', Component: Hook, texts: ['Pernah kepikiran nggak,', 'kenapa app bisa tumbang?']},
]});
```

- Dengan `voice.json`, `texts` cukup berisi potongan subtitle. Engine mengisi `atSec` dan `durationSec`.
- `Component` tetap menerima `texts` dengan `atSec`, jadi animasi ditulis relatif terhadap awal subtitle, bukan detik tetap.
- Awal kalimat dihitung pasti dari file suara. Potongan di tengah kalimat memakai jeda terdekat atau perkiraan jumlah karakter.
- Format lama dengan `durationSec` dan `atSec` tetap berlaku untuk video tanpa `voice.json`.

### 3.5 Audio dan Studio

- Audio dipasang satu kali di dalam komposisi, jadi `studio` dan `render` memakai sumber yang sama.
- `studio` memakai alias bundling yang sama dengan `check` dan `render`, dan hanya bisa diakses dari komputer ini.
- Kalau render audio Remotion gagal karena glibc, `render` menggabungkan `voice.wav` dengan `ffmpeg` sistem. Pilihannya diputuskan dari hasil IMP-01.

### 3.6 Logika terpisah dari command

- File command (`tts-setup.ts`, `voice.ts`, `studio.ts`, `check.ts`, `render.ts`) hanya membaca argumen dan mencetak hasil. Logikanya ada di fungsi yang bisa dipanggil langsung.
- `tts:setup`, `voice`, `check`, dan `render` menerima `--json`: stdout hanya berisi satu objek JSON, termasuk saat gagal, dan log lain ke stderr. Exit code tetap sama.
- Tujuannya supaya app atau MCP nanti bisa memakai logika yang sama. App dan MCP sendiri tidak masuk scope.

### 3.7 Keputusan

| Decision | Status | Rationale |
| --- | --- | --- |
| Supertonic 1.3.1 dan dependency-nya dikunci | APPROVED | Hasil suara konsisten |
| `@remotion/cli` 4.0.551 di `package.json` | APPROVED | Dibutuhkan Studio, versinya sama dengan Remotion lain |
| `voice.json` sebagai satu-satunya sumber timing | APPROVED | Ganti suara tidak perlu menghitung ulang detik |
| `recording.md` diganti `voice.md` | APPROVED | TTS jadi default, rekam sendiri jadi opsi |
| Format video lama tetap didukung | APPROVED | `unique-index-v2` tetap bisa dirender |

**Opsi paling sederhana:** hanya menyimpan script sekali jalan ke repo. Tidak dipilih karena timing masih harus ditempel ke kode setiap kali suara berubah.

**Contracts affected:** `defineVideo` mendapat bentuk baru tanpa menghapus yang lama, `SOUL.md` mendapat bagian "Suara narator", dan ada file baru `voice.json` serta `config.json`.

**Rollback:** kembali ke commit sebelum IMP-01. Instalasi TTS ada di luar repo dan tidak ikut berubah.

## 4. Acceptance criteria

| ID | Behavior |
| --- | --- |
| AC-01 | Setup di folder kosong berhasil, dan `/tada/tts/supertonic` bisa didaftarkan tanpa mengunduh ulang |
| AC-02 | `voice` menghasilkan semua kalimat, dan mengubah satu kalimat hanya menggenerate kalimat itu |
| AC-03 | Ganti suara menggeser scene, subtitle, dan animasi tanpa mengubah `Video.tsx` |
| AC-04 | MP4 punya audio, dan selisih durasinya dengan video paling banyak 0,1 detik |
| AC-05 | `studio` memutar video dengan suara dan memperbarui preview setelah kode disimpan |
| AC-06 | Video lama tanpa `voice.json` tetap lolos `check` |
| AC-07 | User menilai suara dan sinkron video cache sudah pas |
| AC-08 | `--json` menghasilkan satu objek JSON yang valid, baik saat berhasil maupun gagal |

### 4.1 Edge cases

| Case | Expected behavior |
| --- | --- |
| Setup putus atau disk tidak cukup | Berhenti dengan pesan jelas, `config.json` tidak ditulis, aman diulang |
| Folder setup berisi file lain | Ditolak, tidak ada yang dihapus |
| Folder TTS dipindah atau hilang | `voice` menyarankan `tts:setup`, tidak mengunduh sendiri |
| Jumlah atau urutan kalimat di `tts.md` beda dari script | `voice` menolak dan menyebut nomornya |
| Satu kalimat gagal atau hening | `voice.wav` dan `voice.json` lama tetap utuh; kalimat yang berhasil dipakai lagi saat diulang |
| Script atau `tts.md` berubah setelah suara dibuat | `check` dan `render` menolak karena suaranya basi |
| Kata subtitle beda dari Narasi | Error dengan nama scene dan kalimat |
| Dua `voice` untuk video yang sama berjalan bersamaan | Yang kedua ditolak |
| Kunci tertinggal setelah proses mati | Dikenali dan dibersihkan otomatis |
| Port Studio sudah dipakai | Pakai port lain dan cetak alamatnya |
| Render gagal di tengah | MP4 lama tetap utuh |

## 5. Risiko

| ID | Risiko | Mitigasi |
| --- | --- | --- |
| R-01 | Render audio gagal karena glibc 2.31 | Dibuktikan pertama di IMP-01, dengan cadangan `ffmpeg` |
| R-02 | Auto-refresh Studio tidak menangkap kode di luar engine | Diuji di IMP-01. Kalau gagal, refresh manual dan dilaporkan ke user |
| R-03 | Pengucapan salah tidak bisa dideteksi otomatis | User mendengar `voice.wav` sebelum coding, koreksi masuk `pengucapan.json` |
| R-04 | Potongan subtitle di tengah kalimat kurang pas | Memakai jeda yang ada, lalu user mengecek di Studio |
| R-05 | Lisensi OpenRAIL-M membatasi pemakaian tertentu | Link lisensi ditampilkan saat setup, user membacanya sebelum monetisasi |

## 6. Tasks

| ID | Deliverable | Dependency | Criteria |
| --- | --- | --- | --- |
| IMP-01 | Uji kelayakan di folder sementara: render dengan audio dan Studio untuk kode luar | Approval | R-01, R-02 |
| IMP-02 | `tts:setup`, `config.json`, dan requirements terkunci | Approval | AC-01, AC-08 |
| IMP-03 | `voice`, `voice.json`, dan validasinya | IMP-02 | AC-02, AC-08 |
| IMP-04 | Timing dari `voice.json`, audio di komposisi, pengecekan suara basi, dan `--json` di `check` dan `render` | IMP-01, IMP-03 | AC-03, AC-04, AC-06, AC-08 |
| IMP-05 | Command `studio` | IMP-04 | AC-05 |
| IMP-06 | Video baru `cache` sekitar 30 detik lewat alur baru: script, suara, konsep visual, coding, Studio, render | IMP-04, IMP-05 | AC-03, AC-04 |
| GATE-01 | **User review** suara, sinkron, dan Studio | IMP-06 | AC-05, AC-07 |
| IMP-07 | `voice.md`, `init.md`, `SKILL.md`, `script-writer.md`, `visual-concept.md`, `coding.md`, dan "Suara narator" di `SOUL.md` | GATE-01 | Panduan sesuai cara kerja yang sudah terbukti |

Kalau IMP-01 menunjukkan desain audio atau Studio harus berubah, plan direvisi dan disetujui lagi sebelum lanjut.

## 7. Test strategy

| Test | Mencakup | Layer |
| --- | --- | --- |
| Pembacaan `tts.md`, pencocokan kalimat dan subtitle, timing, sidik jari teks | AC-02, AC-03, edge case input | Unit |
| `voice` dengan TTS palsu: gagal, hening, putus, dan jalan bersamaan | AC-02, edge case | Integration |
| Render pendek dengan nada tes; stream dan durasi audio diperiksa | AC-04 | Integration |
| Setup asli di folder sementara di `/tada`, unduh sekitar 650 MB, dihapus setelahnya | AC-01 | End-to-end |
| `check` pada `unique-index-v2` dan semua test lama | AC-06 | Regression |
| Studio dibuka, file diubah, perubahan terdeteksi | AC-05 | End-to-end |

**Coverage gap:** kualitas suara, pengucapan, dan visual hanya dinilai user. Code review dan QA terpisah tidak dijalankan kecuali diminta.

## 8. Revisions

| Version | Reason | Change | Approval |
| --- | --- | --- | --- |
| 0.1 | Draft awal | — | — |
| 0.2 | Persiapan kalau nanti jadi app studio | Tambah 3.6 dan AC-08 | User, 2026-12-25: "oke gas kerjain itu dlu deh", dikerjakan subagent Sonnet |
| 0.3 | User memilih video baru daripada migrasi | IMP-06 jadi video `cache` sekitar 30 detik; load balancer tidak disentuh | User, 2026-12-25: "better jangan di migrasi sih, kita buat vidio simple aja 30 detik", lalu "iya gitu boleh" |
