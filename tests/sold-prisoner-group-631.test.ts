import {expect,test} from 'vitest';
import {applyCommand,stepWorld} from '../src/sim/index.ts';
import {addMaterial} from '../src/sim/materials.ts';
import {interruptWork} from '../src/sim/interrupted-cargo.ts';
import {createPrisonerState} from '../src/sim/prisoner-state.ts';
import {deserializeWorld,serializeWorld,validateWorld} from '../src/sim/serialization.ts';
import {tradingAtContact} from '../src/sim/trade-contact.ts';
import {quoteTrade,tradeGoods} from '../src/sim/trade-goods.ts';
import {joinSoldPrisonerToGroup631,soldPrisonerJoinsGroup631,SOLD_PRISONERS_MAX_631} from '../src/sim/sold-prisoner-group-631.ts';
import {bindBornHumanFaction259,commitCapturedGuest259,validWorldAffiliationFields259} from '../src/sim/world-affiliation-259.ts';
import {generateForeignWorldFactions256,completeWorldFactionRegistry256} from '../src/sim/world-faction-generation.ts';
import {defaultWorldGenerationSettings} from '../src/sim/world-generation-settings.ts';
import {WorldGenerationRandom} from '../src/sim/world-generation-random.ts';
import {deconstructionCamp} from './scenarios/deconstruction.ts';
import {medicalCare} from '../src/sim/medicine-rules.ts';
import {asOldSchema} from './scenarios/old-schema.ts';
import {visitorTradeFixture} from './scenarios/visitors.ts';
import type {SettlementTile} from '../src/sim/world-settlement-placement.ts';
import type {CaravanTraderKind332} from '../src/sim/trader-caravans-332.ts';
import type {VisitorGroup} from '../src/sim/visitor-state.ts';
import type {TradeLine} from '../src/sim/trade-state.ts';
import type {Pawn,World} from '../src/sim/types.ts';

/** A caravan of the given kind at contact with the negotiator; the second colonist is a prisoner to sell. */
function fixture(kind:CaravanTraderKind332){
  const {world:w,traderId,pawnId}=visitorTradeFixture(4);
  const p=w.pawns.find(q=>q.id===pawnId)!,t=w.pawns.find(q=>q.id===traderId)!;
  const g=w.visitors!.groups.find(x=>x.id===t.visitor!.group)!;
  g.caravan332={traderKind:kind,factionId:null};g.durationCore=30000;
  // A person born as a visitor is captured (a clone of the trader's body with all the fields of a born person), then held under the colony's care policy.
  const prisoner=structuredClone(t) as Pawn;
  prisoner.id=w.nextId++;delete prisoner.visitor;prisoner.medicalCare='herbal';
  const free=Array.from({length:w.width*w.height},(_,i)=>({x:i%w.width,z:Math.floor(i/w.width)})).find(c=>c.x>=1&&c.z>=1&&c.x<w.width-1&&c.z<w.height-1&&Math.abs(c.x-p.x)+Math.abs(c.z-p.z)<=4&&w.tiles[c.z*w.width+c.x]!.terrain==='grass'&&!w.pawns.some(q=>q.x===c.x&&q.z===c.z)&&!w.piles.some(i=>i.owner.type==='ground'&&i.owner.x===c.x&&i.owner.z===c.z))!;
  Object.assign(prisoner,free);w.pawns.push(prisoner);
  expect(applyCommand(w,{type:'area',action:'home',from:{x:0,z:0},to:{x:w.width-1,z:w.height-1}}).ok).toBe(true);
  addMaterial(w,'silver',50,{type:'ground',x:2,z:3},'silver');
  expect(applyCommand(w,{type:'order-trade',pawnId:p.id,traderId:t.id}).ok).toBe(true);
  for(let i=0;i<1200&&!tradingAtContact(w,p,t);i++)stepWorld(w);
  if(!tradingAtContact(w,p,t))throw Error('The negotiator never reached the trader.');
  for(const q of w.pawns)if(q!==p&&!q.visitor){q.orders.active=null;q.orders.queue=[];}
  interruptWork(w,prisoner);delete prisoner.hostilityResponse;delete prisoner.interruptedCargo;
  Object.assign(prisoner,{faction:'outlaws',name:'Captif vendu',need:null,state:'idle',path:[],jobId:null,orders:{active:null,queue:[]}});prisoner.prisoner=createPrisonerState(w,prisoner);
  const errors=validateWorld(w);if(errors.length)throw Error(errors.join('\n'));
  return {w,p,t,g,prisoner,pawnId,traderId};
}
function sell(w:World,pawnId:number,traderId:number,prisonerId:number){
  const lines:TradeLine[]=[{prisonerId,quantity:-1}],q=quoteTrade(w,pawnId,traderId,lines);if(!q.ok)throw Error(q.reason);
  const result=applyCommand(w,{type:'trade-execute',pawnId,traderId,lines,quote:q.signature,acceptShortfall:true});
  if(!result.ok)throw Error(result.reason);
}

