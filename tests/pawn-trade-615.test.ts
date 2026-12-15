import {expect,test,vi} from 'vitest';
import {applyCommand,stepWorld} from '../src/sim/index.ts';
import {adoptAsColonyAnimal} from '../src/sim/animal-handling.ts';
import {addMaterial} from '../src/sim/materials.ts';
import {interruptWork} from '../src/sim/interrupted-cargo.ts';
import {moodThoughts} from '../src/sim/mood.ts';
import {gainMoodPoolMemory350,moodPoolMemoryThoughts350} from '../src/sim/mood-pool-memories-350.ts';
import {createDeteriorationState} from '../src/sim/deterioration-content.ts';
import {createNativeLocalTrade} from '../src/ui3d/native-local-trade.ts';
import type {NativePage,NativeUiState} from '../src/ui3d/native-contract.ts';
import {humanMarketValue,livingAnimalMarketValue} from '../src/sim/pawn-market-value.ts';
import {pawnSellPrice615,SCHEMA_PAWN_TRADE_615} from '../src/sim/pawn-trade-615.ts';
import {createPrisonerState} from '../src/sim/prisoner-state.ts';
import {deserializeWorld,serializeWorld,validateWorld} from '../src/sim/serialization.ts';
import {opinionCauses} from '../src/sim/social-state.ts';
import {tradingAtContact} from '../src/sim/trade-contact.ts';
import {quoteTrade,tradeGoods,tradeImprovement} from '../src/sim/trade-goods.ts';
import {prepareLiveStock407} from '../src/sim/trader-animals-407.ts';
import {admitCarriers390} from '../src/sim/visitor-carriers-390.ts';
import type {CaravanTraderKind332} from '../src/sim/trader-caravans-332.ts';
import type {TradeLine} from '../src/sim/trade-state.ts';
import {SCHEMA_VERSION,type Command,type Pawn,type World} from '../src/sim/types.ts';
import type {WildAnimal} from '../src/sim/wildlife-state.ts';
import {asOldSchema} from './scenarios/old-schema.ts';
import {visitorTradeFixture} from './scenarios/visitors.ts';

/** A caravan of the given Core kind at contact with the negotiator; the
 * second colonist becomes a prisoner, the third is his sibling, the fourth
 * a psychopath. */
