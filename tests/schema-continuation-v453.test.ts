import {test,expect} from 'vitest';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {stepWorld} from '../src/sim/engine.ts';
import {deserializeWorld,serializeWorld,validateWorld} from '../src/sim/serialization.ts';
import {EARNED_SHIP_SHA276} from './scenarios/ship-casket-v453.ts';
import {numberOnlyWorld} from './scenarios/old-schema.ts';

const earnedShip=()=>readFileSync(new URL('./fixtures/ship-parts-v452-earned.json',import.meta.url),'utf8');

test('V453 migrates the whole actually earned276 ship by number only',()=>{
 const text=earnedShip();
 expect(createHash('sha256').update(text).digest('hex')).toBe(EARNED_SHIP_SHA276);
 const original=JSON.parse(text),current=deserializeWorld(text);
 expect(original.schemaVersion).toBe(276);
 expect(current).toEqual(numberOnlyWorld(original));expect(validateWorld(current)).toEqual([]);
 expect(serializeWorld(deserializeWorld(serializeWorld(current)))).toBe(serializeWorld(current));
});

test('V453 ordinary active physiology continues equally before any new suspension',()=>{
 const text=earnedShip(),from=JSON.parse(text),current=deserializeWorld(text),reference=numberOnlyWorld(from);
 expect(current.pawns.some(p=>p.id===168)).toBe(true);
 stepWorld(current,80);stepWorld(reference,80);
 expect(current.tick).toBe(from.tick+80);
 expect(serializeWorld(current)).toBe(serializeWorld(reference));
 expect(validateWorld(current)).toEqual([]);
});
