import {expect,test} from 'vitest';
import {readFileSync} from 'node:fs';
import {equipmentCamp} from './scenarios/equipment.ts';
import {applyCommand,stepWorld} from '../src/sim/engine.ts';
import {equippedWeapon} from '../src/sim/equipment-rules.ts';
import {validWeaponShape} from '../src/sim/equipment-save.ts';
import {validWeaponBiocode495,validWeaponBiocodeField495,weaponBiocodeRefusal495,WEAPON_BIOCODING_SCHEMA_495} from '../src/sim/weapon-biocoding-495.ts';
import {drawClosedMercenaryWeapon495} from '../src/sim/assist-outlander-weapons-492.ts';
import {pileMarketValue,tradeRefusal} from '../src/sim/trade-prices.ts';
import {deserializeWorld,serializeWorld,validateWorld} from '../src/sim/serialization.ts';
import {SnapshotEncoder,SnapshotDecoder} from '../src/bridge/snapshots.ts';
import {campaignPresentation} from '../src/sim/secondary-site-presentation.ts';
import {asOldSchema} from './scenarios/old-schema.ts';
import {NEW_METAL_FLAK_HELMET_ITEMS_503} from '../src/sim/metal-flak-helmet-503.ts';
import {ImportContext,placeGear} from '../src/import/rimworld/convert.ts';
import {readRwsSave,readThing} from '../src/import/rimworld/rws-save.ts';
import {parseXml} from '../src/import/rimworld/xml.ts';
import {ImportNotes} from '../src/import/rimworld/notes.ts';
import {finalizeWeaponBiocodes495} from '../src/import/rimworld/import-weapon-biocoding-495.ts';

const lock=(pawnId:number|null=1)=>({pawnId,label:'Agathe du Vallon'});
function stream(values:number[]){let index=0;return {next:()=>{const value=values[index++];if(value===undefined)throw Error('Unexpected weapon draw');return value;},get count(){return index;}};}

test('biometric identity is a closed Core gun state refused before its schema and on weapons without its comp',()=>{
 const w=equipmentCamp(),gun=w.piles[0]!;gun.weapon!.biocode495=lock(w.pawns[0]!.id);
 expect(validWeaponShape(gun as never,w.schemaVersion)).toBe(true);
 expect(validWeaponShape(gun as never,494)).toBe(false);
 expect(validWeaponShape({...gun,weapon:{...gun.weapon,biocode495:lock(w.nextId)}},w.schemaVersion,w.nextId)).toBe(false);
 expect(validWeaponBiocode495(lock(),WEAPON_BIOCODING_SCHEMA_495,'steel-knife')).toBe(false);
 expect(validWeaponBiocode495(lock(null),WEAPON_BIOCODING_SCHEMA_495,'revolver')).toBe(true);
 for(const value of [undefined,{},lock(0),{...lock(),spare:true},{...lock(),label:' '},{...lock(),label:'bad\nname'}])expect(validWeaponBiocode495(value,WEAPON_BIOCODING_SCHEMA_495,'revolver')).toBe(false);
 let reads=0;const accessor={get biocode495(){reads++;throw Error('Accessor read');}};
 expect(validWeaponBiocodeField495(accessor,WEAPON_BIOCODING_SCHEMA_495,'revolver')).toBe(false);expect(reads).toBe(0);
 expect(validWeaponBiocodeField495(Object.create({biocode495:lock()}),WEAPON_BIOCODING_SCHEMA_495,'revolver')).toBe(false);
});

test('the actual equipment order refuses a foreign lock and the recorded owner walks to real contact before equipping',()=>{
 const w=equipmentCamp(),p=w.pawns[0]!,other=w.pawns[1]!,gun=w.piles[0]!;gun.weapon!.biocode495=lock(p.id);
 const order=(pawnId:number)=>applyCommand(w,{type:'order-equipment',pawnId,itemId:gun.id,action:'equip',queue:false});
 expect(order(other.id)).toMatchObject({ok:false});expect(gun.owner.type).toBe('ground');
 expect(order(p.id).ok).toBe(true);expect(gun.owner.type).toBe('ground');
 for(let tick=0;tick<600&&!equippedWeapon(w,p);tick++)stepWorld(w);
 expect(equippedWeapon(w,p)?.id).toBe(gun.id);expect(Math.max(Math.abs(p.x-12),Math.abs(p.z-5))).toBeLessThanOrEqual(1);
 expect(gun.weapon!.biocode495).toEqual(lock(p.id));expect(validateWorld(w)).toEqual([]);
 const reloaded=deserializeWorld(serializeWorld(w));expect(reloaded).toEqual(w);
 const encoder=new SnapshotEncoder(),decoder=new SnapshotDecoder();expect(decoder.adopt(encoder.encode(w,0,1))).toMatchObject({status:'applied',world:campaignPresentation(w)});
 stepWorld(w,10);stepWorld(reloaded,10);expect(reloaded).toEqual(w);
});

