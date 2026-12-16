import { asset } from "../archiveModel.js";
// Close-range marks stay on the moving lids and clock door. Only the
// transparent marks are drawn over the baked oak, preserving its lighting.
import * as T from "../../vendor/three.module.min.js";
import { canvasMap, paperTooth, seeded, printed, standard, add, mesh, contact, softBox } from "../kit/craft.js";
import { deskLabel } from "./case.js";

export function schoolwork(scene, pivots) {
  const dial = canvasMap(
    300,
    300,
    (ctx, w, h) => {
      const ivory = ctx.createRadialGradient(157, 175, 75, 150, 150, 150);
      ivory.addColorStop(0, "#f4e9cd");
      ivory.addColorStop(0.89, "#d8c6a0");
      ivory.addColorStop(1, "#75614a");
      ctx.fillStyle = ivory;
      ctx.fillRect(0, 0, w, h);
      paperTooth(ctx, w, h, 331, 0.21);
      ctx.translate(150, 150);
      ctx.fillStyle = "#241d15";
      ctx.textAlign = "center";
      ctx.font = "bold 11px Georgia";
      ctx.fillText("PINE HOLLOW", 0, -48);
      ctx.font = "9px Georgia";
      ctx.fillText("REGULATOR", 0, 60);
      ctx.font = "bold 32px Georgia";
      for (let i = 0; i < 60; i++) {
        const a = (i * Math.PI) / 30;
        ctx.save();
        ctx.rotate(a);
        ctx.fillRect(-1, -139, i % 5 === 0 ? 4 : 1.4, i % 5 === 0 ? 12 : 6);
        ctx.restore();
        if (i % 5 === 0) ctx.fillText(String(i / 5 || 12), 104 * Math.sin(a), 10 - 104 * Math.cos(a));
      }
      ctx.beginPath();
      ctx.arc(0, 0, 9, 0, 2 * Math.PI);
      ctx.fill();
    },
    2,
  );
  const face = add(scene, mesh(new T.CircleGeometry(0.193, 64), printed(dial)), 0, 3.1, -3.469);
  face.name = "clock";
  pivots.clock.attach(face);
  const spindle = add(scene, mesh(new T.SphereGeometry(0.009, 16, 8), standard(0xd5a753, 0.6, 0.25)), 0, 3.1, -3.455);
  pivots.clock.attach(spindle);

  for (const [k, lid] of pivots.lids.entries()) {
    const marks = canvasMap(
      600,
      320,
      (ctx, w, h) => {
        const r = seeded((k + 123) * 2089);
        // Pen scratches, pencil tests and ink blots differ on every seat.
        for (let i = 0; i < 55; i++) {
          const x = r() * w,
            y = r() * h;
          ctx.lineWidth = 0.3 + r() * 1.6;
          ctx.strokeStyle = i % 2 ? "#260e0866" : "#f9d69a63";
          ctx.beginPath();
          ctx.moveTo(x, y);
          ctx.lineTo(x + 8 + 36 * r(), y + 8 * r() - 4);
          ctx.stroke();
        }
        const x = 430 + r() * 120;
        for (let j = 0; j < 25; j++) {
          ctx.fillStyle = "rgba(23,25,47," + (0.18 + r() * 0.5) + ")";
          ctx.beginPath();
          ctx.arc(x + (r() - 0.5) * 88, r() * 70, r() ** 4 * 5 + 0.3, 0, Math.PI * 2);
          ctx.fill();
        }
        if (k % 3 !== 1) {
          ctx.save();
          ctx.translate(63 + r() * 280, 80 + r() * 150);
          ctx.rotate(r() - 0.5);
          ctx.font = "italic 22px Georgia";
          const doodle = ["M + J", "7 × 8 = 56", "P.H.S.", "1946", "A B C", "June 6", "I O U"][k % 7];
          ctx.fillStyle = "#ffdfaa6b";
          ctx.fillText(doodle, 0, 1);
          ctx.fillStyle = "#2a160eac";
          ctx.fillText(doodle, 0, 0);
          ctx.restore();
        }
        // A small enamel seat number, readable when comparing the register.
        ctx.fillStyle = "#25190f";
        ctx.fillRect(27, 18, 72, 38);
        ctx.fillStyle = "#b38a51";
        ctx.fillRect(28, 19, 70, 35);
        ctx.fillStyle = "#392410";
        ctx.font = "bold 27px Georgia";
        ctx.fillText(deskLabel(k), 45, 46);
        for (const x of [35, 91]) {
          ctx.beginPath();
          ctx.arc(x, 36, 2.7, 0, Math.PI * 2);
          ctx.fill();
        }
      },
      1,
    );
    const top = add(
      lid,
      mesh(new T.PlaneGeometry(0.592, 0.312), printed(marks, 0.76, { transparent: true, depthWrite: false })),
      0,
      0.0068,
      0.16,
    );
    top.rotation.x = -Math.PI / 2;
    top.name = "lid-" + k;
  }

  const sheet = (x, z, y, w, h, turn, name, map) => {
    const stack = add(scene, new T.Group(), x, y, z);
    stack.rotation.y = turn;
    const page = add(stack, mesh(new T.PlaneGeometry(w, h), printed(map)), 0, 0.0007, 0);
    page.rotation.x = -Math.PI / 2;
    page.name = name;
    return stack;
  };
  const roll = canvasMap(300, 220, (ctx, w, h) => {
    ctx.fillStyle = "#244039";
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = "#c7a665";
    ctx.lineWidth = 2;
    ctx.strokeRect(7, 7, 286, 206);
    ctx.strokeRect(12, 12, 276, 196);
    ctx.fillStyle = "#d9b978";
    ctx.textAlign = "center";
    ctx.font = "bold 15px Georgia";
    ctx.fillText("P I N E   H O L L O W", 150, 53);
    ctx.font = "bold 32px Georgia";
    ctx.fillText("REGISTER", 150, 104);
    ctx.fillRect(87, 118, 126, 1);
    ctx.font = "18px Georgia";
    ctx.fillText("Grade VII", 150, 149);
    ctx.font = "bold 16px Georgia";
    ctx.fillText("1946  –  1947", 150, 180);
    paperTooth(ctx, w, h, 49, 0.4);
  });
  sheet(1.1, -2.59, 0.989, 0.301, 0.221, 0.1, "roll-book", roll);
  const note = canvasMap(215, 280, (ctx, w, h) => {
    ctx.fillStyle = "#f7ecd4";
    ctx.fillRect(0, 0, w, h);
    paperTooth(ctx, w, h, 934, 0.26);
    ctx.fillStyle = "#702c22";
    ctx.textAlign = "center";
    ctx.font = "bold 12px Georgia";
    ctx.fillText("PINE HOLLOW SCHOOL", w / 2, 26);
    ctx.fillRect(18, 34, 180, 1);
    ctx.fillStyle = "#392b28";
    ctx.textAlign = "left";
    ctx.font = "italic 12px Georgia";
    [
      "14 February 1957",
      "My dear,",
      "Thank you for staying. Ten years",
      "ago, my class of 1947 hid a time",
      "capsule somewhere in this building.",
      "They were to open it together this",
      "June. At dawn the wreckers come.",
      "",
      "Start at the board. My register",
      "is here on the desk.",
    ].forEach((line, i) => ctx.fillText(line, i ? 17 : 100, 52 + i * 17));
    ctx.font = "italic 23px Georgia";
    ctx.fillText("E. Avery", 99, 248);
  });
  sheet(1.44, -2.565, 0.976, 0.215, 0.28, -0.06, "papers", note);
  // Pairs of wire rims, arms folded on the table, separated from the
  // register so neither their shadow nor their hit area covers the letter.
  const glasses = add(scene, new T.Group(), 1.16, 0.96, -2.315);
  glasses.rotation.y = -0.19;
  contact(glasses, 0.193, 0.093);
  const gold = standard(0xb3884e, 0.58, 0.24);
  const glass = new T.MeshBasicMaterial({ color: 0xb4dbea, transparent: true, opacity: 0.14, depthWrite: false });
  for (const side of [-1, 1]) {
    const rim = add(glasses, mesh(new T.TorusGeometry(0.025, 0.0016, 8, 48), gold), side * 0.033, 0.012, 0);
    rim.rotation.x = -1.27;
    add(rim, mesh(new T.CircleGeometry(0.024, 48), glass));
    const arm = add(glasses, mesh(softBox(0.115, 0.003, 0.003, 0.001), gold), 0, 0.003, side * 0.008);
    arm.rotation.y = 0.2 * side;
  }
  add(glasses, mesh(new T.TorusGeometry(0.008, 0.0016, 8, 22, Math.PI), gold), 0, 0.012, 0);
  glasses.traverse((o) => {
    if (o.isMesh) o.name = "roll-book";
  });
}

