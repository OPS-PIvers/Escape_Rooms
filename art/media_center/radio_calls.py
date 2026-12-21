"""Record Ms. Varga's radio calls (see README). No runtime TTS.

The words come from assets/js/media/radio.js, so captions and sound match.
Run with the same Python and models as recordings.py:
    python art/media_center/radio_calls.py /path/to/models [call ...]
"""
from pathlib import Path
import json
import subprocess
import sys

from kokoro_onnx import Kokoro
import numpy as np
import onnxruntime as rt
from scipy import signal

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "assets" / "media" / "radio"
OUT.mkdir(exist_ok=True)
MODELS = Path(sys.argv[1])
RATE = 24000
# Kay's voice from the 2006 tape (recordings.py), dropped for twenty more
# years: a listener who plays Side B can work out who has been on the radio.
VOICE = "af_heart"
DROP = .93
opts = rt.SessionOptions()
opts.intra_op_num_threads = 2
voice = Kokoro.from_session(rt.InferenceSession(str(MODELS / "kokoro-v1.0.int8.onnx"), opts),
                            str(MODELS / "voices-v1.0.bin"))
rng = np.random.default_rng(1048)

js = (ROOT / "assets/js/media/radio.js").as_uri()
calls = json.loads(subprocess.run(
    ["node", "--input-type=module", "-e",
     f'import {{ calls }} from "{js}"; console.log(JSON.stringify(calls.map(([k,, t]) => [k, t])))'],
    capture_output=True, text=True, check=True).stdout)


def radio(x):
    """A handheld radio: a narrow band, squashed level, a little grit and hiss."""
    band = signal.butter(4, [330, 3300], btype="bandpass", fs=RATE, output="sos")
    x = signal.sosfilt(band, x)
    level = signal.sosfilt(signal.butter(1, 9, fs=RATE, output="sos"), np.abs(x))
    x = np.tanh(2.4 * x / (.35 * np.max(level) + level))
    return signal.sosfilt(band, x + rng.normal(scale=.035, size=len(x)))


for name, text in calls:
    if len(sys.argv) > 2 and name not in sys.argv[2:]:
        continue
    parts = []
    # An ellipsis is a held breath on an open channel.
    for i, line in enumerate(p.strip() for p in text.replace("’", "'").split("…")):
        if i:
            parts.append(np.zeros(round(RATE * .75)))
        if line:
            clip = voice.create(line, voice=VOICE, speed=1.1)[0]
            parts.append(np.interp(np.arange(0, len(clip) - 1, DROP), np.arange(len(clip)), clip))
    x = radio(np.concatenate([np.zeros(round(RATE * .12)), *parts, np.zeros(round(RATE * .15))]))
    # The squelch tail when she lets go of the button.
    n = round(RATE * .11)
    x = np.concatenate([x, .5 * rng.normal(scale=.35, size=n) * np.exp(-np.arange(n) / n * 2)])
    x *= .8 / np.max(np.abs(x))
    subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-f", "f32le", "-ar", str(RATE), "-ac", "1",
                    "-i", "-", "-ar", "16000", "-b:a", "24k", str(OUT / f"{name}.mp3")], input=x.astype("<f4").tobytes(), check=True)
    print(name, round(len(x) / RATE, 1), flush=True)
