import {outsiderArtInscription570,weaponBecomesArt561} from './weapon-art-kind-561.ts';
import {apparelBirthDurability525} from './apparel-durability-525.ts';
import {APPAREL,type ApparelItem} from './apparel-definitions.ts';
import {newApparelState} from './apparel-rules.ts';
import {isUtilityApparel416} from './utility-apparel-content-416.ts';
import {isOrbitalArmorItem626} from './orbital-armor-items-626.ts';
import {markPileContentWrite379} from './ordinary-pile-source-379.ts';
import {drawPulserStock405} from './psychic-pulser-content-405.ts';
import {tradeCatalogueEntry} from './trade-catalogue.ts';
import {curve320} from './population-intent-320.ts';
import {isIedSchema357,mortarShellStock357,SHELL_ITEMS_357} from './ied-traps-357.ts';
import {MORTAR_BARREL_404} from './mortar-shells-404.ts';
import {integer,random,select,traderQuality,VISITOR_RANGED_POOL,type StockCandidate} from './trade-stock.ts';
import {rangedItem332} from './trader-caravans-332.ts';
import {drawOrbitalMelee631,isOrbitalMelee631,SCHEMA_ORBITAL_MELEE_631} from './orbital-melee-631.ts';
import {ITEM_DEFINITIONS,type ItemId} from './items.ts';
import {armorPoolItem636} from './commercial-arms-636.ts';
import type {WeaponQuality} from './equipment-rules.ts';
import type {OrbitalKind,OrbitalShip} from './orbital-state.ts';
import type {MaterialPile,World} from './types.ts';

/** Schema 626: the two orbital traders that were missing, Core
 * `Orbital_CombatSupplier` ("combat supplier") and `Orbital_PirateMerchant`
 * ("slave ship"), read from TraderKinds_Orbital_Misc.xml and the decompiled
 * `IncidentWorker_OrbitalTraderArrival` (facts only, nothing copied).
 *
 * The arrival picks one of the four orbital trader kinds by
 * `TraderKindDef.CalculatedCommonality`: commonality 1, times the
 * `commonalityMultFromPopulationIntent` curve (0.2 to 0, 1 to 1, 2 to 3) for the
 * "Slaver" kind (the slave ship). Both draws are one `orbitalRandom` value, so
 * the ship stream keeps its place.
 *
 * Combat supplier stock: silver 2000~4000, industrial components 5~10,
 * industrial medicine 30~50, reinforced barrels 5~10, WeaponRanged by market
 * value 10~14, MortarShell tag 1~2 defs of 20~40, Armor by market value 8~10;
 * the Drugs category has no count, so it only buys. Slave ship stock: silver
 * 2000~4000, components 5~10, beer by price -300~300, medicine 5~15,
 * neutroamine 100~400, chemfuel 50~200, chocolate 50~200, three to six drugs
 * for 2000~3000 silver, ranged -1~2, armor -2~2, TechHediff -4~5 defs, Artifact
 * -5~1 defs (a negative range draws nothing, as RandomInRange does). Both
 * buy what they sell plus BuyExpensiveSimple items. At schema 631 the combat
 * supplier also sells 5 or 6 melee defs of 2 or 3 items (orbital-melee-631.ts).
 *
 * Not represented, so left out with their Core weight kept: the slaves (2~4) and
 * animals of the slave ship, which a capsule cannot carry. Core has no techprint
 * (no research project of the base game has a `techprintCount`), so the combat
 * supplier's StockGenerator_Techprints yields nothing there either. From schema
 * 636 plate armour and simple helmets take their stuff (commercial-arms-636.ts). */
