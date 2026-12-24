import * as T from "../../vendor/three.module.min.js";
import { canvasMap, seeded, mesh, add, standard, printed } from "../kit/craft.js";
import { asset } from "../archiveModel.js";

// Paintings are pinned along their top edge. Their dog-ears stand just
// clear of the wall. Leave the tack when a drawing goes in the notebook.
export function atmosphere(scene, lighting) {
  const sheet = new T.TextureLoader().load(asset("assets/lesson/farewell.webp"));
  sheet.colorSpace = T.SRGBColorSpace;
  sheet.anisotropy = 4;
  const drawings = [];
  const paper = printed(sheet, 0.91, { side: T.DoubleSide, emissiveMap: sheet, emissive: 0x574d46 });
  const pin = standard(0x98522b, 0.44, 0.36);
  // Tight under the pinned edge, and wider and fainter toward the foot, where
  // the paper curls off the wall. `at` runs over the sheet, 1 at its edges.
  const shade = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    vertexShader: "varying vec2 at;void main(){at=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader: `varying vec2 at;
      void main(){
        float down=clamp(.5-at.y/.28,0.,1.), lift=mix(.004,.021,down*down);
        vec2 past=abs(at-vec2(0.,-.4*lift))-vec2(.21,.14);
        float far=length(max(past,0.))+min(max(past.x,past.y),0.);
        float dark=1.-smoothstep(-.6*lift,1.5*lift,far);
        gl_FragColor=vec4(.055,.032,.016,dark*mix(.42,.27,down));
      }`,
  });
  for (let i = 0; i < 4; i++) {
    const group = add(scene, new T.Group(), 3.977, i % 2 ? 1.222 : 2.239, i < 2 ? -1.15 : 1.15);
    group.rotation.order = "YXZ";
    group.rotation.y = -Math.PI / 2;
    group.rotation.z = [0.042, -0.028, -0.044, 0.032][i];
    const page = new T.PlaneGeometry(0.42, 0.28, 16, 12);
    const { uv, position } = page.attributes;
    for (let j = 0; j < uv.count; j++) {
      const u = uv.getX(j),
        v = uv.getY(j);
      const warp = (1 - v) * (0.008 + 0.018 * Math.pow(Math.abs(2 * u - 1), 5) + 0.006 * Math.cos(8 * u + i));
      position.setZ(j, warp + 0.003);
      uv.setXY(j, (i % 2) * 0.5 + 0.004 + u * 0.492, (i < 2 ? 0.5 : 0) + 0.004 + v * 0.492);
    }
    page.computeVertexNormals();
    const sheet = add(group, mesh(page, paper));
    sheet.name = "painting-" + i;
    const shadow = add(group, mesh(new T.PlaneGeometry(0.5, 0.38), shade), 0, 0, 0.001);
    drawings.push({ sheet, shadow });
    const head = add(group, mesh(new T.SphereGeometry(0.009, 10, 8), pin), 0, 0.124, 0.009);
    head.raycast = () => {};
  }

  // The opal pendants have a very soft halo. The centre stays behind the
  // globe and depth testing cuts the glow off behind walls and furniture.
  const glow = canvasMap(
    128,
    128,
    (ctx) => {
      const grad = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
      for (const [at, alpha] of [
        [0, 0.62],
        [0.2, 0.29],
        [0.27, 0.15],
        [0.5, 0.045],
        [1, 0],
      ])
        grad.addColorStop(at, "rgba(255,232,188," + alpha + ")");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 128, 128);
    },
    1,
  );
  function halo(x, y, z, size, opacity) {
    const sprite = new T.Sprite(
      new T.SpriteMaterial({ map: glow, transparent: true, depthWrite: false, blending: T.AdditiveBlending, opacity }),
    );
    sprite.scale.set(size, size, 1);
    return add(scene, sprite, x, y, z);
  }
  for (const x of [-2, 2]) for (const z of [-1.2, 1.6]) halo(x, 2.52, z, 1.42, 0.86);
  const green = halo(0.68, 1.22, -2.67, 0.77, 0.72);

  // Suspended chalk is only visible near the banker's lamp, the high
  // windows and in the flashlight. No full-screen postprocessing pass.
  const seed = seeded(1947),
    a = new Float32Array(1350 * 3);
  for (let i = 0; i < a.length; i += 3) {
    a[i] = seed() * 7.7 - 3.85;
    a[i + 1] = seed() * 2.9 + 0.32;
    a[i + 2] = seed() * 6.9 - 3.45;
  }
  const field = new T.BufferGeometry();
  field.setAttribute("position", new T.BufferAttribute(a, 3));
  const dust = new T.ShaderMaterial({
    uniforms: { seconds: lighting.seconds, lamp: lighting.lamp, torch: lighting.torch, morning: lighting.morning },
    depthWrite: false,
    transparent: true,
    blending: T.AdditiveBlending,
    vertexShader: `
      uniform float seconds,lamp,torch,morning;
      varying float strength;
      void main(){
        float phase=seconds*.34+position.z*4.;
        vec3 p=position+vec3(.063*sin(phase),.068*cos(phase*.55+position.x*3.),.08*sin(phase*.63));
        vec4 eye=modelViewMatrix*vec4(p,1.);
        float d=length(eye.xyz);
        float beam=torch*smoothstep(.94,.99,-eye.z/max(.001,d));
        float pool=lamp*(1.-smoothstep(.25,1.25,length(p-vec3(.68,1.29,-2.67))));
        float sun=smoothstep(1.,4.,p.x)*(.35+.65*morning);
        strength=(beam*.59+pool*.52+sun*.36)*smoothstep(.1,.7,d)*(1.-smoothstep(2.,5.,d))*(.62+.38*sin(phase*2.4));
        gl_PointSize=clamp(3./max(.01,d),1.,4.);
        gl_Position=projectionMatrix*eye;
      }`,
    fragmentShader: `
      varying float strength;
      void main(){
        float alpha=strength*(1.-smoothstep(.08,.5,length(gl_PointCoord-.5)));
        gl_FragColor=vec4(1.,.89,.72,alpha);
      }`,
  });
  scene.add(new T.Points(field, dust));
  return (s) => {
    drawings.forEach(({ sheet, shadow }, i) => {
      sheet.visible = shadow.visible = i !== s.picture;
    });
    green.material.opacity = 0.72 * lighting.lamp.value;
  };
}