/** `version`: the schema the sale runs under (the 624 contract of a sold prisoner walking out alone is the one of the schemas before 631). */
function fixture(kind:CaravanTraderKind332,version?:number){
  const {world:w,traderId,pawnId}=visitorTradeFixture(4);
  const p=w.pawns.find(q=>q.id===pawnId)!,t=w.pawns.find(q=>q.id===traderId)!;
  const g=w.visitors!.groups.find(x=>x.id===t.visitor!.group)!;
  g.caravan332={traderKind:kind,factionId:null};g.durationCore=30000;
  const [prisoner,sibling,psychopath]=w.pawns.filter(q=>q!==p&&!q.visitor) as [Pawn,Pawn,Pawn];
  psychopath.traits=['psychopath'];
  expect(applyCommand(w,{type:'area',action:'home',from:{x:0,z:0},to:{x:w.width-1,z:w.height-1}}).ok).toBe(true);
  addMaterial(w,'silver',50,{type:'ground',x:2,z:3},'silver');
  contact(w,p,t);
  // Captured once the negotiator stands at the trader: with no prison room
  // to hold him, a later tick would start his escape.
  for(const q of w.pawns)if(q!==p&&!q.visitor){q.orders.active=null;q.orders.queue=[];}
  interruptWork(w,prisoner);delete prisoner.hostilityResponse;delete prisoner.interruptedCargo;
  Object.assign(prisoner,{faction:'outlaws',name:'Captif vendu',need:null,state:'idle',path:[],jobId:null});prisoner.prisoner=createPrisonerState(w,prisoner);
  w.relationships={links:[{kind:'sibling',aId:Math.min(prisoner.id,sibling.id),bId:Math.max(prisoner.id,sibling.id),recordedAt:w.tick}]};
  const errors=validateWorld(w);if(errors.length)throw Error(errors.join('\n'));
  if(version!==undefined)(w as {schemaVersion:number}).schemaVersion=version;
  return {w,p,t,g,prisoner,sibling,psychopath,pawnId,traderId};
}
function contact(w:World,p:Pawn,t:Pawn){
  expect(applyCommand(w,{type:'order-trade',pawnId:p.id,traderId:t.id}).ok).toBe(true);
  for(let i=0;i<1200&&!tradingAtContact(w,p,t);i++)stepWorld(w);
  if(!tradingAtContact(w,p,t))throw Error('The negotiator never reached the trader.');
}
/** A colony goose, named as lot 606 names it, bonded to a colonist. */
function colonyGoose(w:World,bondedTo:Pawn):WildAnimal {
  const [goose]=prepareLiveStock407(w,[{species:'goose',sex:'female'}],1,w.nextId++,[{x:bondedTo.x,z:bondedTo.z}],[{x:bondedTo.x,z:bondedTo.z}]);
  admitCarriers390(w,[goose!]);delete goose!.traderCarrier390;
  adoptAsColonyAnimal(w,goose!);
  goose!.startingPet={...goose!.startingPet!,bondedPawnId:bondedTo.id};
  return goose!;
}
function execute(w:World,pawnId:number,traderId:number,lines:TradeLine[]){
  const q=quoteTrade(w,pawnId,traderId,lines);if(!q.ok)throw Error(q.reason);
  const result=applyCommand(w,{type:'trade-execute',pawnId,traderId,lines,quote:q.signature,acceptShortfall:true});
  if(!result.ok)throw Error(result.reason);
  return q;
}
const memories=(p:Pawn,kind:string)=>(p.roomMemories??[]).filter(m=>m.kind===kind);
const grudges=(p:Pawn,kind:string)=>(p.social?.memories??[]).filter(m=>m.kind===kind);
function roundTrip(w:World){
  const errors=validateWorld(w);if(errors.length)throw Error(errors.join('\n'));
  const written=serializeWorld(w);
  expect(serializeWorld(deserializeWorld(written))).toBe(written);
  // A save holding this schema's sales is refused one schema earlier, and
  // the old-schema projection drops them.
  const raw=JSON.parse(written) as World;Object.assign(raw,{schemaVersion:SCHEMA_PAWN_TRADE_615-1});
  expect(()=>deserializeWorld(JSON.stringify(raw))).toThrow();
  return validateWorld(deserializeWorld(asOldSchema(written,SCHEMA_PAWN_TRADE_615-1)));
}

