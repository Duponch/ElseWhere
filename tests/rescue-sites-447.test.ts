import {beforeAll,expect,test,vi} from 'vitest';
import {generateGeographicWorldDraft256} from '../src/sim/world-geographic-draft.ts';
import {captureGeneratedGeography256} from '../src/sim/world-geography-owner-256.ts';
import {createGeographicNewGame256} from '../src/sim/geographic-new-game-256.ts';
import {ACTUAL_SHRINES_750_256} from '../src/sim/ancient-temple-orchestration-256.ts';
import {createStartingCandidateRoster} from '../src/sim/starting-candidates.ts';
import {startingOriginalRequestFromRoster256} from '../src/sim/starting-original-request-256.ts';
import {defaultWorldGenerationSettings} from '../src/sim/world-generation-settings.ts';
import {deserializeCampaign,serializeCampaign,validateWorld} from '../src/sim/serialization.ts';
import {chooseItemStashAsker} from '../src/sim/item-stash-quest.ts';
import {prepareRescueSite447,testRescueSite447,type RescueRoot447} from '../src/sim/rescue-site-447.ts';
import {captureRescueSiteHumans447} from '../src/sim/rescue-site-owners-447.ts';
import {validateRescueSite447} from '../src/sim/rescue-site-save-447.ts';
import {prepareItemStashTransfer263} from '../src/sim/world-site-holder-263.ts';
import {stepWorld} from '../src/sim/engine.ts';
import {applyOfferHelp447,processOfferHelp447,validOfferHelpPawn447} from '../src/sim/offer-help-447.ts';
import {medicalBleed,assessMedical} from '../src/sim/injury-state.ts';
import {medicalCamp} from './scenarios/health.ts';
import {VerseRand} from '../src/sim/verse-rand.ts';
import {questGenerationRandom447} from '../src/sim/quest-generation-random-447.ts';
import {draftItemStashGoods263} from '../src/sim/world-site-goods-263.ts';
import {siteTile263} from '../src/sim/world-site-producer-263.ts';
import {coreTradeRequestDuration447} from '../src/sim/trade-request-rules-284.ts';
import {releaseWork} from '../src/sim/work-release.ts';
import {hostileTo,playerCombatFaction} from '../src/sim/affiliation.ts';
import type {World} from '../src/sim/types.ts';
import {SCHEMA_VERSION} from '../src/sim/types.ts';
import {asOldSchema} from './scenarios/old-schema.ts';
import {campaignPresentation} from '../src/sim/secondary-site-presentation.ts';
import {buildNativePanel} from '../src/ui3d/native-panels.ts';
import type {NativePage,NativeUiActions,NativeUiState} from '../src/ui3d/native-contract.ts';

