# Technical Implementation Plan — Skill Claude Code motion-lab

> Status: APPROVED (2026-12-24) · Plan ID: PLAN-20261224-claude-skill · Version: 0.6 · Owner: Orchestrator
> Lanjutan dari: PLAN-20261224-style-prototype (section 9 dan 10)
> Diperbarui oleh: PLAN-20261224-diagram-scene. `architecture-flow` dan `fan-out` sudah diganti `diagram`; penyebutan `fan-out` di scope, keputusan, dan task yang sudah DONE adalah riwayat.

## 1. Overview

**Problem:** Scene Spec masih ditulis tangan, jadi tiap video baru butuh hafal schema dan batasannya.

**Target outcome:** User kasih topik, Claude Code menulis script lalu Scene Spec, dan hasilnya MP4 tanpa mengubah kode engine.

**Scope:** scene type `lock` dan `fan-out` di dua style, `SKILL.md`, init dan `SOUL.md`, `references/content-brief.md`, `references/script-writer.md`, `references/scene-planner.md`, command `validate` di engine, dan symlink ke `~/.claude/skills/`.

**Non-goals:** TTS, caption, style baru selain `doodle`, scene type selain `lock` dan `fan-out`, perubahan pada scene type yang sudah ada, dukungan Codex, upload otomatis. QA-01, R-05, dan AC-06 dari plan prototype tetap ditunda atas permintaan user.

## 2. Temuan dari engine

| Temuan | Dampak ke skill |
| --- | --- |
| `render.ts` langsung render kalau spec valid | Perlu command validasi terpisah supaya perbaikan spec tidak memicu render |
| Aturan schema ada di `schema.ts`, termasuk jeda antar cue | Planner membaca file itu langsung, bukan salinan field di prompt |
| Node cuma `client`, `service`, `cache`, `database`; flow lurus, 2-4 node | Banyak topik tidak cocok, jadi perlu cek kecocokan di awal |
| `comparison` cuma bisa menggambarkan lonjakan request ke satu node | Tidak bisa dipakai buat perbandingan umum, misalnya SQL vs NoSQL |
| Output ada di `engine/out/<spec.id>/<style>.mp4` | ID yang sama menimpa video lama |
| Di spec contoh, satu note cuma tampil 1,2 detik (7.8 ke 9) | Contoh ini belum ideal untuk patokan waktu baca; dicek waktu QA |
| `Node` didesain untuk lebar 640 px, `Edge` cuma bisa vertikal | Scene bercabang butuh dua primitive baru di tiap style: `Tile` dan `Link` |

## 3. Isi skill

```text
skills/motion-lab/
  SKILL.md                     alur, titik berhenti, command
  references/init.md           diskusi -> SOUL.md
  references/content-brief.md  diskusi -> brief
  references/script-writer.md  brief -> script
  references/scene-planner.md  script -> Scene Spec
  engine/validate.ts           validasi tanpa render
  engine/specs/                spec contoh bawaan skill

~/.motion-lab/                 data milik user, di luar repo
  SOUL.md                      identitas channel, dibuat saat init
  videos/<id>/script.md        brief dan script yang disetujui
  videos/<id>/spec.json        Scene Spec
  videos/<id>/<style>.mp4      hasil render
```

### 3.1 `SKILL.md`

**Dipakai saat:** user minta bikin video explainer tech pendek dari sebuah topik, atau mau merevisi script, spec, atau style video yang ada.

**Alur:**
0. **Baca `SOUL.md`.** Kalau belum ada, jalankan init dulu memakai `init.md`.
1. **Diskusi** memakai `content-brief.md` sampai kesiapan 100%. Kecocokan topik dengan scene yang ada dicek di sini.
2. **STOP: user konfirmasi brief.**
3. **Tulis script** memakai `script-writer.md`.
4. **STOP: user review script.**
5. **Tulis spec** memakai `scene-planner.md`, simpan ke `~/.motion-lab/videos/<id>/spec.json`.
6. **Validasi.** Kalau gagal, perbaiki field yang disebut di error. Maksimal 2 kali, lalu berhenti dan tunjukkan error-nya.
7. **Render** dengan style dari `SOUL.md` sebagai preview, kasih path MP4-nya.
8. **STOP: user review video.** Style lain hanya dirender kalau diminta.

Revisi script, spec, atau style video yang sudah ada tidak mengulang diskusi, kecuali topik, audience, atau tujuannya berubah.

