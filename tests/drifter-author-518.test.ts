import {expect,test} from 'vitest';
import {drawBookAuthor513} from '../src/sim/book-author-513.ts';
import {generateDrifterAuthor518} from '../src/sim/drifter-author-518.ts';
import {drawDrifterGearQuality518,drawDrifterWeapon518,coreDrifterWeaponCatalogue518} from '../src/sim/drifter-gear-518.ts';
import {generateStartingTechHealth496} from '../src/sim/starting-initial-health-496.ts';
import {generateStartingAddictions447} from '../src/sim/starting-addictions-447.ts';
import {drawStartingInventory496} from '../src/sim/starting-inventory-496.ts';
import {createMedicalRecord} from '../src/sim/injury-state.ts';
import {nativeHumanBiologicalCore256} from '../src/sim/native-human-identity-256.ts';
import {startingPawn} from '../src/sim/starting-pawns.ts';
import {WorldGenerationRandom} from '../src/sim/world-generation-random.ts';
import {generateStartingBook513} from '../src/sim/starting-books-513.ts';
import {validBookState391} from '../src/sim/book-state-295.ts';

test('Drifter uses its real Poor-only prosthetics and 15 percent gate, leaving player health unchanged',()=>{
 const draw=()=>({value:()=>.1,integer:()=>0,float:(lo:number)=>lo});
 const player=createMedicalRecord(),author=createMedicalRecord();
 generateStartingTechHealth496(player,'crashlanded',draw());
 generateStartingTechHealth496(author,'crashlanded',draw(),'Drifter');
 expect(player.artificialParts).toBeUndefined();
 expect(author.artificialParts).toEqual([{part:'left-leg',kind:'peg-leg',installedAt:0}]);
 expect(author.missing.some(row=>row.part==='left-foot')).toBe(true);
});

test('the Drifter addiction lottery uses twelve percent and creates an actual clinical addiction',()=>{
 const player=startingPawn(8,'Camille',0,0,0,50),author=startingPawn(9,'Alma',0,0,0,50);
 delete player.health;delete author.health;
 const make=()=>{const rolls=[.1,.5,.9,.9,.99];return {value:()=>rolls.shift()??.99,integer:()=>0,float:(lo:number)=>lo};};
 generateStartingAddictions447(player,'crashlanded',make(),4);
 generateStartingAddictions447(author,'crashlanded',make(),4,undefined,'Drifter');
 expect(player.health).toBeUndefined();
 const health=Reflect.get(author,'health') as ReturnType<typeof createMedicalRecord>|undefined;
 expect(health?.alcohol?.addiction).toEqual({severity:.6,need:.8});
 expect(health?.alcohol?.high).toBe(0);
});

test('Drifter quality honors the Core boundaries and its Club has no quality component',()=>{
 expect([0,Math.fround(.1),Math.fround(.2),1].map(value=>drawDrifterGearQuality518({value:()=>value}))).toEqual(['awful','normal','poor','poor']);
 const catalogue=coreDrifterWeaponCatalogue518();
 expect(catalogue.filter(pair=>pair.quality).every(pair=>pair.item.endsWith('-knife'))).toBe(true);
 expect(catalogue.filter(pair=>!pair.quality).map(pair=>pair.item)).toContain('granite-blocks-club');
 const pawn=startingPawn(8,'Camille',0,0,0,50);delete pawn.background;delete pawn.health;delete pawn.traits;
 const calls:string[]=[];
 const random={float:(lo:number)=>lo,value:()=>{calls.push('value');return 0;},integer:()=>0,integerValue:()=>0};
 const weapon=drawDrifterWeapon518(pawn,random,()=>42)!;
 expect(weapon.item).toBe('wood-club');expect(weapon.quality).toBeUndefined();
 expect(weapon).toMatchObject({id:42,slot:'equipment',maximum:65,hitPoints:13});
 expect(calls).toHaveLength(2); // List-weight threshold and biocoding gate.
});

test('a factionless author can be born with a luciferium addiction, its high and actual provisions',()=>{
 const pawn=startingPawn(9,'Alma',0,0,0,50),rolls=[.1,.5,.5,.99],ranges:number[][]=[];
 const random={value:()=>rolls.shift()??.99,float:(lo:number)=>lo,integer:(min:number,max:number)=>{ranges.push([min,max]);return min===0&&max===7?3:min;}};
 generateStartingAddictions447(pawn,'crashlanded',random,null,undefined,'Drifter');
 expect(pawn.health?.drugs395).toEqual({addictions:{luciferium:{severity:.6,need:.8}},highs:{luciferium:1},luciferiumHealLeft397:900000});
 expect(drawStartingInventory496(pawn,'crashlanded',random,['luciferium'],null)).toEqual([{item:'luciferium',quantity:2}]);
 expect(ranges).toEqual([[0,7],[15,30],[0,1],[2,6]]);
});

test('native Drifter author owns true age/health and real transient allocations without mutating discovery',()=>{
 const existing=startingPawn(7,'Camille',0,0,0,50),discovery={people:[{pawn:existing,factionId:1,player:true,tech:4}],links:[]} as const;
 const before=JSON.stringify(discovery);let next=100;
 const context={factions:[{id:2,def:'Pirate',tech:4}],freeWorldPawnCount:0,allocate:()=>next++,discovery,twelfthTemperatures:[-24,-20] as const};
 const author=generateDrifterAuthor518(23,new WorldGenerationRandom(9321),undefined,context);
 expect(author.pawn.id).toBe(100);expect(author.factionId).toBe(2);
 expect(nativeHumanBiologicalCore256(author.pawn)).toBeGreaterThan(14*3600000);
 expect(author.pawn.health?.humanHealthScale).toBeDefined();
 expect(author.things.every((thing,index)=>thing.id===101+index)).toBe(true);
 expect(next).toBe(101+author.things.length);
 expect(author.things.filter(thing=>thing.slot==='apparel').every(thing=>thing.hitPoints!>=1&&thing.hitPoints!<=Math.round(thing.maximum!*.6))).toBe(true);
 expect(author.notableApparel).toBeDefined();
 expect(JSON.stringify(discovery)).toBe(before);
});

test('historical books retain old author draws and the new book freezes its generated result',()=>{
 const older=new WorldGenerationRandom(127),same=new WorldGenerationRandom(127);
 expect(drawBookAuthor513(23,older,undefined,517)).toEqual(drawBookAuthor513(23,same));
 expect(older.state).toEqual(same.state);
 let next=100;
 const world={schemaVersion:518},context={factions:[{id:2,def:'Pirate',tech:4}],freeWorldPawnCount:0,allocate:()=>next++,discovery:{people:[],links:[]}};
 const book=generateStartingBook513('textbook',23,'normal',world,undefined,context),end=next;
 expect(validBookState391(book,'textbook',518)).toBe(true);
 const reloaded=JSON.parse(JSON.stringify(book));expect(reloaded).toEqual(book);expect(next).toBe(end);
});
