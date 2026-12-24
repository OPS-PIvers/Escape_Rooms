"""Record Afterlight's spoken lines with Kokoro (Apache-2.0) and put them
through a short-wave set or an old tape.

    python art/afterlight/voices.py --models DIR [--only id,id]

DIR holds kokoro-v1.0.onnx and voices-v1.0.bin; the environment needs
kokoro-onnx, soundfile and ffmpeg. The words come from
assets/js/afterlight/voice.js, the same table the game captions use.
"""
import argparse, json, subprocess, tempfile
from pathlib import Path

import numpy as np
import soundfile as sf
from kokoro_onnx import Kokoro

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / 'assets/afterlight/voice'
CAST = {'Nell': ('bf_emma', 1.02), 'Iona': ('bf_isabella', .93), 'Kit': ('bf_alice', .97),
        'Vale': ('bm_george', .9), 'Launch': ('bm_lewis', .96),
        # The rest of the band. Blends keep them from sounding like the cast.
        'Solan': ('bm_daniel', 1.0), 'Harbour office': ('bf_lily', 1.04), 'Dredger': ('bm_fable', .93),
        'Forecast': ('bm_daniel+bm_lewis', .9), 'Keeper': ('bm_fable+bm_lewis', .94), 'Another keeper': ('bm_george+bm_fable', .97)}
# A marine set: narrow band, hard compression, a little clipping and a
# slow fade. The tape keeps more of the room and wavers in pitch.
RADIO = ('highpass=f=330:p=2,lowpass=f=2750:p=2,acompressor=threshold=-26dB:ratio=7:attack=4:release=90:makeup=9,'
         'asoftclip=type=tanh:threshold=.62,equalizer=f=1500:t=q:w=1.1:g=4,tremolo=f=.7:d=.13,loudnorm=I=-19:TP=-2')
# The letter is read close to, in a quiet room.
LETTER = 'highpass=f=70,lowpass=f=9000,acompressor=threshold=-24dB:ratio=2:makeup=2,aecho=.9:.4:29|47:.07|.05,loudnorm=I=-20:TP=-2'
TAPE = ('highpass=f=130,lowpass=f=4700,aecho=.85:.5:23|37:.16|.1,vibrato=f=1.1:d=.035,'
        'acompressor=threshold=-22dB:ratio=3:makeup=4,loudnorm=I=-20:TP=-2')

args = argparse.ArgumentParser()
args.add_argument('--models', required=True)
args.add_argument('--only')
args = args.parse_args()
table = json.loads(subprocess.check_output(
    ['node', '--input-type=module', '-e',
     'import {lines} from "./assets/js/afterlight/voice.js";console.log(JSON.stringify(lines))'], cwd=ROOT))
if args.only:
    table = {k: table[k] for k in args.only.split(',')}
OUT.mkdir(parents=True, exist_ok=True)
tts = Kokoro(f'{args.models}/kokoro-v1.0.onnx', f'{args.models}/voices-v1.0.bin')
total = 0
for name, line in table.items():
    voice, speed = CAST[line['who']]
    text = line['spoken'].replace('’', "'")
    blend = [tts.get_voice_style(v) for v in voice.split('+')]
    audio, rate = tts.create(text, voice=sum(blend) / len(blend), speed=speed * (1.05 if name == 'open' else 1), lang='en-gb')
    loud = np.flatnonzero(np.abs(audio) > .008)
    audio = audio[max(0, loud[0] - rate // 40):loud[-1] + rate // 12]
    # A breath of room noise: the MP3 encoder aborts on digital silence.
    audio = np.nan_to_num(audio) + np.random.default_rng(1).normal(0, 2e-4, len(audio))
    with tempfile.TemporaryDirectory() as work:
        raw, treated = f'{work}/raw.wav', f'{work}/treated.wav'
        sf.write(raw, audio, rate)
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', raw, '-af', dict(radio=RADIO, tape=TAPE, letter=LETTER)[line['how']],
                        '-ar', '22050', '-ac', '1', treated], check=True)
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', treated, '-b:a', '32k', str(OUT / f'{name}.mp3')], check=True)
    total += (OUT / f'{name}.mp3').stat().st_size
    print(f'{name:12} {len(audio) / rate:5.1f} s  {text[:60]}')
print(f'{len(table)} clips, {total / 1024:.0f} KB')
