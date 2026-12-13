/** Schema 583: PawnDiedOrDownedThoughtsUtility when a human dies of a blow
 * whose instigator is another human (AppendThoughts_Relations, second loop,
 * and AppendThoughts_ForHumanlike's KilledHumanlikeBloodlust).
 *
 * Receivers are Core's PotentiallyRelatedPawns of the victim: every person
 * reached through the relationship graph, dead links included, then kept
 * when alive, with a mood (every human here), not the killer, and passing
 * PawnUtility.ShouldGetThoughtAbout. Each receiver remembers the killer
 * with its most important relation's killedThought (gender of the victim),
 * then KilledMyFriend or KilledMyRival from its opinion of the victim.
 *
 * Adaptations, declared in the lot 583 note: only humans have opinion rows
 * here, so an animal or mechanoid killer leaves no KilledMy* memory (Core
 * also keeps those about non-human pawns); receivers are the campaign's
 * physical people (maps and travelling groups); people held only by world
 * registries or frozen in cryptosleep receive nothing. */
import {factionOf,isColonist} from './affiliation.ts';
import {campaignLivingObservers} from './campaign-people.ts';
import {rememberDeathThought} from './death-thoughts.ts';
import {appearanceOf} from './pawn-appearance.ts';
import {relationshipIndex} from './relationship-runtime.ts';
import {IMPLIED_RELATIONSHIP_KINDS_580,type RelationshipViewKind} from './relationship-state.ts';
import {socialStamp383,socialAgeCore383} from './social-memory-core-383.ts';
import {opinionOf,socialSeed,type SocialMemory} from './social-state.ts';
import {KILLED_MY_PER_KIND_583,KILLED_MY_PER_OTHER_583,KILLED_MY_RULES_583,isKilledMySchema583,killedMyOpinionFactor583,type KilledMyKind583} from './killed-my-rules-583.ts';
import {SCHEMA_592} from './schema-592.ts';
import type {Pawn,World} from './types.ts';
import type {WildAnimal} from './wildlife-state.ts';

type Receiver={pawn:Pawn;world:World;away:boolean};
const IMPLIED=new Set<RelationshipViewKind>(IMPLIED_RELATIONSHIP_KINDS_580);
/** Every colonist belongs to the player's faction, bound or not to its world id. */
const factionKey=(p:Pawn):number|string=>isColonist(p)?'colony':p.worldAffiliation259?.factionId??factionOf(p);
/** ShouldGetThoughtAbout for a victim that died on a map, so never a world
 * pawn: another faction's receiver must not be a world pawn either (a
 * travelling group stands for Core's caravan world pawns). */
const shouldGetThoughtAbout=(r:Receiver,victim:Pawn):boolean=>factionKey(r.pawn)===factionKey(victim)||!r.away;

/** PawnRelationDef.GetGenderSpecificKilledThought of the most important
 * relation (Core importance order, the first of kinds()). */
function relationKilledKind(kind:RelationshipViewKind|undefined,female:boolean):KilledMyKind583|undefined {
 switch(kind){
  case 'parent':return female?'killed-my-mother':'killed-my-father';
  case 'child':return female?'killed-my-daughter':'killed-my-son';
  case 'sibling':return female?'killed-my-sister':'killed-my-brother';
  case 'lover':return 'killed-my-lover';
  case 'fiance':return 'killed-my-fiance';
  case 'spouse':return 'killed-my-spouse';
  default:return kind&&IMPLIED.has(kind)?'killed-my-kin':undefined;
 }
}

/** Pawn_RelationsTracker.PotentiallyRelatedPawns: the victim's connected
 * component in the direct relation graph, the victim excluded. */
function relatedIds(world:World,victimId:number):Set<number> {
 const links=world.relationships?.links??[],next=new Map<number,number[]>();
 for(const l of links){(next.get(l.aId)??next.set(l.aId,[]).get(l.aId)!).push(l.bId);(next.get(l.bId)??next.set(l.bId,[]).get(l.bId)!).push(l.aId);}
 const seen=new Set<number>([victimId]),stack=[victimId];
 while(stack.length){const id=stack.pop()!;for(const other of next.get(id)??[])if(!seen.has(other)){seen.add(other);stack.push(other);}}
 seen.delete(victimId);return seen;
}

/** MemoryThoughtHandler.TryGainMemory for a Thought_MemorySocial: the
 * oldest of the same def about the same person past 10, then the oldest of
 * the def past 300, leaves first. Social memories never merge. */
