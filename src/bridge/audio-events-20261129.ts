import { effectiveCore297 } from '../sim/core-phase-297';
import { constructionRecipe } from '../sim/construction-materials';
import { structureById } from '../sim/structure-navigation';
import type { Cell, Structure, World, WorldEvent } from '../sim/types';
import type { RaidArrival333 } from '../sim/raid-arrival-333';
import type { AudioCue, AudioCueKind } from './audio-cues';

const METALS = new Set(['steel', 'plasteel', 'uranium', 'gold', 'silver']);
function surfaceOf(structure: Structure): 'wood' | 'masonry' | 'metal' | undefined {
  const material = structure.material ?? constructionRecipe(structure).ingredients[0]?.item;
  if (material === 'wood') return 'wood';
  if (material && METALS.has(material)) return 'metal';
  if (material?.endsWith('-block') || material === 'jade') return 'masonry';
}

const GLOBAL: Cell = { x: 0, z: 0 };
type Report = (cue: AudioCue) => void;

export class AdditionalAudioEvents {
  private lastEvent: WorldEvent | undefined;
  private eventSerial = 0;
  private core = -1;
  private tick = -1;
  private structures: readonly Structure[] = [];
  private destroyed = 0;
  private deconstructed = 0;
  private readonly spraying = new Set<number>();
  private readonly roped = new Map<number, number>();
  private readonly landed = new Set<number>();
  private openedStartingPods = 0;
  private geyserTick = -1;
  private raidCore = -1;
  private cargo: NonNullable<World['miscIncidents']>['resourcePod305'];

  projectileSurface(world: World, target: string | null): AudioCueKind {
    if (!target?.startsWith('structure:')) return 'weapon.impact-barrier';
    const id = Number(target.slice(10));
    const structure = structureById(world, id) ?? this.structures.find(row => row.id === id);
    const surface = structure && surfaceOf(structure);
    return surface === 'wood' || surface === 'metal' ? `combat.impact-${surface}` : 'weapon.impact-barrier';
  }

  rope(world: World, actor: World['pawns'][number], report: Report, initialized: boolean): void {
    const until = actor.animalHandling?.ropeUntil377;
    if (until === undefined || this.roped.get(actor.id) === until) return;
    this.roped.set(actor.id, until);
    if (initialized) report({ kind: 'tool.rope', id: `rope:${actor.id}:${until}`, tick: world.tick, x: actor.x, z: actor.z });
  }

