import * as T from 'three';
export function brakeSpray(scene){
 const count=640,positions=new Float32Array(count*9),colors=new Float32Array(count*9);
 const wheels=[-3.02,-2.18,2.18,3.02];
 const samples=Array.from({length:count},(_,i)=>{
  const r=Math.random,color=new T.Color(1,.3+.67*r(),.06+.24*r());
  for(let j=0;j<3;j++)color.toArray(colors,i*9+j*3);
  return {wheel:wheels[i%4],delay:r(),life:.14+.32*r(),speed:2+7*r(),up:1.2+4.4*r(),side:1.1+2.8*r()};
 });
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.BufferAttribute(positions,3).setUsage(T.DynamicDrawUsage));
 g.setAttribute('color',new T.BufferAttribute(colors,3));
 const mesh=new T.Mesh(g,new T.MeshBasicMaterial({vertexColors:true,blending:T.AdditiveBlending,transparent:true,depthWrite:false,side:T.DoubleSide,toneMapped:false}));
 mesh.name='Brake spray';mesh.frustumCulled=false;scene.add(mesh);
 return (state,time)=>{
  mesh.visible=state.phase==='Braking';
  if(!mesh.visible)return;
  mesh.position.set(state.x,-.423,3.45);
  const strength=Math.min(1,(4-time)*1.8);
  for(let i=0;i<count;i++){
   const p=samples[i],age=(time+p.delay*p.life)%p.life,k=i*9;
   const tail=Math.max(0,age-.04);
   for(let j=0;j<3;j++){
    const a=j===2?tail:age,at=k+3*j;
    positions[at]=p.wheel-p.speed*a*strength;
    positions[at+1]=Math.max(0,p.up*a-4*a*a)*strength+(j===0?.012:j===1?-.012:0)*strength;
    positions[at+2]=-p.side*a*strength;
   }
  }
  g.attributes.position.needsUpdate=true;
 };
}
