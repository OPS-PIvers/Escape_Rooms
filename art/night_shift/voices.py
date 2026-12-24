"""Record Night Shift's spoken lines with Kokoro (Apache-2.0).

    python art/night_shift/voices.py --models DIR [--only id,id]

DIR holds kokoro-v1.0.onnx and voices-v1.0.bin; the environment needs
kokoro-onnx, soundfile and ffmpeg (see art/afterlight/voices.py). The words
come from assets/js/archiveVoice.js, the table the documents print from.
"""

import argparse
import json
import subprocess
import tempfile
from pathlib import Path

import numpy as np
import soundfile as sf
from kokoro_onnx import Kokoro

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "assets/archive/voice"
# Speaker: (voice, speed).
CAST = {
    "Ada": ("bf_emma", 0.94),
    "Hale": ("bm_george", 0.86),
    "Exchange": ("bf_isabella", 1.02),
    "Port": ("bm_lewis", 0.98),
    "Pryce": ("bm_george", 0.98),
    "Bellamy": ("bf_lily", 0.97),
    "Doyle": ("bm_lewis", 0.9),
    "Marsh": ("bf_isabella", 1.05),
    "Quill": ("bm_daniel", 1.04),
    "Fenn": ("bf_alice", 0.95),
    "Lumb": ("bm_fable", 1.08),
    "Crane": ("bf_alice", 0.86),
}
# A 1930s carbon microphone, a voice across open water, and a panelled room.
TREATMENTS = {
    "line": "highpass=f=310:p=2,lowpass=f=3100:p=2,"
    "acompressor=threshold=-25dB:ratio=5:attack=5:release=110:makeup=7,"
    "asoftclip=type=tanh:threshold=.74,equalizer=f=1700:t=q:w=1.2:g=4,loudnorm=I=-20:TP=-2",
    "quay": "highpass=f=120,lowpass=f=7600,aecho=.9:.32:61|133:.1|.05,loudnorm=I=-19:TP=-2",
    "room": "highpass=f=85,lowpass=f=8200,aecho=.88:.5:19|31:.2|.12,loudnorm=I=-19:TP=-2",
}


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--models", required=True)
    parser.add_argument("--only")
    args = parser.parse_args()
    dump = 'import {lines} from "./assets/js/archiveVoice.js";console.log(JSON.stringify(lines))'
    table = json.loads(
        subprocess.check_output(["node", "--input-type=module", "-e", dump], cwd=ROOT)
    )
    if args.only:
        table = {k: table[k] for k in args.only.split(",")}
    OUT.mkdir(parents=True, exist_ok=True)
    tts = Kokoro(f"{args.models}/kokoro-v1.0.onnx", f"{args.models}/voices-v1.0.bin")
    total = 0
    for name, line in table.items():
        voice, speed = CAST[line["who"]]
        text = line["spoken"].replace("’", "'")
        parts = []
        for phrase in text.split(" | "):
            audio, rate = tts.create(phrase, voice=voice, speed=speed, lang="en-gb")
            loud = np.flatnonzero(np.abs(audio) > 0.012)
            audio = audio[max(0, loud[0] - rate // 40) : loud[-1] + rate // 25]
            # Kokoro can leave a click or a breath on the end. Fade it out.
            fade = min(len(audio), rate // 16)
            audio[-fade:] *= np.linspace(1, 0, fade) ** 1.5
            parts += [audio, np.zeros(rate * 2 // 5)]
        audio = np.concatenate(parts[:-1])
        # A breath of room noise: the MP3 encoder aborts on digital silence.
        audio = np.nan_to_num(audio) + np.random.default_rng(1).normal(0, 6e-5, len(audio))
        clip = OUT / f"{name}.mp3"
        with tempfile.TemporaryDirectory() as work:
            raw = f"{work}/raw.wav"
            sf.write(raw, audio, rate)
            quality = ["-ar", "22050", "-ac", "1", "-b:a", "32k" if line["how"] == "line" else "48k"]
            subprocess.run(
                ["ffmpeg", "-v", "error", "-y", "-i", raw, "-af", TREATMENTS[line["how"]], *quality, str(clip)],
                check=True,
            )
        total += clip.stat().st_size
        print(f"{name:12} {len(audio) / rate:5.1f} s  {text[:60]}")
    print(f"{len(table)} clips, {total / 1024:.0f} KB")


if __name__ == "__main__":
    main()
