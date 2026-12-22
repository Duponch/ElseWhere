/** Schema 644: Core's Siege raid strategy (RaidStrategies_Siege.xml,
 * RaidStrategyWorker_Siege, LordJob_Siege, LordToil_Siege, LordToilData_Siege,
 * SiegeBlueprintPlacer, RCellFinder.FindSiegePositionFrom, the Build and
 * Defend duties, JobGiver_ManTurrets and DropPodUtility's supply drops),
 * rewritten from the facts of the decompiled 1.6.4871 code. The pirates and
 * the outlanders (canSiege) travel to a camp out of reach, receive dropped
 * resources, build cover and mortars, man the mortars, shell the colony,
 * are resupplied, then assault. */
import {constructionRecipe} from './construction-materials.ts';
import {ITEM_DEFINITIONS,type ItemId} from './items.ts';
import {freshRot} from './food-preservation.ts';
import {appendPileEntries,filterPileEntries} from './pile-identity-directory.ts';
import {assignPileOwner} from './pile-index.ts';
import {markPileContentWrite379} from './ordinary-pile-source-379.ts';
import {appendStructureEntries,structureById} from './structure-navigation.ts';
import {clearSnowForStructure} from './snow-surface.ts';
import {footprintCells} from './definitions.ts';
import {RaidArrivalSpace333,dropSpotNear333} from './raid-arrival-333.ts';
import {raidRandom,type RaidComposition,type RaidGroup,type RaidRole} from './raid-state.ts';
import {roofKindAt} from './roof-rules.ts';
import {terrainSupportsAffordance256} from './natural-terrain-runtime-256.ts';
import {isColonist,distanceSquared} from './affiliation.ts';
import {backgroundWorkRefusal} from './colonist-backgrounds.ts';
import {constructionSpeed,xpRequired} from './skills.ts';
import {effectiveCore297} from './core-phase-297.ts';
import {MORTAR_BARREL_404,MORTAR_BARREL_SHOTS_404,MORTAR_WARMUP_404,type MortarShell404} from './mortar-shells-404.ts';
import {newMortar404,mortarContact404} from './mortar-404.ts';
import {PIRATE_MAKERS_571,PIRATE_MAKER_ORDER_571,costFractionWeight,pirateRoleCost571,type PirateMaker571} from './pirate-raids-571.ts';
import {RAID_KINDS_331,RAID_MAKERS_331,isRaidKind331,raidMaxPawnCost331,spendRaidPoints331,type RaidFamily331,type RaidMaker331} from './raid-factions-331.ts';
import {pirateMaxPawnCost} from './raid-state.ts';
import {moveToward} from './travel.ts';
import {newTactics} from './tactics-state.ts';
import {processTactics} from './tactics.ts';
import type {Cell,MaterialPile,Pawn,Structure,World} from './types.ts';
import type {NavigationGrid,SearchBudget} from './work-planner.ts';
import type {LightReader} from './light-environment.ts';

export const SIEGE_SCHEMA_644=644;
export const raidSiege644=(version:unknown):boolean=>Number(version)>=SIEGE_SCHEMA_644;
export type SiegeKind644='sandbags'|'barricade'|'mortar';
export type SiegeMaterial644='cloth'|'steel'|'wood';
export const isSiegeKind644=(v:unknown):v is SiegeKind644=>v==='sandbags'||v==='barricade'||v==='mortar';
/** A Blueprint_Build or its Frame: the resources delivered (in the recipe's
 * ingredient order) and the Core work done. Not a world structure: it is
 * built by the Lord's builders and becomes one. */
export interface SiegeBlueprint644 {kind:SiegeKind644;x:number;z:number;orientation:0|1|2|3;material:SiegeMaterial644;delivered:number[];work:number}
/** LordJob_Siege with its LordToil_Siege data. `toil` is the active toil of
 * the state graph: the travel subgraph, the siege, then the assault subgraph
 * (the record stays, with the tick the assault began). */
export interface SiegeLord644 {
  factionId:number;
  spot:Cell;
  /** LordJob_Siege.blueprintPoints: the raid's points x 0.2..0.3, at least 60. */
  points:number;
  /** The siege toil's Trigger_TicksPassed: 60000 x 1.5..3 Core ticks. */
  assaultAfterCore:number;
  toil:'travel'|'siege'|'assault';
  /** Core tick the current toil began (lord.ticksInToil). */
  sinceCore:number;
  /** LordToilData_Siege, set by Init. */
  radius?:number;
  builderFraction?:number;
  blueprints:SiegeBlueprint644[];
  builders:number[];
  /** lord.ownedBuildings: the structures its builders completed. */
  built:number[];
  /** Harm signals already rolled for (injuries plus losses of its members). */
  harmSeen:number;
  assaultTick?:number;
}

/* ---------- RaidStrategyDef Siege ---------- */
type Curve=readonly (readonly [number,number])[];
const evaluate=(curve:Curve,x:number):number=>{
  if(x<=curve[0]![0])return curve[0]![1];
  for(let i=1;i<curve.length;i++){const [bx,by]=curve[i]!;if(x<=bx){const [ax,ay]=curve[i-1]!;return ay+(by-ay)*(x-ax)/(bx-ax);}}
  return curve.at(-1)![1];
};
/** selectionWeightPerPointsCurve (500, 0) (1000, 1.6) and pointsFactorCurve (0, 0.8) (5000, 0.65). */
export const SIEGE_STRATEGY_644=Object.freeze({weight:[[500,0],[1000,1.6]] as Curve,pointsFactor:[[0,.8],[5000,.65]] as Curve,minPawns:4});
/** Core MinPointsToGeneratePawnGroup(Combat) of the two canSiege families. */
const FAMILY_MIN:Readonly<Record<'pirate'|'outlander',number>>={pirate:35,outlander:60};
/** RaidStrategyWorker_Siege.CanUseWith: faction.def.canSiege (the pirate gang
 * and the outlanders, never a tribe), weight above zero, points at least the
 * faction's minimum. Returns the selection weight. */
export function siegeSelectionWeight644(version:unknown,family:RaidFamily331|undefined,points:number):number {
  if(!raidSiege644(version)||family!=='pirate'&&family!=='outlander'||!Number.isFinite(points)||points<FAMILY_MIN[family])return 0;
  const weight=evaluate(SIEGE_STRATEGY_644.weight,points);return weight>0?weight:0;
}
/** AdjustedRaidPoints for the siege: the strategy's factor, then at least
 * 1.05 times the faction's minimum. */
