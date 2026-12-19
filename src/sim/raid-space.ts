import { isBreachableBarrier } from './barriers.ts';
import { candidateAccess } from './candidate-access.ts';
import { captureStandability } from './furniture-travel.ts';
import { captureMeleePlaces } from './melee-space.ts';
import { blockedCells,routeToCell } from './pathfinding.ts';
import { isColonist,distanceSquared } from './affiliation.ts';
import { colonyReach638 } from './raid-colony-reach-638.ts';
import { roofKindAt } from './roof-rules.ts';
import { foggedCell256 } from './exploration-state-256.ts';
import { sapper638,sapperBlocker638 } from './raid-sapper-638.ts';
import type { Cell,Structure,World } from './types.ts';
import type { CandidateAccess } from './navigation-types.ts';

const EMPTY:ReadonlySet<number>=new Set();
const edge=(w:World,c:Cell)=>c.x===0||c.z===0||c.x===w.width-1||c.z===w.height-1;
export const atMapEdge=edge;
/** Cardinal strategic connectivity only. A removable wall/door may be crossed
 * in this hypothetical graph; the resulting cells are NEVER movement orders. */
function strategic(world:World,start:Cell,goals:ReadonlySet<number>):Cell[]|null {
  const hypothetical={...world,structures:world.structures.filter(s=>!isBreachableBarrier(s))},blocked=blockedCells(hypothetical),w=world.width,n=blocked.length;
  const parents=new Int32Array(n);parents.fill(-2);const queue=new Int32Array(n),origin=start.z*w+start.x;let head=0,tail=1;queue[0]=origin;parents[origin]=-1;
  while(head<tail){const i=queue[head++]!;
    if(goals.has(i)){const path:Cell[]=[];for(let j=i;j!==origin;j=parents[j]!)path.push({x:j%w,z:Math.floor(j/w)});return path.reverse();}
    const visit=(j:number)=>{if(!blocked[j]&&parents[j]===-2){parents[j]=i;queue[tail++]=j;}};
    if(i>=w)visit(i-w);if(i%w+1<w)visit(i+1);if(i+w<n)visit(i+w);if(i%w)visit(i-1);
  }return null;
}
/** Schema 638 (every game): Core's Reachability.CanReachColony for each cell
 * (raid-colony-reach-638.ts): the colony's pawns, a touch of its buildings,
 * or the largest district on the map edge. Null without a standing colonist.
 * This is connectivity only, never a route. */
export function raidColonyReach(world:World):Uint8Array|null {return colonyReach638(world);}
/** Free, standable, non-barrier edge cells connected to the colony, in map
 * order (z, then x); `border` may keep only some of them. Schema 638 (every
 * game): RCellFinder.TryFindRandomPawnEntryCell also refuses a roofed cell
 * (no Core tile mutator allows a roofed edge walk-in) and a fogged one. */
export function raidEdgeCandidates(world:World,border?:(x:number,z:number)=>boolean):Cell[]|null {
  const reached=raidColonyReach(world);if(!reached)return null;
  const stands=captureStandability(world);
  const occupied=new Set(world.pawns.flatMap(p=>[p.z*world.width+p.x,...(p.motion&&p.motion.end>world.tick?[p.motion.from.z*world.width+p.motion.from.x]:[])]));
  const barriers=new Set(world.structures.filter(isBreachableBarrier).map(s=>s.z*world.width+s.x));
  const edges:Cell[]=[];
  for(let z=0;z<world.height;z++)for(let x=0;x<world.width;x++)if(edge(world,{x,z})&&(!border||border(x,z))){const c={x,z},i=z*world.width+x;if(!occupied.has(i)&&stands(c)&&!barriers.has(i)&&reached[i]&&!roofKindAt(world,i)&&!foggedCell256(world,i))edges.push(c);}
  return edges;
}
export function raidEntries(world:World,salt:number,count:number,preferred?:Cell):Cell[]|null {
  const sameBorder=(x:number,z:number)=>!preferred||preferred.x===0&&x===0||preferred.x===world.width-1&&x===world.width-1||preferred.z===0&&z===0||preferred.z===world.height-1&&z===world.height-1;
  const edges=raidEdgeCandidates(world,sameBorder);if(!edges)return null;
  if(edges.length<count)return null;
  const first=preferred??edges[salt%edges.length]!;edges.sort((a,b)=>distanceSquared(a,first)-distanceSquared(b,first)||a.z-b.z||a.x-b.x);
  return edges.slice(0,count);
}
export interface RaidRoute { path:Cell[]; goal:Cell; barrier?:Structure;
  /** Schema 638: the natural rock JobGiver_AISapper digs (raid-sapper-638.ts),
   * `goal` being the cell before it. */
  rock?:Cell }
