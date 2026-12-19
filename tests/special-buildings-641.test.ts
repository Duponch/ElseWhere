import {readFileSync} from 'node:fs';
import {expect,test,vi} from 'vitest';
// A chain of forty land tiles for the bandit camp site finder (as bandit-camp-offer-611).
vi.mock('../src/sim/planet-geography-256.ts',async original=>({...await original<typeof import('../src/sim/planet-geography-256.ts')>(),
 planetGeography256:vi.fn(()=>({surface:{tiles:Array.from({length:40},(_,i)=>({biome:'temperate-forest',hilliness:'flat',neighbours:[i-1,i+1].filter(n=>n>=0&&n<40)}))}})),
 planetTileCount:vi.fn(()=>40)}));
import {powerFixture} from './scenarios/power';
import {asOldSchema} from './scenarios/old-schema';
import type {Structure,World} from '../src/sim/types';
import {SCHEMA_VERSION,type Pawn} from '../src/sim/types';
import {SPECIAL_BUILDINGS_641,CHEMREACTOR_SPAWN_641,rewardCoreCandidates641,rewardCoreOptionChance641,psychicEmanatorThought641,specialBuildingInspection641} from '../src/sim/special-buildings-641';
import {footprintCells} from '../src/sim/definitions';
import {constructionRecipe,validConstructionMaterial} from '../src/sim/construction-materials';
import {newPowerState,powerDemand,powerWatts,isPowerActive} from '../src/sim/power-rules';
import {structureMaxHp,structureFlammability} from '../src/sim/thing-damage-rules';
import {groupPackedMassGrams258} from '../src/sim/group-freight-mass-258';
import {minifiable} from '../src/sim/furniture-rules';
import {lightSources} from '../src/sim/light-sources';
import {moodThoughts} from '../src/sim/mood';
import {applyCommand,canDesignate,stepWorld} from '../src/sim/engine';
import {serializeWorld,deserializeWorld,validateWorld} from '../src/sim/serialization';
import {architectToolAvailable} from '../src/ui/architect-availability';
import {specialBuildingParts641} from '../src/render/special-building-parts-641';
import {NEW_MODEL_KINDS} from '../src/render/new-assets/catalog';
import {readRwsSave} from '../src/import/rimworld/rws-save';
import {convertRwsSave} from '../src/import/rimworld/convert';
import {prepareBanditCamp411} from '../src/sim/bandit-camp-411';
import {acceptBanditCampOffer611,questRewardLine611,questChoiceValue611} from '../src/sim/bandit-camp-offer-611';
import {validateBanditCampOffers611} from '../src/sim/bandit-camp-offer-save-611';
import {siteTile263} from '../src/sim/world-site-producer-263';
import type {WorldFactionRegistry256} from '../src/sim/world-faction-state';
import type {CampaignState} from '../src/sim/world-map-state';
import type {ItemStash263} from '../src/sim/world-sites-state-263';

/* Schema 641: PsychicEmanator, VanometricPowerCell and InfiniteChemreactor of
 * Core (Buildings_Special.xml, ThoughtWorker_PsychicEmanatorSoothe,
 * CompPowerPlant, CompGlower, CompSpawner, Reward_ItemsStandard). */

type Kind='psychic-emanator'|'vanometric-power-cell'|'infinite-chemreactor';
const KINDS:Kind[]=['psychic-emanator','vanometric-power-cell','infinite-chemreactor'];
const fail=(errors:string[])=>{if(errors.length)throw Error(errors.join('\n'));};
function camp():World{const w=powerFixture();w.structures=[];w.jobs=[];w.resources=[];return w;}
function place(w:World,kind:Kind,x:number,z:number,orientation:0|1|2|3=0):Structure{
 const s:Structure={id:w.nextId++,kind,x,z,orientation,footprint:'standard',material:'steel',power:newPowerState(kind)};
 if(kind==='infinite-chemreactor')s.chemfuelSpawn641=CHEMREACTOR_SPAWN_641.intervalCore;
 w.structures.push(s);return s;
}
function until(w:World,done:()=>boolean,limit=1500){for(let n=0;n<limit&&!done();n++)stepWorld(w);expect(done()).toBe(true);fail(validateWorld(w));}

