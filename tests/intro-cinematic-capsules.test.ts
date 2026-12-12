import fs from 'node:fs';
import { describe, expect, it, vi } from 'vitest';
import * as THREE from 'three/webgpu';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import {
  CAPSULE_ENTRY_HEIGHT,
  CAPSULE_IMPACT_1_U,
  CAPSULE_IMPACT_2_U,
  CAPSULE_IMPACT_3_U,
  capsuleHandoffBoundary,
  capsuleImpactTicks,
  capsuleThrowProfile,
  createRoomThrowArc,
  evaluateCapsuleFallState,
  sampleRoomThrowArc,
} from '../src/render/starting-capsule-physics';
import { IntroCharacterRig } from '../src/render/intro/IntroCharacterRig';
import { THROW_POSE_BONES, THROW_RELEASE_OFFSETS, createThrowPoseFrame, evaluateThrowPose } from '../src/render/intro/intro-throw-clip';
import { DecorOcclusion } from '../src/render/decor-occlusion';
import {
  INTRO_CAPSULE_RELEASE_TIMES,
  INTRO_FADE_IN_END_S,
  INTRO_HANDOFF_S,
  INTRO_LOW_FLIGHT_ALTITUDE,
  INTRO_ROOM_ACT_END_S,
  INTRO_TOTAL_DURATION_S,
  INTRO_WALK_START_S,
  INTRO_CLOSE_UP_S,
  IntroChoreography,
} from '../src/render/intro/intro-camera-choreography';
import {
  IntroArrivalImpactEffect,
  IntroCinematicDirector,
} from '../src/render/intro/IntroCinematicDirector';
import { WORLD_SCALE } from '../src/world/scale';

async function loadTestManGltf() {
  const data = fs.readFileSync('public/assets/intro/man.glb');
  const ab = data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength);
  return new Promise<{ scene: THREE.Group; animations: THREE.AnimationClip[] }>((resolve, reject) =>
    new GLTFLoader().parse(ab, '', resolve as unknown as (g: unknown) => void, reject),
  );
}

describe('LEGO-like starting capsule ballistic & multi-bounce physics', () => {
  it('accelerates under gravity, bounces three diminishing times without ground penetration, and settles dead-on cell', () => {
    const cellX = 124, cellZ = 126;
    const entry = evaluateCapsuleFallState(cellX, cellZ, 0);
    expect(entry.y).toBeGreaterThanOrEqual(CAPSULE_ENTRY_HEIGHT);

    // Sample densely across [0, 1] and verify zero ground penetration and diminishing bounce peaks.
    let peak1 = 0, peak2 = 0, peak3 = 0;
    for (let i = 0; i <= 400; i++) {
      const u = i / 400;
      const s = evaluateCapsuleFallState(cellX, cellZ, u);
      expect(s.y).toBeGreaterThanOrEqual(-1e-6);
      if (u > CAPSULE_IMPACT_1_U && u < CAPSULE_IMPACT_2_U) peak1 = Math.max(peak1, s.y);
      if (u > CAPSULE_IMPACT_2_U && u < CAPSULE_IMPACT_3_U) peak2 = Math.max(peak2, s.y);
      if (u > CAPSULE_IMPACT_3_U && u < 0.955) peak3 = Math.max(peak3, s.y);
    }
    expect(peak1).toBeGreaterThan(2.5);
    expect(peak2).toBeGreaterThan(0.6);
    expect(peak3).toBeGreaterThan(0.1);
    expect(peak1).toBeGreaterThan(peak2 * 2);
    expect(peak2).toBeGreaterThan(peak3 * 2);

    const settled = evaluateCapsuleFallState(cellX, cellZ, 1);
    expect(settled.x).toBeCloseTo(cellX, 6);
    expect(settled.z).toBeCloseTo(cellZ, 6);
    expect(settled.y).toBeCloseTo(0, 6);
    expect(settled.rotX).toBeCloseTo(0, 6);
    expect(settled.rotZ).toBeCloseTo(0, 6);
  });

  it('connects room throw arc to StartingArrivalLayer handoff with C¹ position, velocity, and rotation continuity', () => {
    const boundary = capsuleHandoffBoundary(124, 125, 16, 0.1, 0.995);
    const arc = createRoomThrowArc({
      releaseTime: 5.7,
      handoffTime: 7.05,
      releasePos: new THREE.Vector3(140, 88, 250),
      handVelocity: new THREE.Vector3(-12, 48, -95),
      minApexY: 96,
      boundary,
      releaseScale: 1.8,
    });

    const pEnd = new THREE.Vector3(), pPrev = new THREE.Vector3();
    const eEnd = new THREE.Euler(), ePrev = new THREE.Euler();
    const eps = 1e-4;
    const endSample = sampleRoomThrowArc(arc, 7.05, pEnd, eEnd);
    sampleRoomThrowArc(arc, 7.05 - eps, pPrev, ePrev);
    const velEnd = pEnd.clone().sub(pPrev).divideScalar(eps);

    expect(endSample.scale).toBeCloseTo(1, 5);
    expect(pEnd.distanceTo(boundary.entryPos)).toBeLessThan(1e-4);
    expect(velEnd.distanceTo(boundary.entryVelocity)).toBeLessThan(0.05);
    expect(eEnd.x).toBeCloseTo(boundary.entryEuler.x, 4);
    expect(eEnd.y).toBeCloseTo(boundary.entryEuler.y, 4);
    expect(eEnd.z).toBeCloseTo(boundary.entryEuler.z, 4);

    // Mid-flight apex must clear the diorama rim height.
    const pMid = new THREE.Vector3();
    sampleRoomThrowArc(arc, (5.7 + 7.05) * 0.5, pMid, eEnd);
    expect(pMid.y).toBeGreaterThanOrEqual(95.9);
  });
});

