import * as THREE from 'three/webgpu';
import type { CameraMode } from '../CameraRig';
import { STARTING_ARRIVAL_BOX_PARTS } from '../StartingArrivalLayer';
import {
  CAPSULE_COM_Y,
  capsuleHandoffBoundary,
  capsuleImpactTicks,
  capsuleThrowProfile,
  createRoomThrowArc,
  sampleRoomThrowArc,
  type RoomThrowArc,
} from '../starting-capsule-physics';
import { IntroCharacterRig, INTRO_MAN_ASSET_URL } from './IntroCharacterRig';
import {
  INTRO_CAPSULE_RELEASE_TIMES,
  INTRO_CLOSE_UP_S,
  INTRO_HANDOFF_S,
  INTRO_PRE_UNPAUSE_S,
  INTRO_ROOM_ACT_END_S,
  INTRO_THROW_START_S,
  INTRO_TOTAL_DURATION_S,
  INTRO_WALK_END_S,
  INTRO_WALK_START_S,
  INTRO_CHARACTER_SHOWN_S,
  IntroChoreography,
} from './intro-camera-choreography';
import { IntroImpactDust } from './IntroImpactDust';
import { IntroCinemaOverlay } from '../../ui/intro-cinema-overlay';
import { IntroFoleyAudio } from '../../audio/intro-foley';
import { TICKS_PER_SECOND } from '../../sim/types';

export interface IntroPodTarget {
  readonly cell: { readonly x: number; readonly z: number };
  readonly fallDurationTicks: number;
}

export interface IntroCinematicConfig {
  readonly mapWidth: number;
  readonly mapHeight: number;
  readonly landing: { readonly x: number; readonly z: number };
  readonly pods: readonly IntroPodTarget[];
  readonly gameplayMode: CameraMode;
  readonly aspect: number;
  /** Centre of the globe that lights the night room (from RoomLayer), if any. */
  readonly lightGlobe?: { readonly x: number; readonly y: number; readonly z: number } | null;
  readonly overlayHost: HTMLElement | null;
  readonly isSoundEnabled: () => boolean;
  readonly getSoundVolume: () => number;
  readonly onHudOpacity: (opacity: number) => void;
  /** Optional early wake-up ~1 tick before handoff so the Worker finishes tick 1 with zero mid-air stall. */
  readonly onPreUnpause?: () => void;
  readonly onHandoffToSimulation: () => void;
  readonly onComplete: (skipped: boolean) => void;
}

export interface IntroCinematicSnapshot {
  readonly active: boolean;
  readonly elapsed: number;
  readonly phase: 'room' | 'walk' | 'close-up' | 'throw' | 'dive' | 'handoff' | 'done';
  readonly handedOff: boolean;
  readonly letterbox: number;
  readonly hudOpacity: number;
  /** 1 = black, 0 = clear. */
  readonly fade: number;
  /** 1 = night bedroom lit by the globes alone. */
  readonly night: number;
}

interface ScheduledImpact {
  readonly tick: number;
  readonly x: number;
  readonly z: number;
  readonly strength: number;
  readonly capsuleIndex: number;
  fired: boolean;
}

/** Post-handoff transient owner for capsule impact dust puffs & LEGO bounce foley.
 * Self-retires once every scheduled bounce has fired and all particles have faded out. */
export class IntroArrivalImpactEffect {
  readonly dust = new IntroImpactDust();
  private readonly schedule: ScheduledImpact[] = [];
  private readonly foley: IntroFoleyAudio;
  private lastTick = -1;
  private disposed = false;
  /** Optional listener (the cinematic camera shakes slightly on each hit). */
  onImpact: ((strength: number) => void) | null = null;

