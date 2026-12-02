import {expect,it} from 'vitest';
import {readFileSync} from 'node:fs';
import {SPECIAL_TEXTILE_FACTS_383,SPECIAL_APPAREL_ITEMS_383,validSpecialTextileTransport383} from '../src/sim/special-textiles-383';
import {APPAREL,apparelItemFor,newApparelState} from '../src/sim/apparel-rules';
import {ITEM_DEFINITIONS} from '../src/sim/items';
import {commercialItemMassGrams} from '../src/sim/commercial-mass';
import {pileMaxHp,pileFlammability,structureMaxHp,structureFlammability} from '../src/sim/thing-damage-rules';
import {DETERIORATION_RATES} from '../src/sim/deterioration-content';
import {APPAREL_TRADE_279} from '../src/sim/apparel-trade-279';
import {validApparelShape} from '../src/sim/apparel-save';
import {validApparelPolicy} from '../src/sim/apparel-policy';
import {newCookingBill,validBillSettings} from '../src/sim/cooking-bills';
import {tailoringMaterialAllowed} from '../src/sim/production-recipes';
import {validStorageItems} from '../src/sim/storage-filters';
import {constructionRecipe,validConstructionMaterial} from '../src/sim/construction-materials';
import {orbitalTextileStock383,exoticHyperweaveStock383} from '../src/sim/textile-stock-383';
import {visitorClothingStuff314} from '../src/sim/trade-stock';
import {orbitalWillTrade338} from '../src/sim/orbital-trade-338';
import {itemGeometry,itemCargoKind,ITEM_VISUAL_IDS} from '../src/render/item-presentation';
import {APPAREL_CARGO} from '../src/render/character-apparel';
import {pictoArtwork} from '../src/ui/picto-artwork';
import {sandbagParts} from '../src/render/sandbag-parts';
import {convertRwsSave} from '../src/import/rimworld/convert';
import {readRwsSave} from '../src/import/rimworld/rws-save';
import {deconstructionCamp} from './scenarios/deconstruction';
import {addGroundMaterial,refreshStock} from '../src/sim/materials';
import {applyCommand,stepWorld,serializeWorld,deserializeWorld,validateWorld} from '../src/sim/index';
import {CLOTHING_RESEARCH_COST} from '../src/sim/research';
import type {Structure,MaterialPile} from '../src/sim/types';

it('admits each genuine material and garment at its own schema, with native HP, thermal ratings and economic data',()=>{
 expect(SPECIAL_TEXTILE_FACTS_383.synthread).toMatchObject({marketValue:4,massGrams:25,maxHitPoints:150,flammability:.7,coldInsulation:22,heatInsulation:22});
 expect(SPECIAL_TEXTILE_FACTS_383.hyperweave).toMatchObject({marketValue:9,massGrams:38,maxHitPoints:200,armor:{sharp:2,blunt:.54,heat:2.88}});
 expect(SPECIAL_TEXTILE_FACTS_383.thrumbofur).toMatchObject({marketValue:14,massGrams:30,maxHitPoints:60,armor:{sharp:2.08,blunt:.36,heat:1.5}});
 const gates={synthread:383,hyperweave:383,thrumbofur:383,patchleather:403,humanleather:422} as const;
 const families=['tribalwear','shirt','pants','duster','parka','tshirt','jacket','cowboy-hat','bowler-hat'];
 expect([...SPECIAL_APPAREL_ITEMS_383].sort()).toEqual([
  ...Object.keys(gates).flatMap(material=>families.map(family=>`${material}-${family}`)),
  'synthread-tuque','hyperweave-tuque',
 ].sort());
 expect(APPAREL['synthread-parka'].hitPoints).toBe(235);expect(APPAREL['hyperweave-jacket'].hitPoints).toBe(385);expect(APPAREL['thrumbofur-parka'].hitPoints).toBe(360);
 expect(APPAREL['thrumbofur-parka'].coldInsulation).toBe(68);expect(APPAREL['hyperweave-duster'].ratings.sharp).toBeCloseTo(.6);
 expect(APPAREL_TRADE_279['hyperweave-duster'].baseMarketValue).toBeCloseTo(756);
 expect(tailoringMaterialAllowed('tuque','thrumbofur')).toBe(false);expect(()=>apparelItemFor('tuque','thrumbofur')).toThrow();
 for(const item of SPECIAL_APPAREL_ITEMS_383){
  const d=APPAREL[item],material=d.material!;expect(apparelItemFor(d.family!,material)).toBe(item);expect(tailoringMaterialAllowed(d.family!,material)).toBe(true);
  const pile={id:1,kind:'apparel',item,quantity:1,owner:{type:'ground',x:1,z:1},apparel:newApparelState(item)} as MaterialPile;
  const since=gates[material as keyof typeof gates];
  expect(validApparelShape(pile as unknown as Record<string,unknown>,since)).toBe(true);expect(validApparelShape(pile as unknown as Record<string,unknown>,since-1)).toBe(false);
  expect(ITEM_DEFINITIONS[item].color).toBe(d.color);expect(pileMaxHp(pile)).toBe(d.hitPoints);expect(pileFlammability(pile)).toBe(SPECIAL_TEXTILE_FACTS_383[material as keyof typeof SPECIAL_TEXTILE_FACTS_383].flammability);
  expect(commercialItemMassGrams(item,since)).toBeGreaterThan(0);expect(commercialItemMassGrams(item,382)).toBeUndefined();expect(DETERIORATION_RATES[item]).toBe(2);
 }
 for(const item of ['synthread','hyperweave','thrumbofur'] as const){expect(ITEM_DEFINITIONS[item].stackLimit).toBe(75);expect(pileMaxHp({kind:'textile',item})).toBe(SPECIAL_TEXTILE_FACTS_383[item].maxHitPoints);expect(DETERIORATION_RATES[item]).toBe(SPECIAL_TEXTILE_FACTS_383[item].deteriorationRate);}
});

