import { describe, expect, it } from 'vitest';
import { applyCommand, stepWorld } from '../src/sim/engine';
import { deserializeWorld, serializeWorld, validateWorld } from '../src/sim/serialization';
import { refreshStock } from '../src/sim/materials';
import { assessMedical, createMedicalRecord, partMissing } from '../src/sim/injury-state';
import { artificialPartInstallReason, installArtificialPart } from '../src/sim/artificial-parts';
import { ARTIFICIAL_PARTS, artificialPartAvailable273, artificialPartIngredient273, artificialPartPreparation555 } from '../src/sim/artificial-parts-rules';
import { lyingPatient } from '../src/sim/care-access';
import { structureMaxHp } from '../src/sim/thing-damage-rules';
import { sculptureMaxHitPoints } from '../src/sim/furniture-stats';
import { barrierMaxHp, damageBarrier } from '../src/sim/barriers';
import { constructionMaterials } from '../src/sim/construction-materials';
import { STRUCTURE_DEFINITIONS } from '../src/sim/definitions';
import { newDoorState } from '../src/sim/door-rules';
import { ADDED_PART_MAP } from '../src/import/rimworld/map-pawns';
import { surgeryCamp } from './helpers/surgery-v192';
import { deconstructionCamp, fixtureBuilding } from './scenarios/deconstruction';
import { asOldSchema } from './scenarios/old-schema';
import { SCHEMA_VERSION, type Structure, type World } from '../src/sim/types';

const actor=(w:World,id:number)=>w.pawns.find(p=>p.id===id)!;
const units=(w:World,item:string)=>w.piles.reduce((n,p)=>n+(p.item===item?p.quantity:0),0);
function until(w:World,done:()=>boolean,limit=2000){
  for(let i=0;i<limit&&!done();i++){stepWorld(w);if(i%100===0)expect(validateWorld(w),`tick ${w.tick}`).toEqual([]);}
  expect(done(),`not reached at tick ${w.tick}`).toBe(true);
}

describe('schema 555: the Core denture', () => {
  it('follows InstallDenture: the jaw, two medicines only, Medicine 3, 1500 work, 80 %', () => {
    expect(ARTIFICIAL_PARTS.denture).toEqual({label:'Dentier',sites:['jaw'],efficiency:.8,work:1500,medicineSkill:3});
    expect([artificialPartAvailable273('denture',554),artificialPartAvailable273('denture',555)]).toEqual([false,true]);
    expect(artificialPartIngredient273('denture')).toBeUndefined();
    expect(artificialPartIngredient273('peg-leg')).toBe('wood');
    expect(artificialPartPreparation555('denture',()=>'Bois')).toBe('2 médicaments du même type autorisé');
    expect(artificialPartPreparation555('peg-leg',()=>'Bois')).toBe('1 bois + 2 médicaments du même type autorisé');
    expect(ADDED_PART_MAP.Denture).toMatchObject({to:'denture'});
  });

  it('restores only a missing jaw, under a present head, and eating with it', () => {
    const healthy=createMedicalRecord(10000);
    expect(artificialPartInstallReason(healthy,'jaw','denture')).toBeTypeOf('string');
    expect(artificialPartInstallReason(healthy,'left-leg','denture')).toBeTypeOf('string');
    const noHead=createMedicalRecord(10000);noHead.missing=[{part:'head',bornAt:0}];
    expect(artificialPartInstallReason(noHead,'jaw','denture')).toBeTypeOf('string');
    const h=createMedicalRecord(10000);h.missing=[{part:'jaw',bornAt:0}];
    const without=assessMedical(h).capacities.eating;
    expect(installArtificialPart(h,'jaw','denture')).toBe(true);
    expect(h.artificialParts).toEqual([{part:'jaw',kind:'denture',installedAt:10000}]);
    expect(partMissing(h,'jaw')).toBe(false);
    const withDenture=assessMedical(h).capacities.eating;
    expect(withDenture).toBeGreaterThan(without);
    expect(withDenture).toBeLessThan(assessMedical(createMedicalRecord(10000)).capacities.eating);
    // A second denture has nothing missing left to restore.
    expect(artificialPartInstallReason(h,'jaw','denture')).toBeTypeOf('string');
  });

  it('a doctor installs it at the bed with two medicines and no part item, through a reload', () => {
    const camp=surgeryCamp('medicine',16),w=camp.world,doctor=actor(w,camp.doctorId),patient=actor(w,camp.patientId);
    delete patient.health!.infections;patient.health!.missing=[{part:'jaw',bornAt:w.tick,tended:true}];refreshStock(w);
    doctor.skills.medicine.level=20;
    expect(units(w,'medicine')).toBe(3);
    expect(applyCommand(w,{type:'surgery-install',pawnId:patient.id,part:'jaw',implant:'denture'})).toEqual({ok:true});
    until(w,()=>lyingPatient(actor(w,patient.id)));
    expect(applyCommand(w,{type:'priority',pawnId:doctor.id,work:'doctor',value:1})).toEqual({ok:true});
    until(w,()=>doctor.surgery?.phase==='pickup');
    expect(doctor.surgery!.ingredients!.map(i=>[i.item,i.quantity])).toEqual([['medicine',2]]);
    const copy=deserializeWorld(serializeWorld(w));expect(copy).toEqual(w);
    until(w,()=>doctor.surgery?.phase==='work');
    expect(units(w,'medicine')).toBe(1);expect(doctor.surgery!.ingredients).toBeUndefined();
    expect(deserializeWorld(serializeWorld(w))).toEqual(w);
    // Pick a successful completion draw only at the native completion boundary.
    for(let n=0;n<4000&&doctor.surgery;n++){
      const next=structuredClone(w);stepWorld(next);
      if(actor(next,doctor.id).surgery){stepWorld(w);continue;}
      w.rng=1;stepWorld(w);
    }
    expect(doctor.surgery).toBeUndefined();
    expect(patient.health!.artificialParts).toEqual([expect.objectContaining({part:'jaw',kind:'denture'})]);
    expect(units(w,'medicine')).toBe(1);expect(units(w,'wood')).toBe(0);
    expect(validateWorld(w)).toEqual([]);expect(deserializeWorld(serializeWorld(w))).toEqual(w);
  });
});

