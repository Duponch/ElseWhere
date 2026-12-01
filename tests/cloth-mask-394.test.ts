import {expect,test} from 'vitest';
import {resolveApparel} from '../src/import/rimworld/convert';
import {parseXml} from '../src/import/rimworld/xml';
import {apparelAppearance} from '../src/render/character-apparel';
import {hairAndClothMask396,HAIR_MASKS} from '../src/render/pawn-appearance-shape';
import {APPAREL,newApparelState,conflictsWith} from '../src/sim/apparel-rules';
import {APPAREL_TRADE_279} from '../src/sim/apparel-trade-279';
import {commercialItemMassGrams} from '../src/sim/commercial-mass';
import {applyCommand,deserializeWorld,serializeWorld,stepWorld,validateWorld} from '../src/sim/index';
import {addGroundMaterial} from '../src/sim/materials';
import {PRODUCTION_RECIPES,stationRecipes} from '../src/sim/production-recipes';
import {CLOTHING_RESEARCH_COST} from '../src/sim/research';
import {toxicFalloutExposure294} from '../src/sim/toxic-fallout-dose-294';
import type {MaterialPile,Structure} from '../src/sim/types';
import {deconstructionCamp} from './scenarios/deconstruction';
import {asOldSchema} from './scenarios/old-schema';

test('projects the worn mask color without replacing hair bits or widening the resident instance word',()=>{
 const item='hyperweave-cloth-mask',piece:MaterialPile={id:10,kind:'apparel',item,quantity:1,owner:{type:'apparel',pawnId:1},apparel:newApparelState(item)};
 expect(apparelAppearance().maskColor).toBeUndefined();
 expect(apparelAppearance([piece]).maskColor).toBe(APPAREL[item].color);
 // Core 1.6 Apparel_ClothMask, Apparel_WarMask and Apparel_WarVeil all declare
 // renderSkipFlags None: each mask is painted while the beard stays drawn.
 for(const worn of ['cloth-war-veil','wood-war-mask'] as const){
   const veil:MaterialPile={id:11,kind:'apparel',item:worn,quantity:1,owner:{type:'apparel',pawnId:1},apparel:newApparelState(worn)};
   expect(apparelAppearance([veil]).maskColor,worn).toBe(APPAREL[worn].color);
   expect(apparelAppearance([veil]),worn).not.toHaveProperty('maskHidesBeard');
 }
 for(const hair of Object.values(HAIR_MASKS)){
   expect(hairAndClothMask396(hair,undefined)).toBe(hair);
   for(const color of [0,0xffffff,APPAREL[item].color]){
     const packed=hairAndClothMask396(hair,color);
     expect(Math.fround(packed)).toBe(packed);
     expect(packed&0x7fff).toBe(hair);
     expect(packed>>>15).toBeGreaterThan(0);
   }
 }
});

test('maps Core textile masks and keeps their wear, coverage and catalogue facts',()=>{
 for(const [stuff,item] of [['Cloth','cloth-cloth-mask'],['Hyperweave','hyperweave-cloth-mask'],['WoolMegasloth','megasloth-wool-cloth-mask']] as const){
  expect(resolveApparel({node:parseXml('<li/>'),def:'Apparel_ClothMask',cls:'Apparel',id:'1',pos:null,rot:0,stuff,stack:1,forbidden:false})).toEqual({item});
 }
 const mask=APPAREL['cloth-cloth-mask'];
 expect(mask).toMatchObject({hitPoints:40,equipTicks:6,coldInsulation:.36,heatInsulation:.36,moveOffset:0});
 expect(mask.ratings.sharp).toBeCloseTo(.072);
 expect(mask.coverage.layers).toEqual(['headgear']);
 expect(mask.coverage.parts).toContain('jaw');
 expect(mask.coverage.parts).not.toContain('brain');
 const pile=(item:'cloth-cloth-mask'|'cloth-tuque'|'marine-helmet'):MaterialPile=>({id:1,kind:'apparel',item,quantity:1,owner:{type:'ground',x:1,z:1},apparel:newApparelState(item)});
 expect(conflictsWith(pile('cloth-cloth-mask'),pile('cloth-tuque'))).toBe(false);
 expect(conflictsWith(pile('cloth-cloth-mask'),pile('marine-helmet'))).toBe(true);
 expect(APPAREL_TRADE_279['cloth-cloth-mask'].baseMarketValue).toBeCloseTo(17.88);
 expect(commercialItemMassGrams('cloth-cloth-mask')).toBe(40);
 expect(PRODUCTION_RECIPES['cloth-mask']).toMatchObject({units:10,workTicks:80,outputUnits:1});
 expect(PRODUCTION_RECIPES['cloth-mask'].inputs).not.toContain('light-leather');
 expect(stationRecipes({kind:'electric-tailor-bench'})).toContain('cloth-mask');
 expect(stationRecipes({kind:'crafting-spot'})).not.toContain('cloth-mask');
});