test('discarded owners remain locked by their retained label and the market value is zero',()=>{
 const w=equipmentCamp(),gun=w.piles[0]!;gun.weapon!.biocode495=lock(null);
 expect(weaponBiocodeRefusal495(gun,w.pawns[0]!.id)).toContain('Agathe du Vallon');
 expect(pileMarketValue(gun,w.schemaVersion)).toBe(0);
 expect(tradeRefusal(gun,'sell',w.tick,undefined,'caravan',w.schemaVersion,new Set(['revolver']))).toContain('biométrique');
 expect(deserializeWorld(serializeWorld(w))).toEqual(w);
});

test('historical fixtures strip only the future lock while strict historical validation still refuses it',()=>{
 const w=equipmentCamp(),gun=w.piles[0]!;gun.weapon!.biocode495=lock(w.pawns[0]!.id);
 const old=JSON.parse(asOldSchema(serializeWorld(w),494));
 expect(old.piles.find((p:{id:number})=>p.id===gun.id).weapon.biocode495).toBeUndefined();
 const expected=JSON.parse(serializeWorld(w));delete expected.piles.find((p:{id:number})=>p.id===gun.id).weapon.biocode495;
 // Schema 503's default helmet choices did not belong to the historical policy.
 for(const policy of expected.apparelPolicies){
  expect(policy.allowedItems).toEqual(expect.arrayContaining([...NEW_METAL_FLAK_HELMET_ITEMS_503]));
  policy.allowedItems=policy.allowedItems.filter((item:string)=>!(NEW_METAL_FLAK_HELMET_ITEMS_503 as readonly string[]).includes(item));
 }
 expect(deserializeWorld(JSON.stringify(old))).toEqual(expected);
 old.piles.find((p:{id:number})=>p.id===gun.id).weapon.biocode495=lock(w.pawns[0]!.id);
 expect(()=>deserializeWorld(JSON.stringify(old))).toThrow(/Invalid.*494/i);
});

test('the mercenary Gun request retains the 330–650 range, all affordable inherited Gun tags, and the ranged refusal draw',()=>{
 const low=stream([0,0]),high=stream([1,0]),last=stream([1,1]),refused=stream([.4]);
 expect(drawClosedMercenaryWeapon495(low.next)).toBe('bolt-action-rifle');
 expect(drawClosedMercenaryWeapon495(high.next)).toBe('emp-launcher');
 expect(drawClosedMercenaryWeapon495(last.next)).toBe('revolver');
 expect(drawClosedMercenaryWeapon495(refused.next,false)).toBeUndefined();
 expect([low.count,high.count,last.count,refused.count]).toEqual([2,2,2,1]);
});

test('RWS locks resolve people read later, preserving identity rather than prematurely abandoning the reference',()=>{
 const save=readRwsSave(readFileSync('tests/fixtures/rws/petite-colonie.rws','utf8')),w=equipmentCamp(),notes=new ImportNotes();
 const ctx=new ImportContext(save,save.maps[0]!,w,notes,false),p=w.pawns[0]!;
 const source=readThing(parseXml('<thing><def>Gun_BoltActionRifle</def><id>LockedRifle</id><biocoded>True</biocoded><biocodedPawnLabel>Agathe du Vallon</biocodedPawnLabel><codedPawn>Thing_LaterOwner</codedPawn></thing>'));
 const pile=placeGear(ctx,source,{type:'ground',x:12,z:6})!;expect(pile.weapon!.biocode495).toEqual(lock(null));
 ctx.thingIds.set('LaterOwner',p.id);finalizeWeaponBiocodes495(ctx);
 expect(pile.weapon!.biocode495).toEqual(lock(p.id));expect(validateWorld(w)).toEqual([]);
 expect([...notes.tallies.get('weapons')!.values()].find(v=>v.def.includes('biométrique'))?.status).toBe('exact');
});
