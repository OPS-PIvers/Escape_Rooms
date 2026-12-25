// Looking back through the school windows. In front that is Room 4 itself, as
// indoors.js has just drawn it. Behind the dark wings, and everywhere on a
// slow computer, it is five stills taken there that slide with the eye behind
// the glass. The panes are old cylinder glass, each a little out of true, so
// what they mirror breaks from one to the next and ripples within it.
import * as T from "../../vendor/three.module.min.js";
import { asset } from "../archiveModel.js";
import { FRAME } from "./outdoors.js";

// Where the sun stands in the picture of the sky, a little lower than the one
// that lights the yard (SUN in outdoors.js).
const PICTURED = new T.Vector3().setFromSphericalCoords(1, Math.PI / 2 - 0.1606, Math.PI + 0.454);

export async function glazing(sky) {
  const room = await new T.TextureLoader().loadAsync(asset("assets/lesson/panes.webp"));
  room.colorSpace = T.SRGBColorSpace;
  const glass = new T.ShaderMaterial({
    uniforms: { sky: { value: sky }, room: { value: room }, live: { value: null }, alive: { value: 0 }, sun: { value: PICTURED }, depths: { value: null }, toSun: { value: new T.Matrix4() }, open: { value: 0 } },
    vertexShader: `
      attribute vec4 weather;
      varying vec3 world; varying vec2 pane; varying vec3 leans; varying vec4 kind;
      void main() {
        pane = uv; leans = normal; kind = weather;
        world = (modelMatrix * vec4(position, 1.)).xyz;
        gl_Position = projectionMatrix * viewMatrix * vec4(world, 1.);
      }`,
    fragmentShader: `
      uniform sampler2D sky, room, live; uniform float alive, open; uniform vec3 sun;
      uniform highp sampler2D depths; uniform mat4 toSun;
      varying vec3 world; varying vec2 pane; varying vec3 leans; varying vec4 kind;
      #include <common>
      #include <packing>
      float noise(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
      float grain(vec2 p) {
        vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
        return mix(mix(noise(i), noise(i + vec2(1., 0.)), f.x), mix(noise(i + vec2(0., 1.)), noise(i + 1.), f.x), f.y);
      }
      // Five square views from one spot: west fills the left half of the
      // picture, then north and south over up and down.
      vec3 seen(vec3 d) {
        vec3 a = abs(d);
        vec4 face; vec2 at;
        if (a.z >= a.x && a.z >= a.y) { face = vec4(0., 0., .5, 1.); at = vec2(-d.x, d.y) / a.z; }
        else if (a.x >= a.y) { face = vec4(d.x < 0. ? .5 : .75, .5, .25, .5); at = vec2(d.x < 0. ? -d.z : d.z, d.y) / a.x; }
        else { face = vec4(d.y > 0. ? .5 : .75, 0., .25, .5); at = vec2(-d.x, d.y > 0. ? -d.z : d.z) / a.y; }
        float texels = 1000. * face.w;
        vec3 turn = fwidth(normalize(d));
        float level = clamp(log2(max(1e-4, length(turn) * texels * .5)), 0., 4.);
        float edge = exp2(level) / texels;
        return textureLod(room, face.xy + face.zw * clamp(at * .5 + .5, edge, 1. - edge), level).rgb;
      }
      // How much of the sun reaches a shade hung just behind the sash.
      float sunned(vec3 at) {
        if (open < .5) return 1.;
        vec3 p = (toSun * vec4(at, 1.)).xyz;
        float lit = 0.;
        for (int i = 0; i < 12; i++) {
          float r = .012 * sqrt((float(i) + .5) / 12.), a = float(i) * 2.39996;
          lit += step(p.z - .0004, unpackRGBAToDepth(texture2D(depths, p.xy + r * vec2(cos(a), sin(a)) / vec2(${(FRAME[1] - FRAME[0]).toFixed(1)}, ${(FRAME[2] - FRAME[3]).toFixed(1)}))));
        }
        return lit / 12.;
      }
      void main() {
        vec3 ray = normalize(world - cameraPosition);
        vec2 seed = vec2(kind.a, kind.b) * 37.;
        vec2 ripple = vec2(grain(pane * vec2(7., 3.) + seed) - .5, grain(pane * vec2(9., 2.5) + seed + 40.) - .5);
        float seedy = grain(pane * vec2(34., 5.) + seed + 80.) - .5;
        vec3 n = normalize(normalize(leans) + vec3(ripple.x * .012 + seedy * .0022, ripple.y * .007 + seedy * .0014, 0.));
        vec3 back = reflect(ray, n);
        vec2 light = vec2(atan(back.z, back.x) * .15915494, asin(clamp(back.y, -1., 1.)) * .31830989) + .5;
        vec3 mirrored = texture2D(sky, light).rgb;
        // The sun in the picture is only as bright as paper. In the glass it
        // blazes, small and gold, even though so little of it comes back.
        float off = acos(clamp(dot(back, sun), -1., 1.));
        mirrored = mix(mirrored, vec3(1., .5, .2), exp(-off * off / .006));
        mirrored += vec3(1., .6, .27) * (46. * exp(-off * off / .00002) + 7. * exp(-off / .009) + .9 * exp(-off / .045));
        // Snow fields under the horizon.
        mirrored = mix(mirrored, vec3(.34, .36, .46), smoothstep(.0, -.03, back.y));
        // The room behind is a box, so its walls slide past one another as
        // you walk. x runs south, z runs in from this wall.
        vec3 from = vec3(world.x * .83, world.y - .36, world.z - 6.) + vec3(ripple * .01, 0.);
        vec3 way = ray * vec3(.83, 1., 1.) + vec3(1e-5);
        vec3 far = (mix(vec3(-3.9, 0., 0.), vec3(3.9, 3.6, 8.6), step(0., way)) - from) / way;
        vec3 inside;
        if (alive > .5 && kind.r > .5) {
          // The further off you stand, the less a flaw in the glass bends.
          float bend = .012 / (3.4 + distance(cameraPosition, world));
          vec3 now = textureLod(live, gl_FragCoord.xy / vec2(textureSize(live, 0)) + ripple * bend, 0.).rgb;
          inside = mix(now / 12.92, pow((now + .055) / 1.055, vec3(2.4)), step(.04045, now));
        } else inside = seen(from + way * min(far.x, min(far.y, far.z)) - vec3(0., 1.35, .85));
        inside *= vec3(.62, .52, .4) * kind.r;
        inside += vec3(.006, .005, .005);
        // A buff roller shade, drawn to its own height behind the sash.
        float drawn = mix(1.05, 3.2, kind.g) - .16 * ray.y / max(.35, abs(ray.z));
        float shade = smoothstep(-.002, .002, world.y - drawn);
        float hem = smoothstep(.034, .03, world.y - drawn);
        float weave = .9 + .2 * grain(vec2(world.x * 6., world.y * 1.3)) - .08 * grain(world.xy * vec2(210., 190.));
        if (shade > 0.) {
          // The room glows through it from behind, the sun lies on its face.
          vec3 blind = mix(vec3(.07, .068, .066), vec3(.36, .225, .1), kind.r) + vec3(.2, .125, .06) * sunned(world + vec3(ray.xy / max(.35, ray.z) * .05, .05));
          inside = mix(inside, blind * weave * (1. - .45 * hem), shade);
        }
        float f = .085 + .9 * pow(1. - abs(dot(ray, n)), 5.);
        vec3 color = mix(inside, mirrored, clamp(f, 0., 1.));
        gl_FragColor = vec4(color, 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  // The yard's shadow map, drawn from the sun just before the glass is.
  glass.sunlight = ({ map, matrix }) => {
    glass.uniforms.depths.value = map?.texture ?? null;
    glass.uniforms.open.value = map ? 1 : 0;
    glass.uniforms.toSun.value.copy(matrix);
  };
  glass.show = (picture) => {
    glass.uniforms.live.value = picture;
    glass.uniforms.alive.value = picture ? 1 : 0;
  };
  return glass;
}
