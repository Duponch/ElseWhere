import * as THREE from 'three/webgpu';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { CAPSULE_COM_Y } from '../starting-capsule-physics';
import {
  CARRY_ARM_OFFSETS,
  THROW_PLANT_WALK_PHASE,
  THROW_POSE_BONES,
  createThrowPoseFrame,
  evaluateThrowPose,
  type BoneLocalDelta,
} from './intro-throw-clip';

export const INTRO_MAN_ASSET_URL = '/assets/intro/man.glb';
/** Skinned height of Man.glb in Idle pose (verified: maxY 4.808 - minY -0.004). */
export const INTRO_MAN_MODEL_HEIGHT = 4.812;
/** Target height in RoomLayout units (~1.78 m in a 2.90 m room with 0.71 m table). */
export const INTRO_MAN_HEIGHT_IN_ROOM_UNITS = 3.05;

/** Warm matte pastel-friendly palette matching Elsewhere's sunlit bedroom aesthetic. */
const MATERIAL_PALETTE: Readonly<Record<string, { color: number; roughness: number; metalness: number }>> = {
  Shirt: { color: 0x4f6b6e, roughness: 0.90, metalness: 0 },
  Skin: { color: 0xdba67e, roughness: 0.76, metalness: 0 },
  Pants: { color: 0x423d3a, roughness: 0.92, metalness: 0 },
  Eyes: { color: 0x1f1c1b, roughness: 0.42, metalness: 0 },
  Socks: { color: 0xd1c7b6, roughness: 0.95, metalness: 0 },
  Hair: { color: 0x332721, roughness: 0.86, metalness: 0 },
};

const RIGHT_ARM_BONES = new Set([
  'ShoulderR', 'UpperArmR', 'LowerArmR', 'PalmR', 'MiddleHandR', 'FingersR', 'Thumb1R', 'Thumb2R',
]);

const STRIDE_SAMPLES = 256;
const CARRY_ARM_ENTRIES = Object.entries(CARRY_ARM_OFFSETS);
/** Bones on which applyWalkPose layers a delta over the sampled walk clip. */
const WALK_LAYERED_BONES = [...Object.keys(CARRY_ARM_OFFSETS), 'Torso', 'Neck', 'Head'];
const LEFT_STRIKE_PHASE = 0.33;
const RIGHT_STRIKE_PHASE = 0.87;

interface StrideTable {
  readonly duration: number;
  readonly cycleDistanceModel: number;
  readonly cumDist: Float32Array;
}

interface SavedTransform {
  readonly pos: THREE.Vector3;
  readonly quat: THREE.Quaternion;
}

/** Build an exact planted-foot cumulative arc-length table from Man_Walk's FootL/FootR tracks.
 * Driving walk animation phase from this table eliminates foot sliding at every speed. */
function buildWalkStrideTable(
  root: THREE.Object3D,
  walkClip: THREE.AnimationClip,
  footL: THREE.Object3D | undefined,
  footR: THREE.Object3D | undefined,
): StrideTable {
  const duration = Math.max(0.1, walkClip.duration);
  const mixer = new THREE.AnimationMixer(root);
  const action = mixer.clipAction(walkClip);
  action.play();

  const lz = new Float32Array(STRIDE_SAMPLES + 1);
  const ly = new Float32Array(STRIDE_SAMPLES + 1);
  const rz = new Float32Array(STRIDE_SAMPLES + 1);
  const ry = new Float32Array(STRIDE_SAMPLES + 1);
  const pos = new THREE.Vector3();

  for (let i = 0; i <= STRIDE_SAMPLES; i++) {
    const t = (i / STRIDE_SAMPLES) * duration;
    mixer.setTime(t);
    root.updateMatrixWorld(true);
    if (footL) { footL.getWorldPosition(pos); lz[i] = pos.z; ly[i] = pos.y; }
    if (footR) { footR.getWorldPosition(pos); rz[i] = pos.z; ry[i] = pos.y; }
  }
  mixer.stopAllAction();
  mixer.uncacheRoot(root);

  const cumDist = new Float32Array(STRIDE_SAMPLES + 1);
  const velocities = new Float32Array(STRIDE_SAMPLES);
  let fallbackSum = 0, fallbackCount = 0;

  for (let i = 0; i < STRIDE_SAMPLES; i++) {
    const dl = Math.max(0, lz[i]! - lz[i + 1]!);
    const dr = Math.max(0, rz[i]! - rz[i + 1]!);
    const lGrounded = 1 - THREE.MathUtils.smoothstep(Math.min(ly[i]!, ly[i + 1]!), 0.06, 0.13);
    const rGrounded = 1 - THREE.MathUtils.smoothstep(Math.min(ry[i]!, ry[i + 1]!), 0.06, 0.13);
    const weight = lGrounded + rGrounded;
    if (weight > 0.1) {
      const v = (dl * lGrounded + dr * rGrounded) / weight;
      velocities[i] = v;
      fallbackSum += v;
      fallbackCount++;
    } else {
      velocities[i] = -1;
    }
  }
  const meanStep = fallbackCount > 0 ? fallbackSum / fallbackCount : 4.42 / STRIDE_SAMPLES;
  for (let i = 0; i < STRIDE_SAMPLES; i++) {
    const v = velocities[i]! < 0 ? meanStep : Math.max(meanStep * 0.65, velocities[i]!);
    cumDist[i + 1] = cumDist[i]! + v;
  }
  const total = Math.max(1.0, cumDist[STRIDE_SAMPLES]!);
  return { duration, cycleDistanceModel: total, cumDist };
}

