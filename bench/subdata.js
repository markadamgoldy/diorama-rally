// node subdata.js <dir> <query> -> who calls bufferSubData each frame (by JS caller), while driving
const {chromium}=require('playwright');const http=require('http'),fs=require('fs'),path=require('path');
const dir=path.resolve(process.argv[2]);const qs=process.argv[3]||'';const THREE_DIR=path.resolve(__dirname,'../node_modules/three');
const srv=http.createServer((req,res)=>{let u=decodeURIComponent(req.url.split('?')[0]);let f=u.startsWith('/three/')?path.join(THREE_DIR,u.slice(7)):path.join(dir,u==='/'?'index.html':u);
 if(!fs.existsSync(f)||fs.statSync(f).isDirectory()){res.writeHead(404);return res.end();}let b=fs.readFileSync(f);if(f.endsWith('.html'))b=Buffer.from(b.toString().replace(/https:\/\/cdn\.jsdelivr\.net\/npm\/three@0\.160\.0\//g,'/three/'));
 res.writeHead(200,{'content-type':f.endsWith('.js')?'text/javascript':'text/html'});res.end(b);}).listen(0);
(async()=>{const br=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});const pg=await br.newPage({viewport:{width:393,height:739}});
 await pg.route(/fonts\./,r=>r.abort());await pg.goto(`http://localhost:${srv.address().port}/index.html${qs}`,{waitUntil:'commit'});
 await pg.waitForFunction(()=>window.__rally&&window.__warm,null,{timeout:240000});await pg.mouse.click(195,620);await pg.waitForTimeout(1500);
 const r=await pg.evaluate(async()=>{const R=window.__rally,S=R.S,T=R.dbg.THREE;window.__hold=false;if(!S.auto){const b=document.getElementById('bAuto');if(b)b.click();}
   const raf=n=>new Promise(r=>{let i=0;const f=()=>{if(++i>=n)r();else requestAnimationFrame(f);};requestAnimationFrame(f);});
   R.advance(20);await raf(5);
   // tag attributes whose version changes: wrap needsUpdate setter
   const tally={};const mark=(attr,kind)=>{const st=(new Error().stack||'').split('\n').slice(3,7).map(l=>(l.match(/at (?:new )?([\w$.<>]+)/)||[])[1]).filter(Boolean).join('<');const k=kind+' '+st;const e=tally[k]||(tally[k]={n:0,b:0});e.n++;e.b+=attr.array?attr.array.byteLength:0;};
   for(const C of [T.BufferAttribute,T.InterleavedBuffer]){const d=Object.getOwnPropertyDescriptor(C.prototype,'needsUpdate');Object.defineProperty(C.prototype,'needsUpdate',{set(v){if(v===true&&window.__tally)mark(this,(this.name||'')+(this.isInstancedBufferAttribute?'[inst]':'')+' n'+(this.count||0));d.set.call(this,v);},configurable:true});}
   const gl=R.dbg.renderer.getContext();let sd=0,sdB=0;const o=gl.bufferSubData.bind(gl);gl.bufferSubData=function(a,b,c,so,len){sd++;sdB+=len?len*(c.BYTES_PER_ELEMENT||4):((c&&c.byteLength)||0);return o.apply(null,arguments);};
   window.__tally=1;let fr=0;for(let i=0;i<60;i++){window.__hold=false;R.advance(.05);await raf(1);fr++;}window.__tally=0;
   return {perFrame:+(sd/fr).toFixed(1),kbPerFrame:+(sdB/fr/1024).toFixed(1),top:Object.entries(tally).sort((a,b)=>b[1].n-a[1].n).slice(0,14).map(([k,v])=>[+(v.n/fr).toFixed(1),+(v.b/fr/1024).toFixed(1),k])};});
 console.log(JSON.stringify(r,null,1));await br.close();srv.close();})();
