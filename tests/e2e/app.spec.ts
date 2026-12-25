import {expect,test,type Page} from '@playwright/test';

const EINST={bereich:'F',runden:2,uebungen:3,dauer:10,pause:5,rundenpause:5,ansage:true,technik:false,bank:true,platz:true};
const IDS=['lunge-back-suit','pushup-kb','march'];         // längster Name, langer Name, kurzer Name

async function oeffne(s:Page,einst:object={},ids=IDS){
  const fehler:string[]=[];
  s.on('pageerror',e=>fehler.push(e.message));s.on('console',m=>{if(m.type()==='error')fehler.push(m.text());});
  await s.clock.install();
  await s.addInitScript(x=>{if(!localStorage.getItem('kettlebell-helfer'))localStorage.setItem('kettlebell-helfer',x);},JSON.stringify({einst:{...EINST,...einst},ids,fixiert:[],ausgeschlossen:[]}));
  await s.goto('/');await s.clock.runFor(100);
  return fehler;
}
/* fastForward löst jede fällige Uhr nur einmal aus. Das ist viel schneller als runFor und zeigt zugleich, dass grobe Ticks nichts verlieren. */
const lauf=async(s:Page,sek:number)=>{for(let i=0;i<sek;i++)await s.clock.fastForward(1000);await s.clock.runFor(20);};
const zeit=(s:Page)=>s.locator('.w-zeit').textContent();

/** Alles sichtbar, nichts überlappt, nichts scrollt */
async function pruefeLayout(s:Page,wo:string){
  const f=await s.evaluate(()=>{
    const W=innerWidth,H=innerHeight,aus:string[]=[],r=(q:string)=>[...document.querySelectorAll(q)].filter(e=>(e as HTMLElement).offsetParent!==null||e instanceof SVGElement).map(e=>({q,b:e.getBoundingClientRect(),e}));
    const st=document.scrollingElement!;if(st.scrollHeight>H||st.scrollWidth>W)aus.push(`scrollt ${st.scrollWidth}x${st.scrollHeight}`);
    const wo=document.querySelector('.workout')!,cs=getComputedStyle(wo);
    const rand={l:parseFloat(cs.paddingLeft),r:W-parseFloat(cs.paddingRight),o:parseFloat(cs.paddingTop),u:H-parseFloat(cs.paddingBottom)};
    const alle=['.w-art','.w-gesamt','.w-ende','.w-buehne','.w-zeit','.w-stand','.w-name','.w-hinweis','.w-tasten button'].flatMap(r);
    for(const {q,b} of alle)if(b.left<rand.l-1||b.right>rand.r+1||b.top<rand.o-1||b.bottom>rand.u+1)aus.push(`${q} ragt hinaus`);
    alle.forEach((x,i)=>alle.slice(i+1).forEach(y=>{const h=Math.min(x.b.right,y.b.right)-Math.max(x.b.left,y.b.left),v=Math.min(x.b.bottom,y.b.bottom)-Math.max(x.b.top,y.b.top);if(h>1&&v>1)aus.push(`${x.q} überlappt ${y.q}`);}));
    for(const {q,e} of alle)if(e.scrollWidth>e.clientWidth+1&&e.clientWidth)aus.push(`${q} läuft über`);
    const z=document.querySelector('.w-zeit')!,g=document.createRange();g.selectNodeContents(z);const zb=g.getBoundingClientRect();
    if(zb.left<rand.l-1||zb.right>rand.r+1)aus.push('Zeit zu breit');
    const buehne=document.querySelector('.w-buehne')!.getBoundingClientRect();if(Math.min(buehne.width,buehne.height)<110)aus.push(`Figur zu klein: ${buehne.width}x${buehne.height}`);
    const gr=(q:string)=>parseFloat(getComputedStyle(document.querySelector(q)!).fontSize);
    if(gr('.w-zeit')<4*gr('.w-name'))aus.push('Zeit ist nicht das größte Element');
    return aus;
  });
  expect(f,wo).toEqual([]);
}

