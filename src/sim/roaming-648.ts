import {forgetLocalActorBed256} from './actor-bed-local-256.ts';
import {interruptAnimalHaul282} from './animal-hauling-282.ts';
import {roamMtbDays304} from './animal-idle-wander-304.ts';
import {PEN_ANIMALS} from './animal-pens.ts';
import {pawnServesAnimal} from './animal-rest-state.ts';
import {animalSpecies} from './animal-species.ts';
import {formingCaravanAnimalIds566} from './forming-caravan-566.ts';
import {interruptWork} from './interrupted-cargo.ts';
import {orderedTargetClaimant378} from './order-types.ts';
import {actualAnimalName256} from './starting-pet-state-256.ts';
import type {Cell,World} from './types.ts';
import type {WildAnimal} from './wildlife-state.ts';

/* Schema 648: tame roamers wander off the map (Core 1.6.4871).
 * - ThinkNode_ChancePerDay_Roam, in the tame animal branch after mating and
 *   nuzzling: at most one try per 2 500 ticks, Rand.MTBEventOccurs(roamMtbDays
 *   x 24 h, 2 500, 2 500) seeded by the animal and the hour.
 * - MentalStateWorker_Roaming.CanRoamNow: spawned on the player's home map,
 *   from tick 300 000 (day 5), a roamer of the player's faction, not roped,
 *   not in its roaming cooldown (Pawn_MindState.InRoamingCooldown: 30 000
 *   ticks after the last roam ended or after its taming), able to reach the
 *   map edge (fences block a roamer, so a closed pen keeps it).
 * - MentalState_Roaming: PreStart sends MessageRoamerLeaving (ThreatSmall);
 *   each tick the exit spot (RCellFinder.TryFindRandomExitSpot: 40 tries of a
 *   random cell moved to a random side) is kept while reachable, else drawn
 *   again, else the state ends; roped, the state ends; within 12 cells of the
 *   spot a wait of 7 000~8 000 ticks begins; after it, or 60 000 ticks after
 *   the start, the animal leaves the map. PostEnd starts the cooldown.
 * - The roaming subtree: urgent food and very tired rest first, then 50 %
 *   JobGiver_WanderAnywhere (radius 7), else JobGiver_WanderNearRoamingExit
 *   (radius 12 around the spot), both 125~200 ticks between wanders, else
 *   JobGiver_ExitMapBest.
 * - Pawn.ExitMap: an animal leaving on its own is lost to the colony.
 * Adaptations (stated in the note): the spot is checked hourly and when a walk
 * fails, not every tick; the walks keep the animal's allowed area and the
 * colony walking speed (no Amble); the chance uses our own hour hash. */
export const ROAM_SCHEMA_648=648;
export const isRoamSchema648=(version:unknown):boolean=>Number(version)>=ROAM_SCHEMA_648;
export const ROAM_CHECK_CORE_648=2500,ROAM_GRACE_CORE_648=300000,ROAM_COOLDOWN_CORE_648=30000;
export const ROAM_WANDER_RADIUS_648=12,ROAM_ANYWHERE_RADIUS_648=7,ROAM_MAX_CORE_648=60000;
export const ROAM_EDGE_WAIT_MIN_648=7000,ROAM_EDGE_WAIT_MAX_648=8000,ROAM_WAIT_MIN_648=125,ROAM_WAIT_MAX_648=200;
const EXIT_SPOT_TRIES=40;

/** Saved on the domestic record: the hourly try, the cooldown start and, while
 * roaming, the start, the exit spot and the edge wait (MentalState_Roaming). */
export interface Roam648 {tryCore?:number;cooldownCore?:number;startCore?:number;exit?:Cell;waitCore?:number}
export const roaming648=(a:Pick<WildAnimal,'domestic'>):boolean=>a.domestic?.roam648?.startCore!==undefined;
export const roamingAnimalIds648=(w:World):number[]=>(w.wildlife?.animals??[]).filter(a=>a.state!=='dead'&&roaming648(a)).map(a=>a.id);

