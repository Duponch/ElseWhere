import {pastureFood256} from './animal-diet-v256.ts';
import {adultAgeTicks,animalFoodPerDay} from './animal-life.ts';
import {PEN_ANIMALS,penRegion} from './animal-pens.ts';
import type {AnimalSpeciesId} from './animal-species.ts';
import {BIOME_FLORA,FLORA_DEFINITIONS,isBiomeId,nutritionFactorFromGrowth,type PlantSpecies} from './biome-flora.ts';
import {ITEM_DEFINITIONS,type ItemId} from './items.ts';
import {localBiomeRules256,PROSPECTIVE_BIOME_PLANT_BINDINGS_256} from './local-biome-rules-v256.ts';
import {celestialGlow305} from './misc-incidents-305.ts';
import {NATIVE_SEVEN_PROFILE_DATA_256} from './native-seven-profile-data-256.ts';
import {terrainGroundFertility256,terrainIsSoil256} from './natural-terrain-runtime-256.ts';
import {plantTemperatureFactorFor} from './plants.ts';
import {START_STRUCTURE_PHYSICS_256} from './player-start-physics-256.ts';
import {climateTick,seasonalOutdoorTemperature} from './site-climate.ts';
import {footprintCells} from './definitions.ts';
import {TICKS_PER_DAY,type World} from './types.ts';
import type {WildAnimal} from './wildlife-state.ts';

/* Core 1.6.4871 PenFoodCalculator, MapPastureNutritionCalculator,
 * MapPlantGrowthRateCalculator and SimplifiedPastureNutritionSimulator: what the
 * wild plants of a pen are expected to grow back each day, against what its
 * animals eat. Read by the inspector only: nothing here changes the World. */
export const PASTURE_UNDERESTIMATE=.85;
export const PEN_SIZE_STEPS=Object.freeze([50,100,400] as const);
const DAYS=60,SAMPLES=24,GROW_MIN_GLOW=.51;

export interface PenFoodSpecies {species:AnimalSpeciesId;count:number;perDay:number}
export interface PenFoodStock {item:ItemId;count:number;nutrition:number}
export interface PenFood {
  soilCells:number;size:string;
  /** Nutrition grown back per day: today, then the mean of each quadrum. */
  growthToday:number;growthByQuadrum:readonly [number,number,number,number];
  consumption:number;animals:PenFoodSpecies[];
  stock:PenFoodStock[];stockNutrition:number;
  /** Whole days before the stock runs out, while animals eat more than grows. */
  daysLeft?:number;
}

interface Pasture {plants:{species:PlantSpecies;share:number}[];regrowDays:number;chance:number}
/** The biome's wild plants a grazing animal can eat (trees are not), each with
 * its share of all wild plants, and the chance that a fertile cell bears one. */
function pasture(world:World):Pasture|undefined {
  const site=world.site,biome=site&&'biome' in site?site.biome:undefined,flora=world.flora;
  if(biome===undefined)return;
  const rules=site?.revision===3?localBiomeRules256(biome,Number(world.schemaVersion)):undefined;
  let entries:{species:PlantSpecies|undefined;weight:number}[],total:number,regrowDays:number,chance:number;
  if(rules){
    entries=rules.wildPlants.map(p=>({species:(PROSPECTIVE_BIOME_PLANT_BINDINGS_256 as Readonly<Record<string,PlantSpecies>>)[p.defId],weight:p.commonality}));
    total=entries.reduce((sum,p)=>sum+p.weight,0);regrowDays=rules.scalars.wildPlantRegrowDays;chance=rules.scalars.plantDensity;
  }else if(isBiomeId(biome)){
    const profile=BIOME_FLORA[biome];
    entries=Object.entries(profile.weights).map(([species,weight])=>({species:species as PlantSpecies,weight:weight!}));
    total=profile.totalCoreWeight;regrowDays=profile.regrowDays;chance=profile.plantDensity;
  }else return;
  if(flora?.revision===2&&flora.hasCalculated&&flora.fertile>0)chance=flora.desired/flora.fertile;
  return {regrowDays,chance,plants:entries.filter((p):p is {species:PlantSpecies;weight:number}=>!!p.species&&p.weight>0&&FLORA_DEFINITIONS[p.species].kind!=='tree')
    .map(p=>({species:p.species,share:p.weight/total}))};
}

/** Mean temperature and light factors of a day, over 24 samples. Fertility aside,
 * their product is the growth rate Core uses for a day or a quadrum. */
interface GrowthClimate {warm:number[];glow:number[]}
let climateMemo:{key:string;values:Map<number,GrowthClimate>}|undefined;
function growthClimate(world:World,maxima:readonly number[]):Map<number,GrowthClimate> {
  const civil=climateTick(world),definition=world.climate&&'definition' in world.climate?world.climate.definition:undefined;
  const key=JSON.stringify([world.climate?.revision,world.climate&&'profile' in world.climate?world.climate.profile:null,definition,world.gameProfile?1:0,maxima]);
  if(climateMemo?.key===key)return climateMemo.values;
  const values=new Map(maxima.map(max=>[max,{warm:Array<number>(DAYS).fill(0),glow:Array<number>(DAYS).fill(0)}]));
  const yearStart=world.tick-((civil%(DAYS*TICKS_PER_DAY))+DAYS*TICKS_PER_DAY)%(DAYS*TICKS_PER_DAY);
  for(let day=0;day<DAYS;day++)for(let i=0;i<SAMPLES;i++){
    const tick=yearStart+day*TICKS_PER_DAY+i*TICKS_PER_DAY/SAMPLES,temperature=seasonalOutdoorTemperature(world,tick);
    const glow=Math.max(0,Math.min(1,(celestialGlow305(world,tick)-GROW_MIN_GLOW)/(1-GROW_MIN_GLOW)));
    for(const [max,v] of values){
      v.warm[day]!+=plantTemperatureFactorFor({species:max===75?'grass':'moss'},temperature)/SAMPLES;v.glow[day]!+=glow/SAMPLES;
    }
  }
  climateMemo={key,values};return values;
}
const mean=(values:readonly number[],from:number,to:number)=>{let sum=0;for(let i=from;i<to;i++)sum+=values[i]!;return sum/(to-from);};

