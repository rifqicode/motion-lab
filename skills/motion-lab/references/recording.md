# Recording and timing

Use this guide only when the user records their own voice. The default is text-to-speech, see `voice.md`.

The engine cannot add an own recording to the video: the timing is written by hand and the MP4 is silent. Tell the user this before they record.

Collects the user's narration recording and determines when each sentence is spoken.

The recording is the source of truth for actual narration timing. The approved script remains the source of truth for intended content, unless the user explicitly approves a spoken variation.

**Input:**
- Approved script in `script.md`.
- Reading copy in `bacaan.md`.
- User's narration recording, if available.

**Output:**
- A `Timing` section in `script.md`, below the script.
- Updated narration text if the user approved or confirmed spoken variations.

## Asking for the recording

Give the user the path to `bacaan.md` and these instructions:

- Record all scenes in one file, in order.
- Record in a quiet room with consistent microphone distance.
- Pause approximately 1 second at every `//` marker.
- After a mistake, pause and repeat the entire sentence. Remove the failed take during editing if needed.
- Save the recording as `voice.wav`, `voice.m4a`, or `voice.mp3` in the video directory.
- Mention any sentence that was spoken differently from `bacaan.md`.

If the folder already has a `voice.json`, it belongs to a text-to-speech voice, and the engine would keep using it. Ask the user before removing `voice.json`, `voice.wav`, and the `voice/` folder, and do so before they save their recording.

Then **STOP and wait for the recording**.

Do not continue to visual concept until the recording and timing are ready, unless the user explicitly chooses to proceed without a recording.

## Recording validation

When the recording is available:

1. Verify that the file exists and has a supported extension.
2. Check that the audio file can be read by FFmpeg.
3. Retrieve its actual duration using `ffprobe`.
4. Check for obvious recording issues:
   - Empty or unreadable file.
   - Unexpectedly short or long duration.
   - Excessive silence.
   - Severe background noise or clipping, if detectable.
5. Report issues that could affect timing accuracy.

Commands:

```bash
ffprobe -v error \
  -show_entries format=duration \
  -of csv=p=0 <voice-file>
```

Do not modify, normalize, trim, or replace the user's original recording without permission.

## Finding the timing

Use FFmpeg silence detection to identify candidate sentence boundaries.

```bash
ffmpeg -hide_banner -nostats \
  -i <voice-file> \
  -af silencedetect=noise=-35dB:d=0.3 \
  -f null - 2>&1 | grep silence_
```

The parameters are starting points, not universal values.

Adjust them when necessary:
- `noise`: Detection threshold. Use a higher threshold for noisy recordings and a lower threshold for quieter recordings.
- `d`: Minimum silence duration. Reduce it when the narrator uses shorter pauses, or increase it when short gaps produce too many false detections.

### Alignment process

1. Read the approved script and `bacaan.md`.
2. Identify every sentence and its scene.
3. Detect candidate silence intervals from the recording.
4. Use `silence_end` and `silence_start` as candidate boundaries, not guaranteed sentence boundaries.
5. Match candidate boundaries with the sentence sequence and `//` pause markers.
6. Use the recording duration and sentence length as additional consistency checks.
7. Determine the start and end time of each sentence.
8. Group sentence timings into their respective scenes.

Important:

- A silence can occur inside a sentence.
- Two sentences can be spoken without a detectable pause.
- A quiet voice may be mistaken for silence.
- Background noise may prevent silence detection.
- The first sentence may start at 0 if there is no initial silence.
- The last sentence may end before the audio file ends.

Never assume every detected silence represents a sentence boundary.

### Handling uncertain boundaries

If sentence boundaries cannot be matched confidently:

1. Adjust the detection parameters.
2. Run the detection again.
3. Compare the candidate segments with the expected sentence sequence.
4. Check whether the resulting timing is consistent with the total recording duration.

Allow a maximum of 3 detection attempts with different reasonable parameters.

If the alignment is still uncertain:

- Identify the affected sentences.
- Show the candidate timings, if available.
- Explain what makes the boundaries uncertain.
- Ask the user for the missing start times or clarification.

Do not invent precise timings to fill gaps.

## When the recording differs from the script

The recording and `bacaan.md` must be compared through an actual transcription or user-provided confirmation.

