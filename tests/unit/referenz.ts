import {readFileSync} from 'node:fs';
import type {BereiteUebung,Loesung} from '../../src/figur/typen';

/** Lädt Engine und Übungen direkt aus der unveränderten Referenzdatei (Teile 1 bis 4, ohne Galerie). */
export function ladeReferenz(){
  const html=readFileSync(new URL('../../referenz/kettlebell-figur-referenz.html',import.meta.url),'utf8');
  const skript=html.slice(html.indexOf('<script>')+8,html.indexOf('/* ===== 5. Galerie'));
  return new Function(`${skript};EX.forEach(prepare);return {EX,render};`)() as {
    EX:BereiteUebung[];render:(e:BereiteUebung,t:number,links?:boolean)=>{s:Loesung;svg:string};
  };
}
