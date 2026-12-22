/** Schema 639: the people and animals a ship in orbit sells, delivered by
 * capsule, as Core 1.6 does without any expansion (read from the decompiled
 * `TradeShip`, `StockGenerator_Animals`, `StockGenerator_Slaves`,
 * `TradeUtility.SpawnDropPod`, `Pawn.PreTraded` and `TraderKinds_Orbital_Misc.xml`;
 * facts only).
 *
 * - `Orbital_BulkGoods` sells AnimalFarm and AnimalPet races (wildness at most
 *   0.70, 2~4 kinds, 10~20 animals, a farm mating pair); `Orbital_Exotic`
 *   AnimalUncommon, AnimalFighter and AnimalFarm (1~2 kinds, 2~3 animals, a farm
 *   pair); `Orbital_PirateMerchant` AnimalFighter (1~2 kinds, 1~3 animals) and,
 *   before them in the XML, `StockGenerator_Slaves` with 2~4 people (no
 *   population intent). `Orbital_CombatSupplier` sells neither. Every orbital
 *   block has `checkTemperature` false.
 * - A slave is born of the PawnKind Slave for a random visible humanlike faction
 *   that is neither the player's nor temporary, without the free warm layer
 *   (`forceAddFreeWarmLayerIfNeeded` is `!trader.orbital`).
 * - `GiveSoldThingToPlayer`: `PreTraded(PlayerBuys)` (the person gains
 *   FreedFromSlavery and joins the colony; the animal joins the colony), then
 *   `SpawnDropPod` at `DropCellFinder.TradeDropSpot`.
 *
 * Elsewhere keeps each person and animal as a small record on the ship (its
 * identity reserved at the ship's arrival) and makes the actual pawn when the
 * capsule opens, on the same identity and streams. The slave's market value is
 * taken at his birth on the ship: his price does not move while the ship stays
 * (4,000 ticks). */
import {makeCaravanSlave626,slaveBuyPrice626,slaveName626} from './slave-trade-626.ts';
import {humanMarketValue} from './pawn-market-value.ts';
import {biologicalYears} from './human-age.ts';
import {visitorRandom} from './visitor-state.ts';
import {drawAnimalOffers407,isTradeAnimal407,type AnimalStockConfig407,type SaleSpecies407} from './trader-animals-407.ts';
import {attachGeneratedAnimalGrowth256} from './animal-growth-runtime-256.ts';
import {initializeAnimalEggLayer256} from './animal-egg-local-v256.ts';
import {adultAgeTicks,animalNutritionMax} from './animal-life.ts';
import {animalMarketValue261} from './caravan-animal-value-261.ts';
import {sculptureTradeUnitPrice} from './trade-prices.ts';
import {TRADER_ANIMAL_RACES_407} from './trader-animal-facts-407.ts';
import {WORLD_FACTION_DEFINITIONS_256} from './world-faction-catalog.ts';
import {commitJoinedPlayer259} from './world-affiliation-259.ts';
import {notePopulationGain320} from './population-intent-320.ts';
import {discardBanishMemoriesOnRejoin378} from './banish-memories-378.ts';
import {enableAndInitializeWork,initializesWorkLikeCore302} from './work-initialization.ts';
import {gainMoodPoolMemory350} from './mood-pool-memories-350.ts';
import {adoptAsColonyAnimal} from './animal-handling.ts';
import {appendPileEntries} from './pile-identity-directory.ts';
import {nearbyGround} from './ground-placement.ts';
import {canStandAt} from './furniture-travel.ts';
import type {OrbitalKind,OrbitalShip} from './orbital-state.ts';
import type {WildAnimal} from './wildlife-state.ts';
import type {VillagerApparelEnvironment53} from './assist-villager-apparel-53.ts';
import type {Cell,Pawn,World} from './types.ts';

export const ORBITAL_PAWNS_SCHEMA_639=639;
export const isOrbitalPawns639=(version:unknown):boolean=>Number(version)>=ORBITAL_PAWNS_SCHEMA_639;
/** A person or an animal held by a ship or carried by a capsule. `span`: the
 * identities reserved for the slave and his gear (`id` to `id+span-1`). */
