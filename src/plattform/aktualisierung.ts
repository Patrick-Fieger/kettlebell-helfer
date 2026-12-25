/* Offline-Betrieb und Updates. Eine neue Version lädt im Hintergrund und wartet. Übernommen wird sie nur,
   wenn jemand darauf tippt oder die App ganz geschlossen war. Von selbst lädt die Seite nie neu,
   auch nicht in einem zweiten Fenster, in dem gerade ein Workout läuft. */
export function richteOfflineEin(neueVersion:(uebernehmen:()=>void)=>void){
  if(!import.meta.env.PROD||!('serviceWorker' in navigator)||!location.protocol.startsWith('http'))return;
  const sw=navigator.serviceWorker;
  const melde=(wartend:ServiceWorker)=>neueVersion(()=>{
    // Ein anderes Fenster hat die neue Version schon übernommen: nur noch neu laden
    if(wartend.state!=='installed'){location.reload();return;}
    sw.addEventListener('controllerchange',()=>location.reload(),{once:true});
    wartend.postMessage({type:'SKIP_WAITING'});
  });
  const los=async()=>{
    try{
      const r=await sw.register('./sw.js',{scope:'./',updateViaCache:'none'});
      // Ohne aktiven Vorgänger ist es die Erstinstallation, kein Update
      if(r.waiting&&r.active)melde(r.waiting);
      r.addEventListener('updatefound',()=>{
        const neu=r.installing;
        neu?.addEventListener('statechange',()=>{if(neu.state==='installed'&&r.active)melde(neu);});
      });
      // Als App vom Home-Bildschirm bleibt die Seite oft tagelang offen: bei jeder Rückkehr nachsehen
      document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')void r.update().catch(()=>{});});
    }catch{/* ohne Offline-Betrieb weiter */}
  };
  if(document.readyState==='complete')void los();else addEventListener('load',()=>void los(),{once:true});
}
