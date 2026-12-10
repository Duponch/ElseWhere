import {expect,test} from 'vitest';
import {stepWorld} from '../src/sim/engine.ts';
import {addMaterial} from '../src/sim/materials.ts';
import {serializeWorld,deserializeWorld,validateWorld} from '../src/sim/serialization.ts';
import {medicalCamp} from './scenarios/health.ts';
import {asNumberOnly,asOldSchema} from './scenarios/old-schema.ts';
import {adultAgeTicks} from '../src/sim/animal-life.ts';
import {BLOOD_UNIT} from '../src/sim/injury-rules.ts';
import {createMedicalRecord} from '../src/sim/injury-state.ts';
import {appendPileEntries,pileById} from '../src/sim/pile-identity-directory.ts';
import {MALNUTRITION_UNIT} from '../src/sim/malnutrition.ts';
import {CORPSE_ROT_TICKS} from '../src/sim/corpses.ts';
import {corpseFoodScore568} from '../src/sim/desperate-corpse-568.ts';
import {foodScore} from '../src/sim/food-selection.ts';
import {SCHEMA_VERSION,type MaterialPile,type Pawn,type World} from '../src/sim/types.ts';

// Declared finite camp (medicalCamp): one colonist, no food. The colonist is
// declared starving and malnourished; the search and the meal are played.
function camp(version:number=SCHEMA_VERSION,malnutrition=.5){
 const w=medicalCamp(1);(w as {schemaVersion:number}).schemaVersion=version;
 w.piles=w.piles.filter(p=>p.kind!=='food');
 const p=w.pawns[0]!;p.hunger=0;p.needCooldown=0;p.planCooldown=0;
 p.health??=createMedicalRecord(w.tick);p.health.malnutrition=Math.round(malnutrition*MALNUTRITION_UNIT);
 return {w,p};
}
function deer(w:World,x:number,z:number,rotProgress=0):MaterialPile{
 const id=w.nextId++,health={...createMedicalRecord(w.tick),body:'deer' as const,bloodLoss:BLOOD_UNIT,death:{tick:w.tick,cause:'blood-loss' as const}};
 appendPileEntries(w.piles,{id,item:'deer-corpse',kind:'corpse',quantity:1,owner:{type:'ground',x,z},
  corpse:{animalId:id,species:'deer',sex:'female',ageTicks:adultAgeTicks('deer'),health},rot:{progress:rotProgress,atTick:w.tick}});
 return w.piles.at(-1)!;
}
const decide=(w:World,p:Pawn)=>{for(let i=0;i<40&&p.need?.kind!=='eat';i++)stepWorld(w,1);return p.need?.kind==='eat'?p.need:undefined;};
const memory=(p:Pawn)=>(p.roomMemories??[]).some(m=>m.kind==='ate-corpse');

test('a starving colonist malnourished past 0.4 eats a fresh animal corpse raw, part after part (JobGiver_GetFood allowCorpse)',()=>{
 const {w,p}=camp(),body=deer(w,p.x+3,p.z);
 const need=decide(w,p);expect(need?.desperateCorpse568).toBe(true);expect(need?.sourcePileId).toBe(body.id);
 let carried=false,saved=false;
 for(let i=0;i<4000&&p.need?.kind==='eat';i++){
  stepWorld(w,1);
  if(p.need?.kind==='eat'&&p.need.phase==='ingest'){
   carried=pileById(w,body.id)?.owner.type==='pawn';
   // Saved while chewing the carried corpse, reloaded identically.
   if(!saved){const raw=serializeWorld(w);expect(serializeWorld(deserializeWorld(raw))).toBe(raw);saved=true;}
  }
  if(i%53===0)expect(validateWorld(w),`tick ${w.tick}`).toEqual([]);
 }
 expect(carried).toBe(true);expect(p.need).toBeNull();expect(validateWorld(w)).toEqual([]);
 expect(p.hunger).toBeGreaterThan(0);expect(memory(p)).toBe(true);
 // Body parts are gone from the corpse, or the whole body was eaten; what is
 // left lies on the ground again.
 const left=pileById(w,body.id);
 if(left){expect(left.owner.type).toBe('ground');expect(left.corpse?.consumedParts?.length).toBeGreaterThan(0);}
 // The thought: AteCorpse, -12.
 const thoughts=(p.roomMemories??[]).filter(m=>m.kind==='ate-corpse');expect(thoughts).toHaveLength(1);
});

test('no corpse below 0.4 malnutrition, nor before starving, nor once rotting, nor before schema 568',()=>{
 {const {w,p}=camp(SCHEMA_VERSION,.3);deer(w,p.x+3,p.z);expect(decide(w,p)).toBeUndefined();}
 {const {w,p}=camp();p.hunger=5;deer(w,p.x+3,p.z);expect(decide(w,p)?.desperateCorpse568).toBeUndefined();}
 {const {w,p}=camp();deer(w,p.x+3,p.z,CORPSE_ROT_TICKS+10);expect(decide(w,p)).toBeUndefined();}
 {const {w,p}=camp(567);deer(w,p.x+3,p.z);expect(decide(w,p)).toBeUndefined();}
});

test('raw rice a few cells farther beats the corpse (DesperateOnly -150, AteCorpse through the mood curve)',()=>{
 const {w,p}=camp();deer(w,p.x+2,p.z);addMaterial(w,'food',20,{type:'ground',x:p.x+6,z:p.z},'rice');const rice=w.piles.at(-1)!;
 expect(foodScore('rice',6)).toBeGreaterThan(corpseFoodScore568(w,deer(w,p.x,p.z+2),2));
 const need=decide(w,p);expect(need?.desperateCorpse568).toBeUndefined();expect(need?.sourcePileId).toBe(rice.id);
});

test('a 568 save cannot be read as 567, and schema 567 migrates by number only',()=>{
 const {w,p}=camp();deer(w,p.x+3,p.z);decide(w,p);
 const raw=serializeWorld(w);expect(serializeWorld(deserializeWorld(raw))).toBe(raw);
 expect(()=>deserializeWorld(asOldSchema(raw,567))).toThrow();
 const {w:fresh}=camp();fresh.pawns[0]!.hunger=50;const clean=serializeWorld(fresh);
 expect(serializeWorld(deserializeWorld(asOldSchema(clean,567)))).toBe(asNumberOnly(clean,567));
});
