import {expect,it} from 'vitest';
import {biofuelCamp} from './helpers/biofuel-v283.ts';
import {newPowerState} from '../src/sim/power-rules.ts';
import {addMaterial,refreshStock} from '../src/sim/materials.ts';
import {newCookingBill,validBillSettings,cookingSpot,ingredientPlaceFree} from '../src/sim/cooking-bills.ts';
import {smeltingIngredientAllowed,validSmeltingProduct} from '../src/sim/smelting-rules.ts';
import {smeltCosts433,smeltOrDestroyTotal433} from '../src/sim/smelt-or-destroy-content-433.ts';
import {finishSmeltOrDestroy433} from '../src/sim/smelt-or-destroy-433.ts';
import {processCooking} from '../src/sim/cooking.ts';
import {releaseWork} from '../src/sim/work-release.ts';
import {productionTaskTotal} from '../src/sim/production-recipes.ts';
import {coreRecipe,configureImportedBill} from '../src/import/rimworld/convert-production.ts';
import {parseXml} from '../src/import/rimworld/xml.ts';
import {serializeWorld,deserializeWorld,validateWorld} from '../src/sim/serialization.ts';
import {SnapshotDecoder,SnapshotEncoder} from '../src/bridge/snapshots.ts';
import {newWeaponState} from '../src/sim/equipment-rules.ts';
import {disposalIngredientAllowed} from '../src/sim/burn-apparel-rules.ts';
import {asNumberOnly,asOldSchema,withHistoricalVersion} from './scenarios/old-schema.ts';
import {BILL_WEAPON_BIOCODE_SCHEMA_497} from '../src/sim/bill-weapon-biocode-497.ts';
import type {MaterialPile,World} from '../src/sim/types.ts';
import type {ProductionContext} from '../src/sim/production-output.ts';

function staged(item:'marine-armor'|'recon-armor'|'flak-helmet'|'plasteel-flak-helmet'|'shield-belt'|'wood-club'|'gold-plate-armor'='marine-armor',destination:'stockpile'|'drop'='stockpile'){
 const {world:w,refineryId,startGeneratorId}=biofuelCamp(),p=w.pawns[0]!,s=w.structures.find(s=>s.id===refineryId)!;
 w.structures=w.structures.filter(s=>s.id===refineryId||s.id===startGeneratorId);
 s.kind='electric-smelter';s.power=newPowerState('electric-smelter');s.power.parentId=startGeneratorId;s.power.on=true;
 p.priorities.craft=1;p.priorities.haul=0;p.skills.crafting={level:0,xp:0,dailyXp:0,passion:0};
 const bill=newCookingBill(w.nextId++,'smelt-or-destroy');bill.destination=destination;bill.filters[item]=true;s.bills=[bill];
 const spot=cookingSpot(s),cell=[{x:spot.x-1,z:spot.z},{x:spot.x+1,z:spot.z},spot].find(c=>ingredientPlaceFree(w,c,spot,bill.recipe,s))!;
 addMaterial(w,item==='wood-club'?'weapon':'apparel',1,{type:'ground',...cell},item);
 const source=w.piles.at(-1)!;Object.assign(p,spot);p.state='working';
 p.cooking={recipe:'smelt-or-destroy',stationId:s.id,billId:bill.id,spot,actionCell:{x:s.x,z:s.z},phase:'work',progress:smeltOrDestroyTotal433(item),ingredients:[{pileId:source.id,item,quantity:1,stage:'placed',cell}],productId:null,storageId:null};
 const context:ProductionContext={search:()=>null,move:()=>{throw Error('At work spot');},release:()=>releaseWork(w,p),event:()=>{},workRate:()=>1};
 refreshStock(w);return {w,p,s,bill,source,context};
}
const exact=(w:ReturnType<typeof staged>['w'])=>{expect(validateWorld(w)).toEqual([]);const save=serializeWorld(w);expect(serializeWorld(deserializeWorld(save))).toBe(save);expect(new SnapshotDecoder().adopt(structuredClone(new SnapshotEncoder().encode(w,0,0,true))).status).toBe('applied');};

