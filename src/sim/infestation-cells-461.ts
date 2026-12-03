import type {World,Cell} from './types.ts';
import {captureHiveClosewalk256} from './cave-hive-closewalk-256.ts';
import {roofKindAt} from './roof-rules.ts';
import {foggedCell256} from './exploration-state-256.ts';
import {TemperatureView} from './temperature.ts';
import {sharedLightEnvironmentCache} from './light-environment.ts';
import {caveRadialPattern256} from './local-cave-radial-256.ts';
import {isCaveHiveKind256} from './cave-hive-state-256.ts';
import {infestationTunnelAt461,type InfestationWorld461} from './infestation-state-461.ts';

const F=Math.fround,CARDINAL=[[0,1],[1,0],[0,-1],[-1,0]] as const;
const clamp=(v:number)=>Math.min(1,Math.max(0,v));
const inverse=(a:number,b:number,v:number)=>F(clamp(F(F(v-a)/F(b-a))));
function dijkstra(starts:readonly number[],size:number,neighbours:(at:number)=>readonly {id:number;distance:number}[]):Float32Array {
 const distances=new Float32Array(size);distances.fill(Infinity);
 const heap:{id:number;distance:number}[]=[];
 const push=(id:number,distance:number)=>{let i=heap.length;heap.push({id,distance});while(i>0){const parent=(i-1)>>1;if(heap[parent]!.distance<=distance)break;heap[i]=heap[parent]!;i=parent;}heap[i]={id,distance};};
 const pop=()=>{const result=heap[0]!,last=heap.pop()!;if(heap.length){let i=0;while(i*2+1<heap.length){let child=i*2+1;if(child+1<heap.length&&heap[child+1]!.distance<heap[child]!.distance)child++;if(heap[child]!.distance>=last.distance)break;heap[i]=heap[child]!;i=child;}heap[i]=last;}return result;};
 for(const id of starts)if(distances[id]!==0){distances[id]=0;push(id,0);}
 while(heap.length){const current=pop();if(current.distance!==distances[current.id])continue;for(const edge of neighbours(current.id)){const distance=F(current.distance+edge.distance);if(distance<distances[edge.id]!){distances[edge.id]=distance;push(edge.id,distance);}}}
 return distances;
}

/** Called only when the storyteller tests an actual infestation opportunity.
 * It reads the existing twelve-cell native regions and real map fields once.
 * No cell grid is retained by the simulation or recomputed on idle ticks. */
