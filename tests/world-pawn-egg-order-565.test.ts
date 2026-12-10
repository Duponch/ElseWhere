import {describe,it,expect} from 'vitest';
import {worldPawnEggIntervalBoundary256} from '../src/sim/world-pawn-egg-comp-256';
import {advanceWorldPawnRow256,worldPawnActiveBoundary256} from '../src/sim/world-pawn-life-256';
import {attachGeneratedAnimalGrowth256} from '../src/sim/animal-growth-runtime-256';
import {createAnimalMedicalRecord256} from '../src/sim/animal-clinical-age-v256';
import type {WildAnimal} from '../src/sim/wildlife-state';
import type {WorldPawnOwner256} from '../src/sim/world-pawn-state-256';
// Schema 565: Pawn.Tick runs CompTick (CompEggLayer, hash interval 2500)
// before HealthTick and the age interval. A world pawn hen whose health or age
// still evolves ticks off map instead of refusing the map that releases it.
const hits=(id:number,from:number)=>{const offset=(id^((169495093+2654435769+(id<<6)+(id>>2))|0))|0;for(let k=from+1;k<=from+10;k++)if(((((k|0)+offset)|0)%2500)===0)return true;return false;};
function fixture(ageTicks=1000000){
 let from=1000;while(!hits(17,from))from+=10;
 const a:WildAnimal={id:17,species:'turkey',sex:'female',ageTicks,ageCoreRemainder:5,x:1,z:1,food:.1,rest:.8,state:'idle',path:[],nextDecision:from/10+1};
 attachGeneratedAnimalGrowth256(a,from,256);a.eggLayer={progress:0,fertilizations:1,fatherId:18};
 const row:WorldPawnOwner256={kind:'animal',actor:a,factionId:null,originMapId:0,context:{seed:7,width:32,height:32},clockCore:from,enteredAtAbsCore:1000000+from,mode:'active',free:true,items:[],packed:[]};
 return {a,row,from};
}
const injure=(a:WildAnimal,from:number)=>{const h=a.health=createAnimalMedicalRecord256({schemaVersion:256,tick:from/10},a);h.injuries.push({id:1,part:'torso',kind:'cut',severity:1000,bornAt:from/10});h.nextInjuryId=2;return h;};
describe('world pawn egg comp order at schema 565',()=>{
 it('an injured adult hen keeps laying progress off map, egg before health',()=>{
  const {a,row,from}=fixture();injure(a,from);
  expect(worldPawnActiveBoundary256(row,564)).toContain('death frontier');
  expect(worldPawnActiveBoundary256(row,565)).toBeNull();
  expect(advanceWorldPawnRow256(row,from+10,()=>.5,[],565)).toEqual({ok:true});
  expect(a.eggLayer!.progress).toBeGreaterThan(0);expect(row.clockCore).toBe(from+10);
 });
 it('an egg hit on a birthday interval is applied, then the birthday',()=>{
  const {a,row,from}=fixture(359999);
  expect(worldPawnEggIntervalBoundary256(a,from,from+10,564)).toContain('birthday');
  expect(worldPawnEggIntervalBoundary256(a,from,from+10,565)).toBeNull();
  expect(advanceWorldPawnRow256(row,from+10,()=>.5,[],565)).toEqual({ok:true});
  expect(a.eggLayer!.progress).toBeGreaterThan(0);expect(a.ageTicks*10+(a.ageCoreRemainder??0)).toBe(3600005);
 });
 it('a young hen and a sterilized one stay inactive (CompEggLayer.Active)',()=>{
  const young=fixture();young.a.growthTracker!.value=0;young.a.growthTracker!.nextCheckCore=young.from+1;
  expect(worldPawnActiveBoundary256(young.row,564)).toContain('Immature');
  expect(worldPawnActiveBoundary256(young.row,565)).toBeNull();
  expect(advanceWorldPawnRow256(young.row,young.from+10,()=>.5,[],565)).toEqual({ok:true});expect(young.a.eggLayer!.progress).toBe(0);
  const sterile=fixture();injure(sterile.a,sterile.from).sterilized556=true;
  expect(advanceWorldPawnRow256(sterile.row,sterile.from+10,()=>.5,[],565)).toEqual({ok:true});expect(sterile.a.eggLayer!.progress).toBe(0);
 });
});
