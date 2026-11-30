import {plantCellOrder256} from './wild-plant-generation-math-256.ts';
import {surfaceTileHash} from './world-site-geography.ts';
import type {World} from './types.ts';

const ranksByMap=new WeakMap<World,Uint32Array>();

/** Core MapCellsInRandomOrder. Invert the shuffle only on a map with a
 * deteriorating stump, so each due stump reads its rank in constant time. */
function stumpRanks408(world:World):Uint32Array {
  const cached=ranksByMap.get(world);
  if(cached)return cached;
  const seed=world.planet?.revision===3?world.planet.generationSeed:world.seed;
  const tile=world.site?.revision===3?surfaceTileHash(world.site.tileId):0;
  const {cells}=plantCellOrder256(world.width*world.height,seed,tile);
  const ranks=new Uint32Array(cells.length);
  for(let i=0;i<cells.length;i++)ranks[cells[i]!]=i;
  ranksByMap.set(world,ranks);
  return ranks;
}

/** Core SteadyEnvironmentEffectsTick visits ceil(area × .0006) slots
 * each Core tick. Count only the visits in the due plant's elapsed window. */
export function stumpChecks408(world:World,cell:number,endCore:number,elapsedCore:number):number {
  if(elapsedCore<=0)return 0;
  const area=world.width*world.height,rank=stumpRanks408(world)[cell]!;
  const slots=Math.ceil(Math.fround(area*Math.fround(.0006)));
  const offset=slots*(endCore%area)-1-rank;
  return Math.floor(offset/area)-Math.floor((offset-slots*elapsedCore)/area);
}
