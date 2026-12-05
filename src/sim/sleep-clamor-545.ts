import {isColonist} from './affiliation.ts';
import {footprintCells} from './definitions.ts';
import {isPassageDoor} from './door-rules.ts';
import {pawnBody} from './health-rules.ts';
import {gainMoodPoolMemory350,MOOD_POOL_MEMORIES_350} from './mood-pool-memories-350.ts';
import {blockedCells} from './pathfinding.ts';
import {buildRegionMap,regionMapFor,regionTraversal} from './regions.ts';
import {filteredStructures} from './structure-navigation.ts';
import {memoryExpiry271} from './suspended-memory-271.ts';
import type {Pawn,Structure,World} from './types.ts';

/** Create the acoustic topology only if an actual clamor has a nearby
 * recipient. The geometry is shared for one physical pass, door state is live. */
export function captureFootstepSound545(w:World){
 const doors=new Map<number,Structure>();
 const structures=filteredStructures(w,'passage-doors',s=>isPassageDoor(s.kind));
 for(const s of structures)for(const c of footprintCells(s))doors.set(c.z*w.width+c.x,s);
 const grid=blockedCells(w,true);
 const map=doors.size===structures.length?regionMapFor(w,grid):buildRegionMap(w.width,w.height,grid,doors.keys());
 return {doors,map};
}

function previousClamor(p:Pawn):number {
 if(p.lastSleepClamorCore545!==undefined)return p.lastSleepClamorCore545;
 let last=0;
 for(const memory of p.roomMemories??[])if(memory.kind==='sleep-disturbed'){
  last=Math.max(last,(memoryExpiry271(memory,memory.expiresAt)-MOOD_POOL_MEMORIES_350['sleep-disturbed'].duration)*10);
 }
 return last;
}

/** Pawn_PathFollower emits on the first arrival and every twelve further
 * arrivals, even when nobody hears. Movement adds a thought without waking. */
export function footstepArrival545(w:World,mover:Pawn,core:number,sound:()=>ReturnType<typeof captureFootstepSound545>):boolean {
 const steps=(mover.stepsUntilClamor545??0)-1;
 mover.stepsUntilClamor545=steps>0?steps:12;
 if(steps>0||mover.state==='dead')return false;
 let topology:ReturnType<typeof captureFootstepSound545>|undefined,walk:ReturnType<typeof regionTraversal>|undefined;
 let hasBond:boolean|undefined,changed=false;
 for(const listener of w.pawns){
  if(listener===mover||listener.state==='dead'||listener.state==='downed'||listener.state!=='sleeping'&&!listener.medicalSleep||
   !isColonist(listener)||listener.prisoner||listener.visitor||listener.health?.death||listener.cryptosleepHeldAt271!==undefined||listener.shipCryptosleepHeldAt277!==undefined)continue;
  const distance=(listener.x-mover.x)**2+(listener.z-mover.z)**2;
  if(distance>49||core-previousClamor(listener)<300)continue;
  const hearing=Math.fround(Math.max(0,Math.min(1,pawnBody(listener).capacities.hearing))),radius=Math.fround(7*hearing);
  if(hearing<=0||distance>Math.fround(radius*radius))continue;
  hasBond??=w.wildlife?.animals.some(animal=>animal.startingPet?.bondedPawnId===mover.id)??false;
  if(hasBond)return false;
  if(w.relationships?.links.some(link=>(link.kind==='lover'||link.kind==='fiance'||link.kind==='spouse')&&
   (link.aId===mover.id&&link.bId===listener.id||link.aId===listener.id&&link.bId===mover.id)))continue;
  topology??=sound();const {map,doors}=topology;
  const origin=mover.z*w.width+mover.x,root=map.regionOf[origin]!,target=map.regionOf[listener.z*w.width+listener.x]!;
  if(root<0||target<0)continue;
  if(root!==target){
   walk??=regionTraversal(map,origin,region=>region===root||map.doorCell[region]!<0||!!doors.get(map.doorCell[region]!)?.door?.open);
   if(walk.position[target]!<0||walk.countedBefore[target]!>=15)continue;
  }
  listener.lastSleepClamorCore545=core;
  gainMoodPoolMemory350(listener,'sleep-disturbed',w.tick);
  changed=true;
 }
 return changed;
}
