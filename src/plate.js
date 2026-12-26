const Core=typeof core==='function'?core():require('./heads.js')();
/* ---- Name plate: exact flat-sided solids, never part of the voxel grid, so letters stay sharp at any size ---- */
const Plate=(()=>{
const arc=(x,y,rx,ry,a,b)=>{const n=Math.max(3,Math.round(Math.abs(b-a)/24)),o=[];for(let i=0;i<=n;i++){const t=(a+(b-a)*i/n)*Math.PI/180;o.push([x+rx*Math.cos(t),y+ry*Math.sin(t)])}return o};
/* Single-stroke letters, one unit tall: [width, stroke, stroke...] */
const G={A:[.72,[[0,0],[.36,1],[.72,0]],[[.14,.34],[.58,.34]]],B:[.6,[[0,.54],[.3,.54],...arc(.33,.27,.27,.27,90,-90),[0,0],[0,1],[.28,1],...arc(.3,.77,.23,.23,90,-90),[.3,.54]]],C:[.68,arc(.36,.5,.36,.5,48,312)],D:[.66,[[0,0],[0,1],[.2,1],...arc(.24,.5,.42,.5,90,-90),[0,0]]],E:[.54,[[.54,1],[0,1],[0,0],[.54,0]],[[0,.52],[.46,.52]]],F:[.52,[[.52,1],[0,1],[0,0]],[[0,.5],[.44,.5]]],G:[.72,[...arc(.36,.5,.36,.5,48,335),[.72,.46],[.42,.46]]],H:[.64,[[0,0],[0,1]],[[.64,0],[.64,1]],[[0,.52],[.64,.52]]],I:[0,[[0,0],[0,1]]],J:[.5,[[.5,1],...arc(.25,.26,.25,.26,0,-160)]],K:[.62,[[0,0],[0,1]],[[.6,1],[0,.4]],[[.22,.62],[.62,0]]],L:[.52,[[0,1],[0,0],[.52,0]]],M:[.84,[[0,0],[0,1],[.42,.3],[.84,1],[.84,0]]],N:[.66,[[0,0],[0,1],[.66,0],[.66,1]]],O:[.74,arc(.37,.5,.37,.5,0,360)],P:[.58,[[0,0],[0,1],[.3,1],...arc(.31,.74,.27,.26,90,-90),[0,.48]]],Q:[.74,arc(.37,.5,.37,.5,0,360),[[.46,.24],[.76,-.06]]],R:[.6,[[0,0],[0,1],[.3,1],...arc(.31,.74,.27,.26,90,-90),[0,.48]],[[.28,.48],[.6,0]]],S:[.6,[...arc(.3,.75,.28,.25,35,250),...arc(.3,.26,.3,.26,75,-145)]],T:[.64,[[0,1],[.64,1]],[[.32,1],[.32,0]]],U:[.64,[[0,1],...arc(.32,.32,.32,.32,180,360),[.64,1]]],V:[.7,[[0,1],[.35,0],[.7,1]]],W:[1,[[0,1],[.24,0],[.5,.72],[.76,0],[1,1]]],X:[.66,[[0,0],[.66,1]],[[0,1],[.66,0]]],Y:[.68,[[0,1],[.34,.48],[.68,1]],[[.34,.48],[.34,0]]],Z:[.62,[[0,1],[.62,1],[0,0],[.62,0]]],
0:[.64,arc(.32,.5,.32,.5,0,360)],1:[.26,[[0,.78],[.26,1],[.26,0]]],2:[.6,[...arc(.3,.71,.29,.29,165,-35),[0,0],[.6,0]]],3:[.58,[...arc(.27,.76,.25,.24,140,-90),...arc(.27,.26,.31,.26,90,-145)]],4:[.66,[[.5,0],[.5,1],[0,.3],[.66,.3]]],5:[.58,[[.54,1],[.06,1],[.03,.56],...arc(.27,.31,.31,.31,110,-145)]],6:[.6,[[.46,1],...arc(.3,.3,.3,.3,155,-205)]],7:[.58,[[0,1],[.58,1],[.18,0]]],8:[.6,arc(.3,.76,.25,.24,0,360),arc(.3,.26,.3,.26,0,360)],9:[.6,[[.14,0],...arc(.3,.7,.3,.3,-25,335)]],'-':[.36,[[0,.45],[.36,.45]]],"'":[0,[[0,1],[0,.78]]],'.':[0,[[0,0],[0,.01]]],'!':[0,[[0,1],[0,.36]],[[0,0],[0,.01]]],'&':[.7,[[.7,0],[.14,.72],...arc(.32,.8,.19,.2,205,-20),[.06,.36],...arc(.28,.24,.27,.24,160,300),[.68,.4]]]};
const clean=s=>[...s.toUpperCase().normalize('NFD')].filter(c=>c===' '||G[c]).join('').trim().replace(/ +/g,' ');
function lines(s){s=clean(s);if(s.length<=(/ [IVXL]+$/.test(s)?14:9)||!s.includes(' '))return s?[s]:[];let b=-1;[...s].forEach((c,i)=>{if(c===' '&&(b<0||Math.abs(i-s.length/2)<Math.abs(b-s.length/2)))b=i});return[s.slice(0,b),s.slice(b+1)]}
/* m: head mesh, H: finished height in mm. Returns loose triangles plus where the head goes. */
function make(name,H,m,lim){const L=lines(name),T=[];
let h=Math.min(16,Math.max(7,H*.105));const longest=Math.max(0,...L.map(l=>l.length));if(longest>10)h=Math.max(6.5,h*10/longest);if(!L.length)h=5;
/* Strokes stay at least 1.2 mm: comfortably over two 0.45 mm lines */
const w=Math.max(1.2,h*.165),c=h-w,gap=w+Math.max(.9,h*.13),wide=l=>[...l].reduce((s,ch)=>s+(ch===' '?h*.38:G[ch][0]*c+gap),-gap)+w;
const n=Math.max(1,L.length),pad=h*.42,Hp=n*h+(n-1)*h*.38+2*pad,s=(H-Hp)/m.top,out=Math.min(1.2,.6+h*.045);
const tw=Math.max(0,...L.map(wide)),hx=Math.max(tw/2+h*.55,Math.max(-m.foot[0],m.foot[1])*s+3,Math.abs(m.com[0])*s+H*.17,m.r*s*.62),fy=Math.max(m.foot[3]*s+3,m.com[1]*s+H*.15),by=Math.min(m.foot[2]*s-3,m.com[1]*s-H*.15);
const tri=(a,b,d)=>T.push(...a,...b,...d),r=Math.min(4,h*.45),ring=(z,i)=>{const o=[];for(const[x,y,a]of[[hx-r,fy-r,0],[-hx+r,fy-r,90],[-hx+r,by+r,180],[hx-r,by+r,270]])for(let k=0;k<=6;k++){const t=(a+k*15)*Math.PI/180;o.push([x+(r-i)*Math.cos(t),y+(r-i)*Math.sin(t),z])}return o};
const R=[ring(0,.6),ring(.6,0),ring(Hp-1,0),ring(Hp,1)],N=R[0].length;
for(let k=0;k<3;k++)for(let i=0;i<N;i++){const j=(i+1)%N;tri(R[k][i],R[k][j],R[k+1][j]);tri(R[k][i],R[k+1][j],R[k+1][i])}
for(let i=1;i<N-1;i++){tri(R[0][0],R[0][i+1],R[0][i]);tri(R[3][0],R[3][i],R[3][i+1])}
/* Each stroke leans upwards as it stands out, so its underside is a slope at the overhang limit, not a ledge */
const rise=1/Math.tan((Math.min(lim,50)-2)*Math.PI/180),back=.8;
L.forEach((l,li)=>{let x=wide(l)/2-w/2;const z0=Hp-pad-h-li*h*1.38+w/2-out*rise*.5;
 for(const ch of l){if(ch===' '){x-=h*.38;continue}const g=G[ch];
  for(const S of g.slice(1))for(let i=0;i<S.length-1;i++){const a=[x-S[i][0]*c,z0+S[i][1]*c],b=[x-S[i+1][0]*c,z0+S[i+1][1]*c],an=Math.atan2(b[1]-a[1],b[0]-a[0]),pts=[];
   for(const[q,o]of[[b,-90],[a,90]])for(let k=0;k<=6;k++){const t=an+(o+k*30)*Math.PI/180;pts.push([q[0]+w/2*Math.cos(t),q[1]+w/2*Math.sin(t)])}
   const A=pts.map(p=>[p[0],fy-back,p[1]-back*rise]),B=pts.map(p=>[p[0],fy+out,p[1]+out*rise]),M=pts.length;
   for(let i=0;i<M;i++){const j=(i+1)%M;tri(A[i],B[j],A[j]);tri(A[i],B[i],B[j])}
   for(let i=1;i<M-1;i++){tri(A[0],A[i],A[i+1]);tri(B[0],B[i+1],B[i])}}
  x-=g[0]*c+gap}});
return{T:new Float32Array(T),s,Hp,hx,fy,by,stroke:w,h,H}}
/* Binary STL of plinth, letters, eyes, teeth, horns and head. They overlap as closed shells, which slicers fuse. */
function stl(p,m){const nT=(p.T.length+m.T.length)/9+m.I.length/3,b=new ArrayBuffer(84+nT*50),v=new DataView(b);v.setUint32(80,nT,true);let o=84;
const put=q=>{const ux=q[3]-q[0],uy=q[4]-q[1],uz=q[5]-q[2],vx=q[6]-q[0],vy=q[7]-q[1],vz=q[8]-q[2],n=[uy*vz-uz*vy,uz*vx-ux*vz,ux*vy-uy*vx],l=Math.hypot(...n)||1;for(let i=0;i<3;i++)v.setFloat32(o+i*4,n[i]/l,true);for(let i=0;i<9;i++)v.setFloat32(o+12+i*4,q[i],true);o+=50};
for(let i=0;i<p.T.length;i+=9)put(p.T.subarray(i,i+9));
const q=new Float32Array(9);for(let i=0;i<m.T.length;i+=9){for(let k=0;k<9;k++)q[k]=m.T[i+k]*p.s+(k%3===2?p.Hp:0);put(q)}
for(let i=0;i<m.I.length;i+=3){for(let k=0;k<3;k++){const a=m.I[i+k]*3;q[k*3]=m.P[a]*p.s;q[k*3+1]=m.P[a+1]*p.s;q[k*3+2]=m.P[a+2]*p.s+p.Hp}put(q)}return b}
return{make,stl,clean,G}})();

