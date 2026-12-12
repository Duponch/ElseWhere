import * as THREE from 'three/webgpu';
import { TICKS_PER_SECOND } from '../sim/types';

/** Height (in world cells) where StartingArrivalLayer's incoming trajectory begins (u = 0). */
export const CAPSULE_ENTRY_HEIGHT = 22;
/** Normalized progress u ∈ [0, 1] of each ground contact during the incoming fall. */
export const CAPSULE_IMPACT_1_U = 0.56;
export const CAPSULE_IMPACT_2_U = 0.76;
export const CAPSULE_IMPACT_3_U = 0.89;
export const CAPSULE_SETTLE_U = 0.955;
/** Fraction of vertical speed already accumulated at u = 0 (descending after throw apex). */
export const CAPSULE_ENTRY_VY_FRACTION = 0.42;
/** Capsule center-of-mass height & bounding half-extents for exact corner-on-ground support. */
export const CAPSULE_COM_Y = 0.455;
export const CAPSULE_HALF_X = 0.59;
export const CAPSULE_HALF_Y = 0.455;
export const CAPSULE_HALF_Z = 0.94;
/** Default incoming throw displacement (from south table edge toward landing cell). */
export const CAPSULE_DEFAULT_ENTRY_DZ = 11;

export interface CapsuleThrowProfile {
  /** Deterministic scalar in [0, 1) derived from the landing cell. */
  readonly seed: number;
  /** Entry horizontal offset from landing cell at u = 0. */
  readonly entryDx: number;
  readonly entryDz: number;
  /** First touchdown offset from landing cell (skids to 0 across bounces). */
  readonly impact1Dx: number;
  readonly impact1Dz: number;
  /** Second touchdown offset from landing cell. */
  readonly impact2Dx: number;
  readonly impact2Dz: number;
  /** Peak rebound heights (world units) for bounces 1, 2, 3. */
  readonly bounce1H: number;
  readonly bounce2H: number;
  readonly bounce3H: number;
  /** Rest yaw (radians) on the ground, slightly varied per capsule for natural scatter. */
  readonly restYaw: number;
  /** Total pre-impact tumble rotations (radians) along X, Y, Z. */
  readonly tumbleX: number;
  readonly tumbleY: number;
  readonly tumbleZ: number;
  /** Post-impact 1 spin deltas (radians). */
  readonly bounce1SpinX: number;
  readonly bounce1SpinZ: number;
  /** Post-impact 2 spin deltas (radians). */
  readonly bounce2SpinX: number;
  readonly bounce2SpinZ: number;
  /** Rocking clatter sign & amplitude during final settle. */
  readonly rockPitch: number;
  readonly rockRoll: number;
}

export interface CapsuleKinematicsSample {
  /** World-space bottom-origin position (matching StartingArrivalLayer's cell anchor). */
  readonly x: number;
  readonly y: number;
  readonly z: number;
  /** Intrinsic Z-X-Y Euler tumble angles (radians) around the capsule center of mass. */
  readonly rotX: number;
  readonly rotY: number;
  readonly rotZ: number;
  /** World-space vertical support lift keeping the lowest tilted corner flush on y >= 0. */
  readonly supportLift: number;
}

export interface CapsuleHandoffBoundary {
  readonly entryPos: THREE.Vector3;
  readonly entryVelocity: THREE.Vector3;
  readonly entryEuler: THREE.Euler;
  readonly entryAngularVelocity: THREE.Vector3;
}

export interface RoomThrowArc {
  readonly releaseTime: number;
  readonly handoffTime: number;
  readonly p0: THREE.Vector3;
  readonly v0: THREE.Vector3;
  readonly p1: THREE.Vector3;
  readonly v1: THREE.Vector3;
  readonly rot0: THREE.Vector3;
  readonly rot1: THREE.Vector3;
  readonly angVel1: THREE.Vector3;
  readonly releaseScale: number;
}

/** Smooth deterministic hash in [0, 1) matching the TSL shader's fract(sin(...)) formula. */
export function capsuleCellHash(x: number, z: number, salt: number): number {
  const s = Math.sin(x * 12.9898 + z * 78.233 + salt * 37.719) * 43758.5453;
  return s - Math.floor(s);
}

