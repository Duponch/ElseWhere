import type {JournalPictogram} from './journal-events';
import type {LogIcon653} from '../sim/pawn-log-653';
import {drawPicto} from './picto-artwork';

/** The journal's own pictograms and the marks of the combat log (Core
 * Things/Mote/BattleSymbols: blood, a fall, a death, and the same ringed when
 * the person of the tab is the one who did it). */
export type LogPictogram=JournalPictogram|LogIcon653;
const COMBAT_MARKS:ReadonlySet<string>=new Set<LogIcon653>(['blood','blood-target','downed','downed-target','skull','skull-target']);
function drawCombatMark(ctx:CanvasRenderingContext2D,icon:LogIcon653,cx:number,cy:number,r:number,ink:string):void {
  const target=icon.endsWith('-target'),mark=target?icon.slice(0,-7):icon,red='#a8372f',size=target?r*.62:r*.95;
  ctx.save();ctx.translate(cx,cy);ctx.lineJoin='round';ctx.lineCap='round';
  if(target){
    ctx.strokeStyle=ink;ctx.lineWidth=r*.11;ctx.beginPath();ctx.arc(0,0,r*.86,0,Math.PI*2);
    for(const [x,y] of [[1,0],[-1,0],[0,1],[0,-1]] as const){ctx.moveTo(x*r*.7,y*r*.7);ctx.lineTo(x*r*1.04,y*r*1.04);}
    ctx.stroke();
  }
  ctx.scale(size,size);ctx.lineWidth=.16;ctx.beginPath();
  if(mark==='blood'){
    ctx.fillStyle=red;ctx.moveTo(0,-.88);ctx.bezierCurveTo(.2,-.42,.62,-.02,.62,.36);ctx.bezierCurveTo(.62,.72,.34,.92,0,.92);ctx.bezierCurveTo(-.34,.92,-.62,.72,-.62,.36);ctx.bezierCurveTo(-.62,-.02,-.2,-.42,0,-.88);ctx.fill();
  }else if(mark==='downed'){
    ctx.strokeStyle=red;ctx.moveTo(-.62,-.62);ctx.lineTo(0,0);ctx.lineTo(.62,-.62);ctx.moveTo(0,-.78);ctx.lineTo(0,.1);ctx.moveTo(-.72,.6);ctx.lineTo(.72,.6);ctx.stroke();
  }else{
    ctx.strokeStyle=ctx.fillStyle=ink;ctx.arc(0,-.16,.62,Math.PI*.82,Math.PI*2.18);ctx.lineTo(.34,.62);ctx.lineTo(-.34,.62);ctx.closePath();ctx.stroke();
    ctx.beginPath();ctx.arc(-.24,-.12,.15,0,Math.PI*2);ctx.arc(.24,-.12,.15,0,Math.PI*2);ctx.fill();
    ctx.beginPath();ctx.moveTo(-.1,.62);ctx.lineTo(-.1,.4);ctx.moveTo(.1,.62);ctx.lineTo(.1,.4);ctx.stroke();
  }
  ctx.restore();
}

/** One recipe reused in the world atlas and both journal surfaces. */
export function drawJournalPictogram(ctx:CanvasRenderingContext2D,icon:LogPictogram,cx:number,cy:number,r:number,ink='#44392f'):void {
  if(COMBAT_MARKS.has(icon)){drawCombatMark(ctx,icon as LogIcon653,cx,cy,r,ink);return;}
  const existing=icon==='shot'?'target':icon==='combat'?'longsword':icon==='health'?'medicine':icon==='work'?'travail':icon==='command'?'information':undefined;
  if(existing&&drawPicto(ctx,existing,cx,cy,r,ink))return;
  ctx.save();ctx.translate(cx,cy);ctx.scale(r,r);ctx.strokeStyle=ink;ctx.fillStyle=ink;ctx.lineWidth=.14;ctx.lineJoin='round';ctx.lineCap='round';ctx.beginPath();
  if(icon==='romance'||icon==='breakup'){
    ctx.moveTo(0,.72);ctx.bezierCurveTo(-1,-.05,-.85,-.95,-.28,-.68);ctx.quadraticCurveTo(-.04,-.58,0,-.35);ctx.bezierCurveTo(.34,-1.05,1,-.65,.69,-.04);ctx.quadraticCurveTo(.45,.4,0,.72);
    if(icon==='breakup'){ctx.moveTo(.08,-.55);ctx.lineTo(-.13,-.17);ctx.lineTo(.15,.03);ctx.lineTo(-.08,.47);}
  }else if(icon==='mental'){
    for(let i=0;i<=40;i++){const angle=i*.32,rad=.04+i*.017,x=Math.cos(angle)*rad,y=Math.sin(angle)*rad;if(i===0)ctx.moveTo(x,y);else ctx.lineTo(x,y);}
    ctx.moveTo(-.62,.55);ctx.lineTo(-.7,.8);ctx.lineTo(-.38,.7);
  }else{
    ctx.moveTo(-.72,-.6);ctx.quadraticCurveTo(0,-.82,.7,-.57);ctx.lineTo(.74,.36);ctx.quadraticCurveTo(.2,.54,-.2,.44);ctx.lineTo(-.58,.8);ctx.lineTo(-.48,.41);ctx.lineTo(-.75,.35);ctx.closePath();
    if(icon==='insult'){ctx.moveTo(-.32,-.28);ctx.lineTo(-.06,.05);ctx.lineTo(.1,-.28);ctx.lineTo(.32,.04);ctx.moveTo(.34,.23);ctx.lineTo(.35,.24);}
    else if(icon==='kind'){ctx.moveTo(-.3,-.1);ctx.lineTo(.3,-.1);ctx.moveTo(0,-.4);ctx.lineTo(0,.2);}
    else{ctx.moveTo(-.4,-.12);ctx.lineTo(.35,-.12);ctx.moveTo(-.4,.13);ctx.lineTo(.12,.13);}
  }
  ctx.stroke();ctx.restore();
}
