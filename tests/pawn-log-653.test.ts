import {mockRequestId298} from './request-id-binding298';
import {readFileSync} from 'node:fs';
import {afterEach,expect,test,vi} from 'vitest';
import {SimulationClient} from '../src/bridge/SimulationClient';
import type {Request,Response} from '../src/bridge/protocol';
import type {SnapshotEncoder} from '../src/bridge/snapshots';
import type {MotionRecorder} from '../src/bridge/motion-tracks';
import {PHRASE_LABELS_653} from '../src/bridge/pawn-log-reply-653';
import {validPawnLogReply653,type PawnLogReply653} from '../src/bridge/pawn-log-wire-653';
import {applyCommand,createWorld,stepWorld} from '../src/sim/engine';
import {addBattleEntry653,readBattleLog653} from '../src/sim/battle-log-653';
import {effectiveCore297} from '../src/sim/core-phase-297';
import {appendInteraction407} from '../src/sim/history-407';
import {battleIcon653,battleOther653,inCompactView653,LOG_LINES_653,pawnLog653,SOCIAL_LINES_653,validPawnLogQuery653,type PawnLogLine653,type PawnLogQuery653} from '../src/sim/pawn-log-653';
import {finalizeInitialWorldRegistry} from '../src/sim/world-map-context';
import type {World} from '../src/sim/types';
import {VerseRand} from '../src/sim/verse-rand';
import {buildNativeInspector,resetNativeInspectorSession,setNativeInspectorTab} from '../src/ui3d/native-inspector';
import {heldPawnLog653,PAWN_LOG_REFRESH_MS_653,resetPawnLogs653} from '../src/ui3d/native-pawn-log-653';
import {layoutLogTab,layoutSocialTab,LOG_SIZE,SOCIAL_SIZE,type LogSpec,type SocialSpec} from '../src/ui3d/native-tab-social';
import type {NativeUiActions,NativeUiState} from '../src/ui3d/native-contract';
import {readRwsSave} from '../src/import/rimworld/rws-save';
import {convertRwsSave} from '../src/import/rimworld/convert';
import {parseXml} from '../src/import/rimworld/xml';
import {animalCombatCamp} from './scenarios/animal-combat';
import {fixtureMechanoid} from './scenarios/mechanoid-combat-v213';
import {meleeCamp} from './scenarios/melee';
import {setDeclaredSubsystemTick297} from './scenarios/initial-core-clock-v492';

const loaded=vi.hoisted(()=>({world:undefined as unknown}));
vi.mock('../src/sim/serialization',async importOriginal=>({
 ...await importOriginal<typeof import('../src/sim/serialization')>(),
 deserializeCampaign:()=>loaded.world,
}));
vi.mock('../src/ui/pawn-portrait',()=>({portraitDataUrl:()=>'data:image/svg+xml,%3Csvg/%3E',portraitExpressionOf:()=>'awake'}));
afterEach(()=>{loaded.world=undefined;resetPawnLogs653();vi.restoreAllMocks();vi.unstubAllGlobals();});

const query=(key:string,part:Partial<PawnLogQuery653>={}):PawnLogQuery653=>({key,all:true,combat:true,social:true,max:LOG_LINES_653,...part});
const read=(w:World,key:string,part?:Partial<PawnLogQuery653>)=>pawnLog653(w,query(key,part),PHRASE_LABELS_653);
const at=(w:World,core:number)=>setDeclaredSubsystemTick297(w,core/10);
const kinds=(lines:readonly PawnLogLine653[])=>lines.map(l=>l.k==='entry'?l.id:l.k);

function story(){
 const w=createWorld(6533,16,16),[a,b,c]=w.pawns as [World['pawns'][number],World['pawns'][number],World['pawns'][number]],A=`pawn:${a.id}`,B=`pawn:${b.id}`,C=`pawn:${c.id}`;
 at(w,1000);appendInteraction407(w,'Chitchat',a,b);
 at(w,2000);addBattleEntry653(w,{k:'melee',a:A,b:B,x:'blunt',q:'left-fist',d:['torso']});
 at(w,2100);addBattleEntry653(w,{k:'melee',a:B,b:A,x:'blunt',q:'right-fist',d:['left-arm']});
 at(w,2200);appendInteraction407(w,'Insult',b,a,['Sentence_SocialFightStarted']);
 at(w,2300);addBattleEntry653(w,{k:'state',x:'downed',b:B,a:A,h:'crush',q:'torso'});
 at(w,9000);addBattleEntry653(w,{k:'harm',x:'fire',b:A,d:['torso']});
 at(w,9500);appendInteraction407(w,'KindWords',a,c);
 return {w,a,b,c,A,B,C};
}

