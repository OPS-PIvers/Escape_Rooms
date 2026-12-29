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
// Whether the first thing a ray meets shows it its back.
static bool inside(RTCScene scene, Vec p, Vec d, float distance) {
  RTCRayHit hit{};
  hit.ray.org_x = p.x, hit.ray.org_y = p.y, hit.ray.org_z = p.z;
  hit.ray.dir_x = d.x, hit.ray.dir_y = d.y, hit.ray.dir_z = d.z;
  hit.ray.tnear = .00015f, hit.ray.tfar = distance, hit.ray.mask = 0xffffffff;
  hit.hit.geomID = RTC_INVALID_GEOMETRY_ID;
  rtcIntersect1(scene, &hit);
  return hit.hit.geomID != RTC_INVALID_GEOMETRY_ID &&
         hit.hit.Ng_x * d.x + hit.hit.Ng_y * d.y + hit.hit.Ng_z * d.z > 0;
}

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
// Two short bounces in place of four, for export.py --draft.
static bool draft = false;
extern "C" void irradiance_draft(int on) { draft = on; }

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

// Only the question which samples are buried under something, for a room that
// bakes with one of the plainer functions above. `shut` is the share of open
// sky below which a sample counts as buried: a low one leaves crevices alone.
extern "C" int irradiance_buried(const Vec *v, int nv, const uint32_t *tri,
                                 int nt, const Probe *points, int count,
                                 float shut) {
  RTCDevice dev = rtcNewDevice("threads=4");
  if (!dev)
    return 1;
  RTCScene scene = rtcNewScene(dev);
  RTCGeometry mesh = rtcNewGeometry(dev, RTC_GEOMETRY_TYPE_TRIANGLE);
  std::memcpy(rtcSetNewGeometryBuffer(mesh, RTC_BUFFER_TYPE_VERTEX, 0, RTC_FORMAT_FLOAT3, 12, nv), v, nv * 12);
  std::memcpy(rtcSetNewGeometryBuffer(mesh, RTC_BUFFER_TYPE_INDEX, 0, RTC_FORMAT_UINT3, 12, nt), tri, nt * 12);
  rtcCommitGeometry(mesh);
  rtcAttachGeometry(scene, mesh);
  rtcReleaseGeometry(mesh);
  rtcCommitScene(scene);
  std::vector<Vec> look;
  for (int i = 0; i < 24; i++) {
    float a = i * 2.399963f, r = std::sqrt((i + .5f) / 24);
    look.push_back({std::cos(a) * r, std::sin(a) * r, std::sqrt(1 - r * r)});
  }
  covered.assign(count, 0);
#pragma omp parallel for schedule(dynamic, 256)
  for (int j = 0; j < count; j++) {
    Vec n = points[j].n, p = points[j].centre + n * .0011f;
    Vec tx = std::abs(n.z) > .95f ? Vec{1, 0, 0}.cross(n).unit() : Vec{0, 0, 1}.cross(n).unit(), ty = n.cross(tx);
    float near = 0;
    int within = 0;
    for (auto a : look) {
      Vec d = tx * a.x + ty * a.y + n * a.z;
      near += open(scene, p, d, .15f);
      within += inside(scene, p, d, .15f);
    }
    covered[j] = near < shut * look.size() || within > .7f * look.size();
  }
  rtcReleaseScene(scene);
  rtcReleaseDevice(dev);
  return 0;
}

