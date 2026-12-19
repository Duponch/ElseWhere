/** Schema 640: Core's Administer_<drug> bills (Recipe_AdministerIngestible):
 * a doctor fetches one unit, brings it to a person lying in a bed, works the
 * drug's baseIngestTicks, and the person ingests it; a teetotaler (or a body
 * purist given luciferium) remembers the doctor. Prepared scenes, real
 * transitions through commands and ticks. */
import {expect,test} from 'vitest';
import {feedingCamp} from './scenarios/feeding.ts';
import {asOldSchema} from './scenarios/old-schema.ts';
import {applyCommand,stepWorld} from '../src/sim/engine.ts';
import {addMaterial,refreshStock} from '../src/sim/materials.ts';
import {queryOrderOptions} from '../src/sim/player-orders.ts';
import {ADMINISTERED_DRUGS_640,forcedDrugMemory640} from '../src/sim/administer-drug-640.ts';
import {CORE_DRUGS_395} from '../src/sim/core-drugs-395.ts';
import {GRUDGE_RULES} from '../src/sim/grudge-rules.ts';
import {MOOD_POOL_MEMORIES_350} from '../src/sim/mood-pool-memories-350.ts';
import {moodThoughts} from '../src/sim/mood.ts';
import {opinionCauses} from '../src/sim/social-state.ts';
import {createPrisonerState} from '../src/sim/prisoner-state.ts';
import {deserializeWorld,serializeWorld,validateWorld} from '../src/sim/serialization.ts';
import type {Command,Pawn,World} from '../src/sim/types.ts';

const ok=(w:World,c:Command)=>expect(applyCommand(w,c)).toEqual({ok:true});
function until(w:World,done:()=>boolean,limit=600){
  for(let i=0;i<limit&&!done();i++)stepWorld(w);
  expect(done(),JSON.stringify({tick:w.tick,p:w.pawns.map(p=>({id:p.id,x:p.x,z:p.z,state:p.state,task:p.equipmentTask,need:p.need?.kind,path:p.path.length})),events:w.events.slice(-4)})).toBe(true);
}
function replay(w:World,ticks:number){
  expect(validateWorld(w)).toEqual([]);
  const restored=deserializeWorld(serializeWorld(w));
  stepWorld(w,ticks);stepWorld(restored,ticks);expect(serializeWorld(restored)).toBe(serializeWorld(w));
}
/** A doctor, a downed colonist lying in a medical bed, and a stack of drugs. */
function scene(item:'yayo'|'luciferium'|'beer'='yayo',quantity=3){
  const w=feedingCamp(1),[d,p]=w.pawns as [Pawn,Pawn];
  p.hunger=100;d.hunger=100;
  const before=new Set(w.piles.map(x=>x.id));
  addMaterial(w,item==='beer'?'beer':'drug',quantity,{type:'ground',x:d.x+1,z:d.z},item);
  const pile=w.piles.find(x=>!before.has(x.id))!;refreshStock(w);
  return {w,d,p,pile};
}
const drugOptions=(w:World,d:Pawn,p:Pawn)=>queryOrderOptions(w,d.id,{x:p.x,z:p.z}).filter(o=>o.gesture633?.type==='order-administer640');

