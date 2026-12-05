import {expect,it} from 'vitest';
import {startingNameEdit515,validStartingNameEdit515,applyStartingNameEdit515} from '../src/sim/starting-name-edit-515.ts';
import {drawStartingCandidate447} from '../src/sim/starting-candidate-birth-447.ts';
import {startingNameContext,freezeStartingNameBank} from '../src/sim/starting-name-bank.ts';
import {initialStartingNameState490,parseStartingPreferredName490} from '../src/sim/starting-solid-name-490.ts';
import {WorldGenerationRandom} from '../src/sim/world-generation-random.ts';
import {validStartingCandidateDescriptor} from '../src/sim/starting-candidates.ts';
import {startingOriginalRequestFromRoster256,validStartingOriginalRequest256} from '../src/sim/starting-original-request-256.ts';
import {handMadeStartingNames} from './helpers/hand-made-starting-names.ts';

it('keeps the explicit-nickname flag at birth from 515 without moving a random draw',()=>{
 const name={first:'Ari',nick:'Ari',last:'Brume',nickSet515:false};
 const bank=freezeStartingNameBank({...handMadeStartingNames(),solidNames490:{male:[name],female:[name],either:[name]}});
 const context=startingNameContext(bank,[],[],[],initialStartingNameState490(bank));
 let found=false;
 for(const seed of [0,1,2,3]){
  const before=new WorldGenerationRandom(seed),after=new WorldGenerationRandom(seed);
  const old=drawStartingCandidate447(before,17,'crashlanded',[],514,context,undefined,undefined,{native:true});
  const current=drawStartingCandidate447(after,17,'crashlanded',[],515,context,undefined,undefined,{native:true});
  expect(after.state).toEqual(before.state);
  if(current.nativeHuman!.name.first!=='Ari')continue;
  expect(old.nativeHuman!.name.nickSet).toBe(true);expect(current.nativeHuman!.name.nickSet).toBe(false);
  expect(current).toEqual({...old,nativeHuman:{...old.nativeHuman,name:{...old.nativeHuman!.name,nickSet:false}}});found=true;
 }
 expect(found).toBe(true);
 expect(parseStartingPreferredName490('Ari Brume',true)).toMatchObject({nickSet515:false});
 expect(parseStartingPreferredName490("Ari 'Ari' Brume",true)).not.toHaveProperty('nickSet515');
});

it('edits the three creation parts with Core limits and retains the native birth identity',()=>{
 const edit=startingNameEdit515(' Aline ','',' Rivage ');
 expect(edit).toEqual({first:'Aline',nick:'Aline',last:'Rivage',nickSet:true});
 expect(startingNameEdit515('','','Rivage')).toEqual({first:'',nick:'Rivage',last:'Rivage',nickSet:false});
 for(const args of [['a'.repeat(13),'A','B'],['A','a'.repeat(17),'B'],['A','A','a'.repeat(13)],['A','<bad>','B'],['','','']])expect(()=>startingNameEdit515(...args as [string,string,string])).toThrow();
 let reads=0;const accessor=Object.defineProperty({...edit},'nick',{enumerable:true,get(){reads++;return 'X';}});
 expect(validStartingNameEdit515(accessor)).toBe(false);expect(reads).toBe(0);
 expect(validStartingNameEdit515({...edit,future:true})).toBe(false);
 const random=new WorldGenerationRandom(1),pawn=drawStartingCandidate447(random,17,'crashlanded',['Ari'],515,undefined,undefined,undefined,{native:true});
 const native=pawn.nativeHuman!,rest={...pawn};
 applyStartingNameEdit515(pawn,edit);
 expect(pawn.nativeHuman).toEqual({...native,name:edit});expect(pawn.name).toBe('Aline Rivage');
 expect({...pawn,name:rest.name,nativeHuman:rest.nativeHuman}).toEqual(rest);
 const descriptors=Array.from({length:8},(_,index)=>({serial:index+1,generation:0,birthCounter447:index*1000,birthId496:index+17,...index===0?{nameParts515:edit}:{}}));
 expect(validStartingCandidateDescriptor(descriptors[0])).toBe(true);
 expect(validStartingCandidateDescriptor({...descriptors[0],nameOverride:'Collapsed'})).toBe(false);
 const request=startingOriginalRequestFromRoster256(1,descriptors);expect(validStartingOriginalRequest256(structuredClone(request))).toBe(true);
 const forged=structuredClone(request);forged.selected[0]={...forged.selected[0]!,nameParts515:startingNameEdit515('Aline','Autre','Rivage')};
 expect(validStartingOriginalRequest256(forged)).toBe(false);
});