Silence detection alone cannot verify spoken words.

If no reliable speech transcription capability is available, ask the user once whether any sentences differ from `bacaan.md`.

Handle differences as follows:

**Same meaning, different wording**
- Show the difference to the user when it is known.
- Update `Narasi` to match what was actually spoken, after confirmation.
- Keep the intended meaning unchanged.
- Ensure subtitles match the actual recording.

**Different meaning or technical claim**
- Explain the difference.
- Let the user choose whether to record again or update the script.
- If the script changes, follow the relevant script approval process.
- Do not silently accept a technically incorrect statement.

**Unclear or unintelligible speech**
- Mark the affected sentence as uncertain.
- Ask the user to clarify or record it again.

Never claim the recording was checked against the script unless actual speech transcription or another reliable comparison was performed.

## Recording without an audio file

If the user has no recording yet, offer text-to-speech first. If they explicitly want to continue with estimated timing:

1. Estimate sentence durations using the number of spoken words.
2. Use a reasonable speaking-rate baseline, approximately 2.5–3.5 words per second for conversational Indonesian narration.
3. Adjust for punctuation, technical terms, numbers, acronyms, and expected pauses.
4. Add approximately 0.5 seconds of pause between sentences when appropriate.
5. Ensure the resulting scene durations are plausible.

These values are estimates, not measured speaking times.

Mark the entire Timing section clearly as **perkiraan**.

Do not present estimated timing as actual recording timing.

## Timing format

Write the following section in `script.md`, below the script:

```markdown
## Timing

**Rekaman:** voice.wav, 41.8 detik

| Scene | Mulai | Selesai | Awal tiap kalimat | Akhir tiap kalimat |
| --- | --- | --- | --- | --- |
| 1 | 0.0 | 11.9 | 0.4, 5.6, 9.2 | 4.8, 8.5, 11.5 |
| 2 | 11.9 | 19.5 | 12.2, 16.0 | 15.2, 19.1 |
```

For estimated timing without a recording:

```markdown
## Timing

**Status:** perkiraan

| Scene | Mulai | Selesai | Awal tiap kalimat | Akhir tiap kalimat |
| --- | --- | --- | --- | --- |
| 1 | 0.0 | 11.9 | 0.0, 5.0, 9.0 | 4.5, 8.5, 11.5 |
```

All times are in seconds from the beginning of the audio file.

### Timing rules

- Scene 1 starts at 0.
- Every subsequent scene starts approximately 0.3 seconds before its first sentence, when there is sufficient silence.
- Scene boundaries should not create gaps in the video.
- A scene ends where the next scene starts.
- The final scene ends exactly at the audio file duration.
- Sentence start and end times must follow the actual spoken audio.
- Do not force sentence timings to match scene boundaries.
- Preserve natural pauses where possible.
- Sentence end times may be useful for subtitle timing and visual transitions.

The `Awal tiap kalimat` and `Akhir tiap kalimat` values must follow the same sentence order as the narration in that scene.

## Final validation

Before proceeding, verify:

1. Every script sentence has a corresponding timing entry.
2. Every sentence start is earlier than its end.
3. All timing values are within the recording duration.
4. Sentence timings are chronological.
5. Scene timings are chronological.
6. Scenes have no gaps or unintended overlaps.
7. The first scene starts at 0.
8. The last scene ends at the exact recording duration.
9. No uncertain boundaries have been silently guessed.
10. Estimated timings are clearly marked as `perkiraan`.

If any check fails, fix it or ask the user for clarification.

Once timing is validated, save the `Timing` section in `script.md`.

Then continue with `visual-concept.md`.

## A new recording

When the user provides a replacement recording:

1. Validate the new audio file.
2. Redo timing for the entire recording.
3. Recheck sentence alignment and scene boundaries.
4. Update the `Timing` section in `script.md`.
5. Identify downstream effects:
   - Scene durations may change.
   - Visual beats may no longer fit.
   - Transitions may need adjustment.
   - Existing animation timing may become invalid.
6. Revisit the visual concept if the new pacing materially changes the visual plan.
7. Update the video code to reflect the new timing.

Never reuse old timestamps for a replacement recording.

Preserve the previous recording unless the user explicitly asks to replace or delete it.