const GROESSEN:[number,number,string?][]=[[375,667],[390,844],[844,390],[1440,900],[375,553],[390,844,'47px 0px 34px 0px'],[844,390,'0px 47px 21px 47px'],[667,331]];
for(const [width,height,rand] of GROESSEN)test(`Workout ohne Scrollen bei ${width}x${height}${rand?' mit Safe Areas':''}`,async({page:s})=>{
  await s.setViewportSize({width,height});
  const fehler=await oeffne(s,{rundenpause:120,runden:10});
  if(rand)await s.evaluate(r=>r.split(' ').forEach((w,i)=>document.documentElement.style.setProperty(['--s-o','--s-r','--s-u','--s-l'][i]!,w)),rand);
  await s.click('.start');await s.clock.runFor(50);await pruefeLayout(s,'Vorlauf');
  const vor=async()=>{await s.keyboard.press('ArrowRight');await s.clock.runFor(50);};
  await vor();await pruefeLayout(s,'Übung');
  await lauf(s,5);await expect(s.locator('.w-wechsel')).toHaveText('Seite wechseln');await pruefeLayout(s,'Seitenwechsel');
  await vor();await pruefeLayout(s,'Pause');
  await vor();await vor();await vor();await vor();
  await expect(s.locator('.w-art')).toHaveText('RUNDENPAUSE');await pruefeLayout(s,'Rundenpause');
  await s.keyboard.press('Space');await pruefeLayout(s,'angehalten');
  expect(fehler).toEqual([]);
});