**Aturan:**
- Jangan edit `engine/src` saat produksi video. Scene atau style baru adalah pekerjaan terpisah.
- Kalau ID sudah ada, tanya dulu: revisi video itu atau pakai ID baru.
- Revisi isi kembali ke script; revisi timing cukup di spec.
- Jangan bilang videonya bagus atau layak upload. Itu penilaian user.
- Kalau `node_modules` belum ada, minta izin sebelum `npm ci`.

**Command (dari folder `engine/`):**

```bash
npm run validate -- ~/.motion-lab/videos/<id>/spec.json
npm run render -- ~/.motion-lab/videos/<id>/spec.json <doodle|blueprint|whiteboard> ~/.motion-lab/videos/<id>
```

### 3.2 Init dan `SOUL.md`

`SOUL.md` menyimpan hal yang konsisten dari konten ke konten. Init jalan sekali saat file ini belum ada, atau saat user minta mengubah identitas channel.

| Isi `SOUL.md` | Contoh |
| --- | --- |
| Style visual | `blueprint` |
| Audience utama | Backend engineer junior-menengah |
| Bahasa dan nada | Indonesia, ngobrol, istilah teknis tetap English |
| Pola pembuka dan penutup | "Pernah denger istilah ...?" dan "Jadi, intinya..." |
| Hal yang dihindari | Diisi user, boleh kosong |

**Aturan:**
- Cara bertanya sama dengan diskusi konten: satu pertanyaan per giliran, dengan opsi dan persentase, sampai 100%. Bobot tiap isi sama; "hal yang dihindari" dianggap terisi kalau user bilang tidak ada.
- Untuk style visual, tunjukkan MP4 contoh tiap style kalau sudah ada, supaya user memilih dari hasil asli.
- Tampilkan isi `SOUL.md` dan minta konfirmasi sebelum disimpan.
- Produksi video hanya membaca `SOUL.md`. Permintaan beda untuk satu video dicatat di brief video itu, tidak mengubah `SOUL.md`.
- Satu `SOUL.md` untuk satu channel. Multi-channel di luar scope.

### 3.3 `references/content-brief.md`

Diskusi gaya grill me untuk tahu konten seperti apa yang user mau dan siapa penontonnya.

| Aspek | Bobot | Yang harus jelas |
| --- | --- | --- |
| Topik dan angle | 30% | Satu masalah spesifik yang dibahas |
| Takeaway | 25% | Satu hal yang harus diingat setelah nonton |
| Alur cerita | 20% | Kondisi normal, masalah, dampak, solusi |
| Audience | 15% | Terisi dari `SOUL.md`; ditanya hanya kalau topiknya tidak pas untuk audience itu |
| Kedalaman | 10% | Istilah yang dijelaskan dan yang dilewati |

Style dan nada diambil dari `SOUL.md` dan tidak ditanyakan lagi.

**Cara menghitung:** tiap aspek bernilai 0, setengah, atau penuh. Penuh hanya kalau user menjawab atau menyetujuinya; tebakan agent tidak dihitung. Isi `SOUL.md` sudah disetujui user, jadi dihitung penuh. Persentase ini ukuran kelengkapan brief, bukan jaminan kualitas video.

**Aturan bertanya:**
- Satu pertanyaan per giliran, mulai dari aspek belum jelas yang bobotnya paling besar.
- Tiap pertanyaan punya 2-4 opsi konkret sesuai topik, dengan dampak tiap opsi. Rekomendasi ditaruh pertama. User selalu bisa menjawab bebas.
- Pakai `AskUserQuestion` kalau tersedia, kalau tidak pakai daftar bernomor.
- Tampilkan persentase dan aspek yang belum jelas di tiap pertanyaan, lalu hitung ulang setelah dijawab.
- Hal yang sudah jelas dari permintaan awal tidak ditanyakan lagi.
- Jawaban yang bertentangan dengan jawaban sebelumnya ditanyakan ulang, dan nilainya turun.
- Hanya tawarkan angle dan alur yang bisa digambar engine. Kalau topiknya tidak cocok, jelaskan alasannya dan jadikan sudut lain sebagai opsi. Kalau tidak ada yang cocok, berhenti.
- Lanjut bertanya sampai 100%. Jangan menulis script sebelum itu.
- Kalau user minta langsung lanjut, tampilkan default untuk sisa aspek dan minta persetujuan sekali. Disetujui berarti 100%.

