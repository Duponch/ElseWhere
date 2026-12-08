import {structureMaxHp} from './thing-damage-rules.ts';
import {isSculptureKind,isSculptureMaterial,sculptureMaxHitPoints} from './furniture-stats.ts';
import {CORE_HIT_POINTS_SCHEMA_555} from './core-hit-points-555.ts';

/** Migration 554 → 555. Core's five-point quantum lowers a few stuffed maxima
 * by one to three points (a granite door 272 → 270, a limestone bed 217 → 215).
 * Every building record carrying damage, wherever it is held (map, minified,
 * caravans, departures, trade lines, abandoned maps), keeps at least one hit
 * point: its damage is bounded below the new maximum. Nothing else changes. */
export function boundDamageToCoreHitPoints555(input:unknown):void {
  const stack:unknown[]=[input];
  while(stack.length){
    const node=stack.pop();
    if(node===null||typeof node!=='object')continue;
    if(Array.isArray(node)){for(const v of node)if(v!==null&&typeof v==='object')stack.push(v);continue;}
    const o=node as Record<string,unknown>;
    for(const k in o){const v=o[k];if(v!==null&&typeof v==='object')stack.push(v);}
    const damage=o.damage;
    if(typeof o.kind!=='string'||typeof o.material!=='string'||typeof damage!=='number'||!Number.isSafeInteger(damage)||damage<1)continue;
    const max=(version:number)=>isSculptureKind(o.kind)&&isSculptureMaterial(o.material)?sculptureMaxHitPoints(o.kind,o.material,version)
      :structureMaxHp(o as Parameters<typeof structureMaxHp>[0],version);
    let before:number,after:number;
    try{before=max(CORE_HIT_POINTS_SCHEMA_555-1);after=max(CORE_HIT_POINTS_SCHEMA_555);}catch{continue;}
    if(Number.isSafeInteger(after)&&after>1&&after<before&&damage>=after)o.damage=after-1;
  }
}
