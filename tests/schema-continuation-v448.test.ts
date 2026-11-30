import {expect,test} from 'vitest';
import {isSchema256Or257,isSchema263OrLater,isSchema265OrLater,isSchema267OrLater,isSchema269OrLater,isSchema270OrLater,isSchema271OrLater} from '../src/sim/schema-compatibility-257.ts';
import {validCryptosleepCatalogueDomains271} from '../src/sim/catalogue-save-271.ts';
import {SCHEMA_VERSION} from '../src/sim/types.ts';

test('closed capability families continue through the supported schema without opening 270 to clinical or owner fields',()=>{
 const supported=[271,272,273,274,275,276,278,SCHEMA_VERSION];
 for(const guard of [isSchema256Or257,isSchema263OrLater,isSchema265OrLater,isSchema267OrLater,isSchema269OrLater,isSchema270OrLater,isSchema271OrLater]){
  for(const schema of supported)expect(guard(schema)).toBe(true);
  for(const rejected of [SCHEMA_VERSION+1,272.5,'272',NaN,Infinity,null,undefined])expect(guard(rejected)).toBe(false);
 }
 expect(isSchema271OrLater(270)).toBe(false);
 const actual={pawns:[{health:{tick:1,civilTick271:3}}],worldPawns:{heldPlayerCaskets271:[]}};
 const before=JSON.stringify(actual);
 expect(validCryptosleepCatalogueDomains271(actual,270)).toBe(false);
 for(const schema of supported)expect(validCryptosleepCatalogueDomains271(actual,schema)).toBe(true);
 expect(validCryptosleepCatalogueDomains271(actual,SCHEMA_VERSION+1)).toBe(false);
 expect(JSON.stringify(actual)).toBe(before);
});
