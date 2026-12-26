{
const $=i=>document.getElementById(i),{TRAITS,KEYS,PLANS}=Core,SLOTS=16,dpr=Math.min(devicePixelRatio||1,2),reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
const flat=()=>Object.fromEntries(KEYS.map(k=>[k,0]));
/* ---- State ---- */
let S={base:flat(),baseName:'',baseSeed:7,wild:70,lim:45,zero:true,plan:'',H:80,heads:[],sel:0,mine:null,run:null};
const KEY='odd-heads-1';
const okHead=h=>h&&h.t&&KEYS.every(k=>Number.isFinite(h.t[k]))&&typeof h.name==='string';
const restore=d=>{if(d&&d.base&&KEYS.every(k=>Number.isFinite(d.base[k]))&&Array.isArray(d.heads)&&d.heads.every(okHead)&&(!d.mine||okHead(d.mine)))S={...S,...d}};
try{restore(JSON.parse(localStorage.getItem(KEY)))}catch(e){}
let saveT;const keep=()=>{clearTimeout(saveT);saveT=setTimeout(()=>{try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}},300)};
const cur=()=>S.sel<0?S.mine:S.heads[S.sel];

/* ---- Workers: one breeds, one carves ---- */
const src=URL.createObjectURL(new Blob([core.toString()+`;const C=core();onmessage=({data:q})=>{try{if(q.cmd==='litter')postMessage({id:q.id,out:C.litter(q,p=>postMessage({id:q.id,progress:p}))});else{const m=C.headMesh(q.t,q.seed,q.lim,q.cell,q.maxN);postMessage({id:q.id,out:m},[m.P.buffer,m.N.buffer,m.I.buffer,m.A.buffer])}}catch(e){postMessage({id:q.id,error:String(e)})}}`],{type:'text/javascript'}));
function hire(){const w=new Worker(src),wait=new Map();let n=0;w.onmessage=({data:d})=>{const j=wait.get(d.id);if(!j)return;if(d.progress){j.tick&&j.tick(d.progress);return}wait.delete(d.id);d.error?j.no(new Error(d.error)):j.ok(d.out)};w.onerror=e=>{for(const j of wait.values())j.no(e);wait.clear()};
return(q,tick)=>new Promise((ok,no)=>{const id=++n;wait.set(id,{ok,no,tick});w.postMessage({...q,id})})}
const breeder=hire(),thumber=hire(),carver=hire();
const order=(h,cell,maxN)=>({cmd:'mesh',t:h.t,seed:h.seed,lim:S.lim,cell,maxN});