test('keeps the Core facts of the three special buildings, which are never built',()=>{
 const w=camp();
 expect(SPECIAL_BUILDINGS_641['psychic-emanator']).toMatchObject({width:1,depth:1,marketValue:1300,maxHitPoints:100,flammability:0,massGrams:15000,steel:50,advancedComponents:6,powerWatts:200});
 expect(SPECIAL_BUILDINGS_641['vanometric-power-cell']).toMatchObject({width:1,depth:2,marketValue:1200,maxHitPoints:200,flammability:0,massGrams:15000,steel:100,powerWatts:1000,producesPower:true});
 expect(SPECIAL_BUILDINGS_641['infinite-chemreactor']).toMatchObject({width:2,depth:2,marketValue:1500,maxHitPoints:200,flammability:1,beauty:-10,massGrams:35000,steel:200,powerWatts:300,impassable:true});
 const [e,v,c]=[place(w,'psychic-emanator',10,10),place(w,'vanometric-power-cell',13,10,1),place(w,'infinite-chemreactor',16,10)];
 expect(footprintCells(e)).toHaveLength(1);expect(footprintCells(v)).toEqual([{x:13,z:10},{x:14,z:10}]);expect(footprintCells(c)).toHaveLength(4);
 expect([e,v,c].map(s=>structureMaxHp(s,w.schemaVersion))).toEqual([100,200,200]);expect([e,v,c].map(structureFlammability)).toEqual([0,0,1]);
 expect(constructionRecipe(c).ingredients).toEqual([{item:'steel',quantity:200},{item:'advanced-component',quantity:6}]);
 expect(powerDemand(e,w)).toBe(200);expect(powerDemand(c,w)).toBe(300);expect(powerWatts(v,w)).toBe(1000);
 for(const s of [e,v,c]){
  expect(minifiable(s.kind)).toBe(true);expect(architectToolAvailable(w,s.kind as never)).toBe(false);
  expect(canDesignate(w,{type:'designate',kind:s.kind as Kind,x:30,z:30,material:'steel'}).ok).toBe(false);
  expect(validConstructionMaterial(s.kind,'steel',641)).toBe(true);expect(validConstructionMaterial(s.kind,'steel',640)).toBe(false);
 }
 expect([e,v,c].map(s=>groupPackedMassGrams258({building:s,owner:{type:'ground',x:0,z:0}},w.schemaVersion))).toEqual([15000,15000,35000]);
 fail(validateWorld(w));
});

test('the vanometric cell powers an emanator that soothes pawns within 15 cells, by their psychic sensitivity',()=>{
 const w=camp(),e=place(w,'psychic-emanator',10,10),v=place(w,'vanometric-power-cell',11,10),p=w.pawns[0]!;
 expect(isPowerActive(v)).toBe(true);
 until(w,()=>isPowerActive(e));
 expect(lightSources(w,false).some(l=>l.radius===3&&l.red===227&&l.green===233&&l.blue===168)).toBe(true);
 p.x=10+9;p.z=10+12;p.path=[];// 9² + 12² = 225: at 15 cells exactly
 expect(psychicEmanatorThought641(w,p)?.offset).toBe(5);
 expect(moodThoughts(w,p).find(t=>t.id==='psychic-emanator-soothe')?.offset).toBe(5);
 p.z=23;expect(psychicEmanatorThought641(w,p)).toBeUndefined();
 p.z=22;e.power!.switchOn=false;expect(psychicEmanatorThought641(w,p)).toBeUndefined();e.power!.switchOn=true;
 expect(psychicEmanatorThought641(w,p)).toBeDefined();
 expect(psychicEmanatorThought641({...w,schemaVersion:640} as unknown as World,p)).toBeUndefined();
 expect(specialBuildingInspection641(e)).toContain('rayon de 15 cases');
});

test('an installed chemreactor counts 600 000 Core ticks while powered and drops 75 chemfuel beside it',()=>{
 const w=camp(),v=place(w,'vanometric-power-cell',10,10),c=place(w,'infinite-chemreactor',12,10);
 w.structures.splice(w.structures.indexOf(c),1);delete c.chemfuelSpawn641;c.power={...c.power!,on:false,parentId:null};
 w.packed.push({building:c,owner:{type:'ground',x:20,z:20}});fail(validateWorld(w));
 expect(applyCommand(w,{type:'install',structureId:c.id,x:12,z:10,orientation:0}).ok).toBe(true);
 until(w,()=>!w.packed.length&&w.structures.includes(c));
 expect(c.chemfuelSpawn641).toBe(600000);
 until(w,()=>isPowerActive(c));
 const start=c.chemfuelSpawn641!;stepWorld(w);expect(c.chemfuelSpawn641).toBe(start-10);
 c.power!.switchOn=false;const held=c.chemfuelSpawn641;stepWorld(w,5);expect(c.chemfuelSpawn641).toBe(held);c.power!.switchOn=true;
 until(w,()=>isPowerActive(c));
 c.chemfuelSpawn641=20;const before=w.piles.filter(p=>p.item==='chemfuel').reduce((n,p)=>n+p.quantity,0);
 stepWorld(w,2);
 const piles=w.piles.filter(p=>p.item==='chemfuel'&&p.owner.type==='ground');
 expect(piles.reduce((n,p)=>n+p.quantity,0)-before).toBe(75);expect(c.chemfuelSpawn641).toBeGreaterThan(599980);
 const at=piles[0]!.owner;if(at.type!=='ground')throw Error('pile');
 expect(footprintCells(c).some(f=>Math.max(Math.abs(f.x-at.x),Math.abs(f.z-at.z))===1)).toBe(true);
 expect(w.events.some(e=>e.message==='Nouvel objet produit : 75 biocarburant.')).toBe(true);
 expect(specialBuildingInspection641(c)).toMatch(/Prochain objet \(75 biocarburant\) dans/);
 void v;fail(validateWorld(w));
});

