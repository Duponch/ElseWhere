import * as THREE from 'three/webgpu';
import { createRoomLayout, type RoomLayout } from '../room-layout';
import { WORLD_SCALE } from '../../world/scale';
import type { CameraMode } from '../CameraRig';
import { THROW_RELEASE_OFFSETS } from './intro-throw-clip';

// ─── Master timeline (seconds of the intro clock) ─────────────────────────────
// Act I, the sleeping room (one continuous take): reveal on the lit globe, pull back
// to the whole bedroom, descending arc around the table, crane up to a plongée.
// Act II, the visitor: he walks in from the dark corner, stops at the table, looks
// at the three capsules in his palm, then throws them. Act III: the camera follows
// the capsules over the cardboard rim and settles on the gameplay view.
/** End of the opening fade from black. */
export const INTRO_FADE_IN_END_S = 2.6;
/** End of the room act: the last key of the one-take flight and orbit, where the dolly beside him takes over. */
export const INTRO_ROOM_ACT_END_S = 17.6;
/** He sets off out of the dark corner before the camera reaches him: no standing pause. */
export const INTRO_WALK_START_S = 16.6;
/** The camera leaves the orbit track for the dolly beside him over this window. */
const DOLLY_BLEND_START_S = 16.0;
/** The dolly swings round behind his shoulder over this window, without a cut. */
const FOLLOW_BLEND_START_S = 18.4, FOLLOW_BLEND_END_S = 23.2;
export const INTRO_WALK_END_S = 23.4;
/** Cut from the reverse shot across the table to the follow over his right shoulder. */
export const INTRO_WALK_FOLLOW_S = 20.9;
/** Close-up (face then cupped palm) starts just after he halts. */
export const INTRO_CLOSE_UP_S = INTRO_WALK_END_S + 0.25;
/** Cut from his face to his point of view on the capsules in his palm. */
export const INTRO_PALM_POV_S = 25.55;
/** The throw clip starts here; before it he holds the capsules and looks at them. */
export const INTRO_THROW_START_S = 27.6;
/** Over-the-shoulder shot begins a moment before the wind-up. */
export const INTRO_SHOULDER_SHOT_S = INTRO_THROW_START_S - 0.45;
/** Exact release times (master intro clock seconds) for capsules 0, 1, 2. */
export const INTRO_CAPSULE_RELEASE_TIMES = [
  INTRO_THROW_START_S + THROW_RELEASE_OFFSETS[0],
  INTRO_THROW_START_S + THROW_RELEASE_OFFSETS[1],
  INTRO_THROW_START_S + THROW_RELEASE_OFFSETS[2],
] as const;
/** Master intro clock second when all 3 capsules cross the StartingArrivalLayer u=0 handoff plane. */
export const INTRO_HANDOFF_S = INTRO_CAPSULE_RELEASE_TIMES[0] + 1.53;
/** Pre-unpause instant (~1 local tick ahead) so the simulation Worker starts smoothly right at handoff. */
export const INTRO_PRE_UNPAUSE_S = INTRO_HANDOFF_S - 0.18;
/** Master intro clock second when the cinematic finishes and fully disposes itself. */
export const INTRO_TOTAL_DURATION_S = INTRO_HANDOFF_S + 3.9;

const GAMEPLAY_HALF_HEIGHT = WORLD_SCALE.cameraSpan * 0.53;
const GAMEPLAY_FOV_DEG = 45;
const ORTHO_HANDOFF_FOV_DEG = 18;
const GAMEPLAY_SLOPE = Math.tan(THREE.MathUtils.degToRad(GAMEPLAY_FOV_DEG) / 2);
const ORTHO_HANDOFF_SLOPE = Math.tan(THREE.MathUtils.degToRad(ORTHO_HANDOFF_FOV_DEG) / 2);
const GAMEPLAY_VIEW_DIR = new THREE.Vector3(0.85, 2.0, 0.9).normalize();
const DEG = Math.PI / 180;
/** Altitude of the opening flight over the map (world units above the ground plane). */
export const INTRO_LOW_FLIGHT_ALTITUDE = 11;
/** The opening flight looks where it is going until the pull-up, then turns toward the table. */
/** Steady gaze of the low flight (Saf, 12 December: rase-mottes without any aircraft
 * turbulence): heading taken far ahead on the path, a fixed angle below the horizon, no roll. */
const FLIGHT_LOOK_AHEAD_S = 1.4, FLIGHT_LOOK_PITCH = -0.2;
const FLIGHT_LOOK_TO_TABLE_START_S = 4.8, FLIGHT_LOOK_TO_TABLE_END_S = 9.4;

export interface IntroWalkSample {
  readonly x: number;
  readonly z: number;
  readonly yaw: number;
  readonly traveledDist: number;
  readonly speedRatio: number;
  readonly turnBankRad: number;
  readonly lookPitchRad: number;
  readonly lookYawRad: number;
  readonly onRug: boolean;
}

