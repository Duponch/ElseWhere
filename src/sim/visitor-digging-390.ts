import { animalById379 } from './animal-identity-directory-379.ts';
import { backgroundWorkRefusal, violentWorkRefusal } from './colonist-backgrounds.ts';
import { animalSpecies } from './animal-species.ts';
import { isPassageDoor } from './door-rules.ts';
import { naturalTerrainWalkable256 } from './natural-terrain-movement-256.ts';
import { START_STRUCTURE_PHYSICS_256 } from './player-start-physics-256.ts';
import { animalNavigation,moveAnimal,type AnimalNavigationReader } from './wildlife-navigation.ts';
import { footprintCells } from './definitions.ts';
import { strikeMineable } from './mining.ts';
import { CORE_MINING_YIELD_SCHEMA_532, PICK_DAMAGE, pickDuration, rockMaxHP } from './mining-rules.ts';
import { miningWorkSpeed } from './mining-skills.ts';
import { blockedCells, cellIndex, routeToCell } from './pathfinding.ts';
import { regionComponents, regionMapFor } from './regions.ts';
import { damageStructure, structureMaxHp } from './thing-damage.ts';
import { WeightedSearch } from './weighted-search.ts';
import type { NeedContext } from './needs.ts';
import type { Cell, Pawn, Structure, World } from './types.ts';
import type { WildAnimal } from './wildlife-state.ts';
import type { VisitorGroup } from './visitor-state.ts';

export interface VisitorDig390 { target:Cell; approach:Cell; hitAt?:number }

function edgeCells(w:World):Cell[] {
  const edges:Cell[]=[];
  for(let x=0;x<w.width;x++)edges.push({x,z:0},{x,z:w.height-1});
  for(let z=1;z<w.height-1;z++)edges.push({x:0,z},{x:w.width-1,z});
  return edges;
}

const active=(p:{state:string})=>p.state!=='dead'&&p.state!=='downed';

/** The lord tests the map's connected components once for the cohort. */
export function trappedVisitorExit390(w:World,humans:Pawn[],g:VisitorGroup):boolean {
  const carriers=(g.carrierIds390??[]).map(id=>animalById379(w,id)).filter((a):a is WildAnimal=>a!==undefined&&active(a));
  const people=humans.filter(active);
  if(!people.length&&!carriers.length)return false;
  const edges=edgeCells(w);
  const canExit=(grid:Uint8Array,actors:Cell[]):boolean=>{
    const regions=regionMapFor(w,grid),labels=regionComponents(regions,()=>true);
    const component=(c:Cell)=>labels[regions.regionOf[cellIndex(w,c.x,c.z)]!]??-1;
    const accessible=new Set(edges.map(component));
    accessible.delete(-1);
    return actors.every(actor=>accessible.has(component(actor)));
  };
  if(people.length&&!canExit(blockedCells(w),people))return true;
  return carriers.length>0&&!canExit(animalNavigation(w,false,false,undefined,false,undefined,undefined,undefined,undefined,true).blockedGrid(),carriers);
}

const same=(a:Cell,b:Cell)=>a.x===b.x&&a.z===b.z;

export function visitorBreachPlan390(w:World,p:Cell,blocked=blockedCells(w)):VisitorDig390|null {
  const costs=new Map<number,number>();
  const limits=edgeCells(w).filter(c=>!blocked[cellIndex(w,c.x,c.z)]);
  if(!limits.length)return null;
  for(let i=0;i<w.tiles.length;i++){
    const tile=w.tiles[i]!;
    if(tile.terrain==='rock')costs.set(i,70+Math.round((rockMaxHP(tile)-(tile.miningDamage??0))*.2));
  }
  for(const s of w.structures){
    if(!destroyableBlocker(s))continue;
    for(const c of footprintCells(s)){
      const i=cellIndex(w,c.x,c.z);
      if(blocked[i]&&naturalTerrainWalkable256(w.tiles[i]?.terrain))costs.set(i,70+Math.round((structureMaxHp(s)-(s.damage??0))*.2));
    }
  }
  const passable=blocked.slice();
  let maximum=0;
  for(const [i,cost] of costs){passable[i]=0;maximum=Math.max(maximum,cost);}
  const goalIds=new Set(limits.map(c=>cellIndex(w,c.x,c.z)));
  const field=new WeightedSearch(w.width,w.height,cellIndex(w,p.x,p.z),passable,{maximum,get:i=>costs.get(i),has:i=>costs.has(i)},
    undefined,undefined,new Set(costs.keys())).advance(goalIds);
  const goal=limits.reduce<Cell|undefined>((best,c)=>field.costs[cellIndex(w,c.x,c.z)]!<(best?field.costs[cellIndex(w,best.x,best.z)]!:Infinity)?c:best,undefined);
  const path=goal?routeToCell(w,goal,field):null;
  if(!path)return null;
  const first=path.findIndex(c=>costs.has(cellIndex(w,c.x,c.z)));
  return first<0?null:{target:path[first]!,approach:first>0?path[first-1]!:{x:p.x,z:p.z}};
}

