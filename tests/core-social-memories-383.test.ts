import {expect,it} from 'vitest';
import {readFileSync} from 'node:fs';
import {readRwsSave} from '../src/import/rimworld/rws-save.ts';
import {convertRwsSave} from '../src/import/rimworld/convert.ts';
import {items,at,parseXml} from '../src/import/rimworld/xml.ts';
import {validateWorld,serializeCampaignUnchecked,deserializeCampaign} from '../src/sim/serialization.ts';
import {socialAgeCore383,socialCoreExpiry383,nextMemoryInterval383} from '../src/sim/social-memory-core-383.ts';
import {groupHashOffset256} from '../src/sim/group-core-cadence-256.ts';
import {addSocialMemory,expireSocialMemories,insultMoodMemories,kindWordsMoodMemories,memoryOffset,opinionOf} from '../src/sim/social-state.ts';
import {exchangeSocial} from '../src/sim/social.ts';
import {validateHumanSocial} from '../src/sim/social-save.ts';
import {forgetHumanMemory382} from '../src/sim/human-alzheimer-382.ts';
import {animalClinicalRandom256} from '../src/sim/animal-condition-medical-frontier-256.ts';
import {prepareSuspendedHumanResume271} from '../src/sim/suspended-human-clock-271.ts';
import {medicalCamp} from './scenarios/health.ts';
import {rememberIngestionAt} from '../src/sim/wellbeing.ts';

const fixture=readFileSync('tests/fixtures/rws/petite-colonie.rws','utf8');
const row=(def:string,age:number,extras='')=>`<li><def>${def}</def><age>${age}</age>${extras}</li>`;
const speaker='<otherPawn>Thing_Human2</otherPawn>';

it('closed-form next memory interval is the original signed hash cadence, including a wrap',()=>{
 for(const id of [1,17,182,12345,2147483647]){
  const offset=groupHashOffset256(id),wrap=2147483648-offset;
  for(const core of [0,150,1234567,wrap-50,wrap-1,wrap,wrap+1]){
   const start=Math.max(0,core),tick=Math.floor(start/10),phase=start%10;let next=start+1;
   while((((next|0)+offset)|0)%150!==0)next++;
   expect(nextMemoryInterval383(id,tick,phase)).toBe(Math.ceil(next/10));
  }
 }
});
function source(){
 const save=readRwsSave(fixture),a=save.maps[0]!.things.find(t=>t.id==='Human1')!.node;
 const mood=items(a,'needs/needs').find(n=>at(n,'def')?.text==='Mood')!;
 mood.children.push(parseXml(`<thoughts><memories><memories>${[
  row('Insulted',150,`${speaker}<opinionOffset>-14.25</opinionOffset><moodPowerFactor>0.95</moodPowerFactor>`),
  row('AteFineMeal',3000),
  row('DeepTalk',1050000,`${speaker}<opinionOffset>12.75</opinionOffset><moodPowerFactor>0.85</moodPowerFactor>`),
  row('InsultedMood',150,speaker),
  // The original positive opinion might already have been forgotten. No
  // importer or reader is allowed to regenerate it from its mood sibling.
  row('KindWordsMood',120000,speaker),
  row('Chitchat',59850,`${speaker}<opinionOffset>0.3</opinionOffset>`),
 ].join('')}</memories></memories></thoughts>`));
 const c=convertRwsSave(save,{planet:false}),p=c.world.pawns.find(q=>q.id===c.thingIds.get('Human1'))!,other=c.thingIds.get('Human2')!;
 return {w:c.world,p,other,notes:c.notes};
}

