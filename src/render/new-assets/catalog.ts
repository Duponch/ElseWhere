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
import {isPowerActive} from '../../sim/power-rules';
import {lampColor434,lampDisplayColor434} from '../../sim/advanced-lights-434';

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
}

const bedSheet=(s:Structure)=>bedSheetColor(s);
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
  'fabrication-bench':{build:R.buildFabricationBench,turn:2},
  'drug-lab':{build:R.buildDrugLab,turn:2},
  'stonecutter':{build:R.buildStonecutterTable,turn:2},
  'butcher-table':{build:R.buildButcherTable,turn:2},
  'electric-stove':{build:R.buildElectricStove,turn:2},
  'fueled-stove':{build:R.buildFueledStove,turn:2},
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
  'vitals-monitor':{build:R.buildVitalsMonitor,turn:2},
  'cryptosleep-casket':{build:R.buildCryptosleepCasket},
  'hydroponics-basin':{build:R.buildHydroponicsBasin},
  'deep-drill':{build:R.buildDeepDrill},
  'long-range-scanner':{build:R.buildMineralScanner},
  'electric-smelter':{build:R.buildElectricSmelter,turn:2},
  'orbital-beacon':{build:R.buildTradeBeacon},
  'machining-table':{build:R.buildMachiningTable,turn:2},
  'ground-scanner':{build:R.buildGroundPenetratingScanner},
  'biofuel-refinery':{build:R.buildBiofuelRefinery,turn:2},
  'billiards-table':{build:R.buildBilliardsTable},
  'poker-table':{build:R.buildPokerTable},
  'chess-table':{build:R.buildChessTable},
  'bookcase':{build:R.buildBookcase},
  'double-bed':{build:R.buildDoubleBed},
  'armchair':{build:R.buildArmchair},
  'large-sculpture':{build:R.buildSculptureLarge,stuff:LARGE_SCULPTURE_STONE},
  'grand-sculpture':{build:R.buildSculptureGrand,stuff:GRAND_SCULPTURE_STONE},
  'grave':{build:R.buildGrave,variant:s=>s.grave?.corpseId===undefined?{key:'empty',build:A.buildGraveEmpty}:undefined},
  'firefoam-popper':{build:R.buildFirefoamPopper},
  'passive-cooler':{build:R.buildPassiveCooler},
  'egg-box':{build:R.buildEggBox},
  'column':{build:R.buildColumn,stuff:[0xf2efe6,0xebe8df,0xd8d4ca]},
  // Flames are the fire layer's, animated from the actual fuel.
  'torch-lamp':{build:R.buildTorchLamp,animated:false},
  'campfire':{build:R.buildCampfire,animated:false},
  'solar-generator':{build:R.buildSolarGenerator},
  'heater':{build:R.buildHeater},
  'standing-lamp':{build:R.buildStandingLamp,recolor:{0xfff0b8:lampLight}},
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
export const NEW_MODEL_KINDS:ReadonlySet<Structure['kind']>=new Set(Object.keys(MODELS) as Structure['kind'][]);
/** True when the current asset set draws this structure with a new model. */
export function drawsNewModel(s:Pick<Structure,'kind'>):boolean {
  return currentAssetSet()==='new'&&NEW_MODEL_KINDS.has(s.kind);
}

/** Boxes (furniture batch) and other primitives (shape batch) of every
 * structure drawn with a new model. */
export function newModelParts(world:Pick<World,'structures'>):{boxes:Placement[];shapes:Placement[]} {
  const boxes:Placement[]=[],shapes:Placement[]=[];
  if(currentAssetSet()!=='new')return {boxes,shapes};
  for(const s of world.structures){
    const model=MODELS[s.kind];if(!model)continue;
    const cells=footprintCells(s);let x=0,z=0;for(const c of cells){x+=c.x;z+=c.z;}x/=cells.length;z/=cells.length;
    const start=boxes.length,startShapes=shapes.length;
    const state={stuff:buildingMaterialColor(s.material),stuffColors:stuffSets.get(model),lit:!s.power||(s.kind==='sun-lamp'?true:isPowerActive(s))};
    placeModel(parts(s,model),x,0,z,((s.orientation??0)+(model.turn??0))*Math.PI/2,s.id,state,boxes,shapes);
    if(model.recolor)for(const list of [boxes.slice(start),shapes.slice(startShapes)])for(const p of list){
      const recolor=p.color!==undefined?model.recolor[authoredColor(p)]:undefined;if(recolor)p.color=recolor(s);
    }
  }
  return {boxes,shapes};
}
/** The authored colour survives placement for parts that are not stuff. */
function authoredColor(p:Placement):number {return p.color??0xffffff;}
