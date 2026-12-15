import {expect,test} from 'vitest';
import {applyCommand,stepWorld} from '../src/sim/index.ts';
import {addMaterial} from '../src/sim/materials.ts';
import {isColonist} from '../src/sim/affiliation.ts';
import {humanMarketValue} from '../src/sim/pawn-market-value.ts';
import {moodThoughts} from '../src/sim/mood.ts';
import {deserializeWorld,serializeWorld,validateWorld} from '../src/sim/serialization.ts';
import {quoteTrade,tradeGoods,tradeImprovement} from '../src/sim/trade-goods.ts';
import {tradingAtContact} from '../src/sim/trade-contact.ts';
import {arriveTraderCaravan332,enableVisitors} from '../src/sim/visitors.ts';
import {slaveBuyPrice626,SCHEMA_SLAVE_TRADE_626,CARAVAN_SLAVES_MAX_626,CARAVAN_SLAVES_MIN_626} from '../src/sim/slave-trade-626.ts';
import {CARAVAN_MAX_MEMBERS_332,CARAVAN_TRADER_KINDS_332} from '../src/sim/trader-caravans-332.ts';
import type {HomeVisitorCalendar} from '../src/sim/visitor-state.ts';
import type {TradeLine} from '../src/sim/trade-state.ts';
import type {Pawn,World} from '../src/sim/types.ts';
import {asOldSchema} from './scenarios/old-schema.ts';
import {generateForeignWorldFactions256,completeWorldFactionRegistry256} from '../src/sim/world-faction-generation.ts';
import {defaultWorldGenerationSettings} from '../src/sim/world-generation-settings.ts';
import {WorldGenerationRandom} from '../src/sim/world-generation-random.ts';
import type {SettlementTile} from '../src/sim/world-settlement-placement.ts';
import {deconstructionCamp} from './scenarios/deconstruction.ts';

/** The real producer on a prepared camp (as the carrier tests do), the seed varied until it yields a caravan of the wanted sort. */
function caravan(sort:'slaver'|'other',skip=0,version?:number):{w:World;group:HomeVisitorCalendar['groups'][number];trader:Pawn} {
  let found=0;
  for(let seed=0;seed<400;seed++){
    const w=deconstructionCamp(2,48),current=w.schemaVersion;
    if(version!==undefined)(w as {schemaVersion:number}).schemaVersion=version;
    w.seed+=seed;
    // Prepared date: past eight days the population adaptation is full, and the slavers have weight.
    w.tick=60000;if(w.corePathBudget297)w.corePathBudget297.tick=w.tick;if(w.deterioration)w.deterioration.lastTick=w.tick;
    enableVisitors(w);
    const arrived=arriveTraderCaravan332(w);(w as {schemaVersion:number}).schemaVersion=current;
    if(!arrived)continue;
    const group=(w.visitors as HomeVisitorCalendar).groups[0]!;
    if(CARAVAN_TRADER_KINDS_332[group.caravan332!.traderKind].slaver!==(sort==='slaver')||found++<skip)continue;
    return {w,group,trader:w.pawns.find(p=>p.visitor?.role==='trader')!};
  }
  throw Error('No caravan of the wanted sort.');
}
const kindOf=(p:Pawn)=>p.visitor!.role;

test('a slaver caravan brings two to four unarmed slaves, members of its group, born as Core\'s Slave',()=>{
  const {w,group}=caravan('slaver');
  const slaves=group.slaveIds626!;
  expect(slaves.length).toBeGreaterThanOrEqual(CARAVAN_SLAVES_MIN_626);expect(slaves.length).toBeLessThanOrEqual(CARAVAN_SLAVES_MAX_626);
  expect(group.members.length).toBeLessThanOrEqual(CARAVAN_MAX_MEMBERS_332+CARAVAN_SLAVES_MAX_626);
  for(const id of slaves){
    const p=w.pawns.find(q=>q.id===id)!;
    expect(group.members).toContain(id);
    expect(p.visitor).toMatchObject({group:group.id,role:'visitor',phase:'arriving'});
    expect(p.worldAffiliation259?.factionId??null).toBe(group.caravan332!.factionId);
    expect(w.piles.some(i=>i.owner.type==='equipment'&&i.owner.pawnId===id)).toBe(false);      // PawnKind Slave has no weapon
    expect(w.piles.some(i=>i.owner.type==='apparel'&&i.owner.pawnId===id)).toBe(true);
    expect(p.background).toBeDefined();
    expect(Object.values(p.skills).some(skill=>typeof skill==='object'&&skill.level>0)).toBe(true);   // he keeps his skills: the colony will work him
  }
  expect(validateWorld(w)).toEqual([]);
  const text=serializeWorld(w);expect(serializeWorld(deserializeWorld(text))).toBe(text);
  // The same opportunity gives the same slaves.
  const again=caravan('slaver');expect(again.group.slaveIds626?.length).toBe(slaves.length);
},300_000);

