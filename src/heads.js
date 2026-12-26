/* The head grower. Runs in a worker, so the page stays awake while it thinks.
   Units are millimetres "as bred"; x is across, y is towards the viewer, z is up. */
function core(){
/* Every slider: key, label, group. All run -1..1 and 0 is an ordinary face. */
const TRAITS=[
['width','Skull width','Skull'],['height','Skull height','Skull'],['depth','Skull depth','Skull'],['cone','Flat top / conehead','Skull'],['crest','Swept-back crest','Skull'],['lobes','Brain lobes','Skull'],['hammer','Hammerhead','Skull'],['block','Boxiness','Skull'],['taper','Pear / top-heavy','Skull'],['gaunt','Fat / sunken cheeks','Skull'],
['jaw','Jaw','Face'],['chin','Chin','Face'],['muzzle','Muzzle','Face'],['brow','Brow ridge','Face'],['nose','Nose length','Face'],['nosew','Nose width','Face'],['droop','Nose droop','Face'],['mouth','Mouth width','Face'],['lips','Lips','Face'],['grin','Scowl / grin','Face'],['teeth','Teeth','Face'],
['eyes','Eye count','Eyes and ears'],['eyesize','Eye size','Eyes and ears'],['bulge','Hollow / bulging eyes','Eyes and ears'],['spread','Eye spacing','Eyes and ears'],['ears','Ear length','Eyes and ears'],['earup','Ears down / up','Eyes and ears'],
['horns','Horn count','Growths'],['hornlen','Horn length','Growths'],['curl','Horn curl','Growths'],['spines','Mohawk spines','Growths'],['warts','Warts','Growths'],['barbels','Chin tentacles','Growths'],['wrinkle','Wrinkles','Growths'],
['neck','Neck length','Posture'],['neckw','Neck thickness','Posture'],['lean','Lean forward','Posture'],['asym','Lopsided','Posture'],['twist','Twist','Posture']];
const KEYS=TRAITS.map(t=>t[0]);
/* Skull plans. A few genes pushed hard: mild changes to every gene just average out to the same potato. */
const PLANS={
'Townsfolk':{},
'Conehead':{cone:1,width:-.4,height:.3,brow:.4,ears:-.3},
'Hammerhead':{hammer:1,height:-.5,nose:-.8,spread:1,muzzle:.4,ears:-1},
'Star visitor':{taper:.9,height:.5,jaw:-1,nose:-1,eyesize:.9,bulge:.5,mouth:-.8,lips:-.5,ears:-1,neckw:-.8,neck:.6,brow:-1},
'Brute':{jaw:1,block:.8,taper:-.6,brow:.9,neckw:1,neck:-.8,height:-.3,width:.4,eyesize:-.6,teeth:.5},
'Shambler':{gaunt:1,bulge:-1,teeth:.8,nose:-1,lips:-1,asym:.7,neckw:-.5,width:-.3,ears:-.4,wrinkle:.6},
'Snouter':{muzzle:1,depth:.4,nose:-.7,ears:.7,earup:.8,width:-.3,brow:.2,mouth:.2,taper:-.2},
'Brainiac':{lobes:1,taper:.6,height:.2,jaw:-.6,eyesize:.2,wrinkle:.3},
'Sweepback':{crest:1,width:-.5,height:.1,jaw:.3,nose:-.8,brow:.5,teeth:.6,ears:-1},
'Crate':{block:1,cone:-.9,width:.3,jaw:.6,brow:.5,ears:.1},
'Beanpole':{height:1,width:-.9,depth:-.3,nose:.8,droop:.5,chin:.8,ears:.3,neck:.6},
'Toad':{height:-1,width:1,mouth:1,spread:.8,bulge:1,eyesize:.5,nose:-1,gaunt:-1,warts:.8,ears:-1,neckw:.8,neck:-.8},
'Many-eyes':{eyes:1,eyesize:.1,nose:-1,taper:.4,spread:.7,barbels:.5,ears:-1},
'Horned one':{horns:.7,hornlen:.8,curl:.5,chin:.7,brow:.7,width:-.2,ears:.2,earup:-.5},
'Bogfolk':{barbels:1,gaunt:-.6,warts:.5,lips:.7,eyesize:.4,nose:.5,droop:.8,taper:-.5,ears:.4},
'Punk lizard':{spines:1,muzzle:.8,block:.3,ears:-1,nose:-.9,bulge:.5,spread:.6,crest:.4}};
const clamp=(v,a,b)=>v<a?a:v>b?b:v,mix=(a,b,t)=>a+(b-a)*t;
function rng(s){s|=0;return()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const gauss=R=>Math.sqrt(-2*Math.log(1-R()))*Math.cos(6.28318*R());

/* Distance to one primitive: 0 superellipsoid, 1 tapered capsule, 2 ceiling plane, 3 chain of capsules. */
function prim(q,x,y,z){
if(q.t===0){const X=(x-q.a[0])/q.r[0],Y=(y-q.a[1])/q.r[1],Z=(z-q.a[2])/q.r[2];
 if(q.n===2){const k0=Math.sqrt(X*X+Y*Y+Z*Z),e=X/q.r[0],f=Y/q.r[1],g=Z/q.r[2],k1=Math.sqrt(e*e+f*f+g*g);return k1<1e-6?-q.m:k0*(k0-1)/k1}
 const n=q.n,A=Math.abs(X)+1e-6,B=Math.abs(Y)+1e-6,C=Math.abs(Z)+1e-6,k0=Math.pow(Math.pow(A,n)+Math.pow(B,n)+Math.pow(C,n),1/n),e=Math.pow(A/k0,n-1)/q.r[0],f=Math.pow(B/k0,n-1)/q.r[1],g=Math.pow(C/k0,n-1)/q.r[2];return (k0-1)/Math.sqrt(e*e+f*f+g*g)}
if(q.t===1){const bx=q.b[0]-q.a[0],by=q.b[1]-q.a[1],bz=q.b[2]-q.a[2],px=x-q.a[0],py=y-q.a[1],pz=z-q.a[2],h=clamp((px*bx+py*by+pz*bz)/q.l2,0,1),dx=px-bx*h,dy=py-by*h,dz=pz-bz*h;return Math.sqrt(dx*dx+dy*dy+dz*dz)-mix(q.r1,q.r2,h)}
if(q.t===3){let d=1e9;const p=q.p;for(let i=0;i<p.length-1;i++){const a=p[i],b=p[i+1],bx=b[0]-a[0],by=b[1]-a[1],bz=b[2]-a[2],px=x-a[0],py=y-a[1],pz=z-a[2],h=clamp((px*bx+py*by+pz*bz)/(bx*bx+by*by+bz*bz+1e-9),0,1),dx=px-bx*h,dy=py-by*h,dz=pz-bz*h,e=Math.sqrt(dx*dx+dy*dy+dz*dz)-mix(a[3],b[3],h);if(e<d)d=e}return d}
return z-q.h}

/* Genes in, list of blended primitives out. */
function grow(t,seed,lim=45){
/* Growths only sprout past a threshold. Otherwise every head carries a few faint ones, which just reads as noise. */
t={...t};for(const k of['horns','spines','warts','barbels','wrinkle'])t[k]=t[k]<.25?-1:.12+(t[k]-.25)/.75*.88;
const R=rng(seed||1),P=[],lo=[1e9,1e9,-1.6],hi=[-1e9,-1e9,-1e9];
const W=16.5*Math.exp(.42*t.width),D=17.5*Math.exp(.34*t.depth),H=20*Math.exp(.42*t.height);
const nl=9+9*t.neck,nr=Math.min(9.5*Math.exp(.42*t.neckw),W*.95),zc=nl+H*.82,yo=t.lean*9;
const taper=t.taper*.42,bend=t.asym*7,twist=t.twist*.75;
const wz=z=>clamp((z-zc)/H,-1,1.5);
const ext=(p,r)=>{const u=wz(p[2]+r),v=wz(p[2]-r),s=Math.max(1+taper*u,1+taper*v),rad=twist?Math.hypot(p[0],p[1]-yo):0,b=Math.abs(bend)*1.3;
 const x=twist?rad:Math.abs(p[0]),y0=twist?-rad:p[1]-yo,y1=twist?rad:p[1]-yo;
 lo[0]=Math.min(lo[0],-(x+r)*s-b);hi[0]=Math.max(hi[0],(x+r)*s+b);lo[1]=Math.min(lo[1],yo+(y0-r)*s);hi[1]=Math.max(hi[1],yo+(y1+r)*s);hi[2]=Math.max(hi[2],p[2]+r)};
/* op: 1 add, -1 carve, 2 intersect. k is the blend radius. */
const ell=(a,r,k=3,op=1,n=2)=>{const m=Math.min(...r),M=Math.max(...r);P.push({t:0,op,k,a,r,n,m,c:a,R:n>2?M*1.75:M});if(op>0)ext(a,M)};
const cap=(a,b,r1,r2,k=2,op=1)=>{const l2=(a[0]-b[0])**2+(a[1]-b[1])**2+(a[2]-b[2])**2+1e-9,c=[(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2];P.push({t:1,op,k,a,b,r1,r2,l2,c,R:Math.sqrt(l2)/2+Math.max(r1,r2)});if(op>0){ext(a,r1);ext(b,r2)}};
/* A bent tube as one piece. Blending its joints separately would leave a bead at each one. Points are [x,y,z,radius]. */
const chain=(p,k=1,op=1)=>{const c=[0,1,2].map(i=>(Math.min(...p.map(q=>q[i]))+Math.max(...p.map(q=>q[i])))/2),R=Math.max(...p.map(q=>Math.hypot(q[0]-c[0],q[1]-c[1],q[2]-c[2])+q[3]));P.push({t:3,op,k,p,c,R});if(op>0)for(const q of p)ext(q,q[3])};
const local=(x,y,z,n=P.length)=>{let d=1e3;for(let i=0;i<n;i++)d=blend(P[i],d,x,y,z);return d};
/* Walk inwards along a ray until the skin; every feature is glued on this way, whatever the skull shape. */
const skin=(o,v,far=75)=>{const l=Math.hypot(...v);v=v.map(c=>c/l);let s=far;while(s>0){const d=local(o[0]+v[0]*s,o[1]+v[1]*s,o[2]+v[2]*s);if(d<.05)break;s-=Math.max(.25,d*.6)}s=Math.max(s,0);return{p:[o[0]+v[0]*s,o[1]+v[1]*s,o[2]+v[2]*s],v}};
const front=(x,z)=>skin([x,yo-2,z],[0,1,0]).p[1];
const c=[0,yo,zc];
/* Hard parts: eyeballs, teeth, horns, spines. Each is an exact solid with true edges, never blended with the flesh.
   The flesh only knows a core of each, a little smaller, so it can support it from inside without covering it. */
const hard=[],holes=[],T=[],IN=.35;
const core=(p)=>{const c=[0,1,2].map(i=>(Math.min(...p.map(q=>q[i]))+Math.max(...p.map(q=>q[i])))/2);hard.push({t:3,p,c,R:Math.max(...p.map(q=>Math.hypot(q[0]-c[0],q[1]-c[1],q[2]-c[2])+q[3]))});for(const q of p)ext(q,q[3]+IN)};
const norm=v=>{const l=Math.hypot(...v)||1;return v.map(q=>q/l)},cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
/* Skin a stack of rings (same point count, first to last along the axis) and close both ends */
const loft=rings=>{const n=rings[0].length,mid=r=>[0,1,2].map(i=>r.reduce((s,q)=>s+q[i],0)/n),tri=(a,b,d)=>T.push(...a,...b,...d);
 for(let k=0;k<rings.length-1;k++)for(let i=0;i<n;i++){const j=(i+1)%n,A=rings[k],B=rings[k+1];tri(A[i],A[j],B[j]);tri(A[i],B[j],B[i])}
 const a=rings[0],b=rings[rings.length-1],ma=mid(a),mb=mid(b);for(let i=0;i<n;i++){const j=(i+1)%n;tri(ma,a[j],a[i]);tri(mb,b[i],b[j])}};
/* u and v span the ring; u x v must point along the axis */
const ring=(o,u,v,a,b,n)=>Array.from({length:n},(_,i)=>{const t=i/n*6.283185307,x=Math.cos(t)*a,y=Math.sin(t)*b;return[0,1,2].map(j=>o[j]+u[j]*x+v[j]*y)});
/* Eyeball turned on a lathe: white, a stepped iris, and a flat-bottomed pupil with a true rim */
const eyeball=(o,r,gaze)=>{const w=norm(gaze),u=norm(cross([0,0,1],w)),v=cross(w,u),at=(d,q)=>ring([0,1,2].map(j=>o[j]+w[j]*d),u,v,q,q,40),L=[],st=Math.max(.3,r*.085),ir=.6,pr=Math.max(.62,r*.27),R2=r+st;
 for(let i=1;i<=22;i++){const a=Math.PI*(1-i/22)+Math.asin(ir)*(i/22);L.push(at(r*Math.cos(a),r*Math.sin(a)))}
 const a0=Math.asin(ir*r/R2),a1=Math.asin(pr/R2);for(let i=0;i<=5;i++){const a=mix(a0,a1,i/5);L.push(at(R2*Math.cos(a),R2*Math.sin(a)))}
 const depth=Math.max(.8,r*.3),fl=R2*Math.cos(a1)-depth;L.push(at(fl,pr*.94));loft(L);
 core([[...o,r-IN],[...o,r-IN]]);const h=[0,1,2].map(j=>o[j]+w[j]*(fl+pr*.6)),e=[0,1,2].map(j=>o[j]+w[j]*(r+3));holes.push({t:3,p:[[...h,pr+.45],[...e,pr+.45]],c:h,R:99})};
/* Curved horn or tusk. Points are [x,y,z,radius]; ribs gives it growth rings with real steps */
const horn=(pts,ribs,flat=1)=>{const P=[],n=pts.length,g=i=>pts[clamp(i,0,n-1)];for(let i=0;i<n-1;i++)for(let k=0;k<10;k++){const t=k/10,a=g(i-1),b=g(i),d=g(i+1),e=g(i+2);P.push([0,1,2,3].map(j=>j===3?mix(b[3],d[3],t):.5*(2*b[j]+(d[j]-a[j])*t+(2*a[j]-5*b[j]+4*d[j]-e[j])*t*t+(3*b[j]-a[j]-3*d[j]+e[j])*t*t*t)))}P.push(pts[n-1]);
 const L=[];let u=[1,0,0],run=0;const last=P.length-1;P.forEach((q,i)=>{const w=norm([0,1,2].map(j=>P[Math.min(last,i+1)][j]-P[Math.max(0,i-1)][j]));u=norm(cross(cross(w,Math.abs(w[0])>.95?[0,1,0]:u),w));const v=cross(w,u),a=q[3];
  const step=ribs&&i>3&&i<last-3&&i%3===0;if(step)L.push(ring(q,u,v,a*.86*flat,a*.86,28));L.push(ring(q,u,v,a*flat*(step?1.04:1),a*(step?1.04:1),28))});loft(L);
 core(pts.map(q=>[q[0],q[1],q[2],Math.max(.15,q[3]*flat*.86-IN)]))};
/* Tooth: a bevelled peg or a faceted fang, from root to tip */
const tooth=(a,b,w,d,fang)=>{const ax=norm([b[0]-a[0],b[1]-a[1],b[2]-a[2]]),u=norm(cross([0,1,0],ax)),v=cross(ax,u),lay=(t,f)=>{const o=[0,1,2].map(j=>mix(a[j],b[j],t)),q=.42;return[[1,-q],[1,q],[q,1],[-q,1],[-1,q],[-1,-q],[-q,-1],[q,-1]].map(([x,y])=>[0,1,2].map(j=>o[j]+u[j]*x*w*f+v[j]*y*d*f))};
 loft(fang?[lay(0,1),lay(.45,.86),lay(1,.12)]:[lay(0,.92),lay(.86,1),lay(1,.8)]);core([[...a,Math.max(.2,Math.min(w,d)*.9-IN)],[...b,fang?.12:Math.max(.2,Math.min(w,d)*.7-IN)]])};

/* Skull */
const sq=2+Math.max(0,t.block)*4;
ell(c,[W,D,H],1,1,sq);
{const j=t.jaw,w=W*(.6+.36*j),h=H*(.4+.12*j);if(j>-.9)ell([0,yo+D*.22,zc-H*.52],[Math.max(4,w),D*(.66+.16*j),h],5,1,2+Math.max(0,j+t.block)*1.6)}
/* Slice the lid off before the crest and lobes go on, or it would slice those too */
if(t.cone<-.05){P.push({t:2,op:2,k:3,h:zc+H*(1+.62*t.cone),c,R:1e3})}
if(t.cone>.05)cap([0,yo,zc+H*.35],[0,yo-t.cone*5,zc+H*(.9+1.05*t.cone)],Math.min(W,D)*.66,mix(6,2.2,t.cone),6);
if(t.crest>.05)cap([0,yo-D*.15,zc+H*.2],[0,yo-D*(.5+1.25*t.crest),zc+H*(.5+.75*t.crest)],Math.min(W,H)*.74,mix(8,3.5,t.crest),6);
if(t.lobes>.05){const l=t.lobes;for(const s of[-1,1]){ell([s*W*.46,yo+D*.12,zc+H*.5],[W*(.42+.2*l),D*(.5+.14*l),H*(.42+.2*l)],1.6);if(l>.45)ell([s*W*.44,yo-D*.55,zc+H*.42],[W*(.36+.2*l),D*(.4+.14*l),H*(.38+.18*l)],1.6)}}
if(t.hammer>.05){const h=t.hammer;ell([0,yo+D*.22,zc+H*.12],[W*(1+1.15*h),D*.5,H*.3],7,1,2.6)}
if(t.gaunt>.05)for(const s of[-1,1])ell([s*W*.92,yo+D*.55,zc-H*.3],[W*(.2+.28*t.gaunt),D*.5,H*(.2+.16*t.gaunt)],4,-1);
if(t.gaunt<-.05)for(const s of[-1,1]){const r=W*(.2-.26*t.gaunt);ell([s*W*.55,yo+D*.5,zc-H*.34],[r,r*.95,r],3)}
if(t.muzzle>.05){const m=t.muzzle;cap([0,yo+D*.3,zc-H*.28],[0,yo+D*(.85+.95*m),zc-H*.42],Math.min(W,H)*.62,Math.min(W,H)*mix(.5,.4,m),5)}
if(t.chin>.05){const s=t.chin;cap([0,yo+D*.45,zc-H*.62],[0,yo+D*.7+7*s,zc-H*.82-3*s],5,2.5+3*s,4)}
cap([0,0,-4],[0,0,Math.max(4,zc-H*.15)],nr*1.06,nr*.9,5);P[P.length-1].raw=1;
const nSkull=P.length;

/* Eyes first need a height; the hammer carries them outwards. */
const mz=t.muzzle>.05?t.muzzle:0,ec=t.eyes<-.55?1:t.eyes<.3?2:t.eyes<.55?3:t.eyes<.75?4:t.eyes<.92?5:7;
let er=4.1*Math.exp(.55*t.eyesize)*(ec===1?1.55:ec>3?.78:1);er=Math.min(er,W*(ec===1?.6:.42));
const ez=zc+H*(.12+.1*mz),half=clamp(W*(.42+.17*t.spread)*(1+Math.max(0,t.hammer)*1.15),er*1.08,W*2);
const E=[];if(ec===1)E.push([0,ez]);else if(ec<4)for(let i=0;i<ec;i++)E.push([mix(-half,half,i/(ec-1)),ez+(ec===3&&i===1?er*1.5:0)]);
else{const top=ec>>1,bot=ec-top;for(let i=0;i<bot;i++)E.push([mix(-half,half,bot>1?i/(bot-1):.5),ez-er*.5]);for(let i=0;i<top;i++)E.push([mix(-half,half,(i+1)/(top+1)),ez+er*1.9])}
E.forEach((e,i)=>{e[1]+=t.asym*(i%2?2.6:-1.2);e[2]=er*(1+t.asym*(i%2?.3:-.2));e[3]=front(e[0],e[1])});
if(t.brow>-.5&&ec<4){const b=t.brow+.5,r=1.1+1.5*b,ang=1.2+2.2*t.brow;for(const s of[-1,1]){const x=ec===1?er*1.1:half+er*.9,z=ez+er+r*.4,pt=(X,Z)=>[X,front(X,Z)+r*.1,Z];const A=pt(s*.5,z-ang*.4),B=pt(s*x*.55,z),C=pt(s*x,z+ang);chain([[...A,r],[...B,r*1.05],[...C,r*.6]],2)}}
for(const[x,z,r,y]of E){
 if(t.bulge>-.35){const o=y-r*(.42-.5*Math.max(0,t.bulge));ell([x,o+r*.5,z],[r*1.18,r*1.1,r*1.18],1.6,-1);eyeball([x,o,z],r,[x/W*.22,1,-.04]);
  ell([x,o-r*.12,z+r*.34],[r*1.16,r*1.08,r*.86],.5)}
 else{const g=-t.bulge;ell([x,y+r*.1,z],[r*1.15,r*(.8+.7*g),r*1.05],1.8,-1);if(g<.92)eyeball([x,y-r*.62,z],r*.6,[x/W*.15,1,0])}}

/* Nose, or the hole where one used to be */
const zn=mz?zc-H*.24:Math.min(ez-er*.4,zc-H*.04);
if(t.nose>-.45){const L=5.5*Math.exp(.85*t.nose),r=2.7*Math.exp(.6*t.nosew),y=front(0,zn),dz=-(.55+.9*t.droop),l=Math.hypot(1,dz),e=[0,y+L/l,zn+L*dz/l];
 cap([0,y-1.5,zn+r*1.3],e,r*.8,r,2);if(t.nosew>-.2)for(const s of[-1,1])ell([s*r*.85,e[1]-r*.5,e[2]-r*.1],[r*.6,r*.75,r*.6],1)}
else if(!mz)for(const s of[-1,1])cap([s*.7,front(0,zn-2)+.4,zn],[s*1.7,front(s*1.7,zn-5)+.4,zn-4.5],.9,1.3,.8,-1);
else for(const s of[-1,1]){const y=front(s*2.4,zc-H*.3);ell([s*2.4,y+.3,zc-H*.3],[1.2,1.6,1],.7,-1)}

/* Mouth: a chain of segments that follows the skin */
{const mw=Math.min(W*.92,(mz?6.5:7.5)*Math.exp(.6*t.mouth)),zm=mz?zc-H*.52:zc-H*(.5+.04*t.jaw),N=12,cv=t.grin*4.2,gap=.75+(t.teeth>.12?.45+t.teeth*1.9:0)+(t.lips<-.4?.4:0),pt=[];
 for(let i=0;i<=N;i++){const u=i/N*2-1,x=u*mw,z=zm+cv*(u*u-.4)+t.asym*u*2.2;pt.push([x,front(x,z),z])}
 const lip=1.35+1.25*t.lips;if(lip>.35)for(const s of[1,-1])chain(pt.map((q,j)=>{const e=Math.sqrt(Math.max(0,1-(j/N*2-1)**2));return[q[0],q[1]-lip*.1,q[2]+s*(gap*.6*e+lip*.62),lip*(.55+.5*e)]}),1);
 chain(pt.map((q,j)=>[q[0],q[1]+.6,q[2],gap*(.45+.55*Math.sqrt(Math.max(0,1-(j/N*2-1)**2)))]),.5,-1);
 if(t.teeth>.12){chain(pt.slice(1,-1).map(q=>[q[0]*.94,q[1]-1,q[2],gap*.8]),.4,-1);
  /* How far out the print filler under the upper lip and cheek will reach: teeth stand just proud of that */
  const slope=Math.tan((lim-1.5)*Math.PI/180),shade=(x,z)=>{let y=front(x,z)+Math.max(.2,lip*.9);for(let h=1;h<12;h+=1)y=Math.max(y,front(x,z+h)+(h<gap+lip*1.6?Math.max(0,lip*.9):0)-h*slope);return Math.min(y+.2,front(x,z)+Math.max(0,lip*.9)+2.4)};
  /* Each lower tooth carries the upper one: they meet at a bevelled joint, so nothing hangs in the air. Fangs lie over the row. */
  const n=Math.round(clamp(mw*(.72-.2*t.teeth),4,9)),w=mw*.88/n;for(let i=0;i<n;i++){const u=(i+.5)/n*2-1,x=u*mw*.88,z=zm+cv*(u*u-.4)+t.asym*u*2.2,e=Math.sqrt(1-u*u*.75),G=gap*e+.7,m=z+(R()-.5)*gap*e*(.3+t.teeth),lean=(R()-.5)*w*.5*t.teeth,d=Math.max(.8,w*.6),y=shade(x,z)-d,gone=R()<.16*t.teeth,f=R()<.42*t.teeth;
   if(gone)continue;tooth([x,y-1,z-G],[x+lean,y-.1,m+.06],w*.9,d,false);tooth([x,y-.5,z+G],[x+lean,y,m-.06],w*.94,d,false);
   if(f)tooth([x,y+.25,z+G],[x+lean,y+.45,m-gap*e*.6],w*.8,d,true)}
  if(t.teeth>.55)for(const s of[-1,1]){const x=s*mw*.7,z=zm+cv*.1,y=shade(x,z)-1.1,k=t.teeth;horn([[x,y-1.9,z-gap-.6,1.6],[x*1.05,y+1.5,z+.6,1.5],[x*1.13,y+2.1,z+3.2*k,1],[x*1.12,y+1.5,z+6*k,.2]],false)}}}

/* Ears */
if(t.ears>-.6)for(const s of[-1,1]){const k=1+s*t.asym*.35,L=(5+12*(t.ears+.6)/1.6)*k,a=.35+1.05*t.earup,b=skin([0,yo-1,zc+H*.02],[s,-.05,.02]),r=2.2+L*.2,p=[b.p[0]-s*1.5,b.p[1],b.p[2]],e=[p[0]+s*Math.cos(a)*L,p[1]-L*.18,p[2]+Math.sin(a)*L];
 cap(p,e,r,Math.max(1.3,r*.42),2);const m=[mix(p[0],e[0],.45),mix(p[1],e[1],.45)+r*.95,mix(p[2],e[2],.45)];ell(m,[r*.62+L*.1*Math.abs(Math.cos(a)),r*.7,r*.62+L*.1*Math.abs(Math.sin(a))],.9,-1)}

/* Horns: three-jointed, fanned across the crown */
if(t.horns>.1){const n=1+Math.floor((t.horns-.1)/.901*5),L=(9+11*(t.hornlen+1)/2+4*Math.max(0,t.hornlen))/3,r0=2.1+1.3*(t.hornlen+1)/2;
 for(let i=0;i<n;i++){const u=n===1?0:i/(n-1)*2-1,b=skin(c,[u*.95,.18,1-.25*Math.abs(u)]);let a=Math.atan2(u*1.1,1),f=.25,p=b.p.map((q,j)=>q-b.v[j]*1.5);const side=u<0?-1:u>0?1:0,H=[[...p,r0]];
  for(let j=0;j<3;j++){const v=[Math.sin(a)*Math.cos(f),Math.sin(f),Math.cos(a)*Math.cos(f)],e=p.map((q,m)=>q+v[m]*L);H.push([...e,r0*(1-(j+1)*.29)]);p=e;if(side)a-=side*t.curl*.62;else f-=t.curl*.5}H[3][3]=.22;horn(H,true)}}
if(t.spines>.1){const n=5+Math.round(3*t.spines);for(let i=0;i<n;i++){const u=i/(n-1),a=mix(.75,-1.35,u),b=skin(c,[0,Math.sin(a),Math.cos(a)]),L=(3+10*t.spines)*(.55+.45*Math.sin(3.14*(u*.8+.15)))*(.85+.3*R()),v=b.v;horn([[...b.p.map((q,j)=>q-v[j]*1.8),2.7],[b.p[0],b.p[1]+v[1]*L*.5-.3,b.p[2]+v[2]*L*.5,1.9],[b.p[0],b.p[1]+v[1]*L-1.8,b.p[2]+v[2]*L+.8,.2]],false,.62)}}
if(t.warts>.1){const n=Math.round(6+20*t.warts);for(let i=0;i<n;i++){const v=[R()*2-1,R()*2-1,R()*1.5-.45];if(v[1]>.35&&Math.abs(v[0])<.55&&v[2]<.55)continue;const b=skin(c,v),r=.9+R()*R()*2.6;ell(b.p.map((q,j)=>q-b.v[j]*r*.25),[r,r,r],.8)}}
if(t.barbels>.1){const n=3+Math.round(4*t.barbels);for(let i=0;i<n;i++){const u=i/(n-1)*2-1,x=u*W*.55,z=zc-H*.72,y=front(x,z),L=(5+9*t.barbels)*(.7+.5*R()),w=(R()-.5)*3;let p=[x,y-1,z],e=[x+w*.5,y+2.2,Math.max(2,z-L*.5)],g=[x+w,y+1+R()*2.5,Math.max(1.5,z-L)];chain([[...p,2.1],[...e,1.7],[...g,1.1]],1.2)}}
/* The skull's taper, twist and bend, applied to the hard parts point by point */
const warp=(x,y,Z)=>{const u=clamp((Z-zc)/H,-1,1.5),up=clamp((u+1)/2,0,1.2),k=1+taper*u;y-=yo;if(twist){const a=-twist*(up-.6),c=Math.cos(a),n=Math.sin(a),q=x*c-y*n;y=x*n+y*c;x=q}return[x*k+bend*up*up,y*k+yo,Z]};
for(let i=0;i<T.length;i+=3){const q=warp(T[i],T[i+1],T[i+2]);T[i]=q[0];T[i+1]=q[1]}
return{hard,holes,T,P,nSkull,zc,H,W,yo,taper,bend,twist,lo,hi,wr:Math.max(0,t.wrinkle)}}

/* Smooth union, carve and intersect */
function blend(q,d,x,y,z){const k=q.k;
if(q.op===2){const s=z-q.h,h=Math.max(k-Math.abs(d-s),0)/k;return Math.max(d,s)+h*h*k*.25}
const dx=x-q.c[0],dy=y-q.c[1],dz=z-q.c[2],far=Math.sqrt(dx*dx+dy*dy+dz*dz)-q.R;
if(q.op===1){if(far>d+k)return d;const s=prim(q,x,y,z),h=Math.max(k-Math.abs(d-s),0)/k;return Math.min(d,s)-h*h*k*.25}
if(-far<d-k)return d;const s=-prim(q,x,y,z),h=Math.max(k-Math.abs(d-s),0)/k;return Math.max(d,s)+h*h*k*.25}
/* Whole head, with taper, twist and lopsided bend undone first */
function field(g,X,Y,Z,hole){const u=clamp((Z-g.zc)/g.H,-1,1.5),up=clamp((u+1)/2,0,1.2),s=1/(1+g.taper*u);let x=(X-g.bend*up*up)*s,y=(Y-g.yo)*s;
if(g.twist){const a=g.twist*(up-.6),c=Math.cos(a),n=Math.sin(a),t=x*c-y*n;y=x*n+y*c;x=t}y+=g.yo;
if(hole){let d=1e3;for(const q of g.holes)d=Math.min(d,prim(q,x,y,Z));return d}
let d=1e3;const P=g.P;for(let i=0;i<P.length;i++){const q=P[i];d=q.raw?blend(q,d,X,Y,Z):blend(q,d,x,y,Z);
 if(i===g.nSkull-1&&g.wr>0&&d<6)d+=g.wr*.75*Math.sin(Z*1.25+Math.sin(x*.28)*1.7+Math.sin(y*.2))}
for(const q of g.hard){const a=x-q.c[0],b=y-q.c[1],c=Z-q.c[2];if(Math.sqrt(a*a+b*b+c*c)-q.R<d)d=Math.min(d,prim(q,x,y,Z))}
return Math.max(d*.9,-1.2-Z)}

/* A crease sharper than the grid comes out as a staircase. So round every crease to about one nozzle line
   (0.45 mm) before meshing: small 1-2-1 blurs of the distance field, only near the skin. Flat areas don't move. */
function soften(G,nx,ny,nz,cell,passes){const nxy=nx*ny,near=[];for(let k=1;k<nz-1;k++)for(let j=1;j<ny-1;j++)for(let i=1;i<nx-1;i++){const o=i+j*nx+k*nxy;if(Math.abs(G[o])<2.6*cell)near.push(o)}
const N=new Uint32Array(near),T=new Float32Array(N.length);
for(let p=0;p<passes;p++)for(const s of[1,nx,nxy]){for(let q=0;q<N.length;q++){const o=N[q],m=G[o],lim=1.05*cell;T[q]=m*.5+.25*(clamp(G[o-s],m-lim,m+lim)+clamp(G[o+s],m-lim,m+lim))}for(let q=0;q<N.length;q++)G[N[q]]=T[q]}}

/* Fill a grid, then the trick that makes everything printable:
   every solid point must lean on solid that sits below it and closer to the neck, at the limit angle.
   Looking up that slope from an empty point and meeting flesh means the point becomes flesh too. */
function carve(t,seed,lim,cell,maxN){
const g=grow(t,seed,lim),lo=g.lo.map(v=>v-2),hi=g.hi.map(v=>v+2);lo[2]=-1.7;
const size=Math.max(hi[0]-lo[0],hi[1]-lo[1],hi[2]-lo[2]);cell=Math.max(cell,size/maxN);
const n=[0,1,2].map(i=>Math.ceil((hi[i]-lo[i])/cell)+2),[nx,ny,nz]=n,nxy=nx*ny,F=new Float32Array(nxy*nz).fill(9),B=6;
for(let k0=0;k0<nz;k0+=B)for(let j0=0;j0<ny;j0+=B)for(let i0=0;i0<nx;i0+=B){
 const c=(B-1)/2*cell,d=field(g,lo[0]+i0*cell+c,lo[1]+j0*cell+c,lo[2]+k0*cell+c),rad=c*1.7321,skip=Math.abs(d)>rad*1.7+1.5,v=(Math.abs(d)-rad)*Math.sign(d);
 for(let k=k0;k<Math.min(nz,k0+B);k++)for(let j=j0;j<Math.min(ny,j0+B);j++)for(let i=i0;i<Math.min(nx,i0+B);i++)F[i+j*nx+k*nxy]=skip?v:field(g,lo[0]+i*cell,lo[1]+j*cell,lo[2]+k*cell)}
const G=F.slice(),tan=Math.tan((lim-1.5)*Math.PI/180),cs=Math.cos(lim*Math.PI/180);
const at=(x,y,z)=>{const i=x|0,j=y|0,k=z|0;if(x<0||y<0||i>=nx-1||j>=ny-1||k>=nz-1)return 9;const a=x-i,b=y-j,c=z-k,o=i+j*nx+k*nxy;
 return mix(mix(mix(F[o],F[o+1],a),mix(F[o+nx],F[o+nx+1],a),b),mix(mix(F[o+nxy],F[o+nxy+1],a),mix(F[o+nxy+nx],F[o+nxy+nx+1],a),b),c)};
let solid=0,added=0,cx=0,cy=0,cz=0;
for(let k=1;k<nz-1;k++){const Z=lo[2]+k*cell;for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){const o=i+j*nx+k*nxy;let d=F[o];
 if(d>0&&Z>-1.2){const X=lo[0]+i*cell,Y=lo[1]+j*cell,rho=Math.hypot(X,Y),ux=rho>.4?X/rho*tan:0,uy=rho>.4?Y/rho*tan:0;let s=Math.max(.5,d/cell*cs*.8),best=0;
  while(k+s<nz-1){const e=at(i+ux*s,j+uy*s,k+s);if(e<d){d=e;best=s;if(d<-cell)break}if(e===9&&(i+ux*s<0||i+ux*s>nx||j+uy*s<0||j+uy*s>ny))break;s+=Math.max(.5,e/cell*cs*.8)}
  /* The march samples the slope in steps, which leaves ripples. Near the skin, home in on the true closest approach. */
  if(best&&Math.abs(d)<3.2*cell){const f=v=>field(g,X+ux*v*cell,Y+uy*v*cell,Z+v*cell);let a=Math.max(0,best-1),b=best+1;for(let r=0;r<5;r++){const p=a+(b-a)*.382,q=a+(b-a)*.618;if(f(p)<f(q))b=q;else a=p}d=Math.min(F[o],f((a+b)/2))}
  if(d<0)added++}
 if(d<0){solid++;cx+=lo[0]+i*cell;cy+=lo[1]+j*cell;cz+=Z}
 if(i===0||j===0||i===nx-1||j===ny-1)d=Math.max(d,.5*cell);G[o]=d}}
soften(G,nx,ny,nz,cell,Math.max(1,Math.round((.45/cell)**2*1.6)));
/* Pupils are cut last, or the print reshaping would fill them in again. Their roofs are short bridges. */
if(g.holes.length)for(let k=1,o=nxy;k<nz-1;k++)for(let j=0;j<ny;j++)for(let i=0;i<nx;i++,o++)if(G[o]<3*cell)G[o]=Math.max(G[o],-field(g,lo[0]+i*cell,lo[1]+j*cell,lo[2]+k*cell,true));
for(let o=0;o<G.length;o++)if(Math.abs(G[o])<.02*cell)G[o]=G[o]<0?-.02*cell:.02*cell;
for(let o=0;o<nxy;o++){G[o]=Math.max(G[o],cell);G[o+(nz-1)*nxy]=Math.max(G[o+(nz-1)*nxy],cell)}
return{T:g.T,F,G,n,lo,cell,added:added/Math.max(1,solid),vol:solid*cell**3,com:[cx/solid,cy/solid,cz/solid]}}

/* Marching cubes case table: the classic Lorensen/Bourke table, taken from three.js (MIT, (c) 2010-2024 three.js authors). */
/* Marching cubes: grid in, watertight indexed mesh out */
const TT=',083,019,183981,12a,08312a,92a029,2832a8a98,3b2,0b28b0,19023b,1b219b98b,3a1ba3,0a108a8ba,3903b9ba9,98aa8b,478,430734,019847,419471731,12a847,34730412a,92a902847,2a9297273794,8473b2,b47b24204,90184723b,47b94b9b2921,3a13ba784,1ba14b1047b4,47890b9bab03,47b4b99ba,954,954083,054150,854835315,12a954,30812a495,52a542402,2a5325354348,95423b,0b208b495,05401523b,21525828b485,a3ba13954,4950818a18ba,54050b5bab03,54858aa8b,978579,930953573,078017157,153357,978957a12,a12950530573,802825857a52,2a5253357,7957893b2,95797292027b,23b018178157,b21b17715,958857a13a3b,5705097b010aba0,ba0b03a50807570,ba57b5,a65,0835a6,9015a6,1831985a6,165261,165126308,965906026,598582526328,23ba65,b08b20a65,01923b5a6,5a61929b298b,63b653513,08b0b50515b6,3b6036065059,65969bb98,5a6478,43047365a,1905a6847,a65197173794,612651478,125526304347,847905065026,739794329596269,3b2784a65,5a647242027b,01947823b5a6,9219b294b7b45a6,8473b53515b6,51b5b610b7b404b,059065036b63847,65969b4797b9,a4964a,4a649a083,a01a60640,83181686461a,149124264,308129249264,024426,832824426,a49a64b23,08228b49a4a6,3b201606461a,64161a48121b8b1,964936913b63,8b1810b61914641,3b6360064,648b68,7a678a89a,0730a709a67a,a671a7178180,a67a71173,126168189867,269291679093739,780706602,732672,23ba68a89867,20727b09767a9a7,1801781a767a23b,b21b17a61671,896867916b63136,091b67,7807063b0b60,7b6,76b,308b76,019b76,819831b76,a126b7,12a3086b7,2902a96b7,6b72a3a83a98,723627,708760620,276237019,162186198876,a76a17137,a7617a187108,03707a0a96a7,76a7a88a9,684b86,36b306046,86b846901,946963931b36,6846b82a1,12a30b06b046,4b846b0292a9,a93a32943b36463,823842462,042462,190234246438,194142246,8138618466a1,a10a06604,4634386a3039a93,a946a4,49576b,083495b76,50154076b,b76834354315,954a1276b,6b712a083495,76b54a42a402,348354325a52b76,723762549,954086062687,362376150540,628687218485158,954a16176137,16a176107870954,40a4a503a6a737a,76a7a854a48a,6956b9b89,36b063056095,0b805b01556b,6b3635531,12a95b9b8b56,0b306b09656912a,b85b56805a52025,6b36352a3a53,589528562382,956960062,158180568382628,156216,13616a386569896,a10a06950560,03856a,a56,b5a75b,b5ab75830,5b75ab190,a75ab7981831,b12b71751,08312717572b,9759279022b7,75272b592328982,25a235375,820852875a25,9015a35373a2,982921872a25752,135375,087071175,903935537,987597,5845a8ab8,5045b05abb30,01984a8aba45,ab4a45b34941314,2512852b8458,04b0b345b2b151b,0250592b5458b85,9452b3,25a352345384,5a2524420,3a235a385458019,5a2524192942,845853351,045105,845853905035,945,4b749b9ab,0834979b79ab,1ab1b414074b,3143481a474bab4,4b79b492b912,9749b791b2b1083,b74b42240,b74b42834324,29a279237749,9a7974a27870207,37a3a274a1a040a,1a2874,491417713,491417081871,403743,487,9a8ab8,30939bb9a,01a0a88ab,31ab3a,12b1b99b8,30939b1292b9,02b80b,32b,23828aa89,9a2092,23828a0181a8,1a2,138918,091,038,'.split(',').map(s=>[...s].map(c=>parseInt(c,16)));
const EA=[0,1,3,0,4,5,7,4,0,1,2,3],EB=[1,2,2,3,5,6,6,7,4,5,6,7],CX=[0,1,1,0,0,1,1,0],CY=[0,0,1,1,0,0,1,1],CZ=[0,0,0,0,1,1,1,1],AX=[0,1,0,1,0,1,0,1,2,2,2,2];
function mesh(c,smooth=4){const{F,G,n:[nx,ny,nz],lo,cell}=c,nxy=nx*ny,pos=[],add=[],idx=[];let slab=[new Int32Array(nxy*3).fill(-1),new Int32Array(nxy*3).fill(-1)];const off=CX.map((x,i)=>x+CY[i]*nx+CZ[i]*nxy);
for(let k=0;k<nz-1;k++){for(let j=0;j<ny-1;j++)for(let i=0;i<nx-1;i++){const o=i+j*nx+k*nxy;let m=0;for(let v=0;v<8;v++)if(G[o+off[v]]<0)m|=1<<v;if(!m||m===255)continue;const T=TT[m],id=[];
 for(const e of T){const a=EA[e],b=EB[e],S=slab[CZ[a]],h=((i+CX[a])+(j+CY[a])*nx)*3+AX[e];let v=S[h];if(v<0){const p=G[o+off[a]],q=G[o+off[b]],t=p/(p-q);v=pos.length/3;pos.push(lo[0]+(i+mix(CX[a],CX[b],t))*cell,lo[1]+(j+mix(CY[a],CY[b],t))*cell,lo[2]+(k+mix(CZ[a],CZ[b],t))*cell);add.push(mix(F[o+off[a]],F[o+off[b]],t)>cell*.35+.15?1:0);S[h]=v}id.push(v)}
 for(let q=0;q<id.length;q+=3)idx.push(id[q],id[q+2],id[q+1])}
 slab=[slab[1],slab[0]];slab[1].fill(-1)}
const P=new Float32Array(pos),I=new Uint32Array(idx),N=new Float32Array(P.length);
/* Taubin smoothing: one step in, one slightly larger step out. Grid ripple goes, volume stays. */
{const S=new Float32Array(P.length),K=new Uint8Array(P.length/3);for(let r=0;r<smooth*2;r++){S.fill(0);K.fill(0);
 for(let q=0;q<I.length;q+=3)for(let e=0;e<3;e++){const a=I[q+e]*3,b=I[q+(e+1)%3]*3;S[a]+=P[b];S[a+1]+=P[b+1];S[a+2]+=P[b+2];K[a/3]++}
 const w=r%2?-.53:.5;for(let v=0;v<K.length;v++)if(P[v*3+2]>-1)for(let i=0;i<3;i++)P[v*3+i]+=w*(S[v*3+i]/K[v]-P[v*3+i])}}
for(let q=0;q<I.length;q+=3){const a=I[q]*3,b=I[q+1]*3,d=I[q+2]*3,ux=P[b]-P[a],uy=P[b+1]-P[a+1],uz=P[b+2]-P[a+2],vx=P[d]-P[a],vy=P[d+1]-P[a+1],vz=P[d+2]-P[a+2],x=uy*vz-uz*vy,y=uz*vx-ux*vz,z=ux*vy-uy*vx;for(const v of[a,b,d]){N[v]+=x;N[v+1]+=y;N[v+2]+=z}}
/* Shade from the smooth field, not from the triangles, whose slivers would show as speckle */
{const g=(x,y,z)=>{const i=Math.min(nx-2,Math.max(0,x|0)),j=Math.min(ny-2,Math.max(0,y|0)),k=Math.min(nz-2,Math.max(0,z|0)),a=x-i,b=y-j,c=z-k,o=i+j*nx+k*nxy;return mix(mix(mix(G[o],G[o+1],a),mix(G[o+nx],G[o+nx+1],a),b),mix(mix(G[o+nxy],G[o+nxy+1],a),mix(G[o+nxy+nx],G[o+nxy+nx+1],a),b),c)};
for(let v=0;v<P.length;v+=3){if(P[v+2]<0)continue;const x=(P[v]-lo[0])/cell,y=(P[v+1]-lo[1])/cell,z=(P[v+2]-lo[2])/cell,a=g(x+1,y,z)-g(x-1,y,z),b=g(x,y+1,z)-g(x,y-1,z),c=g(x,y,z+1)-g(x,y,z-1),l=Math.hypot(a,b,c),m=Math.hypot(N[v],N[v+1],N[v+2])||1;if(l>.4*cell&&(a*N[v]+b*N[v+1]+c*N[v+2])/l/m>.5){N[v]=a;N[v+1]=b;N[v+2]=c}}}
let top=0,foot=[0,0,0,0],r=0;for(let v=0;v<P.length;v+=3){const l=Math.hypot(N[v],N[v+1],N[v+2])||1;N[v]/=l;N[v+1]/=l;N[v+2]/=l;top=Math.max(top,P[v+2]);r=Math.max(r,Math.hypot(P[v],P[v+1]));if(P[v+2]<cell){foot[0]=Math.min(foot[0],P[v]);foot[1]=Math.max(foot[1],P[v]);foot[2]=Math.min(foot[2],P[v+1]);foot[3]=Math.max(foot[3],P[v+1])}}
const T=new Float32Array(c.T);for(let v=0;v<T.length;v+=3){top=Math.max(top,T[v+2]);r=Math.max(r,Math.hypot(T[v],T[v+1]))}
return{P,N,I,T,TN:facet(T),A:new Float32Array(add),top,foot,r,added:c.added,com:c.com,vol:c.vol}}
/* Normals for the hard parts: smooth across gentle bends, sharp across edges */
function facet(T){const N=new Float32Array(T.length),F=new Float32Array(T.length/3),M=new Map();for(let i=0;i<T.length;i+=9){const ux=T[i+3]-T[i],uy=T[i+4]-T[i+1],uz=T[i+5]-T[i+2],vx=T[i+6]-T[i],vy=T[i+7]-T[i+1],vz=T[i+8]-T[i+2],q=i/3;F[q]=uy*vz-uz*vy;F[q+1]=uz*vx-ux*vz;F[q+2]=ux*vy-uy*vx;for(let k=0;k<3;k++){const h=Math.round(T[i+k*3]*500)+','+Math.round(T[i+k*3+1]*500)+','+Math.round(T[i+k*3+2]*500);let l=M.get(h);if(!l)M.set(h,l=[]);l.push(i+k*3)}}
for(const l of M.values())for(const a of l){const p=(a/9|0)*3,lp=Math.hypot(F[p],F[p+1],F[p+2])||1;let x=0,y=0,z=0;for(const b of l){const q=(b/9|0)*3,lq=Math.hypot(F[q],F[q+1],F[q+2])||1;if((F[p]*F[q]+F[p+1]*F[q+1]+F[p+2]*F[q+2])/lp/lq>.82){x+=F[q];y+=F[q+1];z+=F[q+2]}}const m=Math.hypot(x,y,z)||1;N[a]=x/m;N[a+1]=y/m;N[a+2]=z/m}return N}
const headMesh=(t,seed,lim,cell,maxN=70)=>mesh(carve(t,seed,lim,cell,maxN));

/* Zero-sum: every gain is paid for by everything else */
function balance(t,keep){for(let r=0;r<6;r++){let s=0,m=[];for(const k of KEYS)s+=t[k];if(Math.abs(s)<.005)break;for(const k of KEYS)if(k!==keep&&(s>0?t[k]>-1:t[k]<1))m.push(k);if(!m.length)break;for(const k of m)t[k]=clamp(t[k]-s/m.length,-1,1)}return t}
function child(base,plan,wild,R,zero){const t={...base},w=wild,p=PLANS[plan]||{},f=Math.min(1,w*1.5)*mix(.65,1.1,R());
for(const k in p)t[k]+=p[k]*f;for(const k of KEYS){const u=R();if(u<.12)t[k]+=(R()*2-1)*w*1.5;else if(u<.6)t[k]+=gauss(R)*w*.28;t[k]=clamp(t[k],-1,1)}return zero?balance(t):t}
/* What a head looks like, as numbers: silhouette widths front and side, plus the trimmings */
function shape(c,t){const{G,n:[nx,ny,nz],lo,cell}=c,v=[],nxy=nx*ny;let k1=nz-1;const has=k=>{for(let o=k*nxy;o<(k+1)*nxy;o++)if(G[o]<0)return true};while(k1>2&&!has(k1))k1--;const H=k1*cell;
for(let s=0;s<9;s++){const k=Math.round(mix(1,k1,(s+.7)/9.2));let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;for(let j=0;j<ny;j++)for(let i=0;i<nx;i++)if(G[i+j*nx+k*nxy]<0){x0=Math.min(x0,i);x1=Math.max(x1,i);y0=Math.min(y0,j);y1=Math.max(y1,j)}
 v.push((x1-x0)*cell/H*1.5,(lo[1]+y1*cell)/H*2,(lo[1]+y0*cell)/H*2)}
v.push(H/50);for(const k of['eyes','bulge','eyesize','horns','spines','barbels','teeth','nose','ears','lobes'])v.push(Math.max(-.6,t[k])*.3);return v}
const apart=(a,b)=>{let s=0;for(let i=0;i<a.length;i++)s+=(a[i]-b[i])**2;return s};
/* Invent many, then keep the set that differs most from each other */
function litter(o,progress){const R=rng(o.seed),names=Object.keys(PLANS),all=[];let fixed=0,binned=0;
for(let i=0;i<o.count;i++){let t,plan;if(o.parents&&o.parents.length){const a=o.parents[Math.floor(R()*o.parents.length)],b=o.parents[Math.floor(R()*o.parents.length)];t={};for(const k of KEYS)t[k]=R()<.7?a.t[k]:b.t[k];plan=a.plan;t=child(t,'',Math.max(.12,o.wild*.55),R,o.zero)}
 else{plan=o.plan||names[Math.floor(R()*names.length)];t=child(o.base,plan,o.wild,R,o.zero)}
 const seed=Math.floor(R()*1e9),c=carve(t,seed,o.lim,2.6,34);if(c.added>.01)fixed++;
 if(c.added>.1||!c.vol){binned++}else all.push({t,seed,plan,f:Math.min(.2,c.added),s:shape(c,t)});if(i%10===9)progress({done:i+1,fixed,binned})}
const used={},cap=1,rank=q=>(q.dup?0:1e10)+Math.min(q.m,1e9)*(1-4*q.f),keep=[],seen=(o.pinned||[]).map(p=>shape(carve(p.t,p.seed,o.lim,2.6,34),p.t));
all.forEach(a=>a.m=seen.length?Math.min(...seen.map(s=>apart(s,a.s))):1e9);
while(keep.length<o.slots&&all.length){let b=0;for(let i=1;i<all.length;i++)if(rank(all[i])>rank(all[b]))b=i;const a=all.splice(b,1)[0];used[a.plan]=(used[a.plan]||0)+1;if(!o.plan&&!o.parents&&used[a.plan]===cap)for(const q of all)if(q.plan===a.plan)q.dup=1;keep.push({t:a.t,seed:a.seed,plan:a.plan});for(const q of all)q.m=Math.min(q.m,apart(q.s,a.s))}
return{keep,fixed,binned}}
return{TRAITS,KEYS,PLANS,rng,balance,child,carve,mesh,headMesh,litter}}
if(typeof module!=='undefined')module.exports=core;