test('GenerateLogLinesFor: newest first, a title per battle, interactions at their place, a gap of 20 around battles',()=>{
 const {w,a,b,A,B,C}=story(),rng=w.rng,before=JSON.stringify(w),lines=read(w,A);
 expect(kinds(lines)).toEqual(['i3','gap','battle','b4','gap','battle','b3','i2','b2','b1','gap','i1']);
 expect(lines.filter(l=>l.k==='gap').every(l=>l.k==='gap'&&l.height===20)).toBe(true);
 // Read again, the sentences are the same; the world and its random stream are not touched.
 expect(read(w,A)).toEqual(lines);expect(w.rng).toBe(rng);expect(JSON.stringify(w)).toBe(before);
 const entry=(id:string)=>lines.find(l=>l.k==='entry'&&l.id===id) as PawnLogLine653&{k:'entry'};
 expect(entry('b1')).toMatchObject({at:2000,icon:'blood-target',other:B});expect(entry('b2')).toMatchObject({icon:'blood',other:B});
 expect(entry('b3')).toMatchObject({icon:'downed-target',other:B});expect(entry('i3')).toMatchObject({at:9500,def:'KindWords',other:C});
 expect(entry('i2').text).toContain(b.name);expect(entry('b1').text).toContain(a.name);
 // The other one reads the same story from the other side.
 const other=read(w,B);expect(kinds(other)).toEqual(['battle','b3','i2','b2','b1','gap','i1']);
 expect(other.find(l=>l.k==='entry'&&l.id==='b3')).toMatchObject({icon:'downed',other:A});
 // The two checkboxes, and the limit.
 expect(kinds(read(w,A,{combat:false}))).toEqual(['i3','i2','i1']);expect(kinds(read(w,A,{social:false}))).toEqual(['battle','b4','gap','battle','b3','b2','b1']);
 expect(kinds(read(w,A,{combat:false,max:2}))).toEqual(['i3','i2']);
 expect(read(w,`mech:${a.id}`)).toEqual([]);
});

test('the compact view keeps what hits, and some of the rest by the number of the entry',()=>{
 const odds=(draft:object,chance:number)=>{
  for(let i=1;i<=200;i++)expect(inCompactView653({i,t:1,...draft} as never)).toBe(chance===1||new VerseRand().chanceSeeded(Math.fround(chance),i));
 };
 odds({k:'fire',a:'pawn:1',b:'pawn:2',w:'revolver'},.25);
 odds({k:'melee',a:'pawn:1',b:'pawn:2',x:'cut'},1);for(const y of ['miss','dodge','deflect'])odds({k:'melee',a:'pawn:1',b:'pawn:2',x:'cut',y},.5);
 odds({k:'hit',a:'pawn:1',b:'pawn:2',w:'revolver'},1);odds({k:'hit',a:'pawn:1',b:'b:wall',w:'revolver'},1);
 odds({k:'hit',a:'pawn:1',b:'b:wall',o:'pawn:2',w:'revolver'},.25);odds({k:'hit',a:'pawn:1',b:'pawn:2',w:'assault-rifle',y:'deflect'},.25/3);odds({k:'hit',a:'pawn:1',o:'pawn:2',w:'revolver',y:'miss'},.25);
 odds({k:'state',x:'died',b:'pawn:2'},1);odds({k:'harm',x:'fire',b:'pawn:2'},1);
 expect(battleIcon653({i:1,t:1,k:'melee',a:'pawn:1',b:'pawn:2',y:'miss'},'pawn:1')).toBeUndefined();
 expect(battleIcon653({i:1,t:1,k:'hit',a:'pawn:1',b:'pawn:2',d:['torso'],y:'deflect'},'pawn:1')).toBeUndefined();
 expect(battleIcon653({i:1,t:1,k:'state',x:'died',b:'pawn:2',a:'pawn:1'},'pawn:2')).toBe('skull');
 expect(battleOther653({i:1,t:1,k:'hit',a:'pawn:1',b:'b:wall',o:'pawn:2'},'pawn:1')).toBeUndefined();
 expect(battleOther653({i:1,t:1,k:'hit',a:'b:mini-turret',b:'pawn:2'},'pawn:2')).toBeUndefined();
 expect([LOG_LINES_653,SOCIAL_LINES_653]).toEqual([LOG_SIZE.maxLines,SOCIAL_SIZE.maxEntries]);
 expect([query('pawn:1'),query('pawn:0x'),query('wall:3'),query('pawn:1',{max:301}),query('pawn:1',{all:1 as never})].map(validPawnLogQuery653)).toEqual([true,false,false,false,false]);
});

