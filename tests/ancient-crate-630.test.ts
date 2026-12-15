import {describe,expect,it} from 'vitest';
import {ANCIENT_RUINS_630,ANCIENT_RUIN_KINDS_630,ANCIENT_ACTIVE_KINDS_630,isAncientDecor628,isAncientRuin630,ancientRuinSince630,decorTable628} from '../src/sim/ancient-decor-data-628.ts';
import {createAncientCrate630,planAncientCrateRelease630,ancientCrateStandCells630,ANCIENT_CRATE_OPEN_CORE_630,ANCIENT_CRATE_GLOW_630,validateAncientCrates630,type AncientCrate630} from '../src/sim/ancient-crate-630.ts';
import {STRUCTURE_DEFINITIONS,footprintCells} from '../src/sim/definitions.ts';
import {START_STRUCTURE_PHYSICS_256} from '../src/sim/player-start-physics-256.ts';
import {FURNITURE_TRAVEL} from '../src/sim/furniture-travel.ts';
import {structureMaxHp,damageStructure} from '../src/sim/thing-damage.ts';
import {buildingLabels} from '../src/ui/building-labels.ts';
import {validConstructionMaterial,constructionRecipe} from '../src/sim/construction-materials.ts';
import {applyCommand,stepWorld,serializeWorld,deserializeWorld,validateWorld} from '../src/sim/index.ts';
import {lightSources} from '../src/sim/light-sources.ts';
import {queryOrderOptions} from '../src/sim/player-orders.ts';
import {ITEM_DEFINITIONS} from '../src/sim/items.ts';
import {addMaterial} from '../src/sim/materials.ts';
import {SnapshotEncoder,SnapshotDecoder} from '../src/bridge/snapshots.ts';
import {deconstructionCamp} from './scenarios/deconstruction.ts';
import {asOldSchema} from './scenarios/old-schema.ts';
import type {World} from '../src/sim/types.ts';

const facts=ANCIENT_RUINS_630['ancient-hermetic-crate'];
const crateFixture=(items:{item:keyof typeof ITEM_DEFINITIONS;quantity:number}[]=[{item:'gold',quantity:30},{item:'component',quantity:12}],known=false,x=16,z=16)=>{
  const w=deconstructionCamp(1,40);delete w.home;
  const stacks=items.map(i=>({id:w.nextId++,item:i.item as never,quantity:i.quantity}));
  const s=createAncientCrate630(w.nextId++,x,z,0,stacks,known);w.structures.push(s);
  return {w,s,stacks};
};
const openOrder=(w:World,s:AncientCrate630)=>applyCommand(w,{type:'order-open-casket',pawnId:w.pawns[0]!.id,casketId:s.id});

describe('Core definition of AncientHermeticCrate',()=>{
  it('is a ruin kind of schema 630 that the 628 set does not hold',()=>{
    expect(ANCIENT_ACTIVE_KINDS_630).toEqual(['ancient-hermetic-crate','ancient-fuel-node']);
    expect(ANCIENT_RUIN_KINDS_630).toHaveLength(68);
    expect(isAncientDecor628('ancient-hermetic-crate')).toBe(false);expect(isAncientRuin630('ancient-hermetic-crate')).toBe(true);
    expect([ancientRuinSince630('ancient-hermetic-crate'),ancientRuinSince630('ancient-tank')]).toEqual([630,628]);
    expect(decorTable628(f=>f.def)['ancient-hermetic-crate']).toBe('AncientHermeticCrate');
  });
  it('reads size, hit points, cover, flammability, path cost, work and claim from the Def',()=>{
    expect([facts.def,facts.width,facts.depth,facts.hitPoints,facts.fill,facts.flammability,facts.pathCost,facts.impassable,facts.rotatable,facts.deconstructible,facts.claimable,facts.coreWork])
      .toEqual(['AncientHermeticCrate',1,2,250,.4,0,50,false,true,true,true,1000]);
    expect(ANCIENT_CRATE_OPEN_CORE_630).toBe(100);expect(ANCIENT_CRATE_GLOW_630).toEqual({radius:3,red:239,green:133,blue:50});
  });
  it('reaches every table of the game with the same facts',()=>{
    const k='ancient-hermetic-crate' as const,def=STRUCTURE_DEFINITIONS[k],phys=START_STRUCTURE_PHYSICS_256[k];
    expect([def.id,def.width,def.depth,def.blocksMovement]).toEqual([k,1,2,false]);
    expect([phys.defId,phys.passability,phys.edifice]).toEqual(['AncientHermeticCrate',1,true]);
    expect(FURNITURE_TRAVEL[k]).toEqual({delay:5,stand:false,repeat:true});expect(structureMaxHp({kind:k})).toBe(250);
    expect(buildingLabels[k]).toBe('Caisse hermétique ancienne');
    expect(validConstructionMaterial(k,undefined,630)).toBe(true);expect(validConstructionMaterial(k,undefined,629)).toBe(false);
    expect(constructionRecipe({kind:k})).toEqual({ingredients:[],work:100,coreWork:1000});
  });
});

