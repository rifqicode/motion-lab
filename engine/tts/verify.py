# Usage: python -B verify.py <model-dir> <requirements> [--download | --versions-only]
# Checks the locked versions, then synthesizes one sentence. The last stdout line is JSON.
import json
import sys
from importlib.metadata import PackageNotFoundError, version
from pathlib import Path

model_dir, requirements = Path(sys.argv[1]), Path(sys.argv[2])

wrong = []
for line in requirements.read_text().splitlines():
    if not line or line.startswith('#'):
        continue
    name, wanted = line.split('==')
    try:
        found = version(name)
    except PackageNotFoundError:
        found = 'missing'
    if found != wanted:
        wrong.append(f'{name} is {found}, expected {wanted}')
if wrong:
    sys.exit('; '.join(wrong))

if '--versions-only' not in sys.argv:
    from supertonic import TTS

    tts = TTS(model_dir=model_dir, auto_download='--download' in sys.argv)
    wav, duration = tts.synthesize('Halo, ini tes suara.', voice_style=tts.get_voice_style('M1'), lang='na')
    print(json.dumps({'peak': float(abs(wav).max()), 'durationSec': float(duration[0])}))