export type OrbitalPawn639=
  |{kind:'animal';id:number;species:SaleSpecies407;sex:'female'|'male'}
  |{kind:'slave';id:number;name:string;span:number;value:number;years:number;factionId:number|null};
/** StockGenerator_Animals of each orbital kind (TraderKinds_Orbital_Misc.xml). */
export const ORBITAL_ANIMAL_STOCK_639:Readonly<Record<OrbitalKind,AnimalStockConfig407|undefined>>=Object.freeze({
  bulk:{kindCount:[2,4],count:[10,20],maxWildness:.7,sold:['AnimalFarm','AnimalPet'],pairs:['AnimalFarm']},
  exotic:{kindCount:[1,2],count:[2,3],maxWildness:1,sold:['AnimalUncommon','AnimalFighter','AnimalFarm'],pairs:['AnimalFarm']},
  pirate:{kindCount:[1,2],count:[1,3],maxWildness:1,sold:['AnimalFighter'],pairs:[]},
  combat:undefined,
});
/** StockGenerator_Slaves of Orbital_PirateMerchant: countRange 2~4. */
export const ORBITAL_SLAVES_639:readonly [number,number]=[2,4];
/** Identities reserved for one slave and the gear he is born with. */
export const ORBITAL_SLAVE_SPAN_MAX_639=64;
export const orbitalSellsSpecies639=(kind:OrbitalKind,species:string):boolean=>{
  const config=ORBITAL_ANIMAL_STOCK_639[kind];if(!config||!isTradeAnimal407(species))return false;
  const facts=TRADER_ANIMAL_RACES_407[species],tags:readonly string[]=facts.tags;
  return facts.wildness<=config.maxWildness&&config.sold.some(tag=>tags.includes(tag));
};

export function mix639(seed:number,salt:number):number {
  let h=(seed^salt)>>>0;h^=h>>>16;h=Math.imul(h,0x85ebca6b)>>>0;h^=h>>>13;h=Math.imul(h,0xc2b2ae35)>>>0;h^=h>>>16;return h>>>0||1;
}
/** The private stream of a ship's people and animals: no earlier draw of its
 * stock, nor of the orbital calendar, moves. */
const shipStream=(w:World,ship:OrbitalShip)=>({rng:mix639(w.seed,Math.imul(ship.id,0x9e3779b1)^0x0639a11e)});
/** The stream a slave is born from, on his reserved identity. */
const slaveDraw=(w:World,id:number)=>{const state={rng:mix639(w.seed,Math.imul(id,0x85ebca6b)^0x0639c0de)};return ()=>visitorRandom(state);};

/** AllFactionsVisible where humanlike, not the player's, not temporary. */
export function slaveFactions639(w:World):number[] {
  return (w.worldFactions?.factions??[]).filter(f=>!f.hidden&&!f.lifecycle259?.temporary&&WORLD_FACTION_DEFINITIONS_256[f.def]?.humanlike&&!WORLD_FACTION_DEFINITIONS_256[f.def]?.player).map(f=>f.id);
}
/** PawnGenerator for the PawnKind Slave, on the reserved identity, with no free
 * warm layer (an orbital trader) unless a settlement passes its tile's
 * temperatures (schema 654). Pure for the World: the caller commits. */
export function bornSlave639(w:World,id:number,name:string,factionId:number|null,cell:Cell,environment:VillagerApparelEnvironment53={}) {
  const faction=factionId!==null&&w.worldFactions?.factions.some(f=>f.id===factionId)?factionId:null;
  return makeCaravanSlave626(w,{id,groupId:id,name,site:cell,parking:cell,factionId:w.worldFactions?faction:null,draw:slaveDraw(w,id),environment});
}

/** The ship's people and animals, drawn when it arrives, after its whole item
 * stock and on its own stream. Advances `nextId` past the reserved identities. */
