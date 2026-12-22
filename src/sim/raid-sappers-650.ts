import {PIRATE_MAKERS_571,PIRATE_MAKER_ORDER_571,costFractionWeight,pirateRoleCost571} from './pirate-raids-571.ts';
import {RAID_FAMILY_MIN_POINTS_331,RAID_KINDS_331,RAID_MAKERS_331,isRaidKind331,raidMaxPawnCost331,type RaidFamily331,type RaidMaker331} from './raid-factions-331.ts';
import {pirateMaxPawnCost,raidRandom,type RaidComposition,type RaidGroup,type RaidRole} from './raid-state.ts';
import {curve614,randomRaidDest614} from './raid-breach-614.ts';
import {breachMap614,breachOwnedHumans614,humanBreachVerb614} from './raid-breach-behavior-614.ts';
import {equippedWeapon,isRangedWeaponItem} from './equipment-rules.ts';
import {backgroundWorkRefusal} from './colonist-backgrounds.ts';
import {assaultToil647} from './raid-assault-647.ts';
import {healthRandom} from './health.ts';
import {isBreachAxe402} from './breach-axe-402.ts';
import type {Cell,MaterialPile,Pawn,World} from './types.ts';

/** Schema 650: the sappers' raid strategy of Core 1.6
 * (RaidStrategies_Sapper.xml ImmediateAttackSappers, its worker, SappersUtility
 * and LordToil_AssaultColonySappers): the group digs straight to a place of
 * the colony, through rock, walls and doors, away from the turrets. */
export const RAID_SAPPERS_SCHEMA_650=650;
export const raidSappers650=(version:unknown):boolean=>Number(version)>=RAID_SAPPERS_SCHEMA_650;

const F=Math.fround;
/** ImmediateAttackSappers: selectionWeightPerPointsCurve and pointsFactorCurve. */
export const SAPPER_WEIGHT_650=Object.freeze([[700,0],[1000,.4]] as const);
export const SAPPER_POINTS_FACTOR_650=Object.freeze([[0,.85],[5000,.6]] as const);
/** LordJob_AssaultColony.SapTimeBeforeGiveUp, 33000 to 38000 Core ticks: the
 * same window as the breach (raid-breach-614.ts). */
export const SAP_GIVE_UP_MIN_650=3300,SAP_GIVE_UP_SPAN_650=501;
/** PawnKindDef.canBeSapper of the raiding kinds (Core combat power costs). */
export const SAPPER_KINDS_650:ReadonlySet<RaidRole>=new Set<RaidRole>(['thrasher','grenadier-destructive','mercenary-slasher','pirate-boss',
 'tribal-warrior','tribal-breacher','tribal-berserker','tribal-chief-melee','tribal-chief-ranged']);
export const canBeSapper650=(role:unknown):boolean=>SAPPER_KINDS_650.has(role as RaidRole);
/** SappersUtility.CanMineReasonablyFast: a mining level of 4 at least. */
export const SAPPER_MINING_LEVEL_650=4;
/** LordToil_AssaultColonySappers: EscortRadiusMelee and EscortRadiusRanged. */
export const SAPPER_ESCORT_MELEE_650=[23,26] as const,SAPPER_ESCORT_RANGED_650=[15,19] as const;

type Family=RaidFamily331;
interface MakerOption {kind:RaidRole;weight:number}
interface Maker {id:string;commonality:number;maxTotalPoints?:number;options:readonly MakerOption[]}
const makersOf=(family:Family):Maker[]=>family==='pirate'?PIRATE_MAKER_ORDER_571.map(id=>({id,...PIRATE_MAKERS_571[id]}))
 :(Object.keys(RAID_MAKERS_331) as RaidMaker331[]).filter(id=>RAID_MAKERS_331[id].family===family).map(id=>({id,commonality:RAID_MAKERS_331[id].commonality,options:RAID_MAKERS_331[id].options}));
/** The cheapest canBeSapper kind of the faction's Combat makers
 * (RaidStrategyWorker_WithRequiredPawnKinds.MinimumPoints). */
