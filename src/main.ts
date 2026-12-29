import './ui/stil.css';
import type {Einstellungen} from './einstellungen';
import {richteOfflineEin} from './plattform/aktualisierung';
import {Wachhalten} from './plattform/wachhalten';
import {fixiere,mischePlan,passePlanAn,setzeAusschluss,sortiere,tauscheUebung,type Planstand} from './plan/planstand';
import {zufallMitSeed,zufallsSeed} from './plan/zufall';
import {lade,sichere} from './speicher';
import {Sprache} from './ton/sprache';
import {Ton} from './ton/ton';
import {laenge,type Klang} from './ton/klaenge';
import {baueAbschluss} from './ui/abschluss';
import {baueEinstellungen} from './ui/einstellungen';
import {baueGalerie} from './ui/galerie';
import {WorkoutScreen} from './ui/workout';
import {einseitig,uebung} from './uebungen/katalog';
import {Ablauf,type Ereignis} from './workout/ablauf';
import {bauePhasen} from './workout/phasen';

const app=document.getElementById('app')!,z=zufallMitSeed(zufallsSeed());
const ton=new Ton(),sprache=new Sprache();
let {einst,plan}=lade();
plan=passePlanAn(einst,plan,z);

let aktuell:{ablauf:Ablauf;screen:WorkoutScreen}|null=null;
const wach=new Wachhalten(()=>aktuell?.screen.melde('Der Bildschirm bleibt hier nicht von selbst an. Stelle am iPhone die automatische Sperre höher.'));

function wechsle(e:HTMLElement,name:string){
  app.replaceChildren(e);document.documentElement.dataset.screen=name;scrollTo(0,0);
}

/* ---- Einstellungen ---- */
function setze(p:Planstand,hinweis=''){plan=p;sichere({einst,plan});start.zeige(einst,plan,hinweis);}
const start=baueEinstellungen({
  aendere(teil:Partial<Einstellungen>){
    const alt=einst;einst={...einst,...teil};
    const planBetroffen=(['bereich','uebungen','technik','bank','platz'] as const).some(k=>alt[k]!==einst[k]);
    setze(planBetroffen?passePlanAn(einst,plan,z,alt.bereich!==einst.bereich):plan);
  },
  mische:()=>setze(mischePlan(einst,plan,z)),
  tausche(id){const n=tauscheUebung(einst,plan,id,z);setze(n??plan,n?'':`Für „${uebung(id)!.name}“ gibt es mit deiner Auswahl gerade keinen Ersatz.`);},
  fixiere:id=>setze(fixiere(plan,id)),
  sortiere:ids=>setze(sortiere(plan,ids)),
  schliesseAus(id,aus){setze(setzeAusschluss(einst,plan,id,aus,z),aus?`„${uebung(id)!.name}“ kommt nicht mehr vor. Rückgängig machst du das in der Übungsauswahl.`:'');},
  start:starteWorkout,
  alleUebungen:zeigeGalerie,
  tonTest,
});
function zeigeStart(){start.zeige(einst,plan);wechsle(start.wurzel,'start');}
function zeigeGalerie(){
  wechsle(baueGalerie(plan.ausgeschlossen,(id,aus)=>{plan=setzeAusschluss(einst,plan,id,aus,z);sichere({einst,plan});},zeigeStart),'galerie');
}

function tonTest(melde:(text:string)=>void){
  ton.entsperren();
  const folge:[Klang,string][]=[['countdown','Noch 3, 2, 1'],['start','Übung startet'],['wechsel','Seite wechseln'],['ende','Übung zu Ende'],['fertig','Workout fertig']];
  let ab=150;
  for(const [k,text] of folge){
    setTimeout(()=>{if(aktuell)return;melde(`Du hörst: ${text}`);ton.spiele(k);},ab);
    ab+=laenge(k)*1000+750;
  }
  if(einst.ansage){sprache.entsperren();setTimeout(()=>{if(aktuell)return;melde('Du hörst: Sprachansage');sprache.sprich('Nächste Übung: Goblet Squat');},ab);ab+=2600;}
  setTimeout(()=>melde(''),ab);
}

