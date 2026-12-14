import * as T from "../../vendor/three.module.min.js";

export const liquidParts=["dye","mov-bath","feed0","feed1","feed2"];

// The liquid is already in the frame when the borosilicate takes its
// refraction sample. The thin edges transmit the lightbox, thicker sections
// absorb it. One material handles tubes, beakers and conical flasks.
export function liquids(set){
  const coating=new T.ShaderMaterial({
    uniforms:{reflection:set.uniforms.roomReflection,lamp:set.uniforms.lamp,torch:set.uniforms.torch},
    transparent:true,depthWrite:true,
    vertexShader:`
      attribute vec4 pigment;
      varying vec3 world,axis,tint;
      void main(){
        vec4 p=modelMatrix*vec4(position,1.);
        world=p.xyz;
        axis=normalize(mat3(modelMatrix)*normal);
        tint=pigment.rgb;
        gl_Position=projectionMatrix*viewMatrix*p;
      }`,
    fragmentShader:`
      uniform samplerCube reflection;
      uniform float lamp,torch;
      varying vec3 world,axis,tint;
      void main(){
        vec3 view=normalize(cameraPosition-world);
        vec3 n=normalize(axis);
        float angle=clamp(dot(n,view),0.,1.);
        float top=smoothstep(.73,.99,n.y);
        vec3 r=reflect(-view,n);
        vec3 ray=refract(-view,n,.747);
        vec3 reflected=textureCube(reflection,r*vec3(-1.,1.,1.)).rgb;
        vec3 transmitted=textureLod(reflection,ray*vec3(-1.,1.,1.),2.4).rgb;
        float thick=mix(.23+.85*angle,.72,top);
        vec3 absorption=pow(tint*.89+.009,vec3(thick));
        float facing=clamp(dot(n,normalize(vec3(.13,.36,-.87))),0.,1.);
        float side=length(cross(n,view));
        float edgeLight=pow(side,5.);
        float under=mix(.42,1.,smoothstep(.925,.974,world.y));
        float backlit=(1.-smoothstep(.21,.46,abs(world.x+.093)))*smoothstep(1.06,1.11,world.y);
        vec3 through=transmitted*.53+vec3(.182,.214,.249)*(.69+angle*.42+backlit*1.38+facing+.46*torch);
        float spot=dot(normalize(vec3(.44,1.42,-.62)-world),n);
        through+=vec3(.15,.087,.035)*lamp*(.51+.46*spot);
        vec3 col=absorption*through*under*(1.+edgeLight*.59);
        float reflectionAmount=.025+.74*pow(1.-angle,4.);
        col=mix(col,reflected*1.44,reflectionAmount);
        col+=vec3(.73,.89,1.)*.36*pow(max(0.,dot(r,normalize(vec3(.63,.57,-1.)))),148.);
        col+=vec3(1.,.55,.19)*lamp*.67*pow(max(0.,dot(r,normalize(vec3(.44,1.42,-.62)-world))),132.);
        gl_FragColor=vec4(col,.79+.169*angle+.033*top);
        #include <colorspace_fragment>
      }`,
  });
  for(const k of liquidParts)for(const m of set.parts[k].children){
    m.material=coating;
    m.renderOrder=-2;
  }
}

// Raise the surface in the sloping section of the flask. The reference
// vertices stay fixed, so undoing a drop is exact even after many retries.
export function immersion(parts){
  const mesh=parts["mov-bath"].children[0], geometry=mesh.geometry;
  const pos=geometry.attributes.position, tint=geometry.attributes.pigment;
  const ref=pos.clone(), base=new T.Color().fromBufferAttribute(tint,0);
  const dyes=[0,1,2].map(i=>new T.Color().fromBufferAttribute(parts["feed"+i].children[0].geometry.attributes.pigment,0));
  const bead=new T.Mesh(new T.SphereGeometry(.0054,12,8),new T.MeshBasicMaterial());
  bead.visible=false;
  parts.bath.add(bead);
  const x=-1.075,z=-.803,low=1.125,level=1.095+.302*.403;
  const mixture=new T.Color();
  let count=[0,0,0],live=[0,0,0],drop=0,channel=0;
  return (s,dt)=>{
    let changed=false;
    for(let i=0;i<3;i++){
      const amount=s.mix[i];
      if(amount>count[i]&&dt<.3&&!s.reduced){
        drop=.31;
        channel=i;
        bead.material.color.copy(dyes[i]);
      }
      if(amount<count[i])drop=0;
      count[i]=amount;
      if(live[i]!==amount){
        live[i]+=Math.sign(amount-live[i])*Math.min(Math.abs(amount-live[i]),dt*4.7);
        changed=true;
      }
    }
    const total=live[0]+live[1]+live[2];
    const rise=.00302*total*(1+.013*total);
    if(drop){
      drop=Math.max(0,drop-dt);
      bead.position.set(x+(channel-1)*.0234,1.367-(.151-rise)*(1-drop/.31)**2,z);
      bead.scale.y=1+3*drop;
      changed=true;
    }
    bead.visible=drop>0;
    if(!changed)return false;
    mixture.copy(base).multiplyScalar(3);
    for(let i=0;i<3;i++){mixture.r+=live[i]*dyes[i].r;mixture.g+=live[i]*dyes[i].g;mixture.b+=live[i]*dyes[i].b;}
    mixture.multiplyScalar(1/(3+total));
    for(let i=0;i<pos.count;i++){
      const u=ref.getX(i)-x,v=ref.getZ(i)-z,h=ref.getY(i);
      const dy=rise*Math.min(1,Math.max(0,(h-low)/(level-low)));
      const scale=1-dy*.46/Math.max(.064,Math.hypot(u,v));
      pos.setXYZ(i,x+u*scale,h+dy,z+v*scale);
      tint.setXYZ(i,mixture.r,mixture.g,mixture.b);
    }
    pos.needsUpdate=tint.needsUpdate=true;
    geometry.computeBoundingBox();
    geometry.computeBoundingSphere();
    return true;
  };
}
