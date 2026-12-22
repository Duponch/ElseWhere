import {recordIncidentTale659,recordMajorThreat659} from './tales-659.ts';
import {relativesNotice659} from './notices-659.ts';
import {bornAssaultLord647,raidAssault647} from './raid-assault-647.ts';
import {giveLoot650,raidLootShares650} from './raid-loot-650.ts';
import {bornBuildingDestroyer650,SAP_GIVE_UP_MIN_650,SAP_GIVE_UP_SPAN_650,SAPPER_BIRTH_TRIES_650,chooseSapperComposition650,newSapperLord650,sapperAdjustedPoints650,sapperBirthAllowed650,sapperBirthSeed650,sapperNotice650,sapperSelectionWeight650} from './raid-sappers-650.ts';
import {pirateRoleCost571} from './pirate-raids-571.ts';
import {drawCoreImplant574} from './raider-gear-574.ts';
import {smartRaidWeight477} from './raid-smart-477.ts';
import {BREACH_GIVE_UP_MIN_614,BREACH_GIVE_UP_SPAN_614,breachNotice614,newBreachLord614} from './raid-breach-614.ts';
import {breachAdjustedPoints614,chooseHumanBreach614,humanBreachWeight614,humanStrategyFromTicket614} from './raid-breach-strategy-614.ts';
import {chooseSiegeComposition644,newSiegeLord644,siegeAdjustedPoints644,siegeSelectionWeight644} from './raid-siege-644.ts';
import {RAIDER_CORE_GEAR_SCHEMA_570,combatApparelEnvironment490,combatGearPlan490,equipCombatPawn490,usesPirateGear571} from './combat-gear-570.ts';
import {appendPileEntries} from './pile-identity-directory.ts';
import {giveBornTraits361} from './trait-generation-361.ts';
import {isSchema275OrLater} from './schema-compatibility-257.ts';
import {journalLetter352,actors352,cell352} from './letter-producers-352.ts';
import {isConcurrentRaids341} from './concurrent-raids-341.ts';
import {isSchema263OrLater} from '../sim/schema-compatibility-257.ts';
import {bindBornHumanFaction259,bornFactionForDef259} from './world-affiliation-259.ts';
import { civilianAdmissionFits } from './civilian-away.ts';
import { newApparelState } from './apparel-rules.ts';
import { newWeaponState } from './equipment-rules.ts';
import { captureStandability } from './furniture-travel.ts';
import { atMapEdge,raidEntries } from './raid-space.ts';
import { raidRandom,type PirateRaidRole,type RaidComposition,type RaidGroup,type RaidRole } from './raid-state.ts';
import { startingPawn } from './starting-pawns.ts';
import { generateBornBackground } from './background-generation.ts';
import {validShipReactorRaidSource275} from './ship-reactor-threat-save-275.ts';
import type {ShipReactorRaidSource275} from './ship-reactor-threats-275.ts';
import type { Cell,MaterialPile,Pawn,World } from './types.ts';
import {isPirateMaker571,PIRATE_MAKERS_571} from './pirate-raids-571.ts';
import {RAID_FAMILY_MIN_POINTS_331,RAID_KINDS_331,RAID_MAKERS_331,isRaidKind331,raidFamilyOfFaction331,type RaidFamily331} from './raid-factions-331.ts';
import {raidStagePoints657,raidStages657} from './mech-arrival-657.ts';
import {RaidArrivalSpace333,drawRaidArrivalMode333,layoutRaidArrival333,raidArrivalMessage333,raidArrivalPointsFactor333,resolveRaidArrivalCenter333,type RaidArrival333} from './raid-arrival-333.ts';
import {effectiveCore297} from './core-phase-297.ts';
import type {WeaponItem} from './equipment-rules.ts';
import {isBlowbackSchema340,type GunKind340} from './blowback-340.ts';
import {gunKindWeapon342} from './guns-342.ts';
import {makeRaidDrifterGear529,RAID_DRIFTER_GEAR_SCHEMA_529} from './raid-drifter-529.ts';
import {makeIntroPenitentGear542,RAID_INTRODUCTION_SCHEMA_542} from './raid-introduction-542.ts';
import {INTRO_RAID_TICK} from './cassandra-raids.ts';
import {introStageDelay546,RAID_INTRO_TACTICS_SCHEMA_546} from './raid-intro-tactics-546.ts';
import type {RaidArrivalMode333} from './raid-arrival-333.ts';

