import {expect,test} from 'vitest';
import {drawCouncilmanAge523,generateCouncilmanLeader523,WORLD_COUNCILMAN_BIRTH_SCHEMA_523} from '../src/sim/world-faction-leader-birth-523.ts';
import {drawStartingSolidBio487} from '../src/sim/starting-solid-bio-487.ts';
import {startingNameContext,type StartingSolidBio487} from '../src/sim/starting-name-bank.ts';
import {initialStartingNameState490} from '../src/sim/starting-solid-name-490.ts';
import {WorldGenerationRandom} from '../src/sim/world-generation-random.ts';
import {generateForeignWorldFactions256,completeWorldFactionRegistry256} from '../src/sim/world-faction-generation.ts';
import {defaultWorldGenerationSettings} from '../src/sim/world-generation-settings.ts';
import {validateWorldFactionRegistry256} from '../src/sim/world-faction-save.ts';
import {nativeHumanBiologicalCore256} from '../src/sim/native-human-identity-256.ts';
import {APPAREL} from '../src/sim/apparel-rules.ts';
import {handMadeStartingNames} from './helpers/hand-made-starting-names.ts';
import type {SettlementTile} from '../src/sim/world-settlement-placement.ts';
import type {WorldFactionInstance256} from '../src/sim/world-faction-state.ts';

const version=WORLD_COUNCILMAN_BIRTH_SCHEMA_523;
const leaderBio:StartingSolidBio487={childhood:'NathanCustomChildhood',adulthood:'NathanCustomAdulthood',gender:'either',rare:false,pirateKing:true,name:{first:'Anda',nick:'Tal',last:'Dun'}};

test('a faction leader consumes the chance draw and still attempts only eligible leader biographies',()=>{
 const common={...leaderBio,pirateKing:false},bank={...handMadeStartingNames(),solidBios487:[common,leaderBio]};
 const names=startingNameContext(bank,[],[]),calls:string[]=[];
 let at=0;
 const random={value:()=>{calls.push('value');return .9;},integer:(min:number,max:number)=>{calls.push('proposal');return min+at++%(max-min);},float:(_lo:number,hi:number)=>{calls.push('reservoir');return hi;}};
 expect(drawStartingSolidBio487(random,'lost-tribe','female',names,undefined,undefined,{factionLeader:true})).toEqual(leaderBio);
 expect(calls.slice(0,2)).toEqual(['value','value']);expect(calls.filter(call=>call==='proposal')).toHaveLength(20);
 expect(calls.filter(call=>call==='reservoir')).toHaveLength(9);
 const disabled={...leaderBio,childhood:'ForestChild83' as const};
 const constrained=startingNameContext({...bank,solidBios487:[disabled]},[],[]);
 expect(drawStartingSolidBio487(random,'lost-tribe','female',constrained,undefined,undefined,{factionLeader:true,requiredWorkTags:['intellectual']})).toBeUndefined();
 const playerCalls:string[]=[];
 expect(drawStartingSolidBio487({...random,value:()=>{playerCalls.push('value');return .9;}},'lost-tribe','female',names)).toBeUndefined();
 expect(playerCalls).toEqual(['value']);
});

test('the councilman retries biological ages below thirty before drawing chronological cryptosleep',()=>{
 const values=[0,0,4000,0],bounds:number[][]=[];
 const age=drawCouncilmanAge523({float:(min,max)=>{bounds.push([min,max]);return values.shift()!;},value:()=>.99,integer:()=>{throw Error('No cryptosleep was selected');}});
 expect(bounds).toHaveLength(4);expect(bounds[0]).toEqual(bounds[2]);
 expect(age.biologicalCore).toBeGreaterThanOrEqual(30*3600000);expect(age.chronologicalCore).toBe(age.biologicalCore);
});

test('a real councilman birth keeps identity, adult biography, skills and owned full-condition gear on one stream',()=>{
 const bank=handMadeStartingNames(),names=startingNameContext(bank,[],[],[],initialStartingNameState490(bank));
 const faction:WorldFactionInstance256={id:1,def:'OutlanderCivil',hidden:false,name:'Voisins préparés',randomKey:1,colorFromSpectrum:.2,leaderOwnerId:null};
 const make=()=>generateCouncilmanLeader523({faction,nextId:100,tick:0,random:new WorldGenerationRandom(4242),names,people:[],hostile:()=>false});
 const first=make(),second=make(),pawn=first.owner.pawn;
 expect(first).toEqual(second);expect(pawn.id).toBe(100);expect(nativeHumanBiologicalCore256(pawn)).toBeGreaterThanOrEqual(30*3600000);
 expect(pawn.background?.adulthood).toBeDefined();expect(pawn.skills.shooting.level).toBeGreaterThanOrEqual(0);
 const wearing=first.owner.items.filter(pile=>pile.owner.type==='apparel');
 expect(wearing.some(pile=>pile.item.endsWith('-bowler-hat'))).toBe(true);
 expect(wearing.every(pile=>pile.apparel!.hitPoints===APPAREL[pile.item as keyof typeof APPAREL].hitPoints)).toBe(true);
 expect(wearing.every(pile=>['normal','good','excellent'].includes(pile.apparel!.quality))).toBe(true);
 expect(first.owner.items.some(pile=>pile.owner.type==='inventory')).toBe(true);
 expect(first.owner.items.every(pile=>'pawnId'in pile.owner&&pile.owner.pawnId===pawn.id&&pile.id>pawn.id&&pile.id<first.nextId)).toBe(true);
});

test('step500 binds the born councilmen and allocated possessions while historical generation keeps empty gear',()=>{
 const tiles:readonly SettlementTile[]=Array.from({length:400},(_,i)=>({biome:'temperate-forest',hilliness:'flat',neighbours:[(i+399)%400,(i+1)%400]}));
 const input={tick:0,tiles,selection:defaultWorldGenerationSettings().factions,population:3 as const,nextFactionId:1,nextSettlementId:1,nextThingId:1000,leaderNames523:handMadeStartingNames()};
 const adapted:string[]=[];
 const native=generateForeignWorldFactions256({...input,version,random:new WorldGenerationRandom(4242),onLeaderAdaptation523:(_f,_kind,reasons)=>adapted.push(...reasons)});
 const historical=generateForeignWorldFactions256({...input,version:version-1,random:new WorldGenerationRandom(4242)});
 if(!native.ok||!historical.ok)throw Error('A generation fixture could not create its factions');
 const completed=completeWorldFactionRegistry256({version,draft:native.draft,playerDef:'PlayerColony',name:'Colonie témoin',postWorldRandom:new WorldGenerationRandom(4242)});
 if(!completed.ok)throw Error(completed.reason);
 expect(validateWorldFactionRegistry256(completed.registry,version,{present:true,tick:0,width:20,height:20,nextId:native.nextThingId,tileCount:tiles.length,postIds:new Set(),knownHumanIds:new Set(),occupiedThingIds:new Set()})).toEqual([]);
 expect(native.draft.leaders.filter(row=>row.pawn.nativeHuman)).toHaveLength(2);
 expect(historical.draft.leaders.every(row=>!row.pawn.nativeHuman&&row.items.length===0)).toBe(true);
 expect(native.nextThingId).toBeGreaterThan(historical.nextThingId);
 expect(adapted.some(reason=>reason.includes('PawnKind'))).toBe(true);
});
