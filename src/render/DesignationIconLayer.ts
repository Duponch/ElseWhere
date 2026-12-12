import {paintCell438} from '../sim/surface-paint-state-438';
import {knownPosition256} from '../ui/exploration-readers-256';
import {roofCells as actualRoofCells,roofKindAt} from '../sim/roof-rules';
import type {SceneTextureLoader} from './scene-render-ports';
import * as THREE from 'three/webgpu';
import { attribute, cameraPosition, cameraViewMatrix, texture, uniform, uv, vec2, vec4 } from 'three/tsl';
import type { AreaAction, Resource, World } from '../sim/types';
import type { ConfirmedIntentFields } from './confirmed-intent-fields';
import { footprintCells } from '../sim/definitions';
import { ARCHITECT_ICON_ATLASES, ARCHITECT_ICON_MAPPING } from '../ui/architect-icons';
import { floraSize, floraTreeHeight } from './flora-presentation';
import { noise } from './StaticGeometry';
import { perspectiveDetailRange, screenSpriteScale } from './map-overlay-detail';
import { WORLD_SCALE } from '../world/scale';
import {UI_ATLAS_URL,pictogramSvg} from '../ui/pictograms';
import type {PileBundle} from './pile-parts';
import {GROUND_OVERLAY_RENDER_ORDER} from './ground-overlay-surfaces';

export const DESIGNATION_MIN_CELL_PIXELS = 32;
export const DESIGNATION_ICON_PIXELS = 30;
const CHOP_ICON_HEIGHT_FRACTION = .72;
export const DESIGNATION_ICON_KINDS = ['mine', 'chop', 'harvest', 'cut', 'extract-tree', 'replant-tree'] as const;
export type DesignationIconKind = typeof DESIGNATION_ICON_KINDS[number];
const ICON_INDEX: Readonly<Record<DesignationIconKind, number>> = { mine: 0, chop: 1, harvest: 2, cut: 3, 'extract-tree':80, 'replant-tree':81 };
const ARCHITECT_MARKER_KINDS = ['haul-chunks','deconstruct','uninstall','remove-floor','build-roof','remove-roof'] as const;
const EXTRA_ICON_KINDS = ['smooth-floor','smooth-wall',...ARCHITECT_MARKER_KINDS,'paint-building','paint-floor','remove-building-paint','remove-floor-paint','open-container','eject-fuel','fill-in'] as const;
type MarkerKind = DesignationIconKind | typeof EXTRA_ICON_KINDS[number] | 'construction-forbidden';
type MarkerTarget = { kind: MarkerKind; x: number; z: number };
/** Core draws Area_BuildRoof/Area_NoRoof only from the SelectedUpdate of the
 * three roof designators (Area.MarkForDraw); there is no permanent mark and a
 * roof job carries no designation. Roof pictograms follow that same switch. */
const isRoofMarker = (kind: MarkerKind): boolean => kind === 'build-roof' || kind === 'remove-roof';
// Includes removal/roof pictograms without changing the historical predicate
// that selects plant/mining/tree geometry.
export const hasDesignationPictogram = (kind: string): kind is MarkerKind => isIconDesignationKind(kind)
  || (EXTRA_ICON_KINDS as readonly string[]).includes(kind);
function iconIndex(kind: MarkerKind): number {
  if(kind==='fill-in')return 90;if(kind==='open-container')return 88;if(kind==='eject-fuel')return 89;
  if(kind==='paint-building')return 84;if(kind==='paint-floor')return 85;if(kind==='remove-building-paint')return 86;if(kind==='remove-floor-paint')return 87;
  if(kind==='construction-forbidden')return 83; // CompForbiddable uses the ordinary forbidden cross.
  // Core draws SmoothFloor and SmoothWall with the same SmoothSurface mark.
  if(kind==='smooth-floor'||kind==='smooth-wall')return 82;
  if (isIconDesignationKind(kind)) return ICON_INDEX[kind];
  const cell = ARCHITECT_ICON_MAPPING[kind]!;
  return 20 + cell.atlas * 30 + cell.row * 6 + cell.column;
}

