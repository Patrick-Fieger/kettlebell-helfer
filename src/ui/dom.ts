/** Baut ein Element. Texte landen immer als Text im DOM, nie als HTML. */
type Kind=Node|string|null|false|undefined;
export function el<K extends keyof HTMLElementTagNameMap>(tag:K,attr:Record<string,string|boolean|((e:Event)=>void)>={},...kinder:Kind[]):HTMLElementTagNameMap[K]{
  const e=document.createElement(tag);
  for(const [k,v] of Object.entries(attr)){
    if(typeof v==='function')e.addEventListener(k,v as EventListener);
    else if(typeof v==='boolean')e.toggleAttribute(k,v);
    else e.setAttribute(k,v);
  }
  for(const c of kinder)if(c||c==='')e.append(c);
  return e;
}

const PFADE={
  play:'<path d="M7 4.5v15l12.5-7.5z" fill="currentColor"/>',
  pause:'<path d="M6 4.5h4.2v15H6zM13.8 4.5H18v15h-4.2z" fill="currentColor"/>',
  vor:'<path d="M5 5v14l10-7zM16.2 5H19v14h-2.8z" fill="currentColor"/>',
  zurueck:'<path d="M19 5v14L9 12zM5 5h2.8v14H5z" fill="currentColor"/>',
  griff:'<path d="M5 8h14M5 12h14M5 16h14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
  mischen:'<path d="M3 7h3.5c5 0 6 10 11 10H21M3 17h3.5c1.8 0 3-1.200 4-2.800M13.500 9.800c1-1.600 2.200-2.800 4-2.800H21M18 4l3 3-3 3M18 14l3 3-3 3" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
};
export function symbol(name:keyof typeof PFADE):SVGSVGElement{
  const s=document.createElementNS('http://www.w3.org/2000/svg','svg');
  s.setAttribute('viewBox','0 0 24 24');s.setAttribute('class','symbol');s.setAttribute('aria-hidden','true');s.innerHTML=PFADE[name];
  return s;
}