export const SCHEMA_ORBITAL_ARMS_626=626;
/** Schema 631: the combat supplier handles the WeaponsMelee category (what it sells it also buys). */
export const orbitalMeleeHandles631=(kind:OrbitalKind,item:ItemId,version:number):boolean=>version>=SCHEMA_ORBITAL_MELEE_631&&kind==='combat'&&isOrbitalMelee631(item);
export const isOrbitalArmsSchema626=(version:number):boolean=>version>=SCHEMA_ORBITAL_ARMS_626;
export const isOrbitalArmsKind626=(kind:OrbitalKind):boolean=>kind==='combat'||kind==='pirate';
/** Every kind a schema allows, in Core file order. */
export const orbitalKinds626=(version:number):readonly OrbitalKind[]=>version>=SCHEMA_ORBITAL_ARMS_626?['bulk','combat','exotic','pirate']:['bulk','exotic'];
const SLAVER_CURVE=[[.2,0],[1,1],[2,3]] as const;
export const orbitalKindName626=(kind:OrbitalKind):string=>kind==='bulk'?'Marchand orbital de gros':kind==='exotic'?'Marchand orbital exotique':kind==='combat'?'Fournisseur militaire orbital':'Vaisseau d’esclavagistes';
export const orbitalKindShort626=(kind:OrbitalKind):string=>kind==='bulk'?'Gros':kind==='exotic'?'Exotique':kind==='combat'?'Militaire':'Esclavagiste';
/** `TryRandomElementByWeight(CalculatedCommonality)`: one draw in [0,1). */
export function drawOrbitalKind626(populationIntent:number,draw:()=>number):OrbitalKind {
  const weights:readonly (readonly [OrbitalKind,number])[]=[['bulk',1],['combat',1],['exotic',1],['pirate',curve320(populationIntent,SLAVER_CURVE)]];
  let ticket=draw()*weights.reduce((n,[,x])=>n+x,0);
  for(const [kind,weight] of weights){if(weight<=0)continue;ticket-=weight;if(ticket<0)return kind;}
  return weights.filter(([,x])=>x>0).at(-1)![0];
}

/** Core Armor trade tag: the thirteen Core 1.6 defs (no DLC) with their base
 * market value, in Defs order. An item-less entry keeps its weight and yields
 * nothing. Plate armour and the simple helmet need a stuff draw. */
export const ARMOR_POOL_626:readonly (StockCandidate&{item?:ItemId})[]=Object.freeze([
  {value:459.8},{value:223.4,item:'flak-vest'},{value:223.4,item:'flak-pants'},{value:290.4,item:'flak-jacket'},
  {value:2036,item:'marine-armor'},{value:1542,item:'recon-armor'},{value:37.56,item:'wood-war-mask'},{value:87.52},
  {value:258.8,item:'flak-helmet'},{value:635.6,item:'marine-helmet'},{value:526.7,item:'recon-helmet'},
  {value:174.96,item:'smokepop-belt'},{value:389.4,item:'shield-belt'},
]);
/** Built on first use: this module is part of an import cycle with the trade stock. */
let rangedItems:ReadonlySet<ItemId>|undefined;
const ARMS_RANGED=():ReadonlySet<ItemId>=>{
  if(rangedItems)return rangedItems;
  const set=new Set<ItemId>();for(let i=0;i<VISITOR_RANGED_POOL.length;i++){const item=rangedItem332(i,Number.MAX_SAFE_INTEGER);if(item)set.add(item);}
  return rangedItems=set;
};
const SHELLS_626:readonly ItemId[]=Object.freeze([...SHELL_ITEMS_357,'shell-emp','shell-smoke','shell-firefoam']);
const SHELL_SET_626:ReadonlySet<ItemId>=new Set<ItemId>([...SHELLS_626,'shell-antigrain']);
/** Armor tag handled by a combat supplier or a slave ship (smithed plate
 * armour and simple helmets carry it as well). */
export const isOrbitalArmor626=(item:ItemId):boolean=>isOrbitalArmorItem626(item);
export const isOrbitalRanged626=(item:ItemId):boolean=>ARMS_RANGED().has(item);
/** What each of the two kinds sells and buys of the arms and armor, from the
 * stock generators' HandlesThingDef. The slave ship has no mortar shell,
 * barrel or other combat stock. */
export function orbitalArmsHandles626(kind:OrbitalKind,item:ItemId):boolean {
  if(!isOrbitalArmsKind626(kind))return false;
  if(isOrbitalRanged626(item)||isOrbitalArmor626(item))return true;
  return kind==='combat'&&(SHELL_SET_626.has(item)||item===MORTAR_BARREL_404);
}
const ownerOf=(ship:OrbitalShip)=>({type:'orbital-ship' as const,shipId:ship.id});
/** The Core "combat supplier" and "slave ship" additions to the stock. The
 * silver, components, medicine, neutroamine, chemfuel and chocolate rows come
 * from the shared ORBITAL_STOCK table before this runs. */
