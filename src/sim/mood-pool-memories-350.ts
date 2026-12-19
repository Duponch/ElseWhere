import {psychicSensitivityWithFoil408} from './psychic-foil-408.ts';
import {INSECT_FOOD_SCHEMA,INSECT_MEAT_MOOD_RAW,INSECT_MEAT_MOOD_COOKED} from './insect-food-456.ts';
import {memoryExpiry271} from './suspended-memory-271.ts';
import type {MoodThought} from './mood.ts';
import type {RoomMemory} from './room-experience.ts';
import type {MaterialPile,Pawn,World} from './types.ts';

/* Schema 350 mood pool (mood-pool-350): the gate and the memories, in a leaf
 * module that the save readers and the memory owners can import. */
export const MOOD_POOL_SCHEMA_350=350;
export const isMoodPool350=(version:unknown):boolean=>Number(version)>=MOOD_POOL_SCHEMA_350;

/* Memories, kept in the pawn's roomMemories list (like the schema 343 sleep
 * memories) so that every owner of that list (caravans, couples, caskets,
 * archives) carries them unchanged. Durations in local ticks (1 local tick =
 * 10 Core ticks, a day = 6 000).
 * - SleepDisturbed (Thoughts_Memory_Misc): -1, 1 day, stack 3, ×1.
 * - Nuzzled: +4, 1 day, stack 3, ×0.5 (stage 0; stage 1 needs Odyssey).
 * - ReleasedHealthyPrisoner: +2, 6 days, stack 5, one per prisoner.
 * - BondedAnimalDied / BondedAnimalLost: -8, 20 days, stack 5, one per animal.
 * A memory of the last three kinds names its other pawn (otherId); Core puts
 * each other pawn in its own mood group, so they add up at full value. */
export type MoodPoolMemoryKind350='ate-corpse'|'butchered-human'|'knows-butchered-human'|'ate-human-raw'|'ate-human-cooked'|'ate-human-raw-cannibal'|'ate-human-cooked-cannibal'|'psychic-artifact-soothe'|'my-organ-harvested'|'colonist-organ-harvested'|'guest-organ-harvested'|'harvested-organ-bloodlust'|'colonist-harvested-to-death'|'guest-harvested-to-death'|'sleep-disturbed'|'nuzzled'|'released-prisoner'|'bonded-animal-died'|'bonded-animal-lost'|'bonded-animal-released'|'colonist-banished'|'colonist-banished-to-die'|'ate-insect-raw'|'ate-insect-cooked'|'buried-in-sarcophagus'|'colony-prisoner-escaped'|'was-imprisoned'|'rescued'|'prisoner-sold'|'sold-my-loved-one'|'sold-my-bonded-animal'|'pyro-used'|'freed-from-slavery'|'forced-drugs-mood'|'forced-luciferium-mood';
interface MoodPoolMemoryDef350 {readonly label:string;readonly offset:number;readonly duration:number;readonly stack:number;readonly multiplier:number;readonly perOther:boolean;readonly description:string;
 /** Schema 615: Thought_MemorySocial's stackLimitForSameOtherPawn when above
  * one; each other pawn is its own mood group, stacked by multiplier. */
 readonly sameOther?:number}