test('a real fight is read by both fighters',()=>{
 const w=meleeCamp(),p=w.pawns[0]!,enemy=w.pawns[3]!;
 expect(applyCommand(w,{type:'melee',pawnIds:[p.id],targetId:enemy.id}).ok).toBe(true);
 for(let i=0;i<120;i++)stepWorld(w);
 const mine=read(w,`pawn:${p.id}`),count=readBattleLog653(w)!.battles[0]!.e.length;
 expect(mine.filter(l=>l.k==='entry')).toHaveLength(count);expect(mine[0]).toMatchObject({k:'battle'});
 expect(read(w,`pawn:${enemy.id}`).filter(l=>l.k==='entry')).toHaveLength(count);
 const compact=read(w,`pawn:${p.id}`,{all:false});expect(compact.length).toBeLessThan(mine.length);
 for(const line of mine)if(line.k==='entry')expect(line.at).toBeLessThanOrEqual(effectiveCore297(w));
});

/* ------------------------------------------------------------ transport */
class Port {
 static current:Port;
 onmessage?:(event:MessageEvent<Response>)=>void;onerror?:unknown;onmessageerror?:unknown;
 requests:Request[]=[];terminate(){}
 constructor(){Port.current=this;}
 postMessage(request:Request){this.requests.push(structuredClone(request));}
 deliver(response:unknown){this.onmessage!({data:response} as MessageEvent<Response>);}
}
class Client extends SimulationClient {protected override createWorker():Worker{return new Port() as unknown as Worker;}}

test('the client asks the Worker and refuses a malformed answer',async()=>{
 const client=new Client(),port=Port.current,snapshot=vi.fn();client.onSnapshot=snapshot;
 const good:PawnLogReply653={mark:'3:4',lines:[{k:'battle',text:'Rapport'},{k:'entry',id:'b1',text:'…',at:5},{k:'gap',height:20}]};
 const asked=client.pawnLog(query('pawn:1'),'1:1');expect(port.requests[0]).toMatchObject({type:'pawn-log',query:query('pawn:1'),mark:'1:1'});
 port.deliver({type:'reply',id:mockRequestId298(port.requests[0]!),ok:true,data:JSON.stringify(good)});expect(await asked).toEqual(good);
 for(const bad of [null,{},{mark:1},{mark:'a',lines:[{k:'entry',id:'b1'}]}]){
  const failing=client.pawnLog(query('pawn:1')),rejected=expect(failing).rejects.toThrow('illisible');
  port.deliver({type:'reply',id:mockRequestId298(port.requests.at(-1)!),ok:true,data:JSON.stringify(bad)});await rejected;
 }
 expect(snapshot).not.toHaveBeenCalled();client.dispose();
});

test('the Worker answers without publishing or changing anything, and briefly when nothing is new',async()=>{
 const {w,a}=story();finalizeInitialWorldRegistry(w);loaded.world=w;
 let revision=0;const packets:Response[]=[],encode=vi.fn((view:World,_ms:number,speed:number,checkpoint:boolean)=>({type:'snapshot',kind:checkpoint?'checkpoint':'delta',epoch:1,revision:++revision,world:view,stepMs:0,speed})),capture=vi.fn();
 const encoder={discardDraftPreview(){},encode} as unknown as SnapshotEncoder<true>,recorder={reset(){},capture,snapshot(){return [];}} as unknown as MotionRecorder;
 const scope={onmessage:undefined as unknown as (event:MessageEvent<Request>)=>void} as unknown as DedicatedWorkerGlobalScope;
 vi.stubGlobal('setInterval',()=>1);
 const {startSimulationWorker}=await import('../src/bridge/simulation-runtime');
 startSimulationWorker(scope,packet=>packets.push(structuredClone(packet)),encoder,undefined,()=>recorder);
 const request=(packet:Request)=>scope.onmessage!({data:packet} as MessageEvent<Request>);
 request({type:'load',id:1,data:'declared fixture'});expect(packets.at(-1)).toMatchObject({type:'reply',id:1,ok:true});
 packets.length=0;encode.mockClear();capture.mockClear();const before=JSON.stringify(w);
 request({type:'pawn-log',id:2,query:query(`pawn:${a.id}`)});
 const reply=packets[0]!;if(reply.type!=='reply'||!reply.ok)throw Error(JSON.stringify(reply));
 const view=JSON.parse(reply.data!) as PawnLogReply653;expect(validPawnLogReply653(view)).toBe(true);expect(kinds(view.lines!)).toHaveLength(12);
 request({type:'pawn-log',id:3,query:query(`pawn:${a.id}`),mark:view.mark});
 expect(JSON.parse((packets[1] as {data:string}).data)).toEqual({mark:view.mark});
 request({type:'pawn-log',id:4,query:query('pawn:x')});expect(packets[2]).toMatchObject({type:'reply',ok:false,outcome:'refused'});
 expect(packets).toHaveLength(3);expect(encode).not.toHaveBeenCalled();expect(capture).not.toHaveBeenCalled();expect(JSON.stringify(w)).toBe(before);
});

