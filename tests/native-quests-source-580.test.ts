import {expect,it,vi} from 'vitest';
import {itemStashQuestName} from '../src/sim/item-stash-quest.ts';
import {banditCampQuestName} from '../src/sim/bandit-camp-quest.ts';
import {createWorld} from '../src/sim/index';
import type {MaterialPile,World} from '../src/sim/types';
import {ITEM_DEFINITIONS} from '../src/sim/items';
import {effectiveCore297} from '../src/sim/core-phase-297';
import {buildNativePanel} from '../src/ui3d/native-panels';
import type {ItemStash263} from '../src/sim/world-sites-state-263';
import type {TradeRequest284} from '../src/sim/trade-request-state-284';
import type {NativeControl,NativePage,NativeUiActions,NativeUiState} from '../src/ui3d/native-contract';

/** Schema 580, quests tab: an imported Core quest shows its own title and
 * text; a simple item stash (imported or produced by Elsewhere) has a dossier
 * of its own. Synthetic fixture only: a borrowed World, never edited. */
let nextEpoch=958000;
function fixture(){
 const world=createWorld(++nextEpoch,16,16);
 world.planet={revision:2,tiles:Array.from({length:12},(_,i)=>({id:i})),homeTile:5} as unknown as World['planet'];
 const state:NativeUiState={world,epoch:nextEpoch,panel:'quests',category:'orders',tool:'select',orientation:0,selectedPawnIds:[],selectedObjects:[],constructionMaterial:'wood',creationStorage:{priority:3,filters:{wood:true,food:false}},speed:0,hasGame:true,busy:false,saves:[]};
 let page:NativePage;const noop=()=>{};
 const actions:NativeUiActions={command:vi.fn(async()=>({ok:true})),readState:()=>state,showPage:next=>{page=next;},refresh:noop,panel:noop,category:noop,tool:noop,selectPawn:noop,speed:noop,rotate:noop,material:noop,creationStorage:noop,front:noop,save:noop,exportSave:noop};
 const rebuild=()=>{page=buildNativePanel(state,actions)!;};
 return{world,state,actions,rebuild,get page(){return page;}};
}
function control(page:NativePage,id:string):NativeControl|undefined {return [...(page.actions??[]),...page.rows.flatMap(row=>row.controls??[])].find(c=>c.id===id);}
async function select(f:ReturnType<typeof fixture>,id:string):Promise<void> {const c=control(f.page,'quests-select-'+id);expect(c,'Missing entry '+id).toBeDefined();await c!.onActivate();}
const silver=(id:number,siteId:number,quantity:number):MaterialPile=>({id,kind:'silver',item:'silver',quantity,owner:{type:'world-site263',siteId}} as MaterialPile);
function stash(world:World,id:number,extra:Partial<ItemStash263>={}):ItemStash263 {
 const core=effectiveCore297(world);
 return {id,tile:id+1,factionId:null,createdAtCore:0,mapId:null,kind:'item-stash',expiresAtCore:core+120000,heldAtCore:0,items:[silver(world.nextId++,id,30)],threat:{kind:'none'},...extra};
}

it('lists a simple item stash with its tile, state, deadline, contents and globe button, under its original title',async()=>{
 const f=fixture(),w=f.world;
 const imported=stash(w,1,{sourceQuest580:{questId:29,title:'Planque de Vieux Port',body:'Un éclaireur signale\nune planque.'}});
 const native=stash(w,2);
 const lostId=w.nextId++,closed=stash(w,3,{items:[],closed:{atCore:0,reason:'expired',lost:[{id:lostId,item:'silver',quantity:12}]}});
 w.worldSites263={revision:1,nextId:4,entries:[imported,native,closed]};
 f.rebuild();const before=structuredClone(w);
 await control(f.page,'quests-tab-active')!.onActivate();
 await select(f,'stash-1');
 const head=f.page.rows.find(r=>r.id==='stash-1')!;
 expect(head.label).toBe('Planque de Vieux Port');
 expect(head.value).toBe('Case 2 · À visiter');
 expect(head.detail).toContain('Échéance dans 2 j');
 expect(f.page.rows.find(r=>r.id==='stash-1-description')?.label).toBe('Un éclaireur signale\nune planque.');
 expect(f.page.rows.find(r=>r.id==='stash-1-item-'+imported.items[0]!.id)).toMatchObject({label:ITEM_DEFINITIONS.silver.label,value:'30'});
 expect(control(f.page,'stash-1-world')?.label).toBe('Inspecter sur le globe');
 // Elsewhere's own title when the stash has no original quest text.
 await select(f,'stash-2');
 // Core's questName "[stash] of [treasure]", fixed by the site's id.
 expect(f.page.rows.find(r=>r.id==='stash-2')?.label).toBe(itemStashQuestName(native));
 expect(f.page.rows.some(r=>r.id==='stash-2-description')).toBe(false);
 // A visited stash: local map open, no deadline.
 native.mapId=7;native.expiresAtCore=null;f.rebuild();await select(f,'stash-2');
 expect(f.page.rows.find(r=>r.id==='stash-2')?.value).toBe('Case 3 · Carte locale ouverte');
 // A closed stash moves to the history and has no globe button.
 expect(control(f.page,'quests-select-stash-3')).toBeUndefined();
 await control(f.page,'quests-history-toggle')!.onActivate();await select(f,'stash-3');
 expect(f.page.rows.find(r=>r.id==='stash-3')?.value).toBe('Case 4 · Quête expirée');
 expect(control(f.page,'stash-3-world')).toBeUndefined();
 expect(f.page.rows.find(r=>r.id==='stash-3-lost-'+lostId)).toMatchObject({label:ITEM_DEFINITIONS.silver.label,value:'12',detail:'Non récupéré'});
 native.mapId=null;native.expiresAtCore=imported.expiresAtCore;
 expect(w).toEqual(before);expect(f.actions.command).not.toHaveBeenCalled();
});