test('Core facts: work = baseIngestTicks / 10, the categories, and who remembers it',()=>{
  expect(ADMINISTERED_DRUGS_640.beer).toEqual({category:'social',workTicks:50});
  expect(ADMINISTERED_DRUGS_640.flake).toEqual({category:'hard',workTicks:65});
  expect(ADMINISTERED_DRUGS_640.luciferium).toEqual({category:'medical',workTicks:CORE_DRUGS_395.luciferium.ingestTicks});
  expect(ADMINISTERED_DRUGS_640.penoxycyline).toEqual({category:'medical',workTicks:10});
  expect(ADMINISTERED_DRUGS_640.ambrosia).toEqual({category:'social',workTicks:8});
  expect(GRUDGE_RULES['forced-me-drugs']).toMatchObject({days:60,offset:-30,perOther:1,perKind:10});
  expect(GRUDGE_RULES['forced-me-luciferium']).toMatchObject({days:120,offset:-30,perOther:1,perKind:10});
  expect(MOOD_POOL_MEMORIES_350['forced-drugs-mood']).toMatchObject({offset:-20,duration:36000,stack:1});
  const teetotaler={traits:['teetotaler']} as unknown as Pawn,purist={traits:['body-purist']} as unknown as Pawn,both={traits:['teetotaler','body-purist']} as unknown as Pawn;
  expect(forcedDrugMemory640(teetotaler,'beer')).toBe('forced-me-drugs');
  expect(forcedDrugMemory640(teetotaler,'luciferium')).toBeUndefined();
  expect(forcedDrugMemory640(teetotaler,'penoxycyline')).toBeUndefined();
  expect(forcedDrugMemory640(purist,'luciferium')).toBe('forced-me-luciferium');
  expect(forcedDrugMemory640(purist,'yayo')).toBeUndefined();
  expect(forcedDrugMemory640(both,'luciferium')).toBe('forced-me-luciferium');
  expect(forcedDrugMemory640(both,'go-juice')).toBe('forced-me-drugs');
});

test('the menu of a person in bed offers the drugs, warns for a teetotaler, and is refused otherwise',()=>{
  const {w,d,p,pile}=scene();
  p.traits=['teetotaler'];
  const options=drugOptions(w,d,p);
  expect(options).toHaveLength(1);
  expect(options[0]).toMatchObject({enabled:true,label:`Faire prendre yayo à ${p.name}`,gesture633:{type:'order-administer640',pawnId:d.id,patientId:p.id,itemId:pile.id}});
  expect(options[0]!.warnings?.[0]).toContain('abstinent');
  // No bill on oneself, none drafted, none without the Doctor work, none below 640.
  expect(applyCommand(w,{type:'order-administer640',pawnId:d.id,patientId:d.id,itemId:pile.id}).ok).toBe(false);
  d.priorities.doctor=0;
  expect(drugOptions(w,d,p)[0]).toMatchObject({enabled:false,reason:'Médecin est désactivé.'});
  expect(applyCommand(w,{type:'order-administer640',pawnId:d.id,patientId:p.id,itemId:pile.id}).ok).toBe(false);
  d.priorities.doctor=1;
  ok(w,{type:'draft',pawnIds:[d.id],enabled:true});
  expect(drugOptions(w,d,p)).toEqual([]);
  expect(applyCommand(w,{type:'order-administer640',pawnId:d.id,patientId:p.id,itemId:pile.id}).ok).toBe(false);
  ok(w,{type:'draft',pawnIds:[d.id],enabled:false});
  // A forbidden stack is no ingredient.
  pile.forbidden=true;expect(drugOptions(w,d,p)).toEqual([]);delete pile.forbidden;
  // Out of bed (Pawn.CurrentlyUsableForBills): refused with its reason.
  const sleep=p.need;p.need=null;
  expect(drugOptions(w,d,p)[0]).toMatchObject({enabled:false,reason:'Cette personne doit être allongée dans un lit.'});
  p.need=sleep;
  w.schemaVersion=639 as World['schemaVersion'];
  expect(drugOptions(w,d,p)).toEqual([]);
  expect(applyCommand(w,{type:'order-administer640',pawnId:d.id,patientId:p.id,itemId:pile.id}).ok).toBe(false);
});

