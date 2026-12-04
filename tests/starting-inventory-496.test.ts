import {expect,test} from 'vitest';
import {createMedicalRecord} from '../src/sim/injury-state';
import {generateStartingAddictions447,type StartingChemical447} from '../src/sim/starting-addictions-447';
import {drawStartingInventory496} from '../src/sim/starting-inventory-496';
import type {StartingBirthRandom447} from '../src/sim/starting-bio-traits-447';
import type {Pawn} from '../src/sim/types';

function random(values:readonly number[]=[],integers:readonly number[]=[]){
 let at=0,integerAt=0;
 const integerCalls:number[][]=[];
 const rng:StartingBirthRandom447={
  value(){return values[at++]??.99;},
  integer(min,max){integerCalls.push([min,max]);const result=integers[integerAt++]??min;if(result<min||result>=max)throw Error('Scripted integer is outside its native bounds');return result;},
  float(min,max){return max<=min?min:Math.fround(Math.fround(rng.value()*Math.fround(max-min))+Math.fround(min));},
 };
 return {rng,get draws(){return at;},integerCalls};
}
function original(chemicals:readonly StartingChemical447[]):Pick<Pawn,'health'> {
 const health=createMedicalRecord(0);
 for(const chemical of chemicals){
  const addiction={severity:Math.fround(.7),need:Math.fround(.9)};
  if(chemical==='alcohol')health.alcohol={bornAt:0,high:0,tolerance:0,hangover:0,lastDoseTick:null,dosesToday:0,addiction};
  else if(chemical==='ambrosia')health.ambrosia382={addiction:{...addiction,bornAtCore:0,ageCore:0}};
  else ((health.drugs395??={}).addictions??={})[chemical]=addiction;
 }
 return {health};
}

test('all four starting requests have no fixed food or weapon and still read the combat-drug zero chance',()=>{
 for(const scenario of ['crashlanded','lost-tribe','rich-explorer','naked-brutality'] as const){
  const r=random();
  expect(drawStartingInventory496(original([]),scenario,r.rng,[])).toEqual([]);
  expect(r.draws).toBe(1);expect(r.integerCalls).toEqual([]);
 }
});

test('the inventory follows the actual accepted hediff order and each stack uses two distinct integer draws',()=>{
 const order=['wake-up','alcohol','psychite'] as const,r=random([],[0,5,0,2,2,4]);
 expect(drawStartingInventory496(original(order),'crashlanded',r.rng,order)).toEqual([
  {item:'wake-up',quantity:5},{item:'beer',quantity:2},{item:'yayo',quantity:4},
 ]);
 expect(r.integerCalls).toEqual([[0,1],[2,6],[0,1],[2,6],[0,3],[2,6]]);
 expect(r.draws).toBe(1);
});

test('the industrial psychite pool keeps Flake, Tea and Yayo in the actual definition order',()=>{
 for(const [index,item] of ['flake','psychite-tea','yayo'].entries()){
  const r=random([],[index,3]);
  expect(drawStartingInventory496(original(['psychite']),'rich-explorer',r.rng,['psychite'])).toEqual([{item,quantity:3}]);
  expect(r.integerCalls).toEqual([[0,3],[2,6]]);
 }
});

test('a tribal or medieval faction admits only psychite tea while a singleton still consumes its selection draw',()=>{
 for(const tech of [2,3]){
  const r=random([],[0,5]);
  expect(drawStartingInventory496(original(['psychite']),'lost-tribe',r.rng,['psychite'],tech)).toEqual([{item:'psychite-tea',quantity:5}]);
  expect(r.integerCalls).toEqual([[0,1],[2,6]]);expect(r.draws).toBe(1);
 }
});

test('Naked removes apparel while the addicted original retains its actual drug inventory',()=>{
 const r=random([],[0,2]);
 expect(drawStartingInventory496(original(['smokeleaf']),'naked-brutality',r.rng,['smokeleaf'])).toEqual([{item:'smokeleaf-joint',quantity:2}]);
 expect(r.integerCalls).toEqual([[0,1],[2,6]]);expect(r.draws).toBe(1);
});

test('an absent drug at the real faction technology makes no stack or selection draw',()=>{
 const r=random();
 expect(drawStartingInventory496(original(['go-juice']),'crashlanded',r.rng,['go-juice'],2)).toEqual([]);
 expect(r.integerCalls).toEqual([]);expect(r.draws).toBe(1);
});

test('an omitted, repeated or unrelated addiction is refused before any inventory draw',()=>{
 for(const order of [[],['alcohol','alcohol'],['ambrosia']] as readonly StartingChemical447[][]){
  const r=random();
  expect(()=>drawStartingInventory496(original(['alcohol']),'crashlanded',r.rng,order)).toThrow('accepted addiction order');
  expect(r.draws).toBe(0);expect(r.integerCalls).toEqual([]);
 }
});

test('the addiction producer publishes each true admission in hediff order',()=>{
 const pawn=original([]) as Pawn,events:StartingChemical447[]=[];
 const indexes=[3,0,2];let at=0;
 const rng:StartingBirthRandom447={value:()=>0,integer:(min,max)=>{const index=indexes[at++]!;if(index<min||index>=max)throw Error('Unexpected chemical pool');return index;},float:min=>Math.fround(min)};
 generateStartingAddictions447(pawn,'crashlanded',rng,4,chemical=>events.push(chemical));
 expect(events).toEqual(['psychite','alcohol','smokeleaf']);
 expect(pawn.health?.drugs395?.addictions?.psychite).toBeDefined();
 expect(pawn.health?.alcohol?.addiction).toBeDefined();
 expect(pawn.health?.drugs395?.addictions?.smokeleaf).toBeDefined();
});
