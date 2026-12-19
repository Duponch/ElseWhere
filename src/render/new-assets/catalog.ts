import * as THREE from 'three/webgpu';
import type {Structure,World} from '../../sim/types';
import {footprintCells} from '../../sim/definitions';
import {buildingMaterialColor} from '../building-material-color';
import {bedSheetColor} from '../bed-sheet-color';
import type {Placement} from '../primitives';
import {currentAssetSet} from '../asset-set';
import {ModelBuilder,placeModel,type ModelPart} from './model-builder';
import * as R from './reference-models';
import * as A from './adapted-models';
import * as C from './created-models';
import * as T from './turret-heads';
import {NEW_PEN_KINDS} from './fence-models';
import {ANCIENT_DECOR_MODELS_628} from './ancient-decor-models-628';
import {ANCIENT_RUIN_KINDS_630} from '../../sim/ancient-decor-data-628';
import {NEW_CONDUIT_KINDS} from './conduit-models';
import {WALL_APPLIANCE_BOTTOM,WALL_APPLIANCE_TOP} from '../wall-appliance';
import {WORLD_SCALE} from '../../world/scale';
import {isPowerActive} from '../../sim/power-rules';
import {sunLampActive} from '../../sim/sun-lamp';
import {lampColor434,lampDisplayColor434} from '../../sim/advanced-lights-434';
import {NEW_MODEL_FRONT,type RoomFacing} from '../room-facing';

/** A new model for an existing structure kind. Models face +z in their own
 * space; `turn` adds quarter turns so the model's footprint matches the
 * game's (x across, z along the structure's direction). */
interface NewModel {
  readonly build:(b:ModelBuilder)=>void;
  readonly turn?:number;
  /** Uniform scale when the reference footprint differs from the game's. */
  readonly scale?:number;
  /** Authored colours replaced from the structure's own state. */
  readonly recolor?:Readonly<Record<number,(s:Structure)=>number>>;
  /** A visible state of the historical model drawn by another model. */
  readonly variant?:(s:Structure)=>{key:string;build:(b:ModelBuilder)=>void}|undefined;
  /** Authored colours that stand for the structure's own material, body
   * colour first (stone columns and sculptures). Wood parts always do. */
  readonly stuff?:readonly number[];
  /** False when the game draws the reference's animated group itself. */
  readonly animated?:false;
  /** Colour of the structure's stuff, when it differs from the default
   * material colour (sandbag cloth keeps the authored bags). */
  readonly dye?:(s:Structure)=>number|undefined;
  /** Not drawn while the walls are cut away (wall appliances). */
  readonly hiddenInCutaway?:true;
  /** Model-space points where the machine effects attach (work glow, smoke). */
  readonly anchors?:Readonly<Record<string,readonly [number,number,number]>>;
}