/** Invert the stride table: given cumulative model distance traveled, return exact walk phase φ ∈ [0, 1). */
function distanceToWalkPhase(table: StrideTable, modelDist: number): number {
  const wrapped = ((modelDist % table.cycleDistanceModel) + table.cycleDistanceModel) % table.cycleDistanceModel;
  let lo = 0, hi = STRIDE_SAMPLES;
  while (lo + 1 < hi) {
    const mid = (lo + hi) >> 1;
    if (table.cumDist[mid]! <= wrapped) lo = mid;
    else hi = mid;
  }
  const d0 = table.cumDist[lo]!, d1 = table.cumDist[hi]!;
  const frac = d1 > d0 ? (wrapped - d0) / (d1 - d0) : 0;
  return (lo + frac) / STRIDE_SAMPLES;
}

/** Create a soft matte radial contact-shadow disc placed directly on the bedroom floor. */
function createContactShadowMesh(radius: number): {
  mesh: THREE.Mesh;
  texture: THREE.DataTexture;
  material: THREE.MeshBasicNodeMaterial;
} {
  const size = 64;
  const data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = (x + 0.5) / size * 2 - 1;
      const v = (y + 0.5) / size * 2 - 1;
      const r = Math.hypot(u, v);
      const a = Math.max(0, 1 - r * r);
      const alpha = Math.round(a * a * 0.34 * 255);
      const idx = (y * size + x) * 4;
      data[idx] = 28; data[idx + 1] = 22; data[idx + 2] = 18; data[idx + 3] = alpha;
    }
  }
  const texture = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearFilter;
  texture.needsUpdate = true;
  const material = new THREE.MeshBasicNodeMaterial({
    map: texture,
    transparent: true,
    depthWrite: false,
    opacity: 0.9,
  });
  const geom = new THREE.PlaneGeometry(radius * 2, radius * 2);
  geom.rotateX(-Math.PI / 2);
  const mesh = new THREE.Mesh(geom, material);
  mesh.name = 'intro-man-contact-shadow';
  mesh.renderOrder = 1;
  return { mesh, texture, material };
}

/** Size of the held capsules relative to the man's model scale: the size the palm slots
 * below were solved for (a LEGO-like brick in a full-size palm). */
export const HELD_CAPSULE_TO_MODEL_SCALE = 0.043825;
/** Three capsules lying in the cup of the right palm, solved offline against Man.glb's skinned
 * hand in the held pose (MiddleHandR frame, model units: across toward the thumb, along toward
 * the fingertips, inner palm normal): centre of each capsule's bottom face, the normal of the
 * palm surface under it, and its yaw about that normal. Every footprint rests on the palm with
 * no overhang, clear of the thumb, of the curled fingers and of the other two capsules. */
const HELD_CAPSULE_SLOTS = [
  { bottom: [0.01892, 0.0262, 0.03103], normal: [0.1329, 0.1169, 0.9842], yaw: 0.16 },
  { bottom: [0.09196, 0.02211, 0.0206], normal: [0.086, 0.0711, 0.9938], yaw: -0.1 },
  { bottom: [0.05896, 0.13771, 0.01718], normal: [0.1089, -0.1001, 0.989], yaw: 1.47 },
] as const;
/** The slots fit the cupped hand (handOpen ≤ HELD_HAND_OPEN_REST). As the hand opens to release
 * them, the knuckle bone the slots ride on turns ~14° against the wrist part of the palm, which
 * rises under the capsules: they lift off the palm by this much (model units per unit of
 * opening), as if flicked out by the opening hand, instead of sinking into it. */
