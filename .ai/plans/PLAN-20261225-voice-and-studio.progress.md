# Implementation Progress — Suara TTS dan Studio

> Plan: [PLAN-20261225-voice-and-studio.md](PLAN-20261225-voice-and-studio.md) · Plan version: 0.3 · Last updated: 2026-12-25 · Owner: Orchestrator

**Current state:** IMP-01 sampai IMP-05 selesai, belum di-commit. Desain bagian 3.5 bisa dipakai.

**Next step:** IMP-06: menunggu user mendengarkan `voice.wav` video `cache`, lalu konsep visual.

**Worktree:** none, lanjut di branch `feat/creative-engine`.

## 1. Tasks

| Task ID | Work status | Verification | Evidence / blocker |
| --- | --- | --- | --- |
| IMP-01 | DONE | PASS | Laporan subagent dari uji di folder sementara (komposisi 2,5 detik, nada sinus): render menghasilkan H.264 + AAC, selisih 0,017 detik; Studio memuat ulang `Video.tsx` dan `voice.wav`. Fallback ffmpeg tidak diperlukan |
| IMP-02 | DONE | PASS | `tts-setup.ts`, `tts/`; install baru dilaporkan subagent (58 detik, 642 MB), pendaftaran `/tada/tts/supertonic` dicek ulang Orchestrator |
| IMP-03 | DONE | PASS | `voice.ts`, `tts/{voice,script,audio,lock}.ts`, `tts/synth.py`; kode dibaca Orchestrator. Generate asli 25 kalimat dan generate ulang satu kalimat: laporan subagent. Kualitas suara belum didengarkan |
| IMP-04 | DONE | PASS | `src/kit/narration.ts`, `entry.tsx`, `content.ts`, `check.ts`, `render.ts`; kode dibaca Orchestrator. Render dengan TTS asli (3 kalimat, selisih audio dan video 0,003 detik): laporan subagent. Sinkron belum dinilai user |
| IMP-05 | DONE | PASS | `studio.ts`, `studio-process.ts`, `studio.config.cjs`; kode dibaca Orchestrator. Audio di browser, ganti suara, dan error sintaks: laporan subagent. Belum dicoba user |
| IMP-06 | IN_PROGRESS | NOT_RUN | — |
| GATE-01 | TODO | NOT_RUN | — |
| IMP-07 | TODO | NOT_RUN | — |

## 2. Checks executed

| Test ID / check | Exact command | Result | Ref |
| --- | --- | --- | --- |
| Baseline typecheck | `npm run -s typecheck` | PASS | sebelum IMP-01 |
| Baseline test | `npm test` | PASS, 31 test | sebelum IMP-01 |
| Typecheck setelah IMP-02 | `npm run -s typecheck` | PASS | working tree |
| Test setup | `node --test tts/setup.test.ts` | PASS, 20 test | working tree |
| Semua test setelah IMP-02 | `npm test` | PASS, 51 test (laporan subagent) | working tree |
| Typecheck setelah IMP-03 | `npm run -s typecheck` | PASS | working tree |
| Test TTS | `node --test tts/voice.test.ts tts/setup.test.ts` | PASS, 58 test | working tree |
| Semua test setelah IMP-03 | `npm test` | PASS, 89 test | working tree |
| Typecheck setelah IMP-04 | `npm run -s typecheck` | PASS | working tree |
| Semua test setelah IMP-04 | `npm test` | PASS, 121 test | working tree |
| Typecheck dan semua test setelah IMP-05 | `npm run -s typecheck`, `npm test` | PASS, 122 test | sebelum cache bundling dimatikan |
| Lockfile dibanding HEAD | script sekali jalan | PASS, 72 paket ditambah, tidak ada versi berubah | working tree |
| Setelah `enableCaching: false` di `content.ts` | `npm run -s typecheck`, `node --test src/kit/content.test.ts` | PASS, 14 test, 152 detik; cache tidak bertambah | working tree |
| Suara video `cache` | `npm run -s voice -- ~/.motion-lab/videos/cache` | PASS, 6 kalimat, 35,58 detik; belum didengarkan | working tree |

### Catatan IMP-04

Migrasi load balancer dibatalkan di plan 0.3. Dua poin pertama hanya berlaku kalau video itu dimigrasi nanti.

- Subtitle load balancer sudah cocok dengan Narasi (laporan subagent). `Video.tsx` cukup berisi string.
- Detik tetap di animasi `parts.tsx` dan scene harus ditulis ulang relatif terhadap `texts[i].atSec`, lalu `retime`, `Anchors`, dan `timing.ts` dihapus. Tanpa ini AC-03 tidak berlaku untuk animasi.
- Batas geser subtitle ke jeda (0,6 detik) belum divalidasi dengan telinga.
- Peringatan waktu baca kurang berguna untuk video bernarasi; belum diubah.

### Temuan IMP-01 untuk IMP-04 dan IMP-05

- Audio: satu `Html5Audio` di `entry.tsx`, sumbernya import `motion-lab-voice`. Alias menunjuk ke `voice.wav`, atau ke stub kosong untuk video tanpa suara.
- Studio butuh `output.assetModuleFilename: '[contenthash][ext]'`; tanpa itu URL audio dijawab HTML.
- Studio perlu `lazyCompilation: false` dan `--force-new`. `--port` yang sedang dipakai membuat Studio gagal, jadi jangan diisi tanpa dicek dulu.
- Studio tidak punya opsi host. Pembatasan ke `127.0.0.1` memakai override `RenderInternals.getPortConfig` (API internal Remotion), jadi wajib ada test.
- Belum diuji: render penuh dengan suara asli, sinkron menurut telinga, `voice.wav` ditambah atau dihapus saat Studio berjalan, dan error sintaks di `Video.tsx`.

## 3. User feedback

| Round | Feedback | Change made | Status |
| --- | --- | --- | --- |
| — | — | — | — |

## 4. Integration & delivery gate

- Code review: NOT_RUN, belum diminta
- QA: NOT_RUN, belum diminta

**Final disposition:** NOT_READY