/* ------------------------------------------------------------- interface */
test('an open tab asks once, then at most once a second while time goes by',async()=>{
 const asked:(string|undefined)[]=[];let painted=0;
 const host=(tick:number,scope='a')=>({scope,tick,repaint:()=>{painted++;},read:async(_q:PawnLogQuery653,mark?:string)=>{asked.push(mark);return mark===undefined?{mark:'m',lines:[]}:{mark};}});
 expect(heldPawnLog653(host(1),query('pawn:1'),0)).toBeUndefined();expect(heldPawnLog653(host(1),query('pawn:1'),1)).toBeUndefined();
 await Promise.resolve();await Promise.resolve();
 expect([asked,painted]).toEqual([[undefined],1]);expect(heldPawnLog653(host(1),query('pawn:1'),5000)).toEqual([]);
 heldPawnLog653(host(2),query('pawn:1'),PAWN_LOG_REFRESH_MS_653-1);expect(asked).toHaveLength(1);
 heldPawnLog653(host(2),query('pawn:1'),PAWN_LOG_REFRESH_MS_653);await Promise.resolve();await Promise.resolve();
 // Nothing new: no repaint.
 expect([asked,painted]).toEqual([[undefined,'m'],1]);
 // Another game or another map starts again.
 expect(heldPawnLog653(host(2,'b'),query('pawn:1'),PAWN_LOG_REFRESH_MS_653+1)).toBeUndefined();
});

test('the Log and Social tabs show the sentences, their marks and lead to the other person',async()=>{
 const {w,a,b}=story();resetNativeInspectorSession();
 const chosen:number[]=[],noop=()=>{};
 const actions={command:async()=>undefined,panel:noop,category:noop,tool:noop,selectPawn:(id:number)=>chosen.push(id),speed:noop,rotate:noop,material:noop,creationStorage:noop,front:noop,save:noop,exportSave:noop,showPage:noop,refresh:noop,
  readPawnLog:async(q:PawnLogQuery653)=>({mark:'1',lines:pawnLog653(w,q,PHRASE_LABELS_653)})} as unknown as NativeUiActions;
 const state=(part:Partial<NativeUiState>={}):NativeUiState=>({world:w,epoch:1,panel:null,category:'structure',tool:'select',orientation:0,selectedPawnIds:[a.id],selectedObjects:[],constructionMaterial:'wood',creationStorage:{priority:3,filters:{wood:true,food:true}},speed:0,hasGame:true,busy:false,saves:[],...part});
 const tabCard=()=>buildNativeInspector(state(),actions)!.rows.find(r=>r.id==='tab-card')!.card!;
 buildNativeInspector(state(),actions);setNativeInspectorTab('journal');
 tabCard();await Promise.resolve();await Promise.resolve();
 const log=tabCard() as LogSpec;expect(log.type).toBe('log');
 expect(log.lines.some(l=>l.kind==='header')).toBe(true);const first=log.lines.find(l=>l.kind==='entry')!;if(first.kind!=='entry')throw Error('entry');
 expect(first.hint).toContain('Mots gentils\nIl y a');expect(first.icon).toBe('kind');
 const hurt=log.lines.find(l=>l.kind==='entry'&&l.id==='b2')!;if(hurt.kind!=='entry')throw Error('blow');
 expect(hurt.icon).toBe('blood');await hurt.select!.onActivate();expect(chosen).toEqual([b.id]);
 const card=layoutLogTab(log,text=>text.length*6);expect(card.items.some(item=>item.k==='glyph'&&item.glyph==='journal'&&item.journalIcon==='blood')).toBe(true);
 setNativeInspectorTab('social');tabCard();await Promise.resolve();await Promise.resolve();
 const social=tabCard() as SocialSpec;expect(social.interactions.map(i=>i.id)).toEqual(['i3','i2','i1']);
 // Half faded once older than 7 500 Core ticks.
 expect(social.interactions.map(i=>i.faded)).toEqual([false,false,true]);expect(layoutSocialTab(social,text=>text.length*6).items.length).toBeGreaterThan(3);
});