export const MOOD_POOL_MEMORIES_350:Readonly<Record<MoodPoolMemoryKind350,MoodPoolMemoryDef350>>=Object.freeze({
 'butchered-human':{label:'A dépecé une personne',offset:-6,duration:36000,stack:10,multiplier:.75,perOther:false,description:'J’ai dépecé un corps humain.'},
 'knows-butchered-human':{label:'La colonie a dépecé une personne',offset:-6,duration:36000,stack:1,multiplier:1,perOther:false,description:'Une dépouille humaine est passée à la boucherie.'},
 'ate-human-raw':{label:'Cannibalisme cru',offset:-20,duration:6000,stack:1,multiplier:1,perOther:false,description:'J’ai mangé de la chair humaine crue.'},
 'ate-human-cooked':{label:'Cannibalisme cuisiné',offset:-15,duration:6000,stack:1,multiplier:1,perOther:false,description:'J’ai mangé un plat à base de viande humaine.'},
 'ate-human-raw-cannibal':{label:'Chair humaine crue',offset:20,duration:6000,stack:1,multiplier:1,perOther:false,description:'J’ai savouré de la chair humaine crue.'},
 'ate-human-cooked-cannibal':{label:'Viande humaine cuisinée',offset:15,duration:6000,stack:1,multiplier:1,perOther:false,description:'J’ai savouré ce plat à base de chair humaine.'},
 'psychic-artifact-soothe':{label:'Apaisement par un pulsateur',offset:15,duration:6000,stack:3,multiplier:.75,perOther:false,description:'L’effet apaisant du pulsateur dure une journée.'},
 'my-organ-harvested':{label:'On m’a prélevé un organe',offset:-30,duration:48000,stack:5,multiplier:.75,perOther:false,description:'Un de mes organes naturels a été prélevé.'},
 'colonist-organ-harvested':{label:'Organe prélevé sur un colon',offset:-5,duration:48000,stack:5,multiplier:.75,perOther:false,description:'Un colon a subi un prélèvement.'},
 'guest-organ-harvested':{label:'Organe prélevé sur un captif',offset:-5,duration:48000,stack:5,multiplier:.75,perOther:false,description:'Une personne sous la garde de la colonie a subi un prélèvement.'},
 'harvested-organ-bloodlust':{label:'A prélevé un organe',offset:4,duration:24000,stack:1,multiplier:.75,perOther:false,description:'La soif de sang rend ce prélèvement gratifiant.'},
 'colonist-harvested-to-death':{label:'Colon tué par un prélèvement',offset:-6,duration:36000,stack:5,multiplier:.75,perOther:false,description:'Une opération a tué un membre de la colonie.'},
 'guest-harvested-to-death':{label:'Captif tué par un prélèvement',offset:-6,duration:36000,stack:5,multiplier:.75,perOther:false,description:'Une opération a tué une personne sous la garde de la colonie.'},
 'sleep-disturbed':Object.freeze({label:'Sommeil perturbé',offset:-1,duration:6000,stack:3,multiplier:1,perOther:false,description:'Quelqu’un est passé tout près pendant le sommeil. Une chambre individuelle l’éviterait. Un jour, trois au plus.'}),
 nuzzled:Object.freeze({label:'Câlin d’un animal',offset:4,duration:6000,stack:3,multiplier:.5,perOther:false,description:'Un animal de la colonie est venu se frotter contre moi. Un jour, trois au plus, chaque câlin suivant compte à moitié.'}),
 'released-prisoner':Object.freeze({label:'Prisonnier libéré',offset:2,duration:36000,stack:5,multiplier:1,perOther:true,description:'La colonie a libéré un prisonnier en bonne santé. Six jours, cinq prisonniers au plus.'}),
 'bonded-animal-died':Object.freeze({label:'Compagnon lié mort',offset:-8,duration:120000,stack:5,multiplier:1,perOther:true,description:'Un animal lié à ce colon est mort. Vingt jours.'}),
 'bonded-animal-lost':Object.freeze({label:'Compagnon lié perdu',offset:-8,duration:120000,stack:5,multiplier:1,perOther:true,description:'Un animal lié à ce colon a été perdu. Vingt jours.'}),
 // Schema 364: BondedAnimalReleased (Thoughts_Memory_Lost.xml), -5, 15 days, stack 5, one per animal.
 'bonded-animal-released':Object.freeze({label:'Compagnon lié relâché',offset:-5,duration:90000,stack:5,multiplier:1,perOther:true,description:'Un animal lié à ce colon a été relâché dans la nature. Quinze jours.'}),
 // Schema 378: Core Thoughts_Memory_Lost, Thought_Banished. Each other Pawn
 // has its own group and a single memory; these are discarded on rejoining.
 'colonist-banished':Object.freeze({label:'Colon banni',offset:-3,duration:36000,stack:5,multiplier:1,perOther:true,description:'Un colon a été banni. Six jours ; ce souvenir cesse si cette personne rejoint la colonie.'}),
 'colonist-banished-to-die':Object.freeze({label:'Colon banni vers une mort probable',offset:-6,duration:36000,stack:5,multiplier:1,perOther:true,description:'Un colon a été banni malgré un danger mortel. Six jours ; ce souvenir cesse si cette personne rejoint la colonie.'}),
 'ate-insect-raw':{label:'Viande d’insecte crue',offset:INSECT_MEAT_MOOD_RAW,duration:6000,stack:1,multiplier:1,perOther:false,description:'La viande grise et gluante avait un goût écœurant.'},
 'ate-insect-cooked':{label:'Viande d’insecte cuisinée',offset:INSECT_MEAT_MOOD_COOKED,duration:6000,stack:1,multiplier:1,perOther:false,description:'L’assaisonnement masquait une partie du goût de la viande d’insecte.'},
 // Schema 561: KnowBuriedInSarcophagus (Thoughts_Memory_Misc), +4, 8 days, stack 4, ×0.5.
 'buried-in-sarcophagus':Object.freeze({label:'Inhumation dans un sarcophage',offset:4,duration:48000,stack:4,multiplier:.5,perOther:false,description:'La colonie a inhumé quelqu’un dans un sarcophage orné. Que son âme repose en paix.'}),
 // Schema 568: AteCorpse (Thoughts_Memory_Eating), -12, 1 day, stack 1.
 'ate-corpse':Object.freeze({label:'A mangé un cadavre',offset:-12,duration:6000,stack:1,multiplier:1,perOther:false,description:'J’ai dû manger la chair d’une bête morte, sans la dépecer ni la cuire.'}),
 // Schema 610 (prison-thoughts-610): ColonyPrisonerEscaped (-4, 6 days, stack 5),
 // WasImprisoned (-6, 12 days, stack 1) and Rescued (+18, 30 days, stack 5).
 'colony-prisoner-escaped':Object.freeze({label:'Un prisonnier s’est évadé',offset:-4,duration:36000,stack:5,multiplier:.75,perOther:false,description:'Un prisonnier de la colonie s’est enfui. Il pourrait revenir se venger, ou raconter ce qu’il a vu.'}),
 'was-imprisoned':Object.freeze({label:'A été emprisonné',offset:-6,duration:72000,stack:1,multiplier:1,perOther:false,description:'On m’a enfermé comme un prisonnier. Ça ne s’oublie pas en un jour.'}),
 rescued:Object.freeze({label:'Secouru',offset:18,duration:180000,stack:5,multiplier:.75,perOther:false,description:'J’étais perdu et quelqu’un est venu me tirer de là. Je ne l’oublierai pas.'}),
 // Schema 615 (pawn-trade-615): KnowPrisonerSold (-3, 4 days, stack 5,
 // nullified by Psychopath), the mood of SoldMyLovedOne (-10, 120 days,
 // stack 10, two per negotiator, a mood group per negotiator) and
 // SoldMyBondedAnimalMood (-10, 60 days, stack 10, one group).
 'prisoner-sold':Object.freeze({label:'Prisonnier vendu',offset:-3,duration:24000,stack:5,multiplier:.75,perOther:false,description:'La colonie a vendu un prisonnier comme esclave. C’est une pensée inquiétante.'}),
 'sold-my-loved-one':Object.freeze({label:'Un proche vendu',offset:-10,duration:720000,stack:10,multiplier:.75,perOther:true,sameOther:2,description:'Quelqu’un que j’aime a été vendu à un marchand comme une pièce de viande !'}),
 'sold-my-bonded-animal':Object.freeze({label:'Compagnon lié cédé',offset:-10,duration:360000,stack:10,multiplier:.75,perOther:false,description:'Mon animal lié, si particulier, a été cédé à un marchand !'}),
 // Schema 620 (pyro-used-620): PyroUsed (Thoughts_Memory_Misc), +8, 0.333 day, stack 1, a pyromaniac only.
 // Schema 626 (slave-trade-626): FreedFromSlavery (Thoughts_Memory_Misc), +15, 20 days, stack 1, the person the player bought.
 'freed-from-slavery':Object.freeze({label:'Libéré de l’esclavage',offset:15,duration:120000,stack:1,multiplier:1,perOther:false,description:'On m’a acheté, mais c’est pour être libre. Je ne retournerai pas à la chaîne.'}),
 'pyro-used':Object.freeze({label:'A usé d’une arme incendiaire',offset:8,duration:1998,stack:1,multiplier:1,perOther:false,description:'J’ai fait parler les flammes sur un ennemi. Quel bonheur, quoique bref.'}),
 // Schema 640 (administer-drug-640): ForcedMeToTakeDrugsMood and ForcedMeToTakeLuciferiumMood
 // (Thoughts_Memory_Social, thoughtToMake), -20, 6 days, stack 1 (one label, renewed).
 'forced-drugs-mood':Object.freeze({label:'Forcé à prendre de la drogue',offset:-20,duration:36000,stack:1,multiplier:1,perOther:false,description:'Je suis abstinent, jamais je n’en aurais pris de moi-même. On me l’a imposé, et je me sens sali.'}),
 'forced-luciferium-mood':Object.freeze({label:'Forcé à prendre du luciférium',offset:-20,duration:36000,stack:1,multiplier:1,perOther:false,description:'Je veux un corps pur, jamais je n’aurais pris de luciférium de moi-même. On me l’a imposé, et je me sens sali.'}),
});
const KINDS=Object.keys(MOOD_POOL_MEMORIES_350) as MoodPoolMemoryKind350[];
const KIND_INDEX:Readonly<Record<string,number|undefined>>=Object.assign(Object.create(null),Object.fromEntries(KINDS.map((kind,index)=>[kind,index])));
export const isMoodPoolMemory350=(kind:unknown):kind is MoodPoolMemoryKind350=>typeof kind==='string'&&Object.hasOwn(MOOD_POOL_MEMORIES_350,kind);
/** A pool kind added after 350 is refused in an older save. */
export const moodPoolKindInVersion=(kind:MoodPoolMemoryKind350,version:number):boolean=>kind==='forced-drugs-mood'||kind==='forced-luciferium-mood'?version>=640:kind==='freed-from-slavery'?version>=626:kind==='pyro-used'?version>=620:kind==='prisoner-sold'||kind==='sold-my-loved-one'||kind==='sold-my-bonded-animal'?version>=615:kind==='colony-prisoner-escaped'||kind==='was-imprisoned'||kind==='rescued'?version>=610:kind==='ate-corpse'?version>=568:kind==='buried-in-sarcophagus'?version>=561:kind==='ate-insect-raw'||kind==='ate-insect-cooked'?version>=INSECT_FOOD_SCHEMA:kind.includes('butchered-human')||kind.startsWith('ate-human-')?version>=422:kind==='psychic-artifact-soothe'||kind.includes('harvested')?version>=405:kind==='colonist-banished'||kind==='colonist-banished-to-die'?version>=378:kind!=='bonded-animal-released'||version>=364;