test('sews at a tailor bench, protects only while worn and cannot enter schema 393',()=>{
 const w=deconstructionCamp(),pawn=w.pawns[0]!;
 pawn.priorities.craft=1;
 pawn.schedule.fill('work');
 pawn.apparelAutomation=false;
 const bench:Structure={id:w.nextId++,kind:'tailor-bench',x:10,z:10,orientation:0,footprint:'standard',material:'wood',bills:[]};
 w.structures.push(bench);
 const order={type:'bill-add',structureId:bench.id,recipe:'cloth-mask'} as const;
 expect(applyCommand(w,order).ok).toBe(false);
 w.research={project:null,points:CLOTHING_RESEARCH_COST,completedAt:0};
 addGroundMaterial(w,'textile',10,{x:10,z:13},'cloth');
 expect(applyCommand(w,order).ok).toBe(true);
 const bill=bench.bills![0]!;
 bill.mode='times';bill.target=1;
 const mask=()=>w.piles.find(p=>p.item==='cloth-cloth-mask');
 for(let i=0;i<1800&&mask()?.owner.type!=='ground';i++)stepWorld(w);
 const product=mask()!;
 expect(product?.owner.type).toBe('ground');
 expect(w.piles.some(p=>p.item==='cloth')).toBe(false);
 expect(applyCommand(w,{type:'order-equipment',pawnId:pawn.id,itemId:product.id,action:'wear',queue:false}).ok).toBe(true);
 for(let i=0;i<150&&product.owner.type!=='apparel';i++)stepWorld(w);
 expect(product.owner).toEqual({type:'apparel',pawnId:pawn.id});
 expect(validateWorld(w)).toEqual([]);
 const saved=serializeWorld(w);
 expect(serializeWorld(deserializeWorld(saved))).toBe(saved);
 expect(()=>deserializeWorld(asOldSchema(saved,393))).toThrow(/Invalid version393 save: Future armor catalogue content/);
 w.tick=346;
 w.miscIncidents={profile:'cassandra-misc-v1',adoptedAt:0,rng:1,nextCheck:1200,introDone:true,checks:0,opportunities:1,heatwaves:0,
  toxicFallout:{adoptedAt:0,count:1,lastStart:0,active:{startCore:0,endCore:100_000,rng:77,cursor:0}}};
 const worn=toxicFalloutExposure294(w,pawn,true,345)!.dose;
 const restored=deserializeWorld(saved);
 const secondPawn=restored.pawns[0]!;
 expect(applyCommand(restored,{type:'order-equipment',pawnId:secondPawn.id,itemId:product.id,action:'remove',queue:false}).ok).toBe(true);
 for(let i=0;i<150&&restored.piles.find(p=>p.id===product.id)?.owner.type==='apparel';i++)stepWorld(restored);
 expect(restored.piles.find(p=>p.id===product.id)?.owner.type).toBe('ground');
 restored.tick=346;restored.miscIncidents=w.miscIncidents;
 expect(worn).toBe(Math.fround(toxicFalloutExposure294(restored,secondPawn,true,345)!.dose*.5));
});
