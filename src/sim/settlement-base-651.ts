/** Schema 651: GenStep_Settlement. Finds the place near the centre of the map,
 * runs Core's settlement symbols (base-gen-symbols-651.ts) on a private map
 * and publishes the finished base to the unpublished World in one go. */
import {combineWorldSeed,WorldGenerationRandom} from './world-generation-random.ts';
import {invalidateTerrainJournal} from './terrain-mutation-journal.ts';
import {newDoorState} from './door-rules.ts';
import {newPowerState,isElectrical} from './power-rules.ts';
import {BATTERY_CAPACITY} from './power-battery.ts';
import {newHeaterState} from './heater.ts';
import {newMiniTurretState} from './mini-turret-state.ts';
import {newMortar404} from './mortar-404.ts';
import {newFermentationState265} from './fermentation-state-265.ts';
import {fuelLimit,isFueledBuilding,newBuildingFuel} from './fuel.ts';
import {initializeFirefoamPopper290} from './firefoam-290.ts';
import {isSchema263OrLater} from './schema-compatibility-257.ts';
import {appendPileEntries} from './pile-identity-directory.ts';
import {createPlantLife} from './plant-life.ts';
import {PLANT_DEFINITIONS} from './plants.ts';
import {ITEM_DEFINITIONS} from './items.ts';
import {freshRot} from './food-preservation.ts';
import {outdoorTemperature} from './temperature.ts';
import {WORLD_FACTION_TECH_LEVEL_259} from './world-faction-catalog.ts';
import {BaseGenMap651,BaseRandom651,randomCellNear651,rect651,type BaseThing651,type Rect651} from './base-gen-map-651.ts';
import {SETTLEMENT_CORE_651,SettlementBaseGen651,type SettlementPlan651} from './base-gen-symbols-651.ts';
import {drawSettlementLoot651,lootPile651,type LootOption651} from './settlement-loot-651.ts';
import type {Cell,MaterialPile,Resource,Structure,World} from './types.ts';
import type {WeaponQuality} from './equipment-rules.ts';

export const SETTLEMENT_SEED_PART_651=1806208471;
export interface SettlementMortar651 {structureId:number;cell:number}
export interface SettlementBase651 {
 readonly rect:Rect651;readonly center:Cell;readonly structureIds:readonly number[];
 /** One cell per person of the group, then the manned mortars' posts. */
 readonly groupCells:readonly number[];readonly mortars:readonly SettlementMortar651[];
 readonly counts:SettlementPlan651['counts'];readonly edgeDefenseWidth:number;readonly loot:LootOption651;
}
/** CellFinder.TryFindRandomCellNearTheCenterOfTheMapWith and CanScatterAt: a
 * standing, unroofed cell that reaches the map edge, 34 cells wide around it
 * at least 12 cells inside the map. */
