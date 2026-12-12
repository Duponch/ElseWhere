import * as THREE from 'three/webgpu';

export const THROW_SEQUENCE_DURATION = 2.65;
/** Exact release times (in seconds within the throw sequence) for capsules 0, 1, 2. */
export const THROW_RELEASE_OFFSETS = [1.32, 1.37, 1.42] as const;
/** Walk phase φ ∈ [0, 1) where left foot is grounded and right foot is finishing its step down
 * (FootL.y ≈ 0.06, FootR.y ≈ 0.13) for a seamless, natural step-to-halt transition. */
export const THROW_PLANT_WALK_PHASE = 0.60;

export interface BoneLocalDelta {
  /** Local Euler rotation delta (radians, XYZ order) applied onto the base pose. */
  rx: number;
  ry: number;
  rz: number;
  /** Optional local translation delta in Bone space (unscaled GLB meters*0.01 -> HumanArmature 100x). */
  tx?: number;
  ty?: number;
  tz?: number;
}

/** Bones driven by the throw pose, in application order. */
export const THROW_POSE_BONES = ['Body', 'UpperLegL', 'LowerLegL', 'UpperLegR', 'LowerLegR', 'Hips', 'Abdomen', 'Torso', 'Neck', 'Head', 'ShoulderR', 'UpperArmR', 'LowerArmR', 'PalmR', 'MiddleHandR', 'FingersR', 'Thumb1R', 'Thumb2R', 'ShoulderL', 'UpperArmL', 'LowerArmL', 'PalmL'] as const;
export type ThrowPoseBone = typeof THROW_POSE_BONES[number];

export interface ThrowPoseFrame {
  readonly bones: Record<ThrowPoseBone, BoneLocalDelta>;
  /** 0 = cupped tightly around capsules, 1 = fingers cleanly open after release. */
  handOpen: number;
}

/** A frame to reuse across evaluations: evaluateThrowPose fills it in place without allocating. */
export function createThrowPoseFrame(): ThrowPoseFrame {
  const bones = {} as Record<ThrowPoseBone, BoneLocalDelta>;
  for (const name of THROW_POSE_BONES) bones[name] = { rx: 0, ry: 0, rz: 0 };
  return { bones, handOpen: 0 };
}

function setDelta(delta: BoneLocalDelta, rx: number, ry: number, rz: number): void {
  delta.rx = rx;
  delta.ry = ry;
  delta.rz = rz;
}

interface Keyframe {
  readonly t: number;
  readonly v: number;
}

const DEG = Math.PI / 180;

function trackSlope(keys: readonly Keyframe[], idx: number): number {
  const a = keys[idx]!, b = keys[idx + 1]!;
  return (b.v - a.v) / Math.max(1e-6, b.t - a.t);
}

function trackTangent(keys: readonly Keyframe[], idx: number): number {
  if (idx === 0 || idx === keys.length - 1) return 0;
  const d0 = trackSlope(keys, idx - 1), d1 = trackSlope(keys, idx);
  if (d0 * d1 <= 0) return 0;
  const w0 = 2 * (keys[idx + 1]!.t - keys[idx]!.t) + (keys[idx]!.t - keys[idx - 1]!.t);
  const w1 = (keys[idx + 1]!.t - keys[idx]!.t) + 2 * (keys[idx]!.t - keys[idx - 1]!.t);
  return (w0 + w1) / (w0 / d0 + w1 / d1);
}

/** C¹-continuous monotone cubic Hermite (Fritsch-Carlson) evaluator for scalar animation tracks.
 * Prevents robotic linear corners AND avoids Catmull-Rom overshoot between flat holds. */