describe('Opening the crate',()=>{
  it('is offered as an order, with the work of Building_Crate.OpenTicks and the contents on the ground afterwards',()=>{
    const {w,s,stacks}=crateFixture();
    const options=queryOrderOptions(w,w.pawns[0]!.id,{x:s.x,z:s.z},false);
    expect(options.find(o=>o.openCasketId===s.id)).toMatchObject({label:'Ouvrir la caisse hermétique',enabled:true});
    expect(openOrder(w,s)).toEqual({ok:true});
    expect(w.pawns[0]!.openCasket).toMatchObject({casketId:s.id,phase:'approach',progressCore:0});
    // One crate cannot be opened by two orders; another colonist is told it is reserved.
    let contactTicks=0;
    for(let n=0;n<600&&s.crate630.items.length;n++){stepWorld(w);if(w.pawns[0]!.openCasket?.phase==='opening'||w.pawns[0]!.openCasket&&w.pawns[0]!.openCasket.progressCore>0)contactTicks++;}
    expect(s.crate630.items).toEqual([]);expect(s.crate630.contentsKnown).toBe(true);expect(w.pawns[0]!.openCasket).toBeUndefined();
    // 100 Core ticks of contact are ten Elsewhere ticks.
    expect(contactTicks).toBeGreaterThanOrEqual(9);expect(contactTicks).toBeLessThanOrEqual(10);
    expect(w.structures).toContain(s);
    for(const stack of stacks){const pile=w.piles.find(p=>p.id===stack.id);expect(pile).toMatchObject({item:stack.item,quantity:stack.quantity,owner:{type:'ground'}});
      const cell=pile!.owner as {x:number;z:number};expect(footprintCells(s).some(c=>c.x===cell.x&&c.z===cell.z)).toBe(false);}
    expect(new Set(w.piles.map(p=>{const o=p.owner as {x:number;z:number};return `${o.x},${o.z}`;})).size).toBe(w.piles.length);
    expect(w.events.some(e=>e.message.includes('ouvre une caisse hermétique ancienne'))).toBe(true);
    expect(validateWorld(w)).toEqual([]);
  });
  it('works from any free side of the footprint, the nearest to the colonist',()=>{
    const {w,s}=crateFixture();const sides=ancientCrateStandCells630(w,s);
    expect(sides.length).toBe(6);for(const c of sides)expect(footprintCells(s).some(f=>f.x===c.x&&f.z===c.z)).toBe(false);
    w.pawns[0]!.x=s.x+4;w.pawns[0]!.z=s.z;expect(openOrder(w,s).ok).toBe(true);
    for(let n=0;n<400&&s.crate630.items.length;n++)stepWorld(w);expect(s.crate630.items).toEqual([]);
  });
  it('keeps what finds no free cell and may be opened again',()=>{
    const {w,s,stacks}=crateFixture([{item:'gold',quantity:30}]);
    // Wall in the whole neighbourhood so no cell qualifies.
    const plan=planAncientCrateRelease630(w,s);expect(plan.ok&&plan.moved).toBe(1);
    for(let x=0;x<40;x++)for(let z=0;z<40;z++)if(!footprintCells(s).some(c=>c.x===x&&c.z===z)&&Math.abs(x-16)<=13&&Math.abs(z-16)<=13)w.structures.push({id:w.nextId++,kind:'wall',x,z,orientation:0,footprint:'standard',material:'wood'} as never);
    const blocked=planAncientCrateRelease630(w,s);expect(blocked.ok&&blocked.moved).toBe(0);
    expect(queryOrderOptions(w,w.pawns[0]!.id,{x:s.x,z:s.z},false).find(o=>o.openCasketId===s.id)?.enabled).toBe(false);
    expect(s.crate630.items).toEqual(stacks);
  });
  it('is refused with nothing to give and with a reserved crate',()=>{
    const empty=crateFixture([],true);expect(openOrder(empty.w,empty.s).ok).toBe(false);
    const {w,s}=crateFixture();expect(openOrder(w,s).ok).toBe(true);
    const second=structuredClone(w.pawns[0]!);second.id=w.nextId++;second.x=10;second.z=10;delete second.openCasket;w.pawns.push(second);
    expect(applyCommand(w,{type:'order-open-casket',pawnId:second.id,casketId:s.id}).ok).toBe(false);
  });
  it('refuses to claim a sealed crate and lets a known one be claimed, as Building_Casket.ClaimableBy',()=>{
    const {w,s}=crateFixture();w.worldFactions={revision:1,contentModel:'original-faction-content-v1',generatedAt:0,playerFactionId:17,nextFactionId:18,nextSettlementId:1,
      factions:[{id:17,def:'PlayerColony',hidden:false,name:'Préparation',randomKey:1,colorFromSpectrum:.5,leaderOwnerId:null}],relations:[],settlements:[],leaders:[]} as never;
    expect(applyCommand(w,{type:'claim-road-prop',structureId:s.id}).ok).toBe(false);
    expect(applyCommand(w,{type:'designate',kind:'deconstruct',x:s.x,z:s.z}).ok).toBe(false);
    s.crate630.contentsKnown=true;s.crate630.items=[];
    expect(applyCommand(w,{type:'claim-road-prop',structureId:s.id}).ok).toBe(true);expect(s.factionId).toBe(17);
  });
});