const HELD_HAND_OPEN_REST = 0.15, HELD_RELEASE_LIFT = 0.027;

/** Rigged, foot-locked human character controller for the bedroom intro cinematic.
 * Completely self-contained; dispose() releases all GPU/CPU resources on early-exit. */
export class IntroCharacterRig {
  readonly group = new THREE.Group();
  readonly modelScale: number;
  readonly cycleDistanceWorld: number;

  private readonly modelRoot: THREE.Object3D;
  private readonly mixer: THREE.AnimationMixer;
  private readonly walkAction: THREE.AnimationAction;
  private readonly strideTable: StrideTable;
  private readonly bones = new Map<string, THREE.Object3D>();
  private readonly idlePose = new Map<string, SavedTransform>();
  private readonly plantPose = new Map<string, SavedTransform>();
  private readonly materials: THREE.Material[] = [];
  private readonly geometries: THREE.BufferGeometry[] = [];
  private readonly contactShadow: {
    mesh: THREE.Mesh;
    texture: THREE.DataTexture;
    material: THREE.MeshBasicNodeMaterial;
  };

  private readonly tmpEuler = new THREE.Euler(0, 0, 0, 'XYZ');
  private readonly tmpQuat = new THREE.Quaternion();
  private readonly tmpQuat2 = new THREE.Quaternion();
  private readonly throwFrame = createThrowPoseFrame();
  /** Opening of the right hand beyond the cupped hold (0 while carrying or holding). */
  private releaseOpening = 0;
  /** Clip-sampled rotations of the bones the walk layers additive deltas onto, as the mixer last
   * wrote them. AnimationMixer only writes a bone when its sampled value changes, so without
   * restoring these first a repeated clip time (held frame, frozen clock, walk start or halt)
   * would stack the deltas frame after frame and fold the torso over. */
  private readonly walkBase = new Map<string, THREE.Quaternion>();
  private walkBaseValid = false;
  private readonly tmpVec = new THREE.Vector3();
  private readonly tmpVec2 = new THREE.Vector3();
  private readonly tmpVec3 = new THREE.Vector3();
  private readonly tmpMat = new THREE.Matrix4();
  private readonly palmRight = new THREE.Vector3();
  private readonly palmDown = new THREE.Vector3();
  private readonly palmUpNormal = new THREE.Vector3();
  private readonly lastHandPos = new THREE.Vector3();
  private hasLastHandPos = false;
  private lastWalkPhase = -1;
  private startDistanceOffsetModel = 0;
  private disposed = false;

  /** Scale of the capsules held in his right palm (see HELD_CAPSULE_SLOTS). */
  get heldCapsuleScale(): number { return HELD_CAPSULE_TO_MODEL_SCALE * this.modelScale; }

  static async load(roomUnit: number, assetUrl = INTRO_MAN_ASSET_URL): Promise<IntroCharacterRig> {
    const loader = new GLTFLoader();
    const gltf = await loader.loadAsync(assetUrl);
    return new IntroCharacterRig(gltf.scene, gltf.animations, roomUnit);
  }

  /** Construct from a parsed GLTF scene & clips (also usable directly in Node tests). */
  constructor(modelRoot: THREE.Object3D, animations: readonly THREE.AnimationClip[], roomUnit: number) {
    this.group.name = 'intro-cinematic-character';
    this.modelRoot = modelRoot;
    this.modelScale = (INTRO_MAN_HEIGHT_IN_ROOM_UNITS * roomUnit) / INTRO_MAN_MODEL_HEIGHT;

    // Restyle materials into warm matte MeshStandardNodeMaterial matching Elsewhere's room.
    const replacedMaterials = new Map<string, THREE.MeshStandardNodeMaterial>();
    modelRoot.traverse(obj => {
      if (obj.isObject3D && obj.name) this.bones.set(obj.name, obj);
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        mesh.castShadow = false;
        mesh.receiveShadow = false;
        mesh.frustumCulled = false;
        if (mesh.geometry) this.geometries.push(mesh.geometry);
        const swap = (mat: THREE.Material): THREE.Material => {
          const spec = MATERIAL_PALETTE[mat.name];
          let next = replacedMaterials.get(mat.name);
          if (!next) {
            const origColor = (mat as THREE.MeshStandardMaterial).color?.getHex() ?? 0x808080;
            next = new THREE.MeshStandardNodeMaterial({
              color: spec?.color ?? origColor,
              roughness: spec?.roughness ?? 0.88,
              metalness: spec?.metalness ?? 0,
            });
            next.name = `intro-man-${mat.name}`;
            replacedMaterials.set(mat.name, next);
            this.materials.push(next);
          }
          mat.dispose();
          return next;
        };
        mesh.material = Array.isArray(mesh.material) ? mesh.material.map(swap) : swap(mesh.material);
      }
    });

