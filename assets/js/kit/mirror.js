// A small round looking glass that really reflects the room it is in, wherever
// it is carried. The room is drawn a second time from behind the glass, only
// while somebody is near and in front of it.
import * as T from "../../vendor/three.module.min.js";

export function looking(radius, { near = 1.9, size = 512, segments = 56 } = {}) {
  const target = new T.WebGLRenderTarget(size, size, { type: T.HalfFloatType, samples: 4 });
  const project = new T.Matrix4();
  const material = new T.ShaderMaterial({
    uniforms: { seen: { value: target.texture }, project: { value: project }, live: { value: 0 } },
    vertexShader: "uniform mat4 project;varying vec4 at;varying vec2 rim;void main(){at=project*modelMatrix*vec4(position,1.);rim=uv-.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader:
      "uniform sampler2D seen;uniform float live;varying vec4 at;varying vec2 rim;void main(){float r=length(rim)*2.;vec3 c=mix(vec3(.12,.11,.1),texture2DProj(seen,at).rgb,live)*vec3(.9,.93,.92);c*=1.-.5*smoothstep(.95,1.,r);c+=.022*smoothstep(.9,.92,r)*(1.-smoothstep(.94,.955,r));gl_FragColor=vec4(c,1.);\n#include <colorspace_fragment>\n}",
  });
  const glass = new T.Mesh(new T.CircleGeometry(radius, segments), material);
  const eye = new T.PerspectiveCamera();
  const at = new T.Vector3(), from = new T.Vector3(), facing = new T.Vector3(), way = new T.Vector3(), aim = new T.Vector3();
  const plane = new T.Plane(), clip = new T.Vector4(), q = new T.Vector4(), turn = new T.Matrix4();
  let busy = false;
  glass.onBeforeRender = (renderer, scene, camera) => {
    if (busy) return;
    at.setFromMatrixPosition(glass.matrixWorld);
    from.setFromMatrixPosition(camera.matrixWorld);
    facing.set(0, 0, 1).transformDirection(glass.matrixWorld);
    way.subVectors(at, from);
    const seen = way.dot(facing) < 0 && way.length() < near;
    material.uniforms.live.value = seen ? 1 : 0.0;
    if (!seen) return;
    way.reflect(facing).negate().add(at);
    turn.extractRotation(camera.matrixWorld);
    aim.set(0, 0, -1).applyMatrix4(turn).add(from);
    aim.subVectors(at, aim).reflect(facing).negate().add(at);
    eye.position.copy(way);
    eye.up.set(0, 1, 0).applyMatrix4(turn).reflect(facing);
    eye.lookAt(aim);
    eye.far = camera.far;
    eye.updateMatrixWorld();
    eye.projectionMatrix.copy(camera.projectionMatrix);
    project.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1);
    project.multiply(eye.projectionMatrix).multiply(eye.matrixWorldInverse);
    // Nothing behind the glass may show (Lengyel, oblique near plane).
    plane.setFromNormalAndCoplanarPoint(facing, at).applyMatrix4(eye.matrixWorldInverse);
    clip.set(plane.normal.x, plane.normal.y, plane.normal.z, plane.constant);
    const p = eye.projectionMatrix.elements;
    q.set((Math.sign(clip.x) + p[8]) / p[0], (Math.sign(clip.y) + p[9]) / p[5], -1, (1 + p[10]) / p[14]);
    clip.multiplyScalar(2 / clip.dot(q));
    p[2] = clip.x;
    p[6] = clip.y;
    p[10] = clip.z + 1 - 0.002;
    p[14] = clip.w;
    busy = true;
    glass.visible = false;
    const before = renderer.getRenderTarget();
    renderer.setRenderTarget(target);
    renderer.clear();
    renderer.render(scene, eye);
    renderer.setRenderTarget(before);
    if (camera.viewport) renderer.state.viewport(camera.viewport);
    glass.visible = true;
    busy = false;
  };
  return glass;
}
// The clear pane of a lens: a faint edge and a highlight that slides.
export function lensGlass(radius, tint = [0.75, 0.9, 0.92]) {
  const material = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    uniforms: { tint: { value: new T.Vector3(...tint) } },
    vertexShader: "varying vec3 n;varying vec3 v;varying vec2 q;void main(){vec4 p=modelViewMatrix*vec4(position,1.);v=-p.xyz;q=position.xy;n=normalMatrix*vec3(position.xy*7.,1.);gl_Position=projectionMatrix*p;}",
    fragmentShader:
      "uniform vec3 tint;varying vec3 n;varying vec3 v;varying vec2 q;void main(){vec3 N=normalize(n),V=normalize(v);if(dot(N,V)<0.)N=-N;float f=pow(1.-max(0.,dot(N,V)),3.);vec3 r=reflect(-V,N);float g=pow(max(0.,dot(r,normalize(vec3(-.35,.75,.5)))),60.);gl_FragColor=vec4(tint*(.35+g*2.),.07+.45*f+.6*g);\n#include <colorspace_fragment>\n}",
  });
  return new T.Mesh(new T.CircleGeometry(radius, 48), material);
}