/** MemoryThoughtHandler.TryGainMemory: a full stack renews its oldest entry
 * (Thought_Memory.TryMergeWithExistingMemory); a per-other memory replaces
 * the one of the same pawn (stackLimitForSameOtherPawn 1), then the oldest
 * entries beyond the def's stack limit are removed. */
export function gainMoodPoolMemory350(p:Pawn,kind:MoodPoolMemoryKind350,tick:number,otherId?:number):void {
 const def=MOOD_POOL_MEMORIES_350[kind],list=p.roomMemories??[];
 const entry:RoomMemory={kind,stage:0,expiresAt:tick+def.duration,...def.perOther?{otherId:otherId!}:{}};
 const same=list.filter(m=>m.kind===kind),age=(m:RoomMemory)=>memoryExpiry271(m,m.expiresAt);
 const oldest=(items:readonly RoomMemory[])=>items.reduce((a,b)=>age(b)<age(a)?b:a);
 let next:RoomMemory[];
 if(def.perOther){
  const sameOther=list.filter(m=>m.kind===kind&&m.otherId===otherId);
  next=sameOther.length>=(def.sameOther??1)?list.filter(m=>m!==oldest(sameOther)):list.slice();
  next.push(entry);
  for(let group=next.filter(m=>m.kind===kind);group.length>def.stack;group=next.filter(m=>m.kind===kind)){const drop=oldest(group);next=next.filter(m=>m!==drop);}
 }else if(same.length>=def.stack){const renew=oldest(same);if(renew.sourceMemoryOrdinal383!==undefined)entry.sourceMemoryOrdinal383=renew.sourceMemoryOrdinal383;next=list.map(m=>m===renew?entry:m);}
 else next=[...list,entry];
 p.roomMemories=next;
}
/** ThoughtHandler.MoodOffsetOfGroup: average offset × Σ multiplier^i; per-other
 * memories are separate groups, each at full value. */
