// Usage: node breakdown.js <build-dir> [light=0] [quality=0.6]
// Loads the build on seed 424242, pins detail (light level, render scale), freezes the car at the start,
// and breaks the per-frame GPU work down by object/material and by render target.
const {chromium}=require('playwright');const http=require('http'),fs=require('fs'),path=require('path');
const dir=path.resolve(process.argv[2]);const LIGHT=+(process.argv[3]??0);const Q=+(process.argv[4]??0.6);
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
 await pg.addInitScript(()=>{try{localStorage.setItem('drQ85','1');}catch(e){}});
 await pg.goto(`http://localhost:${port}/index.html?seed=424242`);
 await pg.waitForFunction(()=>window.__rally&&window.__rally.dbg,null,{timeout:180000});
 await pg.waitForTimeout(6000);
 const out=await pg.evaluate(async([LIGHT,Q])=>{const R=window.__rally,rd=R.dbg.renderer;
   const natural={light:window.__lightLv,q:R.quality,lodS:window.__lodS,groveBB:window.__groveBB};
   window.__hold=true;window.__light(LIGHT);R.setQuality(Q);
   const raf=n=>new Promise(r=>{let i=0;const f=()=>{if(++i>=n)r();else requestAnimationFrame(f);};requestAnimationFrame(f);});
   await raf(30);
   const agg={},rts={};let on=false,frames=0;const orig=rd.renderBufferDirect.bind(rd);
   rd.renderBufferDirect=function(cam,scene,geo,mat,obj,group){if(on){
      const inst=obj.isInstancedMesh?obj.count:(Number.isFinite(geo.instanceCount)?geo.instanceCount:1);
      const ic=group?group.count:(geo.index?geo.index.count:(geo.attributes.position?geo.attributes.position.count:0));
      const dr=geo.drawRange&&Number.isFinite(geo.drawRange.count)?Math.min(ic,geo.drawRange.count):ic;
      const tri=(obj.isPoints?dr:dr/3)*inst;
      const kind=(mat.defines&&Object.keys(mat.defines).find(k=>/^KIND_/.test(k)))||'';
      const key=(obj.name||obj.type)+' | '+(mat.name||mat.type)+(kind?' '+kind:'');
      const a=agg[key]||(agg[key]={draws:0,inst:0,tri:0});a.draws++;a.inst+=inst;a.tri+=tri;
      const t=rd.getRenderTarget();const rk=t?`${t.width}x${t.height}${t.samples?' msaa'+t.samples:''}`:'screen';
      const b=rts[rk]||(rts[rk]={draws:0,tri:0});b.draws++;b.tri+=tri;}
     return orig(cam,scene,geo,mat,obj,group);};
   on=true;const N=8;for(let i=0;i<N;i++){await raf(1);frames++;}on=false;rd.renderBufferDirect=orig;
   for(const k in agg){for(const m in agg[k])agg[k][m]=Math.round(agg[k][m]/frames);}
   for(const k in rts){for(const m in rts[k])rts[k][m]=Math.round(rts[k][m]/frames);}
   const tot=Object.values(agg).reduce((s,a)=>({draws:s.draws+a.draws,inst:s.inst+a.inst,tri:s.tri+a.tri}),{draws:0,inst:0,tri:0});
   return {natural,pinned:{light:window.__lightLv,q:R.quality,lodS:window.__lodS,groveBB:window.__groveBB},km:+(R.dbg.S?R.dbg.S.dist/1000:-1),tot,rts,agg};},[LIGHT,Q]);
 console.log(JSON.stringify(out));await br.close();srv.close();})();
