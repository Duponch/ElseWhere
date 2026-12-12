import {groupAnimalPreparation,groupAnimalReason256} from './group-animal-formation-256.ts';
import {groupHumanHandler257} from './group-human-admission-257.ts';
import {animalBody} from './wildlife-health.ts';
import {pawnWorldGroup} from './world-map-context.ts';
import type {PreparingGroup} from './group-capture.ts';
import type {Pawn,World} from './types.ts';
import type {WildAnimal} from './wildlife-state.ts';

/** Schema 584: an animal of a forming caravan that fights, flees, is stunned,
 * burns or is tended does not end the formation; Core keeps it in the lord
 * (LordJob_FormAndSendCaravan) while its own job runs, and the formation
 * waits for it. A downed one is carried, as Core's
 * LordToil_PrepareCaravan_GatherDownedPawns carries every downed member to
 * the exit. Absent, dead, manhunting, leaving or foreign animals still end it.
 * Adaptation: Core leaves behind a pawn downed after its gathering step and
 * more than 7 cells from the exit; Elsewhere carries every downed animal, as
 * it carries every downed colonist since schema 567. */
export const ANIMAL_FORMATION_SCHEMA_584=584;
export const isAnimalFormation584=(version:unknown):boolean=>Number(version)>=ANIMAL_FORMATION_SCHEMA_584;

export function animalFormationHold584(w:World,a:WildAnimal|undefined):'ok'|'wait'|'cancel' {
 if(!a)return 'cancel';
 if(!groupAnimalReason256(w,a,true))return 'ok';
 // A slaughter designation never ends by itself: the slaughter job cannot
 // claim an animal held by the formation, so it cancels as before 584.
 if(!w.wildlife?.animals.includes(a)||!a.domestic||a.state==='dead'||a.health?.death||a.manhunter||a.exiting||a.exitFlight||a.domestic.slaughter)return 'cancel';
 const held=groupAnimalPreparation(w,a.id);if(held&&held.group!==w.group)return 'cancel';
 return 'wait';
}
/** A lead line whose animal can no longer walk becomes a carry line, kept by
 * its handler when that handler carries nobody, else given to the least busy
 * free member. False: no member can carry it, the caller cancels as before. */
export function carryDownedAnimals584(w:World,g:PreparingGroup):boolean {
 const lines=g.animalPreparation?.lines;if(!lines)return true;
 for(const line of lines){
  if(line.mode!=='lead')continue;
  const a=w.wildlife?.animals.find(x=>x.id===line.animalId);
  if(!a||a.state!=='downed'&&animalBody(a).capacities.moving>0)continue;
  const busy=new Set<number>([...lines.filter(l=>l.mode==='carry').map(l=>l.handlerId),...(g.humanPreparation?.passengers??[]).flatMap(r=>[r.carrierId,r.pawnId])]);
  const handlers=g.memberIds.map(id=>w.pawns.find(p=>p.id===id)).filter((p):p is Pawn=>!!p&&groupHumanHandler257(p)&&!busy.has(p.id));
  if(!handlers.length)return false;
  const load=(p:Pawn)=>lines.filter(l=>l.handlerId===p.id).length;
  const chosen=handlers.find(p=>p.id===line.handlerId)??handlers.slice().sort((x,y)=>load(x)-load(y)||x.id-y.id)[0]!;
  line.mode='carry';line.gathered=false;line.handlerId=chosen.id;a.path=[];releasePackAnimal584(g,a.id);
 }
 return true;
}
/** JobDriver_PrepareCaravan_GatherItems.IsUsableCarrier refuses a downed or
 * burning pack animal; FindCarrier then leaves the item with its hauler. A
 * pack not yet handed to this animal stays with the member that loads it. */
export function releasePackAnimal584(g:PreparingGroup,animalId:number):void {
 const manifest=g.bedrollLoading&&'manifest'in g.bedrollLoading?g.bedrollLoading.manifest:undefined;
 for(const row of manifest??[])if(row.animalCarrierId===animalId&&!row.deliveredToAnimal){delete row.animalCarrierId;delete row.handoffReadyCore;}
}
/** The carry line of the animal this member holds in its arms, if any. */
export function groupAnimalCarriedBy584(w:World,id:number):{animalId:number}|undefined {
 const g=pawnWorldGroup(w,id)?.state??w.group;if(!g||!('manifest'in g))return;
 return g.animalPreparation?.lines.find(l=>l.mode==='carry'&&l.gathered&&l.handlerId===id);
}
