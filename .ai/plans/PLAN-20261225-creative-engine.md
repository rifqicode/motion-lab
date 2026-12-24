# Technical Implementation Plan — Engine sebagai wadah kreasi

> Status: APPROVED (2026-12-25) · Plan ID: PLAN-20261225-creative-engine · Version: 0.1 · Owner: Orchestrator
> Menggantikan alur Scene Spec di PLAN-20261224-claude-skill dan PLAN-20261224-diagram-scene.

## 1. Overview

**Problem:** Semua video terasa sama. Engine cuma punya 4 jenis scene dengan layout tetap, 6 ikon, dan presenter yang muncul di hampir semua scene. Script ikut dibatasi oleh apa yang bisa digambar.

**Target outcome:** Tiap video punya coding dan visual sendiri yang lahir dari topiknya. Engine menyediakan tema, alat, pengecekan, dan render, jadi AI tidak mulai dari nol.

**Scope:** kit di engine, command `check` dan `render` untuk kode konten, panduan skill yang baru, dan satu video pembuktian.

**Non-goals:** TTS, musik, Remotion Studio untuk konten, QA visual otomatis dengan membaca gambar, tema baru, template scene baru, migrasi video lama.

**Keputusan user:**
- Tetap ada coding per konten di atas base engine.
- Presenter hanya di awal dan akhir video. Pose, posisi, dan aksinya ditentukan per konten.
- Tema dikunci dari `SOUL.md`. Background dan font konsisten, sisanya bebas asal cocok dengan temanya.
- Risiko bug visual diterima. User yang mengarahkan perbaikannya, dan QA lewat code lebih dipilih daripada membaca gambar.

## 2. Hasil riset

Spike dijalankan di folder temp, tanpa mengubah repo.

| Temuan | Dampak |
| --- | --- |
| `Video.tsx` dan asset SVG di luar folder engine bisa di-bundle lewat alias webpack | Kode konten bisa tinggal di `~/.motion-lab/videos/<id>/` |
| Posisi dan ukuran elemen bisa dibaca dari DOM saat render; teks terpotong dan teks keluar layar terdeteksi | Cek layout tidak butuh membaca gambar |
| Typecheck kode luar jalan kalau `@types` ada di urutan pertama `paths`; prop yang salah terdeteksi | Kesalahan pemakaian kit ketahuan sebelum render |
| Bundle tanpa cache 18,6 detik; satu still setelahnya 0,5 detik | `check` memakai satu bundle untuk semua sampel frame |
| Chrome diunduh ulang kalau command jalan di luar folder engine | Command selalu jalan dengan `cwd` engine |
| Gambar terukur 0x0 karena dibaca sebelum selesai dimuat | Pengecekan harus menunggu font dan gambar |
| Repo belum punya commit | Kode lama tidak bisa dikembalikan kalau dihapus sekarang |

Belum diuji: full render MP4 dari kode luar, dan deteksi teks bertumpuk.

## 3. Desain

```text
engine/src/kit/                  dipakai konten lewat import 'motion-lab'
engine/check.ts, render.ts       menerima folder video

~/.motion-lab/videos/<id>/
  script.md                      brief, script, konsep visual
  Video.tsx                      kode khusus konten ini, boleh dipecah ke file lain
  assets/                        gambar khusus konten ini, opsional
  <tema>.mp4                     hasil render
```

### 3.1 Kontrak konten

`Video.tsx` hanya wajib meng-export satu `defineVideo`:

```tsx
export default defineVideo({
  theme: 'doodle',
  scenes: [
    {
      id: 'buku-tamu',
      durationSec: 8,
      texts: [{atSec: 1, text: 'Tiap tamu wajib nulis nama'}],
      Component: BukuTamu,
    },
  ],
});
```

- Isi `Component` bebas: layout, objek, kamera, dan animasi.
- `texts` ditulis sebagai data supaya waktu baca bisa dicek tanpa gambar, dan nanti bisa dipakai TTS.
- Background dan font dipasang engine, bukan oleh konten.

### 3.2 Isi kit