  capture(world: World, initialized: boolean, report: Report): void {
    const core = effectiveCore297(world);
    function emit(kind: AudioCueKind, key: string | number, cell = GLOBAL): void {
      report({ kind, id: `${kind}:${key}`, tick: world.tick, x: cell.x, z: cell.z });
    }
    const destroyed = world.destroyed?.count ?? 0;
    if (initialized && destroyed > this.destroyed && this.structures !== world.structures &&
      world.deconstructed.count === this.deconstructed) {
      // Reconcile the destruction ledger against actual disappearance. Mixed
      // changes without one missing structure per reported loss are ambiguous.
      const missing = this.structures.filter(s => !structureById(world, s.id));
      if (missing.length === destroyed - this.destroyed) for (const s of missing) {
        if (world.packed.some(p => p.building.id === s.id)) continue;
        const surface = surfaceOf(s);
        if (s.kind === 'spike-trap' && world.events.at(-1) !== this.lastEvent &&
          world.events.some(event => event !== this.lastEvent && event.tick === world.tick
            && event.message.startsWith('Piège à pointes déclenché')))
          emit('building.trap-spring', s.id, s);
        else if (surface) emit(`building.collapse-${surface}`, s.id, s);
      }
    }
    const freshEvent = world.events.at(-1);
    if (initialized && freshEvent !== this.lastEvent) {
      const anchor = this.lastEvent ? world.events.lastIndexOf(this.lastEvent) : -1;
      const start = anchor >= 0 ? anchor + 1 : world.events.length - 1;
      for (let i = Math.max(0, start); i < world.events.length; i++) {
        const row = world.events[i]!;
        if (row.tick < this.tick) continue;
        const shield=row.shieldImpact397;
        if(shield){
          emit(shield.kind==='absorb'?'combat.impact-metal':'building.collapse-metal',`shield:${shield.pawnId}:${shield.core}`,{x:shield.x+.5,z:shield.z+.5});
          continue;
        }
        const message = row.message;
        if (message.startsWith('Effondrement : ') || message.startsWith('Toit traversé : '))
          emit('building.roof-collapse', this.eventSerial++);
        else if (message.endsWith(' · mèche allumée.')) {
          for (const s of world.structures) {
            const wick = s.iedWick357;
            if (wick && wick.startedAtCore >= this.core && wick.startedAtCore <= core && wick.endCore - wick.startedAtCore === 14)
              emit('building.trap-spring', `ied:${s.id}:${wick.startedAtCore}`, s);
          }
        }
        else if (message.startsWith('L’inspiration de ') && message.includes(' prend fin ('))
          emit('ui.message-neutral', this.eventSerial++);
        else if (message.includes(' rejoint la colonie. Ses poursuivants sont toujours attendus.'))
          emit('ui.message-positive', this.eventSerial++);
        else if (message.startsWith('Poursuite de ') && message.includes(' le bandit annoncé est entré'))
          emit('ui.message-negative', this.eventSerial++);
      }
    }
    this.lastEvent = freshEvent;
    const geysers = world.geysers;
    if (geysers && geysers.atTick !== this.geyserTick) {
      this.geyserTick = geysers.atTick;
      for (const g of geysers.items) {
        if (g.sprayTicksLeft === 0) this.spraying.delete(g.id);
        else if (!this.spraying.has(g.id)) {
          this.spraying.add(g.id);
          if (initialized) emit('ambience.geyser', `${g.id}:${world.tick}`, g);
        }
      }
    }
    const cargo = world.miscIncidents?.resourcePod305;
    if (initialized) {
      if (cargo && cargo.start !== this.cargo?.start) emit('pod.fall', `cargo:${cargo.start}`, cargo.cell);
      if (cargo && this.tick < cargo.landAt && cargo.landAt <= world.tick)
        emit('pod.impact', `cargo:${cargo.start}`, cargo.cell);
      if (!cargo && this.cargo && world.tick >= this.cargo.openAt)
        emit('pod.open', `cargo:${this.cargo.start}`, this.cargo.cell);
    }
    const starting = world.startingArrival;
    if (starting) {
      if (starting.phase !== 'opened') for (const pod of starting.pods) {
        const landed = 'phase' in pod ? pod.phase === 'landed' : starting.phase === 'landed';
        if (!landed || this.landed.has(pod.id)) continue;
        this.landed.add(pod.id);
        if (initialized) emit('pod.impact', `start:${pod.id}`, pod.cell);
      }
      const opened = starting.phase === 'opened' ? starting.cells
        : starting.profile === 'crashlanded-pods-core256-v1' ? starting.openedCells : undefined;
      if (opened) {
        if (initialized) for (let i = this.openedStartingPods; i < opened.length; i++)
          emit('pod.open', `start:${i}`, opened[i]);
        this.openedStartingPods = opened.length;
      }
    }
    // The active raid receipts survive their opening. Scan only at the
    // local boundary, keeping a separate cursor for this slower cadence.
    if (!initialized) this.raidCore = core;
    else if (world.raids && world.tick !== this.tick) {
      const validAt = (at: number) => at > this.raidCore && at <= core;
      const raidPods = (arrival: RaidArrival333 | undefined) => {
        if (!arrival?.pods) return;
        for (const pod of arrival.pods) {
          if (validAt(arrival.atCore)) emit('pod.fall', `raid:${pod.pawnId}`, pod.cell);
          if (pod.roofHit && validAt(pod.landAtCore)) emit('pod.impact', `raid:${pod.pawnId}`, pod.cell);
          if (pod.openedAtCore !== undefined && validAt(pod.openedAtCore))
            emit('pod.open', `raid:${pod.pawnId}`, pod.cell);
        }
      };
      raidPods(world.raids.active?.arrival333);
      if (world.raids.extraActive261) for (const raid of world.raids.extraActive261) raidPods(raid.arrival333);
      raidPods(world.raids.mechActive?.arrival657);
      if (world.raids.extraMechActive261) for (const raid of world.raids.extraMechActive261) raidPods(raid.arrival657);
      this.raidCore = core;
    }
    this.cargo = cargo;
    this.structures = world.structures;
    this.destroyed = destroyed;
    this.deconstructed = world.deconstructed.count;
    this.tick = world.tick;
    this.core = core;
  }
}
