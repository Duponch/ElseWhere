import {describe,expect,test} from 'vitest';
import {medicalCamp} from './scenarios/health.ts';
import {asOldSchema} from './scenarios/old-schema.ts';
import {stepWorld} from '../src/sim/engine.ts';
import {deserializeWorld,serializeWorld,validateWorld} from '../src/sim/serialization.ts';
import {opinionCauses,opinionOf} from '../src/sim/social-state.ts';
import {marriageProposalWeight412,performRomanceExchange,romanceSelectionWeight,romanceSuccessChance} from '../src/sim/romance.ts';
import {lovinAgeFactor625,romanceChance625,inverseLerp625} from '../src/sim/romance-core-625.ts';
import {livingLoveRelations625,affairOpinionOffset625} from '../src/sim/love-relations-625.ts';
import {romanceMoodThoughtsAt,romanceOpinionCauses,ROMANCE_MEMORY_DEFINITIONS,validRomanceMemoryShape} from '../src/sim/romance-memories.ts';
import {relationshipIndex,replaceRelationshipLinks} from '../src/sim/relationship-runtime.ts';
import {notifyPrisonerSold615} from '../src/sim/pawn-trade-615.ts';
import {createPawnAppearance} from '../src/sim/pawn-appearance.ts';
import {HUMAN_YEAR_TICKS} from '../src/sim/human-age.ts';
import {createDeteriorationState} from '../src/sim/deterioration-content.ts';
import {SCHEMA_VERSION,type Pawn,type World} from '../src/sim/types.ts';
import type {RelationshipLink} from '../src/sim/relationship-state.ts';

const SEXES=['male','female','female','male','female'] as const;
/** People of 30 years, all bisexual (so that the fixture does not depend on drawn sexuality) with fixed sexes. */
function camp(count=4):World {
 const w=medicalCamp(count);delete w.relationships;
 for(const [n,p] of w.pawns.entries()){
  p.x=12+n;p.z=12;delete p.background;p.age={biologicalTicks:30*HUMAN_YEAR_TICKS,chronologicalTicks:1000*HUMAN_YEAR_TICKS};
  p.social={rng:1,memories:[]};delete p.romanceMemories;p.priorities.basic=0;
  p.traits=[...(p.traits??[]).filter(t=>!['gay','bisexual','asexual','pretty','ugly','beautiful'].includes(t)),'bisexual'];
  p.appearance=createPawnAppearance(w.seed,p.id,p.name,SEXES[n]!);
 }
 return w;
}
const setSex=(w:World,p:Pawn,sex:'male'|'female')=>{p.appearance=createPawnAppearance(w.seed,p.id,p.name,sex);};
const orient=(p:Pawn,trait:'gay'|'bisexual'|'straight')=>{p.traits=[...(p.traits??[]).filter(t=>t!=='gay'&&t!=='bisexual'),...trait==='straight'?[]:[trait]];};
function fond(w:World,a:Pawn,b:Pawn,ab=15,ba=15):void {
 const memories=(otherId:number,value:number)=>{
  const count=value<=20.55?1:5,total=Array.from({length:count},(_,n)=>.9**n).reduce((sum,n)=>sum+n,0);
  return Array.from({length:count},()=>({otherId,kind:'deep-talk' as const,at:w.tick,offset:value/total}));
 };
 a.social={rng:a.social?.rng??1,memories:[...(a.social?.memories??[]).filter(m=>m.otherId!==b.id),...memories(b.id,ab)]};
 b.social={rng:b.social?.rng??1,memories:[...(b.social?.memories??[]).filter(m=>m.otherId!==a.id),...memories(a.id,ba)]};
}
const link=(kind:RelationshipLink['kind'],a:Pawn,b:Pawn,at=0):RelationshipLink=>({kind,aId:Math.min(a.id,b.id),bId:Math.max(a.id,b.id),recordedAt:at});
function setLinks(w:World,...links:RelationshipLink[]):void {expect(replaceRelationshipLinks(w,links)).toBe(true);}
/** A hand-set clock, as the wedding fixtures do. */
const settle=(w:World)=>{w.corePathBudget297!.tick=w.tick;w.deterioration=createDeteriorationState(w.seed,w.tick);for(const p of w.pawns)if(p.health)p.health.tick=w.tick;};
/** Performs the attempt from successive social seeds on clones until it ends as asked. */
function attempt(base:World,aId:number,bId:number,outcome:'formed'|'rebuffed'){
 for(let n=1;n<400;n++){
  const rng=(n*2654435761)>>>0,w=structuredClone(base),a=w.pawns.find(p=>p.id===aId)!,b=w.pawns.find(p=>p.id===bId)!;a.social!.rng=rng;
  if(performRomanceExchange(w,a,b,'romance-attempt')===outcome)return {w,a,b};
 }
 throw new Error(`No ${outcome} romance attempt in 400 seeds`);
}
const kinds=(p:Pawn,otherId:number)=>(p.romanceMemories??[]).filter(m=>m.otherId===otherId).map(m=>m.kind).sort();

