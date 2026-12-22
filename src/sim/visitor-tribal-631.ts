import {ITEM_DEFINITIONS,type ItemId} from './items.ts';
import {freshRot} from './food-preservation.ts';
import {tradeCatalogueEntry} from './trade-catalogue.ts';
import {markPileContentWrite379} from './ordinary-pile-source-379.ts';
import {weaponBecomesArt561,outsiderArtInscription570} from './weapon-art-kind-561.ts';
import {caravanSources332,CARAVAN_FAMILY_BY_DEF_332,type CaravanSource332} from './trader-caravans-332.ts';
import {integer,random,select,traderQuality,VISITOR_RANGED_POOL,VISITOR_SHORT_BOW_INDEX316,VISITOR_RANGED_ITEMS326,type VisitorStockPlan} from './trade-stock.ts';
import type {MaterialPile,Pawn,World} from './types.ts';
import {COMMERCIAL_ARMS_SCHEMA_636,drawTribalVisitorArms636,postUnitState636} from './commercial-arms-636.ts';

/** Schema 631: Core's `IncidentWorker_NeutralGroup` picks the faction of a visiting
 * group uniformly among the non-hostile factions that can send a Peaceful group
 * (outlanders, tribes), so a tribe sends visitors and travellers as well. */
export const VISITOR_TRIBAL_SCHEMA_631=631;
/** The visit's own derived stream: it never touches the visitor calendar's
 * generator, so a visit from an outlander faction keeps its draws as they were. */
const visitSeed631=(seed:number,tick:number,serial:number):number=>{
  // A xorshift state differing only in its low bits gives near-identical first draws: mix the bits first (murmur3 finalizer).
  let h=(seed^Math.imul(tick,0x3a1f9d27)^Math.imul(serial+1,0x6f4a7b13)^0x7b1a0631)>>>0;
  h^=h>>>16;h=Math.imul(h,0x85ebca6b)>>>0;h^=h>>>13;h=Math.imul(h,0xc2b2ae35)>>>0;h^=h>>>16;
  return h>>>0||1;
};
/** The faction that sends this visit, uniform among the friendly sources
 * (TryRandomElement), or null when none can. */
function drawVisitSource631(w:Pick<World,'worldFactions'|'seed'|'tick'>,serial:number):CaravanSource332|null {
  const sources=caravanSources332(w,1);if(!sources.length)return null;
  const state={rng:visitSeed631(w.seed,w.tick,serial)};
  return sources[Math.min(sources.length-1,Math.floor(random(state)*sources.length))]!;
}
/** The friendly tribe that sends this visit, or undefined when the draw falls on an
 * outlander faction (which keeps the ordinary visitor path) or no source exists. */
export function tribeVisitSource631(w:Pick<World,'worldFactions'|'seed'|'tick'>,serial:number):{factionId:number}|undefined {
  const source=drawVisitSource631(w,serial);
  return source?.family==='tribe'&&source.factionId!==null?{factionId:source.factionId}:undefined;
}
/** Whether this visiting trader belongs to a tribal faction (its faction def is a tribe). */
export function isTribalVisitor631(w:Pick<World,'worldFactions'|'schemaVersion'>,p:Pick<Pawn,'worldAffiliation259'>):boolean {
  if(w.schemaVersion<VISITOR_TRIBAL_SCHEMA_631)return false;
  const id=p.worldAffiliation259?.factionId;if(id===undefined)return false;
  const def=w.worldFactions?.factions.find(f=>f.id===id)?.def;
  return def!==undefined&&CARAVAN_FAMILY_BY_DEF_332[def]==='tribe';
}
const NEOLITHIC_DRUGS=['beer','smokeleaf-joint','psychite-tea'] as const;
/** WeaponRanged at Neolithic, the pool's entries 19 to 22: short bow, pila (value 109.2), recurve bow, great bow. */
const NEOLITHIC_RANGED=[19,20,21,22] as const;
/** Visitor_Neolithic_Standard, drawn on its own state like generateVisitorStock:
 * silver 50~250, pemmican 40~80, herbal medicine 1~4, Neolithic drugs
 * (-1~1 defs for 200~400 silver), one ranged weapon 0~1, then from schema 636
 * one melee weapon 0~1 and one garment 0~1 (commercial-arms-636.ts). */