describe('Light, destruction and deconstruction',()=>{
  it('glows with radius 3 while it holds something and goes dark once emptied',()=>{
    const {w,s}=crateFixture();
    const cell=s.z*w.width+s.x;expect(lightSources(w,false).find(l=>l.cell===cell)).toMatchObject({radius:3,red:239,green:133,blue:50});
    s.crate630.items=[];expect(lightSources(w,false).find(l=>l.cell===cell)).toBeUndefined();
  });
  it('drops what it holds near itself when it is shot to pieces, and nothing is lost to the colony ledger',()=>{
    const {w,s}=crateFixture();const before=structuredClone(w.destroyed);
    expect(damageStructure(w,s,249,'bullet')).toBe(true);expect(w.structures).toContain(s);
    expect(damageStructure(w,s,1,'bullet')).toBe(true);expect(w.structures).not.toContain(s);
    expect(w.piles.filter(p=>p.item==='gold').reduce((n,p)=>n+p.quantity,0)).toBe(30);expect(w.piles.filter(p=>p.item==='component').reduce((n,p)=>n+p.quantity,0)).toBe(12);
    expect(w.destroyed?.lost??{}).toEqual(before?.lost??{});
    expect(validateWorld(w)).toEqual([]);
  });
  it('is taken apart with what it kept, as Building_Casket.Destroy drops it, but never while sealed',()=>{
    const sealed=crateFixture();sealed.w.home=[sealed.s.z*sealed.w.width+sealed.s.x];
    expect(applyCommand(sealed.w,{type:'designate',kind:'deconstruct',x:sealed.s.x,z:sealed.s.z}).ok).toBe(false);
    const {w,s}=crateFixture([{item:'gold',quantity:30},{item:'component',quantity:12}],true);w.home=[s.z*w.width+s.x];
    expect(applyCommand(w,{type:'designate',kind:'deconstruct',x:s.x,z:s.z}).ok).toBe(true);
    const held=(item:string)=>w.piles.filter(p=>p.item===item).reduce((n,p)=>n+p.quantity,0),gold=held('gold'),parts=held('component');
    for(let n=0;n<2000&&w.structures.includes(s);n++)stepWorld(w);
    expect(w.structures).not.toContain(s);expect(held('gold')-gold).toBe(30);expect(held('component')-parts).toBe(12);expect(validateWorld(w)).toEqual([]);
  });
  it('is deconstructed with no refund once emptied, and stops whoever was opening it',()=>{
    const {w,s}=crateFixture([],true);w.home=[s.z*w.width+s.x];
    expect(applyCommand(w,{type:'designate',kind:'deconstruct',x:s.x,z:s.z}).ok).toBe(true);
    const stock=structuredClone(w.stock);
    for(let n=0;n<2000&&w.structures.includes(s);n++)stepWorld(w);
    expect(w.structures).not.toContain(s);expect(w.stock).toEqual(stock);expect(validateWorld(w)).toEqual([]);
    // An order in progress dies with its crate.
    const live=crateFixture();expect(openOrder(live.w,live.s).ok).toBe(true);
    expect(damageStructure(live.w,live.s,250,'bullet')).toBe(true);expect(live.w.pawns[0]!.openCasket).toBeUndefined();expect(validateWorld(live.w)).toEqual([]);
  });
});