const bedSheet=(s:Structure)=>bedSheetColor(s);
const WALL=C.wallApplianceModels(WALL_APPLIANCE_BOTTOM,WALL_APPLIANCE_TOP);
/** The reference IED shell, coloured by its charge. */
const IED_SHELL={'ied-high-explosive':0x5c6b48,'ied-incendiary':0xc9592c,'ied-emp':0x3a70a8,'ied-smoke':0x8a9099,'ied-firefoam':0xd9e0e6,'ied-antigrain':0x3b2f52} as const;
/** Marble of the reference sculptures: the actual stuff in the game. */
const LARGE_SCULPTURE_STONE=[0xebe8df,0xf4f1e8] as const;
const GRAND_SCULPTURE_STONE=[0xedeae1,0xf2efe6] as const;
const lampLight=(s:Structure)=>s.lightColor?lampDisplayColor434(lampColor434(s)):0xffdfa0;
/** Only kinds that already had a historical model receive a new one. */
const MODELS:Readonly<Partial<Record<Structure['kind'],NewModel>>>={
  'research-bench':{build:R.buildSimpleResearchBench,turn:2},
  'hi-tech-research-bench':{build:R.buildHiTechResearchBench,turn:2},
  'multi-analyzer':{build:R.buildMultiAnalyzer},
  'comms-console':{build:R.buildCommsConsole,turn:2},
  'fabrication-bench':{build:R.buildFabricationBench,turn:2,anchors:{work:[0,1.08,0.02]}},
  'drug-lab':{build:R.buildDrugLab,turn:2},
  'stonecutter':{build:R.buildStonecutterTable,turn:2},
  'butcher-table':{build:R.buildButcherTable,turn:2},
  'electric-stove':{build:R.buildElectricStove,turn:2,anchors:{work:[-0.95,1.10,-0.14]}},
  'fueled-stove':{build:R.buildFueledStove,turn:2,animated:false,anchors:{work:[-0.46,1.14,0.04],fire:[-0.62,0.38,0.45]}},
  'electric-smithy':{build:R.buildElectricSmithy,turn:2},
  'tailor-bench':{build:R.buildTailoringBench,turn:2},
  'electric-tailor-bench':{build:R.buildTailoringBench,turn:2},
  'art-bench':{build:R.buildSculptingTable,turn:2},
  'brewery':{build:R.buildBrewery,turn:2},
  'fermenting-barrel':{build:R.buildFermentingBarrel},
  'nutrient-paste-dispenser':{build:R.buildNutrientPasteDispenser},
  'bed':{build:R.buildBed,recolor:{0x457096:bedSheet}},
  'table-long':{build:A.buildDiningTableWithoutChairs,turn:1},
  'end-table':{build:R.buildEndTable},
  'dresser':{build:R.buildDresser,turn:1},
  'shelf':{build:R.buildShelf},
  'tube-television':{build:R.buildTubeTV},
  'horseshoes':{build:R.buildHorseshoesPin},
  'hospital-bed':{build:R.buildHospitalBed},
  'vitals-monitor':{build:R.buildVitalsMonitor},
  'cryptosleep-casket':{build:R.buildCryptosleepCasket},
  'hydroponics-basin':{build:R.buildHydroponicsBasin},
  'deep-drill':{build:R.buildDeepDrill},
  'long-range-scanner':{build:R.buildMineralScanner},
  'electric-smelter':{build:R.buildElectricSmelter,turn:2,anchors:{work:[-0.36,1.42,0]}},
  'orbital-beacon':{build:R.buildTradeBeacon},
  'machining-table':{build:R.buildMachiningTable,turn:2,anchors:{work:[-1.02,1.02,0.20]}},
  'ground-scanner':{build:R.buildGroundPenetratingScanner},
  'biofuel-refinery':{build:R.buildBiofuelRefinery,turn:2},
  'billiards-table':{build:R.buildBilliardsTable},
  'poker-table':{build:R.buildPokerTable},
  'chess-table':{build:R.buildChessTable},
  'bookcase':{build:R.buildBookcase},
  'double-bed':{build:R.buildDoubleBed},
  'royal-bed':{build:R.buildRoyalBed},
  'armchair':{build:R.buildArmchair},
  'large-sculpture':{build:R.buildSculptureLarge,stuff:LARGE_SCULPTURE_STONE},
  'grand-sculpture':{build:R.buildSculptureGrand,stuff:GRAND_SCULPTURE_STONE},
  'grave':{build:R.buildGrave,variant:s=>s.grave?.corpseId===undefined?{key:'empty',build:A.buildGraveEmpty}:undefined},
  'firefoam-popper':{build:R.buildFirefoamPopper},
  'passive-cooler':{build:R.buildPassiveCooler},
  'egg-box':{build:R.buildEggBox},
  'column':{build:R.buildColumn,stuff:[0xf2efe6,0xebe8df,0xd8d4ca]},
  // Flames are the fire layer's, animated from the actual fuel.
  'torch-lamp':{build:R.buildTorchLamp,animated:false,anchors:{smoke:[0,1.72,0]}},
  'campfire':{build:R.buildCampfire,animated:false,anchors:{smoke:[0,0.50,0]}},
  'solar-generator':{build:R.buildSolarGenerator},
  'heater':{build:R.buildHeater},
  'standing-lamp':{build:R.buildStandingLamp,recolor:{0xfff0b8:lampLight}},
  // Turret bases; the heads turn in the turret layer (turret-heads.ts).
  'mini-turret':{build:R.buildMiniTurret,animated:false},
  'autocannon-turret':{build:R.buildAutocannonTurret,animated:false},
  'uranium-slug-turret':{build:R.buildUraniumSlugTurret,animated:false},
  'foam-turret':{build:R.buildFoamTurret,animated:false},
  'mortar':{build:T.buildMortarBase},
  // Created in the reference style for kinds the page does not cover.
  'dining-chair':{build:C.buildDiningChair},
  'table':{build:C.buildTable},
  'table-square':{build:C.buildTableSquare},
  'table-large':{build:C.buildTableLarge},
  'couch':{build:C.buildCouch},
  'small-shelf':{build:C.buildSmallShelf},
  'small-bookcase':{build:C.buildSmallBookcase},
  'tool-cabinet':{build:C.buildToolCabinet},
  'flower-pot':{build:C.buildFlowerPot,variant:s=>{
    const plant=s.flower?.plant;if(!plant)return;
    const growth=Math.floor(plant.growth*4)/4,alive=plant.hitPoints>0,rose=plant.species==='rose';
    return {key:`${growth}:${alive}:${rose}`,build:C.flowerPotWithPlant(growth,alive,rose)};
  }},
  'urn':{build:C.buildUrn,stuff:C.MONUMENT_STONE},
  'sarcophagus':{build:C.buildSarcophagus,stuff:C.MONUMENT_STONE},
  'stele-large':{build:C.buildSteleLarge,stuff:C.MONUMENT_STONE},
  'stele-grand':{build:C.buildSteleGrand,stuff:C.MONUMENT_STONE},
  'small-sculpture':{build:C.buildSmallSculpture,stuff:C.MONUMENT_STONE},
  'barricade':{build:C.buildBarricade},
  // Power: the battery's real charge lights its display, the wind layer
  // turns the blades on the raised hub, generators smoke from their stacks.
  'battery':{build:A.buildBatteryWithDisplay,anchors:{gauge0:[0,0.875,0.52],gauge1:[0,0.875,0.33],gauge2:[0,0.875,0.14],gauge3:[0,0.875,-0.05]}},
  'wind-turbine':{build:A.buildWindTurbineMast},
  'wood-generator':{build:R.buildWoodGenerator,animated:false,anchors:{smoke:[-0.30,2.20,-0.46]}},
  'chemfuel-generator':{build:R.buildChemfuelGenerator,anchors:{smoke:[0.68,1.72,-0.58]}},
  'geothermal-generator':{build:R.buildGeothermalGenerator},
  // Reference models fitted to the game's own footprints.
  'animal-bed':{build:R.buildAnimalBed,scale:.52},
  'sun-lamp':{build:R.buildSunLamp},
  'pod-launcher':{build:A.buildPodLauncher},
  'transport-pod':{build:A.buildTransportPodCapsule},
  'psychic-droner-ship-part':{build:R.buildPsychicShipPart,scale:1.9},
  'defoliator-ship-part':{build:R.buildPsychicShipPart,scale:1.9,recolor:{0xc93bff:()=>0x4fd16a,0xff4582:()=>0x9be05a}},
  'spike-trap':{build:A.buildSpikeTrap},
  ...Object.fromEntries((['ied-high-explosive','ied-incendiary','ied-emp','ied-smoke','ied-firefoam','ied-antigrain'] as const).map(kind=>[kind,{build:R.buildIEDTrap,recolor:{0x5c6b48:()=>IED_SHELL[kind]}}])),
  // Wall appliances fill the wall's window and leave with the cut walls.
  'cooler':{build:WALL.cooler,hiddenInCutaway:true},
  'vent':{build:WALL.vent(true),hiddenInCutaway:true,variant:s=>s.vent?.open===false?{key:'closed',build:WALL.vent(false)}:undefined},
  'wall-lamp':{build:C.wallLampModel(WORLD_SCALE.lampHeight+.35),recolor:{[C.WALL_LAMP_BULB]:lampLight}},
  // Cloth is the default; another stuff dyes the bags like the old model.
  'sandbags':{build:C.buildSandbagCell,stuff:C.SANDBAG_CLOTH,dye:s=>s.material&&s.material!=='cloth'?buildingMaterialColor(s.material):undefined},
  'animal-sleeping-spot':{build:C.buildAnimalSleepingSpot},
  'animal-sleeping-box':{build:C.buildAnimalSleepingBox},
  // Second created batch: seats, bedrolls, screens, light, fuel and pumps.
  'stool':{build:C.buildStool},
  'bedroll':{build:C.buildBedroll(1),recolor:{[C.BEDROLL_BORDER]:bedSheet}},
  'double-bedroll':{build:C.buildBedroll(2),recolor:{[C.BEDROLL_BORDER]:bedSheet}},
  'flood-light':{build:C.buildFloodLight,recolor:{[C.FLOOD_LIGHT_GLASS]:lampLight}},
  'power-switch':{build:C.buildPowerSwitch(true),variant:s=>s.power?.switchOn===false?{key:'open',build:C.buildPowerSwitch(false)}:undefined},
  'hopper':{build:C.buildHopper},
  'flatscreen-television':{build:C.buildFlatscreenTV},
  'megascreen-television':{build:C.buildMegascreenTV},
  'telescope':{build:C.buildTelescope},
  // Embers follow the smithy's real fuel; the hatch glows while powered.
  'fueled-smithy':{build:C.buildFueledSmithy(true),turn:2,variant:s=>s.fuel?.ticks?undefined:{key:'empty',build:C.buildFueledSmithy(false)}},
  'electric-crematorium':{build:C.buildCrematorium,turn:2,stuff:[C.CREMATORIUM_BODY,0x9a958f],anchors:{hatch:[0,0.68,0.88],smoke:[0.92,2.18,-0.40]}},
  'wall-torch':{build:C.buildWallTorch(WORLD_SCALE.lampHeight+.35,true),variant:s=>s.fuel?.ticks?undefined:{key:'out',build:C.buildWallTorch(WORLD_SCALE.lampHeight+.35,false)}},
  'moisture-pump':{build:C.buildMoisturePump},
  // Ship parts in the reference ship's palette; the reactor core shows the
  // reactor's real phase, the engine keeps no flame before launch.
  'ship-reactor':{build:A.buildShipReactor6x7('idle'),variant:s=>{const phase=s.shipReactor275?.state;return phase?{key:phase,build:A.buildShipReactor6x7(phase)}:undefined;}},
  'ship-engine':{build:R.buildShipEngine,turn:2,animated:false},
  'ship-beam':{build:C.buildShipBeam},
  'ship-computer':{build:R.buildShipComputerCore},
  'ship-sensors':{build:C.buildShipSensors},
  'ship-cryptosleep-casket':{build:R.buildCryptosleepCasket},
  // Ruins and impacts found on the map.
  'snowman':{build:C.buildSnowman},
  // Schema 641: special buildings of Core, original models.
  'psychic-emanator':{build:C.buildPsychicEmanator},
  'vanometric-power-cell':{build:C.buildVanometricPowerCell},
  'infinite-chemreactor':{build:C.buildInfiniteChemreactor},
  'crater-small':{build:C.buildCrater(2)},
  'crater-medium':{build:C.buildCrater(3)},
  'crater-large':{build:C.buildCrater(5)},
  'ship-chunk':{build:C.buildShipChunk},
  'ancient-cryptosleep-casket':{build:C.buildAncientCasket},
  'ancient-road-barrier':{build:C.buildRoadBarrier},
  'ancient-road-lamp':{build:C.buildRoadLamp},
  // Schema 628: the ruined Ancient* buildings, one procedure per family.
  ...Object.fromEntries(ANCIENT_RUIN_KINDS_630.map(kind=>[kind,{build:ANCIENT_DECOR_MODELS_628[kind]}])),
  'watermill-generator':{build:C.buildWatermill},
  'rocket-swarm-turret':{build:C.buildRocketSwarmLauncher},
  'hoopstone-ring':{build:C.buildHoopstoneRing},
  'game-of-ur-board':{build:C.buildGameOfUr},
  // Spots: markers on the ground, the sleeping ropes in the owner's colour.
  'sleeping-spot':{build:C.buildSleepingSpot(1,false),recolor:{[C.SPOT_ROPE]:bedSheet},variant:s=>s.medical?{key:'medical',build:C.buildSleepingSpot(1,true)}:undefined},
  'double-sleeping-spot':{build:C.buildSleepingSpot(2,false),recolor:{[C.SPOT_ROPE]:bedSheet}},
  'crafting-spot':{build:C.buildWorkSpot(false)},
  'butcher-spot':{build:C.buildWorkSpot(true)},
  'party-spot':{build:C.buildPartySpot},
  'marriage-spot':{build:C.buildMarriageSpot},
  'caravan-packing-spot':{build:C.buildCaravanPackingSpot},
  // A mechanoid drop pod: the transport capsule in dark steel, red lights.
  'active-mech-drop-pod':{build:A.buildTransportPodCapsule,recolor:{0xdce4eb:()=>0x5c6370,0xc94238:()=>0x3a3f47,0x62f2ff:()=>0xff4c42}},
};