export function drawOrbitalPawns639(w:World,ship:OrbitalShip):OrbitalPawn639[] {
  if(!isOrbitalPawns639(w.schemaVersion))return [];
  const rng=shipStream(w,ship),out:OrbitalPawn639[]=[];
  if(ship.kind==='pirate'&&w.foodPolicies[0]){
    const count=ORBITAL_SLAVES_639[0]+Math.floor(visitorRandom(rng)*(ORBITAL_SLAVES_639[1]-ORBITAL_SLAVES_639[0]+1));
    for(let i=0;i<count;i++){
      const factions=slaveFactions639(w);
      if(w.worldFactions&&!factions.length)break;
      const factionId=factions.length?factions[Math.min(factions.length-1,Math.floor(visitorRandom(rng)*factions.length))]!:null;
      const name=slaveName626(()=>visitorRandom(rng)),id=w.nextId;
      const made=bornSlave639(w,id,name,factionId,{x:0,z:0});
      if(!made||made.nextId-id>ORBITAL_SLAVE_SPAN_MAX_639||!Number.isSafeInteger(made.nextId))break;
      const value=humanMarketValue(made.pawn);
      if(!Number.isFinite(value)||value<=0)break;
      w.nextId=made.nextId;
      out.push({kind:'slave',id,name,span:made.nextId-id,value,years:made.pawn.age?biologicalYears(made.pawn.age):0,factionId});
    }
  }
  const config=ORBITAL_ANIMAL_STOCK_639[ship.kind];
  if(config)for(const {species,sex} of drawAnimalOffers407(w,config,rng,false)){
    if(!Number.isSafeInteger(w.nextId+1))break;
    out.push({kind:'animal',id:w.nextId++,species,sex});
  }
  return out;
}

/** The adult animal a capsule carries (StockGenerator_Animals generation, as
 * the caravans' since schema 407), not yet on the map. */
export function orbitalAnimal639(w:World,spec:Extract<OrbitalPawn639,{kind:'animal'}>,cell:Cell):WildAnimal {
  const animal:WildAnimal={...cell,id:spec.id,species:spec.species,sex:spec.sex,ageTicks:adultAgeTicks(spec.species),food:0,rest:1,state:'idle',path:[],nextDecision:w.tick};
  attachGeneratedAnimalGrowth256(animal,w.tick*10,w.schemaVersion);
  initializeAnimalEggLayer256(animal);
  animal.food=animalNutritionMax(animal);
  return animal;
}

export interface OrbitalPawnGood639 {spec:OrbitalPawn639;unitPrice:number;label:string;refusal?:string}
/** What the ship sells of its people and animals, at GetPricePlayerBuy. */
export function orbitalShipPawnGoods639(w:World,ship:OrbitalShip,improvement:number):OrbitalPawnGood639[] {
  if(!isOrbitalPawns639(w.schemaVersion))return [];
  const goods:OrbitalPawnGood639[]=[];
  for(const spec of ship.pawns639??[]){
    if(spec.kind==='slave'){
      const unitPrice=slaveBuyPrice626(spec.value,improvement)??0;
      const refusal=!w.foodPolicies[0]||!w.apparelPolicies?.[0]?'La colonie n’a pas de politique de nourriture et de vêtements.':unitPrice<=0?'Valeur marchande inconnue.':undefined;
      goods.push({spec,unitPrice,label:`${spec.name} · esclave · ${spec.years} ans`,...refusal?{refusal}:{}});
      continue;
    }
    const value=animalMarketValue261(orbitalAnimal639(w,spec,{x:0,z:0})),unitPrice=value.ok?sculptureTradeUnitPrice(value.value,'buy',improvement)??0:0;
    const refusal=!w.wildlife?'Cette carte n’accueille pas d’animaux.':unitPrice<=0?'Valeur marchande inconnue.':undefined;
    goods.push({spec,unitPrice,label:spec.species,...refusal?{refusal}:{}});
  }
  return goods;
}

/** The capsule opens: the people join the colony (FreedFromSlavery), the
 * animals join it, on standable cells around the landing cell. */
