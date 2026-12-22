import {validBreachLord614} from './raid-breach-save-614.ts';
import {validTrash581} from './raid-trash-save-581.ts';
import {isNewMetalKnife502} from './metal-knife-content-502.ts';
import {RAID_DRIFTER_GEAR_SCHEMA_529} from './raid-drifter-529.ts';
import {validatePileRecordShape} from './material-record-save.ts';
import {validatePreservation} from './food-preservation-save.ts';
import {isResistanceKind334} from './prisoner-resistance-334.ts';
import {isSchema277OrLater} from './schema-compatibility-257.ts';
import {concurrentHumanGroups341,isConcurrentRaids341} from './concurrent-raids-341.ts';
import type {RaidGroup} from './raid-state.ts';
import {shipCasketHumanReferences277,shipCasketTerminalParticipant277} from './ship-casket-notifications-277.ts';
import {isSchema275OrLater} from './schema-compatibility-257.ts';
import {isSchema272OrLater} from './schema-compatibility-257.ts';
import {isSpearItem272} from './spear-content-272.ts';
import {isLongswordItem270} from './longsword-content-270.ts';
import {isMaceItem269} from './mace-content-269.ts';
import {isSchema263OrLater} from '../sim/schema-compatibility-257.ts';
import {multiRaid261} from './mechanical-raid-groups-261.ts';
import {validateTempRaidCollections261,validTempRaidSource261} from './temp-map-raids-save-261.ts';
import {raidGroup261} from './temp-map-raids-261.ts';
import {tempMapModern261,tempMapAdoptedAtCore261,detectionRaidMap658} from './temp-map-incidents-261.ts';
import {kidnapDutyExiting261} from './caravan-kidnap-lord-save-261.ts';
import {validatePhysicalKidnaps261} from './caravan-kidnap-save-261.ts';
import {validCaravanRaidProvenance261} from './caravan-raid-save-261.ts';
import {registeredCampaign,registeredMapId} from './world-map-context.ts';
import {validateShipReactorThreats275,validShipReactorRaidSource275,ordinaryBeaconComposition565} from './ship-reactor-threat-save-275.ts';
import { validateMechanoidRaids } from './mechanoid-raid-save.ts';
import { validApparelShape,validateApparel } from './apparel-save.ts';
import { bombRefugeRouteTarget } from './bomb-refuge-route.ts';
import {INTRO_RAID_TICK,validCassandraAgenda} from './cassandra-raids.ts';
import {RAID_INTRODUCTION_SCHEMA_542} from './raid-introduction-542.ts';
import {RAID_INTRO_TACTICS_SCHEMA_546} from './raid-intro-tactics-546.ts';
import {homeRaidFloor629,homeThreatCycle382} from './game-profile.ts';
import { validWeaponShape,validateEquipment } from './equipment-save.ts';
import { RAID_ROLE_COST,pirateMaxPawnCost } from './raid-state.ts';
import {PIRATE_KINDS_571,RAID_FAMILY_MIN_POINTS_331,RAID_KINDS_331,RAID_MAKERS_331,cheapestRaidOption331,isGoodBreacherKind622,isRaidMaker331,raidFamilyOfFaction331,raidMaxPawnCost331,type RaidKind331} from './raid-factions-331.ts';
import {PIRATE_RAIDS_SCHEMA_571,validPirateComposition571} from './pirate-raids-571.ts';
import {inClosedRaidPod333,raidArrivalErrors333} from './raid-arrival-save-333.ts';
import {validSap638} from './raid-sapper-638.ts';
import {validSapperLord650} from './raid-sappers-650.ts';
import { TICKS_PER_DAY,type MaterialPile,type World } from './types.ts';
import {validSiegeLord644} from './raid-siege-save-644.ts';
import {siegeMaxPawnCost644} from './raid-siege-644.ts';
import {stealExiting647,validAssaultLord647,validRaidSteal647} from './raid-assault-save-647.ts';

/** Local ticks the schema 330 planned staging added to the give-up deadline. */
const stageTicks330=(a:Record<string,unknown>):number=>{const st=a.stage330;if(!st||typeof st!=='object')return 0;const until=Number((st as Record<string,unknown>).untilCore),start=Number(a.startedAt);return Number.isSafeInteger(until)&&Number.isSafeInteger(start)?Math.max(0,Math.ceil((until-start*10)/10)):0;};
/** Schema 644: the siege's assault began this many local ticks after the start, and its give-up timer with it. */
const siegeTicks644=(a:Record<string,unknown>):number=>{const l=a.siege644;if(!l||typeof l!=='object')return 0;const at=Number((l as Record<string,unknown>).assaultTick),start=Number(a.startedAt);return Number.isSafeInteger(at)&&Number.isSafeInteger(start)?Math.max(0,at-start):0;};
const object=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object'&&!Array.isArray(v);
const integer=(v:unknown,min:number,max=Number.MAX_SAFE_INTEGER):v is number=>Number.isSafeInteger(v)&&Number(v)>=min&&Number(v)<=max;
const keys=(v:Record<string,unknown>,allowed:string[])=>Object.keys(v).every(k=>allowed.includes(k));
const departurePileKeys=['id','kind','item','quantity','owner','apparel','weapon','rot','book','forbidden','egg','eggForbidden',
  'humanIngredient422','insectIngredient456','prostheticWork273','smithingWork','innerResource','plantPack','mechCorpse',
  'componentWork','flakWork','artWork','gunWork','humanCorpse','foodPoison','damage','corpse','unfinished','haulRequested'] satisfies (keyof MaterialPile)[];
