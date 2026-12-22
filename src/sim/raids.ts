import {recordMajorThreat659} from './tales-659.ts';
import {filterPileEntries} from './pile-identity-directory.ts';
import {pirateComposition571} from './pirate-raids-571.ts';
import {RAID_DRIFTER_GEAR_SCHEMA_529} from './raid-drifter-529.ts';
import {RAID_INTRODUCTION_SCHEMA_542} from './raid-introduction-542.ts';
import {drawIntroArrival546,drawIntroFaction546,drawIntroStrategy546,RAID_INTRO_TACTICS_SCHEMA_546} from './raid-intro-tactics-546.ts';
import {homeAnimalThreatPoints329} from './animal-threat-points-329.ts';
import {BIG_THREATS_328,drawBigThreat328,FORCE_RAID_DAYS_328,type BigThreat328} from './big-threats-328.ts';
import {rowDisabled655,scenarioRules655} from './scenario-rules-655.ts';
import {effectiveCore297} from './core-phase-297.ts';
import {resolveHomeAnimalInsanityMass} from './home-animal-insanity.ts';
import {captureHomePack452} from './home-manhunter-pack.ts';
import {captureHomeInfestation461} from './infestation-461.ts';
import {INFESTATION_SCHEMA_461} from './infestation-state-461.ts';
import {captureCrashedShip462,eligibleCrashedShip462} from './crashed-ship-runtime-462.ts';
import {journalLetter352,cell352} from './letter-producers-352.ts';
import {appendIncidentTale580} from './history-407.ts';
import {randomFreeColonistSpawned580} from './deep-drill-infestation-580.ts';
import {HOME_PACK_SCHEMA} from './home-pack-facts.ts';
import {isConcurrentRaids341,raidSlotTaken341} from './concurrent-raids-341.ts';
import {homeRecentFactor341,recordHomeIncident341} from './recent-incidents-341.ts';
import {shipCasketHumanReferences277,shipCasketTerminalParticipant277} from './ship-casket-notifications-277.ts';
import {isSchema275OrLater} from './schema-compatibility-257.ts';
import {mechRaidGroups261,multiRaid261} from './mechanical-raid-groups-261.ts';
import {retainRaidResult261} from './temp-map-raids-261.ts';
import {advanceKidnapLord261} from './caravan-kidnap-lord-261.ts';
import {advanceTempMapRaids261,raidSource261} from './temp-map-raids-261.ts';
import {awayMap658,tempMapModern261} from './temp-map-incidents-261.ts';
import {advanceCaravanRaid261} from './caravan-raid-261.ts';
import { chooseMechanoidOpportunity,createMechanoidRaid,advanceMechanoidRaid,advanceMechRaidPods657 } from './mechanoid-raids.ts';
import { isColonist } from './affiliation.ts';
import { carrierOf } from './rescue-state.ts';
import { consumeCassandraOpportunity,INTRO_RAID_TICK } from './cassandra-raids.ts';
import { raidEntries,atMapEdge } from './raid-space.ts';
import { RAID_ROLE_COST,pirateMaxPawnCost,raidRandom,raidStaging330,type PirateRaidComposition,type PirateRaidRole } from './raid-state.ts';
import { createRaidGroup,RAID_ROLE_OPTIONS } from './raid-spawn.ts';
import {chooseRaidComposition331,drawRaidFaction331,raidFamilyOfFaction331,type RaidFactionChoice331} from './raid-factions-331.ts';
import {drawMechArrival657,raidStages657} from './mech-arrival-657.ts';
import {raidPodsPending333} from './raid-arrival-333.ts';
import {advanceRaidPods333} from './raid-pods-333.ts';
import {chooseMechanoidComposition} from './mechanoid-raid-composition.ts';
import {chooseWaterRaid481,createWaterRaid481,waterRaidCenter481} from './mechanoid-raids.ts';
import {raidBreach614} from './raid-breach-614.ts';
import {chooseMechBreachComposition614,chooseMechStrategy614} from './raid-breach-strategy-614.ts';
import {updateHumanBreachLord614} from './raid-breach-behavior-614.ts';
import {updateSapperLord650} from './raid-sappers-650.ts';
import {advanceSiegeLord644,cleanupSiegeToil644,siegeActive644,siegeMemberLost644,startSiegeAssault644} from './raid-siege-644.ts';
import {shipReactorBeacon275} from './ship-reactor-threats-275.ts';
import {assaultFactionLabel647,assaultFactionPeaceful647,assaultToil647,colonySatisfied647} from './raid-assault-647.ts';
import {advanceStealLord647,stolenCargo647} from './raid-steal-647.ts';
import {kidnapping261} from './caravan-kidnap-261.ts';
import {ITEM_DEFINITIONS} from './items.ts';
import {registeredCampaign} from './world-map-context.ts';
import type {RaidGroup} from './raid-state.ts';
import {rwsAssaultDeadline480,rwsAssaultRelation480} from './raid-rws-assault-480.ts';
import { computeThreatPoints,summaryHealthPercent } from './threat-points.ts';
import { cancelShooting } from './shooting-state.ts';
import { cancelMelee,dropTrashJob581 } from './melee-state.ts';
import { TICKS_PER_DAY,type World,type Pawn } from './types.ts';
import {tutorialMode347,tutorialOrigin347,homeThreatCycle382,isRandy629,threatModifiers382,bigThreatsAllowed646,introThreatsAllowed646} from './game-profile.ts';
import {threatsBlocked627} from './game-ender-state-627.ts';