export const RAID_ROLE_OPTIONS:readonly {role:PirateRaidRole;weight:number;weapon:'plasteel-knife'|'revolver'|'bolt-action-rifle'}[]=[
  {role:'drifter',weight:10,weapon:'plasteel-knife'},
  {role:'thrasher',weight:3,weapon:'plasteel-knife'},
  {role:'scavenger',weight:10,weapon:'revolver'},
  {role:'pirate',weight:10,weapon:'bolt-action-rifle'},
];

export interface RaidSpawnOptions {
  count:number;
  sites:readonly Cell[];
  random:{rng:number};
  composition?:RaidComposition;
  preserveCalendarRng?:boolean;
  shipReactor275?:ShipReactorRaidSource275;
  /** Schema 331 Cassandra home raid: the drawn hostile world faction. */
  faction331?:{factionId:number;family:RaidFamily331};
  /** Schema 333: the faction's group maker, to spend the points an arrival
   * mode leaves (Core AdjustedRaidPoints). Without it the roster stays. */
  recompose333?:(budget:number,random:{rng:number})=>RaidComposition;
  /** Schema 341 Cassandra home raid arriving while a raid slot is taken
   * (concurrent-raids-341.ts): an independent group with every ordinary rule. */
  concurrent341?:true;
  /** Schema 347 tutorial raid (Instruction_DownRaider): EdgeWalkIn and
   * ImmediateAttack are given, not drawn; the raiders walk in at `sites`. */
  walkInNow347?:true;
  /** Schema 347 raidForceOneDowned in a game begun as the tutorial. */
  forceOneDowned347?:true;
  /** Core ClassicIntro at 40 points, outside the tutorial. */
  classicIntro542?:true;
  introTactics546?:{mode:RaidArrivalMode333;strategy:'immediate'|'smart'|'staged'};
}
/** Core kinds of the roles whose weapon tags are exactly Gun (schema 340). */
const GUN_KIND_OF_ROLE340:Readonly<Partial<Record<RaidRole,GunKind340>>>=Object.freeze({scavenger:'Scavenger',pirate:'Pirate','town-guard':'Town_Guard','town-councilman':'Town_Councilman','mercenary-gunner':'Mercenary_Gunner'});
/** Pirate roles keep their historical weapons; schema 331 kinds carry theirs.
 * From schema 340 the Gun kinds draw their gun as Core does (weapon money
 * and price weights, from the person's own identity); a Core gun Elsewhere
 * does not deliver keeps the historical weapon. From schema 342 the four
 * gas-operated and precision Gun-tagged guns are delivered and the sniper
 * rifle (not Gun-tagged in Core) leaves the table (guns-342.ts). */
export function raidRoleWeapon(role:RaidRole,owner?:{world:Pick<World,'schemaVersion'|'seed'>;pawnId:number}):WeaponItem|undefined {
  const fixed=isRaidKind331(role)?RAID_KINDS_331[role].weapon:RAID_ROLE_OPTIONS.find(option=>option.role===role)?.weapon;
  const kind=GUN_KIND_OF_ROLE340[role];
  return owner&&kind&&fixed&&isBlowbackSchema340(owner.world.schemaVersion)?gunKindWeapon342(kind,fixed,owner.world.seed,owner.pawnId,owner.world.schemaVersion):fixed;
}
/** A roster role admitted by this composition: the pirate projection, or
 * (schema 331) the options of its tribal or outlander group maker. */
export function rosterRoleFits(composition:RaidComposition,role:unknown):boolean {
  if(composition.group571!==undefined)return isPirateMaker571(composition.group571)&&PIRATE_MAKERS_571[composition.group571].options.some(option=>option.kind===role);
  return composition.group331===undefined?RAID_ROLE_OPTIONS.some(option=>option.role===role):RAID_MAKERS_331[composition.group331].options.some(option=>option.kind===role);
}

/** The caller has already selected real entry cells. Prepare every person and
 * possession locally; no world, calendar or RNG change precedes admission. */
