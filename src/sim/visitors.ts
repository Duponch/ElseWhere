import {processSelfTend659} from './self-tend-659.ts';
import {relativesNotice659} from './notices-659.ts';
import {rowDisabled655} from './scenario-rules-655.ts';
import {caravanPackStream654,drawTraderPackKinds654,isTraderPacks654,makeCaravanPacks654} from './trader-packs-654.ts';
import {markPileContentWrite379} from './ordinary-pile-source-379.ts';
import { SCHEMA_594 } from './schema-594.ts';
import {appendPileEntries,filterPileEntries,pileById} from './pile-identity-directory.ts';
import {giveBornTraits361} from './trait-generation-361.ts';
import {homeRecentFactor341,recordHomeIncident341} from './recent-incidents-341.ts';
import {isRandy629} from './game-profile.ts';
import {journalLetter352,actors352} from './letter-producers-352.ts';
import {assignPileOwner} from './pile-index.ts';
import {isBlowbackSchema340,isGunKind340} from './blowback-340.ts';
import {gunKindWeapon342} from './guns-342.ts';
import {shipCasketHumanReferences277} from './ship-casket-notifications-277.ts';
import {isSchema263OrLater} from '../sim/schema-compatibility-257.ts';
import {bindBornHumanFaction259,bornFactionForDef259} from './world-affiliation-259.ts';
import {tempMapModern261,tempMapAdoptedAtCore261,tempMapTarget261,homeIncidentsBlocked261} from './temp-map-incidents-261.ts';
import {populationIntent320} from './population-intent-320.ts';
import {allyIncidentFraction332,caravanApparel332,caravanGuardPoints332,caravanLabel332,caravanSeed332,caravanStayCore332,chooseCaravanGuards332,drawCaravanSource332,drawCaravanTraderKind332,generateCaravanStock332,
  CARAVAN_FAMILY_BY_DEF_332,CARAVAN_GUARDS_332,CARAVAN_MAX_MEMBERS_332,CARAVAN_TRADER_KINDS_332,CARAVAN_TRADERS_332,type CaravanTraderKind332} from './trader-caravans-332.ts';
import {notifyMemberExitedMap645,playerRelation645} from './diplomacy-645.ts';
import {newWeaponState} from './equipment-rules.ts';
import {caravanKindSellsSlaves626,drawSlaveCount626,isSlaveTrade626,makeCaravanSlave626,slaveName626,slaveStream626} from './slave-trade-626.ts';
import { releaseAllowedAreaReturn } from './allowed-area-state.ts';
import { activeThreat,distanceSquared,factionsHostile,hostileTo,isColonist,isAdmittedVisitorGuest,playerCombatFaction } from './affiliation.ts';
import { treatmentTarget,medicalRestNeeded } from './care-rules.ts';
import { processMedicalGuestNeeds } from './medical-guest-needs.ts';
import { newApparelState } from './apparel-rules.ts';
import { processEating } from './eating.ts';
import { adjacentTable } from './dining.ts';
import { captureStandability } from './furniture-travel.ts';
import { HEAT_UNIT } from './heat-rules.ts';
import { retryInterruptedCargo } from './interrupted-cargo.ts';
import { mealQuantity } from './items.ts';
import { offerFoodNeed300,processDraftSleep,type NeedContext } from './needs.ts';
import { copyPileCondition } from './pile-condition.ts';
import { freshRot } from './food-preservation.ts';
import { carrierOf,releaseRescue,syncPatient } from './rescue-state.ts';
import { reservedServiceCells } from './service-reservations.ts';
import { startingPawn } from './starting-pawns.ts';
import { CIVILIAN_GEAR_SCHEMA_575 } from './trader-kinds-575.ts';
import { civilianCore575,equipCivilian575,peacefulFighter575,peacefulLabel575,peacefulRoster575 } from './civilian-gear-575.ts';
import { combatApparelEnvironment490 } from './combat-gear-570.ts';
import { lordInDanger574,takeCombatDrug574 } from './raider-gear-574.ts';
import { generateBornBackground } from './background-generation.ts';
import { generateExoticStock,generateVisitorStock } from './trade-stock.ts';
import { visitorArrival,visitorAtEdge,visitorExit } from './visitor-navigation.ts';
import { humanById379 } from './human-roster-379.ts';
import { cancelShooting } from './shooting-state.ts';
import { cancelMelee } from './melee-state.ts';
import { newTactics } from './tactics-state.ts';
import { processTactics } from './tactics.ts';
import { violentWorkRefusal } from './colonist-backgrounds.ts';
import { giveVisitorGift389 } from './visitor-gifts-389.ts';
import { visitorCarryPatient389,processVisitorPickup389 } from './visitor-carry-389.ts';
import { patientClaimed } from './care-access.ts';
import type { LightReader } from './light-environment.ts';
import type { NavigationGrid,SearchBudget } from './work-planner.ts';
import { PLAN_INTERVAL } from './work-planner.ts';
import { consumeVisitorOpportunity,INTRO_VISITOR_TICK,newVisitorAgenda,visitorPoints,visitorRandom,type HomeVisitorCalendar,type VisitorGroup,type VisitorKind } from './visitor-state.ts';
import type { MaterialPile,Pawn,World } from './types.ts';

import { animalById379 } from './animal-identity-directory-379.ts';
import {drawLiveStock407,prepareLiveStock407} from './trader-animals-407.ts';
import { admitCarriers390, carrierCapacity390, carrierSpecies390, MAX_CARRIERS_390, planCarriers390 } from './visitor-carriers-390.ts';
import { processVisitorDig390, trappedVisitorExit390 } from './visitor-digging-390.ts';
import {VISITOR_TRIBAL_SCHEMA_631,generateTribalVisitorStock631,tribeVisitSource631} from './visitor-tribal-631.ts';

const log=(w:World,message:string)=>{w.events.push({tick:w.tick,type:'command',message});if(w.events.length>80)w.events.splice(0,w.events.length-80);};
export function enableVisitors(w:World,withIntro=false,prospective=false):void {
  if(w.visitors)return;
  if(tempMapModern261(w))return;
  w.visitors={profile:'cassandra-visitors-v1',adoptedAt:w.tick,rng:((w.seed^0x88c0173)>>>0)||1,serial:0,
    introAt:!prospective&&withIntro&&w.tick===0?INTRO_VISITOR_TICK:null,traveler:newVisitorAgenda(w.seed,'traveler',w.tick,prospective),visitor:newVisitorAgenda(w.seed,'visitor',w.tick,prospective),
    ...w.schemaVersion>=123?{exotic:newVisitorAgenda(w.seed,'exotic',w.tick,prospective)}:{},groups:[],departed:[]};
  // Schema 332: appended last, the very place the 331 migration adopts it.
  if(w.schemaVersion>=332)(w.visitors as HomeVisitorCalendar).caravan332=newVisitorAgenda(w.seed,'caravan',w.tick,prospective);
}
/** V122→V123 migration: discard past exotic opportunities without touching the
 * old visitor agendas, stock, actor identities, or the business RNG. */
export function adoptExoticMerchantSchedule(w:World):void {
  if(w.visitors?.profile==='cassandra-visitors-v1'&&!tempMapModern261(w)&&!w.visitors.exotic)w.visitors.exotic=newVisitorAgenda(w.seed,'exotic',w.tick);
}
/** Real Camp→Settlement commit only, never a load or an adoption. Old agendas
 * are replaced prospectively without replaying RNG or admitting past tickets. */