const log=(w:World,message:string)=>{w.events.push({tick:w.tick,type:'command',message});if(w.events.length>80)w.events.splice(0,w.events.length-80);};
/** Incident admission and resolution occur only at the consumed big-threat
 * slot. The mass rage checks its actual group when executing, as in Core. */
function chooseHomeBigThreat(w:World,points:number|undefined,draw:()=>number,wholeDaysForced?:number):BigThreat328|undefined {
 // Schema 629: Randy has no forceRaidEnemyBeforeDaysPassed (an OnOffCycle property of Cassandra and Phoebe).
 const recent=homeRecentFactor341(w),wholeDays=wholeDaysForced??Math.floor(w.tick/TICKS_PER_DAY);
 if(w.schemaVersion<HOME_PACK_SCHEMA){
  const threat=drawBigThreat328(wholeDays,points,draw,recent);
  if(threat!=='raid'&&recent)recordHomeIncident341(w,threat);
  return threat;
 }
 // Schema 655: IncidentWorker.CanFireNow refuses what the scenario removed. Before day 20 the slot belongs to the raid alone.
 const removed=scenarioRules655(w)?.incidents.size?(id:BigThreat328)=>rowDisabled655(w,id):undefined;
 if(removed&&(wholeDays<FORCE_RAID_DAYS_328?removed('raid'):BIG_THREATS_328.every(row=>removed(row.id)||points!==undefined&&points<row.minPoints)))return undefined;
 let pack:ReturnType<typeof captureHomePack452>;
 let infestation:ReturnType<typeof captureHomeInfestation461>;
 const lastRage=w.miscIncidents?.lastMassAnimalInsanityCore452;
 let any=false;
 const eligible=(id:BigThreat328):boolean=>{
  if(removed?.(id))return false;
  if(w.schemaVersion>=462&&(id==='defoliator-ship-part'||id==='psychic-ship-part'))
   return points!==undefined&&eligibleCrashedShip462(w,id==='psychic-ship-part'?'psychic-droner-ship-part':id,points);
  if(id==='infestation'&&w.schemaVersion>=INFESTATION_SCHEMA_461){infestation=points===undefined?undefined:captureHomeInfestation461(w,points,draw);return !!infestation;}
  if(id==='manhunter-pack'){pack=points===undefined?undefined:captureHomePack452(w,points,draw);return !!pack;}
  return id!=='mass-animal-insanity'||points!==undefined&&(lastRage===undefined||effectiveCore297(w)-lastRage>=60000);
 };
 // Without the raid every other threat may be unable to come: nothing fires.
 const known=new Map<BigThreat328,boolean>();
 if(removed?.('raid')&&wholeDays>=FORCE_RAID_DAYS_328){
  for(const row of BIG_THREATS_328)if(points===undefined||points>=row.minPoints){const may=eligible(row.id);known.set(row.id,may);any||=may;}
  if(!any)return undefined;
 }
 const threat=drawBigThreat328(wholeDays,points,draw,recent,id=>known.get(id)??eligible(id));
 if(threat==='raid')return threat;
 resolveHomeThreat(w,threat,points,draw,pack,infestation);
 return threat;
}
/** Execution of every big threat but the raid; false when it could not come. */
function resolveHomeThreat(w:World,threat:Exclude<BigThreat328,'raid'>,points:number|undefined,draw:()=>number,pack:ReturnType<typeof captureHomePack452>,infestation:ReturnType<typeof captureHomeInfestation461>):boolean {
 const recent=homeRecentFactor341(w);
 if(w.schemaVersion>=462&&(threat==='defoliator-ship-part'||threat==='psychic-ship-part')){
  const plan=points===undefined?undefined:captureCrashedShip462(w,threat==='psychic-ship-part'?'psychic-droner-ship-part':threat,points,draw);
  if(plan?.fire()){recordHomeIncident341(w,threat);return true;}
  // Before schema 612 a centipede blaster, gunner or breach termite could not
  // be represented; such a world keeps the explicit suspension.
  else if(plan?.unrepresented)log(w,`La chute du fragment est suspendue. Le défenseur Core ${plan.unrepresented} ne peut pas être représenté.`);
 }else if(threat==='infestation'&&w.schemaVersion>=INFESTATION_SCHEMA_461){
  if(infestation?.fire()){
   recordHomeIncident341(w,threat);
   const tunnel=w.infestation461?.tunnels.at(-1);
   if(Number(w.schemaVersion)>=580){
    // Schema 580: the journal line first, so the letter carries it as its
    // text; then IncidentWorker.TryExecute's Infestation tale.
    log(w,'Des tunnels s’ouvrent sous la roche. Des insectes approchent.');
    journalLetter352(w,'threat-big','Infestation',tunnel?[cell352(tunnel)]:[]);
    appendIncidentTale580(w,'Infestation',randomFreeColonistSpawned580(w,draw));recordMajorThreat659(w,'Infestation');
   }else{
    journalLetter352(w,'threat-big','Infestation',tunnel?[cell352(tunnel)]:[]);
    log(w,'Des tunnels s’ouvrent sous la roche. Des insectes approchent.');
   }
   return true;
  }
 }else if(threat==='manhunter-pack'){
  if(pack?.fire()){recordHomeIncident341(w,threat);return true;}
 }else if(threat==='mass-animal-insanity'){
  if(points!==undefined&&resolveHomeAnimalInsanityMass(w,points,draw)){
   if(w.miscIncidents)w.miscIncidents.lastMassAnimalInsanityCore452=effectiveCore297(w);
   recordHomeIncident341(w,threat);
   return true;
  }
 }else if(recent)recordHomeIncident341(w,threat);
 return false;
}
/** Schema 655: ScenPart_CreateIncident calls TryExecute with the points of the
 * moment (StorytellerUtility.DefaultParmsNow), without the storyteller's
 * filters. */
