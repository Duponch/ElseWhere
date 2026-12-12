import {expect,test} from 'vitest';
import {startingPawn} from '../src/sim/starting-pawns.ts';
import {materializeStartingLooseItems501,newStartingLoosePile501,validStartingLooseItemReceipts501,type StartingLooseItemReceipt501} from '../src/sim/starting-loose-items-501.ts';
import {STARTING_EXTRA_LOOSE_ITEMS_SCHEMA_507,STARTING_WEAPON_STUFF_507,startingExtraPossessionLabel507} from '../src/sim/starting-loose-content-507.ts';
import {validEggPile256} from '../src/sim/animal-egg-save-v256.ts';
import {ANIMAL_EGG_CONTENT_256} from '../src/sim/animal-egg-content-v256.ts';
import {isWeaponItem,weaponMaxHitPoints} from '../src/sim/equipment-rules.ts';
import {validCoreStartingArrivalShape256} from '../src/sim/starting-pod-save-256.ts';
import {CORE_STARTING_ARRIVAL_PROFILE_256} from '../src/sim/starting-pod-state-256.ts';
import {prepareStartingPodDischarge256} from '../src/sim/starting-pod-discharge-256.ts';
import {generateWorld} from '../src/sim/generation.ts';
import {initializeDeclaredFixtureTick297} from './scenarios/initial-core-clock-v492.ts';
import type {World} from '../src/sim/types.ts';

const schema=STARTING_EXTRA_LOOSE_ITEMS_SCHEMA_507;
const original=startingPawn(8,'Camille',0,0,0,0);
const roster=(def:string)=>({selected:[{pawn:original,descriptor:{serial:1,generation:0,possessions501:[{def,count:1}]}}]});
const eggDefs=['EggChickenFertilized','EggCobraFertilized','EggIguanaFertilized','EggTortoiseFertilized','EggCassowaryFertilized','EggEmuFertilized','EggOstrichFertilized','EggTurkeyFertilized','EggDuckFertilized','EggGooseFertilized'];

test('all ten Core fertilized egg possessions are new wild hatchers without invented parents or random draws',()=>{
 for(const def of eggDefs){
  const world={schemaVersion:schema,nextId:23},draw={integer(){throw Error('An egg has neither stuff nor quality draw');}};
  const [made]=materializeStartingLooseItems501(world,roster(def),draw,{type:'starting-pod',podId:31});
  if(!made||!('pile'in made))throw Error('La possession doit être un œuf physique.');
  expect(made?.receipt).toEqual({id:23,pawnId:8,def,count:1});
  expect(made?.pile).toMatchObject({id:23,quantity:1,owner:{type:'starting-pod',podId:31},eggForbidden:true,egg:{progress:0,temperatureDamage:0,faction:'wild',atTick:0}});
  expect(made?.pile.egg).not.toHaveProperty('motherId');expect(made?.pile.egg).not.toHaveProperty('fatherId');
  expect(Object.values(ANIMAL_EGG_CONTENT_256).some(facts=>facts.fertilizedItem===made!.pile.item)).toBe(true);
  expect(validEggPile256(made!.pile,schema,0,world.nextId)).toBe(true);
  expect(validStartingLooseItemReceipts501([made!.receipt],2,schema)).toBe(true);
  expect(validStartingLooseItemReceipts501([made!.receipt],2,schema-1)).toBe(false);
  const older={schemaVersion:schema-1,nextId:23};
  expect(materializeStartingLooseItems501(older,roster(def),draw,{type:'ground',x:1,z:1})).toEqual([undefined]);
  expect(older.nextId).toBe(23);expect(world.nextId).toBe(24);
  expect(startingExtraPossessionLabel507(def)).toMatch(/^Œuf/);
 }
});

