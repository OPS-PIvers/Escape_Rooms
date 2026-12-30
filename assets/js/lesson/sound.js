// The sounds of the schoolhouse are made here, in code: a blizzard leans on
// the windows, the radiators knock, the clock ticks over the board, and the
// piano and the hand bell can be played. Only the class's gramophone record
// is a recording (art/last_lesson/voices.py).
import { asset } from "../archiveModel.js";

let context, noise, out, effects, wind, gust, hiss, roar;
let lastMix = -1,
  nextTick = 0,
  nextKnock = 0,
  paused = false;
const KEY = "last-lesson-muted";
// The record: its decoded sound, and the copy that is playing.
const GRAMOPHONE = { x: 0.2, z: -0.92 };
let record = null,
  playing = null;
async function playRecord() {
  const ctx = context;
  try {
    record ??= fetch(asset("assets/lesson/record.mp3")).then((r) => {
      if (!r.ok) throw Error("record");
      return r.arrayBuffer();
    });
    const sound = await ctx.decodeAudioData((await record).slice(0));
    // Closed, muted or started again while it loaded.
    if (ctx !== context) return;
    playing?.source.stop();
    const source = ctx.createBufferSource(),
      gain = ctx.createGain();
    source.buffer = sound;
    gain.gain.value = 0.9;
    source.connect(gain).connect(effects);
    source.start();
    const mine = (playing = { source, gain });
    source.onended = () => playing === mine && (playing = null);
  } catch {
    record = null;
    burst(0, 3000, 1.2, 0.02);
  }
}

function ramp(param, value, seconds = 0.15) {
  param.setTargetAtTime(value, context.currentTime, seconds);
}
function loop(frequency, offset, type = "lowpass", q = 0.7) {
  const source = context.createBufferSource(),
    eq = context.createBiquadFilter(),
    gain = context.createGain();
  source.buffer = noise;
  source.loop = true;
  eq.type = type;
  eq.frequency.value = frequency;
  eq.Q.value = q;
  gain.gain.value = 0;
  source.connect(eq).connect(gain).connect(out);
  source.start(context.currentTime, offset);
  return { gain, eq };
}
function lfo(target, frequency, depth) {
  const osc = context.createOscillator(),
    gain = context.createGain();
  osc.frequency.value = frequency;
  gain.gain.value = depth;
  osc.connect(gain).connect(target);
  osc.start();
}
function ambience() {
  out = context.createGain();
  out.gain.value = 0.8;
  out.connect(context.destination);
  effects = context.createGain();
  effects.connect(out);
  // A small plaster room: one short, dull reflection.
  const delay = context.createDelay(),
    echo = context.createGain(),
    damp = context.createBiquadFilter();
  delay.delayTime.value = 0.067;
  echo.gain.value = 0.16;
  damp.frequency.value = 1500;
  effects.connect(delay).connect(echo).connect(damp).connect(out);
  noise = context.createBuffer(1, context.sampleRate * 6, context.sampleRate);
  const data = noise.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  // Wind outside the glass: a low roar and a whistling band that rises
  // and falls with the gusts.
  wind = loop(330, 0.4);
  gust = loop(720, 2.9, "bandpass", 3.2);
  hiss = loop(5200, 1.3, "highpass");
  // The boiler: a low roar of fire, loud in the boiler room.
  roar = loop(110, 4.1, "lowpass", 1.4);
  lfo(roar.eq.frequency, 0.23, 25);
  lfo(wind.gain.gain, 0.071, 0.006);
  lfo(gust.eq.frequency, 0.13, 260);
  lfo(gust.gain.gain, 0.19, 0.004);
  lastMix = -1;
  nextKnock = context.currentTime + 6;
}
function suspend(muted) {
  if (!context || paused === muted) return;
  paused = muted;
  if (muted) context.suspend().catch(() => {});
  else context.resume().catch(() => {});
}
document.addEventListener("visibilitychange", () => suspend(document.hidden));

