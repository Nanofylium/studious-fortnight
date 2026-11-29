/* Dağ Döş mountain scene, the same one as dagdosmusic.com (three.js 0.160.0, MIT, served from this site). */
import * as THREE from './three.module.js';

/* ---------- noise ---------- */
const perm=new Uint8Array(512);
{const p=[...Array(256).keys()];let s=1337;for(let i=255;i>0;i--){s=(s*16807)%2147483647;const j=s%(i+1);[p[i],p[j]]=[p[j],p[i]];}for(let i=0;i<512;i++)perm[i]=p[i&255];}
const G=[[1,1],[-1,1],[1,-1],[-1,-1],[1,0],[-1,0],[0,1],[0,-1]];
const F2=0.5*(Math.sqrt(3)-1),G2=(3-Math.sqrt(3))/6;
function sn(x,y){const s=(x+y)*F2,i=Math.floor(x+s),j=Math.floor(y+s),t=(i+j)*G2;
  const x0=x-(i-t),y0=y-(j-t),i1=x0>y0?1:0,j1=1-i1;
  const x1=x0-i1+G2,y1=y0-j1+G2,x2=x0-1+2*G2,y2=y0-1+2*G2,ii=i&255,jj=j&255;let n=0,q,g;
  q=.5-x0*x0-y0*y0;if(q>0){g=G[perm[ii+perm[jj]]&7];q*=q;n+=q*q*(g[0]*x0+g[1]*y0);}
  q=.5-x1*x1-y1*y1;if(q>0){g=G[perm[ii+i1+perm[jj+j1]]&7];q*=q;n+=q*q*(g[0]*x1+g[1]*y1);}
  q=.5-x2*x2-y2*y2;if(q>0){g=G[perm[ii+1+perm[jj+1]]&7];q*=q;n+=q*q*(g[0]*x2+g[1]*y2);}
  return 70*n;}
function ridged(x,y){let a=1,f=1,s=0,t=0;for(let o=0;o<5;o++){let n=1-Math.abs(sn(x*f,y*f));n*=n;s+=n*a;t+=a;a*=.5;f*=2.03;}return s/t;}
function fbm(x,y){let a=1,f=1,s=0,t=0;for(let o=0;o<4;o++){s+=sn(x*f,y*f)*a;t+=a;a*=.5;f*=2;}return s/t;}
const g2=(x,z,cx,cz,r)=>Math.exp(-((x-cx)**2+(z-cz)**2)/(2*r*r));
const smooth=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t);};

/* mountain height field — central summit with flanking peaks, like the logo */
function H0(x,z){
  const r=Math.hypot(x,z+60);
  const base=95*g2(x,z,0,-60,52)+45*Math.pow(Math.max(0,1-r/75),1.6)
    +55*g2(x,z,-72,-48,38)+60*g2(x,z,78,-55,40)+38*g2(x,z,-150,-90,45)+42*g2(x,z,160,-95,48)
    +36*Math.exp(-((z+130)**2)/(2*70*70));
  const rn=ridged(x*.009+3.1,z*.009-1.7);
  const m=smooth(10,60,base); // rugged on the massif, gentle in the valley
  return base*(.6+.55*rn)+rn*(4+10*m)+fbm(x*.03,z*.03)*(2.5+2*m)-4;
}
const SPOTS=[[-46,58],[34,74],[74,36],[-92,22],[6,30],[-20,92]];
const SPOTH=SPOTS.map(([x,z])=>H0(x,z));
function H(x,z){let h=H0(x,z);
  for(let i=0;i<SPOTS.length;i++){const w=g2(x,z,SPOTS[i][0],SPOTS[i][1],7);if(w>.01)h+= (SPOTH[i]-h)*Math.min(1,w*1.6);}
  return h;}

/* ---------- renderer ---------- */
const canvas=document.getElementById('scene');
let renderer;
try{renderer=new THREE.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});}
catch(e){document.body.classList.add('nogl');}
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;

