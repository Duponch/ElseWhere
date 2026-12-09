import {expect,test} from 'vitest';
import {foodWorkstationCamp} from './scenarios/food-workstations.ts';
import {fixturePower} from './scenarios/power.ts';
import {funeralFixture} from './scenarios/hygiene-ui.ts';
import {fixtureBuilding} from './scenarios/deconstruction.ts';
import {asNumberOnly,asOldSchema} from './scenarios/old-schema.ts';
import {applyCommand,stepWorld} from '../src/sim/engine.ts';
import {deserializeWorld,serializeWorld,validateWorld} from '../src/sim/serialization.ts';
import {addGroundMaterial,refreshStock} from '../src/sim/materials.ts';
import {newPowerState} from '../src/sim/power-rules.ts';
import {researchCost} from '../src/sim/research.ts';
import {maceItem269,maceUnits269} from '../src/sim/mace-content-269.ts';
import {isArtWeapon561,weaponBecomesArt561} from '../src/sim/weapon-art-561.ts';
import {markFilledSarcophagi561} from '../src/sim/sarcophagus-561.ts';
import {MOOD_POOL_MEMORIES_350} from '../src/sim/mood-pool-memories-350.ts';
import {SCHEMA_VERSION,type Command,type MaterialPile,type Structure,type World} from '../src/sim/types.ts';

/* Core 1.6: CompProperties_Art (minQualityForArtistic Excellent) on BaseGun,
 * BaseMeleeWeapon_Sharp_Quality and BaseMeleeWeapon_Blunt_Quality. A crafted
 * weapon gets its quality then InitializeArt, and JustCreatedBy signs it.
 * Building_Grave.Notify_HauledTo signs a sarcophagus on its first body and
 * takes a tale about the dead; Building_Sarcophagus gives every colonist
 * KnowBuriedInSarcophagus on the first body ever, never twice for one corpse. */

const command=(w:World,c:Command)=>{const r=applyCommand(w,c);expect(r,JSON.stringify(c)+r.reason).toMatchObject({ok:true});};
function until(w:World,done:()=>boolean,limit=12000):void {
  for(let i=0;i<limit&&!done();i++){stepWorld(w);if(i%400===0)expect(validateWorld(w),`tick ${w.tick}`).toEqual([]);}
  expect(done(),`tick ${w.tick}`).toBe(true);expect(validateWorld(w)).toEqual([]);
}
function reload(w:World):World {const raw=serializeWorld(w),copy=deserializeWorld(raw);expect(serializeWorld(copy)).toBe(raw);return copy;}
function replay(w:World,ticks=23){const copy=deserializeWorld(serializeWorld(w));for(let i=0;i<ticks;i++){stepWorld(w);stepWorld(copy);}expect(serializeWorld(copy)).toBe(serializeWorld(w));}

test('the art weapons are the Core ones, from Excellent only and from schema 561',()=>{
  for(const item of ['revolver','assault-rifle','charge-lance','incendiary-launcher','steel-knife','plasteel-mace','wood-spear','silver-longsword'])expect(isArtWeapon561(item),item).toBe(true);
  for(const item of ['short-bow','great-bow','club','pila','frag-grenades','smoke-launcher','doomsday-rocket-launcher','thrumbo-horn','elephant-tusk'])expect(isArtWeapon561(item),item).toBe(false);
  expect(weaponBecomesArt561(SCHEMA_VERSION,'revolver','excellent')).toBe(true);
  expect(weaponBecomesArt561(SCHEMA_VERSION,'revolver','legendary')).toBe(true);
  expect(weaponBecomesArt561(SCHEMA_VERSION,'revolver','good')).toBe(false);
  expect(weaponBecomesArt561(560,'revolver','masterwork')).toBe(false);
});