  constructor(
    pods: readonly IntroPodTarget[],
    throwDirX: number,
    throwDirZ: number,
    isSoundEnabled: () => boolean,
    getSoundVolume: () => number,
    /** Shared foley (one audio context for the whole intro); a private one is made otherwise. */
    foley?: IntroFoleyAudio,
  ) {
    this.foley = foley ? foley.share() : new IntroFoleyAudio(isSoundEnabled, getSoundVolume);
    pods.forEach((pod, capsuleIndex) => {
      const profile = capsuleThrowProfile(pod.cell.x, pod.cell.z, throwDirX, throwDirZ);
      const [t1, t2, t3] = capsuleImpactTicks(pod.fallDurationTicks);
      this.schedule.push(
        {
          tick: t1,
          x: pod.cell.x + profile.impact1Dx,
          z: pod.cell.z + profile.impact1Dz,
          strength: 1.0,
          capsuleIndex,
          fired: false,
        },
        {
          tick: t2,
          x: pod.cell.x + profile.impact2Dx,
          z: pod.cell.z + profile.impact2Dz,
          strength: 0.56,
          capsuleIndex,
          fired: false,
        },
        {
          tick: t3,
          x: pod.cell.x,
          z: pod.cell.z,
          strength: 0.26,
          capsuleIndex,
          fired: false,
        },
      );
    });
  }

  /** Advance impact triggers & dust physics. Returns true while active, false when ready to dispose & null out. */
  update(simTick: number, dt: number): boolean {
    if (this.disposed) return false;
    let remainingEvents = 0;
    for (const item of this.schedule) {
      if (item.fired) continue;
      if (simTick >= item.tick && (this.lastTick < 0 || this.lastTick < item.tick || simTick - item.tick < 2)) {
        item.fired = true;
        this.dust.spawnBurst(item.x, item.z, item.strength);
        this.foley.playCapsuleBounce(item.strength, item.capsuleIndex);
        this.onImpact?.(item.strength);
      } else if (simTick >= item.tick + 2) {
        // Skip stale impacts if simulation jumped far ahead.
        item.fired = true;
      } else {
        remainingEvents++;
      }
    }
    this.lastTick = simTick;
    const dustAlive = this.dust.update(dt);
    return remainingEvents > 0 || dustAlive;
  }

  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    this.onImpact = null;
    this.dust.dispose();
    this.foley.dispose();
    this.schedule.length = 0;
  }
}

/** Build one faithful 8-part capsule matching StartingArrivalLayer's geometry & palette. */
function buildIntroCapsuleGroup(
  sharedBox: THREE.BoxGeometry,
  materialsByHex: Map<number, THREE.MeshStandardNodeMaterial>,
): THREE.Group {
  const capsule = new THREE.Group();
  for (const [x, y, z, sx, sy, sz, tint] of STARTING_ARRIVAL_BOX_PARTS) {
    let mat = materialsByHex.get(tint);
    if (!mat) {
      mat = new THREE.MeshStandardNodeMaterial({
        color: tint,
        roughness: 0.56,
        metalness: 0.04,
      });
      materialsByHex.set(tint, mat);
    }
    const part = new THREE.Mesh(sharedBox, mat);
    // Offset by -CAPSULE_COM_Y so node rotation pivots around the exact same center of mass as StartingArrivalLayer!
    part.position.set(x, y - CAPSULE_COM_Y, z);
    part.scale.set(sx, sy, sz);
    part.castShadow = false;
    part.receiveShadow = false;
    part.frustumCulled = false;
    capsule.add(part);
  }
  return capsule;
}

/** Master director for the bedroom-to-diorama introductory cinematic.
 * Strictly transient: once complete or skipped, dispose() releases 100% of its GPU,
 * skeleton, animation mixer, DOM overlay, and audio resources so zero per-frame cost remains. */
export class IntroCinematicDirector {
  readonly group = new THREE.Group();
  readonly camera: THREE.PerspectiveCamera;
  readonly focusPoint = new THREE.Vector3();
  readonly choreography: IntroChoreography;

  private character: IntroCharacterRig | null;
  private readonly capsuleGroup = new THREE.Group();
  private readonly capsuleNodes: THREE.Group[] = [];
  private readonly capsuleBoxGeometry = new THREE.BoxGeometry(1, 1, 1);
  private readonly capsuleMaterials = new Map<number, THREE.MeshStandardNodeMaterial>();
  private readonly capsuleArcs: (RoomThrowArc | null)[] = [null, null, null];
  private readonly capsulePositions = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  private readonly config: IntroCinematicConfig;
  private readonly overlay: IntroCinemaOverlay | null;
  private readonly foley: IntroFoleyAudio;
  private readonly handHeldScale: number;

