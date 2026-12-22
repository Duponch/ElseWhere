/** Schema 658: a flight that attacks a settlement or a site lands on its map
 * by drop, at the edge or in the middle, as TransportersArrivalAction_
 * AttackSettlement and _VisitSite do through PawnsArrivalModeWorker_EdgeDrop
 * and _CenterDrop.TravellingTransportersArrived. The centre is the raid one
 * (DropCellFinder.FindRaidDropCenterDistant, TryFindRaidDropCenterClose) seen
 * from the owner of the place, then each pod takes its own cell near it.
 * Core 1.6 facts, rewritten here. */
import {footprintCells} from './definitions.ts';
import {captureStandability} from './furniture-travel.ts';
import {furnitureSlot} from './furniture-haul-rules.ts';
import {dropSpotNear333,raidDropCenterClose333,raidDropCenterDistant333,RaidArrivalSpace333} from './raid-arrival-333.ts';
import {raidRandom} from './raid-state.ts';
import type {PodDropMode658} from './transport-flight-409.ts';
import type {Cell,MaterialPile,Pawn,World} from './types.ts';
import type {PackedFurniture} from './furniture-rules.ts';

/** The pods of a flight waiting for its map: how they fall, and what each
 * holds (people, animals, loose piles and packed buildings by identity). */
export interface PendingDrop658 {mode:PodDropMode658;pods:number[][]}
export function validPendingDrop658(value:unknown,plain:(v:unknown)=>v is Record<string,unknown>):value is PendingDrop658 {
  if(!plain(value)||Object.keys(value).length!==2||value.mode!=='edge'&&value.mode!=='center'||!Array.isArray(value.pods)||!value.pods.length||value.pods.length>64)return false;
  const all=value.pods.flat() as unknown[];
  return value.pods.every(p=>Array.isArray(p)&&p.length>0)&&all.every(i=>typeof i==='number'&&Number.isSafeInteger(i)&&i>0)&&new Set(all).size===all.length;
}

/** The same search as a raid on the colony, with the people and the buildings
 * of the faction that owns the place as its hosts; without an owner, Core
 * asks for the player's own, of which there is none on a new map. */
class HostDropSpace658 extends RaidArrivalSpace333 {
  private readonly factionId:number|null;
  private reachable?:Uint8Array;
  private hostPoints?:Cell[];
  constructor(w:World,factionId:number|null){super(w);this.factionId=factionId;}
  override hosts():Pawn[] {
    return this.factionId===null?[]:this.w.pawns.filter(p=>p.worldAffiliation259?.factionId===this.factionId&&p.state!=='dead'&&!p.prisoner);
  }
  hostBuildings():Cell[] {return this.factionId===null?[]:this.w.structures.filter(s=>s.factionId===this.factionId);}
  override colonyPoints():Cell[] {return this.hostPoints??=[...this.hosts(),...this.hostBuildings()];}
  /** Reachability.CanReachFactionBase: from the hosts, a touch of their
   * buildings, or the map edge, doors open. */
  override colonyReach():Uint8Array {
    if(this.reachable)return this.reachable;
    const {width,height}=this.w,reach=this.reachable=new Uint8Array(width*height),queue:number[]=[];
    const start=(x:number,z:number)=>{if(x<0||z<0||x>=width||z>=height)return;const i=z*width+x;if(!reach[i]&&this.passable(i)){reach[i]=1;queue.push(i);}};
    for(const p of this.hosts())start(p.x,p.z);
    for(const s of this.w.structures)if(this.factionId!==null&&s.factionId===this.factionId)for(const c of footprintCells(s))
      for(let dz=-1;dz<=1;dz++)for(let dx=-1;dx<=1;dx++)start(c.x+dx,c.z+dz);
    for(let x=0;x<width;x++){start(x,0);start(x,height-1);}
    for(let z=0;z<height;z++){start(0,z);start(width-1,z);}
    for(let head=0;head<queue.length;head++){const i=queue[head]!,x=i%width,z=Math.floor(i/width);start(x,z-1);start(x+1,z);start(x,z+1);start(x-1,z);}
    return reach;
  }
}

/** RCellFinder.TryFindRandomCellNearTheCenterOfTheMapWith: thirty tries in a
 * square that grows by half from a twentieth of the map (3 to 25 cells). */
