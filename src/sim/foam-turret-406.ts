import {createBulletFlight} from './bullet-flight.ts';
import {clearShotSegment,type ShotGrid} from './combat-space.ts';
import {addFilth} from './filth.ts';
import {extinguishFire} from './fire.ts';
import {firePosition} from './fire-rules.ts';
import {applyFirefoamActor290} from './firefoam-actor-290.ts';
import {FOAM_TURRET_COOLDOWN_406,FOAM_TURRET_FUEL_406,FOAM_TURRET_RANGE_406,FOAM_TURRET_SHOT_SPEED_406} from './foam-turret-content-406.ts';
import {healthRandom} from './health.ts';
import {captureWorldShotGrid} from './combat-world.ts';
import {isPowerActive} from './power-rules.ts';
import {effectiveCore297} from './core-phase-297.ts';
import type {Cell,Structure,World} from './types.ts';

export interface FoamTurret406 {
  cooldown:number;
  burst?:{cells:Cell[];next:number;dueCore:number};
}
export const newFoamTurret406=():FoamTurret406=>({cooldown:0});

function foamTarget(w:World,s:Structure,grid:ShotGrid):Cell|undefined {
  let best:Cell|undefined,bestDist=FOAM_TURRET_RANGE_406**2;
  for(const fire of w.fires?.items??[]){
    const c=firePosition(w,fire);if(!c)continue;
    const d=(s.x-c.x)**2+(s.z-c.z)**2;
    if(d>bestDist||d===bestDist&&best&&(c.z>best.z||c.z===best.z&&c.x>=best.x))continue;
    if(!clearShotSegment(grid,s,c))continue;
    best={x:c.x,z:c.z};bestDist=d;
  }
  return best;
}
function unavailable(s:Structure):string|undefined {
  if(!s.foamTurret406||!s.fuel)return 'Tourelle indisponible.';
  if(!isPowerActive(s)||s.emp)return 'La tourelle doit être alimentée et opérationnelle.';
  if(s.foamTurret406.cooldown||s.foamTurret406.burst)return 'La tourelle est en repressurisation.';
  if(s.fuel.ticks<FOAM_TURRET_FUEL_406.shot)return 'Il manque de la mousse.';
}
export function foamTurretActivationReason406(w:World,s:Structure):string|undefined {
  const reason=unavailable(s);if(reason)return reason;
  if(!w.fires?.items.length||!foamTarget(w,s,captureWorldShotGrid(w)))return 'Aucun feu visible à portée.';
}

/** The spray travels across irregular cells in tangent order. Keep the path
 * and its next due shot so a reload neither redraws nor repeats the spray. */
function sprayPath(w:World,s:Structure,target:Cell):Cell[] {
  const cells:Cell[]=[],random=()=>healthRandom(w);
  const dx=target.x-s.x,dz=target.z-s.z,distance=Math.hypot(dx,dz);
  const x=distance?dx/distance:0,z=distance?dz/distance:0,tx=z,tz=-x;
  for(let i=0;i<40;i++)for(let attempt=0;attempt<15;attempt++){
    const spread=(random()-.5)*11,depth=(random()-.5)*7;
    const cell={x:Math.floor(target.x+.5+spread*tx-depth*x),z:Math.floor(target.z+.5+spread*tz-depth*z)};
    if(!cells.some(c=>c.x===cell.x&&c.z===cell.z)||random()<.25){cells.push(cell);break;}
  }
  cells.push(target);
  const projection=(c:Cell)=>{
    const x=c.x-s.x,z=c.z-s.z;
    return (x*tx+z*tz)/(Math.hypot(x,z)||1);
  };
  return cells.sort((a,b)=>projection(b)-projection(a));
}
export function activateFoamTurret406(w:World,s:Structure):boolean {
  if(unavailable(s)||!w.fires?.items.length)return false;
  const target=foamTarget(w,s,captureWorldShotGrid(w));if(!target)return false;
  const state=s.foamTurret406!,fuel=s.fuel!;
  state.burst={cells:sprayPath(w,s,target),next:0,dueCore:effectiveCore297(w)+1};
  state.cooldown=FOAM_TURRET_COOLDOWN_406;
  fuel.ticks-=FOAM_TURRET_FUEL_406.shot;
  fuel.burned+=FOAM_TURRET_FUEL_406.shot;
  return true;
}

