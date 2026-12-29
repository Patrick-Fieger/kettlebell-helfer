import {beforeEach,describe,expect,it} from 'vitest';
import {STANDARD,alsZeit,pruefeEinstellungen} from '../../src/einstellungen';
import {Ablauf,type Ereignis} from '../../src/workout/ablauf';
import {bauePhasen,gesamtdauer,type Zeiten} from '../../src/workout/phasen';
import {KLAENGE,laenge} from '../../src/ton/klaenge';

const zeiten=(o:Partial<Zeiten>={}):Zeiten=>({runden:2,dauer:40,pause:20,rundenpause:60,...o});

describe('Phasen und Gesamtdauer',()=>{
  it('Kontrollwert: Standardwerte ergeben 1310 s = 21:50',()=>{
    expect(gesamtdauer(STANDARD,STANDARD.uebungen)).toBe(1310);
    expect(alsZeit(1310)).toBe('21:50');
    expect(alsZeit(3900)).toBe('1:05:00');
  });
  it('Folge: Vorlauf, Übungen mit Pausen, Rundenpause, kein Nachlauf',()=>{
    expect(bauePhasen(zeiten(),[true,false,false]).map(p=>`${p.art}${p.runde}${p.uebung}`)).toEqual([
      'vorlauf00','uebung00','pause01','uebung01','pause02','uebung02',
      'rundenpause10','uebung10','pause11','uebung11','pause12','uebung12']);
  });
  it('Summe der Phasen entspricht der Formel',()=>{
    for(const runden of [1,3,4,10])for(const n of [3,5,10])for(const [dauer,pause,rundenpause] of [[10,5,5],[40,20,60],[120,90,180],[45,15,35]] as const){
      const z={runden,dauer,pause,rundenpause};
      expect(bauePhasen(z,Array(n).fill(false)).reduce((s,p)=>s+p.dauer,0)).toBe(gesamtdauer(z,n));
    }
  });
  it('jeder Seitenwechsel kostet 2 Sekunden extra',()=>{
    expect(gesamtdauer(STANDARD,5,3)).toBe(1310+4*3*2);
    expect(bauePhasen(zeiten(),[true,false,true]).reduce((s,p)=>s+p.dauer,0)).toBe(gesamtdauer(zeiten(),3,2));
  });
  it('kaputte Speicherdaten werden zu gültigen Einstellungen',()=>{
    expect(pruefeEinstellungen(null)).toEqual(STANDARD);
    expect(pruefeEinstellungen({runden:99,dauer:43,pause:'x',bereich:'Q',ansage:false})).toEqual({...STANDARD,runden:10,dauer:45,ansage:false});
  });
});