/* ---- Renderer: draws the real mesh, so the picture is the download ---- */
function stage(cv){const gl=cv.getContext('webgl',{alpha:true,antialias:true,preserveDrawingBuffer:true,premultipliedAlpha:false});if(!gl||!gl.getExtension('OES_element_index_uint'))return null;
const sh=(t,s)=>{const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);return o},p=gl.createProgram();
gl.attachShader(p,sh(gl.VERTEX_SHADER,`attribute vec3 P,N;attribute float A;uniform vec4 T;uniform vec4 V;uniform vec2 F;varying vec3 n,w;varying float a;
void main(){vec3 q=P*T.x+vec3(0,0,T.y);w=q;n=N;a=A;q.z-=V.z;float c=cos(V.x),s=sin(V.x);vec3 r=vec3(-(q.x*c-q.y*s),q.z,q.x*s+q.y*c);float e=.13;r=vec3(r.x,r.y*cos(e)-r.z*sin(e),r.y*sin(e)+r.z*cos(e));float d=V.y-r.z;gl_Position=vec4(r.x*F.x,r.y*F.y,(d-V.y)*.9/V.w*d/2.,d);}`));
gl.attachShader(p,sh(gl.FRAGMENT_SHADER,`precision mediump float;varying vec3 n,w;varying float a;uniform float C,G,Y;
void main(){vec3 m=normalize(n);float c=cos(Y),s=sin(Y);vec3 v=vec3(-(m.x*c-m.y*s),m.z,m.x*s+m.y*c);float k=max(dot(v,normalize(vec3(-.55,.65,.6))),0.),f=max(dot(v,normalize(vec3(.8,.1,.35))),0.),r=pow(1.-abs(v.z),3.);
vec3 b=vec3(1.,.36,.12);if(G>.5&&a>.5)b=vec3(.16,.62,.78);vec3 o=b*(.2+.12*v.y+.78*k+.2*f)+r*.16*b+pow(max(dot(v,normalize(vec3(-.3,.4,.9))),0.),40.)*.22;gl_FragColor=vec4(min(o,1.),1.);}`));
gl.linkProgram(p);gl.useProgram(p);gl.enable(gl.DEPTH_TEST);const U={},L={};for(const u of'T V F C G Y'.split(' '))U[u]=gl.getUniformLocation(p,u);for(const a of['P','N','A'])L[a]=gl.getAttribLocation(p,a);
const B={};for(const b of['P','N','A','I','Q','M'])B[b]=gl.createBuffer();let ni=0,nq=0;
const up=(b,d,t=gl.ARRAY_BUFFER)=>{gl.bindBuffer(t,B[b]);gl.bufferData(t,d,gl.DYNAMIC_DRAW)};
return{head(m){up('P',m.P);up('N',m.N);up('A',m.A);up('I',m.I,gl.ELEMENT_ARRAY_BUFFER);ni=m.I.length},
plate(q){const T=q.T,M=new Float32Array(T.length);for(let i=0;i<T.length;i+=9){const a=[T[i+3]-T[i],T[i+4]-T[i+1],T[i+5]-T[i+2]],b=[T[i+6]-T[i],T[i+7]-T[i+1],T[i+8]-T[i+2]],n=[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],l=Math.hypot(...n)||1;for(let k=0;k<9;k++)M[i+k]=n[k%3]/l}up('Q',T);up('M',M);nq=T.length/3},
draw(q,rad,w,h,yaw,aid){if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h}gl.viewport(0,0,w,h);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);const half=Math.max(q.H*.6,rad*.42+q.H*.42,rad*1.12*Math.min(1.6,h/w)),D=half*5,z=D/half*.94;
 gl.uniform4f(U.V,yaw,D,q.H/2,Math.max(rad,q.H)*2);gl.uniform2f(U.F,z*h/w,z);gl.uniform1f(U.G,aid?1:0);gl.uniform1f(U.Y,yaw);
 const at=(l,b,n)=>{gl.bindBuffer(gl.ARRAY_BUFFER,B[b]);gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,n,gl.FLOAT,false,0,0)};
 gl.uniform4f(U.T,q.s,q.Hp,0,0);at(L.P,'P',3);at(L.N,'N',3);at(L.A,'A',1);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,B.I);gl.drawElements(gl.TRIANGLES,ni,gl.UNSIGNED_INT,0);
 gl.uniform4f(U.T,1,0,0,0);at(L.P,'Q',3);at(L.N,'M',3);gl.disableVertexAttribArray(L.A);gl.vertexAttrib1f(L.A,0);gl.drawArrays(gl.TRIANGLES,0,nq)}}}
const small=document.createElement('canvas'),tiny=stage(small),main=stage($('big'));
const reach=(m,q)=>Math.max(m.r*q.s,Math.hypot(q.hx,Math.max(q.fy,-q.by)));

/* ---- Big view ---- */
let mesh=null,plate=null,yaw=.5,spin=!reduce,drag=null,job=0,fineT,busyMesh=false,again=false;
function paint(){if(!main||!mesh)return;const c=$('big'),w=Math.round(c.clientWidth*dpr),h=Math.round(c.clientHeight*dpr);if(w&&h)main.draw(plate,reach(mesh,plate),w,h,yaw,$('aid').checked)}
function dress(){const h=cur();if(!h||!mesh)return;plate=Plate.make(h.name,S.H,mesh,S.lim);main&&main.plate(plate);
 $('facts').textContent=`${Math.round(Math.max(plate.hx*2,mesh.r*plate.s*2))} mm at its widest. Letters are ${plate.h.toFixed(1)} mm tall with ${plate.stroke.toFixed(1)} mm strokes. ${mesh.added<.001?'Nothing had to be added for printing.':(mesh.added*100).toFixed(1)+'% of its flesh was added so it prints without supports.'}`;paint()}
