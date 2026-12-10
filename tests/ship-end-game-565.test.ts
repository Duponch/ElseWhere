import {expect,test} from 'vitest';
import {declaredReadyShip298} from './helpers/declared-ready-ship298.ts';
import {deconstructionCamp} from './scenarios/deconstruction.ts';
import {shipLaunchFailReasons565} from '../src/sim/ship-launch-reasons-565.ts';
import {readShipReactorStart275} from '../src/sim/ship-reactor-runtime-275.ts';
import {shipCreditsStory565} from '../src/sim/ship-credits-565.ts';
import {launchedShipTales565,reactorReadyLetters565} from '../src/sim/ship-end-letters-565.ts';
import {groupCaravanUnitMass256} from '../src/sim/group-caravan-mass-256.ts';
import {commercialItemMassGrams} from '../src/sim/commercial-mass.ts';
import {authorAccepted565,releaseUnavailableBoundWork565} from '../src/sim/absent-author-565.ts';
import {heldPawnLaterKeys565} from '../src/sim/held-pawn-keys-565.ts';
import {groupTouch565} from '../src/sim/group-touch-565.ts';
import {shipReactorThreatScale565,advanceShipReactorThreats275,shipReactorCycleHits275,shipReactorGenerationInterval275} from '../src/sim/ship-reactor-threats-275.ts';
import {validateShipReactorThreats275} from '../src/sim/ship-reactor-threat-save-275.ts';
import {enableRaids,advanceRaids} from '../src/sim/raids.ts';
import {validateRaids} from '../src/sim/raid-save.ts';
import {validateWorld,serializeWorld,deserializeWorld} from '../src/sim/serialization.ts';
import {startingPawn} from '../src/sim/starting-pawns.ts';
import {SCHEMA_VERSION,type World,type Structure} from '../src/sim/types.ts';
import {generateForeignWorldFactions256,completeWorldFactionRegistry256} from '../src/sim/world-faction-generation.ts';
import {WorldGenerationRandom} from '../src/sim/world-generation-random.ts';
import {defaultWorldGenerationSettings} from '../src/sim/world-generation-settings.ts';
import {initialWorldPawns256} from '../src/sim/world-pawn-state-256.ts';
import {raidFamilyOfFaction331} from '../src/sim/raid-factions-331.ts';
import {ordinaryMapProfile565,nomadicMineableFactor565} from '../src/sim/game-profile.ts';
import type {SettlementTile} from '../src/sim/world-settlement-placement.ts';

function whole(w:World){expect(validateWorld(w)).toEqual([]);const text=serializeWorld(w),copy=deserializeWorld(text);expect(validateWorld(copy)).toEqual([]);expect(serializeWorld(copy)).toBe(text);return copy;}

test('launch fail reasons follow Core order: missing parts by RequiredParts, then reactors, then the empty caskets',()=>{
 const f=declaredReadyShip298(),w=f.world;
 expect(SCHEMA_VERSION).toBeGreaterThanOrEqual(565);
 expect(shipLaunchFailReasons565(w,f.computer.id)).toEqual([]);
 f.reactor.shipReactor275={...f.reactor.shipReactor275!,state:'starting'};
 w.structures=w.structures.filter(s=>s.id!==f.sensors.id&&s.id!==f.engines[2]!.id);
 const occupant=f.casket.shipCryptosleep277.occupant;f.casket.shipCryptosleep277={...f.casket.shipCryptosleep277,occupant:null,items:[]};
 const reasons=shipLaunchFailReasons565(w,f.computer.id);
 expect(reasons[0]).toMatch(/Moteurs/);expect(reasons[1]).toMatch(/capteurs/);
 expect(reasons[2]).toBe('Réacteur stellaire pas encore prêt.');expect(reasons[3]).toBe('Aucun caisson spatial occupé.');
 expect(reasons).toHaveLength(4);
 expect(occupant?.kind).toBe('human');
});

test('the computer core offers the same reactor startup as the reactor itself (ShipStartupGizmos)',()=>{
 const f=declaredReadyShip298(),w=f.world;
 delete (f.reactor as Partial<Structure>).shipReactor275;
 const fromReactor=readShipReactorStart275(w,f.reactor.id),fromComputer=readShipReactorStart275(w,f.computer.id);
 expect(fromReactor).toEqual({ok:true,reactorIds:[f.reactor.id]});expect(fromComputer).toEqual(fromReactor);
 expect(readShipReactorStart275(w,f.sensors.id).ok).toBe(false);
});

test('a reactor whose startup ends sends one Core PositiveEvent letter aimed at it',()=>{
 const f=declaredReadyShip298(),w=f.world,letters=w.letters352?.archive.length??0;
 reactorReadyLetters565(w,[f.reactor.id]);
 const entries=w.letters352!.archive;expect(entries.length).toBe(letters+1);
 expect(entries.at(-1)).toMatchObject({cls:'positive',title:'Réacteur prêt'});
 whole(w);
});

