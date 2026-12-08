import {readFileSync} from 'node:fs';
import {expect,it} from 'vitest';
import {huntingCamp} from './scenarios/hunting';
import {deconstructionCamp} from './scenarios/deconstruction';
import {animalRescueCamp} from './helpers/animal-rescue-v310';
import {applyCommand,stepWorld} from '../src/sim/engine';
import {serializeWorld,deserializeWorld,validateWorld} from '../src/sim/serialization';
import {animalSpotAvailable,animalRestingSpot,releaseAnimalSpotBindings} from '../src/sim/animal-rest';
import {advanceAnimalHealth,animalBody} from '../src/sim/wildlife-health';
import {createAnimalMedicalRecord256} from '../src/sim/animal-clinical-age-v256';
import {addResolvedInjury} from '../src/sim/injury-state';
import {animalBodySize,animalNutritionMax,adultAgeTicks} from '../src/sim/animal-life';
import {animalBedFits440,validateAnimalBeds440} from '../src/sim/animal-beds-440';
import {constructionRecipe,constructionMaterials,validConstructionMaterial} from '../src/sim/construction-materials';
import {bedRestEffectiveness} from '../src/sim/furniture-stats';
import {coreNeedPulseAt} from './scenarios/needs-cadence.ts';
import {structureMaxHp,structureFlammability} from '../src/sim/thing-damage-rules';
import {canStandAt,FURNITURE_TRAVEL} from '../src/sim/furniture-travel';
import {animalSleepingSpotParts} from '../src/render/animal-sleeping-spot-parts';
import {groupPackedMassGrams258} from '../src/sim/group-freight-mass-258';
import {addMaterial,refreshStock} from '../src/sim/materials';
import {readRwsSave,readThing} from '../src/import/rimworld/rws-save';
import {parseXml} from '../src/import/rimworld/xml';
import {convertRwsSave} from '../src/import/rimworld/convert';
import type {World,Structure} from '../src/sim/types';

/** Declared prepared native scene; sleeping/ownership/physical travel happen in the engine. */
function camp(kind:Structure['kind']='animal-bed'){
 const w=huntingCamp(),p=w.pawns[0]!,a=w.wildlife!.animals[0]!;
 w.pawns=[p];w.piles=[];w.structures=[];w.resources=[];w.stockpiles=[];w.growingZones=[];
 for(const key of Object.keys(p.priorities) as (keyof typeof p.priorities)[])p.priorities[key]=0;
 Object.assign(p,{x:4,z:4});Object.assign(a,{x:12,z:8,path:[],nextDecision:w.tick,food:animalNutritionMax(a)*.99,rest:.2,state:'idle'});delete a.motion;
 a.domestic={since:w.tick,care:'herbal',tameness:5,nextDecay:w.tick+45000,lastTraining:w.tick};
 const bed:Structure={id:w.nextId++,kind,x:14,z:8,orientation:0,footprint:'standard',...(kind==='animal-sleeping-spot'?{}:{material:kind==='animal-bed'?'cloth':'wood',quality:'normal'})};w.structures.push(bed);refreshStock(w);
 expect(validateWorld(w)).toEqual([]);return {w,p,a,bed};
}
function until(w:World,predicate:()=>boolean,max=180){for(let i=0;i<max&&!predicate();i++)stepWorld(w,1);expect(predicate()).toBe(true);}

it('uses Core costs, stuff, work, pass-through flags, hit points and packed masses',()=>{
 expect(constructionRecipe({kind:'animal-sleeping-box',material:'wood'})).toMatchObject({ingredients:[{item:'wood',quantity:25}],coreWork:126,work:13});
 expect(constructionRecipe({kind:'animal-sleeping-box',material:'gold'})).toMatchObject({ingredients:[{item:'gold',quantity:250}],coreWork:162});
 expect(constructionRecipe({kind:'animal-bed',material:'cloth'})).toMatchObject({ingredients:[{item:'cloth',quantity:40}],coreWork:400,work:40});
 expect(constructionMaterials('animal-sleeping-box')).toContain('uranium');expect(constructionMaterials('animal-bed')).toContain('devilstrand');
 expect(validConstructionMaterial('animal-bed','wood')).toBe(false);expect(validConstructionMaterial('animal-sleeping-box','cloth')).toBe(false);
 expect(validConstructionMaterial('animal-bed','cloth',439)).toBe(false);
 expect(FURNITURE_TRAVEL['animal-sleeping-box']).toEqual({delay:1.4,stand:false,repeat:true});
 const {w,bed}=camp();expect(structureMaxHp(bed)).toBe(140);expect(structureMaxHp({...bed,material:'heavy-fur'})).toBe(210);expect(structureFlammability(bed)).toBe(1.2);
 expect(groupPackedMassGrams258({building:bed,owner:{type:'ground',x:3,z:3}},w.schemaVersion)).toBe(5000);
 expect(structureMaxHp({...bed,kind:'animal-sleeping-box',material:'wood'})).toBe(49);
});

