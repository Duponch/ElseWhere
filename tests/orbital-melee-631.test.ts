import {expect,test} from 'vitest';
import {orbitalCamp} from './helpers/orbital-v281.ts';
import {applyOrbitalTrade,createOrbitalShip} from '../src/sim/orbital.ts';
import {orbitalTradeGoods,quoteOrbitalTrade} from '../src/sim/orbital-rules.ts';
import {stepWorld} from '../src/sim/engine.ts';
import {drawOrbitalMelee631,isOrbitalMelee631,meleeStuffs631,ORBITAL_MELEE_DEFS_631,ORBITAL_MELEE_ITEMS_631} from '../src/sim/orbital-melee-631.ts';
import {orbitalWillTrade338} from '../src/sim/orbital-trade-338.ts';
import {tradeCatalogueEntry} from '../src/sim/trade-catalogue.ts';
import {deserializeWorld,serializeWorld,validateWorld} from '../src/sim/serialization.ts';
import {asOldSchema} from './scenarios/old-schema.ts';
import type {ItemId} from '../src/sim/items.ts';
import type {OrbitalKind} from '../src/sim/orbital-state.ts';
import type {World} from '../src/sim/types.ts';

const draw=(integer:(a:number,b:number)=>number,random:()=>number)=>{const out:{item:string;quality:boolean}[]=[];drawOrbitalMelee631(integer,random,(item,quality)=>out.push({item,quality}));return out;};
const stockOf=(w:World,id:number)=>w.piles.filter(p=>p.owner.type==='orbital-ship'&&p.owner.shipId===id);
/** A xorshift stream per seed, its bits mixed first (neighbouring seeds would
 * otherwise give near-identical first draws). */
function stream(seed:number){let h=(seed^0x9e3779b9)>>>0;h^=h>>>16;h=Math.imul(h,0x85ebca6b)>>>0;h^=h>>>13;h=Math.imul(h,0xc2b2ae35)>>>0;h^=h>>>16;let x=h>>>0||1;const next=()=>{x^=x<<13;x^=x>>>17;x^=x<<5;x>>>=0;return x/4294967296;};return {next,integer:(a:number,b:number)=>a+Math.floor(next()*(b-a+1))};}
function shipAt(version:number|undefined,kind:OrbitalKind,seed=0){
  const f=orbitalCamp(kind),w=f.world;w.orbital!.ships=[];w.piles=w.piles.filter(p=>p.owner.type!=='orbital-ship');w.orbital!.rng=((123456789^Math.imul(seed+1,0x9e3779b1))>>>0)||1;w.seed+=seed;
  if(version!==undefined)(w as {schemaVersion:number}).schemaVersion=version;
  const ship=createOrbitalShip(w,kind)!;(w as {schemaVersion:number}).schemaVersion=orbitalCamp(kind).world.schemaVersion;
  return {w,ship,f};
}

test('every melee item the supplier can hold has a trade profile, and the defs and stuffs follow Core',()=>{
  expect(ORBITAL_MELEE_DEFS_631.map(d=>d.name).sort()).toEqual(['BreachAxe','Club','Gladius','Ikwa','Knife','LongSword','Mace','Spear']);
  for(const item of ORBITAL_MELEE_ITEMS_631)expect(tradeCatalogueEntry(item as ItemId,631),item).toBeDefined();
  const items=(name:string)=>meleeStuffs631(ORBITAL_MELEE_DEFS_631.find(d=>d.name===name)!).map(s=>s.item);
  // A sharp weapon is never of wood or stone (sharp multiplier under 0.7: IsDerpWeapon); a blunt one keeps them.
  for(const name of ['Gladius','LongSword','Ikwa','Spear'])expect(items(name),name).not.toContain(`wood-${name.toLowerCase()}`);
  expect(items('Knife')).toEqual(['silver-knife','gold-knife','steel-knife','plasteel-knife','uranium-knife']);
  expect(items('Mace')).toContain('wood-mace');expect(items('Club')).toContain('wood-club');expect(items('Club')).toContain('jade-club');expect(items('Club')).toContain('granite-blocks-club');
  expect(items('BreachAxe')).toHaveLength(5);expect(items('Club')).toHaveLength(12);
  // Core's club has no CompQuality; every other def has one.
  expect(ORBITAL_MELEE_DEFS_631.filter(d=>!d.quality).map(d=>d.name)).toEqual(['Club']);
  expect(isOrbitalMelee631('steel-mace')).toBe(true);expect(isOrbitalMelee631('wood-gladius')).toBe(true);expect(isOrbitalMelee631('revolver')).toBe(false);
});

