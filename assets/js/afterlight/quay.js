import {waves} from "./waves.js";
import * as T from "../../vendor/three.module.min.js";

// The island is on the far side of the harbour from the storm window.
// Keep the sky at infinity and fade in real, world-space water below the
// rail. The tangent to the camera at the horizon never moves with a wave.
const shore=`
uniform sampler2D island;
uniform float time,signal,paired;
varying vec3 v;
vec2 onShore(vec3 d){
  float azimuth=atan(d.x,d.z);
  float height=asin(clamp(d.y,-1.,1.));
  return vec2(.454-azimuth*.362,.476+height*.718);
}
vec3 coastline(vec2 p){
  vec3 c=texture2D(island,clamp(p,vec2(-1.,.019),vec2(2.,.993))).rgb;
  // Rain in the distance catches the revolving beam. A transit holds it
  // fixed. The two white lights themselves are out on the seaward side.
  float sweep=.44+sin(time*.63)*.3;
  float high=exp(-abs(p.y-.484)*18.);
  float haze=signal*exp(-abs(p.x-sweep)*32.)+.5*paired*exp(-abs(p.x-.356)*39.);
  c+=vec3(.18,.232,.304)*haze*high;
  return c*vec3(1.38,1.29,1.22)+vec3(.006,.01,.021);
}`;

export function harbour(scene,island,uniforms){
  const shared={ ...uniforms,island };
  const dome=new T.Mesh(new T.SphereGeometry(1,40,24),new T.ShaderMaterial({
    uniforms:shared,side:T.BackSide,depthWrite:false,
    vertexShader:`
      varying vec3 v;
      void main(){
        v=position;
        gl_Position=(projectionMatrix*vec4(mat3(viewMatrix)*position,1.)).xyww;
      }`,
    fragmentShader:shore+`
      void main(){
        vec2 p=onShore(normalize(v));
        vec3 col=coastline(p);
        gl_FragColor=vec4(col,1.);
        #include <colorspace_fragment>
      }`
  }));
  dome.frustumCulled=false;
  dome.renderOrder=6;
  scene.add(dome);

  // Use Moth's own unit, origin and orientation for all wave phases.
  // The few centimetres of clearance leave room for the boat's foaming
  // waterline and the much smaller waves over the submerged rail.
  const tide=new T.Mesh(new T.PlaneGeometry(68,40,206,148),new T.ShaderMaterial({
    uniforms:shared,side:T.DoubleSide,
    vertexShader:`
      ${waves}
      uniform float time;
      varying vec2 slope;
      varying vec3 v;
      void main(){
        v=position.xzy+vec3(0.,-1.727,23.);
        vec2 u=(vec2(-4.55,21.64)-v.xz)/.745;
        vec3 h=water(u,time);
        slope=h.yz;
        v.y+=.745*h.x;
        gl_Position=projectionMatrix*viewMatrix*vec4(v,1.);
      }`,
    fragmentShader:shore+`
      varying vec2 slope;
      void main(){
        vec3 d=normalize(v-cameraPosition);
        vec2 p=onShore(d);
        vec3 horizon=coastline(p);
        // Wind ruffles the reflection at two shorter, independent scales.
        vec2 uv=vec2(.053,.033)+abs(fract(v.xz*vec2(.031,.066)+vec2(.004,-.024)*time)-.5)*vec2(1.71,.651);
        vec2 fine=vec2(.043,.021)+abs(fract(v.xz*vec2(.093,.101)+vec2(.018,.037)*time)-.5)*vec2(1.78,.754);
        vec3 salt=texture2D(island,uv+.021*slope).rgb;
        vec3 chop=texture2D(island,fine-.017*slope).rgb;
        float ripple=sin(v.z*28.+time*3.1+v.x*4.8+53.*salt.b+27.*chop.b);
        vec2 wind=clamp(vec2((chop.b-.064)*2.4+.043*ripple,(salt.b-.064)*3.1+.072*ripple),-.24,.24);
        vec3 n=normalize(vec3(slope.x+wind.x,1.,slope.y+wind.y));
        float angle=clamp(dot(n,-d),0.,1.);
        float fresnel=.08+.72*pow(1.-angle,4.);
        vec3 reflectDir=reflect(d,n);
        vec2 reflected=onShore(reflectDir);
        reflected.y=max(reflected.y,.477);
        vec3 reflection=texture2D(island,reflected,1.).rgb;
        float sheen=smoothstep(-.43,.48,-n.z+.18*ripple);
        vec3 col=vec3(.004,.013,.033)+vec3(.023,.039,.059)*sheen;
        col+=salt*(.25+.57*sheen)+reflection*fresnel*.54;
        // Reflections of the cottages, the landing and the moving beam.
        float flicker=clamp(.33*ripple+.15+2.*salt.b,0.,1.);
        float u=p.x+n.x*.054+.008*ripple;
        float gold=exp(-102.*abs(u-.331))+.47*exp(-141.*abs(u-.257))+.33*exp(-82.*abs(u-.17));
        col+=vec3(.48,.208,.054)*gold*flicker*sheen;
        float stripe=signal*exp(-36.*abs(u-.44-sin(time*.63)*.3))+paired*exp(-48.*abs(u-.356));
        col+=vec3(.33,.43,.54)*stripe*flicker;
        col+=vec3(.38,.45,.5)*smoothstep(-1.61,-1.44,v.y+.24*(chop.b+salt.b)+.041*ripple)*clamp(4.*salt.b+2.*chop.b-.26,0.,1.);
        float distant=smoothstep(12.,28.,length(v.xz-cameraPosition.xz));
        col=mix(col,horizon,distant);
        gl_FragColor=vec4(col,1.);
        #include <colorspace_fragment>
      }`
  }));
  tide.frustumCulled=false;
  scene.add(tide);
  return visible=>{tide.visible=visible;dome.visible=visible};
}
