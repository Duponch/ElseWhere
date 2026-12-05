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
}

const bedSheet=(s:Structure)=>bedSheetColor(s);
/** Only kinds that already had a historical model receive a new one. */
const MODELS:Readonly<Partial<Record<Structure['kind'],NewModel>>>={
  'research-bench':{build:R.buildSimpleResearchBench},
  'hi-tech-research-bench':{build:R.buildHiTechResearchBench},
  'multi-analyzer':{build:R.buildMultiAnalyzer},
  'comms-console':{build:R.buildCommsConsole},
  'fabrication-bench':{build:R.buildFabricationBench},
  'drug-lab':{build:R.buildDrugLab},
  'stonecutter':{build:R.buildStonecutterTable},
  'butcher-table':{build:R.buildButcherTable},
  'electric-stove':{build:R.buildElectricStove},
  'fueled-stove':{build:R.buildFueledStove},
  'electric-smithy':{build:R.buildElectricSmithy},
  'tailor-bench':{build:R.buildTailoringBench},
  'electric-tailor-bench':{build:R.buildTailoringBench},
  'art-bench':{build:R.buildSculptingTable},
  'brewery':{build:R.buildBrewery},
  'fermenting-barrel':{build:R.buildFermentingBarrel},
  'nutrient-paste-dispenser':{build:R.buildNutrientPasteDispenser},
  'bed':{build:R.buildBed,recolor:{0x457096:bedSheet}},
  'table-long':{build:A.buildDiningTableWithoutChairs,turn:1},
  'end-table':{build:R.buildEndTable},
  'dresser':{build:R.buildDresser},
  'shelf':{build:R.buildShelf},
  'tube-television':{build:R.buildTubeTV},
  'horseshoes':{build:R.buildHorseshoesPin},
  'hospital-bed':{build:R.buildHospitalBed},
  'vitals-monitor':{build:R.buildVitalsMonitor},
  'cryptosleep-casket':{build:R.buildCryptosleepCasket},
  'hydroponics-basin':{build:R.buildHydroponicsBasin},
  'deep-drill':{build:R.buildDeepDrill},
  'long-range-scanner':{build:R.buildMineralScanner},
  'electric-smelter':{build:R.buildElectricSmelter},
  'orbital-beacon':{build:R.buildTradeBeacon},
  'machining-table':{build:R.buildMachiningTable},
  'ground-scanner':{build:R.buildGroundPenetratingScanner},
  'biofuel-refinery':{build:R.buildBiofuelRefinery},
  'billiards-table':{build:R.buildBilliardsTable},
  'poker-table':{build:R.buildPokerTable},
  'chess-table':{build:R.buildChessTable},
  'bookcase':{build:R.buildBookcase},
  'double-bed':{build:R.buildDoubleBed},
  'armchair':{build:R.buildArmchair},
  'large-sculpture':{build:R.buildSculptureLarge},
  'grand-sculpture':{build:R.buildSculptureGrand},
  'grave':{build:R.buildGrave},
  'firefoam-popper':{build:R.buildFirefoamPopper},
  'passive-cooler':{build:R.buildPassiveCooler},
  'egg-box':{build:R.buildEggBox},
  'column':{build:R.buildColumn},
  'torch-lamp':{build:R.buildTorchLamp},
};

const compiled=new Map<Structure['kind'],readonly ModelPart[]>();
function parts(kind:Structure['kind'],model:NewModel):readonly ModelPart[] {
  let result=compiled.get(kind);
  if(!result){
    const b=new ModelBuilder();model.build(b);
    const s=model.scale??1;
    result=s!==1?b.parts.map(p=>({...p,matrix:p.matrix.clone().premultiply(new THREE.Matrix4().makeScale(s,s,s))})):b.parts;
    compiled.set(kind,result);
  }
  return result;
}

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
    placeModel(parts(s.kind,model),x,0,z,((s.orientation??0)+(model.turn??0))*Math.PI/2,s.id,buildingMaterialColor(s.material),boxes,shapes);
    if(model.recolor)for(const list of [boxes.slice(start),shapes.slice(startShapes)])for(const p of list){
      const recolor=p.color!==undefined?model.recolor[authoredColor(p)]:undefined;if(recolor)p.color=recolor(s);
    }
  }
  return {boxes,shapes};
}
/** The authored colour survives placement for parts that are not stuff. */
function authoredColor(p:Placement):number {return p.color??0xffffff;}
