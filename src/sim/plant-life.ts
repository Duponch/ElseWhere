import {isCavePlant256,CAVE_PLANT_FACTS_256,caveLightDamage256} from './cave-flora-256.ts';
import {effectivePlantAgeCore256} from './initial-plant-age-256.ts';
import {resumedTreeElapsed,recordResumedTreeCheck,recordResumedTreeFrost,clearResumedTreeLeafless} from './tree-transfer-clock.ts';
import type { Resource,World } from './types.ts';
import type { ThermalLayout } from './thermal-topology.ts';
import {climateTick} from './site-climate.ts';
import { isPlant,plantFertility,PLANT_DEFINITIONS } from './plants.ts';
import { FLORA_DEFINITIONS } from './biome-flora.ts';
import { annualNaturalLight } from './environment.ts';
import { isRoofed } from './roof-rules.ts';
import { outdoorTemperature } from './temperature.ts';
import { damageResource } from './thing-damage.ts';
import type { LightEnvironment,LightReader } from './light-environment.ts';
import { structuresOfKind } from './structure-navigation.ts';
import { terrainJournalReadOwner } from './terrain-read-scope.ts';
import { verifyTerrainWriteCaches } from './terrain-mutation-journal.ts';
import {markResourceChanged,captureResourceJournal,readResourceJournal,resourceMembershipUnchanged,type ResourceJournalCursor} from './resource-mutation-journal.ts';
import {stumpChecks408} from './stump-deterioration-408.ts';
import {DEAD_STUMP_FACTS_382,isDeadStump382} from './native-special-plants-382.ts';
import {terrainExtraDeterioration256} from './natural-terrain-runtime-256.ts';
import {weatherRainRate} from './weather.ts';
import {toxicFalloutActive294} from './toxic-fallout-state-294.ts';
import {healthRandom} from './health.ts';
import {TICKS_PER_DAY} from './types.ts';

/** since starts observation. bornAt exists only when actual sowing is known. */
export interface PlantLife {
  /** Core age already accrued before this observation clock. */
  initialAgeCore?:number;
  /** Previous continuous darkness and its Core-tick remainder, until lit. */
  unlitCarryCore398?:number;
  pausedTicks?:number;ageTick?:number;leaflessPausedTicks?:number;
  since:number;
  bornAt?:number;
  age:number;
  darkTicks:number;
  leaflessAt?:number;
  poisonLeaflessCore462?:number;
  nextCheck:number;
}

export const PLANT_LIFE_INTERVAL=200;
export function createPlantLife(world:Pick<World,'tick'>,plant:Pick<Resource,'id'>,born=false):PlantLife {
  return {since:world.tick,...(born?{bornAt:world.tick}:{}),age:0,darkTicks:0,
    nextCheck:world.tick+(plant.id-world.tick%PLANT_LIFE_INTERVAL+PLANT_LIFE_INTERVAL)%PLANT_LIFE_INTERVAL+1};
}

/** Stable individual threshold, not an event draw from a shared gameplay RNG. */
export function plantFrostThreshold(id:number):number {
  let hash=(id^0x31f3a5c1)>>>0;
  hash=Math.imul(hash^(hash>>>16),0x7feb352d);hash=Math.imul(hash^(hash>>>15),0x846ca68b);
  return -18+((hash^(hash>>>16))>>>0)/0x100000000*8;
}
export const plantLeafless=(world:Pick<World,'tick'>,plant:Resource):boolean=>
  plant.plantLife?.poisonLeaflessCore462!==undefined&&world.tick*10-plant.plantLife.poisonLeaflessCore462<60000||plant.plantLife?.leaflessAt!==undefined&&world.tick-plant.plantLife.leaflessAt<6000;

/** The environmental caller supplies whether this cell uses outdoor air.
 * Exposed frost and an equally cold enclosed greenhouse are distinct rules. */
export function applyPlantFrost(world:World,plant:Resource,usesOutside:boolean,temperature:number):boolean {
  const life=plant.plantLife;if(!life||!isPlant(plant))return false;
  if(isDeadStump382(plant.species))return false;
  if(usesOutside&&temperature<plantFrostThreshold(plant.id)) {
    if(!plant.species&&plant.kind!=='berries'&&plant.kind!=='healroot')return damageResource(world,plant,100000,'frost');
    if(plant.species&&!FLORA_DEFINITIONS[plant.species].coldLeafless)return false;
    if(isCavePlant256(plant.species,world.schemaVersion)&&CAVE_PLANT_FACTS_256[plant.species].dieIfLeafless)return damageResource(world,plant,100000,'frost');
    life.leaflessAt=world.tick;recordResumedTreeFrost(plant);markResourceChanged(world,plant);
  } else if(life.leaflessAt!==undefined&&world.tick-life.leaflessAt>=6000){delete life.leaflessAt;clearResumedTreeLeafless(plant);markResourceChanged(world,plant);}
  return false;
}

