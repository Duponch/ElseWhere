import type {Job,Structure,World} from '../sim/types';
import {constructionMaterials,type ConstructionMaterial} from '../sim/construction-materials';
import {isConstruction} from '../sim/construction-rules';
import {furnitureObject} from '../sim/furniture-rules';
import type {Tool} from '../ui/layout';
import {architectToolAvailable} from '../ui/architect-availability';
import {toolDefinitions} from './native-catalog';

export interface BuildCopy346 {tool:Tool;material?:ConstructionMaterial}

/** Core Building.GetGizmos adds BuildCopyCommandUtility.BuildCopyCommand(def,
 * Stuff): the same Architect designator is selected, but only when it is
 * visible (FindAllowedDesignator, mustBeVisible: research done), with the
 * building's stuff when the def is made from stuff. The rotation is not
 * copied. Presentation only: no command, the placement keeps every rule. */
export function buildCopy346(world:World,structure:Structure):BuildCopy346|undefined {
  return buildableCopy(world,structure.kind,structure.material);
}

/** Blueprint_Build, Blueprint_Install and Frame.GetGizmos use exactly the
 * same Core BuildCopyCommand: the future buildable and its chosen stuff,
 * never a duplicate of the job, its progress, orientation or reservations. */
export function buildCopyJob346(world:World,job:Job):BuildCopy346|undefined {
  if(!isConstruction(job))return;
  if(job.kind==='lay-floor')return job.floor&&buildableCopy(world,job.floor);
  if(job.kind==='install'){
    const packed=job.furniture&&furnitureObject(world,job.furniture.structureId);
    return packed&&buildableCopy(world,packed.kind,packed.material);
  }
  return buildableCopy(world,job.kind,job.material);
}

function buildableCopy(world:World,kind:string,stuff:ConstructionMaterial|undefined=undefined):BuildCopy346|undefined {
  const definition=toolDefinitions.find(tool=>tool.id===kind&&tool.category!=='orders'&&tool.category!=='zones');
  if(!definition||!architectToolAvailable(world,definition.id))return;
  const materials=constructionMaterials(kind);
  const material=materials.length>1&&stuff&&materials.includes(stuff)?stuff:undefined;
  return {tool:definition.id,...material?{material}:{}};
}
