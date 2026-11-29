import { MathUtils, MOUSE, OrthographicCamera, PerspectiveCamera, Spherical, Vector3 } from 'three/webgpu';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { WORLD_SCALE } from '../world/scale';
import { createRoomLayout, type RoomLayout } from './room-layout';
import {pageKeyCameraSpan} from '../ui/map-interaction-shortcuts';
import {followClearance,type FollowPose} from './pawn-camera-follow';

export type CameraMode = 'orthographic' | 'perspective';
const halfHeight = WORLD_SCALE.cameraSpan * 0.53;
const slope = Math.tan(MathUtils.degToRad(45) / 2);
const followMin = 2.3, followMax = 18;
const followPolarMin = .24, followPolarMax = Math.PI / 2 - .34;
type FollowCollision = Parameters<typeof followClearance>;
type FollowView = {
  id:number;
  mapTarget:Vector3;
  mapDamping:boolean;
  orbit:PerspectiveCamera;
  eye:PerspectiveCamera;
  limit:number;
  safeDistance:number;
  previousEye:Vector3;
  previousTarget:Vector3;
  tiles?:FollowCollision[0]['tiles'];
  walls?:FollowCollision[1];
  doorTick?:number;
};
const rayLimit = (delta: number, origin: number, low: number, high: number): number =>
  delta > 0 ? (high - origin) / delta : delta < 0 ? (low - origin) / delta : Infinity;

/** Projection and navigation are presentation state, never part of a World. */
export class CameraRig {
  readonly orthographic = new OrthographicCamera(-20, 20, 20, -20, 0.1, 1000);
  readonly perspective = new PerspectiveCamera(45, 1, 0.1, 2000);
  readonly controls: OrbitControls;
  mode: CameraMode = 'orthographic';
  private diagonal = Math.hypot(32, 32);
  private roomEnabled = false;
  private roomLayout: RoomLayout | null = null;
  private viewportWidth = 1;
  private viewportHeight = 1;
  private readonly offset = new Vector3();
  private readonly angles = new Spherical();
  private follow: FollowView | undefined;
  private zoomToCursor = false;

  constructor(element: HTMLElement | null) {
    this.orthographic.position.set(41, 34, 44);
    this.controls = new OrbitControls(this.orthographic, element);
    Object.assign(this.controls, {
      enableDamping: true, dampingFactor: 0.09, screenSpacePanning: false,
      minPolarAngle: 0.2, maxPolarAngle: Math.PI / 2 - 0.2, minZoom: 0.25, maxZoom: 4.5,
    });
    this.controls.mouseButtons = { LEFT: null as unknown as MOUSE, MIDDLE: MOUSE.PAN, RIGHT: MOUSE.ROTATE };
    this.controls.target.set(15.5, 0, 15.5);
    this.resize(1, 1);
    this.controls.update();
  }

  get camera(): OrthographicCamera | PerspectiveCamera {
    return this.follow?.eye ?? this.mapCamera;
  }

  private get mapCamera() { return this.mode === 'orthographic' ? this.orthographic : this.perspective; }
  get followedPawnId(): number | undefined { return this.follow?.id; }

  setZoomToCursor(enabled:boolean):void {
    this.zoomToCursor = enabled;
    if (!this.follow) this.controls.zoomToCursor = enabled;
  }

  startFollow(id:number,pose:FollowPose):void {
    this.stopFollow();
    const controls = this.controls;
    const mapDamping = controls.enableDamping;
    const mapTarget = controls.target.clone();
    const mapEye = this.mapCamera.position.clone();
    controls.enableDamping = false; controls.update();
    this.mapCamera.position.copy(mapEye);
    const orbit = new PerspectiveCamera(45,this.perspective.aspect,.1,48);
    const eye = orbit.clone();
    controls.object = orbit;
    controls.enablePan = false; controls.zoomToCursor = false;
    controls.minDistance = followMin; controls.maxDistance = followMax;
    controls.minPolarAngle = followPolarMin; controls.maxPolarAngle = followPolarMax;
    controls.target.set(pose.x,pose.y+WORLD_SCALE.humanHeight*.62,pose.z);
    const azimuth = pose.yaw + Math.PI, distance = 5;
    this.offset.set(Math.sin(azimuth)*.9,.43,Math.cos(azimuth)*.9).normalize();
    orbit.position.copy(controls.target).addScaledVector(this.offset,distance);
    controls.update(); controls.enableDamping = true;
    eye.position.copy(orbit.position); eye.quaternion.copy(orbit.quaternion); eye.updateMatrixWorld();
    this.follow = {id,mapTarget,mapDamping,orbit,eye,limit:1,safeDistance:distance,previousEye:new Vector3(),previousTarget:new Vector3()};
  }

  stopFollow():boolean {
    const view = this.follow;
    if (!view) return false;
    const controls = this.controls;
    controls.enableDamping = false; controls.update();
    this.follow = undefined;
    controls.object = this.mapCamera;
    controls.target.copy(view.mapTarget);
    controls.enablePan = true; controls.zoomToCursor = this.zoomToCursor;
    controls.minPolarAngle = .2; controls.maxPolarAngle = Math.PI / 2 - .2;
    this.configureDistanceLimits();
    controls.update(); this.constrainRoom(); controls.enableDamping = view.mapDamping;
    return true;
  }

