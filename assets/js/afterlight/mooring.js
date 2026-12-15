import * as T from "../../vendor/three.module.min.js";

// Track both attachment points. The launch takes everyone aboard, so the
// packet at the winter buoy has no helmsman or running lights.
export function rigMooring(surface,boat,sky){
  const buoy=new T.Group();
  buoy.name="winter-buoy";
  surface.add(buoy);
  const profile=[
    [.025,-.318],[.193,-.173],[.346,-.101],[.358,.059],
    [.346,.096],[.318,.153],[.166,.274],[.121,.311],
    [.119,.335],[.073,.355],[.065,.661],[.128,.679],
    [.128,.726],[.113,.754],[.094,.801],[.067,.862],[.003,.879],
  ].map(([x,y])=>new T.Vector2(x,y));
  const shell=new T.ShaderMaterial({
    uniforms:{sky:{value:sky}},
    vertexShader:`
      varying vec3 world,axis;
      varying float h;
      void main(){
        vec4 p=modelMatrix*vec4(position,1.);
        world=p.xyz;h=position.y;
        axis=mat3(modelMatrix)*normal;
        gl_Position=projectionMatrix*viewMatrix*p;
      }`,
    fragmentShader:`
      varying vec3 world,axis;
      varying float h;
      uniform sampler2D sky;
      void main(){
        vec3 n=normalize(axis);
        vec3 r=reflect(normalize(world-cameraPosition),n);
        vec2 uv=vec2(.45+atan(r.x,r.z)/6.283,.56+.4*r.y);
        vec3 reflectance=texture2D(sky,uv,1.5).rgb;
        vec3 paint=h<.027?vec3(.043,.027,.015):
          h>.328&&h<.69?vec3(.47,.46,.39):vec3(.94,.071,.011);
        vec3 col=paint*(.205+.3*max(0.,dot(n,vec3(.33,.67,.4))))+.38*reflectance;
        if(h>.736)col=vec3(1.35,.31,.074);
        gl_FragColor=vec4(col,1.);
        #include <colorspace_fragment>
      }`,
  });
  buoy.add(new T.Mesh(new T.LatheGeometry(profile,30),shell));
  const eye=new T.Mesh(new T.TorusGeometry(.091,.022,8,20),new T.MeshBasicMaterial({color:0x433328}));
  eye.position.set(-.139,.321,.008);
  buoy.add(eye);
  const turns=6,segments=11;
  const rope=new T.BufferGeometry();
  const pos=new T.BufferAttribute(new Float32Array((segments+1)*turns*3),3);
  const indices=[];
  for(let i=0;i<segments;i++){
    for(let j=0;j<turns;j++){
      const a=i*turns+j,b=i*turns+(j+1)%turns;
      indices.push(a,b,a+turns,b,b+turns,a+turns);
    }
  }
  rope.setAttribute("position",pos);
  rope.setIndex(indices);
  const line=new T.Mesh(rope,new T.MeshBasicMaterial({color:0x978469,side:T.DoubleSide}));
  line.frustumCulled=false;
  line.name="mooring-line";
  surface.add(line);
  const cleat=new T.Vector3(),ring=new T.Vector3(),point=new T.Vector3();
  return (time,wave)=>{
    const x=4.272+.048*Math.sin(time),z=.179+.1*Math.sin(time*.571);
    buoy.position.set(x,wave(x,z,time),z);
    buoy.rotation.set(.11*Math.sin(time*2.41),0,.067*Math.sin(time*1.68));
    ring.copy(eye.position).applyQuaternion(buoy.quaternion).add(buoy.position);
    cleat.set(2.579,1.018,.571).multiply(boat.scale).applyQuaternion(boat.quaternion).add(boat.position);
    for(let i=0;i<=segments;i++){
      const t=i/segments;
      point.lerpVectors(cleat,ring,t);
      point.y-=t*(1-t)*(.66+.119*Math.sin(time*1.93));
      for(let j=0;j<turns;j++){
        const a=j*2*Math.PI/turns;
        pos.setXYZ(i*turns+j,point.x,point.y+.017*Math.cos(a),point.z+.017*Math.sin(a));
      }
    }
    pos.needsUpdate=true;
  };
}