/** A slaver caravan halted by the colony, the negotiator at the trader's side with silver in the home area. */
function atContact(skip=0,silver=4000){
  const found=caravan('slaver',skip),{w,group,trader}=found;
  const p=w.pawns.find(q=>isColonist(q)&&!q.visitor)!;
  expect(applyCommand(w,{type:'area',action:'home',from:{x:0,z:0},to:{x:w.width-1,z:w.height-1}}).ok).toBe(true);
  for(let i=0,left=silver;left>0;i++,left-=500)addMaterial(w,'silver',Math.min(500,left),{type:'ground',x:2+i,z:3},'silver');
  for(let i=0;i<4000&&group.phase!=='staying';i++)stepWorld(w);
  expect(group.phase).toBe('staying');
  expect(applyCommand(w,{type:'order-trade',pawnId:p.id,traderId:trader.id}).ok).toBe(true);
  for(let i=0;i<1500&&!tradingAtContact(w,p,trader);i++)stepWorld(w);
  expect(tradingAtContact(w,p,trader)).toBe(true);
  return {...found,p};
}
function execute(w:World,pawnId:number,traderId:number,lines:TradeLine[]){
  const q=quoteTrade(w,pawnId,traderId,lines);if(!q.ok)throw Error(q.reason);
  const result=applyCommand(w,{type:'trade-execute',pawnId,traderId,lines,quote:q.signature,acceptShortfall:true});
  if(!result.ok)throw Error(result.reason);
  return q;
}
const memories=(p:Pawn,kind:string)=>(p.roomMemories??[]).filter(m=>m.kind===kind);

