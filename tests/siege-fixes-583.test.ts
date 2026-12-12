import {expect,test} from 'vitest';
import {applyCommand,stepWorld} from '../src/sim/engine.ts';
import {addMaterial} from '../src/sim/materials.ts';
import {equipmentCamp} from './scenarios/equipment.ts';
import {validCapturedTravelDelay} from '../src/sim/captured-travel-delay.ts';
import {SCHEMA_VERSION,type World} from '../src/sim/types.ts';

// Declared preparation: one colonist holding a revolver, a stockpile with a
// shield belt; the automatic apparel choice is the real engine pass.
function beltCamp(version:number,weapon:'revolver'|'none'){
 const w=equipmentCamp(1);(w as {schemaVersion:number}).schemaVersion=version;
 const pawn=w.pawns[0]!;
 w.piles=w.piles.filter(p=>p.item!=='revolver');
 if(weapon==='revolver')addMaterial(w,'weapon',1,{type:'equipment',pawnId:pawn.id},'revolver');
 expect(applyCommand(w,{type:'stockpile',x:10,z:5,enabled:true}).ok).toBe(true);
 (w.stockpiles.find(z=>z.x===10&&z.z===5)!.filters as Record<string,boolean>).apparel=true;
 addMaterial(w,'apparel',1,{type:'ground',x:10,z:5},'shield-belt');
 pawn.apparelAutomation=true;pawn.nextApparelCheckAt=w.tick;
 return {w,pawn};
}
const wearsBelt=(w:World,id:number)=>w.piles.some(p=>p.item==='shield-belt'&&p.owner.type==='apparel'&&p.owner.pawnId===id);
function run(w:World,id:number):boolean{for(let i=0;i<400&&!wearsBelt(w,id);i++){for(const p of w.pawns){p.hunger=100;p.rest=100;p.recreation.level=100;}stepWorld(w);}return wearsBelt(w,id);}

test('a gunner never puts on a shield belt by itself (JobGiver_OptimizeApparel.ApparelScoreGain)',()=>{
 const armed=beltCamp(SCHEMA_VERSION,'revolver');expect(run(armed.w,armed.pawn.id)).toBe(false);
 const unarmed=beltCamp(SCHEMA_VERSION,'none');expect(run(unarmed.w,unarmed.pawn.id)).toBe(true);
 const old=beltCamp(582,'revolver');expect(run(old.w,old.pawn.id)).toBe(true);
},120_000);

test('captured travel delays include the egg box, the vitals monitor and the transport pod',()=>{
 for(const [value,since] of [[1,374],[.5,276],[50,409]] as const){
  expect(validCapturedTravelDelay(value,since)).toBe(true);expect(validCapturedTravelDelay(value,since-1)).toBe(false);
 }
 // The egg box (10 Core) with a known spike trap and a door-to-door step.
 expect(validCapturedTravelDelay(5,SCHEMA_VERSION)).toBe(true);expect(validCapturedTravelDelay(5.5,SCHEMA_VERSION)).toBe(true);
});