if(renderer){
renderer.setPixelRatio(Math.min(devicePixelRatio,1.75));
renderer.setSize(innerWidth,innerHeight);
renderer.toneMapping=THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure=1.05;
renderer.outputColorSpace=THREE.SRGBColorSpace;

const scene=new THREE.Scene();
const FOG=new THREE.Color(0x050b1c);
scene.fog=new THREE.FogExp2(FOG,0.0034);
scene.background=new THREE.Color(0x02040a);
const camera=new THREE.PerspectiveCamera(50,innerWidth/innerHeight,.5,3000);

/* sky dome */
scene.add(new THREE.Mesh(new THREE.SphereGeometry(1500,32,16),new THREE.ShaderMaterial({
  side:THREE.BackSide,fog:false,depthWrite:false,
  vertexShader:`varying vec3 v;void main(){v=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec3 v;void main(){float h=clamp(v.y,0.,1.);
    vec3 c=mix(vec3(.02,.045,.11),vec3(.004,.008,.02),pow(h,.45));
    c+=vec3(.05,.12,.3)*exp(-abs(v.y)*9.)*.6; gl_FragColor=vec4(c,1.);}`
})));

/* stars */
{const n=3200,p=new Float32Array(n*3),c=new Float32Array(n*3);
 for(let i=0;i<n;i++){const u=Math.random()*Math.PI*2,y=Math.pow(Math.random(),.7)*.95+.03,r=Math.sqrt(1-y*y);
  p.set([Math.cos(u)*r*1400,y*1400,Math.sin(u)*r*1400],i*3);const b=.5+Math.random()*.5,bl=Math.random()<.3;c.set([b*(bl?.7:1),b*(bl?.85:1),b],i*3);}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(p,3));g.setAttribute('color',new THREE.BufferAttribute(c,3));
 scene.add(new THREE.Points(g,new THREE.PointsMaterial({size:1.6,sizeAttenuation:false,vertexColors:true,fog:false,transparent:true,opacity:.9})));}

/* lights */
scene.add(new THREE.HemisphereLight(0x2a3f7a,0x020308,.75));
const moon=new THREE.DirectionalLight(0xb4d2ff,2.6);moon.position.set(-120,160,140);scene.add(moon);
const rim=new THREE.DirectionalLight(0x3d7bff,1.6);rim.position.set(60,80,-200);scene.add(rim);

/* terrain */
const SIZE=900,SEG=300;
const tg=new THREE.PlaneGeometry(SIZE,SIZE,SEG,SEG);tg.rotateX(-Math.PI/2);tg.translate(0,0,-60);
const tp=tg.attributes.position;
for(let i=0;i<tp.count;i++)tp.setY(i,H(tp.getX(i),tp.getZ(i)));
tg.computeVertexNormals();
{const col=new Float32Array(tp.count*3),nm=tg.attributes.normal;
 const rock=new THREE.Color(0x0a1530),mid=new THREE.Color(0x24407a),snow=new THREE.Color(0xe4eeff),taiga=new THREE.Color(0x050b18),c=new THREE.Color();
 for(let i=0;i<tp.count;i++){const x=tp.getX(i),y=tp.getY(i),z=tp.getZ(i),ny=nm.getY(i);
  const steep=1-smooth(.5,.82,ny);const jitter=sn(x*.08,z*.08)*7;
  c.copy(taiga).lerp(rock,smooth(4,26,y)).lerp(mid,smooth(30,90,y)*.55*(1-steep*.5));
  const s=smooth(12,34,y+jitter)*(1-steep*.9)+smooth(70,110,y)*.35;
  c.lerp(snow,Math.min(1,s));col.set([c.r,c.g,c.b],i*3);}
 tg.setAttribute('color',new THREE.BufferAttribute(col,3));}
scene.add(new THREE.Mesh(tg,new THREE.MeshStandardMaterial({vertexColors:true,flatShading:true,roughness:.85,metalness:.05})));

const peakY=H(0,-60);