test('a skilled smith forges maces: an Excellent one is signed with a title, the others stay plain, and the art survives reload',()=>{
  const w=foodWorkstationCamp(),p=w.pawns[0]!;
  w.deterioration!.lastTick=w.tick;if(w.fires)w.fires.clockCore=w.tick*10;
  delete p.background;delete p.traits;p.recreation.level=100;p.priorities.craft=0;p.priorities.smith=1;
  p.skills.crafting={level:20,xp:0,dailyXp:0,passion:2};
  w.research={project:null,points:0,smithing:{points:researchCost('smithing'),completedAt:1000}};
  const smithy:Structure={id:w.nextId++,kind:'electric-smithy',x:10,z:7,orientation:0,footprint:'standard',material:'steel',bills:[],power:newPowerState('electric-smithy')};
  w.structures.push(smithy);fixturePower(w,'wood-generator',7,7);
  const count=6;addGroundMaterial(w,'steel',maceUnits269('steel')*count,{x:16,z:7});addGroundMaterial(w,'food',12,{x:3,z:5},'survival-meal');refreshStock(w);
  command(w,{type:'bill-add',structureId:smithy.id,recipe:'make-mace'});const bill=smithy.bills![0]!;
  command(w,{type:'bill-update',structureId:smithy.id,billId:bill.id,settings:{...bill,target:count,destination:'drop',filters:Object.fromEntries(Object.keys(bill.filters).map(m=>[m,m==='steel']))}});
  const item=maceItem269('steel'),maces=()=>w.piles.filter(q=>q.item===item);
  let signed:MaterialPile|undefined;
  until(w,()=>{signed=maces().find(m=>m.weapon?.art561);return !!signed||maces().length>=count;},80000);
  expect(signed,`qualities ${maces().map(m=>m.weapon?.quality)}`).toBeDefined();
  for(const mace of maces())expect(!!mace.weapon!.art561).toBe(weaponBecomesArt561(w.schemaVersion,mace.item,mace.weapon!.quality));
  const art=signed!.weapon!.art561!;
  expect(art).toMatchObject({authorId:p.id,inscription391:{author:p.name}});
  expect(art.createdAt).toBeLessThanOrEqual(w.tick);expect(art.inscription391!.title!.length).toBeGreaterThan(0);
  const copy=reload(w);expect(copy.piles.find(q=>q.id===signed!.id)!.weapon!.art561).toEqual(art);
  replay(w);
  // 560 never held a weapon art; a signature on a plain quality is refused.
  expect(()=>deserializeWorld(asOldSchema(serializeWorld(w),560))).toThrow();
  const forged=structuredClone(w);forged.piles.find(q=>q.id===signed!.id)!.weapon!.quality='good';
  expect(validateWorld(forged).length).toBeGreaterThan(0);
},300_000);

function sarcophagus(w:World,x=22,z=16):Structure {
  const s=fixtureBuilding(w,'sarcophagus',x,z) as Structure;
  Object.assign(s,{material:'wood',quality:'normal',grave:{colonists:true,strangers:false}});return s;
}

test('the first body in a sarcophagus signs it with a tale about the dead and every free colonist remembers it once',()=>{
  const {w,actor,other,body}=funeralFixture();other.priorities.haul=0;
  const tomb=sarcophagus(w),pileId=body.body!.pileId!;
  expect(validateWorld(w)).toEqual([]);
  command(w,{type:'order-bury',pawnId:actor.id,bodyPawnId:body.id,graveId:tomb.id});
  until(w,()=>actor.burial?.phase==='bury',3000);
  expect(tomb.art).toBeUndefined();expect(tomb.grave!.everFilled561).toBeUndefined();
  replay(w,5);
  until(w,()=>tomb.grave!.corpseId===pileId,200);
  expect(tomb.art).toMatchObject({authorId:actor.id,inscription391:{author:actor.name}});
  expect(tomb.art!.inscription391!.title!.length).toBeGreaterThan(0);
  expect(tomb.grave!.everFilled561).toBe(true);
  const corpse=w.piles.find(p=>p.id===pileId)!;expect(corpse.humanCorpse!.sarcophagus561).toBe(true);
  const memory=MOOD_POOL_MEMORIES_350['buried-in-sarcophagus'];expect(memory).toMatchObject({offset:4,duration:48000,stack:4,multiplier:.5});
  for(const p of [actor,other])expect(p.roomMemories?.filter(m=>m.kind==='buried-in-sarcophagus'),p.name).toHaveLength(1);
  expect(body.roomMemories?.some(m=>m.kind==='buried-in-sarcophagus')??false).toBe(false);
  const copy=reload(w);expect(copy.structures.find(s=>s.id===tomb.id)!.art).toEqual(tomb.art);
  replay(w);
  // A 560 save holds neither flag nor a signed sarcophagus.
  expect(()=>deserializeWorld(asOldSchema(serializeWorld(w),560))).toThrow();
},300_000);

