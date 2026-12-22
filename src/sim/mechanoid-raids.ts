import {recordIncidentTale659,recordMajorThreat659} from './tales-659.ts';
import {updateMechBreachLord614} from './raid-breach-behavior-614.ts';
import {bornMechLoot650} from './raid-loot-650.ts';
import {dropMechLoot650} from './raid-loot-drop-650.ts';
import {breachNotice614,newBreachLord614,raidBreach614} from './raid-breach-614.ts';
import {shipCasketTerminalParticipant277} from './ship-casket-notifications-277.ts';
import {MECH_THING_DEF_612} from './mech-defenders-612.ts';
import {journalLetter352,actors352,cell352} from './letter-producers-352.ts';
import {isSchema275OrLater} from './schema-compatibility-257.ts';
import {isConcurrentRaids341} from './concurrent-raids-341.ts';
import {isSchema263OrLater} from '../sim/schema-compatibility-257.ts';
import {actualMechanicalBirthFaction259} from './mechanoid-world-faction-259.ts';
import {mechRaidGroups261,multiRaid261,beginMechanicalMulti261} from './mechanical-raid-groups-261.ts';
import {retainRaidResult261} from './temp-map-raids-261.ts';
import {tempMapModern261} from './temp-map-incidents-261.ts';
import {registeredCampaign,registeredMapId} from './world-map-context.ts';
import {effectiveCore297} from './core-phase-297.ts';
import {DEFERRED_WATER_SCHEMA_481,enqueueWaterRequests481,heldWaterOriginals481,promoteWaterOriginal481,type WaterSpawnRequest481} from './raid-water-spawn-481.ts';
import {canUseWaterArrival481,nextMapHashTick481,partitionWaterSpawns481,resolveWaterSpawnCenter481,WATER_SPAWN_DELAY_CORE_481,type WaterSpawnCenter481} from './raid-water-plan-481.ts';
import {advanceMechPods657,bornMech657,layoutMechArrival657,drawMechArrival657,raidStages657,type MechArrivalPlan657} from './mech-arrival-657.ts';
import {raidArrivalMessage333,type RaidArrival333} from './raid-arrival-333.ts';
import { captureStandability } from './furniture-travel.ts';
import { raidEntries,atMapEdge } from './raid-space.ts';
import { raidRandom } from './raid-state.ts';
import { TICKS_PER_DAY,type Cell,type World } from './types.ts';
import type { MechanoidRaidComposition,MechanoidRaidGroup } from './mechanoid-raid-state.ts';
import type { Mechanoid } from './mechanoid-state.ts';
import { mechanoidDefinition } from './mechanoid-definition.ts';
import { mechFactionCommonality,chooseMechanoidComposition,validMechanoidComposition } from './mechanoid-raid-composition.ts';
import {validShipReactorRaidSource275} from './ship-reactor-threat-save-275.ts';
import type {ShipReactorRaidSource275} from './ship-reactor-threats-275.ts';
export { mechFactionCommonality,mechMaxPawnCost,mechanoidRaidCost,chooseMechanoidComposition,validMechanoidComposition } from './mechanoid-raid-composition.ts';

