/** Schema 657: Core FloatMenuOptionProvider_Trade (the trader's right-click:
 * trade with it, or send its caravan away) and Dialog_Trade opened at contact. */
import {expect,test,vi} from 'vitest';
import {applyCommand,stepWorld} from '../src/sim/index.ts';
import {generateForeignWorldFactions256,completeWorldFactionRegistry256} from '../src/sim/world-faction-generation.ts';
import {defaultWorldGenerationSettings} from '../src/sim/world-generation-settings.ts';
import {WorldGenerationRandom} from '../src/sim/world-generation-random.ts';
import {queryOrderOptions} from '../src/sim/player-orders.ts';
import {tradingAtContact} from '../src/sim/trade-contact.ts';
import {arriveTraderCaravan332,enableVisitors,visitorMayTrade} from '../src/sim/visitors.ts';
import type {HomeVisitorCalendar} from '../src/sim/visitor-state.ts';
import {createDeteriorationState} from '../src/sim/deterioration-content.ts';
import {validateWorld} from '../src/sim/serialization.ts';
import {validTradeShape} from '../src/sim/trade-save.ts';
import {createNativeLocalTrade} from '../src/ui3d/native-local-trade.ts';
import type {NativePage,NativeUiState} from '../src/ui3d/native-contract.ts';
import {deconstructionCamp} from './scenarios/deconstruction.ts';
import {visitorTradeFixture} from './scenarios/visitors.ts';
import {asOldSchema} from './scenarios/old-schema.ts';
import type {Command,World} from '../src/sim/types.ts';

const trades=(w:World,pawnId:number,at:{x:number;z:number})=>queryOrderOptions(w,pawnId,{x:at.x,z:at.z},false).filter(o=>o.gesture633?.type==='order-trade');

test('a visiting merchant is traded with from the right-click menu, and the window opens at contact',async()=>{
  const f=visitorTradeFixture(),w=f.world;w.deterioration=createDeteriorationState(w.seed,w.tick);
  const trader=w.pawns.find(p=>p.id===f.traderId)!,pawn=w.pawns.find(p=>p.id===f.pawnId)!;
  const options=trades(w,pawn.id,trader);
  // LordJob_VisitColony: no dismissal for a guest with goods.
  expect(options.map(o=>[o.label.startsWith('Commercer avec'),o.enabled])).toEqual([[true,true]]);
  let page:NativePage|undefined;const show=vi.fn((next:NativePage)=>{page=next;});
  const state={world:w,epoch:1,panel:null,category:'orders',tool:'select',orientation:0,selectedPawnIds:[],selectedObjects:[],constructionMaterial:'wood',creationStorage:{priority:3,filters:{}},speed:1,hasGame:true,busy:false,saves:[]} as unknown as NativeUiState;
  let free=false;
  const manager=createNativeLocalTrade({readState:()=>state,command:async(c:Command)=>applyCommand(w,c),resume:async()=>{},show,close:()=>{page=undefined;},isCurrent:()=>manager.ownsPage(page?.id),mayOpen:()=>free,focusPawn:()=>{}});
  expect(applyCommand(w,options[0]!.gesture633!).ok).toBe(true);
  manager.update();expect(show).not.toHaveBeenCalled();
  for(let i=0;i<1200&&!tradingAtContact(w,pawn,trader);i++)stepWorld(w);
  expect(tradingAtContact(w,pawn,trader)).toBe(true);
  manager.update();expect(show).not.toHaveBeenCalled();
  free=true;manager.update();expect(page?.title).toBe('Visiteurs et commerce');expect(page?.forcePause).toBe(true);
});
/** The camp owns no planet for its registry: that one refusal is the fixture's. */
const errors=(w:World)=>validateWorld(w).filter(e=>!e.startsWith('Faction owner requires its actual geo'));
/** The control camp of trader-caravans-332 with a real faction registry. */
function caravan():{w:World;pawnId:number;traderId:number} {
  const w=deconstructionCamp(1,48);
  const tiles=Array.from({length:128},(_,i)=>({biome:'temperate-forest' as const,hilliness:'flat' as const,neighbours:[(i+127)%128,(i+1)%128]}));
  const foreign=generateForeignWorldFactions256({version:w.schemaVersion,tick:w.tick,tiles,selection:defaultWorldGenerationSettings().factions,population:2,nextFactionId:1,nextSettlementId:1,nextThingId:w.nextId,random:new WorldGenerationRandom(718)});
  if(!foreign.ok)throw Error(foreign.reason);
  const registry=completeWorldFactionRegistry256({version:w.schemaVersion,draft:foreign.draft,playerDef:'PlayerColony',name:'Colonie de contrôle',postWorldRandom:new WorldGenerationRandom(991)});
  if(!registry.ok)throw Error(registry.reason);
  w.worldFactions=registry.registry;w.nextId=foreign.nextThingId;enableVisitors(w,true);
  for(let i=0;i<40&&!arriveTraderCaravan332(w);i++)stepWorld(w);
  const trader=w.pawns.find(p=>p.visitor?.role==='trader')!;expect(trader).toBeDefined();
  return {w,pawnId:w.pawns.find(p=>!p.visitor)!.id,traderId:trader.id};
}
test('a trader caravan can be sent away at contact, before its halt ends',()=>{
  const {w,pawnId,traderId}=caravan(),trader=w.pawns.find(p=>p.id===traderId)!,pawn=w.pawns.find(p=>p.id===pawnId)!;
  const options=trades(w,pawnId,trader);expect(options).toHaveLength(2);expect(options[1]).toMatchObject({label:'Congédier la caravane commerciale',enabled:true});
  expect(applyCommand(w,options[1]!.gesture633!).ok).toBe(true);expect(pawn.trade).toMatchObject({traderId,phase:'approach',dismiss657:true});
  expect(errors(w)).toEqual([]);const row=pawn as unknown as Record<string,unknown>;
  expect([validTradeShape(row,657,w),validTradeShape(row,656,w),validTradeShape({trade:{...pawn.trade,phase:'ready'}},657,w)]).toEqual([true,false,false]);
  expect((JSON.parse(asOldSchema(JSON.stringify(w),656)) as World).pawns.find(p=>p.id===pawnId)!.trade).toBeUndefined();
  const group=(w.visitors as HomeVisitorCalendar).groups.find(g=>g.caravan332)!;expect(group.phase).not.toBe('leaving');
  for(let i=0;i<900&&pawn.trade;i++)stepWorld(w);
  expect(pawn.trade).toBeUndefined();expect(group).toMatchObject({phase:'leaving',reason:'timeout'});
  expect(w.events.some(e=>e.message.includes('a été congédiée et repart'))).toBe(true);
  expect(visitorMayTrade(w,trader)).toBe(false);expect(trades(w,pawnId,trader)).toEqual([]);expect(errors(w)).toEqual([]);
});
