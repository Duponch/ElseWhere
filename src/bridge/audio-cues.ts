import {isSurvivalMealRecipe} from '../sim/core-bulk-recipes-551';
import {bombDetonationCore} from '../sim/bomb-state';
import {isCorePhysicalSchema297} from '../sim/physical-schema-297.ts';
import {effectiveCore297} from '../sim/core-phase-297';
import type { World } from '../sim/types.ts';
import { isConstruction } from '../sim/construction-rules.ts';
import { structureById } from '../sim/structure-navigation.ts';
import { structureFamily379 } from '../sim/structure-family-379.ts';
import { pileById } from '../sim/pile-identity-directory.ts';
import { isTailoring, stationAccepts, taskRecipe } from '../sim/production-recipes.ts';
import { WORK_FRACTIONS } from '../sim/work-progress.ts';
import { isColonist } from '../sim/affiliation.ts';
import type { AnimalSpeciesId } from '../sim/animal-species.ts';
import { actualPowerSwitch, canFlickPower } from '../sim/power-flick.ts';
import { appearanceOf } from '../sim/pawn-appearance.ts';
import { anestheticModifiers } from '../sim/anesthetic.ts';
import { ITEM_DEFINITIONS } from '../sim/items.ts';
import { equippedWeapon } from '../sim/equipment-rules.ts';
import { adultAgeTicks, juvenileAgeTicks } from '../sim/animal-life.ts';
import { trackedAnimalLifeStage256 } from '../sim/animal-growth-runtime-256.ts';
import { resourceAt } from '../sim/farming.ts';
import { filthById379 } from '../sim/filth-directory-379.ts';
import { AdditionalAudioEvents } from './audio-events-20261129';
import {
  animalCallInterval, animalEatCue, animalStrikeCallDelay, animalVoiceCue, bigBashAnimal, cleaningCue, constructionCue, dropCue,
  ingestCue, meleeCue, presentationHash, productionCue, RECREATION_CUES, ROOF_WORK_CUES, shotCue, shotTailCue, weaponEquipCue, workEdgeCues,
  type AnimalVoiceVerb, type GameSoundCueKind, type AdditionalWorldCueKind,
  type WorkEdgeCue,
} from '../audio/game-sounds.ts';

type AnimalVoiceSpecies = Exclude<AnimalSpeciesId, 'snow-hare'>;
type AnimalDeathVoiceSpecies = Exclude<AnimalVoiceSpecies, 'red-fox'>;
type WildAnimal = NonNullable<World['wildlife']>['animals'][number];
const audibleDoorKind = (kind: World['structures'][number]['kind']): boolean =>
  kind === 'door' || kind === 'fence-gate' || kind === 'autodoor';
const itemKind = (item: string): string | undefined =>
  (ITEM_DEFINITIONS as Readonly<Record<string, { kind: string }>>)[item]?.kind;
/** 0 baby, 1 juvenile, 2 adult: the persisted growth when present, else the Core stage ages. */
function animalStage(animal: Pick<WildAnimal, 'species' | 'ageTicks'> & { growthTracker?: { value: number } }): 0 | 1 | 2 {
  const growth = animal.growthTracker?.value;
  if (growth !== undefined) return Math.max(0, Math.min(2, trackedAnimalLifeStage256(animal.species, { value: growth }).index)) as 0 | 1 | 2;
  return animal.ageTicks >= adultAgeTicks(animal.species) ? 2 : animal.ageTicks >= juvenileAgeTicks(animal.species) ? 1 : 0;
}
/** Core Pawn_CallTracker.PawnAggressive: mental hostility, an engaged target
 * within 360 ticks, or a melee attack job. */
function animalAggressive(animal: WildAnimal, core: number): boolean {
  return !!animal.manhunter || !!animal.predation || (animal.retaliation?.untilCore ?? -1) > core
    || (animal.strike !== undefined && core - animal.strike.atCore <= 360);
}

export type AudioCueKind = 'mining.hit' | 'woodcutting.hit' | 'construction.hit'
  | 'cooking.work' | 'crafting.work' | 'tailoring.work' | 'butchering.work' | 'research.work'
  | 'weapon.gunshot' | 'weapon.melee' | 'weapon.impact-ground' | 'weapon.impact-barrier'
  | 'weapon.impact-flesh' | 'weapon.explosion' | 'door.open' | 'door.close'
  | 'haul.pickup' | 'haul.drop' | 'farming.sow' | 'farming.harvest' | 'eating.work'
  | 'cleaning.work' | 'medical.tend' | 'maintenance.work' | 'firefighting.beat'
  | 'power.switch-on' | 'power.switch-off' | 'deconstruction.work' | 'building.deconstructed'
  | 'autodoor.open' | 'autodoor.close' | 'weather.thunder'
  | 'fencegate.move' | 'building.complete' | 'woodcutting.fell'
  | `human.hurt.${'male'|'female'}`
  | `animal.hurt.${AnimalVoiceSpecies}` | `animal.death.${AnimalDeathVoiceSpecies}`
  | 'ui.threat' | 'ui.colonist-death' | 'ui.colonist-downed' | 'ui.research-complete'
  | 'ui.click' | 'ui.reject' | 'ui.panel' | GameSoundCueKind | AdditionalWorldCueKind;
/** Interface alerts kept through a full queue (they are rare and severe). */
const SEVERE_CUES: ReadonlySet<string> = new Set(['ui.threat', 'ui.colonist-death', 'ui.colonist-downed']);

/** Research projects finished so far: the root record and every project
 * record carrying `completedAt` (a for…in walk, no allocation). */
function completedResearch(world: World): number {
  const state = world.research as unknown as Record<string, unknown> | undefined;
  if (!state) return 0;
  let count = state.completedAt !== undefined ? 1 : 0;
  for (const key in state) {
    const value = state[key];
    if (value !== null && typeof value === 'object' && (value as { completedAt?: unknown }).completedAt !== undefined) count++;
  }
  return count;
}
/** Causal source facts, copied before later owners can clear an action. These
 * are Worker-internal observations, never a public/native grant. */
export interface CoreStrikeAudio297 {readonly actorId:number;readonly atCore:number;readonly x:number;readonly z:number;readonly kind:'human'|'animal'|'mechanical'}
export interface CoreShotAudio297 {readonly projectileId:number;readonly pawnId?:number;readonly atCore:number;readonly x:number;readonly z:number}
export interface PreparedAudioCuePublication297 {readonly cues:AudioCue[]}
export interface AudioCue {
  id: string;
  tick: number;
  kind: AudioCueKind;
  x: number;
  z: number;
  intensity?: number;
  /** Playback-rate factor (Core voxPitch of a young animal, a lower great bow). */
  pitch?: number;
}