// The same again with real bounced light in place of the fill: every sample
// looks round itself and takes in what the surfaces it sees send back, their
// own colour and all, a few times over. Shadows then fill with the light of
// what stands near them, which no constant fill can do.
struct Face {
  float r, g, b;  // how much light the triangle sends back
  int32_t chart;  // 1 if its corners below are atlas texels, else vertices
  float s[3], t[3];
};
struct Chart {
  int32_t start, x, y, w, h;
};
struct Sum {
  float r, g, b, a;
  void add(const Sum &o, float k) {
    r += o.r * k;
    g += o.g * k;
    b += o.b * k;
    a += o.a * k;
  }
};
extern "C" int irradiance_bounced(const Vec *v, int nv, const uint32_t *tri,
                                  int nt, const Light *lamps, int nl,
                                  const Probe *points, int count, Pixel *out,
                                  int quality, const Face *faces,
                                  const Chart *charts, int nc, int width,
                                  int height, float haze, float contact) {
  RTCDevice dev = rtcNewDevice("threads=4");
  if (!dev)
    return 1;
  RTCScene scene = rtcNewScene(dev);
  RTCGeometry mesh = rtcNewGeometry(dev, RTC_GEOMETRY_TYPE_TRIANGLE);
  std::memcpy(rtcSetNewGeometryBuffer(mesh, RTC_BUFFER_TYPE_VERTEX, 0, RTC_FORMAT_FLOAT3, 12, nv), v, nv * 12);
  std::memcpy(rtcSetNewGeometryBuffer(mesh, RTC_BUFFER_TYPE_INDEX, 0, RTC_FORMAT_UINT3, 12, nt), tri, nt * 12);
  rtcCommitGeometry(mesh);
  rtcAttachGeometry(scene, mesh);
  rtcReleaseGeometry(mesh);
  rtcCommitScene(scene);
  auto spots = [](int n) {
    std::vector<Vec> out;
    for (int i = 0; i < n; i++) {
      float r = std::sqrt((i + .5f) / n);
      out.push_back({std::cos(i * 2.399963f) * r, std::sin(i * 2.399963f) * r, 0});
    }
    return out;
  };
  // A window metres across is looked at in four times as many places: from
  // the usual number, a chair arm throws a row of separate shadow edges.
  auto disc = spots(quality), window = spots(quality * 4);
  auto hemisphere = [](int n) {
    std::vector<Vec> out;
    for (int i = 0; i < n; i++) {
      float a = i * 2.399963f, r = std::sqrt((i + .5f) / n);
      out.push_back({std::cos(a) * r, std::sin(a) * r, std::sqrt(1 - r * r)});
    }
    return out;
  };
  auto frame = [](Vec n, Vec &tx, Vec &ty) {
    tx = std::abs(n.z) > .95f ? Vec{1, 0, 0}.cross(n).unit() : Vec{0, 0, 1}.cross(n).unit();
    ty = n.cross(tx);
  };
  covered.assign(count, 0);
  // How far each sample is tucked in beside something: a foot on carpet, a
  // cup on a table. Finer than the charts can hold on their own.
  std::vector<float> tucked(count, 1);
  std::vector<Sum> direct(count);
  auto look = hemisphere(48);
  int some = std::min(20, quality), few = std::min(10, quality);
#pragma omp parallel for schedule(dynamic, 256)
  for (int j = 0; j < count; j++) {
    Vec n = points[j].n, p = points[j].centre + n * .0011f, tx, ty;
    frame(n, tx, ty);
    // Buried under something: hardly any way out, or the inside of a solid
    // (a base board, a picture frame) on nearly every side.
    float near = 0;
    int within = 0;
    for (auto a : look) {
      Vec d = tx * a.x + ty * a.y + n * a.z;
      near += open(scene, p, d, .15f);
      within += inside(scene, p, d, .15f);
    }
    tucked[j] = 1 - contact + contact * near / look.size();
    if (near < .3f * look.size() || within > .7f * look.size())
      covered[j] = 1;
    Sum c{0, 0, 0, 0};
    for (int l = 0; l < nl; l++) {
      auto &light = lamps[l];
      Vec direction = light.centre - p;
      float d2 = direction.dot(direction), facing = n.dot(direction);
      if (facing <= -.6f * std::sqrt(d2) || d2 < .0001f)
        continue;
      float inv = 1 / std::sqrt(d2);
      float reach = std::max(light.rgb.x, light.rgb.z) / (d2 + .013f);
      if (reach < .0008f)
        continue;
      float power = reach * std::max(facing * inv, .1f);
      int rays = power > .14f ? quality : power > .032f ? some : few;
      bool wide = std::max(light.u.dot(light.u), light.v.dot(light.v)) > .8f;
      auto &spot = wide ? window : disc;
      if (wide)
        rays *= 4;
      float got = 0;
      // Each point of a panel is weighed on its own: up close, or on a wall
      // just under one, its middle is no stand-in for all of it.
      for (int i = 0; i < rays; i++) {
        Vec at = spot[i * int(spot.size()) / rays];
        Vec d = direction + light.u * at.x + light.v * at.y;
        float e2 = d.dot(d), k = n.dot(d);
        if (k <= 0)
          continue;
        float e = 1 / std::sqrt(e2), g = k * e / (e2 + .013f);
        if (light.area)
          g *= std::max(0.f, -light.axis.dot(d) * e);
        if (g > 0 && clear(scene, p, d, .998f))
          got += g;
      }
      got /= rays;
      if (light.desk)
        c.a += light.rgb.x * got;
      else {
        c.r += light.rgb.x * got;
        c.g += light.rgb.y * got;
        c.b += light.rgb.z * got;
      }
    }
    direct[j] = c;
  }
  std::vector<Sum> total = direct, atlas(size_t(width) * height, Sum{0, 0, 0, 0});
  auto put = [&] {
#pragma omp parallel for schedule(dynamic, 64)
    for (int k = 0; k < nc; k++) {
      auto &c = charts[k];
      for (int y = 0; y < c.h; y++)
        std::memcpy(&atlas[size_t(c.y + y) * width + c.x], &total[c.start + y * c.w], c.w * sizeof(Sum));
    }
  };
  // Which chart texel a sample is, for a turn of the rays that differs from
  // one to the next: grain instead of rings, and grain smooths away.
  std::vector<float> turn(count, 0), room(count, 1);
#pragma omp parallel for
  for (int k = 0; k < nc; k++)
    for (int y = 0; y < charts[k].h; y++)
      for (int x = 0; x < charts[k].w; x++)
        turn[charts[k].start + y * charts[k].w + x] = 6.2831853f * fract(52.9829189f * fract(.06711056f * x + .00583715f * y));
  int first = nc ? charts[0].start : count;
  // Each sample's indirect light is spread over a share of the free space
  // round it: wide on an open ceiling, hardly at all where a foot meets the
  // floor. Samples under something lying flat give nothing.
  auto spread = [&](std::vector<Sum> &light) {
#pragma omp parallel for schedule(dynamic, 8)
    for (int k = 0; k < nc; k++) {
      auto &c = charts[k];
      if (c.w < 3 || c.h < 3)
        continue;
      Vec step = points[c.start + 1].centre - points[c.start].centre;
      float texel = std::max(.001f, std::sqrt(step.dot(step)));
      std::vector<Sum> now(&light[c.start], &light[c.start] + c.w * c.h), then(now.size());
      for (int axis = 0; axis < 2; axis++) {
        for (int y = 0; y < c.h; y++)
          for (int x = 0; x < c.w; x++) {
            int at = y * c.w + x;
            float sigma = std::clamp(room[c.start + at] * .16f / texel, .8f, 9.f);
            int reach = int(sigma * 2 + .5f);
            Sum sum{0, 0, 0, 0};
            float weight = 0;
            for (int o = -reach; o <= reach; o++) {
              int u = x + (axis ? 0 : o), w = y + (axis ? o : 0);
              if (u < 0 || w < 0 || u >= c.w || w >= c.h)
                continue;
              int from = w * c.w + u;
              if (covered[c.start + from] && o)
                continue;
              // Open texels don't take the dark of a crevice, nor give it
              // their light.
              float a = room[c.start + from], b = room[c.start + at];
              float g = std::exp(-.5f * o * o / (sigma * sigma)) * std::min(a, b) / std::max(a, b);
              if (covered[c.start + at] && !o)
                g *= .01f;
              sum.add(now[from], g);
              weight += g;
            }
            then[at] = Sum{0, 0, 0, 0};
            then[at].add(sum, 1 / weight);
          }
        now.swap(then);
      }
      std::copy(now.begin(), now.end(), light.begin() + c.start);
    }
  };
  std::vector<int> passes{16, 16, 24, std::max(32, quality * 3)};
  if (draft)
    passes = {6, 12};
  for (int rays : passes) {
    put();
    auto dirs = hemisphere(rays), steady = hemisphere(std::max(rays, quality * 6));
    std::vector<Sum> next(count);
#pragma omp parallel for schedule(dynamic, 256)
    for (int j = 0; j < count; j++) {
      Vec n = points[j].n, p = points[j].centre + n * .0011f, tx, ty;
      frame(n, tx, ty);
      Vec ax = tx * std::cos(turn[j]) + ty * std::sin(turn[j]);
      ty = n.cross(ax);
      tx = ax;
      Sum c{0, 0, 0, 0};
      float closeness = 0;
      auto &fan = j < first ? steady : dirs;
      for (auto a : fan) {
        Vec d = tx * a.x + ty * a.y + n * a.z;
        RTCRayHit hit{};
        hit.ray.org_x = p.x, hit.ray.org_y = p.y, hit.ray.org_z = p.z;
        hit.ray.dir_x = d.x, hit.ray.dir_y = d.y, hit.ray.dir_z = d.z;
        hit.ray.tnear = .00015f, hit.ray.tfar = 60, hit.ray.mask = 0xffffffff;
        hit.hit.geomID = RTC_INVALID_GEOMETRY_ID;
        rtcIntersect1(scene, &hit);
        if (hit.hit.geomID == RTC_INVALID_GEOMETRY_ID)
          continue;
        closeness += 1 / std::max(.01f, hit.ray.tfar);
        const uint32_t *t = tri + 3 * hit.hit.primID;
        const Face &f = faces[hit.hit.primID];
        float u = hit.hit.u, w = hit.hit.v, o = 1 - u - w;
        // From behind (the inside of a shell) little comes back.
        float back = hit.hit.Ng_x * d.x + hit.hit.Ng_y * d.y + hit.hit.Ng_z * d.z > 0 ? .25f : 1.f;
        Sum e{0, 0, 0, 0};
        if (f.chart) {
          int x = std::clamp(int(f.s[0] * o + f.s[1] * u + f.s[2] * w), 0, width - 1);
          int y = std::clamp(int(f.t[0] * o + f.t[1] * u + f.t[2] * w), 0, height - 1);
          e = atlas[size_t(y) * width + x];
        } else {
          e.add(total[t[0]], o);
          e.add(total[t[1]], u);
          e.add(total[t[2]], w);
        }
        c.r += e.r * f.r * back;
        c.g += e.g * f.g * back;
        c.b += e.b * f.b * back;
        c.a += e.a * (f.r * .3f + f.g * .59f + f.b * .11f) * back;
      }
      float k = 1.f / fan.size();
      next[j].add(c, k);
      room[j] = 1 / std::max(.05f, closeness * k);
    }
    spread(next);
#pragma omp parallel for
    for (int j = 0; j < count; j++) {
      total[j] = direct[j];
      total[j].add(next[j], 1);
    }
  }
#pragma omp parallel for
  for (int j = 0; j < count; j++) {
    auto &c = total[j];
    float k = tucked[j];
    c = {c.r * k, c.g * k, c.b * k, c.a * k};
    out[j] = {encodeFine(c.r + haze), encodeFine(c.g + haze), encodeFine(c.b + haze), encodeFine(c.a + haze)};
  }
  auto err = rtcGetDeviceError(dev);
  rtcReleaseScene(scene);
  rtcReleaseDevice(dev);
  return (int)err;
}

