import {defineConfig} from 'vite';
import {VitePWA} from 'vite-plugin-pwa';

export default defineConfig({
  // Relative Pfade: läuft unter jeder Adresse, auch in einem Unterordner wie bei GitHub Pages
  base:'./',
  build:{target:['es2023','safari16.4']},
  plugins:[VitePWA({
    // "prompt": Eine neue Version wartet, bis sie ausdrücklich übernommen wird (siehe plattform/aktualisierung.ts)
    registerType:'prompt',injectRegister:false,
    includeAssets:['apple-touch-icon.png','icon.svg'],
    workbox:{globPatterns:['**/*.{html,js,css,png,svg,webmanifest}'],cleanupOutdatedCaches:true},
    manifest:{
      name:'Kettlebell-Helfer',short_name:'Kettlebell',description:'Kettlebell-Intervall-Workouts mit animierten Übungen',
      lang:'de',id:'./',start_url:'./',scope:'./',display:'standalone',background_color:'#eef3f9',theme_color:'#eef3f9',
      icons:[
        {src:'icon-192.png',sizes:'192x192',type:'image/png'},
        {src:'icon-512.png',sizes:'512x512',type:'image/png'},
        {src:'icon-maskable-512.png',sizes:'512x512',type:'image/png',purpose:'maskable'},
      ],
    },
  })],
});
