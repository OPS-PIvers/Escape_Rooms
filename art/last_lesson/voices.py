"""Record Grade 7's gramophone record: sixteen children sing a verse of "Auld
Lang Syne" with Miss Avery at the piano, then Ruth leans in and speaks.

    python art/last_lesson/voices.py --models DIR

DIR holds kokoro-v1.0.onnx and voices-v1.0.bin (Kokoro, Apache-2.0, as for
Afterlight). The environment needs kokoro-onnx, pyworld, scipy, soundfile and
ffmpeg. Words and tune are traditional. Each syllable is spoken by Kokoro,
taken apart with the WORLD vocoder, held on its note and shortened to a
child's vocal tract; sixteen slightly different singers make the class. No
real person's voice is used.
"""
import argparse
import subprocess
import tempfile
from pathlib import Path

import numpy as np
import pyworld as world
import soundfile as sf
from kokoro_onnx import Kokoro
from scipy.signal import butter, fftconvolve, sosfilt

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "assets/lesson/record.mp3"
RATE = 24000
FRAME = 5.0  # ms
BEAT = 60 / 98
LEAD = 1.5  # seconds of run-in groove before the pickup

# (syllable in IPA, MIDI note, beats). "Should auld acquaintance be forgot…"
VERSE = [
    ("ʃˈʊd", 60, 1),
    ("ˈoʊld", 65, 1.5), ("ɐk", 65, 0.5), ("wˈeɪn", 65, 1), ("təns", 69, 1),
    ("bˈiː", 67, 1.5), ("fɚ", 65, 0.5), ("ɡˈɑːt", 67, 1), ("ˈænd", 69, 1),
    ("nˈɛv", 65, 1.5), ("vɚ", 65, 0.5), ("bɹˈɔːt", 69, 1), ("tˈuː", 72, 1),
    ("mˈaɪnd", 74, 3), ("ʃˈʊd", 74, 1),
    ("ˈoʊld", 72, 1.5), ("ɐk", 69, 0.5), ("wˈeɪn", 69, 1), ("təns", 65, 1),
    ("bˈiː", 67, 1.5), ("fɚ", 65, 0.5), ("ɡˈɑːt", 67, 1), ("ˈænd", 69, 1),
    ("dˈeɪz", 65, 1.5), ("ˈʌv", 62, 0.5), ("ˈɔːld", 62, 1), ("lˈæŋ", 60, 1),
    ("sˈaɪn", 65, 3.5),
]
# The left hand, a bar at a time: bass note and chord.
HARMONY = [
    (41, (57, 60, 65)), (48, (58, 60, 64)), (41, (57, 60, 65)), (46, (58, 62, 65)),
    (41, (57, 60, 65)), (48, (58, 60, 64)), (46, (58, 62, 65)), (41, (57, 60, 65)),
]
RUTH = "This is Ruth. Walter is the best speller in the county, whatever the judge says."
# Voice, vocal tract (1 = the adult speaker's), level.
CLASS = [
    ("af_heart", 1.14, 1.0), ("af_bella", 1.16, 0.9), ("af_sarah", 1.12, 0.9), ("af_kore", 1.15, 0.9),
    ("bf_lily", 1.13, 0.8), ("af_nova", 1.2, 0.8), ("am_puck", 1.33, 0.8), ("am_liam", 1.31, 0.7),
    ("af_heart", 1.2, 0.8), ("af_bella", 1.1, 0.8), ("af_sarah", 1.18, 0.8), ("af_kore", 1.1, 0.7),
    ("bf_lily", 1.19, 0.7), ("af_nova", 1.14, 0.7), ("am_puck", 1.38, 0.6), ("am_liam", 1.36, 0.6),
]
rng = np.random.default_rng(1947)


def analyse(x):
    x = np.ascontiguousarray(x, np.float64)
    f0, t = world.harvest(x, RATE, f0_floor=70, f0_ceil=700, frame_period=FRAME)
    return f0, world.cheaptrick(x, f0, t, RATE), world.d4c(x, f0, t, RATE)


def stretched_tract(sp, a):
    """Move the formants up by `a`: a shorter throat."""
    n = sp.shape[1]
    at = np.minimum(np.arange(n) / a, n - 1)
    lo = at.astype(int)
    hi = np.minimum(lo + 1, n - 1)
    w = at - lo
    return np.exp((1 - w) * np.log(sp[:, lo]) + w * np.log(sp[:, hi]))


