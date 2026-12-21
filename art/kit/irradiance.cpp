// Offline irradiance pass for the walkable room. No native code ships to a
// player. The alpha channel is the independent contribution of the desk lamp.
#include <algorithm>
#include <cmath>
#include <cstdint>
#include <cstring>
#include <embree4/rtcore.h>
#include <omp.h>
#include <vector>

struct Vec {
  float x, y, z;
  Vec operator+(Vec v) const { return {x + v.x, y + v.y, z + v.z}; }
  Vec operator-(Vec v) const { return {x - v.x, y - v.y, z - v.z}; }
  Vec operator*(float k) const { return {x * k, y * k, z * k}; }
  float dot(Vec v) const { return x * v.x + y * v.y + z * v.z; }
  Vec cross(Vec v) const {
    return {y * v.z - z * v.y, z * v.x - x * v.z, x * v.y - y * v.x};
  }
  Vec unit() const {
    return *this * (1 / std::sqrt(std::max(dot(*this), 1.e-14f)));
  }
};
struct Light {
  Vec centre, rgb, axis, u, v;
  float area, desk;
};
struct Probe {
  Vec centre, n;
};
struct Pixel {
  uint8_t r, g, b, a;
};
static bool clear(RTCScene scene, Vec p, Vec d, float distance) {
  RTCRay ray{};
  ray.org_x = p.x;
  ray.org_y = p.y;
  ray.org_z = p.z;
  ray.dir_x = d.x;
  ray.dir_y = d.y;
  ray.dir_z = d.z;
  ray.tnear = .00015f;
  ray.tfar = distance;
  ray.mask = 0xffffffff;
  rtcOccluded1(scene, &ray);
  return ray.tfar > 0;
}
// How open a direction is, from 0 where something touches the point to 1
// where nothing stands within `distance`: near things darken more than far
// ones, so a small room isn't grey all over and shading has no hard rim.
static float open(RTCScene scene, Vec p, Vec d, float distance) {
  RTCRayHit hit{};
  hit.ray.org_x = p.x;
  hit.ray.org_y = p.y;
  hit.ray.org_z = p.z;
  hit.ray.dir_x = d.x;
  hit.ray.dir_y = d.y;
  hit.ray.dir_z = d.z;
  hit.ray.tnear = .00015f;
  hit.ray.tfar = distance;
  hit.ray.mask = 0xffffffff;
  hit.hit.geomID = RTC_INVALID_GEOMETRY_ID;
  rtcIntersect1(scene, &hit);
  if (hit.hit.geomID == RTC_INVALID_GEOMETRY_ID)
    return 1;
  return std::sqrt(hit.ray.tfar / distance);
}
static float fract(float x) { return x - std::floor(x); }
static uint8_t encode(float x) {
  return uint8_t(std::min(255.f, std::sqrt(std::max(0.f, x)) * 78.f + .5f));
}
// Fourth root instead of square root: a room that also has to be dark needs
// finer steps near black, or the light falls in visible patches. The shader
// undoes it (FINE_LIGHT in archiveModel.js).
static uint8_t encodeFine(float x) {
  return uint8_t(std::min(255.f, std::sqrt(std::sqrt(std::max(0.f, x)) * 78.f / 255.f) * 255.f + .5f));
}
// The fill light that stands in for bounce. Night Shift's defaults: warm
// below a line at y = 1.6 m, cool beyond it. A room can pass its own.
struct Sky {
  Vec low, high;
  float split, gain;
  // How far the openness rays look for occluders (m), and how much of the
  // direct light that openness takes away. Night Shift: .29 m and .25.
  float reach = .29f, shade = .25f;
  // Contact darkening: a second, short look (15 cm) for where things meet
  // the floor and walls. 0 (Night Shift) skips it.
  float contact = 0;
  // Share of the fill that comes from the switched lights, so a room can go
  // dark: it moves to the alpha channel with them, which then gets the same
  // openness and contact shading as the direct light.
  float switched = 0;
};
// Samples that something lies flat on (a wall behind its poster). They see
// nothing, and smoothed into their neighbours they put a black halo round
// the thing. The exporter fills them in from the open samples beside them.
static std::vector<uint8_t> covered;
extern "C" const uint8_t *irradiance_covered() { return covered.data(); }
static int bake(const Vec *v, int nv, const uint32_t *tri, int nt,
                const Light *lamps, int nl, const Probe *points, int count,
                Pixel *out, int quality, Sky fill) {
  RTCDevice dev = rtcNewDevice("threads=2");
  if (!dev)
    return 1;
  RTCScene scene = rtcNewScene(dev);
  RTCGeometry mesh = rtcNewGeometry(dev, RTC_GEOMETRY_TYPE_TRIANGLE);
  auto dst = rtcSetNewGeometryBuffer(mesh, RTC_BUFFER_TYPE_VERTEX, 0,
                                     RTC_FORMAT_FLOAT3, 12, nv);
  std::memcpy(dst, v, nv * 12);
  dst = rtcSetNewGeometryBuffer(mesh, RTC_BUFFER_TYPE_INDEX, 0,
                                RTC_FORMAT_UINT3, 12, nt);
  std::memcpy(dst, tri, nt * 12);
  rtcCommitGeometry(mesh);
  rtcAttachGeometry(scene, mesh);
  rtcReleaseGeometry(mesh);
  rtcCommitScene(scene);
  // Use the same low-discrepancy disc at adjacent texels. This keeps edges
  // stable without adding Monte Carlo noise to the dark woodwork.
  int occ = std::max(4, quality * 2);
  std::vector<Vec> hemisphere, disc;
  for (int i = 0; i < occ; i++) {
    float angle = i * 2.399963f;
    float r = std::sqrt((i + .5f) / occ);
    hemisphere.push_back(
        {std::cos(angle) * r, std::sin(angle) * r, std::sqrt(1 - r * r)});
  }
  for (int i = 0; i < quality; i++) {
    float r = std::sqrt((i + .5f) / quality);
    disc.push_back(
        {std::cos(i * 2.399963f) * r, std::sin(i * 2.399963f) * r, 0});
  }
  // A room that goes dark shows every step in a weak light: trace those with
  // more rays, and follow them further down.
  bool fine = fill.switched > 0;
  covered.assign(fine ? count : 0, 0);
  float faint = fine ? .0008f : .004f;
  int some = std::min(fine ? 20 : 4, quality), few = std::min(fine ? 10 : 1, quality);
#pragma omp parallel for schedule(dynamic, 256) num_threads(omp_get_num_procs())
  for (int j = 0; j < count; j++) {
    auto &probe = points[j];
    Vec n = probe.n;
    Vec p = probe.centre + n * .0011f;
    Vec tx = std::abs(n.z) > .95f ? Vec{1, 0, 0}.cross(n).unit()
                                  : Vec{0, 0, 1}.cross(n).unit();
    Vec ty = n.cross(tx);
    float openness = 0;
    for (auto a : hemisphere) {
      Vec dir = tx * a.x + ty * a.y + n * a.z;
      openness += fine ? open(scene, p, dir, fill.reach)
                       : clear(scene, p, dir, fill.reach);
    }
    openness /= occ;
    float near = 1;
    if (fill.contact > 0) {
      near = 0;
      for (auto a : hemisphere) {
        Vec dir = tx * a.x + ty * a.y + n * a.z;
        near += fine ? open(scene, p, dir, .15f) : clear(scene, p, dir, .15f);
      }
      if (fine && near < .3f * occ)
        covered[j] = 1;
      near = 1 - fill.contact + fill.contact * near / occ;
    }
    Vec direct{0, 0, 0};
    float bank = 0;
    for (int l = 0; l < nl; l++) {
      auto &light = lamps[l];
      Vec direction = light.centre - p;
      float d2 = direction.dot(direction);
      float facing = n.dot(direction);
      if (facing <= 0 || d2 < .0001f)
        continue;
      float inv = 1 / std::sqrt(d2);
      float flux = facing * inv / (d2 + .013f);
      if (light.area)
        flux *= std::max(0.f, -light.axis.dot(direction) * inv);
      float power = flux * std::max(light.rgb.x, light.rgb.z);
      if (power < faint)
        continue;
      int rays = power > .14f    ? quality
                 : power > .032f ? some
                                 : few;
      float trans = 0;
      for (int i = 0; i < rays; i++) {
        Vec d = direction;
        if (rays > 1) {
          Vec at = disc[i * quality / rays];
          d = d + light.u * at.x + light.v * at.y;
        }
        trans += clear(scene, p, d, .998f);
      }
      flux *= trans / rays;
      if (light.desk)
        bank += light.rgb.x * flux;
      else
        direct = direct + light.rgb * flux;
    }
    // A low bounce term preserves detail inside the shelves. Close corners
    // receive less skylight than exposed surfaces, including under furniture.
    float ambient = (.035f + .249f * openness) * (.96f + .2f * n.z) * fill.gain;
    Vec sky = fill.low;
    if (p.y > fill.split)
      sky = fill.high;
    if (fine) {
      float bounce = ambient * fill.switched;
      ambient -= bounce;
      bank = (bounce + bank * (1 - fill.shade + fill.shade * openness)) * near;
    }
    Vec c = (sky * ambient + direct * (1 - fill.shade + fill.shade * openness)) * near;
    auto pack = fine ? encodeFine : encode;
    out[j] = {pack(c.x), pack(c.y), pack(c.z), pack(bank)};
  }
  auto err = rtcGetDeviceError(dev);
  rtcReleaseScene(scene);
  rtcReleaseDevice(dev);
  return (int)err;
}

