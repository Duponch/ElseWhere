import {takeCombatDrug574} from './raider-gear-574.ts';
import {assistGroupOf482,assistMayFight482} from './assist-colony-state-482.ts';
import {distanceSquared} from './affiliation.ts';
import {combatTarget,hostileCandidates,hostileTarget,activeCombatThreat,isAnimalTarget,type LivingTarget} from './combat-target.ts';
import {automaticShotScore,chooseAutomaticTarget} from './automatic-targets.ts';
import {candidateAccess} from './candidate-access.ts';
import {clearShotSegment,findShotLine} from './combat-space.ts';
import {captureWorldShotGrid} from './combat-world.ts';
import {equippedWeapon} from './equipment-rules.ts';
import {healthRandom} from './health.ts';
import {meleeContact,meleePlaces} from './melee-space.ts';
import {meleeTools} from './melee-statistics.ts';
import {processMelee} from './melee.ts';
import {cancelMelee} from './melee-state.ts';
import {cancelShooting} from './shooting-state.ts';
import {shootingQueries,startAutonomousShot} from './shooting.ts';
import {firingPosition,tacticalClaims} from './tactical-positions.ts';
import {newTactics} from './tactics-state.ts';
import {wornShield396} from './shield-belt-396.ts';
import {rangedWeaponProfile} from './ranged-statistics.ts';
import {startTravel} from './movement.ts';
import {canStep} from './pathfinding.ts';
import {shiftActorPath297} from './actor-path-source-297.ts';
import {groupPawnInterval256} from './group-core-cadence-256.ts';
import type {LightReader} from './light-environment.ts';
import type {NavigationGrid,SearchBudget} from './work-planner.ts';
import type {Pawn,World} from './types.ts';

const EMPTY:ReadonlySet<number>=new Set();
/** Only this original's live hunt Lord grants the additional animal authority. */
const hunting=(w:World,p:Pawn)=>w.schemaVersion>=482&&p.assist482!==undefined&&!p.prisoner&&!p.mental?.crisis&&assistGroupOf482(w,p)?.phase==='hunt';
const clear=(p:Pawn)=>{cancelShooting(p);cancelMelee(p);delete p.tactics;p.path=[];};
const reviewAt=(w:World,melee:boolean)=>w.tick*10+(melee?360:450)+Math.floor(healthRandom(w)*(melee?121:101));

/** No visibility/range requirement for the Lord's strategic enemy destination.
 * This is intent only; the owner still requests an ordinary physical route. */
export function assistPursuitTarget482(w:World,p:Pawn):LivingTarget|undefined {
 if(!hunting(w,p))return;
 let nearest:LivingTarget|undefined,distance=Infinity;
 const carried=shootingQueries(w).carried;
 for(const candidate of hostileCandidates(w,p)){
  if(isAnimalTarget(candidate)?candidate.domestic:carried(candidate.id))continue;
  const d=distanceSquared(p,candidate);
  if(d<distance||d===distance&&candidate.id<nearest!.id){nearest=candidate;distance=d;}
 }
 return nearest;
}

function acquire(w:World,p:Pawn,range:number,blocked:Uint8Array,defense?:{x:number;z:number}):LivingTarget|undefined {
 const candidates=hostileCandidates(w,p).filter(t=>distanceSquared(p,t)<=65**2&&(!isAnimalTarget(t)||!t.domestic)&&(!defense||distanceSquared(defense,t)<=28**2))
  .sort((a,b)=>distanceSquared(p,a)-distanceSquared(p,b)||a.id-b.id);
 if(!candidates.length)return;
 const queries=shootingQueries(w,()=>captureWorldShotGrid(w,{minX:p.x-68,minZ:p.z-68,maxX:p.x+68,maxZ:p.z+68}));
 const visible=candidates.filter(t=>!queries.carried(t.id)&&clearShotSegment(queries.grid(),p,t));
 // A touching enemy interrupts aiming through the same shared melee system.
 const adjacent=visible.filter(t=>Math.abs(p.x-t.x)<=1&&Math.abs(p.z-t.z)<=1&&meleeContact(w,p,t,blocked)).sort((a,b)=>a.id-b.id)[0];
 if(adjacent&&meleeTools(w,p).length)return adjacent;
 if(range){
  const shots=visible.flatMap(target=>{
   const line=findShotLine(queries.grid(),p,{cell:target,leans:!isAnimalTarget(target)&&!['sleeping','resting'].includes(target.state)},range);
   return line.ok?[{target,score:automaticShotScore(w,p,target,queries.grid(),line.from,line.to,queries.carried)}]:[];
  });
  const selected=chooseAutomaticTarget(shots,()=>healthRandom(w));if(selected)return selected;
 }
 let reach:ReturnType<typeof candidateAccess>|undefined;
 for(const target of visible){reach??=candidateAccess(w,p,blocked,EMPTY);if(meleePlaces(w,p,target).some(c=>reach!.has(c.z*w.width+c.x)))return target;}
 return;
}

/** Called after the captured movement edge. A false result leaves navigation
 * to the Lord owner; no empty tactics record may claim its strategic path. */
