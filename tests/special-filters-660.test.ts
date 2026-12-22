import {expect,test} from 'vitest';
import {biofuelCamp} from './helpers/biofuel-v283.ts';
import {medicalCamp} from './scenarios/health.ts';
import {asNumberOnly,asOldSchema} from './scenarios/old-schema.ts';
import {applyCommand} from '../src/sim/engine.ts';
import {addMaterial,refreshStock} from '../src/sim/materials.ts';
import {newCookingBill,validBillSettings,cookingSpot,ingredientPlaceFree} from '../src/sim/cooking-bills.ts';
import {productionTaskTotal} from '../src/sim/production-recipes.ts';
import {finishSmelting} from '../src/sim/smelting.ts';
import {smeltingIngredientAllowed,validSmeltingProduct} from '../src/sim/smelting-rules.ts';
import {smeltCosts433} from '../src/sim/smelt-or-destroy-content-433.ts';
import {isWiderSmelterInput660,SMELTING_APPAREL_INPUTS267,SMELTING_WEAPONS} from '../src/sim/smelting-content.ts';
import {disposalIngredientAllowed} from '../src/sim/burn-apparel-rules.ts';
import {releaseWork} from '../src/sim/work-release.ts';
import {newPowerState} from '../src/sim/power-rules.ts';
import {newWeaponState} from '../src/sim/equipment-rules.ts';
import {storageAccepts} from '../src/sim/storage-filters.ts';
import {storageConditionKey,validStorageConditions} from '../src/sim/storage-condition.ts';
import {billSpecialFilters660,withSpecialFilters660,type SpecialFilter660} from '../src/sim/special-filters-660.ts';
import {deserializeWorld,serializeWorld,validateWorld} from '../src/sim/serialization.ts';
import {planWork} from '../src/sim/work-planner.ts';
import {blockedCells} from '../src/sim/pathfinding.ts';
import {storageSettingsFromCore} from '../src/import/rimworld/colony-filters.ts';
import {configureImportedBill} from '../src/import/rimworld/convert-production.ts';
import {parseXml} from '../src/import/rimworld/xml.ts';
import {STORAGE_FILTER_TREE,storageBranchSpecials660,type StorageFilterNode} from '../src/ui/storage-filter-tree.ts';
import {createNativeStorageEditor} from '../src/ui3d/native-storage-editor.ts';
import {storagePreset} from '../src/ui/storage-presets.ts';
import type {NativePage} from '../src/ui3d/native-contract.ts';
import type {ItemId} from '../src/sim/items.ts';
import type {MaterialPile} from '../src/sim/types.ts';
import type {ProductionContext} from '../src/sim/production-output.ts';

const node=(id:string,nodes:readonly StorageFilterNode[]=STORAGE_FILTER_TREE):StorageFilterNode=>{
 for(const n of nodes){if(n.id===id)return n;const inner=n.children&&find(id,n.children);if(inner)return inner;}
 throw Error(id);
};
const find=(id:string,nodes:readonly StorageFilterNode[]):StorageFilterNode|undefined=>{for(const n of nodes){if(n.id===id)return n;const inner=n.children&&find(id,n.children);if(inner)return inner;}return;};
const owner={type:'ground' as const,x:1,z:1};
function pile(item:ItemId,kind:'apparel'|'weapon'):MaterialPile {
 const w=medicalCamp(1,24);addMaterial(w,kind,1,{type:'ground',x:3,z:3},item);return w.piles.at(-1)!;
}