/** Schema 347: the tutorial raid (Instruction_DownRaider, Drifter points) is
 * the one priced home raid before Cassandra's cycle; it started at the tick
 * the tutorial recorded and forces its member downed. */
const tutorialRaid347=(w:World,a:Record<string,unknown>,version:number):boolean=>{const at=w.gameProfile?.tutorial347?.raidAtCore;return version>=347&&a.forcedDowned347!==undefined&&at!==undefined&&Math.floor(at/10)===a.startedAt;};
/** faction331: the caller validates a Cassandra home raid, whose schema 331
 * composition may name a tribal or outlander group maker. */
export function validComposition(value:unknown,count:number,version:number,cassandra:boolean,economy:boolean,faction331=false):boolean {
  if(version<105||!cassandra||!economy||!object(value)||!keys(value,['budget','roster',...faction331&&version>=331?['group331']:[],...version>=PIRATE_RAIDS_SCHEMA_571?['group571']:[]])||
    typeof value.budget!=='number'||!Number.isFinite(value.budget)||value.budget<35||value.budget>10000||
    !Array.isArray(value.roster)||value.roster.length!==count||count<1||count>Math.floor(value.budget/35))return false;
  if(value.group331!==undefined&&value.group571!==undefined)return false;
  if(value.group331!==undefined)return validComposition331(value.group331,value.budget,value.roster,count,version);
  // Schema 571: a pirate roster names its Core group maker (pirate-raids-571.ts).
  // Schema 644: or a siege roster within the Siege's MaxPawnCost.
  if(value.group571!==undefined)return validPirateComposition571(value.group571,value.budget,value.roster,version>=644?siegeMaxPawnCost644('pirate',value.budget):undefined);
  let spent=0;
  const maxCost=pirateMaxPawnCost(value.budget);
  for(const role of value.roster){if(typeof role!=='string'||!Object.hasOwn(RAID_ROLE_COST,role))return false;
    const cost=RAID_ROLE_COST[role as keyof typeof RAID_ROLE_COST];if(cost>maxCost)return false;spent+=cost;}
  return spent<=value.budget&&value.budget-spent<35;
}
/** Schema 331 tribal/outlander roster: the maker's options within the Core
 * maximum pawn cost, one faction leader kind at most, and spending stopped
 * only when no option fits the points left. */
function validComposition331(maker:unknown,budget:number,roster:unknown[],count:number,version:number):boolean {
  if(!isRaidMaker331(maker))return false;
  // Schema 622: the tribal breach maker and the outlanders' grenadier, slasher and elite.
  if(version<622&&(maker==='tribe-breach'||maker==='outlander'&&roster.some(kind=>kind==='grenadier-destructive'||kind==='mercenary-slasher'||kind==='mercenary-elite')))return false;
  const family=RAID_MAKERS_331[maker].family;
  if(budget<RAID_FAMILY_MIN_POINTS_331[family]||count<1)return false;
  // A breach roster's maximum pawn cost is at least 1.2 times its cheapest breacher.
  let maxCost=raidMaxPawnCost331(family,budget);
  if(version>=622&&roster.some(isGoodBreacherKind622))maxCost=Math.max(maxCost,Math.min(...RAID_MAKERS_331[maker].options.filter(o=>isGoodBreacherKind622(o.kind)).map(o=>RAID_KINDS_331[o.kind].cost))*1.2);
  const spentWithin=(cap:number)=>{
    let spent=0,leaders=0;
    for(const kind of roster){
      if(!RAID_MAKERS_331[maker].options.some(o=>o.kind===kind))return false;
      const k=RAID_KINDS_331[kind as RaidKind331];if(k.cost>cap)return false;spent+=k.cost;if(k.leader)leaders++;
    }
    return leaders<=1&&spent<=budget&&budget-spent<cheapestRaidOption331(maker,leaders>0,cap);
  };
  // Schema 644: an outlander siege roster spends within the Siege's MaxPawnCost.
  return spentWithin(maxCost)||version>=644&&family==='outlander'&&spentWithin(siegeMaxPawnCost644('outlander',budget));
}
/** V183's announced pursuit is the one bounded 35-point drifter. Its raid
 * does not depend on the ambient wealth budget or Cassandra cycle. */
