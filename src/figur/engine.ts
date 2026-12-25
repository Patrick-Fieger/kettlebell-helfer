import type {Arm,Bein,Glied,Kanal,Loesung,Pose,TeilPose,Uebung,V3} from './typen';

/* ===== 1. Figur-Engine (3D) =====
   Einheiten cm. x = Blickrichtung, y = oben, z = rechte Körperseite, Boden y = 0.
   Eine Pose beschreibt nur Hüfte, Rumpf, Füße und Hände. Knie und Ellenbogen
   berechnet die inverse Kinematik: Knochenlängen bleiben gleich, Standfüße fest. */
export const L={thigh:43,shin:42,torso:49,upper:29,fore:26,hip:9,sh:17};
export const RAD=Math.PI/180, S=Math.sin, C=Math.cos;
export const add=(a:V3,b:V3,k=1):V3=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k], sub=(a:V3,b:V3):V3=>add(a,b,-1);
const dot=(a:V3,b:V3)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2], len=(a:V3)=>Math.hypot(...a);
const cross=(a:V3,b:V3):V3=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const norm=(a:V3):V3=>{const l=len(a)||1e-9;return [a[0]/l,a[1]/l,a[2]/l];};
export const mix=(a:V3,b:V3,k:number):V3=>[a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k,a[2]+(b[2]-a[2])*k];
export const smooth=(u:number)=>{u=Math.max(0,Math.min(1,u));return u*u*(3-2*u);};

/* Vektor mal Zahl */
const mal=(a:V3,k:number)=>a.map(c=>c*k) as V3;

function ik(a:V3,b:V3,l1:number,l2:number,poleOf:(n:V3)=>V3):Glied{            // Zwei-Knochen-IK mit Beugerichtung
  const v=sub(b,a),raw=len(v)||1e-6,n=norm(v),d=Math.min(l1+l2-.05,Math.max(Math.abs(l1-l2)+.05,raw));
  const p=(l1*l1-l2*l2+d*d)/(2*d),h=Math.sqrt(Math.max(0,l1*l1-p*p)),pole=poleOf(n);
  const q=norm(sub(pole,mal(n,dot(pole,n))));
  return {mid:add(add(a,n,p),q,h),end:add(a,n,d),miss:Math.abs(raw-d)};
}
/* Periodische monotone kubische Interpolation: weich, ohne Überschwingen */
function curve(ts:number[],vs:number[]):(t:number)=>number{
  const n=ts.length,h:number[]=[],s:number[]=[],m:number[]=[];
  for(let i=0;i<n;i++){const j=(i+1)%n;h[i]=(j?ts[j]:ts[0]+1)-ts[i];s[i]=(vs[j]-vs[i])/h[i];}
  for(let i=0;i<n;i++){const p=(i+n-1)%n;if(s[p]*s[i]<=0)m[i]=0;else{const a=2*h[i]+h[p],b=h[i]+2*h[p];m[i]=(a+b)/(a/s[p]+b/s[i]);}}
  return t=>{t=((t-ts[0])%1+1)%1+ts[0];let i=n-1;while(i>0&&ts[i]>t)i--;
    const j=(i+1)%n,u=(t-ts[i])/h[i],u2=u*u,u3=u2*u;
    return (2*u3-3*u2+1)*vs[i]+(u3-2*u2+u)*h[i]*m[i]+(3*u2-2*u3)*vs[j]+(u3-u2)*h[i]*m[j];};
}
/* Kanäle einer Pose
   x y z Hüfte | yaw Drehung | tr Neigung vor (90 = waagerecht, -90 = Rückenlage) | sl Neigung rechts
   tw Schulterdrehung | hd Kopf nicken
   Rx Ry Rz Sprunggelenk rechts, Rp Fuß auf Zehen, Rt Zehen nach außen (L.. ebenso links)
   ra rr rz Hand rechts: Winkel ab Schulter (0 unten, 90 vorn, 180 oben), Abstand, seitlich
   re Ellenbogen nach außen | rw=1: Hand an festem Punkt rX rY rZ (l.. ebenso links)
   ka kl Richtung Griff -> Kugel | sw 0 = rechte Hand hält, 1 = linke | bX bY bZ freie Kugel */
export const DEF:Pose={x:0,y:92.4,z:0,yaw:0,tr:1,sl:0,tw:0,hd:0,
  Rx:0,Ry:8,Rz:11,Rp:0,Rt:6,Lx:0,Ly:8,Lz:-11,Lp:0,Lt:6,
  ra:3,rr:53,rz:0,re:0,rw:0,rX:0,rY:0,rZ:0,la:3,lr:53,lz:0,le:0,lw:0,lX:0,lY:0,lZ:0,
  ka:0,kl:0,sw:0,bX:0,bY:27.5,bZ:0};