const compiled=new Map<string,readonly ModelPart[]>();
function parts(s:Structure,model:NewModel):readonly ModelPart[] {
  const variant=model.variant?.(s),key=variant?`${s.kind}:${variant.key}`:s.kind;
  let result=compiled.get(key);
  if(!result){
    const b=new ModelBuilder([0,0,0],model.animated!==false);(variant?.build??model.build)(b);
    const s=model.scale??1;
    result=s!==1?b.parts.map(p=>({...p,matrix:p.matrix.clone().premultiply(new THREE.Matrix4().makeScale(s,s,s))})):b.parts;
    compiled.set(key,result);
  }
  return result;
}

const stuffSets=new Map<NewModel,ReadonlySet<number>>(Object.values(MODELS).filter(m=>m.stuff).map(m=>[m,new Set(m.stuff)]));
/** Every kind with a new model: static ones here, fences linked to their
 * neighbours in fence-models.ts. */
export const NEW_MODEL_KINDS:ReadonlySet<Structure['kind']>=new Set([...Object.keys(MODELS) as Structure['kind'][],...NEW_PEN_KINDS,...NEW_CONDUIT_KINDS]);
/** True when the current asset set draws this structure with a new model. */
export function drawsNewModel(s:Pick<Structure,'kind'>):boolean {
  return currentAssetSet()==='new'&&NEW_MODEL_KINDS.has(s.kind);
}

