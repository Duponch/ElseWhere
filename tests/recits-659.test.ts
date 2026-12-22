import {describe,expect,test} from 'vitest';
import {createWorld,stepWorld} from '../src/sim/engine.ts';
import {deserializeWorld,serializeWorld,validateWorld} from '../src/sim/serialization.ts';
import {cullTales659,recordIncidentTale659,recordMajorThreat659,recordTale659,taleInterest659,taleRule659,UNUSED_VOLATILE_LIMIT_659} from '../src/sim/tales-659.ts';
import {advanceMasteries659,advanceNakedWalkers659,mentalTale659} from '../src/sim/tale-moments-659.ts';
import {majorThreatChance659} from '../src/sim/combat-tales-659.ts';
import {artDescription408,createArtInscription408,resolveArtTale408} from '../src/sim/art-tales-408.ts';
import {TALE_TEXTS_659,taleScenes659} from '../src/sim/tale-texts-659.ts';
import {CORE_TALES_407,type CoreTale407} from '../src/sim/history-core-defs-407.ts';
import {ART_TALE_FACTS_408} from '../src/sim/art-tale-facts-408.ts';
import {learnSkill} from '../src/sim/skills.ts';
import {enableWildlife} from '../src/sim/wildlife.ts';
import {attachAnimalFire} from '../src/sim/fire.ts';
import {asOldSchema} from './scenarios/old-schema.ts';
import type {Tale407} from '../src/sim/history-407.ts';
import {TICKS_PER_DAY,type World} from '../src/sim/types.ts';

const valid=(w:World)=>expect(validateWorld(w),`tick ${w.tick}`).toEqual([]);
const reload=(w:World)=>deserializeWorld(serializeWorld(w));
const defs=(w:World)=>(w.history407?.tales??[]).map(t=>t.def);
const tale=(id:number,def:CoreTale407,date:number,pawn=1,extra:Partial<Tale407>={}):Tale407=>({id,date,def,actors:[{name:'X',reference:`Pawn_${pawn}`,kind:'Human'}],...extra});
const DAY=60_000;

describe('the rules of TaleDef and TaleManager',()=>{
 test('class, expiry and interest of Core',()=>{
  expect(taleRule659('Wounded')).toMatchObject({kind:'volatile'});expect(taleRule659('MajorThreat').kind).toBe('historical');
  expect(taleRule659('KilledColonist')).toMatchObject({kind:'expirable',days:50});expect(taleRule659('ExecutedPrisoner').days).toBe(20);
  const [base]=ART_TALE_FACTS_408.Wounded!;
  expect(taleInterest659(tale(1,'Wounded',0),25*DAY)).toBeCloseTo(base/2,6);
  expect(taleInterest659(tale(1,'Wounded',0,1,{artUses408:1}),0)).toBeCloseTo(base/4,6);
  expect(taleInterest659(tale(1,'Wounded',0),500*DAY)).toBe(.01);
 });
 test('350 unused volatile tales at most: the least interesting leaves, a used one stays; expired and doubled ones leave',()=>{
  const many=Array.from({length:UNUSED_VOLATILE_LIMIT_659},(_,i)=>tale(i+1,'Wounded',i<10?0:49*DAY,i+1)),used=tale(900,'Wounded',0,900,{artUses408:1}),last=tale(1000,'Wounded',49*DAY,1000);
  const kept=cullTales659([used,...many,last],last);
  expect(kept).toHaveLength(UNUSED_VOLATILE_LIMIT_659+1);expect(kept).toContain(used);expect(kept.some(t=>t.id===1)).toBe(false);expect(kept).toContain(last);
  const one=tale(1,'KilledColonist',0,5),two=tale(2,'KilledColonist',10*DAY,5),other=tale(3,'KilledColonist',10*DAY,6);
  expect(cullTales659([one,other,two],two).map(t=>t.id)).toEqual([3,2]);
  const late=tale(4,'Wounded',59*DAY,9);expect(cullTales659([one,other,late],late).map(t=>t.id)).toEqual([3,4]);
 });
 test('only about the colony, and half of the small ones are ignored by a private draw',()=>{
  const w=createWorld(9,24,24),p=w.pawns[0]!,stranger=structuredClone(p);stranger.faction='outlanders';stranger.id=9999;
  const rng=w.rng;
  expect(recordTale659(w,'Wounded',[stranger])).toBe(false);expect(recordTale659(w,'Wounded',[stranger,p])).toBe(true);
  let kept=0;for(let i=0;i<400;i++){w.tick++;if(recordTale659(w,'Vomited',[p]))kept++;}
  // ignoreChance .5 read twice: one in four.
  expect(kept).toBeGreaterThan(60);expect(kept).toBeLessThan(140);expect(w.rng).toBe(rng);
 });
 test('every tale has a title and scenes, without a hole for its actors',()=>{
  for(const def of CORE_TALES_407){
   if(!TALE_TEXTS_659[def])continue;
   for(const scene of taleScenes659(def,{a:'Ada',b:'Boris',d:'riz'}))expect(scene,def).not.toMatch(/[{}]|undefined/);
  }
 });
});