test('the draw takes 5 or 6 distinct defs of 2 or 3 items, stuffs by commonality',()=>{
  const counts=new Map<string,number>();let defCounts=new Set<number>(),itemCounts=new Set<number>(),sets=0;
  for(let seed=0;seed<1500;seed++){
    const s=stream(seed),made=draw(s.integer,s.next),items=made.map(m=>m.item);
    for(const m of made)expect(m.quality).toBe(!m.item.endsWith('-club'));
    const families=new Map<string,number>();
    for(const item of items){const def=ORBITAL_MELEE_DEFS_631.find(d=>item.endsWith(`-${d.suffix}`))!;families.set(def.name,(families.get(def.name)??0)+1);counts.set(item,(counts.get(item)??0)+1);}
    defCounts.add(families.size);for(const n of families.values())itemCounts.add(n);sets++;
    expect(families.size).toBeGreaterThanOrEqual(5);expect(families.size).toBeLessThanOrEqual(6);
  }
  expect([...defCounts].sort()).toEqual([5,6]);expect([...itemCounts].sort()).toEqual([2,3]);
  // Steel and wood dominate (commonality 1); gold is rare (0.02); no sharp weapon is wooden.
  const of=(item:string)=>counts.get(item)??0;
  expect(of('steel-mace')).toBeGreaterThan(of('gold-mace')*8);
  expect(of('wood-mace')).toBeGreaterThan(of('plasteel-mace')*5);
  for(const item of counts.keys())expect(item).not.toMatch(/^(wood|jade|granite-blocks)-(gladius|longsword|ikwa|spear|knife)$/);
  expect(sets).toBe(1500);
});

test('a combat supplier made at 631 sells melee weapons, valid, deterministic and saved; before 631 it does not',()=>{
  const a=shipAt(undefined,'combat'),b=shipAt(undefined,'combat');expect(a.w).toEqual(b.w);
  const melee=stockOf(a.w,a.ship.id).filter(p=>isOrbitalMelee631(p.item));
  expect(melee.length).toBeGreaterThanOrEqual(10);expect(melee.length).toBeLessThanOrEqual(18);
  expect(new Set(melee.map(p=>ORBITAL_MELEE_DEFS_631.find(d=>p.item.endsWith(`-${d.suffix}`))!.name)).size).toBeGreaterThanOrEqual(5);
  for(const pile of melee){expect(pile.kind).toBe('weapon');expect(pile.quantity).toBe(1);expect(pile.weapon?.quality).toBeDefined();expect(pile.weapon!.hitPoints).toBeGreaterThan(0);if(pile.item.endsWith('-club'))expect(pile.weapon!.quality).toBe('normal');}
  expect(validateWorld(a.w),JSON.stringify(validateWorld(a.w))).toEqual([]);
  const text=serializeWorld(a.w);expect(serializeWorld(deserializeWorld(text))).toBe(text);
  // Made at 630: no melee, and everything else is what 631 draws first (same stream, melee last).
  const old=shipAt(630,'combat'),now=shipAt(undefined,'combat');
  expect(stockOf(old.w,old.ship.id).some(p=>isOrbitalMelee631(p.item))).toBe(false);
  const key=(w:World,id:number)=>stockOf(w,id).filter(p=>!isOrbitalMelee631(p.item)).map(p=>[p.id,p.item,p.quantity,p.kind]);
  expect(key(now.w,now.ship.id)).toEqual(key(old.w,old.ship.id));
  // Bulk, exotic and slave ships never carry melee.
  for(const kind of ['bulk','exotic','pirate'] as const){const x=shipAt(undefined,kind);expect(stockOf(x.w,x.ship.id).some(p=>isOrbitalMelee631(p.item)),kind).toBe(false);}
  // Over seeds the supplier always has them, clubs included, and every ship stays valid.
  let clubs=0;
  for(let seed=1;seed<=12;seed++){const x=shipAt(undefined,'combat',seed);const rows=stockOf(x.w,x.ship.id).filter(p=>isOrbitalMelee631(p.item));expect(rows.length,String(seed)).toBeGreaterThanOrEqual(10);clubs+=rows.filter(p=>p.item.endsWith('-club')).length;expect(validateWorld(x.w),String(seed)).toEqual([]);}
  expect(clubs).toBeGreaterThan(0);
},300_000);

