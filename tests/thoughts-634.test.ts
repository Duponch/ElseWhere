import {describe,expect,test} from 'vitest';
import {applyCommand,createWorld,stepWorld} from '../src/sim/engine.ts';
import {moodThoughts,personalMoodThoughts} from '../src/sim/mood.ts';
import {addMaterial,refreshStock} from '../src/sim/materials.ts';
import {appearanceOf} from '../src/sim/pawn-appearance.ts';
import {createMedicalRecord,reconcileMedicalDeath,addResolvedInjury} from '../src/sim/injury-state.ts';
import {BLOOD_UNIT} from '../src/sim/injury-rules.ts';
import {MALNUTRITION_UNIT} from '../src/sim/malnutrition.ts';
import {reconcilePawnHealth} from '../src/sim/health.ts';
import {advanceHumanCorpses} from '../src/sim/human-corpses.ts';
import {captureRoomQuality} from '../src/sim/room-quality.ts';
import {deserializeWorld,serializeWorld,validateWorld} from '../src/sim/serialization.ts';
import {addSocialMemory,opinionCauses,opinionOf} from '../src/sim/social-state.ts';
import {wornPiles} from '../src/sim/pile-index.ts';
import {coreSocialSituationIndex382,coreThoughtIndex382} from '../src/sim/core-thought-indices-382.ts';
import {effectiveCore297} from '../src/sim/core-phase-297.ts';
import {hasOwnTale634,latestTale634,taleOpinionFactor634,TALE_DAYS_634} from '../src/sim/tale-opinions-634.ts';
import {noteRawHumanMeat634,prisonRoomRole634,PRISON_BARRACKS_THOUGHTS_634,PRISON_CELL_THOUGHTS_634,psychologicallyNude634} from '../src/sim/thoughts-634.ts';
import {readingActive295} from '../src/sim/reading-state-295.ts';
import {purchaseNovelScenario482} from './scenarios/novel-v482.ts';
import {recruitmentUiFixture} from './scenarios/prison-camp.ts';
import {medicalCamp} from './scenarios/health.ts';
import {fixtureBuilding} from './scenarios/deconstruction.ts';
import {allowCorpsePiles579} from './scenarios/corpse-permission-579.ts';
import {asOldSchema} from './scenarios/old-schema.ts';
import type {ItemId} from '../src/sim/items.ts';
import {visitorTradeFixture} from './scenarios/visitors.ts';
import {quoteTrade} from '../src/sim/trade-goods.ts';
import {tradingAtContact} from '../src/sim/trade-contact.ts';
import {interruptWork} from '../src/sim/interrupted-cargo.ts';
import {createPrisonerState} from '../src/sim/prisoner-state.ts';
import {prepareLiveStock407} from '../src/sim/trader-animals-407.ts';
import {admitCarriers390} from '../src/sim/visitor-carriers-390.ts';
import {adoptAsColonyAnimal} from '../src/sim/animal-handling.ts';
import {createAnimalMedicalRecord256} from '../src/sim/animal-clinical-age-v256.ts';
import {commitAnimalImpact} from '../src/sim/wildlife-health.ts';
import type {TradeLine} from '../src/sim/trade-state.ts';
import {TICKS_PER_DAY,type Pawn,type World} from '../src/sim/types.ts';

const valid=(w:World)=>expect(validateWorld(w),`tick ${w.tick}`).toEqual([]);
const reload=(w:World)=>deserializeWorld(serializeWorld(w));
function until(w:World,done:()=>boolean,limit:number,what:string){for(let i=0;i<limit&&!done();i++)stepWorld(w);expect(done(),`${what} by tick ${w.tick}`).toBe(true);}
const thought=(w:World,p:Pawn,id:string)=>moodThoughts(w,p).find(t=>t.id===id);
/** The same pawn read as a caravan member. */
const offMap=(w:World,p:Pawn)=>personalMoodThoughts(p,{tick:w.tick,people:{get:id=>w.pawns.find(q=>q.id===id)},items:w.piles.filter(q=>(q.owner.type==='apparel'||q.owner.type==='equipment')&&q.owner.pawnId===p.id),difficultyMood:0,schemaVersion:Number(w.schemaVersion),despawned313:true,seed634:w.seed});
const sex=(w:World,p:Pawn)=>p.appearance?.sex??appearanceOf(p,w.seed).sex;
const tale=(p:Pawn,w:World,otherId:number,kind:string)=>opinionCauses(p,otherId,w.tick,w).find(c=>c.kind===kind);
/** A later date without playing the days: only the age of a tale is read. */
function later<T>(w:World,days:number,read:()=>T):T{const tick=w.tick;w.tick+=Math.round(days*TICKS_PER_DAY);try{return read();}finally{w.tick=tick;}}

