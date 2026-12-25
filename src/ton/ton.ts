import {KLAENGE,laenge,type Klang} from './klaenge';

type MitSitzung=Navigator&{audioSession?:{type:string}};

/** Spielt die Töne über die Web Audio API. Fehlt sie, bleibt alles still, ohne Fehler. */
export class Ton{
  private ctx:AudioContext|null=null;
  private aus:AudioNode|null=null;
  private belegtBis=0;
  private kaputt=false;

  /** Muss aus einem Tippen heraus aufgerufen werden: legt den AudioContext an oder setzt ihn fort. */
  entsperren(){
    try{
      // Musik anderer Apps läuft weiter. Folge: Im Stummmodus bleibt die App still.
      const s=(navigator as MitSitzung).audioSession;
      if(s&&s.type!=='ambient')s.type='ambient';
    }catch{/* ältere Systeme kennen das nicht */}
    try{
      if(this.kaputt){void this.ctx?.close().catch(()=>{});this.ctx=null;this.kaputt=false;}
      if(!this.ctx||this.ctx.state==='closed'){
        this.ctx=new AudioContext();
        const k=this.ctx.createDynamicsCompressor(),g=this.ctx.createGain();
        g.gain.value=.9;g.connect(k);k.connect(this.ctx.destination);this.aus=g;this.belegtBis=0;
      }
      const ctx=this.ctx;
      if(ctx.state!=='running'){
        void ctx.resume().catch(()=>{});
        // Nach manchen Anrufen lässt sich der Kontext nicht mehr wecken: beim nächsten Tippen neu anlegen
        setTimeout(()=>{if(ctx===this.ctx&&ctx.state!=='running')this.kaputt=true;},800);
      }
    }catch{this.ctx=null;}
  }

  /** Läuft der Ton gerade nicht, obwohl er schon einmal entsperrt war? */
  get unterbrochen(){return !!this.ctx&&this.ctx.state!=='running';}

  spiele(k:Klang,verzoegert=0){
    const ctx=this.ctx,aus=this.aus;
    if(!ctx||!aus)return;
    // Der Schlussklang wartet, bis der Ton "Übung zu Ende" verklungen ist
    const t0=Math.max(ctx.currentTime+.01+verzoegert,k==='fertig'?this.belegtBis+.1:0);
    if(k==='ende')this.belegtBis=t0+laenge(k);
    for(const n of KLAENGE[k]){
      const o=ctx.createOscillator(),g=ctx.createGain(),a=t0+n.ab,e=a+n.dauer;
      o.type=n.form;o.frequency.setValueAtTime(n.von,a);
      if(n.bis!==n.von)o.frequency.exponentialRampToValueAtTime(n.bis,e);
      g.gain.setValueAtTime(0,a);g.gain.linearRampToValueAtTime(n.laut,a+.008);
      g.gain.setValueAtTime(n.laut,Math.max(a+.01,e-Math.min(.35,n.dauer*.4)));g.gain.linearRampToValueAtTime(0,e);
      o.connect(g);g.connect(aus);o.start(a);o.stop(e+.02);
    }
  }
}
