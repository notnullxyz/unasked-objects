{
const $=i=>document.getElementById(i),{TRAITS,KEYS,PLANS}=Core,SLOTS=8,COUNT=60,dpr=Math.min(devicePixelRatio||1,2);
const flat=()=>Object.fromEntries(KEYS.map(k=>[k,0]));
const ABOUT={'Townsfolk':'Ordinary, more or less','Conehead':'Tall and pointed','Hammerhead':'Wide, with eyes at the ends','Star visitor':'Big skull, tiny chin','Brute':'All jaw, no neck','Shambler':'Hollow eyes, bad teeth','Snouter':'Long muzzle, pricked ears','Brainiac':'Brain on the outside','Sweepback':'Crest sweeping backwards','Crate':'Flat-topped and square','Beanpole':'Thin, with a long nose','Toad':'Low, broad and warty','Many-eyes':'Four eyes at the very least','Horned one':'Curling horns, big brow','Bogfolk':'Tentacle beard, droopy nose','Punk lizard':'Muzzle and mohawk'};

/* ---- State. A head is {t: genes, born: genes at birth, seed, plan, name, line: its ancestors, founder first} ---- */
let S={plan:'',wild:50,lim:45,zero:true,H:80,heads:[],prev:null,sel:0,num:true,tab:'Skull',said:'',sun:39};
const KEY='odd-heads-2',okT=t=>t&&KEYS.every(k=>Number.isFinite(t[k])),okHead=h=>h&&okT(h.t)&&okT(h.born)&&typeof h.name==='string';
const restore=d=>{if(d&&Array.isArray(d.heads)&&d.heads.every(okHead))S={...S,...d}};
try{restore(JSON.parse(localStorage.getItem(KEY)))}catch(e){}
let saveT;const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}},keep=()=>{clearTimeout(saveT);saveT=setTimeout(save,300)};addEventListener('pagehide',()=>{if(S.heads.length)save()});
const cur=()=>S.heads[S.sel];
const line=h=>Array.isArray(h.line)?h.line:[],gen=h=>line(h).length+1;
const roman=n=>{let s='';for(const[v,r]of[[50,'L'],[40,'XL'],[10,'X'],[9,'IX'],[5,'V'],[4,'IV'],[1,'I']])while(n>=v){s+=r;n-=v}return s};
const nth=n=>n+(n%100>10&&n%100<14?'th':['th','st','nd','rd'][n%10]||'th');
const plateName=h=>h.name&&S.num&&gen(h)>1?h.name+' '+roman(gen(h)):h.name;

/* ---- Workers: one breeds, one draws small heads, one the big one ---- */
const src=URL.createObjectURL(new Blob([core.toString()+`;const C=core();onmessage=({data:q})=>{try{if(q.cmd==='litter')postMessage({id:q.id,out:C.litter(q,p=>postMessage({id:q.id,progress:p}))});else{const m=C.headMesh(q.t,q.seed,q.lim,q.cell,q.maxN);postMessage({id:q.id,out:m},[m.P.buffer,m.N.buffer,m.I.buffer,m.A.buffer,m.T.buffer,m.TN.buffer])}}catch(e){postMessage({id:q.id,error:String(e)})}}`],{type:'text/javascript'}));
function hire(){const w=new Worker(src),wait=new Map();let n=0;w.onmessage=({data:d})=>{const j=wait.get(d.id);if(!j)return;if(d.progress){j.tick&&j.tick(d.progress);return}wait.delete(d.id);d.error?j.no(new Error(d.error)):j.ok(d.out)};w.onerror=e=>{for(const j of wait.values())j.no(e);wait.clear()};
return(q,tick)=>new Promise((ok,no)=>{const id=++n;wait.set(id,{ok,no,tick});w.postMessage({...q,id})})}
const breeder=hire(),thumber=hire(),carver=hire();
const order=(h,cell,maxN)=>({cmd:'mesh',t:h.t,seed:h.seed,lim:S.lim,cell,maxN});

