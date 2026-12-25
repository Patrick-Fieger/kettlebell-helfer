import {describe,expect,it} from 'vitest';
import {add} from '../../src/figur/engine';
import {prepare,render} from '../../src/figur/zeichnen';
import type {Loesung,V3} from '../../src/figur/typen';
import {EX} from '../../src/uebungen/daten';
import {ladeReferenz} from './referenz';

const ref=ladeReferenz();
const bereit=EX.map(prepare);
const zusatz=EX.filter(e=>!ref.EX.some(r=>r.id===e.id)).map(e=>e.id);

describe('Übertragung aus der Referenz',()=>{
  it('enthält alle 67 Übungen, unverändert und in derselben Reihenfolge',()=>{
    expect(ref.EX).toHaveLength(67);
    const felder=(e:typeof EX[number])=>[e.id,e.name,e.slot,e.bereich,e.familie,e.muskel,e.flags,e.hint,e.dur];
    expect(EX.filter(e=>!zusatz.includes(e.id)).map(felder)).toEqual(ref.EX.map(felder));
  });
  it('hat die vereinbarte Anzahl je Slot',()=>{
    const zahl=(s:string)=>ref.EX.filter(e=>e.slot===s).length;
    expect(['huefte','knie','druecken','ziehen','arme','core'].map(zahl)).toEqual([14,17,11,6,8,11]);
  });
  it.each(ref.EX.map(r=>[r.id,r] as const))('%s zeichnet identisch zur Referenz',(id,r)=>{
    const e=bereit.find(b=>b.id===id)!;
    expect(e.view).toEqual(r.view);
    for(let i=0;i<8;i++)for(const links of [false,true])
      expect(render(e,i/8,links).svg).toBe(ref.render(r,i/8,links).svg);
  });
});

/* Der Schuh ist ein starrer Körper ohne Zehengelenk. Steht der Fuß auf dem Ballen, taucht deshalb die
   Außenkante der Spitze schon in der Referenz bis 2,73 cm ein. Sie hat eine eigene Grenze, alles andere 2 cm. */
const GRENZE=-2,GRENZE_SCHUHSPITZE=-3;

/** Tiefster Punkt der gezeichneten Figur über dem Boden (Boden = 0), je Teil abzüglich seiner Grenze */
function tiefster(s:Loesung):[number,string]{
  const teile:[string,V3,number][]=[];
  for(const [n,b] of [['rechts',s.legR],['links',s.legL]] as const)
    teile.push([`Knie ${n}`,b.mid,6],[`Ferse ${n}`,add(add(b.end,b.fw,-4),b.fu,-4.6),3.4],[`Zehen ${n}`,add(add(b.end,b.fw,14),b.fu,-5),3],[`Hüfte ${n}`,b.hip,8.6]);
  for(const [n,a] of [['rechts',s.armR],['links',s.armL]] as const)
    teile.push([`Ellenbogen ${n}`,a.mid,4.1],[`Hand ${n}`,a.end,3],[`Schulter ${n}`,a.sh,5.6]);
  teile.push(['Kopf',s.head,9.3]);
  if(s.ball)teile.push(['Kugel',s.ball,10.5]);
  let min:[number,string]=[1e9,''];
  for(const [n,p,r] of teile){const luft=p[1]-r-(n.startsWith('Zehen')?GRENZE_SCHUHSPITZE:GRENZE);if(luft<min[0])min=[luft,n];}
  return min;
}

describe('Bewegungen über 200 Zeitpunkte',()=>{
  it.each(bereit.map(e=>[e.id,e] as const))('%s',(_id,e)=>{
    let miss=0,tief:[number,string]=[1e9,''],glocken=0;
    for(let i=0;i<200;i++){
      const {s,svg}=render(e,i/200);
      miss=Math.max(miss,s.miss);
      const t=tiefster(s);if(t[0]<tief[0])tief=t;
      glocken=Math.max(glocken,svg.split('var(--bell)').length-1);
    }
    expect(miss,'Zielpunkt nicht erreichbar').toBeLessThan(.1);
    expect(tief[0],`${tief[1]} steckt zu tief im Boden`).toBeGreaterThanOrEqual(0);
    expect(glocken).toBe(e.grip==='none'?0:1);
  });
});
