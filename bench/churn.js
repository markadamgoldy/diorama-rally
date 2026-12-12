// Usage: node churn.js <build-dir> [seconds]
// Free-running autopilot drive (adaptive systems left on). Counts how often the game resizes render targets,
// changes render scale, compiles new shaders, and how many long frames happen.
const {chromium}=require('playwright');const http=require('http'),fs=require('fs'),path=require('path');
const dir=path.resolve(process.argv[2]);const secs=+(process.argv[3]||90);
const THREE_DIR=path.resolve(__dirname,'node_modules/three');
const mime={'.html':'text/html','.js':'text/javascript','.png':'image/png','.mp4':'video/mp4'};
const srv=http.createServer((req,res)=>{let u=decodeURIComponent(req.url.split('?')[0]);let f;
  if(u.startsWith('/three/'))f=path.join(THREE_DIR,u.slice(7));else f=path.join(dir,u==='/'?'index.html':u);
  if(!fs.existsSync(f)||fs.statSync(f).isDirectory()){res.writeHead(404);return res.end();}
  let b=fs.readFileSync(f);if(f.endsWith('.html'))b=Buffer.from(b.toString().replace(/https:\/\/cdn\.jsdelivr\.net\/npm\/three@0\.160\.0\//g,'/three/'));
  res.writeHead(200,{'content-type':mime[path.extname(f)]||'application/octet-stream'});res.end(b);}).listen(0);
(async()=>{const port=srv.address().port;
 const br=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
 const pg=await br.newPage({viewport:{width:390,height:844},deviceScaleFactor:3});
 await pg.route(/fonts\.googleapis|fonts\.gstatic/,r=>r.abort());
 await pg.addInitScript(()=>{try{localStorage.setItem('drQ85','1');}catch(e){}
   const C=window.__CH={readPx:0,newRT:0};const P=WebGL2RenderingContext.prototype,o=P.readPixels;P.readPixels=function(...a){C.readPx++;return o.apply(this,a);};
   const rf=P.renderbufferStorageMultisample;P.renderbufferStorageMultisample=function(...a){C.newRT++;return rf.apply(this,a);};});
 await pg.goto(`http://localhost:${port}/index.html?seed=424242`);
 await pg.waitForFunction(()=>window.__rally&&window.__rally.dbg,null,{timeout:180000});
 await pg.waitForTimeout(3000);
 await pg.mouse.click(195,620);await pg.waitForTimeout(1500); // 'Tap to begin' releases the opening hold (taps on the button bar don't)
 await pg.evaluate(()=>{const S=window.__rally.S;window.__hold=false;if(!S.auto){const b=document.getElementById('bAuto');if(b)b.click();}});
 const r=await pg.evaluate(async secs=>{const R=window.__rally,rd=R.dbg.renderer,T=R.dbg.THREE,C=window.__CH;
   let rts=0;const os=T.WebGLRenderTarget.prototype.setSize;T.WebGLRenderTarget.prototype.setSize=function(w,h,d){if(w!==this.width||h!==this.height)rts++;return os.call(this,w,h,d);};
   let pr=0;const op=rd.setPixelRatio.bind(rd);rd.setPixelRatio=v=>{pr++;return op(v);};
   const p0=rd.info.programs.length,c0={...C};const qs=new Set(),ls=new Set();let fr=0,long=0,last=performance.now();const t0=last;
   await new Promise(res=>{const f=()=>{const n=performance.now();if(n-last>250)long++;last=n;fr++;qs.add(+R.quality.toFixed(2));ls.add(window.__lightLv);if(n-t0<secs*1000)requestAnimationFrame(f);else res();};requestAnimationFrame(f);});
   return {frames:fr,rtResizes:rts,pixelRatioSets:pr,msaaReallocs:C.newRT-c0.newRT,readPixels:C.readPx-c0.readPx,newShaders:rd.info.programs.length-p0,qualities:[...qs],lightLevels:[...ls],km:R.S?+(R.S.dist/1000).toFixed(2):null,lean:!!window.__lean};},secs);
 console.log(JSON.stringify(r));await br.close();srv.close();})();
