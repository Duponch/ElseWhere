import {describe,expect,it} from 'vitest';
import {applyCommand,stepWorld} from '../src/sim/engine.ts';
import {addGroundMaterial,reservedSource} from '../src/sim/materials.ts';
import {afterResurrection417,advanceResurrectionEffects417} from '../src/sim/resurrection-effects-417.ts';
import {RESURRECTION_SERUM_417} from '../src/sim/resurrection-content-417.ts';
import {UTILITY_APPAREL_SCHEMA_416} from '../src/sim/utility-apparel-content-416.ts';
import {addResolvedInjury,createMedicalRecord,assessMedical} from '../src/sim/injury-state.ts';
import {createAnimalMedicalRecord256} from '../src/sim/animal-clinical-age-v256.ts';
import {deserializeWorld,serializeWorld,validateWorld} from '../src/sim/serialization.ts';
import {SCHEMA_VERSION} from '../src/sim/types.ts';
import {reconcileAnimalHealth} from '../src/sim/wildlife-health.ts';
import {animalHaulingCamp459} from './scenarios/animal-hauling-v459.ts';
import {controlledInjury,medicalCamp} from './scenarios/health.ts';

function scene() {
  const world=medicalCamp(2),[doctor,person]=world.pawns as [typeof world.pawns[number],typeof world.pawns[number]];
  world.structures=[];world.resources=[];world.piles=[];
  Object.assign(doctor,{x:8,z:8});Object.assign(person,{x:9,z:8});
  controlledInjury(world,person,'heart',1000000,'cut');
  expect(person.state).toBe('dead');
  stepWorld(world);
  const corpse=world.piles.find(p=>p.humanCorpse?.pawnId===person.id)!;
  expect(corpse).toBeDefined();
  addGroundMaterial(world,'artifact',2,{x:7,z:8},RESURRECTION_SERUM_417);
  const serum=world.piles.find(p=>p.item===RESURRECTION_SERUM_417)!;
  return {world,doctor,person,corpse,serum,order:{type:'utility-use' as const,pawnId:doctor.id,itemId:serum.id,targetId:corpse.id}};
}

describe('Core resurrector serum',()=>{
  it('reserves the source and corpse, restores the same person, and consumes only one dose after work',()=>{
    const {world,doctor,person,corpse,serum,order}=scene();
    expect(applyCommand(world,order)).toMatchObject({ok:true});
    expect(reservedSource(world,corpse.id)).toBe(1);
    expect(reservedSource(world,serum.id)).toBe(1);
    stepWorld(world,10);
    expect(person.state).toBe('dead');
    const loaded=deserializeWorld(serializeWorld(world));
    const revived=loaded.pawns.find(p=>p.id===person.id)!;
    for(let i=0;i<80&&loaded.pawns.find(p=>p.id===doctor.id)?.utilityApparelJob416;i++)stepWorld(loaded);
    expect(revived.health?.death).toBeUndefined();
    expect(revived.health?.resurrection417?.sicknessUntil).toBeGreaterThan(loaded.tick+8000);
    expect(revived.body).toBeUndefined();
    expect(loaded.piles.find(p=>p.id===corpse.id)).toBeUndefined();
    expect(loaded.piles.filter(p=>p.item===RESURRECTION_SERUM_417).map(p=>p.quantity)).toEqual([1]);
    expect(validateWorld(loaded)).toEqual([]);
  });
  it('refuses dessicated corpses and rejects the item in the strictly validated previous schema',()=>{
    const {world,corpse,order}=scene();
    const fresh=corpse.rot;
    corpse.rot={progress:30000,atTick:world.tick};
    expect(applyCommand(world,order).ok).toBe(false);
    corpse.rot=fresh;
    const raw=serializeWorld(world);
    expect(()=>deserializeWorld(raw.replace(`"schemaVersion":${SCHEMA_VERSION}`,`"schemaVersion":${UTILITY_APPAREL_SCHEMA_416}`))).toThrow(/historical|416/);
  });
  it('applies the movement penalty and clears the timed sickness on its own clinical clock',()=>{
    const record=createMedicalRecord(100);
    afterResurrection417(record,0,()=>.9);
    expect(assessMedical(record).capacities.moving).toBe(.1);
    expect(record.resurrection417?.psychosisAt).toBeUndefined();
    advanceResurrectionEffects417(record,15000);
    expect(assessMedical(record).capacities.moving).toBe(1);
  });
  it('retains the original tamed animal across death, save and resurrection',()=>{
    const {world,handler,animal}=animalHaulingCamp459();
    handler.priorities.handle=0;
    animal.x=handler.x+1;animal.z=handler.z;
    animal.health=createAnimalMedicalRecord256(world,animal);
    addResolvedInjury(animal.health,'brain','cut',1_000_000,()=>.9);
    reconcileAnimalHealth(world,animal);
    expect(animal.state).toBe('dead');
    const id=animal.id;
    stepWorld(world);
    const corpse=world.piles.find(p=>p.id===id)!;
    expect(corpse.corpse?.revival417?.domestic?.tameness).toBe(5);
    addGroundMaterial(world,'artifact',1,{x:handler.x,z:handler.z},RESURRECTION_SERUM_417);
    const dose=world.piles.find(p=>p.item===RESURRECTION_SERUM_417)!;
    const loaded=deserializeWorld(serializeWorld(world));
    expect(applyCommand(loaded,{type:'utility-use',pawnId:handler.id,itemId:dose.id,targetId:id})).toMatchObject({ok:true});
    for(let i=0;i<80&&loaded.pawns[0]!.utilityApparelJob416;i++)stepWorld(loaded);
    const restored=loaded.wildlife?.animals.find(a=>a.id===id);
    expect(restored?.domestic?.tameness).toBe(5);
    expect(restored?.health?.death).toBeUndefined();
    expect(validateWorld(loaded)).toEqual([]);
  });
  it('returns a carried dose to the map when the order is cancelled',()=>{
    const {world,doctor,corpse,order}=scene();
    expect(applyCommand(world,order).ok).toBe(true);
    stepWorld(world,3);
    expect(world.piles.find(p=>p.owner.type==='pawn'&&p.owner.pawnId===doctor.id)?.item).toBe(RESURRECTION_SERUM_417);
    expect(applyCommand(world,{type:'utility-cancel',pawnId:doctor.id}).ok).toBe(true);
    expect(reservedSource(world,corpse.id)).toBe(0);
    expect(world.piles.filter(p=>p.item===RESURRECTION_SERUM_417&&p.owner.type==='ground').reduce((n,p)=>n+p.quantity,0)).toBe(2);
    expect(validateWorld(world)).toEqual([]);
  });
});