// Whether a sample sees nothing because it lies in a solid, or is shut in
// under something flush.
static bool buried(RTCScene scene, Vec centre, Vec n) {
  Vec p = centre + n * .0011f;
  Vec tx = std::abs(n.z) > .95f ? Vec{1, 0, 0}.cross(n).unit() : Vec{0, 0, 1}.cross(n).unit();
  Vec ty = n.cross(tx);
  float near = 0;
  int within = 0, rays = 32;
  for (int i = 0; i < rays; i++) {
    float a = i * 2.399963f, r = std::sqrt((i + .5f) / rays);
    Vec d = tx * (std::cos(a) * r) + ty * (std::sin(a) * r) + n * std::sqrt(1 - r * r);
    near += open(scene, p, d, .15f);
    within += inside(scene, p, d, .15f);
  }
  return near < .3f * rays || within > .7f * rays;
}

static RTCScene solid(RTCDevice dev, const Vec *v, int nv, const uint32_t *tri, int nt) {
  RTCScene scene = rtcNewScene(dev);
  RTCGeometry mesh = rtcNewGeometry(dev, RTC_GEOMETRY_TYPE_TRIANGLE);
  std::memcpy(rtcSetNewGeometryBuffer(mesh, RTC_BUFFER_TYPE_VERTEX, 0, RTC_FORMAT_FLOAT3, 12, nv), v, nv * 12);
  std::memcpy(rtcSetNewGeometryBuffer(mesh, RTC_BUFFER_TYPE_INDEX, 0, RTC_FORMAT_UINT3, 12, nt), tri, nt * 12);
  rtcCommitGeometry(mesh);
  rtcAttachGeometry(scene, mesh);
  rtcReleaseGeometry(mesh);
  rtcCommitScene(scene);
  return scene;
}

