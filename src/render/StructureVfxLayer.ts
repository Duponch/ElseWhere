import {isIedTrapKind357} from '../sim/ied-traps-357';
import {fermentationStatusKey265,fermentationStatusParts265} from './brewing-parts265';
import {GEOTHERMAL_VENT_264,geothermalSteam264,harvestedGeyserIds264} from './geothermal-parts264';
import {knownSpawnedThing256} from '../sim/exploration-visibility-256';
import {geyserCells256} from '../sim/local-geyser-state-256';
import type {GeyserWorld256} from '../sim/local-geyser-state-256';
import {ordnance402} from '../sim/ordnance-402';
import {bombDetonationCore,bombWaveRadius} from '../sim/bomb-state';
import {tornadoFade421} from '../sim/tornado-state-421';
import {actualBombWick256} from '../sim/ancient-casket-explosive-state-256';
import * as THREE from 'three/webgpu';
import { Fn, attribute, cameraPosition, cross, float, mix, positionLocal, sin, smoothstep, uniform, uv, varying, vec2, vec3 } from 'three/tsl';
import { BATTERY_CAPACITY } from '../sim/power-battery.ts';
import { isPowerActive,powerWatts } from '../sim/power-rules.ts';
import { doorOrientations } from '../sim/door-rules.ts';
import { footprintCells } from '../sim/definitions.ts';
import type { Structure, World } from '../sim/types.ts';
import { WORLD_SCALE } from '../world/scale.ts';
import { BoxMesh, configureBoxMaterial } from './BoxMesh.ts';
import { groundFireSmokeProfile } from './fire-paper.ts';
import type { AnimationDetail } from './AnimationDetail';
import { projectileGunTurret,turretMuzzle } from './mini-turret-parts';
import { currentAssetSet } from './asset-set';
import { drawsNewModel,newModelAnchor } from './new-assets/catalog';
import { newTurretMuzzle } from './new-assets/turret-heads';
import { LAMP_GLOW_KINDS,lampGlowLit,lampGlows,type LampGlow } from './lamp-glow';
import { RoomFacing } from './room-facing';
/** Schema 632: opacity bias of a rot stink puff, plus its density level/4. */
const ROT_STINK_PUFF_BIAS632=-3;

type Glow = { x:number; y:number; z:number; sx:number; sy:number; sz:number; ry:number; color:number };
type Smoke = { x:number; y:number; z:number; seed:number; size:number; opacityBias:number; rise:number };
type GroundFire = { id:number; x:number; z:number; size:number };
type FireChunk = { x:number; z:number; fires:GroundFire[] };
type FireCandidate = { fire:GroundFire; distance:number };
const FIRE_CHUNK_SIZE=16;
const MAX_GROUND_SMOKE_SOURCES=128;
export const GROUND_SMOKE_PUFFS=7;
const object=new THREE.Object3D(), color=new THREE.Color();

// Keep only the nearest visible flames without sorting every fire. The heap
// holds at most MAX_GROUND_SMOKE_SOURCES entries even during a map-wide fire.
function worse(a:FireCandidate,b:FireCandidate):boolean {
  return a.distance>b.distance || (a.distance===b.distance&&a.fire.id>b.fire.id);
}
function offerFire(heap:FireCandidate[],candidate:FireCandidate):void {
  if(heap.length<MAX_GROUND_SMOKE_SOURCES){
    let i=heap.length;heap.push(candidate);
    while(i>0){const parent=(i-1)>>1;if(!worse(heap[i]!,heap[parent]!))break;[heap[i],heap[parent]]=[heap[parent]!,heap[i]!];i=parent;}
  }else if(worse(heap[0]!,candidate)){
    heap[0]=candidate;let i=0;
    for(;;){const left=i*2+1,right=left+1;if(left>=heap.length)break;
      let child=right<heap.length&&worse(heap[right]!,heap[left]!)?right:left;
      if(!worse(heap[child]!,heap[i]!))break;
      [heap[i],heap[child]]=[heap[child]!,heap[i]!];i=child;
    }
  }
}

function local(s:Structure,x:number,y:number,z:number,sx:number,sy:number,sz:number,tint:number):Glow {
  const ry=s.orientation*Math.PI/2,cs=Math.cos(ry),sn=Math.sin(ry);
  return {x:s.x+x*cs+z*sn,y,z:s.z+z*cs-x*sn,sx,sy,sz,ry,color:tint};
}
function phase(id:number,index:number):number {
  let n=Math.imul(id^0x45d9f3b,index*0x9e3779b1);n=Math.imul(n^(n>>>16),0x7feb352);
  return ((n^(n>>>15))>>>0)/4294967296;
}

/** Everything a lamp's glow reads: place, turn, light state and colour. */
function lampToken(s:Structure,lit:boolean,facing:RoomFacing|undefined):string {
  const turn=lit&&s.kind==='flood-light'&&facing?facing.front(s):'';
  return `${s.id}:lamp:${s.x}:${s.z}:${s.orientation}:${lit}:${s.lightColor?JSON.stringify(s.lightColor):''}:${turn}`;
}

/** Two resident draws: unlit metal/status pieces and shader-animated smoke.
 * Work/power/charge state is sampled only when a confirmed snapshot arrives;
 * there are no per-appliance meshes, lights or CPU-stepped particles. */
export class StructureVfxLayer {
  readonly group=new THREE.Group();
  readonly glow:BoxMesh;
  /** Lit lamp surfaces: steady unlit boxes and icosahedron bulbs. */
  readonly lampBoxes:BoxMesh;
  readonly lampBalls:BoxMesh;
  readonly smoke:THREE.Mesh<THREE.InstancedBufferGeometry>;
  private readonly tick=uniform(0);
  private readonly windStrength=uniform(0);
  private readonly windDirection=uniform(new THREE.Vector2(1,0));
  private readonly boxBase=new THREE.BoxGeometry(1,1,1);
  private readonly smokeBase=new THREE.PlaneGeometry(1,1);
  private readonly glowMaterial=new THREE.MeshBasicNodeMaterial({color:0xffffff,toneMapped:false});
  private readonly lampMaterial=new THREE.MeshBasicNodeMaterial({color:0xffffff,toneMapped:false});
  private readonly ballBase=new THREE.IcosahedronGeometry(.5,0);
  private readonly smokeMaterial=new THREE.MeshBasicNodeMaterial({color:0xffffff,transparent:true,depthWrite:false,side:THREE.DoubleSide,forceSinglePass:true,toneMapped:false});
  private smokeCapacity=64;
  private key:string|null=null;
  private structuralSmoke:Smoke[]=[];
  private fireChunks:FireChunk[]=[];
  private viewVersion=0;
  private selectedVersion=-1;
  private lastView:{targetX:number;targetZ:number;cameraX:number;cameraY:number;cameraZ:number;quaternion:THREE.Quaternion;projectionX:number;projectionY:number}|null=null;
  private readonly frustum=new THREE.Frustum();
  private readonly projection=new THREE.Matrix4();
  private readonly viewProjection=new THREE.Matrix4();
  private readonly chunkSphere=new THREE.Sphere(new THREE.Vector3(),1);
  private readonly firePoint=new THREE.Vector3();
  private readonly cameraPoint=new THREE.Vector3();
  private glowRecords:Glow[]=[];
  private smokeRecords:(Smoke&{stretch:number})[]=[];
  private glowDrawn:number[]=[];
  private smokeDrawn:number[]=[];
  private visibility:'all'|'none'|'perspective'|undefined;
  private visibilityProjection=0;
  private visibilityFarPixels=0;
  private readonly visibilityDepth=new THREE.Vector4();

