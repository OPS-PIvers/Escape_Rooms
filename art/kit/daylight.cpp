// Light for a set that stands outdoors: sky, light bounced between surfaces
// and the glow of windows, gathered at any list of points. The sun itself is
// left out of the point's own total (the game draws it live), but what it
// lights up nearby does count.
//
// g++ -O3 -march=native -std=c++17 -shared -fPIC -fopenmp daylight.cpp -lembree4 -o daylight.so
#include <embree4/rtcore.h>
#include <algorithm>
#include <cmath>
#include <cstdint>
#include <vector>

struct V { float x, y, z; };
static V operator+(V a, V b) { return {a.x + b.x, a.y + b.y, a.z + b.z}; }
static V operator*(V a, float k) { return {a.x * k, a.y * k, a.z * k}; }
static V operator*(V a, V b) { return {a.x * b.x, a.y * b.y, a.z * b.z}; }
static float dot(V a, V b) { return a.x * b.x + a.y * b.y + a.z * b.z; }
static V unit(V a) { return a * (1.f / std::sqrt(std::max(1e-20f, dot(a, a)))); }

// A cosine-weighted direction about n.
static V scatter(V n, float u, float v) {
  float s = std::copysign(1.f, n.z), a = -1.f / (s + n.z), b = n.x * n.y * a;
  V t{1.f + s * n.x * n.x * a, s * b, -s * n.x}, w{b, s + n.y * n.y * a, -n.y};
  float r = std::sqrt(u), p = 6.2831853f * v;
  return unit(t * (r * std::cos(p)) + w * (r * std::sin(p)) + n * std::sqrt(std::max(0.f, 1.f - u)));
}

static uint32_t mixed(uint32_t x) {
  x ^= x >> 16; x *= 0x7feb352dU; x ^= x >> 15; x *= 0x846ca68bU; return x ^ (x >> 16);
}

extern "C" int daylight(
    const float *verts, int nv, const uint32_t *tris, int nt,
    const float *albedo, const float *glow,   // per triangle, rgb
    const float *points, int count,           // position and normal
    const float *sky, int sw, int sh,         // equirectangular, rgb, top row first
    const float *sun, const float *sunlight,  // direction to it, and its strength
    int rays, int bounces, float *out) {      // rgb irradiance, and the share of rays that struck a back
  RTCDevice dev = rtcNewDevice(nullptr);
  RTCScene scene = rtcNewScene(dev);
  RTCGeometry g = rtcNewGeometry(dev, RTC_GEOMETRY_TYPE_TRIANGLE);
  void *v = rtcSetNewGeometryBuffer(g, RTC_BUFFER_TYPE_VERTEX, 0, RTC_FORMAT_FLOAT3, 12, nv);
  std::copy(verts, verts + 3 * size_t(nv), (float *)v);
  void *t = rtcSetNewGeometryBuffer(g, RTC_BUFFER_TYPE_INDEX, 0, RTC_FORMAT_UINT3, 12, nt);
  std::copy(tris, tris + 3 * size_t(nt), (uint32_t *)t);
  rtcCommitGeometry(g);
  rtcAttachGeometry(scene, g);
  rtcReleaseGeometry(g);
  rtcSetSceneBuildQuality(scene, RTC_BUILD_QUALITY_HIGH);
  rtcCommitScene(scene);
  const V S{sun[0], sun[1], sun[2]}, I{sunlight[0], sunlight[1], sunlight[2]};
  auto above = [&](V d) -> V {
    float a = std::atan2(d.z, d.x) * .15915494f + .5f, b = .5f - std::asin(std::clamp(d.y, -1.f, 1.f)) * .31830989f;
    int x = std::clamp(int(a * sw), 0, sw - 1), y = std::clamp(int(b * sh), 0, sh - 1);
    const float *p = sky + 3 * (size_t(y) * sw + x);
    return {p[0], p[1], p[2]};
  };
#pragma omp parallel for schedule(dynamic, 256)
  for (int j = 0; j < count; j++) {
    const float *q = points + 6 * size_t(j);
    const V at{q[0], q[1], q[2]}, n = unit({q[3], q[4], q[5]});
    uint32_t seed = mixed(uint32_t(j) * 2654435761u + 17);
    const float ju = (seed & 0xffff) / 65536.f, jv = (seed >> 16) / 65536.f;
    V sum{0, 0, 0};
    int behind = 0;
    for (int k = 0; k < rays; k++) {
      // The R2 sequence, shifted for every point, spreads each bounce evenly.
      V p = at, m = n, thr{1, 1, 1}, got{0, 0, 0};
      for (int b = 0; b <= bounces; b++) {
        uint32_t h = mixed(seed + 7919u * b);
        float u = b ? ((h & 0xffff) / 65536.f) : ju, w = b ? ((h >> 16) / 65536.f) : jv;
        float i = float(k) + .5f;
        double c0 = b == 0 ? .7548776662466927 : b == 1 ? .8191725133961645 : .8566748838545029;
        double c1 = b == 0 ? .5698402909980532 : b == 1 ? .6710436067037893 : .7338918566271260;
        u = float(std::fmod(u + i * c0, 1.0));
        w = float(std::fmod(w + i * c1, 1.0));
        V d = scatter(m, u, w);
        RTCRayHit r;
        r.ray = {p.x + m.x * .0006f, p.y + m.y * .0006f, p.z + m.z * .0006f, .0001f, d.x, d.y, d.z, 0, 200.f, 0xffffffffu, 0, 0};
        r.hit.geomID = r.hit.instID[0] = RTC_INVALID_GEOMETRY_ID;
        rtcIntersect1(scene, &r);
        if (r.hit.geomID == RTC_INVALID_GEOMETRY_ID) { got = got + thr * above(d); break; }
        V f = unit({r.hit.Ng_x, r.hit.Ng_y, r.hit.Ng_z});
        if (dot(f, d) > 0) { if (!b && r.ray.tfar < .5f) behind++; break; }
        const uint32_t id = r.hit.primID;
        got = got + thr * V{glow[3 * id], glow[3 * id + 1], glow[3 * id + 2]};
        if (b == bounces) break;
        thr = thr * V{albedo[3 * id], albedo[3 * id + 1], albedo[3 * id + 2]};
        p = p + d * r.ray.tfar;
        m = f;
        float facing = dot(f, S);
        if (facing > 0) {
          RTCRay s = {p.x + f.x * .001f, p.y + f.y * .001f, p.z + f.z * .001f, .0001f, S.x, S.y, S.z, 0, 200.f, 0xffffffffu, 0, 0};
          rtcOccluded1(scene, &s);
          if (s.tfar > 0) got = got + thr * I * (facing * .31830989f);
        }
      }
      sum = sum + got;
    }
    float *o = out + 4 * size_t(j), k = 3.14159265f / rays;
    o[0] = sum.x * k; o[1] = sum.y * k; o[2] = sum.z * k; o[3] = float(behind) / rays;
  }
  int err = rtcGetDeviceError(dev);
  rtcReleaseScene(scene);
  rtcReleaseDevice(dev);
  return err;
}