export function moodPoolMemoryThoughts350(memories:readonly RoomMemory[],tick:number,pawn?:Pawn,version=0,worn:readonly MaterialPile[]=[]):MoodThought[] {
 const thoughts:MoodThought[]=[];
 let groups:Map<number,{count:number;expiresAt:number;others?:Map<number,number>}>|undefined;
 for(const memory of memories){
  if(typeof memory.kind!=='string')continue;
  const index=KIND_INDEX[memory.kind];if(index===undefined)continue;
  const expiresAt=memoryExpiry271(memory,memory.expiresAt);if(expiresAt<=tick)continue;
  if(memory.kind==='pyro-used'&&pawn&&!pawn.traits?.includes('pyromaniac'))continue;
  const group=(groups??=new Map()).get(index);
  if(group){group.count++;group.expiresAt=Math.min(group.expiresAt,expiresAt);}
  else groups.set(index,{count:1,expiresAt});
  if(MOOD_POOL_MEMORIES_350[KINDS[index]!].sameOther!==undefined){const g=groups.get(index)!,others=(g.others??=new Map());others.set(memory.otherId??0,(others.get(memory.otherId??0)??0)+1);}
 }
 if(!groups)return thoughts;
 // Keep the definition order of the published thoughts, even when the pawn
 // acquired them in a different order.
 for(const [index,active] of [...groups].sort(([a],[b])=>a-b)){
  const kind=KINDS[index]!;
  const def=MOOD_POOL_MEMORIES_350[kind];let sum=0,factor=1;
  if(active.others)for(const count of active.others.values()){factor=1;for(let i=0;i<count;i++){sum+=factor;factor*=def.multiplier;}}
  else for(let i=0;i<active.count;i++){sum+=factor;factor*=def.perOther?1:def.multiplier;}
  thoughts.push({id:`mood350-${kind}`,label:active.count>1?`${def.label} ×${active.count}`:def.label,offset:def.offset*sum*(kind==='psychic-artifact-soothe'&&pawn?psychicSensitivityWithFoil408(pawn,version,worn):1),kind:'memory',
   description:def.description,expiresAt:active.expiresAt});
 }
 return thoughts;
}

