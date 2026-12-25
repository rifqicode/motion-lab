# Recording and timing

Gets the user's recording and finds when each sentence is spoken.

**Input:** the approved script, `bacaan.md`, and the user's recording, all in `~/.motion-lab/videos/<id>/`.
**Output:** a "Timing" section in `script.md`, below the script.

## Asking for the recording

Give the path of `bacaan.md` and these instructions, then **stop and wait for the recording**:

- Record all scenes in one file, in order, in a quiet room.
- Pause about 1 second at every `//`. After a mistake, pause and repeat the whole sentence, then cut out the failed take.
- Save it as `voice.wav`, `voice.m4a`, or `voice.mp3` in the video folder.
- Mention any sentence that was said differently from `bacaan.md`.

If the user wants to continue without a recording, estimate each sentence at (number of characters / 16) seconds, at least 1.5, plus a 0.5 second pause. Mark the timing as "perkiraan".

## Finding the timing

```bash
ffprobe -v error -show_entries format=duration -of csv=p=0 <voice-file>
ffmpeg -hide_banner -nostats -i <voice-file> -af silencedetect=noise=-35dB:d=0.3 -f null - 2>&1 | grep silence_
```

1. A sentence starts at a `silence_end` and ends at the next `silence_start`. The first one starts at 0 if the file has no silence at the beginning.
2. Match the long pauses with the `//` marks, in order. Shorter ones are usually `/` marks.
3. If the number of sentences does not match, adjust `noise` for a noisy recording or `d` for short pauses. Compare the length of each part with the length of its sentence.
4. If it still does not match after 3 attempts, show the uncertain sentences and ask the user for their start times. Do not guess.

These commands only find pauses, not words. Do not claim that the recording was checked against the script. If the user did not mention differences, ask once.

## When the recording differs from the script

- Same meaning: change "Narasi" to what was said, so the subtitles match the recording.
- Different meaning, or a wrong technical claim: tell the user and let them choose between recording again and changing the script.

## Format

```markdown
## Timing

**Rekaman:** voice.wav, 41.8 detik

| Scene | Mulai | Selesai | Awal tiap kalimat |
| --- | --- | --- | --- |
| 1 | 0.0 | 11.9 | 0.4, 5.6, 9.2 |
| 2 | 11.9 | 19.5 | 12.2, 16.0 |
```

- All times are in seconds from the start of the recording. The example shows only two scenes.
- Scene 1 starts at 0. Every other scene starts about 0.3 seconds before its first sentence, and ends where the next one starts.
- The last scene ends with the recording, so the video and the recording have the same length.

Before moving on, check that every sentence has a time, times only go up, and scenes have no gaps. Then continue with `visual-concept.md`.

## A new recording

Redo the timing for the whole file, because every later sentence may have moved. Then update the times in the code.
