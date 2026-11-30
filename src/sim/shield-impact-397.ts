import type {Cell,Pawn,World} from './types.ts';

export interface ShieldImpact397 extends Cell {
  pawnId:number;
  core:number;
  kind:'absorb'|'break';
  dx:number;
  dz:number;
}

export function reportShieldImpact397(world:World,pawn:Pawn,core:number,kind:ShieldImpact397['kind'],from?:Cell):void {
  const x=pawn.x,z=pawn.z;
  const dx=kind==='absorb'&&from?from.x-x-.5:0,dz=kind==='absorb'&&from?from.z-z-.5:0;
  const length=Math.hypot(dx,dz)||1;
  world.events.push({tick:world.tick,type:'job',message:kind==='absorb'?'Le bouclier absorbe un impact.':'Le bouclier cède.',
    shieldImpact397:{pawnId:pawn.id,core,kind,x,z,dx:dx/length,dz:dz/length}});
  if(world.events.length>80)world.events.shift();
}

export function validShieldImpact397(value:unknown,version:number,tick:number,width:number,height:number,nextId:number):boolean {
  if(version<397||!value||typeof value!=='object'||Object.getPrototypeOf(value)!==Object.prototype||Object.keys(value).length!==7)return false;
  const hit=value as ShieldImpact397;
  const int=(n:number,min:number,max:number)=>Number.isSafeInteger(n)&&n>=min&&n<=max;
  return (hit.kind==='absorb'||hit.kind==='break')&&int(hit.pawnId,1,nextId-1)&&int(hit.core,tick*10,tick*10+9)
    &&int(hit.x,0,width-1)&&int(hit.z,0,height-1)&&Number.isFinite(hit.dx)&&Number.isFinite(hit.dz)&&Math.hypot(hit.dx,hit.dz)<=1+1e-12;
}
