"use strict";
// Odd heads: genome, signed-distance build, overhang sampling. Shared by the page and node tools.
const GENES=[['hw',.75,1.35],['hh',.85,1.5],['hd',.75,1.25],['nl',4,18],['nr',9,18],['en',1,4,1],['er',2.5,6.5],['es',.25,.85],['ez',-.05,.45],['bu',0,1],['j0',-1,1],['j1',-1,1],['j2',-1,1],['j3',-1,1],['nL',0,20],['nR',2,5.5],['nz',-.95,.35],['mw',3,14],['mo',1,6],['mz',-.55,-.25],['eS',0,14],['eA',.2,1.5],['ej',-1,1],['hn',0,3,1],['hL',0,32],['hR',2,5],['hT',-.7,.7],['br',0,1],['jw',0,1],['k',1,7],['as',0,1]];
const rndF=(a,b)=>a+Math.random()*(b-a);
const clampF=(v,a,b)=>Math.max(a,Math.min(b,v));
function randomFace(){const g={};for(const [n,a,b,i] of GENES)g[n]=i?Math.floor(rndF(a,b+1-1e-9)):rndF(a,b);return g}
function mutateFace(p){const g={...p};for(const [n,a,b,i] of GENES){if(i){if(Math.random()<.15)g[n]=clampF(g[n]+(Math.random()<.5?-1:1),a,b)}else if(Math.random()<.5)g[n]=clampF(g[n]+rndF(-1,1)*(b-a)*.12,a,b)}return g}
function buildFace(g){
const P=new Float32Array(288);let n=0;const lo=[1e9,1e9,1e9],hi=[-1e9,-1e9,-1e9];
const ext=(x,y,z,r)=>{lo[0]=Math.min(lo[0],x-r);lo[1]=Math.min(lo[1],y-r);lo[2]=Math.min(lo[2],z-r);hi[0]=Math.max(hi[0],x+r);hi[1]=Math.max(hi[1],y+r);hi[2]=Math.max(hi[2],z+r)};
const add=(t,op,r1,r2,a,b)=>{const o=n*12;P[o]=t;P[o+1]=op;P[o+2]=r1;P[o+3]=r2;P[o+4]=a[0];P[o+5]=a[1];P[o+6]=a[2];P[o+8]=b[0];P[o+9]=b[1];P[o+10]=b[2];n++;
if(t===0){ext(a[0],a[1],a[2],Math.max(b[0],b[1],b[2]))}else if(t===1){const r=Math.max(r1,r2);ext(a[0],a[1],a[2],r);ext(b[0],b[1],b[2],r)}};
const ell=(op,c,r)=>add(0,op,0,0,c,r);
const cone=(op,a,b,r1,r2)=>{const L=Math.hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2]);if(L<Math.abs(r1-r2)+.5){ell(op,a,[r1,r1,r1]);return}add(1,op,r1,r2,a,b)};
const baseH=5,W=g.hw*18,Dp=g.hd*18,Hz=g.hh*18,nr=Math.min(g.nr,W*.95),baseR=Math.max(nr+4,20);
const zc=baseH+g.nl+Hz*.75,asym=g.as>.6?(g.as-.6)*2.5:0;
const fy=(x,z)=>Dp*Math.sqrt(Math.max(.04,1-(x/W)**2-((z-zc)/Hz)**2));
ell(0,[0,0,zc],[W,Dp,Hz]);
cone(0,[0,0,baseH-1],[0,0,zc-Hz*.3],nr,nr*.85);
if(g.jw>.25)ell(0,[0,Dp*.45,zc-Hz*.6],[W*.6,Dp*.55*g.jw+3,Hz*.35]);
const ez=zc+g.ez*Hz;
if(g.br>.4)ell(0,[0,fy(0,ez+g.er+2)-1,ez+g.er+2],[W*.75,4,2.5*g.br+1]);
const eyes=[],js=[g.j0,g.j1,g.j2,g.j3],s=g.es*W*.8;
for(let i=0;i<g.en;i++){const x=g.en===1?0:-s+2*s*i/(g.en-1),z=ez+js[i]*asym*6;eyes.push([x,z])}
if(g.bu>.5)for(const [x,z] of eyes)ell(0,[x,fy(x,z)-g.er*.35,z],[g.er,g.er,g.er]);
if(g.nL>3){const zn=zc-.1*Hz,st=[0,fy(0,zn)-1,zn],l=Math.hypot(1,g.nz),d=[0,1/l,g.nz/l];cone(0,st,[st[0]+d[0]*g.nL,st[1]+d[1]*g.nL,st[2]+d[2]*g.nL],g.nR+1.5,g.nR*.6)}
if(g.eS>2)for(const sd of [-1,1]){const a=g.eA+sd*g.ej*asym*.5,st=[sd*W*.85,0,zc],L=g.eS*1.4;cone(0,st,[st[0]+sd*Math.cos(a)*L,0,zc+Math.sin(a)*L],g.eS*.35+1.5,g.eS*.15+1)}
if(g.hn>0&&g.hL>3){const xs=g.hn===1?[0]:g.hn===2?[-W*.45,W*.45]:[-W*.5,0,W*.5];for(const x of xs){const zs=zc+Hz*Math.sqrt(Math.max(.05,1-(x/W)**2))*.9,dv=[x/W*.5,g.hT,1],l=Math.hypot(...dv);cone(0,[x,0,zs],[x+dv[0]/l*g.hL,dv[1]/l*g.hL,zs+dv[2]/l*g.hL],g.hR+1,Math.max(.8,g.hR*.25))}}
const zm=zc+g.mz*Hz;ell(1,[0,fy(0,zm)+1.5,zm],[g.mw,5,g.mo*.6+.6]);
if(g.bu<=.5)for(const [x,z] of eyes)ell(1,[x,fy(x,z)+g.er*.25,z],[g.er,g.er,g.er]);
add(2,2,baseR,baseH,[0,0,0],[0,0,0]);ext(0,0,0,baseR);
const xr=Math.max(-lo[0],hi[0]),yr=Math.max(-lo[1],hi[1]),zTop=hi[2];
return{P,n,K:g.k,baseH,xr,yr,zTop}}
function sdMap(x,y,z,d){const P=d.P,K=d.K;let r=1e5;
for(let i=0;i<d.n;i++){const o=i*12,t=P[o],op=P[o+1];let s;
if(t===0){const px=x-P[o+4],py=y-P[o+5],pz=z-P[o+6],rx=P[o+8],ry=P[o+9],rz=P[o+10];const a=px/rx,b=py/ry,c=pz/rz,k0=Math.sqrt(a*a+b*b+c*c);const e=a/rx,f=b/ry,h=c/rz,k1=Math.sqrt(e*e+f*f+h*h);s=k0*(k0-1)/Math.max(k1,1e-4)}
else if(t===1){const ax=P[o+4],ay=P[o+5],az=P[o+6],bx=P[o+8]-ax,by=P[o+9]-ay,bz=P[o+10]-az,r1=P[o+2],r2=P[o+3];const l2=bx*bx+by*by+bz*bz,rr=r1-r2,a2=l2-rr*rr,il2=1/l2;const px=x-ax,py=y-ay,pz=z-az;const yy=px*bx+py*by+pz*bz,zz=yy-l2;const qx=px*l2-bx*yy,qy=py*l2-by*yy,qz=pz*l2-bz*yy;const x2=qx*qx+qy*qy+qz*qz,y2=yy*yy*l2,z2=zz*zz*l2;const k=Math.sign(rr)*rr*rr*x2;
if(Math.sign(zz)*a2*z2>k)s=Math.sqrt(x2+z2)*il2-r2;else if(Math.sign(yy)*a2*y2<k)s=Math.sqrt(x2+y2)*il2-r1;else s=(Math.sqrt(x2*a2*il2)+yy*rr)*il2-r1}
else{const dx=Math.hypot(x-P[o+4],y-P[o+5])-P[o+2],h2=P[o+3]/2,dz=Math.abs(z-P[o+6]-h2)-h2;s=Math.min(Math.max(dx,dz),0)+Math.hypot(Math.max(dx,0),Math.max(dz,0))}
if(op===0){const h=clampF(.5+.5*(s-r)/K,0,1);r=s*(1-h)+r*h-K*h*(1-h)}
else if(op===1){const k=K*.6,h=clampF(.5-.5*(r+s)/k,0,1);r=r*(1-h)-s*h+k*h*(1-h)}
else r=Math.min(r,s)}return Math.max(r,-z)}
function sdNormal(x,y,z,d){const e=.05;const a=sdMap(x+e,y-e,z-e,d),b=sdMap(x-e,y-e,z+e,d),c=sdMap(x-e,y+e,z-e,d),f=sdMap(x+e,y+e,z+e,d);const nx=a-b-c+f,ny=-a-b+c+f,nz=-a+b-c+f,l=Math.hypot(nx,ny,nz)||1;return[nx/l,ny/l,nz/l]}
function sampleOverhang(d){const out=[];const zb=d.baseH+.6;
for(let i=0;i<420;i++){let x=rndF(-d.xr,d.xr),y=rndF(-d.yr,d.yr),z=rndF(zb,d.zTop);
for(let it=0;it<4;it++){const v=sdMap(x,y,z,d),nn=sdNormal(x,y,z,d);x-=v*nn[0];y-=v*nn[1];z-=v*nn[2]}
if(z<=zb||Math.abs(sdMap(x,y,z,d))>.15)continue;out.push(-sdNormal(x,y,z,d)[2])}
return Float32Array.from(out)}
function overFrac(samples,limDeg){if(!samples.length)return 1;const sl=Math.sin(limDeg*Math.PI/180);let b=0;for(const v of samples)if(v>sl)b++;return b/samples.length}
function faceWeird(g){const asym=g.as>.6?(g.as-.6)*2.5:0;return Math.abs(g.hw-1)*1.5+Math.abs(g.hh-1.1)+Math.abs(g.hd-1)+(g.en!==2?.6:0)+(g.en>2?.3:0)+g.er/8+(g.hn>0?g.hL/25:0)+g.nL/25+g.eS/20+asym*1.2+g.mo/8+(g.bu>.5?.2:0)}
function facePointy(g){return(g.nL>3?g.nL:0)+(g.hn>0&&g.hL>3?g.hL:0)+(g.eS>2?g.eS*1.2:0)}

if(typeof module!=="undefined")module.exports={GENES,randomFace,mutateFace,buildFace,sdMap,sdNormal,sampleOverhang,overFrac,faceWeird,facePointy};