const MAX_CUES_PER_TICK = 32;
const MAX_PENDING_CUES = 128;
// Short, bounded gaps keep each action legible without a metronomic loop.
const WORK_CUE_INTERVAL_TICKS = [2, 3, 4, 5] as const;
const STATION_CUE_INTERVAL_TICKS = [5, 6, 7, 8, 9, 10, 11] as const;
const EATING_CUE_INTERVAL_TICKS = [4, 5, 6, 7] as const;
// Grazing is a sustained chew in Core (Toils_Ingest.ChewIngestible); a whole
// herd must stay a soft background, so its contacts are sparser.
const ANIMAL_EATING_CUE_INTERVAL_TICKS = [6, 7, 8, 9, 10] as const;
// Core checks a 400-tick throw interval. Landing is about one second later
// at the ordinary five-cell distance (60 Core ticks, six local ticks).
const THROW_INTERVAL = 40;
const THROW_FLIGHT = 6;
const BILLIARDS_CONTACT = 30; // 300 Core ticks into a 600-tick shot.
const pokerInterval = (pawnId: number, began: number, count: number): number =>
  75 + presentationHash(pawnId, began, count) % 356; // Core 750–4300 ticks.

type WorkObservation = { key: string; progress: number; nextCueTick: number; cueCount: number };
type ActiveWorkSound = { key: string; stop?: WorkEdgeCue; x: number; z: number };
type HaulObservation = { sourcePileId: number; phase: 'pickup' | 'deliver'; carryPileId: number | null;
  x: number; z: number; whole: boolean; drop?: AudioCueKind };
/** Life, injuries and the presentation-only call clock of one animal. */
type AnimalObservation = ActorDamageObservation & { nextCall: number; calls: number; strikeCore: number | undefined };
/** A worked harvest or cut of a plant, with its growth when last seen. */
type HarvestObservation = { x: number; z: number; resourceId?: number };
type DeconstructionObservation = { structureId: number; progress: number; reservedBy: number | null;
  x: number; z: number };
/** A worked construction or tree-chopping job, followed until it disappears. */
type FinishObservation = { x: number; z: number; resourceId?: number };
/** The medical kernel allocates an injury identity for every committed nonzero
 * layer, including merged injuries and immediately lost parts. Healing, blood
 * loss and illness never advance it. Copy the number, never retain World data. */
type ActorDamageObservation = { state: string; nextInjuryId: number };

function workCueInterval(pawnId: number, key: string, cueCount: number, intervals: readonly number[]): number {
  // This hash belongs to presentation only; it consumes no simulation random state.
  let hash = (2166136261 ^ pawnId ^ Math.imul(cueCount, 0x9e3779b9)) >>> 0;
  for (let index = 0; index < key.length; index++)
    hash = Math.imul(hash ^ key.charCodeAt(index), 16777619) >>> 0;
  hash ^= hash >>> 16;
  hash = Math.imul(hash, 0x7feb352d) >>> 0;
  hash ^= hash >>> 15;
  return intervals[(hash >>> 0) % intervals.length]!;
}

/** Presentation-only observer. Its state is neither simulation input nor saved. */
export class AudioCueRecorder {
  private coreCapture297:number|undefined;
  private publicationGeneration297=0;
  private readonly preparedPublications297=new WeakMap<object,{generation:number;prefix:readonly AudioCue[]}>();
  private initialized = false;
  private tick = -1;
  private tickCount = 0;
  private readonly pending: AudioCue[] = [];
  private work = new Map<number, WorkObservation>();
  private projectiles = new Set<number>();
  private projectileArrivals = new Set<number>();
  private bombWaves=new Set<number>();
  private shooting = new Map<number, number>();
  private melee = new Map<number, number>();
  private doors = new Map<number, boolean>();
  private hauls = new Map<number, HaulObservation>();
  private pawnStates = new Map<number, ActorDamageObservation>();
  private animalStates = new Map<number, AnimalObservation>();
  // Two private generations: observations remain immutable until the next
  // capture commits. Reuse the inactive containers and unchanged rows, so a
  // quiet boundary doesn't allocate hundreds of fresh observer records.
  private pawnStateScratch = new Map<number, ActorDamageObservation>();
  private animalStateScratch = new Map<number, AnimalObservation>();
  private harvestJobs = new Map<number, HarvestObservation>();
  /** The food a pawn is ingesting, resolved once per meal. */
  private ingestion = new Map<number, { key: string; kind: AudioCueKind }>();
  private firefighting = new Map<number, { fireId: number; cooldownCore: number }>();
  private fireIds = new Set<number>();
  private switches = new Map<number, boolean>();
  private flickJobs = new Map<number, boolean>();
  private deconstructionJobs = new Map<number, DeconstructionObservation>();
  private structures = new Set<number>();
  private deconstructionCount = 0;
  private lightningCount = 0;
  private constructionJobs = new Map<number, FinishObservation>();
  private chopJobs = new Map<number, FinishObservation>();
  private researchDone = 0;
  private activeWorkSounds: Map<number, ActiveWorkSound> | undefined;
  private equipping: Map<number, number> | undefined;
  private uninstalling: Map<number, FinishObservation> | undefined;
  private readonly shotTails: AudioCue[] = [];
  private nextId = 0;
  private additional = new AdditionalAudioEvents();
  private readonly recordAdditional = (cue: AudioCue): void => this.add(cue);

  reset(): void {
    this.activeWorkSounds = undefined;
    this.equipping = undefined;
    this.uninstalling = undefined;
    this.shotTails.length = 0;
    this.additional = new AdditionalAudioEvents();
    this.constructionJobs.clear();
    this.chopJobs.clear();
    this.harvestJobs.clear();
    this.ingestion.clear();
    this.researchDone = 0;
    this.nextId = 0;
    this.publicationGeneration297++;
    this.initialized = false;
    this.tick = -1;
    this.tickCount = 0;
    this.pending.length = 0;
    this.work.clear();
    this.projectiles.clear();
    this.projectileArrivals.clear();
    this.bombWaves.clear();
    this.shooting.clear();
    this.melee.clear();
    this.doors.clear();
    this.hauls.clear();
    this.pawnStates.clear();
    this.animalStates.clear();
    this.pawnStateScratch.clear();
    this.animalStateScratch.clear();
    this.firefighting.clear();
    this.fireIds.clear();
    this.switches.clear();
    this.flickJobs.clear();
    this.deconstructionJobs.clear();
    this.structures.clear();
    this.deconstructionCount = 0;
    this.lightningCount = 0;
  }