/* taiga trees */
{const geo=new THREE.ConeGeometry(1,1,5);geo.translate(0,.5,0);
 const mat=new THREE.MeshStandardMaterial({color:0x081226,flatShading:true,roughness:1});
 const N=2600,m=new THREE.InstancedMesh(geo,mat,N),d=new THREE.Object3D();let k=0,tries=0;
 while(k<N&&tries<40000){tries++;const x=(Math.random()-.5)*SIZE*.9,z=-60+(Math.random()-.5)*SIZE*.9,y=H(x,z);
  if(y>26||y<-2)continue;const e=1.2;const sl=Math.abs(H(x+e,z)-H(x-e,z))+Math.abs(H(x,z+e)-H(x,z-e));if(sl>2.6)continue;
  if(sn(x*.02,z*.02)<-.15)continue;if(SPOTS.some(([ax,az],i)=>{const k=[1.9,1.6,2.3,1.6,2.4,1.8][i]/1.9,bx=(i%2?1:-1)*5*k,bz=16*k;
    const t=Math.max(0,Math.min(1,((x-ax)*bx+(z-az)*bz)/(bx*bx+bz*bz)));return Math.hypot(x-ax-bx*t,z-az-bz*t)<9+4*t;}))continue;
  const h=4+Math.random()*7;d.position.set(x,y-.3,z);d.scale.set(h*.28,h,h*.28);d.rotation.y=Math.random()*6;d.updateMatrix();m.setMatrixAt(k++,d.matrix);}
 m.count=k;scene.add(m);}

/* glow textures */
function starTex(){const s=256,c=document.createElement('canvas');c.width=c.height=s;const x=c.getContext('2d');
  const g=x.createRadialGradient(s/2,s/2,0,s/2,s/2,s/2);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.08,'rgba(200,225,255,.9)');g.addColorStop(.25,'rgba(90,150,255,.25)');g.addColorStop(1,'rgba(0,0,0,0)');
  x.fillStyle=g;x.fillRect(0,0,s,s);x.globalCompositeOperation='lighter';
  for(const [w,l] of [[3,.5],[2,.32]]){const a=l*s;x.fillStyle='rgba(210,230,255,.95)';
    x.beginPath();x.moveTo(s/2,s/2-a);x.lineTo(s/2+w,s/2);x.lineTo(s/2,s/2+a);x.lineTo(s/2-w,s/2);x.fill();
    x.beginPath();x.moveTo(s/2-a,s/2);x.lineTo(s/2,s/2+w);x.lineTo(s/2+a,s/2);x.lineTo(s/2,s/2-w);x.fill();if(l<.4)break;}
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t;}
function dotTex(){const s=64,c=document.createElement('canvas');c.width=c.height=s;const x=c.getContext('2d');
  const g=x.createRadialGradient(s/2,s/2,0,s/2,s/2,s/2);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.4,'rgba(220,235,255,.5)');g.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=g;x.fillRect(0,0,s,s);return new THREE.CanvasTexture(c);}
const STAR=starTex(),DOT=dotTex();
const glowSprite=(sc,op=1)=>{const s=new THREE.Sprite(new THREE.SpriteMaterial({map:STAR,blending:THREE.AdditiveBlending,depthWrite:false,transparent:true,opacity:op,fog:false}));s.scale.set(sc,sc,1);return s;};

/* the ring + crowning star from the logo */
const ringR=118,ringY=peakY*.78,ringZ=-150;
const ringMat=new THREE.MeshBasicMaterial({color:0x5aa2ff,transparent:true,opacity:.75,blending:THREE.AdditiveBlending,fog:false,depthWrite:false});
const ring=new THREE.Mesh(new THREE.TorusGeometry(ringR,.55,6,320),ringMat);ring.position.set(0,ringY,ringZ);scene.add(ring);
const ringHalo=new THREE.Mesh(new THREE.TorusGeometry(ringR,3.2,6,320),new THREE.MeshBasicMaterial({color:0x2a6cff,transparent:true,opacity:.09,blending:THREE.AdditiveBlending,fog:false,depthWrite:false}));ringHalo.position.copy(ring.position);scene.add(ringHalo);
const crown=glowSprite(95);crown.position.set(0,ringY+ringR,ringZ+1);scene.add(crown);
const beamGeo=new THREE.PlaneGeometry(1.1,260);
const beamMat=new THREE.ShaderMaterial({transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,fog:false,
  vertexShader:`varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec2 u;void main(){float a=pow(1.-abs(u.y-.5)*2.,3.);gl_FragColor=vec4(.6,.8,1.,a*.9);}`});