it('retains the mixed Core bill as one counter and both equipment categories',()=>{
 expect(coreRecipe('SmeltOrDestroyThing')).toBe('smelt-or-destroy');
 const b=newCookingBill(12,'smelt-or-destroy',433);
 configureImportedBill(b,parseXml('<li><repeatMode>RepeatCount</repeatMode><repeatCount>7</repeatCount><ingredientFilter><allowedDefs><li>Gun_Revolver</li><li>Apparel_PowerArmor</li></allowedDefs><allowedHitPointsPercents>0.2~0.8</allowedHitPointsPercents><allowedQualityLevels>Poor~Good</allowedQualityLevels></ingredientFilter></li>'),'SmeltOrDestroyThing',new Map());
 expect(b).toMatchObject({target:7,recipe:'smelt-or-destroy',filters:{revolver:true,'marine-armor':true,'wood-club':false},smeltFilter:{hpMin:20,hpMax:80,qualityMin:'poor',qualityMax:'good'}});
 expect(validBillSettings(b,b.recipe,433)).toBe(true);expect(validBillSettings(b,b.recipe,432)).toBe(false);
 const defaults=newCookingBill(13,b.recipe);expect(defaults.filters['marine-armor']).toBe(true);expect(defaults.filters['wood-club']).toBe(true);expect(defaults.filters['orbital-power-beam-targeter']).toBe(false);
});

it('retains the independent Core biometric filters and the old import refusal',()=>{
 const source=(...special:string[])=>parseXml(`<li><repeatMode>RepeatCount</repeatMode><repeatCount>7</repeatCount><ingredientFilter><allowedDefs><li>Gun_Revolver</li><li>Apparel_PowerArmor</li></allowedDefs><disallowedSpecialFilters>${special.map(name=>`<li>${name}</li>`).join('')}</disallowedSpecialFilters></ingredientFilter></li>`);
 const old=newCookingBill(12,'smelt-or-destroy',495),bill=newCookingBill(13,'smelt-or-destroy');
 expect(configureImportedBill(old,source('AllowBiocodedWeapons'),'SmeltOrDestroyThing',new Map(),495)).toContain('Facture suspendue faute de filtre pour les armes biométriques.');
 expect(old).toMatchObject({suspended:true,target:7,filters:{revolver:true}});
 expect(old.biocodeFilter497).toBeUndefined();
 const apparel=staged().source,owner={type:'ground' as const,x:1,z:1};
 const normal:MaterialPile={id:14,kind:'weapon',item:'revolver',quantity:1,owner,weapon:newWeaponState('revolver')};
 const coded:MaterialPile={...normal,id:15,weapon:{...normal.weapon!,biocode495:{pawnId:null,label:'Ancien propriétaire'}}};
 const blocked=['AllowBiocodedWeapons','AllowNonBiocodedWeapons'];
 for(const [filters,expected,verdicts] of [[[],undefined,[true,true]],[[blocked[0]!],'uncoded-only',[true,false]],[[blocked[1]!],'coded-only',[false,true]],[blocked,'neither',[false,false]]] as const){
  expect(configureImportedBill(bill,source(...filters),'SmeltOrDestroyThing',new Map())).toEqual([]);
  expect(bill).toMatchObject({suspended:false,target:7,filters:{revolver:true,'marine-armor':true}});
  expect(bill.biocodeFilter497).toBe(expected);
  expect([normal,coded,apparel].map(p=>smeltingIngredientAllowed(bill,p))).toEqual([...verdicts,true]);
  expect([normal,coded].map(p=>smeltingIngredientAllowed({...bill,recipe:'smelt-weapon'},p))).toEqual(verdicts);
  expect([normal,coded].map(p=>disposalIngredientAllowed({...bill,recipe:'destroy-weapon'},p))).toEqual(verdicts);
 }
});

it('keeps the filter in a real mixed bill and strictly validates the neutral historical projection',()=>{
 const {w,bill}=staged();
 bill.biocodeFilter497='neither';
 exact(w);
 const save=serializeWorld(w),version=BILL_WEAPON_BIOCODE_SCHEMA_497-1,historical=asOldSchema(save,version);
 expect(serializeWorld(deserializeWorld(historical))).toBe(asNumberOnly(historical,version));
 const forged=JSON.parse(historical) as World;
 forged.structures.find(s=>s.id===w.structures.find(s=>s.bills?.includes(bill))!.id)!.bills![0]!.biocodeFilter497='neither';
 expect(()=>deserializeWorld(withHistoricalVersion(forged as unknown as Record<string,unknown>,version))).toThrow(new RegExp(`Invalid version${version} save`));
});