// Called every frame. `p` is the player; the clock hangs over the board.
export function mixScene(p, freeze = false, outside = false) {
  if (!context) return;
  suspend(freeze || document.hidden);
  const t = context.currentTime;
  if (paused || t - lastMix < 0.12) return;
  lastMix = t;
  if (outside) {
    ramp(wind.gain.gain, .022, .7);
    ramp(gust.gain.gain, .006, .7);
    ramp(hiss.gain.gain, .0012);
    ramp(roar.gain.gain, 0);
    return;
  }
  // The nook is further from the windows; the loft is right under the roof,
  // the attic more so. Below ground the wind is muffled and the fire roars.
  const nook = p.x < -4.2;
  const below = p.feet < -1;
  const attic = p.feet > 3;
  // The record plays on while you look about, faint through the trapdoor.
  if (playing) {
    const d = Math.hypot(p.x - GRAMOPHONE.x, p.z - GRAMOPHONE.z);
    ramp(playing.gain.gain, below ? 0.95 / (1 + Math.max(0, d - 1.2) * 0.35) : nook || attic ? 0.03 : 0.13, 0.4);
  }
  const roof = attic ? 2.1 : p.feet > 1.5 ? 1.4 : below ? 0.25 : 1;
  ramp(wind.gain.gain, (nook ? 0.011 : 0.017) * roof, 0.6);
  ramp(gust.gain.gain, (nook ? 0.004 : 0.008) * roof, 0.6);
  ramp(hiss.gain.gain, below ? 0.0004 : nook ? 0.0015 : 0.003, 0.6);
  ramp(roar.gain.gain, below ? 0.05 : attic ? 0.002 : 0.006, 0.8);
  // Snow ticking on the glass.
  if (!nook && !below && Math.random() < 0.35)
    burst(Math.random() * 0.1, 3800 + Math.random() * 2400, 0.02, 0.004 + Math.random() * 0.005);
  // The wall clock, loudest near the board.
  if (t > nextTick) {
    const d = Math.hypot(p.x, p.z + 3.4);
    const level = 0.045 / (1 + d * 0.9);
    const odd = Math.floor(t) % 2;
    burst(0, odd ? 2100 : 2500, 0.045, level);
    nextTick = Math.floor(t) + 1;
  }
  // Steam knocking in the radiators.
  if (t > nextKnock) {
    const level = nook ? 0.05 : 0.11;
    for (let i = 0; i < 2 + Math.floor(Math.random() * 3); i++) {
      burst(i * 0.16 + Math.random() * 0.05, 420, 0.11, level, "lowpass", 0.5);
      tone(i * 0.16, 130 + Math.random() * 40, 0.12, level * 0.3, 0.7);
    }
    nextKnock = t + 18 + Math.random() * 30;
  }
}

