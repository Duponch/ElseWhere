import {mechFactionCommonality} from './mechanoid-raid-composition.ts';
import {raidRandom,type RaidComposition} from './raid-state.ts';
import type {WorldFactionDef256} from './world-faction-catalog.ts';
import type {ApparelItem} from './apparel-definitions.ts';
import type {WeaponItem} from './equipment-rules.ts';
import {TICKS_PER_DAY,type World} from './types.ts';

/** Schema 331: Cassandra's home raids come from every hostile world faction.
 * Facts read from Core 1.6 Factions_Misc.xml, Factions_Hidden.xml,
 * PawnKinds_Tribal/Outlander/Mercenary.xml and the decompiled
 * PawnGroupMakerUtility / IncidentWorker_RaidEnemy (not copied). */
export type RaidFamily331='pirate'|'tribe'|'outlander';
export const RAID_FAMILY_BY_DEF_331:Readonly<Partial<Record<WorldFactionDef256,RaidFamily331|'mechanoid'>>>=Object.freeze({
  Pirate:'pirate',TribeCivil:'tribe',TribeRough:'tribe',TribeSavage:'tribe',OutlanderCivil:'outlander',OutlanderRough:'outlander',Mechanoid:'mechanoid',
});
/** Core MinPointsToGeneratePawnGroup(Combat): the cheapest fighter of the
 * faction's combat group makers (Drifter 35, Tribal_Penitent 40, Town_Guard 60). */
export const RAID_FAMILY_MIN_POINTS_331:Readonly<Record<RaidFamily331,number>>=Object.freeze({pirate:35,tribe:40,outlander:60});

export type RaidKind331='tribal-breacher'|'tribal-penitent'|'tribal-warrior'|'tribal-archer'|'tribal-hunter'|'tribal-heavy-archer'|'tribal-berserker'|'tribal-chief-ranged'|'tribal-chief-melee'
  |'villager'|'town-guard'|'mercenary-gunner'|'town-councilman'
  |'grenadier-destructive'|'grenadier-emp'|'grenadier-smoke'|'mercenary-heavy'|'mercenary-slasher'|'mercenary-sniper'|'mercenary-elite'|'pirate-boss';
export interface RaidKindDefinition331 {core:string;cost:number;weapon:WeaponItem;apparel:ApparelItem;leader:boolean}
/** Core combatPower costs. Weapons are the Elsewhere item matching the
 * kind's Core weapon tags; three are explicit adaptations (see the note):
 * the penitent's club is a wooden mace, the warrior's ikwa a steel mace
 * (same "decent" tier), the gunners' Gun tag a fixed revolver, rifle or
 * shotgun. Tribal kinds wear tribal wear, outlanders a shirt. */
