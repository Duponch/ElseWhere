import {recordTale659} from './tales-659.ts';
import {effectiveCore297} from './core-phase-297.ts';
import {cell352} from './letter-producers-352.ts';
import {isCorePhysicalSchema297} from './physical-schema-297.ts';
import {addPartyMemory292} from './party-memories-292.ts';
import {removalWritesMutable259,sealRemovalOriginal259,type MapRemovalWrite259} from './map-removal-writes-259.ts';
import type {Pawn,World} from './types.ts';
export interface PartyReleasePlan292 {readonly writes:readonly MapRemovalWrite259[];readonly people:readonly Pawn[];current():boolean;commit():void;project(pawn:Pawn):Pawn}
export function preparePartyRelease292(world:World,ids:ReadonlySet<number>,options:{finish?:boolean;death?:boolean;reason?:string}={}):PartyReleasePlan292 {
 const state=world.party292,active=state?.active,at=world.tick,version=world.schemaVersion,before=world.pawns,beforeEvents=world.events,writes:MapRemovalWrite259[]=[],people:Pawn[]=[],attended659:Pawn[]=[];let organizer659:Pawn|undefined;
 const put=(object:object,key:string,value:unknown,present=true)=>writes.push({object,key,present,...present?{value}:{}});
 if((Number(version)===292||(Number(version)===293||(Number(version)===294||(Number(version)===295||(Number(version)===296||isCorePhysicalSchema297(Number(version)))))))&&active){
  const wedding=active.wedding412;organizer659=before.find(p=>p.id===active.organizerId);
  const finish=options.finish===true||options.death===true||active.organizerJoined===true&&ids.has(active.organizerId)||!!wedding&&ids.has(wedding.partnerId);
  const remaining=active.members.filter(m=>!ids.has(m.pawnId));
  for(const member of active.members){
   if(!finish&&!ids.has(member.pawnId))continue;const pawn=before.find(p=>p.id===member.pawnId);if(!pawn)continue;people.push(pawn);
   // LordJob_Joinable_Party.ApplyOutcome: the tale of everybody who was there.
   if(finish&&!wedding&&!ids.has(pawn.id)&&pawn.state!=='dead'&&member.presentCore>0)attended659.push(pawn);
   if(finish&&!wedding&&!ids.has(pawn.id)&&pawn.state!=='dead'&&!pawn.health?.death&&pawn.cryptosleepHeldAt271===undefined&&pawn.shipCryptosleepHeldAt277===undefined&&member.presentCore>0){const draft={...pawn,...pawn.partyMemories292?{partyMemories292:pawn.partyMemories292.map(m=>({...m}))}:{}};
    addPartyMemory292(draft,Math.min(Math.fround(Math.fround(Math.fround(member.presentCore)/Math.fround(active.durationCore))+Math.fround(Math.fround(.5)/Math.fround(8))),1),at);put(pawn,'partyMemories292',draft.partyMemories292);
   }
   const task=pawn.recreation.task;if(task?.activity==='party'&&task.partyStartedAtCore===active.startedAtCore){put(pawn.recreation,'task',null);put(pawn,'path',[]);put(pawn,'planCooldown',0);put(pawn,'needCooldown',0);if(pawn.state==='recreating'||pawn.state==='moving')put(pawn,'state','idle');}
  }
  if(finish){
   const next={...state};delete next.active;
   if(wedding){if(wedding.priorPartyStartCore===undefined)delete next.lastStartedAtCore;else next.lastStartedAtCore=wedding.priorPartyStartCore;}
   const over=wedding?wedding.marriedAtCore!==undefined:effectiveCore297(world)-active.startedAtCore>=active.durationCore,later=Number(version)>=659;
   const message=!wedding?over||!later?'La fête se termine.':'La fête est interrompue.':wedding.marriedAtCore===undefined?'Le mariage est reporté.':'La réception de mariage se termine.';
   // LordJob_Joinable_Party and _MarriageCeremony: the message of the transition that ends the lord.
   const mark=later?{core659:{def:over?wedding?'PositiveEvent' as const:'SituationResolved' as const:'NegativeEvent' as const,target:cell352(active.site)}}:{};
   put(world,'party292',next);put(world,'events',[...beforeEvents,{tick:at,type:'need',message,...mark}].slice(-80));
  }else if(remaining.length!==active.members.length)put(world,'party292',{...state,active:{...active,members:remaining}});
 }
 const seal=sealRemovalOriginal259({state,people,events:beforeEvents},writes,[]);let used=false;
 const current=()=>!used&&world.tick===at&&world.schemaVersion===version&&world.pawns===before&&world.events===beforeEvents&&world.party292===state&&removalWritesMutable259(writes)&&seal(0);
 if(!removalWritesMutable259(writes)||!seal(0))throw Error('Party release recipients are not mutable');
 return {writes,people,current,project(pawn){const copy=structuredClone(pawn);for(const w of writes){const target=w.object===pawn?copy:w.object===pawn.recreation?copy.recreation:undefined;if(target){if(w.present)Reflect.set(target,w.key,structuredClone(w.value));else Reflect.deleteProperty(target,w.key);}}return copy;},
  commit(){if(!current())throw Error('Stale party release');used=true;for(const w of writes){if(w.present){if(!Reflect.set(w.object,w.key,w.value))throw Error('Admitted party write failed');}else if(!Reflect.deleteProperty(w.object,w.key))throw Error('Admitted party deletion failed');}for(const p of attended659)recordTale659(world,'AttendedParty',organizer659&&organizer659!==p?[p,organizer659]:[p]);}
 };
}

/** Compose cold release writes with the existing owner's atomic release stage. */
export function combinePartyRelease292(world:World,ids:ReadonlySet<number>,base:PartyReleasePlan292):PartyReleasePlan292 {
 const party=preparePartyRelease292(world,ids,{finish:true}),writes=[...party.writes,...base.writes];let used=false;
 const current=()=>!used&&party.current()&&base.current()&&removalWritesMutable259(writes);
 return {writes,people:[...new Set([...base.people,...party.people])],current,
  project(p){const copy=base.project(p);for(const w of party.writes){const target=w.object===p?copy:w.object===p.recreation?copy.recreation:undefined;if(target){if(w.present)Reflect.set(target,w.key,structuredClone(w.value));else Reflect.deleteProperty(target,w.key);}}return copy;},
  commit(){if(!current())throw Error('Stale composed Party release');used=true;for(const w of writes){if(w.present){if(!Reflect.set(w.object,w.key,w.value))throw Error('Admitted composed Party write failed');}else if(!Reflect.deleteProperty(w.object,w.key))throw Error('Admitted composed Party deletion failed');}}
 };
}
