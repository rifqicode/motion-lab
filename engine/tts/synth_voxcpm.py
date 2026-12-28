# Runs on Colab through `colab exec`: speaks each item of /content/job.json into /content/<id>.wav.
# Each result is a line that starts with "@@voice ".
import json

import soundfile as sf
import torch
from voxcpm import VoxCPM

with open('/content/job.json', encoding='utf-8') as file:
    job = json.load(file)
# The kernel stays alive between attempts, so the model is loaded once per session.
if 'model' not in globals():
    model = VoxCPM.from_pretrained(job['model'], load_denoiser=False)

for item in job['items']:
    result = {'id': item['id']}
    try:
        torch.manual_seed(job['seed'])
        wav = model.generate(
            text=item['text'],
            prompt_wav_path='/content/ref.wav',
            prompt_text=job['ref_text'],
            reference_wav_path='/content/ref.wav',
            **job['settings'],
        )
        sf.write(f"/content/{item['id']}.wav", wav, model.tts_model.sample_rate, subtype='PCM_16')
    except Exception as error:
        result['error'] = f'{type(error).__name__}: {error}'
    print('@@voice ' + json.dumps(result), flush=True)