export interface IntroCameraSample {
  readonly position: THREE.Vector3;
  readonly target: THREE.Vector3;
  /** Camera up vector: always world up (no roll, the opening flight included). */
  readonly up: THREE.Vector3;
  readonly focusPoint: THREE.Vector3;
  readonly fovDeg: number;
  readonly near: number;
  readonly far: number;
  /** 1 = full cinema letterbox bars, 0 = fully retracted. */
  readonly letterbox: number;
  /** 0 = HUD hidden, 1 = HUD fully revealed. */
  readonly hudOpacity: number;
  /** 1 = black screen (opening fade only), 0 = clear. */
  readonly fade: number;
  /** 1 = night bedroom lit by the globes alone, 0 = ordinary game lighting. */
  readonly night: number;
  /** 0..1 weight of impact camera shake allowed at this instant. */
  readonly shakeWeight: number;
}

interface CameraKey {
  readonly t: number;
  readonly pos: THREE.Vector3;
  readonly target: THREE.Vector3;
  readonly fov: number;
}

export function smootherstep(edge0: number, edge1: number, x: number): number {
  const t = THREE.MathUtils.clamp((x - edge0) / Math.max(1e-6, edge1 - edge0), 0, 1);
  return t * t * t * (t * (t * 6 - 15) + 10);
}

function easeOutCubic(t: number): number {
  const c = THREE.MathUtils.clamp(t, 0, 1);
  return 1 - (1 - c) * (1 - c) * (1 - c);
}