| Bagian | Isi |
| --- | --- |
| Tema | Background, font, palet, tebal garis, easing |
| Teks | Teks yang mengecil otomatis (`FitText` yang ada), judul, dan caption dengan posisi bebas |
| Gerak | Progress berdasarkan detik, gambar garis bertahap, gerak mengikuti path, kamera, transisi |
| Objek opsional | Ikon yang ada, packet, panah, kotak, kode, tabel |
| Presenter | `DoodleKid` dengan posisi, ukuran, pose, dan waktu masuk/keluar yang bebas |

Kit berisi alat kecil, bukan scene jadi. Objek yang hanya dipakai satu video tetap di folder video itu.

### 3.3 `check`

Tidak menghasilkan gambar untuk dibaca AI. Output berupa teks: scene, detik, elemen, dan masalahnya.

| Cek | Level |
| --- | --- |
| Typecheck | Error |
| `Math.random`, `Date.now`, timer, `fetch`, animasi CSS | Error, hasil tiap frame bisa tidak konsisten |
| Komponen crash atau asset gagal dimuat | Error |
| Teks terpotong atau keluar layar | Error |
| Teks di `texts` tidak pernah muncul di layar | Error |
| Font di luar tema | Error |
| Teks keluar safe area atau bertumpuk dengan teks lain | Warning |
| Waktu baca kurang | Warning |
| Presenter muncul selain di scene pertama dan terakhir | Warning |

- Sampel diambil tiap 0,5 detik. Masalah posisi baru dilaporkan kalau ada di 2 sampel berurutan, supaya teks yang sedang bergerak tidak dianggap salah.
- **Tidak bisa dideteksi:** gambar jelek, objek menutupi teks, animasi aneh, dan metafora yang membingungkan. Itu bagian review user.
- `check` juga bisa menyimpan contact sheet untuk user. AI tidak membacanya kecuali diminta.

### 3.4 Alur skill

1. Brief → **STOP**.
2. Script: ditulis dari cerita, tanpa memilih jenis scene.
3. Konsep visual: metafora utama, objek, perubahan layar tiap scene, dan peran presenter di awal dan akhir. Dibandingkan dengan konsep 3 video terakhir; metafora dan susunan layarnya tidak boleh sama.
4. **STOP:** script dan konsep direview user sekaligus.
5. Coding → `check` sampai tanpa error. Warning yang tersisa disebutkan.
6. Render → **STOP:** user review dan menyebut detik yang perlu diperbaiki.

`scene-planner.md` diganti panduan konsep visual dan panduan coding. Aturan "jangan mengubah folder skill saat membuat video" tetap berlaku.

### 3.5 Keputusan

| Decision | Status | Rationale |
| --- | --- | --- |
| Kode per konten, bukan JSON | APPROVED | Permintaan user |
| Tema dikunci dari `SOUL.md` | APPROVED | Permintaan user |
| QA lewat code | APPROVED | Lebih hemat token daripada membaca gambar |
| `doodle` dulu; tema dan font `blueprint` dan `whiteboard` menyusul setelah GATE-01 | APPROVED | Tema yang dipakai `SOUL.md` sekarang adalah `doodle` |
| `@remotion/bundler` dan `@remotion/renderer` 4.0.551 ditulis di `package.json` | APPROVED | Dipakai langsung; paketnya sudah terpasang lewat `@remotion/cli` |
| Engine lama dihapus setelah GATE-01 dan repo di-commit | APPROVED | Ada pembanding dan bisa dikembalikan |

**Opsi paling sederhana:** menambah jenis scene ke schema yang ada. Tidak dipilih karena gagal AC-01: topik di luar daftar scene tetap mentok.

**Contracts affected:** Scene Spec JSON tidak dipakai lagi setelah IMP-06. MP4 lama tetap ada, tapi `spec.json` lama tidak bisa dirender ulang dengan engine baru.

**Rollback:** sebelum IMP-06, alur lama masih utuh. Setelahnya, kembali ke commit sebelum penghapusan.

## 4. Acceptance criteria