export function fireScenarioThreat655(w:World,threat:BigThreat328,draw:()=>number):boolean {
 const points=homeThreatPoints629(w),s=w.raids;
 if(points===undefined)return false;
 if(threat==='raid'){
  if(!s||s.profile!=='cassandra-raids-v1')return false;
  const serial=s.serial;launchHomeRaid(w,s,points,true);
  return s.serial!==serial;
 }
 return resolveHomeThreat(w,threat,points,draw,threat==='manhunter-pack'?captureHomePack452(w,points,draw):undefined,threat==='infestation'?captureHomeInfestation461(w,points,draw):undefined);
}
/** Local projection of a Core pirate group, using only physical weapon types
 * Lisière implements. Weighted choices spend until no available role fits. */
export function chooseRaidComposition(budget:number,random:{rng:number}):PirateRaidComposition {
  if(!Number.isFinite(budget)||budget<35||budget>10000)throw new RangeError('Invalid raid budget.');
  const roster:PirateRaidRole[]=[],maxCost=pirateMaxPawnCost(budget);let remaining=budget;
  for(;;){
    const eligible=RAID_ROLE_OPTIONS.filter(option=>RAID_ROLE_COST[option.role]<=remaining&&RAID_ROLE_COST[option.role]<=maxCost);
    if(!eligible.length)break;
    const total=eligible.reduce((sum,option)=>sum+option.weight,0),draw=raidRandom(random)*total;
    let weight=0,selected=eligible.at(-1)!;
    for(const option of eligible){weight+=option.weight;if(draw<weight){selected=option;break;}}
    roster.push(selected.role);remaining-=RAID_ROLE_COST[selected.role];
  }
  return {budget,roster};
}
export function enableRaids(w:World):void {
  if(w.raids)return;const s=w.raids={profile:'camp-raids-v1' as const,rng:((w.seed^0x7a1d068)>>>0)||1,nextCheck:0,serial:0,completed:0,departed:[]};s.nextCheck=w.tick+Math.floor(TICKS_PER_DAY*(3.5+raidRandom(s)*.5));
}
export function stopRaidEngagement(p:Pawn):void {cancelShooting(p);dropTrashJob581(p);cancelMelee(p);delete p.tactics;p.path=[];if(p.raid)p.raid.goal=null;p.planCooldown=0;}
/** One original Lord, with the same retreat/contact rules in either owner. */
function advanceHumanRaidGroup(w:World,a:RaidGroup,independent=false):void {
 if(a.arrival333?.pods)advanceRaidPods333(w,a);
 const s=w.raids!,cassandra=s.profile==='cassandra-raids-v1',members=[...w.pawns,...shipCasketHumanReferences277(w)].filter(p=>a.members.includes(p.id)),terminal=a.members.flatMap(id=>{const r=shipCasketTerminalParticipant277(w,id,'human',a.id);return r?[r]:[];}),destroyed=terminal.filter(r=>r.destroyed).length;
 const source=a.rwsAssault480,priorLosses=a.lost.length;
 // Schema 647: Trigger_BecameNonHostileToPlayer of a home assault Lord, from any of its toils.
 const nonHostile=a.phase==='assault'&&(source?rwsAssaultRelation480(w,source.factionId)?.kind!=='hostile':assaultFactionPeaceful647(w,a));
 for(const p of members)if((p.state==='dead'||p.state==='downed'||p.prisoner||p.recruitment?.raidGroup===a.id)&&!a.lost.includes(p.id))a.lost.push(p.id);a.lost.sort((a,b)=>a-b);
 if(a.stage330&&raidStaging330(a)&&!nonHostile&&(source
  ? effectiveCore297(w)>=a.stage330.untilCore||a.lost.length>priorLosses&&Math.fround(source.violentLosses+a.lost.length)>=Math.fround(source.everGained*Math.fround(.3))
  : w.tick*10>=a.stage330.untilCore||a.lost.length*10>=a.members.length*3)){
  a.stage330.endedAtCore=source?effectiveCore297(w):w.tick*10;
  for(const p of members)if(p.raid&&!p.prisoner){p.raid.goal=null;p.path=[];p.planCooldown=0;delete p.tactics;}
  log(w,'Les assaillants regroupés passent à l’assaut.');
 }
 // Schema 614: LordToil_AssaultColonyBreaching.UpdateAllDuties.
 if(a.breach614&&a.phase==='assault')updateHumanBreachLord614(w,a);
 // Schema 650: LordToil_AssaultColonySappers.UpdateAllDuties.
 if(a.sapper650)updateSapperLord650(w,a);
 // Schema 644: LordJob_Siege's travel and siege toils, then its assault.
 if(a.phase==='assault'&&siegeActive644(a)&&!nonHostile&&((a.lost.length>priorLosses&&siegeMemberLost644(w,a))||advanceSiegeLord644(w,a)==='assault')){
  startSiegeAssault644(w,a);
  log(w,'Les assiégeants passent à l’assaut.');
 }
 // Schema 647: LordJob_Steal's trigger and toils (the kidnap Lord advances in advanceKidnapLord261).
 if(a.assault647&&!nonHostile&&advanceStealLord647(w,a)==='started')log(w,`Les assaillants${assaultFactionLabel647(w,a)} se mettent à voler des objets de valeur et couvrent leur retrait.`);
 if(a.phase==='assault'&&(!raidStaging330(a)&&!siegeActive644(a)||nonHostile)){
  const importedDeadline=source?rwsAssaultDeadline480(source,a.stage330?.endedAtCore):undefined;
  const reason=source
   ?nonHostile?'non-hostile':importedDeadline!==undefined&&effectiveCore297(w)>=importedDeadline?'timeout':undefined
   :nonHostile?'non-hostile':a.lossPermille!==null&&a.lost.length*1000>=a.members.length*a.lossPermille?'losses'
   // Schema 647: the give-up timer and the satisfied exit leave only the assault (or breaching) toil.
   :a.deadline!==null&&w.tick>=a.deadline&&(!a.assault647||assaultToil647(a))?'timeout':colonySatisfied647(a)?'satisfied'
   // Core has no such exit: a home assault Lord (schema 647) goes on to kidnap the downed and steal.
   :!a.assault647&&!w.pawns.some(p=>isColonist(p)&&p.state!=='dead'&&p.state!=='downed')?'colony-down':undefined;
  if(reason){if(a.stage330&&raidStaging330(a))a.stage330.endedAtCore=source?effectiveCore297(w):w.tick*10;a.phase='withdraw';a.reason=reason;for(const p of members)if(p.raid&&!p.prisoner){p.raid.exiting=true;stopRaidEngagement(p);if(p.raid.steal647?.phase==='approach')delete p.raid.steal647;}log(w,reason==='losses'?'Les assaillants battent en retraite après leurs pertes.':reason==='timeout'?'Les assaillants abandonnent et cherchent une sortie.':reason==='satisfied'?`Les assaillants${assaultFactionLabel647(w,a)} sont satisfaits des dégâts et repartent.`:reason==='non-hostile'?'Les anciens assaillants cherchent une sortie après la fin des hostilités.':'La défense est tombée. Les assaillants se retirent ; les victimes restent sur place.');}
 }
 // Schema 333: raiders still in their falling or closed pods keep the raid on.
 if(!members.some(p=>p.state!=='dead'&&p.state!=='downed'&&!p.prisoner&&!isColonist(p))&&!raidPodsPending333(a.arrival333)){
  // Schema 644: the Lord's removal cleans up its siege toil.
  if(a.siege644?.toil==='siege')cleanupSiegeToil644(w,a.siege644);
  const captured=members.filter(p=>p.state!=='dead'&&(p.prisoner||p.recruitment?.raidGroup===a.id)).length;
  const escaped=a.members.length-members.length-terminal.length;
  s.last={id:a.id,tick:w.tick,reason:a.reason==='colony-down'?'colony-down':(a.rwsAssault480?escaped>0:s.departed.some(d=>a.members.includes(d.pawnId))||!!a.assault647&&!!registeredCampaign(w).worldPawns?.owners.some(r=>a.members.includes(r.actor.id)))?'withdrawn':'defended',killed:members.filter(p=>p.state==='dead').length+terminal.filter(r=>!r.destroyed&&r.actor.health?.death).length,...destroyed?{destroyed277:destroyed}:{},downed:members.filter(p=>p.state==='downed'&&!p.prisoner&&!p.recruitment).length,escaped,...captured?{captured}:{},...a.composition?{composition:a.composition}:{},...a.originQuestId!==undefined?{originQuestId:a.originQuestId}:{},...a.caravan261?{caravan261:a.caravan261,memberCount261:a.members.length}:{},...a.shipReactor275?{shipReactor275:{...a.shipReactor275}}:{},...a.concurrent341?{concurrent341:true as const}:{},...a.rwsAssault480?{rwsAssault480:{...a.rwsAssault480},memberCount261:a.members.length}:{}};
  for(const p of members)if(p.raid&&!p.prisoner){p.raid.exiting=true;stopRaidEngagement(p);delete p.raid.steal647;}
  retainRaidResult261(w);s.completed++;if(independent)s.extraActive261=s.extraActive261!.filter(g=>g!==a);else delete s.active;
  // A concurrent group (schema 341) may end while the primary raid goes on.
  if(!a.shipReactor275&&!tempMapModern261(w)&&!s.active&&!mechRaidGroups261(w).length&&!s.extraActive261?.length)s.nextCheck=s.profile==='camp-pressure-v1'?null:cassandra?s.cassandra!.pending[0]!:w.tick+Math.floor(TICKS_PER_DAY*(6+raidRandom(s)*2));
  log(w,'Assaut terminé. Vérifiez les blessés, les stocks et les ouvrages endommagés.');
 }
}
/** Independent reactor Lords do not borrow Cassandra's occupied agenda slot. */
function restoreShipFreeAgenda275(w:World):void {
 const s=w.raids;if(isSchema275OrLater(w.schemaVersion)&&w.shipReactorThreats275&&s?.profile==='cassandra-raids-v1'&&!s.active&&!s.mechActive&&(s.extraActive261??[]).every(g=>!!g.shipReactor275)&&(s.extraMechActive261??[]).every(g=>!!g.shipReactor275))s.nextCheck=s.cassandra!.pending[0]!;
}
/** Calendar and group outcomes, once per tick. Pawn controllers own movement. */
export function advanceRaids(w:World):void {
  const s=w.raids;if(!s)return;advanceMechRaidPods657(w);advanceKidnapLord261(w);advanceTempMapRaids261(w);
  // Independent reactor Lords and (schema 341) concurrent Cassandra raids.
  if(isSchema275OrLater(w.schemaVersion))for(const group of s.extraActive261?.slice()??[])if(group.shipReactor275||group.concurrent341||group.rwsAssault480)advanceHumanRaidGroup(w,group,true);
  const multi=multiRaid261(w);if(multi)advanceMechanoidRaid(w);
  if(s.profile==='ship-reactor-raids-v1')return;
  if(advanceCaravanRaid261(w))return;
  if(s.profile==='camp-pressure-v1'&&!s.active){if(!multi&&s.mechActive)advanceMechanoidRaid(w);return;}
  // Schema 347: while the Tutor tells the story (no storyteller comps) the
  // agenda still runs, so a due opportunity is consumed and never fires.
  // Schema 629: the agenda still consumes its opportunities for Randy, whose RandomMain sends his raids.
  const cassandra=s.profile==='cassandra-raids-v1',opportunity=cassandra&&!tempMapModern261(w)&&consumeCassandraOpportunity(w,s)&&!awayMap658(w)&&!tutorialMode347(w)&&!isRandy629(w)&&
    // Schema 646: Storyteller drops a ThreatBig without allowBigThreats; ClassicIntro sends no raid without allowIntroThreats (its Misc substitute is absent).
    (w.tick===INTRO_RAID_TICK?introThreatsAllowed646(w):bigThreatsAllowed646(w));
  // Schema 341: an ongoing raid no longer swallows Cassandra's opportunity.
  const concurrent=cassandra&&isConcurrentRaids341(w.schemaVersion);
  restoreShipFreeAgenda275(w);
  const beacon=shipReactorBeacon275(w);
  if(beacon&&!cassandra&&s.nextCheck!==null&&w.tick>=s.nextCheck)s.nextCheck=w.tick+Math.floor(TICKS_PER_DAY*(6+raidRandom(s)*2));
  if(!multi&&s.mechActive){advanceMechanoidRaid(w);restoreShipFreeAgenda275(w);if(!concurrent)return;}
  if(!concurrent&&multi&&!s.active&&mechRaidGroups261(w).some(g=>!g.shipReactor275))return;
  const a=s.active;
  if(a){
    advanceHumanRaidGroup(w,a);
    restoreShipFreeAgenda275(w);
    if(!concurrent)return;
  }
  if(tempMapModern261(w))return;
  if(beacon)return;
  // Schema 627: IncidentWorker.CanFireNow of a big threat while the game ends or just after new wanderers.
  if(threatsBlocked627(w,true))return;
  if(cassandra?!opportunity||!w.pawns.some(p=>isColonist(p)&&p.state!=='dead'):s.nextCheck===null||w.tick<s.nextCheck)return;
  // Only adopted Cassandra colonies use the new wealth budget. The fixed
  // introductory raid and every legacy calendar retain their exact draws.
  const budgeted=cassandra&&w.tick!==INTRO_RAID_TICK&&!!w.economy;
  const freeColonists=budgeted?w.pawns.filter(p=>isColonist(p)&&p.state!=='dead'&&!p.prisoner&&!p.visitor):[];
  const points=budgeted?computeThreatPoints({timeFactorWholeDays:w.schemaVersion>=328,animalPoints:homeAnimalThreatPoints329(w),
    knownWealth:w.economy!.wealth.knownStorytellerWealth,
    freeColonists:freeColonists.length,
    colonistHealthSum:freeColonists.reduce((sum,p)=>sum+(p.health?summaryHealthPercent(p.health):1),0),
    elapsedDays:w.tick/TICKS_PER_DAY,
    adaptationDays:w.economy!.adaptationDays,
    seedBucket:Math.floor(w.tick/250),difficulty:threatModifiers382(w),
  }).points:undefined;
  if(cassandra&&w.schemaVersion>=328&&w.tick!==INTRO_RAID_TICK){
    // Core suppresses the cycle at DaysPassed <= minDaysPassed (day 11.0).
    if(w.tick===homeThreatCycle382(w).start)return;
    if(chooseHomeBigThreat(w,points,()=>raidRandom(s))!=='raid')return;
  }
  // Schema 655: the introductory raid is an ordinary RaidEnemy too.
  if(rowDisabled655(w,'raid'))return;
  launchHomeRaid(w,s,points,cassandra);
}
/** The raid itself, once its opportunity is consumed and its points known:
 * the faction draw, the composition and the arrival. Shared by Cassandra's
 * agenda and, from schema 629, Randy's RandomMain. */