extern "C" int irradiance(const Vec *v, int nv, const uint32_t *tri, int nt,
                          const Light *lamps, int nl, const Probe *points,
                          int count, Pixel *out, int quality) {
  return bake(v, nv, tri, nt, lamps, nl, points, count, out, quality,
              {{1, .765f, .58f}, {.84f, .83f, .89f}, 1.6f, 1});
}
// Same pass with a room's own fill: one colour everywhere, scaled by gain.
extern "C" int irradiance_fill(const Vec *v, int nv, const uint32_t *tri,
                               int nt, const Light *lamps, int nl,
                               const Probe *points, int count, Pixel *out,
                               int quality, float r, float g, float b,
                               float gain) {
  return bake(v, nv, tri, nt, lamps, nl, points, count, out, quality,
              {{r, g, b}, {r, g, b}, 1.6f, gain});
}

// A room's own fill plus its own occlusion: a big, evenly lit room needs
// openness rays that reach under tables and chairs (contact shadows) and
// let that openness shade the direct light too.
extern "C" int irradiance_occluded(const Vec *v, int nv, const uint32_t *tri,
                                   int nt, const Light *lamps, int nl,
                                   const Probe *points, int count, Pixel *out,
                                   int quality, float r, float g, float b,
                                   float gain, float reach, float shade,
                                   float contact) {
  return bake(v, nv, tri, nt, lamps, nl, points, count, out, quality,
              {{r, g, b}, {r, g, b}, 1.6f, gain, reach, shade, contact});
}

// The same again for a room whose lights can all go out.
extern "C" int irradiance_switched(const Vec *v, int nv, const uint32_t *tri,
                                   int nt, const Light *lamps, int nl,
                                   const Probe *points, int count, Pixel *out,
                                   int quality, float r, float g, float b,
                                   float gain, float reach, float shade,
                                   float contact, float switched) {
  return bake(v, nv, tri, nt, lamps, nl, points, count, out, quality,
              {{r, g, b}, {r, g, b}, 1.6f, gain, reach, shade, contact, switched});
}
