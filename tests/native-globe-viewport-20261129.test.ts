import {describe,expect,it} from 'vitest';
import * as THREE from 'three/webgpu';
import {NativeGlobe} from '../src/ui3d/NativeGlobe';
import {generateCoveredSurfaceMesh,cropSurfaceCells,surfaceVisibilityAxis} from '../src/sim/world-surface-mesh';
import {defaultWorldGenerationSettings,worldClimateSettings} from '../src/sim/world-generation-settings';
import type {WorldPhysicalSurface,WorldSurfaceTile} from '../src/sim/world-surface-geography';

/** A reduced, real-topology surface (level-4 mesh, full coverage). Biomes are
 * fixture facts; only the polygons come from the actual geometry helpers. */
function surface():WorldPhysicalSurface{
  const settings={...defaultWorldGenerationSettings(),coverage:1 as const};
  const cells=cropSurfaceCells(generateCoveredSurfaceMesh(1,4),1,surfaceVisibilityAxis(1));
  const tiles:WorldSurfaceTile[]=cells.map((cell,id)=>({id,center:cell.center,corners:cell.corners,neighbours:cell.neighbours,
    biome:id%3?'temperate-forest':'desert',hilliness:id%5?'flat':'small-hills',elevation:20,meanTemperature:12,rainfall:900,swampiness:.2,rivers:[],riverDistance:0}));
  return {revision:3,radius:100,seedText:'globe viewport fixture',generationSeed:7,settings:worldClimateSettings(settings),tiles};
}

/** The HUD camera at the origin, a globe 7 units ahead, a 3 × 2.6 viewport. */
function scene(){
  const camera=new THREE.PerspectiveCamera(34,16/9,.1,220);camera.updateMatrixWorld(true);
  const root=new THREE.Scene(),globe=new NativeGlobe(()=>{});root.add(camera,globe);
  globe.position.set(0,0,-7);globe.scale.setScalar(1);globe.setSurface(surface());
  const z=-7.35,corners=[new THREE.Vector3(-1.5,1.3,z),new THREE.Vector3(1.5,1.3,z),new THREE.Vector3(1.5,-1.3,z),new THREE.Vector3(-1.5,-1.3,z)];
  root.updateMatrixWorld(true);globe.setViewport(corners,new THREE.Vector3(),236);root.updateMatrixWorld(true);
  const raycaster=new THREE.Raycaster();
  const ray=(x:number,y:number)=>{raycaster.ray.origin.set(0,0,0);raycaster.ray.direction.set(x,y,z).normalize();return raycaster;};
  return {globe,root,ray};
}

