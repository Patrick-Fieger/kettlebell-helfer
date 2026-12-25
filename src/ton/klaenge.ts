/* Alle Töne als Daten. Zeiten in Sekunden, Frequenzen in Hertz. */
export interface Note{ab:number;dauer:number;von:number;bis:number;form:OscillatorType;laut:number}
export type Klang='countdown'|'start'|'wechsel'|'ende'|'fertig';
const n=(ab:number,dauer:number,von:number,bis=von,form:OscillatorType='triangle',laut=.8):Note=>({ab,dauer,von,bis,form,laut});

export const KLAENGE:Record<Klang,Note[]>={
  // ein kurzer Piep
  countdown:[n(0,.1,880)],
  // hoch und kräftig, zweimal kurz
  start:[n(0,.14,1568,1568,'square',.5),n(.21,.2,1568,1568,'square',.5)],
  // schneller Doppelton, mittlere Höhe
  wechsel:[n(0,.09,523),n(.11,.16,698)],
  // tief und lang, absteigend
  ende:[n(0,1.1,294,98,'sawtooth',.5),n(0,1.1,294,98,'triangle',.7)],
  // drei aufsteigende Töne
  fertig:[n(0,.2,523),n(.22,.2,659),n(.44,.65,784)],
};
export const laenge=(k:Klang)=>Math.max(...KLAENGE[k].map(x=>x.ab+x.dauer));
