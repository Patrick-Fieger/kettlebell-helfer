/* Spielt die Figuren ab. Berechnet wird nur, was gerade im Bild ist. */
import {prepare,render} from '../figur/zeichnen';
import type {BereiteUebung,Uebung} from '../figur/typen';

const bereit=new Map<string,BereiteUebung>();
/** Kurve und Bildausschnitt werden erst beim ersten Zeigen berechnet und dann behalten. */
function hole(e:Uebung):BereiteUebung{
  let b=bereit.get(e.id);
  if(!b){b=prepare(e);bereit.set(e.id,b);}
  return b;
}

const ruhig=matchMedia('(prefers-reduced-motion: reduce)');
const KLEIN_MS=1000/31;            // Mini-Animationen mit rund 30 Bildern je Sekunde

export class Figur{
  readonly svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
  links=false;
  private e:Uebung|null=null;
  private t=0;
  private gezeichnet=0;

  constructor(private readonly klein=false){
    this.svg.setAttribute('class','figur');this.svg.setAttribute('role','img');
    figuren.set(this.svg,this);waechter.observe(this.svg);
  }
  zeige(e:Uebung,links=false){
    this.links=links;
    if(this.e===e)return;
    this.e=e;this.t=0;this.gezeichnet=0;
    this.svg.setAttribute('aria-label',`Animation: ${e.name}`);
    if(sichtbar.has(this))this.male(0,performance.now());
  }
  /** Zeit läuft in Sekunden einer sauberen Ausführung, unabhängig vom Timer. */
  male(vergangen:number,jetzt:number){
    if(!this.e)return;
    const b=hole(this.e);
    this.t=(this.t+vergangen/1000/this.e.dur*(ruhig.matches?.5:1))%1;
    if(this.klein&&jetzt-this.gezeichnet<KLEIN_MS)return;
    this.gezeichnet=jetzt;
    this.svg.setAttribute('viewBox',b.view.map(v=>v.toFixed(1)).join(' '));
    this.svg.innerHTML=render(b,this.t,this.links).svg;
  }
}

const figuren=new WeakMap<Element,Figur>(),sichtbar=new Set<Figur>();
let laeuft=false,letzte=0;
const waechter=new IntersectionObserver(liste=>{
  for(const x of liste){
    const f=figuren.get(x.target);if(!f)continue;
    if(x.isIntersecting){sichtbar.add(f);f.male(0,performance.now());}else sichtbar.delete(f);
  }
  if(sichtbar.size&&!laeuft){laeuft=true;letzte=performance.now();requestAnimationFrame(schleife);}
},{rootMargin:'60px'});

function schleife(){
  const jetzt=performance.now(),d=Math.min(100,jetzt-letzte);letzte=jetzt;
  for(const f of sichtbar){
    if(f.svg.isConnected)f.male(d,jetzt);
    else{sichtbar.delete(f);waechter.unobserve(f.svg);}
  }
  laeuft=sichtbar.size>0;
  if(laeuft)requestAnimationFrame(schleife);
}
