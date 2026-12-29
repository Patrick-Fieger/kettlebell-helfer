import {GRENZEN,alsZeit,begrenze,type Einstellungen,type SchalterFeld,type ZahlFeld} from '../einstellungen';
import type {Bereich} from '../figur/typen';
import type {Planstand} from '../plan/planstand';
import {BEREICHE,einseitig,kennzeichen,uebung} from '../uebungen/katalog';
import {gesamtdauer} from '../workout/phasen';
import {Figur} from './animation';
import {el,symbol} from './dom';
import {zieheZeile} from './sortieren';

export interface EinstellungsAktionen{
  aendere(teil:Partial<Einstellungen>):void;
  mische():void;tausche(id:string):void;fixiere(id:string):void;schliesseAus(id:string,aus:boolean):void;sortiere(ids:string[]):void;
  start():void;alleUebungen():void;tonTest(melde:(text:string)=>void):void;
}
export interface EinstellungsScreen{
  wurzel:HTMLElement;
  zeige(e:Einstellungen,p:Planstand,hinweis?:string):void;
  zeigeUpdate(uebernehmen:()=>void):void;
}

const FELDER:[ZahlFeld,string,string][]=[['runden','Runden',''],['uebungen','Übungen pro Runde',''],['dauer','Übungsdauer','s'],['pause','Pause zwischen Übungen','s'],['rundenpause','Rundenpause','s']];

/** Taste, die beim Gedrückthalten weiterzählt */
function halteTaste(zeichen:string,name:string,tu:()=>void){
  let uhr:ReturnType<typeof setTimeout>|undefined,wiederholt=false;
  const stopp=()=>clearTimeout(uhr);
  const lauf=()=>{if(b.disabled)return;wiederholt=true;tu();uhr=setTimeout(lauf,110);};
  const b=el('button',{type:'button','aria-label':name,
    pointerdown:()=>{wiederholt=false;stopp();uhr=setTimeout(lauf,450);},
    pointerup:stopp,pointerleave:stopp,pointercancel:stopp,contextmenu:e=>e.preventDefault(),
    click:()=>{stopp();if(!wiederholt)tu();wiederholt=false;}},zeichen);
  return b;
}

function schalter(id:string,text:string,tu:(an:boolean)=>void,zusatz?:string){
  const i=el('input',{type:'checkbox',id,role:'switch',change:()=>tu(i.checked)});
  return {i,zeile:el('label',{class:'schalter',for:id},el('span',{},text,zusatz&&el('small',{},zusatz)),i)};
}