  constructor(private readonly detail?:AnimationDetail){
    configureBoxMaterial(this.glowMaterial);
    const point=attribute('boxMatrix3','vec4');
    const flutter=sin(this.tick.mul(2*Math.PI/18).add(point.x.mul(2.1)).add(point.z.mul(1.7))).mul(.12).add(.91);
    this.glowMaterial.colorNode=attribute('boxColor','vec3').mul(flutter);
    this.glow=new BoxMesh(this.boxBase,this.glowMaterial,128);
    this.glow.geometry.setAttribute('fxSlot',new THREE.InstancedBufferAttribute(new Float32Array(128),1));
    this.glow.name='Hot workpieces, powered indicators and breakdown marks — resident GPU batch';
    this.glow.castShadow=false;this.glow.receiveShadow=false;
    // Electric light does not flutter: the lamp batches keep their colour.
    configureBoxMaterial(this.lampMaterial);
    this.lampBoxes=new BoxMesh(this.boxBase,this.lampMaterial,16);this.lampBalls=new BoxMesh(this.ballBase,this.lampMaterial,16);
    this.lampBoxes.name='Lit lamp surfaces — resident GPU batch';this.lampBalls.name='Lit round bulbs and flames — resident GPU batch';
    for(const mesh of [this.lampBoxes,this.lampBalls]){mesh.castShadow=false;mesh.receiveShadow=false;}

    const smokePosition=attribute('smokePosition','vec4'),smokeShape=attribute('smokeShape','vec4');
    const phase=this.tick.div(30).add(smokePosition.w).fract();
    this.smokeMaterial.positionNode=Fn(()=>{
      const drift=sin(this.tick.mul(2*Math.PI/80).add(smokePosition.w.mul(19))).mul(.08).mul(phase);
      const downwind=phase.mul(phase).mul(this.windStrength).mul(smokeShape.z).mul(.42);
      const center=vec3(
        smokePosition.x.add(this.windDirection.x.mul(downwind)).sub(this.windDirection.y.mul(drift)),
        smokePosition.y.add(phase.mul(smokeShape.z)),
        smokePosition.z.add(this.windDirection.y.mul(downwind)).add(this.windDirection.x.mul(drift)),
      );
      const look=cameraPosition.sub(center),lookDistance=look.length();
      const facing=lookDistance.greaterThan(.001).select(look.div(lookDistance.max(.001)),vec3(0,1,0));
      const horizontal=vec2(facing.z,facing.x.negate()),distance=horizontal.length();
      const right=distance.greaterThan(.001).select(
        vec3(horizontal.x.div(distance.max(.001)),0,horizontal.y.div(distance.max(.001))),vec3(1,0,0));
      const up=cross(facing,right).normalize();
      const breadth=smokeShape.x.mul(float(.59).add(phase.mul(1.04))).mul(.72);
      return center.add(right.mul(positionLocal.x.mul(breadth)))
        .add(up.mul(positionLocal.y.mul(breadth).mul(smokeShape.w)));
    })();
    const pixel=uv().sub(vec2(.5,.5)),radius=pixel.length();
    const seed=varying(smokePosition.w);
    // Round paper puffs: removing the angular lobes also removes the star-like
    // silhouette and two trigonometric contour evaluations per fragment.
    const contour=float(.42);
    const edge=float(1).sub(smoothstep(contour.sub(.075),contour.add(.018),radius));
    const core=float(1).sub(smoothstep(contour.sub(.17),contour.sub(.075),radius));
    const grain=sin(pixel.x.mul(19).add(seed.mul(11)))
      .mul(sin(pixel.y.mul(17).sub(seed.mul(7)))).mul(.5).add(.5);
    const pigment=mix(vec3(.77,.75,.69),vec3(.90,.86,.77),grain);
    const steam=mix(vec3(.59,.58,.54),pigment,core.mul(.78).add(.18));
    // Combustion puffs keep their seed throughout the rise: light ash, middle
    // greys and occasional charcoal. Steam retains its existing pale wash.
    const tone=seed.mul(17.13).fract();
    const grey=mix(vec3(.075,.08,.075),vec3(.87,.88,.86),tone.mul(tone));
    const soot=tone.greaterThan(.88).select(vec3(.025,.03,.025),grey);
    const smokePaint=soot.mul(grain.mul(.09).add(.93)).add(core.mul(.035));
    // Schema 632: rot stink keeps the paper puff, tinted olive.
    const rot=varying(smokeShape.y).lessThan(-1.5),stink=mix(vec3(.33,.39,.13),vec3(.55,.61,.24),grain).add(core.mul(.05));
    this.smokeMaterial.colorNode=rot.select(stink,varying(smokeShape.y).greaterThan(.7).select(smokePaint,steam));
    const birth=smoothstep(0,.17,phase),death=float(1).sub(smoothstep(.68,1,phase));
    const density=sin(smokePosition.w.mul(39.7)).mul(.055).add(smokeShape.y.mul(.07)).add(.31);
    const veil=smokeShape.y.sub(ROT_STINK_PUFF_BIAS632).mul(.2).add(.18);
    this.smokeMaterial.opacityNode=edge.mul(birth.mul(death).mul(smokeShape.y.lessThan(-1.5).select(veil,density)));
    this.smoke=new THREE.Mesh(this.smokeGeometry(),this.smokeMaterial);
    this.smoke.name='Steam and smoke — resident GPU billboards';
    this.smoke.castShadow=false;this.smoke.receiveShadow=false;this.smoke.frustumCulled=false;this.smoke.renderOrder=3;
    this.group.add(this.glow,this.lampBoxes,this.lampBalls,this.smoke);
  }

  private smokeGeometry():THREE.InstancedBufferGeometry {
    const geometry=new THREE.InstancedBufferGeometry();
    geometry.index=this.smokeBase.index!.clone();
    for(const [name,part] of Object.entries(this.smokeBase.attributes))geometry.setAttribute(name,part.clone());
    geometry.setAttribute('smokePosition',new THREE.InstancedBufferAttribute(new Float32Array(this.smokeCapacity*4),4).setUsage(THREE.StaticDrawUsage));
    geometry.setAttribute('smokeShape',new THREE.InstancedBufferAttribute(new Float32Array(this.smokeCapacity*4),4).setUsage(THREE.StaticDrawUsage));
    geometry.setAttribute('fxSlot',new THREE.InstancedBufferAttribute(new Float32Array(this.smokeCapacity),1));
    geometry.instanceCount=0;return geometry;
  }

