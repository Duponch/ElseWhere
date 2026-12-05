import {isRoomDoor} from './door-rules.ts';
import {blockedCells,canStep,canStopAt,interactionGoals,reachableCells,routeToCell} from './pathfinding.ts';
import {prisonRoom} from './prison-space.ts';
import type {RoomTopology} from './room-topology.ts';
import type {PrisonBreakSource547} from './prison-break-rws-547.ts';
import type {Cell,Pawn,World} from './types.ts';

export const PRISON_BREAK_LORD_SCHEMA_538=538;
export interface PrisonBreakLord538 {
 id:number;
 startedAt:number;
 initiatorId:number|null;
 memberIds:number[];
 sapperId:number|null;
 phase:'gather'|'escape'|'exit';
 gathering:Cell;
 exit:Cell;
 rwsSource547?:PrisonBreakSource547;
}

const EMPTY:ReadonlySet<number>=new Set();
const distanceSquared=(a:Cell,b:Cell)=>(a.x-b.x)**2+(a.z-b.z)**2;
const physicalCell=(world:World,pawn:Pawn)=>pawn.motion&&pawn.motion.end>world.tick?pawn.motion.from:pawn;

/** PassDoors is a planning view. Every committed move still asks the
 * ordinary movement and door owners for permission and real contact. */
export function prisonPlanningReach538(world:World){
 const grid=blockedCells(world,true);
 return ({x,z}:Cell,goals?:ReadonlySet<number>)=>reachableCells(world,{x,z},grid,EMPTY,goals);
}

export function preparePrisonBreakLord538(world:World,topology:RoomTopology,initiator:Pawn,members:readonly Pawn[],sapperId:number|null,random:()=>number):PrisonBreakLord538|undefined {
 if(!Number.isSafeInteger(world.nextId+1))return;
 const origin=physicalCell(world,members[0]!),reach=prisonPlanningReach538(world)(origin);
 let exit:Cell|undefined,path:Cell[]|null=null;
 for(let attempt=0;attempt<40;attempt++){
  const cell={x:Math.floor(random()*world.width),z:Math.floor(random()*world.height)};
  const side=Math.floor(random()*4);
  if(side<2)cell.x=side===0?0:world.width-1;
  else cell.z=side===2?0:world.height-1;
  if(!canStopAt(world,cell,reach))continue;
  path=routeToCell(world,cell,reach);
  if(path){exit=cell;break;}
 }
 if(!exit||!path)return;
 let gathering:Cell={x:origin.x,z:origin.z};
 const closed=blockedCells(world,true);
 for(const door of world.structures)if(isRoomDoor(door.kind)&&!door.door?.open)closed[door.z*world.width+door.x]=1;
 for(const position of [...path].reverse()){
  const room=topology.at(position.x,position.z);
  if(room?.kind!=='space'||prisonRoom(world,position,topology)||(!room.touchesMapEdge&&room.cellCount<5))continue;
  const visited=new Set([position.z*world.width+position.x]),nearby=[position];
  for(let index=0;index<nearby.length;index++){
   const current=nearby[index]!;
   for(let dz=-1;dz<=1;dz++)for(let dx=-1;dx<=1;dx++){
    const cell={x:current.x+dx,z:current.z+dz},key=cell.z*world.width+cell.x;
    if(visited.has(key)||distanceSquared(position,cell)>9||!canStep(world,current,cell,closed,EMPTY))continue;
    visited.add(key);nearby.push(cell);
   }
  }
  const standable=nearby.filter(cell=>canStopAt(world,cell));
  gathering=standable.length?standable[Math.floor(random()*standable.length)]!:position;
 }
 return {id:world.nextId,startedAt:world.tick,initiatorId:initiator.id,memberIds:members.map(p=>p.id),sapperId,phase:'gather',gathering,exit};
}

export function prisonBreakLordFor538(world:World,pawn:Pawn):PrisonBreakLord538|undefined {
 const id=pawn.prisoner?.breakout?.active?.lordId538;
 return id===undefined?undefined:world.prisonBreakLords538?.find(lord=>lord.id===id);
}

function changePhase(lord:PrisonBreakLord538,members:readonly Pawn[],phase:PrisonBreakLord538['phase']):void {
 lord.phase=phase;
 for(const pawn of members)if(!pawn.melee?.order){
  pawn.path=[];pawn.planCooldown=0;delete pawn.prisoner!.escape;
 }
}

export function removePrisonBreakMember538(world:World,pawn:Pawn):void {
 const lord=prisonBreakLordFor538(world,pawn)??world.prisonBreakLords538?.find(owner=>owner.memberIds.includes(pawn.id));
 if(!lord)return;
 lord.memberIds=lord.memberIds.filter(id=>id!==pawn.id);
 if(!lord.memberIds.length){
  world.prisonBreakLords538=world.prisonBreakLords538!.filter(other=>other!==lord);
  if(!world.prisonBreakLords538.length)delete world.prisonBreakLords538;
 }else if(lord.phase==='gather'){
  changePhase(lord,world.pawns.filter(p=>lord.memberIds.includes(p.id)),'escape');
 }
}

export function advancePrisonBreakLords538(world:World):void {
 const lords=world.prisonBreakLords538;
 if(!lords||Math.floor(world.tick*10/205)===Math.floor((world.tick-1)*10/205))return;
 const members=new Map(world.pawns.map(pawn=>[pawn.id,pawn]));
 let reach:ReturnType<typeof prisonPlanningReach538>|undefined;
 for(const lord of lords){
  if(lord.phase==='exit')continue;
  const gathering=lord.phase==='gather',target=gathering?lord.gathering:lord.exit,radius=gathering?10:14;
  const pawns=lord.memberIds.map(id=>members.get(id)!).filter(Boolean);
  const goals=interactionGoals(world,[target]);
  if(pawns.length!==lord.memberIds.length||!pawns.every(pawn=>{
   const origin=physicalCell(world,pawn);
   if(distanceSquared(origin,target)>radius**2)return false;
   const field=(reach??=prisonPlanningReach538(world))(origin,goals);
   return [...goals].some(cell=>Number.isFinite(field.costs[cell]));
  }))continue;
  changePhase(lord,pawns,gathering?'escape':'exit');
 }
}

export function prisonBreakDuty538(world:World,pawn:Pawn,lord:PrisonBreakLord538):{target:Cell;radius:number} {
 if(lord.phase==='gather')return {target:lord.gathering,radius:0};
 const leaderId=lord.sapperId!==null&&lord.memberIds.includes(lord.sapperId)?lord.sapperId:lord.memberIds[0]!;
 const leader=leaderId===pawn.id?undefined:world.pawns.find(candidate=>candidate.id===leaderId);
 return leader?{target:physicalCell(world,leader),radius:10}:{target:lord.exit,radius:0};
}
