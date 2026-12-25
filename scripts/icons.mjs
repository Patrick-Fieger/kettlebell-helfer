/* Zeichnet die App-Icons nach public/. Aufruf: node scripts/icons.mjs */
import {existsSync,mkdirSync,writeFileSync} from 'node:fs';
import {chromium} from '@playwright/test';
mkdirSync('public',{recursive:true});
/** k: Größe der Kettlebell im Bild; maskierbare Icons brauchen mehr Rand */
const svg=(k,rund=0)=>`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><rect width="512" height="512" rx="${rund}" fill="#ffcf2e"/>
<g transform="translate(256 262) scale(${k})"><path d="M-72-30-52-158Q-49-176-30-176H30Q49-176 52-158L72-30" fill="none" stroke="#0f1b2d" stroke-width="40" stroke-linejoin="round"/>
<circle cy="54" r="130" fill="#1553c7"/><path d="M-60 176H60" stroke="#1553c7" stroke-width="28" stroke-linecap="round"/><circle cx="-46" cy="6" r="20" fill="#fff" opacity=".85"/></g></svg>`;
const fest='/opt/pw-browsers/chromium',b=await chromium.launch(existsSync(fest)?{executablePath:fest}:{});
for(const [name,px,k] of [['apple-touch-icon',180,1.06],['icon-192',192,1.06],['icon-512',512,1.06],['icon-maskable-512',512,.86]]){
  const s=await b.newPage({viewport:{width:px,height:px}});
  await s.setContent(`<style>body{margin:0}svg{display:block}</style>${svg(k)}`);
  await s.screenshot({path:`public/${name}.png`});await s.close();
}
writeFileSync('public/icon.svg',svg(1.06,96));
await b.close();
