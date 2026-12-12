import {readFileSync} from 'node:fs';
import {beforeAll,expect,test} from 'vitest';
import {ImportContext} from '../src/import/rimworld/convert.ts';
import {importRwsWorldQuests} from '../src/import/rimworld/import-world-quests.ts';
import {ImportNotes} from '../src/import/rimworld/notes.ts';
import {readRwsSave} from '../src/import/rimworld/rws-save.ts';
import {at,parseXml} from '../src/import/rimworld/xml.ts';
import {effectiveCore297} from '../src/sim/core-phase-297.ts';
import {withGroupExchange} from '../src/sim/group-reorganization-balance.ts';
import {deserializeWorld,serializeWorld,setMigrationStepValidation} from '../src/sim/serialization.ts';
import {departureBaseline,type AwayGroup} from '../src/sim/group-capture.ts';
import {emptyGroupLedger} from '../src/sim/group-loading.ts';
import {newGroupFreight} from '../src/sim/group-freight.ts';
import {newGroupProvisions} from '../src/sim/group-provisions.ts';
import {openGroupReorganization} from '../src/sim/group-reorganization-balance.ts';
import {refreshStock} from '../src/sim/materials.ts';
import {releaseAssignments} from '../src/sim/work-release.ts';
import {worldSettlementAccess256} from '../src/sim/world-faction-access.ts';
import {prepareTradeRequestFulfill284,quoteTradeRequestFulfill284} from '../src/sim/trade-request-fulfill-284.ts';
import type {MaterialPile} from '../src/sim/types.ts';
import {worldGroupContext} from '../src/sim/world-map-context.ts';
import {validateTradeRequests284} from '../src/sim/trade-request-save-284.ts';
import {stripFutureContent} from './scenarios/old-schema.ts';
import type {World} from '../src/sim/types.ts';

const ECLAIRCIES='public/test-saves/v419/les-eclaircies.json';
let baseline:string,groupId:number,settlementId:number;
beforeAll(()=>{
 // Load the old map with the game's source/final guards. This fixture tests
 // trade custody in 393. The migration suites still validate every step.
 const w=(()=>{
  setMigrationStepValidation(false);
  try{return deserializeWorld(readFileSync(ECLAIRCIES,'utf8'));}
  finally{setMigrationStepValidation(true);}
 })();
 const factions=w.worldFactions!,target=factions.settlements.find(s=>{const access=worldSettlementAccess256(factions,s.id);return access.ok&&access.canTrade;})!;
 settlementId=target.id;
 // Prepared arrival at a real settlement, with the original pawn and wardrobe.
 const pawn=w.pawns[0]!,tick=w.tick,originMapId=w.worldMaps!.rootMapId!;
 releaseAssignments(w,pawn);
 delete pawn.motion;
 Object.assign(pawn,{moveCooldown:0,planCooldown:0,path:[],orders:{active:null,queue:[]},state:'idle'});
 const items=w.piles.filter(p=>'pawnId'in p.owner&&p.owner.pawnId===pawn.id);
 w.piles=w.piles.filter(p=>!items.includes(p));w.pawns.shift();refreshStock(w);
 const context={seed:w.seed,width:w.width,height:w.height,climate:w.climate,site:w.site,...w.scenario?{scenario:w.scenario}:{}};
 groupId=w.planet!.nextGroupId++;
 const group:AwayGroup={id:groupId,startedAt:tick,departedAt:tick,lastPersonalTick:tick,
  destination:target.tile,tile:target.tile,phase:'at-site',route:[target.tile],segment:null,stop:{kind:'at-site'},paused:false,
  members:[pawn],items,entry:{x:pawn.x,z:pawn.z},ledger:emptyGroupLedger(),freight:newGroupFreight(),provisions:newGroupProvisions(),
  baseline:departureBaseline(items,true,tick,true)!};
 group.reorganization=openGroupReorganization(group,w.worldGroups!.losses,tick,[{pawnId:pawn.id,originMapId,context}]);
 w.worldGroups!.groups.push({originMapId,localMapId:null,context,state:group});w.worldGroups!.selectedGroupId=groupId;
 baseline=serializeWorld(w);
},120000);