test('a slaver buys a secure prisoner at Core\'s price; he leaves with his apparel and the colony remembers',()=>{
  const {w,p,t,prisoner,sibling,psychopath,pawnId,traderId}=fixture('outlander-slaver',630);
  const improvement=tradeImprovement(p),value=humanMarketValue(prisoner),price=pawnSellPrice615(value,improvement)!;
  expect(price).toBeCloseTo(Math.min(value*1.4*(1-improvement)>99.5?Math.round(value*1.4*(1-improvement)):value*1.4*(1-improvement),Math.round(value*.6*(1+improvement))),0);
  const offer=tradeGoods(w,p,t).pawnGoods.find(g=>g.kind==='prisoner'&&g.pawn===prisoner);
  expect(offer).toMatchObject({kind:'prisoner',unitPrice:price});
  expect(offer?.refusal).toBeUndefined();
  // A free colonist is never offered.
  expect(tradeGoods(w,p,t).pawnGoods.some(g=>g.kind==='prisoner'&&g.pawn===sibling)).toBe(false);
  const apparel=w.piles.filter(i=>i.owner.type==='apparel'&&i.owner.pawnId===prisoner.id).map(i=>i.id);
  const silverBefore=w.piles.filter(i=>i.item==='silver'&&i.owner.type==='ground').reduce((n,i)=>n+i.quantity,0);
  const q=execute(w,pawnId,traderId,[{prisonerId:prisoner.id,quantity:-1}]);
  // The sale ran under 630; the world goes on at the current schema, a save in progress with a prisoner already on his way out.
  (w as {schemaVersion:number}).schemaVersion=SCHEMA_VERSION;
  expect(q.net).toBe(-Math.round(price));
  // Schema 624: he is not gone at once; he stays, sold, and walks to the map exit.
  expect(w.pawns.includes(prisoner)).toBe(true);
  expect(prisoner.prisoner).toMatchObject({mode:'release',releasedAt:w.tick,sold624:true});
  expect(w.prisonDepartures?.some(d=>d.pawnId===prisoner.id)??false).toBe(false);
  expect(tradeGoods(w,p,t).pawnGoods.some(g=>g.kind==='prisoner'&&g.pawn===prisoner)).toBe(false);
  const cell={x:prisoner.x,z:prisoner.z};
  for(let i=0;i<4000&&w.pawns.includes(prisoner);i++)stepWorld(w);
  expect(w.pawns.includes(prisoner)).toBe(false);
  expect(w.prisonDepartures?.at(-1)).toMatchObject({pawnId:prisoner.id,reason:'sold',cell:expect.not.objectContaining(cell)});
  expect(w.prisonDepartures!.at(-1)!.releasedAt).toBeUndefined();
  expect(w.prisonDepartures!.at(-1)!.items.map(i=>i.id).sort()).toEqual(apparel.sort());
  // He is neither an escape nor a release: nobody remembers either.
  expect(memories(sibling,'colony-prisoner-escaped')).toHaveLength(0);
  const silverAfter=w.piles.filter(i=>i.item==='silver'&&i.owner.type==='ground').reduce((n,i)=>n+i.quantity,0);
  expect(silverAfter-silverBefore).toBe(q.paid<0?-q.paid:0);
  expect(w.trade?.recent.at(-1)?.lines).toEqual([{prisonerId:prisoner.id,name:'Captif vendu',quantity:-1,unitPrice:price}]);
  // KnowPrisonerSold for every other colonist but the psychopath and the negotiator.
  expect(memories(sibling,'prisoner-sold')).toHaveLength(1);
  expect(memories(psychopath,'prisoner-sold')).toHaveLength(0);
  expect(memories(p,'prisoner-sold')).toHaveLength(0);
  expect(moodThoughts(w,sibling).find(x=>x.id==='mood350-prisoner-sold')).toMatchObject({offset:-3});
  // SoldMyLovedOne: the sibling's mood and opinion of the negotiator.
  expect(memories(sibling,'sold-my-loved-one')).toMatchObject([{otherId:p.id}]);
  expect(moodThoughts(w,sibling).find(x=>x.id==='mood350-sold-my-loved-one')).toMatchObject({offset:-10});
  expect(grudges(sibling,'sold-my-loved-one')).toMatchObject([{otherId:p.id,offset:-10}]);
  expect(opinionCauses(sibling,p.id,w.tick,w).some(c=>c.label==='A vendu un être cher')).toBe(true);
  expect(memories(psychopath,'sold-my-loved-one')).toHaveLength(0);
  expect(roundTrip(w)).toEqual([]);
});

test('Core refusals: a merchant without slaves, a downed or escaping prisoner, a schema 614 basket',()=>{
  const {w,p,t,prisoner,pawnId,traderId}=fixture('outlander-bulk');
  expect(tradeGoods(w,p,t).pawnGoods.find(g=>g.kind==='prisoner'&&g.pawn===prisoner)?.refusal).toBe('Ce marchand n’achète pas de personnes.');
  const lines:TradeLine[]=[{prisonerId:prisoner.id,quantity:-1}];
  expect(quoteTrade(w,pawnId,traderId,lines)).toMatchObject({ok:false,reason:'Ce marchand n’achète pas de personnes.'});
  w.visitors!.groups.find(g=>g.id===t.visitor!.group)!.caravan332!.traderKind='tribe-slaver';
  expect(quoteTrade(w,pawnId,traderId,lines).ok).toBe(true);
  prisoner.prisoner!.escape={x:0,z:0};
  expect(tradeGoods(w,p,t).pawnGoods.some(g=>g.kind==='prisoner')).toBe(false);
  delete prisoner.prisoner!.escape;
  const was=prisoner.state;prisoner.state='downed';
  expect(tradeGoods(w,p,t).pawnGoods.some(g=>g.kind==='prisoner')).toBe(false);
  prisoner.state=was;
  (w as {schemaVersion:number}).schemaVersion=614;
  expect(tradeGoods(w,p,t).pawnGoods).toEqual([]);
  expect(quoteTrade(w,pawnId,traderId,lines)).toMatchObject({ok:false,reason:'Panier invalide.'});
});

