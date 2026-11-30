import {describe,expect,it} from 'vitest';
import {createWorld,deserializeWorld,serializeWorld} from '../src/sim/index.ts';
import {addMaterial} from '../src/sim/materials.ts';
import {APPAREL} from '../src/sim/apparel-definitions.ts';
import {APPAREL_CARGO,apparelAppearance} from '../src/render/character-apparel.ts';
import {itemCargoKind} from '../src/render/item-presentation.ts';
import {pileFlammability} from '../src/sim/thing-damage-rules.ts';
import {pawnGender350,psychicDroneThought350} from '../src/sim/mood-pool-350.ts';
import {startingPossessions370} from '../src/sim/starting-possessions-370.ts';
import {tradeCatalogueEntry} from '../src/sim/trade-catalogue.ts';
import {validApparelShape} from '../src/sim/apparel-save.ts';

describe('Core psychic foil helmet',()=>{
  it('uses the Core apparel stats and reduces a psychic wave only while worn',()=>{
    const world=createWorld(314,16,16),pawn=world.pawns[0]!,item='psychic-foil-helmet';
    const gender=pawnGender350(pawn,world);
    if(gender==='none')throw new Error('Expected generated gender');
    const storedIncidents=world.miscIncidents;
    world.miscIncidents={...world.miscIncidents!,psychic350:{kind:'drone',gender,level:'extreme',startCore:0,endCore:60000}};
    pawn.traits=['psychically-sensitive'];
    expect(psychicDroneThought350(world,pawn)?.offset).toBeCloseTo(-56);
    addMaterial(world,'apparel',1,{type:'apparel',pawnId:pawn.id},item);
    const pile=world.piles.find(p=>p.item===item)!;
    expect(APPAREL[item]).toMatchObject({hitPoints:80,equipTicks:9,coldInsulation:2,heatInsulation:1,ratings:{sharp:.09,blunt:.09,heat:.27}});
    expect(tradeCatalogueEntry(item)?.baseMarketValue).toBe(250);
    expect(pileFlammability(pile)).toBe(.4);
    expect(validApparelShape({...pile},407)).toBe(false);
    expect(apparelAppearance([pile])).toMatchObject({helmet:true,hatColor383:APPAREL[item].color,reconHelmet:false});
    expect(APPAREL_CARGO[item]).toBe(itemCargoKind('flak-helmet'));
    expect(psychicDroneThought350(world,pawn)?.offset).toBeCloseTo(-20);
    pile.owner={type:'inventory',pawnId:pawn.id};
    expect(psychicDroneThought350(world,pawn)?.offset).toBeCloseTo(-56);
    if(storedIncidents)world.miscIncidents=storedIncidents;
    else delete world.miscIncidents;
    expect(deserializeWorld(serializeWorld(world)).piles).toContainEqual(pile);
  });

  it('rolls the Core psychic trait possession only for new 408 starting candidates',()=>{
    const descriptor={serial:1,generation:0},pawn={traits:['psychically-hypersensitive'] as const};
    const hits=Array.from({length:400},(_,seed)=>startingPossessions370(seed,descriptor,{traits:[...pawn.traits]},408))
      .filter(ps=>ps.some(p=>p.item==='psychic-foil-helmet')).length;
    expect(hits/400).toBeCloseTo(.25,1);
    expect(startingPossessions370(42,descriptor,{traits:[...pawn.traits]},407)).toEqual([]);
  });
});