  // V299_NATIVE_BEGIN
  /** Prototype-only entry for the centrally admitted, closed native path.
   * Neither this method nor an optional axes map supplies that admission.
   * A hit never constructs glow, smoke or fire geometry. A miss uses the
   * same confirmed subjects and door axes as the decision. */
  adoptNative(world:GeyserWorld256,reset=false,preparedDoorAxes?:ReadonlyMap<number,0|1>,subjects:ReadonlyArray<World['structures'][number]>=world.structures):void {
    if(reset){this.applyEffects(world,true,subjects,preparedDoorAxes);return;}
    const working=new Set<number>();
    for(const pawn of world.pawns)if(pawn.state==='working'&&pawn.cooking?.phase==='work')working.add(pawn.cooking.stationId);
    const tokens:string[]=[`assets:${currentAssetSet()}`],harvested=harvestedGeyserIds264(world);
    for(const t of world.fires?.tornadoes421??[])tokens.push(`tornado:${t.id}:${t.x}:${t.z}:${world.tick}`);
    for(const g of world.geysers?.items??[])tokens.push(`geyser:${g.id}:${g.x}:${g.z}:${g.sprayTicksLeft>0&&!harvested.has(g.id)}:${knownSpawnedThing256(world,geyserCells256(world.width,g))}`);
    let doorAxes=preparedDoorAxes,facing:RoomFacing|undefined;
    for(const s of subjects){
      if(LAMP_GLOW_KINDS.has(s.kind)){const lit=lampGlowLit(world,s);if(lit&&s.kind==='flood-light')facing??=new RoomFacing(world as World);tokens.push(lampToken(s,lit,facing));}
      const on=s.kind==='geothermal-generator'?powerWatts(s,world)>0:isPowerActive(s),work=working.has(s.id);
      const wick=actualBombWick256(s)??(isIedTrapKind357(s.kind)?s.iedWick357:undefined);if(wick)tokens.push(`${s.id}:turret-wick:${wick.startedAtCore}`);
      if(s.kind==='autodoor'){
        doorAxes??=doorOrientations(world);
        const axis=doorAxes.get(s.z*world.width+s.x)??0;
        tokens.push(`${s.id}:autodoor:${s.x}:${s.z}:${axis}:${on}`);
      }else if(s.kind==='electric-crematorium'){
        tokens.push(`${s.id}:electric-crematorium:${s.x}:${s.z}:${s.orientation}:${on}:${work}`);
      }else if(s.kind==='electric-smelter'){
        tokens.push(`${s.id}:electric-smelter:${s.x}:${s.z}:${s.orientation}:${on}:${work}`);
      }else if(s.kind==='machining-table'||s.kind==='fabrication-bench'){
        tokens.push(`${s.id}:${s.kind}:${s.x}:${s.z}:${s.orientation}:${on}:${work}`);
      }else if(s.kind==='electric-stove'||s.kind==='fueled-stove'){
        const active=work&&(s.kind==='electric-stove'?on:!!s.fuel?.ticks);
        tokens.push(`${s.id}:${s.kind}:${s.x}:${s.z}:${s.orientation}:${on}:${active}`);
      }else if(s.kind==='hi-tech-research-bench'||s.kind==='multi-analyzer'){
        tokens.push(`${s.id}:${s.kind}:${s.x}:${s.z}:${s.orientation}:${on}`);
      }else if(s.kind==='battery'){
        const cells=footprintCells(s),last=cells[cells.length-1]!,x=(s.x+last.x)/2,z=(s.z+last.z)/2;
        const level=s.breakdown?0:Math.min(4,Math.max(0,Math.ceil((s.battery?.stored??0)/BATTERY_CAPACITY*4)));
        tokens.push(`${s.id}:battery:${x}:${z}:${s.orientation}:${level}`);
      }else if(s.kind==='fermenting-barrel'){
        tokens.push(fermentationStatusKey265(s));
      }else if(s.kind==='biofuel-refinery'){
        tokens.push(`${s.id}:biofuel-refinery:${s.x}:${s.z}:${s.orientation}:${on}`);
      }else if(s.kind==='geothermal-generator'){
        tokens.push(`${s.id}:geothermal-generator:${s.x}:${s.z}:${on}:${geothermalSteam264(s)}`);
      }else if(s.kind==='chemfuel-generator'){
        tokens.push(`${s.id}:chemfuel-generator:${s.x}:${s.z}:${on}`);
      }else if(s.kind==='wood-generator'){
        tokens.push(`${s.id}:wood-generator:${s.x}:${s.z}:${on}`);
      }else if(s.kind==='campfire'){
        const lit=!!s.fuel?.ticks;tokens.push(`${s.id}:campfire:${s.x}:${s.z}:${lit}`);
      }else if(s.kind==='torch-lamp'){
        tokens.push(`${s.id}:torch-lamp:${s.x}:${s.z}:${!!s.fuel?.ticks}`);
      }
      if(s.breakdown){
        const cells=footprintCells(s);
        const x=cells.reduce((sum,cell)=>sum+cell.x,0)/cells.length;
        const z=cells.reduce((sum,cell)=>sum+cell.z,0)/cells.length;
        tokens.push(`${s.id}:breakdown:${s.breakdown.brokenAt}:${x}:${z}`);
      }
      const foamWick=s.kind==='firefoam-popper'?s.firefoam290?.wick:undefined;if(foamWick)tokens.push(`${s.id}:firefoam-wick:${foamWick.startedAtCore}:${foamWick.endCore}`);
      if(s.emp&&s.emp.untilCore>world.tick*10)tokens.push(`${s.id}:emp:${s.emp.untilCore}`);
    }
    for(const wave of world.firefoam290?.waves??[])tokens.push(`firefoam-wave:${wave.id}:${wave.nextCell}`);
    for(const p of world.projectiles??[])if(projectileGunTurret(p)&&Math.ceil(p.emittedAtCore/10)===world.tick)tokens.push(`turret-shot:${p.id}`);
    if(world.blindSmoke402)for(const [cell,density] of Object.entries(world.blindSmoke402))tokens.push(`blind-smoke:${cell}:${Math.ceil(density/32)}`);
    if(world.rotStink632)for(const [cell,density] of Object.entries(world.rotStink632))tokens.push(`rot-stink:${cell}:${Math.ceil(density/64)}`);
    for(const wave of world.bombWaves??[])if(Math.ceil(bombDetonationCore(wave)/10)===world.tick){
      if(wave.mortarShell404==='shell-smoke')continue;
      if(wave.emp||wave.ordnance402?.weapon==='emp-grenades'||wave.mortarShell404==='shell-emp'){tokens.push(`emp-flash:${wave.id}`);continue;}
      const radius=wave.scenarioDeath655||wave.animalDeath||wave.casketExplosion||wave.fuelNode630||wave.ied357||wave.ordnance402||wave.mortarShell404||wave.autocannon406||wave.orbitalRadius421?bombWaveRadius(wave):wave.shortCircuit?.radius;
      const flame=wave.scenarioDeath655?.damage==='flame'||!!wave.animalDeath||!!wave.casketExplosion||!!wave.fuelNode630||wave.shortCircuit?.damage==='flame'||wave.ied357?.damage==='flame'||!!wave.ordnance402?.fireBurst||ordnance402(wave.ordnance402?.weapon)?.damage==='flame';
      tokens.push(radius===undefined?`bomb-flash:${wave.id}`:`bomb-flash:${wave.id}:${radius}:${flame}`);
    }
    for(const fire of world.fires?.items??[])if(fire.attachedPawnId===undefined&&fire.attachedAnimalId===undefined)tokens.push(`${fire.id}:ground-fire:${fire.x}:${fire.z}:${fire.size}`);
    if(tokens.join('|')===this.key)return;
    this.applyEffects(world,false,subjects,doorAxes);
  }
  // V299_NATIVE_END

  adopt(world:GeyserWorld256,reset=false):void {
    this.applyEffects(world,reset,world.structures);
  }

