import {effectiveCore297} from './core-phase-297.ts';
import {ROCKET_SWARM_414} from './rocket-swarm-content-414.ts';
import {isWoodTorch} from './wall-torch-413.ts';
import {FOAM_TURRET_FUEL_406} from './foam-turret-content-406.ts';
import {structureFamily379} from './structure-family-379.ts';
import { weatherRainRate } from './weather.ts';
import { isRoofed } from './roof-rules.ts';
import { deconstructionReserved } from './deconstruction-rules.ts';
import { isCookingOrder } from './order-types.ts';
import { reservedDestination } from './materials.ts';
import { targetBuildingPlayerUse263 } from './world-target-building-263.ts';
import type { Structure, World } from './types.ts';

/** Integer reserve units per physical fuel item; appliance rates remain distinct. */
import {POD_FUEL_CAPACITY_409} from './transport-pod-content-409.ts';

export const FUEL_UNIT_TICKS = 600;
export const WOOD_BURN_TICKS = FUEL_UNIT_TICKS;
export const fuelItem = (kind:unknown):'wood'|'chemfuel' => kind==='chemfuel-generator'||kind==='foam-turret'||kind==='pod-launcher'||kind==='rocket-swarm-turret'?'chemfuel':'wood';
export const CAMPFIRE_CAPACITY = 20 * WOOD_BURN_TICKS;
export const PASSIVE_COOLER_CAPACITY = 50 * WOOD_BURN_TICKS;
export const isFueledBuilding = (kind:unknown):boolean => kind==='rocket-swarm-turret'||kind==='fueled-smithy'||isWoodTorch(kind)||kind==='campfire'||kind==='passive-cooler'||kind==='wood-generator'||kind==='chemfuel-generator'||kind==='fueled-stove'||kind==='foam-turret'||kind==='pod-launcher';
const hasTimedFuel=(kind:unknown):boolean=>kind!=='pod-launcher'&&kind!=='rocket-swarm-turret'&&isFueledBuilding(kind);
export const fuelFillPerItem=(kind:unknown):number=>kind==='foam-turret'?FOAM_TURRET_FUEL_406.refill:FUEL_UNIT_TICKS;
export const fuelLimit = (kind:unknown):number => kind==='rocket-swarm-turret'?ROCKET_SWARM_414.capacity:kind==='pod-launcher'?POD_FUEL_CAPACITY_409*FUEL_UNIT_TICKS: kind==='foam-turret'?FOAM_TURRET_FUEL_406.capacity:kind==='chemfuel-generator'?30*FUEL_UNIT_TICKS:kind==='wood-generator'?75*WOOD_BURN_TICKS:kind==='fueled-smithy'||kind==='fueled-stove'||kind==='passive-cooler'?PASSIVE_COOLER_CAPACITY:kind==='wall-torch'?15*WOOD_BURN_TICKS:kind==='torch-lamp'||kind==='campfire'?CAMPFIRE_CAPACITY:0;
export const newBuildingFuel = (kind:Structure['kind']):FuelState => ({ticks:kind==='pod-launcher'||kind==='wood-generator'||kind==='chemfuel-generator'||kind==='fueled-stove'||kind==='fueled-smithy'?0:fuelLimit(kind),burned:0,autoRefuel:true,...isWoodTorch(kind)||kind==='wood-generator'||kind==='chemfuel-generator'?{burnRemainder:0}:{}});
export function refuelable(world:World,id:number):Structure|undefined {return world.structures.find(s=>s.id===id&&isFueledBuilding(s.kind));}
export const AUTO_REFUEL_THRESHOLD = .3;
export const REFUEL_WORK_TICKS = 24;
export interface FuelState { targetTicks409?:number;burnRemainder?:number; ticks: number; burned: number; autoRefuel: boolean }
export function newCampfireFuel(): FuelState { return {ticks:CAMPFIRE_CAPACITY,burned:0,autoRefuel:true}; }
export function campfire(world: World, id: number): Structure | undefined {
  return world.structures.find(s => s.id === id && s.kind === 'campfire');
}
/** Waiting refuels reserve the workstation as well as their fuel. */
export function fuelStationReserved(world: World, id: number, exceptPawn?: number): boolean {
  if(deconstructionReserved(world,id,exceptPawn))return true;
  for(const p of world.pawns) {
    if(p.id!==exceptPawn&&(p.cooking?.stationId===id||p.haul?.destination.type==='fuel'&&p.haul.destination.structureId===id))return true;
    for(const task of p.orders?.queue??[])if(typeof task!=='number'&&(isCookingOrder(task)?task.cooking.stationId===id:task.destination.type==='fuel'&&task.destination.structureId===id))return true;
  }
  return false;
}
/** Core CompRefuelable can spend the final fuel item to top off a fractional tank. */
export function refuelUnitsRemaining409(kind:Structure['kind'],fuel:FuelState):number {
  const missing=((kind==='pod-launcher'?fuel.targetTicks409??fuelLimit(kind):fuelLimit(kind))-fuel.ticks)/fuelFillPerItem(kind);
  return Math.max(0,(kind==='pod-launcher'||kind==='wall-torch')?Math.ceil(missing):Math.floor(missing));
}
export function fuelCapacity(world: World, id: number, exceptPawn?: number, forced=false): number {
  const fire=refuelable(world,id);
  if(world.service439?.some(d=>d.kind==='eject-fuel'&&d.targetId===id))return 0;
  if (!fire?.fuel ||fire.rocketSwarm414&&(fire.rocketSwarm414.order||effectiveCore297(world)<(fire.rocketSwarm414.cooldownUntilCore??0))|| !forced&&(fire.power?.switchOn===false||world.jobs.some(j=>j.flick?.structureId===id)) || !forced&&!fire.fuel.autoRefuel || fuelStationReserved(world,id,exceptPawn)) return 0;
  // Whole physical fuel items only: never silently discard a fractional refill overflow.
  return Math.max(0,refuelUnitsRemaining409(fire.kind,fire.fuel)-reservedDestination(world,{type:'fuel',structureId:id},exceptPawn));
}
export function wantsFuel(world: World, fire: Structure): boolean {
  return !fire.rocketSwarm414?.order&&isFueledBuilding(fire.kind) && targetBuildingPlayerUse263(world,fire) && !!fire.fuel?.autoRefuel && fire.fuel.ticks <= fuelLimit(fire.kind)*(fire.kind==='pod-launcher'||fire.kind==='rocket-swarm-turret'?1:fire.kind==='foam-turret'?FOAM_TURRET_FUEL_406.autoThreshold:AUTO_REFUEL_THRESHOLD) && fuelCapacity(world,fire.id)>0;
}
/** Reports a torch going dark, so an already captured decision light can be retired. */
export function burnFuel(world: World): boolean {
  let torchExtinguished=false;
  // RainRate includes snowfall; compute once, then use the current roof at each torch.
  const wet=weatherRainRate(world)>.4;
  for (const fire of structureFamily379(world,'fuel-continuous-buildings',hasTimedFuel)) if (hasTimedFuel(fire.kind) && fire.kind!=='fueled-stove'&&fire.kind!=='fueled-smithy'&&fire.kind!=='foam-turret' && fire.fuel && fire.fuel.ticks>0 && fire.power?.switchOn!==false&&!fire.breakdown) {
    const f=fire.fuel;let amount=1;
    if(isWoodTorch(fire.kind)){const total=(f.burnRemainder??0)+(wet&&!isRoofed(world,fire.z*world.width+fire.x)?19:1);amount=Math.floor(total/5);f.burnRemainder=total%5;}
    else if(fire.kind==='wood-generator'){const total=(f.burnRemainder??0)+11;amount=Math.floor(total/5);f.burnRemainder=total%5;}
    else if(fire.kind==='chemfuel-generator'){const total=(f.burnRemainder??0)+9;amount=Math.floor(total/20);f.burnRemainder=total%20;}
    amount=Math.min(amount,f.ticks);f.ticks-=amount;f.burned+=amount;
    if((isWoodTorch(fire.kind)||fire.kind==='wood-generator'||fire.kind==='chemfuel-generator')&&!f.ticks){f.burnRemainder=0;if(isWoodTorch(fire.kind))torchExtinguished=true;if(fire.power)fire.power.on=false;}
  }
  return torchExtinguished;
}
/** Usage-only consumers: stove160 and smithy80 wood per6000 local work
 * ticks. The final partial reserve grants only its corresponding work. */
export function consumeCookingFuel(station:Structure):number {
  if(station.kind!=='fueled-stove'&&station.kind!=='fueled-smithy')return 1;
  const fuel=station.fuel;if(!fuel)return 0;
  const rate=station.kind==='fueled-smithy'?8:16,amount=Math.min(rate,fuel.ticks);fuel.ticks-=amount;fuel.burned+=amount;
  return amount/rate;
}
