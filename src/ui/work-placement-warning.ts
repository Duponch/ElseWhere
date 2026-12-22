import {buildingLabels} from './building-labels';
import {ROOM_ROLE_LABEL} from '../sim/room-role';
import {tailoringTemperatureFactor} from '../sim/crafting-quality';
import {temperatureAt} from '../sim/temperature';
import {buildingUseCell} from '../sim/building-use-cell';
import {WorkEnvironmentCache,workTableRole} from '../sim/work-environment';
import type {Cell,StructureKind,World} from '../sim/types';

/** The kinds carrying PlaceWorker_ReportWorkSpeedPenalties: every work table
 * but the campfire and the crematorium, which work anywhere the same. */
const reported=(kind:StructureKind):boolean=>workTableRole(kind)!==undefined||kind==='crafting-spot'||kind==='butcher-spot'||kind==='butcher-table';
/** PlaceWorker_ReportWorkSpeedPenalties.PostPlace: what will slow the work at a
 * bench placed here, or nothing. Read once per placement. */
export function workPlacementWarning(world:World,kind:StructureKind,cell:Cell):string|undefined {
  if(!reported(kind)||!buildingUseCell({...cell,kind,orientation:0}))return;
  const room=new WorkEnvironmentCache().read(world).room(cell),reasons:string[]=[],role=workTableRole(kind);
  if(room?.psychologicallyOutdoors)reasons.push('à l’extérieur');
  if(tailoringTemperatureFactor(temperatureAt(world,cell))<1)reasons.push('mauvaise température');
  if(role&&room&&!room.psychologicallyOutdoors&&room.role!==role&&room.roleIfPlaced(kind)!==role)reasons.push(`hors d’une pièce « ${ROOM_ROLE_LABEL[role]} »`);
  if(!reasons.length)return;
  return `${buildingLabels[kind]} : le travail y sera plus lent (${reasons.join(', ')}).`;
}
