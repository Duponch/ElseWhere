import {freePresentColonist} from './aggressive-crisis-admission.ts';
import {isBurialContainer256} from './ancient-monument-runtime-256.ts';
import {isAncientMonumentKind256} from './ancient-monument-props-256.ts';
import {candidateAccess} from './candidate-access.ts';
import {clearShotSegment,type ShotGrid} from './combat-space.ts';
import {captureWorldShotGrid} from './combat-world.ts';
import {isCrater439} from './crater-data-439.ts';
import {footprintCells} from './definitions.ts';
import {isDiningTable} from './dining.ts';
import {isRoomDoor} from './door-rules.ts';
import {canStandAt} from './furniture-travel.ts';
import {dropRetainingIdentity,groundCapacity,groundPileCells} from './ground-placement.ts';
import {groupPawnInterval256} from './group-core-cadence-256.ts';
import {pawnBody} from './health-rules.ts';
import {healthRandom} from './health.ts';
import {corpsePawn,humanCorpse,updateHumanCorpseTemperatures} from './human-corpses.ts';
import {isIedTrapKind357} from './ied-traps-357.ts';
import {sharedLightEnvironmentCache} from './light-environment.ts';
import {setMaterialForbidden256} from './material-permission-256.ts';
import {reservedSource} from './materials.ts';
import {finishMentalBreak,type MentalCrisis} from './mental-state.ts';
import {adjacent,blockedCells,hasReachableCell,routeToJob,type Reachability} from './pathfinding.ts';
import {pileById} from './pile-identity-directory.ts';
import {assignPileOwner} from './pile-index.ts';
import {CORPSE_CHECK_CORE,CORPSE_TABLE_CHANCE,GRAVE_OPEN_CORE,isRemainingBreaksSchema} from './remaining-breaks-state.ts';
import {carrierOf} from './rescue-state.ts';
import type {RoomSpace} from './room-topology.ts';
import {reservedServiceCells} from './service-reservations.ts';
import {structureById} from './structure-navigation.ts';
import {targetBuildingPlayerUse263} from './world-target-building-263.ts';
import type {NeedContext} from './needs.ts';
import type {SearchBudget} from './work-planner.ts';
import type {Cell,MaterialPile,Pawn,Structure,World} from './types.ts';
import {ANCIENT_DECOR_KINDS_628} from './ancient-decor-data-628.ts';

/* CorpseObsession (MentalStates_Mood.xml, major, commonality 0.4): the
 * colonist (Manipulation, colonists only, not a prisoner) digs up the closest
 * buried human corpse it can reach and lays it out in a public place.
 * - MentalStateWorker_CorpseObsession.StateCanOccur: a corpse to dig up
 *   (CorpseObsessionMentalStateUtility.GetClosestCorpseToDigUp: the closest
 *   reachable grave or sarcophagus holding a human corpse, reservable).
 * - PostStart keeps that corpse; every 500 ticks out of the haul, an invalid
 *   corpse is replaced by the closest one, else the person recovers.
 * - JobGiver_HaulCorpseToPublicPlace, first in its think tree, gives
 *   JobDriver_HaulCorpseToPublicPlace: go to the grave, wait OpenTicks (300)
 *   with the progress bar, open it (the corpse falls near), take the corpse,
 *   then FindCellToDropCorpseToil: with chance 0.8 a free cell of a colony
 *   table, else a spot just outside the colony (RCellFinder.
 *   TryFindRandomSpotJustOutsideColony) and a free cell within 5 of it, else a
 *   free cell within 10 of the person; place it there, forbid it and mark it
 *   hauled. Then extreme hunger (5 %) or exhaustion (15 %), else the colony
 *   wander, until the ordinary recovery (50 000 to 70 000 ticks, MTB 0.166
 *   days, sleep ends it, catharsis). */
type Crisis=Extract<MentalCrisis,{kind:'corpse-obsession'}>;
const touch=(a:Cell,b:Cell)=>a.x===b.x&&a.z===b.z||adjacent(a,b);
const touching=(a:Cell,cells:readonly Cell[])=>cells.some(c=>touch(a,c));
export const corpseObsessionCrisis=(p:Pawn):Crisis|undefined=>{const c=p.mental?.crisis;return c?.kind==='corpse-obsession'?c:undefined;};