describe('Naked (Pawn_ApparelTracker.PsychologicallyNude)',()=>{
 test('a man needs pants, a woman also a shirt, worn through real orders; -6 on and off the map',()=>{
  const w=createWorld(42,32,32),p=w.pawns[0]!;delete p.traits;
  expect(wornPiles(w,p.id)).toEqual([]);
  expect(thought(w,p,'naked')).toMatchObject({offset:-6,kind:'situation',label:'Nu'});
  expect(offMap(w,p).find(t=>t.id==='naked')?.offset).toBe(-6);
  const wear=(item:ItemId)=>{
   // The starting camp already lays a cloth shirt down; pants are dropped on a free cell.
   let pile=w.piles.find(i=>i.item===item&&i.owner.type==='ground');
   if(!pile){
    const free=w.tiles.map((_,i)=>({x:i%w.width,z:Math.floor(i/w.width)})).find(c=>Math.abs(c.x-p.x)<6&&Math.abs(c.z-p.z)<6
     &&w.tiles[c.z*w.width+c.x]!.terrain==='grass'&&!w.resources.some(r=>r.x===c.x&&r.z===c.z)&&!w.structures.some(q=>q.x===c.x&&q.z===c.z)
     &&!w.piles.some(i=>i.owner.type==='ground'&&i.owner.x===c.x&&i.owner.z===c.z)&&!w.pawns.some(q=>q.x===c.x&&q.z===c.z))!;
    addMaterial(w,'apparel',1,{type:'ground',...free},item);refreshStock(w);
    pile=w.piles.find(i=>i.item===item&&i.owner.type==='ground')!;
   }
   expect(applyCommand(w,{type:'order-equipment',pawnId:p.id,itemId:pile.id,action:'wear',queue:false})).toEqual({ok:true});
   until(w,()=>wornPiles(w,p.id).some(i=>i.item===item),2000,`wearing ${item}`);
  };
  wear('cloth-shirt');
  // A shirt alone never covers the legs.
  expect(thought(w,p,'naked')?.offset).toBe(-6);
  wear('cloth-pants');
  expect(thought(w,p,'naked')).toBeUndefined();
  valid(w);
  // Without the shirt, only a woman is naked.
  const pants=wornPiles(w,p.id).filter(i=>i.item==='cloth-pants');
  expect(psychologicallyNude634(p,pants,w.seed)).toBe(sex(w,p)==='female');
  const other=w.pawns[1]!;delete other.traits;
  other.appearance={...appearanceOf(other,w.seed),sex:'male'};expect(psychologicallyNude634(other,[],w.seed)).toBe(true);
  // Nudist, wild person, and someone without legs who only lacks pants.
  other.traits=['nudist'];expect(thought(w,other,'naked')).toBeUndefined();delete other.traits;
  other.wildMan470={revision:1};expect(psychologicallyNude634(other,[],w.seed)).toBe(false);delete other.wildMan470;
  const record=other.health??=createMedicalRecord(w.tick);record.missing.push({part:'left-leg',bornAt:w.tick});
  expect(psychologicallyNude634(other,[],w.seed)).toBe(true);
  record.missing.push({part:'right-leg',bornAt:w.tick});
  expect(psychologicallyNude634(other,[],w.seed)).toBe(false);
  expect(coreThoughtIndex382('naked')).toBe(247);
 });
});

