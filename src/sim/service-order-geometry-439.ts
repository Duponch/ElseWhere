import {isAncientCasket256,ancientCasketInteraction256} from './ancient-casket-state-256.ts';
import {isPlayerCasket271,cryptosleepInteraction271} from './cryptosleep-state-271.ts';
import {isShipCasket277} from './ship-casket-state-277.ts';
import {shipCasketInteraction277} from './ship-casket-geometry-277.ts';
import {cookingSpot} from './cooking-bills.ts';
import {footprintCells} from './definitions.ts';
import {canStandAt} from './furniture-travel.ts';
import {isPassageDoor} from './door-rules.ts';
import type {World,Structure,Cell} from './types.ts';

/** ThingUtility.InteractionCellWhenAt, in reflected local map coordinates.
 * Explicit interaction cells keep their existing local physical geometry. */
export function serviceInteraction439(w:World,s:Structure):Cell{
 if(isAncientCasket256(s))return ancientCasketInteraction256(s);
 if(isPlayerCasket271(s))return cryptosleepInteraction271(s);
 if(isShipCasket277(s))return shipCasketInteraction277(s,s.orientation);
 if(s.kind==='fueled-stove'||s.kind==='fueled-smithy')return cookingSpot(s);
 const cells=footprintCells(s),candidates:Cell[]=[];
 if(cells.length===1){for(const [dx,dz]of [[0,-1],[1,0],[0,1],[-1,0],[1,1],[1,-1],[-1,-1],[-1,1]] as const)candidates.push({x:s.x+dx,z:s.z+dz});}
 else {
  const left=Math.min(...cells.map(c=>c.x))-1,right=Math.max(...cells.map(c=>c.x))+1,top=Math.min(...cells.map(c=>c.z))-1,bottom=Math.max(...cells.map(c=>c.z))+1;
  for(let x=left;x<=right;x++)candidates.push({x,z:bottom});
  for(let z=bottom-1;z>=top;z--)candidates.push({x:right,z});
  for(let x=right-1;x>=left;x--)candidates.push({x,z:top});
  for(let z=top+1;z<bottom;z++)candidates.push({x:left,z});
 }
 const legal=(c:Cell)=>c.x>=0&&c.z>=0&&c.x<w.width&&c.z<w.height&&canStandAt(w,c);
 return candidates.find(c=>legal(c)&&!w.structures.some(t=>isPassageDoor(t.kind)&&t.x===c.x&&t.z===c.z))??candidates.find(legal)??{x:s.x,z:s.z};
}