test('each loose melee definition draws uniform stuff in Core order before its independent quality',()=>{
 const families={MeleeWeapon_Mace:'mace',MeleeWeapon_Gladius:'gladius',MeleeWeapon_LongSword:'longsword',MeleeWeapon_Knife:'knife',MeleeWeapon_Spear:'spear'} as const;
 for(const [def,family] of Object.entries(families)){
  const allowed=def==='MeleeWeapon_Knife'?STARTING_WEAPON_STUFF_507.filter(stuff=>stuff!=='wood'):STARTING_WEAPON_STUFF_507;
  for(const [selected,stuff] of allowed.entries()){
   const calls:number[][]=[],world={schemaVersion:schema,nextId:23};
   const [made]=materializeStartingLooseItems501(world,roster(def),{integer(min,max){calls.push([min,max]);return calls.length===1?selected:4;}},{type:'starting-pod',podId:31});
   if(!made||!('pile'in made))throw Error('La possession doit être une arme physique.');
   expect(calls).toEqual([[0,allowed.length],[0,7]]);
   expect(made?.receipt).toEqual({id:23,pawnId:8,def,count:1,stuff507:stuff});
   expect(made?.pile.item).toBe(`${stuff}-${family}`);
   expect(isWeaponItem(made!.pile.item)).toBe(true);
   expect(made?.pile.weapon).toEqual({quality:'excellent',hitPoints:weaponMaxHitPoints(made!.pile.item),forbidden:true});
   expect(validStartingLooseItemReceipts501([made!.receipt],2,schema)).toBe(true);
   expect(validStartingLooseItemReceipts501([made!.receipt],2,schema-1)).toBe(false);
   expect(newStartingLoosePile501(made!.receipt,made!.pile.owner,schema,'excellent')).toEqual(made!.pile);
  }
 }
});

test('future stuffed receipts reject impossible material, extra fields, holes and accessors before reading them',()=>{
 const row:StartingLooseItemReceipt501={id:23,pawnId:8,def:'MeleeWeapon_Knife',count:1,stuff507:'steel'};
 for(const bad of [{...row,stuff507:'wood'},{...row,stuff507:'jade'},{...row,stuff507:undefined},{...row,def:'Beer'},{...row,extra:1}]){
  expect(validStartingLooseItemReceipts501([bad],2,schema)).toBe(false);
 }
 expect(validStartingLooseItemReceipts501([row,row],2,schema)).toBe(false);
 expect(validStartingLooseItemReceipts501(Array(1),2,schema)).toBe(false);
 let reads=0;const accessor={...row};Object.defineProperty(accessor,'stuff507',{enumerable:true,get(){reads++;return 'steel';}});
 expect(validStartingLooseItemReceipts501([accessor],2,schema)).toBe(false);expect(reads).toBe(0);
 expect(newStartingLoosePile501(row,{type:'starting-pod',podId:31},schema-1)).toBeUndefined();
});

test('the Core arrival header gates eggs and stuffed receipts at the schema that can reconstruct their held Things',()=>{
 const row={id:23,pawnId:8,def:'EggChickenFertilized',count:1};
 const pile=newStartingLoosePile501(row,{type:'starting-pod',podId:31},schema)!;
 const arrival={profile:CORE_STARTING_ARRIVAL_PROFILE_256,phase:'incoming',start:0,landAt:20,openAt:32,personalTick:0,atCore:0,openedCells:[],pods:[{
  id:31,skyfallerId:32,cell:{x:1,z:1},pawn:original,items:[pile],animals:[],order:[{kind:'human',id:8},{kind:'item',id:23}],possessions501:[row],phase:'incoming',fallCore:200,remainingCore:200,ageCore:0,roofHit:false,
 }]};
 const view={tick:0,width:32,height:32,scenario:{id:'rich-explorer',revision:1}} as Parameters<typeof validCoreStartingArrivalShape256>[2];
 expect(validCoreStartingArrivalShape256(arrival,schema,view)).toBe(true);
 expect(validCoreStartingArrivalShape256(arrival,schema-1,view)).toBe(false);
});

