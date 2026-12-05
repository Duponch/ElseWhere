import {readFileSync} from 'node:fs';
import {expect,test} from 'vitest';
import {APPAREL,newApparelState,type ApparelItem} from '../src/sim/apparel-rules.ts';
import {apparelMaximum525,nativeApparelMaximum525,NATIVE_APPAREL_DURABILITY_SCHEMA_525 as version,validApparelMaximum525} from '../src/sim/apparel-durability-525.ts';
import {validApparelShape} from '../src/sim/apparel-save.ts';
import {makeStartingRelativeGear54} from '../src/sim/starting-relative-gear-54.ts';
import {createWorld} from '../src/sim/engine.ts';
import {refreshStock} from '../src/sim/materials.ts';
import {deserializeWorld,serializeWorld} from '../src/sim/serialization.ts';
import {apparelPolicyAllows,DEFAULT_APPAREL_POLICY} from '../src/sim/apparel-policy.ts';
import {countedApparelProducts278,newApparelCountFilter278} from '../src/sim/apparel-count-278.ts';
import {newCookingBill} from '../src/sim/cooking-bills.ts';
import {disposalIngredientAllowed} from '../src/sim/burn-apparel-rules.ts';
import {pileMaxHp,pileDamage} from '../src/sim/thing-damage-rules.ts';
import {moodThoughts} from '../src/sim/mood.ts';
import {equipmentInspectionView} from '../src/ui/equipment-inspection.ts';
import {AlertCensus} from '../src/ui/alert-census.ts';
import {pileMarketValue} from '../src/sim/trade-prices.ts';
import {apparelBaseValue509} from '../src/sim/apparel-market-509.ts';
import {convertRwsSave,ImportContext,placeGear} from '../src/import/rimworld/convert.ts';
import {readRwsSave,readThing} from '../src/import/rimworld/rws-save.ts';
import {ImportNotes} from '../src/import/rimworld/notes.ts';
import {parseXml} from '../src/import/rimworld/xml.ts';
import {SnapshotDecoder,SnapshotEncoder} from '../src/bridge/snapshots.ts';
import type {MaterialPile} from '../src/sim/types.ts';
import {asOldSchema,numberOnlyWorld} from './scenarios/old-schema.ts';

const materials=['plainleather','bluefur','camelhide','dog-leather','bear-leather','panthera-fur','pig-leather','wolf-leather','devilstrand'] as const;
function garment(item:ApparelItem,id=1,birth=version):MaterialPile {
 return {id,item,kind:'apparel',quantity:1,owner:{type:'ground',x:1,z:1},apparel:newApparelState(item,undefined,birth)};
}

test('only the eighteen historical maxima missing Core round-to-five gain a native birth receipt',()=>{
 const affected=Object.keys(APPAREL).filter(item=>nativeApparelMaximum525(item as ApparelItem)!==undefined).sort();
 expect(affected).toEqual(materials.flatMap(material=>[`${material}-parka`,`${material}-jacket`]).sort());
 for(const material of materials)for(const family of ['parka','jacket'] as const){
  const item=`${material}-${family}` as ApparelItem,maximum=family==='parka'?235:210,old=family==='parka'?234:208;
  const previous=newApparelState(item,undefined,version-1),born=newApparelState(item,undefined,version);
  expect(APPAREL[item].hitPoints,item).toBe(old);
  expect(previous,item).not.toHaveProperty('maximum525');expect(previous.hitPoints,item).toBe(old);
  expect(born,item).toMatchObject({hitPoints:maximum,maximum525:maximum});
  expect(apparelMaximum525(item,previous),item).toBe(old);expect(apparelMaximum525(item,born),item).toBe(maximum);
  const pile=garment(item);
  expect(validApparelShape(pile as unknown as Record<string,unknown>,version),item).toBe(true);
  expect(validApparelShape(pile as unknown as Record<string,unknown>,version-1),item).toBe(false);
  const unproven={...born};delete unproven.maximum525;
  expect(validApparelShape({...pile,apparel:unproven},version),item).toBe(false);
 }
 expect(newApparelState('synthread-parka',undefined,version)).toMatchObject({hitPoints:235});
 expect(newApparelState('synthread-parka',undefined,version)).not.toHaveProperty('maximum525');
 expect(validApparelMaximum525('cloth-shirt',{maximum525:235},version)).toBe(false);
 expect(validApparelMaximum525('devilstrand-parka',{maximum525:234},version)).toBe(false);
 let reads=0;
 const accessor=Object.defineProperty({},'maximum525',{enumerable:true,get(){reads++;return 235;}});
 expect(validApparelMaximum525('devilstrand-parka',accessor,version)).toBe(false);expect(reads).toBe(0);
});

test('a generated parent retains Core full condition without changing the historical birth or its random stream',()=>{
 const world=createWorld(33,32,32),pawn=world.pawns[0]!;delete pawn.health;delete pawn.traits;pawn.appearance!.sex='male';
 const draw=()=>({value:()=>.5,float:(min:number)=>min===350?500:min,integerValue:()=>1,integer:(min:number)=>min});
 let previousId=100,newId=100;
 const old=makeStartingRelativeGear54(pawn,'Colonist','OutlanderCivil',draw(),[],version-1,()=>previousId++);
 const born=makeStartingRelativeGear54(pawn,'Colonist','OutlanderCivil',draw(),[],version,()=>newId++);
 expect(old.items.map(row=>row.item)).toEqual(['devilstrand-parka']);expect(born.items.map(row=>row.item)).toEqual(['devilstrand-parka']);
 expect(old.items[0]!.apparel).toMatchObject({hitPoints:234});expect(old.items[0]!.apparel).not.toHaveProperty('maximum525');
 expect(old.adaptations).toEqual([{item:'devilstrand-parka',coreMaximum:235,catalogueMaximum:234}]);
 expect(born.items[0]!.apparel).toMatchObject({hitPoints:235,maximum525:235});expect(born.adaptations).toEqual([]);
 expect(newId).toBe(previousId);
});

