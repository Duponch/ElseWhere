import {expect,test} from 'vitest';
import {resolveWildMan470,wildHumanSeasonTemperature470} from '../src/sim/wild-man-470.ts';
import {createGeographicSiteClimate256,TICKS_PER_YEAR} from '../src/sim/site-climate.ts';
import {serializeWorld,deserializeWorld,validateWorld} from '../src/sim/serialization.ts';
import {stepWorld} from '../src/sim/engine.ts';
import {createMedicalRecord} from '../src/sim/injury-state.ts';
import {appendPileEntries} from '../src/sim/pile-identity-directory.ts';
import {HUMAN_YEAR_TICKS} from '../src/sim/human-age.ts';
import {CORE_DRUGS_395} from '../src/sim/core-drugs-395.ts';
import {captiveAddictionDoses588,captiveBirthRandom588,drawCaptiveAddictions588} from '../src/sim/captive-addictions-588.ts';
import {equipPrisonerJoiner580,prisonerJoinerAddictionStream588} from '../src/sim/prisoner-joiner-gear-580.ts';
import {heldRescueItemErrors580} from '../src/sim/prisoner-joiner-held-580.ts';
import {visitorRandom} from '../src/sim/visitor-state.ts';
import {malariaGeographicCamp454} from './scenarios/malaria-geography-v454.ts';
import {recruitmentUiFixture} from './scenarios/prison-camp.ts';
import {asOldSchema} from './scenarios/old-schema.ts';
import {SCHEMA_VERSION,type MaterialPile,type Pawn,type World} from '../src/sim/types.ts';

// The current schema: the 588 rules hold at every later schema.
const V:number=SCHEMA_VERSION;
const setVersion=(w:World,v:number)=>{(w as {schemaVersion:number}).schemaVersion=v;};
const xorshift=(state:{rng:number})=>()=>visitorRandom(state);
const values=(seed:number,n:number)=>{const draw=xorshift({rng:seed>>>0||1});return Array.from({length:n},()=>Math.fround(draw()));};
const spread=(i:number)=>Math.imul(i,0x9e3779b1)>>>0||1;
const drugTask=(p:Pawn|undefined)=>p?.need?.kind==='eat'?p.need.coreDrug395:undefined;
const doses=(w:World,p:Pawn)=>w.piles.filter(i=>i.owner.type==='inventory'&&i.owner.pawnId===p.id);
const roundTrip=(w:World):World=>{const text=serializeWorld(w),copy=deserializeWorld(text);expect(serializeWorld(copy)).toBe(text);return copy;};

/** A prisoner already held in its prison room (prepared checkpoint), with a
 * psychite addiction at Desire and a stack of yayo in its own pocket. */
function addictedPrisoner(version=V,where:'inventory'|'room'|'outside'='inventory',forbidden=false):{w:World;id:number;pile:number} {
 const {world:w,patientId}=recruitmentUiFixture();setVersion(w,version);
 const p=w.pawns.find(q=>q.id===patientId)!;
 p.hunger=100;p.rest=100;p.state='idle';
 p.health=createMedicalRecord(w.tick);p.health.drugs395={addictions:{psychite:{severity:.5,need:Math.fround(.05)}}};
 const owner=where==='inventory'?{type:'inventory' as const,pawnId:p.id}:where==='room'?{type:'ground' as const,x:11,z:11}:{type:'ground' as const,x:16,z:10};
 const pile:MaterialPile={id:w.nextId++,item:where==='inventory'?'yayo':'flake',kind:'drug',quantity:3,owner,...forbidden?{forbidden:true as const}:{}};
 appendPileEntries(w.piles,pile);
 return {w,id:p.id,pile:pile.id};
}