function sampleTrack(keys: readonly Keyframe[], t: number): number {
  const n = keys.length;
  if (n === 0) return 0;
  if (t <= keys[0]!.t) return keys[0]!.v;
  if (t >= keys[n - 1]!.t) return keys[n - 1]!.v;

  let i = 0;
  while (i < n - 2 && t > keys[i + 1]!.t) i++;
  const k0 = keys[i]!;
  const k1 = keys[i + 1]!;
  const h = k1.t - k0.t;
  if (h <= 1e-6) return k1.v;

  const m0 = trackTangent(keys, i), m1 = trackTangent(keys, i + 1);
  const s = (t - k0.t) / h;
  const s2 = s * s, s3 = s2 * s;
  return (2 * s3 - 3 * s2 + 1) * k0.v
    + (s3 - 2 * s2 + s) * h * m0
    + (-2 * s3 + 3 * s2) * k1.v
    + (s3 - s2) * h * m1;
}

const k = (pairs: readonly (readonly [number, number])[], scale = 1): readonly Keyframe[] =>
  pairs.map(([t, v]) => ({ t, v: v * scale }));

// ============================================================================
// Biomechanically-authored multi-phase tracks for Man.glb's 31-bone skeleton.
// Axes verified directly against Man.glb world bone frames:
//   Spine (Body/Hips/Abdomen/Torso/Neck/Head): +X = pitch forward/down, +Y = yaw left, +Z = roll right
//   UpperArmR / LowerArmR / PalmR: +Z = flex forward/up, +X = abduct right, +Y = internal roll (-Y = palm up)
//   FingersR: -X = curl inward into palm, +X = extend/open fingers
//   UpperArmL / LowerArmL: -Z = flex forward/up, -X = abduct left
// ============================================================================

/** Right-arm carry pose layered softly during the walk (0 = rest, 1 = carrying cupped capsules).
 * Verified on Man.glb: LowerArmR flexes cleanly forward as a 1-DOF hinge (+Z), while
 * PalmR supinates around its bone axis (+Y) so the inner palm (-Z) faces straight UP. */
export const CARRY_ARM_OFFSETS: Readonly<Record<string, Readonly<BoneLocalDelta>>> = Object.freeze({
  ShoulderR: { rx: 0, ry: -4 * DEG, rz: 4 * DEG },
  // Natural relaxed carry: elbow comfortably near the right side, forearm pointing forward.
  UpperArmR: { rx: 8 * DEG, ry: 0, rz: 18 * DEG },
  // 1-DOF elbow flexion straight forward (zero sideways twist!).
  LowerArmR: { rx: 0, ry: 0, rz: 84 * DEG },
  // Supinate wrist/palm (+82° around bone +Y) so cupped inner palm faces UP.
  PalmR: { rx: 4 * DEG, ry: 82 * DEG, rz: 4 * DEG },
  MiddleHandR: { rx: -10 * DEG, ry: 0, rz: 0 },
  FingersR: { rx: -36 * DEG, ry: 0, rz: 0 },
  Thumb1R: { rx: -8 * DEG, ry: 10 * DEG, rz: -16 * DEG },
  Thumb2R: { rx: -16 * DEG, ry: 0, rz: 0 },
});

// Phase timeline inside the throw sequence (seconds):
//   0.00 -> 0.48 : Trailing foot steps smoothly beside front foot onto floor; lean & inspect clearing
//   0.48 -> 1.04 : Anticipation / whole-body coil (weight shifts back, torso twists gently right, arm cocks back)
//   1.04 -> 1.44 : Whip-chain forward-and-up toss clearing the 1.99u cardboard rim (hips -> torso -> arm -> fingers!)
//   1.44 -> 1.74 : High follow-through apex & graceful deceleration
//   1.74 -> 2.65 : Relaxed recovery, leaning gently to watch the capsules tumble into the diorama

