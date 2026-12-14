// node shot.js <dir> <query> <out.png> -> drives 15 s, holds, pins light 0 / q 0.6 / noon, counts MSAA copy-outs per frame, screenshots
const {chromium}=require('playwright');const http=require('http'),fs=require('fs'),path=require('path');
const dir=path.resolve(process.argv[2]);const qs=process.argv[3]||'';const out=process.argv[4];const THREE_DIR=path.resolve(__dirname,'../node_modules/three');
const srv=http.createServer((req,res)=>{let u=decodeURIComponent(req.url.split('?')[0]);let f=u.startsWith('/three/')?path.join(THREE_DIR,u.slice(7)):path.join(dir,u==='/'?'index.html':u);
 if(!fs.existsSync(f)||fs.statSync(f).isDirectory()){res.writeHead(404);return res.end();}let b=fs.readFileSync(f);if(f.endsWith('.html'))b=Buffer.from(b.toString().replace(/https:\/\/cdn\.jsdelivr\.net\/npm\/three@0\.160\.0\//g,'/three/'));
 res.writeHead(200,{'content-type':f.endsWith('.js')?'text/javascript':'text/html'});res.end(b);}).listen(0);
(async()=>{const br=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});const pg=await br.newPage({viewport:{width:390,height:844}});
 const errs=[];pg.on('pageerror',e=>errs.push('page: '+String(e).slice(0,200)));pg.on('console',m=>{if(m.type()==='error'&&!/mp4|404|fonts/.test(m.text()))errs.push('console: '+m.text().slice(0,300));});
 await pg.addInitScript(()=>{const P=WebGL2RenderingContext.prototype;window.__BC={blit:0,inv:0};const b=P.blitFramebuffer;P.blitFramebuffer=function(){window.__BC.blit++;return b.apply(this,arguments);};const i=P.invalidateFramebuffer;P.invalidateFramebuffer=function(){window.__BC.inv++;return i.apply(this,arguments);};});
 await pg.route(/fonts\./,r=>r.abort());await pg.goto(`http://localhost:${srv.address().port}/index.html${qs}`,{waitUntil:'commit'});
 await pg.waitForFunction(()=>window.__rally&&window.__warm,null,{timeout:240000});await pg.mouse.click(195,620);await pg.waitForTimeout(1500);
 const r=await pg.evaluate(async()=>{const R=window.__rally;const raf=n=>new Promise(r=>{let i=0;const f=()=>{if(++i>=n)r();else requestAnimationFrame(f);};requestAnimationFrame(f);});
   window.__hold=false;R.advance(15);window.__hold=true;window.__light(0);R.setQuality(.6);R.setTime(.5);await raf(30);
   const b0=window.__BC.blit,i0=window.__BC.inv;await raf(10);
   return {km:+(R.S.dist/1000).toFixed(2),blitsPerFrame:(window.__BC.blit-b0)/10,invPerFrame:(window.__BC.inv-i0)/10,hdr:document.title};});
 await pg.evaluate(()=>{window.__rally.advance&&0;});
 const c=await pg.$('canvas');await c.screenshot({path:out});
 console.log(JSON.stringify({qs,...r,errors:errs.slice(0,6)}));await br.close();srv.close();})();