/* ---- Renderer: draws the real mesh, so the picture is the download ---- */
function stage(cv){const gl=cv.getContext('webgl',{alpha:true,antialias:true,preserveDrawingBuffer:true,premultipliedAlpha:false});if(!gl||!gl.getExtension('OES_element_index_uint'))return null;
const sh=(t,s)=>{const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);return o},p=gl.createProgram();
gl.attachShader(p,sh(gl.VERTEX_SHADER,`attribute vec3 P,N;attribute float A;uniform vec4 T;uniform vec4 V;uniform vec2 F;varying vec3 n,w;varying float a;
void main(){vec3 q=P*T.x+vec3(0,0,T.y);w=q;n=N;a=A;q.z-=V.z;float c=cos(V.x),s=sin(V.x);vec3 r=vec3(-(q.x*c-q.y*s),q.z,q.x*s+q.y*c);float e=.13;r=vec3(r.x,r.y*cos(e)-r.z*sin(e),r.y*sin(e)+r.z*cos(e));float d=V.y-r.z;gl_Position=vec4(r.x*F.x,r.y*F.y,(d-V.y)*.9/V.w*d/2.,d);}`));
gl.attachShader(p,sh(gl.FRAGMENT_SHADER,`precision mediump float;varying vec3 n,w;varying float a;uniform float C,G,Y,E;
void main(){vec3 m=normalize(n);float c=cos(Y),s=sin(Y);vec3 v=vec3(-(m.x*c-m.y*s),m.z,m.x*s+m.y*c);float k=max(dot(v,normalize(vec3(-.67*cos(E),sin(E),.74*cos(E)))),0.),f=max(dot(v,normalize(vec3(.8,.1,.35))),0.),r=pow(1.-abs(v.z),3.);
vec3 b=vec3(1.,.36,.12);if(G>.5&&a>.5)b=vec3(.16,.62,.78);vec3 o=b*(.2+.12*v.y+.78*k+.2*f)+r*.16*b+pow(max(dot(v,normalize(vec3(-.3,.4,.9))),0.),40.)*.22;gl_FragColor=vec4(min(o,1.),1.);}`));
gl.linkProgram(p);gl.useProgram(p);gl.enable(gl.DEPTH_TEST);const U={},L={};for(const u of'T V F C G Y E'.split(' '))U[u]=gl.getUniformLocation(p,u);for(const a of['P','N','A'])L[a]=gl.getAttribLocation(p,a);
const B={};for(const b of['P','N','A','I','Q','M','X','XN'])B[b]=gl.createBuffer();let ni=0,nq=0,nx=0;
const up=(b,d,t=gl.ARRAY_BUFFER)=>{gl.bindBuffer(t,B[b]);gl.bufferData(t,d,gl.DYNAMIC_DRAW)};
return{end(){const x=gl.getExtension('WEBGL_lose_context');x&&x.loseContext()},head(m){up('P',m.P);up('N',m.N);up('A',m.A);up('I',m.I,gl.ELEMENT_ARRAY_BUFFER);ni=m.I.length;up('X',m.T);up('XN',m.TN);nx=m.T.length/3},
plate(q){const T=q.T,M=new Float32Array(T.length);for(let i=0;i<T.length;i+=9){const a=[T[i+3]-T[i],T[i+4]-T[i+1],T[i+5]-T[i+2]],b=[T[i+6]-T[i],T[i+7]-T[i+1],T[i+8]-T[i+2]],n=[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],l=Math.hypot(...n)||1;for(let k=0;k<9;k++)M[i+k]=n[k%3]/l}up('Q',T);up('M',M);nq=T.length/3},
draw(q,rad,w,h,yaw,aid,sun=39){if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h}gl.viewport(0,0,w,h);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);const half=Math.max(q.H*.6,rad*.42+q.H*.42,rad*1.12*Math.min(1.6,h/w)),D=half*5,z=D/half*.94;
 gl.uniform4f(U.V,yaw,D,q.H/2,Math.max(rad,q.H)*2);gl.uniform2f(U.F,z*h/w,z);gl.uniform1f(U.G,aid?1:0);gl.uniform1f(U.Y,yaw);gl.uniform1f(U.E,sun*Math.PI/180);
 const at=(l,b,n)=>{gl.bindBuffer(gl.ARRAY_BUFFER,B[b]);gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,n,gl.FLOAT,false,0,0)};
 gl.uniform4f(U.T,q.s,q.Hp,0,0);at(L.P,'P',3);at(L.N,'N',3);at(L.A,'A',1);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,B.I);gl.drawElements(gl.TRIANGLES,ni,gl.UNSIGNED_INT,0);
 gl.disableVertexAttribArray(L.A);gl.vertexAttrib1f(L.A,0);at(L.P,'X',3);at(L.N,'XN',3);gl.drawArrays(gl.TRIANGLES,0,nx);
 gl.uniform4f(U.T,1,0,0,0);at(L.P,'Q',3);at(L.N,'M',3);gl.drawArrays(gl.TRIANGLES,0,nq)}}}
