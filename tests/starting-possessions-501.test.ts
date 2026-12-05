import {expect,test} from 'vitest';
import {drawStartingPossessions501,type StartingPossessionDef501,type StartingPossessionInput501} from '../src/sim/starting-possessions-501';
import type {StartingBirthRandom447} from '../src/sim/starting-bio-traits-447';
import {CORE_RANDOM_POSSESSION_DEFS_501,validStartingPossessionsReceipt501} from '../src/sim/starting-possession-defs-501';
import {materializeStartingLooseItems501,validStartingLooseItemReceipts501} from '../src/sim/starting-loose-items-501';
import {startingPawn} from '../src/sim/starting-pawns';
import {STARTING_BOOK_SCHEMA_513} from '../src/sim/starting-books-513';

const empty:StartingPossessionInput501={addictions:[],adulthood:[],traits:[]};
const definition=(def:string,extra:Partial<StartingPossessionDef501>={}):StartingPossessionDef501=>({def,stackLimit:75,represented:true,...extra});
function random(values:readonly number[]=[],integers:readonly number[]=[]){
 let at=0,integerAt=0;const calls:unknown[][]=[];
 const rng:StartingBirthRandom447={
  value(){calls.push(['value']);return values[at++]??.99;},
  integer(min,max){calls.push(['integer',min,max]);const result=integers[integerAt++]??min;if(result<min||result>=max)throw Error('Out of bounds script');return result;},
  float(min,max){calls.push(['float',min,max]);return max<=min?min:Math.fround(Math.fround((values[at++]??.99)*Math.fround(max-min))+Math.fround(min));},
 };
 return {rng,calls};
}
test('NoPossessions and subhuman suppress the loose pass before all draws',()=>{
 for(const flag of [{noPossessions:true},{subhuman:true}]){const r=random();expect(drawStartingPossessions501({...empty,...flag},[],r.rng)).toEqual({possessions:[],unrepresented:[]});expect(r.calls).toEqual([]);}
});
test('an empty ordinary pass still tests background, traits and random possessions',()=>{
 const r=random();expect(drawStartingPossessions501(empty,[],r.rng).possessions).toEqual([]);expect(r.calls).toEqual([['value'],['value'],['value']]);
});
test('actual addiction order fills the two slots, with no tech filter or stack clamp',()=>{
 const catalogue=[definition('Beer',{stackLimit:1,drug:{chemical:'Alcohol',generateCommonality:1,needLevelOffset:1}}),definition('WakeUp',{drug:{chemical:'WakeUp',generateCommonality:1,needLevelOffset:1}})];
 const r=random([0,.9,0,.9]);
 expect(drawStartingPossessions501({...empty,addictions:[{chemical:'WakeUp',fallPerDay:1},{chemical:'Alcohol',fallPerDay:1},{chemical:'Missing',fallPerDay:1}]},catalogue,r.rng).possessions).toEqual([{def:'WakeUp',count:25},{def:'Beer',count:25}]);
 expect(r.calls).toEqual([['float',25,35],['value'],['float',25,35],['value']]);
});
test('drug enumeration uses weighted reservoir draws, including a later zero weight',()=>{
 const catalogue=[definition('Flake',{drug:{chemical:'Psychite',generateCommonality:1,needLevelOffset:.9}}),definition('Tea',{drug:{chemical:'Psychite',generateCommonality:1,needLevelOffset:.9}}),definition('Yayo',{drug:{chemical:'Psychite',generateCommonality:0,needLevelOffset:.9}})];
 const r=random([.75,.3,0,.99,.99,.99,.99]);
 expect(drawStartingPossessions501({...empty,addictions:[{chemical:'Psychite',fallPerDay:.1}]},catalogue,r.rng).possessions).toEqual([{def:'Tea',count:2}]);
 expect(r.calls.slice(0,4)).toEqual([['float',0,2],['float',0,2],['float',25,35],['value']]);
});
test('an addiction with no Need still selects its drug, then omits days and rounding',()=>{
 const catalogue=['A','B'].map(def=>definition(def,{drug:{chemical:'C',generateCommonality:1,needLevelOffset:1}})),r=random();
 expect(drawStartingPossessions501({...empty,addictions:[{chemical:'C',fallPerDay:null}]},catalogue,r.rng).possessions).toEqual([]);
 expect(r.calls).toEqual([['float',0,2],['value'],['value'],['value']]);
});
test('story ranges clamp to stack limits and stop at two; fixed ranges consume no integer',()=>{
 const r=random([0],[5]);
 expect(drawStartingPossessions501({...empty,adulthood:[{def:'A',min:0,max:0},{def:'B',min:2,max:6},{def:'A',min:1,max:4}]},[definition('A'),definition('B',{stackLimit:3})],r.rng).possessions).toEqual([{def:'A',count:1},{def:'B',count:3}]);
 expect(r.calls).toEqual([['value'],['integer',2,7]]);
});
test('one trait chance gates ordered unsuppressed traits without merging equal definitions',()=>{
 const r=random([.99,0]);const range={def:'A',min:1,max:1};
 expect(drawStartingPossessions501({...empty,traits:[{suppressed:true,possessions:[range]},{possessions:[range,range]}]},[definition('A')],r.rng).possessions).toEqual([{def:'A',count:1},{def:'A',count:1}]);
 expect(r.calls).toEqual([['value'],['value']]);
});
test('random possessions use the complete catalogue order and retain unsupported selections',()=>{
 const catalogue=[definition('Represented',{possessionCount:8}),definition('Exotic',{represented:false,possessionCount:10,stackLimit:5})],r=random([.99,.99,0],[1]);
 expect(drawStartingPossessions501(empty,catalogue,r.rng)).toEqual({possessions:[{def:'Exotic',count:5}],unrepresented:[{def:'Exotic',count:5}]});
 expect(r.calls).toEqual([['value'],['value'],['value'],['integer',0,2]]);
});
test('a singleton random possession still consumes its integer selection draw',()=>{
 const r=random([.99,.99,0]);expect(drawStartingPossessions501(empty,[definition('A',{possessionCount:1})],r.rng).possessions).toEqual([{def:'A',count:1}]);expect(r.calls.at(-1)).toEqual(['integer',0,1]);
});
test('missing metadata refuses before drawing instead of silently removing a possession',()=>{
 const r=random();expect(()=>drawStartingPossessions501({...empty,adulthood:[{def:'Missing',min:1,max:1}]},[],r.rng)).toThrow('Missing starting possession definition');expect(r.calls).toEqual([]);
});
test('only possible Core definition and quantity receipts are admitted',()=>{
 expect(CORE_RANDOM_POSSESSION_DEFS_501).toHaveLength(72);
 expect(CORE_RANDOM_POSSESSION_DEFS_501.at(-1)).toMatchObject({def:'Meat_Human',possessionCount:5});
 expect(validStartingPossessionsReceipt501([{def:'Beer',count:13},{def:'WoodLog',count:10}])).toBe(true);
 for(const row of [{def:'Beer',count:21},{def:'WoodLog',count:2},{def:'Missing',count:1}])expect(validStartingPossessionsReceipt501([row])).toBe(false);
 let reads=0;
 const field=Object.defineProperty({def:'Beer'},'count',{enumerable:true,get(){reads++;return 13;}});
 expect(validStartingPossessionsReceipt501([field])).toBe(false);expect(reads).toBe(0);
});
test('before book admission map birth retains the omitted ordinal and draws quality only for the weapon',()=>{
 const first=startingPawn(8,'Camille',0,0,0,0),second=startingPawn(9,'Rémis',0,0,0,0);
 const world={schemaVersion:STARTING_BOOK_SCHEMA_513-1,nextId:23},draw=random([],[4]);
 const roster={selected:[
  {pawn:first,descriptor:{serial:1,generation:0,possessions501:[{def:'TextBook',count:1},{def:'MealFine',count:1}]}},
  {pawn:second,descriptor:{serial:2,generation:0,possessions501:[{def:'Gun_Revolver',count:1}]}},
 ]};
 const items=materializeStartingLooseItems501(world,roster,draw.rng,{type:'starting-pod',podId:31});
 expect(items[0]).toBeUndefined();
 expect(items[1]).toMatchObject({receipt:{def:'MealFine',count:1,id:23,pawnId:8},pile:{item:'fine-meal',quantity:1,rot:{progress:0,atTick:0}}});
 expect(items[2]).toMatchObject({receipt:{def:'Gun_Revolver',count:1,id:24,pawnId:9},pile:{item:'revolver',weapon:{quality:'excellent',forbidden:true}}});
 expect(draw.calls).toEqual([['integer',0,7]]);
 expect(world.nextId).toBe(25);
 const receipts=items.flatMap(item=>item?[item.receipt]:[]);
 expect(validStartingLooseItemReceipts501(receipts,2)).toBe(true);
 expect(validStartingLooseItemReceipts501([receipts[0],receipts[0]],2)).toBe(false);
});
