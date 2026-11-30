import {expect,test,vi} from 'vitest';
import {applyCommand,stepWorld} from '../src/sim/engine';
import {deserializeWorld,serializeWorld,validateWorld} from '../src/sim/serialization';
import {queryOrderOptions} from '../src/sim/player-orders';
import {newDoorState} from '../src/sim/door-rules';
import {arrestReason} from '../src/sim/arrest';
import {tacticalAttackPolicy} from '../src/ui/order-menu';
import {nativeOrderPage} from '../src/ui3d/native-orders';
import {buildNativeInspector,resetNativeInspectorSession} from '../src/ui3d/native-inspector';
import type {NativePage,NativeUiActions,NativeUiState} from '../src/ui3d/native-contract';
import type {Command,Pawn,World} from '../src/sim/types';
import {visitorTradeFixture} from './scenarios/visitors';
import {fixtureBuilding} from './scenarios/deconstruction';
import {controlledInjury} from './scenarios/health';
import {reconcilePawnHealth} from '../src/sim/health';
import {BLOOD_UNIT} from '../src/sim/injury-rules';
import {SnapshotEncoder,SnapshotDecoder} from '../src/bridge/snapshots';
import {materialAllowedForPlayer256} from '../src/sim/material-permission-256';
import {addMaterial,refreshStock} from '../src/sim/materials';
import {notifyVisitorDetention384,notifyVisitorHarm384,visitorHostile384} from '../src/sim/visitor-hostility-384';
import {generateForeignWorldFactions256,completeWorldFactionRegistry256} from '../src/sim/world-faction-generation';
import {defaultWorldGenerationSettings} from '../src/sim/world-generation-settings';
import {WorldGenerationRandom} from '../src/sim/world-generation-random';
import {bindBornHumanFaction259} from '../src/sim/world-affiliation-259';
import {visitorCareScene,untilVisitorCare} from './scenarios/visitor-care-v360';
import {hostileTo} from '../src/sim/affiliation';

/** Real Core visitor producer and personal stock; a prepared safe halt and
 * a real closed prison room. No detention or capture outcome is injected. */
function camp(){
 const {world:w,traderId,pawnId}=visitorTradeFixture(2),a=w.pawns.find(p=>p.id===pawnId)!,p=w.pawns.find(p=>p.id===traderId)!;
 for(const q of w.pawns.filter(q=>!q.visitor)){
   delete q.background;q.schedule.fill('work');q.recreation.level=100;
   for(const k of Object.keys(q.priorities) as (keyof Pawn['priorities'])[])q.priorities[k]=0;
 }
 Object.assign(a,{x:7,z:5});Object.assign(p,{x:8,z:5,state:'idle',path:[],motion:null,moveCooldown:0,hunger:100,rest:100});
 a.skills.social={level:20,xp:0,dailyXp:0,passion:0};a.skills.melee.level=20;
 const g=w.visitors!.groups.find(g=>g.id===p.visitor!.group)!;
 g.phase='staying';g.arrivedAt=w.tick;g.spot={x:8,z:5};
 for(const q of w.pawns.filter(q=>q.visitor?.group===g.id)){q.visitor!.phase='staying';q.visitor!.goal=null;q.path=[];}
 for(let z=8;z<=12;z++)for(let x=8;x<=12;x++)if(x===8||x===12||z===8||z===12){const door=x===8&&z===10,s=fixtureBuilding(w,door?'door':'wall',x,z);Object.assign(s,{material:'wood',...door?{door:newDoorState(w.tick)}:{}});}
 const bed=Object.assign(fixtureBuilding(w,'bed',10,10),{prisoner:true,material:'wood'});
 refreshStock(w);
 return {w,a,p,g,bed};
}
function ok(w:World,c:Command){expect(applyCommand(w,c),JSON.stringify(c)).toEqual({ok:true});}
function valid(w:World){expect(validateWorld(w),`tick ${w.tick}`).toEqual([]);}
function until(w:World,done:()=>boolean,maximum=500){for(let i=0;i<maximum&&!done();i++)stepWorld(w);expect(done(),JSON.stringify({tick:w.tick,pawns:w.pawns.map(p=>({id:p.id,x:p.x,z:p.z,draft:p.draft,rescue:p.rescue,prisoner:p.prisoner,state:p.state,visit:p.visitor?.phase})),events:w.events.slice(-5)})).toBe(true);valid(w);}
function bridge(w:World){const result=new SnapshotDecoder().adopt(structuredClone(new SnapshotEncoder().encode(w,0,1,true)));expect(result.status).toBe('applied');}
async function menu(w:World,a:Pawn,p:Pawn){let page:NativePage|undefined;
 await nativeOrderPage(w,[a.id],p,0,0,false,p.id,{orderOptions:async(id,x,z,queue)=>queryOrderOptions(w,id,{x,z},queue),command:async c=>{ok(w,c);return undefined;},currentWorld:()=>w,close:()=>{}},next=>{page=next;});return page;
}