test('the doctor fetches one unit, works the ingest time at the bedside, and the teetotaler remembers it',()=>{
  const {w,d,p,pile}=scene('yayo',3);
  p.traits=['teetotaler'];
  ok(w,{type:'order-administer640',pawnId:d.id,patientId:p.id,itemId:pile.id});
  expect(d.equipmentTask).toEqual({itemId:pile.id,action:'administer640',targetId:p.id,phase:'pickup',progress:0,duration:CORE_DRUGS_395.yayo.ingestTicks});
  replay(w,1);
  until(w,()=>d.equipmentTask?.phase==='carry');
  // One unit in the hands, the rest of the stack on the ground.
  expect(pile.quantity).toBe(2);expect(pile.owner.type).toBe('ground');
  const unit=w.piles.find(x=>x.id===d.equipmentTask!.itemId)!;
  expect(unit).toMatchObject({item:'yayo',quantity:1,owner:{type:'pawn',pawnId:d.id}});
  replay(w,1);
  until(w,()=>d.equipmentTask?.phase==='administer');
  replay(w,2);
  const progress=d.equipmentTask!.progress;expect(progress).toBeGreaterThan(0);
  expect(d.state).toBe('working');
  const ticks=CORE_DRUGS_395.yayo.ingestTicks-progress;
  stepWorld(w,ticks-1);expect(d.equipmentTask?.progress).toBe(CORE_DRUGS_395.yayo.ingestTicks-1);
  expect(p.health?.drugs395?.highs?.yayo).toBeUndefined();
  stepWorld(w,1);
  expect(d.equipmentTask).toBeUndefined();expect(d.orders.active).toBeNull();
  expect(w.piles.some(x=>x.id===unit.id)).toBe(false);
  expect(p.health?.drugs395?.highs?.yayo).toBeGreaterThan(0);
  expect(p.health?.drugs395?.taken?.yayo?.timesTaken).toBe(1);
  // ForcedMeToTakeDrugs about the doctor, then its mood memory.
  const memory=p.social?.memories.find(m=>m.kind==='forced-me-drugs');
  expect(memory).toMatchObject({otherId:d.id,offset:-30});
  expect(opinionCauses(p,d.id,w.tick,w).find(c=>c.kind==='forced-me-drugs')?.value).toBe(-30);
  expect(moodThoughts(w,p).find(t=>t.id==='mood350-forced-drugs-mood')).toMatchObject({offset:-20,label:'Forcé à prendre de la drogue'});
  expect(d.social?.memories.some(m=>m.kind==='forced-me-drugs')).not.toBe(true);
  expect(w.events.some(e=>e.message.includes(`a fait prendre yayo à ${p.name}`))).toBe(true);
  replay(w,3);
  // A second time by the same doctor: still one opinion memory and one mood.
  ok(w,{type:'order-administer640',pawnId:d.id,patientId:p.id,itemId:pile.id});
  until(w,()=>!d.equipmentTask,400);
  expect(p.social!.memories.filter(m=>m.kind==='forced-me-drugs')).toHaveLength(1);
  expect(p.roomMemories!.filter(m=>m.kind==='forced-drugs-mood')).toHaveLength(1);
  expect(validateWorld(w)).toEqual([]);
});

