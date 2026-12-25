import {pruefeEinstellungen,type Einstellungen} from './einstellungen';
import type {Planstand} from './plan/planstand';
import {uebung} from './uebungen/katalog';

const SCHLUESSEL='kettlebell-helfer';
export interface Gespeichert{einst:Einstellungen;plan:Planstand}

const idListe=(x:unknown)=>Array.isArray(x)?[...new Set(x.filter((i):i is string=>typeof i==='string'&&!!uebung(i)))]:[];

/** Liest den Stand dieses Geräts. Fehlende oder kaputte Daten werden durch Standardwerte ersetzt. */
export function lade():Gespeichert{
  let roh:Record<string,unknown>={};
  try{const j:unknown=JSON.parse(localStorage.getItem(SCHLUESSEL)??'{}');if(j&&typeof j==='object')roh=j as Record<string,unknown>;}catch{/* Standardwerte */}
  const ids=idListe(roh.ids);
  return {einst:pruefeEinstellungen(roh.einst),plan:{ids,fixiert:idListe(roh.fixiert).filter(i=>ids.includes(i)),ausgeschlossen:idListe(roh.ausgeschlossen),vollstaendig:true}};
}
export function sichere({einst,plan}:Gespeichert){
  try{localStorage.setItem(SCHLUESSEL,JSON.stringify({einst,ids:plan.ids,fixiert:plan.fixiert,ausgeschlossen:plan.ausgeschlossen}));}catch{/* privater Modus: ohne Speichern weiter */}
}