it('adopts real source ordinal, unrounded Core ages and separate moral instances, then serializes exactly',()=>{
 const {w,p,other,notes}=source(),m=p.social!.memories;
 expect(m.map(x=>[x.kind,x.sourceMemoryOrdinal383,x.core383?.ageCore])).toEqual([
  ['insult',0,150],['deep-talk',2,1050000],['insult-mood',3,150],['kind-words-mood',4,120000],['chitchat',5,59850],
 ]);
 expect(m[1]!.core383!.moodPowerFactor).toBe(Math.fround(.85));
 expect(m[1]!.offset).toBe(Math.fround(12.75));expect(memoryOffset(m[1]!,w.tick)).toBeCloseTo(12.75*150000/360000);
 expect(p.memories).toEqual([{kind:'ate-fine-meal',expiresAt:w.tick+5700,sourceMemoryOrdinal383:1}]);
 expect(insultMoodMemories(p,w.tick)[0]).toMatchObject({otherId:other,count:1,offset:-5});
 expect(kindWordsMoodMemories(p,w.tick)[0]).toMatchObject({otherId:other,count:1,offset:5});
 expect(m.some(x=>x.kind==='kind-words')).toBe(false);
 for(const def of ['Insulted','DeepTalk','InsultedMood','KindWordsMood','Chitchat'])expect([...notes.tallies.get('social')!.values()]).toContainEqual(expect.objectContaining({def,status:'exact'}));
 expect(validateWorld(w)).toEqual([]);const text=serializeCampaignUnchecked(w);expect(serializeCampaignUnchecked(deserializeCampaign(text))).toBe(text);
 const next=m[0]!.core383!.next;expect(socialAgeCore383(m[0]!.core383!,next-1)).toBe(150);expect(socialAgeCore383(m[0]!.core383!,next)).toBe(300);
 expireSocialMemories(p,next);
 expect(p.social!.memories.some(x=>x.kind==='kind-words-mood')).toBe(false);
 expect(p.social!.memories.some(x=>x.kind==='chitchat')).toBe(false); // .3 decays to zero at the 400th native interval
 expect(p.social!.memories.some(x=>x.kind==='insult')).toBe(true);
});

it('Alzheimer selects the admitted source sequence, not owner-array order; moral and opinion can be lost independently',()=>{
 const {p,w,other}=source(),first=animalClinicalRandom256(()=>0);
 expect(forgetHumanMemory382(p,first)).toBe(true);expect(p.social!.memories.some(x=>x.kind==='insult')).toBe(false);
 expect(insultMoodMemories(p,w.tick)[0]?.offset).toBe(-5);
 expect(forgetHumanMemory382(p,first)).toBe(true);expect(p.memories).toEqual([]);
 expect(forgetHumanMemory382(p,first)).toBe(true);expect(p.social!.memories.some(x=>x.kind==='deep-talk')).toBe(false);
 expect(forgetHumanMemory382(p,first)).toBe(true);expect(insultMoodMemories(p,w.tick)).toEqual([]);
 expect(kindWordsMoodMemories(p,w.tick)[0]?.otherId).toBe(other);
});

it('new actual exchanges append independent occurrences and kind words are recipient-only',()=>{
 const w=medicalCamp(2),[a,b]=w.pawns;a!.traits=['kind'];
 expect(exchangeSocial(w,a!,b!,'kind-words')).toBe(true);
 expect(a!.social!.memories).toEqual([]);expect(b!.social!.memories.map(x=>x.kind)).toEqual(['kind-words','kind-words-mood']);
 expect(kindWordsMoodMemories(b!,w.tick)[0]?.offset).toBe(5);
 const mood=b!.social!.memories[1]!,end=socialCoreExpiry383(mood.core383!,120000);
 expect(kindWordsMoodMemories(b!,end-1)[0]?.offset).toBe(5);expireSocialMemories(b!,end);
 expect(kindWordsMoodMemories(b!,end)).toEqual([]);expect(opinionOf(b!,a!.id,end)).toBeGreaterThan(0);
});