function searched(w:World,p:Pawn,budget?:SearchBudget):Reachability|null {
  if(budget&&!budget.remaining)return null;
  if(budget)budget.remaining--;
  return candidateAccess(w,p,blockedCells(w),new Set(),true);
}
const humanCorpsePile=(w:World,id:number|null):MaterialPile|undefined=>{
  if(id===null)return;const pile=pileById(w,id);return pile&&humanCorpse(pile)?pile:undefined;
};
const graveHolding=(w:World,pile:MaterialPile):Structure|undefined=>{
  if(pile.owner.type!=='grave')return;const grave=structureById(w,pile.owner.graveId);
  return grave&&isBurialContainer256(grave.kind,w.schemaVersion)&&grave.grave?.corpseId===pile.id?grave:undefined;
};
/** CanReserve(grave): no other person's haul job on it, no claimed deconstruction. */
function graveReservable(w:World,p:Pawn,grave:Structure):boolean {
  return !w.pawns.some(o=>o!==p&&corpseObsessionCrisis(o)?.graveId===grave.id)
    &&!w.jobs.some(j=>j.deconstruction?.structureId===grave.id&&j.reservedBy!==null&&j.reservedBy!==p.id);
}
/** CanReserve(corpse): no other haul, burial or obsession holds it. */
function corpseReservable(w:World,p:Pawn,pile:MaterialPile):boolean {
  const dead=pile.humanCorpse!.pawnId;
  return !w.pawns.some(o=>o!==p&&(o.burial?.bodyPawnId===dead||o.burial?.corpseId===pile.id||corpseObsessionCrisis(o)?.corpseId===pile.id&&corpseObsessionCrisis(o)!.phase!==null))
    &&reservedSource(w,pile.id,p.id)===0;
}
/** IsCorpseValid: carried by the person, or on the ground and reservable and
 * reachable by touch, or in a grave reservable and reachable. */
function corpseValid(w:World,p:Pawn,pile:MaterialPile|undefined,reach:Reachability|null,ignoreReachability=false):boolean|null {
  if(!pile)return false;
  if(pile.owner.type==='pawn')return pile.owner.pawnId===p.id;
  if(pile.owner.type==='ground'){
    if(!corpseReservable(w,p,pile))return false;
    if(ignoreReachability)return true;if(!reach)return null;
    return routeToJob(w,{x:pile.owner.x,z:pile.owner.z},reach,true)!==null;
  }
  const grave=graveHolding(w,pile);if(!grave||!graveReservable(w,p,grave))return false;
  if(ignoreReachability)return true;if(!reach)return null;
  return routeToJob(w,grave,reach,true)!==null;
}
/** GetClosestCorpseToDigUp: the closest reachable grave holding a valid
 * corpse, by straight-line distance (Core: regionwise search, then global
 * straight-line distance). Undefined: none. */
function closestCorpseToDigUp(w:World,p:Pawn,reach:Reachability):MaterialPile|undefined {
  let best:MaterialPile|undefined,bestDistance=Infinity,bestId=Infinity;
  for(const grave of w.structures){
    if(!isBurialContainer256(grave.kind,w.schemaVersion)||grave.grave?.corpseId===undefined)continue;
    const pile=humanCorpsePile(w,grave.grave.corpseId);if(!pile||graveHolding(w,pile)!==grave||!corpseValid(w,p,pile,null,true))continue;
    const distance=(grave.x-p.x)**2+(grave.z-p.z)**2;
    if(distance>bestDistance||distance===bestDistance&&grave.id>bestId)continue;
    if(!routeToJob(w,grave,reach,true))continue;
    best=pile;bestDistance=distance;bestId=grave.id;
  }
  return best;
}

/** MentalStateWorker_CorpseObsession.StateCanOccur as the mood pool reads it:
 * the corpse found (also PostStart's), undefined when the break cannot occur,
 * null when the search is deferred. */
export function corpseObsessionAdmission(w:World,p:Pawn,budget?:SearchBudget):MaterialPile|undefined|null {
  if(!isRemainingBreaksSchema(w.schemaVersion)||!freePresentColonist(w,p)||p.state==='downed'||p.state==='sleeping'||p.mental?.crisis||carrierOf(w,p.id))return;
  if(!(pawnBody(p).capacities.manipulation>0))return;
  if(!w.structures.some(s=>isBurialContainer256(s.kind,w.schemaVersion)&&s.grave?.corpseId!==undefined))return;
  const reach=searched(w,p,budget);if(!reach)return null;
  return closestCorpseToDigUp(w,p,reach);
}
export function newCorpseObsessionCrisis(w:World,corpse:MaterialPile):MentalCrisis {
  return {kind:'corpse-obsession',age:0,target:null,waitUntil:w.tick,corpseId:corpse.id,hauled:false,phase:null,graveId:null,openCore:null,drop:null};
}

