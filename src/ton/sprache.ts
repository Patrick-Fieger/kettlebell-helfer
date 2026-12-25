/** Sprachansage. Fehlt die Funktion im Browser, passiert einfach nichts. */
export class Sprache{
  private wartet:ReturnType<typeof setTimeout>|undefined;
  private get api():SpeechSynthesis|null{
    return typeof speechSynthesis!=='undefined'&&typeof SpeechSynthesisUtterance!=='undefined'?speechSynthesis:null;
  }
  /** Aus einem Tippen heraus aufrufen, sonst bleibt iOS bei der ersten Ansage stumm. */
  entsperren(){
    try{const u=new SpeechSynthesisUtterance(' ');u.volume=0;u.lang='de-DE';this.api?.speak(u);}catch{/* ohne Ansage weiter */}
  }
  sprich(text:string,nachMs=0){
    this.abbrechen();
    if(!this.api)return;
    const los=()=>{
      try{
        const u=new SpeechSynthesisUtterance(text);u.lang='de-DE';
        const st=this.api?.getVoices().find(v=>v.lang.replace('_','-')==='de-DE');if(st)u.voice=st;
        this.api?.speak(u);
      }catch{/* ohne Ansage weiter */}
    };
    // Ohne Wartezeit direkt sprechen: nur so zählt es auf dem iPhone noch zum Tippen
    if(nachMs)this.wartet=setTimeout(los,nachMs);else los();
  }
  abbrechen(){
    clearTimeout(this.wartet);
    try{this.api?.cancel();}catch{/* egal */}
  }
}