test('a prisoner takes a dose from its own pocket, across a save, and its psychite need is met (schema 588)',()=>{
 let {w,id,pile}=addictedPrisoner();
 let admitted=false;
 for(let i=0;i<600;i++){
  stepWorld(w);
  const p=w.pawns.find(q=>q.id===id)!;
  if(!admitted&&p.need?.kind==='eat'&&p.need.coreDrug395?.reason==='addiction'){
   admitted=true;
   // The unit left the pocket for the hands at admission; the stack keeps two.
   expect(w.piles.find(q=>q.id===pile)!.quantity).toBe(2);
   expect(w.piles.some(q=>q.owner.type==='pawn'&&q.owner.pawnId===id&&q.item==='yayo'&&q.quantity===1)).toBe(true);
   w=roundTrip(w);
  }
  if((p.health?.drugs395?.addictions?.psychite?.need??0)>.5)break;
 }
 const p=w.pawns.find(q=>q.id===id)!;
 expect(admitted).toBe(true);
 expect(p.health!.drugs395!.addictions!.psychite!.need).toBeGreaterThan(.5);
 expect(w.piles.find(q=>q.id===pile)!.quantity).toBe(2);
 expect(w.piles.some(q=>q.item==='yayo'&&q.owner.type==='pawn')).toBe(false);
 expect(p.prisoner).toBeDefined();
 expect(validateWorld(w)).toEqual([]);
 roundTrip(w);
});

test('a prisoner reaches a forbidden dose in its own room, never one outside it',()=>{
 let {w,id,pile}=addictedPrisoner(V,'room',true);
 for(let i=0;i<600&&(w.pawns.find(q=>q.id===id)!.health?.drugs395?.addictions?.psychite?.need??0)<=.5;i++){
  stepWorld(w);
  if(i===40)w=roundTrip(w);
 }
 expect(w.pawns.find(q=>q.id===id)!.health!.drugs395!.addictions!.psychite!.need).toBeGreaterThan(.5);
 expect(w.piles.find(q=>q.id===pile)!.quantity).toBe(2);
 expect(validateWorld(w)).toEqual([]);
 ({w,id,pile}=addictedPrisoner(V,'outside'));
 for(let i=0;i<300;i++)stepWorld(w);
 expect(drugTask(w.pawns.find(q=>q.id===id))).toBeUndefined();
 expect(w.piles.find(q=>q.id===pile)!.quantity).toBe(3);
});

test('a 587 prisoner is unchanged: the dose stays in its pocket and a captive addiction task is refused',()=>{
 const {w,id,pile}=addictedPrisoner(587);
 for(let i=0;i<300;i++)stepWorld(w);
 expect(drugTask(w.pawns.find(q=>q.id===id))).toBeUndefined();
 expect(w.piles.find(q=>q.id===pile)!.quantity).toBe(3);
 const now=addictedPrisoner();
 for(let i=0;i<300&&!drugTask(now.w.pawns.find(q=>q.id===now.id));i++)stepWorld(now.w);
 expect(drugTask(now.w.pawns.find(q=>q.id===now.id))?.reason).toBe('addiction');
 expect(()=>deserializeWorld(asOldSchema(serializeWorld(now.w),587))).toThrow();
});

// --- Wild people -----------------------------------------------------------

function warmSeason(w:World):void {
 if(w.planet?.revision!==3||!w.worldMaps||w.climate?.revision!==4)throw Error('Missing actual geographic season owner');
 const origin=w.worldMaps.calendarOrigin;
 for(let offset=0;offset<TICKS_PER_YEAR;offset+=250){
  w.worldMaps.calendarOrigin=origin+offset;
  w.climate=createGeographicSiteClimate256(w.planet,w.climate.tileId,{tick:w.tick,calendarOrigin:w.worldMaps.calendarOrigin,schemaVersion:w.schemaVersion});
  const temperature=wildHumanSeasonTemperature470(w);
  if(temperature>16&&temperature<26)return;
 }
 throw Error('Actual tile has no comfortable season');
}
let base:World|undefined;
function camp(version:number):World {
 if(!base){base=malariaGeographicCamp454('temperate-forest',1).w;warmSeason(base);}
 const w={...structuredClone({...base,planet:undefined}),planet:base.planet} as World;setVersion(w,version);return w;
}
function born(seed:number,version=V):{w:World;p:Pawn} {
 const w=camp(version),ids=new Set(w.pawns.map(p=>p.id));
 expect(resolveWildMan470(w,seed)).toBe(true);
 return {w,p:w.pawns.find(p=>!ids.has(p.id))!};
}
/** The wild man's private stream: one Value for the tech hediffs (not
 * implanted above 0.03), then the first addiction Value (0.03). */