export const isIconDesignationKind = (kind: unknown): kind is DesignationIconKind =>
  typeof kind === 'string' && (DESIGNATION_ICON_KINDS as readonly string[]).includes(kind);

/** Four resident vector slots; historical v304 assets are neither edited nor copied. */
export const TREE_DESIGNATION_ATLAS_URL='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="1056" height="96" viewBox="0 0 704 64">'+
  ['extract-tree','replant-tree','smooth-floor','forbid','paint-building','paint-floor','remove-building-paint','remove-floor-paint','open-container','eject-fuel','fill-in'].map((kind,index)=>(kind==='forbid'?pictogramSvg('cancel').replaceAll('#ff6b5e','#c85a42').replaceAll('#262238','#261e18'):pictogramSvg(kind)).replace('<svg ',`<svg x="${index*64}" y="0" `).replace('width="96" height="96"','width="64" height="64"')).join('')+'</svg>');

function treeFallbackAtlas():THREE.DataTexture {
  const width=176,height=16,data=new Uint8Array(width*height*4);
  const pixel=(slot:number,x:number,y:number)=>{if(x<1||x>14||y<1||y>14)return;const at=(y*width+slot*16+x)*4;data[at]=slot===3?200:255;data[at+3]=255;data[at+1]=slot===3?90:255;data[at+2]=slot===3?66:255;};
  // Upright shovel and rooted sprout remain distinct even if SVG decoding fails.
  for(let y=3;y<=10;y++)for(let x=7;x<=8;x++)pixel(0,x,y);
  for(let y=2;y<=4;y++)for(let x=5;x<=10;x++)if(y===2||y===4||x===5||x===10)pixel(0,x,y);
  for(let y=10;y<=13;y++)for(let x=5+(y===13?1:0);x<=10-(y===13?1:0);x++)pixel(0,x,y);
  for(let y=4;y<=12;y++)pixel(1,8,y);
  for(let i=0;i<4;i++){pixel(1,8-i,7-i);pixel(1,8+i,6-i);pixel(1,5+i,12);}
  for(let x=3;x<=12;x++)pixel(2,x,12);for(let i=0;i<6;i++){pixel(2,5+i,9-i);pixel(2,6+i,9-i);}
  // Same terracotta cross if SVG decoding fails; never a white traffic-sign disc.
  for(let y=3;y<=13;y++)for(let x=3;x<=13;x++)if(Math.abs(x-y)<=1||Math.abs(x+y-16)<=1)pixel(3,x,y);
  for(let slot=4;slot<11;slot++)for(let y=3;y<13;y++){pixel(slot,5,y);pixel(slot,6,y);if(slot>=6)pixel(slot,14-y,y);}
  const map=new THREE.DataTexture(data,width,height,THREE.RGBAFormat,THREE.UnsignedByteType);
  map.minFilter=map.magFilter=THREE.LinearFilter;map.generateMipmaps=false;map.needsUpdate=true;return map;
}

export interface DesignationIconInstance { x: number; y: number; z: number; icon: number }
export interface ForbiddenPileIconInstance extends DesignationIconInstance { cellX:number; cellZ:number }
/** Reuse the renderer's already grouped, supported pile projection. No World
 * traversal, item model, target or simulation permission is created here. */
export function forbiddenPileIconInstances(bundles:readonly PileBundle[]):ForbiddenPileIconInstance[] {
  const icons:ForbiddenPileIconInstance[]=[];
  for(const b of bundles)if(b.forbidden&&!b.supplied){
    const surface=b.surface,height=(b.markerOnly||b.kind==='corpse')?.42:.22;
    icons.push({x:b.x+(surface?.x??0),y:(surface?.y??0)+height*(surface?.scaleHeight?surface.scale:1),z:b.z+(surface?.z??0),icon:83,cellX:b.x,cellZ:b.z});
  }
  return icons;
}
/** The tree standing on a cell, as `world.resources` lists it (the last one wins). */
export type DesignationTreeLookup=(cell:number)=>Resource|undefined;
const isTreeTarget=(kind:MarkerKind):boolean=>kind==='chop'||kind==='extract-tree';
const treeRowsByCell=(world:World):Map<number,Resource>=>new Map(world.resources.filter(r=>r.kind==='tree').map(r=>[r.z*world.width+r.x,r]));
/** Only a felling or extraction mark reads its tree. Without `treeAt` the
 * trees of the World are listed once for the call, as before. */