const vbeam=new THREE.Mesh(beamGeo,beamMat);vbeam.position.copy(crown.position);scene.add(vbeam);
const hbeam=new THREE.Mesh(new THREE.PlaneGeometry(1.1,520),beamMat);hbeam.rotation.z=Math.PI/2;hbeam.position.set(0,ringY-ringR*.15,ringZ-2);scene.add(hbeam);
const peakGlow=glowSprite(40,.55);peakGlow.position.set(0,peakY+6,-60);scene.add(peakGlow);

/* falling snow */
const SN=3000,snp=new Float32Array(SN*3),snv=new Float32Array(SN);
for(let i=0;i<SN;i++){snp.set([(Math.random()-.5)*400,Math.random()*220,-120+Math.random()*320],i*3);snv[i]=2+Math.random()*4;}
const sng=new THREE.BufferGeometry();sng.setAttribute('position',new THREE.BufferAttribute(snp,3));
const snow=new THREE.Points(sng,new THREE.PointsMaterial({size:.9,map:DOT,transparent:true,depthWrite:false,opacity:.8,color:0xdce9ff}));scene.add(snow);

/* ---------- ice-spirit animals built from primitives ---------- */
const EDGE=new THREE.LineBasicMaterial({color:0x9cc8ff,transparent:true,opacity:.9,blending:THREE.AdditiveBlending,depthWrite:false});
const FILL=new THREE.MeshStandardMaterial({color:0x10224a,emissive:0x0a1f55,emissiveIntensity:.6,transparent:true,opacity:.55,flatShading:true,roughness:.4});
function part(parent,geo,pos,scl=[1,1,1],rot=[0,0,0]){
  const g=new THREE.Group();g.position.set(...pos);g.scale.set(...scl);g.rotation.set(...rot);
  g.add(new THREE.Mesh(geo,FILL));g.add(new THREE.LineSegments(new THREE.EdgesGeometry(geo,1),EDGE));parent.add(g);return g;}
const SPH=new THREE.SphereGeometry(1,8,6),LEG=new THREE.CylinderGeometry(.8,1,1,5),CONE=new THREE.ConeGeometry(1,1,5);
function lines(parent,paths){const pts=[];for(const p of paths)for(let i=0;i<p.length-1;i++)pts.push(new THREE.Vector3(...p[i]),new THREE.Vector3(...p[i+1]));
  const g=new THREE.BufferGeometry().setFromPoints(pts);const l=new THREE.LineSegments(g,EDGE);parent.add(l);return l;}

