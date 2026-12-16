import {expect,test} from 'vitest';
import {orbitalCamp} from './helpers/orbital-v281.ts';
import {asOldSchema} from './scenarios/old-schema.ts';
import {stepWorld} from '../src/sim/engine.ts';
import {crashlandedProfile} from '../src/sim/game-profile.ts';
import {advanceOrbital,applyOrbitalTrade,createOrbitalShip,orderOrbitalTrade,processOrbitalTrade} from '../src/sim/orbital.ts';
import {orbitalAtContact,orbitalConsoleSpot,orbitalTradeGoods,quoteOrbitalTrade} from '../src/sim/orbital-rules.ts';
import {ORBITAL_STOCK} from '../src/sim/orbital-stock.ts';
import {drawOrbitalKind626,orbitalBeerCount626,orbitalKindName626,orbitalKinds626} from '../src/sim/orbital-arms-626.ts';
import {isOrbitalMelee631} from '../src/sim/orbital-melee-631.ts';
import {blockedCells,reachableCells,routeToCell} from '../src/sim/pathfinding.ts';
import {releaseWork} from '../src/sim/work-release.ts';
import {addGroundMaterial} from '../src/sim/materials.ts';
import {ITEM_DEFINITIONS} from '../src/sim/items.ts';
import {deserializeWorld,serializeWorld,validateWorld} from '../src/sim/serialization.ts';
import type {OrbitalKind} from '../src/sim/orbital-state.ts';
import type {TradeLine} from '../src/sim/trade-state.ts';
import type {NeedContext} from '../src/sim/needs.ts';
import type {Pawn,World} from '../src/sim/types.ts';

function camp(kind:OrbitalKind){const f=orbitalCamp(kind),w=f.world,p=w.pawns.find(p=>p.id===f.negotiatorId)!,ship=w.orbital!.ships.find(s=>s.id===f.shipId)!,console=w.structures.find(s=>s.id===f.consoleId)!;return {...f,w,p,ship,console};}
function context(w:World,p:Pawn):NeedContext {const reach=()=>reachableCells(w,p,blockedCells(w),new Set());return {search:reach,move:c=>{p.path=routeToCell(w,c,reach())??[];p.state='moving';},release:()=>releaseWork(w,p),event:message=>w.events.push({tick:w.tick,type:'need',message})};}
function ready(f:ReturnType<typeof camp>){const accepted=orderOrbitalTrade(f.w,f.p.id,f.ship.id,f.console.id);expect(accepted.ok,accepted.ok?undefined:accepted.reason).toBe(true);const spot=orbitalConsoleSpot(f.console);Object.assign(f.p,{x:spot.x,z:spot.z,path:[],motion:null,moveCooldown:0});processOrbitalTrade(f.w,f.p,context(f.w,f.p));expect(orbitalAtContact(f.w,f.p,f.ship)).toBe(true);}
function execute(f:ReturnType<typeof camp>,lines:TradeLine[]){const q=quoteOrbitalTrade(f.w,f.p.id,f.ship.id,lines);if(!q.ok)throw Error(q.reason);return applyOrbitalTrade(f.w,{type:'orbital-trade-execute',pawnId:f.p.id,shipId:f.ship.id,lines,quote:q.signature,acceptShortfall:true});}
const stockOf=(w:World,id:number)=>w.piles.filter(p=>p.owner.type==='orbital-ship'&&p.owner.shipId===id);
const total=(piles:readonly {item:string;quantity:number}[],item:string)=>piles.filter(p=>p.item===item).reduce((n,p)=>n+p.quantity,0);

