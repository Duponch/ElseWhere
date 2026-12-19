/** Schema 634: the remaining Core thoughts whose mechanic already existed, and
 * the tales the social ones need.
 *
 * Core facts: ThoughtWorker_PsychologicallyNude with
 * Pawn_ApparelTracker.PsychologicallyNude (Naked), ThoughtWorker_
 * PrisonCellImpressiveness / PrisonBarracksImpressiveness with the two room
 * role workers, ThoughtWorker_SkillBookPassion, the Cannibalism_Classic
 * precept (AteRawHumanlikeMeat), TaleUtility.Notify_PawnDied and the
 * TaleRecorder sites of the other tales. Situations are derived, never saved;
 * the only new saved value is the opinion memory about the eater. */
import {factionOf,isColonist} from './affiliation.ts';
import {ANIMAL_SPECIES} from './animal-species.ts';
import {APPAREL} from './apparel-definitions.ts';
import type {ApparelItem} from './apparel-rules.ts';
import {isBedKind} from './bed-kinds.ts';
import {BODY_PARTS} from './body-definition.ts';
import {effectiveCore297} from './core-phase-297.ts';
import {footprintCells} from './definitions.ts';
import {emptyHistory407,HISTORIC_TALE_LIMIT_407,type Tale407,type TaleActor407} from './history-407.ts';
import {partMissing} from './injury-state.ts';
import type {MoodThought} from './mood.ts';
import {appearanceOf} from './pawn-appearance.ts';
import {readingActive295} from './reading-state-295.ts';
import {captureRoomQuality} from './room-quality.ts';
import {campaignAuthority} from './secondary-site-context.ts';
import {addSocialMemory,socialSeed} from './social-state.ts';
import {actualAnimalName256} from './starting-pet-state-256.ts';
import {hasOwnTale634,type TrackedTale634} from './tale-opinions-634.ts';
import type {MaterialPile,Pawn,World} from './types.ts';
import type {WildAnimal} from './wildlife-state.ts';

export const SCHEMA_634=634;

/* ----------------------------------------------------------------- naked */

/** Thought Naked (-6), nullified by Nudist, also valid away from a map. */
export const NAKED_MOOD_634=-6;
const LEG_PARTS_634=Object.values(BODY_PARTS).filter(part=>part.groups.includes('legs')).map(part=>part.id);
/** HasBasicApparel: any worn piece on the torso is a shirt, on the legs
 * pants. A man needs pants, a woman both; someone without any leg left needs
 * no pants. A wild person is never naked. */
export function psychologicallyNude634(pawn:Pawn,items:readonly MaterialPile[],seed:number):boolean {
 if(pawn.wildMan470)return false;
 let shirt=false,pants=false;
 for(const pile of items){
  if(pile.owner.type!=='apparel'||pile.owner.pawnId!==pawn.id)continue;
  for(const part of APPAREL[pile.item as ApparelItem]?.coverage.parts??[]){
   const groups=BODY_PARTS[part].groups;if(groups.includes('torso'))shirt=true;if(groups.includes('legs'))pants=true;
  }
 }
 if(shirt&&pants)return false;
 if(!pants){const health=pawn.health;if(health&&LEG_PARTS_634.every(part=>partMissing(health,part)))pants=true;}
 if(shirt&&pants)return false;
 return (pawn.appearance?.sex??appearanceOf(pawn,seed).sex)==='male'?!pants:true;
}
export function nakedThought634(pawn:Pawn,items:readonly MaterialPile[],seed:number):MoodThought|undefined {
 if(pawn.traits?.includes('nudist')||!psychologicallyNude634(pawn,items,seed))return;
 return {id:'naked',label:'Nu',offset:NAKED_MOOD_634,kind:'situation',description:'Sans vêtements de base : un pantalon pour un homme, un haut et un pantalon pour une femme.'};
}

/* ------------------------------------------------------- prison bedrooms */