function wrapAngle(rad: number): number {
  let a = rad;
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

function lerpAngle(a: number, b: number, t: number): number {
  return a + wrapAngle(b - a) * t;
}

/** Cubic Hermite through keys with time-aware Catmull-Rom tangents: the camera passes
 * every key with a continuous velocity, eases out of the first key and into the last. */
class HermiteCameraTrack {
  private readonly posTangents: THREE.Vector3[] = [];
  private readonly targetTangents: THREE.Vector3[] = [];
  private readonly fovTangents: number[] = [];

  constructor(readonly keys: readonly CameraKey[]) {
    const n = keys.length;
    for (let i = 0; i < n; i++) {
      if (i === 0 || i === n - 1) {
        this.posTangents.push(new THREE.Vector3());
        this.targetTangents.push(new THREE.Vector3());
        this.fovTangents.push(0);
        continue;
      }
      const a = keys[i - 1]!, b = keys[i + 1]!, dt = Math.max(1e-6, b.t - a.t);
      this.posTangents.push(b.pos.clone().sub(a.pos).divideScalar(dt));
      this.targetTangents.push(b.target.clone().sub(a.target).divideScalar(dt));
      this.fovTangents.push((b.fov - a.fov) / dt);
    }
  }

  get start(): number { return this.keys[0]!.t; }
  get end(): number { return this.keys[this.keys.length - 1]!.t; }

  sample(t: number, outPos: THREE.Vector3, outTarget: THREE.Vector3): number {
    const keys = this.keys, n = keys.length;
    if (t <= keys[0]!.t) { outPos.copy(keys[0]!.pos); outTarget.copy(keys[0]!.target); return keys[0]!.fov; }
    if (t >= keys[n - 1]!.t) { outPos.copy(keys[n - 1]!.pos); outTarget.copy(keys[n - 1]!.target); return keys[n - 1]!.fov; }
    let i = 0;
    while (i < n - 2 && t > keys[i + 1]!.t) i++;
    const k0 = keys[i]!, k1 = keys[i + 1]!, h = k1.t - k0.t, s = (t - k0.t) / h;
    const s2 = s * s, s3 = s2 * s;
    const h00 = 2 * s3 - 3 * s2 + 1, h10 = (s3 - 2 * s2 + s) * h, h01 = -2 * s3 + 3 * s2, h11 = (s3 - s2) * h;
    outPos.copy(k0.pos).multiplyScalar(h00)
      .addScaledVector(this.posTangents[i]!, h10).addScaledVector(k1.pos, h01).addScaledVector(this.posTangents[i + 1]!, h11);
    outTarget.copy(k0.target).multiplyScalar(h00)
      .addScaledVector(this.targetTangents[i]!, h10).addScaledVector(k1.target, h01).addScaledVector(this.targetTangents[i + 1]!, h11);
    return k0.fov * h00 + this.fovTangents[i]! * h10 + k1.fov * h01 + this.fovTangents[i + 1]! * h11;
  }
}

/** Deterministic walk path and multi-shot camera choreography computed from the real
 * RoomLayout, the lit globe of the diorama and the exact gameplay landing cell. */
export class IntroChoreography {
  readonly layout: RoomLayout;
  readonly landing: THREE.Vector3;
  readonly standPos: THREE.Vector3;
  readonly standYaw: number;
  readonly throwDirX: number;
  readonly throwDirZ: number;
  readonly totalWalkDist: number;
  readonly dioramaRimY: number;
  readonly gameplayPerspectiveEye: THREE.Vector3;
  readonly gameplayMode: CameraMode;
  /** Centre of the globe that lights the room (sun by day, moon by night). */
  readonly lightGlobe: THREE.Vector3;

  private readonly walkCurve: THREE.CubicBezierCurve3;
  private readonly walkArcSamples = 128;
  private readonly walkLengths: number[];
  private readonly walkHeading = new THREE.Vector3();
  private readonly walkRight = new THREE.Vector3();
  /** 1: dolly on his right and follow over his right shoulder; -1: the mirrored walk. */
  private walkSide = 1;
  private readonly followChest = new THREE.Vector3();
  private readonly followTable = new THREE.Vector3();
  private readonly faceDir = new THREE.Vector3();
  private readonly faceRight = new THREE.Vector3();

  /** Act I: one continuous take through the dark bedroom. */
  private readonly roomTrack: HermiteCameraTrack;

  private readonly camShoulderPos: THREE.Vector3;
  private readonly camShoulderTarget: THREE.Vector3;
  private readonly camThrowPushPos: THREE.Vector3;
  private readonly camThrowPushTarget: THREE.Vector3;
  private readonly camDiveApexPos: THREE.Vector3;

  private readonly tmpPos = new THREE.Vector3();
  private readonly tmpTan = new THREE.Vector3();
  private readonly tmpNextTan = new THREE.Vector3();
  private readonly tmpTarget = new THREE.Vector3();
  private readonly tmpFocus = new THREE.Vector3();
  private readonly tmpA = new THREE.Vector3();
  private readonly tmpB = new THREE.Vector3();
  private readonly tmpC = new THREE.Vector3();
  private readonly tmpD = new THREE.Vector3();
  private readonly sampleOut: {
    position: THREE.Vector3; target: THREE.Vector3; up: THREE.Vector3; focusPoint: THREE.Vector3;
    fovDeg: number; near: number; far: number; letterbox: number; hudOpacity: number;
    fade: number; night: number; shakeWeight: number;
  } = {
    position: new THREE.Vector3(), target: new THREE.Vector3(), up: new THREE.Vector3(0, 1, 0), focusPoint: new THREE.Vector3(),
    fovDeg: 45, near: 0.5, far: 2400, letterbox: 1, hudOpacity: 0, fade: 1, night: 1, shakeWeight: 0,
  };

  constructor(
    mapWidth: number,
    mapHeight: number,
    landingCell: { readonly x: number; readonly z: number },
    gameplayMode: CameraMode,
    lightGlobe?: { readonly x: number; readonly y: number; readonly z: number } | null,
  ) {
    this.layout = createRoomLayout(mapWidth, mapHeight);
    this.gameplayMode = gameplayMode;
    const { unit: u, floorY, centerX: cx, centerZ: cz, table, walls } = this.layout;
    const topY = table.topY;
    this.landing = new THREE.Vector3(landingCell.x, 0, landingCell.z);
    // Cardboard wall rim height from diorama-geometry.ts (wallHeight = span * 0.215).
    this.dioramaRimY = this.layout.span * 0.215;
    // Without a room sample the globe hangs above the middle of the table.
    this.lightGlobe = lightGlobe
      ? new THREE.Vector3(lightGlobe.x, lightGlobe.y, lightGlobe.z)
      : new THREE.Vector3(cx, topY + u * 1.6, cz);

    // Standing spot right in front of the south edge of the walnut table, offset slightly right
    // so his right throwing hand lines up straight toward the landing clearing.
    const standX = THREE.MathUtils.clamp(landingCell.x + u * 0.22, cx - u * 1.45, cx + u * 1.45);
    const standZ = table.maxZ + u * 0.64;
    this.standPos = new THREE.Vector3(standX, floorY, standZ);
    this.standYaw = Math.atan2(landingCell.x - standX, landingCell.z - standZ);
    this.faceDir.set(Math.sin(this.standYaw), 0, Math.cos(this.standYaw));
    this.faceRight.set(-this.faceDir.z, 0, this.faceDir.x);

    // Normalized horizontal direction from stand spot toward landing cell (used by StartingArrivalLayer!).
    const tdx = standX - landingCell.x;
    const tdz = standZ - landingCell.z;
    const tlen = Math.hypot(tdx, tdz) || 1;
    this.throwDirX = tdx / tlen;
    this.throwDirZ = tdz / tlen;

    // Side of the lit globe: the flight turns and the orbit runs toward the other, dark side.
    const sx = this.lightGlobe.x >= cx ? 1 : -1;
    // He comes out of the dark southern corner, on the side opposite the lit globe, where the
    // orbit ends: the one-take film glides from the orbit into the dolly beside him.
    const clampX = (x: number) => THREE.MathUtils.clamp(x, walls.westX + u * 1.1, walls.eastX - u * 1.1);
    const p0 = new THREE.Vector3(clampX(cx - sx * u * 5.6), floorY, Math.min(cz + u * 6.3, walls.southZ - u * 0.6));
    const p1 = new THREE.Vector3(clampX(cx - sx * u * 4.0), floorY, cz + u * 5.5);
    const p2 = new THREE.Vector3(clampX(standX - sx * u * 1.1), floorY, cz + u * 3.8);
    const p3 = this.standPos.clone();
    this.walkCurve = new THREE.CubicBezierCurve3(p0, p1, p2, p3);
    this.walkLengths = this.walkCurve.getLengths(this.walkArcSamples);
    this.totalWalkDist = this.walkLengths[this.walkLengths.length - 1] ?? u * 6.0;
    this.walkHeading.copy(p3).sub(p0).setY(0).normalize();
    // The dolly side: away from the table, so the room and the lit table stay behind him.
    this.walkSide = -sx;
    this.walkRight.set(-this.walkHeading.z, 0, this.walkHeading.x).multiplyScalar(this.walkSide);

    // Exact gameplay handoff camera eye looking at the landing cell.
    const handoffDist = gameplayMode === 'orthographic'
      ? GAMEPLAY_HALF_HEIGHT / ORTHO_HANDOFF_SLOPE
      : GAMEPLAY_HALF_HEIGHT / GAMEPLAY_SLOPE;
    this.gameplayPerspectiveEye = this.landing.clone().addScaledVector(GAMEPLAY_VIEW_DIR, handoffDist);

    // ── Act I keys ──
    const tableCenter = new THREE.Vector3(cx, topY + u * 0.15, cz);
    const corner = this.clampInsideRoom(new THREE.Vector3(cx + sx * 5.7 * u, floorY + 4.15 * u, cz + 6.0 * u));
    const cornerAngle = Math.atan2(corner.x - cx, corner.z - cz);
    const orbit = (angleFromCorner: number, radius: number, yAboveTable: number) => {
      const a = cornerAngle - sx * angleFromCorner;
      return this.clampInsideRoom(new THREE.Vector3(cx + Math.sin(a) * radius * u, topY + yAboveTable * u, cz + Math.cos(a) * radius * u));
    };
    const aboveLanding = (angleFromCorner: number, radius: number, yAboveTable: number) => {
      const a = cornerAngle - sx * angleFromCorner;
      return this.clampInsideRoom(new THREE.Vector3(
        this.landing.x + Math.sin(a) * radius * u, topY + yAboveTable * u, this.landing.z + Math.cos(a) * radius * u));
    };
    const ground = this.landing.clone();
    const walkStart = p0.clone().setY(floorY + u * 1.85);
    const dollyPos = new THREE.Vector3(), dollyTarget = new THREE.Vector3();
    const dollyFov = this.walkDolly(INTRO_ROOM_ACT_END_S, dollyPos, dollyTarget, this.tmpFocus);
    // Low flight in map half-extents (x mirrored toward the globe's side), at an altitude in
    // world units above the ground plane: the tallest things on a map are trees (7) and rock (3.5).
    const hx = (mapWidth - 1) / 2, hz = (mapHeight - 1) / 2;
    const low = (fx: number, fz: number, altitude: number) => new THREE.Vector3(cx + sx * fx * hx, altitude, cz + fz * hz);
    const mapCenter = new THREE.Vector3(cx, 0, cz);
    this.roomTrack = new HermiteCameraTrack([
      // Pre-roll, never sampled: the flight is already at cruising speed when the picture fades in.
      { t: -2.0, pos: low(-0.98, -0.30, INTRO_LOW_FLIGHT_ALTITUDE), target: mapCenter, fov: 60 },
      // Ground-skimming flight across the map at a constant height just over the treetops,
      // in a long right-hand turn (left-hand when mirrored), without roll.
      { t: 0.0, pos: low(-0.62, -0.38, INTRO_LOW_FLIGHT_ALTITUDE), target: mapCenter, fov: 60 },
      { t: 2.0, pos: low(-0.18, -0.42, INTRO_LOW_FLIGHT_ALTITUDE), target: mapCenter, fov: 60 },
      { t: 3.8, pos: low(0.28, -0.30, INTRO_LOW_FLIGHT_ALTITUDE), target: mapCenter, fov: 59 },
      { t: 5.2, pos: low(0.64, 0.02, INTRO_LOW_FLIGHT_ALTITUDE + 0.8), target: mapCenter, fov: 58 },
      // Pull up: still turning, a climbing turn out of the box over the south rim, between the
      // hanging clouds, that keeps turning around the table and becomes the orbit.
      { t: 6.2, pos: low(0.56, 0.60, INTRO_LOW_FLIGHT_ALTITUDE + 0.05 * this.layout.span), target: mapCenter, fov: 57 },
      { t: 7.2, pos: orbit(35.5 * DEG, 1.65, 1.12), target: mapCenter, fov: 54 },
      { t: 9.2, pos: orbit(68.5 * DEG, 2.6, 1.3), target: tableCenter, fov: 47 },
      // The orbit around the table, the miniature mountains passing the lens.
      { t: 11.0, pos: orbit(88.5 * DEG, 3.9, 1.5), target: new THREE.Vector3(cx, topY + 0.1 * u, cz), fov: 41 },
      { t: 12.9, pos: orbit(104 * DEG, 5.3, 1.5), target: tableCenter.clone().lerp(ground, 0.5), fov: 38 },
      // One take (Saf, 12 December): the orbit keeps turning, widens and comes down toward the
      // dark corner where he stands, and settles into the dolly beside him as he sets off.
      { t: 15.3, pos: orbit(112 * DEG, 6.6, 0.85), target: tableCenter.clone().lerp(walkStart, 0.6), fov: 41 },
      { t: INTRO_ROOM_ACT_END_S, pos: dollyPos, target: dollyTarget, fov: dollyFov },
    ]);

    // Over-the-shoulder anchors for the throw (three-quarter rear right, generous headroom).
    this.camShoulderPos = this.clampInsideRoom(
      new THREE.Vector3(standX + u * 2.68, floorY + u * 2.94, standZ + u * 2.38),
    );
    this.camShoulderTarget = new THREE.Vector3(
      THREE.MathUtils.lerp(standX, landingCell.x, 0.34),
      floorY + u * 2.02,
      THREE.MathUtils.lerp(standZ, landingCell.z, 0.34),
    );
    this.camThrowPushPos = this.clampInsideRoom(
      new THREE.Vector3(standX + u * 2.26, floorY + u * 3.04, standZ + u * 1.82),
    );
    this.camThrowPushTarget = new THREE.Vector3(
      THREE.MathUtils.lerp(standX, landingCell.x, 0.45),
      floorY + u * 2.12,
      THREE.MathUtils.lerp(standZ, landingCell.z, 0.45),
    );
    // Dive control point: high over the south cardboard rim behind the tumbling capsules.
    this.camDiveApexPos = new THREE.Vector3(
      THREE.MathUtils.lerp(this.camThrowPushPos.x, this.gameplayPerspectiveEye.x, 0.44) + u * 0.24,
      Math.max(
        this.dioramaRimY + u * 0.88,
        THREE.MathUtils.lerp(this.camThrowPushPos.y, this.gameplayPerspectiveEye.y, 0.44),
      ),
      THREE.MathUtils.lerp(this.camThrowPushPos.z, this.gameplayPerspectiveEye.z, 0.44) + u * 0.16,
    );
  }

  private clampInsideRoom(pos: THREE.Vector3): THREE.Vector3 {
    const { walls, floorY, unit: u } = this.layout;
    const m = u * 0.45;
    pos.x = THREE.MathUtils.clamp(pos.x, walls.westX + m, walls.eastX - m);
    pos.z = THREE.MathUtils.clamp(pos.z, walls.northZ + m, walls.southZ - m);
    pos.y = THREE.MathUtils.clamp(pos.y, floorY + m, walls.ceilingY - m);
    return pos;
  }

  /** Act II, shot 1: dolly in profile beside him as he walks out of the dark corner toward
   * the lit table, with lead room ahead of him. Also the last key of the one-take Act I. */
  private walkDolly(t: number, pos: THREE.Vector3, target: THREE.Vector3, focus: THREE.Vector3): number {
    const u = this.layout.unit, floorY = this.layout.floorY;
    const walk = this.sampleWalk(t);
    const k = smootherstep(INTRO_ROOM_ACT_END_S, INTRO_WALK_FOLLOW_S, t);
    const h = this.walkHeading, r = this.walkRight;
    const dist = THREE.MathUtils.lerp(5.4, 4.6, k) * u, lag = 0.2 * u;
    pos.set(walk.x + r.x * dist - h.x * lag, floorY + u * THREE.MathUtils.lerp(1.8, 2.1, k), walk.z + r.z * dist - h.z * lag);
    this.clampInsideRoom(pos);
    target.set(walk.x + h.x * 1.0 * u, floorY + u * 1.85, walk.z + h.z * 1.0 * u);
    focus.set(walk.x, floorY + u * 2.2, walk.z);
    return THREE.MathUtils.lerp(44, 41, k);
  }

  /** Act II, shot 2: follow behind his shoulder (on the dolly's side) for the last steps to the table. */
  private walkFollow(t: number, pos: THREE.Vector3, target: THREE.Vector3, focus: THREE.Vector3): number {
    const u = this.layout.unit, floorY = this.layout.floorY;
    const walk = this.sampleWalk(t);
    const k = smootherstep(INTRO_WALK_FOLLOW_S, INTRO_CLOSE_UP_S, t);
    // The camera does not turn with each of his steps: its heading goes slowly from his route
    // to the direction he faces at the table, so his final turn does not whip the shot round.
    const yaw = lerpAngle(Math.atan2(this.walkHeading.x, this.walkHeading.z), this.standYaw, smootherstep(FOLLOW_BLEND_START_S, INTRO_CLOSE_UP_S, t));
    const hx = Math.sin(yaw), hz = Math.cos(yaw);
    const back = THREE.MathUtils.lerp(3.1, 2.5, k) * u, side = THREE.MathUtils.lerp(1.5, 1.25, k) * u * this.walkSide;
    pos.set(walk.x - hx * back - hz * side, floorY + u * THREE.MathUtils.lerp(3.05, 3.3, k), walk.z - hz * back + hx * side);
    this.clampInsideRoom(pos);
    const chest = this.followChest.set(walk.x, floorY + u * 2.4, walk.z);
    const tableLook = this.followTable.copy(this.landing).setY(this.layout.table.topY + u * 0.15);
    target.copy(chest).lerp(tableLook, THREE.MathUtils.lerp(0.28, 0.5, k));
    focus.copy(chest).lerp(tableLook, 0.3 * k);
    return THREE.MathUtils.lerp(42, 40, k);
  }

  /** Sample the man's exact foot-locked walk position, heading, banking, and gaze at intro time t. */
  sampleWalk(t: number): IntroWalkSample {
    const dur = INTRO_WALK_END_S - INTRO_WALK_START_S;
    const raw = THREE.MathUtils.clamp((t - INTRO_WALK_START_S) / dur, 0, 1);

    // Smooth human walk speed profile: gentle start out of the dark, steady pace,
    // then a soft deceleration to a halt in front of the table.
    let progress: number;
    let speedRatio: number;
    if (raw <= 0) {
      progress = 0;
      speedRatio = 0;
    } else if (raw >= 1) {
      progress = 1;
      speedRatio = 0;
    } else {
      const steps = 64;
      const envelope = (x: number): number => {
        const accel = smootherstep(0, 0.12, x);
        const decel = 1 - smootherstep(0.70, 1.0, x);
        return Math.max(0, accel * decel);
      };
      let totalArea = 0;
      let partialArea = 0;
      for (let i = 0; i < steps; i++) {
        const xm = (i + 0.5) / steps;
        const val = envelope(xm) / steps;
        totalArea += val;
        if (xm <= raw) partialArea += val;
      }
      const idx = Math.min(steps - 1, Math.floor(raw * steps));
      const frac = raw * steps - idx;
      const bucketVal = envelope((idx + 0.5) / steps) / steps;
      const before = partialArea - (idx / steps + 0.5 / steps <= raw ? bucketVal : 0);
      progress = THREE.MathUtils.clamp((before + bucketVal * frac) / Math.max(1e-6, totalArea), 0, 1);
      speedRatio = envelope(raw);
    }

    const uCurve = this.arcFractionToCurveU(progress);
    this.walkCurve.getPoint(uCurve, this.tmpPos);
    this.walkCurve.getTangent(uCurve, this.tmpTan);
    const pathYaw = Math.atan2(this.tmpTan.x, this.tmpTan.z);

    const uNext = Math.min(1, uCurve + 0.04);
    this.walkCurve.getTangent(uNext, this.tmpNextTan);
    const nextYaw = Math.atan2(this.tmpNextTan.x, this.tmpNextTan.z);
    const curvature = wrapAngle(nextYaw - pathYaw);
    const turnBankRad = THREE.MathUtils.clamp(-curvature * 0.25 * speedRatio, -0.055, 0.055);

    // Over the final quarter of the walk, square the shoulders toward the landing cell.
    const alignWeight = smootherstep(0.74, 1.0, progress);
    const yaw = lerpAngle(pathYaw, this.standYaw, alignWeight);

    // His gaze is drawn to the glowing table as he approaches.
    const gazeWeight = smootherstep(0.18, 0.92, progress);
    const toLandingYaw = Math.atan2(this.landing.x - this.tmpPos.x, this.landing.z - this.tmpPos.z);
    const lookYawRad = THREE.MathUtils.clamp(wrapAngle(toLandingYaw - yaw) * gazeWeight, -0.2, 0.2);
    const lookPitchRad = THREE.MathUtils.lerp(0.04, 0.16, gazeWeight);

    // Woven rug south boundary in room-geometry.ts: cz + 0.08u + 2.55u = cz + 2.63u.
    const onRug = this.tmpPos.z <= this.layout.centerZ + this.layout.unit * 2.68;

    return {
      x: this.tmpPos.x,
      z: this.tmpPos.z,
      yaw,
      traveledDist: progress * this.totalWalkDist,
      speedRatio,
      turnBankRad,
      lookPitchRad,
      lookYawRad,
      onRug,
    };
  }

  private arcFractionToCurveU(fraction: number): number {
    if (fraction <= 0) return 0;
    if (fraction >= 1) return 1;
    const targetLen = fraction * this.totalWalkDist;
    let lo = 0, hi = this.walkLengths.length - 1;
    while (lo + 1 < hi) {
      const mid = (lo + hi) >> 1;
      if (this.walkLengths[mid]! <= targetLen) lo = mid;
      else hi = mid;
    }
    const l0 = this.walkLengths[lo]!, l1 = this.walkLengths[hi]!;
    const seg = l1 > l0 ? (targetLen - l0) / (l1 - l0) : 0;
    return (lo + seg) / this.walkArcSamples;
  }

  /** Sample the cinematic camera (position, lookAt, rack-focus point, FOV, clip planes,
   * fades, letterbox, night lighting and HUD reveal) at master intro time t.
   * The returned object is reused: copy what must outlive the next call. */
  sampleCamera(
    t: number,
    head: THREE.Vector3,
    palm: THREE.Vector3,
    capsules: THREE.Vector3,
  ): IntroCameraSample {
    const out = this.sampleOut;
    const pos = out.position;
    const target = out.target;
    const focus = out.focusPoint;
    const u = this.layout.unit;
    const floorY = this.layout.floorY;
    let fovDeg = 42;
    let near = 0.5;
    let far = Math.max(2400, u * 28);

    // Very slight handheld breathing, absent from the gameplay handoff.
    const breathEnv = 1 - smootherstep(INTRO_HANDOFF_S - 0.55, INTRO_HANDOFF_S, t);
    const breathX = Math.sin(t * 1.15) * u * 0.010 * breathEnv;
    const breathY = Math.cos(t * 0.87 + 0.5) * u * 0.008 * breathEnv;

    out.up.set(0, 1, 0);
    if (t < INTRO_ROOM_ACT_END_S) {
      // Act I, one continuous take: the flight over the map, the climb out of the box that
      // becomes the orbit around the table, then the glide down into the dolly beside him.
      fovDeg = this.roomTrack.sample(t, pos, target);
      if (t < FLIGHT_LOOK_TO_TABLE_END_S) {
        // The camera looks where it goes, at a fixed angle below the horizon; past the pull-up
        // the gaze turns to the table. Blending directions (yaw, then pitch), not points: the
        // two look points lie on either side of the camera during the climbing turn.
        const ahead = this.tmpA, dummy = this.tmpB;
        this.roomTrack.sample(t + FLIGHT_LOOK_AHEAD_S, ahead, dummy);
        ahead.sub(pos);
        const w = smootherstep(FLIGHT_LOOK_TO_TABLE_START_S, FLIGHT_LOOK_TO_TABLE_END_S, t);
        if (w < 1) {
          const toKey = dummy.copy(target).sub(pos), keyReach = Math.max(1e-6, toKey.length());
          const yaw = lerpAngle(Math.atan2(ahead.x, ahead.z), Math.atan2(toKey.x, toKey.z), w);
          const pitch = THREE.MathUtils.lerp(FLIGHT_LOOK_PITCH, Math.atan2(toKey.y, Math.hypot(toKey.x, toKey.z)), w);
          const dist = THREE.MathUtils.lerp(Math.max(1e-6, Math.hypot(ahead.x, ahead.z)), keyReach, w);
          target.set(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)).multiplyScalar(dist).add(pos);
        }
      }
      // Rack focus on what the camera looks at: the ground ahead, then the table, then the clearing.
      focus.copy(target);
      if (t > DOLLY_BLEND_START_S) {
        // Glide off the orbit track onto the dolly following him: blending two moving cameras
        // keeps the speed continuous, the track ending on the dolly's own pose.
        const w = smootherstep(DOLLY_BLEND_START_S, INTRO_ROOM_ACT_END_S, t);
        const dPos = this.tmpC, dTarget = this.tmpD, dFocus = this.tmpFocus;
        const dFov = this.walkDolly(t, dPos, dTarget, dFocus);
        pos.lerp(dPos, w); target.lerp(dTarget, w); focus.lerp(dFocus, w);
        fovDeg = THREE.MathUtils.lerp(fovDeg, dFov, w);
      }
    } else if (t < FOLLOW_BLEND_START_S) {
      fovDeg = this.walkDolly(t, pos, target, focus);
    } else if (t < FOLLOW_BLEND_END_S) {
      // The dolly swings round behind his shoulder: one take from the flight to the table.
      const w = smootherstep(FOLLOW_BLEND_START_S, FOLLOW_BLEND_END_S, t);
      const fPos = this.tmpC, fTarget = this.tmpD, fFocus = this.tmpFocus;
      const fFov = this.walkFollow(t, fPos, fTarget, fFocus);
      fovDeg = THREE.MathUtils.lerp(this.walkDolly(t, pos, target, focus), fFov, w);
      pos.lerp(fPos, w); target.lerp(fTarget, w); focus.lerp(fFocus, w);
    } else if (t < INTRO_CLOSE_UP_S) {
      fovDeg = this.walkFollow(t, pos, target, focus);
    } else if (t < INTRO_PALM_POV_S) {
      // Act II, shot 3: reverse angle, close on his face lit by the diorama below.
      const f = this.faceDir, r = this.faceRight;
      const k = smootherstep(INTRO_CLOSE_UP_S, INTRO_PALM_POV_S, t);
      const k0Pos = this.tmpA.copy(head).addScaledVector(f, 1.65 * u).addScaledVector(r, 0.42 * u); k0Pos.y -= 0.2 * u;
      const k1Pos = this.tmpB.copy(head).addScaledVector(f, 1.3 * u).addScaledVector(r, 0.3 * u); k1Pos.y -= 0.14 * u;
      pos.lerpVectors(k0Pos, k1Pos, k);
      target.copy(head); target.y -= THREE.MathUtils.lerp(0.04, 0.02, k) * u;
      fovDeg = THREE.MathUtils.lerp(33, 31, k);
      focus.copy(head);
    } else if (t < INTRO_SHOULDER_SHOT_S) {
      // Act II, shot 4: his point of view, looking down at the three capsules lying in his
      // cupped palm, the lit diorama soft beyond them; a slow push in. The eye sits on the line
      // from his palm to his head, so the palm is seen from his side: from the thumb side the
      // raised base of the thumb hid the cup and the capsules seemed to hang off the edge.
      const f = this.faceDir;
      const k = smootherstep(INTRO_PALM_POV_S, INTRO_SHOULDER_SHOT_S, t);
      pos.copy(palm).lerp(head, THREE.MathUtils.lerp(0.62, 0.54, k));
      pos.y += 0.1 * u;
      target.copy(palm).addScaledVector(f, 0.3 * u).lerp(capsules, 0.6);
      focus.copy(capsules);
      fovDeg = THREE.MathUtils.lerp(36, 33, k);
    } else if (t < INTRO_CAPSULE_RELEASE_TIMES[0]) {
      // Act III, shot 1: three-quarter over-the-shoulder as he coils and releases.
      const k = smootherstep(INTRO_SHOULDER_SHOT_S, INTRO_CAPSULE_RELEASE_TIMES[0], t);
      const glide = easeOutCubic((t - INTRO_SHOULDER_SHOT_S) / (INTRO_CAPSULE_RELEASE_TIMES[0] - INTRO_SHOULDER_SHOT_S));
      pos.lerpVectors(this.camShoulderPos, this.camThrowPushPos, 0.5 * glide + 0.5 * k);
      target.lerpVectors(this.camShoulderTarget, this.camThrowPushTarget, k);
      focus.lerpVectors(palm, this.landing, smootherstep(INTRO_THROW_START_S + 0.6, INTRO_CAPSULE_RELEASE_TIMES[0], t) * 0.55);
      fovDeg = THREE.MathUtils.lerp(42, 43, k);
    } else if (t < INTRO_HANDOFF_S) {
      // Act III, shot 2: chase-cam dive tracking the 3 tumbling capsules over the cardboard rim
      // and gliding onto the exact gameplay handoff pose.
      const k = smootherstep(INTRO_CAPSULE_RELEASE_TIMES[0], INTRO_HANDOFF_S, t);
      this.evalQuadBezier(this.camThrowPushPos, this.camDiveApexPos, this.gameplayPerspectiveEye, k, pos);
      const trackWeight = Math.sin(Math.PI * k) * 0.86;
      target.lerpVectors(this.camThrowPushTarget, this.landing, easeOutCubic(k));
      target.lerp(capsules, trackWeight);
      focus.lerpVectors(capsules, this.landing, smootherstep(0.62, 1.0, k));
      if (this.gameplayMode === 'orthographic') {
        // Log-smooth lens compression 43° -> 18° right into the continuous 18° -> 3° ortho morph.
        fovDeg = Math.exp(THREE.MathUtils.lerp(Math.log(43), Math.log(ORTHO_HANDOFF_FOV_DEG), k));
        const handoffNear = Math.max(0.15, GAMEPLAY_HALF_HEIGHT / ORTHO_HANDOFF_SLOPE - 90);
        near = THREE.MathUtils.lerp(0.5, handoffNear, smootherstep(0.65, 1.0, k));
      } else {
        fovDeg = THREE.MathUtils.lerp(43, GAMEPLAY_FOV_DEG, k);
        near = THREE.MathUtils.lerp(0.5, 0.15, k);
      }
    } else {
      // Settle: perspective -> orthographic focal morph at constant world span, keeping the
      // landing clearing framed while the capsules bounce and the room fades out of the shot.
      target.copy(this.landing);
      focus.copy(this.landing);
      if (this.gameplayMode === 'orthographic') {
        const morphK = smootherstep(INTRO_HANDOFF_S, INTRO_TOTAL_DURATION_S - 0.10, t);
        fovDeg = Math.exp(THREE.MathUtils.lerp(Math.log(ORTHO_HANDOFF_FOV_DEG), Math.log(3.0), morphK));
        const halfRad = THREE.MathUtils.degToRad(fovDeg * 0.5);
        const dist = GAMEPLAY_HALF_HEIGHT / Math.tan(halfRad);
        pos.copy(this.landing).addScaledVector(GAMEPLAY_VIEW_DIR, dist);
        near = Math.max(0.15, dist - 90);
        far = dist + 280;
      } else {
        fovDeg = GAMEPLAY_FOV_DEG;
        pos.copy(this.gameplayPerspectiveEye);
        near = 0.1;
        far = Math.max(2400, u * 28);
      }
    }

    pos.x += breathX;
    pos.y += breathY;

    // Opening fade from black only: the room act runs into the walk without a cut.
    const fadeIn = 1 - smootherstep(0.15, INTRO_FADE_IN_END_S, t);

    out.fovDeg = fovDeg;
    out.near = near;
    out.far = far;
    out.fade = fadeIn;
    // Letterbox bars stay full through the throw and dive, then glide open as the game takes over.
    out.letterbox = 1 - smootherstep(INTRO_HANDOFF_S - 0.05, INTRO_HANDOFF_S + 1.6, t);
    out.hudOpacity = smootherstep(INTRO_HANDOFF_S + 1.2, INTRO_TOTAL_DURATION_S - 0.15, t);
    // The bedroom stays a night room until the camera is inside the diorama, then the
    // ordinary fill light returns while the room is already out of the frame.
    out.night = 1 - smootherstep(INTRO_HANDOFF_S + 0.3, INTRO_TOTAL_DURATION_S - 0.5, t);
    // Impact shake only while the camera settles; it vanishes before the gameplay handoff.
    out.shakeWeight = t < INTRO_HANDOFF_S ? 0 : 1 - smootherstep(INTRO_TOTAL_DURATION_S - 1.3, INTRO_TOTAL_DURATION_S - 0.35, t);
    return out;
  }

  private evalQuadBezier(
    a: THREE.Vector3,
    b: THREE.Vector3,
    c: THREE.Vector3,
    t: number,
    out: THREE.Vector3,
  ): void {
    const it = 1 - t;
    out.set(
      it * it * a.x + 2 * it * t * b.x + t * t * c.x,
      it * it * a.y + 2 * it * t * b.y + t * t * c.y,
      it * it * a.z + 2 * it * t * b.z + t * t * c.z,
    );
  }
}
