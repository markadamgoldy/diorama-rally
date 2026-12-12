// Usage: node bench.js <dir-with-index.html> [seconds] [label]
// Serves the build locally (three from node_modules), turns autopilot on, and counts GPU work per frame.
const {chromium}=require('playwright');const http=require('http'),fs=require('fs'),path=require('path');
const dir=path.resolve(process.argv[2]);const secs=+(process.argv[3]||20);const qs=process.argv[4]||'';
const THREE_DIR=path.resolve(__dirname,'node_modules/three');
const mime={'.html':'text/html','.js':'text/javascript','.png':'image/png','.mp4':'video/mp4','.json':'application/json'};
const srv=http.createServer((req,res)=>{let u=decodeURIComponent(req.url.split('?')[0]);let f;
  if(u.startsWith('/three/'))f=path.join(THREE_DIR,u.slice(7));else f=path.join(dir,u==='/'?'index.html':u);
  if(!fs.existsSync(f)||fs.statSync(f).isDirectory()){res.writeHead(404);return res.end();}
  let b=fs.readFileSync(f);if(f.endsWith('.html'))b=Buffer.from(b.toString().replace(/https:\/\/cdn\.jsdelivr\.net\/npm\/three@0\.160\.0\//g,'/three/'));
  res.writeHead(200,{'content-type':mime[path.extname(f)]||'application/octet-stream'});res.end(b);}).listen(0);
(async()=>{const port=srv.address().port;
 const br=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
 const pg=await br.newPage({viewport:{width:390,height:844},deviceScaleFactor:3});
 const errs=[];pg.on('pageerror',e=>errs.push(String(e)));
 await pg.route(/fonts\.googleapis|fonts\.gstatic/,r=>r.abort());
 await pg.addInitScript(()=>{const C={draw:0,tri:0,inst:0,fb:0,prog:0,tex:0};window.__C=C;
  for(const P of [WebGL2RenderingContext.prototype]){
   const w=(n,fn)=>{const o=P[n];P[n]=function(...a){fn(a);return o.apply(this,a);};};
   w('drawElements',a=>{C.draw++;C.tri+=a[1]/3;});w('drawArrays',a=>{C.draw++;C.tri+=a[2]/3;});
   w('drawElementsInstanced',a=>{C.draw++;C.inst+=a[4];C.tri+=a[1]/3*a[4];});w('drawArraysInstanced',a=>{C.draw++;C.inst+=a[3];C.tri+=a[2]/3*a[3];});
   w('bindFramebuffer',a=>{C.fb++;});w('useProgram',a=>{C.prog++;});w('texImage2D',a=>{C.tex++;});}
  try{localStorage.setItem('drQ85','1');}catch(e){}});
 const t0=Date.now();await pg.goto(`http://localhost:${port}/index.html${qs}`);
 await pg.waitForFunction(()=>window.__rally&&window.__rally.dbg,null,{timeout:120000});
 const loadMs=Date.now()-t0;
 await pg.waitForTimeout(3000);
 await pg.mouse.click(195,620);await pg.waitForTimeout(1500); // 'Tap to begin' releases the opening hold (taps on the button bar don't)
 await pg.evaluate(()=>{const S=window.__rally.S;window.__hold=false;if(!S.auto){const b=document.getElementById('bAuto');if(b)b.click();}});
 await pg.waitForTimeout(4000);
 const r=await pg.evaluate(async secs=>{const C=window.__C;const s0={...C};let fr=0;const js0=performance.now();const T=[];
   await new Promise(res=>{let last=performance.now();const f=()=>{const n=performance.now();T.push(n-last);last=n;fr++;if(n-js0<secs*1000)requestAnimationFrame(f);else res();};requestAnimationFrame(f);});
   const d={};for(const k in C)d[k]=(C[k]-s0[k])/fr;
   const rd=window.__rally.dbg.renderer;T.sort((a,b)=>a-b);
   return {frames:fr,medianMs:T[T.length>>1],perFrame:d,quality:window.__rally.quality,programs:rd.info.programs.length,geometries:rd.info.memory.geometries,textures:rd.info.memory.textures,heapMB:performance.memory?performance.memory.usedJSHeapSize/1e6:null};},secs);
 console.log(JSON.stringify({loadMs,...r,errors:errs.slice(0,5)},null,1));
 await pg.screenshot({path:path.join(__dirname,'shot-'+path.basename(dir)+'.png')});
 await br.close();srv.close();})();