function prepare(countAtSettlement=2){
 const w=deserializeWorld(baseline);
 const target=w.worldFactions!.settlements.find(s=>s.id===settlementId)!;
 const g=w.worldGroups!.groups.find(r=>r.state.id===groupId)!.state;
 if(!('members'in g))throw Error('Caravane préparée absente.');
 const now=effectiveCore297(w),offered=now-105,accepted=now-53,duration=720000,expiry=accepted+duration;
 const save={...readRwsSave(readFileSync('tests/fixtures/rws/petite-colonie.rws','utf8')),ticksGame:now};
 const sourceSettlement=parseXml(`<li Class="Settlement"><def>Settlement</def><ID>701</ID><tile>${target.tile},0</tile><faction>Faction_701</faction><requestThingDef>BionicArm</requestThingDef><requestCount>${countAtSettlement}</requestCount><expiration>${expiry}</expiration></li>`);
 at(save.world!.node,'worldObjects/worldObjects')!.children.push(sourceSettlement);
 const q=701,signal=`Quest${q}.settlement.TradeRequestFulfilled`;
 const quest=parseXml(`<questManager><quests><li><id>${q}</id><root>TradeRequest</root>
   <appearanceTick>${offered}</appearanceTick><acceptanceTick>${accepted}</acceptanceTick><acceptanceExpireTick>${offered+300000}</acceptanceExpireTick><parts>
   <li Class="QuestPart_InitiateTradeRequest"><settlement>WorldObject_701</settlement><requestedThingDef>BionicArm</requestedThingDef><requestedCount>2</requestedCount><requestDuration>${duration}</requestDuration></li>
   <li Class="QuestPart_GiveToCaravan"><inSignal>${signal}</inSignal><caravan>null</caravan><items>
    <li Class="Apparel"><def>Apparel_PowerArmor</def><id>Apparel_PowerArmor701</id><health>290</health><quality>Good</quality><color>RGBA(0.650, 0.650, 0.650, 1.000)</color><colorActive>True</colorActive></li>
    <li Class="Apparel"><def>Apparel_PowerArmorHelmet</def><id>Apparel_PowerArmorHelmet702</id><quality>Excellent</quality></li>
   </items></li>
   <li Class="QuestPart_Choice"><inSignalChoiceUsed>${signal}</inSignalChoiceUsed><choices><li><rewards><li Class="Reward_Items"><items><li>Thing_Apparel_PowerArmor701</li><li>Thing_Apparel_PowerArmorHelmet702</li></items></li></rewards></li></choices></li>
   </parts></li></quests></questManager>`);
 save.game.children.push(quest);
 const ctx=new ImportContext(save,save.maps[0]!,w,new ImportNotes(),true,new Map([['Faction_701',target.factionId]]));
 return {ctx,w,g,accepted,expiry};
}

test('resumes the accepted Core agreement and transfers its originals only after real delivery',()=>{
 const {ctx,w,g,accepted,expiry}=prepare();
 importRwsWorldQuests(ctx);
 const request=w.tradeRequests284!.entries[0]!,held=request.options[0]!.items.slice();
 expect(request).toMatchObject({status:'accepted',family:'bionic-arm',quantity:2,acceptedAtCore:accepted,expiresAtCore:expiry,coreAccepted393:{questId:701}});
 expect(held.map(p=>p.item)).toEqual(['marine-armor','marine-helmet']);
 expect(held[0]!.apparel).toMatchObject({quality:'good',hitPoints:290,activeColor383:{r:Math.fround(.65),a:1}});
 expect(held[1]!.apparel?.quality).toBe('excellent');
 expect(deserializeWorld(serializeWorld(w)).tradeRequests284).toEqual(w.tradeRequests284);
 const view=worldGroupContext(w,g.id)!;
 const addArm=()=>{
  const p:MaterialPile={id:w.nextId++,item:'bionic-arm',kind:'prosthesis',quantity:1,owner:{type:'inventory',pawnId:g.members[0]!.id}};
  g.items.push(p);g.reorganization=withGroupExchange(g.reorganization!,'received',[p]);return p.id;
 };
 const first=addArm();
 expect(quoteTradeRequestFulfill284(view,request.id,g.id).ok).toBe(false);
 expect(request.options[0]!.items).toEqual(held);
 const second=addArm(),quote=quoteTradeRequestFulfill284(view,request.id,g.id);
 if(!quote.ok)throw Error(quote.reason);
 const transaction=prepareTradeRequestFulfill284(view,request.id,g.id,quote.quote);
 if(!transaction.ok)throw Error(transaction.reason);
 transaction.commit();
 expect(request.status).toBe('succeeded');
 expect(request.fulfillment?.consumed.map(p=>p.id)).toEqual([second,first]);
 expect(request.fulfillment?.delivered.map(p=>p.id)).toEqual(held.map(p=>p.id));
 expect(request.options[0]!.items).toEqual([]);
 expect(g.items.filter(p=>held.includes(p))).toEqual(held);
 expect(prepareTradeRequestFulfill284(view,request.id,g.id,quote.quote).ok).toBe(false);
 expect(deserializeWorld(serializeWorld(w)).tradeRequests284).toEqual(w.tradeRequests284);
});

