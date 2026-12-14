// Starter study: the smallest page that shows a baked kit room.
// The room is built in art/starter/stage.py and exported to
// assets/starter/room.bin. Copy this file and the page to begin a new room.
import * as T from "../vendor/three.module.min.js";
import { loadSet } from "./archiveModel.js";

const EYE = 1.475;
// Blender metres, Z up -> Three.js, Y up: (x, y, z) -> (x, z, -y).
const ROOM = { minX: -2.7, maxX: 2.7, minZ: -2.4, maxZ: 2.7 };

const canvas = document.querySelector("#room");
const software = /swiftshader|llvmpipe|software/i.test(
  (() => {
    const gl = document.createElement("canvas").getContext("webgl2");
    const info = gl?.getExtension("WEBGL_debug_renderer_info");
    return info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : "";
  })(),
);
const renderer = new T.WebGLRenderer({ canvas, antialias: !software });
const scene = new T.Scene();
scene.background = new T.Color(0x100d09);
const camera = new T.PerspectiveCamera(70, 1, 0.02, 30);
const anisotropy = Math.min(16, renderer.capabilities.getMaxAnisotropy());
const { uniforms } = await loadSet(scene, software, anisotropy, {
  set: "assets/starter/room.bin",
});
document.body.classList.add("ready");

const player = { x: 0, z: 2.5, yaw: 0, pitch: -0.12 };
const keys = new Set();
let drag = null;
let lit = true;

function resize() {
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.setSize(innerWidth, innerHeight);
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
}
addEventListener("resize", resize);
resize();

addEventListener("keydown", (e) => {
  keys.add(e.code);
  if (e.code === "KeyL") {
    lit = !lit;
    uniforms.lamp.value = lit ? 1 : 0;
  }
});
addEventListener("keyup", (e) => keys.delete(e.code));
canvas.addEventListener("pointerdown", (e) => {
  drag = { x: e.clientX, y: e.clientY };
  canvas.setPointerCapture(e.pointerId);
});
canvas.addEventListener("pointermove", (e) => {
  if (!drag) return;
  player.yaw += (e.clientX - drag.x) * 0.004;
  player.pitch = Math.max(-1.2, Math.min(1.2, player.pitch - (e.clientY - drag.y) * 0.004));
  drag = { x: e.clientX, y: e.clientY };
});
canvas.addEventListener("pointerup", () => (drag = null));

let last = performance.now();
renderer.setAnimationLoop((now) => {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  const ahead = (keys.has("KeyW") || keys.has("ArrowUp")) - (keys.has("KeyS") || keys.has("ArrowDown"));
  const side = (keys.has("KeyD")) - (keys.has("KeyA"));
  player.yaw += ((keys.has("ArrowRight")) - (keys.has("ArrowLeft"))) * dt * 1.6;
  const step = dt * 1.6;
  const sin = Math.sin(player.yaw);
  const cos = Math.cos(player.yaw);
  player.x = Math.max(ROOM.minX, Math.min(ROOM.maxX, player.x + (sin * ahead + cos * side) * step));
  player.z = Math.max(ROOM.minZ, Math.min(ROOM.maxZ, player.z + (-cos * ahead + sin * side) * step));
  camera.position.set(player.x, EYE, player.z);
  camera.rotation.set(player.pitch, -player.yaw, 0, "YXZ");
  uniforms.seconds.value = now / 1000;
  renderer.render(scene, camera);
});
window.starter = { scene, camera, player, uniforms };