export const siegeAdjustedPoints644=(points:number,family:RaidFamily331):number=>Math.max(Math.fround(points*Math.fround(evaluate(SIEGE_STRATEGY_644.pointsFactor,points))),(family==='outlander'?60:35)*1.05);
/** MaxPawnCost under the Siege: min(the faction's curve, points / minPawns 4), then at least 1.2 x its minimum. */
export const siegeMaxPawnCost644=(family:'pirate'|'outlander',budget:number):number=>family==='pirate'
  ?Math.max(Math.min(pirateMaxPawnCost(budget),budget/SIEGE_STRATEGY_644.minPawns),35*1.2)
  :Math.max(Math.min(raidMaxPawnCost331('outlander',budget),budget/SIEGE_STRATEGY_644.minPawns),60*1.2);
/** Core's maker disallowedStrategies: the pirates' melee-only and explosive makers. */
const SIEGE_DISALLOWED_571:ReadonlySet<PirateMaker571>=new Set(['pirate-melee','pirate-explosive']);
/** ChoosePawnGenOptionsByPoints for a siege: makers that allow the Siege
 * strategy, and MaxPawnCost's min(curve, points / minPawns) (then the
 * faction's minimum x 1.2). The siege takes no animal (none in these makers). */
export function chooseSiegeComposition644(family:RaidFamily331,budget:number,random:{rng:number},draw:()=>number=()=>raidRandom(random)):RaidComposition {
  if(family==='tribe'||!Number.isFinite(budget)||budget<FAMILY_MIN[family]||budget>10000)throw new RangeError('Invalid siege budget.');
  // PawnGroupKindWorker_Normal.CanGenerateFrom: a maker with an option
  // within the strategy's MaxPawnCost.
  if(family==='pirate'){
    const maxCost=siegeMaxPawnCost644('pirate',budget);
    const makers=PIRATE_MAKER_ORDER_571.filter(m=>!SIEGE_DISALLOWED_571.has(m)&&(PIRATE_MAKERS_571[m].maxTotalPoints??Infinity)>=budget&&PIRATE_MAKERS_571[m].options.some(o=>pirateRoleCost571(o.kind)<=Math.min(budget,maxCost)));
    let maker=makers.at(-1)!;
    if(makers.length>1){const total=makers.reduce((s,m)=>s+PIRATE_MAKERS_571[m].commonality,0);let pick=draw()*total;for(const m of makers){pick-=PIRATE_MAKERS_571[m].commonality;if(pick<0){maker=m;break;}}}
    const leader=(role:RaidRole)=>isRaidKind331(role)&&RAID_KINDS_331[role].leader;
    const roster:RaidRole[]=[];let remaining=budget,leaderChosen=false,highest=-1;
    for(;;){
      const eligible=PIRATE_MAKERS_571[maker].options.filter(o=>{const cost=pirateRoleCost571(o.kind);return cost<=remaining&&cost<=maxCost&&!(leaderChosen&&leader(o.kind));});
      for(const o of eligible)highest=Math.max(highest,pirateRoleCost571(o.kind));
      if(!eligible.length)break;
      const weight=(o:{kind:RaidRole;weight:number})=>o.weight*costFractionWeight(pirateRoleCost571(o.kind)/highest);
      const total=eligible.reduce((s,o)=>s+weight(o),0);let pick=draw()*total,selected=eligible.at(-1)!;
      for(const o of eligible){pick-=weight(o);if(pick<0){selected=o;break;}}
      roster.push(selected.kind);remaining-=pirateRoleCost571(selected.kind);if(leader(selected.kind))leaderChosen=true;
    }
    return {budget,roster,group571:maker};
  }
  const maxCost=siegeMaxPawnCost644(family,budget);
  const makers=(Object.keys(RAID_MAKERS_331) as RaidMaker331[]).filter(m=>RAID_MAKERS_331[m].family===family&&RAID_MAKERS_331[m].options.some(o=>RAID_KINDS_331[o.kind].cost<=Math.min(budget,maxCost)));
  let maker=makers.at(-1)!;
  if(makers.length>1){const total=makers.reduce((s,m)=>s+RAID_MAKERS_331[m].commonality,0);let pick=draw()*total;for(const m of makers){pick-=RAID_MAKERS_331[m].commonality;if(pick<0){maker=m;break;}}}
  return {budget,roster:spendRaidPoints331(maker,budget,maxCost,draw),group331:maker};
}

/* ---------- Core constants ---------- */
export const SIEGE_CORE_644=Object.freeze({
  travelGiveUpCore:5000,travelCheckCore:205,travelArrivedRadius:10,
  assaultDays:[1.5,3] as const,dayCore:60000,
  startBuildingDelayCore:450,dutiesEveryCore:500,suppliesEveryCore:500,
  builderFraction:[.25,.4] as const,mealsPerRaider:[1,3] as const,
  harmChance:.08,lostFraction:.3,
  baseRadius:[14,25] as const,
  initialShellsPerCannon:5,replenishAtShells:4,shellReplenishCount:6,replenishAtMeals:5,mealReplenishCount:12,supplyRadius:20,
  artyCost:60,maxArty:2,coverCount:[2,4] as const,coverLength:[2,7] as const,minCoverDistSquared:36,
  coverRect:13,innerRect:8,
  workSpeedFactor:1.7,manTurretRadius:25,flagRadius:16,
});
/** TurretGunUtility.TryFindRandomShellDef for the mortar: harms health, no
 * EMP, no toxic gas, not the antigrain warhead, at most 250 silver, the
 * faction's tech level (Industrial): the explosive and incendiary shells. */
export const SIEGE_SHELLS_644:readonly MortarShell404[]=Object.freeze(['shell-high-explosive','shell-incendiary']);
const HARMING_SHELLS:ReadonlySet<string>=new Set(['shell-high-explosive','shell-incendiary','shell-antigrain']);

const draw=(w:World):number=>raidRandom(w.raids!);
/** Rand.Range(float). */
const range=(w:World,a:number,b:number):number=>a+(b-a)*draw(w);
/** Rand.RangeInclusive(int). */
const rangeInclusive=(w:World,a:number,b:number):number=>a+Math.floor(draw(w)*(b-a+1));
const inMap=(w:World,c:Cell)=>c.x>=0&&c.z>=0&&c.x<w.width&&c.z<w.height;
const live=(p:Pawn|undefined):p is Pawn=>!!p&&p.state!=='dead'&&p.state!=='downed'&&!p.prisoner&&!p.recruitment;

