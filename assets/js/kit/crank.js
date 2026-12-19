// Removable square-drive winder. Origin at the socket face, +Z out.
import * as T from "../../vendor/three.module.min.js";
import { add, mesh, lathe, softBox, standard } from "./craft.js";

export function winder(name) {
  const g = new T.Group();
  const alloy = standard(0xd1a258, .52, .32);
  const rubber = standard(0x292329, .08, .56);
  const nickel = standard(0xe5e3d7, .6, .24);
  const axle = (x, y, path, material) => {
    const m = add(g, mesh(lathe(path, 32), material), x, y);
    m.rotation.x = Math.PI / 2;
  };
  add(g, mesh(softBox(.024,.024,.041,.002), nickel), 0,0,.007);
  axle(0, 0, [[0,.018],[.019,.018],[.021,.021],[.021,.034],[.016,.038],[.006,.038],[.006,.042],[0,.042]], alloy);
  add(g, mesh(softBox(.022,.116,.012,.004), alloy), 0,-.054,.027);
  axle(0, -.108, [[0,.015],[.013,.015],[.015,.019],[.015,.034],[.009,.037],[.009,.097],[0,.097]], nickel);
  axle(0, -.108, [[0,.039],[.013,.039],[.016,.043],[.014,.055],[.014,.077],[.017,.088],[.016,.093],[0,.093]], rubber);
  for (let i = 0; i < 6; i++) {
    add(g, mesh(new T.TorusGeometry(.014, .001, 6, 32), rubber), 0,-.108,.056 + i*.004);
  }
  g.children.forEach(m => m.name = name);
  return g;
}
