import {expect,test} from 'vitest';
import {applyCommand,createWorld,deserializeWorld,serializeWorld,stepWorld} from '../src/sim/index.ts';
import {newBuildingFuel,FUEL_UNIT_TICKS} from '../src/sim/fuel.ts';
import {addMaterial} from '../src/sim/materials.ts';
import {generatePlanet,planetHomeInput} from '../src/sim/planet-generation.ts';
import {podLauncherPort409} from '../src/sim/transport-pod-content-409.ts';
import {GroupCampaignRuntime256} from '../src/sim/group-campaign-runtime-256.ts';
import {GroupCaravanPhysical256} from '../src/sim/group-caravan-physical-256.ts';
import {createGroupCampaignGeometry256} from '../src/sim/group-campaign-geometry-256.ts';
import {initialWorldRegistry} from '../src/sim/world-map-context.ts';
import {corpsePileMarketValue} from '../src/sim/corpse-market-value.ts';
import {caravanWealthForStoryteller592} from '../src/sim/caravan-threat-points-592.ts';
import {pileMarketValue,tradeRefusal} from '../src/sim/trade-prices.ts';
import {generateVisitorStock} from '../src/sim/trade-stock.ts';
import {SCHEMA_VERSION,type MaterialPile,type Pawn,type Structure} from '../src/sim/types.ts';
import type {AwayGroup} from '../src/sim/group-capture.ts';

/** Schema 624, restes du commerce et des caravanes. Each test locks one of Core's rules. */

const carriedHumanCorpse=(tick:number,items:MaterialPile[]):MaterialPile=>({
 id:900,kind:'corpse',item:'human-corpse',quantity:1,owner:{type:'inventory',pawnId:1},
 humanCorpse:{pawnId:901,carried595:{pawn:{id:901,state:'dead'} as unknown as Pawn,items}},rot:{progress:0,atTick:tick},
}) as unknown as MaterialPile;
const bag=(id:number,item:'survival-meal'|'silver',quantity:number):MaterialPile=>({id,kind:item==='silver'?'silver':'food',item,quantity,owner:{type:'inventory',pawnId:901}}) as MaterialPile;

test('Caravan.PlayerWealthForStoryteller prices a carried corpse at its own value x 0.7 and never what the dead person holds',()=>{
 const tick=5000;
 const empty=carriedHumanCorpse(tick,[]),full=carriedHumanCorpse(tick,[bag(901,'survival-meal',12),bag(902,'silver',400)]);
 const group=(corpse:MaterialPile)=>({items:[corpse],packed:[],members:[],animalOwners:{members:[]}}) as unknown as AwayGroup;
 const own=corpsePileMarketValue(empty,tick)!;
 expect(own).toBeGreaterThan(0);
 expect(caravanWealthForStoryteller592(group(empty),SCHEMA_VERSION,tick)).toBeCloseTo(own*.7,4);
 // WealthWatcher.GetEquipmentApparelAndInventoryWealth adds MarketValue x stackCount of each held thing, a corpse included
 // as one thing: what the corpse itself holds is not read again.
 expect(caravanWealthForStoryteller592(group(full),SCHEMA_VERSION,tick)).toBe(caravanWealthForStoryteller592(group(empty),SCHEMA_VERSION,tick));
 // The same goods carried by a living member do count, 0.7 of their market value.
 const loose=[bag(903,'silver',400),bag(904,'survival-meal',12)];
 const carried=({items:loose,packed:[],members:[],animalOwners:{members:[]}}) as unknown as AwayGroup;
 expect(caravanWealthForStoryteller592(carried,SCHEMA_VERSION,tick)).toBeCloseTo(.7*loose.reduce((n,p)=>n+pileMarketValue(p,SCHEMA_VERSION)!*p.quantity,0),4);
});