export function cheapestSapper650(family:Family):number {
 return Math.min(...makersOf(family).flatMap(m=>m.options.filter(o=>canBeSapper650(o.kind)).map(o=>pirateRoleCost571(o.kind))));
}
const minimumPoints=(family:Family):number=>Math.max(RAID_FAMILY_MIN_POINTS_331[family],cheapestSapper650(family));
/** RaidStrategyWorker.CanUseWith then SelectionWeight, from the raid's points
 * before the strategy and the arrival reduce them; 0 before schema 650. */
export function sapperSelectionWeight650(version:unknown,family:Family|undefined,points:number):number {
 if(!raidSappers650(version)||!family||points<minimumPoints(family))return 0;
 return F(curve614(SAPPER_WEIGHT_650,points));
}
/** AdjustedRaidPoints: the strategy's factor on the arrival's points, then at
 * least 1.05 times MinimumPoints. */
export function sapperAdjustedPoints650(points:number,family:Family):number {
 return Math.max(F(points*F(curve614(SAPPER_POINTS_FACTOR_650,points))),F(minimumPoints(family)*1.05));
}
/** MaxPawnCost: the faction's curve, at least 1.2 times the cheapest sapper. */
const maxCostOf=(family:Family,budget:number):number=>Math.max(family==='pirate'?pirateMaxPawnCost(budget):raidMaxPawnCost331(family,budget),cheapestSapper650(family)*1.2);
/** ChoosePawnGenOptionsByPoints for a sappers' raid: a maker with a kind that
 * can be a sapper within the points and the maximum pawn cost
 * (CanUseWithGroupMaker), whose first member is one (MinRequiredPawnsForPoints
 * 1); the others are the maker's ordinary options. */
export function chooseSapperComposition650(family:Family,budget:number,random:{rng:number},draw:()=>number=()=>raidRandom(random)):RaidComposition {
 if(!Number.isFinite(budget)||budget<minimumPoints(family)||budget>10000)throw new RangeError('Invalid sapper raid budget.');
 const maxCost=maxCostOf(family,budget),fits=(o:MakerOption,left:number)=>{const cost=pirateRoleCost571(o.kind);return cost<=left&&cost<=maxCost;};
 const makers=makersOf(family).filter(m=>(m.maxTotalPoints??Infinity)>=budget&&m.options.some(o=>canBeSapper650(o.kind)&&fits(o,budget)));
 let maker=makers.at(-1)!;
 if(makers.length>1){
  let pick=draw()*makers.reduce((sum,m)=>sum+m.commonality,0);
  for(const m of makers){pick-=m.commonality;if(pick<0){maker=m;break;}}
 }
 const leader=(role:RaidRole)=>isRaidKind331(role)&&RAID_KINDS_331[role].leader;
 const roster:RaidRole[]=[];let remaining=budget,leaderChosen=false,highest=-1;
 for(;;){
  const eligible=maker.options.filter(o=>fits(o,remaining)&&!(leaderChosen&&leader(o.kind))&&(roster.length>0||canBeSapper650(o.kind)));
  for(const o of eligible)highest=Math.max(highest,pirateRoleCost571(o.kind));
  if(!eligible.length)break;
  const weight=(o:MakerOption)=>o.weight*costFractionWeight(pirateRoleCost571(o.kind)/highest);
  let pick=draw()*eligible.reduce((sum,o)=>sum+weight(o),0),selected=eligible.at(-1)!;
  for(const o of eligible){pick-=weight(o);if(pick<0){selected=o;break;}}
  roster.push(selected.kind);remaining-=pirateRoleCost571(selected.kind);if(leader(selected.kind))leaderChosen=true;
 }
 return family==='pirate'?{budget,roster,group571:maker.id as NonNullable<RaidComposition['group571']>}:{budget,roster,group331:maker.id as RaidMaker331};
}

/* ---- SappersUtility ---- */

/** SappersUtility.CanMineReasonablyFast: mining neither disabled nor below 4. */
export const minesReasonablyFast650=(p:Pawn):boolean=>!backgroundWorkRefusal(p,'mine')&&(p.skills.mining?.level??0)>=SAPPER_MINING_LEVEL_650;
/** HasBuildingDestroyerWeapon: a verb of the primary weapon with
 * ai_IsBuildingDestroyer (frag grenades, the breach axe's Demolish tool). */
