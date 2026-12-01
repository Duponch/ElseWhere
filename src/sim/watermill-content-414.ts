import type {Cell,Orientation} from './types.ts';

/** Core WatermillGenerator, CompPowerPlantWater and its placement worker. */
export const WATERMILL_414={power:1100,sharedPower:330,researchPoints:700} as const;
type WatermillPosition=Cell&{orientation?:Orientation};
const vectors=[[0,1],[1,0],[0,-1],[-1,0]] as const;
function oriented(cell:WatermillPosition,along:number,side:number):Cell {
  const [dx,dz]=vectors[cell.orientation??0]!;
  return {x:cell.x+along*dx+side*dz,z:cell.z+along*dz-side*dx};
}
export function watermillFootprint414(mill:WatermillPosition):Cell[] {
  const cells:Cell[]=[];
  for(let along=-2;along<=3;along++)for(let side=-2;side<=2;side++)cells.push(oriented(mill,along,side));
  return cells;
}
export function watermillFootprintContains414(mill:WatermillPosition,cell:Cell):boolean {
  const [dx,dz]=vectors[mill.orientation??0]!,x=cell.x-mill.x,z=cell.z-mill.z;
  const along=x*dx+z*dz,side=x*dz-z*dx;
  return along>=-2&&along<=3&&side>=-2&&side<=2;
}
export const watermillGroundCells414=(mill:WatermillPosition):Cell[]=>[-1,0].flatMap(along=>[-1,0,1].map(side=>oriented(mill,along,side)));
export const watermillWaterCells414=(mill:WatermillPosition):Cell[]=>[-2,-1,0,1,2].map(side=>oriented(mill,3,side));
export function watermillUseRect414(mill:WatermillPosition){
  const [dx,dz]=vectors[mill.orientation??0]!,center=oriented(mill,4,0);
  const xRadius=dx?3:6,zRadius=dz?3:6;
  return {left:center.x-xRadius,right:center.x+xRadius,top:center.z-zRadius,bottom:center.z+zRadius};
}