// Corners that sit inside a neighbour (a chair rail let into its posts) see
// nothing, and the dark would run half way along the part between them. Each
// such sample slides along its longest edge to the first open spot.
extern "C" int irradiance_unbury(const Vec *v, int nv, const uint32_t *tri,
                                 int nt, Probe *points, const Vec *along,
                                 int count) {
  RTCDevice dev = rtcNewDevice("threads=4");
  if (!dev)
    return -1;
  RTCScene scene = solid(dev, v, nv, tri, nt);
  int moved = 0;
#pragma omp parallel for schedule(dynamic, 256) reduction(+ : moved)
  for (int j = 0; j < count; j++) {
    if (along[j].dot(along[j]) < .0004f || !buried(scene, points[j].centre, points[j].n))
      continue;
    for (float t : {.02f, .04f, .07f, .1f, .15f, .2f, .3f, .4f, .5f}) {
      Vec at = points[j].centre + along[j] * t;
      if (!buried(scene, at, points[j].n)) {
        points[j].centre = at;
        moved++;
        break;
      }
    }
  }
  rtcReleaseScene(scene);
  rtcReleaseDevice(dev);
  return moved;
}

// The same test on its own: out[j] is 1 where sample j lies buried. The
// exporter uses it to try every edge of a corner, not only the longest.
extern "C" int irradiance_sunk(const Vec *v, int nv, const uint32_t *tri, int nt,
                               const Probe *points, int count, uint8_t *out) {
  RTCDevice dev = rtcNewDevice("threads=4");
  if (!dev)
    return 1;
  RTCScene scene = solid(dev, v, nv, tri, nt);
#pragma omp parallel for schedule(dynamic, 256)
  for (int j = 0; j < count; j++)
    out[j] = buried(scene, points[j].centre, points[j].n);
  auto err = rtcGetDeviceError(dev);
  rtcReleaseScene(scene);
  rtcReleaseDevice(dev);
  return (int)err;
}