async function show(quick){const h=cur();if(!h)return;if(busyMesh){again=true;return}busyMesh=true;clearTimeout(fineT);const id=++job;
 try{const m=await carver(order(h,quick?1.5:.7,quick?52:130));if(h===cur()||quick){mesh=m;main&&main.head(m);dress()}}catch(e){$('note').textContent='That head would not grow. Try another.'}
 busyMesh=false;if(again){again=false;show(true)}else if(quick)fineT=setTimeout(()=>show(false),220)}

/* ---- Litter grid ---- */
const pinIcon='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.9L12 16.9l-5.2 2.8 1-5.9L3.5 9.7l5.9-.8z"/></svg>',cells=[];
for(let i=0;i<SLOTS;i++){const d=document.createElement('div');d.className='cell';d.innerHTML='<button class="pick"><canvas></canvas><span></span></button><button class="pin" aria-pressed="false">'+pinIcon+'</button>';$('cells').append(d);
 const[p,s]=d.children;p.onclick=()=>{if(S.heads[i]){S.sel=i;view()}};s.onclick=()=>{const h=S.heads[i];if(h){h.pin=!h.pin;labels();keep()}};cells.push({d,p,s,c:p.firstChild,n:p.lastChild})}
function labels(){cells.forEach((e,i)=>{const h=S.heads[i];e.d.classList.toggle('sel',i===S.sel);e.n.textContent=h?h.name||'No name':'\u00a0';e.p.disabled=!h;e.s.hidden=!h;e.s.setAttribute('aria-pressed',!!(h&&h.pin));e.s.setAttribute('aria-label',(h&&h.pin?'Unpin ':'Pin ')+(h?h.name:''));e.p.title=h?h.plan||'Sculpted':''})}
let batch=0;async function thumbs(){const b=++batch;for(let i=0;i<SLOTS;i++){const e=cells[i],h=S.heads[i],w=Math.round(e.c.clientWidth*dpr),t=Math.round(e.c.clientHeight*dpr);if(!w)continue;
 if(!h||!tiny){e.c.width=w;e.c.height=t;continue}let m;try{m=await thumber(order(h,1.4,50))}catch(x){continue}if(b!==batch)return;const q=Plate.make('',72,m,S.lim);tiny.head(m);tiny.plate(q);tiny.draw(q,m.r*q.s,w,t,.5,false);e.c.width=w;e.c.height=t;e.c.getContext('2d').drawImage(small,0,0)}}

/* ---- Genes ---- */
$('groups').innerHTML=[...new Set(TRAITS.map(t=>t[2]))].map(g=>`<section><h3>${g}</h3>${TRAITS.filter(t=>t[2]===g).map(t=>`<label class="gene"><span>${t[1]}</span><input type="range" id="g-${t[0]}" min="-100" max="100"><output id="o-${t[0]}"></output></label>`).join('')}</section>`).join('');
function dials(){const h=cur(),t=h?h.t:S.base;for(const k of KEYS){const v=Math.round(t[k]*100);$('g-'+k).value=v;$('o-'+k).textContent=(v>0?'+':v<0?'−':'')+Math.abs(v)}
 $('from').innerHTML='Next litter breeds from <b></b>';$('from').lastChild.textContent=S.baseName||'an ordinary face'}
for(const k of KEYS)$('g-'+k).addEventListener('input',e=>{const h=cur();if(S.sel>=0||!S.mine){S.mine={t:{...(h?h.t:S.base)},seed:h?h.seed:S.baseSeed,name:h?h.name:Names(S.base,''),plan:h?h.plan:''};S.sel=-1;labels()}
 const t={...S.mine.t};t[k]=e.target.value/100;if(S.zero)Core.balance(t,k);S.mine={...S.mine,t};S.base={...t};S.baseName=S.mine.name;S.baseSeed=S.mine.seed;dials();show(true);keep()});