  private applyEffects(world:GeyserWorld256,reset:boolean,subjects:ReadonlyArray<World['structures'][number]>,doorAxes?:ReadonlyMap<number,0|1>):void {
    if(reset)this.key=null;
    const working=new Set<number>();
    for(const pawn of world.pawns)if(pawn.state==='working'&&pawn.cooking?.phase==='work')working.add(pawn.cooking.stationId);
    const glow:Glow[]=[],smoke:Smoke[]=[],groundFires:GroundFire[]=[],tokens:string[]=[`assets:${currentAssetSet()}`];
    const puff=(x:number,y:number,z:number,id:number,size:number,opacityBias:number,rise:number,count=9)=>{
      for(let i=0;i<count;i++){
        const spread=phase(id,i+23),shape=phase(id,i+61);
        smoke.push({x:x+(spread-.5)*.19,y,z:z+(shape-.5)*.16,seed:phase(id,i),
          size:size*(.53+phase(id,i+41)*.94),opacityBias,rise:rise*(.78+shape*.42)});
      }
    };
    for(const t of world.fires?.tornadoes421??[]){
      tokens.push(`tornado:${t.id}:${t.x}:${t.z}:${world.tick}`);
      const fade=tornadoFade421(t,world.tick*10+(world.phaseCore297??0));
      for(let band=0;band<6;band++){
        const angle=world.tick*.19+t.id+band*1.7,radius=.18+band*.23;
        const x=t.x+Math.cos(angle)*radius,z=t.z+Math.sin(angle)*radius;
        puff(x,.2+band*.45,z,t.id+band,.45+band*.13,fade*.9-.6,.85,3);
      }
    }
    const harvested=harvestedGeyserIds264(world);
    for(const g of world.geysers?.items??[]){const spraying=g.sprayTicksLeft>0&&!harvested.has(g.id);tokens.push(`geyser:${g.id}:${g.x}:${g.z}:${spraying}:${knownSpawnedThing256(world,geyserCells256(world.width,g))}`);if(spraying&&knownSpawnedThing256(world,geyserCells256(world.width,g)))puff(g.x+.5,.16,g.z+.5,g.id,.48,0,1.32,10);}
    const h=WORLD_SCALE.stonecutterHeight,lamps:LampGlow[]=[];let facing:RoomFacing|undefined;
    for(const s of subjects){
      if(LAMP_GLOW_KINDS.has(s.kind)){
        const lit=lampGlowLit(world,s);if(lit&&s.kind==='flood-light')facing??=new RoomFacing(world as World);
        tokens.push(lampToken(s,lit,facing));if(lit)lamps.push(...lampGlows(s,facing));
      }
      const on=s.kind==='geothermal-generator'?powerWatts(s,world)>0:isPowerActive(s),work=working.has(s.id);
      const wick=actualBombWick256(s)??(isIedTrapKind357(s.kind)?s.iedWick357:undefined);if(wick){
        tokens.push(`${s.id}:turret-wick:${wick.startedAtCore}`);
        const y=s.kind==='ancient-cryptosleep-casket'?.94:isIedTrapKind357(s.kind)?.48:1.43;
        glow.push({x:s.x,y,z:s.z-.09,sx:.12,sy:.045,sz:.25,ry:0,color:0xf0a176},
          {x:s.x,y,z:s.z+.15,sx:.12,sy:.045,sz:.08,ry:0,color:0xffd19a});
      }
      if(s.kind==='autodoor'){
        doorAxes??=doorOrientations(world);
        const axis=doorAxes.get(s.z*world.width+s.x)??0;
        tokens.push(`${s.id}:autodoor:${s.x}:${s.z}:${axis}:${on}`);
        if(on){
          const ry=axis*Math.PI/2,cs=Math.cos(ry),sn=Math.sin(ry);
          // Two tiny face indicators share the existing resident status batch.
          for(const face of [-1,1])glow.push({x:s.x+.455*cs+face*.19*sn,y:.46,z:s.z-.455*sn+face*.19*cs,sx:.055,sy:.045,sz:.018,ry,color:0x7fd9bd});
        }
      }else if(s.kind==='electric-crematorium'&&drawsNewModel(s)){
        // The new hatch already glows while powered; cremating brightens it and smokes.
        tokens.push(`${s.id}:electric-crematorium:${s.x}:${s.z}:${s.orientation}:${on}:${work}`);
        const hatch=on&&work?newModelAnchor(s,'hatch'):undefined;
        if(hatch)glow.push({x:hatch.x,y:hatch.y,z:hatch.z,sx:1.24,sy:.50,sz:.02,ry:hatch.ry,color:0xffaa43});
        const stack=on&&work?newModelAnchor(s,'smoke'):undefined;if(stack)puff(stack.x,stack.y,stack.z,s.id,.62,.55,1.1,10);
      }else if(s.kind==='electric-crematorium'){
        tokens.push(`${s.id}:electric-crematorium:${s.x}:${s.z}:${s.orientation}:${on}:${work}`);
        if(on){
          glow.push(local(s,0,.68,-.21,1.44,.68,.02,work?0xffaa43:0xc96f31));
          glow.push(local(s,1.24,.90,-.30,.19,.15,.02,0xa6dab8));
        }
      }else if(s.kind==='electric-smelter'&&drawsNewModel(s)){
        // The new model's crucible already glows while powered; work adds smoke.
        tokens.push(`${s.id}:electric-smelter:${s.x}:${s.z}:${s.orientation}:${on}:${work}`);
        const anchor=on&&work?newModelAnchor(s,'work'):undefined;if(anchor)puff(anchor.x,anchor.y,anchor.z,s.id,.38,.35,.72,10);
      }else if(s.kind==='electric-smelter'){
        tokens.push(`${s.id}:electric-smelter:${s.x}:${s.z}:${s.orientation}:${on}:${work}`);
        if(on){
          glow.push(local(s,-.65,.68,-.414,.82,.65,.025,work?0xffaa43:0xc96f31));
          glow.push(local(s,.57,.55,-.449,.13,.09,.02,0xa6dab8));
          if(work){const emitter=local(s,-.25,1.24,.29,.1,.1,.1,0xffffff);puff(emitter.x,emitter.y,emitter.z,s.id,.38,.35,.72,10);}
        }
      }else if((s.kind==='machining-table'||s.kind==='fabrication-bench')&&drawsNewModel(s)){
        tokens.push(`${s.id}:${s.kind}:${s.x}:${s.z}:${s.orientation}:${on}:${work}`);
        const anchor=on&&work?newModelAnchor(s,'work'):undefined;
        if(anchor){
          glow.push({x:anchor.x,y:anchor.y,z:anchor.z,sx:.30,sy:.06,sz:.16,ry:anchor.ry,color:0xff7132},{x:anchor.x,y:anchor.y+.05,z:anchor.z,sx:.16,sy:.025,sz:.09,ry:anchor.ry,color:0xffda78});
          puff(anchor.x,anchor.y+.12,anchor.z,s.id,.48,.42,.76);
        }
      }else if(s.kind==='machining-table'||s.kind==='fabrication-bench'){
        tokens.push(`${s.id}:${s.kind}:${s.x}:${s.z}:${s.orientation}:${on}:${work}`);
        if(on){
          const lx=s.kind==='machining-table'?.56:1.9,lz=s.kind==='machining-table'?.05:.55;
          glow.push(local(s,lx,h+.26,lz,.17,.04,.13,s.kind==='machining-table'?0x68cbd4:0x72c8b4));
          if(work){
            const x=s.kind==='machining-table'?.55:0,z=s.kind==='machining-table'?.05:.38,y=s.kind==='machining-table'?h+.285:h+.48;
            glow.push(local(s,x,y,z,.56,.10,.20,0xff7132),local(s,x,y+.06,z,.29,.025,.11,0xffda78));
            const emitter=local(s,x,y+.17,z,.1,.1,.1,0xffffff);
            puff(emitter.x,emitter.y,emitter.z,s.id,.48,.42,.76);
          }
        }
      }else if((s.kind==='electric-stove'||s.kind==='fueled-stove')&&drawsNewModel(s)){
        // Burners and the oven glow on the model while powered; cooking adds
        // steam over the pot and, on a wood stove, the firebox flame.
        const active=work&&(s.kind==='electric-stove'?on:!!s.fuel?.ticks);
        tokens.push(`${s.id}:${s.kind}:${s.x}:${s.z}:${s.orientation}:${on}:${active}`);
        const pot=active?newModelAnchor(s,'work'):undefined;if(pot)puff(pot.x,pot.y,pot.z,s.id,.52,s.kind==='fueled-stove'?.25:0,.82,10);
        const fire=active?newModelAnchor(s,'fire'):undefined;
        if(fire)glow.push({x:fire.x,y:fire.y,z:fire.z,sx:.26,sy:.20,sz:.04,ry:fire.ry,color:0xff8c26},{x:fire.x,y:fire.y-.02,z:fire.z,sx:.13,sy:.10,sz:.05,ry:fire.ry,color:0xffda78});
      }else if(s.kind==='electric-stove'||s.kind==='fueled-stove'){
        const active=work&&(s.kind==='electric-stove'?on:!!s.fuel?.ticks);
        tokens.push(`${s.id}:${s.kind}:${s.x}:${s.z}:${s.orientation}:${on}:${active}`);
        if(s.kind==='electric-stove'&&on)glow.push(local(s,.8,h+.22,.37,.13,.04,.11,0x8ed7be));
        if(active){
          const emitter=local(s,-.58,h+.26,-.04,.1,.1,.1,0xffffff);
          puff(emitter.x,emitter.y,emitter.z,s.id,.52,s.kind==='fueled-stove'?.25:0,.82,10);
          glow.push(local(s,-.58,h+.105,-.04,.35,.015,.36,0xffa260));
        }
      }else if(s.kind==='hi-tech-research-bench'||s.kind==='multi-analyzer'){
        tokens.push(`${s.id}:${s.kind}:${s.x}:${s.z}:${s.orientation}:${on}`);
        // The new models' screens and core light up with the power state.
        if(on&&!drawsNewModel(s)){
          if(s.kind==='multi-analyzer')glow.push(local(s,.5,1.68,.5,.38,.04,.38,0x79cfce));
          else glow.push(local(s,-1.55,h+.31,.84,.52,.045,.055,0x8acfd4),local(s,1.55,h+.31,.84,.52,.045,.055,0x8acfd4));
        }
      }else if(s.kind==='battery'){
        const cells=footprintCells(s),last=cells[cells.length-1]!,x=(s.x+last.x)/2,z=(s.z+last.z)/2;
        const level=s.breakdown?0:Math.min(4,Math.max(0,Math.ceil((s.battery?.stored??0)/BATTERY_CAPACITY*4)));
        tokens.push(`${s.id}:battery:${x}:${z}:${s.orientation}:${level}`);
        // The new battery's display holds the same four segments.
        if(drawsNewModel(s))for(let i=0;i<level;i++){const a=newModelAnchor(s,`gauge${i}`);if(a)glow.push({x:a.x,y:a.y,z:a.z,sx:.22,sy:.03,sz:.14,ry:a.ry,color:i===3?0x87dcc7:i===2?0xa7d792:0xe4af67});}
        else for(let i=0;i<level;i++){
          const ry=s.orientation*Math.PI/2,dx=(i-1.5)*.15,cs=Math.cos(ry),sn=Math.sin(ry);
          glow.push({x:x+dx*cs,y:1.012,z:z-dx*sn,sx:.105,sy:.026,sz:.24,ry,color:i===3?0x87dcc7:i===2?0xa7d792:0xe4af67});
        }
      }else if(s.kind==='fermenting-barrel'){
        tokens.push(fermentationStatusKey265(s));
        for(const part of fermentationStatusParts265(s))glow.push({x:part.x,y:part.y,z:part.z,sx:part.sx!,sy:part.sy!,sz:part.sz!,ry:part.ry??0,color:part.color!});
      }else if(s.kind==='biofuel-refinery'){
        tokens.push(`${s.id}:biofuel-refinery:${s.x}:${s.z}:${s.orientation}:${on}`);
        if(on&&!drawsNewModel(s)){
          const ry=s.orientation*Math.PI/2,c=Math.cos(ry),n=Math.sin(ry);
          glow.push({x:s.x+.64*c-.38*n,y:.74,z:s.z-.38*c-.64*n,sx:.15,sy:.10,sz:.05,ry,color:0xb7dca0});
        }
      }else if(s.kind==='geothermal-generator'){
        tokens.push(`${s.id}:geothermal-generator:${s.x}:${s.z}:${on}:${geothermalSteam264(s)}`);
        if(on&&!drawsNewModel(s))glow.push({x:s.x+2.5,y:1.12,z:s.z+3.928,sx:.42,sy:.085,sz:.027,ry:0,color:0xb5d992});
        if(geothermalSteam264(s))puff(s.x+GEOTHERMAL_VENT_264.x,GEOTHERMAL_VENT_264.y,s.z+GEOTHERMAL_VENT_264.z,s.id,.72,0,1.8,12);
      }else if((s.kind==='chemfuel-generator'||s.kind==='wood-generator')&&drawsNewModel(s)){
        // The new generators' lights follow the power; smoke leaves the stack.
        tokens.push(`${s.id}:${s.kind}:${s.x}:${s.z}:${on}`);
        const stack=on?newModelAnchor(s,'smoke'):undefined;if(stack)puff(stack.x,stack.y,stack.z,s.id,s.kind==='wood-generator'?.68:.56,s.kind==='wood-generator'?.9:.68,s.kind==='wood-generator'?1.32:1.12,10);
      }else if(s.kind==='chemfuel-generator'){
        tokens.push(`${s.id}:chemfuel-generator:${s.x}:${s.z}:${on}`);
        if(on){
          glow.push({x:s.x+.15,y:.66,z:s.z+1.28,sx:.47,sy:.055,sz:.025,ry:0,color:0xb5d992});
          puff(s.x+.15,1.76,s.z-.02,s.id,.56,.68,1.12,10);
        }
      }else if(s.kind==='wood-generator'){
        tokens.push(`${s.id}:wood-generator:${s.x}:${s.z}:${on}`);
        if(on){glow.push({x:s.x+.13,y:.58,z:s.z+1.23,sx:.42,sy:.07,sz:.025,ry:0,color:0xffa456});puff(s.x+.13,WORLD_SCALE.generatorHeight+.73,s.z-.04,s.id,.68,.9,1.32,10);}
      }else if(s.kind==='campfire'){
        const lit=!!s.fuel?.ticks;tokens.push(`${s.id}:campfire:${s.x}:${s.z}:${lit}`);
        if(lit)puff(s.x,newModelAnchor(s,'smoke')?.y??.47,s.z,s.id,.58,.76,1.06,9);
      }else if(s.kind==='torch-lamp'){
        const lit=!!s.fuel?.ticks;tokens.push(`${s.id}:torch-lamp:${s.x}:${s.z}:${lit}`);
        if(lit)puff(s.x,newModelAnchor(s,'smoke')?.y??1.04,s.z,s.id,.17,.1,.35,5);
      }
      if(s.breakdown){
        // A flat, two-piece amber exclamation remains legible from the normal
        // overhead camera. It joins the existing status draw on snapshots only.
        const cells=footprintCells(s);
        const x=cells.reduce((sum,cell)=>sum+cell.x,0)/cells.length;
        const z=cells.reduce((sum,cell)=>sum+cell.z,0)/cells.length;
        const y=s.kind==='geothermal-generator'?2.88:s.kind==='wind-turbine'?4.42:s.kind==='autodoor'||s.kind==='cooler'?WORLD_SCALE.wallHeight+.08:
          s.kind==='electric-smelter'?1.44:s.kind==='biofuel-refinery'?1.90:s.kind==='chemfuel-generator'?1.90:s.kind==='wood-generator'?WORLD_SCALE.generatorHeight+.35:s.kind==='battery'?1.21:
          s.kind==='solar-generator'?.67:WORLD_SCALE.stonecutterHeight+.4;
        tokens.push(`${s.id}:breakdown:${s.breakdown.brokenAt}:${x}:${z}`);
        glow.push({x,y,z:z-.09,sx:.115,sy:.045,sz:.255,ry:0,color:0xffac62});
        glow.push({x,y,z:z+.16,sx:.115,sy:.045,sz:.085,ry:0,color:0xffac62});
      }
      const foamWick=s.kind==='firefoam-popper'?s.firefoam290?.wick:undefined;
      if(foamWick){tokens.push(`${s.id}:firefoam-wick:${foamWick.startedAtCore}:${foamWick.endCore}`);glow.push({x:s.x,y:.89,z:s.z,sx:.12,sy:.10,sz:.12,ry:0,color:0xffc369});}
      if(s.emp&&s.emp.untilCore>world.tick*10){
        tokens.push(`${s.id}:emp:${s.emp.untilCore}`);
        glow.push({x:s.x,y:1.3,z:s.z,sx:.11,sy:.36,sz:.11,ry:Math.PI/4,color:0x8cefff});
      }
    }
    // Confirmed emissions/departures use the existing status draw. No fake
    // Pawn pose, light or fire is created; a flash lasts the adopted birth tick.
    // At most sixteen confirmed primary cells per wave feed the shared smoke
    // batch. Halo cells never become floor foam through a presentation effect.
    for(const wave of world.firefoam290?.waves??[]){
      tokens.push(`firefoam-wave:${wave.id}:${wave.nextCell}`);
      const from=Math.max(0,wave.nextCell-16);
      for(let i=from;i<wave.nextCell;i++){const cell=wave.cells[i];if(cell===undefined||wave.damageOnlyCells.includes(cell))continue;puff(cell%world.width,.10,Math.floor(cell/world.width),wave.id+i,.30,-.10,.34,2);}
    }
    for(const p of world.projectiles??[]){
      const kind=projectileGunTurret(p);
      if(!kind||Math.ceil(p.emittedAtCore/10)!==world.tick)continue;
      const from=p.flight.origin,to=p.flight.destination,ry=Math.atan2(to.x-from.x,to.z-from.z);
      // The new asset set's longer barrels move the muzzle flash with them.
      const [y,reach]=currentAssetSet()==='new'?newTurretMuzzle(kind):turretMuzzle[kind],size=kind==='mini-turret'?1:1.65;
      tokens.push(`turret-shot:${p.id}`);glow.push({x:from.x-.5+Math.sin(ry)*reach,y,z:from.z-.5+Math.cos(ry)*reach,sx:.16*size,sy:.17*size,sz:.22*size,ry,color:0xffd599});
    }
    if(world.blindSmoke402)for(const [cell,density] of Object.entries(world.blindSmoke402)){
      const index=Number(cell),opacity=Math.ceil(density/32);
      tokens.push(`blind-smoke:${index}:${opacity}`);
      puff(index%world.width,.1,Math.floor(index/world.width),index,.38,opacity/10-.4,.42,3);
    }
    // Schema 632: the rot stink veil, low olive puffs of the same batch. The
    // opacity bias under -1.5 is how the material recognises them.
    if(world.rotStink632)for(const [cell,density] of Object.entries(world.rotStink632)){
      const index=Number(cell),level=Math.ceil(density/64);
      tokens.push(`rot-stink:${index}:${level}`);
      puff(index%world.width,.14,Math.floor(index/world.width),index,.82,ROT_STINK_PUFF_BIAS632+level/4,.16,level>2?3:2);
    }
    for(const wave of world.bombWaves??[])if(Math.ceil(bombDetonationCore(wave)/10)===world.tick){
      if(wave.mortarShell404==='shell-smoke')continue;
      if(wave.emp||wave.ordnance402?.weapon==='emp-grenades'||wave.mortarShell404==='shell-emp'){tokens.push(`emp-flash:${wave.id}`);glow.push({x:wave.center.x,y:.68,z:wave.center.z,sx:1.5,sy:.45,sz:1.5,ry:0,color:0x8cefff});continue;}
      const radius=wave.scenarioDeath655||wave.animalDeath||wave.casketExplosion||wave.fuelNode630||wave.ied357||wave.ordnance402||wave.mortarShell404||wave.autocannon406||wave.orbitalRadius421?bombWaveRadius(wave):wave.shortCircuit?.radius,scale=radius===undefined?1:Math.max(.5,Math.min(3,radius/3.9));
      const flame=wave.scenarioDeath655?.damage==='flame'||!!wave.animalDeath||!!wave.casketExplosion||!!wave.fuelNode630||wave.shortCircuit?.damage==='flame'||wave.ied357?.damage==='flame'||!!wave.ordnance402?.fireBurst||ordnance402(wave.ordnance402?.weapon)?.damage==='flame';
      tokens.push(radius===undefined?`bomb-flash:${wave.id}`:`bomb-flash:${wave.id}:${radius}:${flame}`);glow.push({x:wave.center.x,y:.68,z:wave.center.z,sx:.95*scale,sy:1.1*scale,sz:.95*scale,ry:0,color:wave.mortarShell404==='shell-firefoam'?0xc3e9dc:flame?0xffb35b:0xffe7b4});
    }
    for(const fire of world.fires?.items??[])if(fire.attachedPawnId===undefined&&fire.attachedAnimalId===undefined){
      tokens.push(`${fire.id}:ground-fire:${fire.x}:${fire.z}:${fire.size}`);
      groundFires.push({id:fire.id,x:fire.x,z:fire.z,size:fire.size});
    }
    const key=tokens.join('|');if(key===this.key)return;this.key=key;
    this.glowRecords=glow;this.glowDrawn=[];
    this.structuralSmoke=smoke;
    const chunks=new Map<string,FireChunk>();
    for(const fire of groundFires){
      const x=Math.floor(fire.x/FIRE_CHUNK_SIZE)*FIRE_CHUNK_SIZE,z=Math.floor(fire.z/FIRE_CHUNK_SIZE)*FIRE_CHUNK_SIZE,key=`${x}:${z}`;
      let chunk=chunks.get(key);if(!chunk){chunk={x,z,fires:[]};chunks.set(key,chunk);}
      chunk.fires.push(fire);
    }
    this.fireChunks=[...chunks.values()];
    this.viewVersion++;
    if(glow.length>this.glow.instanceMatrix.count){this.glow.allocate(this.boxBase,2**Math.ceil(Math.log2(glow.length)));this.glow.geometry.setAttribute('fxSlot',new THREE.InstancedBufferAttribute(new Float32Array(this.glow.instanceMatrix.count),1));}
    this.glow.activeCount=glow.length;
    for(const [i,item] of glow.entries()){
      object.position.set(item.x,item.y,item.z);object.rotation.set(0,item.ry,0);object.scale.set(item.sx,item.sy,item.sz);object.updateMatrix();
      this.glow.setMatrixAt(i,object.matrix);this.glow.setColorAt(i,color.setHex(item.color));
    }
    if(glow.length){this.glow.instanceMatrix.needsUpdate=true;this.glow.colorBuffer.needsUpdate=true;this.glow.computeBoundingSphere();}
    this.writeLamps(this.lampBoxes,this.boxBase,lamps.filter(item=>!item.ball));
    this.writeLamps(this.lampBalls,this.ballBase,lamps.filter(item=>item.ball));
    // Structure smoke is independent of the capped ground-fire selection. The
    // camera refreshes that selection before the next render after adoption.
    this.uploadSmoke([]);
  }