it('drops the secondary metal immediately and carries the first; counts one operation and learns no skill',()=>{
 const {w,p,bill,source,context}=staged(),before=structuredClone(p.skills),rng=w.rng;
 exact(w);expect(finishSmeltOrDestroy433(w,p,bill,context)).toBe(true);
 expect(w.piles.some(q=>q.id===source.id)).toBe(false);
 expect(w.piles.find(q=>q.item==='plasteel')).toMatchObject({quantity:25,owner:{type:'pawn',pawnId:p.id}});
 expect(w.piles.find(q=>q.item==='uranium')).toMatchObject({quantity:5,owner:{type:'ground'}});
 expect(w.piles.some(q=>q.item==='advanced-component')).toBe(false);
 expect(p.cooking).toMatchObject({phase:'output',ingredients:[],progress:0});expect(bill.target).toBe(0);expect(w.rng).not.toBe(rng);expect(p.skills).toEqual(before);exact(w);
});

it('rounds each metal separately and merges a plasteel helmet stuff cost before rounding',()=>{
 expect(smeltCosts433('flak-helmet')).toEqual([{item:'plasteel',quantity:10},{item:'steel',quantity:40}]);
 expect(smeltCosts433('plasteel-flak-helmet')).toEqual([{item:'plasteel',quantity:50}]);
 for(const [item,metal,amount] of [['flak-helmet','plasteel',[2,3]],['plasteel-flak-helmet','plasteel',[12,13]],['gold-plate-armor','gold',[425]]] as const){
  const {w,p,bill,context}=staged(item,'drop');expect(finishSmeltOrDestroy433(w,p,bill,context)).toBe(true);
  expect(amount).toContain(w.piles.filter(q=>q.item===metal).reduce((n,q)=>n+q.quantity,0));expect(p.cooking).toBeNull();exact(w);
 }
});

it('destroys non-smeltable equipment in 400 work rather than 1600, without a yield draw',()=>{
 const {w,p,bill,source,context}=staged('wood-club'),rng=w.rng;
 expect(productionTaskTotal(w,p.cooking!)).toBe(400000);
 p.cooking!.progress=390000;processCooking(w,p,context);
 expect(p.cooking).toBeNull();expect(w.piles.some(q=>q.id===source.id)).toBe(false);
 expect(w.destroyed?.items?.['wood-club']).toBe(1);expect(bill.target).toBe(0);expect(w.rng).toBe(rng);exact(w);
 const steel=staged();steel.p.cooking!.progress=390000;processCooking(steel.w,steel.p,steel.context);
 expect(steel.p.cooking?.progress).toBe(400000);expect(steel.bill.target).toBe(1);expect(steel.w.piles.some(q=>q.id===steel.source.id)).toBe(true);
});

it('applies the same quality and condition filters and refuses atomically after power loss',()=>{
 const {w,p,s,bill,source,context}=staged();bill.smeltFilter!.qualityMin='good';
 expect(smeltingIngredientAllowed(bill,source)).toBe(false);
 const grenade:MaterialPile={...source,item:'frag-grenades',kind:'weapon',apparel:undefined,weapon:newWeaponState('frag-grenades')};bill.filters['frag-grenades']=true;
 expect(smeltingIngredientAllowed(bill,grenade)).toBe(true);
 const old=JSON.stringify(w);expect(finishSmeltOrDestroy433(w,p,bill,context)).toBe(false);expect(JSON.stringify(w)).toBe(old);
 bill.smeltFilter!.qualityMin='awful';s.power!.on=false;const off=JSON.stringify(w);
 expect(finishSmeltOrDestroy433(w,p,bill,context)).toBe(false);expect(JSON.stringify(w)).toBe(off);
 const fake={...source,quantity:2} as MaterialPile;expect(smeltingIngredientAllowed(bill,fake)).toBe(false);
 expect(validSmeltingProduct('plasteel',25,'smelt-or-destroy',432)).toBe(false);
});