/** Deterministic LEGO-like ballistic + bounce profile for one capsule.
 * Mirrors the GPU TSL equations in StartingArrivalLayer bit-for-bit. */
export function capsuleThrowProfile(
  cellX: number,
  cellZ: number,
  dirX = 0,
  dirZ = 1,
): CapsuleThrowProfile {
  const h0 = capsuleCellHash(cellX, cellZ, 1);
  const h1 = capsuleCellHash(cellX, cellZ, 2);
  const h2 = capsuleCellHash(cellX, cellZ, 3);
  const h3 = capsuleCellHash(cellX, cellZ, 4);
  const h4 = capsuleCellHash(cellX, cellZ, 5);

  const dirLen = Math.hypot(dirX, dirZ);
  const nx = dirLen > 1e-4 ? dirX / dirLen : 0;
  const nz = dirLen > 1e-4 ? dirZ / dirLen : 1;
  // Lateral perpendicular vector.
  const px = nz;
  const pz = -nx;

  const entryDist = CAPSULE_DEFAULT_ENTRY_DZ * (0.88 + 0.24 * h0);
  const lateralSpread = (h1 - 0.5) * 4.2;
  const entryDx = nx * entryDist + px * lateralSpread;
  const entryDz = nz * entryDist + pz * lateralSpread;

  // Skid forward along the throw vector across bounce 1 & 2, converging cleanly to (0, 0).
  const skid1Dist = 1.65 + 0.75 * h2;
  const skid1Lat = (h3 - 0.5) * 0.65;
  const impact1Dx = nx * skid1Dist + px * skid1Lat;
  const impact1Dz = nz * skid1Dist + pz * skid1Lat;

  const impact2Dx = impact1Dx * 0.28 + px * (h4 - 0.5) * 0.14;
  const impact2Dz = impact1Dz * 0.28 + pz * (h4 - 0.5) * 0.14;

  const bounce1H = 2.9 + 1.15 * h3;
  const bounce2H = 0.78 + 0.34 * h4;
  const bounce3H = 0.16 + 0.08 * h0;

  // Small natural rest yaw (±16°) so the three landed capsules feel tossed rather than grid-stamped.
  const restYaw = (h1 - 0.5) * 0.56;

  // End-over-end tumble rotations (multiple clean half/full flips before first impact).
  const signX = h2 >= 0.5 ? 1 : -1;
  const signZ = h4 >= 0.5 ? 1 : -1;
  const tumbleX = signX * (Math.PI * (2.5 + 1.4 * h0));
  const tumbleY = (h3 - 0.5) * Math.PI * 2.2;
  const tumbleZ = signZ * (Math.PI * (1.8 + 1.2 * h1));

  // Crisp corner-bounce angular kicks on bounce 1 & 2.
  const bounce1SpinX = signX * (Math.PI * (0.85 + 0.45 * h4));
  const bounce1SpinZ = -signZ * (Math.PI * (0.65 + 0.35 * h0));
  const bounce2SpinX = -signX * (0.42 + 0.26 * h1);
  const bounce2SpinZ = signZ * (0.34 + 0.22 * h2);

  const rockPitch = signX * (0.16 + 0.08 * h3);
  const rockRoll = -signZ * (0.18 + 0.09 * h4);

  return {
    seed: h0,
    entryDx,
    entryDz,
    impact1Dx,
    impact1Dz,
    impact2Dx,
    impact2Dz,
    bounce1H,
    bounce2H,
    bounce3H,
    restYaw,
    tumbleX,
    tumbleY,
    tumbleZ,
    bounce1SpinX,
    bounce1SpinZ,
    bounce2SpinX,
    bounce2SpinZ,
    rockPitch,
    rockRoll,
  };
}

/** Exact vertical support lift of a capsule rotated by Z-X-Y Euler angles (rotX, rotY, rotZ)
 * so its lowest tilted corner never penetrates the ground plane y = 0. */