const TRACKS = {
  // Pelvis translation in Bone space (values in GLB local units where 0.01 = 1 model unit).
  bodyTx: k([[0, 0], [0.44, 0.0001], [0.98, -0.0009], [1.34, 0.0003], [1.68, 0.0001], [2.65, 0.0001]]),
  bodyTy: k([[0, 0], [0.44, -0.0002], [0.98, -0.0012], [1.36, 0.0005], [1.72, -0.0001], [2.65, -0.0002]]),
  bodyTz: k([[0, 0], [0.44, 0.0004], [0.98, -0.0008], [1.36, 0.0015], [1.72, 0.0011], [2.65, 0.0008]]),

  // Athletic knee dip & weight transfer while both feet stay firmly planted on the floor.
  bodyRx: k([[0, 0], [0.44, 3], [0.98, 6], [1.36, 9], [1.72, 9], [2.65, 6]], DEG),
  bodyRy: k([[0, 0], [0.44, -2], [0.98, -10], [1.32, 4], [1.68, 3], [2.65, 1]], DEG),
  upperLegLRx: k([[0, 0], [0.44, -3], [0.98, -7], [1.36, -5], [1.72, -4], [2.65, -3]], DEG),
  lowerLegLRx: k([[0, 0], [0.44, 4], [0.98, 12], [1.36, 7], [1.72, 6], [2.65, 4]], DEG),
  upperLegRRx: k([[0, 0], [0.44, -2], [0.98, -10], [1.36, -3], [1.72, -3], [2.65, -2]], DEG),
  lowerLegRRx: k([[0, 0], [0.44, 3], [0.98, 16], [1.36, 4], [1.72, 5], [2.65, 3]], DEG),

  // Spine kinetic chain (expressive natural coil ~28° right on wind-up -> crisp uncoil left on toss).
  hipsRx: k([[0, 0], [0.46, 2], [0.98, 3], [1.34, 5], [1.75, 4], [2.65, 3]], DEG),
  hipsRy: k([[0, 0], [0.46, -2], [0.98, -7], [1.28, 4], [1.68, 2], [2.65, 1]], DEG),
  abdomenRx: k([[0, 0], [0.46, 3], [1.00, 3], [1.35, 6], [1.75, 5], [2.65, 4]], DEG),
  abdomenRy: k([[0, 0], [0.46, -2], [1.00, -8], [1.32, 4], [1.72, 2], [2.65, 1]], DEG),
  torsoRx: k([[0, 0], [0.46, 4], [1.02, 2], [1.37, 7], [1.76, 6], [2.65, 5]], DEG),
  torsoRy: k([[0, 0], [0.46, -3], [1.02, -10], [1.35, 5], [1.75, 3], [2.65, 1]], DEG),
  torsoRz: k([[0, 0], [0.46, 1], [1.02, 6], [1.37, -3], [1.76, -1], [2.65, 0]], DEG),

  // Neck & Head: counter-rotate against spine coil so his gaze stays riveted on the diorama clearing!
  neckRx: k([[0, 4], [0.46, 8], [1.02, 9], [1.38, 10], [1.78, 12], [2.65, 12]], DEG),
  neckRy: k([[0, 0], [0.46, 3], [1.02, 12], [1.35, -6], [1.75, -3], [2.65, -1]], DEG),
  headRx: k([[0, 8], [0.46, 15], [1.02, 15], [1.38, 13], [1.78, 17], [2.65, 18]], DEG),
  headRy: k([[0, 0], [0.46, 4], [1.02, 14], [1.35, -7], [1.75, -4], [2.65, -2]], DEG),
  headRz: k([[0, 0], [0.46, -1], [1.02, -4], [1.38, 2], [1.78, 1], [2.65, 0]], DEG),

  // Right Shoulder & Arm: carry -> deep expressive underhand backswing beside hip -> crisp high lob toss!
  shoulderRY: k([[0, -4], [0.46, -5], [1.00, -18], [1.36, 14], [1.62, 11], [2.15, 2], [2.65, -2]], DEG),
  shoulderRZ: k([[0, 4], [0.46, 6], [1.00, -8], [1.36, 14], [1.62, 16], [2.15, 4], [2.65, 1]], DEG),

  upperArmRX: k([[0, 8], [0.46, 9], [1.00, 18], [1.36, 8], [1.60, 7], [2.15, 6], [2.65, 5]], DEG),
  upperArmRY: k([[0, 0], [0.46, 0], [1.00, 10], [1.36, 0], [1.60, 0], [2.15, 0], [2.65, 0]], DEG),
  // Main sagittal swing: +18° carry -> +26° inspect -> -24° wind-up backswing -> +92° release -> +102° apex
  upperArmRZ: k([[0, 18], [0.46, 26], [1.00, -24], [1.20, 32], [1.36, 92], [1.56, 102], [2.05, 42], [2.65, 18]], DEG),

  // Forearm & elbow: pure 1-DOF flexion hinge (keeps forearm crisp & capsules visible during backswing!).
  lowerArmRX: k([[0, 0], [2.65, 0]], DEG),
  lowerArmRY: k([[0, 0], [2.65, 0]], DEG),
  lowerArmRZ: k([[0, 84], [0.46, 86], [1.02, 96], [1.22, 66], [1.38, 22], [1.62, 16], [2.15, 32], [2.65, 24]], DEG),

  // Wrist & Palm: supinated palm-up through carry, deep wind-up & release so capsules stay cradled until fingers open!
  palmRX: k([[0, 4], [0.46, 6], [1.04, 10], [1.38, -6], [1.65, -2], [2.65, 0]], DEG),
  palmRY: k([[0, 82], [0.46, 84], [1.04, 88], [1.38, 82], [1.64, 58], [2.15, 34], [2.65, 18]], DEG),
  palmRZ: k([[0, 4], [0.46, 6], [1.04, -38], [1.26, -8], [1.41, 20], [1.65, 10], [2.15, 0], [2.65, -2]], DEG),

  // Fingers & Thumb: cupped cleanly during carry/wind-up, fan smoothly open at t = 1.32..1.44s!
  handOpen: k([[0, 0.10], [0.46, 0.08], [1.04, 0.0], [1.25, 0.18], [1.36, 0.88], [1.48, 1.0], [1.95, 0.65], [2.65, 0.50]]),

  // Left arm natural counterbalance (opens gently out to his left side so it never crosses his right arm!).
  shoulderLZ: k([[0, 0], [0.46, -2], [1.00, -5], [1.38, 4], [1.75, 1], [2.65, 0]], DEG),
  upperArmLX: k([[0, -4], [0.46, -8], [1.00, -16], [1.38, -10], [1.75, -7], [2.65, -5]], DEG),
  upperArmLZ: k([[0, -6], [0.46, -12], [1.00, -16], [1.38, 12], [1.75, -8], [2.65, -8]], DEG),
  lowerArmLZ: k([[0, -14], [0.46, -22], [1.00, -26], [1.38, -20], [1.75, -22], [2.65, -18]], DEG),
  palmLZ: k([[0, 0], [0.46, -5], [1.00, -8], [1.38, 4], [2.65, -4]], DEG),
} as const;

