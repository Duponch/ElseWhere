import {isAnimalBedKind440} from '../../sim/animal-bed-kinds-440.ts';
import {bedSlotCell,pawnBedPlace660} from '../../sim/bed-slots.ts';
import {isDoubleBedKind} from '../../sim/bed-kinds.ts';
import {rescueBedAvailable} from '../../sim/medical-beds.ts';
import {blockedCells,hasReachableCell,interactionGoals,reachableCells} from '../../sim/pathfinding.ts';
import {validateRescues} from '../../sim/rescue-save.ts';
import {validateAnimalRest} from '../../sim/animal-rest-save.ts';
import {equippedWeapon} from '../../sim/equipment-rules.ts';
import {dropIncapacitatedEquipment} from '../../sim/equipment-state.ts';
import type {BedSlot,Cell,Pawn} from '../../sim/types.ts';
import type {ImportContext} from './convert.ts';
import {readThing,referencedThingId,type RwsMap,type RwsThing} from './rws-save.ts';
import {items,text,type XmlNode} from './xml.ts';

/** Core JobDriver_TakeToBed jumps over pickup only when CarryTracker already
 * owns the exact targetA Pawn. Its missing spawn coordinate is the carrier. */
export function rescuePassengerFromRws418(carrier:XmlNode):RwsThing|undefined {
  if(text(carrier,'jobs/curJob/def')!=='Rescue')return;
  const wanted=referencedThingId(text(carrier,'jobs/curJob/targetA'));
  if(!wanted)return;
  for(const entry of items(carrier,'carryTracker/innerContainer/innerList')){
    if(entry.attrs?.Class!=='Pawn')continue;
    const body=readThing(entry);
    if(body.id===wanted&&text(entry,'healthTracker/healthState')!=='Dead')return body;
  }
}

export function mapWithRescuePassengers418(map:RwsMap):RwsMap {
  let additions:RwsThing[]|undefined;
  for(const carrier of map.things){
    if(carrier.cls!=='Pawn'||carrier.def!=='Human'||!carrier.pos)continue;
    const passenger=rescuePassengerFromRws418(carrier.node);
    if(!passenger||map.things.some(t=>t.id===passenger.id)||additions?.some(t=>t.id===passenger.id))continue;
    (additions??=[]).push({...passenger,pos:carrier.pos});
  }
  return additions?{...map,things:[...map.things,...additions]}:map;
}

type BoundRescue={ok:true;detail:string}|{ok:false;reason:string};
const refused=(reason:string):BoundRescue=>({ok:false,reason});

export function bindImportedRescue418(ctx:ImportContext,actor:Pawn,node:XmlNode,job:XmlNode,toil:number|undefined,forced:boolean):BoundRescue {
  const w=ctx.w,owned=rescuePassengerFromRws418(node),carry=!!owned;
  const ref=(key:string)=>ctx.thingIds.get(referencedThingId(text(job,key))??'');
  const patientId=ref('targetA'),bed=w.structures.find(s=>s.id===ref('targetB'));
  if(patientId===undefined||!bed||!carry&&toil!==undefined&&toil>=6)return refused('Patient, couchage ou portage de sauvetage non représenté.');
  const human=w.pawns.find(p=>p.id===patientId),animal=w.wildlife?.animals.find(a=>a.id===patientId);
  const patient=human??animal;
  if(!patient||patient===actor||patient.state!=='downed'||patient.health?.death)return refused('Le patient original ne peut pas reprendre ce sauvetage.');
  let bedSlot:BedSlot|undefined,dest:Cell=bed;
  if(human){
    if(isDoubleBedKind(bed.kind)){
      const preferred=pawnBedPlace660(human,bed);
      bedSlot=([preferred,0,1] as const).find(slot=>slot!==undefined&&rescueBedAvailable(w,bed,human,actor.id,false,slot));
      if(bedSlot===undefined)return refused('Aucune place disponible dans le lit de sauvetage original.');
      const cell=bedSlotCell(bed,bedSlot);
      if(!cell)return refused('Case du lit de sauvetage non représentée.');
      dest=cell;
    }else if(!rescueBedAvailable(w,bed,human,actor.id))return refused('Le lit de sauvetage original n’est plus disponible.');
  }else if(!isAnimalBedKind440(bed.kind)||!animal?.domestic)return refused('Couchage animal ou propriété du patient incompatible.');
  const grid=blockedCells(w),stops=new Set([dest.z*w.width+dest.x]),pickup=carry?undefined:interactionGoals(w,[patient]);
  const reach=reachableCells(w,actor,grid,new Set(),undefined,pickup?[pickup,stops]:[stops]);
  if(!hasReachableCell(reach,dest.z*w.width+dest.x)||pickup&&![...pickup].some(i=>hasReachableCell(reach,i)))
    return refused('Le sauvetage ne peut pas atteindre ses cibles sur la carte convertie.');

  const prevActor={...actor},prevPatient={...patient};
  Object.assign(actor,{path:[],moveCooldown:0,motion:null,state:'moving'});
  const phase=carry?'carry':'approach';
  if(human){
    actor.rescue={patientId,bedId:bed.id,phase,...bedSlot===undefined?{}:{bedSlot}};
    if(forced)actor.orders={...actor.orders,active:'rescue'};
    if(carry){Object.assign(human,{x:actor.x,z:actor.z,path:[],motion:null,moveCooldown:0,need:null});delete human.medicalSleep;}
  }else if(animal){
    actor.animalRescue={animalId:patientId,spotId:bed.id,phase,...forced?{forced:true as const}:{}};
    if(carry){Object.assign(animal,{x:actor.x,z:actor.z,path:[]});delete animal.motion;delete animal.animalRest;}
  }
  const errors=human?validateRescues(w):validateAnimalRest(w,w.schemaVersion);
  if(errors.length){
    delete actor.rescue;delete actor.animalRescue;
    Object.assign(actor,prevActor);Object.assign(patient,prevPatient);
    return refused(errors.join(' '));
  }
  if(human&&equippedWeapon(w,human)){
    if(carry)human.equipmentDropPending=true;
    else dropIncapacitatedEquipment(w,human);
  }
  return {ok:true,detail:carry?'Patient réel encore porté, couchage original réservé et trajet recalculé.':'Patient et couchage originaux réservés avant la prise en charge.'};
}
