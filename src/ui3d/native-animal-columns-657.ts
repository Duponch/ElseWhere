import type {Command,World} from '../sim/types';
import {TICKS_PER_DAY} from '../sim/types';
import {gestationTicks} from '../sim/animal-life';
import {animalMasterId657,masterCandidates657,masterLabel657,masterRefusal657} from '../sim/animal-master-657';
import {ANIMAL_TRAINING_LABELS_282,readAnimalTraining282,trainingRefusal282,type AnimalTrainingSkill282} from '../sim/animal-training-282';
import {releaseWildRefusal364} from '../sim/execute-release-364';
import type {NativeControl} from './native-contract';

/* The columns of Core's Animals table that act on training, following, the
 * master, the bond and the return to the wild (PawnTableDef Animals and
 * PawnColumnDefGenerator), in Core's order. The page owns search, sorting and
 * the guards against a stale map; each cell here re-reads its animal. */

type Animal=NonNullable<World['wildlife']>['animals'][number];
export interface AnimalCells657 {
 world:()=>World;animal:(id:number)=>Animal;send:(command:Command)=>Promise<unknown>;
 button:(id:string,label:string,activate:NativeControl['onActivate'],extra?:Partial<NativeControl>)=>NativeControl;
 fact:(id:string,label:string,hint?:string)=>NativeControl;
 guard:<T extends unknown[]>(action:(...args:T)=>void|Promise<unknown>)=>(...args:T)=>void|Promise<unknown>;
}
export interface AnimalColumn657 {key:string;label:string;cell:(cells:AnimalCells657,world:World,animal:Animal,name:string)=>NativeControl;
 /** Core Compare of the column. */
 value:(world:World,animal:Animal)=>number|string;
 /** Core HeaderClicked with Shift: the orders that switch the whole column. */
 all?:(world:World,animal:Animal,on:boolean)=>Command|undefined}

const obedient=(a:Animal):boolean=>readAnimalTraining282(a,'obedience').learned;
const personName=(w:World,id:number):string=>w.pawns.find(p=>p.id===id)?.name??w.campaignPeople?.find(p=>p.id===id)?.name??'Personne hors carte';