/* ---------- RCellFinder.FindSiegePositionFrom ---------- */
function floodFrom(space:RaidArrivalSpace333,start:Cell):Uint8Array {
  const w=space.w,seen=new Uint8Array(w.width*w.height),first=start.z*w.width+start.x,queue=[first];
  if(!space.passable(first))return seen;seen[first]=1;
  for(let head=0;head<queue.length;head++){const i=queue[head]!,x=i%w.width,z=Math.floor(i/w.width);
    for(const [dx,dz] of [[0,-1],[1,0],[0,1],[-1,0]] as const){const nx=x+dx,nz=z+dz,n=nz*w.width+nx;
      if(nx<0||nz<0||nx>=w.width||nz>=w.height||seen[n]||!space.passable(n)||space.closedDoor(n))continue;seen[n]=1;queue.push(n);}}
  return seen;
}
const supportsBuild=(w:World,i:number)=>{const t=w.tiles[i]!;return t.terrain!=='rock'&&terrainSupportsAffordance256(t,'Heavy',w)&&terrainSupportsAffordance256(t,'Light',w);};
/** Up to 200 random cells of the rectangle 60 cells around the entry,
 * contracted by 14, at a distance from every free colonist and colony
 * building: 70 down to 20 by tens, then 100, then 10; the entry otherwise.
 * `roofed` is Core's allowRoofed (StageThenAttack takes a roofed cell). */
export function findSiegePosition644(w:World,entry:Cell,next:()=>number,options:{roofed?:boolean;space?:RaidArrivalSpace333}={}):Cell {
  const space=options.space??new RaidArrivalSpace333(w),reach=space.colonyReach(),fromEntry=floodFrom(space,entry);
  const points=space.colonyPoints().map(p=>({x:p.x,z:p.z}));
  const minX=Math.max(0,entry.x-60)+14,maxX=Math.min(w.width-1,entry.x+60)-14,minZ=Math.max(0,entry.z-60)+14,maxZ=Math.min(w.height-1,entry.z+60)-14;
  const tryRadius=(minDist:number):Cell|null=>{
    if(maxX<minX||maxZ<minZ)return null;
    for(let attempt=1;attempt<=200;attempt++){
      const c={x:minX+Math.floor(next()*(maxX-minX+1)),z:minZ+Math.floor(next()*(maxZ-minZ+1))},i=c.z*w.width+c.x;
      if(!space.standable(c)||!supportsBuild(w,i)||!fromEntry[i]||!reach?.[i])continue;
      if(points.some(p=>distanceSquared(p,c)<minDist*minDist)||!options.roofed&&roofKindAt(w,i))continue;
      // Core counts the cells of the 10-cell square around it from the
      // candidate's own support (always 35 or more once it supports both).
      return c;
    }
    return null;
  };
  for(const d of [70,60,50,40,30,20,100,10]){const c=tryRadius(d);if(c)return c;}
  return {x:entry.x,z:entry.z};
}

/* ---------- SiegeBlueprintPlacer ---------- */
const footprint=(kind:SiegeKind644,x:number,z:number):Cell[]=>kind==='mortar'?[{x,z},{x:x+1,z},{x,z:z+1},{x:x+1,z:z+1}]:[{x,z}];
interface PlacementFacts {occupied:Set<number>;reach:Uint8Array}
function placementFacts(w:World,center:Cell,blueprints:readonly SiegeBlueprint644[]):PlacementFacts {
  const occupied=new Set<number>();
  for(const s of w.structures)for(const c of footprintCells(s))occupied.add(c.z*w.width+c.x);
  for(const r of w.resources)occupied.add(r.z*w.width+r.x);
  for(const p of w.piles)if(p.owner.type==='ground')occupied.add(p.owner.z*w.width+p.owner.x);
  for(const b of blueprints)for(const c of footprint(b.kind,b.x,b.z))occupied.add(c.z*w.width+c.x);
  return {occupied,reach:floodFrom(new RaidArrivalSpace333(w),center)};
}
/** GenConstruct.CanPlaceBlueprintAt for the camp: in the map, on dry
 * buildable ground (Heavy for the mortar), no building, plant, rock or item. */
function canPlace(w:World,f:PlacementFacts,kind:SiegeKind644,x:number,z:number):boolean {
  return footprint(kind,x,z).every(c=>{if(!inMap(w,c))return false;const i=c.z*w.width+c.x,t=w.tiles[i]!;
    return t.terrain!=='rock'&&t.terrain!=='water'&&terrainSupportsAffordance256(t,kind==='mortar'?'Heavy':'Light',w)&&!f.occupied.has(i);});
}
const occupy=(w:World,f:PlacementFacts,b:SiegeBlueprint644)=>{for(const c of footprint(b.kind,b.x,b.z))f.occupied.add(c.z*w.width+c.x);};
const rectCell=(w:World,center:Cell,half:number):Cell=>{
  const minX=Math.max(0,center.x-half),maxX=Math.min(w.width-1,center.x+half),minZ=Math.max(0,center.z-half),maxZ=Math.min(w.height-1,center.z+half);
  return {x:rangeInclusive(w,minX,maxX),z:rangeInclusive(w,minZ,maxZ)};
};
const inRect=(c:Cell,center:Cell,half:number)=>Math.abs(c.x-center.x)<=half&&Math.abs(c.z-center.z)<=half;
/** PlaceCoverBlueprints then PlaceArtilleryBlueprints. The mortar's shells
 * are drawn as the blueprint is yielded (LordToil_Siege.Init), in order. */