function launchHomeRaid(w:World,s:NonNullable<World['raids']>,points:number|undefined,cassandra:boolean):void {
  const random={rng:s.rng};
  const mechRandom=s.mechanoid?{rng:s.mechanoid.rng}:undefined;
  // Schema 331: Cassandra draws the raiding faction among every hostile world
  // faction, the introductory raid included (Core forces 40 points).
  // Schema 341: with a raid slot taken, the new raid arrives beside it.
  const beside=raidSlotTaken341(w);
  if(cassandra&&w.schemaVersion>=331&&w.worldFactions&&(points!==undefined||w.tick===INTRO_RAID_TICK)){startFactionRaid331(w,points??40,random,mechRandom,points===undefined,beside);return;}
  const mech=points!==undefined&&mechRandom?chooseMechanoidOpportunity(w,points,mechRandom):undefined;
  if(mech!==undefined){
    if(mech===null){s.mechanoid!.rng=mechRandom!.rng;return;}
    createMechanoidRaid(w,mech,mechRandom!,undefined,beside,undefined,points);return;
  }
  const composition=points!==undefined?chooseRaidComposition(points,random):undefined;
  const count=composition?.roster.length??(s.serial===0?1:2),sites=raidEntries(w,s.rng,count);
  if(!sites||!createRaidGroup(w,{count,sites,random,...(composition?{composition,recompose333:chooseRaidComposition}:{}),...beside?{concurrent341:true}:{}})){
    if(!cassandra)s.nextCheck=w.tick+TICKS_PER_DAY/4;
    return;
  }else if(mechRandom){s.mechanoid!.rng=mechRandom.rng;s.mechanoid!.lastFaction='outlaws';}
}
/** The home threat points of the moment (StorytellerUtility.DefaultThreatPointsNow
 * for the colony): the wealth budget, the colonists' health, the adaptation and
 * the difficulty, as the raids of Cassandra draw them. Undefined while the
 * colony has no wealth record. */