export function enableMechanoidRaids(w:World):boolean {
  const s=w.raids;if(w.schemaVersion<194||!s||s.profile!=='cassandra-raids-v1')return false;
  s.mechanoid??={adoptedAt:w.tick,rng:((w.seed^0x2135ca7)>>>0)||1};
  if(w.schemaVersion>=197)s.mechanoid.ranged??={adoptedAt:w.tick};return true;
}
/** Returns undefined for the historical branch, null for a consumed absent ticket. */
export function chooseMechanoidOpportunity(w:World,points:number,random:{rng:number}):MechanoidRaidComposition|null|undefined {
  const policy=w.raids?.mechanoid;
  if(w.schemaVersion<194||!policy||w.tick<45*TICKS_PER_DAY||points<=300)return undefined;
  const mech=mechFactionCommonality(points)*(policy.lastFaction==='mechanoid'?.4:1);
  const pirate=policy.lastFaction==='outlaws'?.4:1;
  if(raidRandom(random)*(mech+pirate)>=mech)return undefined;
  return chooseMechanoidComposition(points,random,w.schemaVersion>=197&&!!policy.ranged,Number(w.schemaVersion));
}
function adoptMechanoidRaid(w:World,composition:MechanoidRaidComposition,random:{rng:number},entries:readonly Cell[]|null|undefined,source260?:'camp-pressure',shipReactor275?:ShipReactorRaidSource275,concurrent341=false,breach614?:{smart:boolean},lootPoints650?:number,plan657?:MechArrivalPlan657):MechanoidRaidGroup|null {
  if(plan657&&(breach614||!raidStages657(w.schemaVersion)))return null;
  if(breach614&&(!raidBreach614(w.schemaVersion)||source260||shipReactor275))return null;
  if(shipReactor275&&!validShipReactorRaidSource275(shipReactor275,w,w.tick,'mechanoid'))return null;
  // Schema 341: a Cassandra machine raid arriving beside another raid group.
  if(concurrent341&&(shipReactor275||source260||!isConcurrentRaids341(w.schemaVersion)||w.raids?.profile!=='cassandra-raids-v1'))return null;
  const s=w.raids,count=composition.roster.length,prospective=concurrent341||!!shipReactor275||source260!==undefined&&(Number(w.schemaVersion)===261||(Number(w.schemaVersion)===262||isSchema263OrLater(Number(w.schemaVersion))))&&tempMapModern261(w),worldFaction259=(Number(w.schemaVersion)===259||Number(w.schemaVersion)===260||(Number(w.schemaVersion)===261||(Number(w.schemaVersion)===262||isSchema263OrLater(Number(w.schemaVersion)))))?actualMechanicalBirthFaction259(w.worldFactions):undefined;
  if((Number(w.schemaVersion)===259||Number(w.schemaVersion)===260||(Number(w.schemaVersion)===261||(Number(w.schemaVersion)===262||isSchema263OrLater(Number(w.schemaVersion)))))&&!worldFaction259)return null;
  if(w.schemaVersion<194||!s?.mechanoid||!shipReactor275&&(source260?s.profile!=='camp-pressure-v1':s.profile!=='cassandra-raids-v1')||!Number.isSafeInteger(w.tick*10+14999)||!prospective&&(!!s.active||!!s.mechActive)
    ||!Number.isSafeInteger(count)||count<1||!validMechanoidComposition(composition,w.schemaVersion>=197&&!!s.mechanoid.ranged,Number(w.schemaVersion))
    ||!Number.isSafeInteger(s.serial+1)||!Number.isSafeInteger(w.nextId+count)
    ||(w.mechanoids?.length??0)+w.pawns.length+(w.wildlife?.animals.length??0)+count>w.width*w.height)return null;
  // Schema 657: the arrival (its drop center, groups and pods) is laid out before the Lord's delay.
  const draft={rng:random.rng},members=composition.roster.map((_,i)=>w.nextId+i);
  const walks=!plan657||plan657.resolved.mode==='edge-walk-in',walkSites=walks?entries??raidEntries(w,random.rng,count):undefined;
  if(walks&&walkSites?.length!==count)return null;
  const laid=raidStages657(w.schemaVersion)&&!breach614?layoutMechArrival657(w,plan657,count,draft,walkSites,members):undefined;
  if(laid===null)return null;
  const arrival657=laid?.arrival,sites=laid?laid.sites??[]:walkSites!;
  const stands=captureStandability(w),occupied=new Set<number>(),used=new Set<number>();
  for(const actor of [...w.pawns,...(w.wildlife?.animals??[]),...(w.mechanoids??[])]){
    occupied.add(actor.z*w.width+actor.x);
    if(actor.motion&&actor.motion.end>w.tick)occupied.add(actor.motion.from.z*w.width+actor.motion.from.x);
  }
  for(const c of sites){const key=c.z*w.width+c.x;
    if(!Number.isSafeInteger(c.x)||!Number.isSafeInteger(c.z)||c.x<0||c.z<0||c.x>=w.width||c.z>=w.height
      ||!atMapEdge(w,c)||!stands(c)||occupied.has(key)||used.has(key))return null;
    used.add(key);
  }
  // Schema 614: a breach raid attacks at once (no StageThenAttack delay).
  const delayCore=breach614?0:5000+Math.floor(raidRandom(draft)*10000),id=s.serial+1;
  // A machine in a pod is born when the pod opens; only its identity is reserved.
  const generated:Mechanoid[]=sites.map((c,i)=>bornMech657(members[i]!,composition.roster[i]!,c,id,worldFaction259));
  const group:MechanoidRaidGroup={...source260?{source260}:{},...shipReactor275?{shipReactor275:{...shipReactor275}}:{},...concurrent341?{concurrent341:true as const}:{},id,startedAt:w.tick,members,lost:[],phase:breach614?'assault':'staging',
    stage:{point:{...laid?.stage??sites[0]!},activatedAtCore:w.tick*10,delayCore},composition:{budget:composition.budget,roster:[...composition.roster]},...breach614?{breach614:newBreachLord614(breach614.smart)}:{},...arrival657?{arrival657}:{}};
  // Schema 650: MechanoidRaidLootMaker, from the points of the incident.
  const loot650=bornMechLoot650(w,id,lootPoints650,members.map((member,i)=>({id:member,mechKind:composition.roster[i]!})));if(loot650)group.loot650=loot650;
  w.nextId+=count;(w.mechanoids??=[]).push(...generated);s.serial=id;if(!shipReactor275)s.nextCheck=null;
  if(shipReactor275||prospective&&(s.active||s.mechActive||multiRaid261(w)))beginMechanicalMulti261(w);
  if(shipReactor275||concurrent341||s.mechActive)s.extraMechActive261!.push(group);else s.mechActive=group;
  if(!source260&&!shipReactor275){s.mechanoid.rng=draft.rng;s.mechanoid.lastFaction='mechanoid';}random.rng=draft.rng;
  w.events.push({tick:w.tick,type:'command',message:arrival657?mechArrivalNotice657(arrival657,composition):breach614?breachNotice614(`${count} mécanoïdes (${composition.roster.map(k=>mechanoidDefinition(k).label).join(', ')}) arrivent au bord de la carte et attaquent immédiatement.`,breach614.smart):composition.roster.every(k=>k==='scyther')?`${count} Scyther(s) arrivent et se préparent à attaquer. Leur défense est déjà active.`:
    `${count} mécanoïdes (${composition.roster.map(k=>mechanoidDefinition(k).label).join(', ')}) arrivent et se préparent à attaquer. Leur défense est déjà active.`});
  if(w.events.length>80)w.events.splice(0,w.events.length-80);
  journalLetter352(w,'threat-big','Raid de mécanoïdes',arrival657?.pods?arrival657.pods.map(pod=>cell352(pod.cell)):actors352(group.members));
  recordIncidentTale659(w,'Raid');recordMajorThreat659(w,'Raid de mécanoïdes');
  return group;
}
/** Schema 657: the notice of a machine raid by pods or in several groups. */
const mechArrivalNotice657=(arrival:RaidArrival333,composition:MechanoidRaidComposition):string=>
  raidArrivalMessage333(arrival,` de mécanoïdes (${composition.roster.map(k=>mechanoidDefinition(k).label).join(', ')})`,composition.roster.length,true);
