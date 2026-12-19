import {beforeAll,describe,expect,it,test} from 'vitest';
import {applyCommand,stepWorld} from '../src/sim/engine.ts';
import {addMaterial} from '../src/sim/materials.ts';
import {tradeGoods} from '../src/sim/trade-goods.ts';
import {tradingAtContact} from '../src/sim/trade-contact.ts';
import {arriveTraderCaravan332,enableVisitors,exitVisitor} from '../src/sim/visitors.ts';
import type {HomeVisitorCalendar} from '../src/sim/visitor-state.ts';
import {worldGoodwillChange274} from '../src/sim/world-diplomacy-274.ts';
import {diplomaticGiftGainFromBase274} from '../src/sim/diplomatic-gift-value-274.ts';
import {generateForeignWorldFactions256,completeWorldFactionRegistry256} from '../src/sim/world-faction-generation.ts';
import {defaultWorldGenerationSettings} from '../src/sim/world-generation-settings.ts';
import {WorldGenerationRandom} from '../src/sim/world-generation-random.ts';
import {deserializeWorld,serializeWorld,validateWorld} from '../src/sim/serialization.ts';
import {deconstructionCamp} from './scenarios/deconstruction.ts';
import {asOldSchema} from './scenarios/old-schema.ts';
import {countGuestTend645,goodwillGainForExit645,notifyMemberExitedMap645,requestableTraderKinds645,tryAffectGoodwill645,
 EXIT_HEALTHY_GAIN_645,EXIT_LEADER_GAIN_645,EXIT_TEND_CAP_645,FRIENDLY_EXIT_MIN_GAIN_645,NATURAL_GOODWILL_INTERVAL_CORE_645,NATURAL_GOODWILL_RANGE_645,NATURAL_GOODWILL_STEP_645,
 TRADER_REQUEST_COOLDOWN_CORE_645,TRADER_REQUEST_COST_645,TRADER_REQUEST_DELAY_CORE_645,TRADER_REQUEST_RETRY_CORE_645} from '../src/sim/diplomacy-645.ts';
import {giftFaction645,quoteTradeGift645} from '../src/sim/trade-gift-645.ts';
import {readTraderRequest645} from '../src/sim/trader-request-645.ts';
import {factionCommsAtContact298} from '../src/sim/faction-comms-298.ts';
import {consoleSpot298} from '../src/sim/console-service-298.ts';
import {effectiveCore297} from '../src/sim/core-phase-297.ts';
import {backgroundSkillRefusal} from '../src/sim/colonist-backgrounds.ts';
import {footprintCells} from '../src/sim/definitions.ts';
import {captureStandability} from '../src/sim/furniture-travel.ts';
import {fuelLimit,newBuildingFuel} from '../src/sim/fuel.ts';
import {isNaturalTerrain256,naturalTerrainHas256} from '../src/sim/local-terrain-definitions-256.ts';
import {reconcilePower} from '../src/sim/power.ts';
import {generateGeographicWorldDraft256} from '../src/sim/world-geographic-draft.ts';
import {captureGeneratedGeography256} from '../src/sim/world-geography-owner-256.ts';
import {createGeographicNewGame256} from '../src/sim/geographic-new-game-256.ts';
import {ACTUAL_SHRINES_750_256} from '../src/sim/ancient-temple-orchestration-256.ts';
import {createStartingCandidateRoster,previewStartingCandidate} from '../src/sim/starting-candidates.ts';
import {startingOriginalRequestFromRoster256} from '../src/sim/starting-original-request-256.ts';
import type {SettlementTile} from '../src/sim/world-settlement-placement.ts';
import {SCHEMA_VERSION,type MaterialPile,type Pawn,type Structure,type World} from '../src/sim/types.ts';

const total=(piles:readonly MaterialPile[],item:string)=>piles.filter(p=>p.item===item).reduce((n,p)=>n+p.quantity,0);
const calendar=(w:World)=>w.visitors as HomeVisitorCalendar;
const relationOf=(w:World,id:number)=>{const r=w.worldFactions!,p=r.playerFactionId;return r.relations.find(x=>x.aId===Math.min(id,p)&&x.bId===Math.max(id,p))!;};
const factionOf=(w:World,def:string)=>w.worldFactions!.factions.find(f=>f.def===def)!;
/** Declared light fixture (as the schema 332 and 338 tests): a camp given
 * the real default world faction registry on a synthetic ring of tiles. */
