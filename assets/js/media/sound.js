import { asset } from "../archiveModel.js";
import { launch } from "../kit/paperFeed.js";
import { quiet } from "../kit/readAloud.js";

// Environmental sound is synthesized here. The booth plays local masters,
// routed through the same mute, pause and output controls.
// Air handling, the hallway, the copier, the shelving wheels, keypads,
// an old server's fan and the school bell.
let context, noise, out, effects, air, hall, hum, fan, wind, voice;
let lastMix = -1,
  nextTick = 0,
  nextVoice = 0,
  nextGust = 0,
  paused = false;
const KEY = "media-center-muted";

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
  // A big carpeted room with a tiled ceiling: soft, quick reflections.
  const delay = context.createDelay(),
    echo = context.createGain(),
    damp = context.createBiquadFilter();
  delay.delayTime.value = 0.045;
  echo.gain.value = 0.1;
  damp.frequency.value = 2200;
  effects.connect(delay).connect(echo).connect(damp).connect(out);
  noise = context.createBuffer(1, context.sampleRate * 6, context.sampleRate);
  const data = noise.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  // Air from the diffusers, a mains hum from the LED drivers, the hallway.
  air = loop(900, 0.4, "lowpass", 0.5);
  hall = loop(420, 2.2, "bandpass", 1.2);
  wind = loop(380, 3.1, "bandpass", 2.4);
  const osc = context.createOscillator();
  osc.frequency.value = 120;
  hum = context.createGain();
  hum.gain.value = 0;
  osc.connect(hum).connect(out);
  osc.start();
  // The print server's fan, loud only in its aisle.
  fan = loop(1600, 4.1, "bandpass", 4);
  lfo(hall.gain.gain, 0.09, 0.002);
  lastMix = -1;
  nextVoice = context.currentTime + 8;
}
function suspend(muted) {
  if (!context || paused === muted) return;
  paused = muted;
  if (muted) context.suspend().catch(() => {});
  else context.resume().catch(() => {});
}
document.addEventListener("visibilitychange", () => suspend(document.hidden));