const small=document.createElement('canvas'),tiny=stage(small),main=stage($('big'));
const reach=(m,q)=>Math.max(m.r*q.s,Math.hypot(q.hx,Math.max(q.fy,-q.by)));

/* ---- Big view: rough while things move, fine as soon as they stop ---- */
let mesh=null,plate=null,yaw=.45,drag=null,fineT,carving=false,again=null;
function paint(){if(!main||!mesh||!plate)return;const c=$('big'),w=Math.round(c.clientWidth*dpr),h=Math.round(c.clientHeight*dpr);if(w&&h)main.draw(plate,reach(mesh,plate),w,h,yaw,$('aid').checked,S.sun)}
function dress(){const h=cur();if(!h||!mesh)return;plate=Plate.make(plateName(h),S.H,mesh,S.lim);main&&main.plate(plate);$('facts').textContent=Math.round(Math.max(plate.hx*2,mesh.r*plate.s*2))+' mm at its widest';paint()}
async function show(rough=true){const h=cur();if(!h)return;clearTimeout(fineT);if(carving){again=rough;return}carving=true;
 try{const m=await carver(order(h,rough?1.3:.5,rough?60:180));if(h===cur()){mesh=m;main&&main.head(m);dress()}}catch(e){$('note').textContent='That head would not grow. Try another.'}
 carving=false;if(again!==null){const r=again;again=null;show(r)}else if(rough)fineT=setTimeout(()=>show(false),120)}

/* ---- The eight ---- */
const cells=Array.from({length:SLOTS},(_,i)=>{const b=document.createElement('button');b.innerHTML='<canvas></canvas><span></span>';b.onclick=()=>{if(S.heads[i]){S.sel=i;view()}};$('cells').append(b);return{b,c:b.firstChild,n:b.lastChild}});
async function thumb(i,b){const e=cells[i],h=S.heads[i],w=Math.round(e.c.clientWidth*dpr),t=Math.round(e.c.clientHeight*dpr);if(!w)return;if(!h||!tiny){e.c.width=w;e.c.height=t;return}
 let m;try{m=await thumber(order(h,.9,90))}catch(x){return}if(b!==batch)return;const q=Plate.make('',72,m,S.lim);tiny.head(m);tiny.plate(q);tiny.draw(q,m.r*q.s,w*2,t*2,.5,false);e.c.width=w;e.c.height=t;const x=e.c.getContext('2d');x.imageSmoothingQuality='high';x.drawImage(small,0,0,w,t)}
let batch=0;async function thumbs(){const b=++batch;for(let i=0;i<SLOTS&&b===batch;i++)await thumb(i,b)}
let oneT;const rethumb=()=>{clearTimeout(oneT);const i=S.sel;oneT=setTimeout(()=>thumb(i,batch),350)};

