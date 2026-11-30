import {expect,test} from 'vitest';
import {ANIMAL_FILTH_RATES_383,addFilth,advanceFilth,recordAnimalFilthMovement383,roomCleanliness} from '../src/sim/filth.ts';
import {ensureFilth,filthRandom,FILTH_DEFINITIONS} from '../src/sim/filth-rules.ts';
import {validFilthFeet,validateFilth} from '../src/sim/filth-save.ts';
import {ANIMAL_SPECIES_IDS,type AnimalSpeciesId} from '../src/sim/animal-species.ts';
import {filthBeauty} from '../src/sim/room-beauty.ts';
import {cleanlinessCamp,enclosedRoom} from './scenarios/cleanliness.ts';
import {enableWildlife} from '../src/sim/wildlife.ts';
import {animalNavigation,moveAnimal} from '../src/sim/wildlife-navigation.ts';
import {attachGeneratedAnimalGrowth256} from '../src/sim/animal-growth-runtime-256.ts';
import {adultAgeTicks,animalNutritionMax} from '../src/sim/animal-life.ts';
import {advanceWorldCore297} from '../src/sim/engine.ts';
import {effectiveCore297} from '../src/sim/core-phase-297.ts';
import {deserializeWorld,serializeWorld,validateWorld} from '../src/sim/serialization.ts';
import {readAnimalFilthAlert383} from '../src/ui/core-animal-alerts';
import {actorNotificationTarget} from '../src/ui/notification-focus';
import {coreAlertPriority} from '../src/ui/alert-priority';
import type {WildAnimal} from '../src/sim/wildlife-state.ts';
import type {Cell,World} from '../src/sim/types.ts';

const seedFor=(predicate:(drop:number,pickup:number,generate:number,matting:number)=>boolean)=>{
 for(let rng=1;rng<1_000_000;rng++){
  const state={rng,items:[],cleaned:0};const values=[filthRandom(state),filthRandom(state),filthRandom(state),filthRandom(state)] as const;
  if(predicate(...values))return rng;
 }
 throw Error('No witness seed');
};
const depositSeed=seedFor((drop,pickup,generate,matting)=>drop>=.05&&pickup>=.1&&generate<.005&&matting>.05);
const index=(w:World,c:Cell)=>c.z*w.width+c.x;
function specimen(w:World,cell:Cell,species:AnimalSpeciesId='pig',attachGrowth=true):WildAnimal {
 const a:WildAnimal={id:w.nextId++,species,sex:'female',ageTicks:adultAgeTicks(species),x:cell.x,z:cell.z,food:1,rest:1,state:'idle',path:[],nextDecision:w.tick+60};
 if(attachGrowth)attachGeneratedAnimalGrowth256(a,effectiveCore297(w),w.schemaVersion);a.food=animalNutritionMax(a)*.8;return a;
}

test('Core literal animal filth profile and resolved all-species rate table',()=>{
 expect(FILTH_DEFINITIONS['animal-filth']).toMatchObject({cleanliness:-5,work:35,minDays:45,maxDays:50,rain:true});
 expect(filthBeauty({kind:'animal-filth'})).toBe(-15);
 expect(filthBeauty({kind:'animal-filth'},true)).toBe(-15);
 expect(Object.keys(ANIMAL_FILTH_RATES_383).sort()).toEqual([...ANIMAL_SPECIES_IDS].sort());
 expect(ANIMAL_FILTH_RATES_383).toMatchObject({hare:1,deer:16,gazelle:8,'wild-boar':16,pig:16,goat:8,thrumbo:8,elephant:24,rhinoceros:20,duck:4,megaspider:1});
 expect(validFilthFeet({carried:[{kind:'animal-filth',thickness:1}]},382)).toBe(false);
 expect(validFilthFeet({carried:[{kind:'animal-filth',thickness:1}]},383)).toBe(true);
});

test('pawn-origin deposits only on admitted terrain, including sheltered soil; straw refuses a new trace',()=>{
 const w=cleanlinessCamp(),a=specimen(w,{x:4,z:4}),rng=ensureFilth(w);
 const enter=()=>{rng.rng=depositSeed;return recordAnimalFilthMovement383(w,a);};
 expect(enter()).toBe(false);expect(rng.items).toHaveLength(0); // open natural soil
 w.tiles[index(w,a)]={terrain:'grass',floor:'wood-planks'};
 expect(enter()).toBe(true);const first=rng.items[0]!;expect(first).toMatchObject({kind:'animal-filth',thickness:1,...{x:a.x,z:a.z}});
 a.x=5;w.tiles[index(w,a)]={terrain:'grass',floor:'straw-matting'};
 expect(enter()).toBe(false);expect(rng.items).toHaveLength(1);
 // Thickening an existing trace has no matting multiplier draw.
 w.tiles[index(w,a)]={terrain:'grass',floor:'wood-planks'};expect(enter()).toBe(true);
 w.tiles[index(w,a)]={terrain:'grass',floor:'straw-matting'};expect(enter()).toBe(true);expect(rng.items.at(-1)?.thickness).toBe(2);
 const r=enclosedRoom(w,{x:10,z:10});Object.assign(a,r.inside);
 w.roofing={constructed:r.cells.filter(n=>n!==index(w,a)).sort((u,v)=>u-v),build:[],remove:[],cursor:0};
 expect(enter()).toBe(true);expect(rng.items.at(-1)).toMatchObject({kind:'animal-filth',x:a.x,z:a.z});
 expect(roomCleanliness(w,r.inside)).toBeCloseTo(-1-5/9);
 expect(validateFilth(w,383)).toEqual([]);expect(validateFilth(w,382)).toContain('Invalid filth record.');
});