it.each(['animal-sleeping-box','animal-bed'] as const)('builds %s using a real material delivery and saves its construction',kind=>{
 const w=deconstructionCamp(),p=w.pawns[0]!,material=kind==='animal-bed'?'cloth':'wood';
 p.skills.construction.level=20;addMaterial(w,material==='wood'?'wood':'textile',60,{type:'ground',x:p.x,z:p.z+1},material);refreshStock(w);
 expect(applyCommand(w,{type:'designate',kind,material,x:17,z:16,orientation:1}).ok).toBe(false);
 expect(applyCommand(w,{type:'designate',kind,material,x:17,z:16,orientation:0}).ok).toBe(true);
 expect(w.structures.some(s=>s.kind===kind)).toBe(false);expect(w.jobs.some(j=>j.kind===kind)).toBe(true);
 expect(deserializeWorld(serializeWorld(w))).toEqual(w);
 until(w,()=>w.structures.some(s=>s.kind===kind),500);const b=w.structures.find(s=>s.kind===kind)!;
 expect(b.material).toBe(material);expect(b.quality).toBeDefined();expect(validateWorld(w)).toEqual([]);
});

it.each(['animal-sleeping-box','animal-bed'] as const)('walks onto %s to sleep while ordinary standing stays forbidden; reservations survive reload',kind=>{
 const {w,a,bed}=camp(kind);expect(canStandAt(w,bed)).toBe(false);expect(animalSpotAvailable(w,bed,a)).toBe(true);
 until(w,()=>a.animalRest?.phase==='travel');expect(a.domestic!.bedId).toBe(bed.id);
 expect(deserializeWorld(serializeWorld(w))).toEqual(w);until(w,()=>a.animalRest?.phase==='sleep');
 expect({x:a.x,z:a.z}).toEqual({x:bed.x,z:bed.z});expect(animalRestingSpot(w,a)).toBe(bed);
 const initial=a.rest,gain=.0003809524*bedRestEffectiveness(bed)*15;
 for(let n=0;n<15;n++){
  const rest=a.rest;stepWorld(w,1);
  expect(a.rest-rest).toBeCloseTo(coreNeedPulseAt(a.id,w.tick)?gain:0,10);
 }
 expect(a.rest-initial).toBeCloseTo(gain,10);
 const other=structuredClone(a);other.id=w.nextId++;other.x=18;delete other.animalRest;delete other.domestic!.bedId;delete other.mapBed;w.wildlife!.animals.push(other);
 expect(animalSpotAvailable(w,bed,other)).toBe(false);expect(validateWorld(w)).toEqual([]);expect(deserializeWorld(serializeWorld(w))).toEqual(w);
 const pos={x:a.x,z:a.z};releaseAnimalSpotBindings(w,bed.id);expect(a.domestic!.bedId).toBeUndefined();expect(a.animalRest).toBeUndefined();expect({x:a.x,z:a.z}).toEqual(pos);
});

it('a sick animal recovers at its own clinical rate while occupying the bed',()=>{
 const {w,a,bed}=camp();
 until(w,()=>a.animalRest?.phase==='sleep');
 a.health=createAnimalMedicalRecord256(w,a);
 addResolvedInjury(a.health,'heart','bruise',5000,()=>.999999);
 const before=a.rest;
 until(w,()=>coreNeedPulseAt(a.id,w.tick)&&a.rest!==before,16);
 expect(animalRestingSpot(w,a)).toBe(bed);
 const {bloodPumping}=animalBody(a).capacities;
 expect(bloodPumping).toBeLessThan(1);
 expect(a.rest-before).toBeCloseTo(.0003809524*15*(1-.3*(1-bloodPumping)),12);
 const saved=serializeWorld(w);expect(serializeWorld(deserializeWorld(saved))).toBe(saved);
});

it('admits a fox at the exact float .55 limit, rejects a large animal and allows the padded bed for every size',()=>{
 const {w,a,bed}=camp('animal-sleeping-box');a.species='red-fox';a.ageTicks=adultAgeTicks('red-fox');
 expect(animalBodySize(a)).toBeCloseTo(.55);expect(animalBedFits440(bed,a)).toBe(true);
 a.species='muffalo';a.ageTicks=adultAgeTicks('muffalo');expect(animalBedFits440(bed,a)).toBe(false);expect(animalSpotAvailable(w,bed,a)).toBe(false);
 expect(animalBedFits440({...bed,kind:'animal-bed'},a)).toBe(true);
});