test('a bonded colony animal sold to a merchant who handles its race joins his animals for sale and can be bought back',()=>{
  const {w,p,t,g,sibling,pawnId,traderId}=fixture('outlander-bulk');
  const goose=colonyGoose(w,sibling),name=goose.startingPet!.name;
  expect(validateWorld(w)).toEqual([]);
  const improvement=tradeImprovement(p),price=pawnSellPrice615(livingAnimalMarketValue(goose)!,improvement)!;
  expect(tradeGoods(w,p,t).pawnGoods.find(x=>x.kind==='animal'&&x.animal===goose)).toMatchObject({unitPrice:price});
  execute(w,pawnId,traderId,[{animalId:goose.id,quantity:-1}]);
  expect(goose.domestic).toBeUndefined();
  expect(goose.traderCarrier390).toMatchObject({group:g.id,forSale407:true});
  expect(g.carrierIds390).toContain(goose.id);
  expect(goose.startingPet).toEqual({revision:1,name,numerical:true});
  expect(w.trade?.recent.at(-1)?.lines).toEqual([{animalId:goose.id,species:'goose',quantity:-1,unitPrice:price}]);
  // SoldMyBondedAnimal and its mood version for the bonded colonist.
  expect(memories(sibling,'sold-my-bonded-animal')).toHaveLength(1);
  expect(moodThoughts(w,sibling).find(x=>x.id==='mood350-sold-my-bonded-animal')).toMatchObject({offset:-10});
  expect(grudges(sibling,'sold-my-bonded-animal')).toMatchObject([{otherId:p.id,offset:-10}]);
  expect(roundTrip(w)).toEqual([]);
  // Bought back from the same caravan, at the buy price, with its name.
  const buyBack=tradeGoods(w,p,t).animalGoods.find(x=>x.animal===goose);
  expect(buyBack?.unitPrice).toBeGreaterThanOrEqual(price);
  addMaterial(w,'silver',500,{type:'ground',x:3,z:3},'silver');
  contact(w,p,t);
  execute(w,pawnId,traderId,[{animalId:goose.id,quantity:1}]);
  expect(goose.domestic).toBeDefined();
  expect(goose.startingPet?.name).toBe(name);
  expect(validateWorld(w)).toEqual([]);
});

test('a merchant whose animal generator ignores the race refuses it',()=>{
  const {w,p,t,sibling,pawnId,traderId}=fixture('tribe-war');
  const goose=colonyGoose(w,sibling);
  expect(tradeGoods(w,p,t).pawnGoods.find(x=>x.kind==='animal'&&x.animal===goose)?.refusal).toBe('Ce marchand n’achète pas cette espèce.');
  expect(quoteTrade(w,pawnId,traderId,[{animalId:goose.id,quantity:-1}])).toMatchObject({ok:false});
});

test('SoldMyLovedOne groups its mood by negotiator: two sales by one stack at 0.75, a third about him renews the oldest',()=>{
  const p={roomMemories:[]} as unknown as Pawn;
  gainMoodPoolMemory350(p,'sold-my-loved-one',100,7);gainMoodPoolMemory350(p,'sold-my-loved-one',110,7);gainMoodPoolMemory350(p,'sold-my-loved-one',120,9);
  expect(moodPoolMemoryThoughts350(p.roomMemories!,130).find(t=>t.id==='mood350-sold-my-loved-one')?.offset).toBeCloseTo(-10*1.75-10);
  gainMoodPoolMemory350(p,'sold-my-loved-one',140,7);
  expect(p.roomMemories!.filter(m=>m.otherId===7).map(m=>m.expiresAt)).toEqual([110+720000,140+720000]);
});