/** Reuse the due-plant phase. From 408, count Core cell visits in the
 * elapsed window and draw one damage trial per visit. */
function deteriorateStump382(world:World,plant:Resource,elapsed:number,outdoors:boolean):void {
 if(!isDeadStump382(plant.species)||!world.deterioration)return;
 const cell=plant.z*world.width+plant.x,roofed=isRoofed(world,cell),terrain=terrainExtraDeterioration256(world.tiles[cell]!);
 const rate=DEAD_STUMP_FACTS_382[plant.species].deterioration*((roofed?0:.5)+(outdoors?.5:0)+terrain)*(roofed?1:1+4*weatherRainRate(world))*(!roofed&&toxicFalloutActive294(world)?3:1);
 if(rate<=0||elapsed<=0)return;
 if(world.schemaVersion>=408){
  const chance=Math.fround(Math.fround(rate)/36);
  if(rate<.001)return;
  let damage=0;
  const checks=stumpChecks408(world,cell,world.tick*10,elapsed*10);
  for(let i=0;i<checks;i++)if(chance>=1||healthRandom(world.deterioration)<chance)damage++;
  if(damage)damageResource(world,plant,damage,'rotting');
  return;
 }
 const amount=rate*elapsed/TICKS_PER_DAY,whole=Math.floor(amount);
 const damage=whole+(healthRandom(world.deterioration)<amount-whole?1:0);
 if(damage)damageResource(world,plant,damage,'rotting');
}

interface LifeIndex {source:Resource[];cursor?:ResourceJournalCursor;buckets:Resource[][];owner:object|undefined}
const indices=new WeakMap<World,LifeIndex>();
function lifeBuckets(resources:readonly Resource[]):Resource[][] {
  const buckets=Array.from({length:PLANT_LIFE_INTERVAL},()=>[] as Resource[]);
  for(const p of resources)if(isPlant(p)&&p.plantLife)buckets[p.plantLife.nextCheck%PLANT_LIFE_INTERVAL]!.push(p);
  return buckets;
}
/** Only the exclusively owned SIM maps can carry phase membership across
 * calls: an on-map life clock advances by exactly200 here. Adoption happens
 * before the first index; sowing/renewal append new resources. Tree extraction
 * removes its resource, and replantation resumes its clock before appending
 * it (tree-transfer-atomic). No producer changes an on-map plant's phase or
 * eligibility. Public callers keep the complete rebuild on array replacement.
 * An unknown membership transaction rebuilds from the complete source. */
function deriveLifeIndex(previous:LifeIndex,resources:Resource[],owner:object):LifeIndex|undefined {
  if(previous.owner!==owner||!previous.cursor)return;
  const delta=readResourceJournal(resources,previous.cursor);if(!delta?.membershipEdits)return;
  const buckets=previous.buckets;
  for(const edit of delta.membershipEdits){
   for(const plant of edit.removed)if(isPlant(plant)&&plant.plantLife){
    const bucket=buckets[plant.plantLife.nextCheck%PLANT_LIFE_INTERVAL];if(!bucket)return;
    const at=bucket.indexOf(plant);if(at<0)return;bucket.splice(at,1);
    if(bucket.indexOf(plant,at)>=0)return; // repeated object: rebuild
   }
   for(const plant of edit.appended){if(isPlant(plant)&&plant.plantLife)buckets[plant.plantLife.nextCheck%PLANT_LIFE_INTERVAL]!.push(plant);}
  }
  return {source:resources,cursor:delta.cursor,buckets,owner};
}

/** One stable phase per plant. No map scan or persistent topology capture per
 * query; root supplies the currently reconciled thermal layout once per tick. */
