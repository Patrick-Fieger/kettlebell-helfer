import {readFileSync} from 'node:fs';
import {expect,it} from 'vitest';

const css=readFileSync(new URL('../../src/ui/stil.css',import.meta.url),'utf8');
const farbe=(n:string)=>{const h=new RegExp(`--${n}:#([0-9a-f]{3,6})`).exec(css)![1]!;return h.length===3?[...h].map(c=>c+c).join(''):h;};
const hell=(n:string)=>{const [r,g,b]=[0,2,4].map(i=>parseInt(farbe(n).slice(i,i+2),16)/255).map(c=>c<=.03928?c/12.92:((c+.055)/1.055)**2.4);return .2126*r!+.7152*g!+.0722*b!;};
const kontrast=(a:string,b:string)=>{const [x,y]=[hell(a),hell(b)].sort((p,q)=>q-p);return (x!+.05)/(y!+.05);};

it.each(['uebung','uebung-pegel','pause','pause-pegel','karte'])('Figur und Text heben sich von "%s" ab',grund=>{
  for(const teil of ['bell','handle','skin','skin2','leg','leg2','torso','shoe','shoe2'])expect(kontrast(teil,grund),teil).toBeGreaterThan(2.95);
  for(const text of ['tinte','rot'])expect(kontrast(text,grund),text).toBeGreaterThan(4.5);
});
