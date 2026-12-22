import {notices659} from './notices-659.ts';
import {firePosition} from './fire-rules.ts';
import {scareAnimal} from './wildlife-health.ts';
import {animalCarrier} from './animal-rest-state.ts';
import {effectiveCore297} from './core-phase-297.ts';
import type {Cell,World} from './types.ts';

/* JobGiver_AnimalFlee, FleeUtility.FleeLargeFireJob (schema 659): a wild animal
 * runs from a large fire, read by the constant think tree every 30 ticks. */
export const FLEE_FIRES_659=60,FLEE_FIRE_RADIUS_659=20,FLEE_FIRE_NEAR_659=10;

/** Nothing is read while fewer than sixty cells of the map burn. */
export function animalsFleeFire659(world:World):void {
  const fires=world.fires?.items;
  if(!fires||fires.length<FLEE_FIRES_659||!world.wildlife||!notices659(world))return;
  let cells:Cell[]|undefined;
  for(const animal of world.wildlife.animals){
    if((world.tick+animal.id)%3!==0||animal.domestic||animal.flee||animal.manhunter||animal.confusion||animal.burning||animal.traderCarrier390
      ||animal.state==='dead'||animal.state==='downed'||animal.state==='sleeping'||animalCarrier(world,animal.id))continue;
    cells??=fires.flatMap(f=>firePosition(world,f)??[]);
    let count=0,closest:Cell|undefined,best=Infinity;
    for(const cell of cells){
      const square=(cell.x-animal.x)**2+(cell.z-animal.z)**2;
      if(square>FLEE_FIRE_RADIUS_659**2)continue;
      count++;if(square<best){best=square;closest=cell;}
    }
    if(closest&&count>=FLEE_FIRES_659&&best<=FLEE_FIRE_NEAR_659**2)scareAnimal(world,animal,closest,effectiveCore297(world));
  }
}