function endJob(p:Pawn,c:Crisis):void {
  c.phase=null;c.graveId=null;c.openCore=null;c.drop=null;c.target=null;p.path=[];
  if(p.state!=='downed'&&p.state!=='dead'&&p.state!=='sleeping')p.state='idle';
}
/** MentalState_CorpseObsession.MentalStateTick: before the corpse is hauled,
 * every 500 ticks, an invalid corpse is replaced by the closest one to dig up;
 * none left ends the break. False when it ended. */
export function maintainCorpseObsession(w:World,p:Pawn,budget?:SearchBudget):boolean {
  const c=corpseObsessionCrisis(p);if(!c||c.hauled)return true;
  if(!groupPawnInterval256(p.id,w.tick*10,CORPSE_CHECK_CORE,10))return true;
  const pile=humanCorpsePile(w,c.corpseId);
  if(pile?.owner.type==='pawn'&&pile.owner.pawnId===p.id)return true;
  const reach=corpseValid(w,p,pile,null,true)||w.structures.some(s=>isBurialContainer256(s.kind,w.schemaVersion)&&s.grave?.corpseId!==undefined)?searched(w,p,budget):undefined;
  if(reach===null)return true;
  if(reach&&corpseValid(w,p,pile,reach))return true;
  const next=reach?closestCorpseToDigUp(w,p,reach):undefined;
  if(!next){finishMentalBreak(w,p);return false;}
  if(next.id!==c.corpseId){if(c.phase!==null)endJob(p,c);c.corpseId=next.id;}
  return true;
}

/** Walk to `goal` (touching it): arrived, still walking, or no route. */
function walk(w:World,p:Pawn,c:Crisis,goal:Cell&{kind?:string},cells:readonly Cell[],context:NeedContext,candidatesReach:()=>Reachability|null):'arrived'|'walking'|'failed' {
  const still=p.moveCooldown===0&&(p.motion?.end??0)<=w.tick;
  // The pather stops as soon as the person touches its destination.
  if(touching(p,cells)){
    if(!still)return 'walking';
    c.target=null;p.path=[];p.state='idle';return 'arrived';
  }
  const end=p.path.at(-1);
  if(!c.target||!end||end.x!==c.target.x||end.z!==c.target.z||!touching(c.target,cells)){
    if(p.planCooldown>0||!still){if(c.target&&end&&end.x===c.target.x&&end.z===c.target.z)context.move(c.target,true);return 'walking';}
    const reach=candidatesReach();if(!reach)return 'walking';
    const path=routeToJob(w,goal,reach,true);if(!path||!path.length)return 'failed';
    c.target={...path.at(-1)!};p.path=path;p.planCooldown=0;
  }
  context.move(c.target!,true);
  if(p.state==='idle'&&!p.path.length&&!touching(p,cells))return 'failed';
  return 'walking';
}