test('saves, reloads and replays the countdown identically, and refuses it before 641',()=>{
 const w=camp();place(w,'vanometric-power-cell',10,10);place(w,'psychic-emanator',11,12);const c=place(w,'infinite-chemreactor',12,10);
 stepWorld(w,30);fail(validateWorld(w));
 const copy=deserializeWorld(serializeWorld(w));stepWorld(w,40);stepWorld(copy,40);expect(serializeWorld(copy)).toBe(serializeWorld(w));
 const raw=JSON.parse(serializeWorld(w));
 raw.structures.find((s:{id:number})=>s.id===c.id).chemfuelSpawn641=600001;expect(()=>deserializeWorld(JSON.stringify(raw))).toThrow();
 delete raw.structures.find((s:{id:number})=>s.id===c.id).chemfuelSpawn641;expect(()=>deserializeWorld(JSON.stringify(raw))).toThrow();
 const old=JSON.parse(serializeWorld(w));old.schemaVersion=640;expect(()=>deserializeWorld(JSON.stringify(old))).toThrow();
 const packed=JSON.parse(serializeWorld(w));const s=packed.structures.find((s:{id:number})=>s.id===c.id);packed.structures=packed.structures.filter((x:{id:number})=>x.id!==c.id);
 s.power={...s.power,on:false,parentId:null};packed.packed.push({building:s,owner:{type:'ground',x:20,z:20}});expect(()=>deserializeWorld(JSON.stringify(packed))).toThrow();
 delete s.chemfuelSpawn641;fail(validateWorld(deserializeWorld(JSON.stringify(packed))));
 const stripped=deserializeWorld(asOldSchema(serializeWorld(w),640));fail(validateWorld(stripped));
 expect(stripped.structures.some(s=>KINDS.includes(s.kind as Kind))).toBe(false);
});

// The bandit camp offer, as tests/bandit-camp-offer-611.test.ts builds it.
type Def=WorldFactionRegistry256['factions'][number]['def'];
function registry(extra:{def:Def;leader?:string}[],hostile:[number,number][]):WorldFactionRegistry256 {
 const factions=[{id:1,def:'PlayerColony' as const,hidden:false,name:'Colonie',leaderOwnerId:null},...extra.map((f,i)=>({id:i+2,def:f.def,hidden:false,name:'Faction '+(i+2),leaderOwnerId:f.leader?100+i:null}))];
 const leaders=extra.flatMap((f,i)=>f.leader?[{factionId:i+2,clock:0,pawn:{id:100+i,name:f.leader,state:'idle'} as unknown as Pawn,items:[],packed:[]}]:[]);
 const relations=[];
 for(let a=1;a<=factions.length;a++)for(let b=a+1;b<=factions.length;b++){const war=hostile.some(([x,y])=>x===a&&y===b||x===b&&y===a);relations.push({aId:a,bId:b,goodwill:war?-100:0,kind:war?'hostile':'neutral'});}
 return {revision:1,contentModel:'original-faction-content-v1',generatedAt:0,playerFactionId:1,nextFactionId:factions.length+1,nextSettlementId:1,
  factions:factions as WorldFactionRegistry256['factions'],settlements:[],leaders,relations:relations as WorldFactionRegistry256['relations']};
}
function campaign(seed:number,version=SCHEMA_VERSION){
 return {schemaVersion:version,tick:6000,rng:seed,nextId:500,planet:{revision:3,homeTile:0},worldSites263:{revision:1,nextId:1,entries:[]},
  worldMaps:{sites:[{id:1,kind:'settlement',tile:0}],retired:[]},worldFactions:registry([{def:'OutlanderCivil',leader:'Ilse'},{def:'Pirate',leader:'Vex'}],[[1,3],[2,3]]),
  worldGroups:{events:[]}} as unknown as CampaignState;
}