export const RAID_KINDS_331:Readonly<Record<RaidKind331,RaidKindDefinition331>>=Object.freeze({
  'tribal-breacher':{core:'Tribal_Breacher',cost:55,weapon:'steel-breach-axe',apparel:'cloth-tribalwear',leader:false},
  'tribal-penitent':{core:'Tribal_Penitent',cost:40,weapon:'wood-mace',apparel:'cloth-tribalwear',leader:false},
  'tribal-warrior':{core:'Tribal_Warrior',cost:50,weapon:'steel-mace',apparel:'cloth-tribalwear',leader:false},
  'tribal-archer':{core:'Tribal_Archer',cost:45,weapon:'short-bow',apparel:'cloth-tribalwear',leader:false},
  'tribal-hunter':{core:'Tribal_Hunter',cost:60,weapon:'recurve-bow',apparel:'cloth-tribalwear',leader:false},
  'tribal-heavy-archer':{core:'Tribal_HeavyArcher',cost:75,weapon:'greatbow',apparel:'cloth-tribalwear',leader:false},
  'tribal-berserker':{core:'Tribal_Berserker',cost:65,weapon:'steel-spear',apparel:'cloth-tribalwear',leader:false},
  'tribal-chief-ranged':{core:'Tribal_ChiefRanged',cost:85,weapon:'greatbow',apparel:'cloth-tribalwear',leader:true},
  'tribal-chief-melee':{core:'Tribal_ChiefMelee',cost:85,weapon:'steel-longsword',apparel:'cloth-tribalwear',leader:true},
  'villager':{core:'Villager',cost:45,weapon:'revolver',apparel:'cloth-shirt',leader:false},
  'town-guard':{core:'Town_Guard',cost:60,weapon:'bolt-action-rifle',apparel:'cloth-shirt',leader:false},
  'mercenary-gunner':{core:'Mercenary_Gunner',cost:85,weapon:'pump-shotgun',apparel:'cloth-shirt',leader:false},
  'town-councilman':{core:'Town_Councilman',cost:40,weapon:'revolver',apparel:'cloth-shirt',leader:true},
  // Schema 571: the pirate faction's Core mercenary kinds (pirate-raids-571.ts).
  // Their gear is always drawn as Core does; weapon and apparel are fallbacks.
  'grenadier-destructive':{core:'Grenadier_Destructive',cost:70,weapon:'frag-grenades',apparel:'cloth-shirt',leader:false},
  'grenadier-emp':{core:'Grenadier_EMP',cost:55,weapon:'emp-grenades',apparel:'cloth-shirt',leader:false},
  'grenadier-smoke':{core:'Grenadier_Smoke',cost:55,weapon:'smoke-launcher',apparel:'cloth-shirt',leader:false},
  'mercenary-heavy':{core:'Mercenary_Heavy',cost:140,weapon:'minigun',apparel:'cloth-shirt',leader:false},
  'mercenary-slasher':{core:'Mercenary_Slasher',cost:140,weapon:'steel-longsword',apparel:'cloth-shirt',leader:false},
  'mercenary-sniper':{core:'Mercenary_Sniper',cost:110,weapon:'sniper-rifle',apparel:'cloth-shirt',leader:false},
  'mercenary-elite':{core:'Mercenary_Elite',cost:130,weapon:'assault-rifle',apparel:'cloth-shirt',leader:false},
  'pirate-boss':{core:'PirateBoss',cost:130,weapon:'assault-rifle',apparel:'cloth-shirt',leader:true},
});
/** Schema 571 kinds, only valid in a save of that schema or later. */
export const PIRATE_KINDS_571:readonly RaidKind331[]=Object.freeze(['grenadier-destructive','grenadier-emp','grenadier-smoke','mercenary-heavy','mercenary-slasher','mercenary-sniper','mercenary-elite','pirate-boss']);
export const isRaidKind331=(v:unknown):v is RaidKind331=>typeof v==='string'&&Object.hasOwn(RAID_KINDS_331,v);
/** Schema 571: every Core combat kind whose gear Elsewhere draws as Core does,
 * the four historical pirate roles included (the Drifter keeps its own
 * schema 529 producer). */
export type CombatKind571=RaidKind331|'thrasher'|'scavenger'|'pirate';
export const isCorePirateRole571=(v:unknown):v is 'thrasher'|'scavenger'|'pirate'=>v==='thrasher'||v==='scavenger'||v==='pirate';

export type RaidMaker331='tribe-mixed'|'tribe-ranged'|'tribe-melee'|'tribe-breach'|'outlander';
export interface RaidMakerDefinition331 {family:Exclude<RaidFamily331,'pirate'>;commonality:number;options:readonly {kind:RaidKind331;weight:number}[]}
/** Core Combat pawnGroupMakers with their commonality and option weights.
 * Schema 622 (Elsewhere's current save) adds the tribal breach maker (the
 * "breach-capable fights" group of commonality 5, breach axes) and the
 * outlanders' grenadiers, slashers and elites, which the pirates' kinds
 * already had. */
export const RAID_MAKERS_331:Readonly<Record<RaidMaker331,RaidMakerDefinition331>>=Object.freeze({
  'tribe-mixed':{family:'tribe',commonality:100,options:[{kind:'tribal-penitent',weight:5},{kind:'tribal-warrior',weight:5},{kind:'tribal-archer',weight:10},{kind:'tribal-hunter',weight:10},
    {kind:'tribal-heavy-archer',weight:10},{kind:'tribal-berserker',weight:5},{kind:'tribal-chief-ranged',weight:3},{kind:'tribal-chief-melee',weight:1.5}]},
  'tribe-ranged':{family:'tribe',commonality:60,options:[{kind:'tribal-archer',weight:10},{kind:'tribal-hunter',weight:10},{kind:'tribal-heavy-archer',weight:10},{kind:'tribal-chief-ranged',weight:5}]},
  'tribe-melee':{family:'tribe',commonality:60,options:[{kind:'tribal-penitent',weight:10},{kind:'tribal-warrior',weight:10},{kind:'tribal-berserker',weight:10},{kind:'tribal-chief-melee',weight:5}]},
  'tribe-breach':{family:'tribe',commonality:5,options:[{kind:'tribal-breacher',weight:5},{kind:'tribal-penitent',weight:5},{kind:'tribal-warrior',weight:5},{kind:'tribal-archer',weight:10},{kind:'tribal-hunter',weight:10},
    {kind:'tribal-heavy-archer',weight:10},{kind:'tribal-berserker',weight:5},{kind:'tribal-chief-ranged',weight:3},{kind:'tribal-chief-melee',weight:1.5}]},
  'outlander':{family:'outlander',commonality:100,options:[{kind:'villager',weight:5},{kind:'town-guard',weight:10},{kind:'grenadier-destructive',weight:1.5},{kind:'mercenary-slasher',weight:7},
    {kind:'mercenary-gunner',weight:10},{kind:'mercenary-elite',weight:10},{kind:'town-councilman',weight:10}]},
});
export const isRaidMaker331=(v:unknown):v is RaidMaker331=>typeof v==='string'&&Object.hasOwn(RAID_MAKERS_331,v);