class Syllable:
    """A spoken syllable split into onset, held vowel and ending."""

    def __init__(self, tts, voice, ipa):
        x, rate = tts.create(ipa + ".", voice=voice, speed=0.72, lang="en-us", is_phonemes=True)
        assert rate == RATE
        loud = np.flatnonzero(np.abs(x) > 0.012)
        x = x[max(0, loud[0] - 240) : loud[-1] + 480]
        f0, sp, ap = analyse(x)
        power = np.sqrt(sp.sum(1))
        voiced = f0 > 0
        level = np.where(voiced, power, 0)
        peak = level.max()
        strong = np.flatnonzero(level > 0.42 * peak)
        # The longest strong run is the vowel; its middle is what gets held.
        runs = np.split(strong, np.flatnonzero(np.diff(strong) > 3) + 1)
        run = max(runs, key=len)
        a, b = run[0], run[-1]
        self.on, self.off = a + int((b - a) * 0.22), a + int((b - a) * 0.72)
        self.vowel = a
        gain = 1 / (power[self.on : self.off + 1].mean() + 1e-9)
        self.sp, self.ap, self.voiced = sp * gain**2, ap, voiced

    def frames(self, lead, hold, tail):
        """Frame numbers (fractional) for `lead` frames before the vowel
        starts, `hold` frames of vowel and `tail` frames of ending."""
        first = max(0, self.vowel - lead)
        a = np.arange(first, self.on)
        last = min(len(self.sp) - 1, self.off + tail)
        c = np.arange(self.off, last)
        body = max(4, hold - (self.on - self.vowel) - len(c))
        # Drift slowly there and back through the vowel, never freezing.
        b = self.on + (self.off - self.on) * np.linspace(0, 1, body) ** 0.9
        return np.concatenate([a, b, c]), self.vowel - first


def sing(bank, voice, tract, late, sharp, seed):
    r = np.random.default_rng(seed)
    total = int((LEAD + sum(n[2] for n in VERSE) * BEAT + 1.0) * 1000 / FRAME)
    bins = bank[voice, VERSE[0][0]].sp.shape[1]
    sp = np.full((total, bins), 1e-12)
    ap = np.ones((total, bins))
    voiced = np.zeros(total, bool)
    midi = np.full(total, np.nan)
    at = LEAD
    for i, (ipa, note, beats) in enumerate(VERSE):
        s = bank[voice, ipa]
        start = int((at + late + r.normal(0, 0.016)) * 1000 / FRAME)
        length = beats * BEAT * 1000 / FRAME
        breath = 26 if beats >= 3 or i in (7, 21) else 3
        idx, before = s.frames(22, int(length) - breath, 20)
        lo = np.clip(idx.astype(int), 0, len(s.sp) - 1)
        g = (idx - lo)[:, None]
        hi = np.minimum(lo + 1, len(s.sp) - 1)
        part = np.exp((1 - g) * np.log(s.sp[lo] + 1e-14) + g * np.log(s.sp[hi] + 1e-14))
        n = len(idx)
        env = np.ones(n)
        env[:3] *= np.linspace(0.2, 1, 3)
        env[-8:] *= np.linspace(1, 0.02, 8)
        env *= 1 - 0.18 * np.linspace(0, 1, n) + r.normal(0, 0.05)
        p0 = max(0, start - before)
        p1 = min(total, p0 + n)
        m = p1 - p0
        # Sung consonants are leaned on, and a new syllable cuts the last one
        # off, so the stops really close.
        env[:before] *= 1.45
        part = part[:m] * env[:m, None] ** 2
        cut = np.linspace(0, 1, 5)[1:4, None]
        part[:3] = (1 - cut) * sp[p0 : p0 + 3] + cut * part[:3]
        sp[p0:] = 1e-12
        sp[p0:p1] = part
        ap[p0:p1] = s.ap[lo[:m]]
        voiced[p0:] = False
        voiced[p0:p1] = s.voiced[lo[:m]]
        midi[p0:p1] = note + r.normal(0, 0.09)
        at += beats * BEAT
    # Slide between notes in about 60 ms, scooping a little, never quite steady.
    known = np.flatnonzero(~np.isnan(midi))
    midi = np.interp(np.arange(total), known, midi[known])
    k = np.hanning(15)
    midi = np.convolve(np.pad(midi, 7, "edge"), k / k.sum(), "valid")
    t = np.arange(total) * FRAME / 1000
    drift = np.interp(t, np.arange(0, t[-1] + 1, 0.35), r.normal(0, 0.11, int(t[-1] / 0.35) + 4)[: len(np.arange(0, t[-1] + 1, 0.35))])
    midi += sharp + drift + 0.07 * np.sin(2 * np.pi * (5.1 + r.normal(0, 0.3)) * t + r.uniform(0, 6))
    f0 = np.where(voiced, 440 * 2 ** ((midi - 69) / 12), 0.0)
    ap = np.clip(ap * 1.0 + 0.02, 0, 1)
    return world.synthesize(f0, np.ascontiguousarray(stretched_tract(sp, tract)), np.ascontiguousarray(ap), RATE, FRAME)