function view(){const h=cur();labels();dials();if(h)$('name').value=h.name;$('note').textContent='';show(true);keep()}

/* ---- Breeding ---- */
let busy=false;const tally=(n,p,k)=>{$('tally').innerHTML=`<b>${n}</b> invented, <b>${p.fixed}</b> reshaped so they print, <b>${p.binned}</b> binned for needing too much${k?`. The <b>${k}</b> least alike are below.`:''}`};
async function run(evolve){if(busy)return;busy=true;for(const b of['breed','evolve','reset'])$(b).disabled=true;const btn=$(evolve?'evolve':'breed'),was=btn.textContent;
 const pins=S.heads.filter(h=>h&&h.pin),pool=evolve?(pins.length?pins:S.sel>=0&&cur()?[cur()]:S.sel<0&&S.mine?[S.mine]:S.heads):null;
 try{const out=await breeder({cmd:'litter',seed:Math.floor(Math.random()*2**31),count:150,base:S.base,plan:S.plan,wild:S.wild/100,lim:S.lim,zero:S.zero,parents:pool,pinned:pins,slots:SLOTS-pins.length},p=>{btn.textContent=p.done+' / 150';tally(p.done,p)});
  const old=cur();S.heads=[...pins,...out.keep.map(h=>({...h,name:Names(h.t,h.plan)}))];const at=S.heads.indexOf(old);S.sel=at>=0?at:0;S.run={fixed:out.fixed,binned:out.binned};tally(150,out,S.heads.length);view();thumbs()}
 catch(e){$('tally').textContent='Breeding failed: '+e.message}
 btn.textContent=was;busy=false;for(const b of['breed','evolve','reset'])$(b).disabled=false}
$('breed').onclick=()=>run(false);$('evolve').onclick=()=>run(true);
$('reset').onclick=()=>{S.base=flat();S.baseName='';S.heads=[];S.mine=null;S.sel=0;run(false)};
$('ancestor').onclick=()=>{const h=cur();if(!h)return;S.base={...h.t};S.baseName=h.name;S.baseSeed=h.seed;dials();keep();$('note').textContent=''};
$('level').onclick=()=>{S.base=flat();S.baseName='';S.mine={t:flat(),seed:7,name:Names(S.base,''),plan:'Townsfolk'};S.sel=-1;view()};

/* ---- Controls ---- */
for(const p in PLANS)$('plan').append(new Option(p,p));
const mood=v=>v<8?'Clones':v<30?'Mild':v<55?'Odd':v<80?'Wild':'Feral';
function controls(){$('plan').value=S.plan;$('wild').value=S.wild;$('wildOut').textContent=mood(S.wild);$('lim').value=S.lim;$('limOut').textContent=S.lim+'°';$('zero').checked=S.zero;$('tall').value=S.H;$('tallOut').textContent=S.H+' mm'}
$('plan').onchange=e=>{S.plan=e.target.value;keep()};$('zero').onchange=e=>{S.zero=e.target.checked;keep()};
$('wild').oninput=e=>{S.wild=+e.target.value;controls();keep()};
$('lim').oninput=e=>{S.lim=+e.target.value;controls();show(true);keep()};$('lim').onchange=thumbs;
$('tall').oninput=e=>{S.H=+e.target.value;controls();dress();keep()};
const setName=n=>{const h=cur();if(!h)return;h.name=n;if(S.sel<0)S.baseName=n;labels();dress();keep()};
$('name').oninput=e=>setName(Plate.clean(e.target.value));$('name').onblur=()=>{const h=cur();if(h)$('name').value=h.name};
$('rename').onclick=()=>{const h=cur();if(h){const n=Names(h.t,h.plan);$('name').value=n;setName(n)}};
$('aid').onchange=paint;
const fig=$('fig');fig.addEventListener('pointerdown',e=>{drag=e.clientX;spin=false;fig.setPointerCapture(e.pointerId)});fig.addEventListener('pointermove',e=>{if(drag===null)return;yaw+=(e.clientX-drag)*.011;drag=e.clientX;paint()});for(const t of['pointerup','pointercancel'])fig.addEventListener(t,()=>drag=null);
let last=0;const tick=t=>{if(spin&&mesh&&t-last>40){yaw=.15+Math.sin(t/2600)*.75;last=t;paint()}requestAnimationFrame(tick)};requestAnimationFrame(tick);

