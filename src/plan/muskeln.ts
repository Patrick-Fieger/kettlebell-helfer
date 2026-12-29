import type {Slot,Uebung} from '../figur/typen';

/* Hauptmuskel = erste Angabe im Feld "muskel", zu Gruppen zusammengefasst */
export const GRUPPEN:Record<string,string[]>={
  schultern:['Schultern'],brust:['Brust'],ruecken:['Rücken','Latissimus'],arme:['Bizeps','Trizeps'],
  beine:['Oberschenkel','Beine'],gesaess:['Gesäß','Rückseite'],ganz:['Ganzer Körper'],
  rumpf:['Rumpf','Seitlicher Rumpf','Schräge Bauchmuskeln','Bauch','Tiefe Bauchmuskeln'],
};
const gruppe=new Map(Object.entries(GRUPPEN).flatMap(([g,l])=>l.map(m=>[m,g] as const)));
export function hauptmuskel(e:Uebung):string{const m=e.muskel.split(',')[0]!.trim();return gruppe.get(m)??m;}

/* Diese Slots trainieren von sich aus fast immer denselben Muskel. Verlangt das Muster den Slot
   öfter, darf der Muskel entsprechend öfter vorkommen. */
const HEIMAT:Partial<Record<Slot,string>>={ziehen:'ruecken',knie:'beine',huefte:'gesaess',core:'rumpf'};

/** So oft darf ein Hauptmuskel in einer Runde vorkommen: bis 5 Übungen einmal, ab 6 zweimal. */
export function muskelGrenze(muskel:string,slots:readonly Slot[]):number{
  return Math.max(slots.length>=6?2:1,slots.filter(s=>HEIMAT[s]===muskel).length);
}
/** Wie viele Übungen über der Grenze liegen */
export function muskelUeberhang(plan:readonly Uebung[],slots:readonly Slot[]):number{
  const zahl=new Map<string,number>();
  for(const e of plan){const m=hauptmuskel(e);zahl.set(m,(zahl.get(m)??0)+1);}
  return [...zahl].reduce((s,[m,n])=>s+Math.max(0,n-muskelGrenze(m,slots)),0);
}
/** Gleicher Hauptmuskel direkt hintereinander, auch von der letzten zur ersten Übung.
    Stehen im Muster zwei gleiche Slots nebeneinander (Lower mit 6 Übungen), lässt es sich nicht vermeiden und zählt nicht. */
export function muskelNachbarn(plan:readonly (Uebung|undefined)[]):number{
  return plan.filter((e,i)=>{const n=plan[(i+1)%plan.length];return !!e&&!!n&&e.slot!==n.slot&&hauptmuskel(e)===hauptmuskel(n);}).length;
}
