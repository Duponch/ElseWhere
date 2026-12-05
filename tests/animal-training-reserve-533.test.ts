import {expect,test} from 'vitest';
import {readFileSync} from 'node:fs';
import {animalHaulingCamp459} from './scenarios/animal-hauling-v459.ts';
import {asOldSchema,numberOnlyWorld} from './scenarios/old-schema.ts';
import {applyCommand,stepWorld} from '../src/sim/engine.ts';
import {animalClaimed} from '../src/sim/animal-rest-state.ts';
import {animalNutritionMax} from '../src/sim/animal-life.ts';
import {addMaterial,reservedSource} from '../src/sim/materials.ts';
import {deserializeWorld,serializeWorld} from '../src/sim/serialization.ts';
import {pileById} from '../src/sim/pile-identity-directory.ts';
import {roundToInt} from '../src/sim/verse-rand.ts';
import {proposeTrainingFood533} from '../src/sim/animal-training-reserve-533.ts';
import {blockedCells,reachableCells} from '../src/sim/pathfinding.ts';
import type {World} from '../src/sim/types.ts';
import {importActiveJobs} from '../src/import/rimworld/import-active-jobs.ts';
import type {ImportContext} from '../src/import/rimworld/convert.ts';
import {readRwsSave,readThing} from '../src/import/rimworld/rws-save.ts';
import {parseXml} from '../src/import/rimworld/xml.ts';
import {ImportNotes} from '../src/import/rimworld/notes.ts';
import {RwsLocalCoordinates} from '../src/import/rimworld/local-coordinates.ts';

const V532=532;
function begin(world:World,id:number):void {
  expect(applyCommand(world,{type:'animal-training',animalId:id,skill:'haul',wanted:true})).toMatchObject({ok:true});
}
function playTo(w:World,condition:()=>boolean,budget:number):void {
  for(let i=0;i<budget&&!condition();i++)stepWorld(w);
  expect(condition(),JSON.stringify({tick:w.tick,pawn:w.pawns[0]?.state,task:w.pawns[0]?.animalHandling})).toBe(true);
}

test('the training reserve has a separate source claim, becomes inventory on contact and survives the first lesson',()=>{
  const {world:w,handler:p,animal:a,kibbleId}=animalHaulingCamp459();
  p.x=17;
  a.food=animalNutritionMax(a)*.5;
  const f=Math.fround,required=Math.min(f(.3),f(f(.15)*f(animalNutritionMax(a))));
  const stack=roundToInt(f(f(required*8)/f(.05)));
  const ground=pileById(w,kibbleId)!;
  begin(w,a.id);
  const neutral=JSON.parse(asOldSchema(serializeWorld(w),V532));
  expect(deserializeWorld(JSON.stringify(neutral))).toEqual(numberOnlyWorld(neutral));
  expect(proposeTrainingFood533(w,p,a,reachableCells(w,p,blockedCells(w),new Set()))?.task).toMatchObject({kind:'gather-training-food',quantity:stack});
  playTo(w,()=>p.animalHandling?.kind==='gather-training-food',100);
  expect(p.animalHandling).toMatchObject({phase:'pickup',sourcePileId:kibbleId,quantity:stack,carryPileId:null});
  expect(ground.quantity).toBe(60);
  expect(reservedSource(w,kibbleId)).toBe(stack);
  expect(animalClaimed(w,a.id)).toBe(false);
  const collecting=serializeWorld(w);
  expect(serializeWorld(deserializeWorld(collecting))).toBe(collecting);
  expect(()=>deserializeWorld(asOldSchema(collecting,V532))).toThrow(/Invalid version532 save.*animal handling task/);
  const forged=deserializeWorld(collecting);
  forged.pawns[0]!.animalHandling!.quantity=ground.quantity+1;
  expect(()=>serializeWorld(forged)).toThrow(/animal handling task/i);

  playTo(w,()=>w.piles.some(q=>q.item==='kibble'&&q.owner.type==='inventory'&&q.owner.pawnId===p.id),180);
  expect(ground.quantity).toBe(60-stack);
  expect(reservedSource(w,kibbleId)).toBe(0);
  expect(p.animalHandling).toBeUndefined();
  const afterwards=serializeWorld(w);
  const resumed=deserializeWorld(afterwards);
  expect(serializeWorld(resumed)).toBe(afterwards);
  for(let i=0;i<320;i++){
    stepWorld(w);stepWorld(resumed);
    if(a.training?.lastAttemptCore!==undefined&&!p.animalHandling)break;
  }
  expect(a.training?.lastAttemptCore).toBeDefined();
  expect(ground.quantity).toBe(60-stack);
  const unitsPerFeed=roundToInt(f(required/f(.05)));
  const reserve=w.piles.filter(q=>q.item==='kibble'&&q.owner.type==='inventory'&&q.owner.pawnId===p.id);
  expect(reserve.reduce((n,q)=>n+q.quantity,0)).toBe(stack-2*unitsPerFeed);
  expect(serializeWorld(resumed)).toBe(serializeWorld(w));
});