/* ---- In and out ---- */
/* On claude.ai the page must ask for downloads; anywhere else a plain link does it. */
const plain={save:({filename,data})=>{const a=document.createElement('a');a.href=URL.createObjectURL(data);a.download=filename;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),60000);return Promise.resolve()}};
let dl=window.claude?null:plain;if(window.claude&&claude.use)claude.use('downloads').then(d=>dl=d,()=>{});
async function build(){const h=cur(),rough=Plate.make(h.name,S.H,mesh,S.lim),m=await carver(order(h,.4/rough.s,240));return Plate.stl(Plate.make(h.name,S.H,m,S.lim),m)}
window.oddHeads={build,run,get state(){return S}};
$('save').onclick=async()=>{const h=cur(),b=$('save');if(!h||!mesh)return;if(!dl){$('note').textContent='Downloads are not available in this view. Open the page on claude.ai in a browser.';return}
 b.disabled=true;b.textContent='Carving…';$('note').textContent='';try{const f=await build();await dl.save({filename:(h.name||'odd-head').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')+'-'+S.H+'mm.stl',data:new Blob([f])});$('note').textContent='Saved.'}
 catch(e){$('note').textContent=e.code==='declined'?'Download cancelled.':'The download did not go through ('+(e.code||e.message)+'). Try again.'}b.disabled=false;b.textContent='Download STL'};
$('copy').onclick=async()=>{const h=cur();if(!h)return;const x='ODD-HEAD-2 '+JSON.stringify({name:h.name,seed:h.seed,plan:h.plan,t:Object.fromEntries(KEYS.map(k=>[k,+h.t[k].toFixed(3)]))});try{await navigator.clipboard.writeText(x);$('note').textContent='Genome copied.'}catch(e){$('genomeBox').hidden=false;$('genome').value=x;$('genome').select();$('note').textContent='Copying is blocked here. Copy the selected text by hand.'}};
$('paste').onclick=()=>{$('genomeBox').hidden=!$('genomeBox').hidden;if(!$('genomeBox').hidden){$('genome').value='';$('genome').focus()}};
$('load').onclick=()=>{try{const x=$('genome').value,o=JSON.parse(x.slice(x.indexOf('{'))),t=flat();if(!o.t)throw 0;for(const k of KEYS)if(Number.isFinite(o.t[k]))t[k]=Math.max(-1,Math.min(1,o.t[k]));S.mine={t,seed:Math.floor(+o.seed)||1,name:Plate.clean(String(o.name||'')).slice(0,24),plan:PLANS[o.plan]?o.plan:''};S.sel=-1;S.base={...t};S.baseName=S.mine.name;$('genomeBox').hidden=true;view()}catch(e){$('note').textContent='That is not an ODD-HEAD-2 genome. Heads copied from the older page use different genes.'}};

let wide=0;const eye=new ResizeObserver(()=>{paint();const w=$('cells').clientWidth;if(Math.abs(w-wide)>8){wide=w;thumbs()}});eye.observe($('fig'));eye.observe($('cells'));
const hot=window.claude&&claude.hot;hot&&hot.snapshot&&hot.snapshot(()=>JSON.parse(JSON.stringify(S)));
const start=d=>{restore(d);controls();if(!main)$('note').textContent='This browser has WebGL switched off, so heads cannot be drawn.';if(S.heads.length){if(S.run)tally(150,S.run,S.heads.length);if(!cur())S.sel=0;view();thumbs()}else{dials();run(false)}};
hot&&hot.ready?hot.ready(start):start(hot&&hot.data);
}
