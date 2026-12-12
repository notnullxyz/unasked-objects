"use strict";
{
const TOL=0.015,N=4,dpr=Math.min(window.devicePixelRatio||1,2);
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
const FS=`#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform sampler2D T;uniform int NP,NS;uniform vec2 R;uniform float A,TZ,D,SL,BT,K,BR;uniform vec4 TX;
vec4 tx(int i){return texture2D(T,vec2((float(i)+0.5)/256.0,0.5));}
float sdE(vec3 p,vec3 r){float k0=length(p/r);float k1=length(p/(r*r));return k0*(k0-1.0)/max(k1,1e-4);}
float sdRC(vec3 p,vec3 a,vec3 b,float r1,float r2){vec3 ba=b-a;float l2=dot(ba,ba);float rr=r1-r2;float a2=l2-rr*rr;float il2=1.0/l2;vec3 pa=p-a;float y=dot(pa,ba);float z=y-l2;vec3 q=pa*l2-ba*y;float x2=dot(q,q);float y2=y*y*l2;float z2=z*z*l2;float k=sign(rr)*rr*rr*x2;
if(sign(z)*a2*z2>k)return sqrt(x2+z2)*il2-r2;if(sign(y)*a2*y2<k)return sqrt(x2+y2)*il2-r1;return(sqrt(x2*a2*il2)+y*rr)*il2-r1;}
float sdC(vec3 p,vec3 c,float r,float h){vec2 d=vec2(length(p.xy-c.xy)-r,abs(p.z-c.z-h*0.5)-h*0.5);return min(max(d.x,d.y),0.0)+length(max(d,0.0));}
float txt(vec3 p){if(NS==0||p.z<TX.w-1.5||p.z>TX.w+7.5)return 1e3;float rxy=length(p.xy);if(rxy<TX.x-2.0||p.y<0.0)return 1e3;vec2 uv=vec2(atan(-p.x,p.y)*TX.x,p.z);float b=1e9;
for(int j=0;j<64;j++){if(j>=NS)break;vec4 s=tx(80+j);vec2 pa=uv-s.xy,ba=s.zw-s.xy;float h=clamp(dot(pa,ba)/max(dot(ba,ba),1e-6),0.0,1.0);b=min(b,length(pa-ba*h));}
return max(b-TX.z,TX.x-TX.y-rxy);}
float map(vec3 p){float d=1e5;for(int i=0;i<40;i++){if(i>=NP)break;vec4 a=tx(i*2);vec4 b=tx(i*2+1);float s;float op;
if(a.w<0.0){op=-a.w-1.0;s=sdE(p-a.xyz,b.xyz);}else if(b.w<0.0){op=2.0;s=sdC(p,a.xyz,a.w,-b.w);}else{op=0.0;s=sdRC(p,a.xyz,b.xyz,a.w,b.w);}
if(op<0.5||(op>2.5&&op<3.5)){float k=op<0.5?K:K*0.35;float h=clamp(0.5+0.5*(s-d)/k,0.0,1.0);d=mix(s,d,h)-k*h*(1.0-h);}
else if(op<1.5||op>3.5){float k=op<1.5?K*0.6:0.6;float h=clamp(0.5-0.5*(d+s)/k,0.0,1.0);d=mix(d,-s,h)+k*h*(1.0-h);}
else d=min(d,s);}d=max(d,-txt(p));return max(d,-p.z);}
vec3 nrm(vec3 p){vec2 e=vec2(0.03,-0.03);return normalize(e.xyy*map(p+e.xyy)+e.yyx*map(p+e.yyx)+e.yxy*map(p+e.yxy)+e.xxx*map(p+e.xxx));}
void main(){vec2 uv=(gl_FragCoord.xy-0.5*R)/R.y;vec3 ro=vec3(sin(A)*D,cos(A)*D,TZ+D*0.18);vec3 f=normalize(vec3(0.0,0.0,TZ)-ro);vec3 r=normalize(cross(f,vec3(0.0,0.0,1.0)));vec3 u=cross(r,f);vec3 rd=normalize(f*1.8+uv.x*r+uv.y*u);
vec3 oc=ro-vec3(0.0,0.0,TZ);float bb=dot(oc,rd);float cc=dot(oc,oc)-BR*BR;float hh=bb*bb-cc;if(hh<0.0){gl_FragColor=vec4(0.0);return;}hh=sqrt(hh);float t=max(-bb-hh,0.0);float t1=-bb+hh;bool hit=false;
for(int i=0;i<120;i++){float h=map(ro+rd*t);if(h<0.015){hit=true;break;}t+=h*0.9;if(t>t1)break;}
if(!hit){gl_FragColor=vec4(0.0);return;}
vec3 p=ro+rd*t;vec3 n=nrm(p);vec3 l=normalize(vec3(0.5,0.8,0.9));float dif=max(dot(n,l),0.0);float amb=0.38+0.22*n.z;
vec3 col=vec3(1.0,0.353,0.122);if(-n.z>SL&&p.z>BT+0.6)col=vec3(0.18,0.33,0.83);
float sp=pow(max(dot(reflect(-l,n),-rd),0.0),24.0)*0.25;col=col*(amb+dif*0.7)+sp;gl_FragColor=vec4(min(col,1.0),1.0);}`;
const VS='attribute vec2 p;void main(){gl_Position=vec4(p,0.0,1.0);}';
function renderer(cv){const gl=cv.getContext('webgl',{preserveDrawingBuffer:true,alpha:true,premultipliedAlpha:false,antialias:true});if(!gl||!gl.getExtension('OES_texture_float'))return null;
const sh=(t,s)=>{const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(o));return o};
const pr=gl.createProgram();gl.attachShader(pr,sh(gl.VERTEX_SHADER,VS));gl.attachShader(pr,sh(gl.FRAGMENT_SHADER,FS));gl.linkProgram(pr);if(!gl.getProgramParameter(pr,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(pr));
const buf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,-1,1,1,-1,1,1]),gl.STATIC_DRAW);
const tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tex);for(const [k,v] of [[gl.TEXTURE_MIN_FILTER,gl.NEAREST],[gl.TEXTURE_MAG_FILTER,gl.NEAREST],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,k,v);
const data=new Float32Array(1024);
const loc=gl.getAttribLocation(pr,'p');const U={};for(const n of ['T','NP','NS','R','A','TZ','D','SL','BT','K','BR','TX'])U[n]=gl.getUniformLocation(pr,n);
return(d,ang,w,h,lim)=>{if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h}gl.viewport(0,0,w,h);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);gl.useProgram(pr);gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,2,gl.FLOAT,false,0,0);
data.fill(0);data.set(d.P.subarray(0,d.n*8),0);const tx=d.text;if(tx)data.set(tx.segs,320);
gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,tex);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,256,1,0,gl.RGBA,gl.FLOAT,data);gl.uniform1i(U.T,0);
const half=Math.max(d.zTop*.55,d.xr*1.05,d.yr*1.05);const Dist=half*3.7;
gl.uniform1i(U.NP,d.n);gl.uniform1i(U.NS,tx?tx.n:0);gl.uniform4f(U.TX,tx?tx.R:0,tx?tx.depth:0,tx?tx.sw:0,tx?tx.v0:0);gl.uniform2f(U.R,w,h);gl.uniform1f(U.A,ang);gl.uniform1f(U.TZ,d.zTop/2);gl.uniform1f(U.D,Dist);gl.uniform1f(U.SL,Math.sin(lim*Math.PI/180));gl.uniform1f(U.BT,d.baseH);gl.uniform1f(U.K,d.K);gl.uniform1f(U.BR,Math.hypot(d.xr,d.yr,d.zTop/2)+3);
gl.drawArrays(gl.TRIANGLES,0,6)}}
const off=document.createElement('canvas');let thumb=null,bigR=null;
try{thumb=renderer(off);bigR=renderer(document.getElementById('fBig'))}catch(e){thumb=null}
const fGrid=document.getElementById('fGrid'),fCells=[];let fArch=[],fTried=0,fRej=0,fSel=-1,fLim=45,ang=0.5,busy=false;
for(let i=0;i<16;i++){const c=document.createElement('canvas');c.tabIndex=0;c.setAttribute('aria-label','Head slot '+(i+1));c.addEventListener('click',()=>fPick(i));c.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();fPick(i)}});fGrid.appendChild(c);fCells.push(c)}
let dialT=.3,plate='',printH=0;
const store={get(k){try{return localStorage.getItem(k)}catch(e){return null}},set(k,v){try{localStorage.setItem(k,v)}catch(e){}}};const shapeAxis=()=>dialT<.4;
function fSlot(g){const r=g.hw/g.hh,col=shapeAxis()?(r<.75?0:r<.9?1:r<1.05?2:3):g.en-1,row=3-Math.min(3,Math.floor(facePointy(g)/18));return row*4+col}
function forPrint(e){const key=plate+'|'+printH;if(!e.fp||e.fpKey!==key){e.fp=plate.trim()||printH?headForPrint(e.g,plate,printH):{d:e.d,scale:1};e.fpKey=key}return e.fp}
function shown(e){return forPrint(e).d}
function fThumb(i){const c=fCells[i],w=Math.round(c.clientWidth*dpr),h=Math.round(c.clientHeight*dpr);if(!w||!h)return;c.width=w;c.height=h;const x=c.getContext('2d');x.clearRect(0,0,w,h);const e=fArch[i];if(!e||!thumb)return;thumb(e.d,0.5,w,h,fLim);x.drawImage(off,0,0)}
function fStats(){document.getElementById('fTried').textContent=fTried.toLocaleString();document.getElementById('fRej').textContent=fRej.toLocaleString();document.getElementById('fKept').textContent=fArch.filter(Boolean).length}
function fRenderAll(){fCells.forEach((c,i)=>{fThumb(i);c.classList.toggle('sel',i===fSel)});fStats()}
const big=document.getElementById('fBig');
function fDrawBig(){const e=fArch[fSel];const w=Math.round(big.clientWidth*Math.min(dpr,1.5)),h=Math.round(big.clientHeight*Math.min(dpr,1.5));if(!e||!bigR){if(bigR&&w&&h)bigR({P:new Float32Array(320),n:0,zTop:10,xr:5,yr:5,baseH:0,K:1},0,w,h,fLim);return}bigR(shown(e),ang,w,h,fLim)}
function fDetail(){const e=fArch[fSel],t=document.getElementById('fTitle'),sp=document.getElementById('fSpec'),hint=document.getElementById('fHint');document.getElementById('fOut').hidden=true;fDrawBig();
if(!thumb){t.textContent='3D view unavailable';hint.textContent='This browser has WebGL switched off, so the heads cannot be drawn.';return}
if(!e){t.textContent=fSel<0?'Nothing selected':'Empty slot';sp.innerHTML='';hint.textContent=fSel<0?'Tap Breed a few times, then tap any filled square.':'Nothing printable has landed here yet. Keep breeding or evolving.';return}
const g=e.g;t.textContent='Head '+(fSel+1);const horns=g.hn>0&&g.hL>3?g.hn+' × '+Math.round(g.hL)+' mm':'None';const nose=g.nL>3?Math.round(g.nL)+' mm, '+(g.nz<-.3?'drooping':g.nz>.1?'upturned':'level'):'None';
const rows=[['Eyes',g.en+(g.bu>.5?' bulging':' sunken')],['Horns',horns],['Snout',nose],['Ears',g.eS>2?Math.round(g.eS*1.4)+' mm':'None'],['Print height',printH?printH+' mm (bred at '+Math.round(shown(e).zTop)+' mm)':Math.round(shown(e).zTop)+' mm, as bred'],['Name plate',plate.trim()?plate.trim()+', letters '+(shown(e).text.letterMm*(printH?1:1/forPrint(e).scale)).toFixed(1)+' mm'+(shown(e).text.tooSmall?' (may not read)':''):'None'],['Overhang share',(e.of*100).toFixed(1)+'% (max 1.5%)'],['Supports','None needed']];
sp.innerHTML=rows.map(([a,b])=>'<tr><td>'+a+'</td><td>'+b+'</td></tr>').join('');hint.textContent='Weirdness '+faceWeird(g).toFixed(1)+' (dial aims for '+target().toFixed(1)+'). Drag the render to turn it.'}
function fPick(i){fSel=i;fRenderAll();fDetail()}
const target=()=>1.3+dialT*11;const fit=g=>-Math.abs(faceWeird(g)-target());
function fOffer(g){fTried++;const d=buildFace(g),s=sampleOverhang(d),of=overFrac(s,fLim);if(of>TOL){fRej++;return}const id=fSlot(g);if(!fArch[id]||fit(g)>fit(fArch[id].g))fArch[id]={g,d,s,of}}
function fRun(evolve){if(busy)return;busy=true;const btn=document.getElementById(evolve?'fEvo':'fGo'),label=btn.textContent;let done=0;const total=150;
const step=()=>{const pool=fArch.filter(Boolean);for(let k=0;k<10&&done<total;k++,done++)fOffer(evolve&&pool.length?mutateFace(pool[Math.floor(Math.random()*pool.length)].g):randomFace(dialT));btn.textContent=done+' / '+total;fStats();
if(done<total)setTimeout(step,0);else{btn.textContent=label;busy=false;fRenderAll();if(fSel>=0)fDetail()}};step()}
document.getElementById('fGo').addEventListener('click',()=>fRun(false));
document.getElementById('fEvo').addEventListener('click',()=>fRun(true));
document.getElementById('fReset').addEventListener('click',()=>{if(busy)return;fArch=[];fTried=0;fRej=0;fSel=-1;fRenderAll();fDetail()});
const dialEl=document.getElementById('fDial'),dialOut=document.getElementById('fDialOut');const dialWord=v=>v<15?'Normal':v<40?'Odd':v<70?'Strange':'Unhinged';
dialEl.addEventListener('input',()=>{const before=shapeAxis();dialT=dialEl.value/100;dialOut.textContent=dialWord(+dialEl.value);
if(before!==shapeAxis()){const all=fArch.filter(Boolean);fArch=[];for(const e of all){const id=fSlot(e.g);if(!fArch[id]||fit(e.g)>fit(fArch[id].g))fArch[id]=e}fSel=-1;document.getElementById('fAxX').textContent=shapeAxis()?'wider heads →':'more eyes →';fRenderAll()}
if(fSel>=0)fDetail()});
const nameEl=document.getElementById('fName');nameEl.addEventListener('input',()=>{const v=cleanName(nameEl.value);if(nameEl.value!==v)nameEl.value=v;plate=v;store.set('uao.plate',v);if(fSel>=0&&fArch[fSel])fDetail()});
const sizeEl=document.getElementById('fSize'),sizeOut=document.getElementById('fSizeOut'),bredBtn=document.getElementById('fBred');
const setSize=v=>{printH=v;sizeOut.textContent=v?v+' mm':'As bred';if(v)sizeEl.value=v;bredBtn.hidden=!v;store.set('uao.height',String(v));if(fSel>=0&&fArch[fSel])fDetail()};
sizeEl.addEventListener('input',()=>setSize(+sizeEl.value));bredBtn.addEventListener('click',()=>setSize(0));
{const p0=cleanName(store.get('uao.plate')||'');if(p0){plate=p0;nameEl.value=p0}const h0=+(store.get('uao.height')||0);if(h0>=25&&h0<=150)setSize(h0)}
const fLimEl=document.getElementById('fLim'),fLimOut=document.getElementById('fLimOut');
fLimEl.addEventListener('input',()=>{fLim=+fLimEl.value;fLimOut.textContent=fLim+'°';fArch=fArch.map(e=>{if(!e)return e;e.of=overFrac(e.s,fLim);return e.of<=TOL?e:undefined});fRenderAll();if(fSel>=0)fDetail()});
document.getElementById('fCopy').addEventListener('click',()=>{const e=fArch[fSel],out=document.getElementById('fOut');if(!e){document.getElementById('fHint').textContent='Select a head first.';return}const o={};for(const [n] of GENES)o[n]=+e.g[n].toFixed(3);const txt='UAO-HEAD-1 '+JSON.stringify(o);out.value=txt;out.hidden=false;out.select();
try{navigator.clipboard.writeText(txt).then(()=>{document.getElementById('fHint').textContent='Genome copied. Paste it to Claude to turn it into an STL.'},()=>{document.getElementById('fHint').textContent='Copy blocked here. Select the text below and copy it by hand.'})}catch(err){document.getElementById('fHint').textContent='Copy blocked here. Select the text below and copy it by hand.'}});
document.getElementById('fStl').addEventListener('click',async()=>{const e=fArch[fSel],btn=document.getElementById('fStl'),hint=document.getElementById('fHint');if(!e){hint.textContent='Select a head first.';return}if(btn.dataset.busy)return;btn.dataset.busy='1';const label=btn.textContent;
try{const fp=forPrint(e);const m=await meshFaceClean(fp.d,cellFor(fp.scale,!!fp.d.text),(f)=>{btn.textContent='Meshing '+Math.round(f*100)+'%'},()=>new Promise(r=>setTimeout(r,0)));if(printH)scaleToHeight(m,printH);else dropToBed(m);const st=meshStats(m);const blob=new Blob([toBinarySTL(m,'head '+(fSel+1))],{type:'model/stl'});const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='odd-head-'+(fSel+1)+(plate.trim()?'-'+plate.trim().replace(/[^A-Z0-9]+/g,'-'):'')+'-'+Math.round(st.size[2])+'mm.stl';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),5000);
hint.textContent='STL ready ('+(printH?'scaled to '+printH+' mm':'as bred')+'): '+st.triangles.toLocaleString()+' triangles, '+st.size.map(v=>Math.round(v)).join(' × ')+' mm, '+(st.volume/1000).toFixed(1)+' cm³, '+(m.badEdges?m.badEdges+' pinch edges (the slicer should cope)':'watertight')+'.'}
catch(err){hint.textContent='Meshing failed: '+err.message}finally{btn.textContent=label;delete btn.dataset.busy}});
let spin=!reduce,dragX=null,last=0;const fig=document.getElementById('fFig');
fig.addEventListener('pointerdown',e=>{dragX=e.clientX;spin=false;fig.setPointerCapture(e.pointerId)});
fig.addEventListener('pointermove',e=>{if(dragX===null)return;ang+=(e.clientX-dragX)*0.012;dragX=e.clientX;if(fSel>=0&&fArch[fSel])fDrawBig()});
fig.addEventListener('pointerup',()=>{dragX=null});fig.addEventListener('pointercancel',()=>{dragX=null});
const tick=t=>{if(spin&&fSel>=0&&fArch[fSel]&&t-last>70){ang+=0.05;fDrawBig();last=t}requestAnimationFrame(tick)};requestAnimationFrame(tick);