function camp(size=48):World {
 const w=deconstructionCamp(2,size);
 const tiles:readonly SettlementTile[]=Array.from({length:128},(_,i)=>({biome:'temperate-forest',hilliness:'flat',neighbours:[(i+127)%128,(i+1)%128]}));
 const foreign=generateForeignWorldFactions256({version:w.schemaVersion,tick:w.tick,tiles,selection:defaultWorldGenerationSettings().factions,population:2,nextFactionId:1,nextSettlementId:1,nextThingId:w.nextId,random:new WorldGenerationRandom(718)});
 if(!foreign.ok)throw Error(foreign.reason);
 const registry=completeWorldFactionRegistry256({version:w.schemaVersion,draft:foreign.draft,playerDef:'PlayerColony',name:'Colonie de contrôle',postWorldRandom:new WorldGenerationRandom(991)});
 if(!registry.ok)throw Error(registry.reason);
 w.worldFactions=registry.registry;w.nextId=foreign.nextThingId;
 return w;
}
function clock(w:World,tick:number):void {
 w.tick=tick;
 if(w.corePathBudget297)w.corePathBudget297.tick=tick;
 if(w.deterioration)w.deterioration.lastTick=tick;
}
/** The real requested-caravan producer, retried one tick later on refusal. */
function requestedCaravan(w:World,factionId:number,kind:'outlander-bulk'|'outlander-exotic'):{trader:Pawn;members:Pawn[]} {
 enableVisitors(w);
 for(let i=0;i<400&&!calendar(w).groups.some(g=>g.caravan332);i++)if(!arriveTraderCaravan332(w,false,{factionId,kind}))clock(w,w.tick+1);
 const group=calendar(w).groups.find(g=>g.caravan332)!;
 expect(group).toBeDefined();
 expect(group.caravan332).toMatchObject({factionId,traderKind:kind});
 const members=w.pawns.filter(p=>p.visitor?.group===group.id);
 return {trader:members.find(p=>p.visitor!.role==='trader')!,members};
}
function freeCell(w:World,from:{x:number;z:number}):{x:number;z:number} {
 for(let r=1;r<10;r++)for(let dz=-r;dz<=r;dz++)for(let dx=-r;dx<=r;dx++){
  const x=from.x+dx,z=from.z+dz;
  if(x<0||z<0||x>=w.width||z>=w.height||w.tiles[z*w.width+x]!.terrain!=='grass'||w.piles.some(p=>p.owner.type==='ground'&&p.owner.x===x&&p.owner.z===z)||w.pawns.some(p=>p.x===x&&p.z===z))continue;
  return {x,z};
 }
 throw Error('No free cell.');
}

describe('goodwill changes as Core Faction.TryAffectGoodwillWith',()=>{
 test('constants of Core 1.6',()=>{
  expect([EXIT_HEALTHY_GAIN_645,EXIT_LEADER_GAIN_645,EXIT_TEND_CAP_645,FRIENDLY_EXIT_MIN_GAIN_645]).toEqual([12,40,10,4]);
  expect([NATURAL_GOODWILL_RANGE_645,NATURAL_GOODWILL_INTERVAL_CORE_645,NATURAL_GOODWILL_STEP_645]).toEqual([50,3000000,10]);
  expect([TRADER_REQUEST_COST_645,TRADER_REQUEST_DELAY_CORE_645,TRADER_REQUEST_RETRY_CORE_645,TRADER_REQUEST_COOLDOWN_CORE_645]).toEqual([-15,120000,240000,240000]);
 });
 test('thresholds, natural bonus, letters and refusals',()=>{
  const w=camp(32),civil=factionOf(w,'OutlanderCivil'),r=relationOf(w,civil.id);
  Object.assign(r,{goodwill:-60,kind:'neutral'});
  // Toward the natural goodwill (0) a gain gets a quarter of min(60,10): 10 -> 12.
  expect(tryAffectGoodwill645(w,civil.id,10,'essai')).toMatchObject({before:-60,after:-48,kindAfter:'neutral'});
  expect(w.events.at(-1)!.message).toBe(`Relations avec ${civil.name} : -60 → -48 (essai).`);
  // Away from it, no bonus; -75 turns hostile with a letter instead of the message.
  const letters=w.letters352?.archive.length??0;
  expect(tryAffectGoodwill645(w,civil.id,-27,'essai')).toMatchObject({after:-75,kindAfter:'hostile'});
  expect(w.events.at(-1)!.message).toBe(`${civil.name} est désormais hostile (essai) : relations -48 → -75.`);
  expect(w.letters352!.archive.length).toBe(letters+1);
  // Back to neutral only at 0; clamp at 100 and ally at 75.
  expect(tryAffectGoodwill645(w,civil.id,60,'essai')).toMatchObject({after:0,kindAfter:'neutral'});
  expect(tryAffectGoodwill645(w,civil.id,400,'essai')).toMatchObject({after:100,kindAfter:'ally'});
  expect(tryAffectGoodwill645(w,civil.id,5,'essai')).toBeUndefined();
  expect(tryAffectGoodwill645(w,civil.id,0,'essai')).toBeUndefined();
  // CanChangeGoodwillFor: a permanent enemy or a defeated faction never changes.
  const pirate=w.worldFactions!.factions.find(f=>f.def==='Pirate');
  if(pirate)expect(tryAffectGoodwill645(w,pirate.id,10,'essai')).toBeUndefined();
  civil.lifecycle259={revision:1,defeated:true,temporary:false};
  expect(tryAffectGoodwill645(w,civil.id,-10,'essai')).toBeUndefined();
 });
});