export function resumeProspectiveVisitorSchedule261(w:World):void {
  if((Number(w.schemaVersion)!==261&&(Number(w.schemaVersion)!==262&&!isSchema263OrLater(Number(w.schemaVersion))))||tempMapTarget261(w)||tempMapAdoptedAtCore261(w)===undefined)return;
  const s=w.visitors;if(!s){enableVisitors(w,false,true);return;}
  w.visitors={...s,profile:'cassandra-visitors-v1',introAt:null,
    traveler:newVisitorAgenda(w.seed,'traveler',w.tick,true),visitor:newVisitorAgenda(w.seed,'visitor',w.tick,true),exotic:newVisitorAgenda(w.seed,'exotic',w.tick,true),
    ...Number(w.schemaVersion)>=332?{caravan332:newVisitorAgenda(w.seed,'caravan',w.tick,true)}:{}};
}
export const groupOf=(w:World,p:Pawn)=>w.visitors?.groups.find(g=>g.id===p.visitor?.group);
export function visitorMayTrade(w:World,p:Pawn):boolean {
  const v=p.visitor,g=groupOf(w,p);
  return !!v&&v.role==='trader'&&v.phase!=='leaving'&&!!g&&!g.hostile&&g.phase!=='leaving'&&!g.lord389?.duty&&p.faction==='outlanders'
    &&p.state!=='dead'&&p.state!=='downed'&&p.state!=='sleeping'&&!p.need&&!p.burning&&!p.mental?.crisis&&!p.flee&&(p.stun?.untilCore??0)<=w.tick*10;
}
/** Core FloatMenuOptionProvider_Trade: only LordJob_TradeWithColony, a trader
 * caravan, can be sent away; an ordinary visitor with goods cannot. */
export const dismissibleTrader657=(w:World,p:Pawn):boolean=>Number(w.schemaVersion)>=657&&!!groupOf(w,p)?.caravan332&&visitorMayTrade(w,p);
/** Core mindState.traderDismissed, read by the lord at its next tick. */
export function dismissTraderCaravan657(w:World,p:Pawn):void {
  const g=groupOf(w,p);if(g?.caravan332&&dismissibleTrader657(w,p))leaveGroup(w,g,'timeout',true);
}
/** An actor aggression closes the entire visit immediately. It does not invent
 * global diplomacy, a raid mandate, or a neutral automatic counterattack. */
export function visitorGroupDanger(w:World,p:Pawn,reason:'danger'|'hostile'|'blocked'='danger'):void {
  const g=groupOf(w,p);if(!g)return;
  if(reason==='hostile'){
    g.hostile=true;
    if(w.schemaVersion>=389&&g.lord389){
      delete g.lord389.lastHarmAtCore;
      if(g.lord389.duty!=='exit-fighting')delete g.lord389.duty;
      for(const id of g.members){
        const member=humanById379(w.pawns,id);
        if(member?.rescue?.visitorExit389)releaseRescue(w,member);
      }
    }
  }
  leaveGroup(w,g,reason);
}
/** A person made prisoner leaves the visiting lord, not the map. Keep other
 * members (including frozen departures/casket holders) under their own lord;
 * there is never a second visitor copy of the prisoner. */
export function detachCapturedVisitor384(w:World,p:Pawn):void {
 const visit=p.visitor;if(!visit)return;
 const group=groupOf(w,p);delete p.visitor;
 if(group&&w.visitors){
   group.members=group.members.filter(id=>id!==p.id);
   // Schema 626/631: a slave or a sold prisoner arrested leaves the lists that name him.
   if(group.slaveIds626){group.slaveIds626=group.slaveIds626.filter(id=>id!==p.id);if(!group.slaveIds626.length)delete group.slaveIds626;}
   if(group.soldIds631){group.soldIds631=group.soldIds631.filter(id=>id!==p.id);if(!group.soldIds631.length)delete group.soldIds631;}
   if(group.lord389?.lostMembers?.includes(p.id)){
     group.lord389.lostMembers=group.lord389.lostMembers.filter(id=>id!==p.id);
     if(!group.lord389.lostMembers.length)delete group.lord389.lostMembers;
   }
   if(![...w.pawns,...shipCasketHumanReferences277(w)].some(q=>q.visitor?.group===group.id)){
     if(group.carrierIds390?.length)leaveGroup(w,group,'danger');
     else w.visitors.groups=w.visitors.groups.filter(g=>g!==group);
   }
 }
 for(const q of w.pawns)if(q.trade?.traderId===p.id){delete q.trade;q.path=[];if(q.state==='moving'&&q.moveCooldown===0)q.state='idle';}
}
function leaveGroup(w:World,g:VisitorGroup,reason:VisitorGroup['reason'],dismissed=false):void {
  if(g.phase==='leaving'){if(reason==='hostile'){g.reason=reason;g.hostile=true;}return;}
  g.phase='leaving';g.reason=reason;
  if(w.schemaVersion>=389&&g.caravan332)(g.lord389??={}).escortStartedAtCore=w.tick*10;
  for(const p of [...w.pawns,...shipCasketHumanReferences277(w)])if(p.visitor?.group===g.id){
    if(w.schemaVersion>=389)clearVisitorDefense(p);
    p.visitor.phase='leaving';p.visitor.goal=null;delete p.visitor.wanderUntilCore389;delete p.visitor.defenseRetryCore389;
    // A visit deadline changes its agenda, not an accepted medical service or
    // the captured movement of a carried guest. Departure resumes after care.
    if(isAdmittedVisitorGuest(p)&&(carrierOf(w,p.id)||p.need||treatmentTarget(p)||medicalRestNeeded(p)))continue;
    p.path=[];p.planCooldown=0;
    if(p.need?.kind==='sleep'&&p.state!=='dead'&&p.state!=='downed'){p.need=null;p.state='idle';}
  }
  if(g.caravan332){
    // Core MessageTraderCaravanLeaving and the visitor danger exits.
    const label=caravanLabel332(w,g.caravan332);
    log(w,dismissed?`La caravane commerciale (${label}) a été congédiée et repart.`:reason==='timeout'?`La caravane commerciale (${label}) repart avec ses marchandises restantes.`:reason==='hostile'?`La caravane commerciale (${label}) interrompt les échanges après une agression et se retire.`:`La caravane commerciale (${label}) interrompt sa halte face au danger.`);
    return;
  }
  log(w,reason==='timeout'?'Les visiteurs terminent leur halte et cherchent la sortie.':reason==='hostile'?'Les visiteurs interrompent les échanges après une agression et se retirent.':g.lord389?.duty==='take-wounded'?'Les visiteurs emportent leurs blessés.':'Les visiteurs interrompent leur halte face au danger.');
}

/** Adult Peaceful options, Core weights20/10/10 and costs45/60/40. Before
 * schema 575 (peacefulRoster575): no leader limit, a shirt and a meal. */
export function groupProfiles(random:{rng:number},points:number):string[] {
  const kinds=[{name:'Villageois',cost:45,weight:20},{name:'Garde',cost:60,weight:10},{name:'Conseiller',cost:40,weight:10}],out:string[]=[];
  // MinPointsToGenerateAnything prefers the sole fighter (guard60), ×1.2.
  const maximum=Math.max(72,points<=70?35+points*15/70:50+(points-70)*50/630);
  while(points>=40&&out.length<12){const options=kinds.filter(k=>k.cost<=points&&k.cost<=maximum);let draw=visitorRandom(random)*options.reduce((n,k)=>n+k.weight,0);const chosen=options.find(k=>(draw-=k.weight)<0)??options.at(-1)!;out.push(chosen.name);points-=chosen.cost;}
  return out;
}
/** All actor IDs, stock and random draws are speculative until entry and space
 * are accepted. A refused opportunity creates neither a person nor a pile. */