  private uploadSmoke(fires:readonly GroundFire[]):void {
    const count=this.structuralSmoke.length+fires.length*GROUND_SMOKE_PUFFS;
    if(count>this.smokeCapacity){while(this.smokeCapacity<count)this.smokeCapacity*=2;this.smoke.geometry.dispose();this.smoke.geometry=this.smokeGeometry();}
    const positions=this.smoke.geometry.getAttribute('smokePosition') as THREE.InstancedBufferAttribute;
    const shapes=this.smoke.geometry.getAttribute('smokeShape') as THREE.InstancedBufferAttribute;
    for(const [i,item] of this.structuralSmoke.entries()){
      positions.setXYZW(i,item.x,item.y,item.z,item.seed);
      shapes.setXYZW(i,item.size,item.opacityBias,item.rise,1);
    }
    let i=this.structuralSmoke.length;
    for(const fire of fires){
      const profile=groundFireSmokeProfile(fire.size);
      for(let puff=0;puff<GROUND_SMOKE_PUFFS;puff++){
        const spread=phase(fire.id,puff+21),shape=phase(fire.id,puff+47);
        positions.setXYZW(i,fire.x+(spread-.5)*.23,profile.originY,fire.z+(shape-.5)*.19,phase(fire.id,puff));
        shapes.setXYZW(i++,profile.breadth*(.55+phase(fire.id,puff+83)*.95),.84,profile.rise*(.8+shape*.35),1);
      }
    }
    this.smoke.geometry.instanceCount=count;this.smoke.visible=count>0;
    if(count){positions.needsUpdate=true;shapes.needsUpdate=true;}
    // Own encoded primitive rows, independent of World and of compact draw
    // slots. Fire selection/birth/retraction is reconciled immediately.
    this.smokeRecords=[];this.smokeDrawn=[];this.visibility=undefined;
    for(let row=0;row<count;row++)this.smokeRecords.push({x:positions.getX(row),y:positions.getY(row),z:positions.getZ(row),seed:positions.getW(row),size:shapes.getX(row),opacityBias:shapes.getY(row),rise:shapes.getZ(row),stretch:shapes.getW(row)});
  }