function animal(o){
  const root=new THREE.Group(),body=new THREE.Group();root.add(body);
  const {bl,bh,bw,leg,lr}=o,top=leg+bh*.8;
  part(body,SPH,[0,top,0],[bl,bh,bw]);
  if(o.hump)part(body,SPH,[bl*.42,top+bh*.45,0],[bl*.45,bh*.7,bw*.85]);
  const legs=[];
  for(const [sx,sz] of [[1,1],[1,-1],[-1,1],[-1,-1]]){
    const L=new THREE.Group();L.position.set(sx*bl*.58,top-bh*.2,sz*bw*.55);body.add(L);
    part(L,LEG,[0,-(leg)/2,0],[lr,leg+bh*.2,lr]);legs.push(L);}
  // neck
  const S=new THREE.Vector3(bl*.8,top+bh*.35,0),a=o.na;
  const E=S.clone().add(new THREE.Vector3(Math.cos(a),Math.sin(a),0).multiplyScalar(o.nl));
  const mid=S.clone().lerp(E,.5);
  part(body,LEG,[mid.x,mid.y,mid.z],[o.nr,o.nl+o.nr,o.nr*.9],[0,0,-(Math.PI/2-a)]);
  // head
  const head=new THREE.Group();head.position.copy(E);body.add(head);
  const hd=new THREE.Group();hd.rotation.z=o.ht;head.add(hd);
  part(hd,SPH,[o.hl*.55,0,0],[o.hl,o.hr,o.hr*.85]);
  if(o.snout)part(hd,SPH,[o.hl*1.35,-o.hr*.2,0],[o.hl*.55,o.hr*.55,o.hr*.5]);
  if(o.ears)for(const s of [1,-1])part(hd,CONE,[o.hl*.1,o.hr*1.05,s*o.hr*.55],[o.ears[0],o.ears[1],o.ears[0]],[s*.25,0,.15]);
  if(o.round)for(const s of [1,-1])part(hd,SPH,[0,o.hr*.95,s*o.hr*.6],[o.hr*.28,o.hr*.28,o.hr*.14]);
  if(o.tusk)for(const s of [1,-1])part(hd,CONE,[o.hl*1.05,-o.hr*.95,s*o.hr*.3],[.06,.45,.06],[0,0,Math.PI]);
  if(o.antler==='reindeer'){const p=[];for(const s of [1,-1]){const z=s*.25;
      p.push([[0,.3,z],[-.5,1.3,z*2.2],[-.6,2.3,z*3],[-.2,3.1,z*3.2],[.3,3.4,z*2.8]]);
      p.push([[-.5,1.3,z*2.2],[.4,1.6,z*2.4],[.8,1.4,z*2.1]]);
      p.push([[-.6,2.3,z*3],[0,2.5,z*3.6],[.2,2.9,z*3.8]]);
      p.push([[-.6,2.3,z*3],[-1.2,2.7,z*3.3]]);
      p.push([[-.2,3.1,z*3.2],[-.4,3.6,z*3.6]]);
      p.push([[0,.4,z],[.6,.9,z*.6],[.9,1.0,z*.2]]);}
    lines(hd,p);}
  if(o.antler==='elk'){for(const s of [1,-1]){
      lines(hd,[[[-.05,.3,s*.25],[-.15,.6,s*.75]]]);
      part(hd,new THREE.CylinderGeometry(1,1,.06,7),[-.2,.72,s*1.15],[.55,1,.32],[.25,0,s*1.25]);
      const tn=[];for(let i=0;i<5;i++){const g=i/4*Math.PI*.9+.15;
        const b=[-.2+Math.cos(g)*.5,.72+Math.sin(g)*.22+.12,s*(1.15+Math.sin(g)*.18)];
        tn.push([b,[b[0]+Math.cos(g)*.28,b[1]+.26,b[2]+s*.12]]);}
      lines(hd,tn);}
    part(hd,SPH,[o.hl*.7,-o.hr*1.1,0],[.1,.32,.08]);}
  if(o.tail){const [tr,tl,ty,dr]=o.tail,pv=new THREE.Group();pv.position.set(-bl*.92,top+bh*ty,0);pv.rotation.z=dr;body.add(pv);
    part(pv,SPH,[-tl*.85,0,0],[tl,tr,tr]);root.userData.tail=pv;}
  root.userData={...root.userData,head,legs,body,breath:Math.random()*6};
  return root;
}
const SPECS=[
  {name:'reindeer',s:1.9,bl:1.25,bh:.62,bw:.5,leg:1.35,lr:.12,na:.95,nl:.9,nr:.28,hl:.52,hr:.25,ht:-.55,ears:[.08,.28],antler:'reindeer',tail:[.1,.2,.35,-.5]},
  {name:'sable',s:1.6,bl:1.05,bh:.3,bw:.28,leg:.32,lr:.09,na:.5,nl:.35,nr:.17,hl:.36,hr:.19,ht:-.15,round:1,tail:[.2,.75,0,.12]},
  {name:'bear',s:2.3,bl:1.35,bh:.82,bw:.72,leg:.9,lr:.25,na:.15,nl:.55,nr:.42,hl:.5,hr:.38,ht:-.25,snout:1,round:1,hump:1},
  {name:'musk',s:1.6,bl:.9,bh:.48,bw:.38,leg:.95,lr:.08,na:.7,nl:.5,nr:.15,hl:.42,hr:.2,ht:-.35,ears:[.09,.3],tusk:1,tail:[.06,.09,.4,0]},
  {name:'elk',s:2.4,bl:1.45,bh:.75,bw:.55,leg:1.85,lr:.13,na:.55,nl:.85,nr:.34,hl:.75,hr:.3,ht:-.75,ears:[.1,.32],antler:'elk',hump:1},
  {name:'wolf',s:1.8,bl:1.05,bh:.48,bw:.36,leg:.95,lr:.1,na:.55,nl:.55,nr:.22,hl:.42,hr:.22,ht:-.2,snout:1,ears:[.1,.3],tail:[.15,.6,.3,.85]},
];
const camKeys=[];
// hero, mountain
camKeys.push({p:new THREE.Vector3(0,22,190),l:new THREE.Vector3(0,ringY,ringZ)});
camKeys.push({p:new THREE.Vector3(-95,48,95),l:new THREE.Vector3(10,peakY*.75,-60)});
const animals=[];
SPECS.forEach((sp,i)=>{
  const [x,z]=SPOTS[i],y=H(x,z);
  const a=animal(sp);a.scale.setScalar(sp.s);a.position.set(x,y-.2,z);
  const side=i%2?1:-1; // panel side alternates; push animal away from text
  a.rotation.y=side*.5+(i===2?.3:0);scene.add(a);animals.push(a);
  // pulse ring + pillar
  const ringG=new THREE.Mesh(new THREE.RingGeometry(3.2,3.45,64),new THREE.MeshBasicMaterial({color:0x6fb0ff,transparent:true,opacity:.6,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide}));
  ringG.rotation.x=-Math.PI/2;ringG.position.set(x,y+.25,z);scene.add(ringG);a.userData.ring=ringG;
  const pil=new THREE.Mesh(new THREE.CylinderGeometry(.12,.12,90,6,1,true),beamMat);pil.position.set(x,y+45,z);scene.add(pil);
  const sp2=glowSprite(3.2,.6);sp2.position.set(x,y+sp.s*4.4+3,z);scene.add(sp2);a.userData.spark=sp2;
  // camera framing: animal sits off-centre, opposite to the text panel
  const off=new THREE.Vector3(side*5,3.2,15).multiplyScalar(sp.s/1.9);
  const p=new THREE.Vector3(x,y,z).add(off);p.y=Math.max(p.y,H(p.x,p.z)+2.5);
  const look=new THREE.Vector3(x+side*-4.2*(sp.s/1.9),y+sp.s*1.3,z);
  camKeys.push({p,l:look});
});
camKeys.push({p:new THREE.Vector3(0,peakY+40,60),l:new THREE.Vector3(0,ringY+ringR*.75,ringZ)});
// Studio: pull back and up, the whole mountain under the ring.
camKeys.push({p:new THREE.Vector3(-70,peakY+75,150),l:new THREE.Vector3(0,peakY*.55,0)});