describe('IntroCharacterRig walk foot-locking and throw biomechanics on Man.glb', () => {
  it('drives Man_Walk with sub-millimeter planted foot stability and lifts cupped palm cleanly above cardboard rim', async () => {
    const gltf = await loadTestManGltf();
    const unit = 85.84;
    const rig = new IntroCharacterRig(gltf.scene, gltf.animations, unit);
    try {
      rig.calibrateWalkEndDistance(unit * 4.2);
      const footL = gltf.scene.getObjectByName('FootL')!;
      const palmR = gltf.scene.getObjectByName('MiddleHandR')!;
      const fPos = new THREE.Vector3();

      // Verify near-zero foot sliding while planted during walk stance.
      let maxStanceSlip = 0;
      let prevZ: number | null = null;
      for (let i = 0; i <= 60; i++) {
        const d = unit * (0.5 + i * 0.04);
        rig.setRootTransform(0, 0, -d, Math.PI);
        rig.applyWalkPose({ traveledWorldDist: d, speedRatio: 1, turnBankRad: 0, lookPitchRad: 0.1, lookYawRad: 0 });
        footL.getWorldPosition(fPos);
        if (fPos.y / unit < 0.045) {
          if (prevZ !== null) maxStanceSlip = Math.max(maxStanceSlip, Math.abs(fPos.z - prevZ) / unit);
          prevZ = fPos.z;
        } else {
          prevZ = null;
        }
      }
      expect(maxStanceSlip).toBeLessThan(0.005);

      // A repeated walk distance (held frame, frozen clock, start or halt of the walk) must give
      // the same pose: the gaze and bank deltas must not stack while the mixer skips unchanged bones.
      const head = new THREE.Vector3(), headAgain = new THREE.Vector3();
      const held = { traveledWorldDist: unit * 2, speedRatio: 0, turnBankRad: 0.05, lookPitchRad: 0.16, lookYawRad: 0.2 };
      rig.setRootTransform(0, 0, 0, 0);
      rig.applyWalkPose(held);
      rig.getHeadWorldPosition(head);
      for (let i = 0; i < 90; i++) rig.applyWalkPose(held);
      rig.getHeadWorldPosition(headAgain);
      expect(headAgain.distanceTo(head) / unit).toBeLessThan(1e-4);
      expect(head.y / unit).toBeGreaterThan(2.4);

      // Verify throw release height clears 1.99u cardboard rim with palm facing upward!
      rig.setRootTransform(0, 0, 0, Math.PI);
      const palmPos = new THREE.Vector3(), palmQ = new THREE.Quaternion(), palmUp = new THREE.Vector3();
      for (const releaseT of THROW_RELEASE_OFFSETS) {
        rig.applyThrowPose(releaseT, 1);
        rig.getRightPalmWorldPosition(palmPos);
        palmR.getWorldQuaternion(palmQ);
        palmUp.set(0, 0, -1).applyQuaternion(palmQ);
        expect(palmPos.y / unit).toBeGreaterThan(2.15);
        expect(palmUp.y).toBeGreaterThan(0.85);
      }
    } finally {
      rig.dispose();
      rig.dispose(); // Idempotent disposal.
    }
    expect(rig.group.children).toHaveLength(0);
  });
});