describe('native globe viewport',()=>{
  it('uses one resident route stroke in place of the cell highlight and restores it on cancel',()=>{
    const {globe,ray}=scene(),tile=globe.hitTest(ray(0,0))!;
    globe.setSelected(tile);
    const highlight=globe.getObjectByName('Selected geographic cell')!;
    expect(highlight.visible).toBe(true);
    const path=[[tile,tile+1,tile+2]];
    expect(globe.setRoutePreview(path)).toBe(true);
    const stroke=globe.getObjectByName('Caravan route preview') as THREE.Mesh;
    expect(stroke.visible).toBe(true);
    expect(stroke.geometry.drawRange.count).toBe(12);
    expect(highlight.visible).toBe(false);
    expect(globe.setRoutePreview(path)).toBe(false);
    const buffer=stroke.geometry;
    globe.setRoutePreview([[tile+1,tile+2]]);
    expect(stroke.geometry).toBe(buffer);
    expect(stroke.geometry.drawRange.count).toBe(6);
    globe.setRoutePreview(undefined);
    expect(stroke.visible).toBe(false);
    expect(highlight.visible).toBe(true);
    globe.dispose();
  });
  it('clips the ball to its rectangle at every zoom and never lets it grow toward the camera',()=>{
    const {globe,root,ray}=scene();
    expect(globe.probe(ray(0,0))).not.toBeNull();
    // Just outside the rectangle (on screen), even where the zoomed ball is.
    globe.zoom(Math.log(2));root.updateMatrixWorld(true);
    expect(globe.zoomLevel).toBeCloseTo(2,5);
    expect(globe.probe(ray(1.45,0))).not.toBeNull();
    expect(globe.probe(ray(1.56,0))).toBeNull();
    expect(globe.hitTest(ray(0,1.36))).toBeNull();
    // The frame closes the cut edges only while the ball overflows.
    const frame=globe.getObjectByName('Globe viewport frame')!;
    expect(frame.visible).toBe(true);
    // Depth: the zoom frame widens across the screen only.
    const zoomFrame=globe.getObjectByName('Native globe zoom frame')!;
    expect(zoomFrame.scale.x).toBeGreaterThan(1.9);expect(zoomFrame.scale.z).toBeLessThanOrEqual(1);
    globe.zoom(-Math.log(2));root.updateMatrixWorld(true);
    expect(globe.zoomLevel).toBeCloseTo(1,5);expect(frame.visible).toBe(false);
  });

  it('fits the default view inside the rectangle, contour included',()=>{
    const {globe,root}=scene(),zoomFrame=globe.getObjectByName('Native globe zoom frame')!;
    expect(zoomFrame.scale.x).toBe(1);
    // A tighter rectangle (half height 1 at depth 7.35, centre at depth 7):
    // the silhouette touches an edge when the radius reaches the distance to
    // the plane through the eye; the default view stays inside with its ink.
    const z=-7.35,corners=[new THREE.Vector3(-1.5,1,z),new THREE.Vector3(1.5,1,z),new THREE.Vector3(1.5,-1,z),new THREE.Vector3(-1.5,-1,z)];
    globe.setViewport(corners,new THREE.Vector3(),236);root.updateMatrixWorld(true);
    const edge=7/Math.hypot(7.35,1);
    expect(zoomFrame.scale.x).toBeLessThan(edge-2/236);expect(zoomFrame.scale.x).toBeGreaterThan(edge-6/236);
    expect(globe.getObjectByName('Globe viewport frame')!.visible).toBe(false);
  });

  it('keeps the cell under the pointer while zooming, and selects exactly that cell',()=>{
    const {globe,root,ray}=scene();
    const before=globe.probe(ray(.4,.25));expect(before).not.toBeNull();expect(before).toBeGreaterThanOrEqual(0);
    for(let step=0;step<6;step++){globe.zoom(.35,ray(.4,.25));root.updateMatrixWorld(true);}
    expect(globe.zoomLevel).toBeGreaterThan(2);
    expect(globe.probe(ray(.4,.25))).toBe(before);
    const picked=globe.pick(ray(.4,.25));expect(picked).toBe(before);
    expect(globe.getObjectByName('Selected geographic cell')!.visible).toBe(true);
  });

  it('bounds the deepest zoom by the cell size and follows the pointer when dragged',()=>{
    const {globe,root,ray}=scene(),[min,max]=globe.zoomRange;
    expect(min).toBeLessThan(1);expect(max).toBeGreaterThanOrEqual(2.2);expect(max).toBeLessThanOrEqual(64);
    globe.zoom(20);globe.zoom(20);expect(globe.zoomLevel).toBe(max);
    globe.zoom(-20);globe.zoom(-20);globe.zoom(-20);expect(globe.zoomLevel).toBe(min);
    globe.zoom(-Math.log(min));root.updateMatrixWorld(true);
    // A cell seen right of the centre comes to the centre after dragging left
    // by its distance on screen: the surface follows the pointer.
    const right=globe.probe(ray(.3,0));expect(right).not.toBeNull();
    const radius=globe.getObjectByName('Native globe zoom frame')!.scale.x,centre=new THREE.Vector3(0,0,-7);
    const direction=new THREE.Vector3(.3,0,-7.35).normalize(),along=direction.dot(centre);
    const hit=direction.clone().multiplyScalar(along-Math.sqrt(along*along-centre.lengthSq()+radius*radius)).sub(centre);
    const angle=Math.atan2(hit.x,hit.z);expect(angle).toBeGreaterThan(0);
    globe.drag(-angle*236*radius,0);root.updateMatrixWorld(true);
    expect(globe.probe(ray(0,0))).toBe(right);
  });
});