test('old garments preserve their exact denominators through number-only migration and native garments survive save/publication',()=>{
 const world=createWorld(33,32,32),old=garment('devilstrand-parka',world.nextId++,version-1);old.apparel!.hitPoints=117;
 world.piles=[old];refreshStock(world);
 const raw=JSON.parse(asOldSchema(serializeWorld(world),version-1));
 const loaded=deserializeWorld(JSON.stringify(raw));
 expect(loaded).toEqual(numberOnlyWorld(raw));expect(apparelMaximum525('devilstrand-parka',loaded.piles[0]!.apparel)).toBe(234);
 const fresh=garment('devilstrand-parka',loaded.nextId++);loaded.piles=[fresh];refreshStock(loaded);
 const json=serializeWorld(loaded),restored=deserializeWorld(json);expect(serializeWorld(restored)).toBe(json);
 expect(restored.piles[0]!.apparel).toMatchObject({hitPoints:235,maximum525:235});
 const decoder=new SnapshotDecoder(),frame=decoder.adopt(structuredClone(new SnapshotEncoder().encode(restored,0,0,true)));
 expect(frame.status).toBe('applied');
 if(frame.status==='applied'&&'world'in frame)expect(frame.world.piles[0]!.apparel).toMatchObject({hitPoints:235,maximum525:235});
 const future=JSON.parse(asOldSchema(json,version-1));future.piles[0].apparel={...fresh.apparel};
 expect(()=>deserializeWorld(JSON.stringify(future))).toThrow(new RegExp(`Invalid version${version-1} save`));
});

test('the exact birth maximum governs policies, bill quotas, mood, alerts, damage and inspection',()=>{
 const world=createWorld(33,32,32),pawn=world.pawns[0]!,old=garment('plainleather-parka',world.nextId++,version-1),born=garment('plainleather-parka',world.nextId++);
 old.apparel!.hitPoints=born.apparel!.hitPoints=117;
 const policy={...DEFAULT_APPAREL_POLICY,minHitPointsPercent:.5};
 expect(apparelPolicyAllows(policy,{...old,item:'plainleather-parka',apparel:old.apparel!})).toBe(true);
 expect(apparelPolicyAllows(policy,{...born,item:'plainleather-parka',apparel:born.apparel!})).toBe(false);
 const filter={...newApparelCountFilter278(version),hpMin:50};
 world.piles=[old];expect(countedApparelProducts278(world,{recipe:'parka',apparelCount:filter})).toBe(1);
 world.piles=[born];expect(countedApparelProducts278(world,{recipe:'parka',apparelCount:filter})).toBe(0);
 const disposal=newCookingBill(90,'destroy-apparel',version);disposal.filters['plainleather-parka']=true;disposal.smeltFilter!.hpMin=50;
 old.apparel!.hitPoints=born.apparel!.hitPoints=116;
 expect(disposalIngredientAllowed(disposal,old)).toBe(true);expect(disposalIngredientAllowed(disposal,born)).toBe(false);
 old.apparel!.hitPoints=born.apparel!.hitPoints=117;
 old.owner=born.owner={type:'apparel',pawnId:pawn.id};
 world.piles=[old];expect(moodThoughts(world,pawn).some(row=>row.id==='ratty-apparel')).toBe(false);
 world.piles=[born];expect(moodThoughts(world,pawn).some(row=>row.id==='ratty-apparel')).toBe(true);
 expect(new AlertCensus(world).wornApparel().get(pawn.id)!.condition).toBe(117/235);
 expect(equipmentInspectionView(world,pawn).apparel[0]!.condition).toBe('117/235 PV');
 expect(pileMaxHp(born)).toBe(235);expect(pileDamage(born)).toBe(118);
 const half=garment('plainleather-jacket');half.apparel!.hitPoints=105;
 expect(pileMarketValue(half,version)).toBe(Math.fround(apparelBaseValue509('plainleather-jacket')!*.1));
});

test('RWS adoption retains the exact Core hit points on affected garments',()=>{
 const save=readRwsSave(readFileSync('tests/fixtures/rws/petite-colonie.rws','utf8')),conversion=convertRwsSave(save,{planet:false});
 const context=new ImportContext(save,save.maps[0]!,conversion.world,new ImportNotes(),false),pawn=context.w.pawns[0]!;
 const imported=placeGear(context,readThing(parseXml('<thing Class="Apparel"><def>Apparel_Parka</def><id>NativeParka</id><stuff>DevilstrandCloth</stuff><health>235</health><quality>Normal</quality></thing>')),{type:'inventory',pawnId:pawn.id});
 expect(imported?.item).toBe('devilstrand-parka');expect(imported?.apparel).toMatchObject({hitPoints:235,maximum525:235});
 expect(validApparelShape(imported as unknown as Record<string,unknown>,version)).toBe(true);
 const worn=placeGear(context,readThing(parseXml('<thing Class="Apparel"><def>Apparel_Jacket</def><id>WornNativeJacket</id><stuff>Leather_Plain</stuff><health>105</health><quality>Normal</quality></thing>')),{type:'inventory',pawnId:pawn.id});
 expect(worn?.apparel).toMatchObject({hitPoints:105,maximum525:210});
});