export function placeSiegeBlueprints644(w:World,center:Cell,points:number,onBlueprint:(b:SiegeBlueprint644)=>void):void {
  const placed:SiegeBlueprint644[]=[],facts=placementFacts(w,center,placed);
  const add=(b:SiegeBlueprint644)=>{placed.push(b);occupy(w,facts,b);onBlueprint(b);};
  // Cover: sandbags of cloth, else a barricade of steel or wood.
  let kind:SiegeKind644,material:SiegeMaterial644;
  if(draw(w)<.5){kind='sandbags';material='cloth';}else{kind='barricade';material=draw(w)<.5?'steel':'wood';}
  const coverLocs:Cell[]=[];
  const numCover=rangeInclusive(w,...SIEGE_CORE_644.coverCount);
  const line=(root:Cell,dir:Cell,length:number)=>{
    let cur={...root};
    for(let i=0;i<length;i++){
      if(!canPlace(w,facts,kind,cur.x,cur.z))break;
      add({kind,x:cur.x,z:cur.z,orientation:0,material,delivered:[],work:0});coverLocs.push({...cur});
      cur={x:cur.x+dir.x,z:cur.z+dir.z};
    }
  };
  for(let n=0;n<numCover;n++){
    let root:Cell|null=null;
    for(let attempt=1;attempt<=200;attempt++){
      const c=rectCell(w,center,SIEGE_CORE_644.coverRect);
      if(inRect(c,center,SIEGE_CORE_644.innerRect)||!facts.reach[c.z*w.width+c.x]||!canPlace(w,facts,kind,c.x,c.z))continue;
      if(coverLocs.some(l=>distanceSquared(l,c)<SIEGE_CORE_644.minCoverDistSquared))continue;
      root=c;break;
    }
    if(!root)break;
    const dirA={x:root.x<=center.x?1:-1,z:0},dirB={x:0,z:root.z<=center.z?1:-1};
    line(root,dirA,rangeInclusive(w,...SIEGE_CORE_644.coverLength));
    line({x:root.x+dirB.x,z:root.z+dirB.z},dirB,rangeInclusive(w,...SIEGE_CORE_644.coverLength));
  }
  // Artillery: round(points / 60) mortars, 1 to 2, Rot4.Random, the only
  // Artillery_BaseDestroyer def (RandomElement still draws).
  const count=Math.min(SIEGE_CORE_644.maxArty,Math.max(1,Math.round(points/SIEGE_CORE_644.artyCost)));
  for(let n=0;n<count;n++){
    const orientation=Math.floor(draw(w)*4) as 0|1|2|3;draw(w);
    let spot:Cell|null=null;
    for(let attempt=1;attempt<=200;attempt++){
      const c=rectCell(w,center,SIEGE_CORE_644.innerRect),i=c.z*w.width+c.x;
      if(!facts.reach[i]||roofKindAt(w,i)||!canPlace(w,facts,'mortar',c.x,c.z))continue;
      spot=c;break;
    }
    if(!spot)break;
    add({kind:'mortar',x:spot.x,z:spot.z,orientation,material:'steel',delivered:[],work:0});
  }
}

/* ---------- resources and DropPodUtility ---------- */
export const siegeRecipe644=(b:Pick<SiegeBlueprint644,'kind'|'material'>)=>constructionRecipe({kind:b.kind,material:b.material} as Parameters<typeof constructionRecipe>[0]);
interface Thing644 {item:ItemId;quantity:number}
/** DropPodUtility.DropThingGroupsNear: one pod a group near the camp; the
 * things land as forbidden ground stacks (the pod's fall and opening are
 * not represented). */
function dropGroups(w:World,center:Cell,groups:readonly (readonly Thing644[])[]):void {
  const space=new RaidArrivalSpace333(w),used=new Set<number>();
  const free=(i:number)=>!used.has(i)&&space.goodDropSpot(i,true);
  for(const group of groups){
    if(!group.length)continue;
    const spot=dropSpotNear333(space,center,w.raids!,used,true,true);if(!spot)continue;
    // The pod's contents spill on the cells around it, nearest first.
    const cells:Cell[]=[];
    for(let r=0;r<=4&&cells.length<group.length;r++)for(let dz=-r;dz<=r&&cells.length<group.length;dz++)for(let dx=-r;dx<=r&&cells.length<group.length;dx++){
      if(Math.max(Math.abs(dx),Math.abs(dz))!==r)continue;const c={x:spot.x+dx,z:spot.z+dz};
      if(inMap(w,c)&&free(c.z*w.width+c.x)){cells.push(c);used.add(c.z*w.width+c.x);}
    }
    const piles:MaterialPile[]=[];
    group.forEach((t,k)=>{const c=cells[k];if(!c||t.quantity<1)return;
      piles.push({id:w.nextId++,kind:ITEM_DEFINITIONS[t.item].kind,item:t.item,quantity:t.quantity,owner:{type:'ground',x:c.x,z:c.z},forbidden:true,...freshRot(t.item,w.tick)});});
    appendPileEntries(w.piles,...piles);
  }
}
/** Stacks above the stack limit split as Core does: ceil(limit x 0.9..0.999). */
function splitStacks(w:World,list:Thing644[]):void {
  for(let j=0;j<list.length;j++){const limit=ITEM_DEFINITIONS[list[j]!.item].stackLimit;
    while(list[j]!.quantity>limit){const n=Math.ceil(limit*range(w,.9,.999));list.push({item:list[j]!.item,quantity:n});list[j]!.quantity-=n;}}
}
const dropSupplies=(w:World,center:Cell,item:ItemId,count:number)=>{const list:Thing644[]=[{item,quantity:count}];splitStacks(w,list);dropGroups(w,center,[list]);};

/* ---------- LordToil_Siege ---------- */
/** Init: base radius, blueprints, their resources (x 1..1.2), five shells a
 * mortar, survival meals (1..3 a raider), all dropped in pairs; then the
 * builder fraction. */