**Contoh:**

```text
Kesiapan brief: 45% · Belum jelas: takeaway, alur cerita, kedalaman

Apa satu hal yang harus diingat penonton soal cache stampede?
1. Cukup satu request yang ambil data (Rekomendasi): fokus ke solusi
2. Cache expired bisa bikin database tumbang: fokus ke masalah, solusi singkat
```

**Output:** ringkasan brief berisi semua aspek, dikonfirmasi user, lalu disimpan di bagian atas `script.md`.

### 3.4 `references/script-writer.md`

**Input:** brief yang sudah dikonfirmasi.

**Output:** ringkasan susunan, lalu detail per scene: jenis scene, judul, tampilan, dan tabel teks layar beserta kejadian visualnya. Format dan contohnya ada di `references/script-writer.md`.

**Aturan:**
- Satu ide per video. Nada dan pola pembuka/penutup ikut `SOUL.md`, kecuali brief menyebut lain. Durasi mengikuti isi, tanpa target.
- Bahasa ngobrol. Definisikan istilahnya bertahap, jangan langsung ke inti.
- Istilah teknis tetap English.
- Judul maksimal 48 karakter, kalimat maksimal 60. Tanpa emoji atau panah.
- Teks harus bisa dipahami tanpa suara.
- Klaim yang belum pasti ditulis di "Perlu dicek" di bawah tabel, bukan disembunyikan.

### 3.5 `references/scene-planner.md`

**Input:** script yang disetujui, `engine/src/spec/schema.ts`, dan spec di `engine/specs/` sebagai contoh.

**Pemetaan:**

| Isi script | Scene type |
| --- | --- |
| Pembuka, definisi, penutup | `hook` |
| Request jalan antar komponen, lurus, bercabang, atau menyatu lagi | `diagram` |
| Lonjakan request tanpa vs dengan request coalescing | `comparison` |
| Dua proses berebut dua resource | `lock` |

**Aturan:**
- Baca schema dulu. Schema menang kalau beda dengan prompt.
- Jangan mengubah makna kalimat yang sudah disetujui. Kalau tidak muat, balik ke user.
- `atSec` dihitung dari awal scene, bukan awal video.
- Tiap teks tampil minimal 1,5 detik, dan kalimat terakhir minimal 2 detik sebelum scene habis.
- Tampilkan kondisi normal dulu sebelum masalahnya.
- Jangan menulis warna, font, atau koordinat.

### 3.6 `engine/validate.ts`

Membaca file JSON, memanggil `parseSpec` yang sudah ada, lalu mencetak total durasi. Exit 0 kalau valid, 1 kalau tidak valid, 2 kalau argumen kurang. Tanpa dependency baru.

`render.ts` mendapat argumen ketiga opsional untuk folder output. Tanpa argumen itu, perilakunya tetap seperti sekarang.

### 3.7 Scene type baru

**`lock`**: dua proses di kiri, dua resource di kanan.

| Action | Yang terjadi |
| --- | --- |
| `request` | Dapat lock kalau resource kosong, menunggu kalau sedang dipegang |
| `deadlock` | Siklus saling tunggu disorot |
| `abort` | Proses dibatalkan, lock-nya lepas, yang menunggu mendapat giliran |
| `commit` | Proses selesai, lock-nya lepas, yang menunggu mendapat giliran |

Status pegang dan tunggu dihitung dari urutan cue. Validasi menolak `deadlock` kalau siklusnya tidak benar-benar terjadi, dan menolak `request` dari proses yang sedang menunggu atau sudah selesai.

**`diagram`**: 2-4 baris node yang susunannya diatur lewat `rows`. Menggantikan `architecture-flow` dan `fan-out`; format, action, dan validasinya ada di PLAN-20261224-diagram-scene.

**Pendukung:**
- Kind baru `queue` dan `lock`, bisa juga dipakai sebagai `visual` di `hook`.
- `Tile`: kotak kecil dengan ikon dan label maksimal 12 karakter. `Link`: garis ke segala arah, dengan status biasa, memegang, dan menunggu.
- Scene Spec yang memakai `architecture-flow` atau `fan-out` ditolak validasi.

| Topik | Bisa? | Scene |
| --- | --- | --- |
| Deadlock dan lock ordering | Ya | `lock` dua kali: urutan beda, lalu urutan sama |
| Load balancer, health check, hot partition | Ya | `diagram` |
| Pembagian partition Kafka, consumer mati | Ya | `diagram` |
| Consumer lag, offset, replication | Belum | Butuh visual antrean atau log |
| Isi kode atau terminal | Belum | Butuh `code-walkthrough` atau `terminal` |