describe('a requested caravan, exit goodwill and gifts on a declared camp',()=>{
 test('the requested caravan keeps its faction and kind and never takes a slaver',()=>{
  const w=camp(48),civil=factionOf(w,'OutlanderCivil'),tribe=factionOf(w,'TribeCivil');
  expect(requestableTraderKinds645(civil)).toEqual(['outlander-bulk','outlander-combat','outlander-exotic']);
  expect(requestableTraderKinds645(tribe)).toEqual(['tribe-bulk','tribe-war','tribe-shaman']);
  Object.assign(relationOf(w,civil.id),{goodwill:-80,kind:'hostile'});
  enableVisitors(w);
  expect(arriveTraderCaravan332(w,false,{factionId:civil.id,kind:'outlander-exotic'})).toBe(false);
  expect(calendar(w).groups).toEqual([]);
  Object.assign(relationOf(w,civil.id),{goodwill:80,kind:'ally'});
  const {trader}=requestedCaravan(w,civil.id,'outlander-exotic');
  expect(trader.worldAffiliation259?.factionId).toBe(civil.id);
 });

 test('tends to a guest count once each and pay at its departure (FriendlyExitedMapTended)',()=>{
  const w=camp(48),civil=factionOf(w,'OutlanderCivil'),r=relationOf(w,civil.id);
  Object.assign(r,{goodwill:20,kind:'neutral'});
  const {trader,members}=requestedCaravan(w,civil.id,'outlander-bulk'),doctor=w.pawns.find(p=>!p.visitor&&!p.prisoner)!;
  // Only a colonist's tend to a foreign guest counts.
  countGuestTend645(w,trader,members.find(p=>p!==trader)??trader);
  for(let i=0;i<3;i++)countGuestTend645(w,doctor,trader);
  expect(trader.visitor!.tended645).toBe(3);
  // Healthy friendly guest with tends: 12 + 3, toward natural 0 so no bonus above it.
  expect(goodwillGainForExit645(w,trader,false)).toBe(EXIT_HEALTHY_GAIN_645+3);
  // The real departure of the trader at the map edge.
  trader.visitor!.phase='leaving';trader.path=[];
  const edge=Array.from({length:w.height},(_,z)=>({x:0,z})).find(c=>w.tiles[c.z*w.width]!.terrain==='grass'&&!w.pawns.some(p=>p.x===0&&p.z===c.z))!;
  Object.assign(trader,{x:edge.x,z:edge.z,moveCooldown:0});
  const name=civil.name;
  expect(exitVisitor(w,trader)).toBe(true);
  expect(w.pawns).not.toContain(trader);
  const departed=calendar(w).departed.find(d=>(d as {pawn?:Pawn}).pawn?.id===trader.id||(d as {id?:number}).id===trader.id);
  expect(JSON.stringify(departed??{})).not.toContain('tended645');
  expect(r).toMatchObject({goodwill:35,kind:'neutral'});
  expect(w.events.some(e=>e.message===`Relations avec ${name} : 20 → 35 (soins prodigués à un membre).`)).toBe(true);
 });

 test('a released prisoner gives 12, 40 more for a leader; no gain when bleeding or under 4 for a guest',()=>{
  const w=camp(48),civil=factionOf(w,'OutlanderCivil'),r=relationOf(w,civil.id);
  Object.assign(r,{goodwill:-30,kind:'neutral'});
  const {trader,members}=requestedCaravan(w,civil.id,'outlander-bulk');
  expect(goodwillGainForExit645(w,trader,true)).toBe(12);
  civil.leaderOwnerId=trader.id; // declared: the faction leader as this person
  expect(goodwillGainForExit645(w,trader,true)).toBe(52);
  // Freed: 52 toward natural 0 from -30 gets min(30,52)/4 = 7.5 -> 8 (even rounding), so -30 -> 30.
  notifyMemberExitedMap645(w,trader,true);
  expect(r).toMatchObject({goodwill:30,kind:'neutral'});
  expect(w.events.at(-1)!.message).toBe(`Relations avec ${civil.name} : -30 → 30 (membre libéré en bonne santé).`);
  // A guest without tends brings nothing (gain 0 < 4); two tends alone stay under 4 too when bleeding.
  const guard=members.find(p=>p!==trader)!;
  if(guard){
   notifyMemberExitedMap645(w,guard,false);expect(r.goodwill).toBe(30);
   guard.visitor!.tended645=2;
   expect(goodwillGainForExit645(w,guard,false)).toBe(14);
   guard.mental={...(guard.mental??{}),crisis:{kind:'wander'}} as unknown as Pawn['mental'];
   expect(goodwillGainForExit645(w,guard,false)).toBe(2);
   notifyMemberExitedMap645(w,guard,false);expect(r.goodwill).toBe(30);expect(guard.visitor!.tended645).toBeUndefined();
  }
 });

 test('the gift mode gives goods and silver for Core FactionGiftUtility goodwill, without payment or trade receipt',()=>{
  const w=camp(48),civil=factionOf(w,'OutlanderCivil'),r=relationOf(w,civil.id);
  Object.assign(r,{goodwill:10,kind:'neutral'});
  const {trader}=requestedCaravan(w,civil.id,'outlander-bulk'),negotiator=w.pawns.find(p=>!p.visitor&&!p.prisoner)!;
  expect(applyCommand(w,{type:'area',action:'home',from:{x:0,z:0},to:{x:w.width-1,z:w.height-1}}).ok).toBe(true);
  addMaterial(w,'gold',50,{type:'ground',...freeCell(w,negotiator)},'gold');
  addMaterial(w,'silver',300,{type:'ground',...freeCell(w,negotiator)},'silver');
  expect(applyCommand(w,{type:'order-trade',pawnId:negotiator.id,traderId:trader.id}).ok).toBe(true);
  for(let i=0;i<3000&&!tradingAtContact(w,negotiator,trader);i++)stepWorld(w);
  expect(tradingAtContact(w,negotiator,trader)).toBe(true);
  expect(giftFaction645(w,trader)).toMatchObject({factionId:civil.id,goodwill:r.goodwill});
  const good=tradeGoods(w,negotiator,trader).goods.find(g=>g.side==='sell'&&g.pile.item==='gold'&&!g.refusal)!;
  expect(good).toBeDefined();
  const lines=[{pileId:good.pile.id,quantity:-good.available}];
  // A buy line is no gift.
  const bought=tradeGoods(w,negotiator,trader).goods.find(g=>g.side==='buy'&&!g.refusal)!;
  expect(quoteTradeGift645(w,negotiator.id,trader.id,[{pileId:bought.pile.id,quantity:1}],0).ok).toBe(false);
  expect(quoteTradeGift645(w,negotiator.id,trader.id,lines,100000).ok).toBe(false);
  const quote=quoteTradeGift645(w,negotiator.id,trader.id,lines,200);
  if(!quote.ok)throw Error(quote.reason);
  const f=Math.fround,base=f(f(f(f(good.unitPrice)*f(good.available))/40)+f(f(200)/40));
  const before=r.goodwill,expected=diplomaticGiftGainFromBase274(before,base);
  expect(quote.gain).toBe(expected);
  const silver=total(w.piles.filter(p=>p.owner.type==='ground'),'silver'),ledger=JSON.stringify(w.trade?.recent??[]);
  const stale=JSON.stringify([w.piles,r]);
  expect(applyCommand(w,{type:'trade-gift',pawnId:negotiator.id,traderId:trader.id,lines,silver:200,quote:quote.signature+'x'}).ok).toBe(false);
  expect(JSON.stringify([w.piles,r])).toBe(stale);
  expect(applyCommand(w,{type:'trade-gift',pawnId:negotiator.id,traderId:trader.id,lines,silver:200,quote:quote.signature})).toEqual({ok:true});
  const change=worldGoodwillChange274(before,'neutral',0,expected)!;
  expect(r.goodwill).toBe(change.goodwillAfter);
  expect(total(w.piles.filter(p=>p.owner.type==='ground'),'silver')).toBe(silver-200);
  expect(w.piles.some(p=>p.item==='gold'&&p.owner.type==='ground')).toBe(false);
  expect(JSON.stringify(w.trade?.recent??[])).toBe(ledger);
  expect(w.events.some(e=>e.message===`Relations avec ${civil.name} : ${before} → ${change.goodwillAfter} (cadeau).`)).toBe(true);
 });
});

