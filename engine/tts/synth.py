# Usage: python -I -B synth.py <model-dir> <job.json>
# Loads the model once and writes one WAV per item. Each result is a line that starts with "@@voice ".
import json
import os
import sys
from pathlib import Path

from supertonic import TTS

parent = os.getppid()
job = json.loads(Path(sys.argv[2]).read_text(encoding='utf-8'))
tts = TTS(model_dir=sys.argv[1], auto_download=False, intra_op_num_threads=job['threads'])
style = tts.get_voice_style(job['voice'])

for item in job['items']:
    # A killed `voice` must not leave us writing into its folder.
    if os.getppid() != parent:
        sys.exit(1)
    result = {'id': item['id']}
    try:
        wav, _ = tts.synthesize(item['text'], voice_style=style, lang=job['lang'], **job['settings'])
        tts.save_audio(wav, item['out'])
    except Exception as error:
        result['error'] = f'{type(error).__name__}: {error}'
    print('@@voice ' + json.dumps(result), flush=True)