describe('schema 555: Core hit points above 200 on the five-point quantum', () => {
  const s=(kind:string,material:string)=>({kind,material}) as Pick<Structure,'kind'|'material'>;
  it('rounds stuffed maxima as MaxHitPoints does, and keeps 554 values for older saves', () => {
    expect([['door','granite-blocks'],['door','limestone-blocks'],['door','sandstone-blocks'],['door','slate-blocks'],['autodoor','granite-blocks'],
      ['ornate-door','limestone-blocks'],['large-sculpture','limestone-blocks'],['table-large','granite-blocks'],['table-large','limestone-blocks'],
      ['bed','limestone-blocks'],['dresser','granite-blocks'],['couch','plainleather'],['research-bench','limestone-blocks']].map(([k,m])=>structureMaxHp(s(k!,m!))))
      .toEqual([270,250,225,210,270,390,230,300,270,215,205,210,390]);
    expect([structureMaxHp(s('door','granite-blocks'),554),structureMaxHp(s('bed','limestone-blocks'),554),structureMaxHp(s('ornate-door','limestone-blocks'),554)]).toEqual([272,217,388]);
    expect([sculptureMaxHitPoints('large-sculpture','limestone-blocks'),sculptureMaxHitPoints('large-sculpture','limestone-blocks',554)]).toEqual([230,233]);
    for(const kind of Object.keys(STRUCTURE_DEFINITIONS)){
      let materials:readonly string[]=[];try{materials=constructionMaterials(kind as never);}catch{/* not stuffable */}
      for(const material of materials){const hp=structureMaxHp(s(kind,material));if(hp>200)expect(hp%5,`${kind}/${material}`).toBe(0);}
    }
  });

  it('gives walls, doors and sandbags of every Stuff one finite maximum, so a hit no longer destroys them', () => {
    for(const [kind,material] of [['wall','jade'],['wall','gold'],['door','silver'],['autodoor','plasteel'],['sandbags','devilstrand'],['sandbags','sheep-wool']] as const){
      expect(barrierMaxHp(s(kind,material))).toBe(structureMaxHp(s(kind,material)));
      expect(Number.isFinite(barrierMaxHp(s(kind,material))),`${kind}/${material}`).toBe(true);
    }
    const w=deconstructionCamp(),p=w.pawns[0]!,wall=fixtureBuilding(w,'wall',p.x+3,p.z) as Structure;wall.material='jade';
    expect(damageBarrier(w,wall,10)).toBe(true);
    expect(w.structures).toContain(wall);expect(wall.damage).toBe(10);
  });

  it('migrates 554 by bounding only the damage beyond a lowered maximum', () => {
    const w=deconstructionCamp(),p=w.pawns[0]!;
    const door=fixtureBuilding(w,'door',p.x+3,p.z) as Structure,bed=fixtureBuilding(w,'bed',p.x+5,p.z+3) as Structure,kept=fixtureBuilding(w,'door',p.x+3,p.z+4) as Structure;
    door.material='granite-blocks';bed.material='limestone-blocks';kept.material='granite-blocks';door.door=newDoorState(w.tick);kept.door=newDoorState(w.tick);
    door.damage=100;bed.damage=100;kept.damage=100;
    expect(validateWorld(w)).toEqual([]);
    const old=JSON.parse(asOldSchema(serializeWorld(w),554)) as World;
    const at=(id:number)=>old.structures.find(t=>t.id===id)!;
    at(door.id).damage=271;at(bed.id).damage=216;
    const migrated=deserializeWorld(JSON.stringify(old));
    expect(migrated.schemaVersion).toBe(SCHEMA_VERSION);
    const after=(id:number)=>migrated.structures.find(t=>t.id===id)!;
    expect([after(door.id).damage,after(bed.id).damage,after(kept.id).damage]).toEqual([269,214,100]);
    expect(validateWorld(migrated)).toEqual([]);
  });
});
