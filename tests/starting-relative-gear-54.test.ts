import {expect,test} from 'vitest';
import {drawStartingRelativeApparel54,makeStartingRelativeGear54,STARTING_RELATIVE_GEAR_SCHEMA_500} from '../src/sim/starting-relative-gear-54.ts';
import {drawStartingApparel53} from '../src/sim/starting-apparel-53.ts';
import {startingPawn} from '../src/sim/starting-pawns.ts';
import {createMedicalRecord} from '../src/sim/injury-state.ts';
import {APPAREL} from '../src/sim/apparel-rules.ts';

const version=STARTING_RELATIVE_GEAR_SCHEMA_500;
function pawn(){const result=startingPawn(8,'Camille',0,0,0,50,123);result.appearance!.sex='male';delete result.health;return result;}
function scripted(values:readonly number[],integers:readonly number[]=[]){
 let at=0,integerAt=0,seeds=0;
 const integerCalls:number[][]=[];
 const next=()=>{const result=values[at++];if(result===undefined)throw Error('Unexpected relative gear draw');return Math.fround(result);};
 return {
  value:next,
  float(min:number,max:number){min=Math.fround(min);max=Math.fround(max);return max<=min?min:Math.fround(Math.fround(next()*Math.fround(max-min))+min);},
  integerValue(){seeds++;return 11223;},
  integer(min:number,max:number){integerCalls.push([min,max]);const result=integers[integerAt++];if(result===undefined||result<min||result>=max)throw Error('Unexpected relative inventory draw');return result;},
  get consumed(){return at;},get fixedSeeds(){return seeds;},integerCalls,
 };
}

test('a Colonist parent in Ancients keeps its kind and its exact closed budget stream',()=>{
 // At $350 no Hyperweave garment is affordable. This is independently the
 // same closed set as the player request, without any extra quality/HP draw.
 const values=[0,.9,.5,0,.99,0,.5,.5,0,0,0,0],relative=scripted(values),player=scripted(values);
 const actual=drawStartingRelativeApparel54(pawn(),'Colonist','Ancients',relative,version);
 expect(actual.map(({item,apparel,wearable})=>({item,apparel,wearable}))).toEqual(drawStartingApparel53('crashlanded',pawn(),player,version));
 expect(actual.map(row=>row.item)).toEqual(['synthread-pants','synthread-tshirt']);
 expect(relative.consumed).toBe(12);expect(relative.fixedSeeds).toBe(1);
});

test('a tribal parent in an outlander faction can use its unrestricted patchleather',()=>{
 let draws=0;
 // The last affordable tied entry is Patchleather Tribalwear; selecting it
 // covers both required groups and leaves no compatible affordable apparel.
 const random={value(){draws++;return .5;},float(min:number,max:number){return min===0?max:min;},integerValue:()=>1,integer:()=>{throw Error('Unexpected inventory');}};
 const actual=drawStartingRelativeApparel54(pawn(),'Tribesperson','OutlanderCivil',random,version);
 expect(actual.map(row=>row.item)).toEqual(['patchleather-tribalwear']);
 expect(actual[0]!.apparel).toMatchObject({quality:'normal',hitPoints:100,material:'patchleather',corpseWear284:false});
 expect(draws).toBe(6);
});

test('NonPlayer Nudist skips assemblies but still runs eighty failed coverage attempts and inventory',()=>{
 const original=pawn();original.traits=['nudist'];original.state='downed';
 let draws=0,seeds=0,nextId=20;
 const random={value(){draws++;return 0;},float:(min:number)=>min,integerValue(){seeds++;return 1;},integer:()=>{throw Error('Unexpected drug');}};
 expect(makeStartingRelativeGear54(original,'Tribesperson','TribeCivil',random,[],version,()=>nextId++)).toEqual({items:[],adaptations:[]});
 // Headgear 1, spend 10, torso 10, coat 10, final combat-drug test 1.
 expect(draws).toBe(32);expect(seeds).toBe(1);expect(nextId).toBe(20);
});

test('inventory follows clothing, accepted hediff order and actual faction technology with true holders',()=>{
 const original=pawn();original.health=createMedicalRecord(0);
 original.health.drugs395={addictions:{psychite:{severity:Math.fround(.7),need:Math.fround(.9)}}};
 const before=structuredClone(original);
 const values=[0,.9,.5,0,.99,0,.5,.5,0,0,0,0,.99],random=scripted(values,[0,5]);let nextId=20;
 const result=makeStartingRelativeGear54(original,'Colonist','Ancients',random,['psychite'],version,()=>nextId++);
 expect(result.items.map(row=>[row.id,row.item,row.quantity,row.owner])).toEqual([
  [20,'synthread-pants',1,{type:'apparel',pawnId:8}],
  [21,'synthread-tshirt',1,{type:'apparel',pawnId:8}],
  [22,'flake',5,{type:'inventory',pawnId:8}],
 ]);
 expect(random.integerCalls).toEqual([[0,3],[2,6]]);expect(random.consumed).toBe(13);
 expect(result.adaptations).toEqual([]);expect(original).toEqual(before);
 const tribal=pawn();tribal.traits=['nudist'];tribal.health=structuredClone(original.health);
 const r={value:()=>.99,float:(min:number)=>min,integerValue:()=>1,integer:(min:number)=>min};
 const inventory=makeStartingRelativeGear54(tribal,'Colonist','TribeCivil',r,['psychite'],version,()=>nextId++).items;
 expect(inventory.map(row=>row.item)).toEqual(['psychite-tea']);
});

test('historical full-condition HP projection is explicit while the generated state stays valid',()=>{
 const original=pawn();let nextId=20;
 // First (highest price) affordable item at $500 is Devilstrand Parka.
 // Its forced coat-only set reaches the ordinary eighty-attempt fallback.
 const random={value:()=>.5,float:(min:number)=>min===350?500:min,integerValue:()=>1,integer:(min:number)=>min};
 const result=makeStartingRelativeGear54(original,'Colonist','OutlanderCivil',random,[],version,()=>nextId++);
 expect(result.items.map(row=>row.item)).toEqual(['devilstrand-parka']);
 expect(result.items[0]!.apparel!.hitPoints).toBe(APPAREL['devilstrand-parka'].hitPoints);
 expect(result.adaptations).toEqual([{item:'devilstrand-parka',coreMaximum:235,catalogueMaximum:234}]);
});

test('foreign nonhuman and player factions cannot masquerade as the parent request',()=>{
 const random=scripted([]);
 for(const faction of ['PlayerColony','PlayerTribe','Mechanoid','Insect'] as const){
  expect(()=>drawStartingRelativeApparel54(pawn(),'Colonist',faction,random,version)).toThrow('actual nonplayer human faction');
 }
 expect(random.consumed).toBe(0);expect(random.fixedSeeds).toBe(0);
});