test('a distribution crosses two real inventory stacks and resumes with its hand and remainder',()=>{
  const {world:w,handler:p,animal:a,kibbleId}=animalHaulingCamp459();
  const first=w.nextId;
  addMaterial(w,'food',1,{type:'inventory',pawnId:p.id},'kibble');
  addMaterial(w,'food',22,{type:'inventory',pawnId:p.id},'hare-meat');
  a.food=animalNutritionMax(a)*.5;
  begin(w,a.id);
  playTo(w,()=>p.animalHandling?.step===2&&p.animalHandling.carryPileId===first,150);
  const feeding=p.animalHandling!;
  expect(feeding.feedNutritionLeft533).toBe(Math.fround(Math.min(Math.fround(.3),Math.fround(Math.fround(.15)*Math.fround(animalNutritionMax(a))))-Math.fround(.05)));
  expect(pileById(w,first)).toMatchObject({quantity:1,owner:{type:'pawn',pawnId:p.id}});
  expect(pileById(w,kibbleId)!.quantity).toBe(60);
  const snapshot=serializeWorld(w),resumed=deserializeWorld(snapshot);
  expect(serializeWorld(resumed)).toBe(snapshot);
  for(let i=0;i<130;i++){
    stepWorld(w);stepWorld(resumed);
    if(a.training?.lastAttemptCore!==undefined)break;
  }
  expect(a.training?.lastAttemptCore).toBeDefined();
  expect(pileById(w,first)).toBeUndefined();
  expect(w.piles.filter(q=>q.item==='hare-meat').reduce((n,q)=>n+q.quantity,0)).toBeLessThan(22);
  expect(pileById(w,kibbleId)!.quantity).toBe(60);
  expect(serializeWorld(resumed)).toBe(serializeWorld(w));
});

test('a Core pickup from WorkGiver_Train keeps the original source allocation through import',()=>{
  const {world:w,handler:p,kibbleId}=animalHaulingCamp459();
  const save=readRwsSave(readFileSync('tests/fixtures/rws/petite-colonie.rws','utf8'));
  const pawn=readThing(parseXml('<thing Class="Pawn"><def>Human</def><id>Human1</id><jobs><curJob><def>TakeInventory</def><workGiverDef>Train</workGiverDef><targetA>Thing_Kibble1</targetA><count>16</count></curJob><curDriver Class="JobDriver_TakeInventory"><curToilIndex>0</curToilIndex></curDriver></jobs></thing>'));
  const map={...save.maps[0]!,node:parseXml('<li/>'),width:w.width,height:w.height,things:[pawn]};
  const ctx={save,map,w,notes:new ImportNotes(),geographic:false,thingIds:new Map([[pawn.id,p.id],['Kibble1',kibbleId]]),coordinates:new RwsLocalCoordinates(w.width,w.height),blocked:new Set(),pendingChunks:[],index:c=>c.z*w.width+c.x,inside:c=>c.x>=0&&c.z>=0&&c.x<w.width&&c.z<w.height} as ImportContext;
  importActiveJobs(ctx);
  expect(p.animalHandling).toMatchObject({kind:'gather-training-food',sourcePileId:kibbleId,quantity:16});
  expect(reservedSource(w,kibbleId)).toBe(16);
  expect(pileById(w,kibbleId)!.quantity).toBe(60);
  const checkpoint=serializeWorld(w);
  expect(serializeWorld(deserializeWorld(checkpoint))).toBe(checkpoint);
  playTo(w,()=>!p.animalHandling,100);
  expect(pileById(w,kibbleId)!.quantity).toBe(44);
  expect(w.piles.find(q=>q.owner.type==='inventory'&&q.owner.pawnId===p.id)).toMatchObject({quantity:16,item:'kibble'});
});
