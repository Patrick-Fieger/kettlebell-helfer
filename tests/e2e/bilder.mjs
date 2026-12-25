/* Sichtprüfung: legt Bildschirmfotos aller Screens unter bilder/ ab. Aufruf: node tests/e2e/bilder.mjs (Vorschau muss laufen) */
import {existsSync,mkdirSync} from 'node:fs';
import {chromium} from '@playwright/test';
mkdirSync('bilder',{recursive:true});
const fest='/opt/pw-browsers/chromium',b=await chromium.launch(existsSync(fest)?{executablePath:fest}:{});
const G={klein:[375,667],safari:[375,553],iphone:[390,844],quer:[844,390],mac:[1440,900]};
const einst={bereich:'F',runden:4,uebungen:5,dauer:10,pause:10,rundenpause:60,ansage:true,technik:false,bank:true,platz:true};
await Promise.all(Object.entries(G).map(async([n,[width,height]])=>{
  const s=await b.newPage({viewport:{width,height}});
  const ids=['lunge-back-suit','swing','march','floor-press','row'];
  await s.clock.install();
  await s.addInitScript(x=>localStorage.setItem('kettlebell-helfer',x),JSON.stringify({einst,ids,fixiert:['swing'],ausgeschlossen:['snatch']}));
  await s.goto('http://localhost:4173');await s.clock.runFor(700);
  const foto=(a,o={})=>s.screenshot({path:`bilder/${n}-${a}.png`,...o});
  if(n!=='safari'){await foto('1-start',{fullPage:n!=='mac'});}
  await s.click('.start');await s.clock.runFor(1500);await foto('2-vorlauf');
  const lauf=async sek=>{for(let i=0;i<sek;i++)await s.clock.runFor(1000);};
  await s.click('[aria-label=Vor]');await lauf(3);await foto('3-uebung');
  await lauf(2);await foto('4-wechsel');
  await lauf(3);await foto('5-countdown');
  await lauf(4);await s.click('.w-haupt');await s.clock.runFor(200);await foto('6-pause-angehalten');
  await s.click('.w-ende');await foto('7-frage');await s.click('.frage .zweit');
  if(n==='safari')return;
  await s.click('.kopf .zweit');await s.clock.runFor(500);await foto('8-galerie');
}));
await b.close();