export function initSiegeToil644(w:World,lord:SiegeLord644,members:readonly Pawn[]):void {
  // Core's baseRadius is Clamp(InverseLerp(14, 25, count / 50), 14, 25): always 14.
  lord.radius=SIEGE_CORE_644.baseRadius[0];
  const list:Thing644[]=[];
  placeSiegeBlueprints644(w,lord.spot,lord.points,b=>{
    lord.blueprints.push(b);b.delivered=siegeRecipe644(b).ingredients.map(()=>0);
    for(const cost of siegeRecipe644(b).ingredients){const t=list.find(x=>x.item===cost.item);if(t)t.quantity+=cost.quantity;else list.push({item:cost.item as ItemId,quantity:cost.quantity});}
    if(b.kind==='mortar'){const shell=SIEGE_SHELLS_644[Math.floor(draw(w)*SIEGE_SHELLS_644.length)]!;list.push({item:shell as ItemId,quantity:SIEGE_CORE_644.initialShellsPerCannon});}
  });
  for(const t of list)t.quantity=Math.ceil(t.quantity*range(w,1,1.2));
  splitStacks(w,list);
  const groups:Thing644[][]=[];let pair:Thing644[]=[];
  list.forEach((t,k)=>{pair.push(t);if(k%2===1||k===list.length-1){groups.push(pair);pair=[];}});
  const meals=Math.round(range(w,...SIEGE_CORE_644.mealsPerRaider)*members.length),mealGroup:Thing644[]=[];
  for(let left=meals;left>0;left-=10)mealGroup.push({item:'survival-meal',quantity:Math.min(10,left)});
  groups.push(mealGroup);
  dropGroups(w,lord.spot,groups);
  lord.builderFraction=range(w,...SIEGE_CORE_644.builderFraction);
}
const canBeBuilder=(p:Pawn)=>!backgroundWorkRefusal(p,'build')&&!backgroundWorkRefusal(p,'firefight');
export const siegeMortars644=(w:World,lord:Pick<SiegeLord644,'factionId'>):Structure[]=>w.structures.filter(s=>s.kind==='mortar'&&s.factionId===lord.factionId&&!!s.mortar404);
/** UpdateAllDuties: before 450 ticks every member defends; then
 * round(count x fraction) builders (at least one, at least the Lord's
 * buildings with an interaction cell within the base radius), the earlier
 * builders kept, the others drawn among those able to build and fight fires.
 * No builder: the NoBuilders memo (true). */
export function updateSiegeDuties644(w:World,lord:SiegeLord644,members:readonly Pawn[]):boolean {
  const core=w.tick*10;
  if(core-lord.sinceCore<SIEGE_CORE_644.startBuildingDelayCore){lord.builders=[];return false;}
  let wanted=Math.round(members.length*(lord.builderFraction??.25));if(wanted<=0)wanted=1;
  const manned=siegeMortars644(w,lord).filter(s=>distanceSquared(s,lord.spot)<=(lord.radius??14)**2).length;
  if(wanted<manned)wanted=manned;
  const kept=lord.builders.filter(id=>members.some(p=>p.id===id));
  for(let k=kept.length;k<wanted;k++){
    const pool=members.filter(p=>!kept.includes(p.id)&&canBeBuilder(p));if(!pool.length)break;
    kept.push(pool[Math.floor(draw(w)*pool.length)]!.id);
  }
  // SetAsBuilder: Construction EnsureMinLevelWithMargin(5), the mortar's prerequisite.
  for(const id of kept){const k=members.find(q=>q.id===id)!.skills.construction,half=xpRequired(5)/2;
    if(k.level<5||k.level===5&&k.xp<half){k.level=5;k.xp=half;}}
  lord.builders=kept;
  return kept.length===0;
}
/** The members the Lord still owns: spawned, not downed, dead or captured. */
const owned=(w:World,group:RaidGroup):Pawn[]=>w.pawns.filter(p=>group.members.includes(p.id)&&p.raid?.group===group.id&&!p.raid.exiting&&live(p));
const harmCount=(w:World,group:RaidGroup):number=>{let n=group.lost.length;for(const p of w.pawns)if(group.members.includes(p.id))n+=Math.max(0,(p.health?.nextInjuryId??1)-1);return n;};
const shellCellRadius=SIEGE_CORE_644.supplyRadius**2;
/** The supply check every 500 Core ticks: no frame, blueprint nor artillery
 * of the faction left gives NoArtillery (true); shells, meals and barrels
 * within 20 cells of the camp are replenished by drop pod. */
function siegeSupplies644(w:World,lord:SiegeLord644):boolean {
  const mortars=siegeMortars644(w,lord);
  if(!lord.blueprints.length&&!mortars.length)return true;
  let shells=0,meals=0,barrels=0,fueled=0,count=0;
  for(const p of w.piles){if(p.owner.type!=='ground'||distanceSquared(p.owner,lord.spot)>shellCellRadius)continue;
    if(HARMING_SHELLS.has(p.item))shells+=p.quantity;else if(p.item==='survival-meal')meals+=p.quantity;else if(p.item===MORTAR_BARREL_404)barrels+=p.quantity;}
  for(const s of mortars){if(!footprintCells(s).some(c=>distanceSquared(c,lord.spot)<=shellCellRadius))continue;count++;if(s.mortar404!.barrelShots>0)fueled++;}
  if(shells<SIEGE_CORE_644.replenishAtShells)dropSupplies(w,lord.spot,SIEGE_SHELLS_644[Math.floor(draw(w)*SIEGE_SHELLS_644.length)]! as ItemId,SIEGE_CORE_644.shellReplenishCount);
  if(meals<SIEGE_CORE_644.replenishAtMeals)dropSupplies(w,lord.spot,'survival-meal',SIEGE_CORE_644.mealReplenishCount);
  if(barrels+fueled<count)dropSupplies(w,lord.spot,MORTAR_BARREL_404 as ItemId,count-barrels-fueled);
  return false;
}
/** LordToil_Siege.Cleanup on leaving the toil: blueprints and frames are
 * cancelled (their delivered resources drop where they stood) and the
 * Lord's buildings lose their faction. */
export function cleanupSiegeToil644(w:World,lord:SiegeLord644):void {
  for(const b of lord.blueprints){
    const recipe=siegeRecipe644(b),piles:MaterialPile[]=[];
    recipe.ingredients.forEach((ing,k)=>{const n=b.delivered[k]??0;if(n>0)piles.push({id:w.nextId++,kind:ITEM_DEFINITIONS[ing.item as ItemId].kind,item:ing.item as ItemId,quantity:n,owner:{type:'ground',x:b.x,z:b.z},...freshRot(ing.item as ItemId,w.tick)});});
    if(piles.length)appendPileEntries(w.piles,...piles);
  }
  lord.blueprints=[];lord.builders=[];
  for(const id of lord.built){const s=structureById(w,id);if(s&&s.factionId===lord.factionId)s.factionId=null;}
}
/** The Lord's per-tick work for one Elsewhere tick (ten Core ticks). Returns
 * 'assault' when a trigger of the siege toil fired. */
