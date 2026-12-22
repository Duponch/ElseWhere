import {addActorObstacles} from './combat-navigation.ts';
import type {Cell,Pawn,World} from './types.ts';

/** A walk of a few cells around a person, for the small jobs of the constant
 * think tree: one bounded flood in a square, no share of the search budget. */
export interface NearRoutes659 {to(cell:Cell):Cell[]|undefined}
export function nearRoutes659(world:World,p:Pawn,blocked:Uint8Array,radius:number):NearRoutes659 {
  const {width,height}=world,grid=blocked.slice(),start=p.z*width+p.x,from=new Map<number,number>([[start,-1]]);
  addActorObstacles(world,p,grid);
  const x0=Math.max(0,p.x-radius),x1=Math.min(width-1,p.x+radius),z0=Math.max(0,p.z-radius),z1=Math.min(height-1,p.z+radius);
  for(let queue=[start];queue.length;){
    const next:number[]=[];
    for(const index of queue){
      const x=index%width,z=(index-x)/width;
      for(const [dx,dz] of [[0,1],[1,0],[0,-1],[-1,0],[1,1],[1,-1],[-1,-1],[-1,1]] as const){
        const nx=x+dx,nz=z+dz,to=nz*width+nx;
        if(nx<x0||nx>x1||nz<z0||nz>z1||from.has(to)||grid[to]||dx&&dz&&(grid[z*width+nx]||grid[nz*width+x]))continue;
        from.set(to,index);next.push(to);
      }
    }
    queue=next;
  }
  return {to(cell){
    let at=cell.z*width+cell.x;if(!from.has(at))return;
    const path:Cell[]=[];
    while(at!==start){path.push({x:at%width,z:Math.floor(at/width)});at=from.get(at)!;}
    return path.reverse();
  }};
}