// Reuse the full room shader and baked lighting on the sixteen lids. They
// share one extra material, with the school atlas replaced by four scans.
// Map in the original geometry coordinates so the grain follows the hinge.
export async function mapleLids(parts, anisotropy) {
  const maple = await new T.TextureLoader().loadAsync(asset("assets/lesson/maple.webp"));
  maple.colorSpace = T.SRGBColorSpace;
  maple.anisotropy = anisotropy;
  const source = parts["lid-0"].children[0].material;
  const finish = new T.ShaderMaterial({
    uniforms: {...source.uniforms, patterns:{value:maple}},
    vertexShader:source.vertexShader, fragmentShader:source.fragmentShader,
    defines:source.defines, side:source.side
  });
  for(let k=0;k<16;k++) {
    const lid = parts["lid-"+k];
    const centre = new T.Box3().setFromObject(lid).getCenter(new T.Vector3());
    const strip = [3,1,2,0,2,3,0,1,0,2,1,3,1,0,3,2][k];
    const reverse = k % 3 === 0 || k % 5 === 0;
    for(const m of lid.children){
      m.material=finish;
      const {uv, position, pigment}=m.geometry.attributes;
      for(let j=0;j<position.count;j++){
        const u=(position.getX(j)-centre.x)/.6;
        const v=(position.getZ(j)-centre.z)/.32;
        uv.setXY(j, .5+u*(reverse?-.49:.49)+(k%4-1.5)*.144, 1-(strip+.5+v*(k%2?.92:-.92))*.25);
        const shade=[.78,.47,.61,.74][strip];
        pigment.setXYZ(j,.71*shade,.95*shade,1.2*shade);
      }
    }
  }
  return maple;
}
