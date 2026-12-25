// Value noise for shaders: snow, brass, paint and tin, by position.
export const GRAINS = `
        float flake(vec3 p) { p = fract(p * .3183099 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
        float grains(vec3 p) {
          vec3 i = floor(p), f = fract(p);
          f = f * f * (3. - 2. * f);
          return mix(mix(mix(flake(i), flake(i + vec3(1, 0, 0)), f.x), mix(flake(i + vec3(0, 1, 0)), flake(i + vec3(1, 1, 0)), f.x), f.y),
                     mix(mix(flake(i + vec3(0, 0, 1)), flake(i + vec3(1, 0, 1)), f.x), mix(flake(i + vec3(0, 1, 1)), flake(i + vec3(1, 1, 1)), f.x), f.y), f.z);
        }
        // Several sizes of it, each turned against the last so no grid shows.
        float cloudy(vec3 p) {
          const mat3 turned = mat3(.36, .48, -.8, -.8, .6, 0., .48, .64, .6);
          float all = 0., part = .5;
          for (int i = 0; i < 5; i++) { all += part * grains(p); p = turned * p * 2.17 + 3.1; part *= .5; }
          return all;
        }`;
