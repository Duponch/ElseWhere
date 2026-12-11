import {expect,test} from 'vitest';
import {createWorld,deserializeWorld,serializeWorld,stepWorld,validateWorld} from '../src/sim/index';
import {advanceHumanCorpses} from '../src/sim/human-corpses.ts';
import {reconcilePawnHealth} from '../src/sim/health.ts';
import {createMedicalRecord,reconcileMedicalDeath} from '../src/sim/injury-state.ts';
import {BLOOD_UNIT} from '../src/sim/injury-rules.ts';
import {MALNUTRITION_UNIT} from '../src/sim/malnutrition.ts';
import {adultAgeTicks} from '../src/sim/animal-life.ts';
import {appendPileEntries,pileById} from '../src/sim/pile-identity-directory.ts';
import {corpseFoodScore568,desperateCorpses568} from '../src/sim/desperate-corpse-568.ts';
import {refreshStock} from '../src/sim/materials.ts';
import {humanCorpsePartNutrition570} from '../src/sim/corpse-food-570.ts';
import {animal,predationCamp} from './helpers/predation-v190-fixture.ts';
import {asNumberOnly,asOldSchema} from './scenarios/old-schema.ts';
import {SCHEMA_VERSION,type MaterialPile,type Pawn,type World} from '../src/sim/types.ts';
import {allowCorpsePiles579} from './scenarios/corpse-permission-579.ts';

// Declared camp: three colonists, no food at all. One dies of blood loss and
// his body is materialized by the real corpse step; another is declared
// starving and malnourished past 0.4; the search and the meal are played.
function camp(version:number=SCHEMA_VERSION){
 const w=createWorld(57011,16,16);(w as {schemaVersion:number}).schemaVersion=version;
 w.tiles=w.tiles.map(()=>({terrain:'grass'}));w.resources=[];w.jobs=[];w.piles=[];w.structures=[];w.stockpiles=[];delete w.wildlife;
 const [eater,other,deceased]=w.pawns as [Pawn,Pawn,Pawn];
 for(const p of w.pawns){p.hunger=100;p.rest=100;p.schedule.fill('work');for(const key of Object.keys(p.priorities))p.priorities[key as keyof typeof p.priorities]=0;}
 deceased.x=7;deceased.z=4;deceased.health=createMedicalRecord(w.tick);deceased.health.bloodLoss=BLOOD_UNIT;
 reconcileMedicalDeath(deceased.health);reconcilePawnHealth(w,deceased);advanceHumanCorpses(w);
 allowCorpsePiles579(w); // Schema 579: dead outside the home area; the player has allowed the body.
 eater.x=3;eater.z=4;eater.hunger=0;eater.needCooldown=0;eater.planCooldown=0;
 eater.health??=createMedicalRecord(w.tick);eater.health.malnutrition=Math.round(.5*MALNUTRITION_UNIT);
 other.x=12;other.z=12;
 const body=w.piles.find(p=>p.humanCorpse?.pawnId===deceased.id)!;
 expect(body.owner.type).toBe('ground');refreshStock(w);
 return {w,eater,deceased,body};
}
const decide=(w:World,p:Pawn)=>{for(let i=0;i<40&&p.need?.kind!=='eat';i++)stepWorld(w,1);return p.need?.kind==='eat'?p.need:undefined;};
const memories=(p:Pawn,kind:string)=>(p.roomMemories??[]).filter(m=>m.kind===kind).length;
function deer(w:World,x:number,z:number):MaterialPile{
 const id=w.nextId++,health={...createMedicalRecord(w.tick),body:'deer' as const,bloodLoss:BLOOD_UNIT,death:{tick:w.tick,cause:'blood-loss' as const}};
 appendPileEntries(w.piles,{id,item:'deer-corpse',kind:'corpse',quantity:1,owner:{type:'ground',x,z},
  corpse:{animalId:id,species:'deer',sex:'female',ageTicks:adultAgeTicks('deer'),health},rot:{progress:0,atTick:w.tick}});
 return w.piles.at(-1)!;
}

test('a starving colonist eats a human corpse raw, part after part, with AteCorpse and raw human flesh (schema 570)',()=>{
 const {w,eater,deceased,body}=camp();
 const whole=humanCorpsePartNutrition570(deceased,'torso');expect(whole).toBeCloseTo(5.2,5);
 const need=decide(w,eater);expect(need?.desperateCorpse568).toBe(true);expect(need?.sourcePileId).toBe(body.id);
 let carried=false,saved=false;
 for(let i=0;i<4000&&eater.need?.kind==='eat';i++){
  stepWorld(w,1);
  if(eater.need?.kind==='eat'&&eater.need.phase==='ingest'){
   carried=pileById(w,body.id)?.owner.type==='pawn';
   if(!saved){const raw=serializeWorld(w);expect(serializeWorld(deserializeWorld(raw))).toBe(raw);saved=true;}
  }
  if(i%47===0)expect(validateWorld(w),`tick ${w.tick}`).toEqual([]);
 }
 expect(carried).toBe(true);expect(eater.need).toBeNull();expect(validateWorld(w)).toEqual([]);
 expect(eater.hunger).toBeGreaterThan(0);
 // Eaten parts stay on the person's terminal body record, or the whole body
 // was eaten and is lost with what it carried.
 const left=pileById(w,body.id);
 if(left){expect(left.owner.type).toBe('ground');expect(deceased.body?.consumedParts382?.length).toBeGreaterThan(0);
  expect(humanCorpsePartNutrition570(deceased,'torso')).toBeLessThan(whole);}
 else expect(deceased.body?.lostAt).toBe(w.tick);
 expect(memories(eater,'ate-corpse')).toBe(1);expect(memories(eater,'ate-human-raw')).toBe(1);
 const raw=serializeWorld(w);expect(serializeWorld(deserializeWorld(raw))).toBe(raw);
});