function settlementCenter(map:BaseGenMap651,random:BaseRandom651):Cell {
 const least=SETTLEMENT_CORE_651.size[0],margin=SETTLEMENT_CORE_651.edgeMargin,half=Math.floor(least/2),cx=Math.floor(map.width/2),cz=Math.floor(map.height/2),longest=Math.max(map.width,map.height);
 const valid=(x:number,z:number)=>{
  const c=map.index(x,z);if(!map.standable(c)||map.roof[c]||!map.reachesEdge(c))return false;
  return x-half>=margin&&z-half>=margin&&x-half+least<=map.width-margin&&z-half+least<=map.height-margin;
 };
 const found=randomCellNear651(map.width,map.height,{x:cx,z:cz},Math.max(3,Math.min(25,Math.floor(longest/20))),random,valid);if(found)return found;
 // Core leaves such a map without a base; here the rock at the centre gives way.
 return {x:cx,z:cz};
}
function structureOf(w:World,t:BaseThing651,id:number,factionId:number):Structure {
 const {kind}=t,s:Structure={id,kind,x:t.x,z:t.z,orientation:t.orientation,footprint:'standard',...t.material!==undefined?{material:t.material}:{},factionId};
 if(t.quality)s.quality=t.quality;
 if(kind==='door')s.door=newDoorState(w.tick);
 if(isElectrical(kind))s.power=newPowerState(kind);
 if(kind==='battery')s.battery={stored:Math.floor(BATTERY_CAPACITY*(t.stored??0))};
 if(kind==='heater')s.heater=newHeaterState();
 if(kind==='mini-turret')s.turret=newMiniTurretState();
 if(kind==='mortar')s.mortar404=newMortar404();
 if(kind==='fermenting-barrel')s.fermentation={...newFermentationState265(),...t.wort?{wort:t.wort,progress:t.progress??0}:{}};
 if(isFueledBuilding(kind))s.fuel={...newBuildingFuel(kind),...t.fuelFraction!==undefined?{ticks:Math.floor(fuelLimit(kind)*t.fuelFraction)}:{}};
 if(kind==='campfire')s.bills=[];
 if(kind==='firefoam-popper')initializeFirefoamPopper290(w,s);
 return s;
}
/** GenerateQualityBaseGen, for the gear left in the rooms. */
export const baseGenQuality651=(r:BaseRandom651):WeaponQuality=>{
 if(r.value()<.3)return 'normal';const a=Math.max(r.value(),1e-7),b=r.value();
 return (['awful','poor','normal','good','excellent'] as const)[Math.trunc(Math.max(0,Math.min(4,Math.sqrt(-2*Math.log(a))*Math.sin(2*Math.PI*b)+2.5)))]!;
};
export function generateSettlementBase651(w:World,settlementId:number,factionId:number,people:number,usedRects:Rect651[],random:WorldGenerationRandom):SettlementBase651 {
 const settlement=w.worldFactions?.settlements.find(s=>s.id===settlementId&&s.factionId===factionId),faction=w.worldFactions?.factions.find(f=>f.id===factionId);
 if(!isSchema263OrLater(Number(w.schemaVersion))||!settlement||!faction||factionId===w.worldFactions!.playerFactionId||w.site?.revision!==3||w.pawns.length||w.jobs.length||w.packed.length||w.worldMaps?.sites.some(s=>s.map?.tiles===w.tiles))throw Error('A foreign settlement needs its own unpublished map');
 if(!Number.isInteger(people)||people<0||people>256)throw Error('Settlement group size out of range');
 const r=new BaseRandom651(random),map=new BaseGenMap651(w),center=settlementCenter(map,r),[least,most]=SETTLEMENT_CORE_651.size,sx=r.inclusive(least,most),sz=r.inclusive(least,most);
 const rect=map.clip(rect651(center.x-Math.floor(sx/2),center.z-Math.floor(sz/2),sx,sz)),tech=WORLD_FACTION_TECH_LEVEL_259[faction.def],seed=random.integerValue()>>>0;
 const plan=new SettlementBaseGen651(map,seed,tech,outdoorTemperature(w),people).run(rect);
 let nextId=w.nextId;const structures:Structure[]=[],ids=new Map<BaseThing651,number>(),piles:MaterialPile[]=[],plants:Resource[]=[];
 for(const t of map.things)if(t.alive&&!t.source){ids.set(t,nextId);structures.push(structureOf(w,t,nextId++,factionId));}
 for(const [c,item] of [...map.items].sort((a,b)=>a[0]-b[0])){
  const x=c%w.width;piles.push({id:nextId++,kind:ITEM_DEFINITIONS[item.item].kind,item:item.item,quantity:item.quantity,owner:{type:'ground',x,z:(c-x)/w.width},...freshRot(item.item,w.tick),forbidden:true});
 }
 // SymbolResolver_LootScatter: last, on standable indoor cells without an item.
 const lootRandom=new BaseRandom651(new WorldGenerationRandom(combineWorldSeed(seed,SETTLEMENT_SEED_PART_651))),loot=drawSettlementLoot651(tech,SETTLEMENT_CORE_651.lootMarketValue,lootRandom,()=>baseGenQuality651(lootRandom),Number(w.schemaVersion));
 const posts=new Set(plan.crews.map(c=>c.cell)),cells=[...map.cells(rect)].filter(c=>!map.hasItem(c)&&map.takesItem(c)&&map.standable(c)&&!map.outdoors(c)&&!posts.has(c)&&!map.door(c)),units=[...loot.units];
 while(cells.length&&units.length){
  const at=lootRandom.below(cells.length),c=cells[at]!;cells[at]=cells[cells.length-1]!;cells.pop();const unit=units.splice(lootRandom.below(units.length),1)[0]!,x=c%w.width;
  piles.push(lootPile651(unit,{x,z:(c-x)/w.width},nextId++,w.tick,Number(w.schemaVersion),w.seed));
 }
 for(const [c,p] of [...map.plants].sort((a,b)=>a[0]-b[0])){
  const x=c%w.width,plant:Resource={id:nextId++,kind:p.kind,x,z:(c-x)/w.width,amount:PLANT_DEFINITIONS[p.kind].yield,growth:p.growth,growthTick:w.tick};
  if(w.climate)plant.plantLife=createPlantLife(w,plant);plants.push(plant);
 }
 if(!Number.isSafeInteger(nextId))throw Error('Settlement identities exhausted');
 // Publication: the plan is complete, nothing below can refuse.
 for(const c of map.changed)w.tiles[c]=map.tiles[c]!;invalidateTerrainJournal(w.tiles);
 if(map.removedStructures.size)w.structures=w.structures.filter(s=>!map.removedStructures.has(s));
 if(map.removedPiles.size)w.piles=w.piles.filter(p=>!map.removedPiles.has(p.id));
 if(map.removedResources.size)w.resources=w.resources.filter(p=>!map.removedResources.has(p.id));
 w.structures.push(...structures);appendPileEntries(w.piles,...piles);w.resources=[...w.resources,...plants];w.nextId=nextId;
 w.roofing??={constructed:[],build:[],remove:[],cursor:0};
 w.roofing.constructed=[...new Set([...w.roofing.constructed,...map.newRoofs])].sort((a,b)=>a-b);
 usedRects.push(rect);
 return {rect,center:{x:rect.minX+Math.floor(sx/2),z:rect.minZ+Math.floor(sz/2)},structureIds:structures.map(s=>s.id),groupCells:plan.groupCells,mortars:plan.crews.filter(c=>ids.has(c.mortar)).map(c=>({structureId:ids.get(c.mortar)!,cell:c.cell})),counts:plan.counts,edgeDefenseWidth:plan.edgeDefenseWidth,loot:loot.option};
}