  /** Only a committed physical boundary calls this. Work/doors/health retain
   * the existing observer; causal receipts preserve intra-Core transients. */
  capturePhysical297(world:World,core:number,strikes:readonly CoreStrikeAudio297[],shots:readonly CoreShotAudio297[]):void {
    if(!isCorePhysicalSchema297(Number(world.schemaVersion))||core!==effectiveCore297(world)||!Number.isSafeInteger(core)||strikes.length>512||shots.length>512||this.coreCapture297!==undefined)throw Error('Invalid physical audio boundary');
    this.coreCapture297=core;
    try{
      if(world.tick!==this.tick){this.tick=world.tick;this.tickCount=0;}
      for(const event of strikes){
        if(event.atCore!==core||!Number.isSafeInteger(event.actorId)||event.actorId<1||event.actorId>=world.nextId||!Number.isFinite(event.x)||!Number.isFinite(event.z)||!['human','animal','mechanical'].includes(event.kind))throw Error('Invalid causal strike audio');
        if(this.initialized&&this.melee.get(event.actorId)!==event.atCore){const id=event.kind==='mechanical'?`melee:${event.actorId}:${event.atCore}`:`melee:${event.atCore}:${event.actorId}`;this.add({id,tick:world.tick,kind:this.meleeKind(world,event.actorId,event.kind,event.atCore),x:event.x,z:event.z});}
        this.melee.set(event.actorId,event.atCore);
      }
      for(const event of shots){
        if(event.atCore!==core||!Number.isSafeInteger(event.projectileId)||event.projectileId<1||event.projectileId>=world.nextId||!Number.isFinite(event.x)||!Number.isFinite(event.z)||event.pawnId!==undefined&&(!Number.isSafeInteger(event.pawnId)||event.pawnId<1||event.pawnId>=world.nextId))throw Error('Invalid causal shot audio');
        const fresh=!this.projectiles.has(event.projectileId),freshPawn=event.pawnId===undefined||this.shooting.get(event.pawnId)!==event.atCore;
        if(this.initialized&&fresh&&freshPawn)this.addShot(world,event.pawnId===undefined?`shot:${event.projectileId}`:`shot:${event.pawnId}:${event.atCore}`,event.x,event.z,event.projectileId,event.pawnId);
        this.projectiles.add(event.projectileId);if(event.pawnId!==undefined)this.shooting.set(event.pawnId,event.atCore);
      }
      this.capture(world);
    }finally{this.coreCapture297=undefined;}
  }
  /** Core Verb_MeleeAttack sound of a strike, read on the striker when its
   * strike of that Core is still there; otherwise the plain blow. Only read on
   * a new strike, never per tick. */
  private meleeKind(world: World, actorId: number, actor: 'human' | 'animal' | 'mechanical', atCore: number): AudioCueKind {
    if (actor === 'human') {
      const pawn = world.pawns.find(candidate => candidate.id === actorId);
      const strike = pawn?.melee?.strike;
      if (!pawn || !strike || strike.atCore !== atCore) return 'weapon.melee';
      if (strike.structure && strike.outcome === 'hit') return 'combat.impact-building';
      const weapon = equippedWeapon(world, pawn);
      return meleeCue('human', strike.outcome, strike.tool, weapon && { item: weapon.item, kind: itemKind(weapon.item) }, false) as AudioCueKind;
    }
    if (actor === 'animal') {
      const animal = world.wildlife?.animals.find(candidate => candidate.id === actorId);
      const strike = animal?.strike;
      if (!animal) return 'weapon.melee';
      if (strike?.atCore === atCore && strike.structure && strike.outcome === 'hit') return 'combat.impact-building';
      return meleeCue('animal', strike?.atCore === atCore ? strike.outcome : undefined, undefined, undefined, bigBashAnimal(animal.species)) as AudioCueKind;
    }
    const mechanoid = world.mechanoids?.find(candidate => candidate.id === actorId);
    const strike = mechanoid?.melee?.strike;
    if (strike?.atCore === atCore && strike.structure && strike.outcome === 'hit') return 'combat.impact-building';
    return meleeCue('mechanical', strike?.atCore === atCore ? strike.outcome : undefined, undefined, undefined, false) as AudioCueKind;
  }
  /** Core Verb soundCast of the weapon that fired: the projectile's weapon, or
   * the shooter's equipped weapon when the projectile is already gone. */
  private addShot(world: World, id: string, x: number, z: number, projectileId: number | undefined, pawnId: number | undefined): void {
    let item: string | undefined = projectileId === undefined ? undefined
      : world.projectiles?.find(projectile => projectile.id === projectileId)?.weaponItem;
    if (item === undefined && pawnId !== undefined) {
      const pawn = world.pawns.find(candidate => candidate.id === pawnId);
      item = pawn ? equippedWeapon(world, pawn)?.item : undefined;
    }
    const cue = shotCue(item);
    this.add({ id, tick: world.tick, kind: cue.kind as AudioCueKind, x, z, ...(cue.pitch !== undefined ? { pitch: cue.pitch } : {}) });
    const tail = shotTailCue(item);
    if (tail && this.shotTails.length < MAX_CUES_PER_TICK)
      this.shotTails.push({ id: `tail:${id}`, tick: world.tick, kind: tail, x, z });
  }
  capture(world: World): void {
    if (world.tick !== this.tick) { this.tick = world.tick; this.tickCount = 0; }
    const previousWork = this.work;
    const previousProjectiles = this.projectiles;
    const previousProjectileArrivals = this.projectileArrivals;
    const previousShooting = this.shooting;
    const previousMelee = this.melee;
    const previousDoors = this.doors;
    const previousHauls = this.hauls;
    const work = new Map<number, WorkObservation>();
    const projectiles = new Set<number>();
    const projectileArrivals = new Set<number>();
    const shooting = new Map<number, number>();
    const emittedShots = new Set<string>();
    const melee = new Map<number, number>();
    const doors = new Map<number, boolean>();
    const hauls = new Map<number, HaulObservation>();
    const pawnStates = this.pawnStateScratch; pawnStates.clear();
    const animalStates = this.animalStateScratch; animalStates.clear();
    let newAnimalIdentity = false;
    const firefighting = new Map<number, { fireId: number; cooldownCore: number }>();
    const fireIds = new Set((world.fires?.items ?? []).map(fire => fire.id));
    const switches = new Map<number, boolean>();
    const flickJobs = new Map<number, boolean>();
    const deconstructionJobs = new Map<number, DeconstructionObservation>();
    const jobs = new Map<number, World['jobs'][number]>();
    const constructionJobs = new Map<number, FinishObservation>();
    const chopJobs = new Map<number, FinishObservation>();
    const harvestJobs = new Map<number, HarvestObservation>();
    const ingestion = new Map<number, { key: string; kind: AudioCueKind }>();
    let activeWorkSounds: Map<number, ActiveWorkSound> | undefined;
    let equipping: Map<number, number> | undefined;
    let uninstalling: Map<number, FinishObservation> | undefined;
    // Read only when a pawn starts carrying or eating a pile (no index built).
    const pileItem = (id: number): string | undefined => pileById(world, id)?.item;
    for (const job of world.jobs) {
      jobs.set(job.id, job);
      if (job.kind === 'uninstall' && job.furniture && job.reservedBy !== null)
        (uninstalling ??= new Map()).set(job.furniture.structureId, { x: job.x, z: job.z });
      // A job is followed once it has been worked: completion needs contact
      // work, a designation alone never sounds when it is cancelled.
      if (job.reservedBy !== null && (job.progress > 0 || (job.workRemainder ?? 0) > 0) && !job.furniture) {
        if (job.kind === 'chop') chopJobs.set(job.id, { x: job.x, z: job.z,
          ...(job.plantTarget ? { resourceId: job.plantTarget.resourceId } : {}) });
        else if (isConstruction(job)) constructionJobs.set(job.id, { x: job.x, z: job.z });
        else if (job.kind === 'harvest' || job.kind === 'cut') harvestJobs.set(job.id, { x: job.x, z: job.z,
          ...(job.plantTarget ? { resourceId: job.plantTarget.resourceId } : {}) });
      }
      // Pending work cannot finish between two captures: both actions need at
      // least two contacted ticks. Follow targets from the first work tick.
      if (job.kind === 'flick' && job.flick && job.progress > 0)
        flickJobs.set(job.flick.structureId, job.flick.on);
      if (job.kind === 'deconstruct' && job.deconstruction && job.reservedBy !== null
        && (job.progress > 0 || (job.workRemainder ?? 0) > 0))
        deconstructionJobs.set(job.id, { structureId: job.deconstruction.structureId,
          progress: job.progress * WORK_FRACTIONS + (job.workRemainder ?? 0),
          reservedBy: job.reservedBy, x: job.x, z: job.z });
    }
    const watchedTargets = new Set<number>();
    for (const job of this.deconstructionJobs.values()) watchedTargets.add(job.structureId);
    for (const job of deconstructionJobs.values()) watchedTargets.add(job.structureId);
    const watchedSwitches = new Set<number>();
    for (const id of this.flickJobs.keys()) watchedSwitches.add(id);
    for (const id of flickJobs.keys()) watchedSwitches.add(id);
    const structures = new Set<number>();
    // Core Frame.CompleteConstruction plays Building_Complete at the site. A
    // finished job leaves a structure with a fresh id (>= the previous
    // nextId) on its cell; a cancelled one leaves none.
    let finishedSites: Map<string, number> | undefined;
    if (this.initialized) for (const [jobId, site] of this.constructionJobs)
      if (!constructionJobs.has(jobId)) (finishedSites ??= new Map()).set(`${site.x},${site.z}`, jobId);
    // Shared id index: the first structure with this id, as world.structures.find.
    const stationFor = (id: number): World['structures'][number] | undefined => structureById(world, id);

    const recordWork = (pawnId: number, key: string, progress: number, kind: AudioCueKind | undefined,
      x: number, z: number, active: boolean, intervals: readonly number[], edges?: { start?: WorkEdgeCue; stop?: WorkEdgeCue },
      resolveKind?: () => AudioCueKind): void => {
      const previous = previousWork.get(pawnId);
      const sameTask = previous?.key === key;
      const nextCueTick = sameTask ? previous.nextCueTick : -Infinity;
      const cueCount = sameTask ? previous.cueCount : 0;
      if (edges && active && progress > 0) {
        const old = this.activeWorkSounds?.get(pawnId);
        const current = old?.key === key ? old : { key, stop: edges.stop, x, z };
        (activeWorkSounds ??= new Map()).set(pawnId, current);
        if (this.initialized && current !== old && edges.start)
          this.add({ id: `${edges.start}:${world.tick}:${pawnId}:${key}`, tick: world.tick, kind: edges.start, x, z });
      }
      if (kind && this.initialized && active && sameTask && progress > previous.progress
        && world.tick >= nextCueTick) {
        this.add({ id: `${kind}:${world.tick}:${pawnId}:${key}`, tick: world.tick, kind: resolveKind?.() ?? kind, x, z });
        work.set(pawnId, { key, progress,
          nextCueTick: world.tick + workCueInterval(pawnId, key, cueCount, intervals), cueCount: cueCount + 1 });
      } else work.set(pawnId, { key, progress, nextCueTick, cueCount });
    };

    for (const pawn of world.pawns) {
      const equip = pawn.equipmentTask?.action === 'equip' ? pawn.equipmentTask.itemId : undefined;
      if (equip !== undefined) (equipping ??= new Map()).set(pawn.id, equip);
      const previousEquip = this.equipping?.get(pawn.id);
      if (this.initialized && previousEquip !== undefined && previousEquip !== equip) {
        const pile = pileById(world, previousEquip);
        if (pile?.owner.type === 'equipment' && pile.owner.pawnId === pawn.id) {
          const kind = weaponEquipCue(pile.item);
          if (kind) this.add({ id: `${kind}:${previousEquip}:${world.tick}`, kind, tick: world.tick, x: pawn.x, z: pawn.z });
        }
      }
      if (pawn.animalHandling?.ropeUntil377 !== undefined)
        this.additional.rope(world, pawn, this.recordAdditional, this.initialized);
      const nextInjuryId = pawn.health?.nextInjuryId ?? 1;
      const previousPawnState = this.pawnStates.get(pawn.id);
      pawnStates.set(pawn.id, previousPawnState && previousPawnState.state === pawn.state && previousPawnState.nextInjuryId === nextInjuryId
        ? previousPawnState : { state: pawn.state, nextInjuryId });
      if (this.initialized && previousPawnState && previousPawnState.state !== 'dead'
        && pawn.state !== 'dead' && !pawn.health?.death
        && nextInjuryId > previousPawnState.nextInjuryId
        && anestheticModifiers(pawn.health?.anesthetic).painFactor > 0) {
        const sex = appearanceOf(pawn, world.seed).sex;
        this.add({ id: `human.hurt:${pawn.id}:${nextInjuryId}`, tick: world.tick,
          kind: `human.hurt.${sex}`, x: pawn.x, z: pawn.z });
      }
      const beat = pawn.firefighting;
      if (beat) {
        firefighting.set(pawn.id, { fireId: beat.fireId, cooldownCore: beat.cooldownCore });
        const previousBeat = this.firefighting.get(pawn.id);
        if (this.initialized && pawn.state === 'working' && beat.phase === 'beat'
          && this.fireIds.has(beat.fireId)
          && beat.cooldownCore > (previousBeat?.fireId === beat.fireId ? previousBeat.cooldownCore : 0))
          this.add({ id: `firefighting.beat:${world.tick}:${pawn.id}:${beat.fireId}`,
            tick: world.tick, kind: 'firefighting.beat', x: pawn.x, z: pawn.z });
      }
      if (this.initialized && previousPawnState !== undefined && previousPawnState.state !== 'dead'
        && pawn.state === 'dead' && isColonist(pawn))
        this.add({ id: `ui.colonist-death:${world.tick}:${pawn.id}`, tick: world.tick,
          kind: 'ui.colonist-death', x: pawn.x, z: pawn.z });
      // A colonist falling down (wounds, pain, illness). A surgical
      // anaesthesia is a planned state and stays silent.
      else if (this.initialized && previousPawnState !== undefined && previousPawnState.state !== 'dead'
        && previousPawnState.state !== 'downed' && pawn.state === 'downed' && isColonist(pawn)
        && !pawn.prisoner && !pawn.health?.anesthetic)
        this.add({ id: `ui.colonist-downed:${world.tick}:${pawn.id}`, tick: world.tick,
          kind: 'ui.colonist-downed', x: pawn.x, z: pawn.z });
      const previousHaul = previousHauls.get(pawn.id);
      const haul = pawn.haul;
      if (haul) {
        // Core ThingDef.soundDrop of the carried thing, resolved once per carried pile.
        const drop: AudioCueKind | undefined = haul.carryPileId === null ? undefined
          : previousHaul?.carryPileId === haul.carryPileId && previousHaul.drop ? previousHaul.drop
            : haul.whole === true ? 'haul.drop' : (() => {
              const item = pileItem(haul.carryPileId!);
              return (item ? dropCue(item, itemKind(item)) : 'haul.drop') as AudioCueKind;
            })();
        hauls.set(pawn.id, { sourcePileId: haul.sourcePileId, phase: haul.phase,
          carryPileId: haul.carryPileId, x: pawn.x, z: pawn.z, whole: haul.whole === true, ...(drop ? { drop } : {}) });
        if (this.initialized && previousHaul?.sourcePileId === haul.sourcePileId
          && previousHaul.phase === 'pickup' && haul.phase === 'deliver'
          && haul.carryPileId !== null) {
          this.add({ id: `haul.pickup:${world.tick}:${pawn.id}:${haul.carryPileId}`,
            tick: world.tick, kind: 'haul.pickup', x: pawn.x, z: pawn.z });
        }
      }
      if (this.initialized && previousHaul?.phase === 'deliver' && previousHaul.carryPileId !== null
        && (!haul || haul.carryPileId !== previousHaul.carryPileId)) {
        const stillCarried = previousHaul.whole
          ? world.packed.some(pack => pack.building.id === previousHaul.carryPileId
            && pack.owner.type === 'pawn' && pack.owner.pawnId === pawn.id)
          : world.piles.some(pile => pile.id === previousHaul.carryPileId
            && pile.owner.type === 'pawn' && pile.owner.pawnId === pawn.id);
        if (!stillCarried) this.add({ id: `haul.drop:${world.tick}:${pawn.id}:${previousHaul.carryPileId}`,
          tick: world.tick, kind: previousHaul.drop ?? 'haul.drop', x: pawn.x, z: pawn.z });
      }
      const job = pawn.jobId === null ? undefined : jobs.get(pawn.jobId);
      if(pawn.haul?.destination.type==='turret'&&pawn.haul.serviceProgress!==undefined){
        const station=stationFor(pawn.haul.destination.structureId);
        if(station)recordWork(pawn.id,`turret-service:${station.id}:${pawn.haul.sourcePileId}`,pawn.haul.serviceProgress,
          'maintenance.work',station.x,station.z,pawn.state==='working',STATION_CUE_INTERVAL_TICKS);
      }
      if (job && (job.kind === 'mine' || job.kind === 'chop' || job.kind === 'sow'
        || job.kind === 'harvest' || job.kind === 'cut' || job.kind === 'repair'
        || job.kind === 'deconstruct'
        || job.kind === 'fix-breakdown' || isConstruction(job)) && !job.furniture
        && job.installationWork !== 'haul') {
        const kind = job.kind === 'mine' ? 'mining.hit' : job.kind === 'chop' ? 'woodcutting.hit'
          : job.kind === 'sow' ? 'farming.sow'
          : job.kind === 'harvest' || job.kind === 'cut' ? 'farming.harvest'
            : job.kind === 'deconstruct' ? 'deconstruction.work'
              : job.kind === 'repair' || job.kind === 'fix-breakdown' ? 'maintenance.work'
                // Core Frame.ConstructionEffect: wood, metal or dirt by the stuff or the def.
                : constructionCue(job) as AudioCueKind;
        recordWork(pawn.id, `job:${job.id}`, job.progress * WORK_FRACTIONS + (job.workRemainder ?? 0), kind,
          job.x, job.z, pawn.state === 'working', WORK_CUE_INTERVAL_TICKS, workEdgeCues(kind));
      } else if (job && (job.kind === 'build-roof' || job.kind === 'remove-roof')) {
        recordWork(pawn.id, `roof:${job.id}`, job.progress * WORK_FRACTIONS + (job.workRemainder ?? 0), undefined,
          job.x, job.z, pawn.state === 'working', WORK_CUE_INTERVAL_TICKS, ROOF_WORK_CUES);
      } else if (pawn.cleaning) {
        const task = pawn.cleaning;
        const target = task.targets[0];
        recordWork(pawn.id, `clean:${task.snowCell===undefined?task.targets[0]??'none':'snow:'+task.snowCell}`, task.progress, 'cleaning.work',
          pawn.x, pawn.z, task.phase === 'clean' && pawn.state === 'working', STATION_CUE_INTERVAL_TICKS, undefined,
          target === undefined ? undefined : () => cleaningCue(filthById379(world, target)?.kind));
      } else if (pawn.surgery) {
        const task = pawn.surgery;
        // Actual contacted time drives cadence; dynamic surgical speed must
        // not turn a faster progress multiplier into a faster sound loop.
        // Core Recipe_Surgery (Interact_Tend stays for tending).
        recordWork(pawn.id, `surgery:${task.patientId}:${task.part}`, task.workCore, 'medical.surgery',
          pawn.x, pawn.z, task.phase === 'work' && pawn.state === 'working', STATION_CUE_INTERVAL_TICKS);
      } else if (pawn.tend) {
        const task = pawn.tend;
        recordWork(pawn.id, `tend:${task.patientId}`, task.progress, 'medical.tend',
          pawn.x, pawn.z, task.phase === 'tend' && pawn.state === 'working', STATION_CUE_INTERVAL_TICKS, workEdgeCues('medical.tend'));
      } else if (pawn.need?.kind === 'eat' && pawn.need.phase === 'ingest') {
        // Core ingestible.ingestSound of the food, resolved once per meal.
        const key = `eat:${pawn.need.sourcePileId}:${pawn.need.carryPileId}`, known = this.ingestion.get(pawn.id);
        let kind: AudioCueKind = 'eating.work';
        if (known?.key === key) kind = known.kind;
        else {
          const item = pawn.need.carryPileId === null ? undefined : pileItem(pawn.need.carryPileId);
          if (item) kind = ingestCue(item, itemKind(item)) as AudioCueKind;
        }
        ingestion.set(pawn.id, { key, kind });
        recordWork(pawn.id, key, pawn.need.progress * WORK_FRACTIONS + (pawn.need.workRemainder ?? 0), kind,
          pawn.x, pawn.z, pawn.state === 'eating', EATING_CUE_INTERVAL_TICKS);
      } else if (pawn.cooking) {
        const task = pawn.cooking, station = stationFor(task.stationId), recipe = taskRecipe(task);
        if (station && stationAccepts(station, recipe)) {
          const kind: AudioCueKind = isSurvivalMealRecipe(recipe) || recipe === 'simple-meal' || recipe === 'cook-simple-meal-bulk' || recipe === 'fine-meal' || recipe === 'cook-fine-meal-bulk' || recipe === 'vegetarian-fine-meal' || recipe === 'cook-vegetarian-fine-meal-bulk' || recipe === 'carnivore-fine-meal' || recipe === 'cook-carnivore-fine-meal-bulk' || recipe === 'lavish-meal' || recipe === 'cook-lavish-meal-bulk' || recipe === 'vegetarian-lavish-meal' || recipe === 'cook-vegetarian-lavish-meal-bulk' || recipe === 'cook-carnivore-lavish-meal' || recipe === 'cook-carnivore-lavish-meal-bulk' ? 'cooking.work'
            : recipe === 'butcher-creature' ? 'butchering.work'
              : isTailoring(recipe) ? 'tailoring.work'
                // Core RecipeDef.soundWorking of the bench (smithing, stonecutting…).
                : (productionCue(recipe) ?? 'crafting.work') as AudioCueKind;
          recordWork(pawn.id, `production:${station.id}:${task.billId}:${recipe}`, task.progress, kind,
            station.x, station.z, task.phase === 'work' && pawn.state === 'working', STATION_CUE_INTERVAL_TICKS, workEdgeCues(kind));
        }
      } else if (pawn.research) {
        const task = pawn.research, station = stationFor(task.stationId);
        if (station && (station.kind === 'research-bench' || station.kind === 'hi-tech-research-bench'))
          recordWork(pawn.id, `research:${station.id}`, task.worked, 'research.work', station.x, station.z,
            pawn.state === 'working', STATION_CUE_INTERVAL_TICKS);
      } else if (pawn.state === 'recreating') {
        const task = pawn.recreation.task;
        if (task?.phase === 'active' && task.buildingId !== null && task.activity in RECREATION_CUES) {
          const activity = task.activity as keyof typeof RECREATION_CUES;
          const key = `leisure:${activity}:${task.buildingId}`;
          const progress = task.activity === 'billiards' ? task.shot354 ?? 0 : task.elapsed;
          const prior = previousWork.get(pawn.id);
          const sameTask = prior?.key === key && progress >= prior.progress;
          const began = world.tick - task.elapsed;
          let cueCount = sameTask ? prior.cueCount : 0;
          let nextCueTick = sameTask ? prior.nextCueTick : activity === 'poker' ? progress + pokerInterval(pawn.id, began, 0) : 0;
          if (this.initialized && sameTask && progress > prior.progress) {
            const throwing = activity === 'horseshoes' || activity === 'hoopstone';
            const contact = throwing ? progress >= THROW_INTERVAL + THROW_FLIGHT &&
              Math.floor((progress - THROW_FLIGHT) / THROW_INTERVAL) > Math.floor((prior.progress - THROW_FLIGHT) / THROW_INTERVAL)
              : activity === 'billiards' ? prior.progress < BILLIARDS_CONTACT && progress >= BILLIARDS_CONTACT
              : progress >= nextCueTick;
            if (contact) {
              if (activity === 'poker') nextCueTick = progress + pokerInterval(pawn.id, began, ++cueCount);
              const source = throwing ? stationFor(task.buildingId) : pawn;
              if (source) this.add({ id: `leisure:${world.tick}:${pawn.id}:${task.buildingId}`, tick: world.tick,
                kind: RECREATION_CUES[activity], x: source.x, z: source.z });
            }
          }
          work.set(pawn.id, { key, progress, nextCueTick, cueCount });
        }
      }
      const strike = pawn.melee?.strike;
      if (strike) {
        melee.set(pawn.id, strike.atCore);
        if (this.initialized && previousMelee.get(pawn.id) !== strike.atCore)
          this.add({ id: `melee:${strike.atCore}:${pawn.id}`, tick: world.tick,
            kind: this.meleeKind(world, pawn.id, 'human', strike.atCore), x: pawn.x, z: pawn.z });
      }
      const stance = pawn.shooting?.stance;
      if (stance?.phase === 'cooldown') {
        shooting.set(pawn.id, stance.startedAtCore);
        emittedShots.add(`${pawn.id}:${stance.startedAtCore}`);
        // A burst stopped before its next shot starts a cooldown without firing.
        if (this.initialized && previousShooting.get(pawn.id) !== stance.startedAtCore
          && (pawn.lastAttack === undefined || pawn.lastAttack.atCore === stance.startedAtCore)) {
          this.addShot(world, `shot:${pawn.id}:${stance.startedAtCore}`, pawn.x + .5, pawn.z + .5, undefined, pawn.id);
        }
      }
    }
    for (const projectile of world.projectiles ?? []) {
      projectiles.add(projectile.id);
      const arrival = projectile.arrival;
      if (arrival) {
        projectileArrivals.add(projectile.id);
        const kind: AudioCueKind | undefined = arrival.kind !== 'impact'||projectile.weaponItem==='emp-launcher' ? undefined
          : arrival.effect === 'ground' ? 'weapon.impact-ground'
            : ['barrier','structure','pile','resource','packed','mech'].includes(arrival.effect)
              ? this.additional.projectileSurface(world, arrival.targetKey)
              : arrival.effect === 'pawn' || arrival.effect === 'animal' ? 'weapon.impact-flesh' : undefined;
        if (this.initialized && kind && !previousProjectileArrivals.has(projectile.id))
          this.add({ id: `${kind}:${projectile.id}`, tick: world.tick, kind,
            x: arrival.point.x, z: arrival.point.z });
      }
      const launcher = projectile.flight.launcherKey;
      const shotKey = launcher?.startsWith('pawn:') ? `${launcher.slice(5)}:${projectile.emittedAtCore}` : undefined;
      if (this.initialized && !previousProjectiles.has(projectile.id) && (!shotKey || !emittedShots.has(shotKey)))
        this.addShot(world, `shot:${projectile.id}`, projectile.flight.origin.x, projectile.flight.origin.z, projectile.id, undefined);
    }
    const bombWaves=new Set<number>();
    for(const wave of world.bombWaves??[]){
      if(bombDetonationCore(wave)>world.tick*10)continue;
      bombWaves.add(wave.id);if(this.initialized&&!this.bombWaves.has(wave.id))
      this.add({id:`bomb:${wave.id}`,tick:world.tick,kind:'weapon.explosion',x:wave.center.x,z:wave.center.z});}
    this.bombWaves=bombWaves;
    for(const actor of world.mechanoids??[]){
      const strike=actor.melee?.strike;
      if(!strike)continue;
      melee.set(actor.id,strike.atCore);
      if(this.initialized&&previousMelee.get(actor.id)!==strike.atCore)
        this.add({id:`melee:${actor.id}:${strike.atCore}`,tick:world.tick,kind:this.meleeKind(world,actor.id,'mechanical',strike.atCore),x:actor.x+.5,z:actor.z+.5});
    }
    // The common physical capture has only door observations. Membership of
    // the immutable installed-kind family belongs to the closed SIM owner;
    // a door's live component is still read on every capture. Keep the full
    // source traversal whenever a completion/switch/deconstruction could
    // produce another cue: exact global source order also fixes which cues
    // survive the bounded queue. Public mutable worlds take the same strict
    // traversal as before, even with no watched target.
    const audibleStructures = finishedSites?.size || watchedTargets.size || watchedSwitches.size
      ? world.structures : structureFamily379(world, 'audio-passage-doors-379', audibleDoorKind);
    for (const structure of audibleStructures) {
      if (finishedSites && structure.id >= this.nextId) {
        const site = `${structure.x},${structure.z}`, jobId = finishedSites.get(site);
        if (jobId !== undefined) {
          finishedSites.delete(site);
          this.add({ id: `building.complete:${jobId}`, tick: world.tick, kind: 'building.complete',
            x: structure.x, z: structure.z });
          if (structure.kind === 'spike-trap')
            this.add({ id: `building.trap-arm:${jobId}`, tick: world.tick, kind: 'building.trap-arm', x: structure.x, z: structure.z });
        }
      }
      if (watchedTargets.size && watchedTargets.has(structure.id)) structures.add(structure.id);
      if (watchedSwitches.size && watchedSwitches.has(structure.id) && canFlickPower(structure)) {
        const on = actualPowerSwitch(structure);
        switches.set(structure.id, on);
        const previousOn = this.switches.get(structure.id);
        if (this.initialized && previousOn !== undefined && previousOn !== on
          && this.flickJobs.get(structure.id) === on)
          this.add({ id: `power.switch-${on ? 'on' : 'off'}:${world.tick}:${structure.id}`,
            tick: world.tick, kind: on ? 'power.switch-on' : 'power.switch-off',
            x: structure.x, z: structure.z });
      }
      if (!audibleDoorKind(structure.kind) || !structure.door) continue;
      const open = structure.door.open;
      doors.set(structure.id, open);
      const previous = previousDoors.get(structure.id);
      if (this.initialized && previous !== undefined && previous !== open) {
        // Core Door_FenceGateManual: one gate sound for both movements.
        const kind = structure.kind === 'autodoor'
          ? open ? 'autodoor.open' : 'autodoor.close'
          : structure.kind === 'fence-gate' ? 'fencegate.move'
            : open ? 'door.open' : 'door.close';
        this.add({ id: `${kind}:${world.tick}:${structure.id}`, tick: world.tick,
          kind, x: structure.x, z: structure.z });
      }
    }
    // The deconstruction ledger is incremented only by a successful physical
    // finish. Match its delta to disappeared active jobs and their exact targets;
    // a cancellation or unrelated destruction must not sound like success.
    if (this.initialized && world.deconstructed.count > this.deconstructionCount) {
      const completed = [...this.deconstructionJobs.entries()].filter(([jobId, previous]) =>
        previous.reservedBy !== null && previous.progress > 0
        && !deconstructionJobs.has(jobId) && this.structures.has(previous.structureId)
        && !structures.has(previous.structureId));
      if (completed.length === world.deconstructed.count - this.deconstructionCount)
        for (const [jobId, previous] of completed)
          this.add({ id: `building.deconstructed:${jobId}:${previous.structureId}`,
            tick: world.tick, kind: 'building.deconstructed', x: previous.x, z: previous.z });
    }
    const core = this.coreCapture297 ?? world.tick * 10;
    const voiced = (voice: { kind: string; pitch: number; volume: number }) =>
      ({ kind: voice.kind as AudioCueKind, ...(voice.pitch !== 1 ? { pitch: voice.pitch } : {}),
        ...(voice.volume !== 1 ? { intensity: voice.volume } : {}) });
    for (const animal of world.wildlife?.animals ?? []) {
      const previous = this.animalStates.get(animal.id);
      if (!previous) newAnimalIdentity = true;
      if(animal.strike){
        melee.set(animal.id,animal.strike.atCore);
        if(this.initialized&&previousMelee.get(animal.id)!==animal.strike.atCore)
          this.add({id:`melee:${animal.strike.atCore}:${animal.id}`,tick:world.tick,kind:this.meleeKind(world,animal.id,'animal',animal.strike.atCore),x:animal.x,z:animal.z});
      }
      const nextInjuryId = animal.health?.nextInjuryId ?? 1;
      // Core Pawn_CallTracker, as a presentation clock (a hash, never the
      // simulation's random state): the first call one interval after the
      // animal is first seen, then one interval per call, a quarter of it while
      // aggressive; a fresh strike brings half of the calls forward.
      let calls = previous?.calls ?? 0;
      let nextCall = previous?.nextCall ?? world.tick + animalCallInterval(animal.id, calls, false);
      const strikeCore = animal.strike?.atCore;
      if (strikeCore !== undefined && previous && strikeCore !== previous.strikeCore) {
        const delay = animalStrikeCallDelay(animal.id, strikeCore);
        if (delay !== undefined) nextCall = Math.min(nextCall, world.tick + delay);
      }
      if (this.initialized && previous) {
        // Core soundDeath / soundWounded of the nearest life stage with a voice.
        if (animal.state === 'dead' && previous.state !== 'dead') {
          const voice = animalVoiceCue(animal.species, animalStage(animal), 'death');
          if (voice) this.add({ id: `animal.death:${world.tick}:${animal.id}`, tick: world.tick, ...voiced(voice), x: animal.x, z: animal.z });
        } else if (animal.state !== 'dead' && previous.state !== 'dead' && !animal.health?.death
          && nextInjuryId > previous.nextInjuryId) {
          const voice = animalVoiceCue(animal.species, animalStage(animal), 'hurt');
          if (voice) this.add({ id: `animal.hurt:${animal.id}:${nextInjuryId}`, tick: world.tick, ...voiced(voice), x: animal.x, z: animal.z });
        }
      }
      if (world.tick >= nextCall) {
        const aggressive = animalAggressive(animal, core);
        // Core TryDoCall: spawned, awake, not downed, not under fog.
        const cell = Math.floor(animal.z) * world.width + Math.floor(animal.x);
        if (this.initialized && previous && animal.state !== 'dead' && animal.state !== 'downed' && animal.state !== 'sleeping'
          && animal.shipCryptosleepHeldAt277 === undefined && world.tiles[cell]?.fogged !== true) {
          const verb: AnimalVoiceVerb = aggressive ? 'angry' : 'call';
          const voice = animalVoiceCue(animal.species, animalStage(animal), verb);
          if (voice) this.add({ id: `animal.${verb}:${animal.id}:${calls}`, tick: world.tick, ...voiced(voice), x: animal.x, z: animal.z });
        }
        calls++;
        nextCall = world.tick + animalCallInterval(animal.id, calls, aggressive);
      }
      // Core RaceProperties.soundEating while the animal chews its meal.
      if (animal.state === 'eating' && animal.meal)
        recordWork(animal.id, `animal-eat:${animal.meal.kind}:${animal.meal.id}`, animal.meal.progress,
          animalEatCue(animal.species) as AudioCueKind, animal.x, animal.z, true, ANIMAL_EATING_CUE_INTERVAL_TICKS);
      animalStates.set(animal.id, previous && previous.state === animal.state && previous.nextInjuryId === nextInjuryId
        && previous.nextCall === nextCall && previous.calls === calls && previous.strikeCore === strikeCore
        ? previous : { state: animal.state, nextInjuryId, nextCall, calls, strikeCore });
    }
    // Ordinary deaths become a physical corpse pile before the worker publishes
    // its snapshot. Observe that exact identity once, without scanning all piles
    // during snapshots where no previously live animal disappeared.
    // Every new row was looked up in the preceding map. If there are no
    // additions and the number of distinct IDs is unchanged, the two key
    // sets are exactly equal (also for public fixtures with repeated IDs).
    if (this.initialized && (newAnimalIdentity || animalStates.size !== this.animalStates.size)) {
      const missing = new Set<number>();
      for (const [id, previous] of this.animalStates)
        if (previous.state !== 'dead' && !animalStates.has(id)) missing.add(id);
      if (missing.size) for (const pile of world.piles) {
        const corpse = pile.corpse;
        if (!corpse || !missing.has(corpse.animalId) || !corpse.health.death) continue;
        const voice = animalVoiceCue(corpse.species, animalStage(corpse), 'death');
        if (!voice) continue;
        const owner = pile.owner;
        const position = owner.type === 'ground' ? owner
          : owner.type === 'pawn' ? world.pawns.find(pawn => pawn.id === owner.pawnId) : undefined;
        if (!position) continue;
        this.add({ id: `animal.death:${world.tick}:${corpse.animalId}`, tick: world.tick,
          ...voiced(voice), x: position.x, z: position.z });
      }
    }
    const lightningCount = world.weather?.lightningCount ?? 0;
    const lightning = world.weather?.lastLightning;
    if (this.initialized && lightningCount > this.lightningCount && lightning)
      this.add({ id: `weather.thunder:${lightning.coreTick}`, tick: world.tick,
        kind: 'weather.thunder', x: lightning.x, z: lightning.z });
    // Core JobDriver_PlantWork plays Harvest_Tree_Finish when the tree falls.
    // A worked chop job that disappeared with its tree gone felled it; a
    // cancelled job leaves the tree and a burning cell is not a felling. The
    // resource and fire lists are read only in that rare case.
    if (this.initialized) for (const [jobId, site] of this.chopJobs) {
      if (chopJobs.has(jobId)) continue;
      const standing = world.resources.some(resource => site.resourceId !== undefined
        ? resource.id === site.resourceId : resource.x === site.x && resource.z === site.z);
      const burning = (world.fires?.items ?? []).some(fire => fire.x === site.x && fire.z === site.z);
      if (!standing && !burning) this.add({ id: `woodcutting.fell:${jobId}`, tick: world.tick,
        kind: 'woodcutting.fell', x: site.x + .5, z: site.z + .5 });
    }
    // Core JobDriver_PlantWork plays the plant's soundHarvestFinish when a
    // harvest or a cut completes: the plant is gone, or its growth fell back.
    // A cancelled job leaves the grown plant. The plant is read through the
    // simulation's own cached cell map, only for a disappeared worked job.
    if (this.initialized) for (const [jobId, site] of this.harvestJobs) {
      if (harvestJobs.has(jobId)) continue;
      const plant = resourceAt(world, site.z * world.width + site.x);
      const same = plant !== undefined && (site.resourceId === undefined || plant.id === site.resourceId);
      const burning = (world.fires?.items ?? []).some(fire => fire.x === site.x && fire.z === site.z);
      if (!burning && (!same || (plant.growth ?? 1) < 0.5))
        this.add({ id: `farming.harvest-finish:${jobId}`, tick: world.tick, kind: 'farming.harvest-finish',
          x: site.x + .5, z: site.z + .5 });
    }
    // Core ResearchManager.FinishProject opens its completion dialog
    // (CommsWindow_Open); the count only grows when a project completes.
    const researchDone = completedResearch(world);
    if (this.initialized && researchDone > this.researchDone)
      this.add({ id: `ui.research-complete:${world.tick}:${researchDone}`, tick: world.tick,
        kind: 'ui.research-complete', x: 0, z: 0 });
    this.work = work;
    this.projectiles = projectiles;
    this.projectileArrivals = projectileArrivals;
    this.shooting = shooting;
    this.melee = melee;
    this.doors = doors;
    this.hauls = hauls;
    this.pawnStateScratch = this.pawnStates;
    this.animalStateScratch = this.animalStates;
    this.pawnStates = pawnStates;
    this.animalStates = animalStates;
    this.firefighting = firefighting;
    this.fireIds = fireIds;
    this.switches = switches;
    this.flickJobs = flickJobs;
    this.deconstructionJobs = deconstructionJobs;
    this.structures = structures;
    this.deconstructionCount = world.deconstructed.count;
    this.lightningCount = lightningCount;
    this.constructionJobs = constructionJobs;
    this.chopJobs = chopJobs;
    this.harvestJobs = harvestJobs;
    this.ingestion = ingestion;
    this.researchDone = researchDone;
    if (this.initialized && this.activeWorkSounds) for (const [pawnId, sound] of this.activeWorkSounds) {
      if (sound.stop && activeWorkSounds?.get(pawnId) !== sound)
        this.add({ id: `${sound.stop}:${world.tick}:${pawnId}:${sound.key}`, tick: world.tick, kind: sound.stop, x: sound.x, z: sound.z });
    }
    if (this.initialized && this.uninstalling) for (const [id, site] of this.uninstalling) {
      if (!uninstalling?.has(id) && world.packed.some(pack => pack.building.id === id))
        this.add({ id: `building.uninstalled:${id}:${world.tick}`, tick: world.tick, kind: 'building.uninstalled', x: site.x, z: site.z });
    }
    this.activeWorkSounds = activeWorkSounds;
    this.equipping = equipping;
    this.uninstalling = uninstalling;
    this.nextId = world.nextId;
    this.additional.capture(world, this.initialized, this.recordAdditional);
    for (const tail of this.shotTails) this.add(tail);
    this.shotTails.length = 0;
    this.initialized = true;
  }

