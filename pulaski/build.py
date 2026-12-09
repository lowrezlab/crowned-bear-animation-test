from pathlib import Path
import subprocess,base64,json
root=Path(__file__).resolve().parent
demo=root/'demo'
game=(demo/'game.js').read_text()
i=game.index('const renderer')
game=game[:i]+'(async()=>{\n'+game[i:]+"\n})().catch(e=>{document.querySelector('#status').textContent='Could not open Pulaski. '+e.message;console.error(e)})"
i=game.index('const [station,model]')
game=game[:i]+"""const [station,model]=await Promise.all(['station','bear'].map(id=>{
 const bytes=Uint8Array.from(atob(document.getElementById(id).textContent), c=>c.charCodeAt(0));
 return loader.parseAsync(bytes.buffer,'');
}));
"""+game[game.index('scene.add(station.scene);'):]
game=game.replace("await fetch('./bear-run.json').then(r=>r.json())",json.dumps(json.loads((demo/'bear-run.json').read_text())))
import shutil
exe=shutil.which('esbuild') or None
if not exe:raise SystemExit('Install esbuild and add it to PATH before building.')
bundle=subprocess.run([exe,'--bundle','--minify','--format=iife','--alias:three=./vendor/three/build/three.module.min.js'],cwd=demo,input=game,text=True,stdout=subprocess.PIPE,check=True).stdout
html=(demo/'index.html').read_text().split('<script type="importmap">')[0]
for id in ['station','bear']:
 html+=f'<script id="{id}" type="application/octet-stream">'+base64.b64encode((demo/(('station-v4' if id=='station' else 'bear-run')+'.glb')).read_bytes()).decode()+'</script>\n'
out=root/'Play Pulaski.html'
out.write_text(html+'<script>'+bundle.replace('</script','<\\/script')+'</script></html>')
