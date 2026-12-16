// A tabletop transparency viewer. Local +Z points out into the aisle.
import * as T from "../../vendor/three.module.min.js";
import { add, mesh, softBox, standard, printed, canvasMap, contact, nameAll, paperTooth } from "../kit/craft.js";
import { asset } from "../archiveModel.js";

export function slideViewer(scene) {
  const stand = add(scene, new T.Group(), -3.755, 1.3, 2.33);
  stand.rotation.y = Math.PI / 2 - 0.12;
  stand.name = "viewer";
  const enamel = standard(0x34514e, 0.24, 0.32);
  const black = standard(0x201e1b, 0.15, 0.44);
  const brass = standard(0xc48a43, 0.54, 0.26);
  const ivory = standard(0xe0d4b4);
  function block(parent, mat, w, h, d, r, x, y, z) {
    return add(parent, mesh(softBox(w, h, d, r), mat), x, y, z);
  }
  contact(stand, 0.47, 0.34);
  block(stand, black, 0.324, 0.026, 0.216, 0.009, 0, 0.013, 0);
  block(stand, enamel, 0.342, 0.053, 0.234, 0.013, 0, 0.045, 0);
  block(stand, brass, 0.342, 0.004, 0.233, 0.001, 0, 0.041, 0);
  const hood = add(stand, new T.Group(), 0, 0.173, -0.003);
  hood.rotation.x = -0.35;
  block(hood, enamel, 0.302, 0.224, 0.128, 0.018, 0, 0, -0.018);
  block(hood, brass, 0.28, 0.196, 0.018, 0.006, 0, 0, 0.048);
  block(hood, black, 0.272, 0.188, 0.022, 0.008, 0, 0, 0.055);
  const film = new T.TextureLoader().load(asset("assets/lesson/proofs.webp"));
  film.colorSpace = T.SRGBColorSpace;
  film.repeat.set(0.493, 0.493);
  const glass = new T.MeshBasicMaterial({ map: film, color: 0xffedd3 });
  add(hood, mesh(new T.PlaneGeometry(0.236, 0.157), glass), 0, 0, 0.067);
  for (const side of [-1, 1]) {
    const wheel = add(hood, mesh(new T.CylinderGeometry(0.029, 0.029, 0.027, 36), black), side * 0.159, -0.025, 0);
    wheel.rotation.z = Math.PI / 2;
    add(wheel, mesh(new T.CylinderGeometry(0.021, 0.021, 0.03, 36), brass));
    for (const y of [-0.083, 0.083]) {
      const screw = add(hood, mesh(new T.CylinderGeometry(0.003, 0.003, 0.003, 12), brass), side * 0.129, y, 0.067);
      screw.rotation.x = Math.PI / 2;
    }
  }
  const badge = canvasMap(350, 55, (ctx, w, h) => {
    ctx.fillStyle = "#deb16a";
    ctx.fillRect(0, 0, w, h);
    paperTooth(ctx, w, h, 47, 0.23);
    ctx.fillStyle = "#35291f";
    ctx.font = "bold 31px Georgia";
    ctx.textAlign = "center";
    ctx.fillText("P. H.   •   CAMERA CLUB", 175, 39);
  });
  add(stand, mesh(new T.PlaneGeometry(0.209, 0.027), printed(badge)), 0, 0.047, 0.12);
  const pilot = new T.MeshBasicMaterial({ color: 0xff9935 });
  add(stand, mesh(new T.SphereGeometry(0.009, 16, 10), pilot), 0.14, 0.049, 0.116);
  const letter = canvasMap(290, 200, (ctx, w, h) => {
    ctx.fillStyle = "#eadcb9";
    ctx.fillRect(0, 0, w, h);
    paperTooth(ctx, w, h, 179, 0.23);
    ctx.fillStyle = "#61402a";
    ctx.font = "italic 28px Georgia";
    ctx.fillText("They got it wrong.", 22, 150);
    ctx.fillStyle = "#912c1c";
    ctx.font = "bold 18px monospace";
    ctx.fillText("PHOTOGRAPHS  /  1947", 24, 44);
    ctx.fillRect(24, 58, 241, 2);
  });
  const papers = add(scene, new T.Group(), -3.739, 1.301, 3.135);
  papers.rotation.y = 1.33;
  papers.name = "viewer";
  contact(papers, 0.43, 0.3);
  block(papers, ivory, 0.29, 0.007, 0.2, 0.002, 0, 0.004, 0);
  add(papers, mesh(new T.PlaneGeometry(0.29, 0.2), printed(letter)), 0, 0.008, 0).rotation.x = -Math.PI / 2;
  for (let i = 0; i < 4; i++) {
    const mount = add(papers, new T.Group(), 0.067 + 0.031 * i, 0.01 + 0.002 * i, -0.029);
    mount.rotation.y = 0.42 - 0.23 * i;
    block(mount, ivory, 0.053, 0.0018, 0.052, 0.0005, 0, 0, 0);
    add(mount, mesh(new T.PlaneGeometry(0.038, 0.025), black), 0, 0.001, 0).rotation.x = -Math.PI / 2;
  }
  nameAll(stand);
  nameAll(papers);
  return (s) => {
    // The lamp shows the last seated slide, including on a partial reload.
    const id = s.frames.at(-1) ?? 0;
    film.offset.set(0.003 + 0.5 * (id % 2), 0.503 - 0.5 * Math.floor(id / 2));
    pilot.color.set(s.seen.includes("developed") ? 0xb7ff91 : 0xff9935);
  };
}
