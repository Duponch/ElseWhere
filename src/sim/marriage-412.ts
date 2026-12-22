import {gatheringLetter659} from './notices-659.ts';
import {appendMarriageTale412} from './history-407.ts';
import {footprintCells} from './definitions.ts';
import {blockedCells,cellIndex} from './pathfinding.ts';
import {candidateAccess} from './candidate-access.ts';
import {isRoofed} from './roof-rules.ts';
import {allowedAreaReason} from './allowed-area-state.ts';
import {gatherActive,isGatherSpot} from './recreation-space.ts';
import {calendarTick} from './calendar.ts';
import {perceivedWeather} from './weather.ts';
import {outdoorTemperature} from './temperature.ts';
import {captureStandability} from './furniture-travel.ts';
import {hourOfDay} from './schedule.ts';
import {replaceRelationshipLinks,transitionDirectPartners499} from './relationship-runtime.ts';
import {addRomanceMemory} from './romance-memories.ts';
import {marriedThoughts620} from './romance-thoughts-620.ts';
import {partyArea292,partyCells292} from './party-space-292.ts';
import {partyBusy292,partyCapable292,partyCivil292,partyDanger292,partyRoll292} from './party-rules-292.ts';
import type {PartyActive292,PartyState292} from './party-state-292.ts';
import type {RoomTopology} from './room-topology.ts';
import {COMPLETE_DIRECT_RELATIONS_SCHEMA_499,type RelationshipLink} from './relationship-state.ts';
import {MARRIAGE_NAME_SCHEMA_506,applyWeddingSurname506} from './marriage-name-506.ts';
import type {Cell,Pawn,World} from './types.ts';

export const WEDDING_WAIT_CORE_412=5000, WEDDING_VOWS_CORE_412=2500, WEDDING_RECEPTION_CORE_412=7500, WEDDING_TIMEOUT_CORE_412=120000;
const CHECK_CORE=1017, CHANCE=-Math.expm1(-CHECK_CORE/120000);
const noReservations:ReadonlySet<number>=new Set();
const noEngagements:readonly RelationshipLink[]=[];
const engagementCache=new WeakMap<RelationshipLink[],RelationshipLink[]>();

function engagements(world:World):readonly RelationshipLink[] {
 const links=world.relationships?.links;
 if(!links?.length)return noEngagements;
 let result=engagementCache.get(links);
 if(!result){result=links.filter(link=>link.kind==='fiance');engagementCache.set(links,result);}
 return result;
}

function weddingCells(world:World,wedded:readonly [Pawn,Pawn],state:PartyState292,topology:RoomTopology):readonly [Cell,Cell]|undefined {
 const [first,second]=wedded,blocked=blockedCells(world);
 const firstAccess=candidateAccess(world,first,blocked,noReservations,true),secondAccess=candidateAccess(world,second,blocked,noReservations,true);
 if(!firstAccess.has(cellIndex(world,second.x,second.z)))return;
 const standable=captureStandability(world),temperature=outdoorTemperature(world);
 const fairWeather=!['rain','snow','thunderstorm','rainy-thunderstorm'].includes(perceivedWeather(world))&&temperature>=0&&temperature<=35;
 const valid=(cells:readonly [Cell,Cell])=>{
  const [a,b]=cells;
  return standable(a)&&standable(b)&&partyArea292(world,a,b,topology)&&(fairWeather||isRoofed(world,cellIndex(world,a.x,a.z)))
   &&firstAccess.has(cellIndex(world,a.x,a.z))&&secondAccess.has(cellIndex(world,b.x,b.z))
   &&cells.every(c=>!allowedAreaReason(world,first,c)&&!allowedAreaReason(world,second,c));
 };
 const markers=world.structures.filter(s=>s.kind==='marriage-spot')
  .map(s=>footprintCells(s) as [Cell,Cell]).filter(valid);
 if(markers.length){
  const roll=partyRoll292(state.rng);state.rng=roll.rng;return markers[Math.floor(roll.value*markers.length)];
 }
 const gathering=world.structures.filter(s=>isGatherSpot(s)&&gatherActive(s));
 for(const origin of [...gathering,first]){
  for(const a of partyCells292(origin)){
   const cells=[a,{x:a.x-1,z:a.z}] as const;
   const room=topology.at(a.x,a.z);
   if(room?.kind==='space'&&(room.touchesMapEdge||room.cellCount>=10)&&valid(cells))return cells;
  }
 }
}

