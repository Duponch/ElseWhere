import {readFileSync} from 'node:fs';
import {expect,test,vi} from 'vitest';
import {readRwsSave} from '../src/import/rimworld/rws-save.ts';
import {convertRwsSave,ImportContext} from '../src/import/rimworld/convert.ts';
import {ImportNotes} from '../src/import/rimworld/notes.ts';
import {importPeople} from '../src/import/rimworld/convert-pawns.ts';
import {serializeWorld,deserializeWorld,validateWorld} from '../src/sim/serialization.ts';
import {applyCommand,stepWorld} from '../src/sim/engine.ts';
import {addMaterial,refreshStock,reservedSource,reservedSourcesByPile,createSourceReservationRead379} from '../src/sim/materials.ts';
import {blockedCells,reachableCells} from '../src/sim/pathfinding.ts';
import {canStandAt} from '../src/sim/furniture-travel.ts';
import {foggedCell256} from '../src/sim/exploration-state-256.ts';
import {groundCapacity,groundPilesAt} from '../src/sim/ground-placement.ts';
import {releaseWork} from '../src/sim/work-release.ts';
import {wildHumanHandlingWanted470,wildHumanTameProposal470,startWildHumanTame470,processWildHumanTame470} from '../src/sim/wild-man-taming-470.ts';
import {validWildHumanFields470,validateWildHumans470} from '../src/sim/wild-man-save-470.ts';
import {resolveWildMan470,eligibleWildMan470,wildManEligibilityReason470,wildHumanSeasonTemperature470} from '../src/sim/wild-man-470.ts';
import {createGeographicSiteClimate256,TICKS_PER_YEAR} from '../src/sim/site-climate.ts';
import {malariaGeographicCamp454} from './scenarios/malaria-geography-v454.ts';
import type {World} from '../src/sim/types.ts';
import {isColonist,hostileTo} from '../src/sim/affiliation.ts';
import {healthRandom} from '../src/sim/health.ts';
import {buildNativeInspector,setNativeInspectorTab} from '../src/ui3d/native-inspector.ts';
import type {NativeUiActions,NativeUiState} from '../src/ui3d/native-contract.ts';
import type {WildHuman470} from '../src/sim/wild-man-state-470.ts';
import type {Command} from '../src/sim/types.ts';
import {withHistoricalVersion} from './scenarios/old-schema.ts';

const base=readFileSync('tests/fixtures/rws/petite-colonie.rws','utf8');
/** Declared source graph with an adult free WildMan; no claim that a native
 * game emitted this prepared XML, or that its unrecorded past was played. */
function sourceSave(last?:number){
 const person=`<thing Class="Pawn"><def>Human</def><kindDef>WildMan</kindDef><id>Human470001</id><pos>(10,0,10)</pos><faction>null</faction><gender>Female</gender><name Class="NameTriple"><first>Alma</first><nick>Alma</nick><last>Desbois</last></name><ageTracker><ageBiologicalTicks>72000000</ageBiologicalTicks></ageTracker><mindState>${last===undefined?'':`<lastAssignedInteractTime>${last}</lastAssignedInteractTime>`}</mindState><apparel><wornApparel><innerList><li><def>Apparel_Pants</def><id>Apparel_Pants470002</id><stuff>WoolMuffalo</stuff></li></innerList></wornApparel></apparel><inventory><innerContainer><innerList><li><def>WoodLog</def><id>WoodLog470003</id><stackCount>7</stackCount></li></innerList></innerContainer></inventory></thing>`;
 return readRwsSave(base.replace('</things>',person+'</things>'));
}
function imported(last?:number){
 const result=convertRwsSave(sourceSave(last),{planet:false});
 return {...result,p:result.world.pawns.find(p=>p.id===result.thingIds.get('Human470001'))! as WildHuman470};
}
/** Same real 200² geographic owner as the disease controls. Only its initial
 * civil calendar is declared for this seasonal incident; no days are played,
 * no tile's climate definition or generated world faction is substituted. */
