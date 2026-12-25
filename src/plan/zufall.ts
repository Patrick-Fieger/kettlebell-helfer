export type Zufall=()=>number;

/** Kleiner Zufallsgenerator mit Startwert (mulberry32): gleicher Seed, gleicher Plan. */
export function zufallMitSeed(seed:number):Zufall{
  let a=seed>>>0;
  return ()=>{a=(a+0x6D2B79F5)>>>0;let t=a;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return ((t^(t>>>14))>>>0)/4294967296;};
}
export const zufallsSeed=()=>(Math.random()*2**32)>>>0;

export const waehle=<T>(liste:readonly T[],z:Zufall):T=>liste[Math.floor(z()*liste.length)]!;
export function mische<T>(liste:readonly T[],z:Zufall):T[]{
  const a=[...liste];
  for(let i=a.length-1;i>0;i--){const j=Math.floor(z()*(i+1));[a[i],a[j]]=[a[j]!,a[i]!];}
  return a;
}