export function processAssistCombat482(w:World,p:Pawn,getBlocked:NavigationGrid,budget:SearchBudget,getLight:LightReader):boolean {
 if(w.schemaVersion<482||!assistMayFight482(w,p))return false;
 const group=assistGroupOf482(w,p)!,defense=group.phase==='defend'?(group.defense??group.fallback):undefined;
 if(p.melee?.strike||p.shooting?.stance?.phase==='cooldown'){p.state='idle';return true;}
 // Schema 574: HuntEnemiesIndividual heads with JobGiver_TakeCombatEnhancingDrug.
 if(takeCombatDrug574(w,p,()=>true))return true;
 const weapon=equippedWeapon(w,p),queries=shootingQueries(w);
 const range=weapon?.weapon&&!p.equipmentDropPending&&queries.body(p).capacities.manipulation>0&&!wornShield396(w,p)?rangedWeaponProfile(weapon.item,weapon.weapon.quality)?.range??0:0;
 let t=p.tactics,target=t?.targetId?combatTarget(w,t.targetId):undefined;
 if(target&&(!hostileTarget(p,target,w)||!activeCombatThreat(target)||distanceSquared(p,target)>72**2||isAnimalTarget(target)&&target.domestic||!isAnimalTarget(target)&&queries.carried(target.id)||defense&&distanceSquared(defense,target)>28**2))target=undefined;
 if(t&&!target){clear(p);t=undefined;}
 if(!target||t&&w.tick*10>=t.reviewAtCore&&budget.remaining&&!p.planCooldown){
  if(!budget.remaining||p.planCooldown)return !!target;
  budget.remaining--;p.planCooldown=20;
  const reviewed=acquire(w,p,range,getBlocked(),defense)??target;
  if(!reviewed){if(t)clear(p);p.planCooldown=0;return false;}
  if(!t||reviewed.id!==t.targetId){if(t)clear(p);else p.path=[];p.tactics=t=newTactics();}
  else if(p.melee&&range&&!meleeContact(w,p,reviewed,getBlocked())){cancelMelee(p);p.path=[];t.post=null;}
  target=reviewed;t.targetId=target.id;t.reviewAtCore=reviewAt(w,!range);p.planCooldown=0;
 }
 if(!target||!t)return false;
 if(p.melee){processMelee(w,p,getBlocked,budget,getLight);return true;}
 const adjacent=Math.abs(p.x-target.x)<=1&&Math.abs(p.z-target.z)<=1&&meleeContact(w,p,target,getBlocked());
 if(!range||adjacent){
  if(!meleeTools(w,p).length){clear(p);p.planCooldown=20;return false;}
  cancelShooting(p);p.path=[];t.post=null;p.melee={order:{targetId:target.id,startedDowned:false},strike:null};
  processMelee(w,p,getBlocked,budget,getLight);return true;
 }
 if(p.shooting)return true;
 if(!p.path.length){
  if(t.post&&distanceSquared(p,t.post)===0&&startAutonomousShot(w,p,target,queries))return true;
  if(!budget.remaining||p.planCooldown){p.state='idle';return true;}
  budget.remaining--;p.planCooldown=20;
  const r=Math.ceil(range)+3,grid=captureWorldShotGrid(w,{minX:Math.min(p.x-3,target.x-r),minZ:Math.min(p.z-3,target.z-r),maxX:Math.max(p.x+3,target.x+r),maxZ:Math.max(p.z+3,target.z+r)});
  const position=firingPosition(w,p,target,range,grid,getBlocked());
  if(!position){t.post=null;p.state='idle';return true;}
  t.post=position.post;p.path=position.path;p.planCooldown=0;
  if(!p.path.length){startAutonomousShot(w,p,target,shootingQueries(w,()=>grid));p.state='idle';return true;}
 }
 const next=p.path[0];
 if(next){
  if(!canStep(w,p,next,getBlocked(),EMPTY)||t.post&&tacticalClaims(w,p).has(t.post.z*w.width+t.post.x)){p.path=[];t.post=null;p.planCooldown=4;p.state='idle';return true;}
  p.state='moving';if(startTravel(w,p,next,getLight))shiftActorPath297(p.path);
 }
 return true;
}

/** Schema 570: an ally hunting or defending walks its route on a Goto from
 * JobGiver_AIGotoNearestHostile, which expires on Core's distance curve while
 * enemies are near (see reviewRaiderRoute570): it reviews its target on that
 * cadence instead of at the end of its route, and stops to fight. */
export function reviewAssistRoute570(w:World,p:Pawn,getBlocked:NavigationGrid,budget:SearchBudget):void {
 if(w.schemaVersion<570||p.tactics||!p.path.length||p.melee||p.shooting||!budget.remaining||!assistMayFight482(w,p))return;
 const group=assistGroupOf482(w,p);
 if(!group||group.phase!=='hunt'&&group.phase!=='defend')return;
 const defense=group.phase==='defend'?(group.defense??group.fallback):undefined;
 let best=Infinity,nearest:LivingTarget|undefined;
 for(const t of hostileCandidates(w,p)){const d=distanceSquared(p,t);if(d<best){best=d;nearest=t;}}
 if(!nearest||best>34**2)return;
 const manhattan=Math.abs(Math.round(nearest.x)-Math.round(p.x))+Math.abs(Math.round(nearest.z)-Math.round(p.z));
 const interval=Math.trunc(manhattan<=50?30+manhattan*1.8:manhattan<=100?120+(manhattan-50)*9.6:600);
 if(!groupPawnInterval256(p.id,w.tick*10,interval,10))return;
 budget.remaining--;
 const weapon=equippedWeapon(w,p),queries=shootingQueries(w);
 const range=weapon?.weapon&&!p.equipmentDropPending&&queries.body(p).capacities.manipulation>0&&!wornShield396(w,p)?rangedWeaponProfile(weapon.item,weapon.weapon.quality)?.range??0:0;
 const target=acquire(w,p,range,getBlocked(),defense);
 if(!target)return;
 const t=p.tactics=newTactics();t.targetId=target.id;t.reviewAtCore=reviewAt(w,!range);
 p.path=[];
}