/** concurrent341: schema 341 raid arriving while a raid slot is taken.
 * lootPoints650: the points of the incident, for the goods the machines carry. */
export function createMechanoidRaid(w:World,composition:MechanoidRaidComposition,random:{rng:number},sites?:Cell[],concurrent341=false,breach614?:{smart:boolean},lootPoints650?:number,plan657?:MechArrivalPlan657):MechanoidRaidGroup|null {
 return adoptMechanoidRaid(w,composition,random,sites,undefined,undefined,concurrent341,breach614,lootPoints650,plan657);
}

/** Core admits the water strategy against the staged mechanical weight 1. */
export function chooseWaterRaid481(w:World,points:number,random:{rng:number}):boolean {
  if(w.schemaVersion<DEFERRED_WATER_SCHEMA_481||points<=500||!canUseWaterArrival481(w))return false;
  const weight=Math.fround(Math.min(.25,(points-500)/2000));
  return raidRandom(random)*(1+weight)>=1;
}

/** The queue keeps the original published cohort. Each member joins its
 * combat controller when its physical spawn becomes visible. */
export function waterRaidCenter481(w:World,random:{rng:number}):WaterSpawnCenter481|null {
  return resolveWaterSpawnCenter481(w,waterRange481(random));
}

const waterRange481=(random:{rng:number})=>({range:(min:number,max:number)=>min+Math.floor((max-min)*raidRandom(random))});

