import * as T from 'three';
export const doors=[-2.7,2.7],platformEdge=2.22,aisle=4.2;
export function fitDoors(car,cabin){
 const leaves=[],offset={value:0};
 // Cut the original pressed-steel skin and the interior lining at the same jambs.
 function cut(mesh){
  if(!mesh.isMesh)return;
  const clone=source=>{
   const mat=source.clone();
   mat.onBeforeCompile=s=>{
    s.uniforms.trainX=offset;
    s.vertexShader='varying vec3 doorwayPos;\n'+s.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
     vec4 doorVertex=vec4(transformed,1.);
     #ifdef USE_INSTANCING
     doorVertex=instanceMatrix*doorVertex;
     #endif
     doorwayPos=(modelMatrix*doorVertex).xyz;`);
    s.fragmentShader='uniform float trainX; varying vec3 doorwayPos;\n'+s.fragmentShader.replace('#include <clipping_planes_fragment>',`#include <clipping_planes_fragment>
     if(abs(abs(doorwayPos.x-trainX)-2.7)<.72 && doorwayPos.z<3.47 && doorwayPos.y>.035 && doorwayPos.y<2.30) discard;`);
   };
   return mat;
  };
  mesh.material=Array.isArray(mesh.material)?mesh.material.map(clone):clone(mesh.material);
 }
 cabin.traverse(cut);
 for(const part of car.children){
  const {x,z}=part.position;
  if(z>2.8 && z<3.15 && Math.abs(Math.abs(x)-2.7)<.36){
   const side=Math.sign(x-Math.sign(x)*2.7);
   if(Math.abs(Math.abs(x)-2.7)<.05){part.visible=false;continue}
   part.scale.x*=1.57;
   const rest=Math.sign(x)*2.7+side*.36;
   leaves.push({part,rest,side});part.position.x=rest;part.position.z-=.075;
  }else part.traverse(cut);
 }
 for(const x of doors){
  const sill=new T.Mesh(new T.BoxGeometry(1.44,.045,.55),new T.MeshStandardMaterial({color:0xb1a69b}));
  sill.position.set(x,.008,2.82);car.add(sill);
 }
 return openness=>{offset.value=car.position.x;for(const {part,rest,side} of leaves)part.position.x=rest+side*.74*openness};
}
// One continuous circuit. The offstage turnaround stays in the same world coordinates.
export function servicePose(t){
 if(t<4)return {phase:'Braking',x:-.625*(4-t)**2,open:0};
 if(t<5)return {phase:'Opening',x:0,open:t-4};
 if(t<20)return {phase:'Doors open',x:0,open:1};
 if(t<21)return {phase:'Closing',x:0,open:21-t};
 if(t<25)return {phase:'Departing',x:.625*(t-21)**2,open:0};
 const a=(t-25)/12*Math.PI*2;
 return {phase:'Night loop',x:10*Math.cos(a)+5*12/(2*Math.PI)*Math.sin(a)-20*(t-25)/12+20*Math.sin(a)/(2*Math.PI),open:0};
}
