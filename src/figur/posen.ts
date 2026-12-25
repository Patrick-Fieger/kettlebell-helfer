import {C,RAD,S,smooth} from './engine';
import type {Griff,Keyframe,TeilPose} from './typen';

/* ===== 3. Bausteine für Posen ===== */
export const two=(A:TeilPose,B:TeilPose,o:{a?:number;b?:number;c?:number}={}):Keyframe[]=>[{t:0,...A},{t:o.a||.06,...A},{t:o.b||.46,...B},{t:o.c||.54,...B}];
// Fuß auf dem Ballen: Ballen bleibt am Boden, Ferse hebt sich
export const ball=(s:'R'|'L',bx:number,p:number,z:number):TeilPose=>({[s+'x']:bx-12*C(p*RAD)+5.5*S(p*RAD),[s+'y']:2.5+12*S(p*RAD)+5.5*C(p*RAD),[s+'p']:p,[s+'z']:z});
export const WIDE={Rz:18,Lz:-18,Rt:18,Lt:18}, UP={x:0,y:92.2,tr:1}, SQ={x:-24,y:44,tr:24,hd:-14};
export const HINGE={x:-26,y:76,tr:58,hd:-22};
export const FLOOR={x:-25,y:52,tr:60,hd:-22};                       // Griff vom Boden
export const RACK={ra:102,rr:15,rz:-5,re:14,ka:15,kl:52}, OVER={ra:180,rr:54.4,rz:0,re:20,ka:-32,kl:26}, SUIT={ra:2,rr:54,ka:0,kl:0};
export const gob=(tr=0)=>({ra:72-tr*.75,rr:21,ka:-tr*.4});
export const FREE={la:62,lr:47,le:10};                              // freier Arm hält die Balance
export const LIE={x:0,y:11,tr:-90}, KNEES={Rx:44,Lx:44};
export const lift=(B:TeilPose,arm:TeilPose):TeilPose=>({...B,...arm});
// Unterarm dreht um einen festen Ellenbogen (Curl, Trizeps)
export const fold=(up:number,phi:number)=>{const dx=29*S(up*RAD)+26*S(phi*RAD),dy=29*C(up*RAD)+26*C(phi*RAD);let a=Math.atan2(dx,dy)/RAD;if(up>90&&a<0)a+=360;return {ra:a,rr:Math.min(54.6,Math.hypot(dx,dy))};};
export const plank=(cy:number,z=14)=>{const g=Math.sqrt(84.85**2-(z-9)**2),a=Math.asin((cy-15)/(g+49));return {x:-128+g*C(a),y:15+g*S(a),tr:90-a/RAD,hd:-18,Rx:-128,Ry:15,Rp:78,Lx:-128,Ly:15,Lp:78,Rz:z,Lz:-z,Rt:0,Lt:0};};
// Gehen auf der Stelle mit laufendem Boden
export interface Gang{step:number;front:number;duty:number;rise:number;lo:number;hi:number;heel:number;lift:number;off?:number;tr?:number}
export function walk(t:number,o:Gang):TeilPose{
  const {step,front,duty,rise,lo,hi,off=0,heel}=o,D=2*step,p:TeilPose={x:0,tr:o.tr||2};
  for(const [s,ph0,z] of [['R',0,9],['L',.5,-9]] as ['R'|'L',number,number][]){
    const ph=(t+ph0)%1;let bx,pi,up=0;
    if(ph<duty){bx=front-D*ph;pi=rise*smooth((ph-heel)/(duty-heel));}
    else{const u=(ph-duty)/(1-duty);bx=front-D*duty+D*duty*smooth(u);pi=rise*(1-smooth(u*1.1));up=S(Math.PI*u)*o.lift;}
    Object.assign(p,ball(s,bx+12,pi,z));p[`${s}y`]=p[`${s}y`]!+up;
  }
  p.y=(lo+hi)/2-(hi-lo)/2*C(4*Math.PI*(t-off));return p;
}
export const GO={step:34,front:20,duty:.6,rise:34,lo:89.4,hi:91.4,off:.05,heel:.32,lift:6};
export const LUNGEGO={step:60,front:29,duty:.56,rise:60,lo:50,hi:89.5,off:.04,heel:.22,lift:9,tr:4};
// Beinarbeit der Ausfallschritte, kombinierbar mit jedem Griff
export const BACK:Keyframe[]=[
  {t:0,...UP},{t:.05,...UP},
  {t:.22,x:-9,y:84,tr:4,...ball('L',-27,30,-10),Ly:22},
  {t:.37,x:-20,y:71,tr:6,...ball('L',-60,48,-10)},
  {t:.52,x:-26,y:51,tr:7,...ball('L',-60,62,-10)},{t:.58,x:-26,y:51,tr:7,...ball('L',-60,62,-10)},
  {t:.74,x:-18,y:73,tr:6,...ball('L',-60,48,-10)},
  {t:.88,x:-6,y:86,tr:3,...ball('L',-20,26,-10),Ly:21}];
export const FWD:Keyframe[]=[
  {t:0,...UP},{t:.05,...UP},
  {t:.2,x:9,y:88,tr:3,Rx:34,Ry:20,Rp:-6},
  {t:.35,x:26,y:74,tr:5,Rx:60,Lx:3,...ball('L',12,34,-10)},
  {t:.5,x:33,y:51,tr:6,Rx:60,...ball('L',12,62,-10)},{t:.56,x:33,y:51,tr:6,Rx:60,...ball('L',12,62,-10)},
  {t:.7,x:22,y:76,tr:3,Rx:60,...ball('L',12,34,-10)},
  {t:.85,x:6,y:89,tr:1,Rx:30,Ry:19,Rp:-4}];
export interface Haltung{name:string;base:TeilPose;grip?:Griff;bar?:'x'}
export const HOLD:Record<'suit'|'goblet'|'rack'|'over',Haltung>={suit:{name:'Kettlebell am Arm',base:{...SUIT},bar:'x'},goblet:{name:'Goblet',base:gob(5),grip:'both'},rack:{name:'Rack',base:RACK},over:{name:'Überkopf',base:OVER}};
export const SWB={...HINGE,ra:-42,rr:50,ka:-74}, SWT={x:1,y:92.2,tr:-3};
export const swing=(top:TeilPose):Keyframe[]=>[{t:0,...SWB},{t:.2,x:-10,y:87,tr:24,hd:-8,ra:20,rr:51,ka:22},{t:.45,...SWT,...top},{t:.52,...SWT,...top},{t:.78,x:-8,y:87.5,tr:20,hd:-7,ra:18,rr:51,ka:16}];
export const ONEB={...HINGE,ra:-40,rr:50,rz:-13,ka:-72,la:-48,lr:48};
export const DIP={x:-3,y:84.5,tr:2};
export const ROWH={x:-22,y:80,tr:58,hd:-20};