test('the negotiator buys a slave at Core\'s price; he joins the colony in his apparel, the rest dropped forbidden, freed from slavery',()=>{
  const {w,group,trader,p}=atContact();
  const improvement=tradeImprovement(p),slaves=tradeGoods(w,p,trader).slaveGoods626;
  expect(slaves.map(g=>g.pawn.id).sort()).toEqual([...group.slaveIds626!].sort());
  const offer=slaves[0]!,slave=offer.pawn,price=slaveBuyPrice626(humanMarketValue(slave),improvement)!;
  expect(offer).toMatchObject({unitPrice:price});expect(offer.refusal).toBeUndefined();
  // Core GetPricePlayerBuy: market value x 1.4, the negotiator's gain, floor 0.5, rounded past 99.5.
  expect(price).toBeCloseTo(Math.max(.5,humanMarketValue(slave)*1.4*(1-improvement)),0);
  const worn=w.piles.filter(i=>i.owner.type==='apparel'&&i.owner.pawnId===slave.id).map(i=>i.id);
  const carried=w.piles.filter(i=>i.owner.type!=='apparel'&&'pawnId' in i.owner&&i.owner.pawnId===slave.id).map(i=>i.id);
  expect(worn.length).toBeGreaterThan(0);expect(carried.length).toBeGreaterThan(0);          // pemmican in his inventory
  const before=group.slaveIds626!.length,silverBefore=w.piles.filter(i=>i.item==='silver'&&i.owner.type==='ground').reduce((n,i)=>n+i.quantity,0);
  const q=execute(w,p.id,trader.id,[{slaveId:slave.id,quantity:1}]);
  expect(q.net).toBe(Math.round(price));
  expect(w.piles.filter(i=>i.item==='silver'&&i.owner.type==='ground').reduce((n,i)=>n+i.quantity,0)).toBe(silverBefore-Math.round(price));
  // Pawn.PreTraded(PlayerBuys): a colonist of the player's faction, off the lord.
  expect(isColonist(slave)).toBe(true);expect(slave.faction).toBe('colony');expect(slave.visitor).toBeUndefined();
  expect(group.members).not.toContain(slave.id);
  if(before>1)expect(group.slaveIds626).toEqual(group.slaveIds626!.filter(id=>id!==slave.id));else expect(group.slaveIds626).toBeUndefined();
  expect(tradeGoods(w,p,trader).slaveGoods626.some(g=>g.pawn===slave)).toBe(false);
  // DropAndForbidEverything: the apparel stays worn, the rest is on the ground, forbidden.
  for(const id of worn)expect(w.piles.find(i=>i.id===id)!.owner).toEqual({type:'apparel',pawnId:slave.id});
  for(const id of carried){const pile=w.piles.find(i=>i.id===id)!;expect(pile.owner.type).toBe('ground');expect(pile.forbidden).toBe(true);}
  // FreedFromSlavery: +15 for 20 days.
  expect(memories(slave,'freed-from-slavery')).toHaveLength(1);
  expect(memories(slave,'freed-from-slavery')[0]!.expiresAt).toBe(w.tick+120000);
  expect(moodThoughts(w,slave).find(t=>t.id==='mood350-freed-from-slavery')).toMatchObject({offset:15});
  // The same setup as a joiner: policies, work, automatic apparel.
  expect(slave.foodPolicyId).toBe(w.foodPolicies[0]!.id);expect(slave.apparelAutomation).toBe(true);
  expect(Object.values(slave.priorities).some(v=>v>0)).toBe(true);
  expect(w.trade?.recent.at(-1)?.lines).toEqual([{slaveId:slave.id,name:slave.name,quantity:1,unitPrice:price}]);
  expect(w.events.some(e=>e.message.includes(`${p.name} a acheté ${slave.name}`))).toBe(true);
  expect(validateWorld(w)).toEqual([]);
  const text=serializeWorld(w);expect(serializeWorld(deserializeWorld(text))).toBe(text);
  for(let i=0;i<400;i++)stepWorld(w);
  expect(validateWorld(w)).toEqual([]);
},300_000);

test('a purchase is refused without enough silver, for a busy slave, or on a caravan that sells no people',()=>{
  const {w,group,trader,p}=atContact(0,100);
  const slave=group.slaveIds626!.map(id=>w.pawns.find(q=>q.id===id)!)[0]!;
  const line:TradeLine[]=[{slaveId:slave.id,quantity:1}];
  // A person costs well over a hundred silver.
  const poor=quoteTrade(w,p.id,trader.id,line);expect(poor.ok).toBe(false);if(!poor.ok)expect(poor.reason).toMatch(/pas d’assez d’argent/);
  expect(group.slaveIds626).toContain(slave.id);expect(slave.visitor).toBeDefined();
  // A person in the middle of a meal or asleep is refused, never half-bought.
  for(let i=0,left=4000;left>0;i++,left-=500)addMaterial(w,'silver',500,{type:'ground',x:2+i,z:5},'silver');
  slave.state='sleeping';
  const asleep=tradeGoods(w,p,trader).slaveGoods626.find(g=>g.pawn===slave)!;expect(asleep.refusal).toMatch(/occupée/);
  const refused=quoteTrade(w,p.id,trader.id,line);expect(refused.ok).toBe(false);
  slave.state='idle';
  expect(quoteTrade(w,p.id,trader.id,line).ok).toBe(true);
  // A forged or malformed line.
  for(const bad of [[{slaveId:slave.id,quantity:2}],[{slaveId:slave.id,quantity:-1}],[{slaveId:slave.id,quantity:1,extra:1}],[{slaveId:trader.id,quantity:1}],[{slaveId:slave.id,quantity:1},{slaveId:slave.id,quantity:1}]] as unknown as TradeLine[][])
    expect(quoteTrade(w,p.id,trader.id,bad).ok).toBe(false);
  // The schema before 626 knows no such line.
  (w as {schemaVersion:number}).schemaVersion=SCHEMA_SLAVE_TRADE_626-1;
  expect(quoteTrade(w,p.id,trader.id,line).ok).toBe(false);
  expect(tradeGoods(w,p,trader).slaveGoods626).toEqual([]);
},300_000);