test('a body purist given luciferium remembers it; an ordinary patient does not; a prisoner can be given a drug',()=>{
  const lucky=scene('luciferium',1);lucky.p.traits=['body-purist'];
  ok(lucky.w,{type:'order-administer640',pawnId:lucky.d.id,patientId:lucky.p.id,itemId:lucky.pile.id});
  until(lucky.w,()=>!lucky.d.equipmentTask);
  expect(lucky.w.piles.some(x=>x.id===lucky.pile.id)).toBe(false);
  expect(lucky.p.health?.drugs395?.addictions?.luciferium).toBeDefined();
  expect(lucky.p.social?.memories.find(m=>m.kind==='forced-me-luciferium')).toMatchObject({otherId:lucky.d.id,offset:-30});
  expect(moodThoughts(lucky.w,lucky.p).find(t=>t.id==='mood350-forced-luciferium-mood')?.offset).toBe(-20);
  expect(validateWorld(lucky.w)).toEqual([]);

  // A held prisoner in its prison bed: same bill, same memory about the doctor.
  const jail=scene('yayo',2);jail.p.traits=['teetotaler'];
  const bed=jail.w.structures.find(s=>jail.p.need?.kind==='sleep'&&s.id===jail.p.need.bedId)!;bed.prisoner=true;
  jail.p.faction="outlaws";jail.p.prisoner=createPrisonerState(jail.w,jail.p);
  expect(validateWorld(jail.w)).toEqual([]);
  ok(jail.w,{type:'order-administer640',pawnId:jail.d.id,patientId:jail.p.id,itemId:jail.pile.id});
  until(jail.w,()=>!jail.d.equipmentTask);
  expect(jail.p.health?.drugs395?.highs?.yayo).toBeGreaterThan(0);
  expect(jail.p.social?.memories.find(m=>m.kind==='forced-me-drugs')?.otherId).toBe(jail.d.id);
  expect(validateWorld(jail.w)).toEqual([]);

  const beer=scene('beer',2);
  ok(beer.w,{type:'order-administer640',pawnId:beer.d.id,patientId:beer.p.id,itemId:beer.pile.id});
  until(beer.w,()=>!beer.d.equipmentTask);
  expect(beer.p.health?.alcohol).toBeDefined();
  expect(beer.p.social?.memories.some(m=>m.kind==='forced-me-drugs')).not.toBe(true);
  expect(beer.p.roomMemories?.some(m=>m.kind==='forced-drugs-mood')).not.toBe(true);
  expect(validateWorld(beer.w)).toEqual([]);
});

test('an interrupted administration leaves the unit on the floor; the patient leaving bed cancels it',()=>{
  const {w,d,p,pile}=scene('yayo',3);
  ok(w,{type:'order-administer640',pawnId:d.id,patientId:p.id,itemId:pile.id});
  until(w,()=>d.equipmentTask?.phase==='administer');
  const unitId=d.equipmentTask!.itemId;
  ok(w,{type:'clear-orders',pawnId:d.id});
  expect(d.equipmentTask).toBeUndefined();
  const unit=w.piles.find(x=>x.id===unitId)!;expect(unit.owner.type).toBe('ground');
  expect(p.health?.drugs395?.highs?.yayo).toBeUndefined();
  expect(validateWorld(w)).toEqual([]);
  // The person no longer lies in a bed: the doctor drops the order.
  ok(w,{type:'order-administer640',pawnId:d.id,patientId:p.id,itemId:pile.id});
  p.need=null;stepWorld(w);
  expect(d.equipmentTask).toBeUndefined();
  expect(validateWorld(w)).toEqual([]);
});

test('the fields of schema 640 are refused under it and stripped by the old-schema helper',()=>{
  const carrying=scene('yayo',3);
  ok(carrying.w,{type:'order-administer640',pawnId:carrying.d.id,patientId:carrying.p.id,itemId:carrying.pile.id});
  const remembered=scene('yayo',1);remembered.p.traits=['teetotaler'];
  ok(remembered.w,{type:'order-administer640',pawnId:remembered.d.id,patientId:remembered.p.id,itemId:remembered.pile.id});
  until(remembered.w,()=>!remembered.d.equipmentTask);
  expect(remembered.p.social?.memories.some(m=>m.kind==='forced-me-drugs')).toBe(true);
  for(const w of [carrying.w,remembered.w]){
    const json=serializeWorld(w);
    expect(()=>deserializeWorld(json)).not.toThrow();
    const relabelled=JSON.parse(json) as {schemaVersion:number};relabelled.schemaVersion=639;
    expect(()=>deserializeWorld(JSON.stringify(relabelled))).toThrow();
    const stripped=deserializeWorld(asOldSchema(json,639));
    expect(stripped.pawns.some(p=>p.equipmentTask||p.social?.memories.some(m=>m.kind==='forced-me-drugs')||p.roomMemories?.some(m=>m.kind==='forced-drugs-mood'))).toBe(false);
    expect(validateWorld(stripped)).toEqual([]);
  }
});

