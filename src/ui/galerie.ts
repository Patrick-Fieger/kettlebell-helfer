import type {Slot} from '../figur/typen';
import {EX} from '../uebungen/daten';
import {SLOTS,einseitig,kennzeichen} from '../uebungen/katalog';
import {Figur} from './animation';
import {el} from './dom';

/** Seite "Alle Übungen": nach Slot sortiert, mit Suche und einem Schalter je Übung. */
export function baueGalerie(ausgeschlossen:readonly string[],setze:(id:string,aus:boolean)=>void,zurueck:()=>void):HTMLElement{
  const glatt=(s:string)=>s.toLowerCase().normalize('NFD').replace(/\p{M}/gu,'').replace(/ß/g,'ss');
  const karten=EX.map(u=>{
    const f=new Figur(true);f.zeige(u);
    const ein=el('input',{type:'checkbox',role:'switch',id:`g-${u.id}`,change:()=>{karte.classList.toggle('aus',!ein.checked);status.textContent=ein.checked?'Dabei':'Nicht dabei';setze(u.id,!ein.checked);}});
    ein.checked=!ausgeschlossen.includes(u.id);
    const status=el('span',{},ein.checked?'Dabei':'Nicht dabei');
    const seite=einseitig(u)&&el('button',{type:'button',class:'seite-knopf','aria-label':`${u.name}: andere Seite zeigen`,click:()=>{f.links=!f.links;seite&&(seite.textContent=f.links?'Links':'Rechts');}},'Rechts');
    const karte=el('article',{class:ein.checked?'':'aus','data-id':u.id},el('div',{class:'bild'},f.svg,seite),
      el('h3',{},u.name),el('p',{},u.muskel),el('p',{class:'tipp'},u.hint),
      el('div',{class:'marken'},...kennzeichen(u).map(k=>el('i',{},k))),
      el('label',{class:'schalter',for:`g-${u.id}`,'aria-label':`${u.name} dabei`},status,ein));
    return {u,karte,text:glatt([u.name,u.muskel,u.hint,SLOTS[u.slot],...kennzeichen(u)].join(' '))};
  });
  const gruppen=(Object.keys(SLOTS) as Slot[]).map(s=>{
    const k=karten.filter(x=>x.u.slot===s),zahl=el('small',{},String(k.length));
    return {k,zahl,sec:el('section',{},el('h2',{},SLOTS[s],' ',zahl),el('div',{class:'raster'},...k.map(x=>x.karte)))};
  });
  const leer=el('p',{class:'leer',hidden:true},'Keine Übung gefunden. Suche zum Beispiel nach „Squat“ oder „Rücken“.');
  const suche=el('input',{type:'search',placeholder:'Name oder Muskel suchen','aria-label':'Übungen durchsuchen',autocomplete:'off',autocapitalize:'off',spellcheck:'false',input:()=>{
    const w=glatt(suche.value).split(/\s+/).filter(Boolean);let da=0;
    for(const g of gruppen){let n=0;for(const x of g.k){const ok=w.every(t=>x.text.includes(t));x.karte.hidden=!ok;if(ok)n++;}g.sec.hidden=!n;g.zahl.textContent=String(n);da+=n;}
    leer.hidden=da>0;
  }});
  return el('div',{class:'seite galerie'},
    el('header',{class:'kopf'},el('button',{type:'button',class:'zweit',click:zurueck},'Zurück'),el('h1',{},'Alle Übungen'),suche),
    el('main',{},...gruppen.map(g=>g.sec),leer));
}
