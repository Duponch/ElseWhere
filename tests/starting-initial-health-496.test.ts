import {expect,test} from 'vitest';
import {ANIMAL_BIRTHDAY_KINDS_256} from '../src/sim/animal-age-condition-data-256';
import {HUMAN_YEAR_TICKS} from '../src/sim/human-age';
import {createMedicalRecord,medicalPain,medicalStatus} from '../src/sim/injury-state';
import {nativeHumanHealthScaleForCore256} from '../src/sim/native-human-clinical-scale-256';
import {generateStartingInitialHealth496,generateStartingOldAge496,generateStartingTechHealth496,startingHumanScarTickets496,tendBornNonPlayer496,STARTING_CLINICAL_RESERVOIR_SCHEMA_520,STARTING_OUTSIDE_SCARS_SCHEMA_516} from '../src/sim/starting-initial-health-496';
import {generateStartingAddictions447} from '../src/sim/starting-addictions-447';
import {startingPawn} from '../src/sim/starting-pawns';
import type {StartingBirthRandom447} from '../src/sim/starting-bio-traits-447';

function random(values:readonly number[]=[],integers:readonly number[]=[]){
 let at=0,integerAt=0;
 const integerCalls:number[][]=[],floatCalls:number[][]=[];
 const rng:StartingBirthRandom447={
  value(){return values[at++]??.99;},
  integer(min,max){integerCalls.push([min,max]);const value=integers[integerAt++]??min;if(value<min||value>=max)throw Error('Scripted integer is outside its native bounds');return value;},
  float(min,max){floatCalls.push([min,max]);return max<=min?min:Math.fround(Math.fround(rng.value()*Math.fround(max-min))+Math.fround(min));},
 };
 return {rng,get draws(){return at;},integerCalls,floatCalls};
}
const health=(years:number)=>Object.assign(createMedicalRecord(0),{humanHealthScale:nativeHumanHealthScaleForCore256(years*3600000)});

test('old-health birthdays use every giver each historical year and keep the age-25 amputation gate draw-free',()=>{
 const young=health(14),a=random();generateStartingOldAge496(young,14*3600000,a.rng);
 expect(a.draws).toBe(1+1+13*ANIMAL_BIRTHDAY_KINDS_256.length);
 expect(young.injuries).toEqual([]);expect(young.missing).toEqual([]);expect(young.animalAgeConditions).toBeUndefined();
 const adult=health(25),b=random();generateStartingOldAge496(adult,25*3600000,b.rng);
 expect(b.draws).toBe(2+24*ANIMAL_BIRTHDAY_KINDS_256.length);
 expect(adult.ageAilments).toBeUndefined();
});

test('the first selected trauma is a true permanent injury before the birthday replay',()=>{
 const record=health(20),r=random([0,.99,0,.99,0],[0,4]);
 generateStartingOldAge496(record,20*3600000,r.rng);
 expect(record.injuries).toEqual([{id:1,part:'torso',kind:'gunshot',severity:4000,bornAt:0,scar:{threshold:4000,pain:0}}]);
 expect(record.nextInjuryId).toBe(2);expect(record.missing).toEqual([]);
 expect(r.integerCalls).toEqual([[0,4],[2,7]]);
 expect(r.draws).toBe(5+19*ANIMAL_BIRTHDAY_KINDS_256.length);
});

test('Core old injuries sample outside parts exclusively, including at the former tongue ticket',()=>{
 const previous=STARTING_OUTSIDE_SCARS_SCHEMA_516-1,oldTickets=startingHumanScarTickets496(previous);
 const sum=(rows:typeof oldTickets)=>rows.reduce((total,row)=>Math.fround(total+row.coverage),0);
 const tongue=oldTickets.findIndex(row=>row.part==='tongue');
 expect(tongue).toBeGreaterThan(0);
 const roll=(sum(oldTickets.slice(0,tongue))+oldTickets[tongue]!.coverage/2)/sum(oldTickets);
 const current=startingHumanScarTickets496(STARTING_OUTSIDE_SCARS_SCHEMA_516);
 expect(current).toEqual(oldTickets.filter(row=>row.part!=='tongue'));
 const historical=health(20),oldRandom=random([0,.99,roll,.99,0],[0,4]);
 const prospective=health(20),newRandom=random([0,.99,roll,.99,0],[0,4]);
 generateStartingOldAge496(historical,20*3600000,oldRandom.rng,true,previous);
 generateStartingOldAge496(prospective,20*3600000,newRandom.rng,true,STARTING_OUTSIDE_SCARS_SCHEMA_516);
 expect(historical.injuries.map(wound=>wound.part)).toEqual(['tongue']);
 expect(prospective.injuries.map(wound=>wound.part)).toEqual(['left-shoulder']);
 expect(newRandom.draws).toBe(oldRandom.draws);
 expect(newRandom.integerCalls).toEqual(oldRandom.integerCalls);
});

