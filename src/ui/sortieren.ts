/* Zeilen einer Liste mit Finger oder Maus verschieben. Die gezogene Zeile bleibt im DOM stehen, nur ihre
   Nachbarn springen um sie herum. So geht der Zeiger nicht verloren und die Animation läuft weiter. */
const RAND=90;            // so nah am Rand scrollt die Seite mit

export function zieheZeile(start:PointerEvent,griff:HTMLElement,liste:HTMLElement,fertig:()=>void){
  const zeile=griff.closest('li');
  if(!zeile||start.button!==0||liste.querySelector('.zieht'))return;
  start.preventDefault();griff.setPointerCapture(start.pointerId);
  let anker=start.clientY+scrollY,y=start.clientY,bewegt=false,bild=0;
  zeile.classList.add('zieht');

  const setze=()=>{
    zeile.style.transform='';
    for(;;){
      const mitte=zeile.offsetTop+zeile.offsetHeight/2+y+scrollY-anker,vor=zeile.previousElementSibling as HTMLElement|null,nach=zeile.nextElementSibling as HTMLElement|null,oben=zeile.offsetTop;
      if(vor&&mitte<vor.offsetTop+vor.offsetHeight/2)zeile.after(vor);
      else if(nach&&mitte>nach.offsetTop+nach.offsetHeight/2)zeile.before(nach);
      else break;
      anker+=zeile.offsetTop-oben;bewegt=true;
    }
    zeile.style.transform=`translateY(${y+scrollY-anker}px)`;
  };
  const scrolle=()=>{
    const unten=innerHeight-(document.querySelector<HTMLElement>('.fuss')?.offsetHeight??0);
    const v=y<RAND?y-RAND:y>unten-RAND?y-unten+RAND:0;
    if(v){scrollBy(0,Math.max(-14,Math.min(14,v/5)));setze();}
    bild=requestAnimationFrame(scrolle);
  };
  const zieht=(e:PointerEvent)=>{if(e.pointerId!==start.pointerId)return;y=e.clientY;setze();};
  const ende=(e:PointerEvent)=>{
    if(e.pointerId!==start.pointerId)return;
    cancelAnimationFrame(bild);
    griff.removeEventListener('pointermove',zieht);griff.removeEventListener('lostpointercapture',ende);
    zeile.classList.remove('zieht');zeile.style.transform='';
    if(bewegt)fertig();
  };
  griff.addEventListener('pointermove',zieht);
  // Kommt nach Loslassen genauso wie nach einem Abbruch durch das System
  griff.addEventListener('lostpointercapture',ende);
  bild=requestAnimationFrame(scrolle);
}