test('an animal and a machine have the same tab, and are named after what they are',async()=>{
 const w=animalCombatCamp(),p=w.pawns[0]!,machine=fixtureMechanoid(w,20,20);w.rng=1;resetNativeInspectorSession();
 const animal=w.wildlife!.animals[0]!;
 expect(applyCommand(w,{type:'shoot',pawnIds:[p.id],targetId:animal.id})).toMatchObject({ok:true});
 for(let i=0;i<200&&!animal.health?.injuries.length;i++)stepWorld(w);
 addBattleEntry653(w,{k:'fire',a:`mech:${machine.id}`,b:`pawn:${p.id}`,w:'lancer-gun'});
 const noop=()=>{},actions={command:async()=>undefined,panel:noop,category:noop,tool:noop,selectPawn:noop,speed:noop,rotate:noop,material:noop,creationStorage:noop,front:noop,save:noop,exportSave:noop,showPage:noop,refresh:noop,
  readPawnLog:async(q:PawnLogQuery653)=>({mark:'1',lines:pawnLog653(w,{...q,all:true},PHRASE_LABELS_653)})} as unknown as NativeUiActions;
 const lines=async(part:Partial<NativeUiState>)=>{
  const state:NativeUiState={world:w,epoch:2,panel:null,category:'structure',tool:'select',orientation:0,selectedPawnIds:[],selectedObjects:[],constructionMaterial:'wood',creationStorage:{priority:3,filters:{wood:true,food:true}},speed:0,hasGame:true,busy:false,saves:[],...part};
  const card=()=>buildNativeInspector(state,actions)!.rows.find(r=>r.id==='tab-card')!.card as LogSpec;
  buildNativeInspector(state,actions);setNativeInspectorTab('journal');card();await Promise.resolve();await Promise.resolve();
  return card().lines.flatMap(l=>l.kind==='entry'?[l]:[]);
 };
 const beast=await lines({selectedAnimalId:animal.id});
 expect(beast.some(l=>l.icon==='blood')).toBe(true);expect(beast.every(l=>l.text.includes(p.name.split(' ')[0]!)||l.text.includes('animal'))).toBe(true);
 const mech=await lines({selectedMechanoidId:machine.id});expect(mech).toHaveLength(1);expect(mech[0]!.text).toMatch(/^Le scyther /);
});

test('an imported game keeps who spoke to whom: persons of the colony by their number, the others by their name',()=>{
 const save=readRwsSave(readFileSync('tests/fixtures/rws/petite-colonie.rws','utf8'));
 const human=save.maps[0]!.things.find(t=>t.cls==='Pawn'&&t.def==='Human')!;
 const story653=save.game.children;for(let i=story653.length;i--;)if(story653[i]!.name==='playLog')story653.splice(i,1);
 save.game.children.push(...parseXml(`<g><playLog><entries><li Class="PlayLogEntry_Interaction"><ticksAbs>5500250</ticksAbs><logID>77</logID><intDef>DeepTalk</intDef>
  <initiator>Thing_${human.id}</initiator><recipient>Thing_Human999999</recipient><extras /></li></entries></playLog></g>`).children);
 const {world,thingIds}=convertRwsSave(save,{planet:false}),id=thingIds.get(human.id)!,person=world.pawns.find(p=>p.id===id)!;
 const entry=world.history407!.playLog[0]!;
 expect(entry).toMatchObject({sourceId:77,initiator:`Pawn_${id}`,initiatorName:person.name,recipient:'Thing_Human999999'});expect(entry.initiator653).toMatch(/^[mf]$/);
 const lines=read(world,`pawn:${id}`);expect(kinds(lines)).toEqual(['i1']);// Name.ToStringShort: the nickname.
 expect(person.name).toBe("Alma 'Fourmi' Rivière");expect((lines[0] as {text:string}).text).toMatch(/^Fourmi /);
});