export function generateTribalVisitorStock631(seed:number,pawnId:number,nextId:number,tick:number,version:number):VisitorStockPlan {
  if(!Number.isInteger(seed)||seed<0||seed>0xffffffff||!Number.isSafeInteger(pawnId)||pawnId<=0||!Number.isSafeInteger(nextId)||nextId<=0||!Number.isSafeInteger(tick)||tick<0)throw new RangeError('Invalid tribal visitor stock planning input.');
  const state={rng:seed||1},piles:MaterialPile[]=[];
  const add=(item:ItemId,quantity:number,quality?:ReturnType<typeof traderQuality>):void=>{
    if(quantity<=0)return;
    // 40~80 pemmican or 200~400 silver of beer may pass one stack's limit.
    const limit=ITEM_DEFINITIONS[item].stackLimit;
    if(quantity>limit){add(item,limit,quality);add(item,quantity-limit,quality);return;}
    if(!Number.isSafeInteger(nextId+1))throw new RangeError('Tribal visitor stock identity overflow.');
    const kind=ITEM_DEFINITIONS[item].kind,pile:MaterialPile={id:nextId++,kind,item,quantity,owner:{type:'inventory',pawnId},...freshRot(item,tick)};
    if(quality){
      const condition={quality,hitPoints:tradeCatalogueEntry(item)!.maxHitPoints};
      markPileContentWrite379(pile).weapon=version>=570&&weaponBecomesArt561(version,item,quality)?{...condition,art561:{inscription391:outsiderArtInscription570(seed,pile.id)}}:condition;
    }
    piles.push(pile);
  };
  add('silver',integer(state,50,250));
  add('pemmican',integer(state,40,80));
  add('herbal-medicine',integer(state,1,4));
  // MultiDef Cloth/Chocolate carries no count in this definition: it buys them, stocks none.
  const defs=integer(state,-1,1);
  if(defs>0){
    const item=NEOLITHIC_DRUGS[Math.min(NEOLITHIC_DRUGS.length-1,Math.floor(random(state)*NEOLITHIC_DRUGS.length))]!;
    const budget=200+200*random(state),units=budget/tradeCatalogueEntry(item,version)!.baseMarketValue,lo=Math.floor(units);
    add(item,units-lo>.5||units-lo===.5&&lo%2!==0?lo+1:lo);
  }
  if(integer(state,0,1)){
    // StockGenerator_MarketValue: one weighted draw by Core's market value curve (lot 639; it was uniform before).
    const index=VISITOR_RANGED_POOL.indexOf(select(state,NEOLITHIC_RANGED.map(i=>VISITOR_RANGED_POOL[i]!))),quality=traderQuality(state);
    const item:ItemId|undefined=index===VISITOR_SHORT_BOW_INDEX316?'short-bow':index===20?'pila':VISITOR_RANGED_ITEMS326[index];
    if(item)add(item,1,quality);
  }
  // Schema 636: WeaponsMelee (one Neolithic def, 0~1 item) and Clothing 0~1, after the bow, on the same stream.
  if(version>=COMMERCIAL_ARMS_SCHEMA_636)for(const unit of drawTribalVisitorArms636(state,version)){
    if(!Number.isSafeInteger(nextId+1))throw new RangeError('Tribal visitor stock identity overflow.');
    const id=nextId++;
    piles.push({id,kind:ITEM_DEFINITIONS[unit.item].kind,item:unit.item,quantity:1,owner:{type:'inventory',pawnId},...postUnitState636(unit.item,unit.quality,version,seed,id)});
  }
  return {piles,nextId,rng:state.rng};
}