test('Einstellungen: Dauer live, Shuffle, Tauschen, Fixieren, Ausschließen, Speichern',async({page:s})=>{
  await s.setViewportSize({width:375,height:667});
  const fehler=await oeffne(s,{runden:4,uebungen:5,dauer:40,pause:20,rundenpause:60},[]);
  const ids=()=>s.locator('.plan li').evaluateAll(l=>l.map(e=>(e as HTMLElement).dataset.id!));
  await expect(s.locator('.fuss strong')).toHaveText('21:50 min');
  await s.click('[aria-label="Runden erhöhen"]');await expect(s.locator('.fuss strong')).toHaveText('27:30 min');
  expect(await ids()).toHaveLength(5);
  const fest=(await ids())[2]!;await s.click(`[data-id=${fest}] [aria-label$=fixieren]`);
  const a=await ids();await s.click('.mischen');const b=await ids();
  expect(b[2]).toBe(fest);expect(b.filter(i=>!a.includes(i)).length).toBeGreaterThanOrEqual(2);
  await s.click(`[data-id=${b[0]}] [aria-label$=tauschen]`);const c=await ids();expect(c[0]).not.toBe(b[0]);expect(c.slice(1)).toEqual(b.slice(1));
  await s.click(`[data-id=${c[1]}] [aria-label$=ausschließen]`);expect(await ids()).not.toContain(c[1]);
  const stand=await ids();await s.reload();expect(await ids()).toEqual(stand);await expect(s.locator('.fest')).toHaveCount(1);
  await s.click('summary');await s.click('.aus-liste button');await expect(s.locator('.aus-block')).toBeHidden();
  await s.click('label[for=s-technik]');await expect(s.getByText('Erst ohne Zeitdruck üben')).toBeVisible();
  expect(await s.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
  expect(fehler).toEqual([]);
});

test('Gedrückthalten zählt weiter, ein Tippen zählt genau einmal',async({page:s})=>{
  await oeffne(s);
  const w=s.locator('[data-feld=dauer] output'),plus=s.locator('[aria-label="Übungsdauer erhöhen"]');
  await plus.click();await expect(w).toHaveText('15 s');
  await plus.hover();await s.mouse.down();await s.clock.runFor(450+110*3+20);await s.mouse.up();await expect(w).toHaveText('35 s');
});

test('Ganzes Workout bis zum Abschluss, dann Nochmal',async({page:s})=>{
  const fehler=await oeffne(s,{dauer:10});
  await s.click('.start');
  await expect(s.locator('.w-name')).toHaveText('Ausfallschritt rückwärts, Kettlebell am Arm');
  await lauf(s,10);await expect(s.locator('.w-art')).toHaveText('ÜBUNG');await expect(s.locator('.w-seite')).toHaveText('Rechts');
  await lauf(s,5);await expect(s.locator('.w-seite')).toHaveText('Links');await expect(s.locator('.figur > g')).toHaveCount(1);
  await lauf(s,5);await expect(s.locator('.w-art')).toHaveText('PAUSE');await expect(s.locator('.w-name')).toHaveText('Liegestütz auf der Kettlebell');
  await lauf(s,75);await expect(s.locator('.a-zeit')).toHaveText('1:35');
  await s.click('text=Nochmal');expect(await zeit(s)).toBe('10');
  expect(fehler).toEqual([]);
});

test('Tastatur, automatisches Anhalten beim App-Wechsel, Beenden mit Rückfrage',async({page:s})=>{
  await oeffne(s);await s.click('.start');await lauf(s,2);
  await s.keyboard.press('Space');await s.clock.runFor(50);const z=await zeit(s);await lauf(s,5);expect(await zeit(s)).toBe(z);
  await expect(s.locator('.w-haupt')).toHaveText('Weiter');
  await s.locator('.w-haupt').focus();await s.keyboard.press('Space');await s.clock.runFor(50);await expect(s.locator('.w-haupt')).toHaveText('Pause');
  const sicht=(v:string)=>s.evaluate(x=>{Object.defineProperty(document,'visibilityState',{value:x,configurable:true});document.dispatchEvent(new Event('visibilitychange'));},v);
  await sicht('hidden');await expect(s.locator('.w-haupt')).toHaveText('Weiter');
  await sicht('visible');await lauf(s,3);await expect(s.locator('.w-haupt')).toHaveText('Weiter');expect(await zeit(s)).toBe(z);
  await s.keyboard.press('Space');await s.click('.w-ende');await lauf(s,3);expect(await zeit(s)).toBe(z);
  await s.click('text=Weitertrainieren');await expect(s.locator('.w-haupt')).toHaveText('Pause');
  await s.click('.w-ende');await s.locator('.frage .zweit').click();await expect(s.locator('.einst')).toBeVisible();
});

test('Töne, Ansage und Wake Lock im Browser: jeder Aufruf genau einmal',async({page:s})=>{
  await s.addInitScript(()=>{
    const w=window as unknown as {log:string[]};w.log=[];
    const o=OscillatorNode.prototype.start;OscillatorNode.prototype.start=function(...a){w.log.push(`${this.type} ${Math.round(this.frequency.value)}`);return o.apply(this,a);};
    const sp=speechSynthesis;sp.speak=u=>{if(u.text.trim())w.log.push(u.text);};
    Object.defineProperty(navigator,'audioSession',{value:{type:'auto'}});
    Object.defineProperty(navigator,'wakeLock',{value:{request:async()=>{w.log.push('wach');return {released:false,release:async()=>{w.log.push('frei');}};}}});
  });
  await oeffne(s);await s.click('.start');await lauf(s,21);
  const log=await s.evaluate(()=>(window as unknown as {log:string[]}).log);
  expect(log.filter(x=>x==='wach')).toHaveLength(1);
  expect(log.filter(x=>x.startsWith('Nächste'))).toEqual(['Nächste Übung: Ausfallschritt rückwärts, Kettlebell am Arm','Nächste Übung: Liegestütz auf der Kettlebell']);
  // Vorlauf 3 Pieptöne, Start 2, Wechsel 2, Übung 3 Pieptöne, Ende 2 Stimmen
  expect(log.filter(x=>/^(triangle|square|sawtooth)/.test(x))).toHaveLength(12);
  expect(await s.evaluate(()=>(navigator as unknown as {audioSession:{type:string}}).audioSession.type)).toBe('ambient');
  await s.click('.w-ende');await s.locator('.frage .zweit').click();
  await expect.poll(()=>s.evaluate(()=>(window as unknown as {log:string[]}).log.at(-1))).toBe('frei');
});

test('Alle Übungen: 67 Karten, Suche, Schalter wirkt auf den Plan',async({page:s})=>{
  await s.setViewportSize({width:375,height:667});
  const fehler=await oeffne(s);await s.click('text=Alle Übungen');await s.clock.runFor(200);
  expect(await s.locator('.raster article').count()).toBeGreaterThanOrEqual(67);
  // Nur sichtbare Figuren werden berechnet
  expect(await s.locator('.raster .figur:not(:empty)').count()).toBeLessThan(20);
  await s.fill('input[type=search]','gehender rack');await expect(s.locator('.raster article:visible')).toHaveCount(1);
  await s.fill('input[type=search]','suitcase carry');await s.fill('input[type=search]','');
  await s.locator('label[for=g-march]').click();await expect(s.locator('[data-id=march] .schalter span')).toHaveText('Nicht dabei');
  await s.click('.kopf .zweit');await expect(s.locator('.plan li')).toHaveCount(3);await expect(s.locator('.plan [data-id=march]')).toHaveCount(0);
  expect(await s.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
  expect(fehler).toEqual([]);
});

test('Zu wenig Auswahl: verständliche Meldung, Start gesperrt',async({page:s})=>{
  await s.goto('/');await s.click('text=Alle Übungen');
  await s.evaluate(()=>document.querySelectorAll<HTMLInputElement>('.raster input').forEach((i,n)=>{if(![0,3,14,25].includes(n))i.click();}));
  await s.click('.kopf .zweit');
  await expect(s.locator('.mangel')).toContainText('nur für 4 Übungen');await expect(s.locator('.start')).toBeDisabled();
  await s.click('text=Auf 4 Übungen verringern');await expect(s.locator('.start')).toBeEnabled();
});