export function captureInfestationCells461(w:InfestationWorld461){
 const capture=captureHiveClosewalk256(w),{physical,regions,regionAt}=capture.reach,n=w.width*w.height;
 const valid=(x:number,z:number)=>x>=0&&z>=0&&x<w.width&&z<w.height;
 const next=(at:number,diagonal=false)=>{const x=at%w.width,z=Math.floor(at/w.width),out:{id:number;distance:number}[]=[];
  for(let dz=-1;dz<=1;dz++)for(let dx=-1;dx<=1;dx++)if((dx||dz)&&(diagonal||!dx||!dz)&&valid(x+dx,z+dz))out.push({id:(z+dz)*w.width+x+dx,distance:dx&&dz?F(1.4142135):1});return out;};
 const noRoof=(at:number)=>physical.normalWalkable(at)&&!physical.roofed(at)&&next(at).every(e=>!physical.roofed(e.id));
 const unroofed=new Set<number>();for(let at=0;at<n;at++){const r=regionAt(at);if(r&&noRoof(at))unroofed.add(r.id);}
 const centre=(id:number)=>{const b=regions[id]!.bounds;return {x:Math.floor((b.minX+b.maxX)/2),z:Math.floor((b.minZ+b.maxZ)/2)};};
 const regionDistance=dijkstra([...unroofed],regions.length,id=>{const a=centre(id);return regions[id]!.links.map(other=>{const b=centre(other);return {id:other,distance:F(Math.sqrt((a.x-b.x)**2+(a.z-b.z)**2))};});});
 const player=w.worldFactions?.playerFactionId;
 const buildings=w.structures.filter(s=>!isCaveHiveKind256(s.kind)&&s.kind!=='hidden-conduit'&&(s.factionId===undefined||s.factionId===player));
 const colony=dijkstra(buildings.map(s=>s.z*w.width+s.x),n,id=>next(id,true));
 const closed=new Uint16Array(n),queue=new Int32Array(n);
 for(let root=0;root<n;root++)if(!closed[root]&&physical.normalWalkable(root)){let head=0,tail=1;queue[0]=root;closed[root]=1;while(head<tail){const at=queue[head++]!;for(const edge of next(at))if(!closed[edge.id]&&physical.normalWalkable(edge.id)){closed[edge.id]=1;queue[tail++]=edge.id;}}for(let i=0;i<tail;i++)closed[queue[i]!]=Math.min(255,tail);}
 const blocked=new Set<number>();for(const p of [...w.pawns,...w.wildlife?.animals??[],...w.mechanoids??[]])blocked.add(p.z*w.width+p.x);
 for(const s of w.structures)if(s.kind==='insect-hive')blocked.add(s.z*w.width+s.x);
 for(const t of w.infestation461?.tunnels??[])blocked.add(t.z*w.width+t.x);
 const temperatures=new TemperatureView(w),light=sharedLightEnvironmentCache(w).read(w),radial=caveRadialPattern256(20).offsets;
 const straight=(at:number,roof:boolean)=>{const x=at%w.width,z=Math.floor(at/w.width),distances:number[]=[];
  for(const [dx,dz] of CARDINAL){let distance=0;for(;;distance++){const nx=x+dx*distance,nz=z+dz*distance;if(!valid(nx,nz)){distance=roof?2147483647:distance;break;}const cell=nz*w.width+nx;if(roof?noRoof(cell):!physical.normalWalkable(cell))break;}distances.push(distance);}
  if(roof){const distance=Math.min(...distances);return distance===2147483647?w.width:distance;}distances.sort((a,b)=>b-a);return distances[1]!;};
 const score=(at:number):number=>{
  if(at<0||at>=n||Math.trunc(colony[at]!)>30||!physical.normalWalkable(at)||foggedCell256(w,at)||blocked.has(at)||roofKindAt(w,at)!=='natural-thick'||closed[at]!<2)return 0;
  const region=regionAt(at);if(!region)return 0;
  const cell={x:at%w.width,z:Math.floor(at/w.width)},temperature=temperatures.at(w,cell);if(temperature< -17)return 0;
  let mountain=0,count=0;for(let i=0;i<700;i+=10){const [dx,dz]=radial[i]!,x=cell.x+dx,z=cell.z+dz;if(!valid(x,z))continue;const near=z*w.width+x;mountain=F(mountain+(w.tiles[near]!.terrain==='rock'?1:roofKindAt(w,near)==='natural-thick'?.5:0));count++;}
  mountain=F(mountain/count);if(mountain<F(.17))return 0;
  const distance=straight(at,true),traversal=regionDistance[region.id]!,depth=F(Number.isFinite(traversal)?Math.min(traversal,F(distance*4)):F(distance*F(1.15)));
  let value=F(Math.pow(depth,F(1.55)));value=F(value*inverse(0,12,distance));value=F(value*F(1-Math.min(F(straight(at,false)/11),F(.6))));value=F(value*mountain);
  value=F(value*F(1+F(F(.18-1)*F(light.lightAt(cell)))));value=F(value*inverse(-17,-7,temperature));value=F(Math.pow(value,F(1.2)));
  return value<F(7.5)?0:value;
 };
 const candidates:{cell:number;score:number}[]=[];for(let z=0;z<w.height;z++)for(let x=0;x<w.width;x++){const cell=z*w.width+x,value=score(cell);if(value>0)candidates.push({cell,score:value});}
 return {score,candidates,physical,canAdmit:(cell:number)=>!physical.edifice(cell)&&!infestationTunnelAt461(w,{x:cell%w.width,z:Math.floor(cell/w.width)})};
}

export function chooseInfestationCell461(w:InfestationWorld461,random:()=>number,capture=captureInfestationCells461(w)):number|undefined {
 if(!capture.candidates.length)return;
 let ticket=random()*capture.candidates.reduce((n,c)=>n+c.score,0);
 let selected=capture.candidates.at(-1)!.cell;for(const row of capture.candidates){ticket-=row.score;if(ticket<0){selected=row.cell;break;}}
 const origin={x:selected%w.width,z:Math.floor(selected/w.width)},radial=caveRadialPattern256(2);
 for(let i=0;i<radial.count;i++){const [dx,dz]=radial.offsets[i]!,x=origin.x+dx,z=origin.z+dz;if(x<0||z<0||x>=w.width||z>=w.height)continue;const cell=z*w.width+x;if(capture.score(cell)>0&&capture.canAdmit(cell))return cell;}
 return selected;
}