test('a frostbite-vulnerable digit can become an old missing part without a live surgery or injury',()=>{
 const tickets=startingHumanScarTickets496();
 const total=tickets.reduce((sum,row)=>Math.fround(sum+row.coverage),0),index=tickets.findIndex(row=>row.part==='left-pinky');
 const before=tickets.slice(0,index).reduce((sum,row)=>Math.fround(sum+row.coverage),0);
 const ticketRoll=(before+tickets[index]!.coverage/2)/total;
 const record=health(20),r=random([0,0,ticketRoll,0,.99],[4]);
 generateStartingOldAge496(record,20*3600000,r.rng);
 expect(record.missing).toEqual([{part:'left-pinky',bornAt:0,nonFresh:true}]);
 expect(record.injuries).toEqual([]);expect(record.artificialParts).toBeUndefined();
 expect(r.integerCalls).toEqual([[0,5]]);
});

test('Core old wounds select from a weighted enumeration, consuming each successor draw',()=>{
 const version=STARTING_CLINICAL_RESERVOIR_SCHEMA_520,rows=startingHumanScarTickets496(version),index=rows.findIndex(row=>row.part==='left-pinky');
 const rolls=rows.slice(1).map((_,offset)=>offset+1===index?1:0);
 const record=health(20),r=random([0,0,...rolls,0],[4]);
 generateStartingOldAge496(record,20*3600000,r.rng,true,version);
 let weight=rows[0]!.coverage;
 expect(r.floatCalls).toEqual(rows.slice(1).map(row=>[0,weight=Math.fround(weight+row.coverage)]));
 expect(record.missing).toEqual([{part:'left-pinky',bornAt:0,nonFresh:true}]);
 expect(record.injuries).toEqual([]);
 expect(r.integerCalls).toEqual([[0,5]]);
 expect(r.draws).toBe(4+rolls.length+19*ANIMAL_BIRTHDAY_KINDS_256.length);
});

test('a birthday giver records its true organ, then keeps its condition clock at generation time',()=>{
 const kind=ANIMAL_BIRTHDAY_KINDS_256.indexOf('BadBack'),values=Array<number>(4+40*ANIMAL_BIRTHDAY_KINDS_256.length+kind+1).fill(.99);
 values[values.length-1]=0;
 const record=health(42),r=random(values);
 generateStartingOldAge496(record,42*3600000,r.rng);
 expect(record.animalAgeConditions?.cases).toEqual([{id:1,kind:'BadBack',part:'spine',bornAt:0,ageCore:0,severity:Math.fround(.001),noPain:false}]);
 expect(record.ageAilments).toBeUndefined();
});

test('a tribal tech choice draws its recipe and real side, including replacing a healthy natural leg',()=>{
 const record=health(25),r=random([0],[0,1]);
 generateStartingTechHealth496(record,'lost-tribe',r.rng);
 expect(r.floatCalls).toEqual([[50,50]]);
 expect(r.integerCalls).toEqual([[0,3],[0,2]]);
 expect(record.artificialParts).toEqual([{part:'right-leg',kind:'peg-leg',installedAt:0}]);
 expect(record.missing).toEqual(['right-femur','right-tibia','right-foot'].map(part=>({part,bornAt:0,nonFresh:true})));
 expect(record.injuries).toEqual([]);expect(medicalStatus(record)).toBe('mobile');
 expect(r.draws).toBe(1+1+8);
});

test('the industrial tech budget includes the complete affordable Simple pool in Core item order',()=>{
 const record=health(25),r=random([.99,0,.99],[0,0]);
 generateStartingTechHealth496(record,'crashlanded',r.rng);
 expect(r.floatCalls).toEqual([[50,800]]);
 expect(r.integerCalls).toEqual([[0,1],[0,2]]);
 expect(record.artificialParts).toEqual([{part:'left-ear',kind:'cochlear-implant',installedAt:0}]);
 expect(record.missing).toEqual([]);expect(r.draws).toBe(4);
});

test('Core clinical budget applies a separate reservoir draw to each further affordable prosthesis',()=>{
 const version=STARTING_CLINICAL_RESERVOIR_SCHEMA_520,record=health(25),r=random([.99,0,1,0,0,0],[0,1]);
 generateStartingTechHealth496(record,'crashlanded',r.rng,undefined,version);
 expect(r.floatCalls[0]).toEqual([50,800]);
 expect(r.floatCalls.slice(1)).toHaveLength(4);
 expect(r.floatCalls.slice(1).every(([min,max],index,bounds)=>min===0&&max!>(index?bounds[index-1]![1]!:0))).toBe(true);
 expect(r.integerCalls).toEqual([[0,1],[0,2]]);
 expect(record.artificialParts).toEqual([{part:'right-leg',kind:'prosthetic-leg',installedAt:0}]);
});