describe('moments',()=>{
 test('a break, its kind: berserk, gave up, the others none',()=>{
  const w=createWorld(10,24,24),[a,b,c]=w.pawns as [World['pawns'][0],World['pawns'][0],World['pawns'][0]];
  mentalTale659(w,a,'berserk');mentalTale659(w,b,'give-up-exit');mentalTale659(w,c,'food-binge');
  expect(defs(w)).toEqual(['MentalStateBerserk','MentalStateGaveUp']);
 });
 test('level 14 reached: one tale at the end of the tick, then none',()=>{
  const w=createWorld(11,24,24),p=w.pawns[0]!;p.skills.mining={level:13,xp:0,dailyXp:0,passion:2};
  for(let i=0;i<400&&p.skills.mining.level<14;i++){p.skills.mining.dailyXp=0;learnSkill(p.skills.mining,1e6,p);}
  expect(p.skills.mining.level).toBe(14);
  advanceMasteries659(w);expect(defs(w).filter(d=>d==='GainedMasterSkillWithPassion')).toHaveLength(1);
  advanceMasteries659(w);expect(defs(w).filter(d=>d==='GainedMasterSkillWithPassion')).toHaveLength(1);
 });
 test('a naked walk is told once a day at most',()=>{
  const w=createWorld(12,24,24);for(let i=0;i<60;i++){w.tick=(i+1)*TICKS_PER_DAY+w.pawns[0]!.id;advanceNakedWalkers659(w);}
  const n=defs(w).filter(d=>d==='WalkedNaked').length;expect(n).toBeGreaterThan(0);expect(n).toBeLessThan(40);
 });
 test('an animal on fire and an incident leave a tale; a great threat has no person',()=>{
  const w=createWorld(13,32,32);delete w.wildlife;enableWildlife(w,1);const animal=w.wildlife!.animals[0]!;
  for(let i=0;i<40&&!defs(w).includes('WasOnFire');i++){stepWorld(w);delete w.fires;delete animal.burning;if(!attachAnimalFire(w,animal.id))break;}
  recordIncidentTale659(w,'Eclipse' as CoreTale407);recordMajorThreat659(w,'Raid de pirates');
  expect(w.history407!.tales.at(-1)).toMatchObject({def:'MajorThreat',label:'Raid de pirates',actors:[]});
  delete w.fires;delete animal.burning;valid(w);expect(reload(w)).toEqual(w);
 });
 test('the threat of a kill: a victim of 100 points is never one, of 400 always',()=>{
  expect([50,100,250,400,900].map(majorThreatChance659)).toEqual([0,0,.5,1,1]);
 });
});

describe('art, tombs and saves',()=>{
 test('a sculpture takes one of these tales, describes it in French and spends its interest',()=>{
  const w=createWorld(14,24,24),p=w.pawns[0]!,q=w.pawns[1]!;
  recordTale659(w,'DidSurgery',[p,q]);recordTale659(w,'TradedWith',[p,q]);recordTale659(w,'CollapseDodged',[q]);
  let told=0;
  for(let id=1000;id<1060;id++){
   const ink=createArtInscription408(w,p,id);if(ink.taleRef?.nativeTale408===undefined)continue;
   told++;const t=resolveArtTale408(w.history407!,ink.taleRef)!;expect(t).toBeDefined();
   const text=artDescription408(w.history407,ink)!;expect(text.length).toBeGreaterThan(20);expect(text).not.toMatch(/[{}]|undefined/);
  }
  expect(told).toBeGreaterThan(20);expect(w.history407!.tales.some(t=>(t.artUses408??0)>0)).toBe(true);valid(w);expect(reload(w)).toEqual(w);
 });
 test('two identical games write the same tales; a game under 407 keeps none',()=>{
  const play=()=>{const w=createWorld(15,28,28);for(let i=0;i<1500;i++)stepWorld(w);return w;};
  const a=play(),b=play();expect(a.history407).toEqual(b.history407);expect(a.rng).toBe(b.rng);valid(a);
  const w=createWorld(16,24,24);recordTale659(w,'DidSurgery',[w.pawns[0]!,w.pawns[1]!]);
  expect(deserializeWorld(asOldSchema(serializeWorld(w),406)).history407?.tales??[]).toEqual([]);
  expect(deserializeWorld(asOldSchema(serializeWorld(w),658)).history407!.tales).toHaveLength(1);
 });
});
