import {expect,it} from 'vitest';
import {medicalCamp} from './scenarios/health.ts';
import {ITEM_MAP} from '../src/import/rimworld/map-items.ts';
import {applyCommand,deserializeWorld,serializeWorld,stepWorld,validateWorld} from '../src/sim/index';
import {addMaterial,reservedSource} from '../src/sim/materials.ts';
import {NEUROTRAINER_SKILLS_400,NEUROTRAINER_ITEMS_400} from '../src/sim/neurotrainers-400.ts';
import {queryOrderOptions} from '../src/sim/player-orders.ts';
import {orbitalStock} from '../src/sim/orbital-stock.ts';
import {APPAREL} from '../src/sim/apparel-definitions.ts';
import {wornSocialImpactOffset353} from '../src/sim/social-state.ts';
import {itemCargoKind,itemGeometry} from '../src/render/item-presentation.ts';
import type {OrbitalShip} from '../src/sim/orbital-state.ts';

it('reads all twelve distinct skill defs and lets an exotic trader stock real individual trainers',()=>{
 for(const [core,skill] of Object.entries(NEUROTRAINER_SKILLS_400)){
  expect(ITEM_MAP[`Neurotrainer_${core}`]).toMatchObject({to:`neurotrainer-${skill}`});
 }
 expect(new Set(NEUROTRAINER_ITEMS_400).size).toBe(12);
 expect(itemCargoKind('neurotrainer-shooting')).toBe(itemCargoKind('glitterworld-medicine'));
 expect(itemGeometry('neurotrainer-shooting')).toHaveLength(3);
 const w=medicalCamp(),ship={id:w.nextId++,kind:'exotic'} as OrbitalShip;
 const stock=orbitalStock(w,ship,{rng:12345}).filter(p=>p.kind==='neurotrainer');
 expect(stock.length).toBeGreaterThan(0);
 expect(stock.every(p=>p.quantity===1&&p.owner.type==='orbital-ship')).toBe(true);
});

it('reserves and uses a physical neurotrainer after ten ticks, with Core direct experience',()=>{
 const w=medicalCamp(2),[p,other]=w.pawns,pos={x:p!.x,z:p!.z},item='neurotrainer-construction';
 p!.skills.construction={level:0,xp:0,dailyXp:10_000_000,passion:0};
 addMaterial(w,'neurotrainer',1,{type:'ground',...pos},item);
 const pile=w.piles.find(i=>i.item===item)!;
 const order={type:'order-equipment',pawnId:p!.id,itemId:pile.id,action:'use-neurotrainer',queue:false} as const;
 expect(queryOrderOptions(w,p!.id,pos)).toContainEqual(expect.objectContaining({equipmentAction:'use-neurotrainer',enabled:true}));
 expect(applyCommand(w,order).ok).toBe(true);
 expect(reservedSource(w,pile.id)).toBe(1);
 expect(applyCommand(w,{...order,pawnId:other!.id}).ok).toBe(false);
 stepWorld(w,5);
 expect(w.piles.includes(pile)).toBe(true);
 expect(p!.equipmentTask?.progress).toBe(5);
 expect(validateWorld(w)).toEqual([]);
 const check=deserializeWorld(serializeWorld(w)),actor=check.pawns[0]!;
 stepWorld(check,5);
 expect(actor.equipmentTask).toBeUndefined();
 expect(check.piles.some(i=>i.id===pile.id)).toBe(false);
 expect(actor.skills.construction).toEqual({level:5,xp:2_500_000,dailyXp:10_000_000,passion:0});
 expect(validateWorld(check)).toEqual([]);
});

it('wears a tribal headdress with the Core overhead coverage and social offset',()=>{
 const w=medicalCamp(),p=w.pawns[0]!,item='cloth-tribal-headdress';
 expect(APPAREL[item]).toMatchObject({equipTicks:9,hitPoints:100,material:'cloth',coverage:{layers:['headgear'],parts:expect.arrayContaining(['head','skull'])}});
 addMaterial(w,'apparel',1,{type:'ground',x:p.x,z:p.z},item);
 const hat=w.piles.find(i=>i.item===item)!;
 expect(applyCommand(w,{type:'order-equipment',pawnId:p.id,itemId:hat.id,action:'wear',queue:false}).ok).toBe(true);
 stepWorld(w,30);
 expect(hat.owner).toMatchObject({type:'apparel',pawnId:p.id});
 expect(wornSocialImpactOffset353(w,p.id)).toBe(.15);
 expect(itemCargoKind(item)).toBe(itemCargoKind('cloth-tuque'));
 expect(validateWorld(w)).toEqual([]);
});