### 3.8 Style `doodle`

Jadi pilihan default saat init. `blueprint` dan `whiteboard` tetap tersedia, tapi tidak dikembangkan lagi atas permintaan user. Format tetap 9:16.

- Kertas krem, garis hitam tebal, highlight hijau, tulisan tangan, dan karakter SVG.
- Primitive opsional `Character`; style tanpa karakter mengabaikannya.
- Diagram dan gambar penjelasan selalu di layar utama, bukan di bubble karakter. Karakter ada di bawah teks.
- Karakter setengah badan di semua scene, tanpa melambai. Mulut bergerak selama teks dibaca (estimasi 16 karakter per detik, nanti diganti timestamp TTS).
- Field opsional `pose` di `hook`: `talk`, `think`, `thumbs-up`. Di `lock`, pose mengikuti status lock.
- Tahap contoh: `hook` dan `lock` dengan spec deadlock. Setelah itu diterapkan ke semua scene, tanpa bergantung pada `whiteboard`.

## 4. Keputusan

| Decision | Status | Rationale |
| --- | --- | --- |
| Command `validate` terpisah | PROPOSED | Error ketahuan tanpa menunggu atau memicu render |
| Preview berupa MP4 satu style | PROPOSED | Memakai command yang ada; Studio defaultnya membuka spec contoh |
| Diskusi sampai 100%, satu pertanyaan per giliran dengan opsi | APPROVED | Permintaan user |
| Style visual ditetapkan saat init dan dicatat di `SOUL.md` | APPROVED | Permintaan user, supaya konsisten antar konten |
| Audience, nada, dan pola ikut di `SOUL.md` | PROPOSED | Sama-sama identitas channel, jadi diskusi per video lebih singkat |
| `SOUL.md` dan video tidak masuk git | APPROVED | Skill dipakai banyak user, isinya milik masing-masing |
| Data user di `~/.motion-lab/` | PROPOSED | Tidak ikut ter-commit dan tidak hilang saat skill di-update atau dipasang ulang |
| Topik backend umum, termasuk deadlock | APPROVED | Permintaan user |
| Tambah `lock` dan `fan-out` saja | PROPOSED | Paling sedikit yang mencakup deadlock, load balancer, dan dasar Kafka |
| Bobot tiap aspek brief | PROPOSED | Topik dan takeaway paling menentukan isi |
| Script disimpan satu folder dengan spec | PROPOSED | Revisi di sesi lain tetap punya sumbernya |
| Tanpa target durasi | APPROVED | Permintaan user; panjang video mengikuti isi |
| Script ditulis per scene | APPROVED | Permintaan user, supaya susunan konten terlihat jelas |
| Symlink, bukan copy | PROPOSED | Satu sumber, tidak ada versi yang ketinggalan |

**Opsi paling sederhana:** semua isi di satu `SKILL.md`. Tidak dipilih karena aturan script dan spec dipakai di langkah berbeda dan direvisi terpisah.

## 5. Acceptance criteria

| ID | Behavior |
| --- | --- |
| AC-01 | Topik baru yang cocok menghasilkan spec valid dan MP4 tanpa perubahan di `engine/src` |
| AC-02 | Agent berhenti setelah brief, script, dan preview |
| AC-03 | Topik yang tidak cocok ditolak dengan alasan, bukan dipaksakan |
| AC-04 | `validate` menunjuk field yang salah dan tidak menjalankan render |
| AC-05 | Skill bisa dipanggil dari folder project lain |
| AC-06 | Script tidak ditulis sebelum brief 100% dan dikonfirmasi; tiap pertanyaan menampilkan persentase dan opsi |
| AC-07 | Init jalan sekali; video berikutnya memakai style dari `SOUL.md` tanpa bertanya lagi |
| AC-08 | `lock` dan `diagram` bisa dirender di dua style dari spec yang sama, tanpa teks terpotong |
| AC-09 | Spec dengan alur lock yang mustahil ditolak validasi |
| AC-10 | Produksi video tidak menulis file apa pun di dalam folder skill |

## 6. Edge cases