test('same paid native animal cell arrival emits its filth once; substep save never replays it',()=>{
 const w=cleanlinessCamp();enableWildlife(w,0);
 for(const p of w.pawns){p.priorities.clean=0;p.recreation.level=100;for(const k of Object.keys(p.priorities) as (keyof typeof p.priorities)[])p.priorities[k]=0;}
 const a=specimen(w,{x:4,z:5});a.state='moving';a.path=[{x:5,z:5},{x:6,z:5}];a.flee={danger:{x:2,z:5},until:600};w.wildlife!.animals.push(a);
 const target=a.path[0]!;w.tiles[index(w,target)]={terrain:'grass',floor:'wood-planks'};
 const nav=animalNavigation(w);expect(moveAnimal(w,a,nav.step)).toBe(true);
 const arrival=Math.ceil(a.motion!.end*10);while(effectiveCore297(w)<arrival-1)advanceWorldCore297(w);
 ensureFilth(w).rng=depositSeed;advanceWorldCore297(w);
 expect(effectiveCore297(w)).toBe(arrival);
 expect(w.filth?.items.find(f=>f.kind==='animal-filth')).toMatchObject({...target,thickness:1,grownCore:arrival});
 expect(validateWorld(w)).toEqual([]);
 const raw=serializeWorld(w),loaded=deserializeWorld(raw);expect(serializeWorld(loaded)).toBe(raw);
 for(let n=0;n<4;n++){advanceWorldCore297(w);advanceWorldCore297(loaded);expect(serializeWorld(w)).toBe(serializeWorld(loaded));}
});

test('mature animal filth attaches, leaves an actual trace, washes and disappears with the real physical record',()=>{
 const w=cleanlinessCamp(),a=specimen(w,{x:7,z:7}),state=ensureFilth(w);
 w.tiles[index(w,a)]={terrain:'grass',floor:'wood-planks'};
 addFilth(w,a,'animal-filth',2);const f=state.items[0]!;
 w.tick=41;state.rng=seedFor((drop,pickup,generate)=>drop>=.05&&pickup<.1&&generate>=.08);
 expect(recordAnimalFilthMovement383(w,a)).toBe(true);
 expect(f.thickness).toBe(1);expect(a.filthFeet?.carried).toEqual([{kind:'animal-filth',thickness:1}]);
 state.rng=1;expect(recordAnimalFilthMovement383(w,a)).toBe(true);expect(f.thickness).toBe(2);
 expect(a.filthFeet).toEqual({carried:[],lastTerrain:'animal-filth'});
 w.tick=Math.max(w.tick,Math.ceil(f.nextCheckCore/10));advanceFilth(w,1);expect(f.thickness).toBe(1);
 // Strictly past the lifetime is removed by the next physical environment check.
 w.tick=Math.ceil((f.grownCore+f.expiresAfterCore+1)/10);advanceFilth(w,0);w.tick=Math.ceil(f.nextCheckCore/10);advanceFilth(w,0);expect(state.items).toHaveLength(0);
});

test('flying duck has neither foot pickup nor spontaneous ground deposit; insects retain slime',()=>{
 const w=cleanlinessCamp(),a=specimen(w,{x:6,z:6},'duck',false),state=ensureFilth(w);
 w.tiles[index(w,a)]={terrain:'grass',floor:'wood-planks'};state.rng=depositSeed;
 a.flight={revision:1,phase:'flying',flyingCore:2,cooldownCore:0,lerpCore:0,atCore:0};
 expect(recordAnimalFilthMovement383(w,a)).toBe(false);expect(state.rng).toBe(depositSeed);expect(state.items).toHaveLength(0);
 const b=specimen(w,a,'megaspider',false);expect(recordAnimalFilthMovement383(w,b)).toBe(true);expect(state.items[0]?.kind).toBe('slime');
});

test('Core animal filth alert names actual domestic animals on roofed home floors, never straw or pasture',()=>{
 const w=cleanlinessCamp(),r=enclosedRoom(w,{x:10,z:10});enableWildlife(w,0);
 const a=specimen(w,r.inside);a.domestic={since:0,care:'none',tameness:5,nextDecay:45000};w.wildlife!.animals.push(a);
 const i=index(w,a);w.tiles[i]={terrain:'grass',floor:'wood-planks'};w.roofing={constructed:[i],build:[],remove:[],cursor:0};
 expect(readAnimalFilthAlert383(w)).toBeUndefined();w.home=[i];
 const alert=readAnimalFilthAlert383(w)!;expect(alert.targets).toEqual([actorNotificationTarget(a.id)]);expect(coreAlertPriority(alert)).toBe('medium');
 w.tiles[i]!.floor='straw-matting';expect(readAnimalFilthAlert383(w)).toBeUndefined();
 w.tiles[i]!.floor='wood-planks';w.roofing.constructed=[];expect(readAnimalFilthAlert383(w)).toBeUndefined();
 w.roofing.constructed=[i];w.structures=w.structures.filter(s=>s.x!==r.door.x||s.z!==r.door.z);expect(readAnimalFilthAlert383(w)).toBeUndefined();
});