test('the RewardStandardCore option of a bandit camp can offer a minified special building, delivered on acceptance',()=>{
 expect(rewardCoreOptionChance641(641,false)).toBeCloseTo(3/15);expect(rewardCoreOptionChance641(641,true)).toBeCloseTo(3/25);expect(rewardCoreOptionChance641(640,false)).toBe(0);
 expect(rewardCoreCandidates641(2000).map(d=>d.def)).toEqual(['Luciferium','PsychicEmanator','VanometricPowerCell','InfiniteChemreactor','MechSerumHealer','TechprofSubpersonaCore','MedicineUltratech','ComponentSpacer','ReinforcedBarrel','Shell_AntigrainWarhead','Hyperweave']);
 expect(rewardCoreCandidates641(10000).map(d=>d.def)).not.toContain('PsychicEmanator');// single things under 15 % of the value are trash
 let found:{root:CampaignState;offerId:number;choice:number;kind:string}|undefined;
 for(let seed=1;seed<400&&!found;seed++){
  const root=campaign(seed),offer=prepareBanditCamp411(root,3000,(tile,draw)=>siteTile263(root,tile,draw));
  if(!offer?.offer611)continue;offer.commit();
  offer.offer611.choices.forEach((choice,i)=>{const r=choice.find(r=>r.kind==='items');if(!found&&r?.kind==='items'&&r.packed641?.length)found={root,offerId:offer.offer611!.id,choice:i,kind:r.packed641[0]!.building.kind};});
 }
 if(!found)throw Error('No special building offered in 400 seeds');
 const {root,offerId,choice}=found,offer=root.worldSites263!.offers611!.find(o=>o.id===offerId)!;
 const reward=offer.choices[choice]!.find(r=>r.kind==='items')!;if(reward.kind!=='items')throw Error('items');
 const label=SPECIAL_BUILDINGS_641[found.kind as Kind].label;
 expect(questRewardLine611(reward)).toContain(`${label} (en paquet)`);
 expect(questChoiceValue611(offer.choices[choice]!,root.schemaVersion)).toBeGreaterThanOrEqual(SPECIAL_BUILDINGS_641[found.kind as Kind].marketValue);
 expect(reward.packed641![0]!.building).toMatchObject({material:'steel',orientation:0,footprint:'standard'});expect(reward.packed641![0]!.building.chemfuelSpawn641).toBeUndefined();
 const ids=new Set<number>(),sites=new Set(root.worldSites263!.entries.map(s=>s.id));
 fail(validateBanditCampOffers611(root.worldSites263!.offers611,root,root.worldSites263!.nextId,sites,root.tick*10,ids as never));
 const older={...root,schemaVersion:640} as unknown as CampaignState;
 expect(validateBanditCampOffers611(root.worldSites263!.offers611,older,root.worldSites263!.nextId,sites,root.tick*10,new Set<number>() as never)).not.toEqual([]);
 expect(acceptBanditCampOffer611(root,offerId,choice).ok).toBe(true);
 const site=root.worldSites263!.entries.find(s=>s.id===offerId) as ItemStash263;
 expect(site.bandit411?.packedRewards?.map(p=>p.building.kind)).toEqual([found.kind]);
});

test('imports the three Core defs with the chemreactor countdown, and draws them in both asset sets',()=>{
 const xml=readFileSync('tests/fixtures/rws/petite-colonie.rws','utf8').replace('</things>',
  '<thing Class="Building"><def>InfiniteChemreactor</def><id>InfiniteChemreactor9001</id><stuff>Steel</stuff><pos>(12,0,2)</pos><rot>0</rot><faction>Faction_1</faction><health>200</health><ticksUntilSpawn>123456</ticksUntilSpawn></thing>'
  +'<thing Class="Building"><def>PsychicEmanator</def><id>PsychicEmanator9002</id><pos>(15,0,2)</pos><rot>0</rot><faction>Faction_1</faction><health>100</health></thing>'
  +'<thing Class="Building"><def>VanometricPowerCell</def><id>VanometricPowerCell9003</id><pos>(17,0,2)</pos><rot>0</rot><faction>Faction_1</faction><health>200</health></thing></things>');
 const {world}=convertRwsSave(readRwsSave(xml),{planet:false});
 const c=world.structures.find(s=>s.kind==='infinite-chemreactor')!;expect(c.chemfuelSpawn641).toBe(123456);
 expect(world.structures.some(s=>s.kind==='psychic-emanator')).toBe(true);expect(world.structures.some(s=>s.kind==='vanometric-power-cell')).toBe(true);
 fail(validateWorld(world));
 const w=camp();const e=place(w,'psychic-emanator',10,10);place(w,'infinite-chemreactor',14,10);
 const off=specialBuildingParts641(w);e.power!.on=true;const on=specialBuildingParts641(w);
 expect(off.length).toBeGreaterThan(10);expect(on).not.toEqual(off);expect(on.filter(p=>p.targetId===e.id).length).toBeGreaterThan(4);
 for(const k of KINDS)expect(NEW_MODEL_KINDS.has(k)).toBe(true);
});