/** The break's own job before its needs and its wander. False: no job. */
export function processCorpseObsession(w:World,p:Pawn,context:NeedContext,candidatesReach:()=>Reachability|null):boolean {
  const c=corpseObsessionCrisis(p);if(!c||c.hauled)return false;
  const pile=humanCorpsePile(w,c.corpseId);
  if(c.phase===null){
    // JobGiver_HaulCorpseToPublicPlace, only between two jobs.
    if(c.target!==null||w.tick<c.waitUntil||p.planCooldown>0||!pile)return false;
    const grave=graveHolding(w,pile),owner=pile.owner;
    let goal:Cell&{kind?:string};
    if(grave){if(!graveReservable(w,p,grave))return false;goal=grave;}
    else if(owner.type==='ground'&&corpseReservable(w,p,pile))goal={x:owner.x,z:owner.z};
    else return false;
    // CanReserveAndReach (the grave by its cell, the corpse by touch).
    const reach=candidatesReach();if(!reach)return true;
    if(!routeToJob(w,goal,reach,true))return false;
    c.phase=grave?'grave':'fetch';c.graveId=grave?.id??null;c.target=null;p.path=[];
  }
  // FailOnDestroyedOrNull(corpse).
  if(!pile){endJob(p,c);return true;}
  if(c.phase==='grave'||c.phase==='dig'){
    const grave=c.graveId===null?undefined:structureById(w,c.graveId);
    if(!grave||graveHolding(w,pile)!==grave){endJob(p,c);return true;}
    const cells=footprintCells(grave);
    if(c.phase==='grave'){
      const step=walk(w,p,c,grave,cells,context,candidatesReach);
      if(step==='failed'){endJob(p,c);p.planCooldown=10;return true;}
      if(step==='walking')return true;
      c.phase='dig';c.openCore=w.tick*10+GRAVE_OPEN_CORE;
    }
    // Toils_General.Wait(OpenTicks), FailOnCannotTouch(grave).
    if(!touching(p,cells)){endJob(p,c);return true;}
    p.state='idle';
    if(w.tick*10<c.openCore!)return true;
    // Toils_General.Open: EjectContents drops the corpse near the grave.
    if(!dropRetainingIdentity(w,pile,{x:grave.x,z:grave.z})){endJob(p,c);p.planCooldown=20;return true;}
    delete grave.grave!.corpseId;updateHumanCorpseTemperatures(w);
    const dead=corpsePawn(w,pile);
    context.event(`${p.name} déterre ${dead?`le corps de ${dead.name}`:'un corps'}.`);
    c.phase='fetch';c.graveId=null;c.openCore=null;
  }
  if(c.phase==='fetch'){
    if(pile.owner.type!=='ground'||!corpseReservable(w,p,pile)){endJob(p,c);return true;}
    const cell={x:pile.owner.x,z:pile.owner.z},step=walk(w,p,c,cell,[cell],context,candidatesReach);
    if(step==='failed'){endJob(p,c);p.planCooldown=10;return true;}
    if(step==='walking')return true;
    if(w.piles.some(i=>i!==pile&&i.owner.type==='pawn'&&i.owner.pawnId===p.id)||w.packed.some(i=>i.owner.type==='pawn'&&i.owner.pawnId===p.id)){endJob(p,c);return true;}
    // Toils_Haul.StartCarryThing, then FindCellToDropCorpseToil.
    assignPileOwner(pile,{type:'pawn',pawnId:p.id});updateHumanCorpseTemperatures(w);
    const reach=candidatesReach();
    c.drop=reach?corpseDropCell(w,p,reach):{x:p.x,z:p.z};c.phase='carry';
  }
  if(c.phase==='carry'){
    if(pile.owner.type!=='pawn'||pile.owner.pawnId!==p.id||!c.drop){endJob(p,c);return true;}
    const step=walk(w,p,c,c.drop,[c.drop],context,candidatesReach);
    if(step==='walking')return true;
    // PlaceHauledThingInCell (direct, not storage), else dropped where it can.
    const drop=c.drop;
    if(step==='arrived'&&groundCapacity(w,drop,pile,p.id)>=1&&!groundPileCells(w).has(drop.z*w.width+drop.x))assignPileOwner(pile,{type:'ground',...drop});
    else if(!dropRetainingIdentity(w,pile,step==='arrived'?drop:p)){endJob(p,c);return true;}
    updateHumanCorpseTemperatures(w);
    // ForbidAndNotifyMentalStateToil.
    setMaterialForbidden256(pile,true);
    c.hauled=true;endJob(p,c);
    const dead=corpsePawn(w,pile);
    context.event(`${p.name} expose ${dead?`le corps de ${dead.name}`:'un corps'} à la vue de tous.`);
    return true;
  }
  return true;
}

/* --- FindCellToDropCorpseToil ------------------------------------------- */

function freeCell(w:World,p:Pawn,reserved:ReadonlySet<number>,items:ReadonlySet<number>,cell:Cell):boolean {
  const index=cell.z*w.width+cell.x;
  return !reserved.has(index)&&!items.has(index)&&!w.packed.some(i=>i.owner.type==='ground'&&i.owner.x===cell.x&&i.owner.z===cell.z);
}
/** The cells the person may not drop on: service reservations and the other
 * obsessions' chosen cells (CanReserve), the items already lying there. */
