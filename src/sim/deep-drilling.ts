import {workSpeedGlobal361} from './traits.ts';
import {workSpeedInspirationFactor360} from './inspirations-360.ts';
import { deepWorkReason,deepWorkSpot,deepResearchSpeed,DEEP_WORK_EXPIRY_SCHEMA_560,DEEP_WORK_EXPIRY_CORE_560,type DeepWorkTask,type DeepDrillState } from './deep-drilling-rules.ts';
import { mapActorIntervalDue467 } from './map-need-cadence-467.ts';
import { allowedAreaAllows,captureAllowedArea } from './allowed-area-state.ts';
import { DEEP_RESOURCES,deepSeed,deepRandom,deepResourceAt,nextDeepResource,deepRockItem,discoverDeepDeposit } from './deep-resources.ts';
import { miningWorkSpeed,miningYield,miningSkill } from './mining-skills.ts';
import { intellectualSkill } from './research.ts';
import { learnSkill } from './skills.ts';
import { routeToCell,type Reachability } from './pathfinding.ts';
import { planGroundPlacement } from './ground-placement.ts';
import { addMaterial,materialIdentityCount } from './materials.ts';
import { ITEM_DEFINITIONS } from './items.ts';
import { releaseWork } from './work-release.ts';
import { interruptWork } from './interrupted-cargo.ts';
import type { NeedContext } from './needs.ts';
import type { Cell,Pawn,Structure,World } from './types.ts';
import { structureById } from './structure-navigation.ts';
import {healthRandom} from './health.ts';
import {discoverMineralSite412,scanOreLabel412} from './long-range-scanner-412.ts';

export interface DeepWorkProposal {task:DeepWorkTask;path:Cell[]}
export function deepWorkWanted(world:World,pawn:Pawn):boolean {
  return world.schemaVersion>=215&&!!(world.deepResources||world.schemaVersion>=412&&world.worldSites263)&&world.structures.some(s=>(s.kind==='deep-drill'||s.kind==='ground-scanner'||s.kind==='long-range-scanner')&&!deepWorkReason(world,pawn,s));
}
export function deepWorkProposal(world:World,pawn:Pawn,s:Structure,reach:Reachability):DeepWorkProposal|undefined {
  if(deepWorkReason(world,pawn,s))return;
  const spot=deepWorkSpot(s),path=routeToCell(world,spot,reach);if(!path)return;
  return {task:{structureId:s.id,kind:s.kind==='deep-drill'?'drill':'scan',spot},path};
}
export function startDeepWork(pawn:Pawn,proposal:DeepWorkProposal,world?:Pick<World,'schemaVersion'|'tick'>):void {
  pawn.deepWork=world&&world.schemaVersion>=DEEP_WORK_EXPIRY_SCHEMA_560?{...proposal.task,startedAt560:world.tick}:proposal.task;pawn.path=proposal.path;pawn.state='moving';pawn.planCooldown=0;
}
/** Pawn_JobTracker.JobTrackerTickInterval: once startTick + 1500 is reached,
 * the job expires on the pawn's hash interval and CheckForJobOverride runs
 * the think tree again. Here the job is released and the ordinary need and
 * work planning decides, exactly once per expiry; it may resume the same
 * station. A task without its start (older save) expires on its interval. */