const addictedSeeds=(n:number)=>{const out:number[]=[];for(let i=1;out.length<n;i++){const seed=spread(i),[a,b]=values(seed^0x0580a11d,2);if(a!>Math.fround(.03)&&b!<Math.fround(.03))out.push(seed);}return out;};

test('a wild person drinks the beer it carries, across a save (schema 588)',()=>{
 let {w,p}=born(spread(7));
 p.hunger=100;p.rest=100;
 p.health??=createMedicalRecord(w.tick);
 p.health.alcohol={bornAt:p.health.tick,high:0,tolerance:0,hangover:0,lastDoseTick:null,dosesToday:0,addiction:{severity:.5,need:Math.fround(.05)}};
 const beer:MaterialPile={id:w.nextId++,item:'beer',kind:'beer',quantity:2,owner:{type:'inventory',pawnId:p.id}};
 appendPileEntries(w.piles,beer);
 expect(validateWorld(w)).toEqual([]);
 let admitted=false;const id=p.id;
 for(let i=0;i<900;i++){
  stepWorld(w);
  const q=w.pawns.find(x=>x.id===id)!;
  if(!admitted&&q.need?.kind==='eat'&&q.need.alcoholReason==='addiction'){admitted=true;w=roundTrip(w);}
  if((q.health?.alcohol?.addiction?.need??0)>.5)break;
 }
 const q=w.pawns.find(x=>x.id===id)!;
 expect(admitted).toBe(true);
 expect(q.health!.alcohol!.addiction!.need).toBeGreaterThan(.5);
 expect(w.piles.find(x=>x.id===beer.id)!.quantity).toBe(1);
 expect(validateWorld(w)).toEqual([]);
 roundTrip(w);
});

test('a wild person caught mid-meal can be saved (schema 588); the same save is refused under 587',()=>{
 let {w,p}=born(spread(7));const id=p.id;
 p.hunger=10;p.rest=100;
 let seen=false,old:string|undefined;
 for(let i=0;i<3000;i++){
  stepWorld(w);
  const q=w.pawns.find(x=>x.id===id)!;
  if(q.need?.kind!=='eat'){if(seen)break;continue;}
  if(!seen){seen=true;old=serializeWorld(w);w=roundTrip(w);}
  else if(i%25===0)expect(validateWorld(w)).toEqual([]);
 }
 expect(seen).toBe(true);
 expect(w.pawns.find(x=>x.id===id)!.hunger).toBeGreaterThan(50);
 expect(()=>deserializeWorld(asOldSchema(old!,587))).toThrow();
},120000);

test('a wild person is born with Core WildMan addictions and their doses; a 587 birth is unchanged',()=>{
 let checked=0;
 for(const seed of addictedSeeds(6)){
  const now=born(seed),old=born(seed,587);
  if(now.p.traits?.includes('teetotaler'))continue;
  const h=now.p.health!,chemicals=[h.alcohol?.addiction?'alcohol':undefined,h.ambrosia382?.addiction?'ambrosia':undefined,...Object.keys(h.drugs395?.addictions??{})].filter(Boolean);
  expect(chemicals.length).toBeGreaterThan(0);
  const pocket=doses(now.w,now.p);
  expect(pocket.length).toBe(chemicals.length);
  for(const pile of pocket){expect(pile.quantity).toBeGreaterThanOrEqual(2);expect(pile.quantity).toBeLessThanOrEqual(5);}
  expect(now.w.nextId).toBe(old.w.nextId+pocket.length);
  // 587: no addiction, nothing in the pocket, the same person otherwise.
  expect(doses(old.w,old.p)).toEqual([]);
  expect(old.p.health?.alcohol?.addiction).toBeUndefined();expect(old.p.health?.drugs395?.addictions).toBeUndefined();
  const strip=(p:Pawn)=>JSON.stringify({...p,health:undefined});
  expect(strip(now.p)).toBe(strip(old.p));expect(now.w.rng).toEqual(old.w.rng);
  expect(validateWorld(now.w)).toEqual([]);
  roundTrip(now.w);
  if(++checked===2)break;
 }
 expect(checked).toBe(2);
});

// --- Generation chances -----------------------------------------------------

