import {distanceSquared} from './affiliation.ts';
import {aggressiveCrisisPopulation,freePresentColonist,reachableCrisisTargets,smashableStructure,type AggressiveCrisisAdmission} from './aggressive-crisis-admission.ts';
import {isBedKind} from './bed-kinds.ts';
import {healthRandom} from './health.ts';
import {sharedLightEnvironmentCache} from './light-environment.ts';
import {ownRoomRoot350} from './mental-breaks-350.ts';
import {carrierOf} from './rescue-state.ts';
import {structureRoomMarketValue} from './room-market-value.ts';
import {structureById} from './structure-navigation.ts';
import type {MeleeTool} from './melee-statistics.ts';
import type {AggressiveCrisis} from './mental-state.ts';
import type {SearchBudget} from './work-planner.ts';
import type {Cell,Pawn,Structure,World} from './types.ts';

/* The three tantrum variants of Core's major pool (MentalStates_Mood.xml,
 * ParentName Tantrum), read in MentalState_TargetedTantrum,
 * MentalState_BedroomTantrum, MentalState_SadisticRageTantrum, their
 * workers and TantrumMentalStateUtility:
 * - TargetedTantrum (0.333): one building worth at least 300, drawn by
 *   MarketValue x stackCount, smashed until destroyed (the state ends then);
 *   an unreachable target is replaced, or the state ends. 40 000 to 60 000
 *   ticks, recovery MTB 0.166 days.
 * - BedroomTantrum (0.333): the things in and around the room of the owned
 *   bed (Room.ContainedAndAdjacentThings), the room not psychologically
 *   outdoors; within 8 cells of the bed if the room opens later. As Tantrum.
 * - SadisticRage (1): the colony's standing prisoners within 40 cells,
 *   attacked with the body (SocialInteractionUtility.
 *   TryGetRandomVerbForSocialFight); 7 attacks end it. 8 000 to 30 000
 *   ticks, MTB 0.033 days.
 * The random targets follow MentalState_TantrumRandom: weight
 * (1 - min(d/40, 1))^2 + 0.01, a new draw every 500 ticks once the target
 * was attacked, another target after 1 250 ticks on the same one. */
export const SCHEMA_TANTRUMS=599;
export const isTantrumsSchema=(version:number|string):boolean=>Number(version)>=SCHEMA_TANTRUMS;
export type TantrumVariantKind='targeted-tantrum'|'bedroom-tantrum'|'sadistic-rage';
export const TANTRUM_VARIANTS:readonly TantrumVariantKind[]=Object.freeze(['targeted-tantrum','bedroom-tantrum','sadistic-rage']);
export const isTantrumVariant=(kind:string|undefined):kind is TantrumVariantKind=>kind==='targeted-tantrum'||kind==='bedroom-tantrum'||kind==='sadistic-rage';
/** The crises that smash buildings with a structure melee order. */
export const isStructureTantrum=(kind:string|undefined):kind is 'tantrum'|'targeted-tantrum'|'bedroom-tantrum'=>kind==='tantrum'||kind==='targeted-tantrum'||kind==='bedroom-tantrum';
/** MentalState_TantrumRandom: a new target every 500 ticks once attacked. */
export const isRandomTantrum=(kind:string|undefined):kind is 'tantrum'|'bedroom-tantrum'|'sadistic-rage'=>kind==='tantrum'||kind==='bedroom-tantrum'||kind==='sadistic-rage';
/** Berserk and murderous rage pursue through closed doors (hostile); a
 * tantrum or a sadistic rage walks as the colonist it still is. */
export const crisisBashesDoors=(kind:string|undefined):boolean=>kind==='berserk'||kind==='murderous-rage';
export const TARGETED_TANTRUM_MIN_VALUE=300,SADISTIC_RAGE_MAX_HITS=7,BEDROOM_OPEN_RANGE=8;

/** MarketValue x stackCount of a building; an unpriced one is worth nothing. */
export function structureTantrumValue(s:Structure):number {
  try{return structureRoomMarketValue(s);}catch(error){if(error instanceof RangeError)return 0;throw error;}
}
/** TantrumMentalStateUtility.CanAttackPrisoner: a prisoner of the colony,
 * standing, here and not carried. */
export function sadisticVictim(w:World,t:Pawn):boolean {
  return !!t.prisoner&&w.pawns.includes(t)&&t.state!=='dead'&&t.state!=='downed'&&!t.health?.death&&!carrierOf(w,t.id);
}
/** The owned bed and its room cell test (the bed's space, or any cell
 * next to it for the walls and doors around), or the 8-cell disc when the
 * room is psychologically outdoors. Undefined without an owned bed. */
function bedroomArea(w:World,p:Pawn):{bed:Structure;indoor:boolean;contains:(s:Structure)=>boolean}|undefined {
  if(p.bedId===null)return;
  const bed=w.structures.find(s=>s.id===p.bedId&&isBedKind(s.kind));if(!bed)return;
  if(!ownRoomRoot350(w,p))return {bed,indoor:false,contains:s=>distanceSquared(bed,s)<=BEDROOM_OPEN_RANGE**2};
  const topology=sharedLightEnvironmentCache(w).read(w).topology,space=topology.at(bed.x,bed.z);
  if(space?.kind!=='space')return;
  const inSpace=(x:number,z:number)=>{const c=topology.at(x,z);return c?.kind==='space'&&c.id===space.id;};
  return {bed,indoor:true,contains:s=>{for(let dz=-1;dz<=1;dz++)for(let dx=-1;dx<=1;dx++)if(inSpace(s.x+dx,s.z+dz))return true;return false;}};
}
/** The targets one variant may attack now, reachable, in a stable order.
 * Null defers the decision (no search budget left). */