it('replaces Elsewhere’s generic titles by the original ones and keeps a hidden Core quest out of every tab',async()=>{
 const f=fixture(),w=f.world;
 const camp=stash(w,1,{factionId:null,bandit411:{requesterId:1,rewardMapId:0},sourceQuest580:{questId:28,title:'Camp de desperados'}});
 const hidden=stash(w,2,{sourceQuest580:{questId:31,title:'Planque cachée',hidden:true}});
 const ship=stash(w,3,{expiresAtCore:null,items:[],escapeShip419:{},sourceQuest580:{questId:3,title:'Vaisseau d’évasion',body:'Un vaisseau attend.'}});
 w.worldSites263={revision:1,nextId:4,entries:[camp,hidden,ship]};
 const reward=w.nextId++;
 const request:TradeRequest284={id:1,homeMapId:0,settlementId:1,factionId:1,tile:4,settlementName:'Port Lointain',coreAccepted393:{questId:27},
  sourceQuest580:{questId:27,title:'Vendre à Port Lointain',body:'Port Lointain demande des bras bioniques.'},
  offeredAtCore:0,offerExpiresAtCore:600000,durationCore:600000,family:'bionic-arm',quantity:2,baseMarketValue:1,
  options:[{id:2,goodwill:0,original:[{id:reward,item:'silver',quantity:10}],items:[{id:reward,kind:'silver',item:'silver',quantity:10,owner:{type:'trade-request284',requestId:1,optionId:2}} as MaterialPile]}],
  dismissed:false,status:'accepted',acceptedAtCore:0,expiresAtCore:effectiveCore297(w)+600000,selectedOptionId:2,cleanup:[]};
 w.tradeRequests284={revision:1,adoptedAtCore:0,nextId:2,entries:[request]};
 f.rebuild();
 await control(f.page,'quests-tab-active')!.onActivate();
 const entries=f.page.rows.filter(r=>r.id.startsWith('quests-entry-')).map(r=>r.id);
 expect(entries).toEqual(expect.arrayContaining(['quests-entry-trade-request-1','quests-entry-bandit-1','quests-entry-escape-ship-3']));
 expect(entries.some(id=>id.endsWith('-2'))).toBe(false);
 for(const tab of ['quests-tab-available','quests-history-toggle']){await control(f.page,tab)!.onActivate();expect(f.page.rows.some(r=>r.id.startsWith('quests-entry-stash-2'))).toBe(false);}
 await control(f.page,'quests-tab-active')!.onActivate();
 await select(f,'bandit-1');expect(f.page.rows.find(r=>r.id==='bandit-1')?.label).toBe('Camp de desperados');
 expect(f.page.rows.find(r=>r.id==='bandit-1')?.detail).toContain('Échéance dans');
 await select(f,'escape-ship-3');expect(f.page.rows.find(r=>r.id==='escape-ship-3')?.label).toBe('Vaisseau d’évasion');
 expect(f.page.rows.find(r=>r.id==='escape-ship-3-description')?.label).toBe('Un vaisseau attend.');
 await select(f,'trade-request-1');
 expect(f.page.rows.find(r=>r.id==='trade-request-1')?.label).toBe('Vendre à Port Lointain');
 expect(f.page.rows.find(r=>r.id==='trade-request-1-demand')?.value).toContain('2 ');
 expect(f.page.rows.find(r=>r.id==='trade-request-1-description')?.label).toBe('Port Lointain demande des bras bioniques.');
 // Without the original text, Elsewhere's own wording stays.
 delete camp.sourceQuest580;delete request.sourceQuest580;f.rebuild();
 // The camp's own Core name, fixed by its id.
 await select(f,'bandit-1');expect(f.page.rows.find(r=>r.id==='bandit-1')?.label).toBe(banditCampQuestName(camp));
 await select(f,'trade-request-1');expect(f.page.rows.find(r=>r.id==='trade-request-1')?.label).toMatch(/^2 /);
 expect(f.page.rows.some(r=>r.id==='trade-request-1-demand')).toBe(false);
});

it('moves a dismissed offer to the history, as Core’s quest tab does, where it can be shown again',async()=>{
 const f=fixture(),w=f.world,reward=w.nextId++;
 w.tradeRequests284={revision:1,adoptedAtCore:0,nextId:2,entries:[{id:1,homeMapId:0,settlementId:1,factionId:1,tile:4,settlementName:'Port Lointain',coreAccepted393:{questId:27},
  offeredAtCore:0,offerExpiresAtCore:effectiveCore297(w)+600000,durationCore:600000,family:'bionic-arm',quantity:2,baseMarketValue:1,
  options:[{id:2,goodwill:0,original:[{id:reward,item:'silver',quantity:10}],items:[{id:reward,kind:'silver',item:'silver',quantity:10,owner:{type:'trade-request284',requestId:1,optionId:2}} as MaterialPile]}],
  dismissed:true,status:'offered',cleanup:[]}]};
 f.rebuild();
 await control(f.page,'quests-tab-available')!.onActivate();
 expect(control(f.page,'quests-select-trade-request-1')).toBeUndefined();
 await control(f.page,'quests-history-toggle')!.onActivate();
 await select(f,'trade-request-1');
 expect(f.page.rows.find(r=>r.id==='trade-request-1')?.value).toContain('Offre masquée');
 expect(control(f.page,'trade-request-1-dismiss')?.label).toBe('Réafficher la lettre');
});