function adult():Pawn {return {age:{biologicalTicks:30*HUMAN_YEAR_TICKS,chronologicalTicks:30*HUMAN_YEAR_TICKS},traits:[]} as unknown as Pawn;}

test('Core chances: Slave 5 %, WildMan 3 %; a tribal captor gives no industrial drug, a person without faction may be a luciferium addict',()=>{
 const N=20000;
 const rate=(kind:'Slave'|'WildMan',tech:number|null)=>{
  let hits=0;const seen=new Set<string>();
  for(let i=1;i<=N;i++){
   const random=captiveBirthRandom588(xorshift({rng:spread(i)})),pawn=adult(),got=drawCaptiveAddictions588(pawn,kind,random,tech,0);
   if(got.length)hits++;for(const c of got)seen.add(c);
   if(got.length){
    let next=1;const piles=captiveAddictionDoses588(pawn,random,got,tech,0,()=>next++);
    expect(piles.length).toBe(got.length);
    for(const [k,pile] of piles.entries()){
     const chemical=got[k]!,item=pile.item;
     if(chemical==='alcohol')expect(item).toBe('beer');else if(chemical==='ambrosia')expect(item).toBe('ambrosia');
     else expect(CORE_DRUGS_395[item as keyof typeof CORE_DRUGS_395].chemical).toBe(chemical);
    }
   }
  }
  return {rate:hits/N,seen};
 };
 const slave=rate('Slave',4),tribal=rate('Slave',2),wild=rate('WildMan',null);
 expect(slave.rate).toBeGreaterThan(.045);expect(slave.rate).toBeLessThan(.055);
 expect(wild.rate).toBeGreaterThan(.025);expect(wild.rate).toBeLessThan(.035);
 expect(tribal.seen.has('go-juice')||tribal.seen.has('wake-up')).toBe(false);
 expect(slave.seen.has('luciferium')).toBe(false);
 expect(wild.seen.has('luciferium')).toBe(true);
 // A child (under thirteen) is never generated addicted.
 const child={age:{biologicalTicks:8*HUMAN_YEAR_TICKS,chronologicalTicks:8*HUMAN_YEAR_TICKS},traits:[]} as unknown as Pawn;
 expect(drawCaptiveAddictions588(child,'WildMan',captiveBirthRandom588(()=>0),null,0)).toEqual([]);
});

test('the captive who wants to join holds its addiction doses, suspended with it; 587 keeps the gear alone',()=>{
 const {world:home,patientId}=recruitmentUiFixture();setVersion(home,V);
 const pawn=home.pawns.find(p=>p.id===patientId)!;
 delete pawn.health;
 let campaignSeed=1;
 for(;;campaignSeed++){const draw=prisonerJoinerAddictionStream588(campaignSeed,pawn.id);if(Math.fround(draw())<Math.fround(.05))break;}
 const heldTick=home.tick,before=structuredClone(pawn);
 const now=equipPrisonerJoiner580({planet:undefined},home,pawn,home.nextId,campaignSeed,0,'Pirate',heldTick);
 const addicted=structuredClone(pawn);
 const oldHome=structuredClone(home);setVersion(oldHome,587);
 const oldPawn=structuredClone(before);
 const old=equipPrisonerJoiner580({planet:undefined},oldHome,oldPawn,home.nextId,campaignSeed,0,'Pirate',heldTick);
 const extra=now.piles.slice(old.piles.length);
 expect(JSON.stringify(now.piles.slice(0,old.piles.length))).toBe(JSON.stringify(old.piles));
 expect(extra.length).toBeGreaterThan(0);
 expect(extra.every(p=>p.owner.type==='inventory'&&p.quantity>=2&&p.quantity<=5)).toBe(true);
 expect(extra.map(p=>p.id)).toEqual(extra.map((_,i)=>old.nextId+i));
 expect(now.nextId).toBe(old.nextId+extra.length);
 expect(addicted.health).toBeDefined();expect(oldPawn.health).toBeUndefined();
 expect(heldRescueItemErrors580('prisoner-joiner',now.piles,heldTick,V)).toEqual([]);
 expect(SCHEMA_VERSION).toBeGreaterThanOrEqual(V);
});