export function capsuleSupportLift(rotX: number, rotZ: number): number {
  // For R = Ry * Rx * Rz (intrinsic Y-X-Z), row 1 (Y component of local axes) depends only on rotX and rotZ:
  // R10 = cos(rotX) * sin(rotZ), R11 = cos(rotX) * cos(rotZ), R12 = -sin(rotX).
  const cx = Math.cos(rotX), sx = Math.sin(rotX);
  const cz = Math.cos(rotZ), sz = Math.sin(rotZ);
  const r10 = Math.abs(cx * sz);
  const r11 = Math.abs(cx * cz);
  const r12 = Math.abs(sx);
  return CAPSULE_HALF_X * r10 + CAPSULE_HALF_Y * r11 + CAPSULE_HALF_Z * r12 - CAPSULE_COM_Y;
}

/** Evaluate exact world position and rotation of a falling/bouncing capsule at normalized u ∈ [0, 1].
 * At u = 0: entering the diorama descending from the throw arc.
 * At u = 1: settled flat on (cellX, 0, cellZ) at restYaw. */
export function evaluateCapsuleFallState(
  cellX: number,
  cellZ: number,
  uRaw: number,
  dirX = 0,
  dirZ = 1,
): CapsuleKinematicsSample {
  const p = capsuleThrowProfile(cellX, cellZ, dirX, dirZ);
  const u = Math.max(0, Math.min(1, uRaw));

  let dx = 0, dz = 0, y = 0;
  let rotX = 0, rotY = p.restYaw, rotZ = 0;

  if (u < CAPSULE_IMPACT_1_U) {
    // Phase 0: Ballistic descent under constant gravity into impact 1.
    const s = u / CAPSULE_IMPACT_1_U;
    const k = CAPSULE_ENTRY_VY_FRACTION;
    dx = p.entryDx + (p.impact1Dx - p.entryDx) * s;
    dz = p.entryDz + (p.impact1Dz - p.entryDz) * s;
    y = CAPSULE_ENTRY_HEIGHT * (1 - k * s - (1 - k) * s * s);
    // Continuous rigid-body tumble arriving at an angled corner strike at s = 1.
    const rem = 1 - s;
    rotX = p.bounce1SpinX + p.tumbleX * rem;
    rotY = p.restYaw + p.tumbleY * rem;
    rotZ = p.bounce1SpinZ + p.tumbleZ * rem;
  } else if (u < CAPSULE_IMPACT_2_U) {
    // Phase 1: Crisp first plastic LEGO bounce & horizontal skid.
    const s = (u - CAPSULE_IMPACT_1_U) / (CAPSULE_IMPACT_2_U - CAPSULE_IMPACT_1_U);
    dx = p.impact1Dx + (p.impact2Dx - p.impact1Dx) * s;
    dz = p.impact1Dz + (p.impact2Dz - p.impact1Dz) * s;
    y = 4 * p.bounce1H * s * (1 - s);
    const rem = 1 - s;
    rotX = p.bounce2SpinX + (p.bounce1SpinX - p.bounce2SpinX) * rem;
    rotY = p.restYaw + (p.bounce1SpinZ * 0.25) * rem;
    rotZ = p.bounce2SpinZ + (p.bounce1SpinZ - p.bounce2SpinZ) * rem;
  } else if (u < CAPSULE_IMPACT_3_U) {
    // Phase 2: Snappy second hop settling onto the landing cell.
    const s = (u - CAPSULE_IMPACT_2_U) / (CAPSULE_IMPACT_3_U - CAPSULE_IMPACT_2_U);
    dx = p.impact2Dx * (1 - s);
    dz = p.impact2Dz * (1 - s);
    y = 4 * p.bounce2H * s * (1 - s);
    const rem = 1 - s;
    rotX = p.rockPitch + (p.bounce2SpinX - p.rockPitch) * rem;
    rotY = p.restYaw;
    rotZ = p.rockRoll + (p.bounce2SpinZ - p.rockRoll) * rem;
  } else if (u < CAPSULE_SETTLE_U) {
    // Phase 3: Tiny crisp micro-hop right on the cell.
    const s = (u - CAPSULE_IMPACT_3_U) / (CAPSULE_SETTLE_U - CAPSULE_IMPACT_3_U);
    dx = 0;
    dz = 0;
    y = 4 * p.bounce3H * s * (1 - s);
    const damp = 1 - s * 0.45;
    rotX = p.rockPitch * damp * Math.cos(s * Math.PI);
    rotY = p.restYaw;
    rotZ = p.rockRoll * damp * Math.cos(s * Math.PI * 1.15);
  } else {
    // Phase 4: Plastic clatter rock-settle on flat skids (damped cosine -> 0 at u = 1).
    const s = (u - CAPSULE_SETTLE_U) / (1 - CAPSULE_SETTLE_U);
    const env = (1 - s) * (1 - s);
    rotX = -p.rockPitch * 0.55 * env * Math.cos(s * Math.PI * 2.5);
    rotY = p.restYaw;
    rotZ = -p.rockRoll * 0.55 * env * Math.cos(s * Math.PI * 2.8);
    y = 0;
  }

  const supportLift = u < 1 ? Math.max(0, capsuleSupportLift(rotX, rotZ)) : 0;
  return {
    x: cellX + dx,
    y: y + supportLift,
    z: cellZ + dz,
    rotX,
    rotY,
    rotZ,
    supportLift,
  };
}

