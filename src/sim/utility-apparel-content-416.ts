/** Core Apparel_Packs and Apparel_Utility. All four occupy the waist belt layer. */
export const ORBITAL_POWER_BEAM_421='orbital-power-beam-targeter';
export const ORBITAL_BOMBARDMENT_421='orbital-bombardment-targeter';
export const TORNADO_GENERATOR_421='tornado-generator';
export type OrbitalTargeter421=typeof ORBITAL_POWER_BEAM_421|typeof ORBITAL_BOMBARDMENT_421|typeof TORNADO_GENERATOR_421;
export const isOrbitalTargeter421=(item:unknown):item is OrbitalTargeter421=>
  item===ORBITAL_POWER_BEAM_421||item===ORBITAL_BOMBARDMENT_421||item===TORNADO_GENERATOR_421;
export const UTILITY_APPAREL_SCHEMA_416=416;
export const UTILITY_APPAREL_416={
  'firefoam-pack':{label:'Sac de mousse anti-incendie',color:0xaf7655,hp:100,equip:12,mass:3000,charges:1,chemfuel:30,value:151.96},
  'smokepop-belt':{label:'Ceinture fumigène',color:0x85859c,hp:100,equip:12,mass:3000,charges:3,chemfuel:10,value:174.96},
  'psychic-shock-lance':{label:'Lance de choc psychique',color:0x7e9daa,hp:80,equip:6,mass:500,charges:2,value:550},
  [ORBITAL_POWER_BEAM_421]:{label:'Cibleur du rayon orbital',color:0x688d9b,hp:100,equip:10,mass:200,charges:1,value:1200},
  [ORBITAL_BOMBARDMENT_421]:{label:'Cibleur de bombardement orbital',color:0xa38160,hp:100,equip:10,mass:200,charges:1,value:1200},
  [TORNADO_GENERATOR_421]:{label:'Générateur de tornade',color:0x7d8b73,hp:100,equip:10,mass:200,charges:1,value:800},
  'psychic-insanity-lance':{label:'Lance de folie psychique',color:0xb08097,hp:80,equip:6,mass:500,charges:2,value:650},
} as const;
export type UtilityApparel416=keyof typeof UTILITY_APPAREL_416;
export type PackApparel416='firefoam-pack'|'smokepop-belt';
export const UTILITY_ITEMS_416=Object.keys(UTILITY_APPAREL_416) as UtilityApparel416[];
export const isUtilityApparel416=(item:unknown):item is UtilityApparel416=>typeof item==='string'&&Object.hasOwn(UTILITY_APPAREL_416,item);
export const isPackApparel416=(item:unknown):item is PackApparel416=>item==='firefoam-pack'||item==='smokepop-belt';
export const validUtilityApparelCharges416=(item:UtilityApparel416,quality:unknown,charges:unknown):boolean=>
  typeof charges==='number'&&Number.isInteger(charges)&&charges>=0&&charges<=UTILITY_APPAREL_416[item].charges&&
  (isPackApparel416(item)||charges>0&&quality==='normal');
export const isPackRecipe416=(recipe:unknown):recipe is `make-${PackApparel416}`=>recipe==='make-firefoam-pack'||recipe==='make-smokepop-belt';
export const isPackWorkpiece416=(item:unknown):boolean=>item==='unfinished-firefoam-pack'||item==='unfinished-smokepop-belt';
export const PACK_FOAM_REQUIREMENTS_416={steel:20,component:1,chemfuel:30,skill:3} as const;
export const PACK_SMOKE_REQUIREMENTS_416={steel:20,component:1,chemfuel:40,skill:3} as const;
export const PACK_WORK_CORE_416=3600;
export const PACK_RADIUS_416=4.9;
export const PACK_RELOAD_CORE_416=60;
export const LANCE_RANGE_416=41.9;
export const LANCE_WARMUP_CORE_416=132;
export const PSYCHIC_SHOCK_CORE_416=7500;