test('a storage tells objects of one kind apart by their state',()=>{
 const zone=storagePreset('stockpile'),refuse=(...filters:SpecialFilter660[])=>({...zone,refused660:withSpecialFilters660(undefined,filters,false)});
 const clean=pile('cloth-shirt','apparel'),tainted=structuredClone(clean);tainted.apparel!.corpseWear284=true;
 expect(storageAccepts(refuse('apparel-tainted'),clean)).toBe(true);expect(storageAccepts(refuse('apparel-tainted'),tainted)).toBe(false);
 expect(storageAccepts(refuse('apparel-clean'),clean)).toBe(false);expect(storageAccepts(refuse('apparel-clean'),tainted)).toBe(true);
 expect(storageConditionKey(clean)).not.toBe(storageConditionKey(tainted));
 const gun=pile('revolver','weapon'),coded={...gun,weapon:{...newWeaponState('revolver'),biocode495:{pawnId:null,label:'Ancien propriétaire'}}};
 expect(storageAccepts(refuse('weapon-biocoded'),gun)).toBe(true);expect(storageAccepts(refuse('weapon-biocoded'),coded)).toBe(false);
 // Kinds: a revolver melts and does not burn, a bow is the opposite.
 for(const [item,smelt,burn] of [['revolver',true,false],['short-bow',false,true],['steel-longsword',true,false],['wood-club',false,true]] as const){
  const p=pile(item,'weapon');
  expect(storageAccepts(refuse('weapon-smeltable'),p),item).toBe(!smelt);expect(storageAccepts(refuse('weapon-non-smeltable'),p),item).toBe(smelt);
  expect(storageAccepts(refuse('weapon-burnable'),p),item).toBe(!burn);expect(storageAccepts(refuse('weapon-non-burnable'),p),item).toBe(burn);
 }
 // The kind alone is refused only when no object of it could ever pass.
 expect(storageAccepts(refuse('weapon-smeltable'),'revolver')).toBe(false);expect(storageAccepts(refuse('apparel-tainted'),'cloth-shirt')).toBe(true);
 expect(storageAccepts(refuse('apparel-tainted','apparel-clean'),'cloth-shirt')).toBe(false);
});

test('a zone keeps its special filters through its commands and its save, never before schema 660',()=>{
 const w=medicalCamp(1,32);
 expect(applyCommand(w,{type:'area',action:'stockpile',from:{x:10,z:10},to:{x:12,z:10},...storagePreset('stockpile'),refused660:{'apparel-tainted':true}})).toMatchObject({ok:true});
 expect(w.stockpiles.every(c=>c.refused660?.['apparel-tainted']===true)).toBe(true);
 expect(new Set(w.stockpiles.map(c=>c.refused660)).size).toBe(w.stockpiles.length);
 expect(validateWorld(w)).toEqual([]);const save=serializeWorld(w);expect(serializeWorld(deserializeWorld(save))).toBe(save);
 const old=asOldSchema(save,659);expect(old).not.toContain('refused660');expect(serializeWorld(deserializeWorld(old))).toBe(asNumberOnly(old,659));
 expect(validStorageConditions({refused660:{'apparel-tainted':true}},659)).toBe(false);
 for(const bad of [{},{'apparel-tainted':false},{'no-such-filter':true},[],null])expect(validStorageConditions({refused660:bad},660),JSON.stringify(bad)).toBe(false);
});

test('haulers leave a tainted shirt where it lies and store the clean one',()=>{
 const w=medicalCamp(1,32),p=w.pawns[0]!;
 for(const key of Object.keys(p.priorities) as (keyof typeof p.priorities)[])p.priorities[key]=0;p.priorities.haul=1;
 w.piles=w.piles.filter(q=>q.owner.type!=='ground');w.stockpiles=[];refreshStock(w);
 expect(applyCommand(w,{type:'area',action:'stockpile',from:{x:20,z:20},to:{x:22,z:22},...storagePreset('stockpile'),refused660:{'apparel-tainted':true}})).toMatchObject({ok:true});
 addMaterial(w,'apparel',1,{type:'ground',x:p.x+1,z:p.z},'cloth-shirt');const tainted=w.piles.at(-1)!;tainted.apparel!.corpseWear284=true;
 const plan=()=>{refreshStock(w);planWork(w,p,()=>blockedCells(w),new Set(),{remaining:8,pairs:32768});};
 plan();expect(p.haul??null).toBeNull();
 addMaterial(w,'apparel',1,{type:'ground',x:p.x+3,z:p.z},'cloth-shirt');const clean=w.piles.at(-1)!;
 plan();expect(JSON.stringify(p.haul)).toContain(`${clean.id}`);expect(JSON.stringify(p.haul)).not.toContain(`:${tainted.id},`);
});

