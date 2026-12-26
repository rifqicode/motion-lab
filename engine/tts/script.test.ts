import assert from 'node:assert/strict';
import {mkdtempSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {after, test} from 'node:test';
import {recordingFingerprint, sha256, voiceStatus} from './script.ts';

const dir = mkdtempSync(join(tmpdir(), 'motion-lab-script-'));
after(() => rmSync(dir, {recursive: true, force: true}));
const script = (narration: string) => `## Script\n\n### Scene 1\n\n| # | Narasi | Yang terjadi |\n| --- | --- | --- |\n| 1 | ${narration} | x |\n`;

test('an own recording needs no tts.md and goes stale with the narration', () => {
  writeFileSync(join(dir, 'script.md'), script('Halo semuanya'));
  writeFileSync(join(dir, 'voice.wav'), 'audio');
  const data = {version: 1, voice: 'recording', fingerprint: recordingFingerprint(script('Halo semuanya')), audioSha256: sha256('audio'), scenes: []};
  writeFileSync(join(dir, 'voice.json'), JSON.stringify(data));
  assert.equal(voiceStatus(dir).current, true);

  writeFileSync(join(dir, 'script.md'), script('Halo semua'));
  assert.deepEqual(voiceStatus(dir), {current: false, reason: 'script.md changed after the voice was made'});

  // A TTS voice still needs tts.md.
  writeFileSync(join(dir, 'voice.json'), JSON.stringify({...data, voice: 'M1'}));
  assert.match((voiceStatus(dir) as {reason: string}).reason, /tts\.md/);
});