/* tab → camera: each part of the app has its own place on the mountain */
const TABCAM={encrypt:0,decrypt:1,keys:8,help:9};
let target=0,from=0,k=1;
function go(i){if(i===target)return;from=target;target=i;k=0;}
addEventListener('dagdos:tab',e=>go(TABCAM[e.detail]??0));
if(window.__tab)go(TABCAM[window.__tab]??0);
const camP=camKeys[0].p.clone(),camL=camKeys[0].l.clone(),tp2=new THREE.Vector3(),tl=new THREE.Vector3();
camera.position.copy(camP);camera.lookAt(camL);
let mx=0,my=0;addEventListener('pointermove',e=>{mx=e.clientX/innerWidth-.5;my=e.clientY/innerHeight-.5;});
addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);});
const clock=new THREE.Clock();
function frame(){
  const dt=Math.min(clock.getDelta(),.05),t=clock.elapsedTime;
  k=Math.min(1,k+dt*(reduce?10:.45));const s=smooth(0,1,k);
  tp2.lerpVectors(camKeys[from].p,camKeys[target].p,s);tl.lerpVectors(camKeys[from].l,camKeys[target].l,s);
  tp2.y+=Math.sin(s*Math.PI)*Math.min(30,camKeys[from].p.distanceTo(camKeys[target].p)*.15);
  const ease=1-Math.exp(-dt*(reduce?20:2.6));
  camP.lerp(tp2,ease);camL.lerp(tl,ease);
  const sway=reduce?0:1;
  camera.position.set(camP.x+mx*4*sway+Math.sin(t*.05)*6*sway,camP.y-my*2.5*sway+Math.sin(t*.4)*.4*sway,camP.z);
  const minY=H(camera.position.x,camera.position.z)+1.5;if(camera.position.y<minY)camera.position.y=minY;
  camera.lookAt(camL);
  animals.forEach((a,j)=>{const u=a.userData,ph=t+u.breath;
    u.body.scale.y=1+Math.sin(ph*1.6)*.012;
    u.head.rotation.y=Math.sin(ph*.45)*.35;u.head.rotation.z=Math.sin(ph*.3)*.08;
    if(u.tail)u.tail.rotation.y=Math.sin(ph*2.2)*.18;
    u.spark.material.opacity+=(.45-u.spark.material.opacity)*.05;
    u.ring.scale.setScalar(1+((t*.6+j*.2)%1)*.7);u.ring.material.opacity=(1-((t*.6+j*.2)%1))*.5;});
  EDGE.opacity=.75+Math.sin(t*2)*.12;
  ringMat.opacity=.6+Math.sin(t*.8)*.15;
  crown.material.rotation=Math.sin(t*.3)*.04;const cs=95+Math.sin(t*1.3)*5;crown.scale.set(cs,cs,1);
  ring.rotation.z=t*.01;
  const P=sng.attributes.position.array;
  for(let n=0;n<SN;n++){P[n*3+1]-=snv[n]*dt;P[n*3]+=Math.sin(t*.5+n)*dt*1.2;
    if(P[n*3+1]<camera.position.y-80){P[n*3+1]=camera.position.y+120;P[n*3]=camera.position.x+(Math.random()-.5)*400;P[n*3+2]=camera.position.z-200+Math.random()*260;}}
  sng.attributes.position.needsUpdate=true;
  if(!document.hidden)renderer.render(scene,camera);requestAnimationFrame(frame);
}
frame();
}

