import * as T from "../../vendor/three.module.min.js";

// The pilot lens. Each stepped ring is a prism that bends the eye's line of
// sight back to the lamp. The mesh gives the ring edges and highlights; this
// shader follows the bent ray to the filament and dish behind the glass, once
// per colour, so the flash travels across the rings as you walk past.
export function pilotLens(set,relay){
  const uniforms={
    reflection:{value:relay},time:{value:0},
    power:{value:0},           // 0 standing by, 1 full beam
    tint:{value:new T.Color(1,.66,.3)},
    centre:{value:new T.Vector3(1.694,1.721,5.437)},
  };
  const material=new T.ShaderMaterial({
    uniforms,
    vertexShader:`
      varying vec3 world,axis;
      void main(){
        vec4 p=modelMatrix*vec4(position,1.);
        world=p.xyz;axis=mat3(modelMatrix)*normal;
        gl_Position=projectionMatrix*viewMatrix*p;
      }`,
    fragmentShader:`
      uniform samplerCube reflection;
      uniform vec3 centre,tint;
      uniform float time,power;
      varying vec3 world,axis;
      // What stands behind the glass, on the plane of the filament.
      vec3 lamphouse(vec2 q){
        float r=length(q);
        // A ladder of tungsten coils inside a clear envelope.
        float coil=smoothstep(.03,.012,abs(q.x))*smoothstep(.034,.026,abs(q.y))*(.55+.45*sin(q.y*900.));
        float bulb=smoothstep(.062,.05,r);
        float dish=smoothstep(.34,.05,r);
        float rim=smoothstep(.004,.0,abs(r-.056));
        vec3 lit=tint*(coil*(5.+34.*power)+bulb*(.32+4.*power)+dish*dish*(.17+2.5*power));
        return lit+vec3(.24,.27,.27)*rim*.5+vec3(.012,.014,.015)+vec3(.05,.052,.05)*dish;
      }
      void main(){
        vec3 v=normalize(world-cameraPosition);
        vec3 n=normalize(axis);
        if(dot(n,v)>0.)n=-n;
        // Lens frame: x along the wall, y up, depth toward +X.
        vec2 p=vec2(world.z-centre.z,world.y-centre.y);
        float r=length(p);
        vec2 radial=p/max(r,.0001);
        float ring=r<.083?0.:.083+.026*(floor((r-.083)/.026)+.5);
        vec2 slope=v.zy/max(.12,v.x);
        vec3 col;
        // Each colour focuses at its own depth.
        for(int i=0;i<3;i++){
          float focal=.255*(1.+(float(i)-1.)*-.021);
          vec2 q=(r<.083?p*(1.-focal/.255)+p*.16:p-radial*ring*focal/.255)+slope*focal;
          vec3 s=lamphouse(q);
          col[i]=i==0?s.r:i==1?s.g:s.b;
        }
        float facing=clamp(-dot(n,v),0.,1.);
        float fresnel=.045+.8*pow(1.-facing,4.);
        vec3 ray=reflect(v,n);
        vec3 room=textureCube(reflection,vec3(-ray.x,ray.y,ray.z)).rgb;
        // Green edge tint of thick crown glass, brighter where a riser is seen.
        float riser=smoothstep(.55,.95,1.-abs(n.x));
        col=col*vec3(.9,.985,.95)*(1.-.45*riser)+vec3(.014,.034,.03)*(1.+2.*riser);
        col+=tint*riser*(.05+1.5*power);
        col=mix(col,room*1.7,fresnel);
        float strip=pow(max(0.,dot(ray,normalize(vec3(-1.6,.98,-1.05)))),130.);
        col+=vec3(.6,.85,1.)*strip*.9;
        col=col/(1.+col*.42);
        gl_FragColor=vec4(col,1.);
        #include <colorspace_fragment>
      }`,
  });
  for(const mesh of set.parts.fresnel.children)mesh.material=material;
  // The beam in the damp air of the room, only once the relay fires. Seen
  // end-on through the storm door it would only fog the far wall, so it thins.
  const shaft=new T.Mesh(new T.CylinderGeometry(.5,.33,3.1,64,1,true),new T.ShaderMaterial({
    uniforms,transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,
    vertexShader:`varying vec3 world,axis;varying float along;
      void main(){along=uv.y;vec4 p=modelMatrix*vec4(position,1.);world=p.xyz;axis=mat3(modelMatrix)*normal;gl_Position=projectionMatrix*viewMatrix*p;}`,
    fragmentShader:`uniform float power,time;uniform vec3 tint;varying vec3 world,axis;varying float along;
      void main(){
        vec3 v=normalize(world-cameraPosition);
        float edge=pow(abs(dot(normalize(axis),v)),2.6)*smoothstep(.0,.9,length(cameraPosition.yz-world.yz));
        float haze=.75+.25*sin(world.x*7.+time*.5+sin(world.y*9.-time*.3));
        gl_FragColor=vec4(tint*edge*haze*(1.-along)*.21*power*mix(1.,.16,smoothstep(6.9,7.8,cameraPosition.z)),1.);
      }`
  }));
  shaft.rotation.z=Math.PI/2;
  shaft.position.set(.04,1.721,5.437);shaft.visible=false;shaft.raycast=()=>{};
  set.parts.fresnel.parent.add(shaft);
  let power=0;
  return (t,dt,signal,flashing)=>{
    const goal=signal==="beam"?flashing:signal?-.012:.02;
    power+=(goal-power)*Math.min(1,dt*9);
    uniforms.power.value=Math.max(-.01,power);
    uniforms.tint.value.setRGB(1,.66+.2*Math.max(0,power),.3+.42*Math.max(0,power));
    uniforms.time.value=t;
    shaft.visible=power>.05;
  };
}
