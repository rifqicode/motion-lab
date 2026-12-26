# Technical Implementation Plan — STYLE.md dan SOUL.md sebagai sumber preferensi user

> Status: APPROVED · Plan ID: PLAN-20261226-style-md · Version: 0.3 · Owner: Orchestrator
> Lanjutan dari: PLAN-20261225-minimal-engine (perubahannya belum di-commit).

## 1. Overview

**Problem:** Tampilan video terkunci ke tiga tema yang di-hardcode di engine (`doodle`, `blueprint`, `whiteboard`). User hanya bisa memilih nama tema, bukan menentukan gayanya sendiri.

**Target outcome:** Preferensi visual user tersimpan di `STYLE.md`, identitas channel di `SOUL.md`. Keduanya diisi lewat pertanyaan yang dipandu. User bisa menyimpan banyak style sebagai preset, dan tiap video bisa memakai style berbeda. Engine tidak mengenal tema apa pun.

**Scope:** API engine yang terkait tema, guide `init.md`, guide baru untuk style, guide lain dan `SKILL.md`, tiga tema lama menjadi preset bawaan, serta migrasi `SOUL.md` user.

**Non-goals:** backward compatibility video lama (keputusan user), parser `STYLE.md` di engine, command CLI untuk preset, mode light/dark, font downloader, perubahan TTS dan timing, integration test baru.

## 2. Temuan

| Area | Temuan | Dampak |
| --- | --- | --- |
| `src/kit/defineVideo.ts` | `THEME_NAMES` membatasi `theme` ke tiga nama | Diganti objek `style` |
| `src/kit/themes.ts`, `src/styles/{doodle,blueprint,whiteboard}.tsx` | Warna, font, background, dan `Packet` per tema | Dihapus |
| `src/styles/fonts.ts` | Font hanya dimuat dari `engine/public/fonts` | Font harus bisa berasal dari folder video |
| `src/kit/objects.tsx`, `stage.tsx` | Warna, font, dan tebal garis lewat `useTheme()` | Diganti `useStyle()` |
| `src/kit/check.ts` | Warning kalau font bukan font tema | Dibandingkan dengan daftar font milik style |
| `content.ts` | Output `<theme>.mp4` | Menjadi `video.mp4` |
| `roughjs` | Di engine hanya dipakai `whiteboard.tsx` | Lihat D-06 |
| TTS, `timing.ts`, `narration.ts`, studio | Tidak memakai tema | Tidak berubah |

**Grill Me:** readiness 90% (heuristic). Keputusan user: opsi A (style disalin ke tiap video), style boleh berbeda per video dan disimpan sebagai preset, backward compatibility tidak perlu.

## 3. Design

### 3.1 File

```text
<skill-dir>/presets/         preset bawaan, ikut skill, hanya dibaca saat membuat video
  doodle/
    STYLE.md                 preferensi visual, sumber kebenaran
    style.tsx                implementasinya, dari kode tema lama
    fonts/                   file font dan lisensinya
  blueprint/                 isi sama
  whiteboard/                isi sama

~/.motion-lab/
  SOUL.md                    identitas channel, termasuk nama style default (opsional)
  styles/<nama>/             preset milik user, struktur sama dengan preset bawaan
    STYLE.md
    style.tsx                untuk style baru, disimpan setelah video pertama disetujui
    fonts/                   opsional
  videos/<id>/
    STYLE.md                 salinan preset, plus penyesuaian khusus video ini
    style.tsx                kode style video ini
    fonts/                   salinan font, path sama supaya style.tsx tidak perlu diubah
    video.mp4
```

- Saat user memilih preset bawaan, agent menyalinnya ke `~/.motion-lab/styles/<nama>/` kalau belum ada, lalu ke folder video. User mengubah salinannya, bukan yang di folder skill.
- Kalau nama yang sama ada di dua tempat, milik user yang dipakai. Update skill tidak pernah menimpa preset user.
- Video tidak pernah membaca preset saat render. Mengubah preset tidak mengubah video yang sudah ada.

### 3.2 Isi dokumen