export function baueEinstellungen(a:EinstellungsAktionen):EinstellungsScreen{
  let e:Einstellungen,p:Planstand;

  const segmente=(Object.entries(BEREICHE) as [Bereich,string][]).map(([k,t])=>({k,b:el('button',{type:'button',click:()=>a.aendere({bereich:k})},t)}));

  const zahlen=FELDER.map(([feld,name,einheit])=>{
    const {schritt,min,max}=GRENZEN[feld],wert=el('output',{});
    const stelle=(r:number)=>()=>a.aendere({[feld]:begrenze(feld,e[feld]+r*schritt)});
    const minus=halteTaste('−',`${name} verringern`,stelle(-1)),plus=halteTaste('+',`${name} erhöhen`,stelle(1));
    return {zeile:el('div',{class:'zahl','data-feld':feld},el('span',{},name),el('div',{class:'regler'},minus,wert,plus)),
      zeige(){wert.textContent=einheit?`${e[feld]} ${einheit}`:`${e[feld]}`;minus.disabled=e[feld]<=min;plus.disabled=e[feld]>=max;}};
  });

  const S=(feld:SchalterFeld,text:string,zusatz?:string)=>({feld,...schalter(`s-${feld}`,text,an=>a.aendere({[feld]:an}),zusatz)});
  const ansage=S('ansage','Sprachansage','Nennt in der Pause die nächste Übung');
  const technik=S('technik','Technisch anspruchsvolle Übungen'),bank=S('bank','Stuhl oder Bank vorhanden'),platz=S('platz','Platz zum Gehen vorhanden');
  const technikHinweis=el('p',{class:'warnung',role:'status'},'Erst ohne Zeitdruck üben.');
  const ausListe=el('ul',{class:'aus-liste'}),ausBlock=el('div',{class:'aus-block'},el('h3',{},'Ausgeschlossen'),ausListe);
  const auswahlInfo=el('small',{});
  const auswahl=el('details',{class:'auswahl karte'},el('summary',{},el('span',{},'Übungsauswahl',auswahlInfo)),
    technik.zeile,technikHinweis,bank.zeile,platz.zeile,ausBlock);

  const tonText=el('p',{class:'ton-text',role:'status'},'Stummmodus ausschalten, sonst bleibt die App still.');
  const tonTaste=el('button',{type:'button',class:'zweit',click:()=>{
    tonTaste.disabled=true;
    a.tonTest(t=>{tonText.textContent=t||'Stummmodus ausschalten, sonst bleibt die App still.';if(!t)tonTaste.disabled=false;});
  }},'Ton testen');

  const liste=el('ol',{class:'plan'}),meldung=el('p',{class:'meldung',role:'status'});
  const mangel=el('div',{class:'warnung mangel'});
  const dauer=el('strong',{}),start=el('button',{type:'button',class:'haupt start',click:()=>a.start()},symbol('play'),'Start');
  const reihenfolge=()=>[...liste.children].map(li=>(li as HTMLElement).dataset.id!);
  const griffTaste=(id:string,name:string)=>{
    const b:HTMLButtonElement=el('button',{type:'button',class:'griff','aria-label':`${name} verschieben, auch mit Pfeil hoch und runter`,title:'Ziehen zum Sortieren',
      contextmenu:x=>x.preventDefault(),
      pointerdown:x=>zieheZeile(x as PointerEvent,b,liste,()=>a.sortiere(reihenfolge())),
      keydown:x=>{
        const r={ArrowUp:-1,ArrowDown:1}[(x as KeyboardEvent).key];if(!r)return;
        x.preventDefault();
        const ids=reihenfolge(),i=ids.indexOf(id),j=i+r;if(j<0||j>=ids.length)return;
        [ids[i],ids[j]]=[ids[j]!,ids[i]!];a.sortiere(ids);b.focus();
      }},symbol('griff'));
    return b;
  };
  const planTitel=el('h2',{});

  const zeilen=new Map<string,{li:HTMLLIElement;fix:HTMLButtonElement}>();
  const zeile=(id:string)=>{
    const u=uebung(id)!,f=new Figur(true);f.zeige(u);
    const fix=el('button',{type:'button',click:()=>a.fixiere(id)});
    const li=el('li',{'data-id':id},el('div',{class:'mini'},f.svg),el('div',{class:'wer'},
      el('h3',{},u.name),el('p',{},[u.muskel,...kennzeichen(u)].join(' · ')),
      el('div',{class:'taten'},
        el('button',{type:'button','aria-label':`${u.name} tauschen`,click:()=>a.tausche(id)},'Tauschen'),fix,
        el('button',{type:'button','aria-label':`${u.name} ausschließen`,click:()=>a.schliesseAus(id,true)},'Ausschließen'))),
      griffTaste(id,u.name));
    return {li,fix};
  };

  let uebernimm=()=>{};
  const update=el('div',{class:'update',role:'status',hidden:true},el('span',{},'Eine neue Version ist da.'),
    el('button',{type:'button',class:'zweit',click:()=>uebernimm()},'Jetzt laden'));
  const wurzel=el('div',{class:'seite einst'},
    el('header',{class:'kopf'},el('h1',{},'Kettlebell-Helfer'),el('button',{type:'button',class:'zweit',click:()=>a.alleUebungen()},'Alle Übungen')),
    update,
    el('main',{},
      el('section',{class:'links','aria-label':'Einstellungen'},
        el('div',{class:'segmente',role:'group','aria-label':'Bereich'},...segmente.map(s=>s.b)),
        el('div',{class:'karte zahlen'},...zahlen.map(z=>z.zeile)),
        el('div',{class:'karte'},ansage.zeile,el('div',{class:'ton'},tonText,tonTaste)),
        auswahl),
      el('section',{class:'rechts','aria-label':'Plan'},
        el('div',{class:'plan-kopf'},planTitel,el('button',{type:'button',class:'zweit mischen',click:()=>a.mische()},symbol('mischen'),'Shuffle')),
        meldung,mangel,liste)),
    el('footer',{class:'fuss'},el('div',{},el('span',{},'Gesamtdauer'),dauer),start));

  return {wurzel,zeigeUpdate(tu){uebernimm=tu;update.hidden=false;},zeige(ne,np,hinweis=''){
    e=ne;p=np;
    for(const s of segmente)s.b.setAttribute('aria-pressed',String(s.k===e.bereich));
    for(const z of zahlen)z.zeige();
    for(const s of [ansage,technik,bank,platz])s.i.checked=e[s.feld];
    technikHinweis.hidden=!e.technik;
    dauer.textContent=`${alsZeit(gesamtdauer(e,e.uebungen,p.ids.filter(id=>einseitig(uebung(id)!)).length))} min`;
    auswahlInfo.textContent=p.ausgeschlossen.length?`${p.ausgeschlossen.length} ausgeschlossen`:'';
    ausBlock.hidden=!p.ausgeschlossen.length;
    ausListe.replaceChildren(...p.ausgeschlossen.map(id=>{const u=uebung(id)!;
      return el('li',{},el('span',{},u.name),el('button',{type:'button','aria-label':`${u.name} wieder aufnehmen`,click:()=>a.schliesseAus(id,false)},'Wieder aufnehmen'));}));
    planTitel.textContent='Eine Runde';
    meldung.textContent=hinweis;meldung.hidden=!hinweis;
    mangel.hidden=p.vollstaendig;start.disabled=!p.vollstaendig;
    const n=p.ids.length;
    mangel.replaceChildren(...[el('p',{},n?`Deine Auswahl reicht nur für ${n===1?'eine Übung':`${n} Übungen`} pro Runde, eingestellt sind ${e.uebungen}. Sehr ähnliche Übungen kommen höchstens zweimal vor.`:'Mit deiner Auswahl gibt es keine passende Übung.',' Nimm ausgeschlossene Übungen wieder auf oder erlaube mehr in der Übungsauswahl.'),
      n>=GRENZEN.uebungen.min&&el('button',{type:'button',class:'zweit',click:()=>a.aendere({uebungen:n})},`Auf ${n} Übungen verringern`)].filter(x=>x!==false));
    // Unveränderte Zeilen bleiben stehen, damit ihre Animation weiterläuft
    for(const id of [...zeilen.keys()])if(!p.ids.includes(id))zeilen.delete(id);
    const soll=p.ids.map(id=>{let z=zeilen.get(id);if(!z){z=zeile(id);zeilen.set(id,z);}
      const fest=p.fixiert.includes(id);z.li.classList.toggle('fest',fest);z.fix.textContent=fest?'Fixiert':'Fixieren';z.fix.setAttribute('aria-pressed',String(fest));z.fix.setAttribute('aria-label',`${uebung(id)!.name} fixieren`);
      return z.li;});
    if(soll.length!==liste.children.length||soll.some((li,i)=>liste.children[i]!==li))liste.replaceChildren(...soll);
  }};
}