function declareSeason(w:World,warm:boolean):void {
 if(w.planet?.revision!==3||!w.worldMaps||w.climate?.revision!==4)throw Error('Missing actual geographic season owner');
 const origin=w.worldMaps.calendarOrigin;
 for(let offset=0;offset<TICKS_PER_YEAR;offset+=250){
  w.worldMaps.calendarOrigin=origin+offset;
  w.climate=createGeographicSiteClimate256(w.planet,w.climate.tileId,{tick:w.tick,calendarOrigin:w.worldMaps.calendarOrigin,schemaVersion:w.schemaVersion});
  const temperature=wildHumanSeasonTemperature470(w);
  if(warm?temperature>16&&temperature<26:temperature<=16||temperature>=26)return;
 }
 throw Error(`Actual tile has no ${warm?'comfortable':'uncomfortable'} season: ${JSON.stringify(w.climate.definition)}`);
}
function registeredImported(last:number){
 const {w}=malariaGeographicCamp454('temperate-forest',1),save=sourceSave(last),map=save.maps[0]!;
 // Isolated reader on the actual owner, not a second map imported over it.
 const onlyPerson={...map,things:map.things.filter(t=>t.id==='Human470001')};
 const ctx=new ImportContext(save,onlyPerson,w,new ImportNotes(),true);importPeople(ctx);
 const p=w.pawns.find(p=>p.id===ctx.thingIds.get('Human470001'))!;
 return {w,p};
}
function service(){
 const {world:w,p:a,thingIds}=imported(),p=w.pawns[0]!;
 // Finite adjacent service preparation, not a naturally acquired stock.
 const at=w.tiles.map((_,i)=>({x:i%w.width,z:Math.floor(i/w.width)})).find(c=>c.x+1<w.width&&c.z+1<w.height
  &&[c,{x:c.x+1,z:c.z},{x:c.x,z:c.z+1}].every(t=>!foggedCell256(w,t.z*w.width+t.x)&&canStandAt(w,t)&&!w.pawns.some(other=>other!==p&&other!==a&&other.x===t.x&&other.z===t.z))
  &&!groundPilesAt(w,{x:c.x,z:c.z+1}).length&&groundCapacity(w,{x:c.x,z:c.z+1},'berries')>=20)!;
 expect(at).toBeDefined();
 Object.assign(p,{...at,hunger:100,rest:100,path:[],state:'idle',need:null,needCooldown:0,jobId:null});
 Object.assign(a,{x:at.x+1,z:at.z,hunger:50,rest:100,path:[],state:'idle',need:null,needCooldown:0});
 delete p.background;delete p.traits;p.priorities.handle=1;p.skills.animals={level:20,xp:0,dailyXp:0,passion:0};p.schedule.fill('work');
 const foodId=w.nextId;addMaterial(w,'food',20,{type:'ground',x:at.x,z:at.z+1},'berries');const food=w.piles.find(s=>s.id===foodId)!;
 const designation=applyCommand(w,{type:'tame-wild-human',pawnId:a.id,enabled:true});expect(designation,JSON.stringify(designation)).toEqual({ok:true});
 const plan=wildHumanTameProposal470(w,p,reachableCells(w,p,blockedCells(w),new Set()));expect(plan).toBeDefined();
 startWildHumanTame470(p,plan!);refreshStock(w);return {w,p,a,food,thingIds};
}
const noMove={search(){return null;},move(){throw Error('Adjacent prepared service moved');},release(){return true;},event(){}};

test('WildMan import keeps a human, no faction, native identity and original separate possessions',()=>{
 const {world:w,p,thingIds}=imported(359999);
 expect(p.name).toBe('Alma Desbois');expect(p.nativeHuman?.sourceThingId382).toBe(470001);
 expect(p.wildMan470).toEqual({revision:1,lastAttemptCore:359999});
 // This 20² conversion explicitly has no planet/faction registry. The kind
 // records a factionless human without fabricating a global foreign key.
 expect(w.worldFactions).toBeUndefined();expect(p.worldAffiliation259).toBeUndefined();
 const registered=registeredImported(359999);
 expect(registered.p.worldAffiliation259).toEqual({revision:1,factionId:null,hostFactionId:null,guestStatus:'Guest'});
 expect(validateWorld(registered.w)).toEqual([]);
 expect(isColonist(p)).toBe(false);expect(hostileTo(p,w.pawns[0]!,w)).toBe(false);
 expect(w.wildlife?.animals.some(a=>a.id===p.id)??false).toBe(false);
 expect(w.piles.find(s=>s.id===thingIds.get('Apparel_Pants470002'))).toMatchObject({item:'muffalo-wool-pants',owner:{type:'apparel',pawnId:p.id}});
 expect(w.piles.find(s=>s.id===thingIds.get('WoodLog470003'))).toMatchObject({item:'wood',quantity:7,owner:{type:'inventory',pawnId:p.id}});
 expect(validateWorld(w)).toEqual([]);const text=serializeWorld(w);expect(serializeWorld(deserializeWorld(text))).toBe(text);
 expect(validWildHumanFields470(p as unknown as Record<string,unknown>,469,w.tick)).toBe(false);
 expect(()=>deserializeWorld(withHistoricalVersion(JSON.parse(text),469))).toThrow(/Invalid version469 save/);
});