/** Exact position, world velocity (units/sec at speed 1x), orientation, and angular velocity
 * at the u = 0 handoff boundary so the room throw matches StartingArrivalLayer with C¹ continuity. */
export function capsuleHandoffBoundary(
  cellX: number,
  cellZ: number,
  fallDurationTicks: number,
  dirX = 0,
  dirZ = 1,
): CapsuleHandoffBoundary {
  const p = capsuleThrowProfile(cellX, cellZ, dirX, dirZ);
  const sample0 = evaluateCapsuleFallState(cellX, cellZ, 0, dirX, dirZ);
  const fallSeconds = Math.max(0.5, fallDurationTicks / TICKS_PER_SECOND);
  const impact1Seconds = fallSeconds * CAPSULE_IMPACT_1_U;
  const invImpact = 1 / impact1Seconds;

  const vx = (p.impact1Dx - p.entryDx) * invImpact;
  const vy = -CAPSULE_ENTRY_VY_FRACTION * CAPSULE_ENTRY_HEIGHT * invImpact;
  const vz = (p.impact1Dz - p.entryDz) * invImpact;

  const wx = -p.tumbleX * invImpact;
  const wy = -p.tumbleY * invImpact;
  const wz = -p.tumbleZ * invImpact;

  return {
    entryPos: new THREE.Vector3(sample0.x, sample0.y, sample0.z),
    entryVelocity: new THREE.Vector3(vx, vy, vz),
    entryEuler: new THREE.Euler(sample0.rotX, sample0.rotY, sample0.rotZ, 'YXZ'),
    entryAngularVelocity: new THREE.Vector3(wx, wy, wz),
  };
}

/** Solve a physically convincing C¹-continuous room-space throw arc from the character's hand
 * over the diorama box rim directly into the exact StartingArrivalLayer handoff state. */