/** Boxes (furniture batch) and other primitives (shape batch) of every
 * structure drawn with a new model. */
export function newModelParts(world:Pick<World,'structures'>,cutaway=false,facing?:RoomFacing):{boxes:Placement[];shapes:Placement[]} {
  const boxes:Placement[]=[],shapes:Placement[]=[];
  if(currentAssetSet()!=='new')return {boxes,shapes};
  for(const s of world.structures){
    const model=MODELS[s.kind];if(!model||cutaway&&model.hiddenInCutaway)continue;
    const cells=footprintCells(s);let x=0,z=0;for(const c of cells){x+=c.x;z+=c.z;}x/=cells.length;z/=cells.length;
    const start=boxes.length,startShapes=shapes.length;
    const lit=s.kind==='sun-lamp'?'tick' in world&&sunLampActive(world as World,s):!s.power||isPowerActive(s);
    const state={stuff:model.dye?model.dye(s):buildingMaterialColor(s.material),stuffColors:stuffSets.get(model),lit};
    // A heater, sculpture, pump or flood light turns its front towards the room.
    placeModel(parts(s,model),x,0,z,((s.orientation??0)+(model.turn??0)+(facing?.turn(s,NEW_MODEL_FRONT)??0))*Math.PI/2,s.id,state,boxes,shapes);
    if(model.recolor)for(const list of [boxes.slice(start),shapes.slice(startShapes)])for(const p of list){
      const recolor=p.color!==undefined?model.recolor[authoredColor(p)]:undefined;if(recolor)p.color=recolor(s);
    }
  }
  return {boxes,shapes};
}
/** World position of a named effect anchor of the structure's new model, or
 * undefined when the structure keeps its historical model (or the model has
 * no such anchor): the effect then keeps its historical position. */
export function newModelAnchor(s:Structure,name:string):{x:number;y:number;z:number;ry:number}|undefined {
  if(!drawsNewModel(s))return;
  const model=MODELS[s.kind],anchor=model?.anchors?.[name];if(!model||!anchor)return;
  const cells=footprintCells(s);let x=0,z=0;for(const c of cells){x+=c.x;z+=c.z;}x/=cells.length;z/=cells.length;
  const ry=((s.orientation??0)+(model.turn??0))*Math.PI/2,c=Math.cos(ry),n=Math.sin(ry),[ax,ay,az]=anchor;
  // Same rotation as the model (Three's Y rotation of the local point).
  return {x:x+ax*c+az*n,y:ay,z:z-ax*n+az*c,ry};
}
/** The authored colour survives placement for parts that are not stuff. */
function authoredColor(p:Placement):number {return p.color??0xffffff;}
