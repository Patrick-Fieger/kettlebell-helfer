import {describe,expect,it} from 'vitest';
import {STANDARD,type Einstellungen} from '../../src/einstellungen';
import type {Bereich,Uebung} from '../../src/figur/typen';
import {MUSTER,erzeugePlan,griffKonflikte,vorrat,ziehe,type Auswahl} from '../../src/plan/generator';
import {hauptmuskel,muskelNachbarn,muskelUeberhang} from '../../src/plan/muskeln';
import {LEER,fixiere,mischePlan,passePlanAn,setzeAusschluss,sortiere,tauscheUebung} from '../../src/plan/planstand';
import {zufallMitSeed} from '../../src/plan/zufall';
import {EX} from '../../src/uebungen/daten';

const nach=new Map(EX.map(e=>[e.id,e])),alsUebung=(ids:readonly string[])=>ids.map(i=>nach.get(i)!);
const auswahl=(o:Partial<Auswahl>={}):Auswahl=>({bereich:'F',technik:false,bank:true,platz:true,ausgeschlossen:[],...o});
const SEEDS=500,ANZAHLEN=[3,4,5,6,7,8,9,10],BEREICHE:Bereich[]=['U','L','F'];

/** Passt die Slotfolge zum Muster, bei Full Body mit höchstens einmal Arme? */
function musterPasst(p:Uebung[],b:Bereich){
  const m=MUSTER[b];
  return m.some((_,s)=>{
    const ab=p.filter((e,i)=>e.slot!==m[(s+i)%m.length]);
    return !ab.length||(b==='F'&&p.length>=6&&ab.length===1&&ab[0]!.slot==='arme');
  });
}
/** Eine Familie doppelt ist nur erlaubt, wenn der Slot nicht genug verschiedene Familien hergibt. */
function familienPassen(p:Uebung[],a:Auswahl){
  const pool=vorrat(a);
  for(const f of new Set(p.map(e=>e.familie))){
    const da=p.filter(e=>e.familie===f);
    if(da.length>2)return false;
    if(da.length===2&&!da.some(({slot})=>new Set(pool.filter(e=>e.slot===slot).map(e=>e.familie)).size<=p.filter(e=>e.slot===slot).length))return false;
  }
  return true;
}

describe('Plan-Generator',()=>{
  for(const bereich of BEREICHE)it.each(ANZAHLEN)(`${bereich}, %i Übungen, ${SEEDS} Seeds`,anzahl=>{
    let konflikte=0,nebeneinander=0;const fehler:string[]=[];
    for(let seed=0;seed<SEEDS;seed++){
      const a=auswahl({bereich,technik:seed%2===1,bank:seed%3!==0,platz:seed%5!==0});
      const z=zufallMitSeed(seed),r=erzeugePlan({auswahl:a,anzahl,zufall:z}),p=alsUebung(r.ids),n=`Seed ${seed}: ${r.ids}`;
      if(!r.vollstaendig||p.length!==anzahl)fehler.push(`Anzahl ${n}`);
      if(new Set(r.ids).size!==anzahl)fehler.push(`doppelt ${n}`);
      if(!musterPasst(p,bereich))fehler.push(`Muster ${n}`);
      if(!familienPassen(p,a))fehler.push(`Familie ${n}`);
      if(p.some(e=>!e.bereich.includes(bereich)||(!a.technik&&e.flags.includes('T'))||(!a.bank&&e.flags.includes('B'))||(!a.platz&&e.flags.includes('P'))))fehler.push(`Schalter ${n}`);
      konflikte+=griffKonflikte(p);nebeneinander+=muskelNachbarn(p);
      if(muskelUeberhang(p,p.map(e=>e.slot)))fehler.push(`Muskeln ${n}`);
      if(p.filter(e=>hauptmuskel(e)==='schultern').length>(anzahl>=6?2:1))fehler.push(`Schultern ${n}`);
      // Shuffle mit einer fixierten und zwei ausgeschlossenen Übungen
      const fest=seed%anzahl,aus=[r.ids[(fest+1)%anzahl]!,r.ids[(fest+2)%anzahl]!],b={...a,ausgeschlossen:aus};
      const s=erzeugePlan({auswahl:b,anzahl,gehalten:new Map([[fest,r.ids[fest]!]]),vorher:r.ids,zufall:z});
      if(s.ids[fest]!==r.ids[fest])fehler.push(`fixiert ${n} -> ${s.ids}`);
      if(s.ids.some(i=>aus.includes(i)))fehler.push(`ausgeschlossen ${n} -> ${s.ids}`);
      if(new Set(s.ids).size!==anzahl)fehler.push(`Shuffle doppelt ${n} -> ${s.ids}`);
      if(s.ids.filter((i,k)=>k!==fest&&!r.ids.includes(i)).length<Math.ceil((anzahl-1)/2))fehler.push(`zu wenig neu ${n} -> ${s.ids}`);
    }
    expect(fehler.slice(0,5)).toEqual([]);
    expect(nebeneinander/SEEDS,'gleicher Hauptmuskel nebeneinander je Plan').toBeLessThan(.1);
    expect(konflikte/SEEDS,'griffintensive Nachbarn je Plan').toBeLessThan(.1);
  });

  it('gleicher Seed, gleicher Plan',()=>{
    const p=(s:number)=>erzeugePlan({auswahl:auswahl(),anzahl:5,zufall:zufallMitSeed(s)}).ids;
    expect(p(7)).toEqual(p(7));expect(p(7)).not.toEqual(p(8));
  });
  it('Familiengröße zählt nicht, einseitig zählt in Hüfte und Beinen doppelt',()=>{
    const z=zufallMitSeed(1),e=(id:string,familie:string,flags='',slot:Uebung['slot']='knie')=>({id,familie,flags,slot}) as Uebung;
    const zaehle=(l:Uebung[])=>{const c:Record<string,number>={};for(let i=0;i<40_000;i++){const x=ziehe(l,z).id;c[x]=(c[x]??0)+1/40_000;}return c;};
    const gross=zaehle([e('a1','a'),e('a2','a'),e('a3','a'),e('b1','b')]);
    expect(gross.b1).toBeCloseTo(.5,1);
    const ein=zaehle([e('a','a','E'),e('b','b')]);expect(ein.a!/ein.b!).toBeCloseTo(2,0);
    const innen=zaehle([e('a','a','E'),e('b','a')]);expect(innen.a!/innen.b!).toBeCloseTo(2,0);
    const arme=zaehle([e('a','a','E','arme'),e('b','b','','arme')]);expect(arme.a).toBeCloseTo(.5,1);
  });
  it('leerer Slot: Ersatz aus einem anderen Slot des Bereichs',()=>{
    const aus=EX.filter(e=>e.slot==='ziehen').map(e=>e.id);
    for(let s=0;s<100;s++){
      const r=erzeugePlan({auswahl:auswahl({bereich:'U',ausgeschlossen:aus}),anzahl:6,zufall:zufallMitSeed(s)});
      expect(r.vollstaendig).toBe(true);expect(alsUebung(r.ids).every(e=>e.bereich.includes('U')&&e.slot!=='ziehen')).toBe(true);
    }
  });
  it('zu wenig Auswahl wird gemeldet',()=>{
    const aus=EX.filter(e=>!['pushup','row','halo','curl'].includes(e.id)).map(e=>e.id);
    const r=erzeugePlan({auswahl:auswahl({bereich:'U',ausgeschlossen:aus}),anzahl:5,zufall:zufallMitSeed(1)});
    expect(r.vollstaendig).toBe(false);expect(r.ids).toHaveLength(4);
  });
});

