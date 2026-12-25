export type V3=[number,number,number];

/** Kanäle einer Pose, erklärt in engine.ts über DEF. Alle Werte sind Zahlen (cm oder Grad). */
export type Kanal=
  |'x'|'y'|'z'|'yaw'|'tr'|'sl'|'tw'|'hd'
  |`${'R'|'L'}${'x'|'y'|'z'|'p'|'t'}`
  |`${'r'|'l'}${'a'|'r'|'z'|'e'|'w'|'X'|'Y'|'Z'}`
  |'ka'|'kl'|'sw'|'bX'|'bY'|'bZ';
export type Pose=Record<Kanal,number>;
export type TeilPose=Partial<Pose>;
/** t liegt zwischen 0 und 1 und bezeichnet die Stelle innerhalb einer Wiederholung. */
export type Keyframe=TeilPose&{t:number};

/** both: beide Hände am Griff, hip: Kugel liegt auf der Hüfte, free: Kugel steht frei, none: ohne Kettlebell. Ohne Angabe hält die rechte Hand. */
export type Griff='both'|'hip'|'free'|'none';
export type Slot='huefte'|'knie'|'druecken'|'ziehen'|'arme'|'core';
export type Bereich='U'|'L'|'F';

export interface Bewegung{
  grip?:Griff;
  /** x: Griffbügel zeigt in Blickrichtung (Neutralgriff) */
  bar?:'x';
  /** halber Abstand der Hände am Griff */
  gap?:number;
  support?:'knee';
  /** Kamera: Drehung und Neigung in Grad */
  cam?:[number,number];
  /** Stuhl oder Bank: x0, x1, Höhe, z0, z1 */
  bench?:[number,number,number,number,number];
  /** Bodengeschwindigkeit je Wiederholung beim Gehen */
  scroll?:number;
  base?:TeilPose;
  keys?:Keyframe[];
  fn?:(t:number)=>TeilPose;
}
export interface Uebung extends Bewegung{
  id:string;name:string;slot:Slot;
  /** Zeichenkette aus U, L und F */
  bereich:string;
  familie:string;muskel:string;
  /** Zeichenkette aus E, G, T, B und P */
  flags:string;
  hint:string;
  /** Sekunden je Wiederholung */
  dur:number;
}
/** Übung mit berechneter Bewegungskurve und Bildausschnitt */
export interface BereiteUebung extends Uebung{
  cam:[number,number];
  pose:(t:number)=>Pose;
  view:[number,number,number,number];
}

export interface Glied{mid:V3;end:V3;miss:number}
export interface Bein extends Glied{hip:V3;fw:V3;fu:V3}
export interface Arm extends Glied{sh:V3}
export interface Loesung{
  p:Pose;H:V3;Sh:V3;hipR:V3;hipL:V3;shR:V3;shL:V3;legR:Bein;legL:Bein;armR:Arm;armL:Arm;
  head:V3;hu:V3;hf:V3;u:V3;grip:V3|null;dir:V3;bar:V3;ball:V3|null;miss:number;
}