export function advanceFoamTurret406(w:World,s:Structure,core:number,grid:()=>ShotGrid):boolean {
  const state=s.foamTurret406;
  if(!state)return false;
  const charged=state.cooldown>0&&isPowerActive(s)&&!s.emp;
  if(charged)state.cooldown--;
  const burst=state.burst;
  if(!burst||core<burst.dueCore)return charged&&state.cooldown===0;
  const c=burst.cells[burst.next++]!;
  if(burst.next===burst.cells.length)delete state.burst;
  else burst.dueCore=core+2;
  if(!clearShotSegment(grid(),s,c)||!Number.isSafeInteger(w.nextId+2)||(w.projectiles?.length??0)>=w.width*w.height)return true;
  const flight=createBulletFlight({launcherKey:`structure:${s.id}`,intendedKey:null,usedKey:null,equipmentKey:null,
    flags:0,preventFriendlyFire:false,origin:{x:s.x+.5,z:s.z+.5},destination:{x:c.x+.5,z:c.z+.5},speedPerCoreTick:FOAM_TURRET_SHOT_SPEED_406});
  (w.projectiles??=[]).push({id:w.nextId++,quality:'normal',foam406:true,emittedAtCore:core,advancedAtCore:core,
    flight,relations:{friendlyPawnIds:[],friendlyFireFactor:1},arrival:null});
  return true;
}

/** Projectile_Liquid applies its damage and deposits foam across the impact
 * and the four cardinal neighbours. Reuse existing fire and clinical owners. */
export function impactFoamTurret406(w:World,point:Cell,grid:ShotGrid):void {
  const center={x:Math.floor(point.x),z:Math.floor(point.z)};
  const inside=(c:Cell)=>c.x>=0&&c.x<w.width&&c.z>=0&&c.z<w.height;
  const hit=(c:Cell)=>inside(c)&&Math.abs(c.x-center.x)+Math.abs(c.z-center.z)<=1;
  for(const fire of [...w.fires?.items??[]]){
    const c=firePosition(w,fire);
    if(c&&hit(c))extinguishFire(w,fire.id,9999);
  }
  for(const p of w.pawns)if(hit(p))applyFirefoamActor290(w,`pawn:${p.id}`);
  for(const a of w.wildlife?.animals??[])if(hit(a))applyFirefoamActor290(w,`animal:${a.id}`);
  for(const m of w.mechanoids??[])if(hit(m))applyFirefoamActor290(w,`mech:${m.id}`);
  for(const [dx,dz] of [[0,0],[0,-1],[1,0],[0,1],[-1,0]] as const){
    const cell={x:center.x+dx,z:center.z+dz};
    if(inside(cell)&&!grid.blocksSight(cell.x,cell.z))addFilth(w,cell,'firefoam');
  }
}

export function validFoamTurret406(w:World,s:Structure,version:number):boolean {
  if(s.kind!=='foam-turret')return !Object.hasOwn(s,'foamTurret406');
  const state=s.foamTurret406;
  if(version<406||!state||!s.fuel||Object.keys(state).some(k=>k!=='cooldown'&&k!=='burst')
    ||!Number.isSafeInteger(state.cooldown)||state.cooldown<0||state.cooldown>FOAM_TURRET_COOLDOWN_406)return false;
  const b=state.burst;if(!b)return !Object.hasOwn(state,'burst');
  const core=effectiveCore297(w);
  return Object.keys(b).length===3&&Array.isArray(b.cells)&&b.cells.length>=1&&b.cells.length<=41
    &&Number.isSafeInteger(b.next)&&b.next>=0&&b.next<b.cells.length&&Number.isSafeInteger(b.dueCore)
    &&b.dueCore>core&&b.dueCore<=core+2
    &&b.cells.every(c=>c&&Object.keys(c).length===2&&Number.isInteger(c.x)&&Number.isInteger(c.z)
      &&(c.x-s.x)**2+(c.z-s.z)**2<=28**2);
}