export function homeThreatPoints629(w:World):number|undefined {
  if(!w.economy)return undefined;
  const free=w.pawns.filter(p=>isColonist(p)&&p.state!=='dead'&&!p.prisoner&&!p.visitor);
  return computeThreatPoints({timeFactorWholeDays:w.schemaVersion>=328,animalPoints:homeAnimalThreatPoints329(w),
    knownWealth:w.economy.wealth.knownStorytellerWealth,freeColonists:free.length,
    colonistHealthSum:free.reduce((sum,p)=>sum+(p.health?summaryHealthPercent(p.health):1),0),
    elapsedDays:w.tick/TICKS_PER_DAY,adaptationDays:w.economy.adaptationDays,
    seedBucket:Math.floor(w.tick/250),difficulty:threatModifiers382(w)}).points;
}
/** Schema 629: the ThreatBig category of Randy's RandomMain (randy-main-629.ts).
 * The incident is drawn by its Core weight among those that can fire (the
 * recent-incident factors apply, the raid ignores them), with no forced raid
 * before day 20, and fired at once: the raid by a faction drawn like
 * Cassandra's, the others by their own resolvers. False when no big threat
 * can come now (a ship reactor beacon, no colonist, the end of the game). */
export function fireRandyThreatBig629(w:World,points:number|undefined,draw:()=>number):boolean {
  const s=w.raids;
  if(!s||s.profile!=='cassandra-raids-v1'||tempMapModern261(w)||shipReactorBeacon275(w)||threatsBlocked627(w,true)||!w.pawns.some(p=>isColonist(p)&&p.state!=='dead'))return false;
  const threat=chooseHomeBigThreat(w,points,draw,Number.MAX_SAFE_INTEGER);if(!threat)return false;
  if(threat==='raid')launchHomeRaid(w,s,points,true);
  return true;
}
/** One Cassandra home raid by a faction drawn with the Core weights. The
 * draw uses the mechanical policy RNG when the colony admitted mechanoids,
 * as the historical mechanoid-or-pirate choice did; failures commit nothing
 * more than that choice did. */