/** The 409 transport fixture: a 20 x 20 map on the home tile of a small planet, a launcher and its pod. */
function podCamp(){
 const world=createWorld(438,20,20),pawn=world.pawns[0]!;
 world.structures=[];world.resources=[];world.jobs=[];
 world.tiles=world.tiles.map(()=>({terrain:'grass'}));
 world.planet=generatePlanet(438,planetHomeInput(world),world.tick);
 initialWorldRegistry(world);
 world.worldMaps!.sites[0]!.tile=world.planet.homeTile;
 Object.assign(pawn,{x:10,z:10,state:'idle',path:[],hunger:100,rest:100,bedId:null});
 const launcher:Structure={id:world.nextId++,kind:'pod-launcher',x:10,z:8,orientation:2,footprint:'standard',material:'steel',fuel:newBuildingFuel('pod-launcher')};
 const cell=podLauncherPort409(launcher);
 const pod:Structure={id:world.nextId++,kind:'transport-pod',...cell,orientation:0,footprint:'standard',material:'steel'};
 world.structures.push(launcher,pod);
 Object.assign(pawn,{x:pod.x,z:pod.z+1});
 return {world,pawn,launcher,pod};
}
const flyToLand=(loadHuman:boolean)=>{
 const f=podCamp(),{world,pawn,pod,launcher}=f,planet=world.planet!,home=planet.homeTile;
 if(planet.revision===3)throw Error('Expected small fixture planet');
 const other=planet.tiles[home]!.neighbours.find(id=>planet.tiles[id]!.biome!=='ocean')!;
 if(loadHuman)expect(applyCommand(world,{type:'pod-load409',podId:pod.id,pawnId:pawn.id,target:{kind:'human',id:pawn.id}}).ok).toBe(true);
 else{
  const ground={type:'ground' as const,x:pawn.x+1,z:pawn.z};
  addMaterial(world,'steel',5,ground,'steel');
  const stack=world.piles.find(p=>p.item==='steel'&&p.owner.type==='ground'&&p.owner.x===ground.x)!;
  expect(applyCommand(world,{type:'pod-load409',podId:pod.id,pawnId:pawn.id,target:{kind:'item',id:stack.id},quantity:5}).ok).toBe(true);
 }
 launcher.fuel!.ticks=150*FUEL_UNIT_TICKS;
 // A site map stands on the neighbouring tile when the pods leave for it, and is gone when they arrive.
 world.worldMaps!.sites[0]!.tile=other;
 expect(applyCommand(world,{type:'pod-launch409',podIds:[pod.id],arrival:{kind:'land',tile:other}}).ok).toBe(true);
 world.worldMaps!.sites[0]!.tile=home;
 return {...f,home,other,flight:world.podFlights409![0]!};
};

test('pods whose landing map is gone form a caravan on the tile, as TravellingTransporters.Arrived falls back',()=>{
 const {world,pawn,other,flight}=flyToLand(true);
 const runtime=new GroupCampaignRuntime256(createGroupCampaignGeometry256(world),new GroupCaravanPhysical256());
 runtime.bootstrap(world);
 stepWorld(world,flight.arrivesAt-world.tick,undefined,runtime);
 expect(world.podFlights409).toBeUndefined();
 const caravan=world.worldGroups!.groups[0]!.state;
 expect(caravan).toMatchObject({tile:other,phase:'at-site',members:[{id:pawn.id}]});
 expect(world.worldGroups!.events.at(-1)?.message).toContain('forment une caravane');
 expect(deserializeWorld(serializeWorld(world)).worldGroups!.groups[0]!.state).toEqual(caravan);
},300_000);

test('pods with goods but nobody aboard are lost when their map is gone (TransportPodsArrivedAndLost, lot 658)',()=>{
 const items=flyToLand(false);
 const flight=items.flight;
 stepWorld(items.world,flight.arrivesAt-items.world.tick+31);
 expect(items.world.podFlights409).toBeUndefined();
 expect(items.world.events.concat(items.world.worldGroups?.events as never??[]).some(e=>e.message.includes('perdu'))).toBe(true);
 expect(items.world.worldGroups?.groups??[]).toHaveLength(0);
},300_000);

test('schema 624: an ordinary outlander trader also carries 1 to 4 reinforced barrels, without moving any other draw, and trades them',()=>{
 let seen=0;
 for(let seed=1;seed<60;seed++){
  const before=generateVisitorStock(seed*7919,5,100,0,623),after=generateVisitorStock(seed*7919,5,100,0,624);
  const barrels=after.piles.filter(p=>p.item==='reinforced-barrel');
  expect(barrels).toHaveLength(1);
  expect(barrels[0]!.quantity).toBeGreaterThanOrEqual(1);expect(barrels[0]!.quantity).toBeLessThanOrEqual(4);
  seen+=barrels[0]!.quantity;
  // The barrel comes last: the rest, ids and final stream included, is the stock of schema 623.
  expect(after.piles.slice(0,-1)).toEqual(before.piles);
  expect(after.rng).toBe(before.rng);expect(after.nextId).toBe(before.nextId+1);
  expect(before.piles.some(p=>p.item==='reinforced-barrel')).toBe(false);
  // The ordinary visitor handles the barrel in both directions from 624, not before; an exotic merchant never does.
  expect(tradeRefusal(barrels[0]!,'buy',0,undefined,'visitor',624)).toBeUndefined();
  expect(tradeRefusal(barrels[0]!,'sell',0,undefined,'visitor',624)).toBeUndefined();
  expect(tradeRefusal(barrels[0]!,'sell',0,undefined,'visitor',623)).toBe('Ce visiteur ne commerce pas cette catégorie d’objets.');
  expect(tradeRefusal(barrels[0]!,'sell',0,'exotic','visitor',624)).toBe('Ce visiteur ne commerce pas cette catégorie d’objets.');
 }
 // The draw covers the whole 1 to 4 range over many traders.
 expect(seen/59).toBeGreaterThan(1.8);expect(seen/59).toBeLessThan(3.2);
});