    const walkClip = animations.find(a => a.name.includes('Man_Walk')) ?? animations[0];
    const idleClip = animations.find(a => a.name.includes('Man_Idle')) ?? walkClip;
    if (!walkClip) throw new Error('Man.glb is missing the Man_Walk animation clip.');

    // Measure exact planted-foot stride BEFORE applying world scaling.
    this.strideTable = buildWalkStrideTable(
      modelRoot,
      walkClip,
      this.bones.get('FootL'),
      this.bones.get('FootR'),
    );
    this.cycleDistanceWorld = this.strideTable.cycleDistanceModel * this.modelScale;

    // Capture exact Idle pose and Walk plant stance (at THROW_PLANT_WALK_PHASE) for seamless blending.
    const captureMixer = new THREE.AnimationMixer(modelRoot);
    if (idleClip) {
      captureMixer.clipAction(idleClip).play();
      captureMixer.setTime(0);
      modelRoot.updateMatrixWorld(true);
      this.captureBoneTransforms(this.idlePose);
      captureMixer.stopAllAction();
    }
    captureMixer.clipAction(walkClip).play();
    captureMixer.setTime(THROW_PLANT_WALK_PHASE * walkClip.duration);
    modelRoot.updateMatrixWorld(true);
    this.captureBoneTransforms(this.plantPose);
    captureMixer.stopAllAction();
    captureMixer.uncacheRoot(modelRoot);

    // Live playback mixer driving Man_Walk cleanly.
    this.mixer = new THREE.AnimationMixer(modelRoot);
    this.walkAction = this.mixer.clipAction(walkClip);
    this.walkAction.play();

    // Scale to life-size room human and kiss soles cleanly onto floorY (minY = -0.004 in model space).
    modelRoot.scale.setScalar(this.modelScale);
    modelRoot.position.set(0, 0.004 * this.modelScale, 0);
    this.group.add(modelRoot);