/** SimplifiedPastureNutritionSimulator.NutritionProducedPerDay of one cell. */
export function pastureNutritionPerDay(species:PlantSpecies,growthRate:number,share:number,regrowDays:number,chance:number):number {
  if(!(growthRate>1e-6)||!(chance>0))return 0;
  const def=FLORA_DEFINITIONS[species],ripe=def.harvestMinGrowth;
  return def.nutrition*nutritionFactorFromGrowth({kind:def.kind,species},ripe)/(regrowDays/chance+def.growDays/growthRate*ripe)*share*PASTURE_UNDERESTIMATE;
}

/** Need_Food.BaseHungerRate of an adult, per day. */
export const adultFoodPerDay=(species:AnimalSpeciesId):number=>{
  const old=(NATIVE_SEVEN_PROFILE_DATA_256 as Readonly<Record<string,{baseHungerRate:number}>>)[species];
  return old?old.baseHungerRate*1.6:animalFoodPerDay({species,ageTicks:adultAgeTicks(species)} as WildAnimal);
};
/** PenFoodCalculator.PenAnimalInfo: adults one pen could feed on its growth alone. */
export const penCapacity=(food:Pick<PenFood,'growthToday'>,species:AnimalSpeciesId):number=>Math.floor(food.growthToday/adultFoodPerDay(species));

/** What an enclosed pen offers and what its animals eat, undefined when open. */
export function penFood(world:World,markerId:number):PenFood|undefined {
  const region=penRegion(world,markerId);if(!region?.closed)return;
  const built=new Set<number>();
  for(const s of world.structures)if(START_STRUCTURE_PHYSICS_256[s.kind as keyof typeof START_STRUCTURE_PHYSICS_256]?.edifice??true)
    for(const c of footprintCells(s))built.add(c.z*world.width+c.x);
  let soilCells=0;const byFertility=new Map<number,number>();
  for(const i of region.cells){
    const tile=world.tiles[i];if(!tile||built.has(i))continue;
    if(terrainIsSoil256(tile))soilCells++;
    const fertility=terrainGroundFertility256(tile);
    if(fertility>0)byFertility.set(fertility,(byFertility.get(fertility)??0)+1);
  }
  let growthToday=0;const quadrums:[number,number,number,number]=[0,0,0,0],land=pasture(world);
  if(land?.plants.length){
    const climate=growthClimate(world,[...new Set(land.plants.map(p=>FLORA_DEFINITIONS[p.species].maxGrowthTemperature))].sort((a,b)=>a-b));
    const day=((Math.floor(climateTick(world)/TICKS_PER_DAY)%DAYS)+DAYS)%DAYS;
    for(const {species,share} of land.plants){
      const def=FLORA_DEFINITIONS[species],c=climate.get(def.maxGrowthTemperature)!;
      for(const [fertility,cells] of byFertility){
        if(fertility<def.minFertility)continue;
        const soil=fertility*def.sensitivity+1-def.sensitivity,grown=(rate:number)=>cells*pastureNutritionPerDay(species,soil*rate,share,land.regrowDays,land.chance);
        growthToday+=grown(c.warm[day]!*c.glow[day]!);
        for(let q=0;q<4;q++)quadrums[q]!+=grown(mean(c.warm,q*15,q*15+15)*mean(c.glow,q*15,q*15+15));
      }
    }
  }
  const animals=new Map<AnimalSpeciesId,PenFoodSpecies>();
  for(const a of world.wildlife?.animals??[]){
    if(a.state==='dead'||!PEN_ANIMALS.includes(a.species)||!region.cells.has(a.z*world.width+a.x))continue;
    const row=animals.get(a.species)??{species:a.species,count:0,perDay:0};row.count++;row.perDay+=animalFoodPerDay(a);animals.set(a.species,row);
  }
  const stock=new Map<ItemId,PenFoodStock>();
  for(const p of world.piles){
    if(p.owner.type!=='ground'||p.kind==='corpse'||!region.cells.has(p.owner.z*world.width+p.owner.x))continue;
    const nutrition=ITEM_DEFINITIONS[p.item].nutrition/100;if(!(nutrition>0)||!pastureFood256(p.item))continue;
    const row=stock.get(p.item)??{item:p.item,count:0,nutrition:0};row.count+=p.quantity;row.nutrition+=p.quantity*nutrition;stock.set(p.item,row);
  }
  const eaters=[...animals.values()].sort((a,b)=>b.perDay-a.perDay),consumption=eaters.reduce((sum,a)=>sum+a.perDay,0);
  const stored=[...stock.values()].sort((a,b)=>b.nutrition-a.nutrition),stockNutrition=stored.reduce((sum,s)=>sum+s.nutrition,0),lack=consumption-growthToday;
  return {soilCells,size:soilCells<PEN_SIZE_STEPS[0]?'Très petit enclos':soilCells<PEN_SIZE_STEPS[1]?'Petit enclos':soilCells<PEN_SIZE_STEPS[2]?'Enclos moyen':'Grand enclos',
    growthToday,growthByQuadrum:quadrums,consumption,animals:eaters,stock:stored,stockNutrition,...stockNutrition>0&&lack>0?{daysLeft:Math.floor(stockNutrition/lack)}:{}};
}