it('rescue carries the original large patient onto the actual medical animal bed',()=>{
 const {world:w,animalId,doctorId,medicalSpot}=animalRescueCamp(),a=w.wildlife!.animals.find(a=>a.id===animalId)!,p=w.pawns.find(p=>p.id===doctorId)!;
 p.priorities.doctor=1;const bed:Structure={id:w.nextId++,kind:'animal-bed',...medicalSpot,orientation:0,footprint:'standard',material:'cloth',quality:'normal',medical:true};w.structures.push(bed);
 expect(applyCommand(w,{type:'order-animal-rescue',pawnId:p.id,animalId}).ok).toBe(true);until(w,()=>p.animalRescue?.phase==='carry',500);
 expect(deserializeWorld(serializeWorld(w))).toEqual(w);until(w,()=>a.animalRest?.phase==='sleep',500);
 expect(animalRestingSpot(w,a)).toBe(bed);expect(a.domestic!.bedId).toBeUndefined();expect(validateWorld(w)).toEqual([]);
});

it('rejects future, rotated, oversized, invalid-quality and prisoner beds at strict read boundaries',()=>{
 const {w,a,bed}=camp('animal-sleeping-box');
 for(const change of [(b:Structure)=>b.orientation=1,(b:Structure)=>b.quality='bad' as never,(b:Structure)=>b.prisoner=true]){
  const bad=structuredClone(w);change(bad.structures[0]!);expect(validateWorld(bad).length).toBeGreaterThan(0);expect(()=>deserializeWorld(JSON.stringify(bad))).toThrow();
 }
 const bad=structuredClone(w);bad.structures[0]!.orientation=2;expect(validateAnimalBeds440(bad,bad.schemaVersion).length).toBeGreaterThan(0);
 expect(validateAnimalBeds440(w,439).length).toBeGreaterThan(0);
 const current=w.wildlife!.animals[0]!;Object.assign(current,{species:'muffalo',ageTicks:adultAgeTicks('muffalo'),x:w.structures[0]!.x,z:w.structures[0]!.z,state:'sleeping',path:[],animalRest:{spotId:w.structures[0]!.id,phase:'sleep'}});current.domestic!.bedId=w.structures[0]!.id;
 expect(validateWorld(w).length).toBeGreaterThan(0);
});

it('imports Core box and bed with their original material, quality and medical role, and draws distinct resident parts',()=>{
 const save=readRwsSave(readFileSync('tests/fixtures/rws/petite-colonie.rws','utf8')),map=save.maps[0]!;
 for(const [def,id,x,stuff] of [['AnimalSleepingBox','AnimalSleepingBox901',13,'Gold'],['AnimalBed','AnimalBed902',15,'Cloth']] as const)
  map.things.push(readThing(parseXml(`<thing Class="Building_Bed"><def>${def}</def><id>${id}</id><pos>(${x},0,13)</pos><stuff>${stuff}</stuff><medical>True</medical><quality>Good</quality></thing>`)));
 const result=convertRwsSave(save),w=result.world;
 const box=w.structures.find(s=>s.kind==='animal-sleeping-box')!,bed=w.structures.find(s=>s.kind==='animal-bed')!;
 expect(box).toMatchObject({material:'gold',medical:true,orientation:0,quality:'good'});expect(bed).toMatchObject({material:'cloth',medical:true,orientation:0,quality:'good'});
 expect(validateWorld(w)).toEqual([]);expect(deserializeWorld(serializeWorld(w))).toEqual(w);
 const parts=animalSleepingSpotParts(w);expect(parts.filter(p=>p.targetId===box.id).length).toBeGreaterThan(parts.filter(p=>p.targetId===bed.id).length);
 expect(parts.some(p=>p.targetId===box.id&&(p.sy??0)>=.3)).toBe(true);
});

it('applies the Core bed healing bonus only for the stationary original patient in furniture',()=>{
 const fixture=animalRescueCamp(),base=fixture.world,patient=base.wildlife!.animals.find(a=>a.id===fixture.animalId)!;
 const cases=['animal-sleeping-spot','animal-bed'] as const,results:number[]=[];
 for(const kind of cases){
  const w=structuredClone(base),a=w.wildlife!.animals.find(a=>a.id===patient.id)!;
  const b:Structure={id:w.nextId++,kind,x:a.x,z:a.z,orientation:0,footprint:'standard',medical:true,...kind==='animal-bed'?{material:'cloth' as const,quality:'normal' as const}:{}};w.structures.push(b);a.animalRest={spotId:b.id,phase:'sleep'};
  for(let n=0;n<65;n++){w.tick++;advanceAnimalHealth(w,a);}
  results.push(a.health!.injuries.reduce((sum,i)=>sum+i.severity,0));
 }
 expect(results[1]).toBeLessThan(results[0]!);
});
