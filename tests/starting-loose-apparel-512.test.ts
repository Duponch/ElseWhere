import {expect,test} from 'vitest';
import {APPAREL} from '../src/sim/apparel-definitions.ts';
import {startingPawn} from '../src/sim/starting-pawns.ts';
import {materializeStartingLooseItems501,newStartingLoosePile501,validStartingLooseItemReceipts501,type StartingLooseItemReceipt501} from '../src/sim/starting-loose-items-501.ts';
import {STARTING_LOOSE_APPAREL_SCHEMA_512,STARTING_APPAREL_FABRICS_512,STARTING_APPAREL_TEXTILES_512,startingLooseApparelStuffs512} from '../src/sim/starting-loose-apparel-512.ts';
import {CORE_STARTING_POSSESSION_DEFS_501,CORE_STARTING_POSSESSION_DEFS_512,drawPawnStartingPossessions501} from '../src/sim/starting-possession-defs-501.ts';
import type {StartingBirthRandom447} from '../src/sim/starting-bio-traits-447.ts';

const schema=STARTING_LOOSE_APPAREL_SCHEMA_512,pawn=startingPawn(8,'Camille',0,0,0,0);
function birth(def:string,index=0,values:readonly number[]=[]){
 const calls:unknown[][]=[],world={schemaVersion:schema,nextId:23};let integers=0,at=0;
 const random={integer(min:number,max:number){calls.push(['integer',min,max]);return integers++===0?index:4;},value(){calls.push(['value']);return values[at++]??0;}};
 const selected=[{pawn,descriptor:{serial:1,generation:0,possessions501:[{def,count:1}]}}];
 const [entry]=materializeStartingLooseItems501(world,{selected},random,{type:'starting-pod',podId:31});
 if(!entry||!('pile'in entry))throw Error('La possession doit être un vêtement physique.');
 return {entry,calls,world,selected,random};
}

test('ordinary apparel chooses from the exact complete Core stuff sets without a faction or price filter',()=>{
 expect(STARTING_APPAREL_TEXTILES_512).toEqual(['cloth','synthread','devilstrand','hyperweave','sheep-wool','alpaca-wool','megasloth-wool','muffalo-wool','bison-wool',
  'plainleather','dog-leather','wolf-leather','panthera-fur','camelhide','bluefur','bear-leather','guinea-pig-fur','humanleather','pig-leather','light-leather','bird-leather','chinchilla-fur','foxfur','lizard-leather','elephant-leather','heavy-fur','rhinoceros-leather','thrumbofur','patchleather']);
 const families={Apparel_CowboyHat:'cowboy-hat',Apparel_BowlerHat:'bowler-hat',Apparel_ClothMask:'cloth-mask',Apparel_Duster:'duster',Apparel_Jacket:'jacket',Apparel_PlateArmor:'plate-armor',Apparel_Robe:'robe'} as const;
 for(const [def,family] of Object.entries(families)){
  const expected=def==='Apparel_PlateArmor'?['silver','gold','steel','plasteel','wood','uranium']:def==='Apparel_ClothMask'?[...STARTING_APPAREL_FABRICS_512]:[...STARTING_APPAREL_TEXTILES_512];
  expect(startingLooseApparelStuffs512(def)).toEqual(expected);
  for(const [index,material] of expected.entries()){
   const {entry,calls,world}=birth(def,index),item=`${material}-${family}` as keyof typeof APPAREL;
   expect(entry.receipt).toMatchObject({id:23,pawnId:8,def,count:1,stuff512:material});
   expect(entry.pile).toMatchObject({id:23,item,kind:'apparel',quantity:1,owner:{type:'starting-pod',podId:31},apparel:{quality:'excellent',hitPoints:APPAREL[item].hitPoints,forbidden:true}});
   expect(calls[0]).toEqual(['integer',0,expected.length]);expect(calls.at(-1)).toEqual(['integer',0,7]);
   if(material!=='cloth'||def==='Apparel_ClothMask')expect(calls).toHaveLength(2);
   expect(validStartingLooseItemReceipts501([entry.receipt],2,schema)).toBe(true);
   expect(newStartingLoosePile501(entry.receipt,entry.pile.owner,schema,'excellent')).toEqual(entry.pile);
   expect(world.nextId).toBe(24);
  }
 }
});