/** Map.IsPlayerHome: the colony's settlement map. */
export function playerHomeMap648(w:World):boolean {
  const campaign=w.campaignMap;
  if(!campaign)return true;
  if(campaign.revision!==2)return campaign.active==='home';
  const current=campaign.maps.find(map=>map.id===campaign.activeMapId);
  return !current||current.kind==='settlement';
}
/** Rand.MTBEventOccurs(mtbHours, 2500, 2500) under the animal's hour seed. */
export function roamHourChance648(seed:number,id:number,core:number,mtbHours:number):boolean {
  let h=(seed^Math.imul(id,0x85ebca6b)^Math.imul(Math.floor(core/2500),0xc2b2ae35)^0x648a0e)>>>0;
  h^=h>>>16;h=Math.imul(h,0x7feb352d);h^=h>>>15;h=Math.imul(h,0x846ca68b);h^=h>>>16;
  return (h>>>0)/0x100000000<1/mtbHours;
}
const message=(w:World,text:string):void=>{w.events.push({tick:w.tick,type:'need',message:text});if(w.events.length>80)w.events.splice(0,w.events.length-80);};
const nameOf=(a:WildAnimal):string=>actualAnimalName256(a)??animalSpecies(a.species).label;
const roamer=(a:WildAnimal):boolean=>PEN_ANIMALS.includes(a.species)&&(roamMtbDays304(a.species)??0)>0;
const inCooldown=(a:WildAnimal,core:number):boolean=>{
  const last=Math.max(a.domestic!.roam648?.cooldownCore??-Infinity,a.domestic!.since*10);
  return last+ROAM_COOLDOWN_CORE_648>core;
};
const edgeCell=(w:World,c:Cell):boolean=>c.x===0||c.z===0||c.x===w.width-1||c.z===w.height-1;
export interface RoamReach648 {canReach(c:Cell):boolean;release?():void}
/** RCellFinder.TryFindRandomExitSpot. */
export function findRoamExit648(w:World,reach:RoamReach648,random:()=>number):Cell|undefined {
  for(let i=0;i<EXIT_SPOT_TRIES;i++){
    const c={x:Math.floor(random()*w.width),z:Math.floor(random()*w.height)},side=Math.floor(random()*4);
    if(side===0)c.x=0;else if(side===1)c.x=w.width-1;else if(side===2)c.z=0;else c.z=w.height-1;
    if(reach.canReach(c))return c;
  }
}
/** MentalState.RecoverFromState then MentalState_Roaming.PostEnd. */
export function endRoaming648(w:World,a:WildAnimal):void {
  const roam=a.domestic?.roam648;if(!roam||roam.startCore===undefined)return;
  a.domestic!.roam648={...roam.tryCore===undefined?{}:{tryCore:roam.tryCore},cooldownCore:w.tick*10};
  if(a.wander)delete a.wander.job;
}
/** Pawn_RopeTracker: a roamer roped by a handler (past the approach) or tied
 * to a spot recovers (MentalState_Roaming.MentalStateTick). Every tick, for
 * the roaming animals only. */
export function reconcileRoaming648(w:World,a:WildAnimal):void {
  if(!roaming648(a))return;
  if(a.domestic!.rope643||a.state==='dead'||w.pawns.some(p=>p.animalHandling?.kind==='lead'&&p.animalHandling.phase!=='approach'
    &&(p.animalHandling.ropees??[p.animalHandling.animalId]).includes(a.id)))endRoaming648(w,a);
}