/** Schema 644: the siege's letter adds its camp when the event log has room (240 characters). */
const siegeNotice644=(notice:string)=>{const text=`${notice} Ils vont camper hors de portée et pilonner la colonie au mortier.`;return text.length<=240?text:notice;};
export function createRaidGroup(w:World,options:RaidSpawnOptions):RaidGroup|null {
  const s=w.raids,{count,sites,composition}=options;
  const scout=w.scout?.phase==='travelling'||w.scout?.phase==='awaiting-entry'?w.scout:w.commercialTrip&&'pawn' in w.commercialTrip?w.commercialTrip:undefined;
  const independent=options.shipReactor275!==undefined,concurrent=options.concurrent341===true;
  // Schema 565: a reactor beacon raid is an ordinary RaidEnemy (faction,
  // strategy, arrival and gear); before, a fixed pirate walk-in assault.
  const ordinaryBeacon=independent&&w.schemaVersion>=565&&options.shipReactor275!.factionId!==null;
  const nativeGear=w.schemaVersion>=RAID_DRIFTER_GEAR_SCHEMA_529&&(!independent||ordinaryBeacon);
  if(independent&&!validShipReactorRaidSource275(options.shipReactor275,w,w.tick,'human'))return null;
  if(concurrent&&(independent||!isConcurrentRaids341(w.schemaVersion)||s?.profile!=='cassandra-raids-v1'||options.preserveCalendarRng))return null;
  if(!s||!independent&&!concurrent&&(!!s.active||!!s.mechActive)||!Number.isSafeInteger(count)||count<1||sites.length!==count
    ||s.serial>=Number.MAX_SAFE_INTEGER||w.nextId>Number.MAX_SAFE_INTEGER-count*(nativeGear?1:3)
    ||!civilianAdmissionFits(w,count,nativeGear?0:count*2)
    ||s.departed.length+count>w.width*w.height||!w.foodPolicies[0]
    ||!Number.isSafeInteger(options.random.rng)||options.random.rng<0||options.random.rng>0xffffffff
    ||composition&&(composition.roster.length!==count||composition.roster.some(role=>!rosterRoleFits(composition,role))))return null;
  // Schema 331: only a Cassandra home raid names its faction; a tribal or
  // outlander roster needs that faction, a pirate roster a pirate one.
  const chosen=options.faction331;
  const classicIntro=options.classicIntro542===true;
  if(classicIntro&&(w.schemaVersion<RAID_INTRODUCTION_SCHEMA_542||w.tick!==INTRO_RAID_TICK||s.cassandra?.cycle!==0||count!==1||composition||!chosen||chosen.family==='outlander'))return null;
  const introTactics=options.introTactics546;
  if(introTactics&&(!classicIntro||w.schemaVersion<RAID_INTRO_TACTICS_SCHEMA_546))return null;
  if(chosen&&((independent?!ordinaryBeacon:w.schemaVersion<331||s.profile!=='cassandra-raids-v1')||raidFamilyOfFaction331(w,chosen.factionId)!==chosen.family)
    ||composition&&(composition.group331===undefined?!!chosen&&chosen.family!=='pirate':!chosen||RAID_MAKERS_331[composition.group331].family!==chosen.family))return null;
  const stands=captureStandability(w),occupied=new Set(w.pawns.flatMap(p=>[p.z*w.width+p.x,...p.motion&&p.motion.end>w.tick?[p.motion.from.z*w.width+p.motion.from.x]:[]]));
  if(independent||isSchema275OrLater(w.schemaVersion)&&s.extraMechActive261?.some(g=>!!g.shipReactor275))for(const actor of [...w.mechanoids??[],...w.wildlife?.animals??[]]){occupied.add(actor.z*w.width+actor.x);if(actor.motion&&actor.motion.end>w.tick)occupied.add(actor.motion.from.z*w.width+actor.motion.from.x);}
  const used=new Set<number>();
  for(const cell of sites){const key=cell.z*w.width+cell.x;
    if(!Number.isSafeInteger(cell.x)||!Number.isSafeInteger(cell.z)||cell.x<0||cell.z<0||cell.x>=w.width||cell.z>=w.height
      ||!atMapEdge(w,cell)||!stands(cell)||occupied.has(key)||used.has(key))return null;
    used.add(key);
  }
  const id=s.serial+1,era=raiderFactionEra(w);
  const random=introTactics?options.random:{rng:options.random.rng};
  const localTerms=introTactics?{rng:s.rng}:random;
  const birthRandom={
    value:()=>Math.fround(raidRandom(random)),
    float(min:number,max:number){min=Math.fround(min);max=Math.fround(max);return max<=min?min:Math.fround(Math.fround(this.value()*Math.fround(max-min))+min);},
    integerValue(){raidRandom(random);return random.rng|0;},
    integer(min:number,max:number){return max<=min?min:min+Math.abs(this.integerValue()%(max-min));},
  };
  let environment570:ReturnType<typeof combatApparelEnvironment490>|undefined;
  const raidEnvironment=()=>environment570??=combatApparelEnvironment490(w);
  let sapperDrawn=false;
  // Every raider of the roster, at its site; nothing enters the world yet.
  const generate=(at:readonly Cell[],roster:readonly RaidRole[]|undefined):{generated:Pawn[];piles:MaterialPile[];next:number}|null=>{
    const generated:Pawn[]=[],piles:MaterialPile[]=[];let next=w.nextId;
    for(let i=0;i<at.length;i++){
      const factionId=era&&w.worldFactions?chosen?.factionId??bornFactionForDef259(w,'Pirate'):undefined;if(era&&w.worldFactions&&factionId===undefined)return null;
      // The fixed 40-point pirate introduction has no budgeted composition
      // receipt. Its single admissible Core pawn kind is still Drifter.
      const penitent=classicIntro&&chosen?.family==='tribe';
      const role=roster?.[i]??(penitent?'tribal-penitent':nativeGear&&s.profile==='cassandra-raids-v1'&&chosen?.family==='pirate'&&at.length===1?'drifter':undefined);
      const drifter=nativeGear&&role==='drifter';
      // Schema 570: a tribal or outlander raider gets its kind's Core gear
      // (combat-gear-570.ts), drawn from this incident's stream.
      // Schema 571: the pirate faction's kinds too, the four historical
      // pirate roles included (the drifter keeps its schema 529 producer).
      const combatKind=isRaidKind331(role)||usesPirateGear571(w.schemaVersion,role)?role:undefined;
      const coreGear=nativeGear&&!penitent&&w.schemaVersion>=RAIDER_CORE_GEAR_SCHEMA_570&&combatKind!==undefined;
      const gearPlan=coreGear&&combatKind?combatGearPlan490(w,combatKind,true,raidEnvironment()):undefined;
      const roleWeapon=gearPlan?.closedWeapon?undefined:role?raidRoleWeapon(role,{world:w,pawnId:next}):undefined;
      const weapon=drifter||penitent?undefined:gearPlan?gearPlan.nativeApparel?undefined:roleWeapon:role?roleWeapon:id>1&&i===0?'revolver':undefined;
      let made:ReturnType<typeof makeRaider>=null;
      // Schema 650: PawnGenerator draws a sappers' raider again while the
      // strategy refuses it (RaidStrategyWorker_ImmediateAttackSappers.CanUsePawn).
      for(let attempt=0;attempt<(sapperDrawn?SAPPER_BIRTH_TRIES_650:1);attempt++){
        made=makeRaider(w,{groupId:id,index:i,pawnId:next,nextId:next+1,cell:at[i]!,factionId,tribe:chosen?.family==='tribe',weapon,exiting:false,...attempt?{birthSeed650:sapperBirthSeed650(w.seed,attempt)}:{},...drifter||penitent||gearPlan?.nativeApparel?{skipApparel:true}:{},...role?{kind:role}:{}});if(!made)return null;
        if(gearPlan&&combatKind)equipCombatPawn490(w,made,combatKind,gearPlan,roleWeapon,()=>raidRandom(random),raidEnvironment());
        if(!sapperDrawn||sapperBirthAllowed650(made.pawn,i,bornBuildingDestroyer650(made)))break;
      }
      if(!made)return null;
      // Schema 574: their Core tech hediffs (Poor: a wooden part) precede the gear.
      if(drifter){drawCoreImplant574(w,made.pawn,'Drifter',birthRandom);made.piles.push(...makeRaidDrifterGear529(w,made.pawn,birthRandom,()=>made.nextId++));}
      if(penitent){drawCoreImplant574(w,made.pawn,'Tribal_Penitent',birthRandom);made.piles.push(...makeIntroPenitentGear542(w,made.pawn,birthRandom,()=>made.nextId++));}
      next=made.nextId;generated.push(made.pawn);piles.push(...made.piles);
    }
    return {generated,piles,next};
  };
  // Resolve the final roster and physical destinations before the new gear
  // consumes its incident stream. Rejected layouts never generate people.
  const deferred=()=>({generated:[] as Pawn[],piles:[] as MaterialPile[],next:w.nextId});
  let made=nativeGear?deferred():generate(sites,composition?.roster);if(!made)return null;
  const drawDeadline=()=>w.tick+2600+Math.floor(raidRandom(localTerms)*1201);
  // Schema 614: the same draw gives a breach Lord its BreachTimeBeforeGiveUp.
  let deadlineDraw:number|undefined;
  const drawOrdinaryDeadline=()=>{deadlineDraw=raidRandom(localTerms);return w.tick+2600+Math.floor(deadlineDraw*1201);};
  const drawLoss=()=>400+Math.floor(raidRandom(localTerms)*301);
  const drawStageDelay=()=>5000+Math.floor(raidRandom(random)*10001);
  const deadline=classicIntro?null:drawOrdinaryDeadline(),lossPermille=classicIntro?null:drawLoss();
  const group:RaidGroup={id,startedAt:w.tick,deadline,lossPermille,members:made.generated.map(p=>p.id),lost:[],phase:'assault'};
  // Core ResolveRaidStrategy (schema 330): ImmediateAttack 1, ImmediateAttackSmart
  // (0,0)-(1000,0.5) on points, StageThenAttack 1; the breach (schema 614),
  // the siege (schema 644) and the sappers (schema 650) join the draw. Staging lasts Core 5000-15000 ticks; the give-up timer then
  // starts with the assault.
  let siegeDrawn=false;
  if(introTactics){
    if(introTactics.strategy==='smart')group.smart477=true;
    if(introTactics.strategy==='staged')group.stage330={point:{...sites[0]!},untilCore:w.tick*10};
  }else if(!options.walkInNow347&&(independent?ordinaryBeacon:w.schemaVersion>=330&&s.profile==='cassandra-raids-v1')){
    const smart=smartRaidWeight477(composition?.budget??0);
    // Schema 614: ImmediateAttackBreaching and its Smart variant, each with
    // BreachingBase's weight, for a faction with a breacher (the pirates').
    const breach=options.recompose333&&!options.forceOneDowned347&&(composition?.group571||composition?.group331)?humanBreachWeight614(w.schemaVersion,chosen?.family,composition.budget):0;
    // Schema 644: Siege, for the pirates and the outlanders (canSiege), last in the draw.
    // The ship reactor's raids keep their own countdown Lord (no siege camp).
    const siege=options.recompose333&&!options.forceOneDowned347&&!options.shipReactor275&&chosen&&(composition?.group571||composition?.group331)?siegeSelectionWeight644(w.schemaVersion,chosen.family,composition.budget):0;
    // Schema 650: ImmediateAttackSappers, for a faction with a kind that can be a sapper, last in the draw.
    const sapper=options.recompose333&&!options.forceOneDowned347&&!options.shipReactor275&&chosen&&(composition?.group571||composition?.group331)?sapperSelectionWeight650(w.schemaVersion,chosen.family,composition.budget):0;
    const strategy=raidRandom(random)*(2+smart+2*breach+siege+sapper);
    const drawn=humanStrategyFromTicket614(strategy,smart,breach);
    if(sapper>0&&strategy>=2+smart+2*breach+siege){
      sapperDrawn=true;group.sapper650=newSapperLord650();
      if(deadline!==null&&deadlineDraw!==undefined)group.deadline=w.tick+SAP_GIVE_UP_MIN_650+Math.floor(deadlineDraw*SAP_GIVE_UP_SPAN_650);
    }else if(siege>0&&strategy>=2+smart+2*breach)siegeDrawn=true;
    else if(drawn==='breach'||drawn==='breach-smart'){
      group.breach614=newBreachLord614(drawn==='breach-smart');
      if(deadline!==null&&deadlineDraw!==undefined)group.deadline=w.tick+BREACH_GIVE_UP_MIN_614+Math.floor(deadlineDraw*BREACH_GIVE_UP_SPAN_614);
    }else if(strategy<1){
      const delayCore=classicIntro?0:drawStageDelay();
      group.stage330={point:{x:sites[0]!.x,z:sites[0]!.z},untilCore:w.tick*10+delayCore};
      if(deadline!==null)group.deadline=deadline+Math.ceil(delayCore/10);
    }else if(w.schemaVersion>=477&&strategy>=2&&options.recompose333&&!options.forceOneDowned347){
      group.smart477=true;
    }
  }
  // Schema 333: the Core arrival mode, drawn after every earlier draw.
  let final=composition,arrival:RaidArrival333|undefined,finalSites=sites;
  if(options.walkInNow347)arrival={mode:'edge-walk-in',atCore:effectiveCore297(w),centers:[{x:sites[0]!.x,z:sites[0]!.z}]};
  else if(independent?ordinaryBeacon:w.schemaVersion>=333&&s.profile==='cassandra-raids-v1'){
    const planned=planArrival333(w,{count,sites,composition,chosen,staged:!!group.stage330,smart:!!group.smart477,recompose:group.breach614?(budget,r)=>chooseHumanBreach614(chosen?.family??'pirate',budget,r):siegeDrawn?(budget,r)=>chooseSiegeComposition644(chosen!.family,budget,r):sapperDrawn?(budget,r)=>chooseSapperComposition650(chosen!.family,budget,r):options.recompose333,random,initial:made,generate:nativeGear?deferred:generate,introMode:group.breach614?'edge-walk-in':introTactics?.mode,breach:!!group.breach614,siege:siegeDrawn,sapper:sapperDrawn});
    if(!planned)return null;
    ({arrival,made,composition:final}=planned);
    if(planned.walkSites)finalSites=planned.walkSites;
    group.members=planned.members;
    if(group.stage330){
      // Schema 657: StageThenAttack gathers at a siege position, far from the colony, not at its entry.
      if(raidStages657(w.schemaVersion))arrival.stages657=raidStagePoints657(w,new RaidArrivalSpace333(w),arrival,arrival.pods?arrival.pods.map(p=>p.cell):finalSites,random);
      group.stage330.point={...(arrival.stages657??arrival.centers)[0]!};
    }
  }
  if(nativeGear&&!arrival?.pods){
    // At 40 points, the compatible makers have the same one-person roster.
    // Core draws among three for the tribe and two for pirates. The sole
    // eligible roster entry itself consumes no draw.
    if(introTactics){raidRandom(random);if(chosen?.family==='tribe')raidRandom(random);}
    made=generate(finalSites,final?.roster);if(!made)return null;
  }
  // Schema 650: IncidentWorker_RaidEnemy.GenerateRaidLoot, from the incident's
  // points before the strategy and the arrival reduce them. A raider in a pod
  // receives its share when the pod opens.
  const loot650=chosen?raidLootShares650(w,{raidId:id,family:chosen.family,points:composition?.budget??(classicIntro?40:0),siege:siegeDrawn,
    raiders:(arrival?.pods??made.generated).map((_,i)=>{const role=final?.roster[i],cost=role?pirateRoleCost571(role):NaN;return {combatPower:Number.isFinite(cost)?cost:0,bodySize:1};})}):undefined;
  if(loot650){
    if(arrival?.pods)arrival.pods.forEach((pod,i)=>{if(loot650[i]?.length)pod.loot650=loot650[i]!;});
    else made.generated.forEach((p,i)=>{made!.next=giveLoot650(made!.piles,p.id,loot650[i]??[],w.tick,made!.next);});
  }
  if(nativeGear&&!arrival?.pods){
    if(!Number.isSafeInteger(made.next)||!civilianAdmissionFits(w,made.generated.length,made.piles.length))return null;
    group.members=made.generated.map(pawn=>pawn.id);
  }
  // ClassicIntro uses one raid stream from faction through arrival and gear.
  // The Lord takes its timer draws after birth, as in IncidentWorker_Raid.
  if(classicIntro){
    const lordSeed=introTactics?birthRandom.integerValue():undefined;
    group.deadline=drawDeadline();group.lossPermille=drawLoss();
    if(group.stage330){const delay=lordSeed===undefined?drawStageDelay():introStageDelay546(lordSeed);group.stage330.untilCore+=delay;group.deadline+=Math.ceil(delay/10);}
  }
  if(final)group.composition=final;
  // Schema 644: RaidStrategyWorker_Siege.MakeLordJob from the arrival's spawn center.
  if(siegeDrawn&&chosen)group.siege644=newSiegeLord644(w,chosen.factionId,arrival?.centers[0]??finalSites[0]!,final?.budget??0,()=>raidRandom(random));
  // Schema 647: LordJob_AssaultColony (ImmediateAttack, Smart, StageThenAttack,
  // Breaching) can kidnap, steal and leave satisfied; a siege, the ship
  // reactor's countdown raids and the tutorial's raid keep their own Lords.
  if(raidAssault647(w.schemaVersion)&&chosen&&!group.siege644&&!independent&&!options.walkInNow347){
    const roster=final?.roster;
    group.assault647=bornAssaultLord647(w,id,chosen.factionId,group.members.map((_,i)=>{const role=roster?.[i];const cost=role?pirateRoleCost571(role):NaN;return Number.isFinite(cost)?cost:100;}));
  }
  if((classicIntro||options.forceOneDowned347)&&group.members.length)group.forcedDowned347=group.members[0]!;
  if(arrival)group.arrival333=arrival;
  if(independent)group.shipReactor275={...options.shipReactor275!};
  w.nextId=made.next;w.pawns.push(...made.generated);appendPileEntries(w.piles,...made.piles);if(!options.preserveCalendarRng&&!independent)s.rng=localTerms.rng;options.random.rng=random.rng;s.serial=id;
  if(concurrent)group.concurrent341=true;
  if(independent||concurrent){s.extraActive261??=[];s.extraResults261??=s.last?[structuredClone(s.last)]:[];s.extraActive261.push(group);if(concurrent)s.nextCheck=null;}else{s.nextCheck=null;s.active=group;}
  const label=chosen?` (${w.worldFactions!.factions.find(f=>f.id===chosen.factionId)!.name})`:'';
  const notice=arrival?raidArrivalMessage333(arrival,label,group.members.length,!!group.stage330):group.stage330?`Raid${label} : ${count} assaillant(s) arrive(nt) au bord de la carte et se regroupe(nt) avant d’attaquer. Préparez la défense.`:`Raid${label} : ${count} assaillant(s) arrive(nt) au bord de la carte et attaque(nt) immédiatement. Mobilisez la défense.`;
  w.events.push({tick:w.tick,type:'command',message:introTactics?.strategy==='smart'?`${notice} L’assaillant cherchera à éviter les tourelles et peut repérer certains pièges.`:group.breach614?breachNotice614(notice,group.breach614.smart):group.siege644?siegeNotice644(notice):group.sapper650?sapperNotice650(notice):notice});if(w.events.length>80)w.events.splice(0,w.events.length-80);
  // Core IncidentWorker_RaidEnemy: a ThreatBig letter (schema 352), Siege's own label.
  journalLetter352(w,'threat-big',`${group.siege644?'Siège':'Raid'}${label}`,arrival?.pods?arrival.pods.map(pod=>cell352(pod.cell)):actors352(group.members));
  relativesNotice659(w,made.generated,'raid');
  recordIncidentTale659(w,'Raid');recordMajorThreat659(w,'Raid');
  return group;
}
/** Raiders are born into a world faction from schema 259. */
const raiderFactionEra=(w:Pick<World,'schemaVersion'>):boolean=>Number(w.schemaVersion)===259||Number(w.schemaVersion)===260||(Number(w.schemaVersion)===261||(Number(w.schemaVersion)===262||isSchema263OrLater(Number(w.schemaVersion))));
/** One raider with its clothes and weapon, born at `cell`: the walking
 * arrival and (schema 333) the opening of a drop pod. Null when its world
 * faction cannot be bound; nothing is written to the world. */