/* ---- Words and sliders ---- */
const groups=[...new Set(TRAITS.map(t=>t[2]))];
for(const g of groups){const b=document.createElement('button');b.textContent=g;b.role='tab';b.onclick=()=>{S.tab=g;sliders();keep()};$('tabs').append(b)}
$('genes').innerHTML=TRAITS.map(t=>`<label class="gene" data-g="${t[2]}"><span>${t[1]}</span><input type="range" id="g-${t[0]}" min="-100" max="100"><output id="o-${t[0]}"></output></label>`).join('');
function sliders(){const h=cur();for(const b of $('tabs').children)b.setAttribute('aria-selected',b.textContent===S.tab);for(const l of $('genes').children)l.hidden=l.dataset.g!==S.tab;if(!h)return;
 for(const k of KEYS){const v=Math.round(h.t[k]*100);$('g-'+k).value=v;$('o-'+k).textContent=(v>0?'+':v<0?'\u2212':'')+Math.abs(v)}$('undo').disabled=KEYS.every(k=>h.t[k]===h.born[k])}
function words(){const h=cur();$('start').hidden=!!h;$('lab').hidden=!h;$('back').disabled=!S.prev;$('said').textContent=S.said;
 cells.forEach((e,i)=>{const q=S.heads[i];e.b.setAttribute('aria-pressed',i===S.sel&&!!q);e.b.disabled=!q;e.n.textContent=q?q.name||'No name':'\u00a0'});
 if(h){const n=h.name||'this head';$('kin').textContent='More like '+n;$('who').textContent='Reshape '+n;
 const L=line(h),K=$('kinline'),up=L[L.length-1];K.textContent=up?'Spawn of ':'First of its line';if(up){const b=document.createElement('button');b.textContent=up.name||'the nameless one';b.title='Bring this ancestor back';b.onclick=()=>summon(L.length-1);K.append(b,L.length>1?', '+nth(L.length+1)+' generation':'')}
 $('numWrap').hidden=!up;$('num').checked=S.num;$('numWrap').lastElementChild.textContent=roman(L.length+1)+' on the plate'}}
/* Tap an ancestor: it takes the first square, and "Previous 8" still holds the set as it was */
function summon(i){const L=line(cur()),a=L[i],at=S.heads.findIndex(h=>h.seed===a.seed&&gen(h)===i+1);if(at>=0){S.sel=at;view();return}
 S.prev={heads:S.heads,sel:S.sel,said:S.said,plan:S.plan};S.heads=[{...a,line:L.slice(0,i)},...S.heads.slice(0,SLOTS-1)];S.sel=0;S.said=(a.name||'The ancestor')+' is back.';view();thumbs()}
function view(){words();sliders();const h=cur();if(h)$('name').value=h.name;$('note').textContent='';show();keep()}
for(const k of KEYS)$('g-'+k).addEventListener('input',e=>{const h=cur();if(!h)return;h.t={...h.t,[k]:e.target.value/100};if(S.zero)Core.balance(h.t,k);sliders();show();rethumb();keep()});
$('undo').onclick=()=>{const h=cur();h.t={...h.born};sliders();show();rethumb();keep()};

/* ---- Growing ---- */
let busy=false;
async function run(parent){if(busy)return;busy=true;document.body.classList.add('busy');const lock=['fresh','kin','back','plan'];for(const b of lock)$(b).disabled=true;for(const b of $('start').children)b.disabled=true;
 try{const out=await breeder({cmd:'litter',seed:Math.floor(Math.random()*2**31),count:COUNT,base:flat(),plan:S.plan,wild:S.wild/100,lim:S.lim,zero:S.zero,parents:parent?[parent]:null,pinned:parent?[parent]:[],slots:SLOTS-(parent?1:0)},p=>{$('said').textContent='Growing\u2026 '+Math.round(p.done/COUNT*100)+'%'});
  if(S.heads.length)S.prev={heads:S.heads,sel:S.sel,said:S.said,plan:S.plan};
  let L=[];if(parent){const{line:_,...me}=parent;L=[...line(parent),me]}
  const taken=L.map(a=>a.name);S.heads=[...(parent?[parent]:[]),...out.keep.map(h=>{const name=(parent&&Names.kin(L[0].name||parent.name,taken))||Names(h.t,h.plan);taken.push(name);return{...h,born:{...h.t},name,line:L}})];S.sel=0;S.said=parent?(parent.name||'Your head')+' is first, then seven of its spawn.':'';
  for(const e of cells)e.c.width=e.c.width;view();thumbs()}
 catch(e){S.said='That did not work ('+e.message+'). Try again.'}
 busy=false;document.body.classList.remove('busy');for(const b of lock)$(b).disabled=false;for(const b of $('start').children)b.disabled=false;words()}