export interface RoamStartServices648 {
  readonly roped:boolean;
  takeSearch():boolean;
  /** One reachability search from the animal (fences block a roamer). */
  reach():RoamReach648;
  random():number;
}
/** ThinkNode_ChancePerDay_Roam then JobGiver_StartRoaming. */
export function tryStartRoaming648(w:World,a:WildAnimal,s:RoamStartServices648):boolean {
  const d=a.domestic;
  if(!isRoamSchema648(w.schemaVersion)||!d||roaming648(a)||!roamer(a)||a.state==='dead'||a.state==='downed')return false;
  const core=w.tick*10,mtb=roamMtbDays304(a.species)!*24,roam=d.roam648;
  if(roam?.tryCore!==undefined&&core<roam.tryCore+ROAM_CHECK_CORE_648)return false;
  d.roam648={...roam,tryCore:core};
  if(!roamHourChance648(w.seed,a.id,core,mtb))return false;
  // CanRoamNow.
  if(!playerHomeMap648(w)||core<ROAM_GRACE_CORE_648||s.roped||d.rope643||inCooldown(a,core)
    ||formingCaravanAnimalIds566(w)?.has(a.id)||!s.takeSearch())return false;
  const reach=s.reach();
  try{
    // CanReachMapEdge, then the state's first exit spot.
    const exit=findRoamExit648(w,reach,s.random);
    if(!exit)return false;
    d.roam648={tryCore:core,...d.roam648?.cooldownCore===undefined?{}:{cooldownCore:d.roam648.cooldownCore},startCore:core,exit};
  }finally{reach.release?.();}
  if(a.wander)delete a.wander.job;
  a.path=[];if(!a.motion||a.motion.end<=w.tick)a.state='idle';a.nextDecision=w.tick;
  message(w,`${nameOf(a)} part en errance ! Sans un dresseur pour le ramener à un enclos au bout d’une corde, l’animal quittera la carte.`);
  return true;
}

export interface RoamServices648 {
  readonly roped:boolean;
  readonly urgentFood:boolean;
  readonly veryTired:boolean;
  takeSearch():boolean;
  reach():RoamReach648;
  random():number;
  /** JobGiver_ExitMapBest: the route to the nearest reachable edge. */
  exitRoute():Cell[]|undefined;
  /** The wander node, with the given root and radius. */
  wander(root:()=>{root:Cell;radius:number}):void;
  move():void;
  depart():void;
}
/** The roaming animal's turn. 'needs' gives it back to the ordinary needs
 * (urgent food, very tired rest, a meal or sleep in progress). */
export function processRoaming648(w:World,a:WildAnimal,s:RoamServices648):'handled'|'needs'|'ended' {
  const roam=a.domestic?.roam648;
  if(!roam||roam.startCore===undefined)return 'ended';
  if(s.roped||a.domestic!.rope643){endRoaming648(w,a);return 'ended';}
  if(a.state==='downed'||a.state==='dead')return 'handled';
  if(a.meal||a.state==='eating'||a.state==='sleeping'||s.urgentFood||s.veryTired)return 'needs';
  const core=w.tick*10,job=a.wander?.job;
  const pick=()=>{const exit=roam.exit??a;return s.random()<.5?{root:{x:a.x,z:a.z},radius:ROAM_ANYWHERE_RADIUS_648}:{root:{x:exit.x,z:exit.z},radius:ROAM_WANDER_RADIUS_648};};
  // A walk of the wander node, or the walk off the map, in progress.
  if(job?.kind==='goto'&&a.path.length){s.wander(pick);return 'handled';}
  if(!job&&a.path.length){s.move();return 'handled';}
  if(a.nextDecision>w.tick||a.motion&&a.motion.end>w.tick)return 'handled';
  if(roam.waitCore!==undefined&&core>roam.waitCore||core-roam.startCore>ROAM_MAX_CORE_648){
    // ShouldExitMapNow: JobGiver_ExitMapBest, then Pawn.ExitMap at the edge.
    if(a.wander)delete a.wander.job;
    if(edgeCell(w,a)){s.depart();return 'handled';}
    if(!s.takeSearch())return 'handled';
    const path=s.exitRoute();
    if(path?.length){a.path=path;a.state='moving';s.move();}
    else a.nextDecision=w.tick+25;
    return 'handled';
  }
  // MentalStateTick: the exit spot stays while reachable (checked hourly here).
  if(!roam.exit||core>=(roam.tryCore??0)+ROAM_CHECK_CORE_648){
    if(!s.takeSearch())return 'handled';
    const reach=s.reach();
    let exit:Cell|undefined;
    try{exit=roam.exit&&reach.canReach(roam.exit)?roam.exit:findRoamExit648(w,reach,s.random);}finally{reach.release?.();}
    if(!exit){endRoaming648(w,a);return 'ended';}
    if(exit!==roam.exit)delete roam.waitCore;
    roam.exit=exit;roam.tryCore=core;
  }
  if(roam.waitCore===undefined&&Math.hypot(a.x-roam.exit!.x,a.z-roam.exit!.z)<=ROAM_WANDER_RADIUS_648)
    roam.waitCore=core+ROAM_EDGE_WAIT_MIN_648+Math.floor(s.random()*(ROAM_EDGE_WAIT_MAX_648-ROAM_EDGE_WAIT_MIN_648+1));
  s.wander(pick);
  return 'handled';
}