test('a caravan that is not a slaver sells no one, and no producer under 626 brings slaves',()=>{
  const {w,group}=caravan('other');
  expect(group.slaveIds626).toBeUndefined();
  expect(w.pawns.filter(p=>p.visitor).every(p=>p.visitor!.role!=='visitor'||!group.members.includes(p.id)||w.piles.some(i=>i.owner.type==='equipment'&&i.owner.pawnId===p.id))).toBe(true);
  // A slaver kind produced at the schema before 626 has no slaves, as that schema made it.
  for(let seed=0;seed<400;seed++){
    const c=deconstructionCamp(2,48);c.seed+=seed;c.tick=60000;if(c.corePathBudget297)c.corePathBudget297.tick=c.tick;if(c.deterioration)c.deterioration.lastTick=c.tick;
    (c as {schemaVersion:number}).schemaVersion=SCHEMA_SLAVE_TRADE_626-1;enableVisitors(c);
    if(!arriveTraderCaravan332(c))continue;
    const g=(c.visitors as HomeVisitorCalendar).groups[0]!;
    if(!CARAVAN_TRADER_KINDS_332[g.caravan332!.traderKind].slaver)continue;
    expect(g.slaveIds626).toBeUndefined();return;
  }
  throw Error('No slaver caravan under 626.');
},300_000);

test('the slaves never defend, stay near the trader, and leave with their caravan; buying all of them empties the list',()=>{
  const {w,group,trader,p}=atContact();
  const ids=[...group.slaveIds626!];
  // They are unarmed and never take a combat stance, wherever they stand.
  let near=0,total=0;
  for(let i=0;i<600;i++){
    stepWorld(w);
    for(const id of ids){
      const s=w.pawns.find(q=>q.id===id)!;
      expect(s.tactics).toBeUndefined();expect(s.shooting?.stance).toBeFalsy();
      total++;if(Math.hypot(s.x-trader.x,s.z-trader.z)<=12)near++;
    }
  }
  expect(near/total).toBeGreaterThan(.8);                // Escort: within a few cells of the trader
  expect(validateWorld(w)).toEqual([]);
  // Buy one after another: the list shrinks, then disappears.
  for(let i=0;i<4000&&!tradingAtContact(w,p,trader);i++){if(!p.trade)applyCommand(w,{type:'order-trade',pawnId:p.id,traderId:trader.id});stepWorld(w);}
  for(let i=0,left=14000;left>0;i++,left-=500)addMaterial(w,'silver',500,{type:'ground',x:2+i%20,z:9+Math.floor(i/20)},'silver');
  const bought=ids[0]!;
  execute(w,p.id,trader.id,[{slaveId:bought,quantity:1}]);
  expect(group.slaveIds626).toEqual(ids.filter(id=>id!==bought).length?ids.filter(id=>id!==bought):undefined);
  expect(validateWorld(w)).toEqual([]);
  // The rest leave the map with the group (the caravan halts 2 700 to 4 500 ticks).
  for(let i=0;i<9000&&w.visitors!.groups.some(g=>g.id===group.id);i++)stepWorld(w);
  const left=(w.visitors as HomeVisitorCalendar).departed.filter(d=>d.group===group.id&&ids.includes(d.pawn.id));
  expect(left.length).toBe(ids.length-1);
  expect(validateWorld(w)).toEqual([]);
  const text=serializeWorld(w);expect(serializeWorld(deserializeWorld(text))).toBe(text);
},600_000);