function instancesForTargets(world: World, targets: readonly MarkerTarget[], treeAt?: DesignationTreeLookup): DesignationIconInstance[] {
  const visibleTargets=targets.filter(job=>job.kind==='mine'||knownPosition256(world,job));
  let listed:Map<number,Resource>|undefined;
  return visibleTargets.map(job => {
    const felled=isTreeTarget(job.kind),cell=job.z*world.width+job.x;
    const tree=!felled?undefined:treeAt?treeAt(cell):(listed??=treeRowsByCell(world)).get(cell);
    const treeHeight=tree?.species?floraTreeHeight(tree)*floraSize(world,tree)
      :tree?WORLD_SCALE.treeMinHeight+noise(tree.x,tree.z,77)*(WORLD_SCALE.treeMaxHeight-WORLD_SCALE.treeMinHeight)
      :(WORLD_SCALE.treeMinHeight+WORLD_SCALE.treeMaxHeight)/2;
    const y=felled?treeHeight*CHOP_ICON_HEIGHT_FRACTION:job.kind==='mine'||job.kind==='smooth-wall'?3.2
      :job.kind==='build-roof'||job.kind==='remove-roof'?WORLD_SCALE.wallHeight+.12:1.08;
    return { x: job.x, y, z: job.z, icon: iconIndex(job.kind) };
  });
}

function committedTargets(world: World,intents?:ConfirmedIntentFields): MarkerTarget[] {
  const targets: MarkerTarget[] = [];
  const roofCells = new Set<string>();
  for (const job of intents?.jobs??world.jobs) {
    if(Number(world.schemaVersion)>=379&&(job.forbidden379||job.wallDoor296?.plan?.forbidden379))targets.push({kind:'construction-forbidden',x:job.x,z:job.z});
    if (!hasDesignationPictogram(job.kind)) continue;
    targets.push({ kind: job.kind, x: job.x, z: job.z });
    if (job.kind === 'build-roof' || job.kind === 'remove-roof') roofCells.add(`${job.kind}:${job.z * world.width + job.x}`);
  }
  // Hauling designations belong to ground piles, not to generated Jobs. One
  // cell can hold several designated chunks; its presentation needs one icon.
  const chunks = new Set<number>();
  for (const pile of world.piles) if (pile.kind === 'chunk' && pile.haulRequested === true && pile.owner.type === 'ground') {
    const cell = pile.owner.z * world.width + pile.owner.x;
    if (chunks.has(cell)) continue;
    chunks.add(cell);
    targets.push({ kind: 'haul-chunks', x: pile.owner.x, z: pile.owner.z });
  }
  // Roof intentions exist before the bounded scheduler generates jobs. Retain
  // unfinished intentions, including unsupported cells, without work queries.
  if (world.roofing||intents) {
    const constructed = actualRoofCells(world);
    for (const kind of ['build-roof', 'remove-roof'] as const) {
      for (const cell of (kind==='build-roof'?intents?.roofBuild??world.roofing?.build:intents?.roofRemove??world.roofing?.remove)??[]) {
        const key = `${kind}:${cell}`;
        if (kind==='remove-roof'&&roofKindAt(world,cell)==='natural-thick'||constructed.has(cell) === (kind === 'build-roof') || roofCells.has(key)) continue;
        roofCells.add(key);
        targets.push({ kind, x: cell % world.width, z: Math.floor(cell / world.width) });
      }
    }
  }
  for(const d of (intents?intents.paint438:world.paint438)??[]){const c=paintCell438(world,d);if(c)targets.push({kind:d.target==='building'?(d.color?'paint-building':'remove-building-paint'):(d.color?'paint-floor':'remove-floor-paint'),x:c.x,z:c.z});}
  for(const d of (intents?intents.service439:world.service439)??[]){const s=world.structures.find(s=>s.id===d.targetId);if(s)targets.push({kind:d.kind==='fill-in'?'fill-in':d.kind==='open'?'open-container':'eject-fuel',x:s.x,z:s.z});}
  return targets;
}

