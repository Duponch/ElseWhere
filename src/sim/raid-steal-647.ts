/** Schema 647: LordJob_Steal attached to a home assault (raid-assault-647.ts).
 * Trigger_HighValueThingsAround sends the Lord into LordToil_StealCover; its
 * members receive the Steal duty (JobGiver_Steal, then JobGiver_ExitMapBest)
 * when an item worth stealing lies near and they are not in dangerous
 * combat; after 1200 ticks without recent harm the cover ends and every
 * member steals or leaves. A thief walks to the item, takes it in hand
 * (the stack, at most what it can carry) and walks out by the map edge; downed
 * or killed, it drops the item. Adaptation: the stolen item is held in the
 * thief's inventory rather than its carry tracker, so it leaves with the
 * raider's gear and drops with its inventory (Pawn.DropAndForbidEverything). */
import {knownPileValue} from './colony-wealth.ts';
import {carryingCapacity379,itemVolume379} from './carry-quantity-379.ts';
import {appendPileEntries,splicePileEntries} from './pile-identity-directory.ts';
import {assignPileOwner} from './pile-index.ts';
import {markPileContentWrite379} from './ordinary-pile-source-379.ts';
import {copyPileCondition} from './pile-condition.ts';
import {refreshStock} from './materials.ts';
import {candidateAccess} from './candidate-access.ts';
import {blockedCells} from './pathfinding.ts';
import {isPassageDoor} from './door-rules.ts';
import {hiveDoorFreePassage256} from './cave-hive-closewalk-256.ts';
import {pawnBody} from './health-rules.ts';
import {kidnapDangerousCombat261} from './caravan-kidnap-lord-261.ts';
import {tutorialMode347} from './game-profile.ts';
import {dropTrashJob581,cancelMelee} from './melee-state.ts';
import {cancelShooting} from './shooting-state.ts';
import {moveToward} from './travel.ts';
import {assaultToil647,raidAssault647} from './raid-assault-647.ts';
import {raidGroup261} from './temp-map-raids-261.ts';
import type {RaidGroup} from './raid-state.ts';
import type {MaterialPile,Pawn,World} from './types.ts';
import type {NavigationGrid,SearchBudget} from './work-planner.ts';
import type {LightReader} from './light-environment.ts';

/** LordToil_StealCover's toil, its Steal duties and their ExitMapBest jobs (200 ticks). */
export interface StealLord647 {phase:'cover'|'take';enteredAtCore:number;dutyIds:number[];exitJobs:{pawnId:number;untilCore:number}[]}
/** JobDriver_Steal: the item (a ground pile while approaching, the pile held
 * in the thief's inventory while carrying) and the count taken (Job.count). */
export interface RaidSteal647 {pileId:number;count:number;phase:'approach'|'carry'}

/** StealAIUtility.MinMarketValueToTake. */
export const STEAL_MIN_VALUE_647=320;
/** StealAIUtility and JobGiver_Steal radii. */
export const STEAL_RADIUS_INITIAL_647=7,STEAL_RADIUS_ONGOING_647=12;
/** Trigger_HighValueThingsAround and Trigger_TicksPassedAndNoRecentHarm, in Core ticks. */
export const STEAL_CHECK_CORE_647=120,STEAL_HARM_CORE_647=300,STEAL_COVER_CORE_647=1200,STEAL_REVIEW_CORE_647=181,STEAL_EXIT_JOB_CORE_647=200;

/** StealAIUtility.GetValue: MarketValue × stackCount. Corpses are not taken here. */
export function stealValue647(w:World,pile:MaterialPile):number {
  if(pile.owner.type!=='ground'||pile.kind==='corpse'||pile.kind==='mech-corpse'||pile.corpse)return 0;
  return knownPileValue(pile,w.schemaVersion,w.tick)??0;
}
/** One NoPassClosedDoors reach of a thief, shared by thieves of the same area
 * within one decision (the grid and the flood are built once). */