test('MakeThing cloth colour precedes quality and its saved RGBA is used literally at reload',()=>{
 const {entry,calls}=birth('Apparel_Duster',0,[.99,.25,.5,.75]);
 const f=Math.fround,color={r:f(.625),g:f(.75),b:f(.875),a:1};
 expect(calls).toEqual([['integer',0,29],['value'],['value'],['value'],['value'],['integer',0,7]]);
 expect(entry.receipt.color512).toEqual(color);expect(entry.pile.apparel?.activeColor383).toEqual(color);
 const row=JSON.parse(JSON.stringify(entry.receipt));
 expect(newStartingLoosePile501(row,entry.pile.owner,schema,'excellent')).toEqual(entry.pile);
 expect(newStartingLoosePile501(row,entry.pile.owner,schema,'excellent')!.apparel!.activeColor383).not.toBe(row.color512);
 const robe=birth('Apparel_Robe',0,[.8,.8,1,.5,.5,.5,0]);
 expect(robe.calls).toEqual([['integer',0,29],...Array.from({length:7},()=>['value']),['integer',0,7]]);
 expect(robe.entry.pile.apparel?.activeColor383).toEqual({r:f(.28),g:f(.28),b:f(.28),a:1});
});

test('the previous schema omits loose apparel while strict receipts reject forward matter, colour and malformed fields',()=>{
 const {entry,selected}=birth('Apparel_CowboyHat');
 const old={schemaVersion:schema-1,nextId:23};
 expect(materializeStartingLooseItems501(old,{selected},{integer(){throw Error('Historical omission must consume no draw');}},{type:'starting-pod',podId:31})).toEqual([undefined]);
 expect(old.nextId).toBe(23);expect(validStartingLooseItemReceipts501([entry.receipt],2,schema-1)).toBe(false);
 expect(newStartingLoosePile501(entry.receipt,entry.pile.owner,schema-1)).toBeUndefined();
 const bad=[{...entry.receipt,stuff512:'jade'},{...entry.receipt,stuff512:undefined},{...entry.receipt,stuff512:'synthread'},
  {...entry.receipt,stuff507:'steel'},{...entry.receipt,color512:{r:1,g:0,b:0,a:1}},
  {...entry.receipt,def:'Apparel_PlateArmor'},{...entry.receipt,def:'Apparel_ClothMask'},
  {...entry.receipt,color512:undefined},{...entry.receipt,unknown:1}];
 for(const row of bad)expect(validStartingLooseItemReceipts501([row],2,schema)).toBe(false);
 const noPigment={...entry.receipt};delete noPigment.color512;
 expect(validStartingLooseItemReceipts501([noPigment],2,schema)).toBe(false);
 const duster={id:23,pawnId:8,def:'Apparel_Duster',count:1,stuff512:'cloth',color512:{r:Math.fround(.31),g:Math.fround(.7),b:Math.fround(.7),a:1}};
 expect(validStartingLooseItemReceipts501([duster],2,schema)).toBe(false);
 let reads=0;const accessor={...entry.receipt};Object.defineProperty(accessor,'color512',{enumerable:true,get(){reads++;return entry.receipt.color512;}});
 expect(validStartingLooseItemReceipts501([accessor],2,schema)).toBe(false);expect(reads).toBe(0);
 const oldWeapon:StartingLooseItemReceipt501={id:23,pawnId:8,def:'MeleeWeapon_Knife',count:1,stuff507:'steel'};
 expect(validStartingLooseItemReceipts501([oldWeapon],2,schema-1)).toBe(true);
});

test('Core-only future possession draws exclude the DLC cape and leave the historical pool unchanged',()=>{
 expect(CORE_STARTING_POSSESSION_DEFS_501.some(row=>row.def==='Apparel_Cape')).toBe(true);
 expect(CORE_STARTING_POSSESSION_DEFS_512.some(row=>row.def==='Apparel_Cape')).toBe(false);
 expect(CORE_STARTING_POSSESSION_DEFS_512.filter(row=>(row.possessionCount??0)>0)).toHaveLength(71);
 const random=(version:number)=>{
  let at=0;const calls:number[][]=[];
  const draw:StartingBirthRandom447={value:()=>[.99,.99,0][at++]??.99,float:()=>{throw Error('No addiction');},integer(min,max){calls.push([min,max]);return 0;}};
  const result=drawPawnStartingPossessions501({traits:[]},'crashlanded',[],draw,version);
  return {calls,result};
 };
 expect(random(schema-1).calls).toEqual([[0,72]]);expect(random(schema).calls).toEqual([[0,71]]);
});
