# Recording and timing

Only when the user records their own voice; the default is `../voice/SKILL.md`. Tell them first: the engine cannot add the recording, so timing is written by hand and the MP4 is silent.

**Input:** approved `script.md`, `bacaan.md`, and the recording. **Output:** a `Timing` section below the script in `script.md`.

## Asking

If the folder has a `voice.json`, the engine would keep using it: ask before removing `voice.json`, `voice.wav`, and `voice/`, and do so before the recording is saved.

Give the path of `bacaan.md` and ask for: all scenes in one file in order, a quiet room and steady mic distance, about 1 s pause at each `//`, repeating the whole sentence after a mistake (cutting the bad take), saving as `voice.wav`, `.m4a`, or `.mp3` in the video folder, and naming any sentence said differently. **STOP** and wait.

## Checking and timing

1. Check the file reads, and get the duration: `ffprobe -v error -show_entries format=duration -of csv=p=0 <voice-file>`. Report empty, oddly short or long, noisy, clipped, or very silent audio. Never modify the original without permission.
2. Find candidate boundaries, adjusting the values as needed: `ffmpeg -hide_banner -nostats -i <voice-file> -af silencedetect=noise=-35dB:d=0.3 -f null - 2>&1 | grep silence_`
3. Match them to the sentences in order. A silence may fall inside a sentence, and two sentences may have none.

After at most 3 attempts, show the uncertain sentences and candidates and ask for the start times. Never invent times.

## Differences from the script

Silence detection does not verify words. Without transcription, ask once whether anything differs from `bacaan.md`, and never claim it was checked otherwise. Same meaning: show it and update `Narasi` after confirmation. Different meaning or claim: the user re-records or changes the script, which needs approval. Unclear speech: ask.

## No recording yet

Offer text-to-speech first. If the user wants estimates: about 2.5-3.5 words per second in Indonesian, adjusted for technical terms and numbers, plus about 0.5 s between sentences. Mark the section `**Status:** perkiraan` instead of `**Rekaman:**`.

## Timing format

```markdown
## Timing

**Rekaman:** voice.wav, 41.8 detik

| Scene | Mulai | Selesai | Awal tiap kalimat | Akhir tiap kalimat |
| --- | --- | --- | --- | --- |
| 1 | 0.0 | 11.9 | 0.4, 5.6, 9.2 | 4.8, 8.5, 11.5 |
| 2 | 11.9 | 19.5 | 12.2, 16.0 | 15.2, 19.1 |
```

Seconds from the start of the audio, in sentence order. Scene 1 starts at 0; each later scene starts about 0.3 s before its first sentence if silence allows; a scene ends where the next starts, with no gaps or overlaps; the last ends at the audio duration. Sentence times follow the actual speech.

Check every sentence has a start before its end, in order and within the duration. Then continue with `../visual-concept/SKILL.md`.

## A new recording

Redo all timing, never reusing old times. Check whether the visual concept still fits, then update the code. Keep the old recording unless asked.
