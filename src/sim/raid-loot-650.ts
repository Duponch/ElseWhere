/** Schema 650: the loot raiders carry (Core 1.6.4871). Once an enemy raid has
 * arrived, IncidentWorker_RaidEnemy.GenerateRaidLoot turns its points into a
 * market value (raidLootValueFromPointsCurve of the faction, difficulty and
 * strategy factors), its faction's raidLootMaker (ThingSetMaker_MarketValue)
 * makes goods of that value, and RaidLootDistributor shares them between the
 * raiders' inventories. The goods then follow their carrier: dropped when it
 * dies or falls, taken when it is stripped, gone when it leaves.
 *
 * Elsewhere draws all of it from a stream of its own (world seed and raid
 * number), so that no existing draw of a raid moves. */
import {difficultyValues347} from './game-profile.ts';
import {freshRot} from './food-preservation.ts';
import {ITEM_DEFINITIONS,type ItemId} from './items.ts';
import {mechanoidDefinition,type MechanoidKind} from './mechanoid-definition.ts';
import {registeredCampaign} from './world-map-context.ts';
import {VerseRand,hashCombineInt,roundToInt} from './verse-rand.ts';
import type {RaidFamily331} from './raid-factions-331.ts';
import type {MaterialPile,World} from './types.ts';

export const RAID_LOOT_SCHEMA_650=650;
export const raidLoot650=(version:unknown):boolean=>Number(version)>=RAID_LOOT_SCHEMA_650;
const F=Math.fround;

export type RaidLootFamily650=RaidFamily331|'mechanoid';
export interface LootLine650 {item:ItemId;quantity:number}

/** Core MarketValue, Mass, stackLimit and minRewardCount of the goods. */
interface LootGood650 {readonly item:ItemId;readonly value:number;readonly mass:number;readonly stack:number;readonly minReward:number}
const good=(item:ItemId,value:number,mass:number,stack:number,minReward=1):LootGood650=>Object.freeze({item,value,mass,stack,minReward});
export const RAID_LOOT_GOODS_650=Object.freeze({
  silver:good('silver',1,.008,500),medicine:good('medicine',18,.5,25),component:good('component',32,.6,50),
  'survival-meal':good('survival-meal',24,.3,10),neutroamine:good('neutroamine',6,.02,150),jade:good('jade',5,.5,75),
  'herbal-medicine':good('herbal-medicine',10,.35,25),pemmican:good('pemmican',1.4,.018,75),
  flake:good('flake',14,.05,150,10),yayo:good('yayo',21,.05,150,10),'go-juice':good('go-juice',53,.1,150),
  'wake-up':good('wake-up',35,.005,150),'smokeleaf-joint':good('smokeleaf-joint',11,.05,150),
  luciferium:good('luciferium',70,.01,150,10),plasteel:good('plasteel',9,.25,75),
});
export type RaidLootItem650=keyof typeof RAID_LOOT_GOODS_650;
/** FactionDef.raidLootMaker: the filter of each faction family's
 * ThingSetMaker_MarketValue (Outlander, Tribe, Pirate and MechanoidRaidLootMaker), in its order. */
export const RAID_LOOT_MAKERS_650:Readonly<Record<RaidLootFamily650,readonly RaidLootItem650[]>>=Object.freeze({
  outlander:['silver','medicine','component','survival-meal','neutroamine'],
  tribe:['silver','jade','herbal-medicine','pemmican'],
  pirate:['silver','medicine','survival-meal','flake','yayo','go-juice','wake-up','smokeleaf-joint','luciferium'],
  mechanoid:['plasteel','component'],
});
/** raidLootValueFromPointsCurve of FactionBase and of the Mechanoid faction. */
const HUMAN_CURVE_650:readonly (readonly [number,number])[]=[[35,15],[100,120],[1000,500],[2000,800],[4000,1000]];
const MECH_CURVE_650:readonly (readonly [number,number])[]=[[35,8],[100,60],[1000,250],[2000,400],[4000,500]];
export const raidLootCurve650=(family:RaidLootFamily650)=>family==='mechanoid'?MECH_CURVE_650:HUMAN_CURVE_650;
/** SimpleCurve.Evaluate, constant beyond its ends. */
function evaluate(points:readonly (readonly [number,number])[],x:number):number {
  if(x<=points[0]![0])return points[0]![1];
  if(x>=points.at(-1)![0])return points.at(-1)![1];
  let i=1;while(points[i]![0]<x)i++;
  const [x0,y0]=points[i-1]!,[x1,y1]=points[i]!;
  return F(y0+(y1-y0)*F((x-x0)/(x1-x0)));
}
/** Difficulty.EffectiveRaidLootPointsFactor: 1 / clamp(threatScale, 0.3, 10)
 * × raidLootPointsFactor. A campaign without a creation profile reads Medium's scale. */