const drain=<T,>(iter:Generator<unknown,T,void>):T=>{let s=iter.next();while(!s.done)s=iter.next();return s.value;};
let baseline='',pawnId=0,allyId=0,consoleId=0;
/** Prepared property only (as the schema 482 radio tests): one completed
 * console and a fueled generator, and an existing relation set as an
 * alliance. Contact, request, waiting and arrival use the real engine. */
beforeAll(()=>{
 const settings={...defaultWorldGenerationSettings(),rainfall:4,temperature:2} as const;
 const draft=drain(generateGeographicWorldDraft256({seed:'Camp2274 preview 256 🌲',settings,tick:0,nextThingId:1,playerDef:'PlayerColony',playerName:'Radio645'}));
 const geography=captureGeneratedGeography256(draft),scenario='naked-brutality',seed=343017;
 const roster=createStartingCandidateRoster(seed),capable=roster.findIndex(d=>!backgroundSkillRefusal(previewStartingCandidate(seed,d,SCHEMA_VERSION,scenario),'social'));
 [roster[0],roster[capable]]=[roster[capable]!,roster[0]!];
 const startingParty=startingOriginalRequestFromRoster256(seed,roster,scenario);
 const w=drain(createGeographicNewGame256({draft,geography,tile:27029,size:200,scenario,startingParty},{shrines750:ACTUAL_SHRINES_750_256}));
 stepWorld(w,35);
 const p=w.pawns[0]!,r=w.worldFactions!,ally=r.factions.find(f=>f.def==='OutlanderCivil'&&f.leaderOwnerId!==null)!;
 pawnId=p.id;allyId=ally.id;
 Object.assign(relationOf(w,allyId),{goodwill:75,kind:'ally'});
 const stands=captureStandability(w),occupied=new Set(w.structures.flatMap(s=>footprintCells(s)).concat(w.resources.map(q=>({x:q.x,z:q.z}))).map(c=>c.z*w.width+c.x));
 const clear=(c:{x:number;z:number})=>{
  if(!stands(c)||occupied.has(c.z*w.width+c.x))return false;
  const ground=w.tiles[c.z*w.width+c.x]!.terrain;
  return ground==='soil'||isNaturalTerrain256(ground)&&naturalTerrainHas256(ground,'Heavy');
 };
 const choices=Array.from({length:w.tiles.length},(_,i)=>({x:i%w.width,z:Math.floor(i/w.width)})).sort((a,b)=>(a.x-p.x)**2+(a.z-p.z)**2-((b.x-p.x)**2+(b.z-p.z)**2));
 let devices:{console:Structure;generator:Structure}|undefined;
 for(const cell of choices){
  const console:Structure={id:w.nextId,kind:'comms-console',...cell,orientation:0,footprint:'standard',material:'steel',power:{on:true,parentId:w.nextId+1}};
  const generator:Structure={id:w.nextId+1,kind:'wood-generator',x:cell.x-3,z:cell.z,orientation:0,footprint:'standard',material:'steel',power:{on:true,parentId:null},fuel:{...newBuildingFuel('wood-generator'),ticks:fuelLimit('wood-generator')}};
  const cells=[...footprintCells(console),...footprintCells(generator),consoleSpot298(console)];
  if(cells.every(clear)&&new Set(cells.map(c=>c.z*w.width+c.x)).size===cells.length){devices={console,generator};break;}
 }
 w.nextId+=2;w.structures.push(devices!.console,devices!.generator);consoleId=devices!.console.id;reconcilePower(w);
 expect(applyCommand(w,{type:'order-faction-comms',pawnId,factionId:allyId,consoleId})).toEqual({ok:true});
 for(let i=0;i<300&&!factionCommsAtContact298(w,p,allyId,consoleId);i++)stepWorld(w);
 expect(factionCommsAtContact298(w,p,allyId,consoleId)).toBe(true);
 baseline=serializeWorld(w);
},180000);