  /** Refresh only when the camera moves beyond a small guard band, not every
   * RAF. The expanded frustum keeps edge fires resident while panning within
   * that band; the chunk index avoids scanning the whole burning map. */
  setView(camera:THREE.Camera,target:THREE.Vector3):void {
    this.cameraPoint.setFromMatrixPosition(camera.matrixWorld);
    if(!this.group.visible)return;
    const x=camera.projectionMatrix.elements[0]!,y=camera.projectionMatrix.elements[5]!,prior=this.lastView;
    if(this.selectedVersion===this.viewVersion&&prior&&
      Math.hypot(target.x-prior.targetX,target.z-prior.targetZ)<3&&
      Math.hypot(camera.position.x-prior.cameraX,camera.position.y-prior.cameraY,camera.position.z-prior.cameraZ)<5&&
      Math.abs(camera.quaternion.dot(prior.quaternion))>.9975&&
      Math.abs(x-prior.projectionX)<Math.abs(prior.projectionX)*.06&&
      Math.abs(y-prior.projectionY)<Math.abs(prior.projectionY)*.06)return;
    this.lastView={targetX:target.x,targetZ:target.z,cameraX:camera.position.x,cameraY:camera.position.y,cameraZ:camera.position.z,
      quaternion:camera.quaternion.clone(),projectionX:x,projectionY:y};
    this.selectedVersion=this.viewVersion;
    if(!this.fireChunks.length)return;
    camera.updateMatrixWorld();
    this.projection.copy(camera.projectionMatrix);
    this.projection.elements[0]!*=.78;this.projection.elements[5]!*=.78;
    this.viewProjection.multiplyMatrices(this.projection,camera.matrixWorldInverse);
    this.frustum.setFromProjectionMatrix(this.viewProjection, camera.coordinateSystem, camera.reversedDepth);
    const nearest:FireCandidate[]=[];
    for(const chunk of this.fireChunks){
      this.chunkSphere.center.set(chunk.x+7.5,4,chunk.z+7.5);
      this.chunkSphere.radius=23;
      if(!this.frustum.intersectsSphere(this.chunkSphere))continue;
      for(const fire of chunk.fires){
        const profile=groundFireSmokeProfile(fire.size);
        const maxRise=profile.rise*1.15;
        this.firePoint.set(fire.x,profile.originY+maxRise*.5,fire.z);
        this.chunkSphere.center.copy(this.firePoint);
        // Include full strong-wind drift, size variation and billboard corners,
        // not just the central rising column. The 128-source cap still applies.
        this.chunkSphere.radius=Math.hypot(maxRise*.5,maxRise*.84)+profile.breadth*1.73+.25;
        if(!this.frustum.intersectsSphere(this.chunkSphere))continue;
        const dx=fire.x-target.x,dz=fire.z-target.z;
        offerFire(nearest,{fire,distance:dx*dx+dz*dz});
      }
    }
    nearest.sort((a,b)=>a.distance-b.distance||a.fire.id-b.fire.id);
    this.uploadSmoke(nearest.map(item=>item.fire));
  }