export function openOrbitalPawns639(w:World,specs:readonly OrbitalPawn639[],landing:Cell):void {
  const cells=[landing,...nearbyGround(w,landing,8).filter(c=>(c.x!==landing.x||c.z!==landing.z)&&canStandAt(w,c))];
  specs.forEach((spec,i)=>{
    const cell=cells[i%cells.length]!;
    if(spec.kind==='animal'){
      if(!w.wildlife)return;
      const a=orbitalAnimal639(w,spec,cell);
      w.wildlife.animals.push(a);adoptAsColonyAnimal(w,a);a.path=[];a.nextDecision=w.tick;
      w.events.push({tick:w.tick,type:'command',message:'Une capsule orbitale s’ouvre : un animal acheté rejoint la colonie.'});
      return;
    }
    let made=bornSlave639(w,spec.id,spec.name,spec.factionId,cell);
    // The reserved identities no longer hold his birth (a faction vanished): he is born on fresh ones.
    if(!made||made.nextId!==spec.id+spec.span){const id=w.nextId;made=bornSlave639(w,id,spec.name,spec.factionId,cell);if(!made)return;}
    const p=made.pawn;
    if(made.nextId>w.nextId)w.nextId=made.nextId;
    p.x=cell.x;p.z=cell.z;w.pawns.push(p);appendPileEntries(w.piles,...made.piles);
    joinColony639(w,p);
    w.events.push({tick:w.tick,type:'command',message:`Une capsule orbitale s’ouvre : ${p.name} rejoint la colonie.`});
  });
  if(w.events.length>80)w.events.splice(0,w.events.length-80);
}
/** Pawn.PreTraded(PlayerBuys) of a person bought from a ship or a settlement: FreedFromSlavery, SetFaction(Faction.OfPlayer). */
export function joinColony639(w:World,p:Pawn):void {
  delete p.visitor;p.path=[];p.state='idle';
  const food=w.foodPolicies[0]!,apparel=w.apparelPolicies![0]!;
  commitJoinedPlayer259(w,p);notePopulationGain320(w);p.faction='colony';p.foodPolicyId=food.id;p.apparelPolicyId=apparel.id;
  discardBanishMemoriesOnRejoin378(w,p);
  p.apparelAutomation=true;p.nextApparelCheckAt=w.tick;
  if(initializesWorkLikeCore302(w.schemaVersion))enableAndInitializeWork(p);
  p.planCooldown=0;p.needCooldown=0;
  gainMoodPoolMemory350(p,'freed-from-slavery',w.tick);
}

const obj=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object'&&!Array.isArray(v);
const int=(v:unknown,min=0,max=Number.MAX_SAFE_INTEGER):v is number=>Number.isSafeInteger(v)&&Number(v)>=min&&Number(v)<=max;
/** A ship's (with its kind) or a capsule's list: non-empty, identities below
 * `nextId` and distinct from `ids` (which receives them). */
export function validOrbitalPawns639(value:unknown,nextId:number,ids:Set<number>,kind?:OrbitalKind):value is OrbitalPawn639[] {
  if(!Array.isArray(value)||!value.length||value.length>64)return false;
  for(const s of value){
    if(!obj(s)||!int(s.id,1,nextId-1)||ids.has(s.id))return false;
    if(s.kind==='animal'){
      if(Object.keys(s).length!==4||!isTradeAnimal407(s.species)||s.sex!=='female'&&s.sex!=='male'||kind!==undefined&&!orbitalSellsSpecies639(kind,s.species))return false;
    }else if(s.kind==='slave'){
      if(Object.keys(s).length!==7||typeof s.name!=='string'||!s.name.trim()||s.name.length>80||!int(s.span,1,ORBITAL_SLAVE_SPAN_MAX_639)||s.id+s.span>nextId
        ||typeof s.value!=='number'||!Number.isFinite(s.value)||s.value<=0||!int(s.years,0,1000)||s.factionId!==null&&!int(s.factionId)||kind!==undefined&&kind!=='pirate')return false;
    }else return false;
    ids.add(s.id);
  }
  return true;
}