function startFactionRaid331(w:World,points:number,random:{rng:number},mechRandom:{rng:number}|undefined,intro:boolean,beside=false,forced658?:Pick<RaidFactionChoice331,'factionId'|'family'>):void {
  if(intro&&w.schemaVersion>=RAID_INTRO_TACTICS_SCHEMA_546){startClassicIntro546(w,beside);return;}
  const classicIntro=intro&&w.schemaVersion>=RAID_INTRODUCTION_SCHEMA_542;
  const s=w.raids!,draw=classicIntro?random:mechRandom??random,pick=forced658??drawRaidFaction331(w,points,()=>raidRandom(draw));
  if(!pick){if(mechRandom)s.mechanoid!.rng=mechRandom.rng;return;}
  if(pick.family==='mechanoid'){
    // Schema 614: ResolveRaidStrategy for the Mechanoid faction draws the two
    // breach strategies beside StageThenAttack and EmergeFromWater.
    const strategy=raidBreach614(w.schemaVersion)?chooseMechStrategy614(w,points,mechRandom!):chooseWaterRaid481(w,points,mechRandom!)?'water':'staged';
    if(strategy==='breach'||strategy==='breach-smart'){
      const breach=chooseMechBreachComposition614(points,mechRandom!);
      if(!breach){s.mechanoid!.rng=mechRandom!.rng;return;}
      if(createMechanoidRaid(w,breach,mechRandom!,undefined,beside,{smart:strategy==='breach-smart'},points))s.lastFaction331=pick.factionId;
      return;
    }
    const water=strategy==='water';
    const waterEntry=water?waterRaidCenter481(w,mechRandom!):undefined;
    if(water&&!waterEntry){s.mechanoid!.rng=mechRandom!.rng;return;}
    // Schema 657: StageThenAttack arrives on foot or by pods, at one place or in groups.
    const plan=!water&&raidStages657(w.schemaVersion)?drawMechArrival657(w,points,mechRandom!):undefined;
    const composition=chooseMechanoidComposition(water?Math.fround(Math.fround(points)*Math.fround(.8)):plan?.points??points,mechRandom!,w.schemaVersion>=197&&!!s.mechanoid!.ranged,Number(w.schemaVersion));
    if(!composition){s.mechanoid!.rng=mechRandom!.rng;return;}
    if(water){
      if(createWaterRaid481(w,composition,mechRandom!,beside,waterEntry??undefined,points))s.lastFaction331=pick.factionId;
      else s.mechanoid!.rng=mechRandom!.rng;
      return;
    }
    if(createMechanoidRaid(w,composition,mechRandom!,undefined,beside,undefined,points,plan))s.lastFaction331=pick.factionId;
    return;
  }
  const composition=intro?undefined:pick.family==='pirate'?pirateComposition571(w.schemaVersion,points,random,chooseRaidComposition):chooseRaidComposition331(points,pick.family,random);
  // Schema 347: after a tutorial (whose raid took the first serial) the
  // introductory raid is still Core's one forced-downed raider.
  const afterTutorial=intro&&tutorialOrigin347(w);
  const count=composition?.roster.length??(s.serial===0||afterTutorial||classicIntro?1:2),sites=raidEntries(w,s.rng,count);
  const family=pick.family;
  const recompose333=(budget:number,r:{rng:number})=>family==='pirate'?pirateComposition571(w.schemaVersion,budget,r,chooseRaidComposition):chooseRaidComposition331(budget,family,r);
  if(!sites||!createRaidGroup(w,{count,sites,random,faction331:{factionId:pick.factionId,family},...(composition?{composition,recompose333}:{}),...beside?{concurrent341:true}:{},...classicIntro?{classicIntro542:true}:{},...afterTutorial?{forceOneDowned347:true}:{}}))return;
  if(mechRandom){s.mechanoid!.rng=mechRandom.rng;s.mechanoid!.lastFaction='outlaws';}
  s.lastFaction331=pick.factionId;
}