function destroyableBlocker(s:Structure):boolean {
  const physics=START_STRUCTURE_PHYSICS_256[s.kind];
  return (physics.passability===2||physics.fence||isPassageDoor(s.kind))&&structureMaxHp(s)>0;
}
function blockingStructure(w:World,cell:Cell):Structure|undefined {
  return w.structures.find(s=>destroyableBlocker(s)&&footprintCells(s).some(c=>same(c,cell)));
}

/** A failed destroyable route leaves the actor at its actual position.
 * Work starts only at contact and the normal health and movement rules apply. */
export function processVisitorDig390(w:World,p:Pawn,ctx:NeedContext):boolean {
  const visitor=p.visitor!;
  if(!visitor.dig390){
    if(p.planCooldown>0)return false;
    const plan=visitorBreachPlan390(w,p);
    if(!plan){p.planCooldown=20;return false;}
    visitor.dig390=plan;
    visitor.goal=null;
    p.path=[];
  }
  const plan=visitor.dig390;
  if(processBreachContact390(w,p,ctx,plan,()=>w.pawns.some(other=>other.id<p.id&&other.visitor?.group===visitor.group&&other.visitor.dig390&&same(other.visitor.dig390.target,plan.target)&&active(other))))delete visitor.dig390;
  return true;
}

/** True when the current obstruction has cleared or requires a new plan. */
export function processBreachContact390(w:World,p:Pawn,ctx:NeedContext,plan:VisitorDig390,claimed:()=>boolean):boolean {
  const tile=w.tiles[cellIndex(w,plan.target.x,plan.target.z)]!;
  const structure=tile.terrain==='rock'?undefined:blockingStructure(w,plan.target);
  if(tile.terrain!=='rock'&&!structure){p.path=[];return true;}
  if(!same(p,plan.approach)){
    ctx.move(plan.approach,true);
    return !p.path.length&&p.moveCooldown===0;
  }
  if(p.motion&&p.motion.end>w.tick)return false;
  p.path=[];
  const speed=backgroundWorkRefusal(p,'mine')?0:miningWorkSpeed(p);
  if(speed<=0&&violentWorkRefusal(p)||claimed())return false;
  p.state='working';
  const core=w.tick*10;
  if(plan.hitAt===undefined){plan.hitAt=core+(speed>0?pickDuration(speed):120);return false;}
  if(core<plan.hitAt)return false;
  plan.hitAt=core+(speed>0?pickDuration(speed):120);
  if(structure){
    damageStructure(w,structure,speed>0?PICK_DAMAGE:8,'melee',w.rng,{core,rawAmount:speed>0?PICK_DAMAGE:8,instigatorKey:`pawn:${p.id}`});
  }else return strikeMineable(w,speed>0||w.schemaVersion<CORE_MINING_YIELD_SCHEMA_532?p:undefined,plan.target,undefined,undefined,speed>0?undefined:8);
  return false;
}

/** Pack animals cannot mine. When trapped, they can attack the first
 * destroyable obstruction from its actual adjacent approach. */
export function processCarrierBreach390(w:World,a:WildAnimal,plan:VisitorDig390,getNav:AnimalNavigationReader,moving:number,takeSearch:()=>boolean):boolean {
  const i=cellIndex(w,plan.target.x,plan.target.z),rock=w.tiles[i]?.terrain==='rock';
  const structure=rock?undefined:blockingStructure(w,plan.target);
  if(!rock&&!structure)return false;
  if(!same(a,plan.approach)){
    if(!a.path.length&&w.tick>=a.nextDecision&&takeSearch()){
      a.path=getNav(a).route(a,[plan.approach])??[];
      a.nextDecision=w.tick+20;
      if(!a.path.length)return false;
    }
    if(a.path.length){const nav=getNav(a);moveAnimal(w,a,nav.step,moving,nav.geometry,true);}
    return true;
  }
  a.path=[];a.state='idle';
  const verb=animalSpecies(a.species).melee[0];
  if(!verb)return true;
  const core=w.tick*10,interval=verb.cooldownCore;
  if(plan.hitAt===undefined){plan.hitAt=core+interval;return true;}
  if(core<plan.hitAt)return true;
  plan.hitAt=core+interval;
  const amount=Math.max(1,Math.round(verb.damage));
  if(structure)damageStructure(w,structure,amount,'melee',w.rng,{core,rawAmount:amount,instigatorKey:`animal:${a.id}`});
  const opened=structure?!w.structures.includes(structure):strikeMineable(w,undefined,plan.target,undefined,undefined,amount);
  if(opened)getNav.invalidate();
  return !opened;
}
