import {expect,test} from 'vitest';
import {applyCommand,stepWorld,serializeWorld,deserializeWorld,validateWorld} from '../src/sim/index.ts';
import {billWanted,countedProducts} from '../src/sim/cooking-bills.ts';
import {addGroundMaterial} from '../src/sim/materials.ts';
import {explorationEnabled256} from '../src/sim/exploration-state-256.ts';
import {deconstructionCamp} from './scenarios/deconstruction.ts';
import {asOldSchema,asNumberOnly} from './scenarios/old-schema.ts';
import {SCHEMA_VERSION,type Command,type MaterialPile,type Structure,type World} from '../src/sim/types.ts';
import type {CookingBill} from '../src/sim/cooking-types.ts';

const accept=(w:World,c:Command)=>{const r=applyCommand(w,c);expect(r,JSON.stringify(c)+JSON.stringify(r)).toMatchObject({ok:true});};
const bows=(w:World)=>w.piles.filter(p=>p.item==='short-bow').length;

// Declared camp (deconstructionCamp): one crafter, a crafting spot, wood on
// the ground and no stockpile that takes weapons, as on the Yes siege map.
function craftCamp(version:number=SCHEMA_VERSION){
 const w=deconstructionCamp(1,32),pawn=w.pawns[0]!;(w as {schemaVersion:number}).schemaVersion=version;
 for(const work of Object.keys(pawn.priorities) as (keyof typeof pawn.priorities)[])pawn.priorities[work]=0;
 pawn.priorities.craft=1;pawn.schedule.fill('work');pawn.skills.crafting={level:6,xp:0,dailyXp:0,passion:1};
 const spot:Structure={id:w.nextId++,kind:'crafting-spot',x:10,z:10,orientation:0,footprint:'standard',bills:[]} as unknown as Structure;
 w.structures.push(spot);addGroundMaterial(w,'wood',75,{x:12,z:12});addGroundMaterial(w,'wood',75,{x:13,z:12});
 accept(w,{type:'bill-add',structureId:spot.id,recipe:'make-short-bow'});
 const bill=spot.bills!.at(-1)!;accept(w,{type:'bill-update',structureId:spot.id,billId:bill.id,settings:{...bill,mode:'until',target:1}});
 return {w,pawn,spot,bill:spot.bills!.at(-1)!};
}
const bow=(w:World,x:number,z:number):MaterialPile=>{w.piles.push({id:w.nextId++,item:'short-bow',kind:'weapon',quantity:1,owner:{type:'ground',x,z},weapon:{quality:'normal',hitPoints:100}} as MaterialPile);return w.piles.at(-1)!;};

test('"until 1 short bow" stops once one bow lies anywhere on the map, outside any stockpile (RecipeWorkerCounter.CountProducts)',()=>{
 const {w}=craftCamp();
 for(let i=0;i<6000&&bows(w)<1;i++){stepWorld(w);if(i%97===0)expect(validateWorld(w)).toEqual([]);}
 expect(bows(w)).toBe(1);
 // No second bow is begun: the first counts where it was set down.
 for(let i=0;i<1500;i++)stepWorld(w);
 expect(bows(w)).toBe(1);expect(w.piles.some(p=>p.item==='unfinished-bow')).toBe(false);
 expect(validateWorld(w)).toEqual([]);expect(serializeWorld(deserializeWorld(serializeWorld(w)))).toBe(serializeWorld(w));
});

test('only visible things count: a fogged bow does not, a carried one does, an equipped one does not (Core includeEquipped off)',()=>{
 const {w,pawn,bill}=craftCamp();
 const lying=bow(w,20,20);expect(countedProducts(w,bill)).toBe(1);expect(billWanted(w,bill)).toBe(false);
 // Fog: the same bow hidden is not counted (CountValidThing, Fogged).
 // (only on a geographic map, where exploration exists)
 const tile=w.tiles[20*w.width+20]! as {fogged?:true};
 if(explorationEnabled256(w)){tile.fogged=true;expect(countedProducts(w,bill)).toBe(0);delete tile.fogged;}
 lying.owner={type:'pawn',pawnId:pawn.id} as MaterialPile['owner'];expect(countedProducts(w,bill)).toBe(1);
 lying.owner={type:'equipment',pawnId:pawn.id} as MaterialPile['owner'];expect(countedProducts(w,bill)).toBe(0);expect(billWanted(w,bill)).toBe(true);
});

test('a resource keeps counting the storage only, and schema 568 keeps its stockpile count',()=>{
 {const {w,bill}=craftCamp();const meal:CookingBill={...bill,recipe:'simple-meal'};
  w.piles.push({id:w.nextId++,item:'simple-meal',kind:'food',quantity:3,owner:{type:'ground',x:20,z:20}} as MaterialPile);
  expect(countedProducts(w,meal)).toBe(0);}
 {const {w,bill}=craftCamp(568);bow(w,20,20);expect(countedProducts(w,bill)).toBe(0);expect(billWanted(w,bill)).toBe(true);}
});

test('a 568 save migrates to 569 by its number only (the rule is prospective, nothing is rewritten)',()=>{
 const {w}=craftCamp();for(let i=0;i<50;i++)stepWorld(w);
 const raw=serializeWorld(w);
 expect(serializeWorld(deserializeWorld(asOldSchema(raw,568)))).toBe(asNumberOnly(raw,568));
 expect(JSON.parse(serializeWorld(deserializeWorld(asOldSchema(raw,568)))).schemaVersion).toBe(SCHEMA_VERSION);
});
