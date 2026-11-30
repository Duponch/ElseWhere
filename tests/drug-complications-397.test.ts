import {expect,test} from 'vitest';
import {advanceCoreDrugs395} from '../src/sim/drug-clinical-395.ts';
import {chemicalDamageOffsets397,recordChemicalDamage397,removeChemicalDamageWithin397} from '../src/sim/drug-complications-397.ts';
import {groupPawnInterval256} from '../src/sim/group-core-cadence-256.ts';
import {assessMedical,createMedicalRecord} from '../src/sim/injury-state.ts';
import {deserializeWorld,serializeWorld} from '../src/sim/serialization.ts';
import {deconstructionCamp} from './scenarios/deconstruction.ts';

function clinicalInterval(h:ReturnType<typeof createMedicalRecord>,after=0):number {
  let core=after+1;
  while(!groupPawnInterval256(1,core,60,1))core++;
  h.tick=Math.ceil(core/10);
  advanceCoreDrugs395(h,core-1,core,1,false,()=>0);
  return core;
}

test('Core risk thresholds gate lasting kidney and brain damage without transient highs',()=>{
  const h=createMedicalRecord(0);
  h.drugs395={tolerance:{psychite:Math.fround(.45)}};
  const at=clinicalInterval(h);
  expect(h.drugs395.chemicalDamage397).toBeUndefined();
  h.drugs395.tolerance={psychite:.5,'go-juice':.5,'wake-up':.5};
  const before=assessMedical(h);
  clinicalInterval(h,at);
  expect(chemicalDamageOffsets397(h)).toEqual([{part:'brain',offset:-.5},{part:'left-kidney',offset:-.8},{part:'right-kidney',offset:-.8}]);
  const after=assessMedical(h);
  expect(after.capacities.bloodFiltration).toBeLessThan(before.capacities.bloodFiltration);
  expect(after.capacities.consciousness).toBeLessThan(before.capacities.consciousness);
  delete h.drugs395.tolerance;
  clinicalInterval(h,at+100);
  expect(h.drugs395.chemicalDamage397).toBe(7);
});

test('smokeleaf selects two lungs for asthma and limits carcinoma to lung tissue',()=>{
  const h=createMedicalRecord(0);
  h.drugs395={tolerance:{smokeleaf:.5}};
  clinicalInterval(h);
  const conditions=h.animalAgeConditions!.cases;
  expect(conditions.filter(c=>c.kind==='Asthma').map(c=>c.part).sort()).toEqual(['left-lung','right-lung']);
  expect(conditions.filter(c=>c.kind==='Carcinoma')).toMatchObject([{part:expect.stringMatching(/lung$/)}]);
  expect(conditions.some(c=>c.kind==='Dementia')).toBe(false);
});

test('permanent damage survives reload and follows the actual loss of its organ',()=>{
  const w=deconstructionCamp(),h=w.pawns[0]!.health??=createMedicalRecord(w.tick);
  expect(recordChemicalDamage397(h,'ChemicalDamageSevere','liver')).toBe(false);
  expect(recordChemicalDamage397(h,'ChemicalDamageSevere','right-kidney')).toBe(true);
  const restored=deserializeWorld(serializeWorld(w)),loaded=restored.pawns[0]!.health!;
  expect(chemicalDamageOffsets397(loaded)).toEqual([{part:'right-kidney',offset:-.8}]);
  removeChemicalDamageWithin397(loaded,'right-kidney');
  expect(chemicalDamageOffsets397(loaded)).toEqual([]);
});