function burst(offset, frequency, length, level, filter = "bandpass", decay = 1) {
  const now = context.currentTime + offset;
  const source = context.createBufferSource(),
    g = context.createGain(),
    eq = context.createBiquadFilter();
  source.buffer = noise;
  eq.type = filter;
  eq.frequency.setValueAtTime(frequency, now);
  eq.frequency.exponentialRampToValueAtTime(frequency * decay, now + length);
  g.gain.setValueAtTime(0.0001, now);
  g.gain.exponentialRampToValueAtTime(level, now + 0.006);
  g.gain.exponentialRampToValueAtTime(0.0001, now + length);
  source.connect(eq).connect(g).connect(effects);
  source.start(now, Math.random() * 3);
  source.stop(now + length);
}
function tone(offset, frequency, length, level, ratio = 1, wave = "sine") {
  const now = context.currentTime + offset;
  const src = context.createOscillator(),
    g = context.createGain();
  src.type = wave;
  src.frequency.setValueAtTime(frequency, now);
  src.frequency.exponentialRampToValueAtTime(frequency * ratio, now + length);
  g.gain.setValueAtTime(0.0001, now);
  g.gain.exponentialRampToValueAtTime(level, now + 0.004);
  g.gain.exponentialRampToValueAtTime(0.0001, now + length);
  src.connect(g).connect(effects);
  src.start(now);
  src.stop(now + length);
}
// An old upright, a little out of tune: three strings per note, slightly
// apart, with a felt thump at the start.
function pianoNote(midi, offset = 0) {
  const f = 440 * 2 ** ((midi - 69) / 12);
  const length = 2.4 - (midi - 48) * 0.02;
  for (const [mult, level] of [
    [1, 0.09],
    [2, 0.035],
    [3, 0.016],
    [4, 0.008],
  ])
    for (const detune of [-0.0016, 0.0013])
      tone(offset, f * mult * (1 + detune), length / mult ** 0.4, level * 0.6, 0.999);
  burst(offset, 260, 0.06, 0.05, "lowpass");
}
export const NOTES = {
  C4: 60, "C#4": 61, D4: 62, "D#4": 63, E4: 64, F4: 65, "F#4": 66,
  G4: 67, "G#4": 68, A4: 69, "A#4": 70, B4: 71, C5: 72, "C#5": 73, D5: 74, "D#5": 75, E5: 76,
};