test('the arrival draws one of four orbital kinds by commonality, the slave ship following the population intent curve',()=>{
  // Intent 0 (or below 0.2): the slave ship has weight 0, the others a third each.
  const at=(intent:number,draw:number)=>drawOrbitalKind626(intent,()=>draw);
  expect([0,.3,.34,.66,.7,.99].map(d=>at(0,d))).toEqual(['bulk','bulk','combat','combat','exotic','exotic']);
  // Intent 1: weights 1,1,1,1.
  expect([0,.24,.26,.49,.51,.74,.76,.99].map(d=>at(1,d))).toEqual(['bulk','bulk','combat','combat','exotic','exotic','pirate','pirate']);
  // Intent 2: the slave ship weighs 3 of 6.
  expect([0,.16,.2,.34,.49,.51,.99].map(d=>at(2,d))).toEqual(['bulk','bulk','combat','exotic','exotic','pirate','pirate']);
  expect(orbitalKinds626(625)).toEqual(['bulk','exotic']);expect(orbitalKinds626(626)).toEqual(['bulk','combat','exotic','pirate']);
  expect(new Set((['bulk','combat','exotic','pirate'] as const).map(orbitalKindName626)).size).toBe(4);
  // The beer total price -300~300 over 12 silver: the rounding is nearest-even, nothing below 0.
  expect(orbitalBeerCount626(0)).toBe(0);expect(orbitalBeerCount626(.5)).toBe(0);expect(orbitalBeerCount626(1-1e-9)).toBe(25);
});

test('the combat supplier brings Core stock: table, barrels, guns, shells and armor, valid and deterministic',()=>{
  const a=camp('combat'),b=camp('combat'),w=a.w;expect(w).toEqual(b.w);
  expect(a.ship.kind).toBe('combat');expect(a.ship.name).toBe('Fournisseur militaire orbital');
  const stock=stockOf(w,a.ship.id);
  for(const [item,min,max] of ORBITAL_STOCK.combat){const n=total(stock,item);expect(n,item).toBeGreaterThanOrEqual(min);expect(n,item).toBeLessThanOrEqual(max);}
  const barrels=total(stock,'reinforced-barrel');expect(barrels).toBeGreaterThanOrEqual(5);expect(barrels).toBeLessThanOrEqual(10);
  // The melee weapons of the combat supplier come at schema 631 (orbital-melee-631.test.ts).
  const guns=stock.filter(p=>p.kind==='weapon'&&!isOrbitalMelee631(p.item)),armor=stock.filter(p=>p.kind==='apparel');
  // 10~14 draws of the ranged pool, each represented def yielding one gun; 8~10 of the armor pool.
  expect(guns.length).toBeLessThanOrEqual(14);expect(armor.length).toBeLessThanOrEqual(10);
  for(const g of guns){expect(g.weapon?.quality).toBeDefined();expect(g.weapon!.hitPoints).toBeGreaterThan(0);expect(g.quantity).toBe(1);}
  for(const g of armor){expect(g.apparel).toBeDefined();expect(g.quantity).toBe(1);}
  const shells=stock.filter(p=>p.kind==='shell');expect(new Set(shells.map(p=>p.item)).size).toBeLessThanOrEqual(2);
  expect(shells.reduce((n,p)=>n+p.quantity,0)).toBeLessThanOrEqual(80);
  // Nothing of the bulk or exotic rows: no clothing basics, no books, no hyperweave, no drugs (the category has no count).
  for(const item of ['novel','textbook','schematic','hyperweave','beer','chocolate','neutroamine','gold','plasteel'])expect(total(stock,item),item).toBe(0);
  expect(stock.every(p=>p.quantity<=ITEM_DEFINITIONS[p.item].stackLimit)).toBe(true);
  expect(new Set([a.ship.id,...w.piles.map(p=>p.id)]).size).toBe(w.piles.length+1);
  expect(validateWorld(w)).toEqual([]);
  const text=serializeWorld(w);expect(serializeWorld(deserializeWorld(text))).toBe(text);
});

test('across seeds the combat supplier always carries weapons and armor, and never more than Core draws',()=>{
  let withGuns=0,withArmor=0,withShells=0;
  for(let seed=0;seed<40;seed++){
    const f=orbitalCamp('combat'),w=f.world;w.seed+=seed;w.orbital!.rng=((w.orbital!.rng^(seed*2654435761))>>>0)||1;
    w.orbital!.ships=[];w.piles=w.piles.filter(p=>p.owner.type!=='orbital-ship');
    const ship=createOrbitalShip(w,'combat')!,stock=stockOf(w,ship.id);
    const guns=stock.filter(p=>p.kind==='weapon'&&!isOrbitalMelee631(p.item)).length,armor=stock.filter(p=>p.kind==='apparel').length;
    expect(guns).toBeLessThanOrEqual(14);expect(armor).toBeLessThanOrEqual(10);
    if(guns)withGuns++;if(armor)withArmor++;if(stock.some(p=>p.kind==='shell'))withShells++;
    expect(validateWorld(w)).toEqual([]);
  }
  expect(withGuns).toBeGreaterThan(30);expect(withArmor).toBeGreaterThan(30);expect(withShells).toBeGreaterThan(20);
},300_000);

