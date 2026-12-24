// Value noise for shaders: snow, brass, paint and tin, by position.
export const GRAINS = `
        float flake(vec3 p) { p = fract(p * .3183099 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
        float grains(vec3 p) {
          vec3 i = floor(p), f = fract(p);
          f = f * f * (3. - 2. * f);
          return mix(mix(mix(flake(i), flake(i + vec3(1, 0, 0)), f.x), mix(flake(i + vec3(0, 1, 0)), flake(i + vec3(1, 1, 0)), f.x), f.y),
                     mix(mix(flake(i + vec3(0, 0, 1)), flake(i + vec3(1, 0, 1)), f.x), mix(flake(i + vec3(0, 1, 1)), flake(i + vec3(1, 1, 1)), f.x), f.y), f.z);
        }`;