function trainable(skill:AnimalTrainingSkill282,label:string):AnimalColumn657 {
 const order=(animalId:number,wanted:boolean):Command=>({type:'animal-training',animalId,skill,wanted});
 return {key:`train-${skill}`,label,
  cell(cells,world,animal,name){
   const id=skill==='haul'?`animal-${animal.id}-haul`:`animal-${animal.id}-train-${skill}`,refusal=trainingRefusal282(world,animal,skill),state=readAnimalTraining282(animal,skill);
   if(refusal)return cells.fact(id,'—',refusal);
   const flip=(wanted:boolean)=>{const current=cells.animal(animal.id);if(trainingRefusal282(cells.world(),current,skill))return;return cells.send(order(animal.id,wanted));};
   return cells.button(id,`${state.steps}/${state.maxSteps}`,()=>flip(!readAnimalTraining282(cells.animal(animal.id),skill).wanted),{active:state.wanted,
    hint:`${ANIMAL_TRAINING_LABELS_282[skill]} de ${name} : ${state.steps} étape${state.steps>1?'s':''} sur ${state.maxSteps}${state.learned?', acquis':''}. ${state.wanted?'Demandé : cliquer pour ne plus l’entretenir.':'Cliquer pour le demander.'}`,
    paint:{group:`animals-train-${skill}`,value:!state.wanted,apply:value=>typeof value==='boolean'?flip(value):undefined}});
  },
  value(world,a){const state=readAnimalTraining282(a,skill);return state.learned?4:trainingRefusal282(world,a,skill)?1:state.wanted?3:2;},
  all(world,a,on){const state=readAnimalTraining282(a,skill);return state.learned||state.wanted===on||trainingRefusal282(world,a,skill)?undefined:order(a.id,on);},
 };
}
function follow(setting:'drafted'|'fieldwork',label:string,hint:string):AnimalColumn657 {
 const key=setting==='drafted'?'followDrafted407' as const:'followFieldwork407' as const,order=(animalId:number,enabled:boolean):Command=>({type:'animal-master-follow',animalId,setting,enabled});
 return {key:`follow-${setting}`,label,
  cell(cells,_world,animal,name){
   const id=`animal-${animal.id}-follow-${setting}`,active=!!animal.training?.[key];
   if(!obedient(animal))return cells.fact(id,'—','Cet animal n’a pas appris l’obéissance.');
   return cells.button(id,active?'Oui':'Non',()=>cells.send(order(animal.id,!cells.animal(animal.id).training?.[key])),{active,hint:`${name} · ${hint}`,
    paint:{group:`animals-follow-${setting}`,value:!active,apply:value=>typeof value==='boolean'&&obedient(cells.animal(animal.id))?cells.send(order(animal.id,value)):undefined}});
  },
  value:(_w,a)=>obedient(a)?a.training?.[key]?2:1:0,
  all:(_w,a,on)=>!obedient(a)||!!a.training?.[key]===on?undefined:order(a.id,on),
 };
}
const master:AnimalColumn657={key:'master',label:'Maître',
 cell(cells,world,animal,name){
  const id=`animal-${animal.id}-master`,current=animalMasterId657(animal);
  if(!obedient(animal))return cells.fact(id,'—','Un animal a un maître dès qu’il a appris l’obéissance.');
  const people=masterCandidates657(world),local=people.find(p=>p.id===current),label=current===undefined?'(aucun)':local?masterLabel657(local,animal):personName(world,current);
  return cells.button(id,label,()=>{},{hint:`Maître de ${name} : ${label}`,select:{value:current===undefined?'none':String(current),
   options:[{value:'none',label:'(aucun)'},...local||current===undefined?[]:[{value:String(current),label,disabled:true}],
    ...people.map(p=>{const refusal=masterRefusal657(world,animal,p);return {value:String(p.id),label:masterLabel657(p,animal)+(refusal?` (${refusal})`:''),disabled:!!refusal,hint:refusal??`Nommer ${p.name} maître de ${name}`};})],
   onChange:cells.guard((value:string)=>{
    const masterId=value==='none'?null:Number(value);cells.animal(animal.id);
    if(masterId!==null&&!Number.isSafeInteger(masterId))return;
    return cells.send({type:'animal-master',animalId:animal.id,masterId});
   })}});
 },
 value(w,a){const id=animalMasterId657(a);return !obedient(a)?'0':id===undefined?'1':'2'+personName(w,id);},
};
const bond:AnimalColumn657={key:'bond',label:'Lien',
 cell(cells,world,animal,name){
  const id=`animal-${animal.id}-bond`,bonded=animal.startingPet?.bondedPawnId,current=animalMasterId657(animal);
  if(bonded===undefined)return cells.fact(id,'',`${name} n’est lié à personne.`);
  const tip=[current===undefined?'':`Maître : ${personName(world,current)}`,`Lié à : ${personName(world,bonded)}`].filter(Boolean).join('\n');
  if(current===bonded)return cells.fact(id,'Lié',tip);
  const person=world.pawns.find(p=>p.id===bonded),usable=obedient(animal)&&!!person&&!masterRefusal657(world,animal,person);
  const restore=()=>usable?cells.send({type:'animal-master',animalId:animal.id,masterId:bonded}):undefined;
  return usable?cells.button(id,'Séparé',restore,{hint:`${tip}\nCliquer pour rendre ${person!.name} maître de ${name}.`,paint:{group:'animals-bond',value:true,apply:()=>restore()}}):cells.fact(id,'Séparé',tip);
 },
 value:(_w,a)=>a.startingPet?.bondedPawnId===undefined?0:a.startingPet.bondedPawnId===animalMasterId657(a)?2:1,
};
const pregnant:AnimalColumn657={key:'pregnant',label:'Gestation',
 cell(cells,_world,animal,name){
  const id=`animal-${animal.id}-pregnant`;if(!animal.pregnancy)return cells.fact(id,'',`${name} n’attend pas de petit.`);
  const total=gestationTicks(animal.species),day=(ticks:number)=>Math.round(ticks/TICKS_PER_DAY);
  return cells.fact(id,`${day(animal.pregnancy.progress)}/${day(total)} j`,`En gestation depuis ${day(animal.pregnancy.progress)} jours sur ${day(total)}.`);
 },
 value:(_w,a)=>a.pregnancy?1+a.pregnancy.progress/Math.max(1,gestationTicks(a.species)):0,
};
const release:AnimalColumn657={key:'release',label:'Relâcher',
 cell(cells,world,animal,name){
  const id=`animal-${animal.id}-release`,active=!!animal.domestic?.release364,refusal=releaseWildRefusal364(world,animal);
  if(refusal&&!active)return cells.fact(id,'—',refusal);
  const order=(enabled:boolean)=>{if(!!cells.animal(animal.id).domestic?.release364===enabled)return;return cells.send({type:'release-wild',animalId:animal.id,enabled});};
  return cells.button(id,active?'Oui':'Non',()=>order(!cells.animal(animal.id).domestic?.release364),{active,hint:active?`Annuler la remise en liberté de ${name}`:`Relâcher ${name} dans la nature : un soigneur l’emmène dehors et l’animal redevient sauvage.`,
   paint:{group:'animals-release',value:!active,apply:value=>typeof value==='boolean'?order(value):undefined}});
 },
 value:(_w,a)=>Number(!!a.domestic?.release364),
 all:(w,a,on)=>!!a.domestic?.release364===on||releaseWildRefusal364(w,a)?undefined:{type:'release-wild',animalId:a.id,enabled:on},
};
const TRAINABLES=[trainable('tameness','Familiarité'),trainable('obedience','Obéissance'),trainable('release','Combat'),trainable('rescue','Sauvetage'),trainable('haul','Transport')];
const FOLLOW=[follow('drafted','Suit mobilisé','suivre son maître mobilisé'),follow('fieldwork','Suit au travail','suivre son maître qui chasse, apprivoise ou mine')];
/** Columns of this table, Core's order; following hides until an animal of the
 * colony has learned obedience (PawnColumnWorker_FollowDrafted.VisibleCurrently). */
export function animalColumns657(world:World,animals:readonly Animal[]):{pregnant:AnimalColumn657;training:AnimalColumn657[];bond:AnimalColumn657[];release:AnimalColumn657[]} {
 const version=Number(world.schemaVersion);
 return {pregnant,
  training:version<282?[]:[...(version>=414?TRAINABLES:TRAINABLES.filter(c=>['train-tameness','train-obedience','train-haul'].includes(c.key))),...(version>=407&&animals.some(obedient)?FOLLOW:[])],
  bond:version>=407?[master,bond]:[],release:version>=364?[release]:[]};
}