export function createRoomThrowArc(params: {
  releaseTime: number;
  handoffTime: number;
  releasePos: THREE.Vector3;
  handVelocity: THREE.Vector3;
  minApexY: number;
  boundary: CapsuleHandoffBoundary;
  releaseScale: number;
}): RoomThrowArc {
  const dt = Math.max(0.25, params.handoffTime - params.releaseTime);
  const p0 = params.releasePos.clone();
  const p1 = params.boundary.entryPos.clone();
  const v1 = params.boundary.entryVelocity.clone();

  // Compute initial release velocity blended with the character's hand velocity,
  // ensuring the cubic Hermite arc gracefully arches OVER the cardboard rim (minApexY).
  const dx = p1.x - p0.x;
  const dz = p1.z - p0.z;
  const baseVx = (2 * dx) / dt - v1.x;
  const baseVz = (2 * dz) / dt - v1.z;
  const vx0 = THREE.MathUtils.lerp(baseVx, params.handVelocity.x, 0.25);
  const vz0 = THREE.MathUtils.lerp(baseVz, params.handVelocity.z, 0.25);

  // At midpoint s = 0.5 of a cubic Hermite curve:
  // y(0.5) = 0.5*(y0 + y1) + (dt/8)*(vy0 - vy1).
  // Solve vy0 so the arc cleanly reaches at least minApexY above the diorama rim.
  const requiredVy0 = ((params.minApexY - 0.5 * (p0.y + p1.y)) * 8) / dt + v1.y;
  const vy0 = Math.max(requiredVy0, Math.max(18, params.handVelocity.y));

  const v0 = new THREE.Vector3(vx0, vy0, vz0);
  const rot1 = new THREE.Vector3(
    params.boundary.entryEuler.x,
    params.boundary.entryEuler.y,
    params.boundary.entryEuler.z,
  );
  const angVel1 = params.boundary.entryAngularVelocity.clone();
  // Backward-integrate spin with a gentle ease so angular velocity arrives seamlessly at angVel1.
  const rot0 = rot1.clone().addScaledVector(angVel1, -dt * 0.92);

  return {
    releaseTime: params.releaseTime,
    handoffTime: params.handoffTime,
    p0,
    v0,
    p1,
    v1,
    rot0,
    rot1,
    angVel1,
    releaseScale: params.releaseScale,
  };
}

/** Sample position, Euler rotation (YXZ), and visual scale along a room-space throw arc. */
export function sampleRoomThrowArc(
  arc: RoomThrowArc,
  time: number,
  outPos: THREE.Vector3,
  outEuler: THREE.Euler,
): { progress: number; scale: number } {
  const dt = Math.max(1e-4, arc.handoffTime - arc.releaseTime);
  const s = THREE.MathUtils.clamp((time - arc.releaseTime) / dt, 0, 1);
  const s2 = s * s;
  const s3 = s2 * s;
  // Standard C¹ cubic Hermite basis functions.
  const h00 = 2 * s3 - 3 * s2 + 1;
  const h10 = s3 - 2 * s2 + s;
  const h01 = -2 * s3 + 3 * s2;
  const h11 = s3 - s2;

  outPos.set(
    h00 * arc.p0.x + h10 * dt * arc.v0.x + h01 * arc.p1.x + h11 * dt * arc.v1.x,
    h00 * arc.p0.y + h10 * dt * arc.v0.y + h01 * arc.p1.y + h11 * dt * arc.v1.y,
    h00 * arc.p0.z + h10 * dt * arc.v0.z + h01 * arc.p1.z + h11 * dt * arc.v1.z,
  );

  // Quadratic-matched rotation so d(rot)/dt at s = 1 equals angVel1 identically.
  const rem = 1 - s;
  const rem2 = rem * rem;
  const targetSlope = arc.angVel1;
  const rotDiffX = arc.rot0.x - arc.rot1.x + targetSlope.x * dt;
  const rotDiffY = arc.rot0.y - arc.rot1.y + targetSlope.y * dt;
  const rotDiffZ = arc.rot0.z - arc.rot1.z + targetSlope.z * dt;
  outEuler.set(
    arc.rot1.x - targetSlope.x * dt * rem + rotDiffX * rem2,
    arc.rot1.y - targetSlope.y * dt * rem + rotDiffY * rem2,
    arc.rot1.z - targetSlope.z * dt * rem + rotDiffZ * rem2,
    'YXZ',
  );

  // Keep hero-readable scale over the rim arc, converging smoothly to exact 1.0x right at handoff.
  const scaleBlend = THREE.MathUtils.smoothstep(s, 0.22, 0.98);
  const scale = THREE.MathUtils.lerp(arc.releaseScale, 1, scaleBlend);
  return { progress: s, scale };
}

/** Compute the exact simulation ticks of the three ground impacts for one capsule
 * (used to synchronize dust puffs and LEGO clatter foley). */
export function capsuleImpactTicks(fallDurationTicks: number): readonly [number, number, number] {
  return [
    fallDurationTicks * CAPSULE_IMPACT_1_U,
    fallDurationTicks * CAPSULE_IMPACT_2_U,
    fallDurationTicks * CAPSULE_IMPACT_3_U,
  ];
}