export interface StealReach647 {has(index:number):boolean;edge:boolean}
export function stealReach647(w:World,p:Pawn,cache?:Map<number,StealReach647>):StealReach647 {
  const start=p.z*w.width+p.x;
  if(cache)for(const r of cache.values())if(r.has(start))return r;
  const grid=blockedCells(w,true);for(const s of w.structures)if(isPassageDoor(s.kind)&&!hiveDoorFreePassage256(w,s))grid[s.z*w.width+s.x]=1;
  const access=candidateAccess(w,p,grid,new Set(),true);
  let edge=false;for(let x=0;x<w.width&&!edge;x++)edge=access.has(x)||access.has((w.height-1)*w.width+x);for(let z=1;z<w.height-1&&!edge;z++)edge=access.has(z*w.width)||access.has(z*w.width+w.width-1);
  const reach={has:(i:number)=>access.has(i),edge};cache?.set(start,reach);return reach;
}
const taken=(w:World,thief:Pawn,pileId:number):boolean=>w.pawns.some(q=>q!==thief&&q.raid?.steal647?.pileId===pileId);
/** StealAIUtility.TryFindBestItemToSteal: the most valuable reachable item
 * within `maxDist`, not burning, not taken by another thief, worth at least 320. */
export function findStealTarget647(w:World,thief:Pawn,maxDist:number,disallowed:ReadonlySet<number>=new Set(),cache?:Map<number,StealReach647>):MaterialPile|undefined {
  if(pawnBody(thief).capacities.manipulation<=0)return;
  const max2=maxDist*maxDist;let candidates:{pile:MaterialPile;value:number;d:number}[]|undefined;
  const burning=w.fires?.items.length?new Set(w.fires.items.map(f=>f.z*w.width+f.x)):undefined;
  for(const pile of w.piles){
    const o=pile.owner;if(o.type!=='ground')continue;
    const dx=o.x-thief.x,dz=o.z-thief.z,d=dx*dx+dz*dz;if(d>max2)continue;
    if(disallowed.has(pile.id)||burning?.has(o.z*w.width+o.x)||taken(w,thief,pile.id))continue;
    const value=stealValue647(w,pile);if(value<STEAL_MIN_VALUE_647)continue;
    (candidates??=[]).push({pile,value,d});
  }
  if(!candidates)return;
  const reach=stealReach647(w,thief,cache);if(!reach.edge)return;
  candidates.sort((a,b)=>b.value-a.value||a.d-b.d||a.pile.id-b.pile.id);
  return candidates.find(c=>{const o=c.pile.owner as {x:number;z:number};return reach.has(o.z*w.width+o.x);})?.pile;
}
const lordMembers=(w:World,a:RaidGroup):Pawn[]=>a.members.flatMap(id=>{const p=w.pawns.find(p=>p.id===id&&p.raid?.group===a.id&&!p.prisoner&&p.state!=='dead');return p?[p]:[];});
/** Trigger_HighValueThingsAround: every 120 ticks of the assault toil, no
 * harm for 300 ticks, and the summed best items of the members exceed the
 * Lord's threshold. */
