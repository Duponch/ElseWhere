import {describe,expect,it,vi} from 'vitest';
import {isAncientDecor628} from '../src/sim/ancient-decor-data-628.ts';
import {footprintCells} from '../src/sim/definitions.ts';
import {validateWorld,serializeWorld,deserializeWorld} from '../src/sim/serialization.ts';
import {generateGeographicWorldDraft256} from '../src/sim/world-geographic-draft.ts';
import {defaultWorldGenerationSettings} from '../src/sim/world-generation-settings.ts';
import {captureGeneratedGeography256} from '../src/sim/world-geography-owner-256.ts';
import {createGeographicNewGame256} from '../src/sim/geographic-new-game-256.ts';
import {ACTUAL_SHRINES_750_256} from '../src/sim/ancient-temple-orchestration-256.ts';
import {createStartingCandidateRoster} from '../src/sim/starting-candidates.ts';
import {startingOriginalRequestFromRoster256} from '../src/sim/starting-original-request-256.ts';
import type {World} from '../src/sim/types.ts';

/** The decor pass can be switched off to build the same map without it. */
const pass=vi.hoisted(()=>({decor:true}));
vi.mock('../src/sim/ancient-decor-generation-628.ts',async(original)=>{
  const real=await original<typeof import('../src/sim/ancient-decor-generation-628.ts')>();
  return {...real,generateAncientDecor628:(...args:Parameters<typeof real.generateAncientDecor628>)=>pass.decor?real.generateAncientDecor628(...args):({roadDebris:0,engineBlocks:0,fenceRuns:0,fenceCells:0,mechWrecks:0,mechParts:0,filth:0})};
});
const decorOf=(w:World)=>w.structures.filter(s=>isAncientDecor628(s.kind));
const drain=<Y,T>(it:Generator<Y,T,void>):T=>{let s=it.next();while(!s.done)s=it.next();return s.value;};
const generate=(tile:number,decor:boolean):World=>{
  pass.decor=decor;
  const draft=drain(generateGeographicWorldDraft256({seed:'Camp2274 preview 256 🌲',settings:{...defaultWorldGenerationSettings(),rainfall:4,temperature:2},tick:0,nextThingId:1,playerDef:'PlayerColony',playerName:'Grottes'}));
  const geography=captureGeneratedGeography256(draft);
  return drain(createGeographicNewGame256({draft,geography,tile,size:200,scenario:'crashlanded',startQuests:true,startingParty:startingOriginalRequestFromRoster256(343017,createStartingCandidateRoster(343017))},{shrines750:ACTUAL_SHRINES_750_256})) as World;
};

/** A real new game: the decor is a late pass, the same planet keeps all the rest. */
describe('New game generation',()=>{
  it('adds decor on top of an unchanged map, replays exactly and saves strictly',()=>{
    const a=generate(99873,true),b=generate(99873,true),base=generate(99873,false);
    const decor=decorOf(a);expect(decor.length).toBeGreaterThan(0);expect(decorOf(base)).toHaveLength(0);
    expect(serializeWorld(b)).toBe(serializeWorld(a));
    const pick=(w:World)=>JSON.stringify({tiles:w.tiles,resources:w.resources,piles:w.piles,pawns:w.pawns,wildlife:w.wildlife,geysers:w.geysers,roofing:w.roofing,rng:w.rng,home:w.home,
      structures:w.structures.filter(s=>!isAncientDecor628(s.kind)),filth:w.filth?.items.filter(f=>f.kind!=='machine-bits'&&f.kind!=='oil-smear'),jobs:w.jobs});
    expect(pick(a)).toBe(pick(base));
    expect(a.nextId).toBeGreaterThan(base.nextId);
    expect(validateWorld(a)).toEqual([]);expect(serializeWorld(deserializeWorld(serializeWorld(a)))).toBe(serializeWorld(a));
    // The ruins stay clear of the colony start and of every other Thing.
    const occupied=new Map<number,string>();
    for(const s of a.structures)for(const c of footprintCells(s)){const key=c.z*a.width+c.x;if(occupied.has(key))throw Error(`Overlap at ${c.x},${c.z}: ${occupied.get(key)} and ${s.kind}`);occupied.set(key,s.kind);}
    for(const r of a.resources)expect(occupied.has(r.z*a.width+r.x)).toBe(false);
  },600000);
});
