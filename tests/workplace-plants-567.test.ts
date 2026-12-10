import {expect,test} from 'vitest';
import {applyCommand,createWorld,stepWorld} from '../src/sim/index';
import {refreshStock} from '../src/sim/materials';
import {adultAgeTicks} from '../src/sim/animal-life';
import {createMedicalRecord} from '../src/sim/injury-state';
import {BLOOD_UNIT} from '../src/sim/injury-rules';
import {queryCookingBillStatus} from '../src/sim/cooking-diagnostics';
import {cookingSpot} from '../src/sim/cooking-bills';
import {resourceDeniesStanding567} from '../src/sim/workplace-plants-567';
import type {MaterialPile,Resource,World} from '../src/sim/types';

// Found on Yes's second expedition at the escape ship: the butcher spot's
// workplace cell held brambles, so no hunted corpse was ever butchered and the
// colonists starved beside thirty carcasses. In Core (GenGrid.Standable) only
// a PassThroughOnly or Impassable thing denies a cell: grass, brambles, bushes
// and crops are PlantBase (Standable); trees and stumps are TreeBase.
function camp(version?:number){
 const w=createWorld(79123,16,16);if(version!==undefined)(w as {schemaVersion:number}).schemaVersion=version;
 w.tiles=w.tiles.map(()=>({terrain:'grass'}));w.resources=[];w.jobs=[];w.piles=[];w.structures=[];w.stockpiles=[];delete w.wildlife;
 w.pawns=w.pawns.slice(0,1);const p=w.pawns[0]!;
 Object.assign(p,{x:3,z:4,hunger:100,rest:100});p.schedule.fill('work');for(const key of Object.keys(p.priorities))p.priorities[key as keyof typeof p.priorities]=0;p.priorities.cook=1;
 const id=w.nextId++,health={...createMedicalRecord(w.tick),body:'hare' as const,bloodLoss:BLOOD_UNIT,death:{tick:w.tick,cause:'blood-loss' as const}};
 const corpse:MaterialPile={id,item:'hare-corpse',kind:'corpse',quantity:1,owner:{type:'ground',x:5,z:4},corpse:{animalId:id,species:'hare',sex:'female',ageTicks:adultAgeTicks('hare'),health},rot:{progress:0,atTick:w.tick}};w.piles.push(corpse);
 expect(applyCommand(w,{type:'designate',kind:'butcher-spot',x:8,z:8}).ok).toBe(true);
 const spot=w.structures.find(s=>s.kind==='butcher-spot')!;expect(applyCommand(w,{type:'bill-add',structureId:spot.id}).ok).toBe(true);refreshStock(w);
 return {w,p,spot,bill:spot.bills![0]!};
}
const plant=(w:World,cell:{x:number;z:number},kind:Resource['kind'],species?:string):void=>{w.resources.push({id:w.nextId++,kind,x:cell.x,z:cell.z,amount:kind==='tree'?20:0,growth:.5,growthTick:w.tick,...species?{species}:{}} as Resource);};

test('brambles on the workplace cell no longer block butchering; a tree still does',()=>{
 const f=camp(),cell=cookingSpot(f.spot);plant(f.w,cell,'wild-plant','brambles');
 expect(queryCookingBillStatus(f.w,f.spot,f.bill).code).not.toBe('blocked-workplace');
 for(let i=0;i<2500&&!f.w.piles.some(p=>p.item==='hare-meat');i++){stepWorld(f.w);}
 // The small prepared world has no wild flora owner: the brambles are a fixture.
 expect(f.w.piles.some(p=>p.item==='hare-meat')).toBe(true);
 const tree=camp(),treeCell=cookingSpot(tree.spot);plant(tree.w,treeCell,'tree');
 expect(queryCookingBillStatus(tree.w,tree.spot,tree.bill).code).toBe('blocked-workplace');
},120_000);

test('earlier worlds keep refusing any plant there',()=>{
 const f=camp(566),cell=cookingSpot(f.spot);plant(f.w,cell,'wild-plant','brambles');
 expect(queryCookingBillStatus(f.w,f.spot,f.bill).code).toBe('blocked-workplace');
});

test('Core passability: trees and stumps deny standing, grass, brambles and crops do not',()=>{
 const r=(kind:Resource['kind'],species?:string)=>({id:1,x:0,z:0,kind,...species?{species}:{}} as Resource);
 expect(resourceDeniesStanding567(r('tree'))).toBe(true);
 expect(resourceDeniesStanding567(r('wild-plant','chopped-stump'))).toBe(true);
 expect(resourceDeniesStanding567(r('wild-plant','brambles'))).toBe(false);
 expect(resourceDeniesStanding567(r('wild-plant','grass'))).toBe(false);
 expect(resourceDeniesStanding567(r('rice'))).toBe(false);
});