export function sound(kind, value) {
  if (!context) return;
  if (context.state === "suspended" && !paused) context.resume().catch(() => {});
  switch (kind) {
    case "project":
      burst(0, 620, .135, .16);
      tone(.105, 975, .067, .075, .7);
      burst(.12, 1200, .078, .09);
      break;
    case "shade":
      burst(0, 560, .53, .11);
      burst(.11, 2900, .61, .024);
      tone(.44, 180, .12, .038, .65);
      break;
    case "bells":
      // Sleigh bells on a trotting horse, far off and then in the yard.
      for (let i = 0; i < 16; i++) {
        const at = i * 0.21 + (i % 2) * 0.03;
        for (const [hz, level] of [[2960, 0.012], [3730, 0.009], [4410, 0.007], [5320, 0.004]])
          tone(at + Math.random() * 0.02, hz * (0.985 + Math.random() * 0.03), 0.16 + Math.random() * 0.1, level * (value || 1) * (i % 2 ? 0.6 : 1));
      }
      break;
    case "truck":
      // A flat-six labouring up the hill in low gear, then idling.
      for (let i = 0; i < 26; i++) tone(i * 0.1, 58 + Math.sin(i * 0.5) * 5 + i * 0.3, 0.14, 0.035 * Math.min(1, i / 9), 0.94, "sawtooth");
      burst(0, 170, 2.6, 0.09, "lowpass", 1.4);
      break;
    case "shovel":
      for (const at of [0, 0.62]) {
        burst(at, 1500, 0.22, 0.11, "bandpass", 1.7);
        burst(at + 0.26, 320, 0.2, 0.12, "lowpass", 0.6);
      }
      break;
    case "snow":
      burst(0, 540, .13, .18, "lowpass", .65);
      burst(.024, 2200 + Math.random() * 550, .095, .042);
      for (let i = 0; i < 4; i++) burst(.04 + i * .034, 4500 + Math.random() * 1800, .038, .027);
      break;
    case "foot":
      // Maple boards; a hollow note on the loft and the platform.
      burst(0, value ? 260 : 360, 0.2, 0.11, "lowpass", 0.5);
      burst(0.03, 900, 0.12, 0.022);
      if (value) tone(0.01, 92, 0.2, 0.05, 0.6);
      break;
    case "crawl":
      burst(0, 520, 0.28, 0.05, "lowpass", 0.5);
      break;
    case "land":
      burst(0, 200, 0.3, 0.3, "lowpass", 0.4);
      tone(0, 70, 0.25, 0.12, 0.6);
      break;
    case "climb":
      burst(0, 300, 0.25, 0.14, "lowpass", 0.5);
      tone(0.05, 140, 0.18, 0.04, 0.7);
      break;
    case "rung":
      burst(0, 480, 0.12, 0.08, "lowpass", 0.6);
      tone(0, 190, 0.14, 0.03, 0.8);
      break;
    case "paper":
      burst(0, 1900, 0.4, 0.055, "bandpass", 0.26);
      burst(0.12, 3400, 0.23, 0.04);
      break;
    case "lid":
      burst(0, 380, 0.3, 0.14, "lowpass", 0.6);
      tone(0.02, 600, 0.3, 0.012, 1.4);
      break;
    case "slam":
      burst(0, 240, 0.25, 0.32, "lowpass", 0.4);
      tone(0, 95, 0.2, 0.1, 0.6);
      break;
    case "drawer":
      burst(0, 700, 0.4, 0.12, "bandpass", 0.45);
      burst(0.26, 160, 0.22, 0.4, "lowpass");
      break;
    case "card":
      burst(0, 2600, 0.08, 0.05);
      break;
    case "chalk":
      for (let i = 0; i < 5; i++) burst(i * 0.06, 3100 + i * 120, 0.05, 0.035);
      break;
    case "bookcase":
      // A click, a grind of castors, then a soft knock against the stop.
      burst(0, 1400, 0.12, 0.2);
      for (let i = 0; i < 12; i++) burst(0.2 + i * 0.1, 210 + i * 8, 0.14, 0.12, "lowpass");
      tone(0.25, 62, 1.2, 0.08, 1.2);
      burst(1.5, 180, 0.3, 0.35, "lowpass", 0.5);
      break;
    case "globe":
      for (let i = 0; i < 6; i++) burst(i * 0.05, 2400, 0.03, 0.07);
      break;
    case "click":
      burst(0, 2600, 0.035, 0.12);
      tone(0, 1300, 0.05, 0.02);
      break;
    case "open":
      burst(0, 1500, 0.1, 0.2);
      tone(0.05, 300, 0.4, 0.05, 1.3);
      burst(0.1, 500, 0.5, 0.06, "bandpass", 0.6);
      break;
    case "locked":
      burst(0, 1200, 0.06, 0.12);
      burst(0.09, 900, 0.06, 0.1);
      break;
    case "board":
      burst(0, 300, 0.25, 0.2, "lowpass", 0.5);
      tone(0.02, 210, 0.3, 0.05, 1.5);
      break;
    case "bell":
      // A brass hand bell: inharmonic partials, long ring.
      for (let r = 0; r < (value || 3); r++)
        for (const [freq, level, length] of [
          [987, 0.07, 2.4],
          [1975, 0.035, 1.6],
          [2620, 0.025, 1.1],
          [3950, 0.012, 0.7],
        ])
          tone(r * 0.32, freq, length, level);
      break;
    case "whistle": {
      // A breath of air, a little scoop onto the pitch, then vibrato.
      const at = context.currentTime, f = 440 * 2 ** ((value - 57) / 12);
      const pipe = context.createOscillator(), amp = context.createGain();
      pipe.frequency.setValueAtTime(f * .955, at);
      pipe.frequency.linearRampToValueAtTime(f, at + .044);
      for (let i = 1; i <= 14; i++)
        pipe.frequency.linearRampToValueAtTime(f * (1 + .004 * Math.sin(i * .83)), at + .044 + i * .025);
      amp.gain.setValueAtTime(0, at);
      amp.gain.linearRampToValueAtTime(.092, at + .036);
      amp.gain.linearRampToValueAtTime(.06, at + .304);
      amp.gain.linearRampToValueAtTime(0, at + .39);
      pipe.connect(amp).connect(effects);
      pipe.start(at);
      pipe.stop(at + .4);
      burst(0, 2200, .16, .022);
      break;
    }
    case "piano":
      pianoNote(value);
      break;
    case "put":
      burst(0, 420, 0.09, 0.2);
      tone(0.004, 148, 0.09, 0.07);
      break;
    case "take":
      tone(0, 1520, 0.25, 0.04);
      tone(0.046, 1920, 0.29, 0.02);
      burst(0.02, 1300, 0.1, 0.08);
      break;
    case "torch":
      burst(0, 2300, 0.03, 0.12);
      tone(0, 900, 0.04, 0.02);
      break;
    case "warm":
      for (let i = 0; i < 6; i++) burst(i * 0.18, 4000, 0.15, 0.012, "highpass");
      break;
    case "chime":
      for (const [i, hz] of [523.25, 659.25, 783.99, 1046.5].entries()) tone(i * 0.14, hz, 1.6, 0.05);
      break;
    case "hour":
      for (let i = 0; i < (value || 1); i++) {
        tone(i * 1.1, 392, 1.9, 0.07);
        tone(i * 1.1, 784.5, 1.2, 0.025);
      }
      break;
    case "trapdoor":
      // A heavy lid heaved up and let fall against the wall.
      for (let i = 0; i < 5; i++) burst(i * 0.09, 260 + i * 30, 0.16, 0.06, "lowpass");
      burst(0.7, 140, 0.4, 0.4, "lowpass", 0.5);
      tone(0.7, 70, 0.4, 0.1, 0.7);
      break;
    case "hatch":
      // A hinge squeal, the hatch thumps open, then the ladder rattles down.
      tone(0, 900, 0.5, 0.02, 1.5, "sawtooth");
      burst(0.5, 220, 0.3, 0.25, "lowpass", 0.5);
      for (let i = 0; i < 9; i++) burst(0.9 + i * 0.12, 600 - i * 25, 0.08, 0.08);
      burst(2.0, 160, 0.3, 0.3, "lowpass", 0.5);
      break;
    case "bricks":
      for (let i = 0; i < 6; i++) burst(i * 0.13, 1800 + Math.random() * 800, 0.12, 0.08, "bandpass", 0.5);
      burst(0.9, 300, 0.2, 0.25, "lowpass");
      burst(1.15, 280, 0.18, 0.2, "lowpass");
      break;
    case "pulley":
      // Sound follows the rope, including a stop at the brake.
      tone(0, 360 + (Math.floor(value) % 3) * 36, .148, .024, 1.28, "triangle");
      burst(.021, 890, .102, .053);
      break;
    case "fire":
      burst(0, 600, 1.4, 0.18, "lowpass", 2.5);
      for (let i = 0; i < 10; i++) burst(0.2 + i * 0.11, 2500 + Math.random() * 2000, 0.03, 0.04);
      break;
    case "gramophone":
      // Winding the spring, then the needle finds the groove.
      for (let i = 0; i < 14; i++) burst(i * 0.075, 1500 + (i % 2) * 500, 0.03, 0.05, "bandpass", 0.6);
      burst(1.15, 900, 0.09, 0.12, "lowpass", 0.6);
      setTimeout(() => context && playRecord(), 1100);
      break;
    case "end":
      ramp(wind.gain.gain, 0.006, 1.5);
      for (const [i, midi] of [60, 64, 67, 72, 76].entries()) pianoNote(midi, i * 0.28);
      break;
    default:
      burst(0, 1900, 0.08, 0.12);
      tone(0.01, 550, 0.07, 0.035, 0.7);
  }
}
export function startSound() {
  if (context) return true;
  try {
    if (localStorage.getItem(KEY) === "yes") return false;
  } catch {}
  return toggleSound();
}
export function toggleSound() {
  if (context) {
    playing = null;
    context.close().catch(() => {});
    context = null;
    paused = false;
    try {
      localStorage.setItem(KEY, "yes");
    } catch {}
    return false;
  }
  try {
    context = new AudioContext();
    ambience();
    try {
      localStorage.setItem(KEY, "no");
    } catch {}
    return true;
  } catch {
    context?.close().catch(() => {});
    context = null;
    return false;
  }
}