| SOUL.md (siapa dan bagaimana bicara) | STYLE.md (bagaimana terlihat) |
| --- | --- |
| Audience utama | Mood dan kesan |
| Bahasa dan nada | Warna: latar, teks, aksen, baik, buruk, peringatan (hex) |
| Pola pembuka dan penutup | Font dan sumbernya |
| Hal yang dihindari | Background |
| Posisi channel (opsional) | Bentuk, garis, dan sudut |
| Suara narator (opsional) | Gaya ilustrasi |
| Style default (opsional) | Gaya motion |
| | Teks di layar: seberapa banyak dan perannya |
| | Hal yang dihindari secara visual |

`Style visual` dan `Arahan visual` keluar dari `SOUL.md`.

### 3.3 Guidance pertanyaan

Berlaku untuk `init.md` (SOUL) dan `style.md` baru (STYLE):

- Satu pertanyaan per giliran, 2-4 opsi konkret, rekomendasi di urutan pertama, user bebas menjawab sendiri.
- Tiap bagian punya: apa yang harus jelas, contoh pertanyaan, contoh jawaban kuat dan lemah, serta pertanyaan lanjutan untuk jawaban samar ("yang modern aja").
- "Terserah" berarti memakai rekomendasi. User boleh minta sisanya diisi default lalu approve sekaligus.
- User boleh memberi referensi (gambar, link, nama channel). Agent menerjemahkannya menjadi ciri konkret dan meminta konfirmasi.
- Agent mengusulkan hex dari deskripsi warna dan mengecek kontras teks terhadap latar.
- Ada template dan satu contoh lengkap per dokumen. Draft penuh ditampilkan dan disetujui sebelum disimpan.

### 3.4 Style dalam workflow

Style dipilih di awal tahap visual concept: pakai default, preset user, atau preset bawaan, sesuaikan untuk video ini saja, atau buat baru. Setelah hasil video disetujui, agent menawarkan untuk menyimpan style baru sebagai preset. Preset yang sudah ada tidak ditimpa tanpa persetujuan.

### 3.5 API engine

```ts
type Font = {family: string; src: string; descriptors?: FontFaceDescriptors};
type Style = {
  fonts: [Font, ...Font[]];   // yang pertama menjadi font default
  colors: {paper; surface; ink; muted; highlight; good; bad; warn; info};
  strokeWidth: number;
  Background: FC;
};
defineVideo({style, scenes});
```

- `src` berasal dari import file di folder video, misalnya `import hand from './fonts/PatrickHand-Regular.ttf'`.
- `useTheme()` menjadi `useStyle()`.
- `tints` dihapus; `Icon` menerima warna lewat props. `Packet` memakai satu bentuk netral dengan warna dari style. Warna tambahan dan bentuk `Packet` khas tema lama dicatat di `STYLE.md` preset dan di-export biasa dari `style.tsx`-nya.
- `Code` menerima font lewat props, supaya bisa memakai font monospace.

### 3.6 Keputusan

| ID | Keputusan | Alasan |
| --- | --- | --- |
| D-01 | Preset menyimpan `style.tsx` di samping `STYLE.md` | Video dengan preset sama terlihat konsisten. Kalau `STYLE.md` preset berubah, `style.tsx` ditulis ulang |
| D-02 | Engine tidak membaca `STYLE.md` | Format tetap bebas, background tetap bisa apa saja |
| D-03 | Output `video.mp4` | Nama tema sudah tidak ada |
| D-04 | Font bawaan pindah dari engine ke `fonts/` tiap preset yang memakainya, beserta lisensinya | Preset bisa disalin utuh. Patrick Hand tersimpan dua kali (`doodle` dan `whiteboard`) |
| D-05 | Font lain: file dari user, atau diunduh agent setelah user setuju dan lisensinya dicek | Render tidak bergantung pada jaringan |
| D-06 | `roughjs` dipertahankan | Dipakai preset `whiteboard` dan video bergaya gambar tangan |
| D-07 | Preset bawaan ada di folder skill, preset user di `~/.motion-lab/styles/` | Preset user aman saat skill di-update |

**Simplest option considered:** tetap memakai tiga tema dan menambah `STYLE.md` sebagai arahan saja. Tidak dipilih karena background dan font tetap terkunci (gagal AC-01).