  rotateFollow(horizontal:number,vertical:number):void {
    const view = this.follow;
    if (!view) return;
    this.angles.setFromVector3(this.offset.copy(view.orbit.position).sub(this.controls.target));
    this.angles.theta -= horizontal;
    this.angles.phi = MathUtils.clamp(this.angles.phi+vertical,followPolarMin,followPolarMax);
    view.orbit.position.copy(this.offset.setFromSpherical(this.angles)).add(this.controls.target);
  }

  updateFollow(pose:FollowPose,dt:number,map:FollowCollision[0],walls:FollowCollision[1],doorClosed:FollowCollision[4],doorTick:number):void {
    const view = this.follow;
    if (!view) return;
    const target = this.controls.target;
    const easing = 1-Math.exp(-16*dt);
    this.offset.set(pose.x,pose.y+WORLD_SCALE.humanHeight*.62,pose.z).sub(target);
    // The actor pose is already interpolated. Limit lag near a wall and
    // snap to large displacements (teleports or a corrected confirmed pose).
    const gap = this.offset.length();
    if (gap>.001&&gap<3) this.offset.multiplyScalar(Math.max(easing,1-.24/gap));
    target.add(this.offset); view.orbit.position.add(this.offset);
    this.controls.update();
    if (view.tiles!==map.tiles||view.walls!==walls||view.doorTick!==doorTick
      ||!view.previousEye.equals(view.orbit.position)||!view.previousTarget.equals(target)) {
      view.limit = followClearance(map,walls,target,view.orbit.position,doorClosed);
      view.tiles=map.tiles; view.walls=walls; view.doorTick=doorTick;
      view.previousEye.copy(view.orbit.position); view.previousTarget.copy(target);
    }
    this.offset.copy(view.orbit.position).sub(target);
    const distance = this.offset.length(), safe = distance*view.limit;
    // A pull-in is immediate. Removing an obstruction eases back out while
    // retaining the player's requested wheel distance in OrbitControls.
    view.safeDistance = safe-view.safeDistance<=.002
      ? safe : view.safeDistance+(safe-view.safeDistance)*easing;
    if (view.safeDistance<.9) {
      // At a wall corner the eye has no room on the requested ray.
      view.eye.position.set(pose.x,pose.y+3.85,pose.z);
      view.eye.lookAt(target);
    } else {
      view.eye.position.copy(target).addScaledVector(this.offset,view.safeDistance/distance);
      view.eye.quaternion.copy(view.orbit.quaternion);
    }
    view.eye.updateMatrixWorld();
    this.constrainRoom();
  }

  /** Height in world units at the orbit target, shared by zoom, pan and toggle. */
  get span(): number {
    if (this.follow) return 2*slope*this.follow.eye.position.distanceTo(this.controls.target);
    return this.mode === 'orthographic' ? 2 * halfHeight / this.orthographic.zoom
      : 2 * slope * this.perspective.position.distanceTo(this.controls.target);
  }

  /** PageUp/PageDown preserve the orbit target, angle and scene constraints. */
  pageZoom(direction:'in'|'out'):void {
    if (this.follow) {
      this.offset.copy(this.follow.orbit.position).sub(this.controls.target);
      const distance = pageKeyCameraSpan(this.offset.length(),direction,followMin,followMax);
      this.follow.orbit.position.copy(this.controls.target).add(this.offset.setLength(distance));
      return;
    }
    const damping=this.controls.enableDamping;this.controls.enableDamping=false;this.controls.update();
    const span=pageKeyCameraSpan(this.span,direction,2*halfHeight/this.controls.maxZoom,2*halfHeight/this.controls.minZoom);
    if(this.mode==='orthographic'){this.orthographic.zoom=2*halfHeight/span;this.orthographic.updateProjectionMatrix();}
    else{this.offset.copy(this.perspective.position).sub(this.controls.target).normalize();this.perspective.position.copy(this.controls.target).addScaledVector(this.offset,span/(2*slope));}
    this.controls.update();this.constrainRoom();this.controls.enableDamping=damping;
  }

  setMode(mode: CameraMode): void {
    this.stopFollow();
    if (mode === this.mode) return;
    // Consume residual orbit damping before transferring the pose. Otherwise
    // the old camera's unconsumed deltas kick the new projection on the next RAF.
    const damping = this.controls.enableDamping;
    this.controls.enableDamping = false; this.controls.update();
    const span = this.span;
    this.offset.copy(this.camera.position).sub(this.controls.target).normalize();
    this.mode = mode;
    this.configureDistanceLimits();
    const distance = mode === 'perspective' ? span / (2 * slope) : this.diagonal + 2 * WORLD_SCALE.treeMaxHeight;
    this.camera.position.copy(this.controls.target).addScaledVector(this.offset, distance);
    this.camera.zoom = mode === 'orthographic' ? 2 * halfHeight / span : 1;
    this.camera.updateProjectionMatrix();
    this.controls.object = this.camera;
    this.controls.update(); this.constrainRoom(); this.controls.enableDamping = damping;
  }

