/* Der laufende Timer. Kennt weder DOM noch Ton: Die Uhr kommt von außen, Ereignisse gehen nach außen.
   Die Restzeit ergibt sich immer aus der Uhr, nie aus gezählten Aufrufen von tick(). */
import type {Phase} from './phasen';

export type Ereignis=
  |{art:'ansage';phase:Phase}      // Vorlauf oder Pause beginnt, nächste Übung ansagen
  |{art:'start'}                   // Übung startet, bei einseitigen auch die zweite Seite
  |{art:'countdown';zahl:number}   // noch 3, 2, 1
  |{art:'wechsel'}                 // Zeit zum Umgreifen beginnt
  |{art:'ende'}                    // Übung zu Ende
  |{art:'fertig'}                  // Workout zu Ende
  |{art:'unterbrochen'};           // Gerät hat geschlafen, Workout wurde angehalten

export interface Stand{
  phase:Phase;nr:number;
  restMs:number;
  /** angezeigte Sekunden */
  rest:number;
  gesamtRest:number;
  /** 1 am Anfang der Phase, 0 am Ende */
  anteil:number;
  laeuft:boolean;fertig:boolean;
  seite:'rechts'|'links'|null;
  /** true, solange die Übungszeit zum Umgreifen stillsteht */
  wechselt:boolean;
}

/** Bis zu dieser Stelle springt "Zurück" zur vorherigen Übung, danach startet es die aktuelle neu. */
const ZURUECK_MS=3000;
/** Größere Lücken zwischen zwei Ticks entstehen nur, wenn das Gerät schläft oder die Seite eingefroren ist. */
const LUECKE_MS=2000;

function termine(p:Phase):{ab:number;e:Ereignis}[]{
  const d=p.dauer*1000,t:{ab:number;e:Ereignis}[]=[{ab:0,e:p.art==='uebung'?{art:'start'}:{art:'ansage',phase:p}}];
  if(p.art==='uebung'&&p.einseitig){const mitte=(d-p.wechsel*1000)/2;t.push({ab:mitte,e:{art:'wechsel'}},{ab:mitte+p.wechsel*1000,e:{art:'start'}});}
  for(const zahl of [3,2,1])t.push({ab:d-zahl*1000,e:{art:'countdown',zahl}});
  if(p.art==='uebung')t.push({ab:d,e:{art:'ende'}});
  return t.sort((a,b)=>a.ab-b.ab);
}

export class Ablauf{
  private i=0;
  private basis=0;                 // verbrauchte ms der Phase bis zum letzten Fortsetzen
  private seit:number|null=null;   // Uhrzeit des letzten Fortsetzens, null = angehalten
  private zeiger=0;                // nächstes noch nicht gemeldetes Ereignis
  private liste;
  private letzter=0;
  private aktiv=0;
  private ende=false;

  constructor(private readonly phasen:readonly Phase[],private readonly uhr:()=>number,private readonly melde:(e:Ereignis)=>void){
    if(!phasen.length)throw new Error('Ein Workout braucht mindestens eine Phase');
    this.liste=termine(phasen[0]!);
  }

  get laeuft(){return this.seit!==null;}
  get fertig(){return this.ende;}
  /** Trainingszeit in Sekunden ohne die angehaltene Zeit */
  get trainiert(){return this.aktiv/1000;}

  weiter(){
    if(this.ende||this.seit!==null)return;
    this.seit=this.letzter=this.uhr();
    this.tick();
  }
  anhalten(){
    if(this.seit===null)return;
    this.tick();
    if(this.seit===null)return;
    this.basis+=this.uhr()-this.seit;this.seit=null;
  }

  tick(){
    if(this.seit===null)return;
    const t=this.uhr();
    if(t-this.letzter>LUECKE_MS){
      this.basis+=this.letzter-this.seit;this.seit=null;
      this.melde({art:'unterbrochen'});return;
    }
    this.aktiv+=t-this.letzter;this.letzter=t;
    for(;;){
      const v=this.basis+(t-this.seit),d=this.phasen[this.i]!.dauer*1000;
      while(this.zeiger<this.liste.length&&this.liste[this.zeiger]!.ab<=v)this.melde(this.liste[this.zeiger++]!.e);
      if(v<d)return;
      if(this.i===this.phasen.length-1){this.beende();return;}
      // Überschuss mitnehmen, damit sich über viele Phasen nichts aufsummiert
      this.springe(this.i+1,v-d,t);
    }
  }

  vor(){
    if(this.ende)return;
    this.tick();
    if(this.ende)return;
    if(this.i===this.phasen.length-1){this.beende();return;}
    this.springe(this.i+1);this.tick();
  }

  zurueck(){
    if(this.ende)return;
    this.tick();
    if(this.ende)return;
    const p=this.phasen[this.i]!,frueh=this.verbraucht()<ZURUECK_MS;
    let ziel=this.i;
    // Aus einer Pause heraus ist die vorherige Übung immer die gerade beendete
    if(p.art==='pause'||p.art==='rundenpause')ziel=this.i-1;
    else if(p.art==='uebung'&&frueh&&this.i>=2)ziel=this.i-2;
    this.springe(ziel);this.tick();
  }

  stand():Stand{
    const p=this.phasen[this.i]!,d=p.dauer*1000,v=this.ende?d:Math.min(d,this.verbraucht());
    // Beim Umgreifen bleibt die Übungszeit genau auf der Hälfte stehen
    const w=p.wechsel*1000,netto=d-w,umgriff=Math.max(0,Math.min(w,v-netto/2)),rest=netto-(v-umgriff);
    const danach=this.phasen.slice(this.i+1).reduce((s,q)=>s+q.dauer*1000,0);
    const auf=(ms:number)=>Math.ceil(ms/1000-1e-6),halb=p.art==='uebung'&&p.einseitig&&v>=netto/2;
    return {phase:p,nr:this.i,restMs:rest,rest:auf(rest),gesamtRest:auf(d-v+danach),anteil:rest/netto,
      laeuft:this.laeuft,fertig:this.ende,
      seite:p.einseitig?(halb?'links':'rechts'):null,wechselt:halb&&!this.ende&&v<netto/2+w};
  }

  private verbraucht(){return this.basis+(this.seit===null?0:this.uhr()-this.seit);}
  private springe(i:number,rest=0,t=this.uhr()){
    this.i=i;this.basis=rest;this.zeiger=0;this.liste=termine(this.phasen[i]!);
    if(this.seit!==null)this.seit=t;
  }
  private beende(){this.ende=true;this.seit=null;this.melde({art:'fertig'});}
}