/* ---- Names: anatomy picks the root, the skull plan picks the accent ---- */
const Names=(()=>{
const ROOT={eyes:['OCUL','OPTO','ARGO','GLIM'],bulge:['OPHTHAL','GOGGL','OCUL'],horns:['CERAT','CORNU','KERAT','TAURO'],teeth:['ODONT','DENTI','GNASH'],nose:['RHINO','NASO','SNORK'],ears:['OTO','AURI','FLAPP'],cone:['ACRO','CONO','APIC'],lobes:['CEREBR','ENCEPH','GYRO'],hammer:['SPHYR','ZYGO','MALLE'],muzzle:['LYCO','CYNO','PROBO'],warts:['VERRU','PAPILL','BUFO'],barbels:['CIRRI','MYXO','TENTAC'],gaunt:['NECRO','SAPRO','CADAV'],jaw:['GNATH','MANDIB','BRUT'],spines:['ACANTH','ECHIN','SPINO'],crest:['LOPHO','CRIST','PTERO'],block:['QUADR','CUBO','PETRO'],neck:['TRACHE','CERVI'],height:['DOLICH','MACRO'],width:['PLATY','BRACHY'],wrinkle:['RUGO','PLICA'],chin:['MENTO','GENIO'],asym:['SKOLIO','PLAGIO']};
const END=['US','IX','OPS','AX','OID','URA','EX','YX','IDA','ODES','UM','OTH','ULA','ARK','ODON','OMA'];
const ON=['GR','SK','BL','DR','GL','KR','THR','SN','SQU','VR','M','B','G','W','CH','SHR','FL','N','H','D'],VO=['OO','U','A','O','E','I','AU','U','O'],CO=['RG','NK','MP','LCH','BB','ZZ','RK','TH','LM','RB','NGL','DG','LG','X','RM'],TA=['','','US','LE','A','O','ER','WICK','ULA','BY','Y','OCK','IN'];
const RO=['ROT','MOULD','GRAVE','BILE','MAGGO','TOMB','SPORE','GANGR','CLOT','CRYPT','PALL','WORM','ASH','DIRGE','FESTR'],RE=['WICK','GUT','SON','LING','MAW','WORTH','JAW','ELLA','BERT','FIELD','MIRE','LOCK','EN'];
const AL=['X','Z','Q','VL','KH','YTH','ZH','TS','XR','OO','V','KT'],AV=['A','E','I','O','U','Y','AA','EE','UU'],AM=['L','R','N','X','TH','QU','K','ZZ',"K'","L'",'RV','M'],AE=['OTH','UUN','AX','IK','AR','EEN','OR','IS','UL','YX','ON'];
const BAD=/FUC|SHIT|CUNT|NIG|FAG|COCK|TIT|CUM|RAPE|SPIC|KIK|COON|DIC?K|PISS|SLUT|TWAT|WANK|HOMO|NAZI|POES|KAK|KAFF/;
const V=/[AEIOUY]$/,V0=/^[AEIOUY]/,pick=(R,a)=>a[Math.floor(R()*a.length)];
const join=(a,b)=>V.test(a)&&V0.test(b)?a.replace(/[AEIOUY]+$/,'')+b:!V.test(a)&&!V0.test(b)?a+'O'+b:a+b;
/* Children keep the front of the founder's name, or its rhyme: WUMPUS begets WUMPKIN and GRUMPUS */
const KIN=['KIN','OTH','US','ELLA','LING','IX','ULA','OCK','ERT','ARD','INA','OID','ETTE','AX','BERT','OM','IDE','ORG'];
const kin=(root,taken=[])=>{const w=root.split(' ').sort((a,b)=>b.length-a.length)[0]||'',m=w.match(/^([^AEIOUY]*)([AEIOUY]+[^AEIOUY' -]{0,2})/),R=Math.random;if(!m||w.length<3)return'';
 for(let n=0;n<60;n++){let s=R()<.35&&w.length<9?pick(R,ON)+w.slice(m[1].length):m[0]+pick(R,KIN);s=s.replace(/(.)\1\1+/g,'$1$1').replace(/([^AEIOUY'])\1([^AEIOUY])/g,'$1$2').replace(/([AEIOUY])\1?([AEIOUY])(?=[A-Z]{1,3}$)/,(q,a,b)=>a===b?q:a+b);if(s.length>=4&&s.length<=10&&s!==w&&!taken.includes(s)&&!BAD.test(s))return s}return''};
const name=(t,plan,seed)=>{const R=Math.random&&seed===undefined?Math.random:Core.rng(seed);
 for(let n=0;n<60;n++){let s,u=R(),kind=plan==='Shambler'?(u<.65?'z':'b'):plan==='Star visitor'||plan==='Many-eyes'||plan==='Brainiac'?(u<.6?'a':'b'):u<.4?'b':u<.75?'m':u<.87?'a':'z';
  if(kind==='b'){const top=Object.keys(ROOT).map(k=>[k,Math.abs(t[k])<.25?0:(k==='bulge'||k==='width'||k==='height'||k==='block'||k==='cone'||k==='crest'?Math.max(0,t[k]):t[k])]).filter(a=>a[1]>.25).sort((a,b)=>b[1]-a[1]).slice(0,3);s=join(pick(R,ROOT[top.length?pick(R,top)[0]:pick(R,Object.keys(ROOT))]),pick(R,END))}
  else if(kind==='m')s=pick(R,ON)+pick(R,VO)+pick(R,CO)+pick(R,TA);
  else if(kind==='z')s=pick(R,RO)+pick(R,RE);
  else s=pick(R,AL)+pick(R,AV)+pick(R,AM)+pick(R,AE);
  s=s.replace(/(.)\1\1+/g,'$1$1').replace(/([^AEIOUY'])\1([^AEIOUY])/g,'$1$2');if(s.length>=4&&s.length<=10&&!BAD.test(s))return s}
 return'GLOOPS'};name.kin=kin;return name})();
if(typeof module!=='undefined')module.exports={Core,Plate,Names};