export function tryStartMarriage412(world:World,state:PartyState292,rooms:()=>RoomTopology):boolean {
 if(world.schemaVersion<412||state.active)return false;
 const now=world.tick*10;
 for(const link of engagements(world)){
  if(now-link.recordedAt*10<=600000||(now+link.aId)%CHECK_CORE>=10)continue;
  const roll=partyRoll292(state.rng);state.rng=roll.rng;if(roll.value>=CHANCE)continue;
  const first=world.pawns.find(p=>p.id===link.aId),second=world.pawns.find(p=>p.id===link.bId);
  if(!first||!second||!partyCapable292(world,first,undefined,true,false)||!partyCapable292(world,second,undefined,true,false)
   ||partyBusy292(first)||partyBusy292(second))continue;
  const hour=hourOfDay(calendarTick(world)),civilians=world.pawns.filter(partyCivil292);
  if(hour<5||hour>16||civilians.filter(p=>p.draft).length*2>=civilians.length||partyDanger292(world)!=='None')continue;
  const places=weddingCells(world,[first,second],state,rooms());if(!places)continue;
  const [site,secondCell]=places;
  const priorPartyStartCore=state.lastStartedAtCore;
  state.lastStartedAtCore=now;
  state.active={startedAtCore:now,advancedAtCore:now,durationCore:WEDDING_TIMEOUT_CORE_412,
   organizerId:first.id,site,members:[],wedding412:{partnerId:second.id,secondCell,contactCore:0,...priorPartyStartCore!==undefined?{priorPartyStartCore}:{}}};
  world.events.push({tick:world.tick,type:'need',message:`${first.name} et ${second.name} préparent leur mariage.`});
  if(world.events.length>80)world.events.splice(0,world.events.length-80);
  gatheringLetter659(world,first,second);
  return true;
 }
 return false;
}

export function weddingLink412(world:World,party:PartyActive292):boolean {
 const second=party.wedding412!.partnerId;
 return engagements(world).some(l=>l.aId===Math.min(party.organizerId,second)&&l.bId===Math.max(party.organizerId,second));
}

export function weddingPosition412(party:PartyActive292,pawnId:number):Cell|undefined {
 const wedding=party.wedding412;
 if(!wedding||wedding.marriedAtCore!==undefined)return;
 if(pawnId===party.organizerId)return party.site;
 if(pawnId===wedding.partnerId)return wedding.secondCell;
}

export function completeWedding412(world:World,party:PartyActive292,people:ReadonlyMap<number,Pawn>,present:ReadonlySet<number>):void {
 const wedding=party.wedding412!,first=people.get(party.organizerId)!,second=people.get(wedding.partnerId)!;
 const a=Math.min(first.id,second.id),b=Math.max(first.id,second.id);
 if(world.schemaVersion>=COMPLETE_DIRECT_RELATIONS_SCHEMA_499){
  if(!transitionDirectPartners499(world,a,b,['fiance','ex-spouse'],'spouse'))return;
 }else{
  const links=(world.relationships?.links??[]).filter(l=>!(l.aId===a&&l.bId===b&&(l.kind==='fiance'||l.kind==='ex-spouse')));
  if(!replaceRelationshipLinks(world,[...links,{kind:'spouse',aId:a,bId:b,recordedAt:world.tick}]))return;
 }
 wedding.marriedAtCore=world.tick*10;
 if(world.schemaVersion>=MARRIAGE_NAME_SCHEMA_506)applyWeddingSurname506(first,second);
 addRomanceMemory(first,second.id,'newlywed',world.tick);
 addRomanceMemory(second,first.id,'newlywed',world.tick);
 marriedThoughts620(world,first,second);
 for(const id of present){
  if(id===first.id||id===second.id)continue;
  const guest=people.get(id);if(guest)addRomanceMemory(guest,first.id,'wedding-guest',world.tick);
 }
 appendMarriageTale412(world,first,second);
 world.events.push({tick:world.tick,type:'need',message:`${first.name} et ${second.name} viennent de se marier.`});
 if(world.events.length>80)world.events.splice(0,world.events.length-80);
}
