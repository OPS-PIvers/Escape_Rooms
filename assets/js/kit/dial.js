// A live insert for the moulded case of props.decor.wall_clock.
// Instances share the same dial and refresh only when a minute changes.
import * as T from "../../vendor/three.module.min.js";
import { canvasMap, tau } from "./craft.js";

export function schoolClock() {
  const map = canvasMap(320, 320, () => {}, 2);
  const ctx = map.image.getContext("2d");
  const face = new T.MeshBasicMaterial({ map, toneMapped: false });
  const circle = new T.CircleGeometry(.163, 64);
  let last;
  function mount(parent, name, x, y, z, yaw = 0) {
    const clock = new T.Mesh(circle, face);
    clock.name = name;
    clock.position.set(x, y, z);
    clock.rotation.y = yaw;
    parent.add(clock);
  }
  function update(minutes) {
    const m = Math.floor(minutes);
    if (m === last) return;
    last = m;
    ctx.save();
    ctx.translate(160,160);
    const edge = ctx.createRadialGradient(0,9,107, 0,8,162);
    edge.addColorStop(0, "#f3f0e6");
    edge.addColorStop(.78, "#e7e4db");
    edge.addColorStop(1, "#938f89");
    ctx.fillStyle = edge;
    ctx.fillRect(-160,-160,320,320);
    ctx.fillStyle = "#232529";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = "bold 32px sans-serif";
    for (let i = 1; i <= 60; i++) {
      const a = i*tau/60, hour = !(i%5);
      ctx.save();
      ctx.rotate(a);
      if (hour) ctx.fillRect(-2.7, -145, 5.4, 18);
      else ctx.fillRect(-1, -145, 2, 8);
      ctx.restore();
      if (hour) ctx.fillText(i/5, 106*Math.sin(a), -106*Math.cos(a)+1);
    }
    ctx.font = "bold 10px sans-serif";
    ctx.fillText("QUARTZ", 0, 54);
    function hand(a, length, width) {
      ctx.save();
      ctx.rotate(a);
      ctx.shadowColor = "#2418075c";
      ctx.shadowOffsetY = 3;
      ctx.shadowBlur = 3;
      ctx.beginPath();
      ctx.moveTo(-width,18);
      ctx.lineTo(-width*.58,-length+7);
      ctx.lineTo(0,-length);
      ctx.lineTo(width*.58,-length+7);
      ctx.lineTo(width,18);
      ctx.fill();
      ctx.restore();
    }
    hand(m*tau/720, 87, 7);
    hand(m*tau/60, 132, 5);
    ctx.fillStyle = "#b73720";
    ctx.beginPath();
    ctx.arc(0, 0, 7, 0, tau);
    ctx.fill();
    ctx.restore();
    map.needsUpdate = true;
  }
  return { mount, update };
}
