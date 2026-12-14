// Usage: node lateshaders.js <build-dir> <seed> [km]
// Lists the shader programs compiled AFTER the load-time warm-up, by fast-forwarding autopilot along the road.
const {chromium}=require('playwright');const http=require('http'),fs=require('fs'),path=require('path');
const dir=path.resolve(process.argv[2]);const seed=process.argv[3]||'424242';const KM=+(process.argv[4]||5);
const THREE_DIR=path.resolve(__dirname,'../node_modules/three');
const mime={'.html':'text/html','.js':'text/javascript','.png':'image/png','.mp4':'video/mp4'};
const srv=http.createServer((req,res)=>{let u=decodeURIComponent(req.url.split('?')[0]);let f;
  if(u.startsWith('/three/'))f=path.join(THREE_DIR,u.slice(7));else f=path.join(dir,u==='/'?'index.html':u);
  if(!fs.existsSync(f)||fs.statSync(f).isDirectory()){res.writeHead(404);return res.end();}
  let b=fs.readFileSync(f);if(f.endsWith('.html'))b=Buffer.from(b.toString().replace(/https:\/\/cdn\.jsdelivr\.net\/npm\/three@0\.160\.0\//g,'/three/'));
  res.writeHead(200,{'content-type':mime[path.extname(f)]||'application/octet-stream'});res.end(b);}).listen(0);
(async()=>{const port=srv.address().port;
 const br=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
 const pg=await br.newPage({viewport:{width:390,height:844},deviceScaleFactor:1});
 const errs=[];pg.on('pageerror',e=>errs.push(String(e).slice(0,200)));
 await pg.route(/fonts\.googleapis|fonts\.gstatic/,r=>r.abort());
 await pg.addInitScript(()=>{try{localStorage.setItem('drQ85','1');}catch(e){}});
 await pg.goto(`http://localhost:${port}/index.html?seed=${seed}${process.argv[5]||""}`,{waitUntil:'commit'});
 await pg.waitForFunction(()=>window.__rally&&window.__rally.dbg&&window.__warm,null,{timeout:240000});
 await pg.mouse.click(195,620);await pg.waitForTimeout(1500);
 await pg.evaluate(()=>{const S=window.__rally.S;window.__hold=false;if(!S.auto){const b=document.getElementById('bAuto');if(b)b.click();}});
 const r=await pg.evaluate(async KM=>{const R=window.__rally,rd=R.dbg.renderer;
   const raf=n=>new Promise(r=>{let i=0;const f=()=>{if(++i>=n)r();else requestAnimationFrame(f);};requestAnimationFrame(f);});
   await raf(10);
   const key=p=>p.cacheKey||p.name;const seen=new Set(rd.info.programs.map(key));const warm={...window.__warm};
   const late=[];const S=R.S;let lastKm=-1,stuck=0;
   for(let step=0;step<400;step++){
     R.advance(2);await raf(4);
     const km=S?S.dist/1000:0;
     for(const p of rd.info.programs){const k=key(p);if(!seen.has(k)){seen.add(k);late.push({km:+km.toFixed(2),name:p.name,key:String(k)});}}
     if(km>=KM)break; if(Math.abs(km-lastKm)<0.001){if(++stuck>20)break;}else stuck=0; lastKm=km;}
   const all=rd.info.programs.map(p=>String(key(p))).filter(k=>/KIND_ROCK|toon|^depth/.test(k));return {all,warm,km:S?+(S.dist/1000).toFixed(2):null,programsNow:rd.info.programs.length,late};},KM);
 console.log(JSON.stringify({...r,errors:errs.slice(0,5)},null,1));await br.close();srv.close();})();
