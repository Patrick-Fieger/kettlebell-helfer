import {C,RAD,S,add,compile,solve} from './engine';
import type {Arm,Bein,BereiteUebung,Loesung,Uebung,V3} from './typen';

/* ===== 2. Zeichnen: 3D-Punkte projizieren, nach Tiefe sortieren, als SVG ausgeben ===== */
const f=(v:number)=>v.toFixed(1);
type Punkt=[x:number,y:number,tiefe:number];
type Kreis=[mitte:Punkt,radius:number];
let box:[number,number,number,number]|null=null;
function camera([yaw,tilt]:[number,number]):(v:V3)=>Punkt{
  const a=yaw*RAD,b=tilt*RAD;
  return v=>{const sx=v[0]*C(a)+v[2]*S(a),d=-v[0]*S(a)+v[2]*C(a);return [sx,-(v[1]*C(b)-d*S(b)),d*C(b)+v[1]*S(b)];};
}
const ring:[number,number][]=Array.from({length:14},(_,i)=>[C(i/14*2*Math.PI),S(i/14*2*Math.PI)]);
function hull(list:Kreis[]):string{                      // konvexe Hülle aus Kreisen = verjüngte Körperteile
  const pts:[number,number][]=[];for(const [q,r] of list){for(const [c,s] of ring)pts.push([q[0]+c*r,q[1]+s*r]);
    if(box){box[0]=Math.min(box[0],q[0]-r);box[1]=Math.min(box[1],q[1]-r);box[2]=Math.max(box[2],q[0]+r);box[3]=Math.max(box[3],q[1]+r);}}
  pts.sort((a,b)=>a[0]-b[0]||a[1]-b[1]);
  const half=(ps:[number,number][])=>{const o:[number,number][]=[];for(const p of ps){while(o.length>1){const a=o[o.length-2],b=o[o.length-1];if((b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0])<=0)o.pop();else break;}o.push(p);}o.pop();return o;};
  return 'M'+[...half(pts),...half(pts.reverse())].map(p=>f(p[0])+','+f(p[1])).join('L')+'Z';
}
function draw(ex:BereiteUebung,s:Loesung,t:number):string{
  const cam=camera(ex.cam),P:[number,string][]=[],front=Math.abs(ex.cam[0])>=60;
  const part=(pts:[V3,number][],col:string,bias=0)=>{const q=pts.map(([v,r]):Kreis=>[cam(v),r]);P.push([q.reduce((a,b)=>a+b[0][2],0)/q.length+bias,`<path d="${hull(q)}" fill="var(--${col})" stroke="var(--edge)" stroke-width=".7"/>`]);};
  const far=front?'':'2';
  for(const [l,n] of [[s.legR,''],[s.legL,far]] as [Bein,string][]){
    part([[l.hip,8.6],[l.mid,6]],'leg'+n);part([[l.mid,6],[l.end,3.9]],'leg'+n);
    const heel=add(add(l.end,l.fw,-4),l.fu,-4.6),toe=add(add(l.end,l.fw,14),l.fu,-5);
    part([[l.end,4],[heel,3.4],[toe,3]],'shoe'+n);
  }
  part([[s.hipR,8.6],[s.hipL,8.6],[add(s.shR,s.u,-3),7.6],[add(s.shL,s.u,-3),7.6]],'torso');
  part([[s.Sh,5],[add(s.Sh,s.hu,12),4.6]],'skin');
  for(const [a,n] of [[s.armR,''],[s.armL,far]] as [Arm,string][]){part([[a.sh,5.6],[a.mid,4.1]],'skin'+n,1);part([[a.mid,4.1],[a.end,3]],'skin'+n,1);part([[a.end,4]],'skin'+n,4);}
  part([[add(add(s.head,s.hf,-1.6),s.hu,1.6),10.4]],'hair',-4);
  part([[add(add(s.head,s.hf,1.8),s.hu,-1.6),9.3],[add(add(s.head,s.hf,1),s.hu,-6),6.4]],'skin',.2);
  part([[add(add(s.head,s.hf,10.6),s.hu,-1.5),2],[add(add(s.head,s.hf,8),s.hu,1.5),1.4]],'skin',.3);
  if(s.grip&&s.ball){const griff=s.grip;
    const g=(b:number,d:number)=>cam(add(add(griff,s.bar,b),s.dir,d)),h=[g(-5.5,11),g(-7,3),g(-4.6,-1.6),g(4.6,-1.6),g(7,3),g(5.5,11)];
    P.push([cam(add(s.grip,s.dir,4))[2],`<path d="M${h.map(q=>f(q[0])+','+f(q[1])).join('L')}" fill="none" stroke="var(--handle)" stroke-width="3.3" stroke-linejoin="round"/>`]);
    part([[s.ball,10.5]],'bell');
    const b=cam(s.ball);P.push([b[2]+.1,`<circle cx="${f(b[0]-3.4)}" cy="${f(b[1]-3.8)}" r="2.6" fill="var(--shine)"/>`]);
  }
  P.sort((a,b)=>a[0]-b[0]);
  const flat=(v:V3):V3=>[v[0],0,v[2]],sh=[s.legR.end,s.legL.end,s.H,s.Sh,...(s.ball?[s.ball]:[])].map((v):Kreis=>[cam(flat(v)),9]);
  let bg='';
  if(ex.scroll){for(let i=-4;i<5;i++){const x=((i*40-t*ex.scroll)%200+300)%200-100,a=cam([x,0,-30]),b=cam([x,0,30]);bg+=`<path d="M${f(a[0])},${f(a[1])}L${f(b[0])},${f(b[1])}" stroke="var(--floor)" stroke-width="2" opacity="${f(Math.min(1,(100-Math.abs(x))/40))}"/>`;}}
  bg+=`<path d="${hull(sh)}" fill="var(--shadow)"/>`;
  if(ex.bench){const [x0,x1,y,z0,z1]=ex.bench,c=(x:number,y:number,z:number):Kreis=>[cam([x,y,z]),.6];
    bg+=`<path d="${hull([c(x0,0,z0),c(x1,0,z0),c(x0,0,z1),c(x1,0,z1),c(x0,y,z0),c(x1,y,z0),c(x0,y,z1),c(x1,y,z1)])}" fill="var(--bench2)"/><path d="${hull([c(x0,y,z0),c(x1,y,z0),c(x0,y,z1),c(x1,y,z1)])}" fill="var(--bench)"/>`;}
  return bg+P.map(q=>q[1]).join('');
}
export function prepare(def:Uebung):BereiteUebung{                     // Ausschnitt einmalig aus dem ganzen Ablauf berechnen
  const ex:BereiteUebung={...def,cam:def.cam||[-28,9],pose:compile(def),view:[0,0,0,0]};box=[1e9,1e9,-1e9,-1e9];
  for(let i=0;i<32;i++){const s=solve(ex,ex.pose(i/32));draw({...ex,scroll:0},s,i/32);}
  const w=Math.max(box[2]-box[0],box[3]-box[1],120)+14,cx=(box[0]+box[2])/2;ex.view=[cx-w/2,box[3]+7-w,w,w];box=null;return ex;
}
/* links=true spiegelt die ganze Figur: gleiche Übung, andere Seite */
export function render(ex:BereiteUebung,t:number,links=false):{s:Loesung;svg:string}{
  const s=solve(ex,ex.pose(t)),g=draw(ex,s,t);
  return {s,svg:links?`<g transform="translate(${f(2*ex.view[0]+ex.view[2])} 0) scale(-1 1)">${g}</g>`:g};
}
