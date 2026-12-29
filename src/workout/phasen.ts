/* Phasenfolge eines Workouts. Reine Daten, ohne DOM und ohne Uhr. */
export type Art='vorlauf'|'uebung'|'pause'|'rundenpause';
export interface Phase{
  art:Art;
  /** Sekunden, einschließlich Seitenwechsel */
  dauer:number;
  /** Sekunden zum Umgreifen in der Mitte einer einseitigen Übung, sonst 0. Die Übungszeit steht so lange still. */
  wechsel:number;
  /** Runde und Übung (ab 0). In Vorlauf und Pausen ist das die nächste Übung. */
  runde:number;uebung:number;
  einseitig:boolean;
}
export interface Zeiten{runden:number;dauer:number;pause:number;rundenpause:number}
export const VORLAUF=10;
export const WECHSEL=2;

/** Gesamtdauer in Sekunden: Formel aus dem Auftrag plus Seitenwechsel */
export function gesamtdauer(z:Zeiten,uebungen:number,einseitige=0):number{
  return VORLAUF+z.runden*(uebungen*z.dauer+(uebungen-1)*z.pause)+(z.runden-1)*z.rundenpause+z.runden*einseitige*WECHSEL;
}

export function bauePhasen(z:Zeiten,einseitig:readonly boolean[]):Phase[]{
  const p:Phase[]=[];
  for(let runde=0;runde<z.runden;runde++)einseitig.forEach((e,uebung)=>{
    const davor=uebung?{art:'pause' as const,dauer:z.pause}:runde?{art:'rundenpause' as const,dauer:z.rundenpause}:{art:'vorlauf' as const,dauer:VORLAUF};
    const wechsel=e?WECHSEL:0;
    p.push({...davor,wechsel:0,runde,uebung,einseitig:e},{art:'uebung',dauer:z.dauer+wechsel,wechsel,runde,uebung,einseitig:e});
  });
  return p;
}