/** Pawn.ExitMap of a roaming animal: it leaves the colony for good. */
export function finishRoamingExits648(w:World,ids:ReadonlySet<number>):void {
  const s=w.wildlife;if(!s||!ids.size)return;
  const gone=s.animals.filter(a=>ids.has(a.id)&&roaming648(a)&&edgeCell(w,a)&&!a.path.length&&(a.motion?.end??0)<=w.tick);
  if(!gone.length)return;
  for(const a of gone){
    for(const q of w.pawns)if(pawnServesAnimal(q,a.id)||q.hunting?.animalId===a.id)interruptWork(w,q);
    for(let i=0,claimant=orderedTargetClaimant378(w,'animal',a.id);claimant&&i<w.pawns.length;i++,claimant=orderedTargetClaimant378(w,'animal',a.id))interruptWork(w,claimant);
    if(a.haul)interruptAnimalHaul282(w,a);
    forgetLocalActorBed256(w,a);
    message(w,`${nameOf(a)} a quitté la carte au cours de son errance et ne reviendra pas.`);
  }
  const lost=new Set(gone.map(a=>a.id));
  s.animals=s.animals.filter(a=>!lost.has(a.id));
  if(w.hunting)w.hunting.targets=w.hunting.targets.filter(id=>!lost.has(id));
}

/** Save shape of `DomesticAnimal.roam648`; absent below schema 648. */
export function validRoam648(value:unknown,version:number,tick:number,width:number,height:number):boolean {
  if(value===undefined)return true;
  if(version<ROAM_SCHEMA_648||!value||typeof value!=='object'||Array.isArray(value))return false;
  const r=value as Record<string,unknown>,core=tick*10;
  if(!Object.keys(r).every(k=>['tryCore','cooldownCore','startCore','exit','waitCore'].includes(k)))return false;
  const int=(v:unknown,min:number,max:number)=>Number.isSafeInteger(v)&&(v as number)>=min&&(v as number)<=max;
  if(r.tryCore!==undefined&&!int(r.tryCore,0,core)||r.cooldownCore!==undefined&&!int(r.cooldownCore,0,core))return false;
  if(r.startCore===undefined)return r.exit===undefined&&r.waitCore===undefined;
  if(!int(r.startCore,0,core))return false;
  const exit=r.exit as Record<string,unknown>|undefined;
  // Off the map (a caravan), the spot is only a cell; on it, an edge cell.
  const local=Number.isFinite(width)&&Number.isFinite(height);
  if(!exit||typeof exit!=='object'||Object.keys(exit).length!==2||!int(exit.x,0,local?width-1:Number.MAX_SAFE_INTEGER)||!int(exit.z,0,local?height-1:Number.MAX_SAFE_INTEGER)
    ||local&&!(exit.x===0||exit.z===0||exit.x===width-1||exit.z===height-1))return false;
  return r.waitCore===undefined||int(r.waitCore,r.startCore as number,core+ROAM_EDGE_WAIT_MAX_648);
}