export function createWaterRaid481(w:World,composition:MechanoidRaidComposition,random:{rng:number},concurrent341:boolean,entry?:WaterSpawnCenter481,lootPoints650?:number):MechanoidRaidGroup|null {
  const calendar=w.raids,stamp=actualMechanicalBirthFaction259(w.worldFactions),count=composition.roster.length;
  const mapUniqueId=calendar?.cassandra?.nativePhoebe382?.mapUniqueId??registeredMapId(w);
  if(w.schemaVersion<DEFERRED_WATER_SCHEMA_481||calendar?.profile!=='cassandra-raids-v1'||!calendar.mechanoid||!stamp||mapUniqueId===undefined||
    !validMechanoidComposition(composition,!!calendar.mechanoid.ranged,Number(w.schemaVersion))||!Number.isSafeInteger(w.nextId+count)||!Number.isSafeInteger(calendar.serial+1)||
    (w.mechanoids?.length??0)+heldWaterOriginals481(w).length+w.pawns.length+(w.wildlife?.animals.length??0)+count>w.width*w.height||
    !concurrent341&&(calendar.active||calendar.mechActive))return null;
  const range=waterRange481(random),water=entry??waterRaidCenter481(w,random);if(!water)return null;
  const id=calendar.serial+1,core=effectiveCore297(w);
  const actors=composition.roster.map((mechKind,index):Mechanoid=>({id:w.nextId+index,mechKind,...water.center,worldFaction259:{...stamp},state:'idle',path:[],heading:0,moveCooldown:0,planCooldown:0}));
  const thingId=(actor:Mechanoid)=>`${MECH_THING_DEF_612[actor.mechKind]}${actor.id}`;
  const partition=partitionWaterSpawns481(actors,water.waterCells,range,thingId);if(!partition)return null;
  const group:MechanoidRaidGroup={id,startedAt:w.tick,phase:'assault',members:actors.map(a=>a.id),lost:[],
    stage:{point:water.center,activatedAtCore:w.tick*10,delayCore:0},composition:{budget:composition.budget,roster:[...composition.roster]},
    water481:{mapUniqueId,startedAtCore:core},...concurrent341?{concurrent341:true as const}:{}};
  const loot650=bornMechLoot650(w,id,lootPoints650,actors);if(loot650)group.loot650=loot650;
  if(concurrent341){beginMechanicalMulti261(w);calendar.extraMechActive261!.push(group);}else calendar.mechActive=group;
  w.nextId+=count;calendar.serial=id;calendar.nextCheck=null;calendar.mechanoid.rng=random.rng;calendar.mechanoid.lastFaction='mechanoid';
  const requests:WaterSpawnRequest481[]=[];
  for(const [large,rows,intervalCore] of [[false,partition.small,partition.smallIntervalCore],[true,partition.large,partition.largeIntervalCore]] as const){
    const pending=rows.map(({actor,cell,stunCore})=>({actor:Object.assign(actor,cell),thingId:thingId(actor),stunCore}));
    const first=pending.shift();if(!first)continue;
    const request:WaterSpawnRequest481={owner:{raidId:id},large,mapUniqueId,startedAtCore:core,intervalCore,
      nextCore:nextMapHashTick481(core+WATER_SPAWN_DELAY_CORE_481,mapUniqueId,intervalCore),pending};
    promoteWaterOriginal481(w,request,first,core);
    if(pending.length)requests.push(request);
  }
  enqueueWaterRequests481(w,requests,true);
  w.events.push({tick:w.tick,type:'command',message:'Des mécanoïdes émergent de l’eau et passent à l’assaut.'});
  if(w.events.length>80)w.events.shift();
  journalLetter352(w,'threat-big','Assaut mécanique depuis l’eau',actors352(group.members));
  recordIncidentTale659(w,'Raid');recordMajorThreat659(w,'Assaut mécanique depuis l’eau');
  return group;
}
export function createShipReactorMechanoidRaid275(w:World,points:number,random:{rng:number},source:ShipReactorRaidSource275):MechanoidRaidGroup|null {
 if(!isSchema275OrLater(w.schemaVersion)||!w.raids?.mechanoid)return null;
 const plan=raidStages657(w.schemaVersion)?drawMechArrival657(w,points,random):undefined;
 const composition=chooseMechanoidComposition(plan?.points??points,random,!!w.raids.mechanoid.ranged,Number(w.schemaVersion));if(!composition)return null;
 return adoptMechanoidRaid(w,composition,random,undefined,undefined,source,false,undefined,points,plan);
}
/** Forced actual player-Camp entry; no faction ticket, age gate or agenda RNG. */
export function createCampPressureMechanoidRaid260(w:World,points:number,random:{rng:number}):MechanoidRaidGroup|null {
 const root=registeredCampaign(w),mapId=registeredMapId(w),site=root.worldMaps?.sites.find(s=>s.id===mapId),factions=root.worldFactions;
 if((Number(w.schemaVersion)!==260&&(Number(w.schemaVersion)!==261&&(Number(w.schemaVersion)!==262&&!isSchema263OrLater(Number(w.schemaVersion)))))||!(site?.kind==='camp'||(Number(w.schemaVersion)===261||(Number(w.schemaVersion)===262||isSchema263OrLater(Number(w.schemaVersion))))&&site?.kind==='battlefield'&&site.battlefield261?.factionId===null)||!site.campPressure||!factions?.factions.some(f=>f.id===factions.playerFactionId&&(f.def==='PlayerColony'||f.def==='PlayerTribe'))||!factions.factions.some(f=>f.def==='Mechanoid')||w.raids?.profile!=='camp-pressure-v1'||!w.raids.mechanoid||!((Number(w.schemaVersion)===261||(Number(w.schemaVersion)===262||isSchema263OrLater(Number(w.schemaVersion))))&&tempMapModern261(w))&&(!!w.raids.active||!!w.raids.mechActive))return null;
 const draft={rng:random.rng},composition=chooseMechanoidComposition(points,draft,!!w.raids.mechanoid.ranged,Number(w.schemaVersion));if(!composition)return null;
 const result=adoptMechanoidRaid(w,composition,draft,undefined,'camp-pressure',undefined,false,undefined,points);if(result)random.rng=draft.rng;return result;
}
/** Schema 657: the pods of the machine raids fall and open once a local tick. */
export function advanceMechRaidPods657(w:World):void {for(const g of mechRaidGroups261(w))if(g.arrival657?.pods)advanceMechPods657(w,g);}
/** The ordinary agenda has already consumed its opportunity before this call. */
export function advanceMechanoidRaid(w:World,core=w.tick*10):boolean {
 const groups=mechRaidGroups261(w);for(const g of groups)advanceMechanicalGroup(w,g,core);return groups.length>0;
}
function advanceMechanicalGroup(w:World,g:MechanoidRaidGroup,core:number):boolean {
  const s=w.raids!;
  // Schema 650: a destroyed machine drops what it carried.
  if(g.loot650&&g.lost.length)dropMechLoot650(w,g);
  if(g.lost.length===g.members.length){
    const destroyed=g.members.filter(id=>g.vanished484?.includes(id)||shipCasketTerminalParticipant277(w,id,'mechanical',g.id)?.destroyed).length;
    s.last={id:g.id,tick:w.tick,reason:'defended',killed:g.members.length-destroyed,...destroyed?{destroyed277:destroyed}:{},downed:0,escaped:0,
      mechanoid:true,mechComposition:{budget:g.composition.budget,roster:[...g.composition.roster]},...g.shipReactor275?{shipReactor275:{...g.shipReactor275}}:{},...g.concurrent341?{concurrent341:true as const}:{}};
    retainRaidResult261(w);s.completed++;
    if(s.mechActive===g)delete s.mechActive;else s.extraMechActive261=s.extraMechActive261!.filter(row=>row!==g);
    if(!g.shipReactor275&&!tempMapModern261(w)&&!s.active&&!mechRaidGroups261(w).length&&!s.extraActive261?.length)s.nextCheck=s.profile==='camp-pressure-v1'?null:s.cassandra!.pending[0]!;
    w.events.push({tick:w.tick,type:'command',message:g.vanished484?.length?
      'Le groupe de mécanoïdes est neutralisé. Les unités disparues ne laissent aucune carcasse.':
      g.composition.roster.every(k=>k==='scyther')?'Les Scythers sont neutralisés. Leurs carcasses peuvent être récupérées.':'Les mécanoïdes sont neutralisés. Leurs carcasses peuvent être récupérées.'});
    if(w.events.length>80)w.events.splice(0,w.events.length-80);return true;
  }
  if(g.phase==='staging'&&(core>g.stage.activatedAtCore+g.stage.delayCore||g.lost.length*10>=g.members.length*3)){
    g.phase='assault';
    for(const m of w.mechanoids??[])if(m.raid?.group===g.id){m.planCooldown=0;m.raid.goal=null;}
    w.events.push({tick:w.tick,type:'command',message:g.composition.roster.every(k=>k==='scyther')?'Les Scythers commencent leur assaut. Ils ne battent pas en retraite.':'Les mécanoïdes commencent leur assaut. Ils ne battent pas en retraite.'});
    if(w.events.length>80)w.events.splice(0,w.events.length-80);
  }
  // Schema 614: LordToil_AssaultColonyBreaching.UpdateAllDuties every 300 Core ticks.
  if(g.breach614&&g.phase==='assault')updateMechBreachLord614(w,g,false,core);
  return true;
}