export function makeRaider(w:World,o:{groupId:number;index:number;pawnId:number;nextId:number;cell:Cell;factionId:number|undefined;tribe:boolean;weapon:WeaponItem|undefined;exiting:boolean;kind?:RaidRole;skipApparel?:boolean;
  /** Schema 650: the seed of a birth tried again (sapperBirthSeed650) */
  birthSeed650?:number}):{pawn:Pawn;piles:MaterialPile[];nextId:number}|null {
  let next=o.nextId;const seed=o.birthSeed650??w.seed;
  const p=startingPawn(o.pawnId,`Assaillant ${o.groupId}.${o.index+1}`,o.cell.x,o.cell.z,0,55,seed,w.tick,w.schemaVersion);p.faction='outlaws';if(raiderFactionEra(w)&&w.worldFactions&&!bindBornHumanFaction259(w,p,o.factionId!))return null;p.raid={group:o.groupId,exiting:o.exiting,goal:null,...w.schemaVersion>=334&&o.kind?{kind334:o.kind}:{}};p.skills.shooting.level=4;p.skills.melee.level=4;p.foodPolicyId=w.foodPolicies[0]!.id;
  // Schema 370: Core's draw for the raider's kind and faction (a Combat group: violence required).
  const coreKind=o.kind?isRaidKind331(o.kind)?RAID_KINDS_331[o.kind].core:o.kind.charAt(0).toUpperCase()+o.kind.slice(1):undefined;
  if(w.schemaVersion>=191)generateBornBackground(w,p,seed,true,false,{...coreKind!==undefined?{kind:coreKind}:{},violent:true,fallbackFaction:o.tribe?'TribeRough':'Pirate'});
  // Schema 372: Core's skills read the kind's skill range (Mercenary_Gunner).
  giveBornTraits361(w,p,true,seed,coreKind);
  // Schema 331: tribal raiders wear tribal wear (Core Neolithic apparel tag).
  const apparel=o.tribe?'cloth-tribalwear':'cloth-shirt',piles:MaterialPile[]=[];
  if(!o.skipApparel)piles.push({id:next++,kind:'apparel',item:apparel,quantity:1,owner:{type:'apparel',pawnId:p.id},apparel:newApparelState(apparel,undefined,w.schemaVersion)});
  if(o.weapon)piles.push({id:next++,kind:'weapon',item:o.weapon,quantity:1,owner:{type:'equipment',pawnId:p.id},weapon:newWeaponState(o.weapon)});
  return {pawn:p,piles,nextId:next};
}
/** Schema 333 arrival: mode (Core weights at the raid points, filtered by the
 * strategy and the faction's tech level), drop center, the points the mode
 * leaves (AdjustedRaidPoints, re-spent by the caller's group maker), then the
 * layout. Walk-in raiders are generated at their edge cells; a drop only
 * reserves the members' IDs, the pods give them birth when they open. */