export function raidLootDifficulty650(root:Parameters<typeof difficultyValues347>[0]):number {
  const v=difficultyValues347(root),threat=v?.threatScale??.6;
  return F(F(1/Math.min(Math.max(F(threat),F(.3)),10))*F(v?.raidLootPointsFactor??1));
}
/** RaidStrategyDef.raidLootValueFactor: 0 for a siege, 1 for every other strategy. */
export const SIEGE_LOOT_FACTOR_650=0;
/** The market value of a raid's loot, from the points of the incident (before
 * the strategy and the arrival mode reduce them). */
export function raidLootValue650(family:RaidLootFamily650,points:number,difficulty:number,strategyFactor=1):number {
  return F(evaluate(raidLootCurve650(family),F(F(points)*difficulty))*strategyFactor);
}

/* ---- ThingSetMaker_MarketValue ---- */

/** ThingSetMakerByTotalStatUtility.GenerateDefsWithPossibleTotalValue for a
 * set without a count limit nor a mass limit: goods are drawn until their full
 * stacks could reach 90 % of the value; a good whose full stack is worth less
 * than a fifth of an average share is left out. */
function chooseGoods(goods:readonly LootGood650[],total:number,rand:VerseRand):LootGood650[] {
  const chosen:LootGood650[]=[],max=(g:LootGood650)=>F(F(g.value)*g.stack),min=(g:LootGood650)=>F(F(g.value)*g.minReward);
  // CalculateAllowedThingStuffPairs: each good five times.
  let allowed=goods.flatMap(g=>[g,g,g,g,g]);if(!allowed.length)return chosen;
  const sorted=allowed.map(max).sort((a,b)=>a-b),median=sorted[Math.min(Math.floor(sorted.length*.5),sorted.length-1)]!;
  const trash=F(total/Math.max(1,Math.ceil(F(total/median)))*F(.2));
  allowed=allowed.filter(g=>max(g)>=trash);if(!allowed.length)return chosen;
  let minSoFar=0,maxSoFar=0;
  for(let guard=0;guard<10000;guard++){
    const candidates=allowed.filter(g=>!(minSoFar+Math.max(min(g),trash)>total));
    let largestMin=-Infinity;for(const g of candidates)largestMin=Math.max(largestMin,min(g),trash);
    const weights=candidates.map(g=>{
      if(!(total>maxSoFar))return 1;
      const share=F(Math.min(1,Math.max(0,max(g)/F(largestMin*F(.85)))));return F(share*share);
    });
    // GenCollection.TryRandomElementByWeight on a list.
    let sum=0;for(const x of weights)sum=F(sum+x);
    if(!candidates.length||!(sum>0))break;
    let pick=candidates[0]!;
    if(candidates.length>1){
      let left=F(sum*rand.value);
      for(let i=0;i<candidates.length;i++){const x=weights[i]!;if(!(x>0))continue;pick=candidates[i]!;left=F(left-x);if(left<=0)break;}
    }
    chosen.push(pick);minSoFar=F(minSoFar+Math.max(min(pick),trash));maxSoFar=F(maxSoFar+max(pick));
    if(maxSoFar>=F(total*F(.9)))break;
  }
  return chosen;
}
/** ThingSetMakerByTotalStatUtility.IncreaseStackCountsToTotalValue without a
 * mass limit: each stack starts at one, a tenth of the missing value is shared
 * evenly, the minimal reward counts are met, the rest is shared evenly and what
 * remains fills the stacks in order, the most valuable per kilogram first. */