describe('Schema 625 — the romance of Core 1.6',()=>{
 test('LovinAgeFactor depends on the sex of the one who looks and ramps from 16 to 18 years',()=>{
  expect(lovinAgeFactor625('male',30,30)).toBe(1);
  // A man: as attractive from 10 years older to 3 years younger, down to .2 at 10 years older and at 30 years younger.
  expect(lovinAgeFactor625('male',30,20)).toBe(1);expect(lovinAgeFactor625('male',30,33)).toBe(1);
  expect(lovinAgeFactor625('male',30,36.5)).toBeCloseTo(.6,10);expect(lovinAgeFactor625('male',30,40)).toBeCloseTo(.2,10);
  expect(lovinAgeFactor625('male',30,18)).toBeCloseTo(.92,10);expect(lovinAgeFactor625('male',60,40)).toBeCloseTo(.6,10);expect(lovinAgeFactor625('male',60,30)).toBeCloseTo(.2,10);
  // A woman the other way round.
  expect(lovinAgeFactor625('female',30,27)).toBe(1);expect(lovinAgeFactor625('female',30,40)).toBe(1);
  expect(lovinAgeFactor625('female',30,24)).toBeCloseTo(.2+.8*4/7,10);expect(lovinAgeFactor625('female',30,45)).toBeCloseTo(.8,10);
  expect(lovinAgeFactor625('female',30,20)).toBeCloseTo(.2,10);
  // Teenagers: nothing at 16, half at 17, the full curve from 18.
  expect(lovinAgeFactor625('male',30,16)).toBe(0);expect(lovinAgeFactor625('male',30,15)).toBe(0);
  expect(lovinAgeFactor625('male',30,17)).toBeCloseTo(.5*(.2+.8*17/20),10);expect(lovinAgeFactor625('male',30,18)).toBeCloseTo(.92,10);
  expect(lovinAgeFactor625('female',17,17)).toBeCloseTo(.25,10);
 });

 test('a 17 year old is no longer refused outright, a 15 year old still is',()=>{
  const w=camp(),[a,b]=w.pawns as [Pawn,Pawn];fond(w,a,b,30,30);
  expect(romanceSelectionWeight(w,a,b)).toBeGreaterThan(0);
  b.age!.biologicalTicks=17*HUMAN_YEAR_TICKS;
  expect(romanceChance625(w,a,b)).toBeCloseTo(.5*(.2+.8*17/20),10);
  expect(romanceSelectionWeight(w,a,b)).toBeGreaterThan(0);
  b.age!.biologicalTicks=15*HUMAN_YEAR_TICKS;
  expect(romanceSelectionWeight(w,a,b)).toBe(0);expect(romanceSuccessChance(w,a,b)).toBe(0);
 });

 test('sex factors of RandomSelectionWeight: a woman starts at .15, a pair of the same sex at .15 unless both are gay',()=>{
  const w=camp(),[man,woman,woman2,man2]=w.pawns as [Pawn,Pawn,Pawn,Pawn];
  for(const [x,y] of [[man,woman],[woman,man],[man,man2],[woman,woman2],[woman2,woman]] as const)fond(w,x,y,50,50);
  expect(romanceChance625(w,man,woman)).toBe(1);
  const base=1.15*inverseLerp625(5,100,opinionOf(man,woman.id,w.tick,w));
  expect(romanceSelectionWeight(w,man,woman)).toBeCloseTo(base,10);
  expect(romanceSelectionWeight(w,woman,man)).toBeCloseTo(base*.15,10);
  expect(romanceSelectionWeight(w,man,man2)).toBeCloseTo(base*.15,10);
  expect(romanceSelectionWeight(w,woman,woman2)).toBeCloseTo(base*.15*.15,10);
  // Both gay women: the initiator is gay (1) and the pair is of two gay people (1).
  orient(woman,'gay');orient(woman2,'gay');
  expect(romanceSelectionWeight(w,woman,woman2)).toBeCloseTo(base,10);
  // A gay woman towards a bisexual one: the initiator counts 1, the pair .15.
  orient(woman2,'bisexual');
  expect(romanceSelectionWeight(w,woman,woman2)).toBeCloseTo(base*.15,10);
  // A man and a woman, the man gay: his attraction to her is nil anyway.
  orient(man,'gay');
  expect(romanceSelectionWeight(w,man,woman)).toBe(0);
 });

 test('a person with a partner is no longer shut out: an unwilling initiator weighs by the opinion of the partner (num4)',()=>{
  const w=camp(),[a,b,c,d]=w.pawns as [Pawn,Pawn,Pawn,Pawn];
  fond(w,a,b,50,50);const alone=romanceSelectionWeight(w,a,b);expect(alone).toBeGreaterThan(0);
  setLinks(w,link('lover',a,c));
  expect(livingLoveRelations625(w,a.id)).toEqual([{otherId:c.id,kind:'lover'}]);
  const withPartner=romanceSelectionWeight(w,a,b),opinion=opinionOf(a,c.id,w.tick,w);
  expect(opinion).toBeLessThan(50);expect(opinion).toBeGreaterThan(-50);
  expect(withPartner).toBeCloseTo(alone*inverseLerp625(50,-50,opinion),10);expect(withPartner).toBeGreaterThan(0);expect(withPartner).toBeLessThan(alone);
  // Fond enough of the partner (opinion 50 or more) and the weight is nil.
  fond(w,a,c,60,60);expect(opinionOf(a,c.id,w.tick,w)).toBeGreaterThanOrEqual(50);expect(romanceSelectionWeight(w,a,b)).toBe(0);
  // Two living love relations: one more is willing again (the base game only forbids the second).
  fond(w,a,c,0,0);setLinks(w,link('lover',a,c),link('lover',a,d));
  expect(romanceSelectionWeight(w,a,b)).toBeCloseTo(alone,10);
  // A dead partner is not a living love relation.
  setLinks(w,link('lover',a,c));c.state='dead';expect(livingLoveRelations625(w,a.id)).toEqual([]);
  expect(romanceSelectionWeight(w,a,b)).toBeCloseTo(alone,10);
  // A pair who already are partners weigh nothing.
  c.state='idle';setLinks(w,link('lover',a,b));expect(romanceSelectionWeight(w,a,b)).toBe(0);
 });

 test('PartnerFactor of the recipient: .6 for a lover, .1 for a fiance, .3 for a spouse, times its opinion and unattraction',()=>{
  const w=camp(),[a,b,c,d]=w.pawns as [Pawn,Pawn,Pawn,Pawn];
  // b is a straight woman; her partner c is a woman too, so she is not attracted to her (factor 0 -> 1 - 0).
  orient(b,'straight');setSex(w,b,'female');setSex(w,c,'female');setSex(w,a,'male');setSex(w,d,'male');
  fond(w,a,b,50,50);fond(w,b,c,20,20);
  const alone=romanceSuccessChance(w,a,b);expect(alone).toBeGreaterThan(0);expect(romanceChance625(w,b,c)).toBe(0);
  for(const [kind,factor] of [['lover',.6],['fiance',.1],['spouse',.3]] as const){
   setLinks(w,link(kind,b,c));
   const opinion=opinionOf(b,c.id,w.tick,w);expect(opinion).toBeGreaterThan(0);expect(opinion).toBeLessThan(100);
   expect(romanceSuccessChance(w,a,b)).toBeCloseTo(alone*factor*inverseLerp625(100,0,opinion),10);
  }
  // A partner she finds attractive (a man) cancels it entirely: 1 - factor of 1 is 0.
  setSex(w,c,'male');setLinks(w,link('lover',b,c));expect(romanceChance625(w,b,c)).toBe(1);expect(romanceSuccessChance(w,a,b)).toBe(0);
  // Two love relations: willing, no factor.
  setLinks(w,link('lover',b,c),link('lover',b,d));expect(romanceSuccessChance(w,a,b)).toBeCloseTo(alone,10);
 });

 test('success leaves the lover for the new one: ex-lover, CheatedOnMe and its mood, a letter, saved and replayed',()=>{
  const base=camp(),[a,b,c]=base.pawns as [Pawn,Pawn,Pawn];
  base.tick=366000;settle(base);setLinks(base,link('lover',a,c,100));fond(base,a,b,80,80);
  const {w,a:x,b:y}=attempt(base,a.id,b.id,'formed');const left=w.pawns.find(p=>p.id===c.id)!;
  expect(relationshipIndex(w).kinds(x.id,y.id)).toEqual(['lover']);
  expect(relationshipIndex(w).kinds(x.id,left.id)).toEqual(['ex-lover']);
  expect(kinds(left,x.id)).toEqual(['cheated-mood','cheated-opinion']);
  expect(kinds(x,left.id)).toEqual([]);expect(kinds(y,x.id)).toEqual([]);
  expect(romanceOpinionCauses(left,x.id,w.tick)[0]).toMatchObject({kind:'cheated-opinion',count:1,value:-70,label:'M’a trompé'});
  expect(opinionCauses(left,x.id,w.tick,w).find(cause=>cause.kind==='romance-cheated-opinion')).toMatchObject({value:-70});
  const mood=romanceMoodThoughtsAt(left,w.tick,{get:id=>w.pawns.find(p=>p.id===id)});
  expect(mood.map(t=>t.offset)).toEqual([-20]);expect(mood[0]!.label).toContain('Trompé par');
  expect(ROMANCE_MEMORY_DEFINITIONS['cheated-opinion']).toMatchObject({days:120,offset:-70,limit:300,perOther:1});
  expect(ROMANCE_MEMORY_DEFINITIONS['cheated-mood']).toMatchObject({days:25,offset:-20,limit:2});
  // The letter tells of the separation, as Core's LetterNoLongerLovers does.
  const letter=w.letters352!.archive.findLast(entry=>'cls' in entry&&entry.title.startsWith('Nouveaux amants'));
  expect(letter).toMatchObject({cls:'positive'});expect((letter as {text:string}).text).toContain('ne sont plus amants');
  expect(validateWorld(w)).toEqual([]);
  // Saved, loaded and continued: the same world.
  const text=serializeWorld(w),loaded=deserializeWorld(text);expect(serializeWorld(loaded)).toBe(text);
  stepWorld(w,90);stepWorld(loaded,90);expect(serializeWorld(w)).toBe(serializeWorld(loaded));
  // The memories expire on their own clocks: 25 days for the mood, 120 for the opinion.
  const later=structuredClone(w);later.tick+=26*6000;
  expect(romanceMoodThoughtsAt(later.pawns.find(p=>p.id===c.id)!,later.tick,{get:()=>({name:'x'})})).toEqual([]);
  expect(romanceOpinionCauses(later.pawns.find(p=>p.id===c.id)!,a.id,later.tick)).toHaveLength(1);
 });

 test('a spouse is never left: the new lover makes an Affair, the letter says so and the spouse thinks -70',()=>{
  const base=camp(),[a,b,c]=base.pawns as [Pawn,Pawn,Pawn];
  base.tick=366000;settle(base);setLinks(base,link('spouse',a,c,100));fond(base,a,b,80,80);
  const {w,a:x,b:y}=attempt(base,a.id,b.id,'formed');const spouse=w.pawns.find(p=>p.id===c.id)!;
  expect(relationshipIndex(w).kinds(x.id,spouse.id)).toEqual(['spouse']);expect(relationshipIndex(w).kinds(x.id,y.id)).toEqual(['lover']);
  expect(spouse.romanceMemories).toBeUndefined();
  // Exactly two living love relations: ThoughtWorker_Affair, -70 from the spouse.
  expect(affairOpinionOffset625(w,x,spouse)).toBe(-70);
  expect(opinionCauses(spouse,x.id,w.tick,w).find(cause=>cause.kind==='trait-affair')).toMatchObject({value:-70,label:'Liaison'});
  expect(affairOpinionOffset625(w,y,spouse)).toBe(0);
  const letter=w.letters352!.archive.findLast(entry=>'cls' in entry&&entry.title.startsWith('Liaison'));
  expect(letter).toMatchObject({cls:'negative'});expect((letter as {text:string}).text).toContain('liaison');
  // A third love relation: Core's GotMarried_SpouseCount_Three does not exist without Ideology, so nobody is unwilling and nothing is a affair.
  const third=structuredClone(w),[p,q,r,s]=third.pawns as [Pawn,Pawn,Pawn,Pawn];
  setLinks(third,link('spouse',p,r,100),link('lover',p,q),link('lover',p,s));
  expect(affairOpinionOffset625(third,p,r)).toBe(0);
  // The spouse who died makes no affair either.
  setLinks(third,link('spouse',p,r,100),link('lover',p,q));r.state='dead';expect(livingLoveRelations625(third,p.id)).toEqual([{otherId:q.id,kind:'lover'}]);
  expect(validateWorld(w)).toEqual([]);
 });

 test('a marriage proposal needs both to be willing to take one more fiance or spouse',()=>{
  const w=camp(),[a,b,c]=w.pawns as [Pawn,Pawn,Pawn];
  w.tick=366000;settle(w);setLinks(w,link('lover',a,b,100));fond(w,a,b,60,60);
  expect(marriageProposalWeight412(w,a,b)).toBeGreaterThan(0);
  // a already is the fiance of c: unwilling to take another.
  setLinks(w,link('lover',a,b,100),link('fiance',a,c,100));expect(marriageProposalWeight412(w,a,b)).toBe(0);
  // b already is the spouse of c.
  setLinks(w,link('lover',a,b,100),link('spouse',b,c,100));expect(marriageProposalWeight412(w,a,b)).toBe(0);
  // A lover does not count.
  setLinks(w,link('lover',a,b,100),link('lover',a,c,100));expect(marriageProposalWeight412(w,a,b)).toBeGreaterThan(0);
  // Two spouses or fiances: Core's Three does not exist in the base game, so willing again.
  const d=w.pawns[3]!;setLinks(w,link('lover',a,b,100),link('fiance',a,c,100),link('spouse',a,d,100));expect(marriageProposalWeight412(w,a,b)).toBeGreaterThan(0);
 });

 test('the wedding and honeymoon memories of the living spouses go when a person is sold',()=>{
  const w=camp(),[a,b,c]=w.pawns as [Pawn,Pawn,Pawn];
  setLinks(w,link('spouse',a,b,100));
  a.romanceMemories=[{otherId:b.id,kind:'newlywed',at:w.tick},{otherId:b.id,kind:'honeymoon-opinion',at:w.tick},{otherId:b.id,kind:'wedding-guest',at:w.tick}];
  c.romanceMemories=[{otherId:b.id,kind:'newlywed',at:w.tick}];
  notifyPrisonerSold615(w,c,b,undefined);
  // GotMarried and HoneymoonPhase of the spouse go; the guest memory and a non-spouse's memories stay.
  expect(kinds(a,b.id)).toEqual(['wedding-guest']);expect(kinds(c,b.id)).toEqual(['newlywed']);
 });

 test('the new memories persist in 625 and are refused one schema earlier',()=>{
  const w=camp(),[a,b]=w.pawns as [Pawn,Pawn];
  a.romanceMemories=[{otherId:b.id,kind:'cheated-opinion',at:w.tick},{otherId:b.id,kind:'cheated-mood',at:w.tick}];
  expect(SCHEMA_VERSION).toBeGreaterThanOrEqual(625);expect(validateWorld(w)).toEqual([]);
  const text=serializeWorld(w);expect(serializeWorld(deserializeWorld(text))).toBe(text);
  expect(validRomanceMemoryShape(a.romanceMemories,625,w.tick)).toBe(true);expect(validRomanceMemoryShape(a.romanceMemories,624,w.tick)).toBe(false);
  const forged=JSON.parse(text) as {schemaVersion:number};forged.schemaVersion=624;
  expect(()=>deserializeWorld(JSON.stringify(forged))).toThrow();
  // The old-schema projection removes them and loads as a neutral migration.
  expect(validateWorld(deserializeWorld(asOldSchema(text,624)))).toEqual([]);
  const stripped=JSON.parse(asOldSchema(text,624)) as {pawns:{romanceMemories?:unknown}[]};expect(stripped.pawns.every(p=>p.romanceMemories===undefined)).toBe(true);
  // At most two moods and one opinion per other person.
  expect(validRomanceMemoryShape([{otherId:2,kind:'cheated-opinion',at:0},{otherId:2,kind:'cheated-opinion',at:1}],625,10)).toBe(false);
  expect(validRomanceMemoryShape([1,2,3].map(at=>({otherId:2+at,kind:'cheated-mood',at})),625,10)).toBe(false);
 });
});
