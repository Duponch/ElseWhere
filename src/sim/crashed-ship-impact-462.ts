import {captureBombCells} from './bomb-cells.ts';
import {effectiveCore297} from './core-phase-297.ts';
import type {World} from './types.ts';
import type {ActualCrashedShip462} from './crashed-ship-state-462.ts';

/** The installed part survives its own Flame explosion. The existing radial
 * wave owns propagation, exposure, heat, real damage, fire and its deadline. */
export function impactCrashedShip462(world:World,part:ActualCrashedShip462,core=effectiveCore297(world)):boolean {
 if(world.schemaVersion<462||!world.structures.includes(part)||part.crashedShip462.landedAtCore!==core||!Number.isSafeInteger(world.nextId+1)||(world.bombWaves?.length??0)>=world.width*world.height)return false;
 const id=world.nextId++;
 (world.bombWaves??=[]).push({id,sourceId:part.id,instigatorKey:`structure:${part.id}`,center:{x:part.x,z:part.z},startedAtCore:core,advancedAtCore:core,cells:captureBombCells(world,part,5,true),nextCell:0,damagedThingKeys:[],crashedShip462:true});
 world.bombWaves.sort((a,b)=>a.id-b.id);return true;
}
