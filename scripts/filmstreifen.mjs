/* Rendert 10 Einzelbilder einer Übung nebeneinander nach bilder/<id>.png und meldet Auffälligkeiten.
   Aufruf: node scripts/filmstreifen.mjs <id> [--links] [--cam=dreh,neigung] */
import {existsSync,mkdirSync,readFileSync} from 'node:fs';
import {chromium} from '@playwright/test';
import {createServer} from 'vite';

const [id,...opt]=process.argv.slice(2),links=opt.includes('--links'),cam=opt.find(o=>o.startsWith('--cam='))?.slice(6).split(',').map(Number);
const v=await createServer({configFile:false,server:{middlewareMode:true,hmr:false,ws:false},appType:'custom',logLevel:'error',optimizeDeps:{noDiscovery:true}});
try{
  const {EX}=await v.ssrLoadModule('/src/uebungen/daten.ts'),{prepare,render}=await v.ssrLoadModule('/src/figur/zeichnen.ts');
  const roh=EX.find(e=>e.id===id);
  if(!roh){console.error(`Keine Übung mit der id "${id}". Vorhanden: ${EX.map(e=>e.id).join(', ')}`);process.exitCode=1;}
  else{
    const e=prepare(cam?{...roh,cam}:roh),n=10,px=260;
    let miss=0,wann=0;for(let i=0;i<200;i++){const m=render(e,i/200).s.miss;if(m>miss){miss=m;wann=i/200;}}
    console.log(`${e.name}: größter miss ${miss.toFixed(3)} bei t=${wann}${miss<.1?' (in Ordnung)':' (ZU GROSS, Hand oder Fuß erreicht das Ziel nicht)'}`);
    const farben=/:root\{[\s\S]*?\n\}/.exec(readFileSync('src/ui/stil.css','utf8'))[0];
    const bilder=Array.from({length:n},(_,i)=>`<figure><svg viewBox="${e.view.join(' ')}">${render(e,i/n,links).svg}</svg><figcaption>t = ${(i/n).toFixed(1)}</figcaption></figure>`).join('');
    const fest='/opt/pw-browsers/chromium',b=await chromium.launch(existsSync(fest)?{executablePath:fest}:{});
    const s=await b.newPage({viewport:{width:px*5,height:100},deviceScaleFactor:2});
    await s.setContent(`<style>${farben}body{margin:0;background:#fff;font:15px system-ui;display:grid;grid-template-columns:repeat(5,${px}px)}figure{margin:0;padding:8px;text-align:center}svg{display:block;width:100%;aspect-ratio:1;background:#eef3f9;border-radius:10px}</style>${bilder}`);
    mkdirSync('bilder',{recursive:true});
    const ziel=`bilder/${id}${links?'-links':''}.png`;
    await s.screenshot({path:ziel,fullPage:true});await b.close();console.log(ziel);
  }
}finally{await v.close();}