  private elapsed = 0;
  private preUnpaused = false;
  private handedOff = false;
  private characterRetired = false;
  private whooshPlayed = false;
  private lastLetterbox = 1;
  private lastHudOpacity = 0;
  private lastFade = 1;
  private lastNight = 1;
  private shakeEnergy = 0;
  private shakePhase = 0;
  private disposed = false;

  private readonly tmpHead = new THREE.Vector3();
  private readonly tmpPalm = new THREE.Vector3();
  private readonly tmpPalmVel = new THREE.Vector3();
  private readonly tmpCentroid = new THREE.Vector3();
  private readonly tmpPos = new THREE.Vector3();
  private readonly tmpQuat = new THREE.Quaternion();
  private readonly tmpEuler = new THREE.Euler(0, 0, 0, 'YXZ');
  private readonly tmpShake = new THREE.Vector3();
  private readonly tmpTarget = new THREE.Vector3();

  static async create(
    config: IntroCinematicConfig,
    assetUrl = INTRO_MAN_ASSET_URL,
  ): Promise<IntroCinematicDirector> {
    const choreo = new IntroChoreography(
      config.mapWidth,
      config.mapHeight,
      config.landing,
      config.gameplayMode,
      config.lightGlobe,
    );
    const character = await IntroCharacterRig.load(choreo.layout.unit, assetUrl);
    return new IntroCinematicDirector(config, choreo, character);
  }

  constructor(
    config: IntroCinematicConfig,
    choreography: IntroChoreography,
    character: IntroCharacterRig,
  ) {
    this.config = config;
    this.choreography = choreography;
    this.character = character;
    this.group.name = 'intro-cinematic-root';

    // Calibrate the walk cycle so the man finishes squarely on the balanced plant pose.
    character.calibrateWalkEndDistance(choreography.totalWalkDist);
    this.group.add(character.group);

    // Crisp tactile LEGO scale while lying in his palm (the size its slots were solved for);
    // converges smoothly to exact 1.0x gameplay scale right at handoff.
    this.handHeldScale = character.heldCapsuleScale;

    this.capsuleGroup.name = 'intro-held-and-thrown-capsules';
    const podCount = Math.max(1, Math.min(3, config.pods.length));
    for (let i = 0; i < podCount; i++) {
      const node = buildIntroCapsuleGroup(this.capsuleBoxGeometry, this.capsuleMaterials);
      node.name = `intro-capsule-${i}`;
      this.capsuleNodes.push(node);
      this.capsuleGroup.add(node);
    }
    this.group.add(this.capsuleGroup);

    this.camera = new THREE.PerspectiveCamera(47, Math.max(0.1, config.aspect), 0.5, 4000);
    this.camera.name = 'intro-cinematic-camera';

    this.foley = new IntroFoleyAudio(config.isSoundEnabled, config.getSoundVolume);
    this.overlay = config.overlayHost
      ? new IntroCinemaOverlay(config.overlayHost, () => this.skip())
      : null;

    // He and his capsules only enter in the second act.
    character.setVisible(false);
    this.capsuleGroup.visible = false;

    // Hide HUD cleanly before frame 0 and evaluate initial pose so there is zero frame-0 pop.
    config.onHudOpacity(0);
    this.evaluateAt(0, 0);
  }

  get isHandedOff(): boolean {
    return this.handedOff;
  }

  /** Arrival clock owned by the intro from the throw handoff. The room arc reaches the
   * StartingArrivalLayer u=0 state at INTRO_HANDOFF_S with the velocity of a fall played at
   * TICKS_PER_SECOND (the intro runs the colony at speed 1), so following this clock keeps the
   * flight C¹ through the handoff and frame-smooth until the landing, whatever the cadence and
   * latency of the simulation's confirmed ticks. Null before the handoff and once finished. */
  get arrivalTick(): number | null {
    return this.handedOff && !this.disposed ? Math.max(0, this.elapsed - INTRO_HANDOFF_S) * TICKS_PER_SECOND : null;
  }

