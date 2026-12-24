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
      // What stands behind the glass: q on the plane of the filament, which the
      // lens draws out over its whole face, and b on the dish well behind it,
      // which comes through upside down and in steps.
      vec3 lamphouse(vec2 q,vec2 b){
        float r=length(q);
        // A ladder of tungsten coils inside a clear envelope.
        float coil=smoothstep(.036,.010,length(q*vec2(1.,.92)))*(.95+.05*sin(q.x*1500.)*(1.-power));
        float bulb=smoothstep(.062,.05,r);
        float dish=smoothstep(.34,.05,r);
        float rim=smoothstep(.004,.0,abs(r-.056));
        vec3 lit=tint*(coil*(5.+10.*power)+bulb*(.32+1.0*power)+dish*dish*.46*max(0.,power));
        r=length(b);
        lit+=tint*.011*pow(smoothstep(.26,.0,r),2.);
        // The spun dish, bright only where it turns a lamp back at you; past
        // its lip the black drum, and the three stays that hold the burner.
        float a=atan(b.y,b.x),lip=.232;
        float spun=.55+.45*sin(r*520.)*smoothstep(.02,.06,r);
        float glint=pow(max(0.,cos(a-2.25)),14.)*.9+pow(max(0.,cos(a+.75)),20.)*.5+pow(max(0.,cos(a-.35)),30.)*.35;
        vec3 metal=(vec3(.005,.005,.004)+vec3(.30,.235,.13)*glint*(.6+.4*spun)*smoothstep(.03,.15,r))*smoothstep(lip+.004,lip-.004,r);
        metal+=vec3(.36,.36,.32)*smoothstep(.006,.001,abs(r-lip))*(.35+.65*glint);
        float stay=smoothstep(.0125,.0020,abs(sin((a-.52)*1.5)*r/1.5))*smoothstep(.05,.09,r)*smoothstep(lip+.004,lip-.012,r);
        metal=mix(metal,vec3(.010,.011,.011),stay*.72);
        float drum=smoothstep(lip,.30,r);
        return lit+metal+vec3(.24,.27,.27)*rim*.5+vec3(.002,.003,.003)
          // Cooling slots in the drum let in a little of the red lamp.
          +vec3(.020,.007,.004)*drum*smoothstep(.2,.8,sin(a*22.))*smoothstep(.26,.29,r)*smoothstep(.36,.33,r)+vec3(.004,.007,.006)*drum;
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
          float focal=.255*(1.+(float(i)-1.)*-.008);
          vec2 q=(r<.083?p*(1.-focal/.255)+p*.16:p-radial*ring*focal/.255)+slope*focal;
          float back=focal*1.72;
          vec2 b=(r<.083?p*(1.-back/.255):p-radial*ring*back/.255)+slope*back*.8;
          vec3 s=lamphouse(q,b);
          col[i]=i==0?s.r:i==1?s.g:s.b;
        }
        col=mix(vec3(dot(col,vec3(.33,.45,.22))),col,.78);
        float facing=clamp(-dot(n,v),0.,1.);
        float fresnel=.045+.8*pow(1.-facing,4.);
        vec3 ray=reflect(v,n);
        // The picture in the glass belongs to this room's four walls, so each
        // ring shows its own part of them instead of one flat tone.
        vec3 lo=vec3(-2.2,0.,3.56),hi=vec3(2.2,2.97,7.48),pos=clamp(world,lo+.01,hi-.01);
        vec3 reach=abs(mix(lo,hi,step(vec3(0.),ray))-pos)/max(abs(ray),vec3(.0001));
        vec3 dir=pos+ray*min(reach.x,min(reach.y,reach.z))-vec3(0.,1.59,5.55);
        vec3 room=textureCube(reflection,dir*vec3(-1.,1.,1.)).rgb;
        // Green edge tint of thick crown glass, brighter where a riser is seen.
        float riser=smoothstep(.55,.95,1.-abs(n.x));
        col=col*vec3(.9,.985,.95)*(1.-.45*riser)+vec3(.002,.008,.006)*(1.+4.*riser);
        col+=tint*riser*(.05+1.5*power);
        col=mix(col,room*(1.05+.6*riser),fresnel);
        float strip=pow(max(0.,dot(ray,normalize(vec3(-1.6,.98,-1.05)))),130.);
        col+=vec3(.6,.85,1.)*strip*.9;
        col=col/(1.+col*.42);
        // At full beam the glass is too bright to look into, but each step still
        // shows as a ring, and the light falls away toward the rim.
        float step_=r<.083?r/.083:fract((r-.083)/.026);
        float groove=max(smoothstep(.74,.98,step_),smoothstep(.16,.0,step_)*step(.083,r));
        vec3 full=min(col,vec3(1.05,1.,.93))*(1.-.27*groove-.20*smoothstep(.07,.34,r));
        col=mix(col,full*mix(vec3(1.),vec3(1.,.955,.86),smoothstep(.05,.34,r)),clamp(power,0.,1.));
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
  // Glare: light scattered in the eye and the damp air round a lit lens. It
  // hangs between the lens and whoever looks at it, over the rim and gauges.
  const glare=new T.Mesh(new T.PlaneGeometry(1.9,1.9),new T.ShaderMaterial({
    uniforms:{power:uniforms.power,tint:uniforms.tint,facing:{value:0}},
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:"varying vec2 at;void main(){at=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader:`uniform float power,facing;uniform vec3 tint;varying vec2 at;
      void main(){
        float r=length(at),out_=max(0.,r-.27);
        float g=(.44*exp(-out_*8.5)+.15*exp(-out_*2.6))*smoothstep(.95,.55,r)*mix(.35,1.,smoothstep(.2,.3,r));
        gl_FragColor=vec4(tint*g*power*facing,1.);
      }`
  }));
  glare.renderOrder=4;glare.visible=false;glare.raycast=()=>{};
  const eye=new T.Vector3();
  glare.onBeforeRender=(_,scene,camera)=>{
    eye.setFromMatrixPosition(camera.matrixWorld).sub(uniforms.centre.value);
    const far=eye.length();eye.divideScalar(far);
    glare.material.uniforms.facing.value=T.MathUtils.smoothstep(-eye.x,.05,.7);
    glare.position.copy(uniforms.centre.value).addScaledVector(eye,Math.min(.36,far*.5));
    glare.scale.setScalar(1-Math.min(.36,far*.5)/far);glare.lookAt(camera.position);glare.updateMatrixWorld();
    glare.modelViewMatrix.multiplyMatrices(camera.matrixWorldInverse,glare.matrixWorld);
  };
  glare.frustumCulled=false;set.parts.fresnel.parent.add(glare);
  let power=0;
  return (t,dt,signal,flashing)=>{
    const goal=signal==="beam"?flashing:signal?-.012:.02;
    power+=(goal-power)*Math.min(1,dt*9);
    uniforms.power.value=Math.max(-.01,power);
    if(set.uniforms.beamGlow)set.uniforms.beamGlow.value=Math.max(0,power-.03);
    uniforms.tint.value.setRGB(1,.66+.2*Math.max(0,power),.3+.42*Math.max(0,power));
    uniforms.time.value=t;
    shaft.visible=glare.visible=power>.05;
  };
}