test('with the world factions the slaves bear the faction of their caravan',()=>{
  for(let seed=0;seed<400;seed++){
    const w=deconstructionCamp(2,48);
    const tiles:readonly SettlementTile[]=Array.from({length:128},(_,i)=>({biome:'temperate-forest',hilliness:'flat',neighbours:[(i+127)%128,(i+1)%128]}));
    const foreign=generateForeignWorldFactions256({version:w.schemaVersion,tick:w.tick,tiles,selection:defaultWorldGenerationSettings().factions,population:2,nextFactionId:1,nextSettlementId:1,nextThingId:w.nextId,random:new WorldGenerationRandom(718+seed)});
    if(!foreign.ok)throw Error(foreign.reason);
    const registry=completeWorldFactionRegistry256({version:w.schemaVersion,draft:foreign.draft,playerDef:'PlayerColony',name:'Colonie de contrôle',postWorldRandom:new WorldGenerationRandom(991)});
    if(!registry.ok)throw Error(registry.reason);
    w.worldFactions=registry.registry;w.nextId=foreign.nextThingId;w.seed+=seed;
    w.tick=60000;if(w.corePathBudget297)w.corePathBudget297.tick=w.tick;if(w.deterioration)w.deterioration.lastTick=w.tick;
    enableVisitors(w);
    if(!arriveTraderCaravan332(w))continue;
    const group=(w.visitors as HomeVisitorCalendar).groups[0]!;
    if(!group.slaveIds626)continue;
    expect(group.caravan332!.factionId).not.toBeNull();
    for(const id of group.slaveIds626){
      const slave=w.pawns.find(q=>q.id===id)!;
      expect(slave.worldAffiliation259).toMatchObject({factionId:group.caravan332!.factionId});
      expect(slave.background?.childhood).toBeDefined();
    }
    return;
  }
  throw Error('No slaver caravan with factions.');
},300_000);

test('the save keeps the slaves and the purchase, strictly refuses them under 626 and the projection drops them',()=>{
  const {w,group,trader,p}=atContact();
  const text=serializeWorld(w),raw=JSON.parse(text) as World;
  // A save of the 625 schema cannot hold the group's list, a caravan of 28 people, or a bought slave's receipt.
  expect(()=>deserializeWorld(JSON.stringify({...raw,schemaVersion:SCHEMA_SLAVE_TRADE_626-1}))).toThrow();
  const projected=deserializeWorld(asOldSchema(text,SCHEMA_SLAVE_TRADE_626-1));
  const stripped=(projected.visitors as HomeVisitorCalendar).groups[0]!;
  expect(stripped.slaveIds626).toBeUndefined();
  expect(stripped.members.length).toBe(group.members.length-group.slaveIds626!.length);
  expect(projected.pawns.some(q=>group.slaveIds626!.includes(q.id))).toBe(false);
  expect(validateWorld(projected)).toEqual([]);
  // After a purchase: the receipt and the memory.
  for(let i=0,left=4000;left>0;i++,left-=500)addMaterial(w,'silver',500,{type:'ground',x:2+i,z:6},'silver');
  const slave=w.pawns.find(q=>q.id===group.slaveIds626![0])!;
  execute(w,p.id,trader.id,[{slaveId:slave.id,quantity:1}]);
  const after=serializeWorld(w),afterRaw=JSON.parse(after) as World;
  expect(()=>deserializeWorld(JSON.stringify({...afterRaw,schemaVersion:SCHEMA_SLAVE_TRADE_626-1}))).toThrow();
  const old=deserializeWorld(asOldSchema(after,SCHEMA_SLAVE_TRADE_626-1));
  const same=old.pawns.find(q=>q.id===slave.id);
  expect(same).toBeDefined();expect(same!.visitor).toBeUndefined();        // the bought slave is an ordinary colonist, without his memory and receipt
  expect(same!.roomMemories?.some(m=>m.kind==='freed-from-slavery')??false).toBe(false);
  expect(old.trade?.recent.some(r=>r.lines.some(l=>'slaveId' in l))??false).toBe(false);
  // A forged receipt line is refused.
  const forged=JSON.parse(after) as World;forged.trade!.recent.at(-1)!.lines.push({slaveId:slave.id,name:'',quantity:1,unitPrice:1} as never);
  expect(()=>deserializeWorld(JSON.stringify(forged))).toThrow();
},600_000);
