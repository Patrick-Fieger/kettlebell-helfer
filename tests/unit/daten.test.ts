import {expect,it} from 'vitest';
import {MUSTER} from '../../src/plan/generator';
import {GRUPPEN,hauptmuskel} from '../../src/plan/muskeln';
import {EX} from '../../src/uebungen/daten';
import {SLOTS} from '../../src/uebungen/katalog';

it('id und Name sind eindeutig',()=>{
  expect(new Set(EX.map(e=>e.id)).size).toBe(EX.length);
  expect(new Set(EX.map(e=>e.name.toLowerCase())).size).toBe(EX.length);
});
it.each(EX.map(e=>[e.id,e] as const))('%s hat gültige Felder',(_,e)=>{
  expect(e.id).toMatch(/^[a-z0-9-]+$/);
  expect(Object.keys(SLOTS)).toContain(e.slot);
  expect(e.bereich).toMatch(/^(?!.*(.).*\1)[ULF]+$/);
  expect(e.flags).toMatch(/^(?!.*(.).*\1)[EGTBP]*$/);
  for(const text of [e.name,e.familie,e.muskel,e.hint])expect(text.trim()).toBeTruthy();
  expect(e.hint.length,'Hinweis muss auf dem Workout-Screen in zwei Zeilen passen').toBeLessThanOrEqual(40);
  expect(e.dur).toBeGreaterThanOrEqual(1);
  expect(!!e.bench,'bench und Kennzeichen B gehören zusammen').toBe(e.flags.includes('B'));
  expect(!!e.scroll,'scroll und Kennzeichen P gehören zusammen').toBe(e.flags.includes('P'));
  expect(Object.keys(GRUPPEN),'Hauptmuskel fehlt in muskeln.ts').toContain(hauptmuskel(e));
  // Der Generator zieht nur aus Slots, die im Muster eines Bereichs stehen
  for(const b of e.bereich as Iterable<'U'|'L'|'F'>)expect([...MUSTER[b],...(b==='F'?['arme']:[])]).toContain(e.slot);
  // Genau eine Bewegungsart; Keyframes beginnen bei 0 und steigen
  expect(!!e.keys!==!!e.fn).toBe(true);
  if(e.keys){
    const t=e.keys.map(k=>k.t);
    expect(t[0]).toBe(0);expect(t.at(-1)).toBeLessThan(1);
    expect(t.every((x,i)=>!i||x>t[i-1]!)).toBe(true);
  }
});
