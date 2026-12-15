// The opal diffuser is several millimetres below the polished top glass.
// Offset the illumination by the refracted sight line, while leaving the
// engraved axis and the small room reflection on the near surface.
export function fieldLens(T,roomReflection){
  return new T.ShaderMaterial({
    uniforms:{room:roomReflection??{value:null},optics:{value:new T.Vector4()}},
    vertexShader:`
      varying vec2 disk;
      varying vec3 world;
      void main(){
        disk=uv*2.-1.;
        vec4 p=modelMatrix*vec4(position,1.);
        world=p.xyz;
        gl_Position=projectionMatrix*viewMatrix*p;
      }`,
    fragmentShader:`
      uniform vec4 optics;
      uniform samplerCube room;
      varying vec2 disk;
      varying vec3 world;
      float groove(float d){
        float w=max(fwidth(d),.001);
        return 1.-smoothstep(.002,.008+w,abs(d));
      }
      void main(){
        vec3 v=normalize(cameraPosition-world);
        vec3 n=normalize(vec3(.037*disk.x,1.,-.037*disk.y));
        vec3 r=reflect(-v,n);
        vec3 t=refract(-v,n,1./1.538);
        vec2 base=disk+vec2(t.x,-t.z)*.18;
        float radius=length(base);
        float pupil=length(disk);
        float iris=1.-smoothstep(.835,.961,radius);
        float attenuation=clamp(1.-.32*radius*radius,.59,1.);
        vec3 lamp=vec3(.93,1.,.965);
        if(optics.w>=0.)lamp=optics.w<.5?vec3(.93,1.,.98):
          optics.w<1.5?vec3(.866,.972,1.):vec3(.989,.936,.782);
        vec3 col=vec3(.0025,.005,.007)+iris*lamp*attenuation*optics.y;
        float fresnel=.036+.91*pow(1.-clamp(dot(n,v),0.,1.),5.);
        vec3 lab=textureCube(room,vec3(-r.x,r.y,r.z),.65).rgb;
        col+=lab*(.117+fresnel);
        // A reflection of the desk shade on the slightly convex glass.
        vec3 light=normalize(vec3(.64,1.42,-.78)-world);
        float dotLight=clamp(dot(light,r),0.,1.);
        col+=optics.z*vec3(1.,.691,.359)*(.12*pow(dotLight,37.)+.42*pow(dotLight,195.));
        float axis=dot(disk,vec2(cos(optics.x),-sin(optics.x)));
        float dash=groove(axis)*smoothstep(.37,.67,pupil);
        float rim=groove(pupil-.934)*.38+groove(pupil-.978)*.75;
        col=mix(col,vec3(.53,.46,.29),.79*dash+.4*rim);
        col*=1.-.48*smoothstep(.976,1.,pupil);
        gl_FragColor=vec4(col,1.);
        #include <colorspace_fragment>
      }`,
  });
}