async function settled():Promise<void>{for(let i=0;i<8;i++)await Promise.resolve();}
test('the trade window lists the prisoner and sells him through the signed command',async()=>{
  const {world:w,traderId,pawnId}=visitorTradeFixture(2);
  w.deterioration=createDeteriorationState(w.seed,w.tick);
  expect(applyCommand(w,{type:'area',action:'home',from:{x:0,z:0},to:{x:31,z:31}}).ok).toBe(true);
  const g=w.visitors!.groups.find(x=>x.members.includes(traderId))!;g.caravan332={traderKind:'outlander-slaver',factionId:null};g.durationCore=30000;
  let page:NativePage|undefined;
  const state:NativeUiState={world:w,epoch:1,panel:null,category:'orders',tool:'select',orientation:0,selectedPawnIds:[],selectedObjects:[],constructionMaterial:'wood',
    creationStorage:{priority:3,filters:{wood:true,food:true}},speed:1,hasGame:true,busy:false,saves:[]};
  const options={readState:()=>state,command:vi.fn(async(command:Command)=>applyCommand(state.world!,command)),resume:vi.fn(async()=>{state.speed=1;}),
    show:(next:NativePage)=>{page=next;},close:vi.fn(()=>{page=undefined;}),isCurrent:():boolean=>manager.ownsPage(page?.id),focusPawn:vi.fn(),focusCell:vi.fn()};
  const manager=createNativeLocalTrade(options);
  const control=(id:string)=>[...page!.rows.flatMap(row=>row.controls??[]),...page!.actions??[]].find(c=>c.id===`native-local-trade-${id}`)!;
  const click=async(id:string)=>{expect(control(id),id).toBeDefined();await control(id).onActivate();await settled();};
  const p=w.pawns.find(q=>q.id===pawnId)!,t=w.pawns.find(q=>q.id===traderId)!;
  await manager.openVisitors();await click('approach');
  for(let i=0;i<1200&&!tradingAtContact(w,p,t);i++)stepWorld(w);
  const prisoner=w.pawns.find(q=>q!==p&&!q.visitor)!;
  interruptWork(w,prisoner);delete prisoner.hostilityResponse;
  Object.assign(prisoner,{faction:'outlaws',need:null,state:'idle',path:[],jobId:null});prisoner.prisoner=createPrisonerState(w,prisoner);
  manager.update();await settled();
  const row=page!.rows.find(r=>r.id===`native-local-trade-good-prisoner:${prisoner.id}`);
  expect(row?.label).toContain('prisonnier');
  // This trader carries less silver than the prisoner is worth: the shortfall must be accepted.
  await click(`good-prisoner:${prisoner.id}-more`);await click('accept-shortfall');await click('check-quote');
  if(page!.id!=='native-local-trade-confirm')throw Error(page!.rows.map(r=>`${r.id}: ${r.label} ${r.value??''}`).join('\n'));
  await click('confirm-apply');
  expect(options.command.mock.calls.filter(([c])=>c.type==='trade-execute').map(([c])=>(c as {lines:TradeLine[]}).lines)).toEqual([[{prisonerId:prisoner.id,quantity:-1}]]);
  // Schema 631: he joins the caravan's group (Core's soldPrisoners) instead of walking out alone.
  expect(prisoner.prisoner).toBeUndefined();
  expect(prisoner.visitor).toMatchObject({group:g.id,role:'visitor'});
  expect(g.soldIds631).toEqual([prisoner.id]);
  manager.dispose();
});

test('schema 624: a sold prisoner walking out is saved with his sale, refused one schema earlier, and an imported prisoner still leaves at once',()=>{
  const {w,p,prisoner,pawnId,traderId}=fixture('tribe-slaver',630);
  execute(w,pawnId,traderId,[{prisonerId:prisoner.id,quantity:-1}]);
  (w as {schemaVersion:number}).schemaVersion=SCHEMA_VERSION;
  expect(prisoner.prisoner).toMatchObject({mode:'release',sold624:true});
  const errors=validateWorld(w);if(errors.length)throw Error(errors.join('\n'));
  const written=serializeWorld(w);
  expect(serializeWorld(deserializeWorld(written))).toBe(written);
  // The marker does not exist below 624: strictly refused, and the projection reads as a released prisoner.
  const raw=JSON.parse(written) as World;Object.assign(raw,{schemaVersion:623});
  expect(()=>deserializeWorld(JSON.stringify(raw))).toThrow();
  const projected=asOldSchema(written,623);
  expect(projected).not.toContain('sold624');
  expect(validateWorld(deserializeWorld(projected))).toEqual([]);
  // Only a prisoner who is released and not imported carries it.
  const bad=JSON.parse(written) as World;
  const record=(bad.pawns.find(q=>q.id===prisoner.id)!.prisoner as unknown as Record<string,unknown>);
  record.mode='maintain';
  expect(()=>deserializeWorld(JSON.stringify(bad))).toThrow();
  // Two identical games walk him out on the same tick.
  const a=deserializeWorld(written),b=deserializeWorld(written);
  for(let i=0;i<4000&&a.pawns.some(q=>q.id===prisoner.id);i++){stepWorld(a);stepWorld(b);}
  expect(a.pawns.some(q=>q.id===prisoner.id)).toBe(false);
  expect(serializeWorld(a)).toBe(serializeWorld(b));
  expect(a.prisonDepartures?.at(-1)).toMatchObject({pawnId:prisoner.id,reason:'sold'});
  expect(p.id).toBe(pawnId);
},300_000);