export function advanceSiegeLord644(w:World,group:RaidGroup):'assault'|undefined {
  const lord=group.siege644!;if(lord.toil==='assault')return;
  const core=w.tick*10,members=owned(w,group),crossed=(every:number)=>Math.floor(core/every)!==Math.floor((core-10)/every);
  if(lord.toil==='travel'){
    // LordToil_Travel: TravelArrived when every owned pawn is within 10
    // cells (checked every 205 ticks), or 5000 ticks.
    const arrived=crossed(SIEGE_CORE_644.travelCheckCore)&&members.length>0&&members.every(p=>distanceSquared(p,lord.spot)<=SIEGE_CORE_644.travelArrivedRadius**2);
    if(!arrived&&core-lord.sinceCore<SIEGE_CORE_644.travelGiveUpCore)return;
    lord.toil='siege';lord.sinceCore=core;lord.harmSeen=harmCount(w,group);
    for(const p of members){p.path=[];p.raid!.goal=null;p.planCooldown=0;delete p.tactics;}
    initSiegeToil644(w,lord,members);
    return;
  }
  // Triggers of the transition to the assault, in Core's order.
  const harm=harmCount(w,group);
  if(harm>lord.harmSeen){let fired=false;for(let k=lord.harmSeen;k<harm;k++)if(draw(w)<SIEGE_CORE_644.harmChance){fired=true;break;}lord.harmSeen=harm;if(fired)return 'assault';}
  if(harm<lord.harmSeen)lord.harmSeen=harm;
  if(group.lost.length*10>=group.members.length*3)return 'assault';
  if(core-lord.sinceCore>=lord.assaultAfterCore)return 'assault';
  const inToil=core-lord.sinceCore;
  if(inToil>=SIEGE_CORE_644.startBuildingDelayCore&&(inToil-10<SIEGE_CORE_644.startBuildingDelayCore||crossed(SIEGE_CORE_644.dutiesEveryCore))){
    if(updateSiegeDuties644(w,lord,members))return 'assault';
  }
  if(crossed(SIEGE_CORE_644.suppliesEveryCore)&&siegeSupplies644(w,lord))return 'assault';
  aimSiegeMortars644(w,lord,members);
  return;
}
/** A member lost in the siege toil (Notify_PawnLost) updates the duties. */
export function siegeMemberLost644(w:World,group:RaidGroup):boolean {
  const lord=group.siege644;if(!lord||lord.toil!=='siege')return false;
  return updateSiegeDuties644(w,lord,owned(w,group));
}
/** The transition to LordJob_AssaultColony: the toil's cleanup, the
 * assault's give-up timer from now. */
export function startSiegeAssault644(w:World,group:RaidGroup):void {
  const lord=group.siege644!;if(lord.toil==='assault')return;
  if(lord.toil==='siege')cleanupSiegeToil644(w,lord);
  lord.toil='assault';lord.assaultTick=w.tick;lord.sinceCore=w.tick*10;
  if(group.deadline!==null)group.deadline+=w.tick-group.startedAt;
  for(const p of owned(w,group)){p.path=[];p.raid!.goal=null;p.planCooldown=0;delete p.tactics;}
}
export const siegeActive644=(g:Pick<RaidGroup,'siege644'>|undefined):boolean=>!!g?.siege644&&g.siege644.toil!=='assault';

/* ---------- Building_TurretGun of the camp's mortars ---------- */
const playerStructure=(w:World,s:Structure)=>!Object.hasOwn(s,'factionId')||s.factionId===w.worldFactions?.playerFactionId;
const mortarRange=(s:Structure,c:Cell)=>{const d=(c.x-s.x)**2+(c.z-s.z)**2;return d>=29.9**2&&d<=500**2;};
/** The operator at the interaction cell: a builder of the Lord. */
export function siegeMortarOperator644(w:World,lord:SiegeLord644,s:Structure):Pawn|undefined {
  const c=mortarContact404(s);
  return w.pawns.find(p=>p.x===c.x&&p.z===c.z&&lord.builders.includes(p.id)&&live(p)&&p.raid&&!p.raid.exiting&&!p.path.length&&!p.stun&&!p.burning&&!p.shooting?.order&&!p.melee?.order);
}
/** TryFindNewTarget of a manned hostile mortar: half the time a random
 * colony building in range, otherwise the nearest threat (a standing
 * colonist) not under a thick roof. The burst begins after the warmup. */
function aimSiegeMortars644(w:World,lord:SiegeLord644,members:readonly Pawn[]):void {
  if(!members.length)return;
  const core=effectiveCore297(w);
  for(const s of siegeMortars644(w,lord)){
    const m=s.mortar404!;if(m.order||!m.shell||!m.barrelShots||core<m.cooldownUntilCore||s.emp||roofKindAt(w,s.z*w.width+s.x))continue;
    const op=siegeMortarOperator644(w,lord,s);if(!op)continue;
    let target:Cell|undefined;
    if(draw(w)<.5){const buildings=w.structures.filter(b=>playerStructure(w,b)&&mortarRange(s,b));
      if(buildings.length){const b=buildings[Math.floor(draw(w)*buildings.length)]!;target={x:b.x,z:b.z};}}
    if(!target){
      const threats=w.pawns.filter(p=>isColonist(p)&&live(p)&&mortarRange(s,p)&&roofKindAt(w,p.z*w.width+p.x)!=='natural-thick')
        .sort((a,b)=>distanceSquared(s,a)-distanceSquared(s,b)||a.id-b.id);
      if(threats[0])target={x:threats[0].x,z:threats[0].z};
    }
    if(target)m.order={pawnId:op.id,target,readyCore:core+MORTAR_WARMUP_404};
  }
}