/** `roofAreas` is true only while a roof area tool is selected, as in Core. */
export function designationIconInstances(world: World, roofAreas = false): DesignationIconInstance[] {
  return instancesForTargets(world, committedTargets(world).filter(target => roofAreas || !isRoofMarker(target.kind)));
}

/** Cells are the compatible, row-major result of queryArea for this World.
 * This presentation helper does not repeat or replace simulation eligibility.
 * Bounds and duplicates are rejected before converting linear cell indices. */
function previewTargets(world: World, action: AreaAction, cells: readonly number[], committed?: readonly MarkerTarget[]): MarkerTarget[] {
  if(action==='mine-vein')return previewTargets(world,'mine',cells,committed);
  // Schema 367: the surface tool marks a wall or a floor per cell.
  if(action==='smooth-surface')return cells.filter(cell=>Number.isSafeInteger(cell)&&cell>=0&&cell<world.width*world.height)
    .map(cell=>({kind:world.tiles[cell]!.terrain==='rock'?'smooth-wall' as const:'smooth-floor' as const,x:cell%world.width,z:Math.floor(cell/world.width)}));
  if (!hasDesignationPictogram(action)) return [];
  // Roof and ground intentions may coexist. Deduplicate only the same action;
  // legacy plant/mining targets still exclude each other's occupied cells.
  const occupied = new Set((committed ?? committedTargets(world)).filter(target => target.kind === action
    || isIconDesignationKind(action) && isIconDesignationKind(target.kind)).map(target => target.z * world.width + target.x));
  const targets: MarkerTarget[] = [];
  if (action === 'deconstruct') {
    const selected = new Set(cells.filter(cell => Number.isSafeInteger(cell) && cell >= 0 && cell < world.width * world.height));
    // Area deconstruction targets each whole building once, even when only a
    // non-anchor footprint cell intersects the rectangle. Work spots disappear
    // immediately on release and never create a deconstruction Job.
    for (const structure of world.structures) if (structure.kind !== 'sleeping-spot' && structure.kind !== 'double-sleeping-spot' && structure.kind !== 'animal-sleeping-spot' && structure.kind !== 'crafting-spot' && structure.kind !== 'butcher-spot'
      && !occupied.has(structure.z * world.width + structure.x)
      && footprintCells(structure).some(cell => selected.has(cell.z * world.width + cell.x))) {
      targets.push({ kind: action, x: structure.x, z: structure.z });
    }
    return targets;
  }
  const constructed = action === 'build-roof' || action === 'remove-roof' ? actualRoofCells(world) : undefined;
  for (const cell of cells) {
    if (!Number.isSafeInteger(cell) || cell < 0 || cell >= world.width * world.height || occupied.has(cell)) continue;
    if (action==='remove-roof'&&roofKindAt(world,cell)==='natural-thick'||constructed && constructed.has(cell) === (action === 'build-roof')) continue;
    occupied.add(cell);
    targets.push({ kind: action, x: cell % world.width, z: Math.floor(cell / world.width) });
  }
  return targets;
}

export function designationPreviewIconInstances(world: World, action: AreaAction, cells: readonly number[]): DesignationIconInstance[] {
  return instancesForTargets(world, previewTargets(world, action, cells));
}