/** Core maxPawnCostPerTotalPointsCurve, floored at 1.2 times the faction's
 * minimum combat points (PawnGroupMakerUtility.MaxPawnCost). */
const MAX_PAWN_COST_331:Readonly<Record<Exclude<RaidFamily331,'pirate'>,readonly (readonly [number,number])[]>>=Object.freeze({
  tribe:[[0,35],[70,50],[800,100],[1300,150],[100000,10000]],
  outlander:[[0,35],[70,50],[700,100],[1300,150],[100000,10000]],
});
export function raidMaxPawnCost331(family:Exclude<RaidFamily331,'pirate'>,points:number):number {
  const curve=MAX_PAWN_COST_331[family];let value=curve.at(-1)![1];
  for(let i=1;i<curve.length;i++){
    const [x,y]=curve[i]!;
    if(points<=x){const [priorX,priorY]=curve[i-1]!;value=priorY+(y-priorY)*(points-priorX)/(x-priorX);break;}
  }
  return Math.max(RAID_FAMILY_MIN_POINTS_331[family]*1.2,value);
}
/** Cheapest option the spending loop could still take; the loop stops below it. */
export function cheapestRaidOption331(maker:RaidMaker331,leaderChosen:boolean,maxCost:number):number {
  return Math.min(...RAID_MAKERS_331[maker].options.map(o=>RAID_KINDS_331[o.kind]).filter(k=>k.cost<=maxCost&&!(leaderChosen&&k.leader)).map(k=>k.cost));
}
/** PawnWeightFactorByMostExpensivePawnCostFractionCurve (clamped SimpleCurve). */
export function costFractionWeight(fraction:number):number {
  const points:readonly (readonly [number,number])[]=[[.2,.01],[.3,.3],[.5,1]],f=Math.fround;
  if(fraction<=points[0]![0])return points[0]![1];
  for(let i=1;i<points.length;i++){const [x,y]=points[i]!;if(fraction<=x){const [px,py]=points[i-1]!;return f(py+(y-py)*(fraction-px)/(x-px));}}
  return points.at(-1)![1];
}
/** The kinds a breach raid needs (PawnKindDef.isGoodBreacher) of a human maker. */
export const isGoodBreacherKind622=(kind:unknown):boolean=>kind==='tribal-breacher'||kind==='grenadier-destructive';
/** Core ChoosePawnGenOptionsByPoints for a tribal or outlander maker: the
 * options within the points left, the maximum pawn cost and one faction
 * leader at most, weighted by the cost fraction of the most expensive option
 * seen so far (schema 622: the curve applies to these factions too; the kinds
 * they had before stayed at 0.91 or more). A breach raid takes its first
 * `need` members among the good breachers. */
