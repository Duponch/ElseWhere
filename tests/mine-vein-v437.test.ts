import {expect,it} from 'vitest';
import {readFileSync} from 'node:fs';
import {miningCamp} from './scenarios/mining.ts';
import {applyCommand,stepWorld,serializeWorld,deserializeWorld,validateWorld} from '../src/sim/index.ts';
import {queryArea} from '../src/sim/designation.ts';
import {advanceMining} from '../src/sim/mining.ts';
import {rockMaxHP,PICK_DAMAGE} from '../src/sim/mining-rules.ts';
import {queryMineVeinArea437,validateMineVein437,validMineVeinTransport437} from '../src/sim/mine-vein-437.ts';
import {nativeBulkOrderCommands} from '../src/ui3d/native-architect-orders.ts';
import {architectToolAvailable} from '../src/ui/architect-availability.ts';
import {drawStyleCategory,DRAW_STYLE_CATEGORIES} from '../src/ui/designator-draw-styles.ts';
import {pictoArtwork,pictoSvg} from '../src/ui/picto-artwork.ts';
import type {World,Tile} from '../src/sim/types.ts';

const at=(w:World,x:number,z:number)=>z*w.width+x;
const ore=(w:World,x:number,z:number,kind:Tile['ore']='steel')=>w.tiles[at(w,x,z)]={terrain:'rock',stone:'granite',ore:kind};
const order=(w:World,x=11,z=11)=>applyCommand(w,{type:'area',action:'mine-vein',from:{x,z},to:{x,z}});
const jobs=(w:World)=>w.jobs.filter(j=>j.mineVein).map(j=>[j.x,j.z]);

it('marks exact same ore by cardinal connection, without mining, RNG or diagonal leakage',()=>{
 const w=miningCamp();ore(w,11,11);ore(w,12,11);ore(w,12,12);ore(w,13,13);ore(w,13,11,'gold');
 w.tiles[at(w,10,11)]={terrain:'rock',stone:'granite'};
 const before=structuredClone(w),q=queryArea(w,{type:'area',action:'mine-vein',from:{x:11,z:11},to:{x:11,z:11}});
 expect(q.ok&&new Set(q.cells)).toEqual(new Set([at(w,11,11),at(w,12,11),at(w,12,12)]));expect(w).toEqual(before);
 expect(order(w).ok).toBe(true);expect(new Set(jobs(w).map(String))).toEqual(new Set(['11,11','12,11','12,12']));
 expect(w.tiles).toEqual(before.tiles);expect(w.rng).toBe(before.rng);expect(w.piles).toEqual([]);
 expect(order(w).ok).toBe(false);expect(order(w,10,11).ok).toBe(false);
 expect(validateWorld(w)).toEqual([]);expect(deserializeWorld(serializeWorld(w))).toEqual(w);
});

it('upgrades an ordinary active Mine in place, keeping its worker, damage and cadence',()=>{
 const w=miningCamp();ore(w,11,11);ore(w,12,11);
 expect(applyCommand(w,{type:'designate',kind:'mine',x:11,z:11}).ok).toBe(true);
 for(let n=0;n<100&&!w.tiles[at(w,11,11)]!.miningDamage;n++)stepWorld(w);
 const job=w.jobs.find(j=>j.kind==='mine')!,p=w.pawns.find(p=>p.jobId===job.id)!;
 expect(p).toBeDefined();const before=structuredClone(job),damage=w.tiles[at(w,11,11)]!.miningDamage;
 expect(order(w).ok).toBe(true);expect(w.jobs.find(j=>j.id===job.id)).toBe(job);expect(job).toEqual({...before,mineVein:true});
 expect(p.jobId).toBe(job.id);expect(w.tiles[at(w,11,11)]!.miningDamage).toBe(damage);
 expect(deserializeWorld(serializeWorld(w))).toEqual(w);
 const checkpoint=deserializeWorld(serializeWorld(w));stepWorld(w,8);stepWorld(checkpoint,8);expect(checkpoint).toEqual(w);
 expect(applyCommand(w,{type:'cancel-job',jobId:job.id}).ok).toBe(true);expect(w.jobs.filter(j=>j.kind==='mine')).toHaveLength(0);
 expect(p.jobId).toBeNull();expect(w.tiles[at(w,11,11)]!.miningDamage).toBeGreaterThanOrEqual(damage!);expect(validateWorld(w)).toEqual([]);
});

it('a real miner walks to touch before damage and finishes the existing Mine job into an owned product',()=>{
 const w=miningCamp();ore(w,14,12);const t=w.tiles[at(w,14,12)]!;t.miningDamage=rockMaxHP(t)-PICK_DAMAGE;t.miningYield=t.miningDamage/rockMaxHP(t);
 expect(order(w,14,12).ok).toBe(true);stepWorld(w);expect(w.tiles[at(w,14,12)]!.terrain).toBe('rock');
 let steps=0;while(w.tiles[at(w,14,12)]!.terrain==='rock'&&steps++<150)stepWorld(w);
 expect(steps).toBeLessThan(150);expect(w.tiles[at(w,14,12)]!.terrain).toBe('rough-stone');
 expect(w.piles.some(p=>p.item==='steel'&&p.owner.type==='ground'&&p.owner.x===14&&p.owner.z===12)).toBe(true);
 expect(w.jobs.filter(j=>j.kind==='mine')).toHaveLength(0);expect(validateWorld(w)).toEqual([]);
});