function arrive(w:World,kind:VisitorKind,intro=false,exotic=false):boolean {
  const s=w.visitors!;
  if(!w.pawns.some(p=>isColonist(p)&&p.state!=='dead')||w.pawns.some(p=>p.faction==='outlaws'&&!p.prisoner&&activeThreat(p))||s.serial>=Number.MAX_SAFE_INTEGER||s.departed.length+w.pawns.length+civilianAwayCounts(w).people>=w.width*w.height)return false;
  // Schema 575: Core's Peaceful group (one councilman at most), each person
  // born with the gear of its kind; the exotic merchant keeps its profile.
  const gear575=!exotic&&w.schemaVersion>=CIVILIAN_GEAR_SCHEMA_575;
  const random={rng:exotic?((w.seed^w.tick^s.serial^0xe70c)>>>0)||1:s.rng};
  // Schema 631: a friendly tribe may send the visit (NeutralGroup: any friendly Peaceful faction), on a stream of its own.
  const tribe631=!exotic&&w.schemaVersion>=VISITOR_TRIBAL_SCHEMA_631&&gear575&&w.worldFactions?tribeVisitSource631(w,s.serial):undefined;
  const kinds575=gear575?peacefulRoster575(tribe631?'tribe':'outlander',random,intro?40+Math.floor(visitorRandom(random)*60):visitorPoints(random,kind)):undefined;
  const profiles=exotic?['Négociant exotique']:kinds575?kinds575.map(peacefulLabel575):groupProfiles(random,intro?40+Math.floor(visitorRandom(random)*60):visitorPoints(random,kind));
  const arrival=visitorArrival(w,Math.floor(visitorRandom(random)*4294967296),profiles.length,kind);
  if(!profiles.length||!arrival||!civilianAdmissionFits(w,profiles.length))return false;
  const id=s.serial+1,merchant=exotic?0:kind==='visitor'&&visitorRandom(random)<.75?Math.floor(visitorRandom(random)*profiles.length):-1;
  if(w.schemaVersion>=389&&w.worldFactions&&!tribe631){
    const factionId=bornFactionForDef259(w,'OutlanderCivil');
    if(factionId!==undefined&&w.worldFactions.relations.some(r=>r.kind==='hostile'&&r.aId===Math.min(factionId,w.worldFactions!.playerFactionId)&&r.bId===Math.max(factionId,w.worldFactions!.playerFactionId)))return false;
  }
  const pawns:Pawn[]=[],piles:MaterialPile[]=[],environment575=gear575?combatApparelEnvironment490(w):undefined;let nextId=w.nextId;
  for(let i=0;i<profiles.length;i++){
    const kind575=kinds575?.[i];
    const factionId=(Number(w.schemaVersion)===259||Number(w.schemaVersion)===260||(Number(w.schemaVersion)===261||(Number(w.schemaVersion)===262||isSchema263OrLater(Number(w.schemaVersion)))))&&w.worldFactions?(tribe631?tribe631.factionId:bornFactionForDef259(w,'OutlanderCivil')):undefined;if((Number(w.schemaVersion)===259||Number(w.schemaVersion)===260||(Number(w.schemaVersion)===261||(Number(w.schemaVersion)===262||isSchema263OrLater(Number(w.schemaVersion)))))&&w.worldFactions&&factionId===undefined)return false;
    const p=startingPawn(nextId++,`${profiles[i]} ${id}.${i+1}`,arrival.sites[i]!.x,arrival.sites[i]!.z,0,55,w.seed,w.tick,w.schemaVersion);
    p.faction='outlanders';if((Number(w.schemaVersion)===259||Number(w.schemaVersion)===260||(Number(w.schemaVersion)===261||(Number(w.schemaVersion)===262||isSchema263OrLater(Number(w.schemaVersion)))))&&w.worldFactions&&!bindBornHumanFaction259(w,p,factionId!))return false;p.foodPolicyId=w.foodPolicies[0]!.id;
    delete p.apparelPolicyId;delete p.apparelAutomation;delete p.nextApparelCheckAt;
    for(const value of Object.values(p.skills))if(typeof value==='object'){value.level=0;value.passion=0;}
    // Schema 370: a Peaceful group (PawnGroupKindWorker_Normal) requires violence.
    if(w.schemaVersion>=191)generateBornBackground(w,p,w.seed,kind575?peacefulFighter575(kind575):profiles[i]==='Garde',i===merchant,{violent:!(exotic&&i===merchant),fallbackFaction:tribe631?'TribeCivil':'OutlanderCivil',...kind575?{kind:civilianCore575(kind575)}:{}});
    if(kind575)giveBornTraits361(w,p,false,w.seed,civilianCore575(kind575));else giveBornTraits361(w,p);
    for(const key of Object.keys(p.priorities) as (keyof Pawn['priorities'])[])p.priorities[key]=0;
    p.visitor={group:id,role:kind==='traveler'?'traveler':i===merchant?'trader':'visitor',...exotic&&i===merchant?{merchantKind:'exotic' as const}:{},phase:'arriving',goal:{...arrival.parking[i]!},personalFoodIds:[]};
    if(kind575){
      // GenerateGearFor, then TryConvertOnePawnToSmallTrader gives the wares.
      const gear=equipCivilian575(w,p,kind575,nextId,()=>visitorRandom(random),environment575!);
      piles.push(...gear.piles);nextId=gear.nextId;p.visitor.personalFoodIds=gear.foodIds;
      if(i===merchant){const stock=tribe631?generateTribalVisitorStock631(random.rng,p.id,nextId,w.tick,w.schemaVersion):generateVisitorStock(random.rng,p.id,nextId,w.tick,w.schemaVersion);piles.push(...stock.piles);nextId=stock.nextId;random.rng=stock.rng;}
      pawns.push(p);continue;
    }
    piles.push({id:nextId++,kind:'apparel',item:'cloth-shirt',quantity:1,owner:{type:'apparel',pawnId:p.id},apparel:newApparelState('cloth-shirt',undefined,w.schemaVersion)});
    if(i===merchant){const stock=exotic?generateExoticStock(random.rng,p.id,nextId,w.tick,w.schemaVersion):generateVisitorStock(random.rng,p.id,nextId,w.tick,w.schemaVersion);piles.push(...stock.piles);nextId=stock.nextId;random.rng=stock.rng;}
    // Preserve Core's food draw before the explicit fine→simple substitution.
    const foodDraw=visitorRandom(random),item=foodDraw<.75?'simple-meal':'survival-meal',quantity=visitorRandom(random)<5/6?3:2,foodId=nextId++;
    piles.push({id:foodId,kind:'food',item,quantity,owner:{type:'inventory',pawnId:p.id},...freshRot(item,w.tick)});p.visitor.personalFoodIds=[foodId];
    pawns.push(p);
  }
  const durationCore=kind==='visitor'?8000+Math.floor(visitorRandom(random)*14000):0;
  if(!Number.isSafeInteger(nextId)||!civilianAdmissionFits(w,profiles.length,piles.length))return false;
  w.nextId=nextId;w.pawns.push(...pawns);appendPileEntries(w.piles,...piles);if(!exotic)s.rng=random.rng;s.serial=id;
  s.groups.push({id,kind,members:pawns.map(p=>p.id),entry:arrival.entry,spot:arrival.spot,phase:'arriving',startedAt:w.tick,arrivedAt:null,durationCore,hostile:false});
  log(w,kind==='traveler'?`${pawns.length} passant(s) traverse(nt) la région.`:exotic?'Un négociant exotique approche de la colonie avec ses marchandises.':`${pawns.length} visiteur(s) approche(nt) de la colonie${merchant>=0?' ; un marchand porte quelques marchandises':''}.`);
  // Core: VisitorGroup and TravelerGroup are NeutralEvent letters.
  journalLetter352(w,exotic?'positive':'neutral',kind==='traveler'?'Voyageurs':exotic?'Négociant exotique':'Visiteurs',actors352(pawns.map(p=>p.id)));
  relativesNotice659(w,pawns,'visitors',kind!=='traveler');
  return true;
}
function clearVisitorDefense(p:Pawn):void {
  if(!p.tactics)return;
  delete p.tactics;cancelShooting(p);cancelMelee(p);p.path=[];p.planCooldown=0;
}

