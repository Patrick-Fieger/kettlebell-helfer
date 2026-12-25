/** Hält den Bildschirm an. onFehler meldet höchstens einmal je Workout, dass es nicht klappt. */
export class Wachhalten{
  private sperre:WakeLockSentinel|null=null;
  private an=false;
  private gemeldet=false;
  constructor(private readonly onFehler:()=>void){
    document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')void this.hole();});
  }
  start(){this.an=true;this.gemeldet=false;void this.hole();}
  stopp(){
    this.an=false;
    const s=this.sperre;this.sperre=null;
    void s?.release().catch(()=>{});
  }
  /** Nach jeder Rückkehr nötig: Das System gibt die Sperre beim App-Wechsel selbst frei. */
  async hole(){
    if(!this.an||(this.sperre&&!this.sperre.released)||document.visibilityState!=='visible')return;
    try{
      if(!navigator.wakeLock)throw new Error('nicht vorhanden');
      const s=await navigator.wakeLock.request('screen');
      if(!this.an||(this.sperre&&!this.sperre.released)){void s.release().catch(()=>{});return;}
      this.sperre=s;
    }catch{
      if(this.an&&!this.gemeldet){this.gemeldet=true;this.onFehler();}
    }
  }
}