export function deepWorkExpired560(world:World,pawn:Pawn,task:DeepWorkTask):boolean {
  if(world.schemaVersion<DEEP_WORK_EXPIRY_SCHEMA_560)return false;
  if(task.startedAt560!==undefined&&(world.tick-task.startedAt560)*10<DEEP_WORK_EXPIRY_CORE_560)return false;
  return mapActorIntervalDue467(pawn.id,world.tick,DEEP_WORK_EXPIRY_CORE_560);
}
function stop(world:World,pawn:Pawn):void {if(!releaseWork(world,pawn))interruptWork(world,pawn);}
export function reconcileDeepWork(world:World,pawn:Pawn):boolean {
  const task=pawn.deepWork;if(!task)return false;
  const s=structureById(world,task.structureId),spot=s&&deepWorkSpot(s);
  if(!s||deepWorkReason(world,pawn,s,true)||task.kind!==(s.kind==='deep-drill'?'drill':'scan')||!spot||spot.x!==task.spot.x||spot.z!==task.spot.z){stop(world,pawn);return false;}
  return true;
}
export function deepWorkInProgress(world:World,structureId:number):boolean {
  return world.pawns.some(p=>p.deepWork?.structureId===structureId&&p.state==='working'&&p.moveCooldown===0&&(!p.motion||p.motion.end<=world.tick)&&!p.path.length&&p.x===p.deepWork.spot.x&&p.z===p.deepWork.spot.z);
}
function drillTick(world:World,pawn:Pawn,s:Structure,light:number):boolean {
  const policy=captureAllowedArea(world,pawn);
  const source=s.deepDrill??{progress:0,yieldPct:0,rng:deepSeed(world.seed,s.id^0x280d111)},draft:DeepDrillState={...source};
  const rate=Math.fround(miningWorkSpeed(pawn,undefined,light*workSpeedInspirationFactor360(pawn)*workSpeedGlobal361(pawn))),yieldFactor=Math.fround(miningYield(pawn));
  for(let sub=0;sub<10;sub++){
    draft.progress=Math.fround(draft.progress+rate);
    draft.yieldPct=Math.fround(draft.yieldPct+Math.fround(Math.fround(rate*yieldFactor)/10000));
    if(draft.progress>10000){
      const resource=nextDeepResource(world,s),item=resource?.item??deepRockItem(world,s),raw=resource?Math.min(resource.count,DEEP_RESOURCES[resource.item].portion):0;
      if(!item)return false;
      const exact=Math.fround(raw*draft.yieldPct),floor=Math.floor(exact),roll=deepRandom(draft),quantity=resource?Math.max(1,floor+(roll<exact-floor?1:0)):1;
      const interaction=deepWorkSpot(s),plan=planGroundPlacement(world,quantity,interaction,item,c=>(!policy||allowedAreaAllows(world,pawn,c,policy))&&(c.x!==s.x||c.z!==s.z)&&(c.x!==interaction.x||c.z!==interaction.z));
      const identities=plan?.reduce((n,part)=>n+materialIdentityCount(world,part.quantity,{type:'ground',...part.cell},item),0)??0;
      if(!plan||world.piles.length+identities>32768||!Number.isSafeInteger(world.nextId+identities))return false;
      if(resource){const live=deepResourceAt(world,resource.cell)!;live.count-=raw;
        if(!live.count)world.deepResources!.cells=world.deepResources!.cells.filter(c=>c!==live);}
      for(const part of plan)addMaterial(world,ITEM_DEFINITIONS[item].kind,part.quantity,{type:'ground',...part.cell},item);
      draft.progress=0;draft.yieldPct=0;
    }
  }
  draft.lastUsedAt=world.tick;s.deepDrill=draft;
  pawn.skills.mining??={...miningSkill(pawn)};learnSkill(pawn.skills.mining,650,pawn);return true;
}
function scannerTick(world:World,pawn:Pawn,s:Structure,light:number,ctx:NeedContext):void {
  const state=s.deepScanner??={daysWorking:0},speed=Math.fround(deepResearchSpeed(pawn,light));
  const longRange=s.kind==='long-range-scanner',mtb=longRange?4:3,guaranteed=longRange?8:6;
  state.lastScanAt=world.tick;state.lastUserSpeed=speed;
  for(let sub=0;sub<10;sub++){
    state.daysWorking=Math.fround(state.daysWorking+Math.fround(speed/60000));
    const core=(world.tick-1)*10+sub+1;
    if((core+s.id)%59!==0)continue;
    const roll=longRange?healthRandom(world):deepRandom(world.deepResources!);
    const chance=longRange?-Math.expm1(-59*speed/(mtb*60000)):Math.fround(59/Math.fround(Math.fround(mtb/speed)*60000));
    if(roll<chance||state.daysWorking>=guaranteed){
      state.daysWorking=0;
      if(longRange){
        const ore=state.target412??'gold';
        if(discoverMineralSite412(world,ore))ctx.event(`${pawn.name} a localisé un gisement ${scanOreLabel412(ore)} sur le globe.`);
      }else if(discoverDeepDeposit(world))ctx.event(`${pawn.name} a découvert un gisement souterrain.`);
    }
  }
  pawn.skills.intellectual??={...intellectualSkill(pawn)};learnSkill(pawn.skills.intellectual,350,pawn);
}
export function processDeepWork(world:World,pawn:Pawn,ctx:NeedContext,light:()=>number=()=>1):boolean {
  if(!reconcileDeepWork(world,pawn))return false;
  const task=pawn.deepWork!,s=structureById(world,task.structureId)!;
  if(deepWorkExpired560(world,pawn,task)){stop(world,pawn);return false;}
  if(pawn.moveCooldown>0||(pawn.motion?.end??0)>world.tick||(pawn.stun?.untilCore??0)>world.tick*10)return true;
  if(pawn.x!==task.spot.x||pawn.z!==task.spot.z){ctx.move(task.spot,true);return true;}
  pawn.path=[];pawn.state='working';
  if(task.kind==='drill')drillTick(world,pawn,s,light());else scannerTick(world,pawn,s,light(),ctx);
  return true;
}