| ID | Behavior |
| --- | --- |
| AC-01 | Video dengan layout dan objek baru bisa dibuat tanpa mengubah folder engine |
| AC-02 | Dua video dengan tema sama punya background dan font yang sama walaupun isinya beda |
| AC-03 | Presenter bisa diatur bebas, dan `check` memberi warning kalau muncul di tengah video |
| AC-04 | `check` menemukan setiap masalah di tabel 3.3 dan menyebut scene serta detiknya |
| AC-05 | `render` menolak konten yang masih punya error dan tidak mengubah MP4 lama |
| AC-06 | User menilai video pembuktian terasa beda dari versi lama |

### 4.1 Edge cases

| Case | Expected behavior |
| --- | --- |
| `Video.tsx` tidak ada, tanpa scene, atau tema tidak dikenal | Berhenti dengan pesan jelas |
| ID scene dobel, durasi nol, atau teks mulai setelah scene habis | Error dari `defineVideo` |
| Asset tidak ada atau gagal dimuat | Error dengan nama file, tidak menunggu tanpa batas |
| Render gagal di tengah | MP4 lama tetap utuh, file partial dihapus |
| Render ulang | Aman, MP4 diganti setelah render selesai |
| Dua render video yang sama bersamaan | Tidak didukung, dilarang di `SKILL.md` |
| `check` masih gagal setelah beberapa perbaikan | Setelah 3 kali, berhenti dan tunjukkan error-nya ke user |
| Kit tidak punya objek yang dibutuhkan | Dibuat di folder video, bukan di engine |
| Kit berubah setelah video lama dibuat | MP4 lama aman; kode lama mungkin perlu disesuaikan sebelum dirender ulang |

## 5. Risiko

| ID | Risiko | Mitigasi |
| --- | --- | --- |
| R-01 | Bug visual lebih banyak | `check`, lalu arahan user per detik |
| R-02 | AI tetap mengulang pola yang sama walaupun bebas | Konsep visual wajib dan dibandingkan dengan 3 video terakhir |
| R-03 | Kit membesar jadi template lagi | Objek naik ke kit hanya kalau sudah dipakai minimal 2 video dan user setuju |
| R-04 | Token coding lebih besar daripada JSON | Kit menangani hal yang berulang; `check` hanya mencetak masalah |
| R-05 | False positive di `check` | Aturan 2 sampel; cek yang rawan salah hanya berupa warning |

## 6. Tasks

| ID | Deliverable | Dependency | Criteria |
| --- | --- | --- | --- |
| IMP-01 | `defineVideo`, tema `doodle`, bundle kode luar, dan `render` untuk folder video | Approval | AC-01, AC-02, AC-05 |
| IMP-02 | Kit: teks, gerak, objek, presenter | IMP-01 | AC-01, AC-03 |
| IMP-03 | `check` beserta test dengan konten yang sengaja salah | IMP-01 | AC-03, AC-04 |
| IMP-04 | Video pembuktian `unique-index-v2` dari script yang ada, tanpa menimpa versi lama. Konsep visual ditunjukkan ke user sebelum coding | IMP-02, IMP-03 | AC-06 |
| GATE-01 | **User review** video pembuktian | IMP-04 | AC-06 |
| IMP-05 | `SKILL.md` dan panduan skill baru | GATE-01 | AC-01 |
| IMP-06 | Tema `blueprint` dan `whiteboard`, lalu hapus scene, schema, dan spec lama setelah repo di-commit | IMP-05 | AC-02 |

Panduan ditulis setelah GATE-01 supaya isinya berasal dari cara kerja yang sudah terbukti.

## 7. Test strategy

| Test | Mencakup | Layer |
| --- | --- | --- |
| Validasi `defineVideo`, timing, dan waktu baca | Edge case input | Unit |
| Satu contoh salah untuk tiap cek di 3.3, plus satu contoh benar tanpa laporan | AC-03, AC-04 | Integration |
| Render konten yang error; MP4 lama dibandingkan sebelum dan sesudah | AC-05 | Integration |
| Full render `unique-index-v2` | AC-01, AC-06 | End-to-end |
| Test lama tetap lolos sampai IMP-06 | Alur lama tidak rusak | Unit |

**Coverage gap:** kualitas visual hanya dinilai user. Code review dan QA terpisah tidak dijalankan kecuali diminta.

## 8. Revisions

| Version | Reason | Change | Approval |
| --- | --- | --- | --- |
| — | — | — | — |