function dropContext(w:World,p:Pawn):{reserved:Set<number>;items:ReadonlySet<number>} {
  const reserved=reservedServiceCells(w,p.id);
  for(const o of w.pawns){const d=o!==p?corpseObsessionCrisis(o)?.drop:undefined;if(d)reserved.add(d.z*w.width+d.x);}
  return {reserved,items:groundPileCells(w)};
}
export function corpseDropCell(w:World,p:Pawn,reach:Reachability):Cell {
  const {reserved,items}=dropContext(w,p);
  const free=(cell:Cell)=>freeCell(w,p,reserved,items,cell);
  // !Rand.Chance(0.8) || !TryFindTableCell.
  if(healthRandom(w)<CORPSE_TABLE_CHANCE){const table=tableCell(w,p,reach,free);if(table)return table;}
  const spot=spotJustOutsideColony(w,p,reach);
  const valid=(cell:Cell)=>free(cell)&&canStandAt(w,cell);
  if(spot){const near=randomClosewalkNear(w,spot,5,reach,valid);if(near)return near;}
  return randomClosewalkNear(w,p,10,reach,valid)??{x:p.x,z:p.z};
}
/** TryFindTableCell: a free, reachable cell of a colony table, at random. */
function tableCell(w:World,p:Pawn,reach:Reachability,free:(cell:Cell)=>boolean):Cell|undefined {
  const cells:Cell[]=[];
  for(const s of w.structures)if(isDiningTable(s.kind)&&colonyBuilding(w,s))for(const cell of footprintCells(s))
    if(free(cell)&&groundCapacity(w,cell,'human-corpse',p.id)>=1&&routeToJob(w,cell,reach,true))cells.push({x:cell.x,z:cell.z});
  return cells.length?cells[Math.floor(healthRandom(w)*cells.length)]:undefined;
}
/** CellFinder.TryRandomClosewalkCellNear: a standable cell within the radius
 * the person reaches, drawn at random among those the validator accepts. */
function randomClosewalkNear(w:World,root:Cell,radius:number,reach:Reachability,valid:(cell:Cell)=>boolean):Cell|undefined {
  const cells:Cell[]=[];
  for(let z=Math.max(0,root.z-radius);z<=Math.min(w.height-1,root.z+radius);z++)for(let x=Math.max(0,root.x-radius);x<=Math.min(w.width-1,root.x+radius);x++){
    if((x-root.x)**2+(z-root.z)**2>radius*radius||!hasReachableCell(reach,z*w.width+x))continue;
    if(valid({x,z}))cells.push({x,z});
  }
  return cells.length?cells[Math.floor(healthRandom(w)*cells.length)]:undefined;
}

/* --- RCellFinder.TryFindRandomSpotJustOutsideColony (adapted) ----------- */

const NATURAL=new Set<string>([...ANCIENT_DECOR_KINDS_628,'ship-chunk','ancient-cryptosleep-casket','active-mech-drop-pod','insect-hive','glow-pod','ancient-road-barrier','ancient-road-lamp']);
/** listerBuildings.allBuildingsColonist: the colony's own buildings. */
function colonyBuilding(w:World,s:Structure):boolean {
  return targetBuildingPlayerUse263(w,s)&&!isAncientMonumentKind256(s.kind)&&!isCrater439(s.kind)&&!NATURAL.has(s.kind);
}
/** BuildingProperties.ai_chillDestination false in Core's defs. */
const NOT_CHILL=new Set<string>(['wall','fence','fence-gate','column','sandbags','barricade','spike-trap','crafting-spot','butcher-spot','sleeping-spot','double-sleeping-spot','animal-sleeping-spot',
  'power-conduit','hidden-conduit','waterproof-conduit','power-switch','geothermal-generator','watermill-generator','grave','sarcophagus','marriage-spot','party-spot','caravan-packing-spot']);
const chillDestination=(s:Structure)=>!NOT_CHILL.has(s.kind)&&!isRoomDoor(s.kind)&&!isIedTrapKind357(s.kind);
/** Rand.RangeInclusive on the mental stream. */
const rangeInclusive=(w:World,min:number,max:number)=>min+Math.floor(healthRandom(w)*(max-min+1));

/** Elsewhere has no regions: a room space stands for Core's district, its
 * roofs decide Room.PsychologicallyOutdoors, the line of sight is the shot
 * grid's. The building search ignores Core's 12-region limit. */
