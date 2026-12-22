import {recordTale659} from './tales-659.ts';
import {isAnimalBondSchema} from './animal-bond-schema.ts';
import {animalSpecies} from './animal-species.ts';
import {animalTrainability593} from './legacy-pets-593.ts';
import {drawOriginalStartingPetName256} from './starting-pet-birth-256.ts';
import {actualAnimalName256,animalNameReplaceable606,type StartingPetState256} from './starting-pet-state-256.ts';
import {captureWorldShotGrid} from './combat-world.ts';
import {clearShotSegment} from './combat-space.ts';
import {effectiveCore297} from './core-phase-297.ts';
import {thingHashOffset301} from './thing-interval-301.ts';
import {isColonist} from './affiliation.ts';
import {healthRandom} from './health.ts';
import {hasTrait} from './traits.ts';
import type {Pawn,World} from './types.ts';
import type {WildAnimal} from './wildlife-state.ts';

/** Core 1.6.4871 bonds and animal names:
 * - Pawn.GenerateNecessaryName (called by SetFaction and PawnGenerator): an
 *   animal of the player without a name gets PawnBioAndNameGenerator's
 *   NameStyle.Numeric name, its kind label followed by the first number no
 *   NameSingle of the game uses, flagged numerical.
 * - RelationsUtility.TryDevelopBondRelation(humanlike, animal, baseChance),
 *   called on a successful taming (0.01, InteractionWorker_RecruitAttempt.
 *   DoRecruit), a successful lesson (0.007, Toils_Interpersonal.TryTrain), a
 *   tend (0.004, TendUtility.DoTend) and every 2500 ticks near the respected
 *   master (0.001, Pawn_RelationsTracker.Tick_CheckDevelopBondRelation).
 * Names stay in the animal's name record (starting-pet-state-256.ts). */

const f=Math.fround;
/** Base chances of TryDevelopBondRelation at its four Core call sites. */
export const BOND_CHANCES_606={tame:.01,training:.007,tend:.004,master:.001} as const;
/** Each living bond of the human multiplies the chance (0.2 for the animal's own). */
export const OTHER_BOND_FACTOR_606=.55;
/** Respected master: hash interval in Core ticks and horizontal distance in cells. */
export const MASTER_BOND_INTERVAL_606=2500,MASTER_BOND_RADIUS_606=12;
/** Every place an animal original lives, without the bed capture: the local
 * map, world pawns, travelling groups and their losses, held ship caskets. */
export function campaignAnimals606(w:World):WildAnimal[] {
 const out:WildAnimal[]=[...w.wildlife?.animals??[]];
 for(const owner of w.worldPawns?.owners??[])if(owner.kind==='animal')out.push(owner.actor);
 for(const held of w.worldPawns?.heldShipCaskets277??[]){const o=held.casket.shipCryptosleep277?.occupant;if(o?.kind==='animal')out.push(o.animal);}
 for(const record of w.worldGroups?.groups??[]){const state=record.state as {animalOwners?:{members:WildAnimal[]}};for(const a of state.animalOwners?.members??[])out.push(a);}
 for(const loss of w.worldGroups?.animalLosses??[])out.push(loss.animal);
 return out;
}

/** NameSingle names in use (PawnsFinder.AllMapsWorldAndTemporary_AliveOrDead). */
function usedAnimalNames606(w:World,extra:Iterable<string>=[]):Set<string> {
 const used=new Set<string>(extra);
 for(const a of campaignAnimals606(w)){const name=actualAnimalName256(a);if(name)used.add(name);}
 return used;
}
const capitalized=(label:string)=>label.slice(0,1).toLocaleUpperCase('fr-FR')+label.slice(1);

/** Pawn.GenerateNecessaryName for an animal that has just joined the colony
 * (taming, purchase, arrival, birth, hatching). Draws nothing. */
export function generateNecessaryName606(w:World,a:WildAnimal,pending:readonly WildAnimal[]=[]):string|undefined {
 if(!isAnimalBondSchema(w.schemaVersion)||!a.domestic||Object.hasOwn(a,'startingPet'))return;
 const used=usedAnimalNames606(w,pending.map(actualAnimalName256).filter((n):n is string=>!!n)),label=capitalized(animalSpecies(a.species).label);
 let n=1;while(used.has(`${label} ${n}`))n++;
 const name=`${label} ${n}`;
 a.startingPet={revision:1,name,numerical:true};
 return name;
}

/** The label an unnamed animal has had so far in Elsewhere's messages. */
export const animalMessageLabel606=(a:WildAnimal):string=>actualAnimalName256(a)??`${animalSpecies(a.species).label} ${a.id}`;

