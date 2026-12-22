import {expect,test} from 'vitest';
import {applyCommand,createWorld,deserializeWorld,serializeWorld,stepWorld,validateWorld} from '../src/sim/index';
import {advanceHumanCorpses} from '../src/sim/human-corpses.ts';
import {reconcilePawnHealth} from '../src/sim/health.ts';
import {createMedicalRecord,reconcileMedicalDeath} from '../src/sim/injury-state.ts';
import {BLOOD_UNIT} from '../src/sim/injury-rules.ts';
import {refreshStock} from '../src/sim/materials.ts';
import {copyPileCondition} from '../src/sim/pile-condition.ts';
import {canMergeEggPile256} from '../src/sim/animal-egg-permission-v256.ts';
import {rememberIngestionAt} from '../src/sim/wellbeing.ts';
import {moodPoolMemoryThoughts350} from '../src/sim/mood-pool-memories-350.ts';
import {moodThoughts} from '../src/sim/mood.ts';
import {newApparelState} from '../src/sim/apparel-rules.ts';
import {asNumberOnly,asOldSchema} from './scenarios/old-schema.ts';
import type {World} from '../src/sim/types';
import {allowCorpsePiles579} from './scenarios/corpse-permission-579.ts';

const prior=421;
function camp(){
 const w=createWorld(79123,16,16);w.tiles=w.tiles.map(()=>({terrain:'grass'}));w.resources=[];w.jobs=[];w.piles=[];w.structures=[];w.stockpiles=[];delete w.wildlife;
 const [cook,neighbour,deceased]=w.pawns;
 for(const p of w.pawns){p.hunger=100;p.rest=100;p.schedule.fill('work');for(const key of Object.keys(p.priorities))p.priorities[key as keyof typeof p.priorities]=0;}
 cook!.x=3;cook!.z=4;cook!.priorities.cook=1;cook!.skills.cooking={level:8,xp:0,dailyXp:0,passion:1};
 deceased!.x=5;deceased!.z=4;deceased!.health=createMedicalRecord(w.tick);deceased!.health.bloodLoss=BLOOD_UNIT;
 reconcileMedicalDeath(deceased!.health);reconcilePawnHealth(w,deceased!);advanceHumanCorpses(w);
 allowCorpsePiles579(w); // Schema 579: dead outside the home area; the player has allowed the body.
 expect(applyCommand(w,{type:'designate',kind:'butcher-spot',x:8,z:8}).ok).toBe(true);
 const station=w.structures.find(s=>s.kind==='butcher-spot')!;
 expect(applyCommand(w,{type:'bill-add',structureId:station.id}).ok).toBe(true);
 refreshStock(w);
 return {w,cook:cook!,neighbour:neighbour!,deceased:deceased!,station,bill:station.bills![0]!};
}
function playUntil(w:World,done:()=>boolean){for(let i=0;i<500&&!done();i++)stepWorld(w);expect(done()).toBe(true);expect(validateWorld(w)).toEqual([]);}

test('a configured butcher bill retires the real body and keeps the butcher and colony thoughts',()=>{
 const {w,cook,neighbour,deceased,station,bill}=camp();
 expect(bill.filters['human-corpse']).toBe(false);
 // Core refuses colonist and stranger corpses until the player ticks the category.
 const {refused660,...rest}=bill;expect(refused660).toEqual({'corpse-colonist':true,'corpse-stranger':true});
 expect(applyCommand(w,{type:'bill-update',structureId:station.id,billId:bill.id,settings:{...rest,filters:{...bill.filters,'human-corpse':true},destination:'drop'}}).ok).toBe(true);
 playUntil(w,()=>cook.cooking?.phase==='work');
 const saved=serializeWorld(w);expect(serializeWorld(deserializeWorld(saved))).toBe(saved);
 playUntil(w,()=>!!w.butchery&&!cook.cooking);
 expect(w.piles.some(p=>p.humanCorpse?.pawnId===deceased.id)).toBe(false);
 expect(deceased.body?.lostAt).toBeDefined();
 expect(w.piles.some(p=>p.item==='human-meat')).toBe(true);
 expect(w.piles.some(p=>p.item==='humanleather')).toBe(true);
 expect(cook.roomMemories?.some(m=>m.kind==='butchered-human')).toBe(true);
 expect(neighbour.roomMemories?.some(m=>m.kind==='knows-butchered-human')).toBe(true);
 expect(neighbour.social?.memories).toContainEqual(expect.objectContaining({kind:'butchered-human-opinion',otherId:cook.id,offset:-10}));
 const fire={id:w.nextId++,kind:'campfire' as const,x:11,z:8,orientation:0 as const,footprint:'standard' as const,fuel:{ticks:12000,burned:0,autoRefuel:false},bills:[] as typeof station.bills};
 w.structures.push(fire);expect(applyCommand(w,{type:'bill-add',structureId:fire.id}).ok).toBe(true);
 const meal=fire.bills![0]!;expect(meal.filters['human-meat']).toBe(false);
 expect(applyCommand(w,{type:'bill-update',structureId:fire.id,billId:meal.id,settings:{...meal,filters:{...meal.filters,'human-meat':true},destination:'drop'}}).ok).toBe(true);
 playUntil(w,()=>w.piles.some(p=>p.item==='simple-meal'&&p.owner.type==='ground'));
 expect(w.piles.find(p=>p.item==='simple-meal')?.humanIngredient422).toBe(true);
 const cooked=serializeWorld(w);expect(serializeWorld(deserializeWorld(cooked))).toBe(cooked);
});

test('ingredient, stack compatibility, mood and leather remain independent',()=>{
 const {w,cook,neighbour}=camp();
 const raw=copyPileCondition({humanIngredient422:true});
 expect(raw).toEqual({humanIngredient422:true});
 expect(canMergeEggPile256(raw,{})).toBe(false);
 expect(canMergeEggPile256(raw,{humanIngredient422:true})).toBe(true);
 cook.traits=['cannibal'];neighbour.traits=['psychopath'];
 rememberIngestionAt(cook,w.tick,{food:'human-meat'});
 rememberIngestionAt(cook,w.tick,{food:'simple-meal',humanIngredient422:true});
 rememberIngestionAt(neighbour,w.tick,{food:'simple-meal',humanIngredient422:true});
 expect(moodPoolMemoryThoughts350(cook.roomMemories!,w.tick).map(t=>t.offset)).toEqual(expect.arrayContaining([20,15]));
 expect(moodPoolMemoryThoughts350(neighbour.roomMemories!,w.tick).map(t=>t.offset)).toContain(-15);
 const item='humanleather-shirt';
 w.piles.push({id:w.nextId++,item,kind:'apparel',quantity:1,owner:{type:'apparel',pawnId:cook.id},apparel:newApparelState(item)});
 expect(moodThoughts(w,cook).find(t=>t.id==='human-leather-apparel')?.offset).toBe(2);
});

test('schema 421 accepts unchanged filters and rejects a future ingredient property',()=>{
 const initial=createWorld(73914,16,16),old=asOldSchema(serializeWorld(initial),prior);
 expect(serializeWorld(deserializeWorld(old))).toBe(asNumberOnly(old,prior));
 const raw=JSON.parse(old),pile=raw.piles[0];
 expect(pile).toBeDefined();pile.humanIngredient422=true;
 expect(()=>deserializeWorld(JSON.stringify(raw))).toThrow(/human meal ingredient/);
});