**Rollout & rollback:** satu branch. Rollback dengan revert commit. `SOUL.md` user di-backup sebelum diubah.

## 4. Acceptance criteria

| ID | Behavior | Priority |
| --- | --- | --- |
| AC-01 | Video dengan `style` buatan sendiri (warna, font dari folder video, background) lolos `check`, bisa di-render dan dibuka di `studio` | MUST |
| AC-02 | Tidak ada nama atau nilai tema di `engine/`, di luar data test; tema lama hanya ada di `presets/` | MUST |
| AC-03 | `style` yang tidak lengkap ditolak dengan pesan yang menyebut field-nya | MUST |
| AC-04 | Font yang gagal dimuat menggagalkan `check` dan render, tidak diam-diam memakai font pengganti | MUST |
| AC-05 | `init.md` dan `style.md` memuat pertanyaan, contoh jawaban, template, dan approval gate sesuai 3.3 | MUST |
| AC-06 | Guide menjelaskan cara memilih, menyesuaikan, membuat, dan menyimpan preset | MUST |
| AC-07 | `doodle`, `blueprint`, dan `whiteboard` tersedia sebagai preset bawaan berisi `STYLE.md`, `style.tsx`, dan `fonts/`, dengan warna, background, dan font yang sama seperti tema lama | MUST |
| AC-09 | `doodle` tersalin ke `~/.motion-lab/styles/` milik user, dan `SOUL.md` mengikuti format baru dengan `doodle` sebagai default | MUST |
| AC-08 | `typecheck` dan unit test lolos, tanpa dead code | MUST |

### 4.1 Edge cases

| ID | Case | Applies | Expected behavior | Test |
| --- | --- | --- | --- | --- |
| EC-01 | Input kosong | Y | Style tanpa field wajib ditolak. Bagian `STYLE.md` yang kosong ditanyakan lagi | T-01, review guide |
| EC-02 | Duplikat | Y | Nama preset user sudah ada: tanya, perbarui atau pakai nama lain. Nama sama dengan preset bawaan: milik user dipakai dan tidak ditimpa | Review guide |
| EC-03 | Out-of-order | N/A: tidak ada event atau message | | |
| EC-04 | Retries | N/A: render dan `check` aman diulang, perilakunya tidak berubah | | |
| EC-05 | Idempotency | N/A: input sama menghasilkan video yang sama | | |
| EC-06 | Partial failure | Y | Render gagal: `video.mp4` lama tetap ada | M-02 |
| EC-07 | Rollback | Y | Revert commit dan pulihkan backup `SOUL.md` | Manual |
| EC-08 | Timeouts | Y | Font rusak langsung error, tidak menunggu timeout render | T-03 |
| EC-09 | Concurrency | N/A: tidak ada shared state baru, preset tidak dibaca saat render | | |
| EC-10 | Precision | N/A: tidak ada perhitungan baru | | |

## 5. Risks

| ID | Scenario | Mitigation | Status |
| --- | --- | --- | --- |
| R-01 | `Video.tsx` lama tidak bisa di-render ulang | Diterima user; MP4 lama tidak disentuh | ACCEPTED |
| R-02 | Import font dari folder video belum terbukti jalan di bundler dan studio | Mock test tidak bisa membuktikan ini. User mengecek lewat M-01 dan M-03, sebaiknya segera setelah IMP-01 dan IMP-02 | OPEN |
| R-03 | `STYLE.md` dan `style.tsx` di preset tidak sinkron | Guide mewajibkan keduanya diperbarui bersama | OPEN |
| R-05 | `presets/` di luar `engine/`, jadi tidak ikut `typecheck` | Tambahkan ke konfigurasi `typecheck` dengan path module seperti di `content.ts` | OPEN |
| R-04 | Perubahan minimal-engine belum di-commit, diff bisa tercampur | Commit dulu sebelum IMP-01, menunggu izin user | OPEN |

## 6. Tasks

