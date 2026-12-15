import {readFileSync} from 'node:fs';
import {describe,expect,it} from 'vitest';
import {convertRwsSave} from '../src/import/rimworld/convert.ts';
import {readRwsSave} from '../src/import/rimworld/rws-save.ts';
import {BUILDING_MAP} from '../src/import/rimworld/map-buildings.ts';
import {ANCIENT_RUINS_630,ANCIENT_ACTIVE_KINDS_630} from '../src/sim/ancient-decor-data-628.ts';
import {footprintCells} from '../src/sim/definitions.ts';
import {serializeWorld,deserializeWorld,validateWorld} from '../src/sim/serialization.ts';
import {structureMaxHp} from '../src/sim/thing-damage.ts';

const fixture=readFileSync('tests/fixtures/rws/petite-colonie.rws','utf8');
const item=(def:string,id:number,stack:number,extra='')=>`<li Class="ThingWithComps"><def>${def}</def><id>${def}${id}</id><stackCount>${stack}</stackCount>${extra}</li>`;
/** Hand-written fragment: a sealed crate with three kinds of contents, a known empty one, a burning node and an idle one. */
const thing=(def:string,id:number,x:number,z:number,rot:number,extra='')=>`<thing Class="Building"><def>${def}</def><id>${def}${id}</id><map>0</map><pos>(${x}, 0, ${z})</pos><rot>${rot}</rot>${extra}</thing>`;
const fragment=[
  thing('AncientHermeticCrate',1,12,2,0,`<health>250</health><contentsKnown>False</contentsKnown><innerContainer><innerList>${item('Steel',11,75)}${item('ComponentIndustrial',12,12)}${item('Gold',13,30)}${item('Pistol',14,1)}${item('NoSuchThing',15,3)}</innerList></innerContainer>`),
  thing('AncientHermeticCrate',2,16,2,0,'<health>200</health><contentsKnown>True</contentsKnown><innerContainer><innerList /></innerContainer>'),
  thing('AncientFuelNode',3,19,6,0,'<health>35</health><wickStarted>True</wickStarted><wickTicksLeft>200</wickTicksLeft>'),
  thing('AncientFuelNode',4,19,9,0,'<health>50</health>'),
].join('\n');
const text=fixture.replace('<things>','<things>'+fragment);

describe('Importing the hermetic crate and the fuel node of a RimWorld save',()=>{
  it('maps both Defs to their kinds and Core footprint',()=>{
    for(const k of ANCIENT_ACTIVE_KINDS_630){const f=ANCIENT_RUINS_630[k];expect(BUILDING_MAP[f.def],f.def).toEqual({to:{kind:k,size:[f.width,f.depth]}});}
  });
  it('keeps the contents, the known flag, the hit points and the burning wick, and reports what a crate cannot hold',()=>{
    const conversion=convertRwsSave(readRwsSave(text),{planet:false}),w=conversion.world;
    const crates=w.structures.filter(s=>s.kind==='ancient-hermetic-crate'),nodes=w.structures.filter(s=>s.kind==='ancient-fuel-node');
    expect(crates).toHaveLength(2);expect(nodes).toHaveLength(2);
    const sealed=crates.find(s=>s.crate630!.items.length)!,empty=crates.find(s=>!s.crate630!.items.length)!;
    expect(sealed.crate630!.contentsKnown).toBe(false);expect(sealed.damage).toBeUndefined();
    const held=sealed.crate630!.items.map(i=>[i.item,i.quantity]);
    expect(held).toEqual([['steel',75],['component',12],['gold',30]]);
    expect(new Set(sealed.crate630!.items.map(i=>i.id)).size).toBe(sealed.crate630!.items.length);
    for(const i of sealed.crate630!.items)expect(i.id).toBeLessThan(w.nextId);
    expect(empty.crate630).toEqual({contentsKnown:true,items:[]});expect(empty.damage).toBe(50);
    expect(footprintCells(sealed)).toHaveLength(2);
    const burning=nodes.find(s=>s.fuelWick630)!,idle=nodes.find(s=>!s.fuelWick630)!;
    expect(burning.damage).toBe(15);expect(structureMaxHp(burning)).toBe(50);
    expect(burning.fuelWick630!.endCore-burning.fuelWick630!.startedAtCore).toBe(480);expect(burning.fuelWick630!.endCore-w.tick*10).toBe(200);
    expect(idle.fuelWick630).toBeUndefined();expect(idle.damage).toBeUndefined();
    const notes=JSON.stringify([...conversion.notes.tallies.values()].flatMap(v=>[...v.values()]));
    expect(notes).toContain('Pistol');expect(notes).toContain('NoSuchThing');
    expect(validateWorld(w)).toEqual([]);expect(serializeWorld(deserializeWorld(serializeWorld(w)))).toBe(serializeWorld(w));
  });
});