export function signalVisitorHarm389(w:World,p:Pawn,atCore=w.tick*10):void {
  const g=groupOf(w,p);
  if(!g?.caravan332||g.phase!=='arriving')return;
  const lord=g.lord389??={};
  if(lord.duty!=='defend-arrival'){
    lord.duty='defend-arrival';
    for(const id of g.members){
      const member=humanById379(w.pawns,id);
      if(member){member.path=[];member.planCooldown=0;}
    }
  }
  lord.lastHarmAtCore=atCore;
}

function advanceVisitorLord389(w:World,g:VisitorGroup,members:Pawn[],held:Pawn[]):void {
  const factionMember=members.find(p=>p.worldAffiliation259?.factionId!=null);
  if(factionMember&&factionsHostile(playerCombatFaction,factionMember,w)&&!g.hostile)visitorGroupDanger(w,factionMember,'hostile');
  const fightingExit=g.lord389?.duty==='exit-fighting';
  const moving:Pawn[]=[];
  if(g.phase!=='leaving'||g.caravan332&&!fightingExit){
    for(const p of members){
      if(p.state!=='downed'&&p.state!=='dead'){moving.push(p);continue;}
      const losses=(g.lord389??={}).lostMembers??=[];
      if(!losses.includes(p.id))losses.push(p.id);
    }
  }
  if(g.caravan332&&!fightingExit){
    const losses=g.lord389?.lostMembers;
    const carrierLosses=g.carrierLosses390??0;
    if(losses?.length||carrierLosses){
      const lord=g.lord389??={};
      const total=g.members.length+(g.carrierIds390?.length??0)+carrierLosses;
      const fractionLost=(losses?.length??0)+carrierLosses>=Math.fround(total*Math.fround(.2));
      const lostTrader=members.some(p=>p.visitor?.role==='trader'&&losses?.includes(p.id));
      if(fractionLost||lostTrader&&g.phase!=='leaving'){
        delete lord.duty;delete lord.lastHarmAtCore;
        if(fractionLost)lord.duty='exit-fighting';
        leaveGroup(w,g,'danger');
      }
    }
  }
  const core=w.tick*10;
  if(w.schemaVersion>=390&&Math.floor(core/197)!==Math.floor((core-10)/197)){
    const trapped=trappedVisitorExit390(w,members,g);
    if(trapped&&!g.digExit390){
      leaveGroup(w,g,'blocked');
      g.digExit390=true;
      delete g.lord389?.exit;
      if(g.lord389?.duty==='defend-arrival'||g.lord389?.duty==='take-wounded'){
        delete g.lord389.duty;delete g.lord389.lastHarmAtCore;
        for(const p of members)if(p.rescue?.visitorExit389)releaseRescue(w,p);
      }
      for(const p of members){p.visitor!.goal=null;p.path=[];p.planCooldown=0;}
      log(w,'Le groupe en visite est piégé et cherche un passage vers le bord de la carte.');
    }else if(!trapped&&g.digExit390){
      delete g.digExit390;
      for(const id of g.carrierIds390??[]){
        const a=animalById379(w,id);
        if(a?.traderCarrier390?.dig){delete a.traderCarrier390.dig;a.path=[];}
      }
      if(g.caravan332)(g.lord389??={}).duty='exit-fighting';
      for(const p of members){p.visitor!.goal=null;delete p.visitor!.dig390;p.path=[];p.planCooldown=0;}
    }
  }
  if(g.phase==='leaving')return;
  if(Math.floor(core/197)!==Math.floor((core-10)/197)&&moving.some(p=>(p.health?.heatstroke??0)>.15*HEAT_UNIT||(p.health?.hypothermia??0)>.15*HEAT_UNIT)){
    if(g.lord389?.duty==='defend-arrival'){delete g.lord389.duty;delete g.lord389.lastHarmAtCore;}
    leaveGroup(w,g,'danger');return;
  }
  if(g.lord389?.duty==='defend-arrival'){
    if(core-g.lord389.lastHarmAtCore!<=1200)return;
    delete g.lord389.duty;delete g.lord389.lastHarmAtCore;
    for(const p of moving)clearVisitorDefense(p);
  }
  if(g.phase==='arriving'&&Math.floor(core/205)!==Math.floor((core-10)/205)&&moving.length
    &&moving.every(p=>distanceSquared(p,g.spot)<=100&&p.visitor!.goal&&(p.path.length||distanceSquared(p,p.visitor!.goal)===0))
    &&(g.carrierIds390?.every(id=>{const animal=animalById379(w,id);return animal&&distanceSquared(animal,g.spot)<=100;})??true)){
    g.phase='staying';g.arrivedAt=w.tick;
    for(const p of members){p.visitor!.phase='staying';p.visitor!.goal=null;p.path=[];p.planCooldown=0;}
    for(const p of held)if(p.visitor?.group===g.id){p.visitor.phase='staying';p.visitor.goal=null;}
    log(w,g.caravan332?'La caravane commerciale fait halte près de la colonie.':'Les visiteurs font halte près de la colonie.');
  }
  if(g.phase!=='staying')return;
  if(!g.caravan332&&core%800===0&&moving.length&&members.some(p=>p.state==='downed'&&!p.burning&&!carrierOf(w,p.id)&&!patientClaimed(w,p.id,moving[0]!))){
    (g.lord389??={}).duty='take-wounded';
    leaveGroup(w,g,'danger');
    return;
  }
  if((w.tick-g.arrivedAt!)*10>g.durationCore){
    giveVisitorGift389(w,g,moving);
    leaveGroup(w,g,'timeout');
  }
}

/** Tick controller: calendar opportunities are consumed even if blocked;
 * duration, danger and physical presence are independent from notifications. */
