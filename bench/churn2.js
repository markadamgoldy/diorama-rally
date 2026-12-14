// node churn2.js <dir> <query> [toKm]  -> GL object churn along the road, and who disposes geometry
const {chromium}=require('playwright');const http=require('http'),fs=require('fs'),path=require('path');
const dir=path.resolve(process.argv[2]);const qs=process.argv[3]||'';const KM=+(process.argv[4]||2);const THREE_DIR=path.resolve(__dirname,'../node_modules/three');
const srv=http.createServer((req,res)=>{let u=decodeURIComponent(req.url.split('?')[0]);let f=u.startsWith('/three/')?path.join(THREE_DIR,u.slice(7)):path.join(dir,u==='/'?'index.html':u);
 if(!fs.existsSync(f)||fs.statSync(f).isDirectory()){res.writeHead(404);return res.end();}let b=fs.readFileSync(f);if(f.endsWith('.html'))b=Buffer.from(b.toString().replace(/https:\/\/cdn\.jsdelivr\.net\/npm\/three@0\.160\.0\//g,'/three/'));
 res.writeHead(200,{'content-type':f.endsWith('.js')?'text/javascript':'text/html'});res.end(b);}).listen(0);
(async()=>{const br=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});const pg=await br.newPage({viewport:{width:393,height:739}});
 await pg.addInitScript(()=>{const C=window.__CH={cb:0,db:0,cv:0,dv:0,bd:0,bdB:0,bs:0,bsB:0,ct:0,dt:0,ti:0};const P=WebGL2RenderingContext.prototype;
  const w=(n,fn)=>{const o=P[n];P[n]=function(...a){fn(a);return o.apply(this,a);};};
  w('createBuffer',()=>C.cb++);w('deleteBuffer',()=>C.db++);w('createVertexArray',()=>C.cv++);w('deleteVertexArray',()=>C.dv++);
  w('bufferData',a=>{C.bd++;C.bdB+=typeof a[1]==='number'?a[1]:(a[1]&&a[1].byteLength)||0;});w('bufferSubData',a=>{C.bs++;C.bsB+=(a[2]&&a[2].byteLength)||0;});
  w('createTexture',()=>C.ct++);w('deleteTexture',()=>C.dt++);w('texImage2D',()=>C.ti++);w('texSubImage2D',()=>C.ti++);
  try{localStorage.setItem('drQ85','1');localStorage.setItem('drLean','off');}catch(e){}});
 await pg.route(/fonts\./,r=>r.abort());await pg.goto(`http://localhost:${srv.address().port}/index.html${qs}`,{waitUntil:'commit'});
 await pg.waitForFunction(()=>window.__rally&&window.__warm,null,{timeout:240000});await pg.mouse.click(195,620);await pg.waitForTimeout(1500);
 const r=await pg.evaluate(async KM=>{const R=window.__rally,S=R.S,C=window.__CH,T=R.dbg.THREE;window.__hold=false;if(!S.auto){const b=document.getElementById('bAuto');if(b)b.click();}
   const D={};const who=()=>{const st=(new Error().stack||'').split('\n').slice(2,9).map(l=>(l.match(/at (?:new )?([\w$.]+)/)||[])[1]).filter(n=>n&&!/dispose|Object\.|forEach|Array/.test(n));return st.slice(0,3).join('<')||'?';};
   const gd=T.BufferGeometry.prototype.dispose;T.BufferGeometry.prototype.dispose=function(){let b=0;for(const k in this.attributes){const a=this.attributes[k];const A=a.isInterleavedBufferAttribute?a.data:a;b+=A.array?A.array.byteLength:A.count*A.itemSize*4;}if(this.index)b+=this.index.array?this.index.array.byteLength:this.index.count*4;
     const k=who();const e=D[k]||(D[k]={n:0,mb:0,attrs:0});e.n++;e.mb+=b/1048576;e.attrs+=Object.keys(this.attributes).length+(this.index?1:0);return gd.call(this);};
   const raf=n=>new Promise(r=>{let i=0;const f=()=>{if(++i>=n)r();else requestAnimationFrame(f);};requestAnimationFrame(f);});
   const rows=[];let next=.25,base={...C},sim=0;
   for(let step=0;step<2000&&S.dist/1000<KM;step++){window.__hold=false;R.advance(.25);sim+=.25;window.__light(0);await raf(2);
     if(S.dist/1000>=next){next+=.25;const d={};for(const k in C)d[k]=C[k]-base[k];base={...C};rows.push({km:+(S.dist/1000).toFixed(2),sim,...d,bdMB:+(d.bdB/1048576).toFixed(1)});sim=0;}}
   const disp=Object.entries(D).sort((a,b)=>b[1].mb-a[1].mb).slice(0,15).map(([k,v])=>[k,v.n,+v.mb.toFixed(1),v.attrs]);
   return {rows,disp};},KM);
 console.log('km  simSec  buffers+  buffers-  VAO+  VAO-  bufferData  MBuploaded  subData  tex+  tex-  texUploads');
 for(const x of r.rows)console.log([x.km,x.sim,x.cb,x.db,x.cv,x.dv,x.bd,x.bdMB,x.bs,x.ct,x.dt,x.ti].join('\t'));
 console.log('\ngeometry disposed by caller (count, MB, buffers):');for(const x of r.disp)console.log(x.join('\t'));
 await br.close();srv.close();})();