  configureMap(width: number, height: number, landing?:{x:number;z:number}): void {
    this.stopFollow();
    this.controls.enableDamping = false; this.controls.update();
    this.diagonal = Math.hypot(width, height);
    this.roomLayout = createRoomLayout(width, height);
    this.controls.target.set(landing?.x??(width - 1) / 2, 0, landing?.z??(height - 1) / 2);
    this.offset.set(0.85, 2, 0.9).normalize();
    const distance = this.mode === 'orthographic' ? this.diagonal + 2 * WORLD_SCALE.treeMaxHeight : halfHeight / slope;
    this.camera.position.copy(this.controls.target).addScaledVector(this.offset, distance);
    this.camera.zoom = 1;
    this.controls.update(); this.constrainRoom(); this.controls.enableDamping = true;
    this.resize(this.viewportWidth, this.viewportHeight);
  }

  resize(width: number, height: number): void {
    this.viewportWidth = width; this.viewportHeight = height;
    const aspect = Math.max(1, width) / Math.max(1, height);
    Object.assign(this.orthographic, { left: -halfHeight * aspect, right: halfHeight * aspect, top: halfHeight, bottom: -halfHeight });
    this.perspective.aspect = aspect;
    if (this.follow) {
      this.follow.orbit.aspect = this.follow.eye.aspect = aspect;
      this.follow.orbit.updateProjectionMatrix(); this.follow.eye.updateProjectionMatrix();
    }
    const walls = this.roomLayout?.walls;
    const margin = this.roomEnabled && walls ? Math.hypot(walls.eastX - walls.westX, walls.southZ - walls.northZ) : 0;
    this.controls.minZoom = Math.min(0.25, 2 * halfHeight * Math.min(1, aspect) / (this.diagonal + margin + 2 * WORLD_SCALE.treeMaxHeight + 8));
    this.configureDistanceLimits();
    this.orthographic.far = Math.max(300, 2 * this.diagonal + margin + 4 * WORLD_SCALE.treeMaxHeight);
    this.perspective.far = halfHeight / (slope * this.controls.minZoom) + this.diagonal + margin + 2 * WORLD_SCALE.treeMaxHeight;
    this.orthographic.updateProjectionMatrix(); this.perspective.updateProjectionMatrix();
  }

  setRoomEnabled(enabled: boolean): void {
    if (this.roomEnabled === enabled) return;
    this.roomEnabled = enabled;
    this.resize(this.viewportWidth, this.viewportHeight);
    this.constrainRoom();
  }

  /** Keep the eye inside the fixed room shell, along the current viewing ray.
   * OrbitControls consumes this corrected position on its next update, so zoom,
   * pan, inertia and projection changes share the same physical boundary. */
  constrainRoom(): boolean {
    if (!this.roomEnabled || !this.roomLayout) return false;
    const { walls, floorY, unit } = this.roomLayout;
    const eye = this.camera.position, target = this.controls.target;
    const margin = Math.max(this.camera.near * 2, unit * .04);
    this.offset.copy(eye).sub(target);
    const factor = Math.min(1,
      rayLimit(this.offset.x, target.x, walls.westX + margin, walls.eastX - margin),
      rayLimit(this.offset.z, target.z, walls.northZ + margin, walls.southZ - margin),
      rayLimit(this.offset.y, target.y, floorY + margin, walls.ceilingY - margin));
    if (factor >= 1) return false;
    eye.copy(target).addScaledVector(this.offset, Math.max(0, factor));
    this.camera.updateMatrixWorld();
    return true;
  }

  private configureDistanceLimits(): void {
    if(this.follow)return;
    this.controls.minDistance = this.mode === 'perspective' ? halfHeight / (slope * this.controls.maxZoom) : 0;
    this.controls.maxDistance = this.mode === 'perspective' ? halfHeight / (slope * this.controls.minZoom) : Infinity;
  }

  /** Conservative size of the NEAREST possible canopy. Using target distance
   * alone would turn near trees into overview glyphs in a low perspective view. */
  pixelsPerCell(viewportHeight: number): number {
    if (this.follow) return viewportHeight / this.span;
    if (this.mode === 'orthographic') return viewportHeight / this.span;
    this.offset.copy(this.controls.target).sub(this.camera.position).normalize();
    const angle = Math.acos(MathUtils.clamp(-this.offset.y, 0, 1));
    const viewHalfAngle = Math.atan(slope * Math.hypot(1, this.perspective.aspect));
    const depth = Math.max(0.1, this.camera.position.y - WORLD_SCALE.treeMaxHeight)
      * Math.cos(viewHalfAngle) / Math.cos(Math.max(0, angle - viewHalfAngle));
    return viewportHeight / (2 * slope * depth);
  }

  dispose(): void { if (this.controls.domElement) this.controls.dispose(); }
}