function nearCenter658(space:RaidArrivalSpace333,draw:()=>number):Cell|undefined {
  const w=space.w,cx=Math.floor(w.width/2),cz=Math.floor(w.height/2);
  for(let radius=Math.max(3,Math.min(25,Math.floor(Math.max(w.width,w.height)/20)));;radius=Math.floor(radius*1.5)){
    const x0=Math.max(0,cx-radius),x1=Math.min(w.width-1,cx+radius),z0=Math.max(0,cz-radius),z1=Math.min(w.height-1,cz+radius);
    for(let tries=0;tries<30;tries++){
      const c={x:x0+Math.floor(draw()*(x1-x0+1)),z:z0+Math.floor(draw()*(z1-z0+1))},i=c.z*w.width+c.x;
      if(space.canDrop(i,true,true)&&!space.fogged(i)&&space.standable(c))return c;
    }
    if(radius>w.width*2&&radius>w.height*2)return;
  }
}
/** PawnsArrivalModeWorker_CenterDrop falls back on the edge search. */
export function podDropCenter658(w:World,mode:PodDropMode658,factionId:number|null,random:{rng:number}):Cell {
  const space=new HostDropSpace658(w,factionId),draw=()=>raidRandom(random);
  if(mode==='center'){
    if(factionId===null){const cell=nearCenter658(space,draw);if(cell)return cell;}
    else if(space.hosts().length){const cell=raidDropCenterClose333(space,random);if(cell)return cell;}
    else{
      for(const building of space.hostBuildings()){const cell=dropSpotNear333(space,building,random,new Set());if(cell&&!space.fogged(cell.z*w.width+cell.x))return cell;}
      const cell=nearCenter658(space,draw);if(cell)return cell;
    }
  }
  return raidDropCenterDistant333(space,random);
}

export interface PodDropPlan658 {rng:number;pods:Cell[];positions:Map<number,Cell>;ground:Map<number,Cell>}
/** Every cell before anything is written: a cell for each pod, then the
 * people and animals around their own pod, then its goods on the floor. A
 * good without room stays in its bearer's inventory. */
export function planPodDrop658(w:World,drop:PendingDrop658,actors:readonly number[],piles:readonly MaterialPile[],packed:readonly PackedFurniture[],factionId:number|null,rng:number):PodDropPlan658|null {
  const random={rng},center=podDropCenter658(w,drop.mode,factionId,random);
  const space=new HostDropSpace658(w,factionId),used=new Set<number>(),pods:Cell[]=[];
  for(let i=0;i<drop.pods.length;i++){
    const cell=dropSpotNear333(space,center,random,used,true,false);if(!cell)return null;
    used.add(cell.z*w.width+cell.x);pods.push(cell);
  }
  const stand=captureStandability(w),key=(c:Cell)=>c.z*w.width+c.x;
  const taken=new Set([...w.pawns,...w.wildlife?.animals??[],...w.mechanoids??[]].filter(p=>p.state!=='dead').map(key));
  const floor=new Set(w.piles.flatMap(p=>p.owner.type==='ground'?[key(p.owner)]:[]));
  const around=(anchor:Cell)=>{const cells:Cell[]=[];
    for(let d=0;d<=12;d++)for(let dz=-d;dz<=d;dz++)for(const dx of d===Math.abs(dz)?[0]:[-(d-Math.abs(dz)),d-Math.abs(dz)]){
      const c={x:anchor.x+dx,z:anchor.z+dz};
      if(c.x>=0&&c.z>=0&&c.x<w.width&&c.z<w.height&&stand(c)&&!space.fogged(key(c)))cells.push(c);
    }
    return cells;};
  const positions=new Map<number,Cell>(),ground=new Map<number,Cell>(),inPod=new Map(drop.pods.flatMap((list,pod)=>list.map(id=>[id,pod] as const)));
  const cells=pods.map(around);
  for(const id of actors){
    const cell=cells[inPod.get(id)??0]!.find(c=>!taken.has(key(c)));if(!cell)return null;
    taken.add(key(cell));positions.set(id,cell);
  }
  for(const pile of piles){
    const pod=inPod.get(pile.id),cell=pod===undefined?undefined:cells[pod]!.find(c=>!floor.has(key(c)));
    if(cell){floor.add(key(cell));ground.set(pile.id,cell);}
  }
  for(const pack of packed){
    const pod=inPod.get(pack.building.id),cell=pod===undefined?undefined:cells[pod]!.find(c=>!floor.has(key(c))&&furnitureSlot(w,c));
    if(cell){floor.add(key(cell));ground.set(pack.building.id,cell);}
  }
  return {rng:random.rng,pods,positions,ground};
}