test('credits name every escaped occupant, the colonists left behind and, in memory, the dead ones; tales follow each casket',()=>{
 const f=declaredReadyShip298(),w=f.world;
 const stay=startingPawn(w.nextId++,'Restée',3,3,0,30,w.seed,w.tick,w.schemaVersion),gone=startingPawn(w.nextId++,'Disparue',4,3,0,30,w.seed,w.tick,w.schemaVersion);
 gone.state='dead';w.pawns.push(stay,gone);
 const story=shipCreditsStory565(w as never,f.parts);
 expect(story.leftBehind).toEqual(['Restée']);expect(story.remembered).toEqual(['Disparue']);expect(story.others).toEqual([]);
 const before=w.history407?.tales.length??0;launchedShipTales565(w,f.parts);
 const tales=w.history407!.tales.slice(before);expect(tales).toHaveLength(1);
 expect(tales[0]).toMatchObject({def:'LaunchedShip',actors:[{name:'Voyageuse déclarée',kind:'Human'}]});
});

test('every carried thing has a caravan mass from 565: the Core statistic replaces the missing family entry',()=>{
 const item='luciferium' as never;
 expect(groupCaravanUnitMass256(item,false,564)).toBeUndefined();
 expect(groupCaravanUnitMass256(item,false,565)).toBe(commercialItemMassGrams(item,565));
 expect(groupCaravanUnitMass256(item,false,565)).toBeGreaterThan(0);
});

test('an absent work author stays a valid saved reference and an unavailable author releases the bill (BoundWorker)',()=>{
 const w=deconstructionCamp(2);
 expect(authorAccepted565(w,w.nextId+5,565)).toBe(false);
 expect(authorAccepted565(w,w.nextId-1,565)).toBe(true);expect(authorAccepted565(w,w.nextId-1,564)).toBe(w.pawns.some(p=>p.id===w.nextId-1));
 const author=w.pawns[0]!,bill={id:77} as never;
 w.piles.push({id:w.nextId++,item:'apparel-tshirt',quantity:1,x:author.x,z:author.z,owner:{type:'ground'},unfinished:{recipe:'tshirt',authorId:author.id,progress:10,parts:[],billId:77}} as never);
 author.state='downed';releaseUnavailableBoundWork565(w,bill);
 expect((w.piles.at(-1) as {unfinished:{billId?:number}}).unfinished.billId).toBeUndefined();
});

test('away and lost humans keep their reading policy and married name keys',()=>{
 expect(heldPawnLaterKeys565(505)).toEqual([]);expect(heldPawnLaterKeys565(559)).toEqual(['marriageName506']);
 expect(heldPawnLaterKeys565(560)).toEqual(['marriageName506','readingPolicy560']);
});

test('caravan loading touches a pile across a corner like Core PathEndMode.Touch, only from 565',()=>{
 const w=deconstructionCamp(2),pawn=w.pawns[0]!,target={x:pawn.x+1,z:pawn.z+1};
 for(const cell of [{x:pawn.x+1,z:pawn.z},{x:pawn.x,z:pawn.z+1},target])w.tiles[cell.z*w.width+cell.x]={terrain:'grass'} as never;
 w.structures=w.structures.filter(s=>!(s.x===pawn.x+1&&s.z===pawn.z)&&!(s.x===pawn.x&&s.z===pawn.z+1));
 w.schemaVersion=564 as never;expect(groupTouch565(w,pawn,target)).toBe(false);
 w.schemaVersion=SCHEMA_VERSION;expect(groupTouch565(w,pawn,target)).toBe(true);
});

function factionCamp(){
 const w=deconstructionCamp(2);
 const tiles:readonly SettlementTile[]=Array.from({length:128},(_,i)=>({biome:'temperate-forest',hilliness:'flat',neighbours:[(i+127)%128,(i+1)%128]}));
 const foreign=generateForeignWorldFactions256({version:w.schemaVersion,tick:w.tick,tiles,selection:defaultWorldGenerationSettings().factions,population:3,nextFactionId:1,nextSettlementId:1,nextThingId:w.nextId,random:new WorldGenerationRandom(718)});
 if(!foreign.ok)throw Error(foreign.reason);
 const completed=completeWorldFactionRegistry256({version:w.schemaVersion,draft:foreign.draft,playerDef:'PlayerColony',name:'Colonie de contrôle',postWorldRandom:new WorldGenerationRandom(991)});
 if(!completed.ok)throw Error(completed.reason);
 w.worldFactions=completed.registry;w.worldPawns=initialWorldPawns256(w.tick*10);w.nextId=foreign.nextThingId;
 return w;
}
function firstDue(w:World){
 const owner=w.shipReactorThreats275!;
 for(let cycle=0;cycle<32;cycle++)for(const hit of shipReactorCycleHits275(owner.seed,cycle,shipReactorThreatScale565(w))){const core=(shipReactorGenerationInterval275(owner.generationAtCore)+cycle*90+hit)*1000;if(core>owner.adoptedAtCore)return core;}
 throw Error('no opportunity');
}