test('requires the settlement contract to agree before allocating reward identities',()=>{
 const {ctx,w}=prepare(3),next=w.nextId,prior=w.tradeRequests284;
 importRwsWorldQuests(ctx);
 expect(w.nextId).toBe(next);
 expect(w.tradeRequests284).toBe(prior);
 expect(ctx.notes.summary('history').dropped).toBe(1);
});

test('keeps the accepted Core quest’s own title and text, visible text only, from schema 580',()=>{
 const {ctx,w}=prepare(),q=at(ctx.save.game,'questManager/quests')!.children[0]!;
 q.children.push(parseXml('<name>Vendre à &lt;color=#D09B61FF&gt;Port Lointain&lt;/color&gt;</name>'),
  parseXml('<description>(*Settlement)Port Lointain(/Settlement) demande &lt;b&gt;2 bras bioniques&lt;/b&gt;.&#13;&#10;Livrez-les avant l’échéance.</description>'));
 importRwsWorldQuests(ctx);
 const request=w.tradeRequests284!.entries[0]!;
 expect(request.sourceQuest580).toEqual({questId:701,title:'Vendre à Port Lointain',body:'Port Lointain demande 2 bras bioniques.\nLivrez-les avant l’échéance.'});
 expect([...ctx.notes.tallies.get('history')!.values()].some(n=>n.status==='adapted'&&n.note?.includes('titre et texte d’origine repris'))).toBe(true);
 expect(deserializeWorld(serializeWorld(w)).tradeRequests284).toEqual(w.tradeRequests284);
 const check=(value:unknown,version:number=w.schemaVersion)=>validateTradeRequests284(value,{...w,schemaVersion:version as World['schemaVersion'],tradeRequests284:value},new Set());
 const withQuest=(quest:unknown)=>({...w.tradeRequests284!,entries:[{...request,sourceQuest580:quest}]});
 expect(check(w.tradeRequests284)).toEqual([]);
 expect(check(w.tradeRequests284,579)).toEqual(['Future580 source quest text in an older campaign.']);
 expect(check(withQuest({questId:702,title:'Vendre'}))).toEqual(['Source quest text differs from the accepted Core quest.']);
 for(const bad of [{questId:701,title:''},{questId:701,title:'x'.repeat(301)},{questId:701,title:'a\u0000b'},{questId:701,title:'t',body:'a\rb'},{questId:701,title:'t',hidden:false}])
  expect(check(withQuest(bad)),JSON.stringify(bad)).toEqual(['Invalid580 source quest text.']);
 const old=structuredClone(w.tradeRequests284!);stripFutureContent(old,579);
 expect(Object.hasOwn(old.entries[0]!,'sourceQuest580')).toBe(false);
 expect(check(old,579)).toEqual([]);
});

test('a hidden accepted Core request keeps its text but is marked unlisted, as Core’s quest tab does',()=>{
 const {ctx,w}=prepare(),q=at(ctx.save.game,'questManager/quests')!.children[0]!;
 q.children.push(parseXml('<name>Vendre</name>'),parseXml('<hiddenInUI>True</hiddenInUI>'));
 importRwsWorldQuests(ctx);
 expect(w.tradeRequests284!.entries[0]!.sourceQuest580).toEqual({questId:701,title:'Vendre',hidden:true});
});