describe('PrisonCell and PrisonBarracks',()=>{
 test('room role workers: one ordinary or one medical bed makes a cell, two beds barracks',()=>{
  expect(prisonRoomRole634(0,0)).toBeUndefined();
  expect(prisonRoomRole634(1,0)).toBe('cell');expect(prisonRoomRole634(0,1)).toBe('cell');
  expect(prisonRoomRole634(1,1)).toBe('cell');   // 170 000 beats 150 101
  expect(prisonRoomRole634(2,0)).toBe('barracks');expect(prisonRoomRole634(0,2)).toBe('barracks');
  expect(prisonRoomRole634(1,2)).toBe('barracks'); // 200 102 beats 170 000
  expect(PRISON_CELL_THOUGHTS_634.map(s=>s?.[1]??null)).toEqual([-2,null,1,2,3,4,5,6,7,8]);
  expect(PRISON_BARRACKS_THOUGHTS_634.map(s=>s?.[1]??null)).toEqual([-4,-2,null,null,1,2,3,4,5,6]);
  expect(coreThoughtIndex382('prison-cell')).toBe(216);expect(coreThoughtIndex382('prison-barracks')).toBe(217);
 });
 test('the prisoner of a real closed cell judges it by impressiveness; an ascetic and a free colonist do not',()=>{
  const {world:w}=recruitmentUiFixture(),[warden,,prisoner]=w.pawns as [Pawn,Pawn,Pawn];
  delete prisoner.traits;
  const room=captureRoomQuality(w).room(prisoner)!;expect(room).toBeTruthy();
  const prison=()=>moodThoughts(w,prisoner).filter(t=>t.id==='prison-cell'||t.id==='prison-barracks');
  const stage=PRISON_CELL_THOUGHTS_634[room.stage];
  expect(prison()).toEqual(stage?[expect.objectContaining({id:'prison-cell',label:stage[0],offset:stage[1]})]:[]);
  expect(thought(w,warden,'prison-cell')).toBeUndefined();
  prisoner.traits=['ascetic'];expect(prison()).toEqual([]);delete prisoner.traits;
  // A second prisoner bed in the same room turns it into barracks; a bed of
  // the colony there cancels both roles.
  const beds=w.structures.filter(s=>s.prisoner);expect(beds).toHaveLength(1);
  const free=[...room.cells].map(i=>({x:i%w.width,z:Math.floor(i/w.width)})).find(c=>
   !w.structures.some(s=>s.x===c.x&&s.z===c.z)&&!w.pawns.some(p=>p.x===c.x&&p.z===c.z))!;
  fixtureBuilding(w,'sleeping-spot',free.x,free.z,0);
  const spot=w.structures.find(s=>s.kind==='sleeping-spot'&&s.x===free.x&&s.z===free.z)!;spot.prisoner=true;
  const two=captureRoomQuality(w).room(prisoner)!,barracks=PRISON_BARRACKS_THOUGHTS_634[two.stage];
  expect(prison()).toEqual(barracks?[expect.objectContaining({id:'prison-barracks',label:barracks[0],offset:barracks[1]})]:[]);
  delete spot.prisoner;expect(prison()).toEqual([]);
 });
});

describe('LoveReading and SkillBookPassion',()=>{
 test('reading a textbook of a passionate skill: +6, +10 for a burning passion, only while reading',()=>{
  const f=purchaseNovelScenario482(),w=f.world,p=w.pawns.find(q=>q.id===f.ids.readerId)!,book=w.piles.find(i=>i.id===f.ids.bookId)!;
  // Prepared: the paid novel becomes a construction textbook.
  book.item='textbook';book.book={revision:2,quality:'normal',title:'Manuel témoin',description:'Leçons.',lessons:[{skill:'construction',gain:.1}]};
  p.skills.construction={...(p.skills.construction??{level:3,xp:0,dailyXp:0}),passion:1};
  const read=()=>moodThoughts(w,p).filter(t=>t.id.startsWith('textbook-'));
  expect(read()).toEqual([]);
  expect(applyCommand(w,{type:'read-book-295',pawnId:p.id,bookId:book.id}).ok).toBe(true);
  expect(read()).toEqual([]);                        // on the way to the book
  until(w,()=>readingActive295(p),600,'reading');
  // LoveReading follows Intellectual alone, for any book.
  const love=()=>moodThoughts(w,p).filter(t=>t.id.startsWith('love-reading'));
  const intellectual=(p.skills.intellectual??={level:3,xp:0,dailyXp:0} as NonNullable<typeof p.skills.intellectual>);
  delete (intellectual as {passion?:number}).passion;expect(love()).toEqual([]);
  intellectual.passion=1;expect(love()).toEqual([expect.objectContaining({id:'love-reading',offset:4})]);
  intellectual.passion=2;expect(love()).toEqual([expect.objectContaining({id:'love-reading-burning',offset:6})]);
  expect(coreThoughtIndex382('love-reading')).toBe(202);
  expect(read()).toEqual([expect.objectContaining({id:'textbook-interesting',offset:6})]);
  p.skills.construction.passion=2;expect(read()).toEqual([expect.objectContaining({id:'textbook-amazing',offset:10})]);
  delete (p.skills.construction as {passion?:number}).passion;expect(read()).toEqual([]);
  p.skills.construction.passion=1;
  until(w,()=>!p.recreation.task,1500,'the end of reading');
  expect(read()).toEqual([]);expect(love()).toEqual([]);
  expect(coreThoughtIndex382('textbook-interesting')).toBe(203);
 },120_000);
});

