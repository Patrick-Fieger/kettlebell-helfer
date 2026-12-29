import type {Bereich,Slot,Uebung} from '../figur/typen';
import {EX} from '../uebungen/daten';
import {hauptmuskel,muskelGrenze,muskelNachbarn,muskelUeberhang} from './muskeln';
import {mische,waehle,type Zufall} from './zufall';

export const MUSTER:Record<Bereich,Slot[]>={
  U:['druecken','ziehen','core','druecken','ziehen','arme'],
  L:['knie','huefte','knie','huefte','core'],
  F:['huefte','druecken','knie','ziehen','core'],
};
/** Ab so vielen Übungen darf im Full Body eine aus Arme und Schultern kommen. */
const ARME_AB=6;

export interface Auswahl{
  bereich:Bereich;technik:boolean;bank:boolean;platz:boolean;
  ausgeschlossen:readonly string[];
}
export interface Ergebnis{
  ids:string[];
  /** false: Es gibt nicht genug passende Übungen, ids ist dann kürzer als gewünscht. */
  vollstaendig:boolean;
}

/** Alle Übungen, die zu Bereich und Schaltern passen und nicht ausgeschlossen sind. */
export function vorrat(a:Auswahl,alle:readonly Uebung[]=EX):Uebung[]{
  const aus=new Set(a.ausgeschlossen);
  return alle.filter(e=>e.bereich.includes(a.bereich)&&!aus.has(e.id)
    &&(a.technik||!e.flags.includes('T'))&&(a.bank||!e.flags.includes('B'))&&(a.platz||!e.flags.includes('P')));
}

const griff=(e:Uebung|undefined)=>!!e&&e.flags.includes('G');

/** Paare griffintensiver Übungen direkt hintereinander, auch über das Rundenende hinweg. */
export function griffKonflikte(plan:readonly (Uebung|undefined)[]):number{
  return plan.filter((e,i)=>griff(e)&&griff(plan[(i+1)%plan.length])).length;
}

/* Zieht zuerst die Familie, dann die Übung daraus. Die Größe der Familie spielt keine Rolle.
   In Hüfte und Beine zählt eine einseitige Übung doppelt; die Familie bekommt das mittlere Gewicht
   ihrer Übungen, sonst ginge die Bevorzugung beim Ziehen der Familie verloren. */
const gewicht=(e:Uebung)=>(e.slot==='huefte'||e.slot==='knie')&&e.flags.includes('E')?2:1;
function zieheGewichtet<T>(liste:readonly T[],g:(x:T)=>number,z:Zufall):T{
  let r=z()*liste.reduce((s,x)=>s+g(x),0);
  for(const x of liste){r-=g(x);if(r<0)return x;}
  return liste[liste.length-1]!;
}
export function ziehe(kandidaten:readonly Uebung[],z:Zufall):Uebung{
  const familien=new Map<string,Uebung[]>();
  for(const e of kandidaten){const f=familien.get(e.familie);if(f)f.push(e);else familien.set(e.familie,[e]);}
  const f=zieheGewichtet([...familien.values()],l=>l.reduce((s,e)=>s+gewicht(e),0)/l.length,z);
  return zieheGewichtet(f,gewicht,z);
}

/** Behält die Vorauswahl nur, wenn dann noch etwas übrig ist. */
const bevorzugt=(liste:Uebung[],test:(e:Uebung)=>boolean)=>{const l=liste.filter(test);return l.length?l:liste;};

/* Lieber Übungen, deren Hauptmuskel noch nicht ausgereizt ist und nicht direkt daneben steht */
function ausgewogen(k:Uebung[],da:readonly (Uebung|undefined)[],nachbarn:readonly (Uebung|undefined)[],slots:readonly Slot[]):Uebung[]{
  const zahl=(m:string)=>da.filter(d=>d&&hauptmuskel(d)===m).length,neben=new Set(nachbarn.flatMap(n=>n?[hauptmuskel(n)]:[]));
  return bevorzugt(bevorzugt(k,e=>zahl(hauptmuskel(e))<muskelGrenze(hauptmuskel(e),slots)),e=>!neben.has(hauptmuskel(e)));
}

export interface PlanAuftrag{
  auswahl:Auswahl;anzahl:number;
  /** Diese Übungen bleiben an ihrem Platz. */
  gehalten?:ReadonlyMap<number,string>;
  /** Voriger Plan: Mindestens die Hälfte der freien Plätze soll neu sein. */
  vorher?:readonly string[];
  zufall:Zufall;
  alle?:readonly Uebung[];
}