test('the smelter takes every metal object of Core and gives back each of its metals',()=>{
 for(const item of ['flak-vest','flak-pants','flak-jacket','marine-armor','marine-helmet','recon-armor','shield-belt'])expect(SMELTING_APPAREL_INPUTS267,item).toContain(item);
 for(const item of ['minigun','charge-rifle','charge-lance','incendiary-launcher','smoke-launcher','frag-grenades','emp-grenades'])expect(SMELTING_WEAPONS,item).toContain(item);
 for(const item of ['cloth-shirt','wood-plate-armor'])expect(SMELTING_APPAREL_INPUTS267,item).not.toContain(item);
 for(const item of ['short-bow','wood-club'])expect(SMELTING_WEAPONS,item).not.toContain(item);
 // Core cost lists: 100 plasteel and 20 uranium, 50 plasteel, 60 steel.
 for(const [item,metals] of [['marine-armor',{plasteel:100,uranium:20}],['charge-rifle',{plasteel:50}],['flak-vest',{steel:60}]] as const)
  expect(Object.fromEntries(smeltCosts433(item)!.map(c=>[c.item,c.quantity])),item).toEqual(metals);
 const wider=[...SMELTING_WEAPONS.map(item=>['smelt-weapon',item,'weapon'] as const),...SMELTING_APPAREL_INPUTS267.map(item=>['smelt-apparel',item,'apparel'] as const)].filter(([,item])=>isWiderSmelterInput660(item));
 expect(wider.length).toBeGreaterThan(30);
 for(const [recipe,item,kind] of wider){
  const metals=Object.fromEntries(smeltCosts433(item)!.map(c=>[c.item,c.quantity*.25]));
  for(const [m,mean] of Object.entries(metals))expect(validSmeltingProduct(m,Math.ceil(mean),recipe),`${item} ${m}`).toBe(true);
  const {world:w,refineryId,startGeneratorId}=biofuelCamp(),p=w.pawns[0]!,s=w.structures.find(q=>q.id===refineryId)!;
  w.structures=w.structures.filter(q=>q.id===refineryId||q.id===startGeneratorId);
  s.kind='electric-smelter';s.power=newPowerState('electric-smelter');s.power.parentId=startGeneratorId;s.power.on=true;
  const bill=newCookingBill(w.nextId++,recipe);bill.destination='drop';expect(bill.filters[item]).toBe(true);s.bills=[bill];
  const spot=cookingSpot(s),cell=[{x:spot.x-1,z:spot.z},{x:spot.x+1,z:spot.z},spot].find(c=>ingredientPlaceFree(w,c,spot,recipe,s))!;
  addMaterial(w,kind,1,{type:'ground',...cell},item);const source=w.piles.at(-1)!;Object.assign(p,spot);p.state='working';
  for(const key of ['craft','cook','haul'] as const)p.priorities[key]=1;
  p.cooking={recipe,stationId:s.id,billId:bill.id,spot,actionCell:{x:s.x,z:s.z},phase:'work',progress:0,ingredients:[{pileId:source.id,item,quantity:1,stage:'placed',cell}],productId:null,storageId:null};
  p.cooking.progress=productionTaskTotal(w,p.cooking);refreshStock(w);expect(validateWorld(w)).toEqual([]);
  const before=Object.fromEntries(Object.keys(metals).map(m=>[m,w.piles.filter(q=>q.item===m).reduce((n,q)=>n+q.quantity,0)]));
  const context:ProductionContext={search:()=>null,move:()=>{throw Error('At work spot');},release:()=>releaseWork(w,p),event:()=>{},workRate:()=>1};
  expect(finishSmelting(w,p,bill,context),item).toBe(true);refreshStock(w);expect(validateWorld(w)).toEqual([]);
  expect(w.piles.some(q=>q.id===source.id)).toBe(false);
  for(const [m,mean] of Object.entries(metals))expect(Math.abs(w.piles.filter(q=>q.item===m).reduce((n,q)=>n+q.quantity,0)-before[m]!-mean),`${item} ${m}`).toBeLessThan(1);
 }
});