const KANAELE=Object.keys(DEF) as Kanal[];
export function compile(ex:Uebung):(t:number)=>Pose{
  const fn=ex.fn;if(fn)return t=>({...DEF,...ex.base,...fn(((t%1)+1)%1)});
  const keys=ex.keys??[];
  // Feste Handpunkte gelten auch für Keyframes, die sie nicht nennen (sauberes Überblenden)
  const fix:TeilPose={};for(const ch of ['rX','rY','rZ','lX','lY','lZ'] as const){const k=keys.find(k=>ch in k);if(k)fix[ch]=k[ch];}
  const full:Pose[]=keys.map(k=>({...DEF,...fix,...ex.base,...k})),ts=keys.map(k=>k.t),c={} as Record<Kanal,(t:number)=>number>;
  for(const ch of KANAELE)c[ch]=curve(ts,full.map(k=>k[ch]));
  return t=>{const p={} as Pose;for(const ch of KANAELE)p[ch]=c[ch](t);return p;};
}
export function solve(ex:Uebung,p:Pose):Loesung{
  const yw=p.yaw*RAD,tr=p.tr*RAD;
  const turn=(v:V3):V3=>[v[0]*C(yw)-v[2]*S(yw),v[1],v[0]*S(yw)+v[2]*C(yw)];
  const pitch=(v:V3,a:number):V3=>[v[0]*C(a)+v[1]*S(a),-v[0]*S(a)+v[1]*C(a),v[2]];
  const F=turn([1,0,0]),Z=turn([0,0,1]),sl=p.sl*RAD;
  const u=turn(pitch([0,C(sl),S(sl)],tr)), r0=turn(pitch([0,-S(sl),C(sl)],tr)), front=turn(pitch([1,0,0],tr));
  const hr=turn(pitch([0,-S(sl*.3),C(sl*.3)],tr)), tw=p.tw*RAD, r=add(mal(r0,C(tw)),cross(u,r0),S(tw));
  const H:V3=[p.x,p.y,p.z],Sh=add(H,u,L.torso);
  const hipR=add(H,hr,L.hip),hipL=add(H,hr,-L.hip),shR=add(Sh,r,L.sh),shL=add(Sh,r,-L.sh);
  const leg=(hip:V3,s:'R'|'L',side:number):Bein=>{
    const a=yw+side*p[`${s}t`]*RAD,lat:V3=[-S(a),0,C(a)],k=ik(hip,[p[`${s}x`],p[`${s}y`],p[`${s}z`]],L.thigh,L.shin,n=>cross(lat,n));
    const q=p[`${s}p`]*RAD,fw:V3=[C(a)*C(q),-S(q),S(a)*C(q)],fu:V3=[C(a)*S(q),C(q),S(a)*S(q)];
    return {...k,hip,fw,fu};
  };
  const legR=leg(hipR,'R',1),legL=leg(hipL,'L',-1);
  const both=ex.grip==='both';
  const rel=(o:V3,a:number,d:number,z:number):V3=>add(add(add(o,F,S(a*RAD)*d),[0,-1,0],C(a*RAD)*d),Z,z);
  let tR=mix(rel(both?Sh:shR,p.ra,p.rr,p.rz),[p.rX,p.rY,p.rZ],p.rw), tL=mix(rel(shL,p.la,p.lr,p.lz),[p.lX,p.lY,p.lZ],p.lw);
  const ka=p.ka*RAD,kl=p.kl*RAD;
  let dir=add(add(F.map(c=>c*S(ka)*C(kl)) as V3,[0,-1,0],C(ka)*C(kl)),Z,S(kl)), grip:V3|null=tR;
  if(ex.grip==='hip'){dir=u.map(c=>-c) as V3;grip=add(add(H,front,20),u,23);}   // Kugel liegt auf der Hüfte
  // Ziel in Reichweite holen: Beim Heben wird der Arm gestreckt, statt dass die Kugel davonfliegt
  const reach=54.9,gap=ex.gap||3;let griff:V3=grip;
  if(both){for(let i=0;i<4;i++){const d=Math.max(len(sub(add(griff,Z,gap),shR)),len(sub(add(griff,Z,-gap),shL)));if(d>reach)griff=add(Sh,sub(griff,Sh),reach/d);}}
  else if(p.rw<.999){const v=sub(tR,shR),d=len(v);if(d>reach)tR=add(shR,v,reach/d);}
  if(p.lw<.999){const v=sub(tL,shL),d=len(v);if(d>reach)tL=add(shL,v,reach/d);}
  if(both||ex.grip==='hip'){tL=add(griff,Z,-gap);tR=add(griff,Z,gap);}
  if(ex.support==='knee')tL=add(mix(legL.mid,legL.hip,.12),[1,6,0]);
  const arm=(sh:V3,h:V3,e:number,side:number):Arm=>({sh,...ik(sh,h,L.upper,L.fore,n=>add(cross(Z,n).map(c=>-c*C(e*RAD)) as V3,Z,side*S(e*RAD)))});
  const armR=arm(shR,tR,p.re,1),armL=arm(shL,tL,both?p.re:p.le,-1);
  if(ex.grip==='none')grip=null;
  else if(ex.grip==='free')grip=[p.bX,p.bY,p.bZ];
  else if(!both&&ex.grip!=='hip')grip=mix(armR.end,armL.end,p.sw);
  else grip=griff;
  const ax=ex.bar==='x'?F:Z; let bar=sub(ax,mal(dir,dot(ax,dir))); if(len(bar)<.2)bar=sub(F,mal(dir,dot(F,dir)));
  const hp=(p.tr+p.hd)*RAD,hu=turn(pitch([0,C(sl*.7),S(sl*.7)],hp)),hf=turn(pitch([1,0,0],hp));
  return {p,H,Sh,hipR,hipL,shR,shL,legR,legL,armR,armL,head:add(Sh,hu,21),hu,hf,u,grip,dir,bar:norm(bar),
    ball:grip&&add(grip,dir,17),miss:Math.max(legR.miss,legL.miss,armR.miss,armL.miss)};
}
