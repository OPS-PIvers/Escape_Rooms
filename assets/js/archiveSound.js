import { asset } from "./archiveModel.js";
import { clipPath } from "./archiveVoice.js";
import { quiet } from "./kit/readAloud.js";
// The spoken lines are recorded clips. Everything else is generated here. A filtered bed of rain in the office
// gives way to lapping water and a small engine at the end of the pier.
let context, noise, out, rain, surf, motor, effects;
let zone = 0,
  lastMix = -1,
  nextTick = 0,
  nextHorn = 0,
  paused = false;

function ramp(param, value, seconds = 0.15) {
  param.setTargetAtTime(value, context.currentTime, seconds);
}

function loop(frequency, offset) {
  const ctx = context,
    source = ctx.createBufferSource(),
    eq = ctx.createBiquadFilter(),
    gain = ctx.createGain();
  source.buffer = noise;
  source.loop = true;
  eq.type = "lowpass";
  eq.frequency.value = frequency;
  gain.gain.value = 0;
  source.connect(eq).connect(gain).connect(out);
  source.start(ctx.currentTime, offset);
  return gain;
}
function oscillator(frequency, destination, wave = "sine") {
  const node = context.createOscillator();
  node.type = wave;
  node.frequency.value = frequency;
  node.connect(destination);
  node.start();
  return node;
}
function modulate(target, frequency, depth) {
  const gain = context.createGain();
  gain.gain.value = depth;
  oscillator(frequency, gain);
  gain.connect(target);
}

function ambience() {
  const ctx = context;
  out = ctx.createGain();
  out.gain.value = 0.79;
  out.connect(ctx.destination);
  effects = ctx.createGain();
  effects.connect(out);
  // Early reflection off the panelled wall.
  const delay = ctx.createDelay(),
    echo = ctx.createGain(),
    filter = ctx.createBiquadFilter();
  delay.delayTime.value = 0.053;
  echo.gain.value = 0.135;
  filter.frequency.value = 1800;
  effects.connect(delay).connect(echo).connect(filter).connect(out);
  noise = ctx.createBuffer(1, ctx.sampleRate * 6, ctx.sampleRate);
  const samples = noise.getChannelData(0);
  for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
  // A low, soft bed under the drops. Brighter noise reads as a fan or hiss.
  rain = loop(760, 0.5);
  surf = loop(635, 3.7);
  modulate(rain.gain, 0.092, 0.0034);
  modulate(surf.gain, 0.258, 0.007);
  motor = ctx.createGain();
  motor.gain.value = 0;
  motor.connect(out);
  const shaft = ctx.createGain();
  shaft.gain.value = 0.72;
  shaft.connect(motor);
  modulate(shaft.gain, 5.65, 0.255);
  oscillator(47, shaft, "triangle");
  oscillator(95.2, shaft);
  lastMix = -1;
  nextHorn = ctx.currentTime + 8;
}
function suspend(muted) {
  if (!context || paused === muted) return;
  paused = muted;
  if (muted) context.suspend().catch(() => {});
  else context.resume().catch(() => {});
}
document.addEventListener("visibilitychange", () => suspend(document.hidden));
export function mixScene(s, z, freeze = false) {
  if (!context) return;
  suspend(freeze || document.hidden);
  const t = context.currentTime;
  if (paused || t - lastMix < 0.12) return;
  lastMix = t;
  const outside = Math.min(1, Math.max(0, (z - 8) / 4.5));
  const office = Math.min(1, Math.max(0, (5.3 - z) / 3));
  zone = outside > 0.48 ? 2 : office > 0.4 ? 0 : 1;
  ramp(rain.gain, 0.005 + 0.019 * office);
  // Scattered drops on the window glass make the bed read as rain.
  if (office > 0.05)
    for (let i = 0; i < 3; i++)
      if (Math.random() < 0.55)
        burst(
          Math.random() * 0.12,
          2300 + Math.random() * 3100,
          0.016 + Math.random() * 0.03,
          (0.004 + Math.random() * 0.011) * office,
        );
  ramp(surf.gain, 0.008 + 0.128 * outside);
  ramp(motor.gain, s.called ? 0.043 * outside : 0, 0.55);
  if (s.clockOpen && office > 0.001 && t > nextTick) {
    const scale = office / (1 + Math.hypot(s.player.x - 2.2, z - 1.89));
    burst(0, Math.floor(t * 2) % 2 ? 1635 : 1980, 0.083, 0.052 * scale);
    note(0.002, Math.floor(t * 2) % 2 ? 488 : 538, 0.047, 0.007 * scale, 0.97);
    nextTick = (Math.floor(t * 2) + 1) * 0.5;
  }
  if (t > nextHorn) {
    const strength = 0.015 + outside * 0.021;
    note(0, 121, 1.96, strength, 0.988);
    note(0.027, 181, 1.861, strength * 0.67, 0.986);
    nextHorn = t + 31 + Math.random() * 24;
  }
}