function fillStacks(goods:readonly LootGood650[],total:number):LootLine650[] {
  const things=goods.map(g=>({g,count:1})),value=(g:LootGood650)=>F(g.value);
  let current=0;for(const t of things)current=F(current+value(t.g)*t.count);
  const lines=():LootLine650[]=>things.map((t):LootLine650=>({item:t.g.item,quantity:t.count}));
  if(current>=total)return lines();
  things.sort((a,b)=>F(value(b.g)/F(b.g.mass))-F(value(a.g)/F(a.g.mass)));
  const add=(t:{g:LootGood650;count:number},n:number)=>{if(n>0){t.count+=n;current=F(current+value(t.g)*n);}};
  const evenly=(target:number)=>{const share=F((target-current)/things.length);for(const t of things)add(t,Math.min(Math.floor(F(share/value(t.g))),t.g.stack-t.count));};
  const missing=(t:{g:LootGood650})=>Math.floor(F(F(total-current)/value(t.g)));
  evenly(F(current+F(total-current)*F(.1)));
  if(current>=total)return lines();
  for(const t of things)if(t.count<t.g.minReward)add(t,Math.min(missing(t),t.g.stack-t.count,t.g.minReward-t.count));
  if(current>=total)return lines();
  evenly(total);
  if(!(current>=total))for(const t of things)add(t,Math.min(missing(t),t.g.stack-t.count));
  return lines();
}
/** The goods of one raid, as separate stacks. */
export function makeRaidLoot650(family:RaidLootFamily650,value:number,rand:VerseRand):LootLine650[] {
  if(!(value>0))return [];
  return fillStacks(chooseGoods(RAID_LOOT_MAKERS_650[family].map(i=>RAID_LOOT_GOODS_650[i]),F(value),rand),F(value));
}

/* ---- RaidLootDistributor ---- */

/** Kilograms a raider takes before the next one is served, per body size (at least 1). */
export const LOOT_MASS_PER_BODY_650=10;
export const LOOT_TRIES_650=5;
/** The share of each raider, in the raid's order. The strongest kind is served
 * first, then the last arrived of those not served yet, then anyone; the next
 * raider is served after each sort of goods. A stack that found no room after
 * five tries is forced on the sixth. */
export function distributeRaidLoot650(loot:readonly LootLine650[],raiders:readonly {combatPower:number;bodySize:number}[],rand:VerseRand):LootLine650[][] {
  const shares:LootLine650[][]=raiders.map(()=>[]);if(!raiders.length)return shares;
  const unused=raiders.map((_,i)=>i);
  let recipient=0,given=0;
  for(let i=1;i<raiders.length;i++)if(raiders[i]!.combatPower>raiders[recipient]!.combatPower)recipient=i;
  const next=()=>{given=0;recipient=unused.length?unused.pop()!:rand.range(0,raiders.length);};
  const give=(line:LootLine650,count:number,force:boolean):number=>{
    const mass=F(RAID_LOOT_GOODS_650[line.item as RaidLootItem650].mass),room=F(F(LOOT_MASS_PER_BODY_650*Math.max(1,F(raiders[recipient]!.bodySize)))-given);
    const n=force?count:roundToInt(F(Math.min(Math.max(F(room/mass),0),count)));
    if(n<=0)return 0;
    // ThingOwner.TryAdd fills the stacks of the same good first.
    const share=shares[recipient]!,stack=RAID_LOOT_GOODS_650[line.item as RaidLootItem650].stack;let left=n;
    for(const held of share)if(held.item===line.item&&left>0){const moved=Math.min(stack-held.quantity,left);held.quantity+=moved;left-=moved;}
    if(left>0)share.push({item:line.item,quantity:left});
    given=F(given+F(n*mass));return n;
  };
  for(const item of new Set(loot.map(l=>l.item))){
    for(const line of loot){
      if(line.item!==item)continue;
      let left=line.quantity;
      for(let tries=0;left>0&&tries<LOOT_TRIES_650;tries++){left-=give(line,left,false);if(left>0)next();}
      if(left>0){next();give(line,left,true);}
    }
    next();
  }
  return shares;
}

/* ---- The raids of Elsewhere ---- */