function drain<T>(it:Generator<unknown,T,void>):T {for(;;){const next=it.next();if(next.done)return next.value;}}
let raw:string;
beforeAll(()=>{
 const settings={...defaultWorldGenerationSettings(),rainfall:4 as const,temperature:2 as const};
 const draft=drain(generateGeographicWorldDraft256({seed:'Camp2274 preview 256 🌲',settings,tick:0,nextThingId:1,playerDef:'PlayerColony',playerName:'Secours déclaré447'}));
 const geography=captureGeneratedGeography256(draft),startingParty=startingOriginalRequestFromRoster256(343017,createStartingCandidateRoster(343017),'crashlanded');
 const root=drain(createGeographicNewGame256({draft,geography,tile:27029,size:200,scenario:'crashlanded',startingParty},{shrines750:ACTUAL_SHRINES_750_256}));
 for(let elapsed=0;elapsed<500&&root.startingArrival?.phase!=='opened';elapsed++)stepWorld(root);
 expect(root.startingArrival?.phase).toBe('opened');
 expect(root.pawns).toHaveLength(3);
 root.worldSites263??={revision:1,nextId:1,entries:[]};raw=serializeCampaign(root);
},180000);
function birth(kind:RescueRoot447){
 const root=deserializeCampaign(raw) as World,random=new VerseRand(318777),before=serializeCampaign(root),offer=prepareRescueSite447(root,kind,500,random);
 if(!offer.ok)throw Error(offer.reason);
 const tileDraw=new VerseRand(318777);tileDraw.rangeFloat(0,Math.fround(.85));tileDraw.rangeFloat(0,1);
 const home=root.worldMaps!.sites.find(site=>site.kind==='settlement')!.tile!;
 expect(tileDraw.range(0,1)).toBe(0);
 // Schema 621: Script_DownedRefugee's asker node, between the map and the tile.
 const mark=tileDraw.state.iterations,asker=kind==='downed-refugee'?chooseItemStashAsker(root.worldFactions!,{value:()=>tileDraw.value,range:(a,b)=>tileDraw.range(a,b),chance:c=>c<=0?false:c>=1?true:tileDraw.value<c}):null;
 const askerDraws=tileDraw.state.iterations-mark;
 expect(offer.site.asker621).toEqual(asker?{pawnId:asker.pawnId,name:asker.name,factionId:asker.factionId}:undefined);
 const tile=siteTile263(root,home,questGenerationRandom447(tileDraw));
 expect(tileDraw.state.iterations).toBe(4+askerDraws);expect(offer.site.tile).toBe(tile);
 expect(serializeCampaign(root)).toBe(before);expect(offer.current()).toBe(true);offer.commit();return {root,site:offer.site};
}
test('both rescue TestRuns consume the actual home and site choices without reserving or allocating them',()=>{
 const root=deserializeCampaign(raw) as World,random=new VerseRand(318777),before=serializeCampaign(root);
 expect(testRescueSite447(root,'downed-refugee',random)).toBe(true);
 expect(random.state.iterations).toBe(2);
 expect(testRescueSite447(root,'prisoner-joiner',random)).toBe(true);
 expect(random.state.iterations).toBe(4);
 expect(serializeCampaign(root)).toBe(before);
});
test.each(['downed-refugee','prisoner-joiner'] as const)('native %s holds its original person and possessions through save, rejects 446 and duplicate ownership',kind=>{
 const {root,site}=birth(kind),q=site.rescue447!,held=q.held!;
 expect(captureRescueSiteHumans447(root)?.byId.get(q.pawnId)?.pawn).toBe(held.pawn);
 expect(root.pawns.some(p=>p.id===held.pawn.id)).toBe(false);
 if(kind==='downed-refugee'){
  expect(held.pawn.worldAffiliation259?.factionId).toBeNull();
  expect(hostileTo(playerCombatFaction,held.pawn,root)).toBe(false);
  expect(held.pawn.state).toBe('downed');expect(medicalBleed(held.pawn.health!)).toBe(0);expect(assessMedical(held.pawn.health!).movingCapable).toBe(false);
 }
 else {expect(held.pawn.worldAffiliation259?.hostFactionId).toBe(site.factionId);expect(held.pawn.prisoner).toBeDefined();}
 expect(validateWorld(root)).toEqual([]);
 const saved=serializeCampaign(root);expect(serializeCampaign(deserializeCampaign(saved))).toBe(saved);
 expect(()=>deserializeCampaign(asOldSchema(saved,446))).toThrow();
 expect(validateRescueSite447(site,{...root,schemaVersion:446},new Set(),root.tick*10).length).toBeGreaterThan(0);
 expect(validateRescueSite447(site,root,new Set([held.pawn.id]),root.tick*10)).toContain('Rescue human has two physical owners.');
 const invalid=structuredClone(site),invalidPawn=invalid.rescue447!.held!.pawn as unknown as Record<string,unknown>;
 delete invalidPawn.orders;
 expect(validateRescueSite447(invalid,root,new Set(),root.tick*10)).toContain('Invalid held rescue human identity or local activity.');
 delete invalid.rescue447!.held;invalid.closed={atCore:invalid.createdAtCore,reason:'map-removed',lost:[]};
 invalid.rescue447!.spawnedAtCore=invalid.rescue447!.passedAtCore=invalid.createdAtCore;
 expect(validateRescueSite447(invalid,root,new Set(),root.tick*10)).toContain('Rescue Site original lacks its exclusive current owner.');
});
test.each(['downed-refugee','prisoner-joiner'] as const)('the %s dossier opens its actual globe tile without issuing an order',async kind=>{
 const {root,site}=birth(kind),before=serializeCampaign(root);
 const state:NativeUiState={world:campaignPresentation(root),epoch:site.id+(kind==='downed-refugee'?900:1900),publicationRevision:1,panel:'quests',category:'orders',
  tool:'select',orientation:0,selectedPawnIds:[],selectedObjects:[],constructionMaterial:'wood',creationStorage:{priority:3,filters:{wood:true,food:true}},
  speed:0,hasGame:true,busy:false,saves:[]};
 let page:NativePage;const noop=()=>{},command=vi.fn(async()=>{});
 const showPanel=(panel:NativeUiState['panel'])=>{state.panel=panel;page=buildNativePanel(state,actions)!;};
 const actions:NativeUiActions={command,panel:showPanel,readState:()=>state,isCurrentPage:next=>next===page,showPage:next=>{page=next;},
  refresh:noop,category:noop,tool:noop,selectPawn:noop,speed:noop,rotate:noop,material:noop,creationStorage:noop,front:noop,save:noop,exportSave:noop};
 const click=async(id:string)=>{
  const control=page.rows.flatMap(row=>row.controls??[]).find(control=>control.id===id);
  expect(control?.disabled??false).toBe(false);expect(control,id).toBeDefined();await control!.onActivate();
 };
 showPanel('quests');await click('quests-tab-active');
 const row=page!.rows.find(r=>r.id==='rescue-'+site.id);
 expect(row?.label).toContain(site.rescue447!.name);expect(row?.value).toContain('Case '+site.tile);
 await click('rescue-'+site.id+'-world');
 expect(state.panel).toBe('world');expect(page!.id).toBe('world');
 expect(page!.rows.find(r=>r.id==='world-selected-tile')?.label).toMatch(new RegExp(`^Case ${site.tile} · `));
 expect(command).not.toHaveBeenCalled();expect(serializeCampaign(root)).toBe(before);
});
test('real holder transfer and help retain the person, clothing and untreated injuries; no remote or cancelled join',()=>{
 const {root,site}=birth('downed-refugee'),original=site.rescue447!.held!,pawn=original.pawn,items=original.items,health=JSON.stringify(pawn.health);
 // Declared bounded admission map; not a normal geographic generator claim.
 const map=medicalCamp(1,32,root.tick);map.schemaVersion=SCHEMA_VERSION;map.worldFactions=root.worldFactions;map.worldSites263=root.worldSites263;map.nextId=root.nextId;map.structures=[];map.resources=[];map.site={revision:3} as World['site'];map.tiles=map.tiles.map(()=>({terrain:'soil-natural'}));
 const transfer=prepareItemStashTransfer263(root,site,map,1,{minX:14,minZ:14,maxX:18,maxZ:18});expect(transfer).not.toBeNull();
 transfer!.commit();expect(site.rescue447!.held).toBeUndefined();expect(map.pawns.find(p=>p.id===pawn.id)).toBe(pawn);
 // Schema 619: Core's SitePart keeps the held person's food need at 0.8 at every interval.
 expect(pawn.hunger).toBe(80);expect(map.piles.find(p=>p.id===items[0]!.id)).toBe(items[0]);
 const actor=map.pawns[0]!;actor.x=2;actor.z=2;
 expect(applyOfferHelp447(map,{pawnId:actor.id,patientId:pawn.id}).ok).toBe(true);
 const moves:number[]=[],context={search:()=>null,move:()=>{moves.push(1);},release:()=>releaseWork(map,actor),event:()=>{}};
 processOfferHelp447(map,actor,context);expect(moves).toHaveLength(1);expect(pawn.faction).not.toBe('colony');
 expect(releaseWork(map,actor)).toBe(true);expect(actor.offerHelp447).toBeUndefined();processOfferHelp447(map,actor,context);expect(pawn.faction).not.toBe('colony');
 actor.x=pawn.x-1;actor.z=pawn.z;expect(applyOfferHelp447(map,{pawnId:actor.id,patientId:pawn.id}).ok).toBe(true);processOfferHelp447(map,actor,context);
 expect(pawn.faction).toBe('colony');expect(pawn.worldAffiliation259?.factionId).toBe(root.worldFactions!.playerFactionId);expect(JSON.stringify(pawn.health)).toBe(health);expect(map.piles.find(p=>p.id===items[0]!.id)).toBe(items[0]);expect(site.rescue447!.helperId).toBe(actor.id);
 // Schema 610: JoinColonyBecauseRescuedBy, after DoRecruit's RecruitedMe.
 expect(pawn.roomMemories?.filter(m=>m.kind==='rescued')).toHaveLength(1);
 expect(pawn.social?.memories.filter(m=>m.otherId===actor.id).map(m=>m.kind).sort()).toEqual(['recruited-me','rescued-me-offering-help']);
});
test('447 actor mandate is rejected in446 even with otherwise valid integers',()=>{
 const raw={offerHelp447:{siteId:1,patientId:2}};
 expect(validOfferHelpPawn447(raw,SCHEMA_VERSION,10,false)).toBe(true);expect(validOfferHelpPawn447(raw,446,10,false)).toBe(false);expect(validOfferHelpPawn447(raw,SCHEMA_VERSION,10,true)).toBe(false);
});
test('an unvisited refugee survives the site expiry with original possessions and healed temporary injuries',()=>{
 const {root,site}=birth('downed-refugee'),original=site.rescue447!.held!,pawn=original.pawn;
 expect(pawn.health!.injuries.some(injury=>injury.scar?.pain===undefined)).toBe(true);
 site.expiresAtCore=(root.tick+1)*10;
 stepWorld(root);
 expect(site.closed?.reason).toBe('expired');
 expect(site.rescue447!.held).toBeUndefined();
 const owner=root.worldPawns!.owners.find(row=>row.actor===pawn);
 expect(owner?.items[0]).toBe(original.items[0]);
 expect(owner?.mode).toBe('active');
 expect(owner?.heldAtCore259).toBe(root.tick*10);
 expect(owner?.originMapId).toBeNull();
 expect(owner?.originUnrecorded391).toBe(true);
 expect(pawn.health!.injuries.every(injury=>injury.scar?.pain!==undefined)).toBe(true);
 expect(assessMedical(pawn.health!).movingCapable).toBe(true);
 expect(pawn.state).toBe('idle');
 expect(validateWorld(root)).toEqual([]);
 const saved=serializeCampaign(root);expect(serializeCampaign(deserializeCampaign(saved))).toBe(saved);
});
test('content draws share the selected quest frontier, while historical content retains its private frontier',()=>{
 const random=new VerseRand(318777),before=random.state;
 const a=draftItemStashGoods263(1,10,500,0,123,SCHEMA_VERSION,questGenerationRandom447(random));expect(a).not.toBeNull();expect(random.state.iterations).toBeGreaterThan(before.iterations);expect(a!.rng).toBe(123);
 const replay=VerseRand.fromState(before),b=draftItemStashGoods263(1,10,500,0,123,SCHEMA_VERSION,questGenerationRandom447(replay));expect(b).toEqual(a);expect(replay.state).toEqual(random.state);
 const atTimeout=VerseRand.fromState(random.state);
 const duration=questGenerationRandom447(random).integerInclusive(12,28);
 expect(duration).toBe(12+Math.abs(atTimeout.int%17));expect(atTimeout.state).toEqual(random.state);
 const acceptance=questGenerationRandom447(random).float(4,8);
 expect(acceptance).toBe(Math.fround(4+atTimeout.value*4));expect(atTimeout.state).toEqual(random.state);
 expect(coreTradeRequestDuration447(10*60_000,12)).toBe(16*60_000);
 expect(coreTradeRequestDuration447(20*60_000,26)).toBe(27*60_000);
 expect(coreTradeRequestDuration447(21*60_000,28)).toBeUndefined();
 const old=draftItemStashGoods263(1,10,500,0,123,446);expect(old!.rng).not.toBe(123);
});
