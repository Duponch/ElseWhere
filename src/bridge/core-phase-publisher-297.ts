import type {AudioCue} from './audio-cues';
import {peekTerrainJournalCursor,type TerrainJournalCursor} from '../sim/terrain-mutation-journal';
import {captureActorPhaseDependencies297,equalDependencyValue297,patchableDependencyChanges297,samePilePresentation297,humanWorkContact297,type ActorPhaseDependencies297} from './actor-phase-dependencies-297';
import type {World,Pawn,MaterialPile,Cell} from '../sim/types';
import type {WildAnimal} from '../sim/wildlife-state';
import type {Mechanoid} from '../sim/mechanoid-state';
import type {PresentationSegment} from '../sim/travel-timing';
import {changedMotionSlots,isSealedMotionHistory,ownedMotionPiece297,type PawnTrack} from './motion-tracks';
import {effectiveCore297} from '../sim/core-phase-297';
import {coreAnchor297,coreMapId297,sameCoreLayout297,validCoreAudioCues297} from './core-phase-data-297';
import type {CoreActorProjection297,CorePhaseAnchor297,CorePhaseEnvelope297,CoreFullPhaseMetadata297,CoreProjectileEvents297,CoreProjectileTrace297,CoreMotionPatch297,CoreHumanPose297,CoreDoorPatch297,CorePilePatch297,CorePathKeep297,CoreAnimalMeal297} from './core-phase-projection-297';
import {structureById} from '../sim/structure-navigation';
import {captureCoreActorFast297,captureCoreActorHeldPath297,frozenDataCopy297,sameCapturedActor297} from './core-frozen-copy-297';

type PriorTrack={sources:readonly PresentationSegment[];values:readonly PresentationSegment[]};
type ActorPath297=Readonly<CoreActorProjection297['fields']['path']>;
interface SentActor297 {
 readonly row:CoreActorProjection297;
 readonly path:ActorPath297;
 /** Reference to the source cells used to prove a retained path suffix. */
 readonly cells:unknown;
}
const own=Object.hasOwn;
type PileBaseline297=Map<number,Readonly<MaterialPile>>;
interface FullPilePreparation297 {readonly baseline:PileBaseline297;readonly updates?:readonly CorePilePatch297[];readonly commit?:()=>void}
interface PhasePilePreparation297 {readonly rows:readonly CorePilePatch297[];readonly commit?:()=>void}
function applyPileUpdates297(base:PileBaseline297,updates:readonly CorePilePatch297[]):void {
 for(const row of updates){if(row.pile)base.set(row.id,row.pile);else base.delete(row.id);}
}
function sameCoreValue297(a:unknown,b:unknown):boolean {
 if(Object.is(a,b))return true;if(!a||!b||typeof a!=='object'||typeof b!=='object')return false;
 if(Array.isArray(a))return Array.isArray(b)&&a.length===b.length&&a.every((v,i)=>sameCoreValue297(v,b[i]));
 if(Array.isArray(b))return false;const x=Object.keys(a),y=Object.keys(b);return x.length===y.length&&x.every((k,i)=>k===y[i]&&sameCoreValue297((a as Record<string,unknown>)[k],(b as Record<string,unknown>)[k]));
}
function sameSentActor297(before:SentActor297,row:CoreActorProjection297,path:ActorPath297):boolean {
 const a=before.row.fields as unknown as Readonly<Record<string,unknown>>,b=row.fields as unknown as Readonly<Record<string,unknown>>;
 const keys=Object.keys(a),next=Object.keys(b);
 return keys.length===next.length&&keys.every((key,index)=>key===next[index]&&
  (key==='path'?sameCoreValue297(before.path,path):sameCoreValue297(a[key],b[key])));
}
/** How many cells of the path the renderer holds remain, when the live path is
 * exactly its tail; -1 otherwise. `path` is the owned copy the renderer holds
 * and `cells` the live cell objects it was copied from, in the same order: a
 * live cell counts only if it is that same object and still has its copied
 * coordinates, so no cell is read again through its descriptors. */
