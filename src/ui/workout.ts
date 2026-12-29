import {alsZeit} from '../einstellungen';
import type {Uebung} from '../figur/typen';
import type {Ablauf} from '../workout/ablauf';
import type {Art} from '../workout/phasen';
import {Figur} from './animation';
import {el,symbol} from './dom';

const WORT:Record<Art,string>={vorlauf:'VORLAUF',uebung:'ÜBUNG',pause:'PAUSE',rundenpause:'RUNDENPAUSE'};
export interface WorkoutAktionen{umschalten():void;vor():void;zurueck():void;beenden():void}

/** Workout-Screen. Er zeigt nur an, was der Ablauf meldet, und rechnet selbst keine Zeit. */
export class WorkoutScreen{
  readonly wurzel:HTMLElement;
  private readonly figur=new Figur();
  private readonly art=el('strong',{class:'w-art'});
  private readonly gesamt=el('span',{class:'w-gesamt'});
  private readonly zeit=el('div',{class:'w-zeit',role:'timer'});
  private readonly stand=el('p',{class:'w-stand'});
  private readonly titel=el('h1',{class:'w-name'});
  private readonly seite=el('span',{class:'w-seite'});
  private readonly hinweis=el('span',{});
  private readonly pegel=el('div',{class:'w-pegel'});
  private readonly naechste=el('p',{class:'w-naechste'},'Als Nächstes');
  private readonly wechsel=el('div',{class:'w-wechsel',role:'status'});
  private readonly meldung=el('p',{class:'w-meldung',role:'status'});
  private readonly haupt:HTMLButtonElement;
  private readonly dialog:HTMLDialogElement;
  private zuletzt='';
  private meldungsUhr:ReturnType<typeof setTimeout>|undefined;

  constructor(private readonly ablauf:Ablauf,private readonly uebungen:readonly Uebung[],private readonly runden:number,a:WorkoutAktionen){
    this.haupt=el('button',{type:'button',class:'w-haupt',click:()=>a.umschalten()});
    let lief=false;
    this.dialog=el('dialog',{class:'frage','aria-label':'Workout beenden?',close:()=>{if(this.dialog.returnValue==='ja')a.beenden();else if(lief)ablauf.weiter();this.zeige();}},
      el('h2',{},'Workout beenden?'),el('p',{},'Dein Fortschritt in diesem Workout geht verloren.'),
      el('form',{method:'dialog'},el('button',{class:'haupt',value:'nein'},'Weitertrainieren'),el('button',{class:'zweit',value:'ja'},'Beenden')));
    const frage=()=>{lief=ablauf.laeuft;ablauf.anhalten();if(ablauf.fertig)return;this.dialog.returnValue='';this.dialog.showModal();this.zeige();};
    this.wurzel=el('div',{class:'workout'},this.pegel,
      el('header',{class:'w-kopf'},this.art,this.gesamt,el('button',{type:'button',class:'w-ende',click:frage},'Beenden')),
      el('div',{class:'w-buehne'},this.figur.svg,this.naechste,this.wechsel,this.meldung),
      this.zeit,
      el('div',{class:'w-text'},this.stand,this.titel,el('p',{class:'w-hinweis'},this.seite,this.hinweis)),
      el('div',{class:'w-tasten'},
        el('button',{type:'button','aria-label':'Zurück',click:()=>a.zurueck()},symbol('zurueck')),this.haupt,
        el('button',{type:'button','aria-label':'Vor',click:()=>a.vor()},symbol('vor'))),
      this.dialog);
    this.zeige();
  }

  get fragtNach(){return this.dialog.open;}

  melde(text:string){
    this.meldung.textContent=text;this.meldung.classList.add('da');
    clearTimeout(this.meldungsUhr);this.meldungsUhr=setTimeout(()=>this.meldung.classList.remove('da'),7000);
  }

  /** Wird bei jedem Bild aufgerufen, ändert das DOM aber nur, wenn sich etwas Sichtbares ändert. */
  zeige(){
    const s=this.ablauf.stand(),{phase}=s;
    this.pegel.style.transform=`scaleY(${s.anteil.toFixed(4)})`;
    const lang=phase.dauer-phase.wechsel>=100,schluessel=[s.nr,s.rest,s.gesamtRest,s.laeuft,s.seite,s.wechselt].join();
    if(schluessel===this.zuletzt)return;
    this.zuletzt=schluessel;
    const u=this.uebungen[phase.uebung]!,uebt=phase.art==='uebung',w=this.wurzel;
    w.dataset.art=uebt?'uebung':'pause';w.dataset.phase=phase.art;w.dataset.laeuft=String(s.laeuft);
    this.figur.zeige(u,uebt&&s.seite==='links');
    this.art.textContent=WORT[phase.art];
    this.gesamt.textContent=`Noch ${alsZeit(s.gesamtRest)}`;
    this.zeit.textContent=lang?alsZeit(s.rest):String(s.rest);
    this.zeit.dataset.stellen=String(this.zeit.textContent.length);
    this.zeit.classList.toggle('knapp',s.rest<=3&&s.rest>0);
    if(s.rest<=3&&s.laeuft)this.zeit.animate?.([{transform:'scale(1.12)'},{transform:'scale(1)'}],{duration:260,easing:'ease-out'});
    this.stand.textContent=`Runde ${phase.runde+1} von ${this.runden} · Übung ${phase.uebung+1} von ${this.uebungen.length}`;
    this.titel.textContent=u.name;this.naechste.hidden=uebt;
    this.seite.textContent=s.seite?(uebt?(s.seite==='rechts'?'Rechts':'Links'):'Erst rechts'):'';
    this.seite.hidden=!s.seite;
    this.wechsel.textContent=s.wechselt?'Seite wechseln':'';
    this.hinweis.textContent=u.hint;
    this.haupt.replaceChildren(symbol(s.laeuft?'pause':'play'),s.laeuft?'Pause':'Weiter');
  }
}