export function stealTriggered647(w:World,a:RaidGroup):boolean {
  const l=a.assault647,core=w.tick*10;if(!l||!assaultToil647(a)||core%STEAL_CHECK_CORE_647!==0||tutorialMode347(w))return false;
  if(core-l.lastPawnHarmCore<=STEAL_HARM_CORE_647)return false;
  const members=lordMembers(w,a).filter(p=>p.state!=='downed');
  // A cheap bound first: nothing worth 320 near any member, no flood at all.
  if(!members.some(p=>w.piles.some(pile=>pile.owner.type==='ground'&&(pile.owner.x-p.x)**2+(pile.owner.z-p.z)**2<=STEAL_RADIUS_INITIAL_647**2&&stealValue647(w,pile)>=STEAL_MIN_VALUE_647)))return false;
  const chosen=new Set<number>(),cache=new Map<number,StealReach647>();let total=0;
  for(const p of members){const item=findStealTarget647(w,p,STEAL_RADIUS_INITIAL_647,chosen,cache);if(item){total+=stealValue647(w,item);chosen.add(item.id);}}
  return total>l.stealThreshold;
}
function interruptDuty(p:Pawn):void {if(p.raid?.steal647||p.raid?.kidnap261)return;cancelMelee(p);cancelShooting(p);dropTrashJob581(p);delete p.tactics;p.path=[];p.planCooldown=0;if(p.raid){p.raid.goal=null;delete p.raid.sap638;}}
/** UpdateAllDuties (all) or the 181-tick review of the AssaultColony members. */
function stealDuties(w:World,l:StealLord647,members:Pawn[],all:boolean):void {
  const chosen=new Set<number>(),cache=new Map<number,StealReach647>();
  for(const p of members){
    if(p.state==='downed')continue;
    if(!all&&l.dutyIds.includes(p.id))continue;
    const own=p.raid?.steal647,target=l.phase==='take'?undefined:own?.phase==='carry'?undefined:findStealTarget647(w,p,STEAL_RADIUS_INITIAL_647,chosen,cache);
    const admit=l.phase==='take'||own?.phase==='carry'||!!target&&!kidnapDangerousCombat261(w,p);
    if(admit){if(!l.dutyIds.includes(p.id)){l.dutyIds.push(p.id);interruptDuty(p);}if(target)chosen.add(target.id);}
    else if(all){l.dutyIds=l.dutyIds.filter(id=>id!==p.id);}
  }
}
/** The Lord's steal subgraph, once per tick of the group. */
export function advanceStealLord647(w:World,a:RaidGroup):'started'|undefined {
  const l=a.assault647;if(!l||a.phase!=='assault'||!raidAssault647(w.schemaVersion))return;
  const core=w.tick*10;
  if(!l.steal647){
    if(!stealTriggered647(w,a))return;
    l.steal647={phase:'cover',enteredAtCore:core,dutyIds:[],exitJobs:[]};
    stealDuties(w,l.steal647,lordMembers(w,a),true);return 'started';
  }
  const s=l.steal647,members=lordMembers(w,a);
  s.dutyIds=s.dutyIds.filter(id=>members.some(p=>p.id===id&&p.state!=='downed'));
  s.exitJobs=s.exitJobs.filter(j=>s.dutyIds.includes(j.pawnId));
  if(s.phase==='cover'){
    if(core-s.enteredAtCore>=STEAL_COVER_CORE_647&&core-l.lastPawnHarmCore>=STEAL_HARM_CORE_647){s.phase='take';s.enteredAtCore=core;stealDuties(w,s,members,true);}
    else if(Math.floor(core/STEAL_REVIEW_CORE_647)!==Math.floor((core-10)/STEAL_REVIEW_CORE_647))stealDuties(w,s,members,false);
  }
  return;
}
const lordOf=(w:World,p:Pawn)=>{const a=raidGroup261(w,p.raid?.group);return a?.assault647?.steal647&&a.phase==='assault'?a.assault647.steal647:undefined;};
/** The Steal duty's think tree: JobGiver_Steal (radius 12), else
 * JobGiver_ExitMapBest for 200 ticks. */
