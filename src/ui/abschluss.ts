import {alsZeit} from '../einstellungen';
import {el} from './dom';

export function baueAbschluss(sekunden:number,runden:number,uebungen:number,a:{nochmal():void;mischen():void;einstellungen():void}):HTMLElement{
  return el('div',{class:'abschluss'},el('main',{},
    el('h1',{},'Geschafft'),
    el('p',{class:'a-zeit'},alsZeit(sekunden)),
    el('p',{},`Minuten trainiert. ${runden} ${runden===1?'Runde':'Runden'} mit je ${uebungen} Übungen.`),
    el('div',{class:'a-tasten'},
      el('button',{type:'button',class:'haupt',click:a.nochmal},'Nochmal'),
      el('button',{type:'button',class:'zweit',click:a.mischen},'Neu mischen'),
      el('button',{type:'button',class:'still',click:a.einstellungen},'Zu den Einstellungen'))));
}