function heldPathTail297(path:readonly {readonly x:number;readonly z:number}[],cells:readonly unknown[],live:unknown):number {
 if(!Array.isArray(live)||Object.getPrototypeOf(live)!==Array.prototype||cells.length!==path.length)return -1;
 const count=live.length,from=path.length-count;if(from<0)return -1;
 for(let i=0;i<count;i++){const cell=live[i] as {x?:unknown;z?:unknown}|null|undefined,copy=path[from+i]!;if(cell===null||cell===undefined||cell!==cells[from+i]||cell.x!==copy.x||cell.z!==copy.z)return -1;}
 return count;
}
interface SourceCommit {anchor:CorePhaseAnchor297;core:number;seq:number;nextId:number;actorMode297?:'frontier';dependencies?:ActorPhaseDependencies297;terrainCursor?:TerrainJournalCursor}
export interface CorePhaseStepObservation297 {readonly core:number;readonly actorsChanged:readonly number[];readonly projectileEvents:CoreProjectileEvents297;readonly requiresFull:boolean;
 /** World changed in a way a calm Full may publish (ground presentation,
  * unexplained allocations): like a completed macro, never a hard barrier. */
 readonly deferredFull297?:boolean}
/** The caller owns the actual committed Engine World and Recorder. This class
 * never samples wall time to invent physical progress. Its wall budget limits
 * publication only, not simulation or command/fault barriers. */