it('new native garments, raw textiles and folded items have resident models without growing the carrier geometry',()=>{
 for(const item of [...SPECIAL_APPAREL_ITEMS_383,'synthread','hyperweave'] as const){
  expect(ITEM_VISUAL_IDS).not.toContain(item);expect(itemCargoKind(item)).toBeGreaterThan(0);expect(itemGeometry(item)).not.toHaveLength(0);expect(pictoArtwork(`item-${item}`)).toBeTruthy();
 }
 for(const item of SPECIAL_APPAREL_ITEMS_383)expect(APPAREL_CARGO[item]).toBe(itemCargoKind(item));
});

it('older saves reject future explicit choices/Things and new native trade obtains physical spacer textiles without inventing a craft recipe',()=>{
 const w=deconstructionCamp();expect(w.apparelPolicies?.[0]?.allowedItems).toEqual(expect.arrayContaining([...SPECIAL_APPAREL_ITEMS_383]));
 expect(validApparelPolicy(w.apparelPolicies![0]!,382)).toBe(false);
 const old=newCookingBill(1,'shirt',382),fresh=newCookingBill(1,'shirt',383);
 expect(old.filters.synthread).toBeUndefined();expect(old.filters.thrumbofur).toBeUndefined();expect(fresh.filters.hyperweave).toBe(true);
 expect(validBillSettings(old,'shirt',383)).toBe(true);expect(validBillSettings(fresh,'shirt',382)).toBe(false);
 expect(validStorageItems({synthread:true},382)).toBe(false);expect(validStorageItems({thrumbofur:true},382)).toBe(true);
 expect(validSpecialTextileTransport383({worldMaps:{maps:[{piles:[{item:'hyperweave'}]}]}},382)).toBe(false);
 expect(validSpecialTextileTransport383({bills:[{recipe:'parka',filters:{thrumbofur:true}}]},382)).toBe(false);
 expect(validSpecialTextileTransport383({items:{thrumbofur:true}},382)).toBe(true);
 const rolls=[0,1.1/29,0.5];expect(orbitalTextileStock383(()=>rolls.shift()!)).toEqual([{item:'synthread',quantity:775}]);
 expect(exoticHyperweaveStock383(()=>0,true)).toBe(50);expect(exoticHyperweaveStock383(()=>0,false)).toBe(40);
 expect(orbitalWillTrade338('bulk','synthread','buy',383)).toBe(true);expect(orbitalWillTrade338('bulk','synthread','buy',382)).toBe(false);expect(orbitalWillTrade338('exotic','hyperweave','sell',383)).toBe(true);
 const appeared=new Set<string>();for(let i=0;i<20000;i++){const item=visitorClothingStuff314((i+.5)/20000,false,383);if(item)appeared.add(item);}
 expect([...appeared]).toEqual(expect.arrayContaining(['synthread','hyperweave','thrumbofur']));
});