export function hasBuildingDestroyer650(w:World,p:Pawn):boolean {const kind=humanBreachVerb614(w,p)?.kind;return kind==='throw'||kind==='demolish'||kind==='thump';}
/** The same for a raider being born, whose gear is not in the world yet. */
export const bornBuildingDestroyer650=(made:{pawn:Pawn;piles:readonly MaterialPile[]}):boolean=>
 made.piles.some(p=>p.owner.type==='equipment'&&p.owner.pawnId===made.pawn.id&&(p.item==='frag-grenades'||isBreachAxe402(p.item)));
const roleOf=(p:Pawn):RaidRole|undefined=>p.raid?.kind334;
export const isBackupSapper650=(p:Pawn):boolean=>canBeSapper650(roleOf(p))&&minesReasonablyFast650(p);
export const isGoodSapper650=(w:World,p:Pawn):boolean=>isBackupSapper650(p)&&hasBuildingDestroyer650(w,p);
/** RaidStrategyWorker_ImmediateAttackSappers.CanUsePawn: the first member can
 * sap; a kind that can be a sapper carrying a building destroyer must be a
 * good one. `destroyer` is the born raider's weapon. */
export const sapperBirthAllowed650=(p:Pawn,index:number,destroyer:boolean):boolean=>
 !(index===0&&!isBackupSapper650(p))&&!(canBeSapper650(roleOf(p))&&destroyer&&!minesReasonablyFast650(p));
/** PawnGenerator tries a pawn again while the strategy refuses it; the last
 * tries drop that check (RaidStrategyWorker's validator is not a must). */
export const SAPPER_BIRTH_TRIES_650=60;
/** The birth seed of one try: the campaign's own seed first, so a raider
 * accepted at once is the one an ordinary raid would have. */
export const sapperBirthSeed650=(seed:number,attempt:number):number=>attempt?((seed^Math.imul(attempt,0x9e3779b1))>>>0):seed;

/* ---- LordToil_AssaultColonySappers ---- */

export interface SapperDuty650 {id:number;kind:'sap'|'escort'|'assault';escortee?:number;radius?:number}
export interface SapperLord650 {
 revision:1;
 /** LordToilData_AssaultColonySappers.sapperDest */
 dest:Cell|null;
 duties:SapperDuty650[];
}
export const newSapperLord650=():SapperLord650=>({revision:1,dest:null,duties:[]});
/** The Lord is still in its sapper toil. */
export const sappingToil650=(g:RaidGroup|undefined):g is RaidGroup&{sapper650:SapperLord650}=>!!g?.sapper650&&g.phase==='assault'&&(!g.assault647||assaultToil647(g));
export const sapperDutyOf650=(lord:SapperLord650,id:number):SapperDuty650|undefined=>lord.duties.find(d=>d.id===id);
const between=([min,max]:readonly [number,number],draw:number)=>min+draw*(max-min);

/** UpdateAllDuties: the good sappers sap toward the destination; without one,
 * the backup sapper with the best mining level does when two members at least
 * remain; the others escort a sapper drawn for each, or attack. */
function assignSapperDuties650(w:World,lord:SapperLord650,owned:readonly Pawn[]):void {
 const draw=()=>healthRandom(w);
 if(!lord.dest&&owned.length)lord.dest=randomRaidDest614(breachMap614(w),{x:Math.round(owned[0]!.x),z:Math.round(owned[0]!.z)},draw);
 let sappers=owned.filter(p=>isGoodSapper650(w,p));
 if(!sappers.length&&owned.length>=2){
  let best:Pawn|undefined;
  for(const p of owned)if(isBackupSapper650(p)&&(!best||p.skills.mining!.level>best.skills.mining!.level))best=p;
  if(best)sappers=[best];
 }
 lord.duties=owned.map(p=>{
  if(sappers.includes(p))return {id:p.id,kind:'sap' as const};
  if(!sappers.length)return {id:p.id,kind:'assault' as const};
  const radius=between(isRangedWeaponItem(equippedWeapon(w,p)?.item)?SAPPER_ESCORT_RANGED_650:SAPPER_ESCORT_MELEE_650,draw());
  return {id:p.id,kind:'escort' as const,escortee:sappers[Math.floor(draw()*sappers.length)]!.id,radius};
 }).sort((a,b)=>a.id-b.id);
}
/** The Lord once per tick: duties when a member joins (a pod opens) or is lost.
 * The toil's own Trigger_PawnLost transition is listed before
 * Trigger_NoFightingSappers, so it always answers the loss first: the toil is
 * entered again, the destination kept, and with no sapper left everyone
 * receives the AssaultColony duty. */
