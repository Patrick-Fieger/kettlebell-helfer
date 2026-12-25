import type {Bereich} from './figur/typen';

export interface Einstellungen{
  bereich:Bereich;
  runden:number;uebungen:number;
  /** Sekunden */
  dauer:number;pause:number;rundenpause:number;
  ansage:boolean;technik:boolean;bank:boolean;platz:boolean;
}
export const STANDARD:Einstellungen={bereich:'F',runden:4,uebungen:5,dauer:40,pause:20,rundenpause:60,ansage:true,technik:false,bank:true,platz:true};

export type ZahlFeld='runden'|'uebungen'|'dauer'|'pause'|'rundenpause';
export type SchalterFeld='ansage'|'technik'|'bank'|'platz';
export const GRENZEN:Record<ZahlFeld,{min:number;max:number;schritt:number}>={
  runden:{min:1,max:10,schritt:1},
  uebungen:{min:3,max:10,schritt:1},
  dauer:{min:10,max:120,schritt:5},
  pause:{min:5,max:90,schritt:5},
  rundenpause:{min:5,max:180,schritt:5},
};

export function begrenze(feld:ZahlFeld,wert:number):number{
  const {min,max,schritt}=GRENZEN[feld];
  return Math.max(min,Math.min(max,Math.round(wert/schritt)*schritt));
}

/** Macht aus beliebigen gespeicherten Daten gültige Einstellungen. */
export function pruefeEinstellungen(roh:unknown):Einstellungen{
  const r=(roh&&typeof roh==='object'?roh:{}) as Record<string,unknown>,e={...STANDARD};
  if(r.bereich==='U'||r.bereich==='L'||r.bereich==='F')e.bereich=r.bereich;
  for(const k of Object.keys(GRENZEN) as ZahlFeld[]){const w=r[k];if(typeof w==='number'&&Number.isFinite(w))e[k]=begrenze(k,w);}
  for(const k of ['ansage','technik','bank','platz'] as const){const w=r[k];if(typeof w==='boolean')e[k]=w;}
  return e;
}

/** 1310 -> "21:50", ab einer Stunde "1:05:00" */
export function alsZeit(sek:number):string{
  const s=Math.max(0,Math.round(sek)),h=Math.floor(s/3600),m=Math.floor(s%3600/60),z=(n:number)=>String(n).padStart(2,'0');
  return h?`${h}:${z(m)}:${z(s%60)}`:`${m}:${z(s%60)}`;
}