export function processStealDuty647(w:World,p:Pawn):'exit'|'steal'|'none' {
  const l=lordOf(w,p),r=p.raid;if(!l||!r||!l.dutyIds.includes(p.id))return 'none';
  if(r.steal647)return 'steal';
  const core=w.tick*10,exit=l.exitJobs.find(j=>j.pawnId===p.id);if(exit&&exit.untilCore>core)return 'exit';
  if(exit){l.exitJobs=l.exitJobs.filter(j=>j!==exit);r.exiting=false;r.goal=null;p.path=[];}
  const item=findStealTarget647(w,p,STEAL_RADIUS_ONGOING_647);
  if(item&&!kidnapDangerousCombat261(w,p)){
    // Job.count: Min(stackCount, (int)(CarryingCapacity / VolumePerUnit)).
    const count=Math.min(item.quantity,Math.floor(Math.fround(carryingCapacity379(p)/itemVolume379(item.item))));
    if(count>=1){dropTrashJob581(p);cancelMelee(p);cancelShooting(p);delete p.tactics;delete r.sap638;p.path=[];p.planCooldown=0;r.goal=null;r.steal647={pileId:item.id,count,phase:'approach'};return 'steal';}
  }
  dropTrashJob581(p);r.exiting=true;l.exitJobs.push({pawnId:p.id,untilCore:core+STEAL_EXIT_JOB_CORE_647});return 'exit';
}
const carried=(w:World,p:Pawn)=>{const id=p.raid?.steal647?.phase==='carry'?p.raid.steal647.pileId:undefined;return id===undefined?undefined:w.piles.find(i=>i.id===id&&i.owner.type==='inventory'&&i.owner.pawnId===p.id);};
/** JobDriver_Steal: go to the item, take it, carry it out by the map edge. */
export function processPhysicalSteal647(w:World,p:Pawn,getBlocked:NavigationGrid,budget:SearchBudget,getLight:LightReader):'none'|'handled'|'exit' {
  const r=p.raid,t=r?.steal647;if(!r||!t)return 'none';
  const end=()=>{delete r.steal647;r.goal=null;r.exiting=false;p.path=[];p.planCooldown=0;};
  if(t.phase==='carry'){
    if(!carried(w,p)){end();return 'handled';}
    r.exiting=true;return 'exit';
  }
  // The Lord left its steal toil (withdrawal): the approach ends, the exit goes on.
  if(!lordOf(w,p)){delete r.steal647;r.goal=null;p.path=[];p.planCooldown=0;return 'none';}
  const pile=w.piles.find(i=>i.id===t.pileId);
  if(!pile||pile.owner.type!=='ground'||p.state==='downed'||p.state==='dead'){end();return 'handled';}
  if(p.moveCooldown>0||(p.motion?.end??0)>w.tick)return 'handled';
  const o=pile.owner;
  if(p.x!==o.x||p.z!==o.z){moveToward(w,p,{x:o.x,z:o.z},true,getBlocked,budget,true,getLight);r.goal=p.path.at(-1)??null;if(!p.path.length&&p.planCooldown===0){end();return 'handled';}return 'handled';}
  // Take the count in hand: the whole pile, or a split of it.
  const count=Math.min(t.count,pile.quantity);if(count<1){end();return 'handled';}
  const single=pile.kind==='weapon'||pile.kind==='apparel'||pile.kind==='book'||pile.kind==='unfinished'||pile.kind==='ai-core'||pile.item==='ai-core';
  let held=pile.id;
  if(single||count>=pile.quantity){assignPileOwner(pile,{type:'inventory',pawnId:p.id});}
  else {
    if(!Number.isSafeInteger(w.nextId+1)){end();return 'handled';}
    markPileContentWrite379(pile).quantity-=count;
    if(!pile.quantity)splicePileEntries(w.piles,w.piles.indexOf(pile),1);
    held=w.nextId++;
    appendPileEntries(w.piles,{id:held,kind:pile.kind,item:pile.item,quantity:count,owner:{type:'inventory',pawnId:p.id},...copyPileCondition(pile)});
  }
  refreshStock(w);
  t.pileId=held;t.phase='carry';r.exiting=true;r.goal=null;p.path=[];p.planCooldown=0;
  return 'exit';
}
/** The carried item of a thief at the map edge, exported with its gear. */
export function stolenCargo647(w:World,p:Pawn):MaterialPile|undefined {
  return p.raid?.steal647?.phase==='carry'?carried(w,p):undefined;
}