// Called every frame with the player (Three.js ground plane: x, z).
export function mixScene(p, freeze = false, serverOn = true, storm = false) {
  if (!context) return;
  suspend(freeze || document.hidden);
  const t = context.currentTime;
  if (paused || t - lastMix < 0.12) return;
  lastMix = t;
  // Plan frame (art/media_center/shared.py): offices west of x = -6.
  const study = p.x < -5.8;
  const studio = study && p.z > 5.39 && p.z < 8.71;
  // In the outage the air handling and the lights' hum stop, and you can
  // hear the wind at the windows.
  ramp(air.gain.gain, storm ? 0.0008 : studio ? 0.001 : study ? 0.006 : 0.011, 0.6);
  const toGlass = Math.min(Math.hypot(p.x - 11.4, p.z + 9), Math.hypot(p.x - 14.3, p.z - 2.7));
  ramp(wind.gain.gain, (storm ? 0.05 : 0.012) / (1 + toGlass * 0.12), 0.8);
  if (t > nextGust) {
    ramp(wind.eq.frequency, 260 + Math.random() * 420, 1.6);
    nextGust = t + 2.5 + Math.random() * 4;
  }
  // The corridor through the main doors in the Half Caf's west wall.
  const toDoors = Math.hypot(p.x + 10.0, p.z - 13.4);
  ramp(hall.gain.gain, studio ? 0 : 0.012 / (1 + toDoors * 0.35), 0.6);
  ramp(hum.gain, storm ? 0 : 0.0018, 0.6);
  // The server sits on the fixed range's bottom shelf, by the north wall.
  const toServer = Math.hypot(p.x + 0.24, p.z + 8.45);
  ramp(fan.gain.gain, serverOn ? 0.03 / (1 + toServer * toServer * 2.2) : 0, 0.4);
  // The wall clock on the half wall ticks softly.
  if (t > nextTick) {
    const d = Math.hypot(p.x - 4.97, p.z + 5.48);
    burst(0, 2600, 0.03, 0.02 / (1 + d * 0.9));
    nextTick = Math.floor(t) + 1;
  }
  // Now and then, voices and a locker door in the hall.
  if (t > nextVoice) {
    const level = 0.03 / (1 + toDoors * 0.25);
    for (let i = 0; i < 3 + Math.floor(Math.random() * 4); i++)
      burst(i * 0.18 + Math.random() * 0.1, 500 + Math.random() * 500, 0.2, level, "bandpass", 1.2);
    if (Math.random() < 0.4) burst(1.2, 900, 0.12, level * 2, "bandpass", 0.5);
    nextVoice = t + 14 + Math.random() * 26;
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

// Ms. Varga on the radio: a recorded line if the clip loads, otherwise the
// static and the caption. One at a time, and never over a tape.
export function hush() {
  voice?.stop();
  voice = null;
}
export async function speak(id) {
  hush();
  quiet();
  if (!context) return;
  const ctx = context;
  sound("radio");
  try {
    const name = "radio/" + id;
    if (!tracks.has(name))
      tracks.set(name, fetch(asset("assets/media/" + name + ".mp3")).then((r) => {
        if (!r.ok) throw new Error("no clip");
        return r.arrayBuffer();
      }).then((data) => ctx.decodeAudioData(data)));
    const clip = await tracks.get(name);
    if (ctx !== context) return;
    voice = ctx.createBufferSource();
    voice.buffer = clip;
    const trim = ctx.createGain();
    trim.gain.value = 0.6;
    voice.connect(trim).connect(out);
    voice.start(ctx.currentTime + 0.2);
  } catch {
    tracks.delete("radio/" + id);
  }
}

let tape, reelId = 0, meter;
const samples = new Float32Array(1024);
export function tapeLevel() {
  if (!meter) return 0;
  meter.getFloatTimeDomainData(samples);
  let sum = 0;
  for (const sample of samples) sum += sample*sample;
  return Math.min(1, Math.sqrt(sum/samples.length)*5);
}
const tracks = new Map();
// Three of the tape's lines were recorded further from the microphone. With
// these the reels play as loud as Ms. Varga on the radio (both measured in
// LUFS), so nobody has to turn the volume up for the ending and back down.
const FAINT = { "page6-dairy": 1.3, "page6-ferry": 1.25, "page6-mills": 1.15 };
export function stopTape() {
  reelId++;
  tape?.stop();
  tape = meter = null;
}

export function audible() {
  return !!context;
}

// Match the splice on the screen. Decode each mono cut once, then join
// samples end to end so scheduling a busy frame can't put gaps in a reel.
export async function audition(sequence, play = () => {}) {
  stopTape();
  quiet();
  play(0);
  const ticket = reelId;
  if (!context) return false;
  const ctx = context;
  if (ctx.state === "suspended" && !paused) ctx.resume().catch(() => {});
  const names = Array.isArray(sequence) ? sequence : [sequence];
  try {
    const decoded = await Promise.all(names.map(name => {
      if (!tracks.has(name)) {
        tracks.set(name, fetch(asset("assets/media/tape/" + name + ".mp3"))
          .then(r => r.arrayBuffer()).then(data => ctx.decodeAudioData(data)));
      }
      return tracks.get(name);
    }));
    if (ticket !== reelId || ctx !== context) return false;
    let clip = decoded[0];
    if (decoded.length > 1) {
      clip = ctx.createBuffer(1,decoded.reduce((length,b) => length+b.length,0),decoded[0].sampleRate);
      let offset = 0;
      decoded.forEach((b, i) => {
        const line = b.getChannelData(0), gain = FAINT[names[i]] ?? 1;
        clip.copyToChannel(gain === 1 ? line : line.map((v) => v * gain),0,offset);
        offset += b.length;
      });
    }
    tape = ctx.createBufferSource();
    tape.buffer = clip;
    const trim = ctx.createGain();
    trim.gain.value = 1.1;
    meter = ctx.createAnalyser();
    meter.fftSize = samples.length;
    tape.connect(meter).connect(trim).connect(out);
    tape.onended = () => {
      if (ticket !== reelId) return;
      tape = meter = null;
      play(0);
    };
    tape.start();
    play(clip.duration);
    return true;
  } catch {
    // The transcript stays usable if a device cannot decode the clip.
    for (const name of names) tracks.delete(name);
    return false;
  }
}
export function sound(kind, value) {
  if (!context) return;
  if (context.state === "suspended" && !paused) context.resume().catch(() => {});
  switch (kind) {
    case "foot":
      // Carpet tiles, or a tick on the hard floors.
      if (value) {
        burst(0, 1800, 0.06, 0.05);
        burst(0, 400, 0.1, 0.05, "lowpass", 0.5);
      } else burst(0, 300, 0.16, 0.06, "lowpass", 0.5);
      break;
    case "paper":
      burst(0, 1900, 0.4, 0.055, "bandpass", 0.26);
      burst(0.12, 3400, 0.23, 0.04);
      break;
    case "cut":
      burst(0, 3800, .17, .13, "bandpass", .42);
      burst(.09, 2100, .16, .09);
      burst(.17, 260, .15, .28, "lowpass");
      tone(.19, 390, .07, .023);
      break;
    case "drawer":
      burst(0, 900, 0.3, 0.1, "bandpass", 0.5);
      burst(0.22, 200, 0.18, 0.3, "lowpass");
      break;
    case "card":
      burst(0, 2600, 0.08, 0.05);
      break;
    case "chalk":
      // A pencil tick on the card.
      for (let i = 0; i < 3; i++) burst(i * 0.05, 3600 + i * 200, 0.04, 0.04);
      break;
    case "click":
      burst(0, 2600, 0.035, 0.12);
      tone(0, 1300, 0.05, 0.02);
      break;
    case "key":
      // A keypad press.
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
    case "print": {
      // The copier wakes: a fan spins up, rollers, then pages slapping out.
      const n = value || 2;
      tone(0, 180, 1.2, 0.03, 1.6, "sawtooth");
      for (let k = 0; k < n; k++) {
        const at = launch(k);
        for (let i = 0; i < 6; i++) burst(at + i * 0.07, 700 + i * 40, 0.08, 0.05, "bandpass", 1.2);
        burst(at + 0.55, 2400, 0.25, 0.06, "bandpass", 0.4);
        burst(at + 0.85, 260, 0.12, 0.18, "lowpass");
      }
      break;
    }
    case "outage":
      // Seven banks drop out, then the building runs down.
      for (let i = 0; i < 7; i++) burst(i * 0.075, 520 - i * 30, 0.09, 0.32, "lowpass", 0.5);
      tone(0.1, 118, 2.4, 0.09, 0.28, "sawtooth");
      burst(0.35, 900, 2.2, 0.05, "lowpass", 0.12);
      break;
    case "relay":
      // And come back one at a time, as the ceiling lights do.
      for (let i = 0; i < 7; i++) {
        burst(0.45 + i * 0.47, 900, 0.07, 0.34, "bandpass", 0.6);
        burst(0.45 + i * 0.47, 190, 0.2, 0.3, "lowpass", 0.6);
      }
      tone(0.4, 52, 3.4, 0.07, 2.2, "sawtooth");
      break;
    case "radio":
      burst(0, 1900, 0.16, 0.09, "bandpass", 1.4);
      tone(0.05, 1240, 0.09, 0.03, 1, "square");
      break;
    case "crank":
      // The handwheel's ratchet, then the range rolling on its rails.
      for (let i = 0; i < 10; i++) burst(i * 0.09, 2300, 0.025, 0.07);
      for (let i = 0; i < 14; i++) burst(0.2 + i * 0.12, 160 + i * 6, 0.16, 0.1, "lowpass");
      tone(0.3, 55, 1.6, 0.06, 1.1);
      burst(1.9, 180, 0.3, 0.35, "lowpass", 0.5);
      break;
    case "server":
      // Hard-drive chatter.
      for (let i = 0; i < 12; i++) burst(i * 0.07 + Math.random() * 0.05, 3200 + Math.random() * 1500, 0.015, 0.05);
      break;
    case "boot":
      // An old operating system's start-up chord, tinny through a cheap speaker.
      for (const [i, hz] of [392, 523.25, 659.25, 783.99].entries()) tone(i * 0.12, hz, 1.2, 0.03, 1, "triangle");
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
    case "bell":
      // The school's electronic bell tone.
      for (let r = 0; r < (value || 1); r++) {
        tone(r * 1.2, 880, 1.0, 0.06, 1, "triangle");
        tone(r * 1.2 + 0.5, 659.25, 1.0, 0.06, 1, "triangle");
      }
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
    stopTape();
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