    this.contactShadow = createContactShadowMesh(roomUnit * 0.44);
    this.contactShadow.mesh.position.set(0, roomUnit * 0.012, 0);
    this.group.add(this.contactShadow.mesh);
  }

  private captureBoneTransforms(target: Map<string, SavedTransform>): void {
    for (const [name, bone] of this.bones) {
      target.set(name, { pos: bone.position.clone(), quat: bone.quaternion.clone() });
    }
  }

  /** Align the walk cycle phase offset so walking exactly `totalWalkDistanceWorld`
   * finishes squarely on THROW_PLANT_WALK_PHASE (left foot planted forward, zero slide!). */
  calibrateWalkEndDistance(totalWalkDistanceWorld: number): void {
    const targetModelDist = totalWalkDistanceWorld / this.modelScale;
    const desiredEndDist = this.strideTable.cumDist[
      Math.round(THROW_PLANT_WALK_PHASE * STRIDE_SAMPLES)
    ]!;
    const mod = this.strideTable.cycleDistanceModel;
    this.startDistanceOffsetModel = (((desiredEndDist - targetModelDist) % mod) + mod) % mod;
    this.lastWalkPhase = -1;
  }

  /** Set world position (floor contact) and facing yaw (0 = +Z forward). */
  setRootTransform(x: number, floorY: number, z: number, yaw: number): void {
    this.group.position.set(x, floorY, z);
    this.group.rotation.set(0, yaw, 0);
  }

  /** Apply walk pose driven strictly by traveled world distance (zero foot slip!),
   * layered with a relaxed right-arm capsule carry pose, subtle turn bank, and table gaze.
   * Returns 'left' | 'right' | null when a foot strikes the floor for synced foley. */
  applyWalkPose(params: {
    traveledWorldDist: number;
    speedRatio: number;
    turnBankRad: number;
    lookPitchRad: number;
    lookYawRad: number;
  }): 'left' | 'right' | null {
    if (this.disposed) return null;
    this.releaseOpening = 0;
    const modelDist = this.startDistanceOffsetModel + params.traveledWorldDist / this.modelScale;
    const phase = distanceToWalkPhase(this.strideTable, modelDist);
    const clipTime = phase * this.strideTable.duration;
    if (this.walkBaseValid) {
      for (const [name, quat] of this.walkBase) this.bones.get(name)?.quaternion.copy(quat);
    }
    this.mixer.setTime(clipTime);
    for (const name of WALK_LAYERED_BONES) {
      const bone = this.bones.get(name);
      if (!bone) continue;
      let base = this.walkBase.get(name);
      if (!base) this.walkBase.set(name, (base = new THREE.Quaternion()));
      base.copy(bone.quaternion);
    }
    this.walkBaseValid = true;

    // Detect heel strike crossings for exact parquet/rug footstep foley sync.
    let step: 'left' | 'right' | null = null;
    if (this.lastWalkPhase >= 0 && params.speedRatio > 0.12) {
      const crossed = (mark: number): boolean =>
        this.lastWalkPhase <= phase
          ? this.lastWalkPhase < mark && phase >= mark
          : this.lastWalkPhase < mark || phase >= mark;
      if (crossed(LEFT_STRIKE_PHASE)) step = 'left';
      else if (crossed(RIGHT_STRIKE_PHASE)) step = 'right';
    }
    this.lastWalkPhase = phase;

    // Layer natural right-arm capsule carry on top of Idle rest pose (blended 92% over walk swing,
    // leaving 8% natural stride momentum + subtle vertical carry bob).
    const strideBob = Math.sin(phase * Math.PI * 4) * 0.035 * params.speedRatio;
    for (const [name, delta] of CARRY_ARM_ENTRIES) {
      const bone = this.bones.get(name);
      const rest = this.idlePose.get(name);
      if (!bone || !rest) continue;
      const carryQuat = this.deltaToQuat(
        rest.quat,
        delta.rx,
        delta.ry,
        delta.rz + (name === 'LowerArmR' ? strideBob : name === 'UpperArmR' ? strideBob * 0.45 : 0),
      );
      bone.quaternion.slerp(carryQuat, 0.92);
    }

    // Subtle organic banking on curved walk + curious head gaze toward the diorama table.
    this.applyLocalDelta('Torso', 0.04, 0, params.turnBankRad);
    this.applyLocalDelta('Neck', params.lookPitchRad * 0.35, params.lookYawRad * 0.35, 0);
    this.applyLocalDelta('Head', params.lookPitchRad * 0.65, params.lookYawRad * 0.65, 0);

    this.group.updateMatrixWorld(true);
    this.syncContactShadow();
    return step;
  }

  /** Apply the multi-phase biomechanical throw pose seamlessly over the planted walk stance.
   * Over the first 0.42s, the trailing foot gently steps down onto the floor (blending smoothly
   * from the walk-end step into Man_Idle's solidly grounded two-foot base) with zero snap. */
  applyThrowPose(throwTime: number, blendFromWalk = 1, settleTime = throwTime): void {
    if (this.disposed) return;
    // Smoothly plant the stepping foot onto the floor during the first 0.42s of the halt
    // (measured from the halt itself, so a held pose before the throw stays grounded).
    const settleFoot = THREE.MathUtils.smoothstep(settleTime, 0, 0.42);
    for (const [name, saved] of this.plantPose) {
      const bone = this.bones.get(name);
      if (!bone) continue;
      const idle = this.idlePose.get(name);
      if (RIGHT_ARM_BONES.has(name) && idle) {
        bone.position.copy(idle.pos);
        bone.quaternion.copy(idle.quat);
      } else if (idle && settleFoot > 0) {
        // Blend smoothly from the final stride pose into the solidly grounded two-foot stance.
        bone.position.lerpVectors(saved.pos, idle.pos, settleFoot);
        bone.quaternion.slerpQuaternions(saved.quat, idle.quat, settleFoot);
      } else {
        bone.position.copy(saved.pos);
        bone.quaternion.copy(saved.quat);
      }
    }

    const pose = evaluateThrowPose(throwTime, this.throwFrame);
    const w = THREE.MathUtils.clamp(blendFromWalk, 0, 1);
    this.releaseOpening = w * Math.max(0, pose.handOpen - HELD_HAND_OPEN_REST);
    for (const name of THROW_POSE_BONES) {
      const bone = this.bones.get(name);
      if (!bone) continue;
      this.applyWeightedDelta(bone, pose.bones[name], w);
    }

    this.group.updateMatrixWorld(true);
    this.syncContactShadow();
  }

  /** Layer the quiet moment before the throw on top of applyThrowPose(0): he breathes,
   * lifts the cupped palm a little and looks down at the three capsules, then raises his
   * eyes to the diorama. Every offset fades to zero by `holdDuration`, so the throw clip
   * starts from exactly its own first pose. */
  applyHoldGesture(holdTime: number, holdDuration: number): void {
    if (this.disposed) return;
    const s = THREE.MathUtils.smoothstep;
    const end = Math.max(0.5, holdDuration);
    const fade = 1 - s(holdTime, end - 0.75, end - 0.05);
    const look = s(holdTime, 0.25, 1.35) * (1 - s(holdTime, end - 1.55, end - 0.35));
    const lift = s(holdTime, 0.15, 1.2) * (1 - s(holdTime, end - 1.1, end - 0.1));
    const breath = Math.sin(holdTime * 2.1) * s(holdTime, 0, 0.6) * fade;
    const deg = Math.PI / 180;
    // Spine: +X pitches forward/down, +Y yaws left. Looking at the right palm = down and right.
    this.applyLocalDelta('Torso', (breath * 1.2 + look * 3) * deg, -look * 4 * deg, 0);
    this.applyLocalDelta('Neck', look * 9 * deg, -look * 8 * deg, 0);
    this.applyLocalDelta('Head', look * 14 * deg, -look * 10 * deg, look * 3 * deg);
    // Right arm: +Z flexes forward/up; bring the cupped palm up towards his eyes.
    this.applyLocalDelta('UpperArmR', 0, 0, lift * 9 * deg);
    this.applyLocalDelta('LowerArmR', 0, 0, lift * 12 * deg);
    this.applyLocalDelta('ShoulderL', 0, 0, -breath * 0.6 * deg);
    this.group.updateMatrixWorld(true);
  }

  /** Hide or show the character (he is absent from the opening shots). */
  setVisible(visible: boolean): void {
    if (!this.disposed) this.group.visible = visible;
  }

  private deltaToQuat(base: THREE.Quaternion, rx: number, ry: number, rz: number): THREE.Quaternion {
    this.tmpEuler.set(rx, ry, rz, 'XYZ');
    this.tmpQuat.setFromEuler(this.tmpEuler);
    return this.tmpQuat2.copy(base).multiply(this.tmpQuat);
  }

  private applyLocalDelta(name: string, rx: number, ry: number, rz: number): void {
    const bone = this.bones.get(name);
    if (!bone || (rx === 0 && ry === 0 && rz === 0)) return;
    this.tmpEuler.set(rx, ry, rz, 'XYZ');
    this.tmpQuat.setFromEuler(this.tmpEuler);
    bone.quaternion.multiply(this.tmpQuat);
  }

  private applyWeightedDelta(bone: THREE.Object3D, delta: BoneLocalDelta, weight: number): void {
    if (delta.rx !== 0 || delta.ry !== 0 || delta.rz !== 0) {
      this.tmpEuler.set(delta.rx * weight, delta.ry * weight, delta.rz * weight, 'XYZ');
      this.tmpQuat.setFromEuler(this.tmpEuler);
      bone.quaternion.multiply(this.tmpQuat);
    }
    if (delta.tx) bone.position.x += delta.tx * weight;
    if (delta.ty) bone.position.y += delta.ty * weight;
    if (delta.tz) bone.position.z += delta.tz * weight;
  }

  private syncContactShadow(): void {
    const body = this.bones.get('Body');
    if (!body) return;
    body.getWorldPosition(this.tmpVec);
    this.group.worldToLocal(this.tmpVec);
    this.contactShadow.mesh.position.x = this.tmpVec.x;
    this.contactShadow.mesh.position.z = this.tmpVec.z;
  }

  /** Compute the exact world-space position & orientation of capsule `index` (0, 1, 2)
   * nestled comfortably inside the character's cupped right palm. */
  sampleHeldCapsulePose(
    index: number,
    capsuleScale: number,
    outPos: THREE.Vector3,
    outQuat: THREE.Quaternion,
  ): void {
    const palm = this.bones.get('MiddleHandR') ?? this.bones.get('PalmR');
    if (!palm) {
      outPos.copy(this.group.position);
      outQuat.identity();
      return;
    }
    palm.getWorldPosition(outPos);
    palm.getWorldQuaternion(outQuat);

    // Verified Man.glb MiddleHandR local frame:
    //   +Y = along palm toward fingertips
    //   -Z = inner palm normal (facing UP when forearm is supinated!)
    //   +X = pinky-to-thumb width across palm
    this.palmDown.set(0, 1, 0).applyQuaternion(outQuat);
    this.palmUpNormal.set(0, 0, -1).applyQuaternion(outQuat);
    this.palmRight.set(1, 0, 0).applyQuaternion(outQuat);

    // Each capsule lies on the cup of the palm: bottom-face centre on the skinned surface,
    // resting on the local surface normal, turned by its yaw about it (see HELD_CAPSULE_SLOTS).
    const slot = HELD_CAPSULE_SLOTS[index % HELD_CAPSULE_SLOTS.length]!;
    const s = this.modelScale;
    const up = this.tmpVec.set(0, 0, 0)
      .addScaledVector(this.palmRight, slot.normal[0])
      .addScaledVector(this.palmDown, slot.normal[1])
      .addScaledVector(this.palmUpNormal, slot.normal[2])
      .normalize();
    outPos
      .addScaledVector(this.palmRight, slot.bottom[0] * s)
      .addScaledVector(this.palmDown, slot.bottom[1] * s)
      .addScaledVector(this.palmUpNormal, slot.bottom[2] * s)
      .addScaledVector(up, CAPSULE_COM_Y * capsuleScale)
      .addScaledVector(this.palmUpNormal, HELD_RELEASE_LIFT * s * this.releaseOpening);
    const length = this.tmpVec2.set(0, 0, 0)
      .addScaledVector(this.palmRight, Math.sin(slot.yaw))
      .addScaledVector(this.palmDown, Math.cos(slot.yaw));
    length.addScaledVector(up, -length.dot(up)).normalize();
    const width = this.tmpVec3.crossVectors(up, length);
    this.tmpMat.makeBasis(width, up, length);
    outQuat.setFromRotationMatrix(this.tmpMat);
  }

  /** Sample right-palm center in world space (for camera rack-focus & velocity measurement). */
  getRightPalmWorldPosition(out: THREE.Vector3): THREE.Vector3 {
    const palm = this.bones.get('MiddleHandR') ?? this.bones.get('PalmR');
    if (palm) palm.getWorldPosition(out);
    else out.copy(this.group.position);
    return out;
  }

  /** Track instantaneous world velocity of the right palm (for authentic hand-release impulse). */
  sampleRightPalmVelocity(dt: number, outVelocity: THREE.Vector3): THREE.Vector3 {
    this.getRightPalmWorldPosition(this.tmpVec2);
    if (!this.hasLastHandPos || dt <= 1e-5) {
      this.lastHandPos.copy(this.tmpVec2);
      this.hasLastHandPos = true;
      return outVelocity.set(0, 0, 0);
    }
    outVelocity.copy(this.tmpVec2).sub(this.lastHandPos).divideScalar(dt);
    this.lastHandPos.copy(this.tmpVec2);
    return outVelocity;
  }

  /** Sample head world position (for cinematic camera framing). */
  getHeadWorldPosition(out: THREE.Vector3): THREE.Vector3 {
    const head = this.bones.get('Head');
    if (head) head.getWorldPosition(out);
    else out.copy(this.group.position).add(new THREE.Vector3(0, this.modelScale * 4.3, 0));
    return out;
  }

  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    this.mixer.stopAllAction();
    this.mixer.uncacheRoot(this.modelRoot);
    this.group.removeFromParent();
    for (const geom of this.geometries) geom.dispose();
    for (const mat of this.materials) mat.dispose();
    this.contactShadow.mesh.geometry.dispose();
    this.contactShadow.material.dispose();
    this.contactShadow.texture.dispose();
    this.geometries.length = 0;
    this.materials.length = 0;
    this.bones.clear();
    this.idlePose.clear();
    this.plantPose.clear();
    this.group.clear();
  }
}