| Case | Expected behavior |
| --- | --- |
| Spec gagal validasi terus | Berhenti setelah 2 perbaikan, tampilkan error |
| User menjawab "terserah" | Pakai rekomendasi, sebutkan pilihannya, hitung sebagai disetujui |
| User berubah pikiran setelah brief jadi | Perbarui aspek itu dan yang terdampak, lalu konfirmasi ulang |
| `SOUL.md` tidak lengkap atau style-nya tidak dikenal engine | Tanyakan bagian itu saja, jangan ulang semua init |
| Init berhenti di tengah | `SOUL.md` belum ditulis; init diulang di sesi berikutnya |
| `SOUL.md` berubah setelah ada video lama | Berlaku untuk video baru; video lama tidak dirender ulang otomatis |
| `request` ke resource yang sudah dipegang proses itu sendiri | Ditolak validasi |
| Cue di waktu yang sama | Diproses sesuai urutan di spec |
| `~/.motion-lab` tidak bisa ditulis | Berhenti dan lapor, jangan pindah lokasi diam-diam |
| ID sudah dipakai | Tanya user sebelum menimpa |
| Render gagal di tengah | MP4 lama tetap utuh (sudah ditangani `render.ts`) |
| Render ulang spec yang sama | Aman, hasil lama diganti setelah render selesai |
| Dua sesi render ID dan style yang sama | Tidak didukung; `SKILL.md` melarang render paralel |
| Render lama | Jalankan di background, jangan diulang karena dikira gagal |
| `~/.claude/skills/motion-lab` sudah ada | Jangan ditimpa, lapor ke user |

## 7. Task

| ID | Deliverable | Dependency | Status |
| --- | --- | --- | --- |
| IMP-01 | `validate.ts`, folder output di `render.ts`, script npm, dan test | Approval | DONE |
| IMP-02 | Schema `lock`, kind `lock`, dan test | Approval | DONE |
| IMP-03 | Primitive `Tile` dan `Link`, scene `lock` di dua style, spec contoh deadlock | IMP-02 | DONE |
| GATE-01 | **User review** video deadlock di dua style | IMP-03 | DONE, user minta lanjut |
| IMP-04 | Schema `fan-out`, kind `queue`, dan test; scene `fan-out` di dua style. Spec dan video contoh load balancer ditunda atas permintaan user | GATE-01 | DONE |
| IMP-08 | Contoh style `doodle`: 3 pose, `hook`, dan `lock` | IMP-04 | DONE |
| GATE-02 | **User review** contoh `doodle` | IMP-08 | DONE, user minta fokus ke `doodle` |
| IMP-09 | `doodle` untuk semua scene | GATE-02 | DONE |
| IMP-05 | `init.md`, `content-brief.md`, `script-writer.md`, dan `scene-planner.md` | IMP-01, IMP-09 | DONE |
| IMP-06 | `SKILL.md` | IMP-05 | DONE |
| IMP-07 | Symlink ke `~/.claude/skills/` | IMP-06 | DONE |
| TRY-01 | Init bersama user, lalu coba satu topik cocok dan satu topik tidak cocok | IMP-07 | TODO |

**Test:** typecheck, `node --test`, `validate` dengan spec valid dan tidak valid, still tiap cue di dua style, render ulang `cache-stampede` untuk memastikan tidak berubah, lalu TRY-01. Topik cocok: "Cache penetration" (disetujui user). Topik tidak cocok: "SQL vs NoSQL".

**Coverage gap:** kualitas script dan visual tetap dinilai user. Code review dan QA ditunda.

## 8. Risiko

| ID | Risiko | Mitigasi |
| --- | --- | --- |
| R-01 | Pilihan topik sempit karena scene masih sedikit | Cek kecocokan di awal; topik yang ditolak jadi dasar memilih scene type berikutnya |
| R-04 | Diskusi terasa kepanjangan | Lewati yang sudah jelas; user bisa menyetujui sisa default sekaligus |
| R-05 | Animasi deadlock susah dipahami tanpa suara | Dicek user di GATE-01 sebelum `fan-out` dikerjakan |
| R-02 | QA mengubah schema atau spec contoh | Planner membaca keduanya langsung |
| R-03 | TTS nanti mengubah cue dari detik ke kata | Aturan timing hanya ada di `scene-planner.md` |

## 9. Delivery gate

- [x] Plan disetujui user
- [ ] Typecheck dan test dijalankan
- [x] GATE-01 disetujui user
- [ ] TRY-01 selesai dan hasilnya direview user

**Final disposition:** NOT_READY
