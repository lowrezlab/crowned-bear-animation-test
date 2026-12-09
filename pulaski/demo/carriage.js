import * as T from 'three';
export function buildCarriage(){
 const group=new T.Group(), unit=new T.BoxGeometry();
 const materials=new Map(), batches=new Map();
 function box(x,y,z,w,h,d,color){
  if(!materials.has(color))materials.set(color,new T.MeshStandardMaterial({color,roughness:.64}));
  if(!batches.has(color))batches.set(color,[]);
  batches.get(color).push(new T.Matrix4().makeScale(w,h,d).setPosition(x,y,z));
 }
 const steel=0x8a928c, trim=0x323d40, seat=0x477d83;
 box(0,-.03,0,7.6,.12,2.4,0x39363d);box(0,2.5,0,7.6,.09,2.4,0x9f9885);
 for(const side of [-1,1]){
  const z=side*1.04;
  box(0,.52,z,7.6,1.04,.09,steel);box(0,2.23,z,7.6,.48,.09,steel);
  for(const y of [1.05,1.98])box(0,y,z,7.6,.05,.13,trim);
  for(const x of [-3.6,-2.4,-1.2,0,1.2,2.4,3.6])box(x,1.52,z,.12,.96,.12,trim);
  for(const x of [-2.9,-1.7,1.7,2.9]){
   if(side<0 && Math.abs(x)>2)continue;
   box(x,.48,side*.92,.94,.16,.48,seat);box(x,.73,side*1.09,.94,.47,.09,seat);
   box(x,.2,side*.95,.5,.4,.25,trim);
  }
  for(const x of [-.83,.83])box(x,1.23,side*.76,.036,2.48,.036,steel);
  box(0,2.38,side*.7,6.95,.05,.13,0xffe6ac);
 }
 for(const x of [-3.77,3.77]){
  box(x,.56,0,.09,1.1,2.4,steel);box(x,2.24,0,.09,.48,2.4,steel);
  for(const z of [-.85,.85])box(x,1.53,z,.09,1,.72,steel);
 }
 // Steel kick strips, rubber aisle ribs, seat welts and the end door.
 for(let n=-8;n<=8;n++)box(0,.034,n*.065,7.45,.008,.012,0x514f4d);
 for(const side of [-1,1]){
  for(const y of [.15,.91,2.08])box(0,y,1.12*side,7.5,.023,.025,0xb0a79a);
  for(const x of [-2.9,-1.7,1.7,2.9]){
   if(side<0 && Math.abs(x)>2)continue;
   for(let rib=-3;rib<=3;rib++)box(x+rib*.105,.565,.92*side,.013,.006,.42,0x67898b);
   for(const y of [.62,.73,.84])box(x,y,1.031*side,.88,.009,.009,0x294d53);
  }
  for(const x of [-2.4,-1.2,0,1.2,2.4])box(x,1.55,side*1.11,.033,.97,.028,0x939799);
  for(const x of [-2.7,-.9,.9,2.7]){
   box(x,2.41,side*.64,1.54,.058,.16,0xe5d6b0);
   for(const edge of [-.73,.73])box(x+edge,2.38,side*.64,.035,.02,.17,trim);
  }
 }
 for(const x of [-3.68,3.68]){
  for(const z of [-.45,.45])box(x,1.1,z,.05,2.12,.04,trim);
  box(x,.72,.3,.07,.06,.15,0xaaa48b);
  for(let k=0;k<8;k++)box(x,.34+k*.036,0,.06,.017,.52,trim);
 }
 for(const [color,matrices] of batches){
  const batch=new T.InstancedMesh(unit,materials.get(color),matrices.length);
  matrices.forEach((m,i)=>batch.setMatrixAt(i,m));group.add(batch);
 }
 const warm=new T.PointLight(0xffdfab,12,8,2);warm.position.set(.1,2.19,0);group.add(warm);
 const sign=placard('PULASKI','LAST TRAIN   /   4000 W',1.35,.33);
 sign.rotation.y=-Math.PI/2;sign.position.set(3.70,2.23,0);group.add(sign);
 return group;
}
export function placard(title,line,w,h,paper=false){
 const c=document.createElement('canvas');c.width=768;c.height=192;const g=c.getContext('2d');
 g.fillStyle=paper?'#e7d8b6':'#151a1c';g.fillRect(0,0,c.width,c.height);
 g.fillStyle=paper?'#622d5d':'#ffcd81';g.font='bold 91px monospace';g.fillText(title,22,97);
 g.font='bold 40px monospace';g.fillText(line,25,160);
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;
 return new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map,side:T.DoubleSide}));
}