def key(midi, seconds, loud, seed):
    """One note of a school upright: three strings a hair apart, stiff wire,
    partials that die faster the higher they are, and the knock of the hammer."""
    r = np.random.default_rng(seed)
    t = np.arange(int((seconds + 0.5) * RATE)) / RATE
    f = 440 * 2 ** ((midi - 69) / 12)
    out = np.zeros_like(t)
    for n in range(1, 15):
        fn = n * f * np.sqrt(1 + 0.0004 * n * n)
        if fn > 7000:
            break
        a = 1 / n**1.25 * abs(np.sin(np.pi * n * 0.121)) * 2.4
        decay = 1.1 + 0.42 * n + f / 500
        for cents in (-2.2, 0.4, 2.9):
            out += a / 3 * np.sin(2 * np.pi * fn * 2 ** (cents / 1200) * t + r.uniform(0, 6)) * np.exp(-t * decay)
    out += 0.25 * r.normal(0, 1, len(t)) * np.exp(-t * 95)
    damp = np.clip((seconds + 0.12 - t) / 0.12, 0, 1)
    return out * np.minimum(1, t / 0.002) * damp * loud


def piano(length):
    out = np.zeros(length)

    def play(at, midi, beats, loud):
        x = key(midi, beats * BEAT, loud, int(at * 1000) + midi)
        i = int((LEAD + at * BEAT + rng.normal(0, 0.006)) * RATE)
        out[i : i + len(x)] += x[: max(0, length - i)]

    at = 0
    for _, note, beats in VERSE:
        play(at, note, beats, 0.5)
        play(at, note - 12 if note > 65 else note + 12, beats, 0.16)
        at += beats
    for bar, (bass, chord) in enumerate(HARMONY):
        b = 1 + bar * 4
        play(b, bass, 2, 0.55)
        play(b + 2, bass + (7 if bass < 46 else -5), 2, 0.42)
        for beat in (1, 3) if bar < 7 else (1,):
            for c in chord:
                play(b + beat, c, 0.8, 0.2)
    return out


def hall(x, seconds, wet, seed):
    r = np.random.default_rng(seed)
    t = np.arange(int(seconds * RATE)) / RATE
    ir = r.normal(0, 1, len(t)) * np.exp(-6.9 * t / seconds)
    ir = sosfilt(butter(2, 3800, fs=RATE, output="sos"), ir)
    ir[: int(0.011 * RATE)] = 0
    y = fftconvolve(x, ir / np.sqrt((ir**2).sum()))
    return np.concatenate([x, np.zeros(len(ir) - 1)]) * (1 - wet) + y * wet