  get state(): IntroCinematicSnapshot {
    const t = this.elapsed;
    const phase = this.disposed
      ? 'done'
      : t < INTRO_ROOM_ACT_END_S ? 'room'
        : t < INTRO_CLOSE_UP_S ? 'walk'
          : t < INTRO_THROW_START_S ? 'close-up'
            : t < INTRO_CAPSULE_RELEASE_TIMES[0] ? 'throw'
              : t < INTRO_HANDOFF_S ? 'dive'
                : 'handoff';
    return {
      active: !this.disposed,
      elapsed: this.elapsed,
      phase,
      handedOff: this.handedOff,
      letterbox: this.lastLetterbox,
      hudOpacity: this.lastHudOpacity,
      fade: this.lastFade,
      night: this.lastNight,
    };
  }

  /** Night-room weight for the bedroom lighting (1 = lit by the globes alone). */
  get night(): number {
    return this.disposed ? 0 : this.lastNight;
  }

  /** While the camera films the bedroom (until the first release), decor between the
   * camera and the map must stay whole: the gameplay occlusion mask is suspended. */
  get roomShot(): boolean {
    return !this.disposed && this.elapsed < INTRO_CAPSULE_RELEASE_TIMES[0];
  }

  /** Capsule impact on the diorama mat: a short, decaying camera shake while settling. */
  kick(strength: number): void {
    if (this.disposed) return;
    this.shakeEnergy = Math.min(1.4, this.shakeEnergy + Math.max(0, strength));
  }

  resize(aspect: number): void {
    if (this.disposed || !Number.isFinite(aspect) || aspect <= 0) return;
    this.camera.aspect = aspect;
    this.camera.updateProjectionMatrix();
  }

  /** Advance the cinematic clock by dt seconds. Returns true while active, false once finished. */
  update(dt: number): boolean {
    if (this.disposed) return false;
    const clampedDt = Math.min(Math.max(dt, 0), 0.05);
    this.elapsed += clampedDt;
    this.evaluateAt(this.elapsed, clampedDt);

    if (this.elapsed >= INTRO_TOTAL_DURATION_S) {
      this.finish(false);
      return false;
    }
    return true;
  }

  /** Diagnostics: advance in fixed 1/60 s steps up to `seconds` (forward only). */
  seek(seconds: number): void {
    while (!this.disposed && this.elapsed + 1e-6 < seconds) {
      if (!this.update(Math.min(1 / 60, seconds - this.elapsed))) return;
    }
  }

  /** Allow Escape / Space / Skip button to jump straight to clean gameplay handoff with zero residue. */
  skip(): void {
    if (this.disposed) return;
    if (!this.handedOff) {
      this.handedOff = true;
      this.capsuleGroup.visible = false;
      this.config.onHandoffToSimulation();
    }
    this.finish(true);
  }

  /** Make the hidden character and capsules visible to renderer.compileAsync (which skips
   * invisible objects), so their pipelines are ready before he walks in. Returns the restore. */
  prepareForCompile(): () => void {
    const character = this.character?.group ?? null;
    const characterVisible = character?.visible ?? false, capsulesVisible = this.capsuleGroup.visible;
    if (character) character.visible = true;
    this.capsuleGroup.visible = true;
    return () => {
      if (character && !this.disposed) character.visible = characterVisible;
      if (!this.disposed) this.capsuleGroup.visible = capsulesVisible;
    };
  }

  /** Create the lightweight post-handoff dust + LEGO bounce foley tracker using the exact throw vector. */
  createImpactEffect(): IntroArrivalImpactEffect {
    return new IntroArrivalImpactEffect(
      this.config.pods,
      this.choreography.throwDirX,
      this.choreography.throwDirZ,
      this.config.isSoundEnabled,
      this.config.getSoundVolume,
      this.foley,
    );
  }

  /** Open the intro's audio context now (during setup) rather than on the first footstep. */
  prepareAudio(): void {
    this.foley.prepare();
  }