export function spotJustOutsideColony(w:World,p:Pawn,reach:Reachability):Cell|undefined {
  const {topology,roofs}=sharedLightEnvironmentCache(w).read(w);
  const covered=new Map<number,number>();
  for(const index of roofs){const r=topology.at(index%w.width,Math.floor(index/w.width));if(r?.kind==='space')covered.set(r.id,(covered.get(r.id)??0)+1);}
  const outdoors=(s:RoomSpace)=>{const open=s.cellCount-(covered.get(s.id)??0);return open>=300||s.touchesMapEdge&&open>=s.cellCount*.5;};
  const colony=w.structures.filter(s=>colonyBuilding(w,s)),chill=colony.filter(chillDestination);
  // The buildings by 16-cell chunk: the sight count reads the nine around.
  const chunks=new Map<number,Structure[]>(),chunkKey=(x:number,z:number)=>(z>>4)*4096+(x>>4);
  for(const b of colony){const key=chunkKey(b.x,b.z),list=chunks.get(key);if(list)list.push(b);else chunks.set(key,[b]);}
  let grid:ShotGrid|undefined;
  let desperate=false,walkRadius=0,maxImpassable=0,minLos=0;
  const valid=(c:Cell):boolean=>{
    if(c.x<0||c.z<0||c.x>=w.width||c.z>=w.height||!canStandAt(w,c))return false;
    const space=topology.at(c.x,c.z);
    if(space?.kind!=='space'||!space.touchesMapEdge||space.cellCount<60||!outdoors(space))return false;
    if(!hasReachableCell(reach,c.z*w.width+c.x))return false;
    let other=0;
    for(let z=c.z-walkRadius;z<=c.z+walkRadius;z++)for(let x=c.x-walkRadius;x<=c.x+walkRadius;x++){
      const at=topology.at(x,z);
      if(at!==space){other++;if(!desperate&&at?.kind==='doorway')return false;}
      if(other>maxImpassable)return false;
    }
    if(minLos>0){
      let seen=0;grid??=captureWorldShotGrid(w);
      search:for(let cz=(c.z>>4)-1;cz<=(c.z>>4)+1;cz++)for(let cx=(c.x>>4)-1;cx<=(c.x>>4)+1;cx++){
        if(cx<0||cz<0)continue;
        for(const b of chunks.get(cz*4096+cx)??[])if((b.x-c.x)**2+(b.z-c.z)**2<=256&&clearShotSegment(grid,b,c)&&++seen>=minLos)break search;
      }
      if(seen<minLos)return false;
    }
    return true;
  };
  const near=(root:Cell,radius:number):Cell|undefined=>{
    // CellFinder.TryFindRandomCellNear with 50 tries (the bounds reach the map size).
    const x0=Math.max(0,root.x-radius),x1=Math.min(w.width,root.x+radius),z0=Math.max(0,root.z-radius),z1=Math.min(w.height,root.z+radius);
    for(let i=0;i<50;i++){const c={x:rangeInclusive(w,x0,x1),z:rangeInclusive(w,z0,z1)};if(valid(c))return c;}
  };
  for(let i=0;i<120&&chill.length;i++){
    const b=chill[Math.floor(healthRandom(w)*chill.length)]!;
    desperate=i>60;walkRadius=6-Math.floor(i/20);maxImpassable=walkRadius;minLos=5-Math.floor(i/30);
    const c=near(b,10);if(c)return c;
  }
  for(let j=0;j<120&&colony.length;j++){
    const b=colony[Math.floor(healthRandom(w)*colony.length)]!;
    desperate=j>60;walkRadius=6-Math.floor(j/20);maxImpassable=walkRadius;minLos=4-Math.floor(j/30);
    const c=near(b,15);if(c)return c;
  }
  const people=w.pawns.filter(q=>q.state!=='dead'&&!carrierOf(w,q.id)&&(freePresentColonist(w,q)||!!q.prisoner));
  for(let k=0;k<50&&people.length;k++){
    const q=people[Math.floor(healthRandom(w)*people.length)]!;
    desperate=k>25;walkRadius=3;maxImpassable=6;minLos=0;
    const c=near(q,15);if(c)return c;
  }
  desperate=true;walkRadius=3;maxImpassable=6;minLos=0;
  // CellFinderLoose.TryGetRandomCellWith, 1 000 tries.
  for(let i=0;i<1000;i++){const c={x:Math.floor(healthRandom(w)*w.width),z:Math.floor(healthRandom(w)*w.height)};if(valid(c))return c;}
}