describe('IntroChoreography & IntroCinematicDirector zero-residual early-exit', () => {
  it('opens with a flight just over the treetops, keeps the room shots inside the walls without jumps, and preserves exact ortho span', () => {
    const globe = { x: 124.5 - 85.84 * 0.9, y: -12.25 + 85.84 * 1.5, z: 124.5 - 85.84 * 0.4 };
    const choreo = new IntroChoreography(250, 250, { x: 124, z: 125 }, 'orthographic', globe);
    const { walls, floorY, unit } = choreo.layout;
    const dummy = new THREE.Vector3(124, 20, 125);
    const cam0 = choreo.sampleCamera(0, dummy, dummy, dummy);

    // A long film: well beyond the original nine seconds, opening from black on a flight
    // skimming the map (Saf, 12 December): over the treetops (trees are at most 7 high),
    // steady at one height without roll, then a climbing turn out of the box that becomes the orbit.
    expect(INTRO_TOTAL_DURATION_S).toBeGreaterThan(25);
    expect(INTRO_TOTAL_DURATION_S).toBeLessThan(40);
    expect(cam0.fade).toBeCloseTo(1, 3);
    expect(cam0.night).toBeCloseTo(1, 6);
    const mapCorner = (v: THREE.Vector3) => v.x > 0 && v.x < 249 && v.z > 0 && v.z < 249;
    expect(mapCorner(cam0.position)).toBe(true);
    let lowest = Infinity, highest = 0;
    for (let t = 0; t < 4.6; t += 1 / 30) {
      const c = choreo.sampleCamera(t, dummy, dummy, dummy);
      expect(mapCorner(c.position)).toBe(true);
      lowest = Math.min(lowest, c.position.y);
      highest = Math.max(highest, c.position.y); expect(c.up.y).toBe(1);
      expect(c.position.y).toBeLessThan(INTRO_LOW_FLIGHT_ALTITUDE * 1.4);
    }
    expect(lowest).toBeGreaterThan(WORLD_SCALE.treeMaxHeight + 2);
    expect(highest - lowest).toBeLessThan(2);
    // By the orbit the camera is level again, outside the box and looking at the table.
    const orbiting = choreo.sampleCamera(11, dummy, dummy, dummy);
    expect(orbiting.up.y).toBeCloseTo(1, 6);
    expect(mapCorner(orbiting.position)).toBe(false);
    expect(orbiting.position.y).toBeGreaterThan(choreo.dioramaRimY);
    expect(choreo.sampleCamera(INTRO_FADE_IN_END_S + 0.1, dummy, dummy, dummy).fade).toBe(0);
    // One take (Saf, 12 December): no dip to black, the orbit glides into the dolly beside him.
    // He is already walking when the camera reaches him: no standing pause.
    expect(INTRO_WALK_START_S).toBeLessThan(INTRO_ROOM_ACT_END_S - 0.5);
    for (let t = INTRO_FADE_IN_END_S + 0.1; t < INTRO_CAPSULE_RELEASE_TIMES[0]; t += 0.25)
      expect(choreo.sampleCamera(t, dummy, dummy, dummy).fade).toBe(0);
    expect(choreo.sampleWalk(INTRO_WALK_START_S).z).toBeGreaterThan(choreo.standPos.z + unit * 2);
    // Character stops cleanly outside the walnut table edge.
    expect(choreo.standPos.z).toBeGreaterThan(choreo.layout.table.maxZ + choreo.layout.unit * 0.45);

    // Camera stays strictly inside the room shell through every bedroom shot, and the
    // continuous room take never jumps (speed bounded between consecutive 1/30 s samples).
    const head = new THREE.Vector3(), palm = new THREE.Vector3();
    const previous = new THREE.Vector3();
    let maxStep = 0;
    for (let t = 0; t <= INTRO_CAPSULE_RELEASE_TIMES[0]; t += 1 / 30) {
      const walk = choreo.sampleWalk(Math.max(t, INTRO_WALK_START_S));
      head.set(walk.x, floorY + unit * 2.85, walk.z);
      palm.set(walk.x, floorY + unit * 1.9, walk.z - unit * 0.4);
      const c = choreo.sampleCamera(t, head, palm, palm);
      expect(c.position.x).toBeGreaterThan(walls.westX);
      expect(c.position.x).toBeLessThan(walls.eastX);
      expect(c.position.z).toBeGreaterThan(walls.northZ);
      expect(c.position.z).toBeLessThan(walls.southZ);
      expect(c.position.y).toBeGreaterThan(floorY);
      expect(c.position.y).toBeLessThan(walls.ceilingY);
      if (t > 0 && t < INTRO_CLOSE_UP_S) maxStep = Math.max(maxStep, c.position.distanceTo(previous));
      previous.copy(c.position);
    }
    // One take from the flight to the close-up: never faster than ~2.8 room units per second (no cut, no snap).
    expect(maxStep * 30).toBeLessThan(unit * 2.8);

    // During orthographic focal morph, visible world height at landing remains exact constant span!
    const expectedSpan = 2 * WORLD_SCALE.cameraSpan * 0.53;
    const camEnd = choreo.sampleCamera(INTRO_TOTAL_DURATION_S - 0.05, dummy, dummy, dummy);
    const dist = camEnd.position.distanceTo(choreo.landing);
    const actualSpan = 2 * dist * Math.tan(THREE.MathUtils.degToRad(camEnd.fovDeg * 0.5));
    expect(actualSpan).toBeCloseTo(expectedSpan, 2);
    expect(camEnd.fovDeg).toBeLessThan(4.0);
    expect(camEnd.near).toBeGreaterThan(0);
    expect(camEnd.letterbox).toBeCloseTo(0, 4);
    expect(camEnd.hudOpacity).toBeCloseTo(1, 4);
  });

  it('hands off once, retires character early, disposes completely on finish, and retires impact dust', async () => {
    const gltf = await loadTestManGltf();
    const choreo = new IntroChoreography(250, 250, { x: 124, z: 125 }, 'orthographic');
    const rig = new IntroCharacterRig(gltf.scene, gltf.animations, choreo.layout.unit);
    const onHudOpacity = vi.fn();
    const onPreUnpause = vi.fn();
    const onHandoff = vi.fn();
    const onComplete = vi.fn();

    const pods = [
      { cell: { x: 122, z: 124 }, fallDurationTicks: 14 },
      { cell: { x: 124, z: 125 }, fallDurationTicks: 16 },
      { cell: { x: 126, z: 126 }, fallDurationTicks: 18 },
    ];
    const scene = new THREE.Scene();
    const director = new IntroCinematicDirector(
      {
        mapWidth: 250,
        mapHeight: 250,
        landing: { x: 124, z: 125 },
        pods,
        gameplayMode: 'orthographic',
        aspect: 16 / 9,
        overlayHost: null,
        isSoundEnabled: () => false,
        getSoundVolume: () => 0,
        onHudOpacity,
        onPreUnpause,
        onHandoffToSimulation: onHandoff,
        onComplete,
      },
      choreo,
      rig,
    );
    scene.add(director.group);

    // He only enters in the second act.
    expect(rig.group.visible).toBe(false);
    let active = true;
    let steps = 0;
    while (active && steps < 1200) {
      active = director.update(0.04);
      steps++;
      if (steps === Math.round((INTRO_WALK_START_S + 0.2) / 0.04)) expect(rig.group.visible).toBe(true);
      if (steps === Math.round((INTRO_HANDOFF_S - 0.4) / 0.04)) expect(director.night).toBeCloseTo(1, 6);
    }
    expect(active).toBe(false);
    expect(director.night).toBe(0);
    expect(onPreUnpause).toHaveBeenCalledOnce();
    expect(onHandoff).toHaveBeenCalledOnce();
    expect(onComplete).toHaveBeenCalledExactlyOnceWith(false);
    expect(onHudOpacity).toHaveBeenLastCalledWith(1);
    // Zero residual scene objects after early-exit disposal!
    expect(director.group.parent).toBeNull();
    expect(director.group.children).toHaveLength(0);
    expect(scene.children).toHaveLength(0);

    // Verify early skip() also fires handoff once, restores HUD opacity to 1, and leaves zero scene residue.
    const gltf2 = await loadTestManGltf();
    const rig2 = new IntroCharacterRig(gltf2.scene, gltf2.animations, choreo.layout.unit);
    const onSkipHud = vi.fn();
    const onSkipHandoff = vi.fn();
    const onSkipComplete = vi.fn();
    const director2 = new IntroCinematicDirector(
      {
        mapWidth: 250,
        mapHeight: 250,
        landing: { x: 124, z: 125 },
        pods,
        gameplayMode: 'orthographic',
        aspect: 16 / 9,
        overlayHost: null,
        isSoundEnabled: () => false,
        getSoundVolume: () => 0,
        onHudOpacity: onSkipHud,
        onHandoffToSimulation: onSkipHandoff,
        onComplete: onSkipComplete,
      },
      choreo,
      rig2,
    );
    scene.add(director2.group);
    director2.update(0.5);
    director2.skip();
    expect(onSkipHandoff).toHaveBeenCalledOnce();
    expect(onSkipComplete).toHaveBeenCalledExactlyOnceWith(true);
    expect(onSkipHud).toHaveBeenLastCalledWith(1);
    expect(director2.update(0.04)).toBe(false);
    expect(scene.children).toHaveLength(0);

    // Impact dust effect fires all 9 scheduled bounces and self-retires cleanly.
    const impact = new IntroArrivalImpactEffect(pods, choreo.throwDirX, choreo.throwDirZ, () => false, () => 0);
    const profile0 = capsuleThrowProfile(122, 124, choreo.throwDirX, choreo.throwDirZ);
    const [t1] = capsuleImpactTicks(14);
    expect(profile0.bounce1H).toBeGreaterThan(2.5);
    expect(impact.update(t1 - 0.1, 0.016)).toBe(true);
    expect(impact.dust.activeCount).toBe(0);
    expect(impact.update(t1 + 0.05, 0.016)).toBe(true);
    expect(impact.dust.activeCount).toBeGreaterThan(0);

    // Advance past final pod impact + dust lifetime: effect signals retirement (returns false).
    let alive = true;
    for (let tick = t1 + 0.2; tick <= 40 && alive; tick += 0.25) {
      alive = impact.update(tick, 0.05);
    }
    expect(alive).toBe(false);
    expect(impact.dust.activeCount).toBe(0);
    impact.dispose();
  });
});

describe('intro allocation-free throw frames and near-camera dissolve', () => {
  it('fills one reused throw frame with the same values as a fresh evaluation', () => {
    const reused = createThrowPoseFrame();
    for (const t of [0, 0.4, 0.95, 1.3, 1.8, 2.4]) {
      const fresh = evaluateThrowPose(t);
      expect(evaluateThrowPose(t, reused)).toBe(reused);
      expect(reused.handOpen).toBe(fresh.handOpen);
      for (const name of THROW_POSE_BONES) expect(reused.bones[name]).toEqual(fresh.bones[name]);
    }
    expect(Object.keys(reused.bones).sort()).toEqual([...THROW_POSE_BONES].sort());
  });

  it('keeps the dissolve off unless the intro sets a positive radius', () => {
    const decor = new DecorOcclusion();
    expect(decor.setNearDissolve(0)).toBe(false);
    expect(decor.setNearDissolve(68.7)).toBe(true);
    expect(decor.setNearDissolve(68.7)).toBe(false);
    expect(decor.setNearDissolve(Number.NaN)).toBe(true);
    expect(decor.setNearDissolve(-3)).toBe(false);
  });
});