export function spendRaidPoints331(maker:RaidMaker331,budget:number,maxCost:number,draw:()=>number,need=0):RaidKind331[] {
  const roster:RaidKind331[]=[];let remaining=budget,leader=false,highest=-1;
  for(;;){
    const eligible=RAID_MAKERS_331[maker].options.filter(o=>{const k=RAID_KINDS_331[o.kind];return k.cost<=remaining&&k.cost<=maxCost&&!(leader&&k.leader)&&(roster.length>=need||isGoodBreacherKind622(o.kind));});
    for(const o of eligible)highest=Math.max(highest,RAID_KINDS_331[o.kind].cost);
    if(!eligible.length)break;
    const weight=(o:{kind:RaidKind331;weight:number})=>o.weight*costFractionWeight(RAID_KINDS_331[o.kind].cost/highest);
    const total=eligible.reduce((sum,o)=>sum+weight(o),0);let pick=draw()*total,selected=eligible.at(-1)!;
    for(const o of eligible){pick-=weight(o);if(pick<0){selected=o;break;}}
    roster.push(selected.kind);remaining-=RAID_KINDS_331[selected.kind].cost;if(RAID_KINDS_331[selected.kind].leader)leader=true;
  }
  return roster;
}
/** Core GeneratePawns for one faction: draw a combat group maker able to
 * generate something, then spend the points (ChoosePawnGenOptionsByPoints:
 * cost within the points left and the maximum pawn cost, one faction
 * leader kind at most, each option weighted by its cost fraction). */
export function chooseRaidComposition331(budget:number,family:Exclude<RaidFamily331,'pirate'>,random:{rng:number},draw:()=>number=()=>raidRandom(random)):RaidComposition {
  if(!Number.isFinite(budget)||budget<RAID_FAMILY_MIN_POINTS_331[family]||budget>10000)throw new RangeError('Invalid raid budget.');
  const makers=(Object.keys(RAID_MAKERS_331) as RaidMaker331[]).filter(m=>RAID_MAKERS_331[m].family===family&&RAID_MAKERS_331[m].options.some(o=>RAID_KINDS_331[o.kind].cost<=budget));
  let maker=makers.at(-1)!;
  if(makers.length>1){
    const total=makers.reduce((sum,m)=>sum+RAID_MAKERS_331[m].commonality,0);let pick=draw()*total;
    for(const m of makers){pick-=RAID_MAKERS_331[m].commonality;if(pick<0){maker=m;break;}}
  }
  return {budget,roster:spendRaidPoints331(maker,budget,raidMaxPawnCost331(family,budget),draw),group331:maker};
}

export interface RaidFactionChoice331 {factionId:number;family:RaidFamily331|'mechanoid';weight:number}
/** Core TryGetRandomFactionForCombatPawnGroupWeighted with RaidEnemy's
 * FactionCanBeGroupSource: every non-player faction hostile to the player,
 * not defeated nor temporary, able to field a combat group with these points,
 * weighs its RaidCommonalityFromPoints (1 for people, the mechanoid curve
 * otherwise), times 0.4 for the faction of the previous raid. Mechanoids
 * also need the colony's prospective mechanical policy and 45 days, except
 * in Core's desperate second pass. */
export function raidFactionCandidates331(w:World,points:number,desperate:boolean):RaidFactionChoice331[] {
  const registry=w.worldFactions,s=w.raids;if(!registry||!s||!Number.isFinite(points))return [];
  const player=registry.playerFactionId,choices:RaidFactionChoice331[]=[];
  for(const f of registry.factions){
    const family=RAID_FAMILY_BY_DEF_331[f.def];
    if(!family||f.id===player||f.lifecycle259?.defeated||f.lifecycle259?.temporary)continue;
    const relation=registry.relations.find(r=>r.aId===Math.min(f.id,player)&&r.bId===Math.max(f.id,player));
    if(relation?.kind!=='hostile')continue;
    let weight:number;
    if(family==='mechanoid'){
      if(!s.mechanoid||!desperate&&w.tick<45*TICKS_PER_DAY)continue;
      weight=mechFactionCommonality(points);
    }else{if(points<RAID_FAMILY_MIN_POINTS_331[family])continue;weight=1;}
    if(f.id===s.lastFaction331)weight*=.4;
    if(weight>0)choices.push({factionId:f.id,family,weight});
  }
  return choices;
}
export function drawRaidFaction331(w:World,points:number,draw:()=>number):RaidFactionChoice331|null {
  let choices=raidFactionCandidates331(w,points,false);
  if(!choices.length)choices=raidFactionCandidates331(w,points,true);
  if(!choices.length)return null;
  let pick=draw()*choices.reduce((sum,c)=>sum+c.weight,0);
  for(const c of choices){pick-=c.weight;if(pick<0)return c;}
  return choices.at(-1)!;
}
/** The Elsewhere family of a world faction instance, if it can raid. */
export function raidFamilyOfFaction331(w:Pick<World,'worldFactions'>,factionId:number):RaidFamily331|'mechanoid'|undefined {
  const def=w.worldFactions?.factions.find(f=>f.id===factionId)?.def;return def?RAID_FAMILY_BY_DEF_331[def]:undefined;
}