/* ---------- the duties of a member ---------- */
const touches=(p:Cell,cells:readonly Cell[])=>cells.some(c=>Math.max(Math.abs(c.x-p.x),Math.abs(c.z-p.z))<=1)&&!cells.some(c=>c.x===p.x&&c.z===p.z);
const needs=(b:SiegeBlueprint644)=>siegeRecipe644(b).ingredients.map((ing,k)=>({item:ing.item as ItemId,left:ing.quantity-(b.delivered[k]??0),k})).filter(n=>n.left>0);
const carried=(w:World,p:Pawn,item:string)=>w.piles.find(q=>q.owner.type==='inventory'&&q.owner.pawnId===p.id&&q.item===item);
const goTo=(w:World,p:Pawn,target:Cell&{kind?:string;orientation?:number;footprint?:'standard'},allowTarget:boolean,exact:boolean,getBlocked:NavigationGrid,budget:SearchBudget,getLight:LightReader)=>{
  // A path toward an earlier goal is dropped (the job changed).
  const end=p.path.at(-1),reach=target.kind==='mortar'?2:1;
  if(end&&(end.x<target.x-reach||end.x>target.x+reach||end.z<target.z-reach||end.z>target.z+reach))p.path=[];
  moveToward(w,p,target as Cell,allowTarget,getBlocked,budget,exact,getLight);p.raid!.goal=p.path.at(-1)??null;
};
/** Take up to `want` units of a ground stack into the inventory. */
function pickUp(w:World,p:Pawn,pile:MaterialPile,want:number):void {
  const n=Math.min(want,pile.quantity);if(n<=0)return;
  const held=carried(w,p,pile.item);
  if(n===pile.quantity&&!held){assignPileOwner(pile,{type:'inventory',pawnId:p.id});delete markPileContentWrite379(pile).forbidden;return;}
  if(n===pile.quantity)w.piles=filterPileEntries(w.piles,q=>q!==pile);else markPileContentWrite379(pile).quantity-=n;
  if(held)markPileContentWrite379(held).quantity+=n;
  else appendPileEntries(w.piles,{id:w.nextId++,kind:pile.kind,item:pile.item,quantity:n,owner:{type:'inventory',pawnId:p.id},...freshRot(pile.item,w.tick)});
}
function useCarried(w:World,pile:MaterialPile,n:number):void {
  if(n>=pile.quantity)w.piles=filterPileEntries(w.piles,q=>q!==pile);else markPileContentWrite379(pile).quantity-=n;
}
const nearestGround=(w:World,p:Pawn,lord:SiegeLord644,item:string,radius:number)=>{
  let best:MaterialPile|undefined,bestD=Infinity;
  for(const q of w.piles){if(q.owner.type!=='ground'||q.item!==item||distanceSquared(q.owner,lord.spot)>radius*radius)continue;
    const d=distanceSquared(q.owner,p);if(d<bestD||d===bestD&&q.id<best!.id){best=q;bestD=d;}}
  return best;
};
/** JobGiver_Work for a builder (Construction only, within the flag radius):
 * deliver what it carries, finish a supplied frame, or fetch a resource. */
function buildWork(w:World,p:Pawn,lord:SiegeLord644,getBlocked:NavigationGrid,budget:SearchBudget,getLight:LightReader):boolean {
  if(!lord.blueprints.length)return false;
  // A job's walk goes on to its end (the job is kept until it is done).
  if(p.path.length&&p.raid!.goal){moveToward(w,p,p.raid!.goal,true,getBlocked,budget,false,getLight);return true;}
  const byDistance=[...lord.blueprints].sort((a,b)=>distanceSquared(a,p)-distanceSquared(b,p)||a.x-b.x||a.z-b.z);
  const site=(b:SiegeBlueprint644)=>({x:b.x,z:b.z,kind:b.kind,orientation:b.orientation,footprint:'standard' as const});
  const stop=()=>{p.path=[];p.raid!.goal=null;p.state='idle';return true;};
  // Deliver what it carries: to a blueprint it touches, else the nearest one needing it.
  const deliverable=byDistance.flatMap(b=>needs(b).flatMap(n=>{const held=carried(w,p,n.item);return held?[{b,n,held}]:[];}));
  const here=deliverable.find(d=>touches(p,footprint(d.b.kind,d.b.x,d.b.z)));
  if(here){const k=Math.min(here.n.left,here.held.quantity);here.b.delivered[here.n.k]=(here.b.delivered[here.n.k]??0)+k;useCarried(w,here.held,k);return stop();}
  if(deliverable[0]){goTo(w,p,site(deliverable[0].b),false,false,getBlocked,budget,getLight);return true;}
  // Finish a frame whose resources are all delivered.
  const supplied=byDistance.filter(b=>!needs(b).length);
  const frame=supplied.find(b=>touches(p,footprint(b.kind,b.x,b.z)));
  if(frame){
    stop();
    // JobDriver_ConstructFinishFrame: ConstructionSpeed x 1.7 a Core tick;
    // the sandbags and the mortar are passable, so nobody blocks them.
    const total=siegeRecipe644(frame).coreWork;
    frame.work=Math.min(total,frame.work+constructionSpeed(p)*SIEGE_CORE_644.workSpeedFactor*10);
    if(frame.work>=total)completeBlueprint(w,lord,frame);
    return true;
  }
  if(supplied[0]){goTo(w,p,site(supplied[0]),false,false,getBlocked,budget,getLight);return true;}
  // Fetch a resource still needed: a stack it touches, else the nearest one.
  const wanted=new Map<ItemId,number>();
  for(const b of lord.blueprints)for(const n of needs(b))wanted.set(n.item,(wanted.get(n.item)??0)+n.left);
  const radius=(lord.radius??14)+SIEGE_CORE_644.flagRadius;
  let best:MaterialPile|undefined,bestD=Infinity;
  for(const q of w.piles){
    if(q.owner.type!=='ground'||!wanted.has(q.item as ItemId)||distanceSquared(q.owner,lord.spot)>radius*radius)continue;
    const d=distanceSquared(q.owner,p);if(d<bestD||d===bestD&&q.id<best!.id){best=q;bestD=d;}
  }
  if(!best)return false;
  const at=best.owner as Cell;
  if(Math.max(Math.abs(at.x-p.x),Math.abs(at.z-p.z))<=1){pickUp(w,p,best,Math.min(wanted.get(best.item as ItemId)!,ITEM_DEFINITIONS[best.item].stackLimit));return stop();}
  goTo(w,p,{x:at.x,z:at.z},true,false,getBlocked,budget,getLight);return true;
}
function completeBlueprint(w:World,lord:SiegeLord644,b:SiegeBlueprint644):void {
  lord.blueprints=lord.blueprints.filter(o=>o!==b);
  const s:Structure={id:w.nextId++,kind:b.kind,x:b.x,z:b.z,orientation:b.kind==='mortar'?b.orientation:0,footprint:'standard',material:b.material,factionId:lord.factionId,
    ...b.kind==='mortar'?{mortar404:{...newMortar404()}}:{}} as Structure;
  appendStructureEntries(w,s);clearSnowForStructure(w,s);lord.built.push(s.id);
}
/** JobGiver_ManTurretsNearPoint (25 cells): a mortar wanting a shell or a
 * barrel is loaded by a builder carrying one (fetched from the camp's
 * stacks if need be); a free mortar is manned from its interaction cell. */
