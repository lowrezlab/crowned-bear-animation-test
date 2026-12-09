export function tuneRadio() {
 const song=document.querySelector('#record'), host=document.querySelector('#host');
 const dial=document.querySelector('#dial'), volume=document.querySelector('#volume'), meter=document.querySelector('#signal');
 let ctx, filter, gain, master, bed, muted=false, started=false, previous='';
 function start(){
  if(started || !song.src || !host.src)return;
  if(!ctx){
   ctx=new AudioContext();filter=ctx.createBiquadFilter();filter.type='lowpass';filter.Q.value=.45;
   gain=ctx.createGain();master=ctx.createGain();bed=ctx.createGain();bed.gain.value=.14;
   ctx.createMediaElementSource(song).connect(bed).connect(filter);
   ctx.createMediaElementSource(host).connect(filter);
   filter.connect(gain).connect(master).connect(ctx.destination);
   master.gain.value=Number(volume.value);
   if(location.hash==='#radio-check'){
    const meter=ctx.createAnalyser();master.connect(meter);const values=new Float32Array(512);
    setInterval(()=>{meter.getFloatTimeDomainData(values);console.info('WPLK QA '+JSON.stringify({song:song.currentTime,host:host.currentTime,ended:host.ended,bed:bed.gain.value,hz:filter.frequency.value,rms:Math.sqrt(values.reduce((a,v)=>a+v*v,0)/values.length),pose:document.body.dataset.pose,car:document.querySelector('#signal').textContent}))},1500);
    addEventListener('keydown',e=>{if(e.code==='KeyL')song.currentTime=song.duration-1});
   }
   host.onended=()=>bed.gain.setTargetAtTime(1,ctx.currentTime,.32);
  }
  started=true;
  Promise.all([ctx.resume(),song.play(),host.play()]).catch(()=>{started=false;dial.textContent='Retry radio'});
  dial.textContent='Mute';
 }
 const tracks=document.querySelector('#tracks');
 tracks.onchange=()=>{
  const files=Array.from(tracks.files);
  const music=files.find(f=>f.name.toLowerCase()==='twista.mp3');
  const intro=files.find(f=>f.name.toLowerCase()==='host.m4a');
  if(!music||!intro){dial.textContent='Select twista.mp3 and host.m4a';return}
  song.src=URL.createObjectURL(music);host.src=URL.createObjectURL(intro);start();
 };
 dial.onclick=()=>{if(!song.src){tracks.click();return}if(!started){start();return}muted=!muted;master.gain.setTargetAtTime(muted?0:Number(volume.value),ctx.currentTime,.05);dial.textContent=muted?'Unmute':'Mute'};
 volume.oninput=()=>{if(ctx&&!muted)master.gain.setTargetAtTime(+volume.value,ctx.currentTime,.05)};
 for(const kind of ['pointerdown','keydown'])window.addEventListener(kind,e=>{if(!e.target.closest?.('#radio'))start()});
 return (x,z,inside)=>{
  const strength=Math.exp(-Math.hypot((x-1)*.23,(z-.35)*.65));
  const label=inside?'Car speaker':strength>.63?'Clear signal':strength>.28?'Fringe signal':'Weak signal';
  if(label!==previous){meter.textContent=label;previous=label}
  if(!ctx)return;
  filter.frequency.setTargetAtTime(inside?6300:700+15500*strength**2,ctx.currentTime,.15);
  gain.gain.setTargetAtTime(inside?.85:.24+.76*strength,ctx.currentTime,.18);
 };
}