function planArrival333(w:World,o:{count:number;sites:readonly Cell[];composition:RaidComposition|undefined;chosen:RaidSpawnOptions['faction331'];staged:boolean;smart:boolean;
  recompose:RaidSpawnOptions['recompose333'];random:{rng:number};initial:{generated:Pawn[];piles:MaterialPile[];next:number};generate:(at:readonly Cell[],roster:readonly RaidRole[]|undefined)=>{generated:Pawn[];piles:MaterialPile[];next:number}|null;introMode?:RaidArrivalMode333;breach?:boolean;siege?:boolean;sapper?:boolean}):
  {arrival:RaidArrival333;made:{generated:Pawn[];piles:MaterialPile[];next:number};composition:RaidComposition|undefined;members:number[];walkSites?:readonly Cell[]}|null {
  const s=w.raids!,{random}=o,family:RaidFamily331=o.chosen?.family??(o.composition?.group331?RAID_MAKERS_331[o.composition.group331].family:'pirate');
  const points=o.composition?.budget??0,space=new RaidArrivalSpace333(w),atCore=effectiveCore297(w);
  const resolved=resolveRaidArrivalCenter333(space,o.introMode??drawRaidArrivalMode333(points,family,o.siege?'siege':o.sapper?'sapper':o.staged,()=>raidRandom(random)),random);
  let composition=o.composition,count=o.count;
  const factor=raidArrivalPointsFactor333(resolved.mode,points);
  if((factor!==1||o.smart||o.breach||o.siege||o.sapper)&&composition&&o.recompose){
    const adjusted=o.smart?Math.fround(Math.fround(points*factor)*Math.fround(.95)):points*factor;
    // Schema 614: BreachingBase's pointsFactorCurve, then 1.05 x MinimumPoints
    // (the cheapest good breacher).
    // Schema 644: Siege's pointsFactorCurve, then 1.05 x the faction's minimum.
    // Schema 650: the sappers' pointsFactorCurve, then 1.05 x MinimumPoints (the cheapest kind that can sap).
    composition=o.recompose(Math.min(10000,o.sapper?sapperAdjustedPoints650(adjusted,family):o.breach?breachAdjustedPoints614(adjusted,false,family):o.siege?siegeAdjustedPoints644(adjusted,family):Math.max(adjusted,RAID_FAMILY_MIN_POINTS_331[family]*1.05)),random);count=composition.roster.length;
    const nativeGear=w.schemaVersion>=RAID_DRIFTER_GEAR_SCHEMA_529;
    if(count<1||w.nextId>Number.MAX_SAFE_INTEGER-count*(nativeGear?1:3)||!civilianAdmissionFits(w,count,nativeGear?0:count*2)||s.departed.length+count>w.width*w.height
      ||composition.roster.some(role=>!rosterRoleFits(composition!,role)))return null;
  }
  let walkSites=count===o.count?o.sites:[];
  if((o.smart||o.breach||o.siege||o.sapper)&&resolved.mode==='edge-walk-in'&&count!==o.count){
    // The points factor can change the number of people while keeping the
    // real entry already chosen for this raid.
    const adjusted=count<o.count?o.sites.slice(0,count):raidEntries(w,random.rng,count,o.sites[0]);
    if(!adjusted)return null;
    walkSites=adjusted;
  }
  const layout=layoutRaidArrival333(space,resolved,count,atCore,random,walkSites);if(!layout)return null;
  const arrival:RaidArrival333={mode:resolved.mode,atCore,centers:layout.centers.map(c=>({...c})),...layout.memberGroups?{memberGroups:[...layout.memberGroups]}:{},...resolved.fallbackFrom?{fallbackFrom:resolved.fallbackFrom}:{}};
  if(layout.sites){
    const same=composition===o.composition&&layout.sites.length===o.sites.length&&layout.sites.every((c,i)=>c.x===o.sites[i]!.x&&c.z===o.sites[i]!.z);
    const made=same?o.initial:o.generate(layout.sites,composition?.roster);
    return made?{arrival,made,composition,members:made.generated.map(p=>p.id),walkSites:layout.sites}:null;
  }
  // Drop: the world faction is fixed now, the people at the opening.
  if(raiderFactionEra(w)&&w.worldFactions){const factionId=o.chosen?.factionId??bornFactionForDef259(w,'Pirate');if(factionId===undefined)return null;arrival.factionId=factionId;}
  const members=Array.from({length:count},(_,i)=>w.nextId+i);
  arrival.pods=layout.pods!.map((p,i)=>({pawnId:members[i]!,cell:{...p.cell},landAtCore:p.landAtCore,openAtCore:p.openAtCore,roofHit:false}));
  return {arrival,made:{generated:[],piles:[],next:w.nextId+count},composition,members};
}