/** Schema 658: IncidentDefOf.RaidEnemy with its faction already set
 * (TimedDetectionRaids): everything else is an ordinary raid of that faction,
 * beside another one if there is any. */
export function launchForcedRaid658(w:World,points:number,factionId:number):boolean {
  const s=w.raids,family=raidFamilyOfFaction331(w,factionId);
  if(!s||s.profile!=='cassandra-raids-v1'||!family||family==='mechanoid'&&!s.mechanoid)return false;
  const before=s.serial,random={rng:s.rng};
  startFactionRaid331(w,points,random,s.mechanoid?{rng:s.mechanoid.rng}:undefined,false,raidSlotTaken341(w),{factionId,family});
  if(s.serial>before)return true;
  s.rng=random.rng;return false;
}

/** Classical introduction draws from the campaign's shared gameplay stream.
 * A refused opportunity still consumed all draws made before its refusal. */
function startClassicIntro546(w:World,beside:boolean):void {
  const random={rng:w.rng},draw=()=>raidRandom(random);
  const pick=drawIntroFaction546(w,draw);
  if(pick&&(pick.family==='pirate'||pick.family==='tribe')){
    const strategy=drawIntroStrategy546(draw),mode=drawIntroArrival546(pick.family,strategy==='staged',draw);
    draw();const sites=raidEntries(w,random.rng,1);
    const faction331={factionId:pick.factionId,family:pick.family};
    if(sites&&createRaidGroup(w,{count:1,sites,random,faction331,classicIntro542:true,introTactics546:{strategy,mode},...beside?{concurrent341:true}:{}})){
      w.raids!.lastFaction331=pick.factionId;
      if(w.raids!.mechanoid)w.raids!.mechanoid!.lastFaction='outlaws';
    }
  }
  w.rng=random.rng;
}
/** Remove only an actor physically at the boundary, after travel/recovery.
 * Export carried equipment with identity/quality/HP; ground loot stays here. */