| Task ID | Owner | Deliverable | Dependencies | Criteria |
| --- | --- | --- | --- | --- |
| IMP-01 | Coder | `Style`, `useStyle`, validasi, pemuatan font, kit, `check`, dan `video.mp4`, beserta test | — | AC-01..04 |
| IMP-02 | Coder | Ubah tiga tema menjadi preset bawaan di `presets/`, ikutkan ke `typecheck`, lalu hapus tema, font, dan dead code terkait dari engine | IMP-01 | AC-02, AC-07, AC-08 |
| IMP-03 | Coder | `init.md` ditulis ulang, `style.md` baru | — | AC-05, AC-06 |
| IMP-04 | Coder | Sesuaikan `SKILL.md`, `visual-concept.md`, `coding.md`, dan guide lain yang terdampak | IMP-01, IMP-03 | AC-06 |
| IMP-05 | Coder | Salin preset `doodle` ke `~/.motion-lab/styles/`, backup dan ubah `SOUL.md`; isinya ditunjukkan ke user sebelum disimpan | IMP-02, IMP-03 | AC-09 |
| IMP-06 | Coder | Jalankan `typecheck` dan unit test; serahkan daftar cek manual ke user | IMP-01..05 | AC-08 |
| UAT-01 | User | Cek manual M-01 sampai M-04 | IMP-01, IMP-02 | AC-01, AC-04, AC-07 |

## 7. Test strategy

Coder hanya menulis dan menjalankan unit test dengan mock: tanpa browser, bundler, render, atau Studio. Pengujian nyata dilakukan user.

| Test ID | AC / EC | Scenario | Layer |
| --- | --- | --- | --- |
| T-01 | AC-03, EC-01 | `defineVideo` menolak style kosong, tanpa font, atau tanpa warna wajib, dan menyebut field-nya | Unit |
| T-02 | AC-01 | `findProblems` dengan sample buatan: font milik style diterima, font lain menghasilkan warning | Unit |
| T-03 | AC-04, EC-08 | Pemuat font dengan `FontFace` dan fungsi Remotion yang di-mock: gagal memuat langsung membatalkan render dan menyebut nama font | Unit, mock |
| T-04 | AC-02 | Grep nama tema di `engine/` | Pemeriksaan statis |
| T-05 | AC-07, AC-08 | `style.tsx` ketiga preset lolos `typecheck`; nilai warnanya dibandingkan dengan tema lama | Pemeriksaan statis |

**Cek manual oleh user:**

| ID | AC / EC | Yang dicek |
| --- | --- | --- |
| M-01 | AC-01 | Video dengan font dan background sendiri lolos `check`, dan `render` menghasilkan `video.mp4` dengan font yang benar |
| M-02 | AC-04, EC-06, EC-08 | File font rusak membuat `check` dan `render` gagal, dan `video.mp4` lama tetap ada |
| M-03 | AC-01 | Video yang sama terbuka di `studio` dengan font dan background yang benar |
| M-04 | AC-07 | Video dengan preset `doodle`, `blueprint`, dan `whiteboard` tampil sesuai tema lamanya |

**Integration test yang sudah ada:** `content.test.ts` dan `studio.test.ts` memakai `theme: 'doodle'` dan `doodle.mp4`. Fixture-nya hanya disesuaikan ke API baru, tanpa skenario baru, dan tidak dijalankan Coder. `npm test` tetap mencakup keduanya, jadi Coder menjalankan file unit test secara langsung.

**Coverage gaps:** sampai user menyelesaikan M-01 sampai M-04, AC-01, AC-04, dan AC-07 belum terbukti di browser, bundler, dan Studio sungguhan. AC-05 dan AC-06 dinilai lewat review guide dan pemakaian nyata.

## 8. Revisions

| Version | Reason | Change | Approval |
| --- | --- | --- | --- |
| 0.1 | Draft awal | — | Digantikan 0.2 |
| 0.2 | Permintaan user | Test hanya unit test dengan mock; smoke render dihapus dari IMP-06; pengujian nyata menjadi UAT-01 oleh user | Digantikan 0.3 |
| 0.3 | Permintaan user | Tiga tema lama menjadi preset bawaan di `<skill-dir>/presets/`; preset user di `~/.motion-lab/styles/`; font ikut preset; tambah AC-09, D-07, R-05, T-05 | APPROVED |