$('start').innerHTML=[['','Surprise me','Eight heads, each from a different skull plan'],...Object.keys(PLANS).map(p=>[p,p,ABOUT[p]||''])].map(([v,n,d])=>`<button value="${v}"${v?'':' class="go"'}><b>${n}</b><span>${d}</span></button>`).join('');
for(const b of $('start').children)b.onclick=()=>{S.plan=b.value;controls();run()};
$('plan').append(new Option('Mixed skull plans',''),...Object.keys(PLANS).map(p=>new Option(p,p)));
$('plan').onchange=e=>{S.plan=e.target.value;run()};$('fresh').onclick=()=>run();
$('kin').onclick=()=>{const h=cur();if(h)run({...h,t:{...h.t},born:{...h.born}})};
$('back').onclick=()=>{const now={heads:S.heads,sel:S.sel,said:S.said,plan:S.plan};Object.assign(S,S.prev);S.prev=now;controls();view();thumbs()};

/* ---- Controls ---- */
const mood=v=>v<8?'Clones':v<30?'Mild':v<55?'Odd':v<80?'Wild':'Feral';
function controls(){$('plan').value=S.plan;$('wild').value=S.wild;$('wildOut').textContent=mood(S.wild);$('lim').value=S.lim;$('limOut').textContent=S.lim+'\u00b0';$('zero').checked=S.zero;$('sun').value=S.sun;$('tall').value=S.H;$('tallOut').textContent=S.H+' mm'}
$('num').onchange=e=>{S.num=e.target.checked;dress();keep()};$('zero').onchange=e=>{S.zero=e.target.checked;keep()};$('wild').oninput=e=>{S.wild=+e.target.value;controls();keep()};
$('lim').oninput=e=>{S.lim=+e.target.value;controls();show();keep()};$('lim').onchange=thumbs;$('aid').onchange=paint;
$('tall').oninput=e=>{S.H=+e.target.value;controls();dress();keep()};
$('sun').oninput=e=>{S.sun=+e.target.value;paint();keep()};$('sun').addEventListener('pointerdown',e=>e.stopPropagation());
const setName=n=>{const h=cur();if(!h)return;h.name=n;for(const q of S.heads)for(const a of line(q))if(a.seed===h.seed)a.name=n;words();dress();keep()};
$('name').oninput=e=>setName(Plate.clean(e.target.value));$('name').onblur=()=>{const h=cur();if(h)$('name').value=h.name};
$('rename').onclick=()=>{const h=cur();if(h){const L=line(h);setName((L.length&&Names.kin(L[0].name,S.heads.map(q=>q.name)))||Names(h.t,h.plan));$('name').value=h.name}};
const fig=$('fig');fig.addEventListener('pointerdown',e=>{drag=e.clientX;fig.setPointerCapture(e.pointerId)});fig.addEventListener('pointermove',e=>{if(drag===null)return;yaw+=(e.clientX-drag)*.011;drag=e.clientX;paint()});for(const t of['pointerup','pointercancel'])fig.addEventListener(t,()=>drag=null);

