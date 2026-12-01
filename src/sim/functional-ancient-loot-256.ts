/** Original playable ancient loot v1. This prospective table is deliberately
 * distinct from the preserved Core loot table and its dependency STOPs. */
import {ARCHOTECH_PARTS_411,isArchotechPart411,type ArchotechPart411} from './archotech-parts-411.ts';
import {ULTRATECH_ARTIFACTS_411,type UltratechArtifact411} from './ultratech-artifacts-411.ts';
import {ITEM_DEFINITIONS} from './items.ts';
import {RESURRECTION_FACTS_417,RESURRECTION_SERUM_417} from './resurrection-content-417.ts';
import {WorldGenerationRandom} from './world-generation-random.ts';
import type {AncientTempleLootThing256,AncientTempleLootBlocked256} from './ancient-temple-loot-256.ts';
import {ANCIENT_TEMPLE_MISC_DEFS_256,ANCIENT_TEMPLE_LOOT_OPTIONS_256,ANCIENT_TEMPLE_SUPPORTED_LOOT_256} from './ancient-temple-loot-data-256.ts';

export const FUNCTIONAL_ANCIENT_LOOT_256='playable-ancient-loot-v1' as const;
export const PLAYABLE_ANCIENT_LOOT_OPTIONS_256=Object.freeze([
 Object.freeze({kind:'advanced-components' as const,item:'advanced-component' as const,min:1,max:4,chance:Math.fround(.35),marketValue:200}),
 Object.freeze({kind:'ultratech-medicine' as const,item:'glitterworld-medicine' as const,min:2,max:8,chance:Math.fround(.35),marketValue:50}),
 Object.freeze({kind:'gold' as const,item:'gold' as const,min:20,max:50,chance:Math.fround(.5),marketValue:10}),
 Object.freeze({kind:'plasteel' as const,item:'plasteel' as const,min:30,max:60,chance:Math.fround(.5),marketValue:9}),
]);
const mappedMisc411:Readonly<Record<string,UltratechArtifact411|ArchotechPart411>>={
 TechprofSubpersonaCore:'techprof-subpersona-core',MechSerumHealer:'healer-mech-serum',
 ArchotechEye:'archotech-eye',ArchotechArm:'archotech-arm',ArchotechLeg:'archotech-leg',
};
export interface PlayableAncientLootReady256 {
 status:'ready';fromNextId:number;nextId:number;things:AncientTempleLootThing256[];spawnOrder:AncientTempleLootThing256[];
 optionOrder:(typeof PLAYABLE_ANCIENT_LOOT_OPTIONS_256[number]['kind']|'luciferium'|'misc')[];
}
/** One real750 stream, one shuffle, one admission draw per ORIGINAL option.
 * All-false is a legitimate empty result, never a forced minimum or reroll. */
export function generatePlayableAncientLoot256(fromNextId:number,random:WorldGenerationRandom,version=397):PlayableAncientLootReady256|AncientTempleLootBlocked256 {
 if(!(random instanceof WorldGenerationRandom)||!Number.isSafeInteger(fromNextId)||fromNextId<1)throw Error('Actual playable ancient loot allocator/stream required');
 const options=[...PLAYABLE_ANCIENT_LOOT_OPTIONS_256],things:AncientTempleLootThing256[]=[],values=new Map<number,number>();let nextId=fromNextId;
 for(let i=options.length-1;i>0;i--){const j=random.integer(0,i+1);[options[i],options[j]]=[options[j]!,options[i]!];}
 for(const option of options){
  if(random.value()>=option.chance)continue;
  const quantity=random.integer(option.min,option.max+1),definition=ITEM_DEFINITIONS[option.item];
  if(quantity>definition.stackLimit)throw Error('Original playable loot exceeds the actual item stack limit');
  if(!Number.isSafeInteger(nextId+1))return {status:'blocked',producer:'namespace',reason:'Actual playable loot Thing identity exhausted',fromNextId,nextId,random:random.state};
  const thing:AncientTempleLootThing256={id:nextId++,kind:definition.kind,item:option.item,quantity};things.push(thing);values.set(thing.id,option.marketValue*quantity);
 }
 const optionOrder:PlayableAncientLootReady256['optionOrder']=options.map(o=>o.kind);
 if(version>=398){
  optionOrder.push('luciferium');
  const chance=ANCIENT_TEMPLE_LOOT_OPTIONS_256.find(option=>option.kind==='luciferium')!.chance;
  if(random.value()<chance){
   const {item,min,max,marketValue}=ANCIENT_TEMPLE_SUPPORTED_LOOT_256.luciferium;
   const quantity=random.integer(min,max+1);
   random.integer(0,1); // Core's singleton stack-count selection.
   if(!Number.isSafeInteger(nextId+1))return {status:'blocked',producer:'namespace',reason:'Luciferium loot identity exhausted',fromNextId,nextId,random:random.state};
   things.push({id:nextId,kind:ITEM_DEFINITIONS[item].kind,item,quantity});values.set(nextId++,marketValue*quantity);
  }
 }
 if(version>=411){
  optionOrder.push('misc');
  const chance=ANCIENT_TEMPLE_LOOT_OPTIONS_256.find(option=>option.kind==='misc')!.chance;
  if(random.value()<chance){
   const def=ANCIENT_TEMPLE_MISC_DEFS_256[random.integer(0,ANCIENT_TEMPLE_MISC_DEFS_256.length)]!;
   const item=version>=417&&def==='MechSerumResurrector'?RESURRECTION_SERUM_417:mappedMisc411[def];
   if(item){
    if(!Number.isSafeInteger(nextId+1))return {status:'blocked',producer:'namespace',reason:'Ultratech loot identity exhausted',fromNextId,nextId,random:random.state};
    things.push({id:nextId,kind:ITEM_DEFINITIONS[item].kind,item,quantity:1});
    values.set(nextId++,item===RESURRECTION_SERUM_417?RESURRECTION_FACTS_417.market:isArchotechPart411(item)?ARCHOTECH_PARTS_411[item].market:ULTRATECH_ARTIFACTS_411[item].market);
   }
  }
 }
 // This table defines stable decreasing-value order, then the existing LIFO
 // placement. It does not claim Mono ArraySortHelper tie/PRNG equivalence.
 const spawnOrder=[...things].sort((a,b)=>values.get(b.id)!-values.get(a.id)!).reverse();
 return {status:'ready',fromNextId,nextId,things,spawnOrder,optionOrder};
}