test('a 560 save migrates by its number: a filled sarcophagus and its corpse get the two Core flags, nothing else',()=>{
  const {w,actor,other,body}=funeralFixture();other.priorities.haul=0;
  const tomb=sarcophagus(w),pileId=body.body!.pileId!;
  command(w,{type:'order-bury',pawnId:actor.id,bodyPawnId:body.id,graveId:tomb.id});
  until(w,()=>tomb.grave!.corpseId===pileId,4000);
  // The same save as a 560 one: no flag, no signed plate, no memory.
  const old=JSON.parse(serializeWorld(w)) as unknown,stack:unknown[]=[old];
  while(stack.length){
    const o=stack.pop();if(!o||typeof o!=='object')continue;
    if(Array.isArray(o)){stack.push(...o);continue;}
    const r=o as Record<string,unknown>;
    if(r.kind==='sarcophagus')delete r.art;
    delete r.everFilled561;delete r.sarcophagus561;
    if(Array.isArray(r.roomMemories)){r.roomMemories=r.roomMemories.filter(m=>(m as {kind:string}).kind!=='buried-in-sarcophagus');if(!(r.roomMemories as unknown[]).length)delete r.roomMemories;}
    stack.push(...Object.values(r));
  }
  const oldRaw=asOldSchema(JSON.stringify(old),560),migrated=deserializeWorld(oldRaw);
  expect(migrated.schemaVersion).toBe(SCHEMA_VERSION);
  expect(migrated.structures.find(s=>s.id===tomb.id)!.grave!.everFilled561).toBe(true);
  expect(migrated.piles.find(p=>p.id===pileId)!.humanCorpse!.sarcophagus561).toBe(true);
  expect(migrated.structures.find(s=>s.id===tomb.id)!.art).toBeUndefined();
  expect(migrated.pawns.some(p=>p.roomMemories?.some(m=>m.kind==='buried-in-sarcophagus'))).toBe(false);
  // Without a sarcophagus the migration is by number only.
  const fresh=funeralFixture().w,freshRaw=serializeWorld(fresh);
  expect(serializeWorld(deserializeWorld(asOldSchema(freshRaw,560)))).toBe(asNumberOnly(freshRaw,560));
  // The walker marks only filled sarcophagi and the corpses they hold.
  const loose={structures:[{id:5,kind:'sarcophagus',grave:{colonists:true,strangers:false}},{id:6,kind:'grave',grave:{corpseId:9,colonists:true,strangers:false}}],
    piles:[{id:9,item:'human-corpse',humanCorpse:{pawnId:3},owner:{type:'grave',graveId:6}}]};
  markFilledSarcophagi561(loose);
  expect(loose).toEqual({structures:[{id:5,kind:'sarcophagus',grave:{colonists:true,strangers:false}},{id:6,kind:'grave',grave:{corpseId:9,colonists:true,strangers:false}}],
    piles:[{id:9,item:'human-corpse',humanCorpse:{pawnId:3},owner:{type:'grave',graveId:6}}]});
},300_000);
