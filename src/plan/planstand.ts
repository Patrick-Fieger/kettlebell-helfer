/* Der aktuelle Plan samt fixierten und ausgeschlossenen Übungen. Reine Funktionen, ohne DOM. */
import type {Einstellungen} from '../einstellungen';
import {uebung} from '../uebungen/katalog';
import {erzeugePlan,tausche,vorrat,type Auswahl} from './generator';
import type {Zufall} from './zufall';

export interface Planstand{ids:string[];fixiert:string[];ausgeschlossen:string[];vollstaendig:boolean}
export const LEER:Planstand={ids:[],fixiert:[],ausgeschlossen:[],vollstaendig:true};

const auswahl=(e:Einstellungen,p:Planstand):Auswahl=>({bereich:e.bereich,technik:e.technik,bank:e.bank,platz:e.platz,ausgeschlossen:p.ausgeschlossen});

function baue(e:Einstellungen,p:Planstand,gehalten:ReadonlyMap<number,string>,vorher:readonly string[],z:Zufall):Planstand{
  const r=erzeugePlan({auswahl:auswahl(e,p),anzahl:e.uebungen,gehalten,vorher,zufall:z});
  return {...p,ids:r.ids,vollstaendig:r.vollstaendig,fixiert:p.fixiert.filter(id=>r.ids.includes(id))};
}

/** Neuer Plan, fixierte Übungen bleiben an ihrem Platz. */
export function mischePlan(e:Einstellungen,p:Planstand,z:Zufall):Planstand{
  return baue(e,p,new Map(p.ids.flatMap((id,i)=>p.fixiert.includes(id)?[[i,id] as const]:[])),p.ids,z);
}

/** Passt den Plan an geänderte Einstellungen an und behält, was noch passt. */
export function passePlanAn(e:Einstellungen,p:Planstand,z:Zufall,bereichNeu=false):Planstand{
  const erlaubt=new Set(vorrat(auswahl(e,p)).map(u=>u.id));
  let arme=e.bereich!=='F'?Infinity:e.uebungen>=6?1:0;
  let plaetze=p.ids.map(id=>({id,fix:p.fixiert.includes(id),bleibt:erlaubt.has(id)}));
  for(const x of plaetze){
    if(bereichNeu&&!x.fix)x.bleibt=false;
    if(x.bleibt&&uebung(x.id)?.slot==='arme'&&arme--<=0)x.bleibt=false;
  }
  // Weniger Übungen gewünscht: von hinten kürzen, fixierte zuletzt
  while(plaetze.length>e.uebungen){
    let i=plaetze.findLastIndex(x=>!x.bleibt);
    if(i<0)i=plaetze.findLastIndex(x=>!x.fix);
    plaetze.splice(i<0?plaetze.length-1:i,1);
  }
  return baue(e,p,new Map(plaetze.flatMap((x,i)=>x.bleibt?[[i,x.id] as const]:[])),[],z);
}

/** Tauscht eine Übung gegen eine andere aus demselben Slot; null, wenn es keine gibt. Löst eine Fixierung. */
export function tauscheUebung(e:Einstellungen,p:Planstand,id:string,z:Zufall):Planstand|null{
  const i=p.ids.indexOf(id),neu=i<0?null:tausche(p.ids,i,auswahl(e,p),z);
  return neu?{...p,ids:p.ids.with(i,neu),fixiert:p.fixiert.filter(f=>f!==id)}:null;
}

export function fixiere(p:Planstand,id:string):Planstand{
  return {...p,fixiert:p.fixiert.includes(id)?p.fixiert.filter(f=>f!==id):[...p.fixiert,id]};
}

/** Eigene Reihenfolge. Inhalt und Fixierungen bleiben; eine Liste, die nicht zum Plan passt, wird ignoriert. */
export function sortiere(p:Planstand,ids:readonly string[]):Planstand{
  return ids.length===p.ids.length&&new Set(ids).size===ids.length&&ids.every(id=>p.ids.includes(id))?{...p,ids:[...ids]}:p;
}

/** Schließt eine Übung aus oder nimmt sie wieder auf. Der Plan wird sofort angepasst. */
export function setzeAusschluss(e:Einstellungen,p:Planstand,id:string,aus:boolean,z:Zufall):Planstand{
  let n:Planstand={...p,ausgeschlossen:[...p.ausgeschlossen.filter(x=>x!==id),...(aus?[id]:[])]};
  if(aus&&n.ids.includes(id))n=tauscheUebung(e,n,id,z)??n;
  return !n.vollstaendig||n.ids.includes(id)&&aus?passePlanAn(e,n,z):n;
}