/** Stage labels and moods by impressiveness stage; null gives no thought. */
export const PRISON_CELL_THOUGHTS_634:readonly (readonly [string,number]|null)[]=Object.freeze([
 ['Cellule affreuse',-2],null,['Cellule quelconque',1],['Cellule correcte',2],['Cellule plutôt plaisante',3],['Cellule impressionnante',4],
 ['Cellule très impressionnante',5],['Cellule extrêmement impressionnante',6],['Cellule incroyablement impressionnante',7],['Cellule fabuleuse',8],
]);
export const PRISON_BARRACKS_THOUGHTS_634:readonly (readonly [string,number]|null)[]=Object.freeze([
 ['Dortoir de prison affreux',-4],['Dortoir de prison terne',-2],null,null,['Dortoir de prison plutôt plaisant',1],['Dortoir de prison agréable',2],
 ['Dortoir de prison très impressionnant',3],['Dortoir de prison extrêmement impressionnant',4],['Dortoir de prison incroyablement impressionnant',5],['Dortoir de prison fabuleux',6],
]);
/** RoomRoleWorker_PrisonCell and _PrisonBarracks over the beds of the room and
 * of its border: one bed that is not for prisoners cancels both. A cell has
 * one ordinary bed, or else one medical bed (170 000 / 100 000); barracks
 * have two beds or more (100 100 each, 50 001 per medical one). */
export function prisonRoomRole634(ordinary:number,medical:number):'cell'|'barracks'|undefined {
 const cell=ordinary===1?170000:medical===1?100000:0,barracks=ordinary+medical>1?ordinary*100100+medical*50001:0;
 if(!cell&&!barracks)return;
 return cell>=barracks?'cell':'barracks';
}
export function prisonRoomThought634(world:World,pawn:Pawn):MoodThought|undefined {
 if(!pawn.prisoner||pawn.traits?.includes('ascetic'))return;
 const room=captureRoomQuality(world).room(pawn);if(!room)return;
 let ordinary=0,medical=0;
 const inside=(x:number,z:number)=>{const i=z*world.width+x;return room.cells.has(i)||room.adjacent.has(i);};
 for(const s of world.structures){
  if(!isBedKind(s.kind)||!footprintCells(s).some(c=>inside(c.x,c.z)))continue;
  if(!s.prisoner)return;
  if(s.medical)medical++;else ordinary++;
 }
 const role=prisonRoomRole634(ordinary,medical);if(!role)return;
 const stage=(role==='cell'?PRISON_CELL_THOUGHTS_634:PRISON_BARRACKS_THOUGHTS_634)[room.stage];if(!stage)return;
 return {id:role==='cell'?'prison-cell':'prison-barracks',label:stage[0],offset:stage[1],kind:'situation',
  description:role==='cell'?'Prisonnier seul dans sa cellule ; l’effet suit l’impression que donne la pièce.':'Prisonnier en dortoir carcéral ; l’effet suit l’impression que donne la pièce.'};
}

/* ------------------------------------------------------- textbook passion */

/** LoveReading: while actually reading anything, a passion for Intellectual. */
export const LOVE_READING_MOODS_634=Object.freeze([4,6] as const);
export function loveReadingThought634(pawn:Pawn):MoodThought|undefined {
 const passion=pawn.skills.intellectual?.passion;
 if(!passion||!readingActive295(pawn))return;
 return {id:passion>1?'love-reading-burning':'love-reading',label:passion>1?'J’aime vraiment lire':'J’aime lire',offset:LOVE_READING_MOODS_634[passion>1?1:0],kind:'situation',
  description:'La lecture nourrit une passion intellectuelle ; la pensée dure le temps de la lecture.'};
}

/** SkillBookPassion: while actually reading a textbook that teaches a skill
 * the reader is passionate about; a burning passion wins. */
export const TEXTBOOK_MOODS_634=Object.freeze([6,10] as const);
export function textbookPassionThought634(world:World,pawn:Pawn):MoodThought|undefined {
 if(!readingActive295(pawn))return;
 const task=pawn.recreation.task!,book=task.activity==='read'?world.piles.find(pile=>pile.id===task.bookId)?.book:undefined;
 if(!book||book.revision!==2||!book.lessons)return;
 let passion=0;for(const lesson of book.lessons)passion=Math.max(passion,pawn.skills[lesson.skill]?.passion??0);
 if(!passion)return;
 return {id:passion>1?'textbook-amazing':'textbook-interesting',label:passion>1?'Manuel passionnant':'Manuel intéressant',offset:TEXTBOOK_MOODS_634[passion>1?1:0],kind:'situation',
  description:'Ce manuel traite d’un domaine qui passionne le lecteur ; la pensée dure le temps de la lecture.'};
}