/* ---------- mountain wind (generated, starts on click) ---------- */
let ac,windGain;const wb=document.getElementById('wind');
wb.addEventListener('click',async()=>{
  try{
    if(!ac){ac=new (window.AudioContext||window.webkitAudioContext)();
      const len=ac.sampleRate*4,buf=ac.createBuffer(2,len,ac.sampleRate);
      for(let c=0;c<2;c++){const d=buf.getChannelData(c);let last=0;for(let i=0;i<len;i++){const w=Math.random()*2-1;last=(last+.02*w)/1.02;d[i]=last*3.5;}}
      const src=ac.createBufferSource();src.buffer=buf;src.loop=true;
      const bp=ac.createBiquadFilter();bp.type='bandpass';bp.frequency.value=420;bp.Q.value=.7;
      const lfo=ac.createOscillator(),lg=ac.createGain();lfo.frequency.value=.07;lg.gain.value=260;lfo.connect(lg).connect(bp.frequency);
      const lfo2=ac.createOscillator(),lg2=ac.createGain();lfo2.frequency.value=.13;lg2.gain.value=.08;
      windGain=ac.createGain();windGain.gain.value=0;lfo2.connect(lg2).connect(windGain.gain);
      src.connect(bp).connect(windGain).connect(ac.destination);src.start();lfo.start();lfo2.start();}
    if(ac.state==='suspended')await ac.resume();
    const on=!wb.classList.contains('on');wb.classList.toggle('on',on);
    windGain.gain.cancelScheduledValues(ac.currentTime);windGain.gain.setTargetAtTime(on?.22:0,ac.currentTime,.8);
  }catch(e){wb.disabled=true;wb.title='Audio unavailable here';}
});
