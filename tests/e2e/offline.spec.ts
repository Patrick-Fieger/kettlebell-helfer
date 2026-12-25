import {cpSync,mkdtempSync,readFileSync,rmSync,writeFileSync} from 'node:fs';
import {createServer,type Server} from 'node:http';
import {tmpdir} from 'node:os';
import {extname,join} from 'node:path';
import type {AddressInfo} from 'node:net';
import {expect,test} from '@playwright/test';

/* Eigener Server im Unterordner /kettlebell-helfer/, so wie später bei GitHub Pages */
const TYP:Record<string,string>={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.svg':'image/svg+xml','.webmanifest':'application/manifest+json'};
let ordner='',server:Server,url='';
test.beforeEach(async()=>{
  ordner=mkdtempSync(join(tmpdir(),'kb-'));cpSync('dist',ordner,{recursive:true});
  server=createServer((q,a)=>{
    const p=new URL(q.url!,'http://x').pathname;
    try{
      if(!p.startsWith('/kettlebell-helfer/'))throw 0;
      const f=p.slice(19)||'index.html';
      const d=readFileSync(join(ordner,f));a.writeHead(200,{'content-type':TYP[extname(f)]??'text/plain'}).end(d);
    }catch{a.writeHead(404).end();}
  });
  await new Promise<void>(r=>server.listen(0,'localhost',r));
  url=`http://localhost:${(server.address() as AddressInfo).port}/kettlebell-helfer/`;
});
test.afterEach(()=>{server.closeAllConnections();server.close();rmSync(ordner,{recursive:true,force:true});});

test('Installierbar und offline nutzbar',async({page:s,context})=>{
  const fehlt:string[]=[];s.on('response',r=>{if(r.status()>=400)fehlt.push(r.url());});
  await s.goto(url);
  const m=await s.evaluate(async()=>{
    const l=document.querySelector<HTMLLinkElement>('link[rel=manifest]')!,j=await(await fetch(l.href)).json();
    const icons=await Promise.all([...j.icons.map((i:{src:string})=>i.src),'apple-touch-icon.png'].map(async(p:string)=>(await fetch(new URL(p,l.href))).status));
    return {display:j.display,start:new URL(j.start_url,l.href).href,icons};
  });
  expect(m).toEqual({display:'standalone',start:url,icons:[200,200,200,200]});
  await s.evaluate(()=>navigator.serviceWorker.ready);
  await expect(s.locator('.update')).toBeHidden();
  server.closeAllConnections();server.close();await context.setOffline(true);
  await s.reload();await s.click('.start');await expect(s.locator('.w-zeit')).toBeVisible();
  expect(fehlt).toEqual([]);
});

test('Ein Update lädt nie ein laufendes Workout neu, auch nicht im zweiten Fenster',async({page:s,context})=>{
  await s.goto(url);await s.evaluate(()=>navigator.serviceWorker.ready);await s.reload();
  const zwei=await context.newPage();await zwei.goto(url);
  for(const p of [s,zwei])await p.evaluate(()=>{(window as unknown as {alt:boolean}).alt=true;});
  await s.bringToFront();await s.click('.start');
  // Neue Version auf dem Server
  writeFileSync(join(ordner,'sw.js'),readFileSync(join(ordner,'sw.js'),'utf8')+'\n// neu');
  await s.evaluate(async()=>{await(await navigator.serviceWorker.ready).update();});
  await expect.poll(()=>s.evaluate(async()=>!!(await navigator.serviceWorker.ready).waiting)).toBe(true);
  await expect(s.locator('.workout')).toBeVisible();
  // Das zweite Fenster übernimmt die neue Version, das Workout im ersten läuft weiter
  await expect(zwei.locator('.update')).toBeVisible();
  await Promise.all([zwei.waitForEvent('load'),zwei.click('text=Jetzt laden')]);
  expect(await zwei.evaluate(()=>(window as unknown as {alt?:boolean}).alt)).toBeUndefined();
  await s.waitForTimeout(500);
  expect(await s.evaluate(()=>(window as unknown as {alt?:boolean}).alt)).toBe(true);
  await expect(s.locator('.workout')).toBeVisible();
});