  private evaluateAt(t: number, dt: number): void {
    // 1. Update character walk or throw pose (and retire character early once deep inside the diorama!).
    if (this.character && !this.characterRetired && t >= INTRO_CHARACTER_SHOWN_S) {
      if (!this.character.group.visible) {
        this.character.setVisible(true);
        this.capsuleGroup.visible = !this.handedOff;
      }
      if (t <= INTRO_WALK_END_S) {
        const walk = this.choreography.sampleWalk(t);
        this.character.setRootTransform(walk.x, this.choreography.layout.floorY, walk.z, walk.yaw);
        const step = this.character.applyWalkPose({
          traveledWorldDist: walk.traveledDist,
          speedRatio: walk.speedRatio,
          turnBankRad: walk.turnBankRad,
          lookPitchRad: walk.lookPitchRad,
          lookYawRad: walk.lookYawRad,
        });
        if (step) this.foley.playFootstep(walk.onRug, step);
      } else {
        this.character.setRootTransform(
          this.choreography.standPos.x,
          this.choreography.layout.floorY,
          this.choreography.standPos.z,
          this.choreography.standYaw,
        );
        const holdTime = t - INTRO_WALK_END_S;
        if (t < INTRO_THROW_START_S) {
          // The quiet beat: feet settle, he looks at the capsules in his palm, then at the table.
          const blend = THREE.MathUtils.smoothstep(holdTime, 0, 0.4);
          this.character.applyThrowPose(0, blend, holdTime);
          this.character.applyHoldGesture(holdTime, INTRO_THROW_START_S - INTRO_WALK_END_S);
        } else {
          this.character.applyThrowPose(t - INTRO_THROW_START_S, 1, holdTime);
        }
      }

      this.character.getHeadWorldPosition(this.tmpHead);
      this.character.getRightPalmWorldPosition(this.tmpPalm);
      this.character.sampleRightPalmVelocity(dt, this.tmpPalmVel);

      // Once camera is fully inside the clearing after handoff, retire the character immediately.
      if (this.handedOff && t >= INTRO_HANDOFF_S + 0.35) {
        this.retireCharacterAndIntroCapsules();
      }
    }

    // 2. Update the 3 capsules (cupped in palm -> staggered C¹ ballistic launch -> handoff!).
    if (!this.handedOff) {
      if (!this.whooshPlayed && t >= INTRO_CAPSULE_RELEASE_TIMES[0] - 0.06) {
        this.whooshPlayed = true;
        this.foley.playThrowWhoosh();
      }

      this.tmpCentroid.set(0, 0, 0);
      const count = this.capsuleNodes.length;
      for (let i = 0; i < count; i++) {
        const node = this.capsuleNodes[i]!;
        const pod = this.config.pods[i];
        const releaseT = INTRO_CAPSULE_RELEASE_TIMES[i] ?? INTRO_CAPSULE_RELEASE_TIMES[0];

        if (t < releaseT) {
          // Physically nestled in the character's cupped right hand.
          if (this.character && this.character.group.visible) {
            this.character.sampleHeldCapsulePose(i, this.handHeldScale, this.tmpPos, this.tmpQuat);
            node.position.copy(this.tmpPos);
            node.quaternion.copy(this.tmpQuat);
            node.scale.setScalar(this.handHeldScale);
          }
        } else {
          // Lazily solve the exact C¹ ballistic arc at the capsule's release instant!
          let arc = this.capsuleArcs[i];
          if (!arc && pod) {
            const releasePos = new THREE.Vector3();
            const releaseQuat = new THREE.Quaternion();
            if (this.character) {
              this.character.sampleHeldCapsulePose(i, this.handHeldScale, releasePos, releaseQuat);
            } else {
              releasePos.copy(this.tmpPalm);
            }
            const boundary = capsuleHandoffBoundary(
              pod.cell.x,
              pod.cell.z,
              pod.fallDurationTicks,
              this.choreography.throwDirX,
              this.choreography.throwDirZ,
            );
            // Graceful parabolic lob cleanly clearing the cardboard diorama rim while staying
            // squarely inside the dive camera's golden frame!
            const minApexY = Math.max(
              this.choreography.dioramaRimY + this.choreography.layout.unit * 0.28,
              releasePos.y + this.choreography.layout.unit * 0.14,
            );
            arc = createRoomThrowArc({
              releaseTime: releaseT,
              handoffTime: INTRO_HANDOFF_S,
              releasePos,
              handVelocity: this.tmpPalmVel,
              minApexY,
              boundary,
              releaseScale: this.handHeldScale,
            });
            this.capsuleArcs[i] = arc;
          }
          if (arc) {
            const { scale } = sampleRoomThrowArc(arc, t, this.tmpPos, this.tmpEuler);
            node.position.set(this.tmpPos.x, this.tmpPos.y + CAPSULE_COM_Y * scale, this.tmpPos.z);
            node.quaternion.setFromEuler(this.tmpEuler);
            node.scale.setScalar(scale);
          }
        }
        this.capsulePositions[i]!.copy(node.position);
        this.tmpCentroid.add(node.position);
      }
      if (count > 0) this.tmpCentroid.divideScalar(count);

      // Pre-wake the simulation Worker 1 tick early so tick 1 lands seamlessly right at handoff.
      if (!this.preUnpaused && t >= INTRO_PRE_UNPAUSE_S) {
        this.preUnpaused = true;
        this.config.onPreUnpause?.();
      }

      // Exact C¹ handoff to StartingArrivalLayer + live simulation!
      if (t >= INTRO_HANDOFF_S) {
        this.handedOff = true;
        this.capsuleGroup.visible = false;
        this.config.onHandoffToSimulation();
      }
    } else {
      this.tmpCentroid.copy(this.choreography.landing);
    }

    // 3. Evaluate cinematic camera, rack-focus DoF, fades, letterbox bars, night room & HUD reveal.
    const cam = this.choreography.sampleCamera(t, this.tmpHead, this.tmpPalm, this.tmpCentroid);
    this.camera.position.copy(cam.position);
    this.tmpTarget.copy(cam.target);
    // Capsule hits: a short decaying tremor of the settling camera (screen-space ~1/3 cell),
    // fully gone before the gameplay rig takes over.
    if (this.shakeEnergy > 1e-3 && cam.shakeWeight > 0) {
      this.shakePhase += dt;
      const p = this.shakePhase, a = this.shakeEnergy * cam.shakeWeight * 0.32;
      this.tmpShake.set(Math.sin(p * 47.1) + 0.5 * Math.sin(p * 91.7 + 1.3), Math.sin(p * 53.3 + 0.7) * 0.6, Math.sin(p * 41.9 + 2.1));
      this.camera.position.addScaledVector(this.tmpShake, a);
      this.tmpTarget.addScaledVector(this.tmpShake, a * 0.85);
    }
    this.shakeEnergy *= Math.exp(-dt / 0.2);
    this.camera.fov = cam.fovDeg;
    this.camera.near = cam.near;
    this.camera.far = cam.far;
    this.camera.up.copy(cam.up);
    this.camera.lookAt(this.tmpTarget);
    this.camera.updateProjectionMatrix();
    this.camera.updateMatrixWorld();
    this.focusPoint.copy(cam.focusPoint);

    this.lastLetterbox = cam.letterbox;
    this.lastFade = cam.fade;
    this.lastNight = cam.night;
    this.overlay?.update(cam.letterbox, t, cam.fade);

    if (Math.abs(cam.hudOpacity - this.lastHudOpacity) > 0.001) {
      this.lastHudOpacity = cam.hudOpacity;
      this.config.onHudOpacity(cam.hudOpacity);
    }
  }

  private retireCharacterAndIntroCapsules(): void {
    if (this.characterRetired) return;
    this.characterRetired = true;
    this.character?.dispose();
    this.character = null;
    this.capsuleGroup.removeFromParent();
    this.capsuleGroup.clear();
    this.capsuleNodes.length = 0;
    this.capsuleBoxGeometry.dispose();
    for (const mat of this.capsuleMaterials.values()) mat.dispose();
    this.capsuleMaterials.clear();
  }

  private finish(skipped: boolean): void {
    if (this.disposed) return;
    this.lastLetterbox = 0;
    this.lastHudOpacity = 1;
    this.lastFade = 0;
    this.lastNight = 0;
    this.config.onHudOpacity(1);
    const onComplete = this.config.onComplete;
    this.dispose();
    onComplete(skipped);
  }

  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    this.retireCharacterAndIntroCapsules();
    this.overlay?.dispose();
    this.foley.dispose();
    this.group.removeFromParent();
    this.group.clear();
  }
}
