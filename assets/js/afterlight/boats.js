import * as T from "../../vendor/three.module.min.js";

export const shipParts=["boat-hull","boat-frame","boat-packet","boat-rescue"];

// The same baked hull, cabin and rigging are seen through the lens and
// from the gallery. Use the outdoor light here, never the indoor cube maps.
function marinePaint(set,secured){
  return new T.ShaderMaterial({
    uniforms:{secured:{value:+secured},flash:{value:0},chartMap:set.uniforms.atlas, timber:set.uniforms.patterns, sky:set.uniforms.harbour},
    side:T.DoubleSide,
    vertexShader:`
      attribute vec4 pigment;
      attribute vec4 finish;
      attribute vec4 energy;
      attribute vec2 chart;
      varying vec4 paint,coat,lit,coords;
      varying vec3 n,world,local;
      void main(){
        vec4 p=modelMatrix*vec4(position,1.);
        world=p.xyz;
        local=position;
        n=normalize(mat3(modelMatrix)*normal);
        paint=pigment;coat=finish;lit=energy;coords=vec4(uv,chart);
        gl_Position=projectionMatrix*viewMatrix*p;
      }`,
    fragmentShader:`
      uniform sampler2D chartMap,timber,sky;
      uniform float flash,secured;
      varying vec4 paint,coat,lit,coords;
      varying vec3 n,world,local;
      void main(){
        vec3 view=normalize(cameraPosition-world);
        vec3 normal=normalize(n);
        if(dot(normal,view)<0.)normal=-normal;
        vec3 r=reflect(-view,normal);
        float grazing=pow(1.-max(0.,dot(normal,view)),4.);
        vec3 a=paint.rgb;
        float kind=paint.a;
        if(kind>.5&&kind<1.5)a*=texture2D(timber,coords.xy).rgb;
        vec3 light=coords.z>0.?texture2D(chartMap,coords.zw).rgb:lit.rgb;
        light*=3.26923;
        light*=light;
        vec3 pos=local*vec3(.19,.97,.53);
        float weather=texture2D(timber,fract(pos.xy+pos.zz*.17)*.38+vec2(.55,.04)).r;
        vec3 col=a*(.53+weather*.48)*light*vec3(.72,.91,1.16);
        vec2 uv=vec2(.5+atan(r.x,r.z)/6.283,.524+asin(clamp(r.y,-1.,1.))*.28);
        vec3 reflection=texture2D(sky,uv,1.8+coat.x*3.).rgb;
        float shine=(1.-coat.x)*(.076+.47*grazing+.64*coat.y);
        col+=reflection*shine;
        col+=vec3(1.,.66,.27)*pow(max(0.,dot(r,normalize(vec3(.41,.38,-.79)))),36.)*shine*1.4;
        if(kind>3.5)col=local.y>4.04?mix(vec3(.065,.044,.028),vec3(10.,7.,3.),flash):col+a*coat.w*.79;
        if(secured>.5){
          if(kind>3.5)col=reflection*.24+vec3(.007,.012,.019);
          if(abs(local.z)>.866&&abs(local.z)<.912&&local.y>1.26&&local.y<1.942&&abs(local.x-.202)<.526)
            col=reflection*.31+vec3(.009,.016,.021);
        }
        col*=.45+.55*smoothstep(-.03,.51,local.y);
        col=col/(col+.78);
        col=mix(col,vec3(.076,.129,.179),.066+.047*smoothstep(6.,18.,length(cameraPosition-world)));
        gl_FragColor=vec4(col,1.);
        #include <colorspace_fragment>
      }`,
  });
}

export function makeVessels(set) {
  const shapes=Object.fromEntries(shipParts.map(id=>{
    const shape=set.parts[id];
    // Unpack the off-stage model into its own coordinate frame once.
    shape.removeFromParent();
    for(const mesh of shape.children){
      mesh.geometry.translate(-64,0,0);
      mesh.geometry.computeBoundingSphere();
    }
    return [id,shape];
  }));
  const disk=document.createElement("canvas");disk.width=disk.height=128;
  const ctx=disk.getContext("2d");
  const gradient=ctx.createRadialGradient(64,64,0,64,64,64);
  gradient.addColorStop(0,"#fffbee");gradient.addColorStop(.14,"#ffdfa3a2");gradient.addColorStop(1,"#ffaf4e00");
  ctx.fillStyle=gradient;ctx.fillRect(0,0,128,128);
  const glow=new T.SpriteMaterial({map:new T.CanvasTexture(disk),transparent:true,depthWrite:false,blending:T.AdditiveBlending});
  return (secured=false)=>{
    const boat=new T.Group(),material=marinePaint(set,secured);
    const copies=Object.fromEntries(shipParts.map(id=>{
      const part=shapes[id].clone();
      part.children.forEach(m=>{m.material=material});
      boat.add(part);
      return [id,part];
    }));
    boat.scale.setScalar(.785);
    const halo=new T.Sprite(glow);
    halo.position.set(.297,4.16,.108);halo.scale.setScalar(1.61);
    boat.add(halo);
    function signal(rescue,flash){
      copies["boat-packet"].visible=!rescue;
      copies["boat-rescue"].visible=rescue;
      halo.visible=flash;
      material.uniforms.flash.value=flash?1:0;
    }
    return {boat,signal};
  };
}