test('only the combat supplier handles melee weapons: it buys and sells them, other ships refuse, and 630 refuses them',()=>{
  expect(orbitalWillTrade338('combat','steel-mace','sell',631)).toBe(true);expect(orbitalWillTrade338('combat','steel-mace','buy',631)).toBe(true);
  expect(orbitalWillTrade338('combat','steel-mace','sell',630)).toBe(false);
  for(const kind of ['bulk','exotic','pirate'] as const)expect(orbitalWillTrade338(kind,'steel-mace','sell',631),kind).toBe(false);
  const f=orbitalCamp('combat'),w=f.world,p=w.pawns.find(q=>q.id===f.negotiatorId)!,ship=w.orbital!.ships.find(s=>s.id===f.shipId)!;
  const lot=orbitalTradeGoods(w,p,ship);
  const mace=lot.goods.find(g=>g.side==='buy'&&isOrbitalMelee631(g.pile.item)&&!g.refusal);
  expect(mace,'a melee weapon on offer').toBeDefined();expect(mace!.unitPrice).toBeGreaterThan(0);
  // The real path: the negotiator walks to the powered console and buys the weapon,
  // which falls in a delivery near the trade beacon.
  const item=mace!.pile.item,quality=mace!.pile.weapon!.quality,id=mace!.pile.id,order={type:'order-orbital-trade' as const,pawnId:p.id,shipId:ship.id,consoleId:f.consoleId};
  const accepted=applyOrbitalTrade(w,order);expect(accepted.ok,accepted.ok?undefined:accepted.reason).toBe(true);
  for(let tick=0;tick<600&&p.orbitalTrade?.phase!=='ready';tick++)stepWorld(w);
  expect(p.orbitalTrade?.phase,JSON.stringify(p.orbitalTrade)).toBe('ready');
  const lines=[{pileId:id,quantity:1}],quote=quoteOrbitalTrade(w,p.id,ship.id,lines);if(!quote.ok)throw Error(quote.reason);
  const bought=applyOrbitalTrade(w,{type:'orbital-trade-execute',pawnId:p.id,shipId:ship.id,lines,quote:quote.signature,acceptShortfall:true});
  expect(bought.ok,bought.ok?undefined:bought.reason).toBe(true);
  expect(validateWorld(w),JSON.stringify(validateWorld(w))).toEqual([]);
  // Save in the middle of the fall, reload and replay: identical.
  const flying=serializeWorld(w),replay=deserializeWorld(flying);expect(serializeWorld(replay)).toBe(flying);
  for(let tick=0;tick<2500&&w.piles.find(q=>q.id===id)?.owner.type!=='ground';tick++){stepWorld(w);stepWorld(replay);}
  const landed=w.piles.find(q=>q.id===id)!;expect(landed.owner.type).toBe('ground');expect(landed.item).toBe(item);expect(landed.weapon!.quality).toBe(quality);
  expect(serializeWorld(replay)).toBe(serializeWorld(w));
  expect(validateWorld(w)).toEqual([]);
  // A bulk trader does not handle it; the combat supplier buys it back.
  const bulk=createOrbitalShip(w,'bulk')!;
  if(landed.owner.type==='ground')landed.owner={type:'ground',x:12,z:16};delete landed.weapon!.forbidden;
  const toBulk=orbitalTradeGoods(w,p,bulk).goods.find(g=>g.pile.id===id),toCombat=orbitalTradeGoods(w,p,ship).goods.find(g=>g.pile.id===id);
  expect(toBulk?.refusal,JSON.stringify(toBulk)).toMatch(/profil orbital/);expect(toCombat?.side).toBe('sell');expect(toCombat?.refusal).toBeUndefined();
},300_000);

test('the old projection drops the melee weapons and a melee weapon on a bulk ship is refused',()=>{
  const x=shipAt(undefined,'combat'),text=serializeWorld(x.w);
  // Strict refusal: the same world numbered 630 keeps its melee weapons and is rejected.
  expect(()=>deserializeWorld(JSON.stringify({...JSON.parse(text),schemaVersion:630}))).toThrow();
  const old=deserializeWorld(asOldSchema(text,630));
  expect(old.piles.some(p=>isOrbitalMelee631(p.item)&&p.owner.type==='orbital-ship')).toBe(false);
  expect(validateWorld(old),JSON.stringify(validateWorld(old))).toEqual([]);
  expect(old.orbital!.ships.length).toBe(1);
  const bad=JSON.parse(serializeWorld(orbitalCamp('bulk').world)) as World;const ship=bad.orbital!.ships[0]!;
  bad.piles.push({id:bad.nextId,item:'steel-mace',kind:'weapon',quantity:1,owner:{type:'orbital-ship',shipId:ship.id},weapon:{quality:'normal',hitPoints:100}} as never);bad.nextId++;
  expect(()=>deserializeWorld(JSON.stringify(bad))).toThrow();
});