test('the prospective incident creates one real neutral human and remains unavailable before 470 or in a cold season',()=>{
 const {w}=malariaGeographicCamp454('temperate-forest',1),before=w.pawns.length,ids=new Set(w.pawns.map(p=>p.id));
 declareSeason(w,true);expect(validateWorld(w)).toEqual([]);
 expect(eligibleWildMan470(w),wildManEligibilityReason470(w)).toBe(true);expect(resolveWildMan470(w,470)).toBe(true);
 expect(w.pawns).toHaveLength(before+1);const born=w.pawns.find(p=>!ids.has(p.id))!;
 expect(born.wildMan470).toEqual({revision:1});expect(born.worldAffiliation259?.factionId).toBeNull();
 expect(born.background).toBeDefined();expect(isColonist(born)).toBe(false);expect(w.wildlife?.animals.some(a=>a.id===born.id)??false).toBe(false);
 expect(validateWorld(w)).toEqual([]);
 declareSeason(w,false);expect(eligibleWildMan470(w)).toBe(false);
 expect(eligibleWildMan470({...w,schemaVersion:469} as unknown as typeof w)).toBe(false);
});

test('source reservations precede real pickup and interruption retains the exact acquired inventory',()=>{
 const {w,p,a,food}=service(),task=p.wildManTame470!;
 expect(task.quantity).toBe(6);expect(reservedSource(w,food.id)).toBe(6);
 expect(reservedSource(w,food.id,p.id)).toBe(0);expect(reservedSourcesByPile(w).get(food.id)).toBe(6);
 expect(createSourceReservationRead379(w,[food.id])(food.id)).toBe(6);
 const at=p.x;p.x=at+4;processWildHumanTame470(w,p,{...noMove,move:vi.fn()});expect(food.quantity).toBe(20);expect(task.phase).toBe('pickup');p.x=at;
 processWildHumanTame470(w,p,noMove);
 const held=w.piles.find(s=>s.id===task.carryPileId)!;expect(held).toMatchObject({item:'berries',quantity:6,owner:{type:'inventory',pawnId:p.id}});
 expect(food.quantity).toBe(14);expect(reservedSource(w,food.id)).toBe(0);expect(held.rot).toEqual(food.rot);
 const id=held.id,condition=JSON.stringify(held),next=w.nextId;
 expect(releaseWork(w,p)).toBe(true);expect(p.wildManTame470).toBeUndefined();expect(w.piles.find(s=>s.id===id)).toBe(held);
 expect(JSON.stringify(held)).toBe(condition);expect(w.nextId).toBe(next);expect(a.faction).toBe('outlanders');
 expect(wildHumanTameProposal470(w,p,reachableCells(w,p,blockedCells(w),new Set()))).toBeDefined();
 expect(validateWildHumans470(w)).toEqual([]);
});