function fallbackAtlas(atlas?: 0 | 1): THREE.DataTexture {
  const width = atlas === undefined ? 64 : 96, height = 80, data = new Uint8Array(width * height * 4);
  const pixel = (icon: number, x: number, y: number): void => {
    if (x < 1 || y < 1 || x > 14 || y > 14) return;
    const column = atlas === undefined ? icon : icon % 6;
    const row = atlas === undefined ? 4 : 4 - Math.floor(icon / 6);
    const offset = ((row * 16 + y) * width + column * 16 + x) * 4;
    data[offset] = data[offset + 1] = data[offset + 2] = data[offset + 3] = 255;
  };
  const line = (icon: number, x0: number, y0: number, x1: number, y1: number, thickness = 1): void => {
    const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0));
    for (let i = 0; i <= steps; i++) {
      const x = Math.round(x0 + (x1 - x0) * i / steps), y = Math.round(y0 + (y1 - y0) * i / steps);
      for (let dx = -thickness + 1; dx < thickness; dx++) for (let dy = -thickness + 1; dy < thickness; dy++) pixel(icon, x + dx, y + dy);
    }
  };
  if (atlas === undefined) {
    line(0, 4, 2, 10, 13, 2); line(0, 2, 11, 8, 14, 2);
    line(1, 4, 2, 10, 13, 2); line(1, 8, 10, 13, 13, 2);
    line(2, 5, 2, 9, 12, 2); line(2, 8, 12, 13, 9, 2); line(2, 13, 9, 12, 6);
    line(3, 4, 3, 12, 12); line(3, 12, 3, 4, 12); line(3, 3, 2, 5, 4, 2); line(3, 11, 2, 13, 4, 2);
  } else for (const kind of ARCHITECT_MARKER_KINDS) {
    const cell = ARCHITECT_ICON_MAPPING[kind]!;
    if (cell.atlas !== atlas) continue;
    const icon = cell.row * 6 + cell.column;
    if (kind === 'haul-chunks') {
      line(icon, 2, 4, 8, 4); line(icon, 8, 4, 8, 10); line(icon, 8, 10, 2, 10); line(icon, 2, 10, 2, 4);
      line(icon, 9, 7, 14, 7, 2); line(icon, 11, 4, 14, 7); line(icon, 11, 10, 14, 7);
    } else if (kind === 'build-roof' || kind === 'remove-roof') {
      line(icon, 2, 9, 8, 3, 2); line(icon, 8, 3, 14, 9, 2); line(icon, 4, 9, 4, 13); line(icon, 12, 9, 12, 13);
      line(icon, 6, 11, 10, 11); if (kind === 'build-roof') line(icon, 8, 9, 8, 13);
    } else if (kind === 'uninstall') {
      line(icon, 3, 3, 11, 3); line(icon, 11, 3, 11, 11); line(icon, 11, 11, 3, 11); line(icon, 3, 11, 3, 3);
      line(icon, 6, 8, 13, 13, 2); line(icon, 13, 13, 13, 9); line(icon, 13, 13, 9, 13);
    } else {
      line(icon, 3, 3, 13, 13, 2); line(icon, 13, 3, 3, 13, 2);
      if (kind === 'remove-floor') line(icon, 2, 14, 14, 14);
    }
  }
  const map = new THREE.DataTexture(data, width, height, THREE.RGBAFormat, THREE.UnsignedByteType);
  map.minFilter = map.magFilter = THREE.LinearFilter;
  map.generateMipmaps = false;
  map.needsUpdate = true;
  return map;
}

/** One resident instanced sprite draw. Camera-facing orientation, fixed screen
 * size and per-target distance rejection stay in the vertex shader; camera
 * movement never uploads designation buffers. */
