import {isPlant} from './plants.ts';
import {damageResource} from './thing-damage.ts';
import {resourceMaxHp} from './thing-damage-rules.ts';
import type {Cell,World} from './types.ts';
/** GenSpawn.WipeExistingThings, mode Vanish: a hive or a glow pod fills part
 * of its cell, so the plant below disappears, without harvest nor stump. */
export function wipePlantBelow256(world:World,cell:Cell):boolean {
 const plant=world.resources.find(r=>r.x===cell.x&&r.z===cell.z&&(isPlant(r)||r.kind==='tree'));
 return !!plant&&damageResource(world,plant,resourceMaxHp(plant),'replacement');
}