test('ordinary visitor has no undrafted arrest nor healthy capture; a drafted actor receives the real contextual arrest command',async()=>{
 const {w,a,p,bed}=camp();const before=serializeWorld(w);
 expect(queryOrderOptions(w,a.id,p).some(o=>o.arrestPatientId===p.id||o.capturePatientId===p.id)).toBe(false);
 expect(applyCommand(w,{type:'order-arrest',pawnId:a.id,patientId:p.id,queue:false}).ok).toBe(false);expect(serializeWorld(w)).toBe(before);
 ok(w,{type:'draft',pawnIds:[a.id],enabled:true});
 expect(tacticalAttackPolicy(w,new Set([a.id]),p.id,false).options).toEqual([]);
 const offered=queryOrderOptions(w,a.id,p).find(o=>o.arrestPatientId===p.id);expect(offered).toMatchObject({enabled:true,label:expect.stringContaining('100 %'),warnings:[expect.stringContaining('hostile')]});
 const page=await menu(w,a,p),arrest=page?.rows.find(row=>row.label.startsWith('Tenter d’arrêter'));expect(arrest).toBeDefined();expect(page?.rows.some(row=>row.label.includes('Capturer'))).toBe(false);
 bed.prisoner=false;expect(queryOrderOptions(w,a.id,p).find(o=>o.arrestPatientId===p.id)?.enabled).toBe(false);bed.prisoner=true;
 await arrest!.controls![0]!.onActivate();expect(a.rescue?.arrest).toBe(true);expect(a.draft).toBeDefined();expect(p.visitor).toBeDefined();expect(p.prisoner).toBeUndefined();valid(w);bridge(w);
});

test('successful visitor arrest keeps the same pawn, transports it to prison, removes its visit mandate and conserves its stock',async()=>{
 const {w,a,p,g,bed}=camp(),stock=w.piles.filter(q=>q.owner.type==='inventory'&&q.owner.pawnId===p.id).map(q=>({id:q.id,quantity:q.quantity}));expect(stock.length).toBeGreaterThan(0);
 ok(w,{type:'draft',pawnIds:[a.id],enabled:true});ok(w,{type:'order-arrest',pawnId:a.id,patientId:p.id,queue:false});
 until(w,()=>a.rescue?.phase==='carry'&&a.moveCooldown>0);expect(g.hostile).toBe(true);expect(p.prisoner).toBeUndefined();expect(p.visitor).toBeDefined();bridge(w);
 const restored=deserializeWorld(serializeWorld(w));stepWorld(w,5);stepWorld(restored,5);expect(serializeWorld(restored)).toBe(serializeWorld(w));
 until(w,()=>!a.rescue);expect(w.pawns).toContain(p);expect(p.prisoner).toBeDefined();expect(p.visitor).toBeUndefined();expect(p.faction).toBe('outlanders');expect(p.bedId).toBe(bed.id);expect(a.draft).toBeDefined();expect(g.members).not.toContain(p.id);
 for(const row of stock){const pile=w.piles.find(q=>q.id===row.id)!;expect(pile?.quantity).toBe(row.quantity);expect(pile.owner.type).toBe('ground');expect(materialAllowedForPlayer256(pile)).toBe(false);}
 expect(deserializeWorld(serializeWorld(w))).toEqual(w);bridge(w);
});

test('an undrafted colonist can capture a downed visitor, but cannot arrest a healthy visitor',()=>{
 const {w,a,p}=camp();controlledInjury(w,p,'left-arm',1000);p.health!.bloodLoss=BLOOD_UNIT*.66;reconcilePawnHealth(w,p);expect(p.state).toBe('downed');
 expect(queryOrderOptions(w,a.id,p).find(o=>o.capturePatientId===p.id)?.enabled).toBe(true);
 ok(w,{type:'order-capture',pawnId:a.id,patientId:p.id,queue:false});until(w,()=>!a.rescue);expect(p.prisoner).toBeDefined();expect(p.visitor).toBeUndefined();bridge(w);
});

test('medical admission ends only at real detention, including successive resident publications',()=>{
 const {w,doctor:a,patient:p}=visitorCareScene();a.priorities.doctor=0;
 ok(w,{type:'order-rescue',pawnId:a.id,patientId:p.id,queue:false});untilVisitorCare(w,()=>!a.rescue&&p.visitor?.medicalGuestAt!==undefined,200);
 for(let z=12;z<=16;z++)for(let x=10;x<=14;x++)if(x===10||x===14||z===12||z===16){const door=x===10&&z===14,s=fixtureBuilding(w,door?'door':'wall',x,z);Object.assign(s,{material:'wood',...door?{door:newDoorState(w.tick)}:{}});}
 const bed=Object.assign(fixtureBuilding(w,'bed',12,14),{prisoner:true,material:'wood'});refreshStock(w);valid(w);
 const encoder=new SnapshotEncoder(),decoder=new SnapshotDecoder();const adopt=(full=false)=>{const result=decoder.adopt(structuredClone(encoder.encode(w,0,1,full)));expect(result.status,result.status==='resync'?result.reason:'').toBe('applied');};
 adopt(true);expect(p.state).toBe('downed');const admission=p.visitor!.medicalGuestAt;
 ok(w,{type:'order-capture',pawnId:a.id,patientId:p.id,queue:false});until(w,()=>a.rescue?.phase==='carry');expect(p.visitor?.medicalGuestAt).toBe(admission);adopt();
 until(w,()=>!a.rescue);expect(p.visitor).toBeUndefined();expect(p.prisoner).toBeDefined();expect(p.bedId).toBe(bed.id);adopt();expect(deserializeWorld(serializeWorld(w))).toEqual(w);
});

