"""Rebuild the optional spoken-word assets (see README). No runtime TTS."""
from pathlib import Path
import subprocess
import sys

from kokoro_onnx import Kokoro
import numpy as np
import onnxruntime as rt
from scipy import signal

OUT = Path(sys.argv[2]) if len(sys.argv) > 2 else Path(__file__).resolve().parents[2] / "assets" / "media" / "tape"
OUT.mkdir(exist_ok=True)
MODELS = Path(sys.argv[1])
opts = rt.SessionOptions()
opts.intra_op_num_threads = 1
opts.inter_op_num_threads = 1
voice = Kokoro.from_session(rt.InferenceSession(str(MODELS / "kokoro-v1.0.int8.onnx"), opts),
                            str(MODELS / "voices-v1.0.bin"))
RATE = 24000
rng = np.random.default_rng(1984)


def say(who, line, speed=1):
    clip, rate = voice.create(line, voice=who, speed=speed)
    assert rate == RATE
    return .52 * clip / max(.01, np.max(np.abs(clip)))


def pause(n):
    return np.zeros(round(RATE * n))


def noise(duration, low, high, level, decay=6):
    t = np.arange(round(duration * RATE)) / RATE
    rough = rng.normal(size=len(t))
    eq = signal.butter(3, [low, high], btype="bandpass", fs=RATE, output="sos")
    return signal.sosfilt(eq, rough) * level * np.exp(-t * decay)


def ping(f, duration=.18, level=.14):
    t = np.arange(round(duration * RATE)) / RATE
    return np.sin(2*np.pi*t*f) * np.sin(np.pi*t/duration)**.42 * level


def horn():
    return np.concatenate([ping(f, d) + ping(f*1.498, d, .09) + ping(f*2, d, .04)
                           for f,d in [(292,.19),(370,.16),(440,.46)]])


def master(name, *parts):
    # Soft clipping, capstan drift, one short reflection and tape hiss.
    x = np.concatenate([noise(.12,260,2900,.26,32),pause(.18), *parts, pause(.29)])
    i = np.arange(len(x))
    x = np.interp(i + 1.7*np.sin(i*11/RATE) + .32*np.sin(i*87/RATE), i, x)
    x += .095*np.roll(x, 955)
    x = np.tanh(1.8*x) + rng.normal(scale=.0035, size=len(x))
    x = signal.sosfilt(signal.butter(3, [110,5700], btype="bandpass", fs=RATE, output="sos"), x)
    x *= .82/np.max(np.abs(x))
    print(name, round(len(x)/RATE, 2), flush=True)
    subprocess.run(["ffmpeg","-loglevel","error","-y","-f","f32le","-ar",str(RATE),"-ac","1",
                    "-i","-","-b:a","64k",str(OUT / (name+".mp3"))], input=x.astype("<f4").tobytes(), check=True)


kay, jess = "af_heart", "af_bella"
slam = noise(.29, 90, 2400, .61, 24)
master("clip0", noise(.43, 35, 600, .84, 13), slam, slam, say(kay, "Sorry, you can't hear that on radio.", 1.07))
master("clip1", noise(.26, 90, 1700, .6, 34), ping(1090,.105),pause(.075),ping(1090,.105),
       pause(.2),say(jess, "We have to give this back by lunch.",1.04))
master("clip2", noise(1,46,225,.71,2), horn(), noise(.49,420,1800,.14,8))
master("master0", say(jess,"You're listening to The Trip Home. I'm Jess."),pause(.12),
       say(kay,"And I'm Kay. She's the one who held the mic out the window.",1.03),
       say(jess,"She's the one who caught it!",1.11),pause(.15),horn())
master("master1", say(kay,"Last stop, the library. I'm Kay."),pause(.49),
       say(kay,"Just Kay today. Jess got into the summer radio program. I recorded the bus on my own."),
       pause(.4),say(kay,"I didn't think I could.",.95), *[noise(.24,360,3800,.23,30) for i in range(6)])
master("tail0", say(jess,"Kay? This is the copy I sent in. They offered me one place.",.97),
       pause(.35),say(jess,"I wrote back that the piece was ours, and asked if we could split it."),
       pause(.32),say(jess,"They said no. I haven't told you yet.",.94))
master("tail1", say(kay,"Jess, that was take nineteen. I wanted you to have it before you went away."),
       pause(.32),say(kay,"I was mad you didn't tell me. I was never mad you got in.",.95),pause(.4),
       say(kay,"Please go.",.9))

# A present-day reply plays through the office handset. The reunion outro
# uses the cleaner studio microphones. Both have in-game transcripts.
def today(name, *parts):
    telephone = name == "waiting"
    x = np.concatenate([pause(.15), *parts, pause(.32)])
    x += (.042 if telephone else .055) * np.roll(x, 670)
    band = [300, 3500] if telephone else [80, 10000]
    x = signal.sosfilt(signal.butter(2, band, btype="bandpass", fs=RATE, output="sos"), x)
    x = np.tanh(1.45*x)
    x *= .78 / np.max(np.abs(x))
    print(name, round(len(x)/RATE, 2), flush=True)
    subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-f", "f32le", "-ar", str(RATE), "-ac", "1",
                    "-i", "-", "-b:a", "80k", str(OUT / (name + ".mp3"))], input=x.astype("<f4").tobytes(), check=True)


today("waiting", ping(850, .16, .12), pause(.35),
      say(jess, "Hi, Kay. It's Jess.", .94), pause(.53),
      say(jess, "I got your note. Saturday still works for me."), pause(.21),
      say(jess, "Same place?", .96), pause(.69),
      say(jess, "You know what? Let's say the place out loud this time."), pause(.3),
      say(jess, "The library. Two o'clock.", .94), pause(.3),
      say(jess, "I'll bring the root beers.", 1.02), pause(.25),
      ping(680, .12, .08))
today("live", noise(.22, 250, 4700, .13, 60), pause(.35),
      say(kay, "Are you ready?", .98), pause(.28),
      say(jess, "I've been ready since two."), pause(.62),
      say(kay, "I'm Kay.", .95), pause(.09), say(jess, "And I'm Jess.", 1.02),
      pause(.2), say(kay, "And this is Side B."), pause(.35),
      say(jess, "Take one!", 1.07), pause(.25), horn())