describe('Planstand',()=>{
  const e=(o:Partial<Einstellungen>={}):Einstellungen=>({...STANDARD,...o});
  it('Tauschen bleibt im Slot, Ausschließen wirkt sofort und ist umkehrbar',()=>{
    for(let s=0;s<300;s++){
      const z=zufallMitSeed(s),b=BEREICHE[s%3]!,ein=e({bereich:b}),p=mischePlan(ein,LEER,z),i=s%5,id=p.ids[i]!;
      const t=tauscheUebung(ein,p,id,z)!;
      expect(nach.get(t.ids[i]!)!.slot).toBe(nach.get(id)!.slot);expect(t.ids[i]).not.toBe(id);expect(new Set(t.ids).size).toBe(5);
      const x=setzeAusschluss(ein,p,id,true,z);
      expect(x.ids).not.toContain(id);expect(x.ids).toHaveLength(5);
      let m=x;for(let k=0;k<5;k++){m=mischePlan(ein,m,z);expect(m.ids).not.toContain(id);}
      expect(setzeAusschluss(ein,m,id,false,z).ausgeschlossen).toEqual([]);
    }
  });
  it('eigene Reihenfolge bleibt erhalten, fremde Listen werden ignoriert',()=>{
    const z=zufallMitSeed(9),p=fixiere(mischePlan(e(),LEER,z),'x'),um=[...p.ids].reverse();
    expect(sortiere(p,um).ids).toEqual(um);expect(passePlanAn(e({uebungen:6}),sortiere(p,um),z).ids.slice(0,5)).toEqual(um);
    expect(sortiere(p,um.slice(1)).ids).toEqual(p.ids);expect(sortiere(p,[um[0]!,um[0]!,...um.slice(2)]).ids).toEqual(p.ids);
  });
  it('mehr oder weniger Übungen: der Rest des Plans bleibt, fixierte zuletzt gekürzt',()=>{
    for(let s=0;s<200;s++){
      const z=zufallMitSeed(s),p=mischePlan(e(),LEER,z);
      expect(passePlanAn(e({uebungen:7}),p,z).ids.slice(0,5)).toEqual(p.ids);
      const f=fixiere(p,p.ids[4]!),k=passePlanAn(e({uebungen:3}),f,z);
      expect(k.ids).toEqual([p.ids[0],p.ids[1],p.ids[4]]);expect(k.fixiert).toEqual([p.ids[4]]);
    }
  });
  it('Bereich gewechselt: fixierte bleiben nur, wenn sie passen',()=>{
    const z=zufallMitSeed(3),p={...LEER,ids:['pushup','row','march','floor-press','curl'],fixiert:['march','curl']};
    const l=passePlanAn(e({bereich:'L'}),p,z,true);
    expect(l.fixiert).toEqual(['march']);expect(l.ids[2]).toBe('march');expect(l.ids).toHaveLength(5);
  });
  it('Schalter aus: betroffene Übungen verschwinden aus dem Plan',()=>{
    const z=zufallMitSeed(4),p={...LEER,ids:['hip-thrust','pushup','bulgarian','row','rack-walk']};
    const n=passePlanAn(e({bank:false,platz:false}),p,z);
    expect(n.ids[1]).toBe('pushup');expect(n.ids[3]).toBe('row');expect(alsUebung(n.ids).some(u=>/[BP]/.test(u.flags))).toBe(false);
  });
});