/* ---- Workout ---- */
function starteWorkout(){
  if(!plan.vollstaendig||aktuell)return;
  // Alles, was iOS nur nach einem Tippen erlaubt, passiert hier zuerst
  ton.entsperren();if(einst.ansage)sprache.entsperren();
  const liste=plan.ids.map(id=>uebung(id)!),{runden,ansage}=einst;
  const ablauf=new Ablauf(bauePhasen(einst,liste.map(einseitig)),()=>performance.now(),melde);
  const spring=(tu:()=>void)=>{ton.entsperren();sprache.abbrechen();tu();takt();};
  const screen=new WorkoutScreen(ablauf,liste,runden,{
    umschalten:()=>{if(ablauf.laeuft)halteAn();else{ton.entsperren();void wach.hole();ablauf.weiter();}takt();},
    vor:()=>spring(()=>ablauf.vor()),zurueck:()=>spring(()=>ablauf.zurueck()),
    beenden:()=>{raeumeAuf();zeigeStart();},
  });
  aktuell={ablauf,screen};
  wechsle(screen.wurzel,'workout');
  wach.start();ablauf.weiter();
  const raf=()=>{if(aktuell?.ablauf!==ablauf)return;takt();requestAnimationFrame(raf);};
  requestAnimationFrame(raf);

  function melde(e:Ereignis){
    if(e.art==='ansage'){
      // Nach einer Übung erst den Schlusston ausklingen lassen
      if(ansage)sprache.sprich(`Nächste Übung: ${liste[e.phase.uebung]!.name}`,e.phase.art==='vorlauf'?0:900);
    }
    else if(e.art==='unterbrochen')sprache.abbrechen();
    else if(e.art==='fertig'){
      ton.spiele('fertig');
      const sek=ablauf.trainiert;raeumeAuf();
      wechsle(baueAbschluss(sek,runden,liste.length,{nochmal:starteWorkout,mischen(){plan=mischePlan(einst,plan,z);sichere({einst,plan});zeigeStart();},einstellungen:zeigeStart}),'abschluss');
    }
    else ton.spiele(e.art);
  }
}
function takt(){if(!aktuell)return;aktuell.ablauf.tick();aktuell?.screen.zeige();}
function halteAn(){sprache.abbrechen();aktuell?.ablauf.anhalten();}
function raeumeAuf(){sprache.abbrechen();wach.stopp();aktuell=null;}

// App gewechselt oder iPhone gesperrt: anhalten. Weiter geht es erst mit einem Tippen auf "Weiter".
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden'){halteAn();aktuell?.screen.zeige();}});
addEventListener('pagehide',halteAn);
// Nach einem Anruf oder App-Wechsel schläft der Ton, bis wieder jemand tippt
document.addEventListener('click',()=>{if(ton.unterbrochen)ton.entsperren();},true);
// Reserve, falls der Browser keine Bilder zeichnet
setInterval(takt,250);

document.addEventListener('keydown',e=>{
  if(!aktuell||aktuell.screen.fragtNach||e.metaKey||e.ctrlKey||e.altKey)return;
  const tu:Record<string,string>={Space:'.w-haupt',ArrowLeft:'.w-tasten button:first-child',ArrowRight:'.w-tasten button:last-child'},ziel=tu[e.code];
  if(!ziel)return;
  e.preventDefault();
  if(!e.repeat)aktuell.screen.wurzel.querySelector<HTMLButtonElement>(ziel)?.click();
});
// Sonst löst die Leertaste zusätzlich den Knopf aus, der gerade den Fokus hat
document.addEventListener('keyup',e=>{if(aktuell&&!aktuell.screen.fragtNach&&e.code==='Space')e.preventDefault();});

zeigeStart();
// Der Hinweis steht nur auf dem Einstellungs-Screen, im Workout stört nichts
richteOfflineEin(start.zeigeUpdate);