test('real discharge keeps the held egg frozen until its physical placement and resumes its clock at opening',()=>{
 // Prepared physical queue over a small empty map. The original items still
 // pass through the real Near placement, ownership commit and fog reveal.
 const w=generateWorld(507,32,32);w.resources=[];w.structures=[];w.jobs=[];w.piles=[];w.pawns=[];w.packed=[];
 w.tiles=w.tiles.map(()=>({terrain:'soil-natural'}));
 w.site={revision:3} as World['site'];w.exploration={revision:1};
 initializeDeclaredFixtureTick297(w,32);
 const pawn=startingPawn(w.nextId++,'Camille',16,16,0,65),row={id:w.nextId++,pawnId:pawn.id,def:'EggChickenFertilized',count:1};
 const id=w.nextId++,skyfallerId=w.nextId++,pile=newStartingLoosePile501(row,{type:'starting-pod',podId:id},schema)!;
 const pod={id,skyfallerId,cell:{x:16,z:16},pawn,items:[pile],animals:[],order:[{kind:'human' as const,id:pawn.id},{kind:'item' as const,id:pile.id}],possessions501:[row],phase:'landed' as const,fallCore:200,remainingCore:0,ageCore:111,roofHit:true};
 const arrival={profile:CORE_STARTING_ARRIVAL_PROFILE_256,phase:'landed' as const,start:0 as const,landAt:20,openAt:32,personalTick:0 as const,atCore:320,pods:[pod],openedCells:[]};
 w.startingArrival=arrival;
 const before=JSON.stringify(pile),opening=prepareStartingPodDischarge256(w,arrival,pod);
 expect(opening.status).toBe('ready');expect(JSON.stringify(pile)).toBe(before);
 if(opening.status!=='ready')throw Error(opening.reason);
 expect(opening.current()).toBe(true);opening.commit();
 expect(w.piles.find(p=>p.id===pile.id)).toBe(pile);expect(pile.owner.type).toBe('ground');
 expect(pile.egg).toEqual({progress:0,temperatureDamage:0,faction:'wild',atTick:32});
 expect(validEggPile256(pile,schema,w.tick,w.nextId)).toBe(true);
 expect(w.pawns).toContain(pawn);expect(arrival.pods).toEqual([]);expect(arrival.openedCells).toEqual([{x:16,z:16}]);
});

test('a starting molotov draws no quality, and one drawn in an older pod lands plain instead of blocking the save',()=>{
 const draw={integer(){throw Error('A grenade has no CompQuality');}};
 const [made]=materializeStartingLooseItems501({schemaVersion:schema,nextId:23},roster('Weapon_GrenadeMolotov'),draw,{type:'starting-pod',podId:31});
 if(!made||!('pile'in made))throw Error('La possession doit être un cocktail Molotov physique.');
 expect(made.pile.weapon!.quality).toBe('normal');
 const w=generateWorld(507,32,32);w.resources=[];w.structures=[];w.jobs=[];w.piles=[];w.pawns=[];w.packed=[];
 w.tiles=w.tiles.map(()=>({terrain:'soil-natural'}));
 w.site={revision:3} as World['site'];w.exploration={revision:1};
 initializeDeclaredFixtureTick297(w,32);
 const pawn=startingPawn(w.nextId++,'Camille',16,16,0,65),row={id:w.nextId++,pawnId:pawn.id,def:'Weapon_GrenadeMolotov',count:1};
 const id=w.nextId++,skyfallerId=w.nextId++,pile=newStartingLoosePile501(row,{type:'starting-pod',podId:id},w.schemaVersion,'awful')!;
 expect(pile.weapon!.quality).toBe('awful');
 const pod={id,skyfallerId,cell:{x:16,z:16},pawn,items:[pile],animals:[],order:[{kind:'human' as const,id:pawn.id},{kind:'item' as const,id:pile.id}],possessions501:[row],phase:'landed' as const,fallCore:200,remainingCore:0,ageCore:111,roofHit:true};
 const arrival={profile:CORE_STARTING_ARRIVAL_PROFILE_256,phase:'landed' as const,start:0 as const,landAt:20,openAt:32,personalTick:0 as const,atCore:320,pods:[pod],openedCells:[]};
 w.startingArrival=arrival;
 const opening=prepareStartingPodDischarge256(w,arrival,pod);if(opening.status!=='ready')throw Error(opening.reason);
 opening.commit();
 const landed=w.piles.find(p=>p.id===pile.id)!;
 expect(landed.owner.type).toBe('ground');expect(landed.weapon!.quality).toBe('normal');
});