export function updateSapperLord650(w:World,group:RaidGroup):void {
 if(!sappingToil650(group))return;
 const lord=group.sapper650,owned=breachOwnedHumans614(w,group);if(!owned.length)return;
 if(!lord.dest||lord.duties.length!==owned.length||owned.some(p=>!sapperDutyOf650(lord,p.id)))assignSapperDuties650(w,lord,owned);
}
/** Notify_ReachedDutyLocation: a new destination and new duties. */
export function sapperReachedDest650(w:World,group:RaidGroup):void {
 if(!sappingToil650(group))return;
 group.sapper650.dest=null;assignSapperDuties650(w,group.sapper650,breachOwnedHumans614(w,group));
}

/** The journal's sentence: the strategy's arrival text, in the event log's 240
 * characters (the call to arms, then the details, make room for it). */
export function sapperNotice650(notice:string):string {
 const bare=notice.replace(' Mobilisez la défense.','');
 return [`${notice} Leurs sapeurs vont creuser et ouvrir les murs pour contourner vos défenses.`,`${bare} Leurs sapeurs vont creuser et ouvrir les murs pour contourner vos défenses.`,
  `${bare} Leurs sapeurs vont ouvrir vos murs.`].find(t=>t.length<=240)??notice;
}

/* ---- Save ---- */

const object=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object'&&!Array.isArray(v);
const integer=(v:unknown,min:number,max=Number.MAX_SAFE_INTEGER):v is number=>Number.isSafeInteger(v)&&Number(v)>=min&&Number(v)<=max;
const exactly=(v:Record<string,unknown>,required:readonly string[],optional:readonly string[]=[])=>
 required.every(k=>Object.hasOwn(v,k))&&Object.keys(v).every(k=>required.includes(k)||optional.includes(k));
/** RaidGroup.sapper650, a Cassandra home raid of a humanlike faction. */
export function validSapperLord650(w:World,group:RaidGroup):boolean {
 const value:unknown=group.sapper650;
 if(!raidSappers650(w.schemaVersion)||!object(value)||!exactly(value,['revision','dest','duties'])||value.revision!==1||!Array.isArray(value.duties))return false;
 if(group.breach614!==undefined||group.siege644!==undefined||group.stage330!==undefined||group.smart477!==undefined||group.caravan261!==undefined||group.originQuestId!==undefined
  ||group.shipReactor275!==undefined||group.tempIncident261!==undefined||group.forcedDowned347!==undefined||!group.composition||group.composition.group331===undefined&&group.composition.group571===undefined
  ||!canBeSapper650(group.composition.roster[0])||group.deadline===null||group.deadline<group.startedAt+SAP_GIVE_UP_MIN_650||group.deadline>=group.startedAt+SAP_GIVE_UP_MIN_650+SAP_GIVE_UP_SPAN_650)return false;
 const cell=(v:unknown):boolean=>object(v)&&Object.keys(v).length===2&&integer(v.x,0,w.width-1)&&integer(v.z,0,w.height-1);
 if(value.dest!==null&&!cell(value.dest))return false;
 if(value.duties.length&&value.dest===null)return false;
 let last=0;const sappers=new Set((value.duties as unknown[]).filter(d=>object(d)&&d.kind==='sap').map(d=>(d as {id:number}).id));
 for(const duty of value.duties as unknown[]){
  if(!object(duty)||!integer(duty.id,last+1)||!group.members.includes(duty.id))return false;last=duty.id;
  if(duty.kind==='escort'){
   if(!exactly(duty,['id','kind','escortee','radius'])||!sappers.has(duty.escortee as number)
    ||typeof duty.radius!=='number'||!(duty.radius>=15&&duty.radius<=19||duty.radius>=23&&duty.radius<=26))return false;
  }else if(duty.kind!=='sap'&&duty.kind!=='assault'||!exactly(duty,['id','kind'])||duty.kind==='assault'&&sappers.size)return false;
 }
 return true;
}