/** The private stream of one raid's loot. */
const LOOT_SALT_650=0x3c6ef35f;
export const raidLootStream650=(w:Pick<World,'seed'>,raidId:number):VerseRand=>new VerseRand(hashCombineInt(hashCombineInt(w.seed>>>0,raidId),LOOT_SALT_650));
/** The share of each member of a new enemy raid, undefined when it carries nothing. */
export function raidLootShares650(w:World,o:{raidId:number;family:RaidLootFamily650;points:number;siege?:boolean;raiders:readonly {combatPower:number;bodySize:number}[]}):LootLine650[][]|undefined {
  if(!raidLoot650(w.schemaVersion)||!o.raiders.length||!Number.isFinite(o.points)||o.points<=0)return undefined;
  const value=raidLootValue650(o.family,o.points,raidLootDifficulty650(registeredCampaign(w)),o.siege?SIEGE_LOOT_FACTOR_650:1);
  if(!(value>0))return undefined;
  const rand=raidLootStream650(w,o.raidId),loot=makeRaidLoot650(o.family,value,rand);
  return loot.length?distributeRaidLoot650(loot,o.raiders,rand):undefined;
}
/** A raider's share as real inventory piles: the stacks of the same good it
 * already carries are filled first (ThingOwner.TryAdd). Its gear and share stay
 * unseen until it falls, is stripped or leaves. */
export function giveLoot650(piles:MaterialPile[],pawnId:number,share:readonly LootLine650[],tick:number,nextId:number):number {
  for(const line of share){
    const def=ITEM_DEFINITIONS[line.item];let left=line.quantity;
    for(const pile of piles){
      if(!left)break;
      if(pile.item!==line.item||pile.owner.type!=='inventory'||pile.owner.pawnId!==pawnId||pile.rot&&(pile.rot.progress!==0||pile.rot.atTick!==tick))continue;
      const moved=Math.min(def.stackLimit-pile.quantity,left);if(moved>0){pile.quantity+=moved;left-=moved;}
    }
    while(left>0){
      const quantity=Math.min(def.stackLimit,left);left-=quantity;
      piles.push({id:nextId++,kind:def.kind,item:line.item,quantity,owner:{type:'inventory',pawnId},...freshRot(line.item,tick)});
    }
  }
  return nextId;
}

/* ---- Machines: no inventory in Elsewhere, the group keeps their share ---- */

/** One machine's inventory, kept by its raid until the machine is destroyed. */
export interface MechLoot650 {id:number;items:LootLine650[]}
export function bornMechLoot650(w:World,raidId:number,points:number|undefined,members:readonly {id:number;mechKind:MechanoidKind}[]):MechLoot650[]|undefined {
  if(points===undefined)return undefined;
  const shares=raidLootShares650(w,{raidId,family:'mechanoid',points,raiders:members.map(m=>{const d=mechanoidDefinition(m.mechKind);return {combatPower:d.combatPower,bodySize:d.bodySize};})});
  const rows=shares?.flatMap((items,i)=>items.length?[{id:members[i]!.id,items}]:[]);
  return rows?.length?rows:undefined;
}

/* ---- Strict save shapes ---- */

const object=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object'&&!Array.isArray(v);
const integer=(v:unknown,min:number,max=Number.MAX_SAFE_INTEGER):v is number=>Number.isSafeInteger(v)&&Number(v)>=min&&Number(v)<=max;
export function validLootLines650(value:unknown,family?:RaidLootFamily650):value is LootLine650[] {
  return Array.isArray(value)&&value.length>0&&value.length<=64&&value.every(l=>object(l)&&Object.keys(l).length===2&&typeof l.item==='string'
    &&(family?(RAID_LOOT_MAKERS_650[family] as readonly string[]).includes(l.item):Object.hasOwn(RAID_LOOT_GOODS_650,l.item))
    &&integer(l.quantity,1,RAID_LOOT_GOODS_650[l.item as RaidLootItem650].stack));
}
/** MechanoidRaidGroup.loot650: distinct members, in the raid's order. */
export function validMechLoot650(value:unknown,members:readonly number[]):value is MechLoot650[] {
  if(!Array.isArray(value)||!value.length||value.length>members.length)return false;
  let last=-1;
  for(const row of value){
    if(!object(row)||Object.keys(row).length!==2||!integer(row.id,1)||!validLootLines650(row.items,'mechanoid'))return false;
    const at=members.indexOf(row.id);if(at<=last)return false;last=at;
  }
  return true;
}