function validQuestComposition(value:unknown):boolean {
  return object(value)&&Object.keys(value).length===2&&keys(value,['budget','roster'])
    &&value.budget===35&&Array.isArray(value.roster)&&value.roster.length===1&&value.roster[0]==='drifter';
}
function validQuestRaid444(w:World,version:number,raid:Record<string,unknown>):boolean {
 const threat=version>=444?w.quests?.entries.find(q=>q.id===raid.originQuestId)?.coreThreat444:undefined;
 if(!threat)return validQuestComposition(raid.composition);
 if(!object(raid.composition)||!Array.isArray(raid.composition.roster))return false;
 const {composition}=threat;
 return validComposition(raid.composition,composition.roster.length,version,true,!!w.economy,true)
   &&raid.composition.group331===composition.group331&&raid.composition.group571===composition.group571&&raid.composition.budget===composition.budget
   &&raid.composition.roster.every((role,i)=>role===composition.roster[i])
   &&(!Object.hasOwn(raid,'members')||object(raid.arrival333)&&raid.arrival333.mode==='edge-walk-in'&&
      w.pawns.every(p=>p.raid?.group!==raid.id||p.worldAffiliation259?.factionId===threat.factionId));
}
export function validateRaids(w:World,version:number,ids:Set<number>):string[] {
  const errors:string[]=[],state:unknown=w.raids;
  const cell=(v:unknown):boolean=>object(v)&&Object.keys(v).length===2&&integer(v.x,0,w.width-1)&&integer(v.z,0,w.height-1);
  if(version<68)return state!==undefined||w.pawns.some(p=>p.raid!==undefined)?['Legacy save contains raid state.']:[];
  if(state===undefined)return w.pawns.some(p=>p.raid!==undefined)?['Raider without calendar.']:[];
  if(!object(state)||!keys(state,['profile','rng','nextCheck','serial','completed','active','last','departed','cassandra',...version>=481?['deferredWater481']:[],...(version>=194?['mechanoid','mechActive']:[]),...(version>=331?['lastFaction331']:[]),...((version===261||(Number(version)===262||isSchema263OrLater(Number(version))))?['extraActive261','extraResults261','extraMechActive261']:[])])||!['camp-raids-v1','cassandra-raids-v1',...version>=260?['camp-pressure-v1']:[],...(isSchema275OrLater(version)?['ship-reactor-raids-v1']:[])].includes(String(state.profile))||!integer(state.rng,1,4294967295)||!integer(state.serial,0)||!integer(state.completed,0,state.serial)||!Array.isArray(state.departed)||state.departed.length>w.width*w.height)return ['Invalid raid calendar.'];
  const shipOwner=isSchema275OrLater(version)&&Object.hasOwn(w,'shipReactorThreats275')&&validateShipReactorThreats275(w,version).length===0,shipOnly=state.profile==='ship-reactor-raids-v1';
  if(shipOnly&&(!shipOwner||state.nextCheck!==null||state.cassandra!==undefined||state.active!==undefined||state.mechActive!==undefined))return ['Invalid dormant ship reactor raid owner.'];
  const collectionErrors=validateTempRaidCollections261(w,version);if(collectionErrors.length)return collectionErrors;
  const shipHumanIds=new Set(shipOwner?[...w.raids?.extraActive261??[],...w.raids?.extraResults261??[]].filter(g=>g.shipReactor275&&!('mechanoid'in g&&g.mechanoid)).map(g=>g.id):[]);
  const modern=(version===261||(Number(version)===262||isSchema263OrLater(Number(version))))&&tempMapModern261(w),multi=(version===261||(Number(version)===262||isSchema263OrLater(Number(version))))&&multiRaid261(w),agendaTick=modern?tempMapAdoptedAtCore261(w)!/10:w.tick;
  const pressure=state.profile==='camp-pressure-v1';if(pressure){const root=registeredCampaign(w),mapId=registeredMapId(w),site=root.worldMaps?.sites.find(m=>m.id===mapId);if(version<260||state.active!==undefined&&!((version===261||(Number(version)===262||isSchema263OrLater(Number(version))))&&object(state.active)&&state.active.caravan261!==undefined)||state.cassandra!==undefined||state.nextCheck!==null||!state.mechanoid||state.departed.some(d=>!object(d)||!shipHumanIds.has(Number(d.group)))||(site?!(site.kind==='camp'||(version===261||(Number(version)===262||isSchema263OrLater(Number(version))))&&site.kind==='battlefield')||!site.campPressure:!w.expeditionSite&&!(w.campaignMap?.revision===2&&w.campaignMap.maps.some(m=>w.campaignMap?.revision===2&&(m.kind==='camp'||(version===261||(Number(version)===262||isSchema263OrLater(Number(version))))&&m.kind==='battlefield')&&m.id===w.campaignMap.activeMapId))))return ['Invalid prospective Camp raid owner.'];}
  const cassandra=state.profile==='cassandra-raids-v1';
  if(cassandra?version<82||!w.gameProfile||!validCassandraAgenda(state.cassandra,agendaTick,version,w.gameProfile):state.cassandra!==undefined)return ['Invalid Cassandra raid agenda.'];
  const s=w.raids!,a:unknown=s.active,last:unknown=s.last;
  // Schema 331: the world faction of the last Cassandra home raid (Core
  // StoryState.lastRaidFaction), a real faction able to raid.
  if(state.lastFaction331!==undefined&&(version<331||!cassandra&&!(shipOwner&&version>=565)||s.serial<1||!integer(state.lastFaction331,1)||raidFamilyOfFaction331(w,state.lastFaction331)===undefined))errors.push('Invalid last raid faction.');
  // Cassandra's already-validated agenda fixes its exact future window. The
  // gap from an early opportunity to the next cycle's late opportunity can
  // exceed one cycle; a rolling cycle-length bound would reject that save.
  errors.push(...validateMechanoidRaids(w,version,ids));
  const ongoing=a!==undefined||s.mechActive!==undefined||(multi&&((s.extraActive261?.length??0)+(s.extraMechActive261?.length??0)>0));
  const ongoingCount=Number(a!==undefined)+Number(s.mechActive!==undefined)+(multi?(s.extraActive261?.length??0)+(s.extraMechActive261?.length??0):0);
  const shipLeavesOrdinaryFree=shipOwner&&!s.active&&!s.mechActive&&(s.extraActive261??[]).every(g=>!!g.shipReactor275)&&(s.extraMechActive261??[]).every(g=>!!g.shipReactor275);
  const validNext=shipOnly?s.nextCheck===null:modern?(s.nextCheck===null||cassandra&&s.nextCheck===s.cassandra!.pending[0]||!cassandra&&integer(s.nextCheck,agendaTick+1,agendaTick+8*TICKS_PER_DAY)):pressure?s.nextCheck===null:!ongoing||shipLeavesOrdinaryFree?(cassandra?s.nextCheck===s.cassandra!.pending[0]:integer(s.nextCheck,w.tick+1,w.tick+8*TICKS_PER_DAY)):s.nextCheck===null;
  if(s.completed!==s.serial-(multi?ongoingCount:ongoing?1:0)||!validNext)errors.push('Invalid raid schedule or count.');
  const importedLast=version>=480&&object(last)&&Object.hasOwn(last,'rwsAssault480');
  const lastCount=object(last)&&(last.caravan261!==undefined||last.tempIncident261!==undefined||importedLast)&&integer(last.memberCount261,1,w.nextId-1)?last.memberCount261:object(last)&&object(last.mechComposition)&&Array.isArray(last.mechComposition.roster)?last.mechComposition.roster.length:object(last)&&object(last.composition)&&Array.isArray(last.composition.roster)?last.composition.roster.length:(multi&&object(last)?last.id:s.completed)===1?1:2;
  const questLast=object(last)&&last.originQuestId!==undefined,pressureLast=object(last)&&object(last.caravan261)&&last.caravan261.kind==='pressure',reactorLast=object(last)&&Object.hasOwn(last,'shipReactor275');
  const lastKeys=['id','tick','reason','killed','downed','escaped',...(isSchema277OrLater(version)?['destroyed277']:[])];
  if(version>=86)lastKeys.push('captured');
  if(version>=105)lastKeys.push('composition');
  if(version>=172)lastKeys.push('originQuestId');
  if(version>=194)lastKeys.push('mechanoid','mechComposition');
  if(version===261||Number(version)===262||isSchema263OrLater(Number(version)))lastKeys.push('caravan261','memberCount261','tempIncident261');
  if(isSchema275OrLater(version))lastKeys.push('shipReactor275');
  if(isConcurrentRaids341(version))lastKeys.push('concurrent341');
  if(importedLast)lastKeys.push('rwsAssault480');
  if(object(last)&&Object.hasOwn(last,'concurrent341')&&(last.concurrent341!==true||!cassandra||!multi||last.caravan261!==undefined||last.tempIncident261!==undefined||last.originQuestId!==undefined||Object.hasOwn(last,'shipReactor275')))errors.push('Invalid concurrent raid outcome.');
  if(s.completed===0?last!==undefined:!object(last)||!keys(last,lastKeys)||(multi?!integer(last.id,1,s.serial)||last.id===s.active?.id||last.id===s.mechActive?.id||(s.extraActive261??[]).some(g=>g.id===last.id)||(s.extraMechActive261??[]).some(g=>g.id===last.id):last.id!==s.completed)||!integer(last.tick,0,w.tick)||!['defended','withdrawn','colony-down'].includes(String(last.reason))||!['killed','downed','escaped'].every(k=>integer(last[k],0,lastCount))||last.destroyed277!==undefined&&(!isSchema277OrLater(version)||!integer(last.destroyed277,1,lastCount))||last.captured!==undefined&&(version<86||!integer(last.captured,1,lastCount))||questLast&&(!integer(last.originQuestId,1,w.quests?.serial??0)||!validQuestRaid444(w,version,last))||last.composition!==undefined&&!pressureLast&&!reactorLast&&(questLast?!validQuestRaid444(w,version,last):last.tick<homeRaidFloor629(w)||!w.economy||last.tick<w.economy.adoptedAt||!validComposition(last.composition,lastCount,version,cassandra,true,cassandra&&last.tempIncident261===undefined&&last.caravan261===undefined))||Number(last.killed)+Number(last.downed)+Number(last.escaped)+Number(last.captured??0)+Number(last.destroyed277??0)!==lastCount)errors.push('Invalid raid outcome.');
  if(reactorLast&&object(last)&&(!shipOwner||last.caravan261!==undefined||last.tempIncident261!==undefined||last.originQuestId!==undefined||last.memberCount261!==undefined||!validShipReactorRaidSource275(last.shipReactor275,w,Number(last.tick),last.mechanoid===true?'mechanoid':'human')||last.mechanoid!==true&&!validComposition(last.composition,lastCount,version,true,true,ordinaryBeaconComposition565(version,last.shipReactor275))))errors.push('Invalid retained ship reactor raid outcome.');
  if(object(last)&&Object.hasOwn(last,'tempIncident261')&&(!validTempRaidSource261(last.tempIncident261,w,undefined,Number(last.tick))||!integer(last.memberCount261,1,w.nextId-1)))errors.push('Invalid real TempMap raid outcome.');
  if(object(last)&&importedLast&&!multi)errors.push('Imported assault outcome lacks its retained owner.');
  if(object(last)&&!importedLast&&last.tempIncident261===undefined&&(last.caravan261!==undefined||last.memberCount261!==undefined)&&(!integer(last.memberCount261,1,w.nextId-1)||!object(last.caravan261)||!integer(last.caravan261.bornAtCore,0,w.tick*10)||!validCaravanRaidProvenance261(last.caravan261,w,Number(last.caravan261.bornAtCore)/10,undefined,Number(last.tick))))errors.push('Invalid actual caravan raid result provenance.');
  if(pressureLast&&object(last)&&!validComposition(last.composition,lastCount,version,true,true,version>=572))errors.push('Invalid forced human pressure composition.');
  for(const d of s.departed){
    if(!object(d)||!keys(d,['group','pawnId','name','cell','tick','items',...(version>=202?['reason','capturedAt','releasedAt']:[])])||!integer(d.group,1,s.serial)||!integer(d.pawnId,1,w.nextId-1)||ids.has(d.pawnId)||typeof d.name!=='string'||!d.name.trim()||d.name.length>48||!integer(d.tick,0,w.tick)||!cell(d.cell)||!(d.cell.x===0||d.cell.z===0||d.cell.x===w.width-1||d.cell.z===w.height-1)||!Array.isArray(d.items)||d.items.length>(version>=RAID_DRIFTER_GEAR_SCHEMA_529?Math.min(w.nextId-1,32768):3)){errors.push('Invalid raid departure.');continue;}
    if(d.reason===undefined?d.capturedAt!==undefined||d.releasedAt!==undefined:
      version<202||d.reason!=='released'||!integer(d.capturedAt,0,d.tick)||!integer(d.releasedAt,Number(d.capturedAt),d.tick))errors.push('Invalid released raider departure.');
    ids.add(d.pawnId);
    let valid=true;
    for(const i of d.items){
      if(version>=RAID_DRIFTER_GEAR_SCHEMA_529){
        // A departing body retains every actual equipped, worn and inventory
        // Thing. Check the pile fields and its ordinary ownership and shape.
        if(!object(i)||!keys(i,departurePileKeys)||!integer(i.id,1,w.nextId-1)||ids.has(i.id)||!object(i.owner)||!keys(i.owner,['type','pawnId'])
          ||i.owner.type!=='apparel'&&i.owner.type!=='equipment'&&i.owner.type!=='inventory'||i.owner.pawnId!==d.pawnId
          ||validatePileRecordShape(i,w,version,Number(d.tick)).length){valid=false;continue;}
        ids.add(i.id);
        if(object(i.innerResource)){
          const innerId=Number(i.innerResource.id);
          if(ids.has(innerId)){valid=false;continue;}
          ids.add(innerId);
        }
        continue;
      }
      if(!object(i)||!keys(i,['id','kind','item','quantity','owner','apparel','weapon'])||!integer(i.id,1,w.nextId-1)||ids.has(i.id)||!object(i.owner)||!keys(i.owner,['type','pawnId'])||!('pawnId' in i.owner)||i.owner.pawnId!==d.pawnId||!(i.kind==='weapon'&&(['revolver',...(version>=88?['bolt-action-rifle','plasteel-knife']:[]),...(version>=208?['emp-launcher']:[]),...(version>=316?['short-bow']:[]),...(version>=322?['pump-shotgun']:[]),...(version>=326?['recurve-bow','greatbow']:[]),...(version>=340?['autopistol','machine-pistol']:[]),...(version>=342?['chain-shotgun','heavy-smg','lmg','assault-rifle','sniper-rifle']:[])].includes(String(i.item))||version>=502&&isNewMetalKnife502(i.item)||version>=269&&isMaceItem269(i.item)||isSchema272OrLater(version)&&isSpearItem272(i.item)||version>=270&&isLongswordItem270(i.item))&&i.owner.type==='equipment'||i.kind==='apparel'&&i.owner.type==='apparel')||!validWeaponShape(i,version>=86?version:68,w.nextId)||!validApparelShape(i,version>=86?version:68)){valid=false;continue;}
      ids.add(i.id);
    }
    if(!valid){errors.push('Invalid exported raid equipment.');continue;}
    // Reuse physical ownership/layer contracts on a minimal owner, not a second
    // weaker interpretation of the same apparel and primary-equipment data.
    const owner={...w.pawns[0]!,id:d.pawnId,state:'idle' as const,health:undefined,need:null,equipmentTask:undefined,equipmentDropPending:undefined,droppedWeaponId:undefined};
    const exported={...w,pawns:[owner],piles:d.items};
    if(version>=RAID_DRIFTER_GEAR_SCHEMA_529)errors.push(...validatePreservation({...exported,tick:Number(d.tick),phaseCore297:0},version));
    errors.push(...validateApparel(exported),...validateEquipment(exported));
  }
  // One home raid group: the primary `active` one or (schema 341) a
  // concurrent Cassandra raid, which carries concurrent341 in extraActive261.
  // Non-fatal findings join `errors`; a fatal one is returned.
  // Schema 646: the storyteller can change in play, so the lone intro raider
  // (day 5.4, no composition) may be older than Randy's own first raids.
  const composedFloor=version>=646?homeThreatCycle382({}).start:homeRaidFloor629({...w,schemaVersion:version});
  const homeGroup=(a:unknown,concurrent:boolean):string|undefined=>{
    const pressureHuman=object(a)&&object(a.caravan261)&&a.caravan261.kind==='pressure';const caravan=object(a)&&a.caravan261!==undefined&&!pressureHuman;
    const expectedCount=caravan&&object(a)&&Array.isArray(a.members)?a.members.length:object(a)&&object(a.composition)&&Array.isArray(a.composition.roster)?a.composition.roster.length:Number(object(a)?a.id:s.serial)===1||version>=347&&object(a)&&a.forcedDowned347!==undefined?1:2;
    const questGroup=object(a)&&a.originQuestId!==undefined;
    if(!object(a)||!keys(a,['id','startedAt','deadline','lossPermille','members','lost','phase','reason',...(version>=105?['composition']:[]),...(version>=172?['originQuestId']:[]),...(version>=330?['stage330']:[]),...(version>=333?['arrival333']:[]),...(version===261||(Number(version)===262||isSchema263OrLater(Number(version))))?['caravan261']:[],...(concurrent?['concurrent341']:[]),...(version>=347?['forcedDowned347']:[]),...(version>=477?['smart477']:[]),...(version>=614?['breach614']:[]),...(version>=644?['siege644']:[]),...(version>=647?['assault647']:[]),...(version>=650?['sapper650']:[])])||concurrent&&(a.concurrent341!==true||!isConcurrentRaids341(version)||!cassandra||!multi||a.caravan261!==undefined||a.originQuestId!==undefined)||(multi?!integer(a.id,1,s.serial):a.id!==s.serial)||!integer(a.startedAt,0,w.tick)||!(caravan?a.deadline===null&&a.lossPermille===null&&validCaravanRaidProvenance261(a.caravan261,w,a.startedAt,Array.isArray(a.members)?a.members as number[]:undefined):integer(a.deadline,a.startedAt+2600+stageTicks330(a)+siegeTicks644(a),a.startedAt+3800+stageTicks330(a)+siegeTicks644(a))&&integer(a.lossPermille,400,700))||!['assault','withdraw'].includes(String(a.phase))||!Array.isArray(a.members)||a.members.length!==expectedCount||questGroup&&(!integer(a.originQuestId,1,w.quests?.serial??0)||!validQuestRaid444(w,version,a))||a.composition===undefined&&version>=105&&cassandra&&!questGroup&&a.startedAt>=composedFloor&&!!w.economy&&a.startedAt>w.economy.adoptedAt||a.composition!==undefined&&!pressureHuman&&(questGroup?!validQuestRaid444(w,version,a):!detectionRaidMap658(w,version,a.startedAt)&&(a.startedAt<homeRaidFloor629(w)&&!tutorialRaid347(w,a,version)||!w.economy||a.startedAt<w.economy.adoptedAt)||!validComposition(a.composition,expectedCount,version,cassandra,true,cassandra&&a.caravan261===undefined))||new Set(a.members).size!==a.members.length||!a.members.every(id=>integer(id,1,w.nextId-1))||!Array.isArray(a.lost)||!a.lost.every((id,i)=>a.members instanceof Array&&a.members.includes(id)&&(i===0||Number(id)>Number((a.lost as unknown[])[i-1])))||!(a.phase==='assault'?a.reason===undefined:(caravan?['trader-lost','non-hostile']:['losses','timeout','colony-down',...(version>=647&&object(a.assault647)?['satisfied','non-hostile']:[])]).includes(String(a.reason))))return concurrent?'Invalid concurrent raid group.':'Invalid active raid group.';
    if(object(a)&&a.caravan261!==undefined&&(!validCaravanRaidProvenance261(a.caravan261,w,Number(a.startedAt),Array.isArray(a.members)?a.members as number[]:undefined)||pressureHuman&&!validComposition(a.composition,expectedCount,version,true,true,version>=572)))return 'Invalid actual incident raid provenance.';
    const group=a as unknown as RaidGroup;
    const classicIntro=version>=RAID_INTRODUCTION_SCHEMA_542&&group.startedAt===INTRO_RAID_TICK&&!!w.worldFactions&&
      !group.composition&&group.originQuestId===undefined&&group.caravan261===undefined;
    const smartIntro=version>=RAID_INTRO_TACTICS_SCHEMA_546&&classicIntro&&group.members.length===1&&group.forcedDowned347===group.members[0];
    if(Object.hasOwn(a,'smart477')&&(a.smart477!==true||!cassandra||!smartIntro&&(!group.composition||group.forcedDowned347!==undefined)||!group.arrival333||group.stage330!==undefined
      ||group.caravan261!==undefined||group.originQuestId!==undefined
      ||group.shipReactor275!==undefined||group.tempIncident261!==undefined))return 'Invalid smart assault Lord.';
    // Schema 614: a pirate breach Lord walks in at once, with BreachTimeBeforeGiveUp.
    if(Object.hasOwn(a,'breach614')&&(!cassandra||group.composition?.group571===undefined&&!(version>=622&&(group.composition?.group331==='tribe-breach'||group.composition?.group331==='outlander'))||group.smart477!==undefined||group.stage330!==undefined||group.arrival333?.mode!=='edge-walk-in'
      ||group.caravan261!==undefined||group.originQuestId!==undefined||group.shipReactor275!==undefined||group.tempIncident261!==undefined||group.forcedDowned347!==undefined
      ||group.deadline===null||group.deadline<group.startedAt+3300||!validBreachLord614(w,group.breach614,group.members)))return 'Invalid breach assault Lord.';
    // Schema 644: a siege Lord of a pirate or outlander raid.
    if(Object.hasOwn(a,'siege644')&&(!cassandra||!validSiegeLord644(w,group)))return 'Invalid siege Lord.';
    // Schema 650: the sappers' Lord of a humanlike home raid.
    if(Object.hasOwn(a,'sapper650')&&(!cassandra||!validSapperLord650(w,group)))return 'Invalid sapper Lord.';
    // Schema 647: the home assault Lord of a humanlike faction (no siege, reactor or incident source).
    if(Object.hasOwn(a,'assault647')&&(!cassandra||group.siege644!==undefined||group.shipReactor275!==undefined||group.caravan261!==undefined||group.tempIncident261!==undefined||group.rwsAssault480!==undefined||!validAssaultLord647(w,group)))return 'Invalid assault Lord.';
    // Schema 331: present raiders belong to a world faction of the roster's family.
    const family=group.composition?.group331?RAID_MAKERS_331[group.composition.group331].family:'pirate',registry=w.worldFactions;
    if(version>=331&&group.composition&&group.caravan261===undefined&&registry&&w.pawns.some(p=>p.raid?.group===group.id&&p.worldAffiliation259?.factionId!=null&&p.worldAffiliation259.factionId!==registry.playerFactionId&&raidFamilyOfFaction331(w,p.worldAffiliation259.factionId)!==family))errors.push('Raider outside the raid faction family.');
    // Schema 330 staging: a real point, before the assault, at most Core 15000 ticks after the start.
    if(group.stage330!==undefined){const st:unknown=group.stage330;if(!object(st)||!keys(st,['point','untilCore','endedAtCore'])||!cell(st.point)||!integer(st.untilCore,group.startedAt*10+5000,group.startedAt*10+15000)
      ||st.endedAtCore!==undefined&&!integer(st.endedAtCore,group.startedAt*10,Math.min(Number(st.untilCore)+10,w.tick*10))||st.endedAtCore===undefined&&group.phase!=='assault')errors.push('Invalid raid staging.');}
    // The tutorial and the 40-point ClassicIntro designate their first raider.
    if(group.forcedDowned347!==undefined&&(version<347||!w.gameProfile?.tutorial347&&!classicIntro||!cassandra||!integer(group.forcedDowned347,1)||group.members[0]!==group.forcedDowned347))errors.push('Invalid forced-downed raider.');
    errors.push(...raidArrivalErrors333(w,group,version,cassandra,ids));
    if(group.phase==='withdraw'&&(group.reason==='timeout'&&group.deadline!==null&&w.tick<group.deadline||group.reason==='losses'&&group.lossPermille!==null&&group.lost.length*1000<group.members.length*group.lossPermille))errors.push('Premature raid withdrawal.');
    for(const id of a.members)if(![...w.pawns,...shipCasketHumanReferences277(w)].some(p=>p.id===id&&(p.raid?.group===a.id||version>=86&&p.recruitment?.raidGroup===a.id))&&!shipCasketTerminalParticipant277(w,Number(id),'human',Number(a.id))&&!s.departed.some(d=>d.pawnId===id&&d.group===a.id)&&!((a.caravan261!==undefined||version>=647&&a.assault647!==undefined)&&registeredCampaign(w).worldPawns?.owners.some(r=>r.actor.id===id))&&!inClosedRaidPod333(group,Number(id)))errors.push('Missing raid participant.');
    return undefined;
  };
  if(a!==undefined){const fatal=homeGroup(a,false);if(fatal)return [...errors,fatal];}
  for(const g of concurrentHumanGroups341(s)){const fatal=homeGroup(g,true);if(fatal)return [...errors,fatal];}
  for(const p of [...w.pawns,...shipCasketHumanReferences277(w)]){const r:unknown=p.raid;if(r===undefined)continue;
    const owner=object(r)?raidGroup261(w,Number(r.group)):undefined;
    if(!object(r)||!keys(r,['group','exiting','goal',...((version===261||(Number(version)===262||isSchema263OrLater(Number(version))))?['kidnap261']:[]),...(version>=334?['kind334']:[]),...(version>=581?['trash581']:[]),...(version>=638?['sap638']:[]),...(version>=647?['steal647']:[])])||r.kind334!==undefined&&(!isResistanceKind334(r.kind334)||version<PIRATE_RAIDS_SCHEMA_571&&PIRATE_KINDS_571.includes(r.kind334 as RaidKind331)||version<622&&r.kind334==='tribal-breacher')||!integer(r.group,1,s.serial)||typeof r.exiting!=='boolean'||r.goal!==null&&!cell(r.goal)||p.faction!=='outlaws'||(owner?!owner.members.includes(p.id)||(p.prisoner?!r.exiting||r.goal!==null:r.exiting!==(owner.phase==='withdraw'||(version===261||(Number(version)===262||isSchema263OrLater(Number(version))))&&(kidnapDutyExiting261(w,p.id)||object(r.kidnap261)&&r.kidnap261.phase==='carry'||version>=647&&stealExiting647(w,p)))):!r.exiting)){errors.push('Invalid raider mandate.');continue;}
    if(p.prisoner&&(!r.exiting||r.goal!==null))errors.push('Captive retains a raid navigation mandate.');
    if(r.trash581!==undefined&&!validTrash581(w,p,r.trash581))errors.push('Invalid raider trash job.');
    if(r.sap638!==undefined&&!validSap638(w,p,r.sap638))errors.push('Invalid raider sapping job.');
    if(r.steal647!==undefined&&!validRaidSteal647(w,p))errors.push('Invalid raider steal job.');
    const goal=bombRefugeRouteTarget(p,r.goal as {x:number;z:number}|null,version);
    if(!(version>=87&&p.burning)&&!p.prisoner&&p.path.length&&!p.melee&&!p.tactics&&!p.need&&(!goal||p.path.at(-1)!.x!==goal.x||p.path.at(-1)!.z!==goal.z))errors.push('Raid route misses its goal.');
    if(r.exiting&&(p.tactics?.targetId!=null||p.shooting?.order||p.melee?.order&&!p.melee.order.structure))errors.push('Retreating raider retains a human target.');
  }
  errors.push(...validatePhysicalKidnaps261(w,version));
  return errors;
}