export function orbitalArmsStock626(w:World,ship:OrbitalShip,state:{rng:number}):MaterialPile[] {
  const result:MaterialPile[]=[],owner=ownerOf(ship),version=w.schemaVersion;
  const push=(item:ItemId,quantity:number)=>{
    const definition=ITEM_DEFINITIONS[item];
    for(let rest=quantity;rest>0;){const n=Math.min(rest,definition.stackLimit);result.push({id:w.nextId++,item,kind:definition.kind,quantity:n,owner:{...owner}});rest-=n;}
  };
  const weapon=(item:ItemId,quality:WeaponQuality)=>{
    const pile:MaterialPile={id:w.nextId++,item,kind:'weapon',quantity:1,owner:{...owner}},condition={quality,hitPoints:tradeCatalogueEntry(item,version)!.maxHitPoints};
    markPileContentWrite379(pile).weapon=version>=570&&weaponBecomesArt561(version,item,quality)?{...condition,art561:{inscription391:outsiderArtInscription570(w.seed,pile.id)}}:condition;
    result.push(pile);
  };
  const armor=(item:ItemId,quality:WeaponQuality)=>{
    const pile:MaterialPile={id:w.nextId++,item,kind:'apparel',quantity:1,owner:{...owner}};
    markPileContentWrite379(pile).apparel=isUtilityApparel416(item)||item==='shield-belt'?{...newApparelState(item as ApparelItem,undefined,version),quality}
      :{quality,...apparelBirthDurability525(item as ApparelItem,version),material:APPAREL[item as ApparelItem].material,corpseWear284:false};
    result.push(pile);
  };
  const guns=(min:number,max:number)=>{
    for(let i=integer(state,min,max);i>0;i--){
      const candidate=select(state,VISITOR_RANGED_POOL),item=rangedItem332(VISITOR_RANGED_POOL.indexOf(candidate),version),quality=traderQuality(state);
      if(item&&tradeCatalogueEntry(item,version))weapon(item,quality);
    }
  };
  const armors=(min:number,max:number)=>{
    for(let i=integer(state,min,max);i>0;i--){
      const candidate=select(state,ARMOR_POOL_626),quality=traderQuality(state);
      // Schema 636: plate armour (Metallic, Woody) and the simple helmet (Metallic) take a stuff by commonality,
      // drawn on a fork of the ship's stream so that every later draw keeps its value.
      const item=candidate.item??(version>=636?armorPoolItem636(candidate,()=>{const fork={rng:((state.rng^0x9a7e0636)>>>0)||1};return random(fork);}):undefined);
      if(item&&tradeCatalogueEntry(item,version))armor(item,quality);
    }
  };
  if(ship.kind==='combat'){
    push(MORTAR_BARREL_404,integer(state,5,10));
    guns(10,14);
    if(isIedSchema357(version))for(const s of mortarShellStock357({integer:(a,b)=>integer(state,a,b),random:()=>random(state)},[1,2],[20,40],SHELLS_626))push(s.item,s.quantity);
    armors(8,10);
    // Schema 631: StockGenerator_Category WeaponsMelee, last in the stream so no earlier value moves.
    if(version>=SCHEMA_ORBITAL_MELEE_631)drawOrbitalMelee631((a,b)=>integer(state,a,b),()=>random(state),(item,hasQuality)=>{
      const quality=hasQuality?traderQuality(state):'normal';
      if(tradeCatalogueEntry(item as ItemId,version))weapon(item as ItemId,quality);
    });
  }else{
    guns(-1,2);
    armors(-2,2);
  }
  return result;
}
/** Slave ship Artifact tag, -5~1 defs of one unit (a negative range is none). */
export function orbitalArtifactStock626(state:{rng:number},version:number):ItemId[] {
  return drawPulserStock405(()=>random(state),-5,1,version);
}
/** Beer StockGenerator_SingleDef totalPriceRange -300~300 over the base price of 12. */
export function orbitalBeerCount626(draw:number):number {
  const value=Math.fround(Math.fround(-300+Math.fround(600*Math.fround(draw)))/12),lo=Math.floor(value),fraction=value-lo;
  return Math.max(0,fraction>.5||fraction===.5&&lo%2!==0?lo+1:lo);
}