describe('Ablauf',()=>{
  let t=0,log:string[]=[],a:Ablauf;
  const name=(e:Ereignis)=>e.art==='countdown'?`${e.zahl}`:e.art;
  const neu=(einseitig:boolean[],z=zeiten())=>{t=1000;log=[];a=new Ablauf(bauePhasen(z,einseitig),()=>t,e=>log.push(`${name(e)}@${Math.round(t-1000)}`));a.weiter();};
  const lauf=(ms:number,schritt=10)=>{const bis=t+ms;while(t<bis){t=Math.min(bis,t+schritt);a.tick();}};
  beforeEach(()=>neu([true,false,false]));

  it('jeder Ton kommt genau einmal und pünktlich',()=>{
    lauf(80_000);
    expect(log).toEqual(['ansage@0','3@7000','2@8000','1@9000','start@10000','wechsel@30000','start@32000','3@49000','2@50000','1@51000','ende@52000',
      'ansage@52000','3@69000','2@70000','1@71000','start@72000']);
  });
  it('kompletter Durchlauf trifft die Gesamtdauer, auch bei unregelmäßigen Ticks',()=>{
    for(const schritt of [10,16.7,333,1000]){
      neu([true,false,false]);
      const soll=gesamtdauer(zeiten(),3,1);let ende=0;
      while(!a.fertig&&t<1e7){t+=schritt;a.tick();if(a.fertig)ende=t-1000;}
      expect(ende/1000).toBeGreaterThanOrEqual(soll-1e-6);expect(ende/1000).toBeLessThan(soll+schritt/1000+1e-6);
      const zahl=(s:string)=>log.filter(x=>x.startsWith(s+'@')).length;
      expect([zahl('start'),zahl('ende'),zahl('wechsel'),zahl('ansage'),zahl('3'),zahl('2'),zahl('1'),zahl('fertig')]).toEqual([8,6,2,6,12,12,12,1]);
      expect(a.trainiert).toBeCloseTo(ende/1000,6);
    }
  });
  it('Pausieren verliert keine Zeit und löst keinen Ton doppelt aus',()=>{
    lauf(7000);                      // genau beim Piep "3"
    for(let i=0;i<20;i++){a.anhalten();const vorher=a.stand().restMs;t+=54_321;a.tick();expect(a.stand().restMs).toBe(vorher);a.weiter();lauf(100);}
    expect(a.stand().restMs).toBe(1000);
    lauf(1000);
    expect(log.map(x=>x.split('@')[0])).toEqual(['ansage','3','2','1','start']);
    expect(a.trainiert).toBe(10);
  });
  it('Anhalten genau beim Seitenwechsel meldet ihn nur einmal',()=>{
    lauf(30_000);a.anhalten();a.weiter();lauf(500);
    expect(log.filter(x=>x.startsWith('wechsel'))).toHaveLength(1);
  });
  it('beim Umgreifen steht die Übungszeit 2 Sekunden still, die Gesamtzeit läuft weiter',()=>{
    lauf(30_000);const g=a.stand().gesamtRest;
    expect(a.stand()).toMatchObject({restMs:20_000,wechselt:true,seite:'links'});
    lauf(1000);expect(a.stand()).toMatchObject({restMs:20_000,wechselt:true,gesamtRest:g-1});
    a.anhalten();t+=9000;a.weiter();
    lauf(990);expect(a.stand()).toMatchObject({restMs:20_000,wechselt:true});
    lauf(10);expect(a.stand()).toMatchObject({restMs:20_000,wechselt:false,seite:'links'});
    lauf(1000);expect(a.stand().restMs).toBe(19_000);
    expect(log.slice(-2).map(x=>x.split('@')[0])).toEqual(['wechsel','start']);
  });
  it('Seitenwechsel genau zur Hälfte und nur bei einseitigen Übungen',()=>{
    neu([true,false,false],zeiten({dauer:45}));
    lauf(10_000+22_490);expect(a.stand().seite).toBe('rechts');
    lauf(10);expect(a.stand()).toMatchObject({seite:'links',wechselt:true});
    expect(log.at(-1)).toBe('wechsel@32500');
    lauf(2000);expect(a.stand()).toMatchObject({seite:'links',wechselt:false});
    lauf(22_500+20_000+45_000);
    expect(log.filter(x=>x.startsWith('wechsel'))).toHaveLength(1);
    expect(a.stand().seite).toBeNull();
  });
  it('Vor springt in die nächste Phase, ohne ausgelassene Töne nachzuholen',()=>{
    lauf(2000);a.vor();
    expect(a.stand()).toMatchObject({rest:40,phase:{art:'uebung',uebung:0}});
    lauf(5000);a.vor();
    expect(a.stand()).toMatchObject({rest:20,phase:{art:'pause',uebung:1}});
    expect(log).toEqual(['ansage@0','start@2000','ansage@7000']);
  });
  it('Vor in der letzten Übung beendet das Workout einmal',()=>{
    for(let i=0;i<11;i++)a.vor();
    expect(a.fertig).toBe(false);a.vor();a.vor();a.tick();
    expect(a.fertig).toBe(true);expect(log.filter(x=>x.startsWith('fertig'))).toHaveLength(1);
  });
  it('Zurück startet neu, in den ersten 3 Sekunden geht es zur vorherigen Übung',()=>{
    lauf(72_000+3000);a.zurueck();
    expect(a.stand()).toMatchObject({rest:40,phase:{art:'uebung',uebung:1}});
    lauf(2990);a.zurueck();
    expect(a.stand()).toMatchObject({rest:40,phase:{art:'uebung',uebung:0}});
    a.zurueck();expect(a.stand()).toMatchObject({rest:40,phase:{art:'uebung',uebung:0}});
    lauf(42_000);
    expect(log.slice(-7).map(x=>x.split('@')[0])).toEqual(['wechsel','start','3','2','1','ende','ansage']);
  });
  it('Zurück aus der Pause führt zur gerade beendeten Übung, im Vorlauf beginnt er neu',()=>{
    lauf(5000);a.zurueck();expect(a.stand()).toMatchObject({rest:10,phase:{art:'vorlauf'}});
    lauf(65_000-5000);a.zurueck();expect(a.stand()).toMatchObject({phase:{art:'uebung',uebung:0}});
  });
  it('Springen im angehaltenen Zustand bleibt still und angehalten; der Ton kommt beim Fortsetzen',()=>{
    lauf(1000);a.anhalten();log=[];a.vor();t+=5000;a.tick();
    expect(log).toEqual([]);expect(a.stand()).toMatchObject({laeuft:false,rest:40});
    a.weiter();expect(log.map(x=>x.split('@')[0])).toEqual(['start']);
  });
  it('hat das Gerät geschlafen, wird an der letzten bekannten Stelle angehalten',()=>{
    lauf(15_000);t+=60_000;a.tick();
    expect(a.stand()).toMatchObject({laeuft:false,restMs:35_000});
    expect(log.at(-1)).toMatch(/^unterbrochen/);
    a.weiter();lauf(1000);expect(a.stand().restMs).toBe(34_000);expect(a.trainiert).toBe(16);
  });
});

describe('Klänge',()=>{
  it('unterscheiden sich in Höhe, Anzahl und Länge',()=>{
    expect(KLAENGE.countdown).toHaveLength(1);
    expect(laenge('countdown')).toBeLessThan(.15);
    expect(laenge('ende')).toBeGreaterThan(1);
    expect(KLAENGE.ende.every(n=>n.bis<n.von&&n.von<KLAENGE.wechsel[0]!.von)).toBe(true);
    expect(KLAENGE.start).toHaveLength(2);
    expect(KLAENGE.start[0]!.von).toBeGreaterThan(KLAENGE.countdown[0]!.von);
    const f=KLAENGE.fertig.map(n=>n.von);expect(f).toHaveLength(3);expect(f).toEqual([...f].sort((a,b)=>a-b));
  });
});
