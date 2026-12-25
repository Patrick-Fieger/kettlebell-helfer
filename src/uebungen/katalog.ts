import type {Bereich,Slot,Uebung} from '../figur/typen';
import {EX} from './daten';

export const SLOTS:Record<Slot,string>={huefte:'Hüfte und Schwung',knie:'Beine',druecken:'Drücken',ziehen:'Ziehen',arme:'Arme und Schultern',core:'Rumpf und Tragen'};
export const BEREICHE:Record<Bereich,string>={U:'Upper',L:'Lower',F:'Full Body'};

const nachId=new Map(EX.map(e=>[e.id,e]));
export const uebung=(id:string):Uebung|undefined=>nachId.get(id);
export const einseitig=(e:Uebung)=>e.flags.includes('E');

const HINWEISE:[string,string][]=[['E','einseitig'],['T','Technik'],['B','Stuhl oder Bank'],['P','Platz nötig']];
export const kennzeichen=(e:Uebung)=>HINWEISE.filter(([k])=>e.flags.includes(k)).map(([,t])=>t);
