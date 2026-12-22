import {isAnimalSpeciesInVersion} from './animal-species.ts';
import {animalComfyRange256,isAnimalSpecies256} from './animal-core-v256.ts';
import {initializeAnimalEggLayer256} from './animal-egg-local-v256.ts';
import {attachGeneratedAnimalGrowth256} from './animal-growth-runtime-256.ts';
import {adultAgeTicks,animalNutritionMax} from './animal-life.ts';
import {animalMarketValue261} from './caravan-animal-value-261.ts';
import {seasonalOutdoorTemperature} from './site-climate.ts';
import {outdoorTemperature} from './temperature.ts';
import {random,integer} from './trade-stock.ts';
import {sculptureTradeUnitPrice} from './trade-prices.ts';
import {CARAVAN_ANIMAL_STOCK_407,TRADER_ANIMAL_RACES_407} from './trader-animal-facts-407.ts';
import type {CaravanTraderKind332} from './trader-caravans-332.ts';
import type {Cell,World} from './types.ts';
import type {WildAnimal} from './wildlife-state.ts';

export type SaleSpecies407=keyof typeof TRADER_ANIMAL_RACES_407;
export const isTradeAnimal407=(id:unknown):id is SaleSpecies407=>
  typeof id==='string'&&Object.hasOwn(TRADER_ANIMAL_RACES_407,id)&&isAnimalSpecies256(id);
export interface AnimalOffer407 {species:SaleSpecies407;sex:'female'|'male'}

function selectionWeight(wildness:number):number {
  const weights=[100,60,30,12,2],x=wildness*4,i=Math.min(3,Math.floor(x));
  return weights[i]!+(weights[i+1]!-weights[i]!)*(x-i);
}

/** StockGenerator_Animals runs once when the local caravan is prepared. */
export function drawLiveStock407(world:World,kind:CaravanTraderKind332,seed:number):AnimalOffer407[] {
  if(world.schemaVersion<407||!(kind in CARAVAN_ANIMAL_STOCK_407))return [];
  const config=CARAVAN_ANIMAL_STOCK_407[kind as keyof typeof CARAVAN_ANIMAL_STOCK_407];
  const rng={rng:((seed>>>0)^0x407b1f65)>>>0||1};
  return drawAnimalOffers407(world,config,rng,true);
}
/** One StockGenerator_Animals block: kindCountRange, countRange, maxWildness,
 * tradeTagsSell and createMatingPair. `checkTemperature` false (the orbital
 * traders, schema 639) skips SeasonAndOutdoorTemperatureAcceptableFor. */
export interface AnimalStockConfig407 {kindCount:readonly [number,number];count:readonly [number,number];maxWildness:number;sold:readonly string[];pairs:readonly string[]}
export function drawAnimalOffers407(world:World,config:AnimalStockConfig407,rng:{rng:number},checkTemperature:boolean|{season:number;outdoors:number}):AnimalOffer407[] {
  // Schema 654: a settlement passes the two temperatures of its own tile.
  const given=typeof checkTemperature==='object'?checkTemperature:undefined;
  const season=given?given.season:checkTemperature?seasonalOutdoorTemperature(world):0,outdoors=given?given.outdoors:checkTemperature?outdoorTemperature(world):0;
  const candidates=Object.keys(TRADER_ANIMAL_RACES_407).filter((id):id is SaleSpecies407=>{
    if(!isAnimalSpeciesInVersion(id,world.schemaVersion))return false;
    if(!isTradeAnimal407(id)||!isAnimalSpecies256(id))return false;
    const facts=TRADER_ANIMAL_RACES_407[id],tags:readonly string[]=facts.tags;
    if(facts.wildness>config.maxWildness||!config.sold.some(x=>tags.includes(x)))return false;
    if(!checkTemperature)return true;
    const {minimum,maximum}=animalComfyRange256(id);
    return season>minimum&&season<maximum&&outdoors>minimum&&outdoors<maximum;
  });
  const kindCount=integer(rng,config.kindCount[0],config.kindCount[1]),count=integer(rng,config.count[0],config.count[1]),animals:AnimalOffer407[]=[];
  const pick=(pool:SaleSpecies407[],forPair:boolean)=>{
    const weights=pool.map(id=>{
      const value=selectionWeight(TRADER_ANIMAL_RACES_407[id].wildness);
      if(!forPair)return value;
      const tame=world.wildlife?.animals.filter(a=>a.domestic&&a.species===id&&a.state!=='dead'&&a.ageTicks>=adultAgeTicks(id));
      return tame?.some(a=>a.sex==='female')&&tame.some(a=>a.sex==='male')?value*.5:value;
    });
    let ticket=random(rng)*weights.reduce((a,b)=>a+b,0);
    return pool.find((_,i)=>(ticket-=weights[i]!)<0);
  };
  if(count>1&&config.pairs.length){
    const pair=pick(candidates.filter(id=>config.pairs.some(tag=>(TRADER_ANIMAL_RACES_407[id].tags as readonly string[]).includes(tag))),true);
    if(pair)animals.push({species:pair,sex:'female'},{species:pair,sex:'male'});
  }
  const kinds:SaleSpecies407[]=[];
  for(let i=0;i<kindCount;i++){
    const species=pick(candidates.filter(id=>!kinds.includes(id)),false);
    if(species)kinds.push(species);
  }
  while(kinds.length&&animals.length<count)animals.push({species:kinds[integer(rng,0,kinds.length-1)]!,sex:random(rng)<.5?'female':'male'});
  return animals;
}

export function prepareLiveStock407(world:World,offers:readonly AnimalOffer407[],group:number,nextId:number,
  sites:Cell[],parking:Cell[]):WildAnimal[] {
  return offers.map(({species,sex},i)=>{
    const animal:WildAnimal={...sites[i]!,id:nextId+i,species,sex,ageTicks:adultAgeTicks(species),
      food:0,rest:1,state:'idle',path:[],nextDecision:world.tick,traderCarrier390:{group,parking:parking[i]!,forSale407:true}};
    attachGeneratedAnimalGrowth256(animal,world.tick*10,world.schemaVersion);
    initializeAnimalEggLayer256(animal);
    animal.food=animalNutritionMax(animal);
    return animal;
  });
}

export function availableAnimalPrice407(a:WildAnimal,improvement:number):number|undefined {
  if(!a.traderCarrier390?.forSale407||a.state==='downed'||!isTradeAnimal407(a.species))return undefined;
  const market=animalMarketValue261(a);
  return market.ok?sculptureTradeUnitPrice(market.value,'buy',improvement):undefined;
}