test('a beacon raid at 565 is an ordinary raid of a hostile faction with its strategy and arrival, and saves',()=>{
 const families=new Set<string>();let ended=0;
 for(let seed=0;seed<6;seed++){
  const w=factionCamp();w.seed=(w.seed+seed*7919)>>>0;enableRaids(w);w.tick=1;advanceShipReactorThreats275(w,true);
  const owner=w.shipReactorThreats275!;expect(shipReactorThreatScale565(w)).toBeGreaterThan(0);
  w.tick=firstDue(w)/10;advanceShipReactorThreats275(w,true);
  const event=owner.recent.at(-1)!;expect(event.points).toBeGreaterThanOrEqual(500);
  if(event.result!=='failed'){
   const r=w.raids!,groups=[r.active,...r.extraActive261??[],r.mechActive,...r.extraMechActive261??[]].filter(g=>g!==undefined) as {id:number;arrival333?:unknown;shipReactor275?:{factionId:number|null};composition?:{group331?:string}}[];
   const group=groups.find(g=>g.id===event.raidId)!;expect(group.shipReactor275?.factionId).toBe(r.lastFaction331);
   expect(raidFamilyOfFaction331(w,group.shipReactor275!.factionId!)).toBeDefined();families.add(String(raidFamilyOfFaction331(w,group.shipReactor275!.factionId!)));
   // Schema 568: the finished raid keeps its faction roster, and the
   // retained outcome reads back (it was refused, the Yes siege save died).
   if(group.composition?.group331){
    const members=(group as unknown as {members:number[]}).members;
    for(const p of w.pawns)if(members.includes(p.id))p.state='downed';
    advanceRaids(w);
    const last=r.last as unknown as {id:number;shipReactor275?:unknown;composition?:{group331?:string}};
    expect(last.id).toBe(group.id);expect(last.shipReactor275).toBeDefined();expect(last.composition?.group331).toBe(group.composition.group331);
    ended++;
   }
  }
  expect(validateShipReactorThreats275(w)).toEqual([]);expect(validateRaids(w,w.schemaVersion,new Set())).toEqual([]);
  const cold=JSON.parse(JSON.stringify(w)) as World;expect(validateShipReactorThreats275(cold)).toEqual([]);expect(validateRaids(cold,cold.schemaVersion,new Set())).toEqual([]);
 }
 expect(families.size).toBeGreaterThan(0);expect(ended).toBeGreaterThan(0);
});

test('without a faction registry the beacon keeps its historical pirate raid',()=>{
 const w=deconstructionCamp(2);enableRaids(w);w.tick=1;advanceShipReactorThreats275(w,true);
 w.tick=firstDue(w)/10;advanceShipReactorThreats275(w,true);
 const event=w.shipReactorThreats275!.recent.at(-1)!;expect(event.result).not.toBe('failed');
 expect(w.raids!.lastFaction331).toBeUndefined();
 expect(validateShipReactorThreats275(w)).toEqual([]);expect(validateRaids(w,w.schemaVersion,new Set())).toEqual([]);
});

test('camps, battlefields and quest maps are generated under every admitted ordinary profile, with the Core nomadic mineable factor',()=>{
 const profile=(storyteller:'cassandra-partial'|'phoebe-partial'|'tutor',difficulty:'adventure-story'|'community-builder'|'strive-to-survive')=>({revision:1 as const,storyteller,difficulty,saveMode:'reloadable' as const});
 expect(ordinaryMapProfile565(profile('cassandra-partial','adventure-story'))).toBe(true);
 expect(ordinaryMapProfile565(profile('phoebe-partial','community-builder'))).toBe(true);
 expect(ordinaryMapProfile565(profile('cassandra-partial','strive-to-survive'))).toBe(true);
 expect(ordinaryMapProfile565(profile('tutor','community-builder'))).toBe(false);
 expect(ordinaryMapProfile565(undefined)).toBe(false);
 expect(nomadicMineableFactor565(profile('phoebe-partial','community-builder'))).toBe(.75);
 expect(nomadicMineableFactor565(profile('cassandra-partial','adventure-story'))).toBe(.5);
 expect(nomadicMineableFactor565(profile('cassandra-partial','strive-to-survive'))).toBe(.5);
});