export function exitRaider(w:World,p:Pawn):boolean {
  if(!w.pawns.includes(p))return false;
  const source=raidSource261(w,p.raid?.group);
  if(source?.tempIncident261||source?.caravan261||source?.rwsAssault480)return false; // True WorldPawn exit follows the global pass.
  if(isColonist(p)||p.prisoner&&!p.prisoner.escape||carrierOf(w,p.id))return false;
  if(!p.raid?.exiting||!atMapEdge(w,p)||p.moveCooldown>0||(p.motion?.end??0)>w.tick||p.melee?.strike||p.shooting?.stance||p.need||p.state==='sleeping'||(p.stun?.untilCore??0)>w.tick*10||p.state==='dead'||p.state==='downed')return false;
  // Schema 647: a kidnapper leaves with its victim through the WorldPawns exit; a thief takes its loot along.
  if(kidnapping261(p))return false;
  const loot=stolenCargo647(w,p);
  const items=w.piles.filter(i=>(i.owner.type==='apparel'||i.owner.type==='equipment'||w.schemaVersion>=RAID_DRIFTER_GEAR_SCHEMA_529&&i.owner.type==='inventory')&&i.owner.pawnId===p.id);
  if(w.piles.some(i=>i.owner.type==='pawn'&&i.owner.pawnId===p.id)||p.interruptedCargo||p.equipmentDropPending)return false;
  const released=p.prisoner?.releasedAt!==undefined?{reason:'released' as const,capturedAt:p.prisoner.capturedAt,releasedAt:p.prisoner.releasedAt}:{};
  w.raids!.departed.push({group:p.raid.group,pawnId:p.id,name:p.name,cell:{x:p.x,z:p.z},tick:w.tick,items,...released});w.piles=filterPileEntries(w.piles,i=>!items.includes(i));w.pawns=w.pawns.filter(q=>q!==p);
  for(const q of w.pawns)if(q.shooting?.order?.targetId===p.id||q.melee?.order?.targetId===p.id||q.tactics?.targetId===p.id){stopRaidEngagement(q);if((q.motion?.end??0)<=w.tick&&q.state==='moving')q.state='idle';}
  log(w,p.prisoner?.releasedAt!==undefined?`${p.name} quitte librement la carte après sa libération, avec ses objets portés.`:p.prisoner?`${p.name} s'est échappé au bord de la carte avec ses objets portés.`:loot?`${p.name} quitte la carte en emportant ${loot.quantity>1?`${loot.quantity} × `:''}${(ITEM_DEFINITIONS[loot.item]?.label??loot.item).toLowerCase()} (volé).`:`${p.name} quitte la carte avec son équipement porté.`);return true;
}
/** Developer mode only (dev-actions.ts): a home raid right now with the given
 * threat points, through the same functions as a due storyteller opportunity (the
 * faction draw, the composition, the entry cells, the group). Nothing of the
 * calendar is consumed or rescheduled. Only the storyteller's calendar draws
 * such raids (the historical camp calendar has its own fixed groups). True when
 * raiders really arrived. */
export function startDevRaid(w:World,points:number):boolean {
  const s=w.raids;if(!s||s.profile!=='cassandra-raids-v1'||!w.pawns.some(p=>isColonist(p)&&p.state!=='dead'))return false;
  const before=s.serial,random={rng:s.rng},beside=raidSlotTaken341(w);
  if(w.schemaVersion>=331&&w.worldFactions){
    startFactionRaid331(w,points,random,s.mechanoid?{rng:s.mechanoid.rng}:undefined,false,beside);
  }else{
    const composition=chooseRaidComposition(points,random),count=composition.roster.length,sites=raidEntries(w,s.rng,count);
    if(sites)createRaidGroup(w,{count,sites,random,composition,recompose333:chooseRaidComposition,...beside?{concurrent341:true}:{}});
  }
  return s.serial>before;
}