export class DesignationIconLayer {
  readonly mesh: THREE.Mesh<THREE.InstancedBufferGeometry, THREE.SpriteNodeMaterial>;
  private readonly fallback = fallbackAtlas();
  private readonly atlasNode = texture(this.fallback);
  private readonly architectFallbacks = [fallbackAtlas(0), fallbackAtlas(1)] as const;
  private readonly architectNodes = [texture(this.architectFallbacks[0]), texture(this.architectFallbacks[1])] as const;
  private readonly treeFallback=treeFallbackAtlas();
  private readonly treeNode=texture(this.treeFallback);
  private readonly screenScale = uniform(1);
  private readonly detailDistance = uniform(0);
  private readonly distanceLimited = uniform(1);
  private readonly perspectiveScale = uniform(0);
  private readonly loaded: THREE.Texture[] = [];
  private capacity = 16;
  private key = '';
  private disposed = false;
  private minCellPixels = DESIGNATION_MIN_CELL_PIXELS;
  private committed: DesignationIconInstance[] = [];
  /** Roof area pictograms, kept apart and published only while shown. */
  private roofCommitted: DesignationIconInstance[] = [];
  private roofAreasShown = false;
  private preview: DesignationIconInstance[] = [];
  private readonly pileChunks=new Map<string,readonly ForbiddenPileIconInstance[]>();
  private pileIcons:readonly ForbiddenPileIconInstance[]=[];
  private visiblePileIcons:readonly DesignationIconInstance[]=[];
  private instanceCount = 0;
  private revision = 0;
  private intentions:ConfirmedIntentFields|undefined;