it('after the final physical hit, actual fog revelation extends from eight roots but floods cardinally',()=>{
 const w=miningCamp(),p=w.pawns[0]!;
 // Explicitly prepared local fog owner for this isolated mining/reveal hook.
 // Whole-world geographic generation and save validation have their own suite.
 w.site={...w.site,revision:3} as World['site'];w.exploration={revision:1};
 for(let z=0;z<w.height;z++)w.tiles[at(w,11,z)]={terrain:'rock',stone:'granite',fogged:true};
 for(let z=0;z<w.height;z++)for(let x=12;x<w.width;x++)w.tiles[at(w,x,z)]={terrain:'grass',fogged:true};
 ore(w,11,12);ore(w,12,12);ore(w,12,13);ore(w,12,11,'gold');
 w.tiles[at(w,12,12)]!.fogged=true;w.tiles[at(w,12,13)]!.fogged=true;w.tiles[at(w,12,11)]!.fogged=true;
 expect(order(w,11,12).ok).toBe(true);expect(jobs(w)).toEqual([[11,12]]);
 const job=w.jobs.find(j=>j.mineVein)!,t=w.tiles[at(w,11,12)]!;
 t.miningDamage=rockMaxHP(t)-PICK_DAMAGE;t.miningYield=t.miningDamage/rockMaxHP(t);job.status='active';job.reservedBy=p.id;p.jobId=job.id;
 let done=false;for(let n=0;n<100&&!done;n++){w.tick++;done=advanceMining(w,p,job);}
 expect(done).toBe(true);expect(w.tiles[at(w,12,12)]!.fogged).toBeUndefined();expect(w.tiles[at(w,12,13)]!.fogged).toBeUndefined();
 expect(jobs(w)).toContainEqual([12,12]);expect(jobs(w)).toContainEqual([12,13]);expect(jobs(w)).not.toContainEqual([12,11]);
});

it('cancel removes only the surviving same-ore connected component and bulk commands do not retain stale IDs',()=>{
 const w=miningCamp();for(const [x,z]of [[11,11],[12,11],[13,11],[14,12]])ore(w,x!,z!);
 expect(order(w).ok).toBe(true);expect(order(w,14,12).ok).toBe(true);
 // Explicitly prepared excavated gap: those are two surviving components.
 w.tiles[at(w,12,11)]={terrain:'rough-stone',stone:'granite'};w.jobs=w.jobs.filter(j=>j.x!==12||j.z!==11);
 const commands=nativeBulkOrderCommands(w,'mine-vein');expect(commands).toHaveLength(3);
 expect(applyCommand(w,{type:'area',action:'cancel',from:{x:11,z:11},to:{x:11,z:11}}).ok).toBe(true);
 expect(jobs(w)).toEqual([[13,11],[14,12]]);
 for(const command of nativeBulkOrderCommands(w,'mine-vein'))expect(applyCommand(w,command).ok).toBe(true);
 expect(jobs(w)).toEqual([]);
 const connected=miningCamp();ore(connected,11,11);ore(connected,12,11);order(connected);
 expect(nativeBulkOrderCommands(connected,'cancel')).toHaveLength(1);
});

it('rejects future, malformed, hidden or misplaced flags at original and nested save boundaries',()=>{
 const w=miningCamp();ore(w,11,11);order(w);const job=w.jobs.find(j=>j.mineVein)!;
 expect(validateMineVein437(w,437)).toEqual([]);expect(validateMineVein437(w,436)).not.toEqual([]);
 for(const value of [undefined,false,1,'true']){
  const bad=structuredClone(w);(bad.jobs[0] as unknown as Record<string,unknown>).mineVein=value;
  expect(validateMineVein437(bad,437)).not.toEqual([]);expect(validMineVeinTransport437({worldMaps:{maps:[{map:{jobs:bad.jobs}}]}},436)).toBe(false);
 }
 const misplaced=structuredClone(w);misplaced.jobs[0]!.kind='chop';expect(validateMineVein437(misplaced,437)).not.toEqual([]);
 const getter={kind:'mine'};Object.defineProperty(getter,'mineVein',{enumerable:true,get(){throw Error('Getter invoked');}});
 expect(validMineVeinTransport437({jobs:[getter]},437)).toBe(false);
 expect(validMineVeinTransport437({jobs:[job]},437)).toBe(true);
 const old={...w,schemaVersion:436} as unknown as World;expect(queryMineVeinArea437(old,{type:'area',action:'mine-vein',from:{x:11,z:11},to:{x:11,z:11}}).ok).toBe(false);
 const noOre=structuredClone(w);delete noOre.tiles[at(w,11,11)]!.ore;expect(validateMineVein437(noOre,437)).not.toEqual([]);
});

it('exposes an authored distinct SVG and the Core filled draw style category from schema437',()=>{
 const w=miningCamp();expect(architectToolAvailable(w,'mine-vein')).toBe(true);expect(architectToolAvailable({...w,schemaVersion:436} as unknown as World,'mine-vein')).toBe(false);
 expect(DRAW_STYLE_CATEGORIES[drawStyleCategory('mine-vein')!]).toEqual(['rectangle','oval']);
 expect(pictoArtwork('mine-vein')!.strokes[0]!.points).not.toEqual(pictoArtwork('mine')!.strokes[0]!.points);
 expect(readFileSync('public/assets/ui/elsewhere/pictograms-20261107/mine-vein.svg','utf8')).toBe(pictoSvg('mine-vein')+'\n');
});