it('moral stacking is one Core label group across distinct speakers; renewal keeps the actual oldest occurrence',()=>{
 const w=medicalCamp(3),[p,a,b]=w.pawns;p!.social={rng:1,memories:[]};
 const gain=(otherId:number)=>addSocialMemory(p!.social!,otherId,'insult',w.tick,1,{pawn:p!,world:w});
 gain(a!.id);gain(b!.id);
 const offsets=insultMoodMemories(p!,w.tick);expect(offsets.map(r=>r.count)).toEqual([1,1]);expect(offsets.reduce((s,r)=>s+r.offset,0)).toBeCloseTo(-9.5);
 for(let i=0;i<8;i++){w.tick+=1;gain(b!.id);}
 const oldest=p!.social!.memories.find(m=>m.kind==='insult-mood')!;
 w.tick+=1;gain(b!.id);
 const all=p!.social!.memories.filter(m=>m.kind==='insult-mood');expect(all).toHaveLength(10);expect(all).toContain(oldest);expect(oldest.otherId).toBe(a!.id);expect(oldest.core383!.ageCore).toBe(0);expect(oldest.at).toBe(w.tick);
 expect(insultMoodMemories(p!,w.tick).reduce((s,r)=>s+r.offset,0)).toBeCloseTo(-5*(1-.9**10)/.1);
});

it('same-def acquisition renews a source meal ordinal without inventing one for another taste',()=>{
 const {p,w}=source();rememberIngestionAt(p,w.tick+10,{food:'fine-meal'});
 expect(p.memories).toEqual([{kind:'ate-fine-meal',expiresAt:w.tick+6010,sourceMemoryOrdinal383:1}]);
 rememberIngestionAt(p,w.tick+20,{food:'lavish-meal'});expect(p.memories).toEqual([{kind:'ate-lavish-meal',expiresAt:w.tick+6020}]);
});

it('Core nullified memory is retained and old-schema/malformed stamps and duplicate source ordinals are rejected',()=>{
 const w=medicalCamp(2),[a,b]=w.pawns;a!.traits=['psychopath'];
 expect(exchangeSocial(w,a!,b!,'chitchat')).toBe(true);
 expect(a!.social!.memories[0]?.kind).toBe('chitchat');expect(opinionOf(a!,b!.id,w.tick)).toBe(0);
 const {p,w:cc,other}=source(),ids=new Set([p.id,other]),validate=(version:number)=>validateHumanSocial(p,version,cc.tick,ids,[p]);
 expect(validate(382)).toContain('Invalid social memory.');expect(validate(383)).toEqual([]);
 p.social!.memories[0]!.sourceMemoryOrdinal383=1;expect(validate(383)).toContain('Invalid source memory order.');
 p.social!.memories[0]!.sourceMemoryOrdinal383=0;p.social!.memories[0]!.core383!.next=cc.tick;
 expect(validate(383)).toContain('Invalid social memory.');
});

it('a suspended original resumes at the same Core age without shifting its actual next hash interval by held duration',()=>{
 const {w,p}=source(),held=w.tick,target=held+173;
 delete p.health;p.cryptosleepHeldAt271=held;
 const stamp=p.social!.memories[0]!.core383!,age=socialAgeCore383(stamp,held);
 expect(prepareSuspendedHumanResume271(p,held,target).commit()).toBe(true);
 const resumed=p.social!.memories[0]!.core383!;
 expect(resumed.anchor).toBe(target);expect(socialAgeCore383(resumed,target)).toBe(age);
 expect(socialAgeCore383(resumed,resumed.next)).toBe(age+150);
});

it('expiry keeps the original list and records until a genuine discard, with mixed legacy/Core and order unchanged',()=>{
 const {p,w,other}=source(),state=p.social!,list=state.memories,original=[...list];
 const legacy={kind:'chitchat' as const,otherId:other,at:w.tick-5999,offset:3};list.push(legacy);
 expireSocialMemories(p,w.tick);expect(state.memories).toBe(list);
 expireSocialMemories(p,w.tick+1);expect(legacy.at).toBe(w.tick+1);expect(legacy.offset).toBe(2);
 const boundary=original[0]!.core383!.next;expireSocialMemories(p,boundary);
 expect(state.memories).not.toBe(list);expect(state.memories).toEqual([original[0],original[1],original[2],legacy]);
 expect(state.memories[0]).toBe(original[0]);expect(state.memories[2]).toBe(original[2]);
 const survived=state.memories;expireSocialMemories(p,boundary+1);expect(state.memories).toBe(survived);
});