  /** Owned copied peek: failed preparation/send leaves the live queue intact.
   * A publication token is local to this recorder, never Native provenance. */
  preparePublication297():PreparedAudioCuePublication297 {
    if(this.pending.length>MAX_PENDING_CUES)throw Error('Audio queue exceeded its existing bound');
    const prefix=this.pending.slice(),cues=Object.freeze(prefix.map(cue=>Object.freeze({...cue}))) as unknown as AudioCue[];
    const prepared=Object.freeze({cues});this.preparedPublications297.set(prepared,{generation:this.publicationGeneration297,prefix});return prepared;
  }
  /** Only after the synchronous real send and its publication commit. Appends
   * after capture survive; reset/drain/displacement revoke the old prefix. */
  commitPublication297(prepared:PreparedAudioCuePublication297):void {
    const held=this.preparedPublications297.get(prepared);
    if(!held||held.generation!==this.publicationGeneration297||held.prefix.length>this.pending.length||held.prefix.some((cue,i)=>this.pending[i]!==cue))throw Error('Stale audio publication');
    this.preparedPublications297.delete(prepared);this.pending.splice(0,held.prefix.length);this.publicationGeneration297++;
  }

  drain(): AudioCue[] {
    const cues = this.pending.slice();
    this.pending.length = 0;this.publicationGeneration297++;
    return cues;
  }

  private add(cue: AudioCue): void {
    if(this.coreCapture297!==undefined)cue={...cue,tick:this.coreCapture297/10};
    if (this.tickCount >= MAX_CUES_PER_TICK || this.pending.length >= MAX_PENDING_CUES) {
      // Keep severe interface alerts even if many local contacts occur on the
      // same tick. Presentation may discard one background cue, never a command.
      if (!SEVERE_CUES.has(cue.kind)) return;
      const sameTickFull = this.tickCount >= MAX_CUES_PER_TICK;
      const displaced = this.pending.findIndex(candidate =>
        (!sameTickFull || Math.floor(candidate.tick) === this.tick)
        && !SEVERE_CUES.has(candidate.kind));
      if (displaced < 0) return;
      if (Math.floor(this.pending[displaced]!.tick) === this.tick) this.tickCount--;
      this.pending.splice(displaced, 1);
    }
    this.pending.push(cue);
    this.tickCount++;
  }
}