export function tantrumVariantCandidates(w:World,p:Pawn,kind:TantrumVariantKind,budget?:SearchBudget):number[]|null {
  if(kind==='sadistic-rage')return reachableCrisisTargets(w,p,w.pawns.filter(t=>t!==p&&sadisticVictim(w,t)&&distanceSquared(p,t)<=40**2),budget);
  if(kind==='targeted-tantrum')return reachableCrisisTargets(w,p,w.structures.filter(s=>smashableStructure(s)&&distanceSquared(p,s)<=40**2&&structureTantrumValue(s)>=TARGETED_TANTRUM_MIN_VALUE),budget);
  const area=bedroomArea(w,p);if(!area)return [];
  return reachableCrisisTargets(w,p,w.structures.filter(s=>smashableStructure(s)&&area.contains(s)),budget);
}
/** MentalStateWorker_*.StateCanOccur: a free colonist of the map, awake,
 * not in another state, with at least one target (the bedroom one only for
 * a room that is not psychologically outdoors). Draws nothing. */
export function tantrumVariantAdmission(w:World,p:Pawn,kind:TantrumVariantKind,budget?:SearchBudget):AggressiveCrisisAdmission|undefined|null {
  if(!freePresentColonist(w,p)||p.state==='downed'||p.state==='sleeping'||p.mental?.crisis||carrierOf(w,p.id))return;
  if(kind==='bedroom-tantrum'&&!bedroomArea(w,p)?.indoor)return;
  const targetIds=tantrumVariantCandidates(w,p,kind,budget);
  if(targetIds===null)return null;
  return targetIds.length?{targetIds,population:aggressiveCrisisPopulation(w)}:undefined;
}
const random=(rng:{value:number})=>{const state={rng:rng.value},roll=healthRandom(state);rng.value=state.rng;return roll;};
function crisisTargetCell(w:World,id:number):Cell|undefined {
  const s=structureById(w,id);if(s)return s;
  return w.pawns.find(t=>t.id===id);
}
/** MentalState_TantrumRandom.GetCandidateWeight, drawn in the given order. */
export function chooseRandomTantrumTarget(w:World,p:Pawn,ids:readonly number[],rng:{value:number}):number|undefined {
  const weighted=ids.flatMap(id=>{const c=crisisTargetCell(w,id);return c?[{id,weight:(1-Math.min(Math.sqrt(distanceSquared(p,c))/40,1))**2+.01}]:[];});
  if(!weighted.length)return;
  let roll=random(rng)*weighted.reduce((sum,t)=>sum+t.weight,0);
  return weighted.find(t=>(roll-=t.weight)<0)?.id??weighted.at(-1)!.id;
}
/** MentalState_TargetedTantrum.TryFindNewTarget: weighted by market value. */
export function chooseTargetedTantrumTarget(w:World,ids:readonly number[],rng:{value:number}):number|undefined {
  const weighted=ids.flatMap(id=>{const s=structureById(w,id);return s?[{id,weight:structureTantrumValue(s)}]:[];}).filter(t=>t.weight>0);
  if(!weighted.length)return;
  let roll=random(rng)*weighted.reduce((sum,t)=>sum+t.weight,0);
  return weighted.find(t=>(roll-=t.weight)<0)?.id??weighted.at(-1)!.id;
}
/** The crisis record of a new variant, its first target drawn now. */
export function planTantrumVariant(w:World,p:Pawn,kind:TantrumVariantKind,admission:AggressiveCrisisAdmission,rng:{value:number}):AggressiveCrisis {
  const base={age:0,target:null,waitUntil:w.tick},core=w.tick*10;
  if(kind==='targeted-tantrum'){
    const targetId=chooseTargetedTantrumTarget(w,admission.targetIds,rng);
    if(targetId===undefined)throw new Error('A targeted tantrum requires an admitted building.');
    return {...base,kind,targetId,attempted:false,nextTargetCore:core+500};
  }
  const targetId=chooseRandomTantrumTarget(w,p,admission.targetIds,rng)??null;
  if(kind==='sadistic-rage')return {...base,kind,targetId,targetSinceCore:core,attempted:false,nextTargetCore:core+500,hits:0};
  return {...base,kind,targetId,targetSinceCore:core,attempted:false,nextTargetCore:core+500};
}
/** Whether the random variant's current target is still a valid one. */
export function randomTantrumTargetLive(w:World,kind:'tantrum'|'bedroom-tantrum'|'sadistic-rage',targetId:number):boolean {
  if(kind!=='sadistic-rage')return !!structureById(w,targetId);
  const t=w.pawns.find(x=>x.id===targetId);return !!t&&sadisticVictim(w,t);
}
/** TryGetRandomVerbForSocialFight: the race's own tools only (the pawn's
 * verbTracker: fists, teeth, head; not a weapon nor an implant's verb),
 * weighted by damage x chanceFactor (teeth 0.07, head 0.2). */
const RACE_TOOLS=new Set(['left-fist','right-fist','teeth','head']);
export function chooseSocialFightTool(tools:readonly MeleeTool[],roll:()=>number):MeleeTool|null {
  const body=tools.filter(t=>RACE_TOOLS.has(t.id));
  const weight=(t:MeleeTool)=>t.damage*(t.id==='teeth'?.07:t.id==='head'?.2:1);
  const total=body.reduce((n,t)=>n+weight(t),0);if(!total)return null;
  let r=roll()*total;for(const t of body){r-=weight(t);if(r<0)return t;}
  return body.at(-1)!;
}
