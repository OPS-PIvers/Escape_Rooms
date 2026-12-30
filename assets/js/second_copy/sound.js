// Every sound in the museum is made here, in code: the air in a stone
// hall, footsteps on limestone and oak, the dome's long echo, keypads,
// drawers, glass plates and the bus horn outside at the end.
let context, noise, out, effects, air, street, hum;
let lastMix = -1,
  nextClock = 0,
  paused = false;
const KEY = "second-copy-muted";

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
let echo;
function ambience() {
  out = context.createGain();
  out.gain.value = 0.8;
  out.connect(context.destination);
  effects = context.createGain();
  effects.connect(out);
  // A stone hall: a long, dark echo that grows under the dome.
  const delay = context.createDelay(1),
    damp = context.createBiquadFilter();
  echo = context.createGain();
  delay.delayTime.value = 0.11;
  echo.gain.value = 0.25;
  damp.frequency.value = 1500;
  effects.connect(delay).connect(damp).connect(echo).connect(delay);
  echo.connect(out);
  noise = context.createBuffer(1, context.sampleRate * 6, context.sampleRate);
  const data = noise.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  // The air handling, and traffic far off beyond the fire doors.
  air = loop(700, 0.4, "lowpass", 0.5);
  street = loop(240, 2.2, "lowpass", 0.8);
  const osc = context.createOscillator();
  osc.frequency.value = 60;
  hum = context.createGain();
  hum.gain.value = 0;
  osc.connect(hum).connect(out);
  osc.start();
  lastMix = -1;
}
function suspend(muted) {
  if (!context || paused === muted) return;
  paused = muted;
  if (muted) context.suspend().catch(() => {});
  else context.resume().catch(() => {});
}
document.addEventListener("visibilitychange", () => suspend(document.hidden));

// Called every frame with the player (Three's ground plane: x, z; the
// plan's y is -z). See art/second_copy/shared.py for the plan.
export function mixScene(p, freeze = false) {
  if (!context) return;
  suspend(freeze || document.hidden);
  const t = context.currentTime;
  if (paused || t - lastMix < 0.12) return;
  lastMix = t;
  const y = -p.z;
  const storage = y > 37.6;
  const rotunda = !storage && y > 24.4;
  ramp(air.gain.gain, storage ? 0.014 : 0.008, 0.6);
  ramp(street.gain.gain, 0.01 / (1 + Math.max(0, y) * 0.2), 0.6);
  ramp(hum.gain, storage ? 0.004 : 0.0008, 0.6);
  ramp(echo.gain, storage ? 0.08 : rotunda ? 0.38 : 0.26, 0.8);
  // The clock over the fire doors: a slow tick you hear near it.
  if (t > nextClock) {
    const d = Math.hypot(p.x, y);
    burst(0, 2200, 0.03, 0.015 / (1 + d * 0.5));
    nextClock = Math.floor(t) + 1;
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

export function sound(kind, value) {
  if (!context) return;
  if (context.state === "suspended" && !paused) context.resume().catch(() => {});
  switch (kind) {
    case "foot":
      // Limestone (a hard tick), or the oak boards in a gallery.
      if (value === "wood") {
        burst(0, 380, 0.12, 0.06, "lowpass", 0.6);
        burst(0, 1200, 0.04, 0.02);
      } else if (value === "concrete") burst(0, 900, 0.07, 0.05, "bandpass", 0.6);
      else {
        burst(0, 2400, 0.05, 0.05);
        burst(0, 500, 0.08, 0.04, "lowpass", 0.5);
      }
      break;
    case "paper":
      burst(0, 1900, 0.4, 0.055, "bandpass", 0.26);
      burst(0.12, 3400, 0.23, 0.04);
      break;
    case "drawer":
      burst(0, 900, 0.3, 0.1, "bandpass", 0.5);
      burst(0.22, 200, 0.18, 0.3, "lowpass");
      break;
    case "glass":
      // A glass plate set down on the map table.
      tone(0, 2637, 0.5, 0.02, 1, "sine");
      tone(0.004, 3520, 0.3, 0.012, 1, "sine");
      burst(0, 3000, 0.05, 0.05);
      break;
    case "card":
      burst(0, 2600, 0.08, 0.05);
      break;
    case "chalk":
      for (let i = 0; i < 3; i++) burst(i * 0.05, 3600 + i * 200, 0.04, 0.04);
      break;
    case "click":
      burst(0, 2600, 0.035, 0.12);
      tone(0, 1300, 0.05, 0.02);
      break;
    case "key":
      tone(0, 1850, 0.08, 0.035, 1, "square");
      break;
    case "open":
      tone(0, 1568, 0.12, 0.04, 1, "square");
      tone(0.12, 2093, 0.2, 0.04, 1, "square");
      burst(0.15, 1300, 0.08, 0.15);
      break;
    case "locked":
      tone(0, 330, 0.3, 0.05, 1, "square");
      burst(0, 900, 0.06, 0.08);
      break;
    case "door":
      burst(0, 1400, 0.08, 0.15);
      burst(0.1, 300, 0.5, 0.08, "lowpass", 0.6);
      break;
    case "latch":
      burst(0, 1700, 0.06, 0.2);
      burst(0.08, 600, 0.2, 0.12, "lowpass");
      break;
    case "hang":
      // A tag's string over a brass hook.
      burst(0, 4200, 0.05, 0.03);
      tone(0.02, 3136, 0.25, 0.012);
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
    case "chime":
      for (const [i, hz] of [523.25, 659.25, 783.99, 1046.5].entries()) tone(i * 0.14, hz, 1.6, 0.05);
      break;
    case "ring":
      // The guard desk's line ringing.
      for (let r = 0; r < 2; r++) for (let i = 0; i < 8; i++) tone(r * 1.6 + i * 0.05, i % 2 ? 440 : 480, 0.05, 0.03, 1, "square");
      break;
    case "static":
      // Tuning across the dial: hiss, a whistle sliding past, then quiet.
      burst(0, 2600, 0.5, 0.07, "bandpass", 0.5);
      tone(0.08, 2200, 0.3, 0.012, 0.35);
      break;
    case "clunk":
      // A television's channel knob.
      burst(0, 700, 0.07, 0.22, "lowpass");
      burst(0.03, 1900, 0.04, 0.09);
      burst(0.12, 5200, 0.35, 0.02, "highpass");
      break;
    case "alarm":
      // The fire doors' local alarm: two tones, turn about.
      for (let i = 0; i < 8; i++) tone(i * 0.24, i % 2 ? 960 : 1240, 0.22, 0.05, 1, "square");
      break;
    case "horn":
      // The bus outside, two short blasts.
      tone(0, 311, 0.45, 0.05, 1, "sawtooth");
      tone(0.6, 311, 0.6, 0.05, 1, "sawtooth");
      break;
    case "hour":
      tone(0, 1046.5, 0.3, 0.03);
      break;
    case "end":
      ramp(air.gain.gain, 0.004, 1.5);
      for (const [i, hz] of [523.25, 659.25, 783.99, 1046.5, 1318.5].entries()) tone(i * 0.22, hz, 2.2, 0.045, 1, "triangle");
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
