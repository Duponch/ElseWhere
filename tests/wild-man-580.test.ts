import {expect,test} from 'vitest';
import {resolveWildMan470,wildHumanSeasonTemperature470} from '../src/sim/wild-man-470.ts';
import {createGeographicSiteClimate256,TICKS_PER_YEAR} from '../src/sim/site-climate.ts';
import {serializeWorld,deserializeWorld,validateWorld} from '../src/sim/serialization.ts';
import {applyCommand,stepWorld} from '../src/sim/engine.ts';
import {partMissing} from '../src/sim/injury-state.ts';
import {malariaGeographicCamp454} from './scenarios/malaria-geography-v454.ts';
import {asNumberOnly,asOldSchema} from './scenarios/old-schema.ts';
import {SCHEMA_VERSION,type Pawn,type World} from '../src/sim/types.ts';

/** Same declared season as the 470 incident test: only the initial civil
 * calendar of the real geographic owner is chosen, no day is played. */
function warmSeason(w:World):void {
 if(w.planet?.revision!==3||!w.worldMaps||w.climate?.revision!==4)throw Error('Missing actual geographic season owner');
 const origin=w.worldMaps.calendarOrigin;
 for(let offset=0;offset<TICKS_PER_YEAR;offset+=250){
  w.worldMaps.calendarOrigin=origin+offset;
  w.climate=createGeographicSiteClimate256(w.planet,w.climate.tileId,{tick:w.tick,calendarOrigin:w.worldMaps.calendarOrigin,schemaVersion:w.schemaVersion});
  const temperature=wildHumanSeasonTemperature470(w);
  if(temperature>16&&temperature<26)return;
 }
 throw Error('Actual tile has no comfortable season');
}
const setVersion=(w:World,v:number)=>{(w as {schemaVersion:number}).schemaVersion=v;};
/** The first Value of the wild man's private stream (seed ^ 0x0580a11d). */
const firstValue=(seed:number)=>{let x=(seed^0x0580a11d)>>>0||1;x^=x<<13;x^=x>>>17;x^=x<<5;return Math.fround((x>>>0)/4294967296);};
/** GenerateTechHediffsFor of WildMan: money 50~50 draws nothing, then
 * Rand.Value > techHediffsChance (0.03) returns. */
const implanted=(seed:number)=>firstValue(seed)<=Math.fround(.03);
const WOOD=['peg-leg','wooden-hand','wooden-foot'];

let base:World|undefined;
function camp(version:number=SCHEMA_VERSION):World {
 if(!base){base=malariaGeographicCamp454('temperate-forest',1).w;warmSeason(base);}
 const w={...structuredClone({...base,planet:undefined}),planet:base.planet} as World;setVersion(w,version);return w;
}
function born(seed:number,version:number=SCHEMA_VERSION):{w:World;p:Pawn} {
 const w=camp(version),ids=new Set(w.pawns.map(p=>p.id));
 expect(resolveWildMan470(w,seed)).toBe(true);
 return {w,p:w.pawns.find(p=>!ids.has(p.id))!};
}
/** Incident seeds are whole 32-bit draws of the storyteller (cassandra-misc). */
const spread=(i:number)=>Math.imul(i,0x9e3779b1)>>>0||1;
const seeds=(want:boolean,n:number)=>{const out:number[]=[];for(let i=1;out.length<n;i++)if(implanted(spread(i))===want)out.push(spread(i));return out;};

test('a wild man draws Core WildMan tech hediffs on its own stream: about 3 % of births, a wooden part (schema 580)',()=>{
 let hits=0;for(let i=1;i<=20000;i++)if(implanted(spread(i)))hits++;
 expect(hits/20000).toBeGreaterThan(.025);expect(hits/20000).toBeLessThan(.035);
 for(const seed of seeds(true,3)){
  const {w,p}=born(seed),parts=p.health?.artificialParts??[];
  expect(parts).toHaveLength(1);expect(WOOD).toContain(parts[0]!.kind);
  // Poor parts replace a healthy limb (Recipe_InstallArtificialBodyPart, 574).
  expect(p.health!.missing.every(m=>m.nonFresh)).toBe(true);
  expect(partMissing(p.health!,parts[0]!.part)).toBe(false);
  // Still naked, without food or weapon.
  expect(w.piles.some(i=>'pawnId' in i.owner&&i.owner.pawnId===p.id)).toBe(false);
  expect(validateWorld(w)).toEqual([]);
 }
 for(const seed of seeds(false,3)){const {p}=born(seed);expect(p.health?.artificialParts??[]).toEqual([]);}
});

test('a 579 world is unchanged: no draw, same incident person',()=>{
 for(const seed of [...seeds(true,2),...seeds(false,2)]){
  const now=born(seed),old=born(seed,579);
  expect(old.p.health?.artificialParts).toBeUndefined();
  const strip=(p:Pawn)=>JSON.stringify({...p,health:undefined,age:undefined});
  expect(strip(now.p)).toBe(strip(old.p));
  // Schema 591: the WildMan kind has no age bounds, so its biological age is
  // kept; its chronological age may count years of cryptosleep (10 %).
  expect(now.p.age!.biologicalTicks).toBe(old.p.age!.biologicalTicks);
  expect(now.p.age!.chronologicalTicks).toBeGreaterThanOrEqual(old.p.age!.chronologicalTicks);
  if(!implanted(seed))expect(JSON.stringify(now.p.health)).toBe(JSON.stringify(old.p.health));
  expect(now.w.nextId).toBe(old.w.nextId);expect(now.w.rng).toEqual(old.w.rng);
 }
});

test('a wild man with a wooden part survives saving and migrates from 579 by its number only',()=>{
 const {w,p}=born(seeds(true,1)[0]!);
 expect(validateWorld(w)).toEqual([]);
 const text=serializeWorld(w),copy=deserializeWorld(text);
 expect(serializeWorld(copy)).toBe(text);
 expect(copy.pawns.find(q=>q.id===p.id)!.health!.artificialParts).toEqual(p.health!.artificialParts);
 // The same person, recorded under 579, is accepted and carried unchanged:
 // the migration from 579 is the number-only one (before 603 the people had
 // no wealth, so both projections count them at zero).
 const migrated=deserializeWorld(asOldSchema(text,579));
 expect(migrated.pawns.find(q=>q.id===p.id)!.health!.artificialParts).toEqual(p.health!.artificialParts);
 expect(serializeWorld(migrated)).toBe(asNumberOnly(text,579));
});

test('taming still works on a wild man with a wooden part',()=>{
 const {w,p}=born(seeds(true,1)[0]!);
 expect(applyCommand(w,{type:'tame-wild-human',pawnId:p.id,enabled:true})).toEqual({ok:true});
 expect((p as Pawn&{wildMan470?:{designated?:boolean}}).wildMan470?.designated).toBe(true);
 for(let i=0;i<60;i++)stepWorld(w);
 expect(w.pawns.some(q=>q.id===p.id)).toBe(true);
 expect(validateWorld(w)).toEqual([]);
});