/** PawnDiedOrDownedThoughtsUtility, Bond relation diedThought: the human a
 * dead animal was bonded to gains BondedAnimalDied. Called at the end of each
 * map tick, and before dead animals become corpses, for an animal whose death was committed this tick or the one
 * before (a Core sub-step may close it); one memory per animal. */
export function noteBondedAnimalDeaths350(w:World):void {
 if(!isMoodPool350(w.schemaVersion))return;
 for(const a of w.wildlife?.animals??[]){
  const bond=a.startingPet?.bondedPawnId,death=a.health?.death?.tick;
  if(bond===undefined||a.state!=='dead'||death===undefined||death<w.tick-1)continue;
  const human=w.pawns.find(p=>p.id===bond);
  if(human&&human.state!=='dead'&&!human.health?.death&&!human.roomMemories?.some(m=>m.kind==='bonded-animal-died'&&m.otherId===a.id))gainMoodPoolMemory350(human,'bonded-animal-died',w.tick,a.id);
 }
}
/* Schema 350 mental breaks (mental-breaks-350): their kinds, for the save
 * readers and the movement rules. */
export type MoodPoolCrisisKind350='psychotic-wander'|'wander-own-room'|'insulting-spree'|'targeted-insulting-spree';
export const MOOD_POOL_CRISES_350:readonly MoodPoolCrisisKind350[]=Object.freeze(['psychotic-wander','wander-own-room','insulting-spree','targeted-insulting-spree']);
export const isMoodPoolCrisis350=(kind:unknown):kind is MoodPoolCrisisKind350=>typeof kind==='string'&&(MOOD_POOL_CRISES_350 as readonly string[]).includes(kind);
/** Walk urgency: JobGiver_WanderAnywhere / WanderColony walk; the own room's
 * wander ambles (adaptation: walked); a spree chasing its target jogs. */
export function crisisWalks350(p:Pawn):boolean {
 const c=p.mental?.crisis;if(!c||p.need)return false;
 return c.kind==='psychotic-wander'||c.kind==='wander-own-room'||(c.kind==='insulting-spree'||c.kind==='targeted-insulting-spree')&&c.insultTargetId===null;
}

/* Schema 350 tame animal nuzzle (nuzzle-350): the mind state field. */
export interface AnimalNuzzle350 {tryCore:number;targetId?:number;startCore?:number}
/** Strict save shape of AnimalWanderState256.nuzzle350. */
export function validAnimalNuzzle350(value:unknown,version:number,clock:number):boolean {
 if(value===undefined)return true;
 if(!isMoodPool350(version)||!value||typeof value!=='object'||Array.isArray(value))return false;
 const v=value as Record<string,unknown>,keys=Object.keys(v),core=clock*10;
 const int=(x:unknown,min:number,max:number)=>Number.isSafeInteger(x)&&Number(x)>=min&&Number(x)<=max;
 if(!keys.every(k=>['tryCore','targetId','startCore'].includes(k))||!int(v.tryCore,0,core)||Number(v.tryCore)%10!==0)return false;
 if(v.targetId===undefined)return !('targetId'in v)&&!('startCore'in v);
 return int(v.targetId,1,Number.MAX_SAFE_INTEGER)&&v.startCore===v.tryCore;
}
