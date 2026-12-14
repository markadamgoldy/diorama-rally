// Usage: node mem.js <build-dir> <seed> <skyseed> [toKm=1.0]
// Live GL buffer MB / texture+renderbuffer MB along the road, and at the end a breakdown of geometry bytes by scene group.
const {chromium}=require('playwright');const http=require('http'),fs=require('fs'),path=require('path');
const [,,d,seed,skyseed,toKm]=process.argv;const dir=path.resolve(d);const KM=+(toKm||1.0);
const THREE_DIR=path.resolve(__dirname,'../node_modules/three');
const srv=http.createServer((req,res)=>{let u=decodeURIComponent(req.url.split('?')[0]);let f=u.startsWith('/three/')?path.join(THREE_DIR,u.slice(7)):path.join(dir,u==='/'?'index.html':u);
 if(!fs.existsSync(f)||fs.statSync(f).isDirectory()){res.writeHead(404);return res.end();}let b=fs.readFileSync(f);if(f.endsWith('.html'))b=Buffer.from(b.toString().replace(/https:\/\/cdn\.jsdelivr\.net\/npm\/three@0\.160\.0\//g,'/three/'));
 res.writeHead(200,{'content-type':f.endsWith('.js')?'text/javascript':'text/html'});res.end(b);}).listen(0);
(async()=>{const br=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});const pg=await br.newPage({viewport:{width:393,height:739},deviceScaleFactor:3});
 await pg.route(/fonts\./,r=>r.abort());
 await pg.addInitScript(()=>{const C=window.__GC={n:0,b:0,tb:0,rb:0};const P=WebGL2RenderingContext.prototype;const BM=new Map();let cur={};
   const ob=P.bindBuffer;P.bindBuffer=function(t,b){cur[t]=b;return ob.call(this,t,b);};
   const bd=P.bufferData;P.bufferData=function(t,a,u){const r=bd.apply(this,arguments);const b=cur[t];const n=typeof a==='number'?a:(a&&a.byteLength)||0;if(b){C.b+=n-(BM.get(b)||0);BM.set(b,n);}return r;};
   const cb=P.createBuffer;P.createBuffer=function(){C.n++;return cb.call(this);};
   const db=P.deleteBuffer;P.deleteBuffer=function(b){C.n--;C.b-=BM.get(b)||0;BM.delete(b);return db.call(this,b);};
   const TM=new Map();let tex=null;const bt=P.bindTexture;P.bindTexture=function(t,x){tex=x;return bt.call(this,t,x);};
   const bpp=f=>({0x881A:8,0x8814:16,0x8D62:2,0x822F:4,0x8230:8,0x881B:6}[f]||4);
   const ts2=P.texStorage2D;P.texStorage2D=function(t,l,f,w,h){let s=0,W=w,H=h;for(let i=0;i<l;i++){s+=W*H*bpp(f);W=Math.max(1,W>>1);H=Math.max(1,H>>1);}if(tex){C.tb+=s-(TM.get(tex)||0);TM.set(tex,s);}return ts2.apply(this,arguments);};
   const ts3=P.texStorage3D;P.texStorage3D=function(t,l,f,w,h,dd){const s=w*h*dd*bpp(f);if(tex){C.tb+=s-(TM.get(tex)||0);TM.set(tex,s);}return ts3.apply(this,arguments);};
   const ti=P.texImage2D;P.texImage2D=function(t,l,f,w,h){if(l===0&&tex&&typeof w==='number'){const s=w*h*bpp(f)*(1.34);C.tb+=s-(TM.get(tex)||0);TM.set(tex,s);}return ti.apply(this,arguments);};
   const dt=P.deleteTexture;P.deleteTexture=function(x){C.tb-=TM.get(x)||0;TM.delete(x);return dt.call(this,x);};
   const RM=new Map();let rbo=null;const brb=P.bindRenderbuffer;P.bindRenderbuffer=function(t,x){rbo=x;return brb.call(this,t,x);};
   const rs=P.renderbufferStorageMultisample;P.renderbufferStorageMultisample=function(t,s,f,w,h){const n=w*h*bpp(f)*Math.max(1,s);if(rbo){C.rb+=n-(RM.get(rbo)||0);RM.set(rbo,n);}return rs.apply(this,arguments);};
   const rs1=P.renderbufferStorage;P.renderbufferStorage=function(t,f,w,h){const n=w*h*bpp(f);if(rbo){C.rb+=n-(RM.get(rbo)||0);RM.set(rbo,n);}return rs1.apply(this,arguments);};
   const dr=P.deleteRenderbuffer;P.deleteRenderbuffer=function(x){C.rb-=RM.get(x)||0;RM.delete(x);return dr.call(this,x);};
   try{localStorage.setItem('drQ85','1');localStorage.setItem('drLean','off');}catch(e){}});
 await pg.addInitScript(lv=>{window.__LV=lv;},process.env.LIGHT==null?null:+process.env.LIGHT);
 await pg.goto(`http://localhost:${srv.address().port}/index.html?seed=${seed}&skyseed=${skyseed}&sky=old&nolean`,{waitUntil:'commit'});
 await pg.waitForFunction(()=>window.__rally&&(window.__warm||performance.now()>60000),null,{timeout:240000});await pg.waitForTimeout(3000);await pg.mouse.click(195,620);await pg.waitForTimeout(1500);
 const r=await pg.evaluate(async KM=>{const R=window.__rally,C=window.__GC,S=R.S;window.__hold=false;if(!S.auto){const b=document.getElementById('bAuto');if(b)b.click();}
   const raf=n=>new Promise(r=>{let i=0;const f=()=>{if(++i>=n)r();else requestAnimationFrame(f);};requestAnimationFrame(f);});
   const MB=x=>+(x/1048576).toFixed(1);const rows=[];let next=0;
   for(let step=0;step<600&&S.dist/1000<KM;step++){window.__hold=false;R.advance(.5);if(window.__LV!=null)window.__light(window.__LV);await raf(2);
     const km=S.dist/1000;if(km<next)continue;next=km+.1;rows.push([+km.toFixed(2),C.n,MB(C.b),MB(C.tb),MB(C.rb)]);}
   // breakdown of geometry bytes by top-level scene child (+ second level)
   const sc=R.dbg.scene,seen=new Set(),G={};const gb=g=>{if(!g||seen.has(g))return 0;seen.add(g);let s=0;for(const k in g.attributes){const a=g.attributes[k];const A=a.isInterleavedBufferAttribute?a.data:a;const ar=A.array;s+=ar?ar.byteLength:(A.count||0)*(A.itemSize||A.stride||1)*4;}if(g.index)s+=g.index.array?g.index.array.byteLength:g.index.count*4;return s;};
   const nm=o=>(o.name||o.userData&&(o.userData.kind||o.userData.name)||o.type)+'';
   for(const top of sc.children){let tot=0,cnt=0;const sub={};top.traverse(o=>{if(o.geometry){const b=gb(o.geometry);tot+=b;cnt++;const k=o===top?'.':nm(o.parent===top?o:o.parent);sub[k]=(sub[k]||0)+b;}});
     const key=nm(top);G[key]=G[key]||{mb:0,meshes:0,sub:{}};G[key].mb+=tot;G[key].meshes+=cnt;for(const k in sub)G[key].sub[k]=(G[key].sub[k]||0)+sub[k];}
   const out=Object.entries(G).map(([k,v])=>[k,MB(v.mb),v.meshes,Object.entries(v.sub).sort((a,b)=>b[1]-a[1]).slice(0,5).map(([a,b])=>a+':'+MB(b)).join(' ')]).sort((a,b)=>b[1]-a[1]);
   return {rows,out};},KM);
 console.log('km  GLbuffers  bufferMB  textureMB  renderbufferMB');for(const x of r.rows)console.log(x.join('\t'));
 console.log('\nscene geometry by group (MB, meshes, top sub-groups):');for(const x of r.out.slice(0,25))console.log(x.join('\t'));
 await br.close();srv.close();})();