  /** Static between adoptions: written once per changed lamp set, drawn
   * whole (a few hundred instances at most), never per frame. */
  private writeLamps(mesh:BoxMesh,base:THREE.BufferGeometry,items:readonly LampGlow[]):void {
    if(items.length>mesh.instanceMatrix.count)mesh.allocate(base,2**Math.ceil(Math.log2(items.length)));
    mesh.activeCount=items.length;
    for(const [i,item] of items.entries()){
      object.position.set(item.x,item.y,item.z);object.rotation.set(item.rx??0,item.ry,0,'YXZ');object.scale.set(item.sx,item.sy,item.sz);object.updateMatrix();
      mesh.setMatrixAt(i,object.matrix);mesh.setColorAt(i,color.setHex(item.color));
    }
    object.rotation.order='XYZ';
    if(items.length){mesh.instanceMatrix.needsUpdate=true;mesh.colorBuffer.needsUpdate=true;mesh.computeBoundingSphere();}
  }

  /** All three shader periods divide 7200, so wrap is invisible on long saves
   * and GPU float precision stays stable after millions of simulation ticks. */
  present(tick:number):void {
    this.tick.value=((tick%7200)+7200)%7200;
    const detail=this.detail;if(!detail)return;
    const glowGeometry=this.glow.geometry;
    if(!glowGeometry.hasAttribute('fxSlot'))glowGeometry.setAttribute('fxSlot',new THREE.InstancedBufferAttribute(new Float32Array(this.glow.instanceMatrix.count),1));
    // Near and middle emitters run the same live shader. Only the membership
    // of the far group changes these two draw streams. In the orthographic
    // view every fixed emitter has the same apparent scale; in perspective
    // classification depends on the exact view-depth plane and projection.
    const mode=!detail.settings.enabled?'all':detail.perspective.value>.5?'perspective':detail.classify(0,0,0)===2?'none':'all';
    const projection=detail.projectionScale.value,far=detail.settings.farPixels,depth=detail.viewDepth.value;
    if(this.visibility!==mode||mode==='perspective'&&
      (this.visibilityProjection!==projection||this.visibilityFarPixels!==far||!this.visibilityDepth.equals(depth))){
      this.projectEmitters(mode,detail);
      this.visibility=mode;
      if(mode==='perspective'){this.visibilityProjection=projection;this.visibilityFarPixels=far;this.visibilityDepth.copy(depth);}
    }
    this.glow.activeCount=this.glowDrawn.length;
    this.smoke.geometry.instanceCount=this.smokeDrawn.length;this.smoke.visible=this.smokeDrawn.length>0;
  }

