import {animalTrainingDecayPeriodCore282,readAnimalTraining282} from './animal-training-282.ts';
import {isColonist} from './affiliation.ts';
import {trainerSkill593} from './legacy-pets-593.ts';
import type {CommandResult,Pawn,World} from './types.ts';
import type {WildAnimal} from './wildlife-state.ts';

export type AnimalMasterCommand657={type:'animal-master';animalId:number;masterId:number|null};
/** Pawn_PlayerSettings.Master: the tracker's, else the starting pet's own. */
export const animalMasterId657=(a:WildAnimal):number|undefined=>a.training?.masterId??a.startingPet?.masterId;
/** RelationsUtility.LabelWithBondInfo. */
export const masterLabel657=(p:Pick<Pawn,'id'|'name'>,a:WildAnimal):string=>a.startingPet?.bondedPawnId===p.id?`${p.name} (lien)`:p.name;
/** PawnsFinder.AllMaps_FreeColonistsSpawned, on the animal's map. */
export const masterCandidates657=(w:World):Pawn[]=>w.pawns.filter(p=>isColonist(p)&&!p.prisoner&&!p.visitor&&p.state!=='dead'&&!p.health?.death);
/** TrainableUtility.CanBeMaster: a bonded colonist always, else the handling
 * skill the species asks for. */
export function masterRefusal657(w:World,a:WildAnimal,p:Pawn):string|undefined {
 if(!masterCandidates657(w).includes(p))return `${p.name} n’est pas un colon présent sur cette carte.`;
 if(a.startingPet?.bondedPawnId===p.id)return;
 const level=p.skills.animals?.level??0,needed=trainerSkill593(a.species,w.schemaVersion);
 if(needed===undefined||level<needed)return `compétence trop faible (Animaux ${level}, ${needed??'?'} requis)`;
}
/** TrainableUtility.MasterSelectButton: only a colony animal that has learned
 * obedience has a master. The follow settings are left as they are. */
export function setAnimalMaster657(w:World,c:AnimalMasterCommand657):CommandResult {
 const no=(reason:string):CommandResult=>({ok:false,code:'invalid-command',reason}),a=w.wildlife?.animals.find(value=>value.id===c.animalId);
 if(w.schemaVersion<407||!a?.domestic||a.state==='dead'||a.health?.death)return no('Cet animal n’appartient pas à la colonie.');
 if(!readAnimalTraining282(a,'obedience').learned)return no('Cet animal doit d’abord apprendre l’obéissance.');
 if(c.masterId!==null){
  const master=w.pawns.find(p=>p.id===c.masterId);if(!master)return no('Ce colon n’est pas sur la carte.');
  const refusal=masterRefusal657(w,a,master);if(refusal)return no(refusal);
 }
 if(animalMasterId657(a)===(c.masterId??undefined))return {ok:true};
 if(!a.training){
  if(c.masterId===null){const pet={...a.startingPet!};delete pet.masterId;a.startingPet=pet;return {ok:true};}
  const now=w.tick*10,period=animalTrainingDecayPeriodCore282(a,w.schemaVersion);if(period===undefined)return no('Cette espèce ne se dresse pas.');
  a.training={revision:1,sinceCore:now,lastLocalCore:now,nextDecayCore:Math.min(a.domestic.nextDecay*10,now+period),tamenessWanted:true};
 }
 // One owner of the choice: a starting pet's record keeps its bond, not a stale master.
 if(a.startingPet?.masterId!==undefined&&a.startingPet.masterId!==c.masterId){const pet={...a.startingPet};delete pet.masterId;a.startingPet=pet;}
 if(c.masterId===null)delete a.training.masterId;else a.training.masterId=c.masterId;
 return {ok:true};
}