export function erzeugePlan({auswahl,anzahl,gehalten=new Map(),vorher=[],zufall:z,alle=EX}:PlanAuftrag):Ergebnis{
  const pool=vorrat(auswahl,alle),alt=new Set(vorher),nachId=new Map(pool.map(e=>[e.id,e]));
  const fest=new Map<number,Uebung>();
  for(const [i,id] of gehalten){const e=nachId.get(id);if(e&&i<anzahl)fest.set(i,e);}
  const muster=MUSTER[auswahl.bereich],full=auswahl.bereich==='F';
  const frei=Array.from({length:anzahl},(_,i)=>i).filter(i=>!fest.has(i));

  // Startpunkte, bei denen möglichst viele feste Übungen zu ihrem Platz im Muster passen
  const treffer=muster.map((_,s)=>[...fest].filter(([i,e])=>muster[(s+i)%muster.length]===e.slot).length);
  const starts=muster.map((_,s)=>s).filter(s=>treffer[s]===Math.max(...treffer));

  const versuch=():{plan:(Uebung|undefined)[];strafe:number}=>{
    const start=waehle(starts,z),slots=Array.from({length:anzahl},(_,i)=>muster[(start+i)%muster.length]!);
    let armeFrei=!full||(anzahl>=ARME_AB&&![...fest.values()].some(e=>e.slot==='arme'));
    if(full&&armeFrei&&z()<.5){
      // Nur ein Slot, der doppelt vorkommt, weicht. So bleibt jede Muskelgruppe in der Runde.
      const doppelt=frei.filter(i=>slots.filter(s=>s===slots[i]).length>1);
      if(doppelt.length)slots[waehle(doppelt,z)]='arme';
    }
    const plan:(Uebung|undefined)[]=Array.from({length:anzahl},(_,i)=>fest.get(i));
    const sollNeu=new Set(mische(frei,z).slice(0,Math.ceil(frei.length/2)));
    for(const i of frei){
      const da=plan.filter(e=>!!e),benutzt=new Set(da.map(e=>e.id));
      const offen=pool.filter(e=>!benutzt.has(e.id)&&(e.slot!=='arme'||armeFrei));
      const familie=(e:Uebung)=>da.filter(d=>d.familie===e.familie).length;
      const eigen=offen.filter(e=>e.slot===slots[i]),fremd=offen.filter(e=>e.slot!==slots[i]&&(muster.includes(e.slot)||e.slot==='arme'));
      const stufe=[eigen.filter(e=>!familie(e)),eigen.filter(e=>familie(e)===1),fremd.filter(e=>!familie(e)),fremd.filter(e=>familie(e)===1)].find(l=>l.length);
      if(!stufe)continue;
      let k=stufe;
      if(sollNeu.has(i))k=bevorzugt(k,e=>!alt.has(e.id));
      k=ausgewogen(k,plan,[plan[(i+anzahl-1)%anzahl],plan[(i+1)%anzahl]],slots);
      if(griff(plan[(i+anzahl-1)%anzahl])||griff(plan[(i+1)%anzahl]))k=bevorzugt(k,e=>!griff(e));
      const e=ziehe(k,z);plan[i]=e;
      if(full&&e.slot==='arme')armeFrei=false;
    }
    const neu=frei.filter(i=>plan[i]&&!alt.has(plan[i]!.id)).length;
    const fehlt=Math.max(0,Math.ceil(frei.length/2)-neu);
    return {plan,strafe:fehlt*1000+muskelUeberhang(plan.filter(e=>!!e),slots)*100+muskelNachbarn(plan)*3+griffKonflikte(plan)*2};
  };

  let best=versuch();
  // Manche kleinen Mängel sind unvermeidlich. Dann nicht bis zum Schluss weitersuchen.
  for(let n=1,ohne=0;n<120&&best.strafe>0&&(best.strafe>=100||ohne<60);n++){const v=versuch();if(v.strafe<best.strafe){best=v;ohne=0;}else ohne++;}
  const ids=best.plan.filter(e=>!!e).map(e=>e.id);
  return {ids,vollstaendig:ids.length===anzahl};
}

/** Andere Übung aus demselben Slot, oder null, wenn es keine gibt. */
export function tausche(ids:readonly string[],platz:number,auswahl:Auswahl,z:Zufall,alle:readonly Uebung[]=EX):string|null{
  const nach=new Map(alle.map(e=>[e.id,e])),jetzt=nach.get(ids[platz]!);
  if(!jetzt)return null;
  const andere=ids.map((id,i)=>i===platz?undefined:nach.get(id));
  const familie=(e:Uebung)=>andere.filter(d=>d?.familie===e.familie).length;
  const offen=vorrat(auswahl,alle).filter(e=>e.slot===jetzt.slot&&!ids.includes(e.id)&&familie(e)<2);
  if(!offen.length)return null;
  let k=bevorzugt(offen,e=>!familie(e));
  const n=ids.length;
  k=ausgewogen(k,andere,[andere[(platz+n-1)%n],andere[(platz+1)%n]],ids.map(id=>nach.get(id)!.slot));
  if(griff(andere[(platz+n-1)%n])||griff(andere[(platz+1)%n]))k=bevorzugt(k,e=>!griff(e));
  return ziehe(k,z).id;
}