test('the real human service plays both feeds and three exchanges and resumes exactly before recruitment',()=>{
 const {w,p,a,food,thingIds}=service();
 p.inspiration360={kind:'taming',start:w.tick,until:w.tick+48000};
 for(let i=0;i<300&&p.wildManTame470?.step===0;i++)stepWorld(w);
 expect(p.wildManTame470?.step).toBeGreaterThan(0);expect(a.faction).toBe('outlanders');
 const resumed=deserializeWorld(serializeWorld(w)),identity=a.id;
 const native=JSON.stringify(a.nativeHuman),background=JSON.stringify(a.background),skills=JSON.stringify(a.skills);
 const allocations:{tick:number;from:number;to:number;things:unknown[];jobs:unknown[]}[]=[];
 let finalContactChecked=false,elapsed=0;
 while(elapsed<1200&&p.wildManTame470){
  const task=p.wildManTame470,finalContact=task.step===5&&task.progress===34,next=w.nextId;
  const identities=w.pawns.map(p=>p.id),items=w.piles.map(p=>p.id);
  const jobs=structuredClone(w.pawns.filter(q=>q!==p).map(q=>({id:q.id,haul:q.haul,need:q.need,cooking:q.cooking,jobId:q.jobId})));
  stepWorld(w);stepWorld(resumed);elapsed++;
  if(w.nextId!==next)allocations.push({tick:w.tick,from:next,to:w.nextId,things:structuredClone([...w.piles.filter(s=>s.id>=next),...w.pawns.filter(q=>q.id>=next),...w.resources.filter(r=>r.id>=next)]),jobs});
  if(finalContact){
   // The whole service coexists with unrelated colony work. The actual
   // successful contact itself changes allegiance without minting identities.
   expect(a.wildMan470).toBeUndefined();expect(w.nextId,JSON.stringify(allocations)).toBe(next);
   expect(w.pawns.map(p=>p.id)).toEqual(identities);expect(w.piles.map(p=>p.id)).toEqual(items);finalContactChecked=true;
  }
 }
 if(allocations.length)console.info('WildMan service concurrent allocation receipts',JSON.stringify(allocations));
 expect(finalContactChecked).toBe(true);
 expect(p.wildManTame470).toBeUndefined();expect(a.wildMan470).toBeUndefined();expect(a.faction).toBe('colony');
 expect(w.pawns.find(p=>p.id===identity)).toBe(a);expect(JSON.stringify(a.nativeHuman)).toBe(native);
 expect(JSON.stringify(a.background)).toBe(background);expect(JSON.stringify(a.skills)).toBe(skills);
 expect(w.piles.find(s=>s.id===thingIds.get('WoodLog470003'))).toMatchObject({quantity:7,owner:{type:'inventory',pawnId:identity}});
 expect(food.quantity).toBe(14);expect(w.piles.some(s=>s.owner.type==='inventory'&&s.owner.pawnId===p.id&&s.item==='berries')).toBe(false);
 expect(serializeWorld(resumed)).toBe(serializeWorld(w));expect(validateWorld(w)).toEqual([]);
});

test('failed final interaction preserves the person and enforces the exact 30000 Core cooldown',()=>{
 const {w,p,a}=service();
 // Prepared final toil: both physical feeds and prior dialogue are outside
 // this isolated outcome test; the full engine test above covers them.
 p.wildManTame470={...p.wildManTame470!,phase:'interact',step:5,progress:34,quantity:0,carryPileId:null};
 a.wildMan470!.lastAttemptCore=w.tick*10;
 let chosen:number|undefined;
 for(let n=1;n<1000;n++){const seed=Math.imul(n,0x9e3779b1)>>>0,r={rng:seed};if(healthRandom(r)>.95&&healthRandom(r)>.1){chosen=seed;break;}}
 expect(chosen,'Prepared deterministic rejection/non-rage seed must exist').toBeDefined();
 w.rng=chosen!;const id=a.id,gear=w.piles.filter(s=>'pawnId'in s.owner&&s.owner.pawnId===id).map(s=>s.id);
 processWildHumanTame470(w,p,noMove);expect(a.wildMan470).toBeDefined();expect(p.wildManTame470).toBeUndefined();expect(a.id).toBe(id);
 expect(w.piles.filter(s=>'pawnId'in s.owner&&s.owner.pawnId===id).map(s=>s.id)).toEqual(gear);
 a.wildMan470!.lastAttemptCore=w.tick*10-29999;expect(wildHumanHandlingWanted470(w,p)).toBe(false);
 a.wildMan470!.lastAttemptCore--;expect(wildHumanHandlingWanted470(w,p)).toBe(true);
});

test('the native human inspector submits its own taming command without an animal identity',async()=>{
 const {world:w,p}=imported(),send=vi.fn(async(command:Command)=>applyCommand(w,command));
 const state={world:w,epoch:470001,panel:null,category:'orders',tool:'select',orientation:0,selectedPawnIds:[p.id],selectedObjects:[],constructionMaterial:'wood',creationStorage:{priority:3,filters:{wood:true,food:true}},speed:0,hasGame:true,busy:false,saves:[]} as NativeUiState;
 const noop=()=>{},actions={command:send,readState:()=>state,panel:noop,category:noop,tool:noop,selectPawn:noop,speed:noop,rotate:noop,material:noop,creationStorage:noop,front:noop,save:noop,exportSave:noop,showPage:noop,refresh:noop} as NativeUiActions;
 setNativeInspectorTab('none');const page=buildNativeInspector(state,actions)!,button=page.actions!.find(c=>c.id==='tame-wild-human')!;
 expect(button.label).toBe('Apprivoiser');await button.onActivate?.();
 expect(send).toHaveBeenCalledWith({type:'tame-wild-human',pawnId:p.id,enabled:true});expect(p.wildMan470?.designated,JSON.stringify(await send.mock.results[0]!.value)).toBe(true);
});