export function advancePlantLife(world:World,layout:ThermalLayout,providedLight?:LightEnvironment|LightReader):void {
  if(!world.climate)return;
  const owner=terrainJournalReadOwner();let index=indices.get(world);
  if(!index||index.source!==world.resources||index.owner!==owner||owner&&index.cursor&&!resourceMembershipUnchanged(world.resources,index.cursor)) {
    index=owner&&index?deriveLifeIndex(index,world.resources,owner):undefined;
    index??={source:world.resources,cursor:owner?captureResourceJournal(world.resources):undefined,buckets:lifeBuckets(world.resources),owner};
    indices.set(world,index);
  }
  // Keep this simulation reader's membership cursor current in O(1). Value
  // writers do not force a new membership scan or consume publication events.
  if(owner)index.cursor=captureResourceJournal(world.resources);
  // The Worker replay switch checks every slot, reference and source order
  // against the exhaustive capture, even on ticks without due plants.
  if(owner&&verifyTerrainWriteCaches){
    const fresh=lifeBuckets(world.resources);
    if(fresh.some((bucket,i)=>bucket.length!==index.buckets[i]!.length||bucket.some((plant,j)=>plant!==index.buckets[i]![j])))throw Error('Incremental plant life schedule differs from a complete capture');
  }
  const due=index.buckets[world.tick%PLANT_LIFE_INTERVAL]!;
  if(!due.length)return;
  const outside=outdoorTemperature(world),light=annualNaturalLight(world);
  const needsArtificial=providedLight!==undefined&&(world.schemaVersion>=256||(structuresOfKind(world,'sun-lamp').length>0));
  // Older direct callers retain their natural-light rules. Resolve an actual
  // environment lazily, only when a living plant reaches its individual check.
  let environment:LightEnvironment|undefined;
  for(const plant of due) {
    const life=plant.plantLife!;
    if(life.nextCheck!==world.tick||!isPlant(plant))continue;
    const elapsed=resumedTreeElapsed(plant,world.tick)??world.tick-Math.max(life.since,life.nextCheck-PLANT_LIFE_INTERVAL);
    life.nextCheck+=PLANT_LIFE_INTERVAL;life.age+=elapsed;recordResumedTreeCheck(plant,world.tick);
    markResourceChanged(world,plant);
    const cell=plant.z*world.width+plant.x,outdoors=layout.indices[cell]!<0;
    if(isDeadStump382(plant.species)){deteriorateStump382(world,plant,elapsed,outdoors);continue;}
    if(applyPlantFrost(world,plant,outdoors,outside))continue;
    if(needsArtificial&&!environment)environment=typeof providedLight==='function'?providedLight():providedLight;
    const glow=environment?environment.lightAt(plant):isRoofed(world,cell)?0:light;
    const timber=plant.species==='timbershroom',cave=isCavePlant256(plant.species,world.schemaVersion)||timber;
    if(timber&&glow===0&&(plant.growth??1)<1){
      // Plant.TickLong applies its 2,000-tick gain only if the plant is
      // awake and at the zero-glow optimum at that check.
      const day=(climateTick(world)/TICKS_PER_DAY)%1,fertility=plantFertility(world,plant);
      if(day>=.25&&day<=.8&&fertility>=.01&&life.leaflessAt===undefined){
        const f=Math.fround,factor=f(f(.5+f(f(fertility)*.5))*f(plant.growthThermalFactor??1));
        plant.growth=Math.min(1,f(plant.growth!+f(f(f(1/(20*60000))*factor)*2000)));
        plant.growthTick=world.tick;
      }
    }
    const sufficientlyLit=((plant.kind==='tinctoria'||plant.kind==='rose'||plant.kind==='daylily')?Math.max(0,(glow-.3)/.7):Math.max(0,(glow-.51)/.49))>.001;
    if(cave||sufficientlyLit){
      life.darkTicks=0;
      if(life.unlitCarryCore398!==undefined)delete life.unlitCarryCore398;
    }else life.darkTicks+=elapsed;
    const definition=plant.species?FLORA_DEFINITIONS[plant.species]:PLANT_DEFINITIONS[plant.kind as keyof typeof PLANT_DEFINITIONS];
    const aged=effectivePlantAgeCore256(life)>definition.growDays*(plant.species?FLORA_DEFINITIONS[plant.species].lifespanMultiplier:plant.kind==='daylily'?3:plant.kind==='rose'?5:plant.kind==='tinctoria'?6:8)*60000;
    const caveDamage=cave?caveLightDamage256(environment?environment.lightAtIgnoringCavePlants(plant):isRoofed(world,cell)?0:light):0;
    const darkDying=life.darkTicks*10+(life.unlitCarryCore398??0)>450000;
    if(aged||darkDying||caveDamage)damageResource(world,plant,Math.max(aged||darkDying?10:0,caveDamage),aged?'age':cave?'rotting':'darkness');
  }
}