function burst(
  offset,
  frequency,
  length,
  level,
  filter = "bandpass",
  decay = 1,
) {
  const ctx = context,
    now = ctx.currentTime + offset;
  const source = ctx.createBufferSource(),
    g = ctx.createGain(),
    eq = ctx.createBiquadFilter();
  source.buffer = noise;
  eq.type = filter;
  eq.frequency.setValueAtTime(frequency, now);
  eq.frequency.exponentialRampToValueAtTime(frequency * decay, now + length);
  g.gain.setValueAtTime(0.0001, now);
  g.gain.exponentialRampToValueAtTime(level, now + 0.007);
  g.gain.exponentialRampToValueAtTime(0.0001, now + length);
  source.connect(eq).connect(g).connect(effects);
  source.start(now, Math.random() * 2);
  source.stop(now + length);
}
function note(offset, frequency, length, level, ratio = 1) {
  const ctx = context,
    now = ctx.currentTime + offset;
  const src = ctx.createOscillator(),
    g = ctx.createGain();
  src.frequency.setValueAtTime(frequency, now);
  src.frequency.exponentialRampToValueAtTime(frequency * ratio, now + length);
  g.gain.setValueAtTime(level, now);
  g.gain.exponentialRampToValueAtTime(0.0001, now + length);
  src.connect(g).connect(effects);
  src.start(now);
  src.stop(now + length);
}
export function sound(kind, number) {
  if (!context) return;
  if (context.state === "suspended" && !paused)
    context.resume().catch(() => {});
  switch (kind) {
    case "foot":
      if (zone === 1) {
        burst(0, 770, 0.22, 0.099, "lowpass", 0.42);
        break;
      }
      if (zone === 2) {
        burst(0, 540, 0.135, 0.198, "lowpass", 0.45);
        note(0.02, 151, 0.151, 0.079, 0.88);
        note(0.044, 71, 0.28, 0.038, 0.78);
        break;
      }
      burst(0, 340, 0.225, 0.134, "lowpass", 0.5);
      burst(0.045, 870, 0.176, 0.028);
      note(0, 93, 0.144, 0.026, 0.48);
      break;
    case "paper":
      burst(0, 1900, 0.41, 0.057, "bandpass", 0.26);
      burst(0.122, 3380, 0.235, 0.043);
      break;
    case "drawer":
      burst(0, 690, 0.448, 0.15, "bandpass", 0.42);
      burst(0.26, 157, 0.238, 0.71, "lowpass");
      note(0.257, 117, 0.19, 0.051, 0.61);
      break;
    case "door":
    case "unlock":
      burst(0, 1410, 0.239, 0.214);
      burst(0.094, 270, 0.234, 0.382);
      note(0.037, 104, 0.321, 0.084, 0.61);
      if (kind === "door") {
        note(0.18, 164, 0.6, 0.027, 1.59);
        burst(0.2, 564, 0.73, 0.055, "bandpass", 0.63);
        burst(0.79, 194, 0.21, 0.39);
      }
      break;
    case "clock":
      for (let i = 0; i < 5; i++) burst(0.09 * i, 1180 - i * 92, 0.103, 0.173);
      note(0.448, 440, 1.12, 0.063);
      note(0.45, 883, 1.02, 0.027);
      break;
    case "bell":
      for (const [freq, vol] of [
        [474, 0.1],
        [936, 0.047],
        [1350, 0.025],
        [2080, 0.019],
      ])
        note(0, freq, 2.081, vol);
      break;
    case "dial":
      for (let i = 0; i < (Number(number) || 10); i++) {
        burst(0.032 * i, 2200, 0.039, 0.093);
        burst(0.032 * i + 0.012, 637, 0.027, 0.107);
      }
      break;
    case "whistle":
      for (const delay of [0, 0.5]) {
        note(delay, 389, 0.433, 0.093, 0.976);
        note(delay + 0.021, 583, 0.412, 0.044, 0.982);
        burst(delay, 1260, 0.379, 0.031, "bandpass", 0.54);
      }
      break;
    case "cable":
      for (let i = 0; i < 13; i++) {
        burst(i * 0.081, 1940, 0.078, 0.166);
        note(i * 0.081, 643, i % 4 === 2 ? 0.047 : 0.076, 0.046);
      }
      break;
    case "phone":
      for (let i = 0; i < 2; i++) {
        note(0.38 * i, 466, 0.444, 0.053);
        note(0.38 * i, 614, 0.439, 0.043);
      }
      break;
    case "busy":
      for (let i = 0; i < 2; i++) note(0.27 * i, 357, 0.23, 0.056);
      break;
    case "take":
      note(0, 1520, 0.246, 0.041);
      note(0.046, 1921, 0.29, 0.02);
      burst(0.02, 1300, 0.1, 0.082);
      break;
    case "put":
      burst(0, 420, 0.09, 0.2);
      note(0.004, 148, 0.09, 0.07, 0.7);
      break;
    case "end":
      ramp(motor.gain, 0, 0.85);
      ramp(surf.gain, 0.018, 1.53);
      ramp(rain.gain, 0.007, 0.94);
      for (const [i, hz] of [220, 329.63, 440, 493.88, 659.26].entries())
        note(0.236 * i, hz, 2.1, 0.08);
      break;
    default:
      burst(0, 1890, 0.087, 0.125);
      note(0.009, 548, 0.07, 0.037, 0.71);
  }
}
// Spoken lines, one after another. Closing the page they belong to stops them.
// Muted players miss nothing: every line is printed on that page.
let talking = 0,
  voice;
