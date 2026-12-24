import * as T from "../../vendor/three.module.min.js";

// Take one copy after the opaque pass for all the thin-walled vessels.
// The screen-space offset approximates a pair of air/glass boundaries.
// No need to render the entire station a second time for transmission.
export function glazing(set,names=["borosilicate"]) {
  const size=new T.Vector2(),origin=new T.Vector2();
  const uniforms={
    reflection:set.uniforms.roomReflection,
    colour:{value:null},size:{value:size},lamp:set.uniforms.lamp,
    moving:{value:0}
  };
  const material=new T.ShaderMaterial({
    uniforms,transparent:true,depthWrite:false,
    vertexShader:`
      varying vec3 world;
      varying vec3 axis;
      void main(){
        vec4 p=modelMatrix*vec4(position,1.);
        world=p.xyz;
        #ifdef PORTHOLE
        // A nearly flat pane. Its stored normals are too coarse to show the
        // slight dome without steps, so work it out from the place.
        axis=normalize(mat3(modelMatrix)*vec3((position.xy-vec2(0.,1.690))*.16*sign(normal.z),sign(normal.z)));
        #else
        axis=normalize(mat3(modelMatrix)*normal);
        #endif
        gl_Position=projectionMatrix*viewMatrix*p;
      }`,
    fragmentShader:`
      uniform samplerCube reflection;
      uniform sampler2D colour;
      uniform vec2 size;
      uniform float moving,lamp;
      varying vec3 world;
      varying vec3 axis;
      void main(){
        vec3 v=normalize(cameraPosition-world);
        vec3 n=normalize(axis);
        vec3 r=reflect(-v,n);
        float grazing=1.-clamp(dot(n,v),0.,1.);
        // Upright walls seen from above lie almost edge-on to the eye all over.
        // Judge their bright edge by the outline of the vessel instead, or a
        // full beaker turns to blue porcelain.
        float upright=smoothstep(.75,.97,length(n.xz));
        float outline=1.-abs(dot(normalize(n.xz+1e-5),normalize(v.xz+1e-5)));
        grazing=mix(grazing,outline,upright*.8);
        float fresnel=.047+.91*pow(grazing,3.7);
        vec3 reflected=textureCube(reflection,vec3(-r.x,r.y,r.z)).rgb;
        vec3 nv=mat3(viewMatrix)*n;
        float range=length(cameraPosition-world);
        vec2 centre=gl_FragCoord.xy/size;
        vec2 offset=nv.xy*vec2(size.y/size.x,1.)*(.005+.023*grazing*grazing)/max(.75,range);
        vec3 thru=vec3(.38,.48,.51);
        if(moving<.5){
          vec2 uv=clamp(centre-offset,.001,.999);
          thru=texture2D(colour,uv).rgb;
          // The copied default framebuffer holds display-referred colours.
          thru*=thru;
        }
        vec3 rim=vec3(.19,.48,.51)*smoothstep(.63,.98,grazing);
        rim=mix(rim,thru*1.25+.03,.55);
        float white=pow(max(0.,dot(r,normalize(vec3(.14,.33,-1.)))),91.);
        float strip=pow(max(0.,dot(normalize(r.xz),normalize(vec2(-.69,-1.)))),230.)*smoothstep(-.54,.11,r.y);
        float tungsten=pow(max(0.,dot(r,normalize(vec3(.57,1.44,-.74)-world))),88.);
        #ifdef PORTHOLE
        // Flat glass shows a lamp as a small sharp point, and only in its own room.
        float inside=step(world.z,3.6);
        tungsten=pow(tungsten,7.)*.55*inside;white*=.35*inside;strip=0.;
        #endif
        vec3 caustic=vec3(1.,.46,.12)*tungsten*lamp*1.73+vec3(.62,.85,1.)*(white+strip)*.63;
        vec3 c=mix(thru*vec3(.89,.974,.98),reflected*1.9+rim,fresnel)+caustic+.012*reflected;
        gl_FragColor=vec4(sqrt(max(c,vec3(0.))),moving>.5?.22+fresnel*.6:.94);
      }`
  });
  const porthole=material.clone();
  porthole.uniforms=uniforms;porthole.defines={PORTHOLE:1};
  let buffer=null,copied=-1;
  for(const name of names)for(const mesh of set.parts[name]?.children??[]){
    mesh.material=/^mov-/.test(name)?porthole:material;
    mesh.renderOrder=-1;
    mesh.onBeforeRender=renderer=>{
      renderer.getDrawingBufferSize(size);
      if(uniforms.moving.value||copied===renderer.info.render.frame)return;
      copied=renderer.info.render.frame;
      if(!buffer||buffer.image.width!==size.x||buffer.image.height!==size.y){
        buffer?.dispose();
        buffer=new T.FramebufferTexture(size.x,size.y);
        buffer.minFilter=buffer.magFilter=T.LinearFilter;
        uniforms.colour.value=buffer;
      }
      renderer.copyFramebufferToTexture(origin,buffer);
    };
  }
  return fast=>{uniforms.moving.value=+fast};
}