test('the initial-health loop discards a downing attempt, preserves the real trait and continues its stream',()=>{
 const pawn=startingPawn(8,'Aline',0,0,0,50,42);
 pawn.age={biologicalTicks:30*HUMAN_YEAR_TICKS,chronologicalTicks:30*HUMAN_YEAR_TICKS};
 pawn.nativeHuman={revision:1,gender:'Female',name:{first:'Aline',nick:'',last:'',nickSet:false},biologicalCoreRemainder:0};
 pawn.traits=['wimp','teetotaler'];Object.assign(pawn,{health:undefined});
 const r=random([0,0,0,.99,.99,0,.99,.99],[0,6,0,6]);
 const orders:string[][]=[];
 generateStartingInitialHealth496(pawn,'crashlanded',r.rng,{onAddictions:order=>orders.push([...order])});
 expect(pawn.health?.injuries).toEqual([]);expect(pawn.health?.missing).toEqual([]);
 expect(pawn.health?.wimp362).toBe(true);expect(pawn.health?.humanHealthScale).toBe(1);
 expect(pawn.health&&medicalStatus(pawn.health)).toBe('mobile');
 expect(r.draws).toBe(536);
 expect(orders).toEqual([[]]);
});

test('the prospective producer requires the true identity and refuses a second clinical birth',()=>{
 const pawn=startingPawn(8,'Aline',0,0,0,50,42),r=random();delete pawn.health;
 expect(()=>generateStartingInitialHealth496(pawn,'crashlanded',r.rng)).toThrow('Actual native biological owner');
 const record=health(25);record.ageAilments=['bad-back'];
 expect(()=>generateStartingOldAge496(record,25*3600000,r.rng)).toThrow('native age and anatomy');
 expect(r.draws).toBe(0);
});

test('a generated parent can retain the first downing attempt with the same player PawnKind',()=>{
 const pawn=startingPawn(8,'Aline',0,0,0,50,42);
 pawn.age={biologicalTicks:30*HUMAN_YEAR_TICKS,chronologicalTicks:30*HUMAN_YEAR_TICKS};
 pawn.nativeHuman={revision:1,gender:'Female',name:{first:'Aline',nick:'',last:'',nickSet:false},biologicalCoreRemainder:0};
 pawn.traits=['wimp','teetotaler'];Object.assign(pawn,{health:undefined});
 const r=random([0,0,0,.99,.99,0,.99,.99],[0,6,0,6]);
 expect(generateStartingInitialHealth496(pawn,'crashlanded',r.rng,{allowDeadAndDowned:true,nonPlayer:true,factionTechLevel:2})).toEqual({attempts:1,treatments:0});
 expect(pawn.health?.injuries).toHaveLength(2);
 expect(pawn.health&&medicalPain(pawn.health)).toBe(.45);
 expect(pawn.health&&medicalStatus(pawn.health)).toBe('downed');
 expect(r.draws).toBe(271);
});

test('a parent uses its actual faction technology for the chemical pool while keeping its PawnKind chance',()=>{
 const low=startingPawn(8,'Aline',0,0,0,50,42),a=random([.055,.99,.99,.99,.99,.99],[0]);Object.assign(low,{health:undefined,traits:undefined});
 generateStartingAddictions447(low,'crashlanded',a.rng,2);
 expect(a.integerCalls[0]).toEqual([0,4]);
 expect(low.health?.alcohol?.addiction).toBeDefined();
 const high=startingPawn(9,'Émile',0,0,0,50,42),b=random([.055,.99,.99,.99,.99,.99],[0]);delete high.health;delete high.traits;
 generateStartingAddictions447(high,'crashlanded',b.rng,4);
 expect(b.integerCalls[0]).toEqual([0,6]);
});

test('initial nonplayer tending treats the gravest condition first and both asthmatic lungs in one batch',()=>{
 const record=health(50),tend=()=>({ticksLeft:-1,quality:0,totalQuality:0});
 record.animalAgeConditions={revision:1,nextId:4,cases:[
  {id:1,kind:'Asthma',part:'left-lung',bornAt:0,ageCore:0,severity:Math.fround(.001),noPain:false,tend:tend()},
  {id:2,kind:'Asthma',part:'right-lung',bornAt:0,ageCore:0,severity:Math.fround(.001),noPain:false,tend:tend()},
  {id:3,kind:'Carcinoma',part:'left-arm',bornAt:0,ageCore:0,severity:Math.fround(.3),noPain:true,tend:tend(),growth:{mode:0,growingFactor:1,remissionFactor:1}},
 ]};
 const r=random([0,.5,1]);
 expect(tendBornNonPlayer496(record,r.rng)).toBe(2);
 const [left,right,cancer]=record.animalAgeConditions.cases;
 const baseline=Math.fround(Math.fround(.75)*Math.fround(.3));
 expect(cancer!.tend).toEqual({ticksLeft:247500,quality:0,totalQuality:0});
 expect(left!.tend).toEqual({ticksLeft:427500,quality:baseline,totalQuality:baseline});
 expect(right!.tend).toEqual({ticksLeft:427500,quality:Math.fround(baseline+.25),totalQuality:Math.fround(baseline+.25)});
 expect(r.draws).toBe(3);
 expect(tendBornNonPlayer496(record,r.rng)).toBe(0);
});