test('a sold prisoner joins the trader\'s group as one of its members, takes its faction and is never offered back',()=>{
  const {w,p,t,g,prisoner,pawnId,traderId}=fixture('outlander-slaver');
  const apparel=w.piles.filter(i=>i.owner.type==='apparel'&&i.owner.pawnId===prisoner.id).map(i=>i.id);
  expect(prisoner.medicalCare).toBe('herbal');
  sell(w,pawnId,traderId,prisoner.id);
  // Core AddPawnToStock: still on the map, no longer the colony's prisoner, a member of the lord.
  expect(w.pawns.includes(prisoner)).toBe(true);
  expect(prisoner.prisoner).toBeUndefined();expect(prisoner.faction).toBe('outlanders');
  expect(prisoner.visitor).toMatchObject({group:g.id,role:'visitor',phase:g.phase,goal:null,personalFoodIds:[]});
  expect(g.members).toContain(prisoner.id);expect(g.soldIds631).toEqual([prisoner.id]);
  expect(g.slaveIds626??[]).not.toContain(prisoner.id);expect(medicalCare(prisoner)).toBe('herbal'); // The default of a visitor.
  expect(w.prisonDepartures?.some(d=>d.pawnId===prisoner.id)??false).toBe(false);
  // His apparel stays on him; the caravan does not offer him back (soldPrisoners are not goods).
  expect(w.piles.filter(i=>i.owner.type==='apparel'&&i.owner.pawnId===prisoner.id).map(i=>i.id).sort()).toEqual(apparel.sort());
  const goods=tradeGoods(w,p,t);
  expect(goods.slaveGoods626.some(s=>s.pawn===prisoner)).toBe(false);
  expect(goods.pawnGoods.some(s=>s.kind==='prisoner'&&s.pawn===prisoner)).toBe(false);
  const errors=validateWorld(w);if(errors.length)throw Error(errors.join('\n'));
  const written=serializeWorld(w);expect(serializeWorld(deserializeWorld(written))).toBe(written);
  // Two identical games go on identically for a while: he keeps near the trader.
  const a=deserializeWorld(written),b=deserializeWorld(written);
  for(let i=0;i<200;i++){stepWorld(a);stepWorld(b);}
  expect(serializeWorld(a)).toBe(serializeWorld(b));
  expect(validateWorld(a)).toEqual([]);
},300000);

test('the sold prisoner leaves the map with the caravan, and the group list never keeps him once he is arrested',()=>{
  const {w,g,prisoner,pawnId,traderId}=fixture('tribe-slaver');
  sell(w,pawnId,traderId,prisoner.id);
  const id=g.id,members=g.members.slice();
  for(let i=0;i<1500&&g.phase==='arriving';i++)stepWorld(w);
  expect(g.phase).toBe('staying');
  g.arrivedAt=w.tick-Math.floor(g.durationCore/10);g.startedAt=Math.min(g.startedAt,g.arrivedAt);
  for(let i=0;i<3000&&w.visitors!.groups.some(x=>x.id===id);i++)stepWorld(w);
  expect(w.visitors!.groups.some(x=>x.id===id)).toBe(false);
  const gone=w.visitors!.departed.filter(d=>d.group===id);
  expect(gone.map(d=>d.pawn.id).sort()).toEqual(members.sort());
  expect(gone.some(d=>d.pawn.id===prisoner.id)).toBe(true);
  expect(w.pawns.includes(prisoner)).toBe(false);
  expect(w.prisonDepartures?.some(d=>d.pawnId===prisoner.id)??false).toBe(false);
  const errors=validateWorld(w);if(errors.length)throw Error(errors.join('\n'));
  const written=serializeWorld(w);expect(serializeWorld(deserializeWorld(written))).toBe(written);
},300000);