test('the slave ship brings Core stock: table, beer, drugs, a few guns and armor, implants and artifacts',()=>{
  const f=camp('pirate'),w=f.w,stock=stockOf(w,f.ship.id);
  expect(f.ship.name).toBe('Vaisseau d’esclavagistes');
  for(const [item,min,max] of ORBITAL_STOCK.pirate){const n=total(stock,item);expect(n,item).toBeGreaterThanOrEqual(min);expect(n,item).toBeLessThanOrEqual(max);}
  expect(stock.filter(p=>p.kind==='weapon').length).toBeLessThanOrEqual(2);expect(stock.filter(p=>p.kind==='apparel').length).toBeLessThanOrEqual(2+0);
  // No combat stock beyond the guns: no shells, no barrels, and none of the bulk or exotic rows.
  for(const item of ['reinforced-barrel','novel','textbook','schematic','hyperweave','gold','plasteel','advanced-component'])expect(total(stock,item),item).toBe(0);
  expect(stock.some(p=>p.kind==='shell')).toBe(false);
  expect(stock.every(p=>p.quantity<=ITEM_DEFINITIONS[p.item].stackLimit)).toBe(true);
  expect(validateWorld(w)).toEqual([]);
  const text=serializeWorld(w);expect(serializeWorld(deserializeWorld(text))).toBe(text);
});

test('a combat supplier sells and buys guns and armor; a bulk ship refuses the guns',()=>{
  const f=camp('combat'),w=f.w;
  const lot=orbitalTradeGoods(w,f.p,f.ship);
  const gun=lot.goods.find(g=>g.side==='buy'&&g.pile.kind==='weapon'&&!g.refusal),vest=lot.goods.find(g=>g.side==='buy'&&g.pile.kind==='apparel'&&!g.refusal);
  expect(gun,'a gun').toBeDefined();expect(vest,'an armor piece').toBeDefined();
  expect(gun!.unitPrice).toBeGreaterThan(0);expect(vest!.unitPrice).toBeGreaterThan(0);
  addGroundMaterial(w,'silver',4000,{x:11,z:15},'silver');
  ready(f);
  const gunItem=gun!.pile.item,gunQuality=gun!.pile.weapon!.quality,gunId=gun!.pile.id,armorItem=vest!.pile.item;
  const result=execute(f,[{pileId:gunId,quantity:1},{pileId:vest!.pile.id,quantity:1}]);expect(result.ok,result.ok?undefined:result.reason).toBe(true);
  expect(validateWorld(w),JSON.stringify(validateWorld(w))).toEqual([]);
  const cargo=w.piles.filter(p=>p.owner.type==='orbital-cargo');
  expect(cargo.some(p=>p.item===gunItem&&p.weapon?.quality===gunQuality)).toBe(true);
  expect(cargo.some(p=>p.item===armorItem&&p.apparel)).toBe(true);
  for(let i=0;i<40&&w.orbital!.pending.length;i++)stepWorld(w);
  expect(w.orbital!.pending.length).toBe(0);
  const bought=w.piles.find(p=>p.item===gunItem&&p.owner.type==='ground'&&p.weapon?.quality===gunQuality)!;
  expect(bought).toBeDefined();expect(validateWorld(w)).toEqual([]);
  // Sell it back to the combat supplier, from a covered cell; a bulk ship refuses it.
  bought.owner={type:'ground',x:11,z:14};
  const bulk=createOrbitalShip(w,'bulk')!;
  const toCombat=orbitalTradeGoods(w,f.p,f.ship).goods.find(g=>g.pile.id===bought.id)!,toBulk=orbitalTradeGoods(w,f.p,bulk).goods.find(g=>g.pile.id===bought.id)!;
  expect(toCombat.side).toBe('sell');expect(toCombat.refusal).toBeUndefined();expect(toBulk.refusal).toMatch(/profil orbital/);
},300_000);