test('the native explicit attack gizmos are reachable and the neutral visitor remains a valid directed combat target',async()=>{
 const {w,a,p,g}=camp();ok(w,{type:'draft',pawnIds:[a.id],enabled:true});
 addMaterial(w,'weapon',1,{type:'equipment',pawnId:a.id},'revolver');refreshStock(w);
 const state:NativeUiState={world:w,epoch:384,panel:null,category:'orders',tool:'select',orientation:0,selectedPawnIds:[a.id],selectedObjects:[],constructionMaterial:'wood',creationStorage:{priority:3,filters:{wood:true,food:true}},speed:0,hasGame:true,busy:false,saves:[]};
 const noop=()=>{},targetAttack=vi.fn(),actions:NativeUiActions={command:async c=>applyCommand(w,c),targetAttack,readState:()=>state,tool:noop,panel:noop,category:noop,selectPawn:noop,speed:noop,rotate:noop,material:noop,creationStorage:noop,front:noop,save:noop,exportSave:noop,showPage:noop,refresh:noop};
 resetNativeInspectorSession();const page=buildNativeInspector(state,actions)!;
 await page.actions!.find(action=>action.id==='target-melee')!.onActivate();expect(targetAttack).toHaveBeenCalledWith('melee');
 await page.actions!.find(action=>action.id==='target-shot')!.onActivate();expect(targetAttack).toHaveBeenCalledWith('shoot');
 ok(w,{type:'melee',pawnIds:[a.id],targetId:p.id});expect(a.melee?.order?.targetId).toBe(p.id);expect(g.phase).toBe('staying');
 until(w,()=>g.phase==='leaving');expect(p.health).toBeDefined();
});

test('Core goodwill is changed on harm and attempted arrest in the actual foreign faction',()=>{
 const {w,a,p,g}=camp();const tiles=Array.from({length:128},(_,i)=>({biome:'temperate-forest' as const,hilliness:'flat' as const,neighbours:[(i+127)%128,(i+1)%128]}));
 const foreign=generateForeignWorldFactions256({version:w.schemaVersion,tick:w.tick,tiles,selection:defaultWorldGenerationSettings().factions,population:2,nextFactionId:1,nextSettlementId:1,nextThingId:w.nextId,random:new WorldGenerationRandom(718)});expect(foreign.ok).toBe(true);if(!foreign.ok)throw Error(foreign.reason);
 const root=completeWorldFactionRegistry256({version:w.schemaVersion,draft:foreign.draft,playerDef:'PlayerColony',name:'Témoin',postWorldRandom:new WorldGenerationRandom(991)});if(!root.ok)throw Error(root.reason);w.worldFactions=root.registry;
 const faction=root.registry.factions.find(f=>f.def==='OutlanderCivil')!,player=root.registry.playerFactionId;expect(bindBornHumanFaction259(w,p,faction.id)).toBe(true);
 const rel=root.registry.relations.find(r=>r.aId===Math.min(player,faction.id)&&r.bId===Math.max(player,faction.id))!;
 const tribe=root.registry.factions.find(f=>f.def==='TribeCivil')!,other=structuredClone(p);
 delete other.worldAffiliation259;
 expect(bindBornHumanFaction259(w,other,tribe.id)).toBe(true);
 rel.goodwill=0;rel.kind='neutral';notifyVisitorHarm384(w,p,a,10);expect(rel.goodwill).toBe(-13);expect(rel.kind).toBe('neutral');
 expect(g.phase).toBe('staying');expect(hostileTo(a,p,w)).toBe(false);
 notifyVisitorDetention384(w,p);expect(rel.goodwill).toBe(-75);expect(rel.kind).toBe('hostile');expect(visitorHostile384(w,p)).toBe(true);
 expect(g.phase).toBe('leaving');expect(hostileTo(a,p,w)).toBe(true);expect(hostileTo(p,a,w)).toBe(true);
 expect(hostileTo(a,other,w)).toBe(false);
 const before=structuredClone(rel);notifyVisitorDetention384(w,p);expect(rel).toEqual(before);expect(arrestReason(w,a,p)).toBeDefined();
});
