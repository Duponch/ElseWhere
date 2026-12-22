import {afterEach,expect,test,vi} from 'vitest';
import {createWorld} from '../src/sim/index.ts';
import {crashlandedProfile} from '../src/sim/game-profile.ts';
import * as profile from '../src/sim/game-profile.ts';
import * as geography from '../src/sim/planet-geography-256.ts';
import {generatePlanet,planetHomeInput} from '../src/sim/planet-generation.ts';
import {initialWorldRegistry,worldGroupContext} from '../src/sim/world-map-context.ts';
import {advanceCaravanDiseases657,caravanDiseaseStream657,CARAVAN_DISEASE_MTB_FACTOR_657} from '../src/sim/caravan-diseases-657.ts';
import {BIOME_DISEASE_FACTS_256} from '../src/sim/biome-disease-facts-256.ts';
import {FLU_CHECK_INTERVAL,FLU_FIRST_CHECK} from '../src/sim/flu-incidents.ts';
import {TICKS_PER_DAY,type Pawn,type World} from '../src/sim/types.ts';
import type {AwayGroup} from '../src/sim/group-capture.ts';
import type {WildAnimal} from '../src/sim/wildlife-state.ts';

afterEach(()=>vi.restoreAllMocks());
/** Declared fixture: two colonists of a small colony travel through a temperate
 * forest, one stays home. The planet is only asked for the biome of a tile. */
function caravan():{w:World;g:AwayGroup;home:Pawn} {
  const w=createWorld(438,20,20);w.gameProfile=crashlandedProfile();
  w.planet=generatePlanet(438,planetHomeInput(w),w.tick);initialWorldRegistry(w);
  (w.planet as {revision:number}).revision=3;
  vi.spyOn(geography,'planetTile').mockReturnValue({biome:'temperate-forest'} as never);
  const members=w.pawns.splice(0,2),g={id:900,phase:'travelling',tile:5,members,items:[],packed:[],lastPersonalTick:w.tick} as unknown as AwayGroup;
  w.worldGroups!.groups.push({originMapId:w.worldMaps!.sites[0]!.id,localMapId:null,context:{},state:g} as never);
  expect(worldGroupContext(w,900)).toBeDefined();
  return {w,g,home:w.pawns[0]!};
}
const at=(w:World,g:AwayGroup,tick:number):void=>{w.tick=tick;g.lastPersonalTick=tick;advanceCaravanDiseases657(w);};
const ill=(p:{health?:Pawn['health']}):boolean=>!!p.health&&(!!p.health.flu?.severity||Object.values(p.health.immuneDiseases??{}).some(d=>!!d?.severity)||!!p.health.parasites306||!!p.health.mechanites307||(p.health.injuries?.length??0)>0||Object.keys(p.health).some(k=>/organDecay/.test(k)));

test('a caravan falls ill on the biome’s calendar, four times rarer than a map',()=>{
  const {w,g,home}=caravan();
  expect(CARAVAN_DISEASE_MTB_FACTOR_657).toBe(4);
  vi.spyOn(profile,'diseaseIntervalFactor382').mockReturnValue(.01);
  const rng=w.rng,mtb=BIOME_DISEASE_FACTS_256['temperate-forest'].mtbDays*4*.01,checks=12_000;
  // Nothing before day nine, nor between two boundaries.
  for(let tick=FLU_CHECK_INTERVAL;tick<FLU_FIRST_CHECK;tick+=FLU_CHECK_INTERVAL)at(w,g,tick);
  at(w,g,FLU_FIRST_CHECK+1);expect(g.members.some(ill)).toBe(false);
  let struck=0;
  for(let n=0;n<checks;n++){at(w,g,FLU_FIRST_CHECK+n*FLU_CHECK_INTERVAL);if(g.members.some(ill)){struck++;for(const p of g.members)delete p.health;}}
  const expected=checks*(1-Math.exp(-FLU_CHECK_INTERVAL/(mtb*TICKS_PER_DAY)));
  expect(struck).toBeGreaterThan(expected*.75);expect(struck).toBeLessThan(expected*1.25);
  expect(ill(home)).toBe(false);expect(w.rng).toBe(rng);
});

test('the sick are named in a letter without a place on any map, and their file starts now',()=>{
  const {w,g}=caravan();vi.spyOn(profile,'diseaseIntervalFactor382').mockReturnValue(.01);
  let tick=FLU_FIRST_CHECK;while(!g.members.some(ill)){at(w,g,tick);tick+=FLU_CHECK_INTERVAL;}
  const sick=g.members.filter(ill),letter=w.letters352!.archive.at(-1) as {cls:string;text:string;targets:unknown[];mapId?:number};
  // Two people: 20 to 50 % is one of them.
  expect(sick).toHaveLength(1);expect(sick[0]!.health!.tick).toBe(w.tick);
  expect(letter.cls).toBe('negative');expect(letter.targets).toEqual([]);expect(letter.mapId).toBeUndefined();expect(letter.text).toContain(sick[0]!.name);
  expect(w.worldGroups!.events.at(-1)!.message).toContain(sick[0]!.name);
});

test('the animals of the caravan have their own draw: flu or plague',()=>{
  const {w,g}=caravan();vi.spyOn(profile,'diseaseIntervalFactor382').mockReturnValue(.01);
  const animals=[1,2,3].map(id=>({id:950+id,species:'muffalo',sex:'female',ageTicks:4*TICKS_PER_DAY*60,state:'idle',food:80})) as unknown as WildAnimal[];
  (g as {animalOwners?:unknown}).animalOwners={revision:1,members:animals,origins:[],order:[]};
  const kinds=new Set<string>();
  for(let n=0;n<12_000&&kinds.size<2;n++){at(w,g,FLU_FIRST_CHECK+n*FLU_CHECK_INTERVAL);for(const a of animals){for(const [k,d] of Object.entries(a.health?.immuneDiseases??{}))if(d?.severity)kinds.add(k);delete a.health;}}
  expect([...kinds].sort()).toEqual(['animal-flu','animal-plague']);
});

test('no caravan disease in the tutorial, without diseases, or for a caravan standing on a site map',()=>{
  const {w,g}=caravan();vi.spyOn(profile,'diseaseIntervalFactor382').mockReturnValue(.0001);
  w.worldGroups!.groups[0]!.localMapId=3;at(w,g,FLU_FIRST_CHECK);expect(g.members.some(ill)).toBe(false);
  w.worldGroups!.groups[0]!.localMapId=null;const off=vi.spyOn(profile,'diseasesDisabled646').mockReturnValue(true);
  at(w,g,FLU_FIRST_CHECK);expect(g.members.some(ill)).toBe(false);off.mockReturnValue(false);
  const tutor=vi.spyOn(profile,'storytellerIncidents347').mockReturnValue(false);at(w,g,FLU_FIRST_CHECK);expect(g.members.some(ill)).toBe(false);
  tutor.mockReturnValue(true);at(w,g,FLU_FIRST_CHECK);expect(g.members.some(ill)).toBe(true);
});

test('neighbouring caravans and boundaries have unrelated streams',()=>{
  const seen=new Set<number>();for(let t=0;t<100;t++)for(let id=1;id<=20;id++)seen.add(caravanDiseaseStream657(42,54_000+t*100,id,7).rng);
  expect(seen.size).toBe(2000);
});