test('the list is a 631 field: refused below it, projected away by the old-schema helper, and forged lists are refused',()=>{
  const {w,g,prisoner,pawnId,traderId}=fixture('outlander-slaver');
  sell(w,pawnId,traderId,prisoner.id);
  const written=serializeWorld(w),raw=JSON.parse(written) as Record<string,unknown>;
  expect(()=>deserializeWorld(JSON.stringify({...raw,schemaVersion:630}))).toThrow();
  const neutral=deserializeWorld(asOldSchema(written,630));
  expect(neutral.visitors!.groups.every(x=>x.soldIds631===undefined)).toBe(true);
  expect(neutral.pawns.some(q=>q.id===prisoner.id)).toBe(false);
  expect(validateWorld(neutral)).toEqual([]);
  // A list naming a stranger, a slave or a duplicate is not a roster.
  const forge=(mutate:(group:Record<string,unknown>)=>void)=>{
    const copy=JSON.parse(written) as {visitors:{groups:Record<string,unknown>[]}};
    mutate(copy.visitors.groups.find(x=>x.id===g.id)!);
    return ()=>deserializeWorld(JSON.stringify(copy));
  };
  expect(forge(group=>{group.soldIds631=[999999];})).toThrow();
  expect(forge(group=>{group.soldIds631=[prisoner.id,prisoner.id];})).toThrow();
  expect(forge(group=>{group.soldIds631=[];})).toThrow();
  expect(forge(group=>{group.slaveIds626=[prisoner.id];})).toThrow();
});

test('a full caravan, an unfinished raid or an imported captive keep the lot 624 exit on foot',()=>{
  const {w,g,prisoner}=fixture('outlander-slaver');
  expect(soldPrisonerJoinsGroup631(w,prisoner,g)).toBe(true);
  expect(soldPrisonerJoinsGroup631(w,prisoner,{...g,soldIds631:Array.from({length:SOLD_PRISONERS_MAX_631},(_,i)=>i+1)} as VisitorGroup)).toBe(false);
  expect(soldPrisonerJoinsGroup631(w,prisoner,{...g,caravan332:undefined} as VisitorGroup)).toBe(false);
  expect(soldPrisonerJoinsGroup631({schemaVersion:630} as unknown as World,prisoner,g)).toBe(false);
  const captured={...prisoner,prisoner:{...prisoner.prisoner!,rwsCapture547:true as const}} as Pawn;
  expect(soldPrisonerJoinsGroup631(w,captured,g)).toBe(false);
});

test('with the world factions the sold person is bound to the trader\'s faction, his dossier moved to the history',()=>{
  const w=deconstructionCamp(2,48);
  const tiles:readonly SettlementTile[]=Array.from({length:128},(_,i)=>({biome:'temperate-forest',hilliness:'flat',neighbours:[(i+127)%128,(i+1)%128]}));
  const foreign=generateForeignWorldFactions256({version:w.schemaVersion,tick:w.tick,tiles,selection:defaultWorldGenerationSettings().factions,population:2,nextFactionId:1,nextSettlementId:1,nextThingId:w.nextId,random:new WorldGenerationRandom(77)} as never);
  if(!foreign.ok)throw Error(foreign.reason);
  const registry=completeWorldFactionRegistry256({version:w.schemaVersion,draft:foreign.draft,playerDef:'PlayerColony',name:'Colonie de contrôle',postWorldRandom:new WorldGenerationRandom(991)});
  if(!registry.ok)throw Error(registry.reason);
  w.worldFactions=registry.registry;w.nextId=foreign.nextThingId;
  const raiderFaction=w.worldFactions.factions.find(f=>f.def==='Pirate')!.id,traderFaction=w.worldFactions.factions.find(f=>f.def==='OutlanderCivil')!.id;
  const p=w.pawns[1]!;p.faction='outlaws';
  expect(bindBornHumanFaction259(w,p,raiderFaction)).toBe(true);
  p.prisoner=createPrisonerState(w,p);commitCapturedGuest259(w,p);
  expect(p.worldAffiliation259).toMatchObject({factionId:raiderFaction,hostFactionId:w.worldFactions.playerFactionId,guestStatus:'Prisoner'});
  const group={id:1,kind:'visitor',members:[],entry:{x:0,z:0},spot:{x:3,z:3},phase:'staying',startedAt:0,arrivedAt:0,durationCore:30000,hostile:false,caravan332:{traderKind:'outlander-slaver',factionId:traderFaction}} as VisitorGroup;
  joinSoldPrisonerToGroup631(w,p,group,traderFaction);
  expect(p.worldAffiliation259).toEqual({revision:1,factionId:traderFaction,hostFactionId:null,guestStatus:'Guest'});
  expect(p.prisoner).toBeUndefined();expect(p.prisonerHistory259).toBeDefined();expect(p.faction).toBe('outlanders');
  expect(validWorldAffiliationFields259(p as unknown as Record<string,unknown>,w.schemaVersion)).toBe(true);
  expect(group.members).toEqual([p.id]);expect(group.soldIds631).toEqual([p.id]);
});