  private projectEmitters(mode:'all'|'none'|'perspective',detail:AnimationDetail):void {
    if(mode==='none'){this.glowDrawn.length=0;this.smokeDrawn.length=0;return;}
    const glowGeometry=this.glow.geometry;
    const glowSlots=glowGeometry.getAttribute('fxSlot') as THREE.InstancedBufferAttribute;let count=0,dirty=false;
    for(let row=0;row<this.glowRecords.length;row++){
      const item=this.glowRecords[row]!;
      if(mode==='perspective'&&detail.classify(item.x,item.y,item.z)===2)continue;
      if(this.glowDrawn[count]!==row){object.position.set(item.x,item.y,item.z);object.rotation.set(0,item.ry,0);object.scale.set(item.sx,item.sy,item.sz);object.updateMatrix();this.glow.setMatrixAt(count,object.matrix);this.glow.setColorAt(count,color.setHex(item.color));glowSlots.setX(count,row);this.glowDrawn[count]=row;dirty=true;}count++;
    }
    this.glowDrawn.length=count;this.glow.activeCount=count;if(dirty){this.glow.instanceMatrix.needsUpdate=this.glow.colorBuffer.needsUpdate=glowSlots.needsUpdate=true;this.glow.computeBoundingSphere();}
    const geometry=this.smoke.geometry,positions=geometry.getAttribute('smokePosition') as THREE.InstancedBufferAttribute,shapes=geometry.getAttribute('smokeShape') as THREE.InstancedBufferAttribute,slots=geometry.getAttribute('fxSlot') as THREE.InstancedBufferAttribute;count=0;dirty=false;
    for(let row=0;row<this.smokeRecords.length;row++){
      const item=this.smokeRecords[row]!;
      if(mode==='perspective'&&detail.classify(item.x,item.y,item.z)===2)continue;
      if(this.smokeDrawn[count]!==row){positions.setXYZW(count,item.x,item.y,item.z,item.seed);shapes.setXYZW(count,item.size,item.opacityBias,item.rise,item.stretch);slots.setX(count,row);this.smokeDrawn[count]=row;dirty=true;}count++;
    }
    this.smokeDrawn.length=count;if(dirty)positions.needsUpdate=shapes.needsUpdate=slots.needsUpdate=true;
  }
  setWind(strength:number,directionX:number,directionZ:number):void {
    this.windStrength.value=Number.isFinite(strength)?Math.max(0,Math.min(2,strength)):0;
    const length=Math.hypot(directionX,directionZ);
    if(length>0&&Number.isFinite(length))this.windDirection.value.set(directionX/length,directionZ/length);
  }
  setDistant(distant:boolean):void {this.group.visible=!distant;}
  prepareForCompile():()=>void {
    const before={group:this.group.visible,glow:this.glow.activeCount,glowCull:this.glow.frustumCulled,smoke:this.smoke.geometry.instanceCount,smokeVisible:this.smoke.visible};
    const lamps=[this.lampBoxes,this.lampBalls].map(mesh=>({mesh,count:mesh.activeCount,cull:mesh.frustumCulled}));
    this.group.visible=true;
    for(const {mesh,count} of lamps)if(!count){object.position.set(0,-100,0);object.rotation.set(0,0,0);object.scale.set(.001,.001,.001);object.updateMatrix();mesh.setMatrixAt(0,object.matrix);mesh.setColorAt(0,color.setHex(0xffffff));mesh.instanceMatrix.needsUpdate=true;mesh.colorBuffer.needsUpdate=true;mesh.activeCount=1;mesh.frustumCulled=false;}
    if(!before.glow){object.position.set(0,-100,0);object.rotation.set(0,0,0);object.scale.set(.001,.001,.001);object.updateMatrix();this.glow.setMatrixAt(0,object.matrix);this.glow.setColorAt(0,color.setHex(0xffffff));this.glow.instanceMatrix.needsUpdate=true;this.glow.colorBuffer.needsUpdate=true;this.glow.activeCount=1;this.glow.frustumCulled=false;}
    if(!before.smoke){const position=this.smoke.geometry.getAttribute('smokePosition') as THREE.InstancedBufferAttribute,shape=this.smoke.geometry.getAttribute('smokeShape') as THREE.InstancedBufferAttribute;position.setXYZW(0,0,-100,0,0);shape.setXYZW(0,.001,0,0,1);position.needsUpdate=shape.needsUpdate=true;this.smoke.geometry.instanceCount=1;this.smoke.visible=true;}
    return ()=>{for(const {mesh,count,cull} of lamps){mesh.activeCount=count;mesh.frustumCulled=cull;}this.group.visible=before.group;this.glow.activeCount=before.glow;this.glow.frustumCulled=before.glowCull;this.smoke.geometry.instanceCount=before.smoke;this.smoke.visible=before.smokeVisible;};
  }
  dispose():void {this.glowRecords=[];this.smokeRecords=[];this.group.clear();this.glow.dispose();this.lampBoxes.dispose();this.lampBalls.dispose();this.ballBase.dispose();this.lampMaterial.dispose();this.smoke.geometry.dispose();this.boxBase.dispose();this.smokeBase.dispose();this.glowMaterial.dispose();this.smokeMaterial.dispose();}
}