/** A human of the bond, wherever it is: local map, world pawns or a group. */
function bondedHuman(w:World,id:number):Pawn|undefined {
 return w.pawns.find(p=>p.id===id)
  ??w.worldPawns?.owners.find(o=>o.kind==='human'&&o.actor.id===id)?.actor as Pawn|undefined
  ??w.worldGroups?.groups.flatMap(g=>'members' in g.state?g.state.members:[]).find(p=>p.id===id);
}
const dead=(p:{state:string;health?:{death?:unknown}})=>p.state==='dead'||!!p.health?.death;
/** Spawned on this map: a local original outside any casket. */
const spawnedHuman=(w:World,p:Pawn)=>w.pawns.includes(p)&&!dead(p)&&p.cryptosleepHeldAt271===undefined&&p.shipCryptosleepHeldAt277===undefined;

/** RelationsUtility.TryDevelopBondRelation. One Rand.Value, drawn only once
 * every condition passes, as in Core. The Anomaly inhumanization and the
 * Ideology Bonded event are absent from Elsewhere; BondAnimalChanceFactor is
 * 1 in Core without extensions. A second living bond cannot be held by the
 * single bond slot: an animal already bonded to a living human (spawned or
 * away) refuses, where Core refuses only a spawned one. */
export function tryDevelopBondRelation606(w:World,human:Pawn,a:WildAnimal,baseChance:number,emit:(message:string)=>void):boolean {
 if(!isAnimalBondSchema(w.schemaVersion)||a.state==='dead'||a.health?.death||dead(human))return false;
 const trainability=animalTrainability593(a.species);
 if(trainability!=='Intermediate'&&trainability!=='Advanced')return false;
 const current=a.startingPet?.bondedPawnId;
 if(current===human.id)return false;
 // A dead human is never spawned; one this capture cannot find is kept.
 if(current!==undefined){const other=bondedHuman(w,current);if(!other||!dead(other))return false;}
 if(hasTrait(human,'psychopath'))return false;
 let chance=f(baseChance);
 let bonds=0;for(const other of campaignAnimals606(w))if(other!==a&&other.startingPet?.bondedPawnId===human.id&&other.state!=='dead'&&!other.health?.death)bonds++;
 if(bonds>0)chance=f(chance*f(Math.pow(OTHER_BOND_FACTOR_606,bonds)));
 if(!(healthRandom(w)<chance))return false;
 const before=animalMessageLabel606(a),rename=animalNameReplaceable606(a);
 const pet:StartingPetState256=a.startingPet?{...a.startingPet}:{revision:1,name:before};
 // A starting pet's recorded master is its dead bonded human: Core clears a
 // dead master (Pawn.Kill), and the record keeps master and bond together.
 if(pet.masterId!==human.id)delete pet.masterId;
 pet.bondedPawnId=human.id;recordTale659(w,'BondedWithAnimal',[human,a]);
 if(rename){
  // PawnBioAndNameGenerator.GeneratePawnName(animal): the race's name maker,
  // here Elsewhere's original lexicon, never a name already in use.
  const used=usedAnimalNames606(w,w.pawns.map(p=>p.name)),random={integer:(min:number,max:number)=>min+Math.floor(healthRandom(w)*(max-min))};
  pet.name=drawOriginalStartingPetName256(random,used);delete pet.numerical;
 }
 a.startingPet=pet;
 emit(rename?`${human.name} et ${before} sont désormais liés. ${human.name} lui a donné le nom de ${pet.name}.`
  :`${human.name} et ${pet.name} sont désormais liés.`);
 return true;
}

/** Pawn_RelationsTracker.Tick_CheckDevelopBondRelation: a spawned animal of
 * the colony whose respected master (a colonist of the colony) stands on the
 * same map within 12 cells and in line of sight, once per 2500-tick hash
 * interval of the animal. */
export function checkRespectedMasterBond606(w:World,a:WildAnimal,masterId:number|undefined,emit:(message:string)=>void):boolean {
 if(masterId===undefined||!a.domestic||a.state==='dead'||a.health?.death||a.shipCryptosleepHeldAt277!==undefined||!isAnimalBondSchema(w.schemaVersion))return false;
 const offset=((effectiveCore297(w)|0)+thingHashOffset301(a.id))|0;
 if((offset%MASTER_BOND_INTERVAL_606+MASTER_BOND_INTERVAL_606)%MASTER_BOND_INTERVAL_606>=10)return false;
 if(a.startingPet?.bondedPawnId===masterId)return false;
 const master=w.pawns.find(p=>p.id===masterId);
 if(!master||!spawnedHuman(w,master)||!isColonist(master)||master.prisoner)return false;
 const dx=master.x-a.x,dz=master.z-a.z;if(dx*dx+dz*dz>MASTER_BOND_RADIUS_606*MASTER_BOND_RADIUS_606)return false;
 const trainability=animalTrainability593(a.species);
 if(trainability!=='Intermediate'&&trainability!=='Advanced'||hasTrait(master,'psychopath'))return false;
 const grid=captureWorldShotGrid(w,{minX:Math.min(a.x,master.x),minZ:Math.min(a.z,master.z),maxX:Math.max(a.x,master.x),maxZ:Math.max(a.z,master.z)});
 if(!clearShotSegment(grid,a,master))return false;
 return tryDevelopBondRelation606(w,master,a,BOND_CHANCES_606.master,emit);
}