export class CorePhasePublisher297 {
 /** The ordinary publisher stays exhaustive for every mutable caller. The
  * fixed entry may override only nested source capture, never the envelope,
  * membership, generation or publication timing rules. */
 protected captureActor297(kind:CoreActorProjection297['kind'],index:number,actor:Pawn|WildAnimal|Mechanoid,heldPath:boolean):CoreActorProjection297 {
  if(heldPath)return captureCoreActorHeldPath297(kind,index,actor);
  return kind==='human'?captureCoreActorFast297('human',index,actor as Pawn):kind==='animal'?captureCoreActorFast297('animal',index,actor as WildAnimal):captureCoreActorFast297('mechanical',index,actor as Mechanoid);
 }
 protected sameActor297(kind:CoreActorProjection297['kind'],actor:Pawn|WildAnimal|Mechanoid,fields:Readonly<Record<string,unknown>>,heldPath:boolean,sentPath?:ActorPath297):boolean {
  return sameCapturedActor297(kind,actor,fields,heldPath,undefined,undefined,undefined,sentPath);
 }
 protected captureDependencies297(world:World,held?:ActorPhaseDependencies297):ActorPhaseDependencies297 {return captureActorPhaseDependencies297(world,held);}
 protected samePilePresentation297(pile:MaterialPile,previous:Readonly<MaterialPile>):boolean {return samePilePresentation297(pile,previous);}
 protected capturePilePatch297(pile:MaterialPile):CorePilePatch297 {return frozenDataCopy297({id:pile.id,pile}) as CorePilePatch297;}
 protected captureFullPileBaseline297(pile:MaterialPile,previous:Readonly<MaterialPile>|undefined):Readonly<MaterialPile> {return previous!==undefined&&equalDependencyValue297(previous,pile)?previous:frozenDataCopy297(pile) as Readonly<MaterialPile>;}
 /** Ordinary public publishers retain an exhaustive baseline. The closed
  * fixed entry may stage sparse updates, committed only after actual send. */
 protected prepareFullPileBaseline297(world:World,prior:PileBaseline297|undefined):FullPilePreparation297 {
  return {baseline:new Map(world.piles.map(p=>[p.id,this.captureFullPileBaseline297(p,prior?.get(p.id))] as const))};
 }
 protected preparePhasePiles297(world:World,baseline:PileBaseline297):PhasePilePreparation297 {
  return {rows:this.capturePiles297(world,baseline)};
 }
 protected captureActorPathReference297(live:unknown):unknown {return Array.isArray(live)?live.slice():[];}
 protected retainActorPathReference297(reference:unknown,from:number):unknown {return (reference as readonly unknown[]).slice(from);}
 protected heldActorPathTail297(path:readonly {readonly x:number;readonly z:number}[],reference:unknown,live:unknown):number {
  return Array.isArray(reference)?heldPathTail297(path,reference,live):-1;
 }
 private state:SourceCommit|undefined;
 private committedTrackSource?:readonly PawnTrack[];
 private committedTracks=new Map<number,PriorTrack>();
 private readonly dirtyActors=new Set<number>();
 private readonly retained=new Map<number,CoreProjectileTrace297>();
 private readonly fxUpserted=new Map<number,CoreProjectileTrace297>();
 private readonly fxRemoved=new Set<number>();
 private pendingCore:number|undefined;
 private fullPending=false;
 private residentActorSectionPending=false;
 private quietFullPending=false;
 private macroActorProofPending297=false;
 private quietObservedAt:number|undefined;
 private lastSentAt=-Infinity;
 private sourceGeneration=0;
 private readonly slots=new Map<number,{kind:CoreActorProjection297['kind'];index:number}>();
 /** Frontier humans whose only dependency change since the committed baseline
  * is their contact/animation pose, and the dependencies that include those
  * changes. The next actor packet carries a pose patch for each of them and
  * then adopts these dependencies as the new baseline; a Full clears both. */
 private readonly poseDirty297=new Set<number>();
 private pendingDependencies297:ActorPhaseDependencies297|undefined;
 private readonly mealTargets297=new Map<number,Readonly<Cell>|null>();
 /** Frontier doors that opened or closed since the last publication. */
 private readonly doorDirty297=new Set<number>();
 /** Frontier pile records as the renderer holds them: copied when the Full is
  * prepared, then updated by every committed pile patch. */
 private pileBaseline297:Map<number,Readonly<MaterialPile>>|undefined;
 /** A carried pile changed: the next actor packet carries a pile patch (every
  * pile whose presented record differs from the baseline, and the gone ones). */
 private pileDirty297=false;
 /** Last physical row sent per actor since the anchoring Full. A macro marks
  * every actor as a capture candidate; an actor whose captured fields equal
  * the ones the renderer already holds is not sent again. */
 private readonly sentActors297=new Map<number,SentActor297>();
 reset():void{this.pileBaseline297=undefined;this.pileDirty297=false;this.sentActors297.clear();this.doorDirty297.clear();this.poseDirty297.clear();this.mealTargets297.clear();this.pendingDependencies297=undefined;this.state=undefined;this.committedTracks=new Map();this.committedTrackSource=undefined;this.dirtyActors.clear();this.retained.clear();this.fxUpserted.clear();this.fxRemoved.clear();this.pendingCore=undefined;this.fullPending=false;this.residentActorSectionPending=false;this.quietFullPending=false;this.macroActorProofPending297=false;this.quietObservedAt=undefined;this.lastSentAt=-Infinity;this.sourceGeneration++;this.slots.clear();}
 get needsFull():boolean{return this.fullPending||this.quietFullPending||!this.state;}
 /** Quiet needs a new complete anchor at the logical tail. Only an explicitly
  * committed frontier anchor permits confirmed actors to cross a calm macro. */
 get canDeferFull():boolean{return !!this.state&&this.quietFullPending&&!this.fullPending;}
 get canRetainActorGraphics297():boolean{return this.residentActorSectionPending;}
 get frontierMode297():boolean{return this.state?.actorMode297==='frontier';}
 get canPublishActors297():boolean{return !!this.state&&!this.fullPending&&!this.macroActorProofPending297&&(!this.quietFullPending||this.frontierMode297);}
 /** Read-only O(1) proof against the last committed genuine Full codec.
  * Unknown ownership, any mark/invalidation, replacement or overflow remains
  * UNKNOWN/changed: no enroll, ring scan, sort or speculative terrain reuse. */
 terrainNeedsFull297(world:World):boolean {
  const before=this.state;if(!before||before.actorMode297!=='frontier')return false;
  const current=peekTerrainJournalCursor(world.tiles),prior=before.terrainCursor;
  // Cosmetic marks (snow depth) are not a barrier: see terrainNeedsCalmFull297.
  return !prior||!current||prior.journal!==current.journal||prior.version-prior.cosmetic!==current.version-current.cosmetic;
 }
 /** Only cosmetic cell writes (snow depth) since the anchor: no cell became
  * blocked or free and no actor row depends on them, so actors keep streaming
  * and the next calm Full carries the cells. */
 terrainNeedsCalmFull297(world:World):boolean {
  const before=this.state;if(!before||before.actorMode297!=='frontier')return false;
  const current=peekTerrainJournalCursor(world.tiles),prior=before.terrainCursor;
  return !!prior&&!!current&&prior.journal===current.journal&&prior.version!==current.version&&prior.version-prior.cosmetic===current.version-current.cosmetic;
 }
 /** A failed eligibility check requests the existing genuine Full path; it
  * never consumes the recorder prefix or relaxes the representation reader. */
 audioFitsPhase297(world:World,cues:readonly AudioCue[]):boolean {
  return !!this.state&&validCoreAudioCues297(cues,this.state.core,effectiveCore297(world));
 }
 /** Called only after the WHOLE macro suffix committed. Membership and every
  * anchored slot are checked before all actors become capture candidates.
  * Dependencies are owned snapshots seeded only by a successful Full commit. */
 observeMacroActors297(world:World,residentActors=false):void {
  const before=this.state;if(!before||before.actorMode297!=='frontier'||!before.dependencies){this.requestFull();return;}
  if(!this.macroActorProofPending297||this.pendingCore!==effectiveCore297(world)||this.pendingCore%10!==0)throw Error('Macro actor proof escaped its committed suffix');
  if(this.fullPending)return;
  if(this.terrainNeedsFull297(world)){this.requestFull();return;}
  const populations={human:world.pawns,animal:world.wildlife?.animals??[],mechanical:world.mechanoids??[]};
  for(const kind of ['human','animal','mechanical'] as const){const actors=populations[kind],layout=before.anchor.layout[kind];
   if(actors.length!==layout.length||layout.some((id,index)=>actors[index]?.id!==id)){this.requestFull();return;}
  }
  const dependencies=this.captureDependencies297(world,this.pendingDependencies297??before.dependencies);
  // Compared with the latest baseline, including patches not yet sent. Only
  // proven contact, pose and carried-pile changes of existing actors can travel
  // as frontier patches. Other changes still require a genuine Full.
  const changes=patchableDependencyChanges297(this.pendingDependencies297??before.dependencies,dependencies,residentActors);
  if(!changes||changes.cargo&&!this.pileBaseline297){this.requestFull();return;}
  // Publish the exact resident World at the same frontier. Only the graphic
  // anchor can be retained; the narrower pose packet cannot own the outfit,
  // carrier inventory or the external references of a new leisure task.
  if(changes.residentActorSection){this.requestFull();this.residentActorSectionPending=true;return;}
  for(const meal of changes.animalMeals??[]){
   if(this.slots.get(meal.id)?.kind!=='animal'){this.requestFull();return;}
   this.mealTargets297.set(meal.id,meal.target);
  }
  if(changes.humans.length||changes.animalMeals)this.pendingDependencies297=dependencies;
  for(const id of changes.humans)this.poseDirty297.add(id);
  if(changes.cargo)this.pileDirty297=true;
  for(const id of this.slots.keys())this.dirtyActors.add(id);
  this.macroActorProofPending297=false;this.sourceGeneration++;
 }
 /** Real monotone wall age bounds quiet deferral, never physical progress. */
 quietBudgetExpired(now:number):boolean {
  if(!Number.isFinite(now)||this.quietObservedAt!==undefined&&now<this.quietObservedAt)throw Error('Nonmonotone quiet publication time');
  return this.quietObservedAt!==undefined&&now-this.quietObservedAt>=20;
 }
 get hasPending():boolean{return this.pendingCore!==undefined||this.fullPending||this.quietFullPending;}
 /** Unsent actual events only; retained playback history is not a barrier. */
 get hasPendingProjectileEvents():boolean{return this.fxUpserted.size>0||this.fxRemoved.size>0;}
 allocatorNeedsFull(world:World):boolean {
  const old=this.state;if(!old)return true;if(world.nextId<old.nextId)throw Error('Core allocator moved backward');
  const born=[...this.fxUpserted.keys()].filter(id=>id>=old.nextId).sort((a,b)=>a-b);
  return born.length!==world.nextId-old.nextId||born.some((id,i)=>id!==old.nextId+i);
 }
 requestFull():void{this.fullPending=true;this.residentActorSectionPending=false;this.sourceGeneration++;}
 /** A calm (coalesced) Full, as after a completed macro; frontier actors keep
  * streaming until it is published. */
 /** Frontier only: the next actor packet carries these doors' presentation
  * state instead of a hard Full. */
 markDoors297(ids:readonly number[]):void{if(!this.frontierMode297)throw Error('Door patches require a frontier anchor');for(const id of ids)this.doorDirty297.add(id);if(ids.length)this.sourceGeneration++;}
 deferFull297(now:number):void{if(this.quietObservedAt===undefined)this.quietObservedAt=now;this.quietFullPending=true;this.sourceGeneration++;}
 observe(value:CorePhaseStepObservation297,macro:boolean,observedAt=performance.now()):void {
  if(macro&&(!Number.isFinite(observedAt)||observedAt<0||this.quietObservedAt!==undefined&&observedAt<this.quietObservedAt))throw Error('Nonmonotone quiet observation time');
  if(!Number.isSafeInteger(value.core)||value.core<0||this.pendingCore!==undefined&&value.core<this.pendingCore)throw Error('Nonmonotone committed Core observation');
  for(const id of value.actorsChanged)this.dirtyActors.add(id);
  for(const trace of value.projectileEvents.upserted){const owned=frozenDataCopy297(trace);this.retained.set(trace.id,owned);this.fxUpserted.set(trace.id,owned);}
  for(const id of value.projectileEvents.removed)this.fxRemoved.add(id);
  // Retention is history, not the World projectile collection lifetime.
  for(const[id,trace]of this.retained)if(trace.endCore<value.core-640)this.retained.delete(id);
  const quiet=macro||!!value.deferredFull297;
  if(quiet&&this.quietObservedAt===undefined)this.quietObservedAt=observedAt;
  this.pendingCore=value.core;this.quietFullPending||=quiet;this.fullPending||=value.requiresFull;
  if(value.requiresFull)this.residentActorSectionPending=false;
  if(macro&&this.frontierMode297)this.macroActorProofPending297=true;
  this.sourceGeneration++;
 }
 due(now:number):boolean {if(!Number.isFinite(now))throw Error('Invalid publication time');return now-this.lastSentAt>=20;}
 private captureTracks(tracks:readonly PawnTrack[]){
  const previous=this.committedTracks,indices=changedMotionSlots(this.committedTrackSource,tracks);
  const records=new Map<number,PriorTrack>(),patches:CoreMotionPatch297[]=[];
  for(let i=0;i<(indices?.length??tracks.length);i++){
   const track=tracks[indices?indices[i]!:i]!,prior=previous.get(track.id),current=track.segments;let drop=0,keep=0;
   const sealed=isSealedMotionHistory(current);
   if(prior?.sources===current&&sealed){if(!indices)records.set(track.id,prior);continue;}
   if(prior){drop=current.length?prior.sources.indexOf(current[0]!):prior.sources.length;if(drop<0)drop=0;while(keep<current.length&&drop+keep<prior.sources.length&&current[keep]===prior.sources[drop+keep]){const piece=current[keep]!;if((own(piece,'stagger')||own(piece,'stuns'))&&!sameCoreValue297(prior.values[drop+keep],piece))break;keep++;}}
   // Recorder owns segment identities. All newly appended pieces are copied at
   // this synchronous publication boundary, including corrections/stationary STOP.
   const appended=current.slice(keep).map(value=>ownedMotionPiece297(value)??frozenDataCopy297(value));
   const values=sealed?current:prior?prior.values.slice(drop,drop+keep).concat(appended):appended;
   if(!prior||drop||keep!==prior.sources.length||appended.length)patches.push(Object.freeze({id:track.id,drop,keep,append:Object.freeze(appended)}));
   records.set(track.id,{sources:sealed?current:current.slice(),values});
  }
  if(!indices)for(const id of previous.keys())if(!records.has(id))throw Error('Recorder membership change requires a full anchor');
  return{records,patches,replace:!indices};
 }
 preparePhase(world:World,tracks:readonly PawnTrack[],speed:0|1|3|6,audioCues:readonly AudioCue[]=[]){
  if(audioCues.length>128)throw Error('Core phase audio exceeds the existing pending bound');
  if(this.terrainNeedsFull297(world))this.requestFull();
  const before=this.state,generation=this.sourceGeneration;if(!before||!this.canPublishActors297)throw Error('Full publication must precede actor watermark');
  const core=effectiveCore297(world);if(this.pendingCore!==core||coreMapId297(world)!==before.anchor.mapId||before.actorMode297!=='frontier'&&Math.floor(core/10)!==Math.floor(before.anchor.core/10))throw Error('Actor watermark escaped its actual World anchor');
  const rows:CoreActorProjection297[]=[],held=new Map<number,SentActor297>(),keeps:CorePathKeep297[]=[],frontier=before.actorMode297==='frontier';
  for(const id of this.dirtyActors){const slot=this.slots.get(id);if(!slot)throw Error('New actor requires a full membership anchor');const source=slot.kind==='human'?world.pawns[slot.index]:slot.kind==='animal'?world.wildlife?.animals[slot.index]:world.mechanoids?.[slot.index];if(!source||source.id!==id)throw Error('Changed actor escaped its full layout');
   const sent=this.sentActors297.get(id),live:unknown=(source as {path?:unknown}).path;
   // Frontier: the renderer holds the path of this actor's last row. When the
   // live path is its tail (the actor advanced along its route), the row
   // carries no cells and the packet says how many to keep.
   const keep=frontier&&sent?.cells&&sent.row.kind===slot.kind&&sent.row.index===slot.index?this.heldActorPathTail297(sent.path,sent.cells,live):-1;
   // An unchanged actor (most of them after a macro tick marks all dirty)
   // is kept unsent without first copying its row: the same answer as the
   // comparison of the copy below (sameCapturedActor297).
   if(sent&&sent.row.kind===slot.kind&&sent.row.index===slot.index&&!this.poseDirty297.has(id)&&(keep<0||keep===sent.path.length)
    &&this.sameActor297(slot.kind,source,sent.row.fields as unknown as Readonly<Record<string,unknown>>,keep>=0,
     keep<0&&sent.path!==sent.row.fields.path?sent.path:undefined))continue;
   let row:CoreActorProjection297,path:ActorPath297,cells:unknown;
   if(keep>=0){
    const prior=sent!,from=prior.path.length-keep;
    row=this.captureActor297(slot.kind,slot.index,source,true);
    // Keep the receiver's logical path beside the compact row. Rebuilding an
    // entire second row merely to replace its empty path is unnecessary.
    path=from===0?prior.path:Object.freeze(prior.path.slice(from));
    cells=from===0?prior.cells:this.retainActorPathReference297(prior.cells,from);
   }else{
    row=this.captureActor297(slot.kind,slot.index,source,false);
    path=row.fields.path;
    cells=this.captureActorPathReference297(live);
   }
   if(sent&&sent.row.kind===row.kind&&sent.row.index===row.index&&path.length===sent.path.length&&!this.poseDirty297.has(id)&&sameSentActor297(sent,row,path))continue;
   rows.push(row);held.set(id,{row,path,cells});if(keep>=0)keeps.push(Object.freeze({id,keep}));}
  rows.sort((a,b)=>a.id-b.id);keeps.sort((a,b)=>a.id-b.id);
  const poses=before.actorMode297==='frontier'&&this.poseDirty297.size?this.capturePoses297(world):[];
  const doors:CoreDoorPatch297[]=[];
  if(before.actorMode297==='frontier')for(const id of [...this.doorDirty297].sort((a,b)=>a-b)){const s=structureById(world,id);if(s?.door)doors.push(frozenDataCopy297({id,door:s.door}) as CoreDoorPatch297);}
  const pilePreparation=before.actorMode297==='frontier'&&this.pileDirty297?this.preparePhasePiles297(world,this.pileBaseline297!):undefined;
  const piles=pilePreparation?.rows??[];
  const meals:CoreAnimalMeal297[]=[];
  if(frontier&&this.mealTargets297.size){
   for(const [id,target] of this.mealTargets297){
    const index=this.slots.get(id)!.index,animal=world.wildlife?.animals[index];
    if(!animal||animal.id!==id)throw Error('Meal patch escaped its anchored slot');
    meals.push(frozenDataCopy297({id,index,meal:animal.meal??null,target}));
   }
   meals.sort((a,b)=>a.id-b.id);
  }
  const motion=this.captureTracks(tracks),packet:CorePhaseEnvelope297=Object.freeze({type:before.actorMode297==='frontier'?'actor-frontier-297':'actor-phase-297',audioCues:frozenDataCopy297(audioCues),epoch:before.anchor.epoch,mapId:before.anchor.mapId,baseRevision:before.anchor.revision,phaseSeq:before.seq+1,nextId:world.nextId,fromCore:before.core,toCore:core,speed,actors:Object.freeze(rows),tracks:Object.freeze(motion.patches),projectiles:Object.freeze({upserted:Object.freeze([...this.fxUpserted.values()]),removed:Object.freeze([...this.fxRemoved])}),...poses.length?{poses297:Object.freeze(poses)}:{},...doors.length?{doors297:Object.freeze(doors)}:{},...piles.length?{piles297:Object.freeze(piles)}:{},...keeps.length?{paths297:Object.freeze(keeps)}:{},...meals.length?{meals297:Object.freeze(meals)}:{}});
  return{packet,before,generation,held,trackSource:tracks,trackRecords:motion.records,replaceTracks:motion.replace,pilePreparation,next:{anchor:before.anchor,core,seq:packet.phaseSeq,nextId:world.nextId,...before.actorMode297?{actorMode297:before.actorMode297,dependencies:this.pendingDependencies297??before.dependencies,terrainCursor:before.terrainCursor}:{}}};
 }
 commitPhase(prepared:ReturnType<CorePhasePublisher297['preparePhase']>,sentAt:number):void {
  if(prepared.before!==this.state||prepared.generation!==this.sourceGeneration||!Number.isFinite(sentAt))throw Error('Stale actor publication');
  // A recorder journal describes only the changed slots of this predecessor.
  // A failed send or an abandoned draft never alters the committed history.
  if(prepared.replaceTracks)this.committedTracks=prepared.trackRecords;
  else for(const [id,track] of prepared.trackRecords)this.committedTracks.set(id,track);
  this.state=prepared.next;this.committedTrackSource=prepared.trackSource;this.lastSentAt=sentAt;this.dirtyActors.clear();this.fxUpserted.clear();this.fxRemoved.clear();this.pendingCore=undefined;
  // The row as the renderer now holds it (with its rebuilt path), not as sent.
  for(const[id,value]of prepared.held)this.sentActors297.set(id,value);
  // A pose patch replaces the renderer's whole record: without a row of the
  // same packet, nothing here matches the path it now holds.
  for(const pose of prepared.packet.poses297??[])if(!prepared.held.has(pose.id))this.sentActors297.delete(pose.id);
  this.poseDirty297.clear();this.mealTargets297.clear();this.pendingDependencies297=undefined;this.doorDirty297.clear();
  const piles=prepared.packet.piles297;
  if(piles)applyPileUpdates297(this.pileBaseline297!,piles);
  prepared.pilePreparation?.commit?.();
  this.pileDirty297=false;
 }
 /** Every pile whose presented record differs from the baseline (complete
  * current record), and every baseline pile that is gone (null), by id. */
 private capturePiles297(world:World,base:PileBaseline297):CorePilePatch297[] {
  if(!base)throw Error('Pile patch requires a Full pile baseline');
  const rows:CorePilePatch297[]=[],seen=new Set<number>();
  for(const pile of world.piles){seen.add(pile.id);const prior=base.get(pile.id);if(!prior||!this.samePilePresentation297(pile,prior))rows.push(this.capturePilePatch297(pile));}
  if(seen.size!==base.size||rows.length)for(const id of base.keys())if(!seen.has(id))rows.push(Object.freeze({id,pile:null}));
  return rows.sort((a,b)=>a.id-b.id);
 }
 /** Complete current records of the pose-dirty humans with the contact the
  * Full renderer would derive from the live World: work pose, reach, and the
  * facing toward the work target (null when no target sets it). */
 private capturePoses297(world:World):CoreHumanPose297[] {
  const pawnsById=new Map(world.pawns.map(p=>[p.id,p] as const));let jobs:Map<number,World['jobs'][number]>|undefined;const poses:CoreHumanPose297[]=[];
  for(const id of [...this.poseDirty297].sort((a,b)=>a-b)){
   const slot=this.slots.get(id);if(!slot||slot.kind!=='human')throw Error('Pose patch escaped its full layout');
   const pawn=world.pawns[slot.index];if(!pawn||pawn.id!==id)throw Error('Pose patch escaped its full layout');
   const contact=humanWorkContact297(world,pawn,pawnsById,jobs,Number.NaN);jobs=contact.jobsById;
   const job=pawn.jobId===null?undefined:(jobs??=new Map(world.jobs.map(j=>[j.id,j]))).get(pawn.jobId);
   poses.push(frozenDataCopy297({id,index:slot.index,actor:pawn,job:job??null,workPose:contact.workPose,reach:{x:contact.reach.x,z:contact.reach.z},yaw:Number.isNaN(contact.yaw)?null:contact.yaw}) as CoreHumanPose297);
  }
  return poses;
 }
 /** Called immediately before real full encoding; no live alias survives yield.
  * Actual send must finish synchronously before commitFull. */
 prepareFull(world:World,epoch:number,revision:number,tracks:readonly PawnTrack[],mapId=coreMapId297(world),actorMode297?:'frontier'){
  const core=effectiveCore297(world),anchor=coreAnchor297(world,epoch,revision,core,mapId),generation=this.sourceGeneration;
  // Seed traces from actual current projectiles as well as prior phase events,
  // e.g. initial load or an immediate paused command publication.
  const retained=new Map(this.retained);
  for(const p of world.projectiles??[]){const f=p.flight,durationCore=Math.max(.001,Math.hypot(f.destination.x-f.origin.x,f.destination.z-f.origin.z)/f.speedPerCoreTick),total=Math.ceil(durationCore);
   retained.set(p.id,frozenDataCopy297({id:p.id,emittedAtCore:p.emittedAtCore,endCore:p.arrival?p.advancedAtCore:p.emittedAtCore+total,durationCore,delayCore:total-durationCore,from:{x:f.origin.x,z:f.origin.z},to:{x:f.destination.x,z:f.destination.z},emp:p.weaponItem==='emp-launcher'}));}
  for(const[id,t]of retained)if(t.endCore<core-640)retained.delete(id);
  const dependencies=actorMode297==='frontier'?this.captureDependencies297(world,this.pendingDependencies297??this.state?.dependencies):undefined;
  // The pile baseline only feeds comparisons (capturePiles297): a pile equal
  // to its copy in the current baseline keeps that frozen copy instead of
  // being copied again (as the dependency capture keeps an equal old copy).
  const pilePreparation=actorMode297==='frontier'?this.prepareFullPileBaseline297(world,this.pileBaseline297):undefined;
  // Runtime invokes this AFTER its actual snapshots.encode completed. The
  // closed codec alone enrolls tiles. A read-only peek can never repair them.
  const capturedTerrain=actorMode297==='frontier'?peekTerrainJournalCursor(world.tiles):undefined,terrainCursor=capturedTerrain&&Object.freeze(capturedTerrain);
  const metadata:CoreFullPhaseMetadata297=frozenDataCopy297({mapId:anchor.mapId,core,projectilesRetained:[...retained.values()],...actorMode297?{actorMode297}:{}}),nextTracks=new Map<number,PriorTrack>();
  // Same rule as captureTracks: the Recorder owns segment identities, so a
  // segment already copied at the committed baseline keeps that owned copy
  // (stagger/stun arrays may be aliased: those are compared by value).
  const committed=this.committedTracks;
  for(const track of tracks){
   const prior=committed.get(track.id),current=track.segments;
   if(isSealedMotionHistory(current)){
    nextTracks.set(track.id,prior?.sources===current?prior:{sources:current,values:current});
    continue;
   }
   const values:PresentationSegment[]=new Array(current.length);
   const offset=prior&&current.length?prior.sources.indexOf(current[0]!):-1;
   for(let i=0;i<current.length;i++){
    const piece=current[i]!,at=offset<0?-1:offset+i,held=at>=0&&at<prior!.sources.length&&prior!.sources[at]===piece?prior!.values[at]:undefined;
    values[i]=held!==undefined&&!((own(piece,'stagger')||own(piece,'stuns'))&&!sameCoreValue297(held,piece))?held:ownedMotionPiece297(piece)??frozenDataCopy297(piece);
   }
   nextTracks.set(track.id,{sources:current.slice(),values});
  }
  const previous=this.state,canRetainGraphics=previous?.actorMode297==='frontier'&&actorMode297==='frontier'&&sameCoreLayout297(previous.anchor,anchor)&&anchor.revision===previous.anchor.revision+1;
  return{metadata,anchor,core,generation,tracks:nextTracks,trackSource:tracks,retained,actorMode297,dependencies,terrainCursor,piles:pilePreparation?.baseline,pilePreparation,canRetainGraphics,continuesCore:!!previous&&core>previous.anchor.core};
 }
 commitFull(prepared:ReturnType<CorePhasePublisher297['prepareFull']>,sentAt:number):void {
  if(prepared.generation!==this.sourceGeneration||!Number.isFinite(sentAt))throw Error('Full Core publication raced a new phase');
  this.state={anchor:prepared.anchor,core:prepared.core,seq:0,nextId:prepared.anchor.nextId,...prepared.actorMode297?{actorMode297:prepared.actorMode297,dependencies:prepared.dependencies,terrainCursor:prepared.terrainCursor}:{}};this.committedTracks=prepared.tracks;this.committedTrackSource=prepared.trackSource;this.lastSentAt=sentAt;
  this.retained.clear();for(const[id,t]of prepared.retained)this.retained.set(id,t);
  this.slots.clear();for(const kind of ['human','animal','mechanical'] as const)prepared.anchor.layout[kind].forEach((id,index)=>this.slots.set(id,{kind,index}));
  this.dirtyActors.clear();this.fxUpserted.clear();this.fxRemoved.clear();this.pendingCore=undefined;this.fullPending=false;this.residentActorSectionPending=false;this.quietFullPending=false;this.macroActorProofPending297=false;this.quietObservedAt=undefined;this.sourceGeneration++;
  this.poseDirty297.clear();this.mealTargets297.clear();this.pendingDependencies297=undefined;this.doorDirty297.clear();this.sentActors297.clear();
  this.pileBaseline297=prepared.piles;
  if(this.pileBaseline297&&prepared.pilePreparation?.updates)applyPileUpdates297(this.pileBaseline297,prepared.pilePreparation.updates);
  prepared.pilePreparation?.commit?.();this.pileDirty297=false;
 }
}