test('a Cannibal savours it, an Ascetic has no AteCorpse taste thought',()=>{
 {const {w,eater}=camp();eater.traits=['cannibal'];decide(w,eater);for(let i=0;i<4000&&eater.need?.kind==='eat';i++)stepWorld(w,1);
  expect(memories(eater,'ate-human-raw-cannibal')).toBe(1);expect(memories(eater,'ate-human-raw')).toBe(0);expect(memories(eater,'ate-corpse')).toBe(1);}
 {const {w,eater}=camp();eater.traits=['ascetic'];decide(w,eater);for(let i=0;i<4000&&eater.need?.kind==='eat';i++)stepWorld(w,1);
  expect(memories(eater,'ate-human-raw')).toBe(1);expect(memories(eater,'ate-corpse')).toBe(0);}
});

test('an animal corpse at the same distance is preferred; a Cannibal prefers the human one',()=>{
 const {w,eater,body}=camp();const owner=body.owner as {x:number;z:number};const animalBody=deer(w,owner.x,owner.z+1);
 expect(corpseFoodScore568(w,animalBody,4,eater)).toBeGreaterThan(corpseFoodScore568(w,body,4,eater));
 expect(decide(w,eater)?.sourcePileId).toBe(animalBody.id);
 eater.traits=['cannibal'];expect(corpseFoodScore568(w,body,4,eater)).toBeGreaterThan(corpseFoodScore568(w,animalBody,4,eater));
});

test('no human corpse before schema 570, nor while someone carries it to a grave',()=>{
 {const {w,eater}=camp(569);expect(decide(w,eater)).toBeUndefined();}
 {const {w,eater,body,deceased}=camp();const other=w.pawns[1]!;
  expect(desperateCorpses568(w,eater,()=>true,()=>0).map(p=>p.id)).toEqual([body.id]);
  other.burial={bodyPawnId:deceased.id,corpseId:body.id} as Pawn['burial'];
  expect(desperateCorpses568(w,eater,()=>true,()=>0)).toEqual([]);}
});

test('a hungry fox eats a fresh human corpse part by part, and its contents are lost with the torso',()=>{
 const {w,foxId,preyId}=predationCamp();
 w.wildlife!.animals=w.wildlife!.animals.filter(a=>a.id!==preyId);
 const fox=animal(w,foxId),deceased=w.pawns[0]!;
 deceased.x=Math.min(w.width-1,fox.x+2);deceased.z=fox.z;deceased.health=createMedicalRecord(w.tick);deceased.health.bloodLoss=BLOOD_UNIT;
 reconcileMedicalDeath(deceased.health);reconcilePawnHealth(w,deceased);advanceHumanCorpses(w);
 const body=w.piles.find(p=>p.humanCorpse?.pawnId===deceased.id)!;expect(body).toBeDefined();
 for(const p of w.pawns)if(p!==deceased){p.hunger=100;}
 fox.food=0;fox.nextDecision=w.tick;
 const before=w.wildlife!.eatenNutrition;
 for(let i=0;i<3000&&w.wildlife!.eatenNutrition===before;i++){stepWorld(w);if(i%61===0)expect(validateWorld(w),`tick ${w.tick}`).toEqual([]);}
 expect(w.wildlife!.eatenNutrition).toBeGreaterThan(before);expect(validateWorld(w)).toEqual([]);
 const left=pileById(w,body.id);
 if(left)expect(deceased.body?.consumedParts382?.length).toBeGreaterThan(0);
 else expect(deceased.body?.lostAt).toBeDefined();
 const raw=serializeWorld(w);expect(serializeWorld(deserializeWorld(raw))).toBe(raw);
});

test('a 570 save cannot be read as 569, and schema 569 migrates by number only',()=>{
 const {w,eater}=camp();decide(w,eater);
 const raw=serializeWorld(w);expect(serializeWorld(deserializeWorld(raw))).toBe(raw);
 expect(()=>deserializeWorld(asOldSchema(raw,569))).toThrow();
 const {w:fresh}=camp();fresh.pawns[0]!.hunger=50;const clean=serializeWorld(fresh);
 expect(serializeWorld(deserializeWorld(asOldSchema(clean,569)))).toBe(asNumberOnly(clean,569));
});