test('saves: the new kinds and their guns are refused at schema 625, and the old projection drops them',()=>{
  const f=camp('pirate'),w=f.w;
  const text=serializeWorld(w),raw=JSON.parse(text) as World;
  expect(()=>deserializeWorld(JSON.stringify({...raw,schemaVersion:625}))).toThrow();
  const old=deserializeWorld(asOldSchema(text,625));
  expect(old.orbital!.ships).toEqual([]);expect(old.piles.some(p=>p.owner.type==='orbital-ship')).toBe(false);expect(validateWorld(old)).toEqual([]);
  // A bulk ship is untouched by the projection.
  const g=camp('bulk'),gold=serializeWorld(g.w),kept=deserializeWorld(asOldSchema(gold,625));
  expect(kept.orbital!.ships.length).toBe(1);expect(kept.piles.filter(p=>p.owner.type==='orbital-ship').length).toBe(g.w.piles.filter(p=>p.owner.type==='orbital-ship').length);
  // A gun on a bulk ship, or a weapon key on any food pile, is not a valid orbital stock.
  const bad=JSON.parse(gold) as World;const ship=bad.orbital!.ships[0]!;
  bad.piles.push({id:bad.nextId,item:'revolver',kind:'weapon',quantity:1,owner:{type:'orbital-ship',shipId:ship.id},weapon:{quality:'normal',hitPoints:100}} as never);bad.nextId++;
  expect(()=>deserializeWorld(JSON.stringify(bad))).toThrow();
  // The same gun on a combat supplier is valid.
  const good=JSON.parse(serializeWorld(camp('combat').w)) as World;expect(()=>deserializeWorld(JSON.stringify(good))).not.toThrow();
},300_000);

test('the orbital stream keeps its place: a bulk or exotic ship made at 626 holds exactly what 625 drew, with the same stream left',()=>{
  for(const kind of ['bulk','exotic'] as const){
    const make=(version:number)=>{
      const f=orbitalCamp(kind),w=f.world;
      w.orbital!.ships=[];w.piles=w.piles.filter(p=>p.owner.type!=='orbital-ship');w.orbital!.rng=123456789;
      (w as {schemaVersion:number}).schemaVersion=version;
      const ship=createOrbitalShip(w,kind)!;
      return {stock:stockOf(w,ship.id).map(p=>[p.id,p.item,p.quantity,p.kind]),rng:w.orbital!.rng,name:ship.name};
    };
    const before=make(625),after=make(626);
    expect(after).toEqual(before);expect(before.stock.length).toBeGreaterThan(15);
  }
});

test('an arrival picks the four kinds from the ship stream at 626 and the two historical kinds before',()=>{
  const seen=(version:number,tick:number)=>{
    const kinds=new Set<string>();
    for(let seed=1;seed<=120;seed++){
      const f=orbitalCamp('bulk'),w=f.world;w.gameProfile=crashlandedProfile();
      w.orbital!.ships=[];w.piles=w.piles.filter(p=>p.owner.type!=='orbital-ship');
      w.tick=tick;if(w.corePathBudget297)w.corePathBudget297.tick=tick;if(w.deterioration)w.deterioration.lastTick=tick;
      const state=w.orbital!;state.cycleStart=tick;state.scheduledAt=tick;state.nextCheckAt=tick;state.rng=(seed*2654435761>>>0)||1;
      (w as {schemaVersion:number}).schemaVersion=version;
      advanceOrbital(w);
      for(const ship of w.orbital!.ships)kinds.add(ship.kind);
    }
    return [...kinds].sort();
  };
  // At 60 000 ticks the adaptation has run its eight days: the slave ship has weight (population intent about 1.7).
  expect(seen(626,60000)).toEqual(['bulk','combat','exotic','pirate']);
  // At tick 0 the intent is 0: no slave ship, as Core's curve says.
  expect(seen(626,3000)).toEqual(['bulk','combat','exotic']);
  expect(seen(625,60000)).toEqual(['bulk','exotic']);
},300_000);