/** Prefer an actually accessible target before considering any destruction. */
/** `stage` (schema 581) splits the assault route as Core's AssaultColony duty
 * does: 'reach' is JobGiver_AIGotoNearestHostile only, 'breach' the later
 * JobGiver_AISapper only (the attackAllInert trash pass runs between them). */
export function raidRoute(world:World,pawn:Cell&{id:number},exiting:boolean,blocked:Uint8Array,preparedAccess?:CandidateAccess,mayBreach=true,stage?:'reach'|'breach',sapper=false):RaidRoute|null {
  const targets=world.pawns.filter(p=>isColonist(p)&&p.state!=='dead'&&p.state!=='downed').sort((a,b)=>distanceSquared(pawn,a)-distanceSquared(pawn,b)||a.id-b.id);
  const stands=captureStandability(world),goals:Cell[]=[],exitGoals:Cell[]=[];
  if(exiting){const afterBreach=mayBreach?captureStandability({...world,structures:world.structures.filter(s=>!isBreachableBarrier(s))}):undefined;for(let z=0;z<world.height;z++)for(let x=0;x<world.width;x++)if(edge(world,{x,z})){if(stands({x,z}))goals.push({x,z});if(afterBreach?.({x,z}))exitGoals.push({x,z});}goals.sort((a,b)=>distanceSquared(pawn,a)-distanceSquared(pawn,b)||a.z-b.z||a.x-b.x);}
  const places=captureMeleePlaces(world,pawn);
  const access=preparedAccess??candidateAccess(world,pawn,blocked,EMPTY);
  function reachable(candidates:Cell[]):RaidRoute|null {for(const c of candidates)if(access.has(c.z*world.width+c.x)){const path=routeToCell(world,c,access);if(path)return {path,goal:c};}return null;}
  if(exiting){const route=reachable(goals);if(route||!mayBreach)return route;}
  else if(stage!=='breach')for(const target of targets){const route=reachable(places(target));if(route)return route;}
  if(!exiting&&stage==='reach')return null;
  const strategicGoals=new Set((exiting?exitGoals:targets).map(c=>c.z*world.width+c.x));
  const plan=strategic(world,pawn,strategicGoals);
  if(!plan){
    // Schema 638: JobGiver_AISapper's PassAllDestroyableThings path also
    // crosses natural rock; its first blocker is dug from the cell before it.
    if(!sapper||exiting||stage!=='breach'||!sapper638(world.schemaVersion))return null;
    const found=sapperBlocker638(world,pawn,strategicGoals);if(!found)return null;
    if(found.structure){
      for(const place of places(found.structure))if(access.has(place.z*world.width+place.x)){const path=routeToCell(world,place,access);if(path)return {path,goal:place,barrier:found.structure};}
      return null;
    }
    const rock=found.rock!,touch=[found.before,...[[0,1],[1,0],[0,-1],[-1,0]].map(([dx,dz])=>({x:rock.x+dx!,z:rock.z+dz!}))];
    for(const c of touch)if(c.x>=0&&c.z>=0&&c.x<world.width&&c.z<world.height&&access.has(c.z*world.width+c.x)){const path=routeToCell(world,c,access);if(path)return {path,goal:c,rock:{...rock}};}
    return null;
  }
  for(const c of plan){const barrier=world.structures.find(s=>isBreachableBarrier(s)&&s.x===c.x&&s.z===c.z&&(s.kind==='wall'||!s.door?.open));if(!barrier)continue;
    for(const place of places(barrier))if(access.has(place.z*world.width+place.x)){const path=routeToCell(world,place,access);if(path)return {path,goal:place,barrier};}
    return null;
  }return null;
}