  constructor(loadTexture:SceneTextureLoader=(url,onLoad,onProgress,onError)=>new THREE.TextureLoader().load(url,onLoad,onProgress,onError)) {
    const geometry = new THREE.InstancedBufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute([-.5, -.5, 0, .5, -.5, 0, -.5, .5, 0, .5, .5, 0], 3));
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 1, 1], 2));
    geometry.setIndex([0, 1, 2, 2, 1, 3]);
    geometry.instanceCount = 0;
    geometry.setAttribute('designationPosition', new THREE.InstancedBufferAttribute(new Float32Array(this.capacity * 3), 3).setUsage(THREE.StaticDrawUsage));
    geometry.setAttribute('designationIcon', new THREE.InstancedBufferAttribute(new Float32Array(this.capacity), 1).setUsage(THREE.StaticDrawUsage));
    const material = new THREE.SpriteNodeMaterial({ transparent: true, depthTest: false, depthWrite: false, alphaTest: .12 });
    // Only intentional Mine survives fog; other targets are filtered before upload.
    material.userData.explorationIntent=true;
    const anchor = attribute('designationPosition', 'vec3');
    material.positionNode = anchor;
    const depth = cameraViewMatrix.mul(vec4(anchor, 1)).z.negate();
    const inRange = this.distanceLimited.lessThan(.5)
      .or(cameraPosition.sub(anchor).length().lessThan(this.detailDistance)).and(depth.greaterThan(0));
    // Use the target's projected depth explicitly. Three's sizeAttenuation
    // camera branch can reuse the ortho prewarm variant after a mode switch.
    material.scaleNode = vec2(this.screenScale)
      .mul(this.perspectiveScale.greaterThan(.5).select(depth, 1))
      .mul(inRange.select(1, 0))
      .mul(attribute('designationIcon','float').equal(83).select(.6,1));
    const atlasUv = vec2(uv().x.add(attribute('designationIcon', 'float')).div(4), uv().y.div(5).add(.8));
    const icon = attribute('designationIcon', 'float');
    const architectUv = (offset: number) => {
      const cell = icon.sub(offset);
      return vec2(uv().x.add(cell.mod(6)).div(6), uv().y.add(cell.div(6).floor().negate().add(4)).div(5));
    };
    const treeUv=vec2(uv().x.add(icon.sub(80)).div(11),uv().y);
    material.colorNode = icon.greaterThanEqual(80).select(this.treeNode.sample(treeUv),icon.lessThan(20).select(this.atlasNode.sample(atlasUv),
      icon.lessThan(50).select(this.architectNodes[0].sample(architectUv(20)), this.architectNodes[1].sample(architectUv(50)))));
    this.mesh = new THREE.Mesh(geometry, material);
    this.mesh.name = 'designation-icon-billboards';
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = GROUND_OVERLAY_RENDER_ORDER.icons;
    const loadAtlas = (url: string, node: typeof this.atlasNode): void => { loadTexture(url, loaded => {
      if (this.disposed) { loaded.dispose(); return; }
      loaded.colorSpace = THREE.SRGBColorSpace;
      loaded.minFilter = loaded.magFilter = THREE.LinearFilter;
      loaded.needsUpdate = true;
      this.loaded.push(loaded);
      node.value = loaded;
      this.mesh.material.needsUpdate = true;
    }, undefined, () => { /* Procedural icons remain usable if an atlas fails. */ }); };
    loadAtlas(UI_ATLAS_URL, this.atlasNode);
    ARCHITECT_ICON_ATLASES.forEach((url, index) => loadAtlas(url, this.architectNodes[index]!));
    loadAtlas(TREE_DESIGNATION_ATLAS_URL,this.treeNode);
  }

  /** Trees under the felling and extraction marks of one immutable World.
   * While that World is applied, `treeAt` (the scene's resource index) answers
   * without listing every resource; the answers then serve the later calls for
   * the same World. A cell never asked before lists the trees once. */
  private trees:{resources:World['resources'];width:number;rows:Map<number,Resource|undefined>;listed?:Map<number,Resource>}|undefined;
  private treeCells:number[]=[];
  adoptTrees(world:World,treeAt:DesignationTreeLookup|undefined):void {
    if(!treeAt||!Object.isFrozen(world.resources)){this.trees=undefined;return;}
    const rows=new Map<number,Resource|undefined>();
    for(const cell of this.treeCells)rows.set(cell,treeAt(cell));
    this.trees={resources:world.resources,width:world.width,rows};
  }
  private treeLookup(world:World,treeAt?:DesignationTreeLookup):DesignationTreeLookup|undefined {
    const memo=this.trees;
    if(!memo||memo.resources!==world.resources||memo.width!==world.width)return;
    return cell=>{
      if(memo.rows.has(cell))return memo.rows.get(cell);
      const tree=treeAt?treeAt(cell):(memo.listed??=treeRowsByCell(world)).get(cell);
      memo.rows.set(cell,tree);return tree;
    };
  }

  update(world: World,intents?:ConfirmedIntentFields,treeAt?:DesignationTreeLookup): void {
    this.intentions=intents;
    this.adoptCommitted(world,committedTargets(world,intents),treeAt);
    // Compatibility belongs to the snapshot used by queryArea. A new update
    // must be followed by a fresh query while a drag remains active.
    this.preview = [];
    this.publish();
  }

  /** Tool selection only (never the RAF loop): no World read, one republish. */
  setRoofAreasShown(shown: boolean): void {
    if (this.roofAreasShown === shown) return;
    this.roofAreasShown = shown;
    this.publish();
  }

  private adoptCommitted(world: World, targets: readonly MarkerTarget[], treeAt?: DesignationTreeLookup): void {
    this.treeCells = targets.filter(target => isTreeTarget(target.kind)).map(target => target.z*world.width+target.x);
    this.committed = instancesForTargets(world,targets.filter(target => !isRoofMarker(target.kind)),this.treeLookup(world,treeAt));
    this.roofCommitted = instancesForTargets(world,targets.filter(target => isRoofMarker(target.kind)));
  }

  /** Called from pile adoption, including same-tick edits and cargo handoffs.
   * Only changed chunks rebuild anchors. Camera/RAF never reads World piles. */
  updatePileIcons(world:World,changes:readonly {key:string;bundles:readonly PileBundle[]}[],active:ReadonlySet<string>,reset=false):void {
    let dirty=reset;
    if(reset)this.pileChunks.clear();
    for(const key of this.pileChunks.keys())if(!active.has(key)){this.pileChunks.delete(key);dirty=true;}
    for(const change of changes){this.pileChunks.set(change.key,forbiddenPileIconInstances(change.bundles));dirty=true;}
    if(dirty)this.pileIcons=[...this.pileChunks.values()].flat();
    this.visiblePileIcons=this.pileIcons.filter(icon=>knownPosition256(world,{x:icon.cellX,z:icon.cellZ}));
    this.publish();
  }

  updatePreview(world: World, action: AreaAction, cells: readonly number[]): void {
    const targets = committedTargets(world,this.intentions);
    this.adoptCommitted(world,targets);
    this.preview = instancesForTargets(world,previewTargets(world,action,cells,targets),this.treeLookup(world));
    this.publish();
  }

  clearPreview(): void {
    if (this.preview.length === 0) return;
    this.preview = [];
    this.publish();
  }

  setMinCellPixels(value: number): void {
    this.minCellPixels = Number.isFinite(value) && value >= 0 ? value : DESIGNATION_MIN_CELL_PIXELS;
    this.distanceLimited.value = this.minCellPixels === 0 ? 0 : 1;
    this.revision++;
  }

  private publish(): void {
    this.revision++;
    const roof = this.roofAreasShown ? this.roofCommitted : [];
    const instances = roof.length||this.visiblePileIcons.length||this.preview.length ? [...this.committed,...roof,...this.visiblePileIcons,...this.preview] : this.committed;
    this.instanceCount = instances.length;
    this.mesh.geometry.instanceCount = this.instanceCount;
    if (this.instanceCount === 0) this.mesh.visible = false;
    const key = instances.map(item => `${item.x}:${item.y}:${item.z}:${item.icon}`).join('|');
    if (key === this.key) return;
    this.key = key;
    if (instances.length > this.capacity) this.allocate(2 ** Math.ceil(Math.log2(instances.length)));
    const positions = this.mesh.geometry.getAttribute('designationPosition');
    const icons = this.mesh.geometry.getAttribute('designationIcon');
    for (let index = 0; index < instances.length; index++) {
      const item = instances[index]!;
      positions.setXYZ(index, item.x, item.y, item.z);
      icons.setX(index, item.icon);
    }
    positions.needsUpdate = icons.needsUpdate = true;
  }

  present(camera: THREE.OrthographicCamera | THREE.PerspectiveCamera, viewportHeight: number, cellPixels: number): void {
    this.revision++;
    this.mesh.visible = this.instanceCount > 0 && viewportHeight > 0 && (this.minCellPixels === 0 || cellPixels >= this.minCellPixels);
    if (!this.mesh.visible) return;
    this.screenScale.value = screenSpriteScale(camera, viewportHeight, DESIGNATION_ICON_PIXELS);
    const perspective = camera instanceof THREE.PerspectiveCamera;
    this.perspectiveScale.value = perspective ? 1 : 0;
    this.detailDistance.value = perspective && this.minCellPixels > 0
      ? Math.min(1e30, perspectiveDetailRange(camera, viewportHeight, this.minCellPixels)) : 1e8;
  }

  private allocate(capacity: number): void {
    this.capacity = capacity;
    this.mesh.geometry.setAttribute('designationPosition', new THREE.InstancedBufferAttribute(new Float32Array(capacity * 3), 3).setUsage(THREE.StaticDrawUsage));
    this.mesh.geometry.setAttribute('designationIcon', new THREE.InstancedBufferAttribute(new Float32Array(capacity), 1).setUsage(THREE.StaticDrawUsage));
  }

  prepareForCompile(): () => void {
    const wasVisible = this.mesh.visible;
    const revision = this.revision;
    this.mesh.visible = true;
    if (this.instanceCount === 0) this.mesh.geometry.instanceCount = 1;
    return () => {
      if (this.disposed) return;
      this.mesh.geometry.instanceCount = this.instanceCount;
      // A preview/presentation received while compilation awaited owns its
      // current count and visibility; only restore an otherwise untouched layer.
      if (this.revision === revision) this.mesh.visible = wasVisible;
    };
  }

  dispose(): void {
    this.disposed = true;
    this.committed = []; this.roofCommitted = []; this.preview = [];this.pileChunks.clear();this.pileIcons=[];this.visiblePileIcons=[];
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
    this.fallback.dispose();this.treeFallback.dispose();
    for (const fallback of this.architectFallbacks) fallback.dispose();
    for (const loaded of this.loaded) loaded.dispose();
  }
}