/** Evaluate the procedural whole-body throw pose at throw-local time t ∈ [0, THROW_SEQUENCE_DURATION]. */
export function evaluateThrowPose(tRaw: number, out: ThrowPoseFrame = createThrowPoseFrame()): ThrowPoseFrame {
  const t = Math.max(0, Math.min(THROW_SEQUENCE_DURATION, tRaw));
  // Subtle organic breathing modulation so the character never looks frozen.
  const breath = Math.sin(t * Math.PI * 0.56);
  const breathFade = THREE.MathUtils.smoothstep(t, 1.45, 2.2);

  const handOpen = sampleTrack(TRACKS.handOpen, t);
  // Fingers curl at -42° when cupped (handOpen = 0) and spread to +10° when releasing (handOpen = 1).
  const fingerCurl = THREE.MathUtils.lerp(-42 * DEG, 10 * DEG, handOpen);
  const middleCurl = THREE.MathUtils.lerp(-10 * DEG, 4 * DEG, handOpen);
  const thumb1Spread = THREE.MathUtils.lerp(-20 * DEG, 14 * DEG, handOpen);
  const thumb2Spread = THREE.MathUtils.lerp(-20 * DEG, 8 * DEG, handOpen);

  out.handOpen = handOpen;
  const b = out.bones;
  setDelta(b.Body, sampleTrack(TRACKS.bodyRx, t), sampleTrack(TRACKS.bodyRy, t), 0);
  b.Body.tx = sampleTrack(TRACKS.bodyTx, t);
  b.Body.ty = sampleTrack(TRACKS.bodyTy, t) + breath * 0.00008 * breathFade;
  b.Body.tz = sampleTrack(TRACKS.bodyTz, t);
  setDelta(b.UpperLegL, sampleTrack(TRACKS.upperLegLRx, t), 0, 0);
  setDelta(b.LowerLegL, sampleTrack(TRACKS.lowerLegLRx, t), 0, 0);
  setDelta(b.UpperLegR, sampleTrack(TRACKS.upperLegRRx, t), 0, 0);
  setDelta(b.LowerLegR, sampleTrack(TRACKS.lowerLegRRx, t), 0, 0);
  setDelta(b.Hips, sampleTrack(TRACKS.hipsRx, t), sampleTrack(TRACKS.hipsRy, t), 0);
  setDelta(b.Abdomen, sampleTrack(TRACKS.abdomenRx, t), sampleTrack(TRACKS.abdomenRy, t), 0);
  setDelta(b.Torso, sampleTrack(TRACKS.torsoRx, t) - breath * 1.1 * DEG * breathFade, sampleTrack(TRACKS.torsoRy, t), sampleTrack(TRACKS.torsoRz, t));
  setDelta(b.Neck, sampleTrack(TRACKS.neckRx, t) + breath * 0.5 * DEG * breathFade, sampleTrack(TRACKS.neckRy, t), 0);
  setDelta(b.Head, sampleTrack(TRACKS.headRx, t) + breath * 0.6 * DEG * breathFade, sampleTrack(TRACKS.headRy, t), sampleTrack(TRACKS.headRz, t));
  setDelta(b.ShoulderR, 0, sampleTrack(TRACKS.shoulderRY, t), sampleTrack(TRACKS.shoulderRZ, t) + breath * 0.8 * DEG * breathFade);
  setDelta(b.UpperArmR, sampleTrack(TRACKS.upperArmRX, t), sampleTrack(TRACKS.upperArmRY, t), sampleTrack(TRACKS.upperArmRZ, t));
  setDelta(b.LowerArmR, sampleTrack(TRACKS.lowerArmRX, t), sampleTrack(TRACKS.lowerArmRY, t), sampleTrack(TRACKS.lowerArmRZ, t));
  setDelta(b.PalmR, sampleTrack(TRACKS.palmRX, t), sampleTrack(TRACKS.palmRY, t), sampleTrack(TRACKS.palmRZ, t));
  setDelta(b.MiddleHandR, middleCurl, 0, 0);
  setDelta(b.FingersR, fingerCurl, 0, 0);
  setDelta(b.Thumb1R, -6 * DEG * (1 - handOpen), 10 * DEG * (1 - handOpen), thumb1Spread);
  setDelta(b.Thumb2R, thumb2Spread, 0, 0);
  setDelta(b.ShoulderL, 0, 0, sampleTrack(TRACKS.shoulderLZ, t) - breath * 0.7 * DEG * breathFade);
  setDelta(b.UpperArmL, sampleTrack(TRACKS.upperArmLX, t), 0, sampleTrack(TRACKS.upperArmLZ, t));
  setDelta(b.LowerArmL, 0, 0, sampleTrack(TRACKS.lowerArmLZ, t));
  setDelta(b.PalmL, 0, 0, sampleTrack(TRACKS.palmLZ, t));
  return out;
}