function gainKilledMemory(r:Receiver,killerId:number,kind:KilledMyKind583,factor:number):void {
 const {pawn:p,world:w}=r,state=p.social??={rng:socialSeed(w.seed,p.id),memories:[]};
 const age=(m:SocialMemory)=>m.core383?socialAgeCore383(m.core383,w.tick):0;
 const oldest=(list:SocialMemory[])=>list.reduce((a,b)=>age(a)>=age(b)?a:b);
 const same=state.memories.filter(m=>m.kind===kind&&m.otherId===killerId);
 if(same.length>=KILLED_MY_PER_OTHER_583)state.memories.splice(state.memories.indexOf(oldest(same)),1);
 const all=state.memories.filter(m=>m.kind===kind);
 if(all.length>=KILLED_MY_PER_KIND_583)state.memories.splice(state.memories.indexOf(oldest(all)),1);
 const f=Math.fround,offset=f(f(KILLED_MY_RULES_583[kind].offset)*f(factor));
 state.memories.push({otherId:killerId,kind,at:w.tick,offset,core383:socialStamp383(p.nativeHuman?.sourceThingId382??p.id,w.tick,0,1,w.phaseCore297??0)});
}

/** Called once from the clinical death transition with the killing blow's
 * instigator key (`pawn:<id>` for a human). */
export function notifyKilledBy583(world:World,victim:Pawn,killerKey:string|undefined):void {
 if(!isKilledMySchema583(world.schemaVersion)||!killerKey?.startsWith('pawn:'))return;
 const killerId=Number(killerKey.slice(5)),killer=world.pawns.find(p=>p.id===killerId);
 if(!killer||killer===victim)return;
 // KilledHumanlikeBloodlust: a living killer on this map (never a world pawn); the trait is required by the def.
 if(killer.state!=='dead'&&!killer.health?.death&&killer.traits?.includes('bloodlust'))rememberDeathThought(killer,'killed-humanlike-bloodlust',victim.id,world.tick);
 if(!world.relationships?.links.length)return;
 const related=relatedIds(world,victim.id);if(!related.size)return;
 const receivers:Receiver[]=[];
 for(const o of campaignLivingObservers(world)){
  const p=o.pawn;
  if(!related.has(p.id)||p===killer||p===victim||p.state==='dead'||p.health?.death||p.cryptosleepHeldAt271!==undefined||p.shipCryptosleepHeldAt277!==undefined)continue;
  const r={pawn:p,world:o.world,away:o.kind==='away'};
  if(shouldGetThoughtAbout(r,victim))receivers.push(r);
 }
 if(!receivers.length)return;
 const index=relationshipIndex(world),female=(victim.appearance?.sex??appearanceOf(victim,world.seed).sex)==='female';
 // Every opinion of the victim is read before any memory is added.
 const plan=receivers.map(r=>({r,relation:relationKilledKind(index.kinds(r.pawn.id,victim.id)[0],female),opinion:opinionOf(r.pawn,victim.id,r.world.tick,r.world)}));
 for(const {r,relation,opinion} of plan){
  if(relation)gainKilledMemory(r,killer.id,relation,1);
  if(opinion>=20)gainKilledMemory(r,killer.id,'killed-my-friend',killedMyOpinionFactor583(opinion));
  else if(opinion<=-20)gainKilledMemory(r,killer.id,'killed-my-rival',killedMyOpinionFactor583(opinion));
 }
}

/** Schema 592: AppendThoughts_Relations for an animal killed by a human's
 * blow (the instigator of the DamageInfo that kills it: a shot, a melee
 * blow, an explosion, a slaughter or a hunter's finishing cut, all
 * ExecutionUtility executions keeping the executioner). The animal's
 * PotentiallyRelatedPawns with a mood are the people bonded to it: an animal
 * has no mood, and no person has another relation with an animal. Each,
 * unless it is the killer, remembers the killer with the Bond relation's
 * killedThought, KilledMyBondedAnimal. OpinionOf an animal is 0, so there is
 * never a KilledMyFriend or KilledMyRival. Same adaptations as 583: only a
 * human killer, and only physical people. */
export function notifyAnimalKilledBy592(world:World,victim:WildAnimal,killerKey:string|undefined):void {
 if(Number(world.schemaVersion)<SCHEMA_592||!killerKey?.startsWith('pawn:'))return;
 const bond=victim.startingPet?.bondedPawnId,killerId=Number(killerKey.slice(5));
 if(bond===undefined||bond===killerId||!world.pawns.some(p=>p.id===killerId))return;
 for(const o of campaignLivingObservers(world)){
  const p=o.pawn;
  if(p.id!==bond||p.state==='dead'||p.health?.death||p.cryptosleepHeldAt271!==undefined||p.shipCryptosleepHeldAt277!==undefined)continue;
  // ShouldGetThoughtAbout: a person away (a world pawn) needs the animal's
  // faction, the colony's for a colony animal.
  if(o.kind==='away'&&!(isColonist(p)&&victim.domestic))continue;
  gainKilledMemory({pawn:p,world:o.world,away:o.kind==='away'},killerId,'killed-my-bonded-animal',1);
 }
}