describe('the radio, the natural goodwill and the save on a geographic colony',()=>{
 it('requests a caravan from an ally: -15 adjusted to -19 at 75, cooldown, reload and identical arrival',()=>{
  const w=deserializeWorld(baseline),r=relationOf(w,allyId),faction=w.worldFactions!.factions.find(f=>f.id===allyId)!;
  const offer=readTraderRequest645(w,pawnId,allyId,consoleId);
  expect(offer.reason).toBeUndefined();
  // CalculateAdjustedGoodwillChange: -15 away from natural 0 at 75 adds -round(3.75).
  expect(offer.cost).toBe(19);
  expect(offer.kinds.map(k=>k.kind)).toEqual(['outlander-bulk','outlander-combat','outlander-exotic']);
  const before=serializeWorld(w);
  expect(applyCommand(w,{type:'request-trader-caravan',pawnId,factionId:allyId,consoleId,traderKind:'outlander-bulk',quote:offer.quote+'x'}).ok).toBe(false);
  expect(applyCommand(w,{type:'request-trader-caravan',pawnId,factionId:allyId,consoleId,traderKind:'outlander-slaver',quote:offer.quote!}).ok).toBe(false);
  expect(serializeWorld(w)).toBe(before);
  const now=effectiveCore297(w);
  expect(applyCommand(w,{type:'request-trader-caravan',pawnId,factionId:allyId,consoleId,traderKind:'outlander-exotic',quote:offer.quote!})).toEqual({ok:true});
  expect(r).toMatchObject({goodwill:56,kind:'ally'});
  expect(faction.diplomacy645).toMatchObject({lastTraderRequestCore:now,queuedTrader:{fireCore:now+120000,traderKind:'outlander-exotic'}});
  expect(readTraderRequest645(w,pawnId,allyId,consoleId).reason).toMatch(/Nouvelle demande possible dans 96 heures/);
  expect(validateWorld(w)).toEqual([]);
  const saved=serializeWorld(w),copy=deserializeWorld(saved);
  expect(serializeWorld(copy)).toBe(saved);
  // Declared shortcut over the two-day wait: the queued arrival is brought
  // forward in both games; the arrival itself is the real producer.
  for(const g of [w,copy])g.worldFactions!.factions.find(f=>f.id===allyId)!.diplomacy645!.queuedTrader!.fireCore=effectiveCore297(g)+20;
  enableVisitors(w);enableVisitors(copy);
  for(let i=0;i<4000&&w.worldFactions!.factions.find(f=>f.id===allyId)!.diplomacy645?.queuedTrader;i++){stepWorld(w);stepWorld(copy);}
  expect(faction.diplomacy645?.queuedTrader).toBeUndefined();
  const group=calendar(w).groups.find(g=>g.caravan332);
  expect(group?.caravan332).toMatchObject({factionId:allyId,traderKind:'outlander-exotic'});
  expect(serializeWorld(copy)).toBe(serializeWorld(w));
  expect(validateWorld(w)).toEqual([]);
 },240000);

 it('drifts back toward the natural goodwill by 10 after the 50-day timer',()=>{
  const w=deserializeWorld(baseline),tribe=w.worldFactions!.factions.find(f=>f.def==='TribeCivil'&&!f.hidden)!,r=relationOf(w,tribe.id);
  Object.assign(r,{goodwill:-60,kind:'neutral'});
  stepWorld(w);
  const since=tribe.diplomacy645?.naturalSinceCore;
  expect(since).toBe(effectiveCore297(w));
  expect(r.goodwill).toBe(-60);
  const copy=deserializeWorld(serializeWorld(w));
  expect(copy.worldFactions!.factions.find(f=>f.id===tribe.id)!.diplomacy645).toEqual(tribe.diplomacy645);
  // Declared shortcut over 50 days, in both games: the timer is set back by
  // its full length (an unsavable instant, stepped over at once).
  for(const g of [w,copy])g.worldFactions!.factions.find(f=>f.id===tribe.id)!.diplomacy645!.naturalSinceCore=effectiveCore297(g)-NATURAL_GOODWILL_INTERVAL_CORE_645+5;
  stepWorld(w);stepWorld(copy);
  expect(r.goodwill).toBe(-48);
  expect(w.events.some(e=>e.message===`Relations avec ${tribe.name} : -60 → -48 (tendance vers la bonne volonté naturelle).`)).toBe(true);
  expect(serializeWorld(copy)).toBe(serializeWorld(w));
  // Back inside the range the timer is cleared.
  Object.assign(r,{goodwill:0,kind:'neutral'});stepWorld(w);
  expect(tribe.diplomacy645).toBeUndefined();
  expect(validateWorld(w)).toEqual([]);
 },120000);

 it('refuses the new fields strictly below schema 645',()=>{
  const w=deserializeWorld(baseline),faction=w.worldFactions!.factions.find(f=>f.id===allyId)!;
  faction.diplomacy645={lastTraderRequestCore:effectiveCore297(w)};
  const saved=serializeWorld(w);
  expect(()=>deserializeWorld(saved)).not.toThrow();
  const old=asOldSchema(saved,644);
  expect(old).not.toContain('diplomacy645');
  expect(()=>deserializeWorld(old)).not.toThrow();
  const raw=JSON.parse(old);
  raw.worldFactions.factions.find((f:{id:number})=>f.id===allyId).diplomacy645={lastTraderRequestCore:1};
  expect(()=>deserializeWorld(JSON.stringify(raw))).toThrow();
  // A future or malformed state is refused at 645 too.
  const bad=JSON.parse(saved);
  bad.worldFactions.factions.find((f:{id:number})=>f.id===allyId).diplomacy645={lastTraderRequestCore:effectiveCore297(w)+100000};
  expect(()=>deserializeWorld(JSON.stringify(bad))).toThrow();
  bad.worldFactions.factions.find((f:{id:number})=>f.id===allyId).diplomacy645={};
  expect(()=>deserializeWorld(JSON.stringify(bad))).toThrow();
  // A guest's tend counter: saved at 645, refused below and when not positive.
  const g=deserializeWorld(baseline);enableVisitors(g);
  const civil=g.worldFactions!.factions.find(f=>f.id===allyId)!;
  for(let i=0;i<400&&!calendar(g).groups.some(x=>x.caravan332);i++)if(!arriveTraderCaravan332(g,false,{factionId:civil.id,kind:'outlander-bulk'}))stepWorld(g);
  const guest=g.pawns.find(p=>p.visitor?.role==='trader')!;
  expect(guest).toBeDefined();
  countGuestTend645(g,g.pawns.find(p=>p.id===pawnId)!,guest);countGuestTend645(g,g.pawns.find(p=>p.id===pawnId)!,guest);
  const tended=serializeWorld(g),reloaded=deserializeWorld(tended);
  expect(reloaded.pawns.find(p=>p.id===guest.id)!.visitor!.tended645).toBe(2);
  expect(serializeWorld(reloaded)).toBe(tended);
  const oldTended=asOldSchema(tended,644);
  expect(oldTended).not.toContain('tended645');
  expect(()=>deserializeWorld(oldTended)).not.toThrow();
  const raw2=JSON.parse(oldTended);
  const visitor=(raw2.pawns as {id:number;visitor?:Record<string,unknown>}[]).find(p=>p.id===guest.id)!.visitor!;
  visitor.tended645=2;
  expect(()=>deserializeWorld(JSON.stringify(raw2))).toThrow();
  const zero=JSON.parse(tended);
  (zero.pawns as {id:number;visitor?:Record<string,unknown>}[]).find(p=>p.id===guest.id)!.visitor!.tended645=0;
  expect(()=>deserializeWorld(JSON.stringify(zero))).toThrow();
 },180000);
});