/** The healthy captive of the recruitment checkpoint, warden outside. */
function prison(){
 const f=recruitmentUiFixture(),w=f.world,[warden,other,prisoner]=w.pawns as [Pawn,Pawn,Pawn];
 for(const p of [warden,other])for(const key of Object.keys(p.priorities) as (keyof Pawn['priorities'])[])p.priorities[key]=0;
 delete warden.background;delete other.background;delete warden.traits;delete other.traits;
 Object.assign(warden,{x:18,z:10});warden.priorities.warden=1;
 valid(w);return {w,warden,other,prisoner};
}

describe('tale opinions (ThoughtWorker_Tale)',()=>{
 test('a real execution: -8 towards the executioner for 70 % of 20 days, then fading to zero; saved and replayed identically',()=>{
  const {w,warden,other,prisoner}=prison();
  expect(tale(other,w,warden.id,'tale-executed-prisoner')).toBeUndefined();
  expect(applyCommand(w,{type:'prisoner-mode',patientId:prisoner.id,mode:'execute'})).toEqual({ok:true});
  const before=serializeWorld(w);
  until(w,()=>prisoner.state==='dead',2000,'the execution');
  expect(latestTale634(w,warden,'ExecutedPrisoner')).toMatchObject({ageCore:expect.any(Number)});
  expect(w.history407!.tales.filter(t=>t.def==='ExecutedPrisoner')).toEqual([expect.objectContaining({
   actors:[expect.objectContaining({reference:`Pawn_${warden.id}`}),expect.objectContaining({reference:`Pawn_${prisoner.id}`})]})]);
  // A colonist never killed this way: no KilledColonist tale for a prisoner.
  expect(w.history407!.tales.some(t=>t.def==='KilledColonist')).toBe(false);
  expect(tale(other,w,warden.id,'tale-executed-prisoner')).toMatchObject({value:-8,label:'A exécuté un prisonnier'});
  expect(tale(warden,w,warden.id,'tale-executed-prisoner')).toBeUndefined();
  const age=latestTale634(w,warden,'ExecutedPrisoner')!.ageCore/60000;
  expect(later(w,13.5-age,()=>tale(other,w,warden.id,'tale-executed-prisoner')?.value)).toBe(-8);
  expect(later(w,17-age,()=>tale(other,w,warden.id,'tale-executed-prisoner')?.value)).toBe(-4);
  expect(later(w,20.1-age,()=>tale(other,w,warden.id,'tale-executed-prisoner'))).toBeUndefined();
  expect(opinionOf(other,warden.id,w.tick,w)).toBeLessThanOrEqual(-8+100);
  valid(w);expect(reload(w)).toEqual(w);
  // Same start, same outcome.
  const again=deserializeWorld(before),dead=()=>again.pawns.find(p=>p.id===prisoner.id)!.state==='dead';
  until(again,dead,2000,'the replayed execution');stepWorld(again,w.tick-again.tick);
  expect(serializeWorld(again)).toBe(serializeWorld(w));
 });
 test('the four factors and Core day counts',()=>{
  expect(TALE_DAYS_634).toEqual({ExecutedPrisoner:20,KilledColonist:50,KilledColonyAnimal:25,SoldPrisoner:30,ButcheredHumanlikeCorpse:20,AteRawHumanlikeMeat:20});
  expect(taleOpinionFactor634('KilledColonist',35*60000)).toBe(1);
  expect(taleOpinionFactor634('KilledColonist',42.5*60000)).toBeCloseTo(.5,5);
  expect(taleOpinionFactor634('KilledColonist',50*60000)).toBe(0);
  expect(['tale-sold-prisoner','tale-executed-prisoner','tale-killed-colonist','tale-killed-colony-animal'].map(coreSocialSituationIndex382)).toEqual([237,238,239,240]);
 });
 test('a colonist killed by a colonist: -10 towards the killer; an execution or an unknown killer records nothing',()=>{
  const w=medicalCamp(4);delete w.relationships;
  const [killer,victim,observer,second]=w.pawns as [Pawn,Pawn,Pawn,Pawn];
  for(const p of w.pawns){delete p.background;delete p.traits;p.social={rng:1,memories:[]};}
  victim.health??=createMedicalRecord(w.tick);addResolvedInjury(victim.health,'heart','cut',20000,()=>.999999);
  reconcilePawnHealth(w,victim,undefined,true,false,undefined,`pawn:${killer.id}`);expect(victim.state).toBe('dead');
  expect(tale(observer,w,killer.id,'tale-killed-colonist')).toMatchObject({value:-10,label:'A tué un colon'});
  expect(tale(second,w,killer.id,'tale-killed-colonist')?.value).toBe(-10);
  // Only a colonist judges.
  observer.faction='outlaws';expect(tale(observer,w,killer.id,'tale-killed-colonist')).toBeUndefined();delete observer.faction;
  second.health??=createMedicalRecord(w.tick);addResolvedInjury(second.health,'heart','cut',20000,()=>.999999);
  reconcilePawnHealth(w,second,undefined,true,false,undefined,undefined);
  expect(w.history407!.tales.filter(t=>t.def==='KilledColonist')).toHaveLength(1);
  valid(w);expect(reload(w)).toEqual(w);
 });
});

