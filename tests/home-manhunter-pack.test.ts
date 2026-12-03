import {expect,test} from 'vitest';
import {recoverAnimalManhunter} from '../src/sim/animal-manhunter.ts';
import {captureHomePack452,homePackCount452,selectHomePackKind452} from '../src/sim/home-manhunter-pack.ts';
import {stagedCampArrivalRandom256} from '../src/sim/camp-center-entry-256.ts';
import {effectiveCore297} from '../src/sim/core-phase-297.ts';
import {createWorld,stepWorld} from '../src/sim/engine.ts';
import {isLetter352} from '../src/sim/letters-352.ts';
import {deserializeWorld,serializeWorld,validateWorld} from '../src/sim/serialization.ts';
import {enableWildlife} from '../src/sim/wildlife.ts';
import {exitSuppressed,timedWildAnimalExit} from '../src/sim/wildlife-exit.ts';
import {asNumberOnly,asOldSchema,withHistoricalVersion} from './scenarios/old-schema.ts';

const random=()=>stagedCampArrivalRandom256(9137).value;
function arena(){
 const w=createWorld(43829,32,32);enableWildlife(w,0);
 w.tiles=w.tiles.map(()=>({terrain:'grass'}));
 return w;
}

test('an admitted pack enters as new permanent manhunters with Scaria, real identities and saved deadlines',()=>{
 const w=arena(),start=w.nextId,points=100,before=serializeWorld(w);
 const pack=captureHomePack452(w,points,random());
 expect(pack).toBeDefined();expect(serializeWorld(w)).toBe(before);
 expect(pack!.fire()).toBe(true);
 const animals=w.wildlife!.animals,kind=selectHomePackKind452(w,points,()=>.5)!;
 expect(animals.length).toBeGreaterThanOrEqual(2);
 expect(animals.every(a=>a.species===animals[0]!.species)).toBe(true);
 expect(kind.power).toBeGreaterThan(0);
 expect(homePackCount452(40,100)).toBe(2); // midpoint rounds to even
 expect(homePackCount452(40,140)).toBe(4);
 expect(homePackCount452(40,99999)).toBe(100);
 expect(new Set(animals.map(a=>a.z*w.width+a.x)).size).toBe(animals.length);
 const core=effectiveCore297(w);
 for(const [i,a] of animals.entries()){
  expect(a.id).toBe(start+i);
  expect(a.manhunter).toMatchObject({permanent261:true,startedAtCore:core});
  expect(a.health?.scaria261?.manhunterCore).toBe(-999999);
  expect(a.exitAtCore382).toBeGreaterThanOrEqual(core+60000);
  expect(a.exitAtCore382).toBeLessThan(core+120000);
  expect(Math.min(a.x,a.z,w.width-1-a.x,w.height-1-a.z)).toBeLessThanOrEqual(10);
 }
 expect(w.nextId).toBe(start+animals.length);
 expect(w.letters352?.archive.filter(isLetter352).at(-1)).toMatchObject({cls:'threat-big',targets:[{kind:'actor',id:start}]});
 expect(validateWorld(w)).toEqual([]);
 const saved=serializeWorld(w),reload=deserializeWorld(saved);
 expect(serializeWorld(reload)).toBe(saved);
 for(let i=0;i<5;i++){stepWorld(w);stepWorld(reload);}
 expect(serializeWorld(reload)).toBe(serializeWorld(w));
 // Project later catalogue defaults away before forging the old reader's
 // version. Keep the 452 pack deadlines themselves to exercise its fence.
 expect(()=>deserializeWorld(withHistoricalVersion(JSON.parse(asOldSchema(saved,452)),451))).toThrow(/Invalid.*wild/i);
 const legacy=asOldSchema(saved,451);
 expect(serializeWorld(deserializeWorld(legacy))).toBe(asNumberOnly(legacy,451));
});

test('a roofed frontier refuses entry without identities or a letter',()=>{
 const w=arena();enableWildlife(w,0);
 const edge=Array.from(w.tiles.keys()).filter(i=>i%w.width===0||i%w.width===w.width-1||i<w.width||i>=w.width*(w.height-1));
 w.roofing={constructed:edge,build:[],remove:[],cursor:0};
 const before=JSON.stringify(w);
 expect(captureHomePack452(w,100,random())).toBeUndefined();
 expect(JSON.stringify(w)).toBe(before);
});

test('clinical rage still has priority over the strict Core departure deadline',()=>{
 const w=arena();expect(captureHomePack452(w,100,random())?.fire()).toBe(true);
 const a=w.wildlife!.animals[0]!;a.exitAtCore382=100;
 expect(timedWildAnimalExit(a,10)).toBe(false);
 expect(timedWildAnimalExit(a,11)).toBe(true);
 expect(exitSuppressed(a,11)).toBe(true);
 recoverAnimalManhunter(w,a);
 expect(exitSuppressed(a,11)).toBe(false);
});