it('a tailor makes one genuine hyperweave garment from the raw fabric then resumes its work across a save',()=>{
 const w=deconstructionCamp(1,32),pawn=w.pawns[0]!;
 for(const work of Object.keys(pawn.priorities) as (keyof typeof pawn.priorities)[])pawn.priorities[work]=0;
 pawn.priorities.craft=1;pawn.priorities.tailor=1;pawn.schedule.fill('work');pawn.apparelAutomation=false;pawn.recreation.level=100;
 pawn.skills.crafting={level:8,xp:0,dailyXp:0,passion:1};w.research={project:null,points:CLOTHING_RESEARCH_COST,completedAt:0};
 const bench:Structure={id:w.nextId++,kind:'tailor-bench',x:10,z:10,orientation:0,footprint:'standard',material:'wood',bills:[]};w.structures.push(bench);
 addGroundMaterial(w,'textile',40,{x:12,z:12},'hyperweave');refreshStock(w);
 expect(applyCommand(w,{type:'bill-add',structureId:bench.id,recipe:'pants'}).ok).toBe(true);
 for(let i=0;i<2000&&!w.piles.some(p=>p.unfinished?.recipe==='pants'&&p.unfinished.progress>0);i++)stepWorld(w);
 expect(w.piles.find(p=>p.unfinished?.recipe==='pants')?.unfinished).toMatchObject({material:'hyperweave',units:40});
 const resumed=deserializeWorld(serializeWorld(w)),start=w.tick;
 for(let i=0;i<2000&&!w.piles.some(p=>p.item==='hyperweave-pants');i++)stepWorld(w);
 expect(w.piles.find(p=>p.item==='hyperweave-pants')?.apparel).toMatchObject({material:'hyperweave',hitPoints:240});
 expect(w.piles.some(p=>p.item==='hyperweave')).toBe(false);expect(validateWorld(w)).toEqual([]);
 stepWorld(resumed,w.tick-start);expect(serializeWorld(resumed)).toBe(serializeWorld(w));
},60000);

it('actual RWS garment and construction stuff are not relabelled; sandbox source fixture survives save/reload',()=>{
 const xml=readFileSync('tests/fixtures/rws/petite-colonie.rws','utf8').replace('<stuff>Leather_Plain</stuff><health>90</health>','<stuff>Leather_Thrumbo</stuff><health>90</health>').replace('<health>70</health><stuff>Cloth</stuff>','<health>70</health><stuff>Synthread</stuff>');
 const things='<thing Class="Thing"><def>Hyperweave</def><id>Hyperweave888</id><map>0</map><pos>(3, 0, 4)</pos><stackCount>10</stackCount><health>180</health></thing><thing Class="Building"><def>Sandbags</def><id>Sandbags889</id><map>0</map><pos>(3, 0, 3)</pos><stuff>WoolBison</stuff><health>290</health></thing>';
 const c=convertRwsSave(readRwsSave(xml.replace('</things>',things+'</things>')),{planet:false}),w=c.world;
 expect(w.piles.find(p=>p.id===c.thingIds.get('Apparel_Parka131'))).toMatchObject({item:'thrumbofur-parka',apparel:{material:'thrumbofur',hitPoints:90}});
 expect(w.piles.find(p=>p.id===c.thingIds.get('Apparel_CollarShirt300'))).toMatchObject({item:'synthread-shirt',apparel:{material:'synthread',hitPoints:70}});
 expect(w.piles.find(p=>p.id===c.thingIds.get('Hyperweave888'))).toMatchObject({item:'hyperweave',quantity:10,damage:20});
 const bag=w.structures.find(s=>s.id===c.thingIds.get('Sandbags889'))!;expect(bag).toMatchObject({kind:'sandbags',material:'bison-wool',damage:10});
 expect(sandbagParts(w).filter(p=>p.targetId===bag.id)).toHaveLength(5);
 expect(validateWorld(w)).toEqual([]);expect(serializeWorld(deserializeWorld(serializeWorld(w)))).toBe(serializeWorld(w));
},60000);

it('build and dismantle sandbags with a native textile material, no cloth substitute or construction cost drift',()=>{
 const w=deconstructionCamp(1,32),p=w.pawns[0]!,target={x:20,z:20};p.priorities.build=1;p.priorities.haul=1;p.schedule.fill('work');p.skills.construction={level:10,xp:0,dailyXp:0,passion:0};p.recreation.level=100;
 addGroundMaterial(w,'textile',5,{x:12,z:12},'thrumbofur');refreshStock(w);
 expect(validConstructionMaterial('sandbags','thrumbofur',382)).toBe(false);expect(validConstructionMaterial('sandbags','thrumbofur',383)).toBe(true);
 expect(applyCommand(w,{type:'designate',kind:'sandbags',...target,material:'thrumbofur',orientation:0}).ok).toBe(true);
 for(let i=0;i<3500&&!w.structures.some(s=>s.kind==='sandbags');i++)stepWorld(w);
 const bag=w.structures.find(s=>s.kind==='sandbags')!;expect(bag).toMatchObject({material:'thrumbofur'});expect(structureMaxHp(bag)).toBe(600);expect(structureFlammability(bag)).toBe(0);
 expect(constructionRecipe(bag).ingredients).toEqual([{item:'thrumbofur',quantity:5}]);expect(w.piles.some(q=>q.item==='thrumbofur')).toBe(false);expect(validateWorld(w)).toEqual([]);
 expect(applyCommand(w,{type:'designate',kind:'deconstruct',...target,targetId:bag.id}).ok).toBe(true);
 for(let i=0;i<3500&&w.structures.includes(bag);i++)stepWorld(w);
 expect(w.structures.includes(bag)).toBe(false);expect(validateWorld(w)).toEqual([]);expect(w.deconstructed.lostTextiles?.thrumbofur).toBeGreaterThan(0);
},60000);