/** Declared camp: one colonist is starving, another died of blood loss and his
 * body was materialized by the real corpse step. */
function starving(){
 const w=createWorld(57011,16,16);
 w.tiles=w.tiles.map(()=>({terrain:'grass'}));w.resources=[];w.jobs=[];w.piles=[];w.structures=[];w.stockpiles=[];delete w.wildlife;
 const [eater,other,deceased]=w.pawns as [Pawn,Pawn,Pawn];
 for(const p of w.pawns){p.hunger=100;p.rest=100;p.schedule.fill('work');delete p.traits;delete p.background;for(const key of Object.keys(p.priorities))p.priorities[key as keyof typeof p.priorities]=0;}
 deceased.x=7;deceased.z=4;deceased.health=createMedicalRecord(w.tick);deceased.health.bloodLoss=BLOOD_UNIT;
 reconcileMedicalDeath(deceased.health);reconcilePawnHealth(w,deceased);advanceHumanCorpses(w);
 allowCorpsePiles579(w);
 eater.x=3;eater.z=4;eater.hunger=0;eater.needCooldown=0;eater.planCooldown=0;
 eater.health??=createMedicalRecord(w.tick);eater.health.malnutrition=Math.round(.5*MALNUTRITION_UNIT);
 other.x=12;other.z=12;
 refreshStock(w);
 return {w,eater,other,deceased};
}
const rawOpinion=(p:Pawn)=>p.social?.memories.filter(m=>m.kind==='ate-raw-human-opinion')??[];

