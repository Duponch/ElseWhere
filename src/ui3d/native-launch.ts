import type {NativePage,NativeRow} from './native-contract';
import type {LaunchProgressView} from '../ui/launch-progress';
import {nativeTipRow} from './native-tips';

const elapsed=(seconds:number):string=>seconds<60?`${seconds} s`:`${Math.floor(seconds/60)} min ${String(seconds%60).padStart(2,'0')} s`;

/** Loading screen while a colony opens, drawn straight on the title
 * illustration (layout `launch`): the game's title, one large bar and one
 * line naming the real step reported by the launcher. Presentation only; the
 * stop action is offered only when a request stopped reporting progress. A
 * gameplay tip, when given, sits low on the screen like on the reference
 * loading screens. No window is drawn unless a stall needs its message. */
export function buildNativeLaunchPage(view:LaunchProgressView,waiting?:{message:string;onStop:()=>void},tip?:string):NativePage {
  const percent=Math.floor(view.fraction*100);
  const rows:NativeRow[]=[
    {id:'launch-progress',label:'Progression',meter:{value:view.fraction,max:1,label:`${percent} %`,color:'#63885d',secondary:{value:view.stageFraction,max:1,color:'#987743'}}},
    {id:'launch-stage',label:view.stage,...view.detail?{value:view.detail}:{},emphasis:'heading'},
    {id:'launch-elapsed',label:'Temps écoulé',value:elapsed(view.elapsedSeconds),dense:true},
  ];
  if(tip)rows.push(nativeTipRow(tip));
  if(waiting)rows.push({id:'launch-waiting',label:waiting.message,emphasis:'heading'});
  return {id:'native-launch',title:view.title,layout:'launch',modal:true,closable:false,rows,
    ...waiting?{actions:[{id:'launch-stop',label:'Arrêter la simulation',onActivate:waiting.onStop}]}:{}};
}