const grid=document.getElementById('grid'),vbig=document.getElementById('big');
const cells=[];let archive=[],tried=0,rej=0,sel=-1,lim=45;
for(let i=0;i<N*N;i++){const c=document.createElement('canvas');c.tabIndex=0;c.setAttribute('aria-label','Vase slot '+(i+1));c.addEventListener('click',()=>pick(i));c.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();pick(i)}});grid.appendChild(c);cells.push(c)}
const rnd=rndF,clamp=clampF;
function make(){return{k:Math.floor(rnd(2,12)),a:rnd(0,0.45),tw:rnd(-3,3),b:rnd(0,0.5),c:rnd(0.5,3),R:rnd(18,35),H:rnd(30,80)}}
function mutate(p){const g={...p};const j=s=>rnd(-s,s);g.k=clamp(Math.round(g.k+j(1.5)),2,11);g.a=clamp(g.a+j(0.08),0,0.6);g.tw=clamp(g.tw+j(0.6),-3,3);g.b=clamp(g.b+j(0.1),0,0.6);g.c=clamp(g.c+j(0.4),0.3,4);g.R=clamp(g.R+j(3),15,40);g.H=clamp(g.H+j(8),25,100);return g}
function r(g,t,z){return g.R*(1+g.a*Math.sin(g.k*t+g.tw*z*Math.PI))*(1+g.b*Math.sin(g.c*z*Math.PI))}
function overhang(g){let m=0;const L=60,dz=g.H/L;for(let j=1;j<=L;j++){const z0=(j-1)/L,z1=j/L;for(let i=0;i<48;i++){const t=i/48*2*Math.PI;const a=Math.atan2(r(g,t,z1)-r(g,t,z0),dz)*180/Math.PI;if(a>m)m=a}}return m}
function weird(g){return g.a*2+g.b*2+Math.abs(g.tw)*0.3}
function slot(g){const cx=Math.min(N-1,Math.floor((g.k-2)/10*N));const cy=N-1-Math.min(N-1,Math.floor(Math.abs(g.tw)/3*N));return cy*N+cx}
function draw(cv,g,detail){const w=cv.clientWidth,h=cv.clientHeight;cv.width=Math.round(w*dpr);cv.height=Math.round(h*dpr);const x=cv.getContext('2d');x.setTransform(dpr,0,0,dpr,0,0);x.clearRect(0,0,w,h);if(!g)return;const s=Math.min(w/(2*1.9*40),h/(1.4*100+40));const cx=w/2,base=h*0.86;const L=detail?48:20;x.lineWidth=detail?1.1:0.8;for(let j=0;j<=L;j++){const z=j/L;x.beginPath();for(let i=0;i<=90;i++){const t=i/90*2*Math.PI;const rr=r(g,t,z)*s;const px=cx+rr*Math.cos(t),py=base-z*g.H*s*1.4+rr*Math.sin(t)*0.35;i?x.lineTo(px,py):x.moveTo(px,py)}x.strokeStyle='hsla(17,100%,'+(42+z*18)+'%,0.78)';x.stroke()}}
function render(){cells.forEach((c,i)=>{draw(c,archive[i],false);c.classList.toggle('sel',i===sel)});document.getElementById('sTried').textContent=tried.toLocaleString();document.getElementById('sRej').textContent=rej.toLocaleString();document.getElementById('sKept').textContent=archive.filter(Boolean).length}
function pick(i){sel=i;render();showDetail()}
function showDetail(){const g=archive[sel],sp=document.getElementById('spec'),t=document.getElementById('dTitle'),hint=document.getElementById('dHint');draw(vbig,g,true);if(!g){t.textContent=sel<0?'Nothing selected':'Empty slot';sp.innerHTML='';hint.textContent=sel<0?'Tap Generate a few times, then tap any filled square.':'Nothing printable has landed here yet. Keep generating or evolving.';return}t.textContent='Vase '+(sel+1);const rows=[['Lobes',g.k],['Lobe depth',Math.round(g.a*100)+'%'],['Twist',g.tw.toFixed(1)+' half-turns'],['Bulge',Math.round(g.b*100)+'%'],['Base radius',Math.round(g.R)+' mm'],['Height',Math.round(g.H)+' mm'],['Worst overhang',Math.round(g.ov)+'° (limit '+lim+'°)'],['Supports','None, single wall']];sp.innerHTML=rows.map(([a,b])=>'<tr><td>'+a+'</td><td>'+b+'</td></tr>').join('');hint.textContent='Weirdness score '+weird(g).toFixed(2)+'. Higher scores replace lower ones in the same slot.'}
function offer(g){tried++;const ov=overhang(g);if(ov>lim){rej++;return}g.ov=ov;const id=slot(g);if(!archive[id]||weird(g)>weird(archive[id]))archive[id]=g}
function run(evolve){const pool=archive.filter(Boolean);for(let n=0;n<500;n++){offer(evolve&&pool.length?mutate(pool[Math.floor(Math.random()*pool.length)]):make())}render();if(sel>=0)showDetail()}
document.getElementById('go').addEventListener('click',()=>run(false));
document.getElementById('evo').addEventListener('click',()=>run(true));
document.getElementById('reset').addEventListener('click',()=>{archive=[];tried=0;rej=0;sel=-1;render();showDetail()});
const limEl=document.getElementById('lim'),limOut=document.getElementById('limOut');
limEl.addEventListener('input',()=>{lim=+limEl.value;limOut.textContent=lim+'°';archive=archive.map(g=>g&&g.ov<=lim?g:undefined);render();if(sel>=0)showDetail()});
const ro=new ResizeObserver(()=>{fRenderAll();fDetail();render();if(sel>=0)showDetail();else draw(vbig,null)});ro.observe(fGrid);ro.observe(grid);
}