/** The thoughts read on the pawn's own map (none valid while despawned). */
export function mapThoughts634(world:World,pawn:Pawn):readonly MoodThought[] {
 return [prisonRoomThought634(world,pawn),loveReadingThought634(pawn),textbookPassionThought634(world,pawn)].filter(t=>t!==undefined);
}

/* ----------------------------------------------------------------- tales */

function appendTale634(world:World,def:TrackedTale634,actors:TaleActor407[]):void {
 if(Number(world.schemaVersion)<407)return;
 const root=campaignAuthority(world),history=root.history407??emptyHistory407(0),last=history.tales.at(-1);
 const date=history.startAbsCore+effectiveCore297(root),id=(last?.id??0)+1;
 if(!Number.isSafeInteger(id)||!Number.isSafeInteger(date)||date<(last?.date??0))return;
 const tale:Tale407={id,date,def,actors};
 root.history407={...history,tales:[...history.tales.slice(1-HISTORIC_TALE_LIMIT_407),tale]};
}
const human=(p:Pawn):TaleActor407=>({name:p.name,reference:`Pawn_${p.id}`,kind:'Human'});

/** JobDriver_Execute: the executioner is the dominant pawn. */
export function noteExecutionTale634(world:World,executioner:Pawn,victim:Pawn):void {appendTale634(world,'ExecutedPrisoner',[human(executioner),human(victim)]);}
/** Pawn.PreTraded (PlayerSells) of a humanlike: the seller is dominant. */
export function noteSoldPrisonerTale634(world:World,negotiator:Pawn,sold:Pawn):void {appendTale634(world,'SoldPrisoner',[human(negotiator),human(sold)]);}
/** Corpse butchery of a humanlike (Tale_SinglePawn). */
export function noteButcheryTale634(world:World,butcher:Pawn):void {appendTale634(world,'ButcheredHumanlikeCorpse',[human(butcher)]);}
const humanKiller=(world:World,key:string|undefined):Pawn|undefined=>key?.startsWith('pawn:')?world.pawns.find(p=>p.id===Number(key.slice(5))):undefined;
/** TaleUtility.Notify_PawnDied for a colonist killed by another person,
 * executions excluded. */
export function noteColonistKilledTale634(world:World,victim:Pawn,killerKey:string|undefined):void {
 if(!isColonist(victim)||victim.prisoner||victim.visitor||victim.health?.death?.cause==='execution')return;
 const killer=humanKiller(world,killerKey);if(!killer||killer===victim)return;
 appendTale634(world,'KilledColonist',[human(killer),human(victim)]);
}
/** The same for a colony animal; a slaughter records nothing. */
export function noteColonyAnimalKilledTale634(world:World,animal:WildAnimal,killerKey:string|undefined):void {
 if(!animal.domestic||animal.traderCarrier390)return;
 const killer=humanKiller(world,killerKey);if(!killer)return;
 appendTale634(world,'KilledColonyAnimal',[human(killer),{name:actualAnimalName256(animal)??ANIMAL_SPECIES[animal.species].label,reference:`Pawn_${animal.id}`,kind:'Animal'}]);
}

/* ------------------------------------------------------- raw human flesh */

/** Thing.Ingested for humanlike meat or a humanlike corpse, never a cooked
 * meal: the eater's tale when a colonist, then Cannibalism_Classic tells the
 * colonists and prisoners around him. A cannibal does not judge, nor does
 * whoever butchered or ate such flesh in the last twenty days. */
export function noteRawHumanMeat634(world:World,eater:Pawn,around:readonly Pawn[]):void {
 if(isColonist(eater)&&!eater.prisoner&&!eater.visitor)appendTale634(world,'AteRawHumanlikeMeat',[human(eater)]);
 if(Number(world.schemaVersion)<SCHEMA_634)return;
 for(const p of around){
  if(p===eater||p.state==='dead'||p.health?.death||!(p.prisoner||factionOf(p)==='colony'&&!p.visitor))continue;
  if(p.traits?.includes('cannibal')||hasOwnTale634(world,p,'ButcheredHumanlikeCorpse')||hasOwnTale634(world,p,'AteRawHumanlikeMeat'))continue;
  addSocialMemory(p.social??={rng:socialSeed(world.seed,p.id),memories:[]},eater.id,'ate-raw-human-opinion',world.tick,1,{pawn:p,world});
 }
}