describe('Strict save',()=>{
  it('round-trips a sealed crate, an opened one and an order in progress byte for byte',()=>{
    const sealed=crateFixture();const text=serializeWorld(sealed.w);expect(validateWorld(JSON.parse(text))).toEqual([]);expect(serializeWorld(deserializeWorld(text))).toBe(text);
    const mid=crateFixture();openOrder(mid.w,mid.s);for(let n=0;n<4&&!mid.w.pawns[0]!.openCasket?.progressCore;n++)stepWorld(mid.w);
    for(let n=0;n<60&&!(mid.w.pawns[0]!.openCasket?.progressCore);n++)stepWorld(mid.w);
    expect(mid.w.pawns[0]!.openCasket?.progressCore).toBeGreaterThan(0);
    const midText=serializeWorld(mid.w);expect(serializeWorld(deserializeWorld(midText))).toBe(midText);
    const loaded=deserializeWorld(midText);for(let n=0;n<400&&loaded.structures.find(t=>t.id===mid.s.id)!.crate630!.items.length;n++)stepWorld(loaded);
    expect(loaded.structures.find(t=>t.id===mid.s.id)!.crate630!.items).toEqual([]);
    const opened=crateFixture();for(let n=0;n<1;n++)openOrder(opened.w,opened.s);for(let n=0;n<600&&opened.s.crate630.items.length;n++)stepWorld(opened.w);
    const openedText=serializeWorld(opened.w);expect(serializeWorld(deserializeWorld(openedText))).toBe(openedText);
  });
  const edit=(change:(o:Record<string,unknown>,s:Record<string,unknown>,w:World)=>void,version?:number)=>{
    const {w}=crateFixture();addMaterial(w,'steel',5,{type:'ground',x:3,z:3},'steel');const o=JSON.parse(serializeWorld(w)) as Record<string,unknown>;
    const s=(o.structures as Record<string,unknown>[]).find(t=>t.kind==='ancient-hermetic-crate')!;change(o,s,w);if(version!==undefined)o.schemaVersion=version;return validateWorld(o);
  };
  it('refuses forged contents',()=>{
    const forged:[string,(o:Record<string,unknown>,s:Record<string,unknown>)=>void][]=[
      ['no crate field',(_,s)=>{delete s.crate630;}],
      ['an extra key',(_,s)=>{(s.crate630 as Record<string,unknown>).note=1;}],
      ['no known flag',(_,s)=>{delete (s.crate630 as Record<string,unknown>).contentsKnown;}],
      ['a known flag that is not a boolean',(_,s)=>{(s.crate630 as Record<string,unknown>).contentsKnown=1;}],
      ['an item over its stack',(_,s)=>{((s.crate630 as {items:{quantity:number}[]}).items[0]!).quantity=ITEM_DEFINITIONS.gold.stackLimit+1;}],
      ['a zero quantity',(_,s)=>{((s.crate630 as {items:{quantity:number}[]}).items[0]!).quantity=0;}],
      ['an unknown item',(_,s)=>{((s.crate630 as {items:{item:string}[]}).items[0]!).item='nothing';}],
      ['a corpse inside',(_,s)=>{((s.crate630 as {items:{item:string}[]}).items[0]!).item='human-corpse';}],
      ['an identity from the future',(o,s)=>{((s.crate630 as {items:{id:number}[]}).items[0]!).id=(o.nextId as number)+5;}],
      ['a duplicate identity',(_,s)=>{const items=(s.crate630 as {items:{id:number}[]}).items;items[1]!.id=items[0]!.id;}],
      ['an identity taken by a pile',(o,s)=>{(o.piles as {id:number}[])[0]!.id=((s.crate630 as {items:{id:number}[]}).items[0]!).id;}],
      ['an extra key on an item',(_,s)=>{((s.crate630 as {items:Record<string,unknown>[]}).items[0]!).forbidden=true;}],
      ['the field on a lamp',(o)=>{(o.structures as Record<string,unknown>[]).push({id:9999,kind:'wall',x:1,z:1,orientation:0,footprint:'standard',crate630:{contentsKnown:true,items:[]}});}],
    ];
    for(const [name,change] of forged)expect(edit(change,undefined).length,name).toBeGreaterThan(0);
    expect(edit(()=>{})).toEqual([]);
  });
  it('reaches the main thread through the snapshot codec as it is emptied, and a forged content is refused there',()=>{
    const {w,s}=crateFixture(),enc=new SnapshotEncoder(),dec=new SnapshotDecoder();
    expect(dec.adopt(structuredClone(enc.encode(w,0,0))).status).toBe('applied');
    expect(openOrder(w,s).ok).toBe(true);for(let n=0;n<400&&s.crate630.items.length;n++)stepWorld(w);
    const next=dec.adopt(structuredClone(enc.encode(w,0,0)));expect(next.status,JSON.stringify(next)).toBe('applied');
    if(next.status!=='applied')throw Error('Crate delta refused');
    expect(next.world.structures.find(t=>t.id===s.id)?.crate630).toEqual({contentsKnown:true,items:[]});
    const prior=JSON.stringify(next.world),checkpoint=structuredClone(enc.encode(w,0,0,true));if(checkpoint.kind!=='checkpoint')throw Error('Expected actual checkpoint');
    checkpoint.world.structures.find(t=>t.id===s.id)!.crate630!.items.push({id:w.nextId+9,item:'gold',quantity:1});
    expect(dec.adopt(checkpoint).status).toBe('resync');expect(JSON.stringify(next.world)).toBe(prior);
  });
  it('refuses the crate in a save older than 630, and asOldSchema removes it together with its order',()=>{
    const {w,s}=crateFixture();openOrder(w,s);const raw=serializeWorld(w);
    const relabelled=JSON.parse(raw) as Record<string,unknown>;relabelled.schemaVersion=629;
    expect(()=>deserializeWorld(JSON.stringify(relabelled))).toThrow(/Invalid version629 save/);
    const cleaned=asOldSchema(raw,629);const migrated=deserializeWorld(cleaned);
    expect(migrated.schemaVersion).toBeGreaterThanOrEqual(630);expect(migrated.structures.some(t=>t.kind==='ancient-hermetic-crate')).toBe(false);
    expect(migrated.pawns.every(p=>!p.openCasket)).toBe(true);expect(validateWorld(migrated)).toEqual([]);
    expect(validateAncientCrates630({structures:w.structures,nextId:w.nextId},629)).not.toEqual([]);
  });
});