export function advanceVisitors(w:World):void {
  const s=w.visitors;if(!s)return;
  const modern=w.schemaVersion>=389;
  const held=modern&&s.groups.length?shipCasketHumanReferences277(w):[];
  for(const g of s.groups){
    if(modern&&g.kind==='visitor'){
      const members:Pawn[]=[];
      for(const id of g.members){
        const p=humanById379(w.pawns,id);
        if(p?.visitor?.group===g.id){
          const food=p.visitor.personalFoodIds;
          for(let i=food.length-1;i>=0;i--){
            const item=pileById(w,food[i]);
            if(!item||(item.owner.type!=='inventory'&&item.owner.type!=='pawn')||item.owner.pawnId!==p.id)food.splice(i,1);
          }
          members.push(p);
        }
      }
      if(members.length||g.carrierIds390?.length||held.some(p=>p.visitor?.group===g.id))advanceVisitorLord389(w,g,members,held);
      continue;
    }
    const members=[...w.pawns,...shipCasketHumanReferences277(w)].filter(p=>p.visitor?.group===g.id);
    for(const p of members)if(w.pawns.includes(p))p.visitor!.personalFoodIds=p.visitor!.personalFoodIds.filter(id=>w.piles.some(i=>i.id===id&&(i.owner.type==='inventory'||i.owner.type==='pawn')&&i.owner.pawnId===p.id));
    if(g.phase==='leaving')continue;
    const moving=members.filter(p=>p.state!=='dead'&&p.state!=='downed');
    const thermalCheck=Math.floor(w.tick*10/197)!==Math.floor((w.tick-1)*10/197);
    if(members.some(p=>!!p.burning||p.state==='dead'||p.state==='downed')||thermalCheck&&moving.some(p=>(p.health?.heatstroke??0)>.15*HEAT_UNIT||(p.health?.hypothermia??0)>.15*HEAT_UNIT)
      ||moving.some(p=>w.pawns.some(q=>activeThreat(q)&&hostileTo(p,q,w)&&(p.x-q.x)**2+(p.z-q.z)**2<=25**2))){leaveGroup(w,g,'danger');continue;}
    if(g.phase==='arriving'&&moving.length&&moving.every(p=>p.visitor!.goal&&p.x===p.visitor!.goal.x&&p.z===p.visitor!.goal.z&&p.moveCooldown===0)){
      if(g.kind==='traveler'){leaveGroup(w,g,'timeout');for(const p of moving)p.visitor!.goal={...g.spot};}
      else {g.phase='staying';g.arrivedAt=w.tick;for(const p of members)p.visitor!.phase='staying';log(w,g.caravan332?'La caravane commerciale fait halte près de la colonie ; son marchand attend les échanges.':'Les visiteurs font halte près de la colonie.');}
    }
    if(g.phase==='staying'&&(w.tick-g.arrivedAt!)*10>g.durationCore)leaveGroup(w,g,'timeout');
  }
  if(s.groups.length){
    const frozen=modern?held:shipCasketHumanReferences277(w);
    s.groups=s.groups.filter(g=>g.carrierIds390?.length||g.members.some(id=>humanById379(w.pawns,id)?.visitor?.group===g.id)||frozen.some(p=>p.visitor?.group===g.id));
  }
  // Maintain the same real groups above, but leave historical home tickets
  // literally dormant. TempMap MTB admissions own their separate shared RNG.
  if(s.profile==='temp-travelers261-v1'||tempMapModern261(w))return;
  // Schema 341: each arrival that really happens joins the home record of
  // recent incidents (Core VisitorGroup and TravelerGroup, FactionArrival).
  // Schema 629: Randy has no ClassicIntro nor FactionInteraction comps. The
  // agendas keep their clocks and consume their opportunities, admitting no one;
  // the FactionArrival category of his RandomMain sends the groups (fireRandyArrival629).
  const randy=isRandy629(w);
  if(s.introAt!==null&&w.tick>=s.introAt){const due=w.tick===s.introAt;s.introAt=null;if(due&&!randy&&!rowDisabled655(w,'visitor-group')&&arrive(w,'visitor',true))recordHomeIncident341(w,'visitor-group');}
  if(consumeVisitorOpportunity(s.traveler,'traveler',w.tick)&&!randy&&!rowDisabled655(w,'traveler-group')&&allyAccepts335(w,'traveler')&&arrive(w,'traveler'))recordHomeIncident341(w,'traveler-group');
  if(consumeVisitorOpportunity(s.visitor,'visitor',w.tick)&&!randy&&!rowDisabled655(w,'visitor-group')&&allyAccepts335(w,'visitor')&&arrive(w,'visitor'))recordHomeIncident341(w,'visitor-group');
  // From schema 332 Core's exotic caravan kind replaces this home-grown
  // merchant: its agenda keeps its clock but no longer admits anyone.
  if(s.exotic&&consumeVisitorOpportunity(s.exotic,'exotic',w.tick)&&w.schemaVersion<332)arrive(w,'visitor',false,true);
  if(s.caravan332&&consumeVisitorOpportunity(s.caravan332,'caravan',w.tick)&&w.schemaVersion>=332&&!randy&&!rowDisabled655(w,'trader-caravan')&&arriveTraderCaravan332(w))recordHomeIncident341(w,'trader-caravan');
}
/** Schema 629: the FactionArrival category of Randy's RandomMain: the trader
 * caravan, the visitor group and the traveler group (weight 4 each in
 * Incidents_Map_Special), weighed by the recent-incident factors. A group that
 * cannot arrive (no allied faction, raiders about, no room) leaves the pool
 * before the draw, as Core's CanFireNow does: the draw runs without
 * replacement until one arrives. No FactionInteraction ally fraction applies. */
export function fireRandyArrival629(w:World,draw:()=>number):boolean {
  const s=w.visitors;if(!s||s.profile!=='cassandra-visitors-v1'||homeIncidentsBlocked261(w))return false;
  const recent=homeRecentFactor341(w);
  const rows:{id:'trader-caravan'|'visitor-group'|'traveler-group';fire:()=>boolean}[]=[
    {id:'trader-caravan',fire:()=>arriveTraderCaravan332(w,false)},{id:'visitor-group',fire:()=>arrive(w,'visitor')},{id:'traveler-group',fire:()=>arrive(w,'traveler')},
  ];
  for(let i=rows.length-1;i>=0;i--)if(rowDisabled655(w,rows[i]!.id))rows.splice(i,1);
  while(rows.length){
    const weight=(id:string)=>4*(recent?recent(id):1),total=rows.reduce((sum,row)=>sum+weight(row.id),0);
    let roll=draw()*total,index=rows.length-1;
    for(let i=0;i<rows.length;i++){roll-=weight(rows[i]!.id);if(roll<0){index=i;break;}}
    const row=rows.splice(index,1)[0]!;
    if(row.fire()){recordHomeIncident341(w,row.id);return true;}
  }
  return false;
}
/** Schema 655: the same groups sent by a CreateIncident part of the scenario. */
export const fireScenarioVisitors655=(w:World,kind:VisitorKind):boolean=>!!w.visitors&&!homeIncidentsBlocked261(w)&&arrive(w,kind);
/** Schema 335 StorytellerComp_FactionInteraction: travelers and visitors,
 * like trader caravans, come only for the share of the hits that the ally
 * fraction accepts (none without a friendly faction). The acceptance is a
 * private draw of this opportunity; the visitor stream is untouched. */
export function allyAccepts335(w:World,kind:'traveler'|'visitor'):boolean {
  if(w.schemaVersion<335)return true;
  const accept=allyIncidentFraction332(w);if(accept<=0)return false;if(accept>=1)return true;
  const random={rng:((w.seed^Math.imul(w.tick+1,0x9e3779b1)^(kind==='traveler'?0x7a11e335:0x715e0335))>>>0)||1};
  return visitorRandom(random)<accept;
}
/** Schema 332 Core TraderCaravanArrival. The opportunity is consumed even when
 * refused. Faction, trader kind, guards and wares are drawn from a private
 * stream of this opportunity, then committed together with a real entry;
 * a refusal creates no person, animal, pile or identity. */
