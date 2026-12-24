"""Record Ms. Varga reading page 6 aloud at the counter (see README). No runtime TTS.

One clip before the meeting place, one for each place it can be, one after:
main.js plays the three that belong to the case, back to back. Run with the
same Python and models as recordings.py:
    python art/media_center/page_six.py /path/to/models [clip ...]
"""
from pathlib import Path
import subprocess
import sys

from kokoro_onnx import Kokoro
import numpy as np
import onnxruntime as rt
from scipy import signal

OUT = Path(__file__).resolve().parents[2] / "assets" / "media" / "tape"
MODELS = Path(sys.argv[1])
RATE = 24000
# The same voice as her radio calls (radio_calls.py), in the room this time.
VOICE = "af_heart"
DROP = .93
opts = rt.SessionOptions()
opts.intra_op_num_threads = 2
voice = Kokoro.from_session(rt.InferenceSession(str(MODELS / "kokoro-v1.0.int8.onnx"), opts),
                            str(MODELS / "voices-v1.0.bin"))
rng = np.random.default_rng(2026)

# (line, speed, seconds of quiet after it)
READING = {
    "page6-a": [
        ("Kay.", .84, .95),
        ("I turned it down. The program.", .90, .55),
        ("Not for you.", .92, .75),
        ("Okay, a little for you.", .95, .70),
        ("Mostly because three weeks of not being your friend were the worst three weeks I've had.", .91, .95),
        ("I'm sorry I didn't tell you myself.", .84, 1.15),
    ],
    "page6-b": [
        ("If you don't come, I'll understand.", .88, .60),
        ("I'll drink both, and be sad about it.", .92, 1.05),
        ("Your friend, whatever happens.", .84, .70),
        ("Jess.", .78, .60),
    ],
    **{"page6-" + key: [("If you still want to, I'll be at " + place + " on Saturday at two, with two root beers.", .92, .80)]
       for key, place in {"ferry": "the old ferry landing", "mills": "the mill bridge",
                          "depot": "our bench at the depot", "dairy": "the dairy bar"}.items()},
}


def carpeted_room(x):
    """A few soft early reflections and a short tail: a quiet, carpeted room."""
    n = round(.32 * RATE)
    t = np.arange(n) / RATE
    tail = rng.normal(size=n) * np.exp(-t * 21) * .010
    for ms, gain in [(11, .17), (19, .12), (31, .08), (47, .05)]:
        tail[round(ms * RATE / 1000)] += gain
    tail = signal.sosfilt(signal.butter(2, 3600, fs=RATE, output="sos"), tail)
    return x + signal.fftconvolve(x, tail)[: len(x)]


for name, lines in READING.items():
    if len(sys.argv) > 2 and name not in sys.argv[2:]:
        continue
    parts = []
    for line, speed, rest in lines:
        clip = voice.create(line, voice=VOICE, speed=speed)[0]
        clip = np.interp(np.arange(0, len(clip) - 1, DROP), np.arange(len(clip)), clip)
        parts += [.5 * clip / np.max(np.abs(clip)), np.zeros(round(RATE * rest))]
    x = np.concatenate([np.zeros(round(RATE * .08)), *parts])
    x = signal.sosfilt(signal.butter(2, [85, 9500], btype="bandpass", fs=RATE, output="sos"), x)
    x = carpeted_room(x) + rng.normal(scale=.0009, size=len(x))
    x *= .74 / np.max(np.abs(x))
    subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-f", "f32le", "-ar", str(RATE), "-ac", "1",
                    "-i", "-", "-b:a", "48k", str(OUT / f"{name}.mp3")], input=x.astype("<f4").tobytes(), check=True)
    print(name, round(len(x) / RATE, 1), flush=True)
