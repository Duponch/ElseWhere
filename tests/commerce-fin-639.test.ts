import { expect,test } from 'vitest';
import { draftCommercialPostStock } from '../src/sim/commercial-post-stock.ts';
import { validCivilianPostShape } from '../src/sim/commercial-post-rules.ts';
import { isPostArm636 } from '../src/sim/commercial-arms-636.ts';
import { generateTribalVisitorStock631 } from '../src/sim/visitor-tribal-631.ts';
import { validApparelShape } from '../src/sim/apparel-save.ts';
import { visitorSelectionWeight,VISITOR_RANGED_POOL } from '../src/sim/trade-stock.ts';
import type { CommercialStockPile } from '../src/sim/commercial-state.ts';

const post=(seed:number,kind:'outlander'|'neolithic',schemaVersion:number)=>draftCommercialPostStock({seed,tick:1000,nextId:50000,schemaVersion,kind},undefined)!.post;
const NEW=/-(tribal-headdress|war-veil|hood|robe)$|^wood-war-mask$/;
const units=(stock:readonly CommercialStockPile[])=>stock.filter(p=>isPostArm636(p.item)).map(p=>p.item as string);

test('posts stock Core\'s tribal headdress, war mask, war veil, hood and robe from 639, on the same draws',()=>{
  const seen={neolithic:new Set<string>(),outlander:new Set<string>()};
  for(let i=0;i<120;i++)for(const kind of ['neolithic','outlander'] as const){
    const seed=i*104729+11,now=post(seed,kind,639),before=post(seed,kind,638);
    expect(validCivilianPostShape(now,1000,60000,639)).toBe(true);
    // The draws are the same: what 638 stocked is still there, in order; 639 only fills slots that yielded nothing.
    expect(units(now.stock).filter(item=>!NEW.test(item))).toEqual(units(before.stock).filter(item=>!NEW.test(item)));
    for(const pile of now.stock)if(NEW.test(pile.item)){
      seen[kind].add(pile.item.replace(/^.*-(tribal-headdress|war-veil|hood|robe)$/,'$1').replace('wood-war-mask','war-mask'));
      expect(pile.quantity).toBe(1);
      expect(validApparelShape({...pile,owner:{type:'ground',x:0,z:0}},639)).toBe(true);
    }
  }
  // Base_Neolithic_Standard: BasicClothing/Clothing at Neolithic (headdress, war mask, war veil).
  expect([...seen.neolithic].sort()).toEqual(['tribal-headdress','war-mask','war-veil']);
  // Base_Outlander_Standard also stocks hoods and robes (BasicClothing of every tech level).
  for(const family of ['tribal-headdress','war-veil','hood','robe'])expect(seen.outlander.has(family)).toBe(true);
});

test('a tribal visitor draws its bow by Core\'s StockGenerator_MarketValue curve, not uniformly',()=>{
  const bows=['short-bow','pila','recurve-bow','greatbow'] as const,count:Record<string,number>={};let total=0;
  for(let seed=1;seed<=24000;seed++){
    const plan=generateTribalVisitorStock631(seed*2654435761>>>0||1,7,100,0,639);
    const bow=plan.piles.find(p=>(bows as readonly string[]).includes(p.item));
    if(bow){count[bow.item]=(count[bow.item]??0)+1;total++;}
  }
  // Pool entries 19 (44.64), 20 (109.2), 21 (66), 22 (104.4).
  const weights=[19,20,21,22].map(i=>visitorSelectionWeight(VISITOR_RANGED_POOL[i]!.value)),sum=weights.reduce((a,b)=>a+b,0);
  expect(total).toBeGreaterThan(10000);
  bows.forEach((bow,i)=>expect(Math.abs((count[bow]??0)/total-weights[i]!/sum)).toBeLessThan(.012));
  // The short bow (cheapest) is drawn more often than the pila (dearest).
  expect(count['short-bow']!).toBeGreaterThan(count.pila!);
});
