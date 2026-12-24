// Looking back through the school windows. The interior is a still taken in
// this room: it slides with the eye behind the glass. The panes are old
// cylinder glass, each a little out of true, so what they mirror breaks from
// one to the next and ripples within it.
import * as T from "../../vendor/three.module.min.js";
import { asset } from "../archiveModel.js";

export async function glazing(sky) {
  const room = await new T.TextureLoader().loadAsync(asset("assets/lesson/panes.webp"));
  room.colorSpace = T.SRGBColorSpace;
  return new T.ShaderMaterial({
    uniforms: { sky: { value: sky }, room: { value: room } },
    vertexShader: `
      attribute vec4 weather;
      varying vec3 world; varying vec2 pane; varying vec3 leans; varying vec4 kind;
      void main() {
        pane = uv; leans = normal; kind = weather;
        world = (modelMatrix * vec4(position, 1.)).xyz;
        gl_Position = projectionMatrix * viewMatrix * vec4(world, 1.);
      }`,
    fragmentShader: `
      uniform sampler2D sky, room;
      varying vec3 world; varying vec2 pane; varying vec3 leans; varying vec4 kind;
      #include <common>
      float noise(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
      float grain(vec2 p) {
        vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
        return mix(mix(noise(i), noise(i + vec2(1., 0.)), f.x), mix(noise(i + vec2(0., 1.)), noise(i + 1.), f.x), f.y);
      }
      void main() {
        vec3 ray = normalize(world - cameraPosition);
        vec2 seed = vec2(kind.a, kind.b) * 37.;
        vec2 ripple = vec2(grain(pane * vec2(7., 3.) + seed) - .5, grain(pane * vec2(9., 2.5) + seed + 40.) - .5);
        vec3 n = normalize(normalize(leans) + vec3(ripple.x * .035, ripple.y * .02, 0.));
        vec3 back = reflect(ray, n);
        vec2 light = vec2(atan(back.z, back.x) * .15915494, asin(clamp(back.y, -1., 1.)) * .31830989) + .5;
        vec3 mirrored = texture2D(sky, light).rgb;
        // Snow fields under the horizon.
        mirrored = mix(mirrored, vec3(.34, .36, .46), smoothstep(.0, -.03, back.y));
        // The room behind is a box, so its walls slide past one another as
        // you walk. The still was taken from inside this wall, looking in.
        vec3 from = vec3(world.x * .83, world.y - .44, world.z - 6.) + vec3(ripple * .01, 0.);
        vec3 way = ray * vec3(.83, 1., 1.) + vec3(1e-5);
        vec3 far = (mix(vec3(-3.9, .32, 0.), vec3(3.9, 3.6, 8.6), step(0., way)) - from) / way;
        vec3 hit = from + way * min(far.x, min(far.y, far.z)) - vec3(0., 1.35, .18);
        vec2 at = vec2(-hit.x, hit.y) / max(hit.z, .5) / vec2(2.778, 1.5626) + .5;
        vec3 inside = texture2D(room, clamp(at, .004, .996)).rgb;
        // Past the edge of the still there is only the dim of the near corner.
        vec2 past = max(vec2(0.), abs(at - .5) - .49);
        inside = mix(vec3(.1, .055, .03), inside, exp(-14. * (past.x + past.y))) * vec3(.62, .52, .4) * kind.r;
        inside += vec3(.006, .005, .005);
        // A buff roller shade, drawn to its own height behind the sash.
        float drawn = mix(1.05, 3.2, kind.g) - .16 * ray.y / max(.35, abs(ray.z));
        float shade = smoothstep(-.002, .002, world.y - drawn);
        float hem = smoothstep(.034, .03, world.y - drawn);
        float weave = .9 + .2 * grain(vec2(world.x * 6., world.y * 1.3)) - .08 * grain(world.xy * vec2(210., 190.));
        vec3 blind = mix(vec3(.12, .1, .075), vec3(.42, .27, .12), kind.r) * weave * (1. - .45 * hem);
        inside = mix(inside, blind, shade);
        float f = .085 + .9 * pow(1. - abs(dot(ray, n)), 5.);
        vec3 color = mix(inside, mirrored, clamp(f, 0., 1.));
        gl_FragColor = vec4(color, 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
}