test('bills keep the filters of their recipe and refuse the others',()=>{
 expect(billSpecialFilters660('burn-apparel')).toEqual(['apparel-clean','apparel-tainted']);
 const burn=newCookingBill(1,'burn-apparel'),clean=pile('cloth-shirt','apparel'),tainted=structuredClone(clean);tainted.apparel!.corpseWear284=true;
 expect(burn.filters['cloth-shirt']).toBe(true);expect(burn.filters['shield-belt']??false).toBe(false);
 burn.refused660={'apparel-clean':true};
 expect(disposalIngredientAllowed(burn,clean)).toBe(false);expect(disposalIngredientAllowed(burn,tainted)).toBe(true);
 const vest=pile('flak-vest','apparel'),smelt=newCookingBill(2,'smelt-apparel');
 expect(smeltingIngredientAllowed(smelt,vest)).toBe(true);smelt.refused660={'apparel-clean':true};expect(smeltingIngredientAllowed(smelt,vest)).toBe(false);
 const settings=(bill:ReturnType<typeof newCookingBill>)=>{const {id:_i,recipe:_r,...rest}=bill;return rest;};
 expect(validBillSettings(settings(smelt),'smelt-apparel')).toBe(true);expect(validBillSettings(settings(smelt),'smelt-apparel',659)).toBe(false);
 expect(validBillSettings({...settings(smelt),refused660:{'weapon-biocoded':true}},'smelt-apparel')).toBe(false);
 // An old bill knows only the first metals: it stays as it was.
 const old=newCookingBill(3,'smelt-apparel',659);expect(old.filters).not.toHaveProperty('flak-vest');expect(validBillSettings(settings(old),'smelt-apparel')).toBe(true);
 expect(smeltingIngredientAllowed(old,vest)).toBe(false);
 // Butchering: the two filters of human corpses are not allowed by default.
 expect(newCookingBill(4,'butcher-creature').refused660).toEqual({'corpse-colonist':true,'corpse-stranger':true});expect(newCookingBill(5,'butcher-creature',659)).not.toHaveProperty('refused660');
});

test('the RimWorld import reads the special filters of storages and bills',()=>{
 const names=['AllowDeadmansApparel','AllowSmeltable','AllowLargeCorpses','AllowRotten','AllowCorpsesStranger'];
 const settings=storageSettingsFromCore(parseXml(`<settings><priority>Normal</priority><filter><disallowedSpecialFilters>${names.map(n=>`<li>${n}</li>`).join('')}</disallowedSpecialFilters><allowedDefs><li>Steel</li></allowedDefs></filter></settings>`))!;
 expect(settings.refused660).toEqual({'apparel-tainted':true,'weapon-smeltable':true,'corpse-large':true,'corpse-stranger':true});expect(settings.allowRotten).toBe(false);
 const bill=newCookingBill(1,'burn-apparel');
 configureImportedBill(bill,parseXml('<li><repeatMode>Forever</repeatMode><ingredientFilter><allowedDefs><li>Apparel_BasicShirt</li></allowedDefs><disallowedSpecialFilters><li>AllowNonDeadmansApparel</li><li>AllowSmeltableApparel</li></disallowedSpecialFilters></ingredientFilter></li>'),'BurnApparel',new Map());
 expect(bill.refused660).toEqual({'apparel-clean':true});
});

test('the storage tree lists them under their category, and the category answers for them',async()=>{
 expect(storageBranchSpecials660(node('apparel'))).toHaveLength(6);expect(storageBranchSpecials660(node('corpses'))).toEqual(expect.arrayContaining(['corpse-large','corpse-colonist','corpse-stranger']));
 let page:NativePage|undefined,sent:import('../src/ui/storage-item-controls.ts').StorageControlSettings|undefined;
 const show=(p:NativePage)=>{page=p;};
 page=createNativeStorageEditor({id:'t',title:'Réserve',initial:storagePreset('stockpile'),show,onApply:s=>{sent=s;},onBack:()=>{}});
 const controls=()=>page!.rows.flatMap(r=>r.controls??[]),press=async(test:(id:string)=>boolean)=>{const c=controls().find(q=>test(q.id));if(!c)throw Error('Missing control');await c.onActivate?.();};
 const rowOf=(id:string)=>page!.rows.find(r=>r.id.endsWith(id));
 expect(rowOf('node-apparel-special-apparel-tainted')).toBeUndefined();
 await press(id=>id.endsWith('node-apparel-expand'));
 expect(rowOf('node-apparel-special-apparel-tainted')?.label).toBe('* Vêtements de mort');
 await press(id=>id.endsWith('node-apparel-special-apparel-tainted-permission'));
 expect(rowOf('node-apparel')?.tree?.state).toBe('mixed');expect(rowOf('node-apparel-special-apparel-tainted')?.tree?.state).toBe('none');
 await page!.actions!.find(a=>a.id.endsWith('apply'))!.onActivate!();expect(sent?.refused660).toEqual({'apparel-tainted':true});
});
