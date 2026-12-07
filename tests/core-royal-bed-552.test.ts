import { describe, expect, it } from 'vitest';
import { addGroundMaterial, applyCommand, deserializeWorld, serializeWorld, stepWorld, validateWorld } from '../src/sim/index';
import { COMPLEX_FURNITURE_RESEARCH_COST } from '../src/sim/research';
import { constructionRecipe, requiredMaterial } from '../src/sim/construction-materials';
import { bedComfort, bedRestEffectiveness, FURNITURE_DEFINITIONS, furnitureBeauty } from '../src/sim/furniture-stats';
import { bedHealPerDay, bedImmunityFactor, bedSurgeryFactor } from '../src/sim/hospital-medical-stats';
import { isDoubleBedKind } from '../src/sim/bed-kinds';
import { finishDeconstruction } from '../src/sim/deconstruction';
import { BUILDING_MAP } from '../src/import/rimworld/map-buildings';
import { doubleBedPartsForStructure } from '../src/render/double-bed-parts';
import { constructionPreviewParts } from '../src/render/construction-preview-parts';
import { architectToolAvailable } from '../src/ui/architect-availability';
import { SCHEMA_VERSION, type Pawn, type World } from '../src/sim/types';
import { deconstructionCamp, fixtureBuilding } from './scenarios/deconstruction';
import { asNumberOnly } from './scenarios/old-schema';

const unlock=(w:World)=>{w.research={project:null,points:0,complexFurniture:{points:COMPLEX_FURNITURE_RESEARCH_COST,completedAt:w.tick}};};
function until(w:World,done:()=>boolean,limit:number):void {
  for(let n=0;n<limit&&!done();n++)stepWorld(w);
  expect(done(),JSON.stringify({tick:w.tick,jobs:w.jobs.map(j=>({kind:j.kind,status:j.status,progress:j.progress}))})).toBe(true);
  expect(validateWorld(w)).toEqual([]);
}
const builder=(p:Pawn,level:number)=>{p.skills.construction={level,xp:0,dailyXp:0,passion:0};};

describe('schema 552: the Core royal bed', () => {
  it('takes its numbers from Buildings_Furniture.xml', () => {
    expect(FURNITURE_DEFINITIONS['royal-bed']).toMatchObject({width:2,depth:2,stuff:100,coreWork:50000,constructionSkill:8,research:'complex-furniture',maxHitPoints:200,beauty:75,comfort:.9,restEffectiveness:1.05,quality:true});
    const bed={kind:'royal-bed',material:'wood',quality:'normal'};
    expect([furnitureBeauty(bed),bedComfort(bed),bedRestEffectiveness(bed)]).toEqual([75,.9,1.05]);
    expect([bedImmunityFactor({kind:'royal-bed'}),bedHealPerDay({kind:'royal-bed'}),bedSurgeryFactor({kind:'royal-bed'})]).toEqual([1.07,4,1]);
    expect(isDoubleBedKind('royal-bed')).toBe(true);
    expect(BUILDING_MAP.RoyalBed).toMatchObject({to:{kind:'royal-bed'}});
  });

  it('needs the research, 100 of the stuff, 50 gold and Construction 8, then gives two places', () => {
    const w=deconstructionCamp(2);
    expect(applyCommand(w,{type:'designate',kind:'royal-bed',material:'wood',x:17,z:18}).ok).toBe(false);
    expect(architectToolAvailable(w,'royal-bed')).toBe(false);
    unlock(w);expect(architectToolAvailable(w,'royal-bed')).toBe(true);
    for(const p of w.pawns)builder(p,7);
    addGroundMaterial(w,'wood',75,{x:12,z:16},'wood');addGroundMaterial(w,'wood',25,{x:12,z:17},'wood');addGroundMaterial(w,'gold',50,{x:12,z:18},'gold');
    expect(applyCommand(w,{type:'designate',kind:'royal-bed',material:'wood',x:17,z:18}).ok).toBe(true);
    const job=w.jobs[0]!;
    expect(constructionRecipe(job).ingredients).toEqual([{item:'wood',quantity:100},{item:'gold',quantity:50}]);
    stepWorld(w,400);expect(job.progress).toBe(0);expect(w.structures).toHaveLength(0);
    for(const p of w.pawns)builder(p,20);
    until(w,()=>job.progress>0,3000);
    const copy=deserializeWorld(serializeWorld(w));expect(copy).toEqual(w);
    until(w,()=>w.structures.length===1,20000);
    const bed=w.structures[0]!;expect(bed).toMatchObject({kind:'royal-bed',material:'wood'});expect(bed.quality).toBeDefined();
    expect([requiredMaterial(bed,'wood'),requiredMaterial(bed,'gold')]).toEqual([100,50]);
    const [a,b]=w.pawns as [Pawn,Pawn];
    expect(applyCommand(w,{type:'assign-bed',bedId:bed.id,pawnId:a.id,slot:0}).ok).toBe(true);
    expect(applyCommand(w,{type:'assign-bed',bedId:bed.id,pawnId:b.id,slot:1}).ok).toBe(true);
    expect([a.bedId,a.bedSlot,b.bedId,b.bedSlot]).toEqual([bed.id,0,bed.id,1]);
    expect(deserializeWorld(serializeWorld(w))).toEqual(w);
    expect(applyCommand(w,{type:'designate',kind:'deconstruct',x:17,z:18}).ok).toBe(true);
    expect(finishDeconstruction(w,a,w.jobs[0]!)).toBe(true);expect([a.bedId,b.bedId]).toEqual([null,null]);
    expect(validateWorld(w)).toEqual([]);
  }, 120000);

  it('draws the double bed frame with gold inlays, the same for the ghost', () => {
    const w=deconstructionCamp(2),bed=fixtureBuilding(w,'royal-bed',16,16,1);Object.assign(bed,{material:'wood'});
    const parts=doubleBedPartsForStructure(bed),ghost=constructionPreviewParts(w,[{kind:'royal-bed',x:bed.x,z:bed.z,orientation:1,furniture:bed}]);
    expect(parts.length).toBeGreaterThan(6);expect(parts.some(p=>p.color===0xe3b448)).toBe(true);
    expect(ghost.boxes.length+ghost.rotatedBoxes.length).toBe(parts.length);
  });

  it('keeps a bed obtained without the research, as an imported reward bed', () => {
    for(const kind of ['double-bed','royal-bed'] as const){
      const w=deconstructionCamp(2),bed=fixtureBuilding(w,kind,16,16);Object.assign(bed,{material:'wood'});
      expect(w.research?.complexFurniture?.completedAt).toBeUndefined();
      expect(deserializeWorld(serializeWorld(w))).toEqual(w);
      expect(applyCommand(w,{type:'designate',kind,material:'wood',x:22,z:22}).ok).toBe(false);
    }
  });

  it('migrates 551 by the number only and refuses a royal bed there', () => {
    const w=deconstructionCamp(2);
    expect(deserializeWorld(asNumberOnly(serializeWorld(w),551)).schemaVersion).toBe(SCHEMA_VERSION);
    const bed=fixtureBuilding(w,'royal-bed',16,16);Object.assign(bed,{material:'wood'});
    const raw=JSON.parse(serializeWorld(w)) as {schemaVersion:number};raw.schemaVersion=551;
    expect(()=>deserializeWorld(JSON.stringify(raw))).toThrow();
  });
});
