/* Phasenfolge eines Workouts. Reine Daten, ohne DOM und ohne Uhr. */
export type Art='vorlauf'|'uebung'|'pause'|'rundenpause';
export interface Phase{
  art:Art;
  /** Sekunden */
  dauer:number;
  /** Runde und Übung (ab 0). In Vorlauf und Pausen ist das die nächste Übung. */
  runde:number;uebung:number;
  einseitig:boolean;
}
export interface Zeiten{runden:number;dauer:number;pause:number;rundenpause:number}
export const VORLAUF=10;

/** Gesamtdauer in Sekunden nach der Formel aus dem Auftrag */
export function gesamtdauer(z:Zeiten,uebungen:number):number{
  return VORLAUF+z.runden*(uebungen*z.dauer+(uebungen-1)*z.pause)+(z.runden-1)*z.rundenpause;
}

export function bauePhasen(z:Zeiten,einseitig:readonly boolean[]):Phase[]{
  const p:Phase[]=[];
  for(let runde=0;runde<z.runden;runde++)einseitig.forEach((e,uebung)=>{
    const davor=uebung?{art:'pause' as const,dauer:z.pause}:runde?{art:'rundenpause' as const,dauer:z.rundenpause}:{art:'vorlauf' as const,dauer:VORLAUF};
    p.push({...davor,runde,uebung,einseitig:e},{art:'uebung',dauer:z.dauer,runde,uebung,einseitig:e});
  });
  return p;
}