export function arriveTraderCaravan332(w:World,factionInteraction=true,requested645?:{factionId:number;kind:CaravanTraderKind332}):boolean {
  const s=w.visitors as HomeVisitorCalendar;
  if(homeIncidentsBlocked261(w)||!w.foodPolicies[0]||!w.pawns.some(p=>isColonist(p)&&p.state!=='dead')||w.pawns.some(p=>p.faction==='outlaws'&&!p.prisoner&&activeThreat(p))
    ||s.serial>=Number.MAX_SAFE_INTEGER||s.departed.length+w.pawns.length+civilianAwayCounts(w).people>=w.width*w.height)return false;
  const random={rng:caravanSeed332(w.seed,w.tick,s.serial)},draw=()=>visitorRandom(random);
  // StorytellerComp_FactionInteraction: the ally fraction accepts the hit.
  // Schema 629: Randy's RandomMain has no FactionInteraction comp, so no ally acceptance draw (a friendly faction must still exist).
  // Schema 645: a caravan requested by radio (RequestTraderOption) comes from
  // its faction with its kind, forced: no ally fraction nor faction draw.
  const requestedFaction=requested645&&w.worldFactions?.factions.find(f=>f.id===requested645.factionId),requestedFamily=requestedFaction&&CARAVAN_FAMILY_BY_DEF_332[requestedFaction.def];
  if(requested645&&(!requestedFamily||requestedFaction!.lifecycle259?.defeated||playerRelation645(w.worldFactions!,requested645.factionId)?.kind==='hostile'))return false;
  if(!requested645){const accept=allyIncidentFraction332(w);if(accept<=0||factionInteraction&&draw()>=accept)return false;}
  const intent=populationIntent320(w),source=requested645?{factionId:requested645.factionId,family:requestedFamily!}:drawCaravanSource332(w,intent,draw);if(!source)return false;
  const kind=requested645?requested645.kind:drawCaravanTraderKind332(source.family,intent,draw);if(!kind)return false;
  const trader=CARAVAN_TRADERS_332[source.family],guards=chooseCaravanGuards332(caravanGuardPoints332(draw)-trader.cost,source.family,draw);
  const count=1+guards.length;if(count>CARAVAN_MAX_MEMBERS_332)return false;
  // Schema 626: a slaver caravan brings its slaves (StockGenerator_Slaves, 2 to 4), drawn on a stream of their own.
  const slaveDraw=isSlaveTrade626(w.schemaVersion)&&caravanKindSellsSlaves626(kind)?slaveStream626(w.seed,w.tick,s.serial):undefined,slaveCount=slaveDraw?drawSlaveCount626(slaveDraw):0,members=count+slaveCount;
  const salt=Math.floor(draw()*4294967296);
  // Schema 575: the trader's gear varies, so its wares follow its own ID.
  const gear575=w.schemaVersion>=CIVILIAN_GEAR_SCHEMA_575;
  const newStock=w.schemaVersion>=390?generateCaravanStock332(random.rng,w.nextId,w.nextId+(gear575?1:3),w.tick,kind,w.schemaVersion):undefined;
  // Schema 654: the packed furniture and televisions, on a stream of their own; GenerateCarriers counts them among the wares.
  const packStream=isTraderPacks654(w.schemaVersion)?caravanPackStream654(w.seed,w.tick,s.serial):undefined,packKinds=packStream?drawTraderPackKinds654(kind,packStream):[];
  const carrierCount=Math.ceil(((newStock?.piles.length??0)+packKinds.length)/8);
  if(carrierCount>MAX_CARRIERS_390)return false;
  let wares=drawLiveStock407(w,kind,salt);
  if(wares.length&&(carrierCount+wares.length>MAX_CARRIERS_390||!carrierCapacity390(w,carrierCount+wares.length)))wares=[];
  let arrival=visitorArrival(w,salt,members+carrierCount+wares.length,'visitor',true);
  if(!arrival&&wares.length){wares=[];arrival=visitorArrival(w,salt,members+carrierCount,'visitor',true);}
  if(!arrival||!civilianAdmissionFits(w,members))return false;
  const id=s.serial+1,apparel=caravanApparel332(source.family),pawns:Pawn[]=[],piles:MaterialPile[]=[],environment575=gear575?combatApparelEnvironment490(w):undefined;let nextId=w.nextId;
  const label=CARAVAN_TRADER_KINDS_332[kind].label;
  for(let i=0;i<count;i++){
    const guard=i?guards[i-1]!:undefined,name=guard?CARAVAN_GUARDS_332[guard].label:label.charAt(0).toUpperCase()+label.slice(1);
    const p=startingPawn(nextId++,`${name} ${id}.${i+1}`,arrival.sites[i]!.x,arrival.sites[i]!.z,0,55,w.seed,w.tick,w.schemaVersion);
    p.faction='outlanders';if(w.worldFactions&&(source.factionId===null||!bindBornHumanFaction259(w,p,source.factionId)))return false;p.foodPolicyId=w.foodPolicies[0]!.id;
    delete p.apparelPolicyId;delete p.apparelAutomation;delete p.nextApparelCheckAt;
    for(const value of Object.values(p.skills))if(typeof value==='object'){value.level=0;value.passion=0;}
    // Schema 370: a Trader group: the guards need violence, the trader's kind its own filters.
    generateBornBackground(w,p,w.seed,!!guard,!guard,{kind:guard?CARAVAN_GUARDS_332[guard].core:trader.core});giveBornTraits361(w,p,false,w.seed,guard?CARAVAN_GUARDS_332[guard].core:trader.core);
    for(const key of Object.keys(p.priorities) as (keyof Pawn['priorities'])[])p.priorities[key]=0;
    p.visitor={group:id,role:guard?'visitor':'trader',phase:'arriving',goal:{...arrival.parking[i]!},personalFoodIds:[]};
    if(gear575&&newStock){
      // The trader's wares were drawn first; then GenerateGearFor of each kind.
      if(!guard){piles.push(...newStock.piles);nextId=newStock.nextId;random.rng=newStock.rng;}
      const gear=equipCivilian575(w,p,guard??(source.family==='tribe'?'tribal-trader':'town-trader'),nextId,draw,environment575!);
      piles.push(...gear.piles);nextId=gear.nextId;p.visitor.personalFoodIds=gear.foodIds;pawns.push(p);continue;
    }
    piles.push({id:nextId++,kind:'apparel',item:apparel,quantity:1,owner:{type:'apparel',pawnId:p.id},apparel:newApparelState(apparel,undefined,w.schemaVersion)});
    // Schema 340: Gun-tagged Core kinds draw their gun (blowback-340.ts).
    const fixedWeapon=guard?CARAVAN_GUARDS_332[guard].weapon:trader.weapon,coreKind=guard?CARAVAN_GUARDS_332[guard].core:trader.core;
    const weapon=isBlowbackSchema340(w.schemaVersion)&&isGunKind340(coreKind)?gunKindWeapon342(coreKind,fixedWeapon,w.seed,p.id,w.schemaVersion):fixedWeapon;
    piles.push({id:nextId++,kind:'weapon',item:weapon,quantity:1,owner:{type:'equipment',pawnId:p.id},weapon:newWeaponState(weapon)});
    if(!guard){const stock=newStock??generateCaravanStock332(random.rng,p.id,nextId,w.tick,kind,w.schemaVersion);piles.push(...stock.piles);nextId=stock.nextId;random.rng=stock.rng;}
    // The same personal provisions as a visitor; wares are never eaten.
    const foodDraw=draw(),item=foodDraw<.75?'simple-meal':'survival-meal',quantity=draw()<5/6?3:2,foodId=nextId++;
    piles.push({id:foodId,kind:'food',item,quantity,owner:{type:'inventory',pawnId:p.id},...freshRot(item,w.tick)});p.visitor.personalFoodIds=[foodId];
    pawns.push(p);
  }
  // Schema 626: the slaves, unarmed members of the group who escort the trader.
  const slaves:number[]=[];
  if(slaveDraw)for(let j=0;j<slaveCount;j++){
    const made=makeCaravanSlave626(w,{id:nextId,groupId:id,name:slaveName626(slaveDraw),site:arrival.sites[count+j]!,parking:arrival.parking[count+j]!,factionId:source.factionId,draw:slaveDraw,environment:environment575!});
    if(!made)return false;
    nextId=made.nextId;piles.push(...made.piles);pawns.push(made.pawn);slaves.push(made.pawn.id);
  }
  const durationCore=caravanStayCore332(draw);
  const telescope=!packStream&&w.schemaVersion>=396&&kind==='outlander-exotic'&&draw()<.5&&w.packed.length<32768
    ?{building:{id:nextId++,kind:'telescope' as const,x:pawns[0]!.x,z:pawns[0]!.z,orientation:0 as const,footprint:'standard' as const},owner:{type:'inventory' as const,pawnId:pawns[0]!.id}}:undefined;
  const species=carrierCount?carrierSpecies390(w,source.family,draw):undefined;
  if(!Number.isSafeInteger(nextId+carrierCount+wares.length)||!civilianAdmissionFits(w,members,piles.length)||carrierCount&&!species)return false;
  const carriers=species?planCarriers390(w,species,id,nextId,arrival.sites.slice(members,members+carrierCount),arrival.parking.slice(members,members+carrierCount),newStock!.piles,draw):[];
  if(!carriers)return false;
  const packIds={nextId:nextId+carrierCount+wares.length},packs=packStream&&packKinds.length?makeCaravanPacks654(packKinds,packStream,w.schemaVersion,w.seed,packIds,carriers.length?carriers.map(a=>a.id):[pawns[0]!.id]):[];
  if(!Number.isSafeInteger(packIds.nextId)||w.packed.length+packs.length>32768)return false;
  if(wares.length)carriers.push(...prepareLiveStock407(w,wares,id,nextId+carrierCount,arrival.sites.slice(members+carrierCount),arrival.parking.slice(members+carrierCount)));
  if(carriers.length)admitCarriers390(w,carriers);
  w.nextId=packs.length?packIds.nextId:nextId+carriers.length;w.pawns.push(...pawns);appendPileEntries(w.piles,...piles);s.serial=id;
  if(telescope)w.packed.push(telescope);
  if(packs.length)w.packed.push(...packs);
  const caravan={traderKind:kind,factionId:source.factionId};
  s.groups.push({id,kind:'visitor',members:pawns.map(p=>p.id),entry:arrival.entry,spot:arrival.spot,phase:'arriving',startedAt:w.tick,arrivedAt:null,durationCore,hostile:false,caravan332:caravan,...carriers.length?{carrierIds390:carriers.map(a=>a.id)}:{},...slaves.length?{slaveIds626:slaves}:{}});
  log(w,`Caravane commerciale : ${caravanLabel332(w,caravan)} approche avec ${members} personne(s)${slaves.length?`, dont ${slaves.length} esclave(s) à vendre`:''}. Elle vend ses marchandises et achète aussi.`);
  // Core IncidentWorker_TraderCaravanArrival: a PositiveEvent letter.
  journalLetter352(w,'positive','Caravane marchande',actors352(pawns.map(p=>p.id)));
  relativesNotice659(w,pawns,'caravan');
  return true;
}
/** Trade lists: the merchant's name, plus its caravan kind and faction. */
export function visitorMerchantLabel(w:World,p:Pawn):string {
  const caravan=groupOf(w,p)?.caravan332;
  return caravan&&p.visitor?.role==='trader'?`${p.name} · caravane, ${caravanLabel332(w,caravan)}`:p.name;
}
function personalMeal(w:World,p:Pawn):void {
  if(p.need||p.hunger>30||!captureStandability(w)(p))return;
  const source=w.piles.find(i=>p.visitor!.personalFoodIds.includes(i.id)&&i.kind==='food'&&i.owner.type==='inventory'&&i.owner.pawnId===p.id);
  if(!source)return;
  const quantity=mealQuantity(p,source,source.quantity);if(!quantity)return;
  // Two visitors may share a physical cell, but only one may claim it as a
  // dining service. Wait before changing ownership or splitting the ration.
  if(reservedServiceCells(w,p.id).has(p.z*w.width+p.x))return;
  let carry=source;
  if(quantity<source.quantity){
    if(w.piles.length>=32768||!Number.isSafeInteger(w.nextId+1))return;
    carry={...source,id:w.nextId++,quantity,owner:{type:'pawn',pawnId:p.id},...copyPileCondition(source)};markPileContentWrite379(source).quantity-=quantity;appendPileEntries(w.piles,carry);p.visitor!.personalFoodIds.push(carry.id);
  }else assignPileOwner(source,{type:'pawn',pawnId:p.id});
  p.need={kind:'eat',phase:'ingest',sourcePileId:source.id,carryPileId:carry.id,quantity,progress:0,dining:{target:{x:p.x,z:p.z},seatId:null,tableId:adjacentTable(w,p)?.id??null}};
  p.path=[];p.state='eating';
}
/** Called after shared physiology, burning and physical edge recovery. */
export function processVisitor(w:World,p:Pawn,ctx:NeedContext,combat?:{getBlocked:NavigationGrid;budget:SearchBudget;getLight:LightReader;hasAdversary:boolean}):boolean {
  if(!p.visitor)return false;
  if(p.state==='dead'||p.state==='downed'||p.moveCooldown>0||(p.motion?.end??0)>w.tick)return true;
  // Schema 574: a combat drug being taken is finished first.
  if(p.combatDrugIngest574&&takeCombatDrug574(w,p,()=>true))return true;
  if(isAdmittedVisitorGuest(p)&&processMedicalGuestNeeds(w,p,ctx,true))return true;
  if(processDraftSleep(w,p,ctx))return true;
  if(p.interruptedCargo){retryInterruptedCargo(w,p);if(p.interruptedCargo){p.state='idle';return true;}}
  const g=groupOf(w,p);if(!g)return true;
  const lord=w.schemaVersion>=389&&g.kind==='visitor';
  const duty=g.lord389?.duty;
  // Schema 626: a slave is Core's Chattel of the lord (DutyDefOf.Escort the trader, 5 cells, walking): unarmed, never defending.
  // Schema 631: a prisoner sold to the caravan keeps near the trader like the slaves it sells.
  const slave626=g.slaveIds626?.includes(p.id)===true||g.soldIds631?.includes(p.id)===true;
  if(lord){
    if(duty==='take-wounded'&&g.phase==='leaving'&&!slave626&&processVisitorPickup389(w,p,g,ctx))return true;
    const defend=!slave626&&duty!=='take-wounded'&&(g.phase==='staying'||duty==='defend-arrival'||g.phase==='leaving'&&(!!g.caravan332||g.hostile));
    if(defend&&combat&&(combat.hasAdversary||p.tactics)&&!p.need&&!p.rescue&&!violentWorkRefusal(p)){
      // Defend duty: JobGiver_TakeCombatEnhancingDrug (onlyIfInDanger).
      if(takeCombatDrug574(w,p,()=>lordInDanger574(w,p,g.members.map(id=>humanById379(w.pawns,id)).filter((q):q is Pawn=>!!q&&q.state!=='dead'))))return true;
      const center=g.phase==='staying'?g.spot:p;
      const routeCooldown=p.planCooldown;
      const fresh=!p.tactics;
      if(fresh&&w.tick*10>=(p.visitor.defenseRetryCore389??0)){
        p.tactics=newTactics();
        p.planCooldown=0;
      }
      if(p.tactics){
        processTactics(w,p,combat.getBlocked,combat.budget,combat.getLight,{center,radius:g.phase==='leaving'?18:65},true);
        if(p.tactics.targetId!==null){delete p.selfTend659;return true;}
        delete p.tactics;
        p.visitor.defenseRetryCore389=w.tick*10+200;
        if(fresh)p.planCooldown=routeCooldown;
      }
    }
    if(duty==='defend-arrival'){p.state='idle';return true;}
  }
  // Schema 659: LordToil.AllowSelfTend holds everywhere but on the way out.
  if(g.phase==='leaving'||p.bedId!==null)delete p.selfTend659;
  else if(processSelfTend659(w,p))return true;
  if(!p.rescue)personalMeal(w,p);
  // Schema 594: the Defend duty's JobGiver_GetFood while the group stays (the
  // exit duty has none). Without food of its own (Core eats the inventory
  // first), a hungry visitor eats the colony's; a trader being dealt with
  // stays put, as it does for wandering.
  if(!p.rescue&&!p.need&&p.needCooldown===0&&w.schemaVersion>=SCHEMA_594&&g.phase==='staying'&&!p.visitor.personalFoodIds.some(id=>{const i=pileById(w,id);return i?.kind==='food'&&'pawnId'in i.owner&&i.owner.pawnId===p.id;})&&!w.pawns.some(q=>q.trade?.traderId===p.id))offerFoodNeed300(w,p,ctx);
  if(p.need?.kind==='eat'){processEating(w,p,ctx);return true;}
  if(lord&&g.phase==='staying'&&(p.visitor.role!=='trader'||!w.pawns.some(q=>q.trade?.traderId===p.id))){
    if(!p.visitor.goal&&p.planCooldown===0&&w.tick*10>=(p.visitor.wanderUntilCore389??0)){
      delete p.visitor.wanderUntilCore389;
      const random={rng:((p.id^Math.imul(w.tick+1,0x9e3779b1))>>>0)||1};
      const stands=captureStandability(w);
      // The slave keeps within 5 cells of the trader; the others within 8 of the halt.
      const lead=slave626?g.members.map(id=>humanById379(w.pawns,id)).find(q=>q?.visitor?.role==='trader'&&q.state!=='dead'):undefined;
      const anchor=lead?{x:lead.x,z:lead.z}:g.spot,reach=slave626&&lead?5:8;
      for(let i=0;i<8;i++){
        const cell={x:anchor.x+Math.floor(visitorRandom(random)*(2*reach+1))-reach,z:anchor.z+Math.floor(visitorRandom(random)*(2*reach+1))-reach};
        if(distanceSquared(cell,anchor)<=reach*reach&&stands(cell)){p.visitor.goal=cell;break;}
      }
      if(!p.visitor.goal)p.visitor.wanderUntilCore389=w.tick*10+125+Math.floor(visitorRandom(random)*76);
    }
    const wander=p.visitor.goal;
    if(wander&&(p.x!==wander.x||p.z!==wander.z)){ctx.move(wander,true);if(!p.path.length&&p.moveCooldown===0)p.visitor.goal=null;}
    else {
      if(wander)p.visitor.wanderUntilCore389=w.tick*10+125+((Math.imul(p.id,31)^w.tick)>>>0)%76;
      p.visitor.goal=null;p.state='idle';
    }
    return true;
  }
  if(p.visitor.phase==='staying'||visitorMayTrade(w,p)&&w.pawns.some(q=>q.trade?.traderId===p.id&&q.trade.phase==='ready')){p.path=[];p.state='idle';return true;}
  if(g.digExit390&&p.visitor.phase==='leaving'&&processVisitorDig390(w,p,ctx))return true;
  if(p.visitor.phase==='leaving'&&!p.visitor.goal){
    if(p.planCooldown>0)return true;
    const common=lord?g.lord389?.exit:undefined;
    p.visitor.goal=common?{...common}:visitorExit(w,p);
    if(lord&&p.visitor.goal&&!common)(g.lord389??={}).exit={...p.visitor.goal};
    p.planCooldown=p.visitor.goal?0:PLAN_INTERVAL;
    if(!p.visitor.goal){p.state='idle';return true;}
  }
  // Medical pickup and suspension clear the individual route. The visit
  // still owns its travel destination and resumes it after local duties.
  const goal=p.visitor.goal??(lord&&g.phase==='arriving'?(p.visitor.goal={...g.spot}):null);
  if(!goal)return true;
  if(p.x===goal.x&&p.z===goal.z){p.state='idle';return true;}
  ctx.move(goal,true);
  if(p.rescue?.visitorExit389&&p.rescue.phase==='carry')syncPatient(w,p);
  // A blocked saved destination must be reconsidered after normal back-off.
  if(p.visitor.phase==='leaving'&&!p.path.length&&p.moveCooldown===0&&(lord?p.state!=='moving':p.planCooldown===0)){
    if(g.lord389?.exit&&distanceSquared(g.lord389.exit,goal)===0)delete g.lord389.exit;
    p.visitor.goal=null;
  }
  return true;
}
export function exitVisitor(w:World,p:Pawn):boolean {
  // Current263 departure freezes the original mind; an ongoing crisis must
  // keep its real local owner. Refuse before even filtering personal foods.
  if(isSchema263OrLater(Number(w.schemaVersion))&&p.mental?.crisis)return false;
  const v=p.visitor;
  // The shared ingestion/spoilage pass may remove food after calendar upkeep.
  if(v)v.personalFoodIds=v.personalFoodIds.filter(id=>w.piles.some(i=>i.id===id&&'pawnId' in i.owner&&i.owner.pawnId===p.id));
  if(!v||v.phase!=='leaving'||!visitorAtEdge(w,p)||p.need||p.moveCooldown>0||(p.motion?.end??0)>w.tick||p.state==='dead'||p.state==='downed'||p.state==='sleeping'||p.burning||carrierOf(w,p.id)||(p.stun?.untilCore??0)>w.tick*10||p.bombRefuge||p.interruptedCargo||p.equipmentDropPending||p.shooting?.stance||p.melee?.strike||isAdmittedVisitorGuest(p)&&(treatmentTarget(p)||medicalRestNeeded(p)))return false;
  const g=groupOf(w,p);
  if(g?.lord389?.escortStartedAtCore!==undefined&&g.lord389.duty!=='exit-fighting'&&v.role!=='trader'&&w.tick*10-g.lord389.escortStartedAtCore<=60000
    &&g.members.some(id=>{
      const merchant=humanById379(w.pawns,id);
      return merchant?.visitor?.role==='trader'&&merchant.state!=='dead'&&merchant.state!=='downed';
    }))return false;
  if(g?.carrierIds390?.length&&g.lord389?.duty!=='exit-fighting'&&v.role!=='trader')return false;
  if(g?.lord389?.duty==='take-wounded'&&g.members.some(id=>{
    const other=humanById379(w.pawns,id);
    return other?.state==='downed'&&!other.burning&&!carrierOf(w,id)&&!patientClaimed(w,id,p);
  }))return false;
  if(p.rescue?.visitorExit389){
    const patient=visitorCarryPatient389(w,p);
    if(!patient||p.rescue.phase!=='carry'||patient.interruptedCargo||patient.equipmentDropPending
      ||w.piles.some(i=>i.owner.type==='pawn'&&(i.owner.pawnId===p.id||i.owner.pawnId===patient.id))
      ||w.packed.some(i=>i.owner.type==='pawn'&&(i.owner.pawnId===p.id||i.owner.pawnId===patient.id)))return false;
    releaseRescue(w,p,true);
    if(!archiveVisitor(w,patient,p.id))return false;
  }
  return archiveVisitor(w,p);
}
function archiveVisitor(w:World,p:Pawn,carriedBy389?:number):boolean {
  const v=p.visitor!;
  const items=w.piles.filter(i=>('pawnId' in i.owner)&&i.owner.pawnId===p.id);
  if(items.some(i=>i.owner.type==='pawn')||w.packed.some(i=>i.owner.type==='pawn'&&i.owner.pawnId===p.id))return false;
  const packed=w.packed.filter(i=>i.owner.type==='inventory'&&i.owner.pawnId===p.id);
  const exitGain645=v.tended645;delete v.tended645;delete v.defenseRetryCore389;delete v.dig390;delete p.combatDrugIngest574;
  // Schema 577: the weapon a downed visitor dropped stays on the map when it
  // is carried away (armed visitors since 575); the archive keeps no link to it.
  delete p.droppedWeaponId;
  releaseAllowedAreaReturn(p);p.path=[];p.state=carriedBy389?'downed':'idle';p.visitor!.goal=null;p.bedId=null;delete p.bedSlot;delete p.medicalSleep;delete p.flee;delete p.tactics;delete p.shooting;delete p.melee;delete p.motion;delete p.crawl649;delete p.stagger;delete p.stun;
  // Schema 583: a frozen departure never socializes again; its opinion
  // memories (KilledMy* about a killer) are not part of the archive.
  if(Number(w.schemaVersion)>=583)delete p.social;
  w.visitors!.departed.push({group:v.group,tick:w.tick,pawn:structuredClone(p),items:structuredClone(items),...carriedBy389?{carriedBy389}:{},...packed.length?{packed:structuredClone(packed)}:{}});
  w.piles=filterPileEntries(w.piles,i=>!items.includes(i));w.packed=w.packed.filter(i=>!packed.includes(i));w.pawns=w.pawns.filter(q=>q!==p);
  if(![...w.pawns,...shipCasketHumanReferences277(w)].some(q=>q.visitor?.group===v.group))w.visitors!.groups=w.visitors!.groups.filter(g=>g.id!==v.group||g.carrierIds390?.length);
  for(const q of w.pawns)if(q.trade?.traderId===p.id){delete q.trade;q.path=[];if(q.state==='moving'&&q.moveCooldown===0)q.state='idle';}
  log(w,`${p.name} quitte la carte avec ses possessions restantes.`);
  // Schema 645: Faction.Notify_MemberExitedMap of a guest (a tended guest's goodwill).
  if(exitGain645!==undefined)p.visitor!.tended645=exitGain645;
  notifyMemberExitedMap645(w,p,false);
  return true;
}
import { civilianAdmissionFits,civilianAwayCounts } from './civilian-away.ts';