/* ---- In and out ---- */
/* On claude.ai the page must ask for downloads; anywhere else a plain link does it. */
const plain={save:({filename,data})=>{const a=document.createElement('a');a.href=URL.createObjectURL(data);a.download=filename;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),60000);return Promise.resolve()}};
let dl=window.claude?null:plain;if(window.claude&&claude.use)claude.use('downloads').then(d=>dl=d,()=>{});
/* The selected head at export resolution: its mesh and its plinth */
async function finest(){const h=cur(),rough=Plate.make(plateName(h),S.H,mesh,S.lim),m=await carver(order(h,.4/rough.s,240));return[Plate.make(plateName(h),S.H,m,S.lim),m]}
const build=async()=>Plate.stl(...await finest());
/* A 2000 px square picture from the same angle and in the same light, on the page's own backdrop */
async function photo(){const bg=getComputedStyle(fig).backgroundColor,angle=yaw,sun=S.sun,aid=$('aid').checked,[q,m]=await finest(),n=2000,c=document.createElement('canvas'),s=stage(c);if(!s)throw new Error('no WebGL');s.head(m);s.plate(q);s.draw(q,reach(m,q),n,n,angle,aid,sun);
 const o=document.createElement('canvas');o.width=o.height=n;const x=o.getContext('2d');x.fillStyle=bg;x.fillRect(0,0,n,n);x.drawImage(c,0,0);s.end();return new Promise((ok,no)=>o.toBlob(b=>b?ok(b):no(new Error('no picture')),'image/png'))}
window.oddHeads={build,photo,run,get state(){return S}};
async function deliver(b,doing,ext,make){const h=cur(),was=b.textContent;if(!h||!mesh)return;if(!dl){$('note').textContent='Downloads are not available in this view. Open the page on claude.ai in a browser.';return}
 const base=(plateName(h)||'odd-head').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');$('save').disabled=$('snap').disabled=true;b.textContent=doing;$('note').textContent='';
 try{await dl.save({filename:base+ext,data:await make()});$('note').textContent='Saved.'}
 catch(e){$('note').textContent=e.code==='declined'?'Download cancelled.':'The download did not go through ('+(e.code||e.message)+'). Try again.'}$('save').disabled=$('snap').disabled=false;b.textContent=was}
$('save').onclick=()=>deliver($('save'),'Carving\u2026','-'+S.H+'mm.stl',async()=>new Blob([await build()]));
$('snap').onclick=()=>deliver($('snap'),'Drawing\u2026','.png',photo);
$('copy').onclick=async()=>{const h=cur();if(!h)return;const x='ODD-HEAD-2 '+JSON.stringify({name:h.name,seed:h.seed,plan:h.plan,t:Object.fromEntries(KEYS.map(k=>[k,+h.t[k].toFixed(3)]))});$('genome').value=x;try{await navigator.clipboard.writeText(x);$('note').textContent='Genome copied.'}catch(e){$('genome').select();$('note').textContent='Copying is blocked here. Copy the selected text by hand.'}};
$('load').onclick=()=>{try{const x=$('genome').value,o=JSON.parse(x.slice(x.indexOf('{'))),t=flat();if(!o.t)throw 0;for(const k of KEYS)if(Number.isFinite(o.t[k]))t[k]=Math.max(-1,Math.min(1,o.t[k]));
 S.heads[S.sel]={t,born:{...t},seed:Math.floor(+o.seed)||1,name:Plate.clean(String(o.name||'')).slice(0,24),plan:PLANS[o.plan]?o.plan:''};view();rethumb()}catch(e){$('note').textContent='That is not an ODD-HEAD-2 genome.'}};

let wide=0;const eye=new ResizeObserver(()=>{paint();const w=$('cells').clientWidth;if(w&&Math.abs(w-wide)>8){wide=w;thumbs()}});eye.observe($('fig'));eye.observe($('cells'));
const hot=window.claude&&claude.hot;hot&&hot.snapshot&&hot.snapshot(()=>JSON.parse(JSON.stringify(S)));
const start=d=>{restore(d);controls();sliders();words();if(cur())view();if(!main)$('lead').textContent='This browser has WebGL switched off, so heads cannot be drawn.'};
hot&&hot.ready?hot.ready(start):start(hot&&hot.data);
}