function manTurret(w:World,p:Pawn,lord:SiegeLord644,getBlocked:NavigationGrid,budget:SearchBudget,getLight:LightReader):boolean {
  const mortars=siegeMortars644(w,lord).filter(s=>distanceSquared(s,lord.spot)<=SIEGE_CORE_644.manTurretRadius**2)
    .sort((a,b)=>distanceSquared(a,p)-distanceSquared(b,p)||a.id-b.id);
  if(!mortars.length)return false;
  if(p.path.length&&p.raid!.goal){moveToward(w,p,p.raid!.goal,true,getBlocked,budget,false,getLight);return true;}
  const stop=()=>{p.path=[];p.raid!.goal=null;p.state='idle';return true;};
  const want=(s:Structure)=>!s.mortar404!.shell?SIEGE_SHELLS_644 as readonly string[]:s.mortar404!.barrelShots===0?[MORTAR_BARREL_404]:undefined;
  const heldFor=(items:readonly string[])=>w.piles.find(q=>q.owner.type==='inventory'&&q.owner.pawnId===p.id&&items.includes(q.item));
  // Load what it carries into a mortar that wants it.
  for(const s of mortars){
    const items=want(s),held=items&&heldFor(items);if(!held)continue;
    if(touches(p,footprintCells(s))||p.x===mortarContact404(s).x&&p.z===mortarContact404(s).z){
      if(held.item===MORTAR_BARREL_404)s.mortar404!.barrelShots=MORTAR_BARREL_SHOTS_404;else s.mortar404!.shell=held.item as MortarShell404;
      useCarried(w,held,1);return stop();
    }
    goTo(w,p,{x:s.x,z:s.z,kind:'mortar',orientation:s.orientation,footprint:'standard'},false,false,getBlocked,budget,getLight);return true;
  }
  const manned=(s:Structure)=>{const c=mortarContact404(s);return w.pawns.some(q=>q.id!==p.id&&lord.builders.includes(q.id)&&live(q)&&(q.x===c.x&&q.z===c.z||q.raid?.goal?.x===c.x&&q.raid.goal.z===c.z));};
  // Fetch a shell or a barrel a mortar wants (one carrier a mortar).
  for(const s of mortars){
    const items=want(s);if(!items)continue;
    if(w.pawns.some(q=>q.id!==p.id&&lord.builders.includes(q.id)&&live(q)&&w.piles.some(x=>x.owner.type==='inventory'&&x.owner.pawnId===q.id&&items.includes(x.item))))continue;
    let pile:MaterialPile|undefined;
    for(const item of items){const q=nearestGround(w,p,lord,item,SIEGE_CORE_644.manTurretRadius+(lord.radius??14));if(q&&(!pile||distanceSquared(q.owner as Cell,p)<distanceSquared(pile.owner as Cell,p)))pile=q;}
    if(!pile)continue;
    const at=pile.owner as Cell;
    if(Math.max(Math.abs(at.x-p.x),Math.abs(at.z-p.z))<=1){pickUp(w,p,pile,1);return stop();}
    goTo(w,p,{x:at.x,z:at.z},true,true,getBlocked,budget,getLight);return true;
  }
  // Man the nearest mortar nobody mans.
  for(const s of mortars){
    const c=mortarContact404(s);
    if(p.x===c.x&&p.z===c.z)return stop();
    if(manned(s))continue;
    goTo(w,p,c,true,true,getBlocked,budget,getLight);return true;
  }
  return false;
}
/** The siege Lord's duties for one member: TravelOrLeave to the camp, then
 * Build or Defend. False lets the ordinary controller act (the assault). */
export function processSiegeRaider644(w:World,p:Pawn,group:RaidGroup,getBlocked:NavigationGrid,budget:SearchBudget,getLight:LightReader):boolean {
  const lord=group.siege644;if(!lord||lord.toil==='assault'||!p.raid||p.raid.exiting)return false;
  if(lord.toil==='travel'){
    delete p.tactics;
    if(distanceSquared(p,lord.spot)>36)goTo(w,p,lord.spot,true,false,getBlocked,budget,getLight);
    else{p.path=[];p.raid.goal=null;p.state='idle';}
    return true;
  }
  const builder=lord.builders.includes(p.id);
  // Build: the work comes first, within the flag radius.
  if(builder&&!p.tactics?.targetId&&buildWork(w,p,lord,getBlocked,budget,getLight)){delete p.tactics;return true;}
  // JobGiver_AIDefendPoint around the camp: an engaged raider every tick,
  // the others probe for an enemy every 20 ticks; a probe without a target
  // leaves the walk it found.
  if(p.tactics||(w.tick+p.id)%20===0){
    const route=p.path,goal=p.raid.goal,cooldown=p.planCooldown;
    p.tactics??=newTactics();
    processTactics(w,p,getBlocked,budget,getLight,{center:lord.spot,radius:lord.radius??14});
    if(p.tactics?.targetId!==null&&p.tactics?.targetId!==undefined)return true;
    delete p.tactics;p.path=route;p.raid.goal=goal;p.planCooldown=cooldown;
  }
  if(builder&&manTurret(w,p,lord,getBlocked,budget,getLight))return true;
  // JobGiver_WanderNearDutyLocation (8 cells).
  if(distanceSquared(p,lord.spot)>64)goTo(w,p,lord.spot,true,false,getBlocked,budget,getLight);
  else{p.path=[];p.raid.goal=null;p.state='idle';}
  return true;
}

/** The new Lord, made once the raiders have arrived (MakeLordJob). */
export function newSiegeLord644(w:World,factionId:number,entry:Cell,points:number,next:()=>number):SiegeLord644 {
  const spot=findSiegePosition644(w,entry,next);
  let blueprintPoints=points*(.2+.1*next());if(blueprintPoints<60)blueprintPoints=60;
  const days=SIEGE_CORE_644.assaultDays[0]+(SIEGE_CORE_644.assaultDays[1]-SIEGE_CORE_644.assaultDays[0])*next();
  return {factionId,spot,points:Math.fround(blueprintPoints),assaultAfterCore:Math.floor(SIEGE_CORE_644.dayCore*days),toil:'travel',sinceCore:w.tick*10,blueprints:[],builders:[],built:[],harmSeen:0};
}