describe('AteRawHumanlikeMeat (Cannibalism_Classic)',()=>{
 test('eating a corpse raw: the others think -5 for five days, saved, refused below schema 634',()=>{
  const {w,eater,other}=starving();
  until(w,()=>eater.need?.kind==='eat',60,'the decision to eat');
  until(w,()=>rawOpinion(other).length>0,4000,'the first bite');
  expect(rawOpinion(other)).toEqual([expect.objectContaining({otherId:eater.id,offset:-5})]);
  expect(rawOpinion(eater)).toEqual([]);
  expect(tale(other,w,eater.id,'ate-raw-human-opinion')).toMatchObject({value:-5,label:'A mangé de la chair humaine crue'});
  expect(hasOwnTale634(w,eater,'AteRawHumanlikeMeat')).toBe(true);
  expect(later(w,3.4,()=>tale(other,w,eater.id,'ate-raw-human-opinion')?.value)).toBe(-5);
  expect(later(w,5.1,()=>tale(other,w,eater.id,'ate-raw-human-opinion'))).toBeUndefined();
  // Later bites renew the single memory about the same eater.
  until(w,()=>eater.need?.kind!=='eat',4000,'the end of the meal');
  expect(rawOpinion(other)).toHaveLength(1);
  valid(w);const saved=serializeWorld(w);expect(serializeWorld(deserializeWorld(saved))).toBe(saved);
  // A new saved value: refused as a number alone, removed by the old writer.
  const renumbered=JSON.parse(saved) as {schemaVersion:number;battleLog653?:unknown};renumbered.schemaVersion=633;delete renumbered.battleLog653;
  expect(()=>deserializeWorld(JSON.stringify(renumbered))).toThrow(/social memory/);
  const old=JSON.parse(asOldSchema(saved,633)) as World;
  expect(JSON.stringify(old)).not.toContain('ate-raw-human-opinion');
  expect(()=>deserializeWorld(asOldSchema(saved,633))).not.toThrow();
 });
 test('a cannibal, a butcher or an earlier eater of the last twenty days does not judge; visitors are not told',()=>{
  const w=medicalCamp(4);const [eater,cannibal,earlier,plain]=w.pawns as [Pawn,Pawn,Pawn,Pawn];
  for(const p of w.pawns){delete p.traits;delete p.social;}
  cannibal.traits=['cannibal'];
  noteRawHumanMeat634(w,earlier,[earlier]);
  noteRawHumanMeat634(w,eater,w.pawns);
  expect(rawOpinion(plain)).toHaveLength(1);
  expect(rawOpinion(cannibal)).toEqual([]);expect(rawOpinion(earlier)).toEqual([]);
  // The nullification also applies to a memory already held.
  addSocialMemory(earlier.social??={rng:1,memories:[]},eater.id,'ate-raw-human-opinion',w.tick,1,{pawn:earlier,world:w});
  expect(tale(earlier,w,eater.id,'ate-raw-human-opinion')).toBeUndefined();
  expect(tale(plain,w,eater.id,'ate-raw-human-opinion')?.value).toBe(-5);
  plain.traits=['cannibal'];expect(tale(plain,w,eater.id,'ate-raw-human-opinion')).toBeUndefined();
 });
});

/** A caravan of slavers at contact with the negotiator; the second colonist
 * becomes a prisoner, the fourth is a psychopath. */
function slaveTrade(){
  const {world:w,traderId,pawnId}=visitorTradeFixture(4);
  const p=w.pawns.find(q=>q.id===pawnId)!,t=w.pawns.find(q=>q.id===traderId)!;
  const g=w.visitors!.groups.find(x=>x.id===t.visitor!.group)!;
  g.caravan332={traderKind:'outlander-slaver',factionId:null};g.durationCore=30000;
  const [prisoner,colonist,psychopath]=w.pawns.filter(q=>q!==p&&!q.visitor) as [Pawn,Pawn,Pawn];
  psychopath.traits=['psychopath'];
  expect(applyCommand(w,{type:'area',action:'home',from:{x:0,z:0},to:{x:w.width-1,z:w.height-1}}).ok).toBe(true);
  addMaterial(w,'silver',50,{type:'ground',x:2,z:3},'silver');
  expect(applyCommand(w,{type:'order-trade',pawnId:p.id,traderId:t.id}).ok).toBe(true);
  for(let i=0;i<1200&&!tradingAtContact(w,p,t);i++)stepWorld(w);
  expect(tradingAtContact(w,p,t)).toBe(true);
  for(const q of w.pawns)if(q!==p&&!q.visitor){q.orders.active=null;q.orders.queue=[];}
  interruptWork(w,prisoner);delete prisoner.hostilityResponse;delete prisoner.interruptedCargo;
  Object.assign(prisoner,{faction:'outlaws',need:null,state:'idle',path:[],jobId:null});prisoner.prisoner=createPrisonerState(w,prisoner);
  valid(w);
  return {w,p,t,prisoner,colonist,psychopath,pawnId,traderId};
}