def shellac(x, seconds):
    """The worn 78: horn, narrow band, wow once a turn, hiss, ticks."""
    n = int(seconds * RATE)
    x = np.pad(x, (0, max(0, n - len(x))))[:n]
    t = np.arange(n) / RATE
    turn = 78 / 60
    wow = 0.00085 * np.sin(2 * np.pi * turn * t) + 0.0003 * np.sin(2 * np.pi * 4.3 * t + 1)
    x = np.interp(t + wow, t, x)
    x = sosfilt(butter(3, [240, 4300], "band", fs=RATE, output="sos"), x)
    for f, q, g in ((620, 1.4, 0.5), (1350, 2.2, 0.7), (2600, 2.5, 0.45)):
        x = x + g * sosfilt(butter(1, [f * (1 - 0.5 / q), f * (1 + 0.5 / q)], "band", fs=RATE, output="sos"), x)
    x /= np.abs(x).max()
    x = np.tanh(1.7 * x) / np.tanh(1.7)
    r = np.random.default_rng(78)
    hiss = sosfilt(butter(2, [900, 6000], "band", fs=RATE, output="sos"), r.normal(0, 1, n))
    hiss *= 0.011 * (1 + 0.35 * np.sin(2 * np.pi * turn * t))
    ticks = np.zeros(n)
    for _ in range(int(seconds * 26)):
        i = r.integers(0, n - 200)
        k = r.integers(8, 60)
        ticks[i : i + k] += r.choice((-1, 1)) * np.exp(-np.arange(k) / (k / 5)) * r.pareto(2.6) * 0.045
    # One scratch that comes round with every turn.
    for i in np.arange(0.31, seconds - 0.1, 1 / turn):
        j = int(i * RATE)
        ticks[j : j + 90] += 0.13 * np.exp(-np.arange(90) / 14)
    ticks = sosfilt(butter(2, [500, 6500], "band", fs=RATE, output="sos"), np.clip(ticks, -0.4, 0.4))
    rumble = sosfilt(butter(2, 130, fs=RATE, output="sos"), r.normal(0, 1, n)) * 0.03
    fade = np.clip(t / 0.25, 0, 1) * np.clip((seconds - t) / 0.35, 0, 1)
    return (0.8 * x + hiss + ticks + rumble) * fade


def main():
    args = argparse.ArgumentParser()
    args.add_argument("--models", required=True)
    args.add_argument("--parts", help="also write the dry choir and Ruth here")
    args = args.parse_args()
    tts = Kokoro(f"{args.models}/kokoro-v1.0.onnx", f"{args.models}/voices-v1.0.bin")
    bank = {(v, ipa): Syllable(tts, v, ipa) for v in {c[0] for c in CLASS} for ipa in {n[0] for n in VERSE}}
    choir = None
    for i, (voice, tract, loud) in enumerate(CLASS):
        # One boy at the back is cheerfully flat.
        sharp = -0.42 if i == 14 else rng.normal(0, 0.1)
        y = sing(bank, voice, tract, rng.normal(0.004, 0.022), sharp, 100 + i)
        y = y / np.sqrt((y**2).mean()) * loud
        choir = y if choir is None else choir + y
    choir /= np.abs(choir).max()
    keys = piano(len(choir))
    keys /= np.abs(keys).max()
    song = hall(choir + 0.42 * keys, 0.8, 0.24, 5)

    x, _ = tts.create(RUTH, voice="af_heart", speed=0.98, lang="en-us")
    f0, sp, ap = analyse(x)
    ruth = world.synthesize(f0 * 1.24, np.ascontiguousarray(stretched_tract(sp, 1.13)), ap, RATE, FRAME)
    ruth = hall(ruth / np.abs(ruth).max(), 0.5, 0.1, 6)

    speaks = LEAD + sum(n[2] for n in VERSE) * BEAT + 0.9
    seconds = speaks + len(ruth) / RATE + 1.3
    mix = np.zeros(int(seconds * RATE) + 1)
    mix[: min(len(song), len(mix))] += 0.62 * song[: len(mix)] / np.abs(song).max()
    i = int(speaks * RATE)
    mix[i : i + len(ruth)] += 0.85 * ruth[: len(mix) - i] / np.abs(ruth).max()
    out = shellac(mix, seconds)
    out /= np.abs(out).max() * 1.03
    if args.parts:
        sf.write(f"{args.parts}/choir.wav", choir, RATE)
        sf.write(f"{args.parts}/song.wav", song / np.abs(song).max(), RATE)
        sf.write(f"{args.parts}/ruth.wav", ruth, RATE)
        sf.write(f"{args.parts}/record.wav", out, RATE)
    with tempfile.TemporaryDirectory() as work:
        sf.write(f"{work}/record.wav", out, RATE)
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", f"{work}/record.wav", "-ar", "22050", "-ac", "1", "-b:a", "48k", str(OUT)], check=True)
    print(f"{seconds:.1f} s, Ruth speaks at {speaks:.1f} s, {OUT.stat().st_size / 1024:.0f} KB")


main()