const recordings = new Map();
function recording(id) {
  if (!recordings.has(id))
    recordings.set(
      id,
      fetch(asset(clipPath(id)))
        .then((res) => {
          if (!res.ok) throw new Error("Missing clip " + id);
          return res.arrayBuffer();
        })
        .catch(() => null),
    );
  return recordings.get(id);
}
export function hush() {
  talking++;
  try {
    voice?.stop();
  } catch {}
  voice = null;
}
export async function speak(ids, delay = 0) {
  hush();
  quiet();
  if (!context) return;
  const turn = talking,
    ctx = context;
  const clips = ids.map(recording);
  let at = ctx.currentTime + delay;
  for (const clip of clips) {
    const data = await clip;
    if (!data) continue;
    // decodeAudioData empties the buffer it is given, so hand it a copy.
    const buffer = await ctx.decodeAudioData(data.slice(0)).catch(() => null);
    if (!buffer) continue;
    if (turn !== talking || ctx !== context) return;
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.connect(out);
    source.start(Math.max(at, ctx.currentTime + 0.02));
    voice = source;
    await new Promise((done) => (source.onended = done));
    if (turn !== talking) return;
    at = ctx.currentTime + 0.28;
  }
}
export function startSound() {
  if (context) return true;
  try {
    if (localStorage.getItem("night-shift-muted") === "yes") return false;
  } catch {}
  return toggleSound();
}
export function toggleSound() {
  if (context) {
    context.close().catch(() => {});
    context = null;
    paused = false;
    try {
      localStorage.setItem("night-shift-muted", "yes");
    } catch {}
    return false;
  }
  try {
    context = new AudioContext();
    ambience();
    sound("switch");
    try {
      localStorage.setItem("night-shift-muted", "no");
    } catch {}
    return true;
  } catch {
    context?.close().catch(() => {});
    context = null;
    return false;
  }
}