describe('tales of a sale, a butchery and an animal',()=>{
 test('selling a prisoner: -15 towards the seller for the others, not for a psychopath',()=>{
  const {w,p,prisoner,colonist,psychopath,pawnId,traderId}=slaveTrade();
  const lines:TradeLine[]=[{prisonerId:prisoner.id,quantity:-1}];
  const quote=quoteTrade(w,pawnId,traderId,lines);if(!quote.ok)throw Error(quote.reason);
  expect(applyCommand(w,{type:'trade-execute',pawnId,traderId,lines,quote:quote.signature,acceptShortfall:true}).ok).toBe(true);
  expect(w.history407!.tales.filter(t=>t.def==='SoldPrisoner')).toEqual([expect.objectContaining({
   actors:[expect.objectContaining({reference:`Pawn_${p.id}`}),expect.objectContaining({reference:`Pawn_${prisoner.id}`})]})]);
  expect(tale(colonist,w,p.id,'tale-sold-prisoner')).toMatchObject({value:-15,label:'A vendu un prisonnier'});
  expect(tale(psychopath,w,p.id,'tale-sold-prisoner')).toBeUndefined();
  expect(tale(p,w,p.id,'tale-sold-prisoner')).toBeUndefined();
  valid(w);expect(reload(w)).toEqual(w);
 });
 test('butchering a person: the butcher records the tale and no longer judges a raw flesh eater',()=>{
  const {w,eater:cook,other,deceased}=starving();
  cook.hunger=100;delete cook.health!.malnutrition;cook.priorities.cook=1;cook.skills.cooking={level:8,xp:0,dailyXp:0,passion:1};cook.x=3;cook.z=4;
  expect(applyCommand(w,{type:'designate',kind:'butcher-spot',x:8,z:8}).ok).toBe(true);
  const station=w.structures.find(s=>s.kind==='butcher-spot')!;
  expect(applyCommand(w,{type:'bill-add',structureId:station.id}).ok).toBe(true);
  const bill=station.bills![0]!;
  expect(applyCommand(w,{type:'bill-update',structureId:station.id,billId:bill.id,settings:{...bill,filters:{...bill.filters,'human-corpse':true},destination:'drop'}}).ok).toBe(true);
  expect(hasOwnTale634(w,cook,'ButcheredHumanlikeCorpse')).toBe(false);
  until(w,()=>!!w.butchery&&!cook.cooking,600,'the butchery');
  expect(deceased.body?.lostAt).toBeDefined();
  expect(hasOwnTale634(w,cook,'ButcheredHumanlikeCorpse')).toBe(true);
  noteRawHumanMeat634(w,other,w.pawns);
  expect(rawOpinion(cook)).toEqual([]);
  expect(later(w,20.5,()=>hasOwnTale634(w,cook,'ButcheredHumanlikeCorpse'))).toBe(false);
  valid(w);
 });
 test('a colonist who kills a colony animal: -5; a wild animal records nothing',()=>{
  const w=medicalCamp(3);const [killer,observer]=w.pawns as [Pawn,Pawn,Pawn];
  for(const p of w.pawns)delete p.traits;
  const goose=(colony:boolean)=>{
   const [a]=prepareLiveStock407(w,[{species:'goose',sex:'female'}],1,w.nextId++,[{x:killer.x,z:killer.z}],[{x:killer.x,z:killer.z}]);
   admitCarriers390(w,[a!]);delete a!.traderCarrier390;if(colony)adoptAsColonyAnimal(w,a!);return a!;
  };
  const strike=(a:ReturnType<typeof goose>)=>{
   const record=createAnimalMedicalRecord256(w,a);addResolvedInjury(record,'heart','cut',20000,()=>.999999);
   commitAnimalImpact(w,a,record,{rng:w.rng},undefined,`pawn:${killer.id}`);expect(a.state).toBe('dead');
  };
  strike(goose(false));
  expect(w.history407?.tales.some(t=>t.def==='KilledColonyAnimal')??false).toBe(false);
  strike(goose(true));
  expect(tale(observer,w,killer.id,'tale-killed-colony-animal')).toMatchObject({value:-5,label:'A tué un animal de la colonie'});
  expect(later(w,25.1,()=>tale(observer,w,killer.id,'tale-killed-colony-animal'))).toBeUndefined();
 });
});
