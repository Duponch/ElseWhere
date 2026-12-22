import {recordMajorThreat659} from './tales-659.ts';
import {animalCore256,CORE_ANIMAL_IDS_256,isAnimalSpecies256} from './animal-core-v256.ts';
import {NATIVE_SEVEN_PROFILE_DATA_256} from './native-seven-profile-data-256.ts';
import {ANIMAL_SPECIES,type AnimalSpeciesId} from './animal-species.ts';
import {CORE_4871_PAWN_KIND_DEFS} from './core-definition-order-4871.ts';
import {animalCarrier} from './animal-rest-state.ts';
import {startAnimalManhunter} from './animal-manhunter.ts';
import {actors352,journalLetter352} from './letter-producers-352.ts';
import type {World} from './types.ts';
import type {WildAnimal} from './wildlife-state.ts';

const speciesByDef:Readonly<Record<string,AnimalSpeciesId>>={
 ...CORE_ANIMAL_IDS_256,
 ...Object.fromEntries(Object.entries(NATIVE_SEVEN_PROFILE_DATA_256).map(([species,fact])=>[fact.coreDefId,species])) as Record<string,AnimalSpeciesId>,
};
const speciesOrder=CORE_4871_PAWN_KIND_DEFS.flatMap(row=>speciesByDef[row.defName]?[speciesByDef[row.defName]!]:[]);
const combatPower=(species:AnimalSpeciesId):number=>isAnimalSpecies256(species)?animalCore256(species).kind.combatPower:
 NATIVE_SEVEN_PROFILE_DATA_256[species as keyof typeof NATIVE_SEVEN_PROFILE_DATA_256].combatPower;

/** IncidentWorker_AnimalInsanityMass uses the kind's adult combat power,
 * including for juveniles. Above 250 points only the excess is halved. */
export function homeAnimalInsanityMassPoints(points:number):number {
 const f=Math.fround,value=f(points);
 return value>250?f(f(f(value-250)*.5)+250):value;
}
/** AnimalUsable: actual spawned, visible, unfactioned, not downed or already
 * in an aggressive mental state. Sleep, ordinary retaliation/predation and
 * non-aggressive confusion do not prevent the incident from trying a start. */
function usable(w:World,a:WildAnimal):boolean {
 const x=Math.round(a.x),z=Math.round(a.z);
 return a.state!=='dead'&&a.state!=='downed'&&!a.health?.death&&!a.domestic&&!a.hive&&!a.traderCarrier390&&!a.manhunter
  &&a.shipCryptosleepHeldAt277===undefined&&!animalCarrier(w,a.id)
  &&x>=0&&z>=0&&x<w.width&&z<w.height&&w.tiles[z*w.width+x]!==undefined&&!w.tiles[z*w.width+x]!.fogged;
}
function candidates(w:World,points:number):{species:AnimalSpeciesId;animals:WildAnimal[]}[] {
 if(w.schemaVersion<348||!w.wildlife||!Number.isFinite(points)||points<=0)return [];
 const adjusted=homeAnimalInsanityMassPoints(points),groups=new Map<AnimalSpeciesId,WildAnimal[]>();
 for(const a of w.wildlife.animals){
  if(!usable(w,a)||combatPower(a.species)>adjusted)continue;
  const group=groups.get(a.species);if(group)group.push(a);else groups.set(a.species,[a]);
 }
 return speciesOrder.flatMap(species=>{const animals=groups.get(species);return animals&&animals.length>=3?[{species,animals}]:[];});
}
/** Read-only local admission; no selection draw or invented animal. */
export function eligibleHomeAnimalInsanityMass(w:World,points:number):boolean {return candidates(w,points).length>0;}

export interface HomeAnimalInsanityMassPlan {
 readonly species:AnimalSpeciesId;
 readonly adjustedPoints:number;
 readonly animals:readonly WildAnimal[];
}
/** Private synchronous preparation. The world, roster and each original stay
 * untouched. The supplied storyteller stream selects a kind uniformly, then
 * shuffles its actual map-order animals with Core's descending shuffle. */
export function prepareHomeAnimalInsanityMass(w:World,points:number,draw:()=>number):HomeAnimalInsanityMassPlan|null {
 const groups=candidates(w,points);if(!groups.length)return null;
 const integer=(max:number)=>Math.min(max-1,Math.floor(draw()*max));
 const selected=groups[integer(groups.length)]!,animals=selected.animals.slice();
 for(let i=animals.length-1;i>0;i--){const j=integer(i+1);[animals[i],animals[j]]=[animals[j]!,animals[i]!];}
 const adjustedPoints=homeAnimalInsanityMassPoints(points),power=combatPower(selected.species),chosen:WildAnimal[]=[];
 let spent=0;
 for(const a of animals){const next=Math.fround(spent+power);if(next>adjustedPoints)break;chosen.push(a);spent=next;}
 return chosen.length?{species:selected.species,adjustedPoints,animals:chosen}:null;
}
/** Resolve only this selected ticket. No new identity, Scaria or permanent
 * manhunter state is granted. Count and letter targets describe successful
 * starts, including when a real clinical capacity refuses one of the starts.
 * The dispatcher owns recent/refire records and records only true results. */
export function resolveHomeAnimalInsanityMass(w:World,points:number,draw:()=>number):boolean {
 const plan=prepareHomeAnimalInsanityMass(w,points,draw);if(!plan)return false;
 const affected:WildAnimal[]=[];
 for(const a of plan.animals){
  // The helper's revenge option permits interruption of a retaliation job
  // and preserves the Tame designation. It adds no revenge mental-state tag.
  if(w.wildlife!.animals.includes(a)&&usable(w,a)&&startAnimalManhunter(w,a,undefined,false,true))affected.push(a);
 }
 if(!affected.length)return false;
 const single=affected.length===1,label=ANIMAL_SPECIES[plan.species].label;
 w.events.push({tick:w.tick,type:'need',message:single?`Un ${label} sauvage est en rage et attaque les personnes exposées.`:
  `${affected.length} animaux sauvages (${label}) sont en rage et attaquent les personnes exposées.`});
 if(w.events.length>80)w.events.splice(0,w.events.length-80);
 journalLetter352(w,single?'threat-small':'threat-big',single?'Animal enragé':'Animaux enragés',actors352(affected.map(a=>a.id)));
 if(!single)recordMajorThreat659(w,'Animaux enragés');
 return true;
}
