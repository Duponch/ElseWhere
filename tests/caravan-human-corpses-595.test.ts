import {expect,test} from 'vitest';
import {deconstructionCamp} from './scenarios/deconstruction.ts';
import {applyCommand,stepWorld} from '../src/sim/engine.ts';
import {initialWorldRegistry} from '../src/sim/world-map-context.ts';
import {addMaterial} from '../src/sim/materials.ts';
import {injurePawn} from '../src/sim/health.ts';
import {advanceHumanCorpses} from '../src/sim/human-corpses.ts';
import {createMedicalRecord,addResolvedInjury} from '../src/sim/injury-state.ts';
import {BLOOD_UNIT} from '../src/sim/injury-rules.ts';
import {corpseStage} from '../src/sim/corpses.ts';
import {GroupCampaignRuntime256} from '../src/sim/group-campaign-runtime-256.ts';
import {createGroupCampaignGeometry256} from '../src/sim/group-campaign-geometry-256.ts';
import {GroupCaravanPhysical256} from '../src/sim/group-caravan-physical-256.ts';
import {groupSourceChoices} from '../src/sim/group-authority.ts';
import {groupCaravanPileMass256} from '../src/sim/group-caravan-mass-256.ts';
import {SCHEMA_595} from '../src/sim/schema-595.ts';
import {humanCorpseBodyGrams595} from '../src/sim/caravan-human-corpse-mass-595.ts';
import {serializeWorld,deserializeWorld,validateWorld,validateCampaignSchema594 as validatePrevious} from '../src/sim/serialization.ts';
import {SCHEMA_VERSION,type MaterialPile,type World} from '../src/sim/types.ts';
import type {AwayGroup,PreparingGroup} from '../src/sim/group-capture.ts';

// Declared preparation: a 48² camp of four colonists. The fourth dies of a
// heart wound inside the home area and its body is dressed in a cloth shirt;
// the three others form a caravan. Formation, hauling, departure, travel, return and
// unloading are the real commands and the real engine.
const NEW=SCHEMA_VERSION,OLD=SCHEMA_595-1;
function camp(version:number){
 const w=deconstructionCamp(4,48);initialWorldRegistry(w);(w as {schemaVersion:number}).schemaVersion=version;
 const [a,b,c,d]=w.pawns;Object.assign(a!,{x:20,z:24});Object.assign(b!,{x:24,z:28});Object.assign(c!,{x:28,z:24});Object.assign(d!,{x:24,z:25});
 for(const p of w.pawns){p.path=[];p.state='idle';delete p.motion;}
 addMaterial(w,'food',9,{type:'ground',x:24,z:24},'survival-meal');
 expect(applyCommand(w,{type:'planet-adopt'}).ok).toBe(true);
 expect(applyCommand(w,{type:'area',action:'home',from:{x:22,z:22},to:{x:26,z:26}}).ok).toBe(true);
 injurePawn(w,d!,'heart','bruise',15000);expect(d!.state).toBe('dead');advanceHumanCorpses(w);
 const corpse=w.piles.find(p=>p.humanCorpse?.pawnId===d!.id)!;expect(corpse.owner.type).toBe('ground');
 addMaterial(w,'apparel',1,{type:'apparel',pawnId:d!.id},'cloth-shirt');const shirt=w.piles.find(p=>p.item==='cloth-shirt')!;
 return {w,ids:[a!.id,b!.id,c!.id],dead:d!,corpse,shirt};
}
type Camp=ReturnType<typeof camp>;
const runtime=(w:World)=>{const run=new GroupCampaignRuntime256(createGroupCampaignGeometry256(w),new GroupCaravanPhysical256());run.bootstrap(w);return run;};
const preparing=(w:World):PreparingGroup|undefined=>w.worldGroups?.groups.map(r=>r.state).find((g):g is PreparingGroup=>'manifest'in g);
const away=(w:World):AwayGroup|undefined=>w.worldGroups?.groups.map(r=>r.state).find((g):g is AwayGroup=>'members'in g);
const start=(f:Camp,objects:readonly MaterialPile[],memberIds:readonly number[]=f.ids)=>applyCommand(f.w,{type:'group-start',originMapId:0,memberIds:[...memberIds],animalIds:[],sources:[{pileId:f.w.piles.find(p=>p.item==='survival-meal')!.id,quantity:9},...objects.map(p=>({pileId:p.id,quantity:1}))],destination:52});
const valid=(w:World,label:string)=>{const errors=validateWorld(w);expect(errors,`${label}: ${errors.join(' | ')}`).toEqual([]);};
const roundTrip=(w:World)=>{const text=serializeWorld(w);expect(serializeWorld(deserializeWorld(text))).toBe(text);};
function depart(f:Camp,objects:readonly MaterialPile[],memberIds?:readonly number[]){
 const started=start(f,objects,memberIds);expect(started.ok,started.reason).toBe(true);
 let rt=runtime(f.w),departed=false;
 for(let i=0;i<12000&&!departed;i++){stepWorld(f.w,1,undefined,rt);departed=!preparing(f.w)&&!!away(f.w);if(i%500===0){rt=runtime(f.w);valid(f.w,`formation ${f.w.tick}`);}}
 expect(departed).toBe(true);valid(f.w,'departed');return rt;
}

test('a human corpse is offered from 595 with its body, gear and inventory mass',()=>{
 const now=camp(NEW),old=camp(OLD);
 expect(groupSourceChoices(now.w).some(c=>c.pile.id===now.corpse.id)).toBe(true);
 expect(groupSourceChoices(old.w).some(c=>c.pile.id===old.corpse.id)).toBe(false);
 expect(start(old,[old.corpse]).ok).toBe(false);
 // BasePawn 60 kg × BodySize 1 × coverage of the natural parts left (the
 // destroyed heart no longer counts), plus the shirt it wears.
 const shirt=groupCaravanPileMass256(now.shirt,true,NEW)!,body=humanCorpseBodyGrams595(now.dead)!;
 expect(body).toBeLessThan(60000);expect(body).toBeGreaterThan(57000);expect(shirt).toBeGreaterThan(0);
 expect(groupCaravanPileMass256(now.corpse,true,NEW,now.w)).toBe(body+shirt);
 // Without its map, a corpse on the ground has no known caravan mass.
 expect(groupCaravanPileMass256(now.corpse,true,NEW)).toBeUndefined();
 expect(groupCaravanPileMass256(old.corpse,true,OLD,old.w)).toBeUndefined();
 valid(now.w,'camp');
},120_000);

test('a human corpse travels with its person and things, rots on the road and is unloaded at home',()=>{
 const f=camp(NEW),w=f.w,corpseId=f.corpse.id,clothId=f.shirt.id;
 // The dead person kept an allowed area of the home map.
 expect(applyCommand(w,{type:'allowed-area-create',label:'Village'}).ok).toBe(true);f.dead.allowedAreaId=w.allowedAreas!.at(-1)!.id;valid(w,'area');
 let rt=depart(f,[f.corpse]);
 const g=away(w)!,carried=()=>g.items.find(i=>i.id===corpseId)!;
 expect(carried().owner.type).toBe('inventory');
 expect(carried().humanCorpse?.carried595?.pawn.id).toBe(f.dead.id);
 expect(carried().humanCorpse?.carried595?.items.map(p=>p.id)).toEqual([clothId]);
 // A corpse keeps no allowed area of the map it leaves.
 expect(carried().humanCorpse?.carried595?.pawn.allowedAreaId).toBeUndefined();
 expect(w.pawns.some(p=>p.id===f.dead.id)).toBe(false);expect(w.piles.some(p=>p.id===clothId)).toBe(false);
 roundTrip(w);
 for(let i=0;i<40000&&corpseStage(carried(),w.tick)!=='rotting';i++){for(const p of g.members)p.hunger=Math.max(p.hunger,60);stepWorld(w,1,undefined,rt);if(i%2000===0){rt=runtime(w);valid(w,`road ${w.tick}`);}}
 expect(corpseStage(carried(),w.tick)).toBe('rotting');valid(w,'rotting');roundTrip(w);
 expect(applyCommand(w,{type:'group-route',groupId:g.id,destination:w.planet!.homeTile},rt).ok).toBe(true);
 const home=()=>{const s=w.worldGroups!.groups.find(r=>r.state.id===g.id)?.state as {phase?:string;tile?:number;segment?:unknown}|undefined;return !s||'members'in s&&s.phase==='awaiting-entry'&&s.tile===w.planet!.homeTile&&s.segment===null||w.piles.some(p=>p.id===corpseId);};
 for(let i=0;i<40000&&!home();i++){for(const p of g.members)p.hunger=Math.max(p.hunger,60);stepWorld(w,1,undefined,rt);if(i%2000===0)rt=runtime(w);}
 expect(home()).toBe(true);
 if(!w.piles.some(p=>p.id===corpseId))expect(applyCommand(w,{type:'group-enter',groupId:g.id,mode:'visit'},rt).ok).toBe(true);
 valid(w,'entered');
 const dead=()=>w.pawns.find(p=>p.id===f.dead.id);
 expect(dead()?.body?.pileId).toBe(corpseId);expect(w.piles.find(p=>p.id===clothId)?.owner).toEqual({type:'apparel',pawnId:f.dead.id});
 const unloaded=()=>w.piles.find(p=>p.id===corpseId)?.owner.type==='ground';
 for(let i=0;i<3000&&!unloaded();i++){stepWorld(w,1,undefined,rt);if(i%250===0)valid(w,`unloading ${w.tick}`);}
 expect(unloaded()).toBe(true);valid(w,'unloaded');
 expect(w.piles.find(p=>p.id===corpseId)?.humanCorpse?.carried595).toBeUndefined();expect(corpseStage(w.piles.find(p=>p.id===corpseId)!,w.tick)).not.toBe('fresh');
 roundTrip(w);
},900_000);

test('a member dying on the road leaves a naked corpse carried by the caravan',()=>{
 const f=camp(NEW),w=f.w;
 let rt=depart(f,[]);
 const first=away(w)!,victim=first.members[1]!;
 const worn=first.items.filter(p=>'pawnId'in p.owner&&p.owner.pawnId===victim.id).map(p=>p.id);
 const health=victim.health??=createMedicalRecord(first.lastPersonalTick);addResolvedInjury(health,'left-hand','cut',6000,()=>.999);health.bloodLoss=BLOOD_UNIT-1;
 for(let i=0;i<6000&&victim.state!=='dead';i++){stepWorld(w,1,undefined,rt);if(i%500===0)rt=runtime(w);}
 const g=away(w)!;
 expect(victim.state).toBe('dead');expect(g.members.some(p=>p.id===victim.id)).toBe(false);
 const corpse=g.items.find(p=>p.humanCorpse?.pawnId===victim.id)!;
 expect(corpse.owner.type).toBe('inventory');expect(g.members.some(p=>p.id===(corpse.owner as {pawnId:number}).pawnId)).toBe(true);
 // Caravan.Notify_MemberDied strips the dead member before its corpse joins.
 expect(corpse.humanCorpse?.carried595?.items).toEqual([]);expect(corpse.humanCorpse?.carried595?.pawn.body?.pileId).toBe(corpse.id);
 for(const id of worn)expect(g.items.find(p=>p.id===id)?.owner.type).toBe('inventory');
 expect(w.groupLosses?.some(l=>l.pawn.id===victim.id)??false).toBe(false);
 expect(w.worldGroups?.losses.some(l=>l.pawn.id===victim.id)??false).toBe(false);
 valid(w,'corpse');roundTrip(w);
 for(let i=0;i<2000;i++){stepWorld(w,1,undefined,rt);if(i%500===0){rt=runtime(w);valid(w,`road ${w.tick}`);}}
 roundTrip(w);
},900_000);

test('when the last owners die, the carried corpse stays with their possessions',()=>{
 const f=camp(NEW),w=f.w,corpseId=f.corpse.id;
 // One person carries 35 kg: the 59 kg body needs two carriers (Core refuses
 // an overloaded caravan in Dialog_FormCaravan).
 let rt=depart(f,[f.corpse],f.ids.slice(0,2));
 const g=away(w)!,victims=[...g.members];
 expect(g.items.find(p=>p.id===corpseId)?.humanCorpse?.carried595?.pawn.id).toBe(f.dead.id);
 for(const victim of victims){const health=victim.health??=createMedicalRecord(g.lastPersonalTick);addResolvedInjury(health,'left-hand','cut',6000,()=>.999);health.bloodLoss=BLOOD_UNIT-1;}
 for(let i=0;i<6000&&away(w);i++){stepWorld(w,1,undefined,rt);if(i%500===0)rt=runtime(w);}
 expect(victims.every(p=>p.state==='dead')).toBe(true);expect(away(w)).toBeUndefined();
 // Core abandons the possessions on the tile; Elsewhere keeps them with the
 // terminal records, the carried person included.
 const losses=w.worldGroups!.losses.filter(l=>victims.some(p=>p.id===l.pawn.id));
 const kept=losses.flatMap(l=>l.items).find(p=>p.id===corpseId);
 expect(kept?.owner.type).toBe('inventory');expect(kept?.humanCorpse?.carried595?.pawn.id).toBe(f.dead.id);
 expect(kept?.humanCorpse?.carried595?.items.map(p=>p.id)).toEqual([f.shirt.id]);
 valid(w,'lost');roundTrip(w);
 for(let i=0;i<1000;i++)stepWorld(w,1,undefined,rt);
 valid(w,'later');roundTrip(w);
},900_000);

test('a caravan split hands the carried corpse to the half that takes it',()=>{
 const f=camp(NEW),w=f.w,corpseId=f.corpse.id;
 let rt=depart(f,[f.corpse]);
 const g=away(w)!,childIds=g.members.slice(0,2).map(p=>p.id);
 let result:{ok:boolean;reason?:string}={ok:false};
 for(let i=0;i<50&&!result.ok;i++){result=applyCommand(w,{type:'group-split',groupId:g.id,memberIds:childIds,inventory:[{pileId:corpseId,quantity:1}]},rt);if(!result.ok)stepWorld(w,1,undefined,rt);}
 expect(result.ok,result.reason).toBe(true);rt=runtime(w);
 const groups=w.worldGroups!.groups.map(r=>r.state).filter((s):s is AwayGroup=>'members'in s);
 const child=groups.find(s=>s.members.some(p=>p.id===childIds[0]))!;
 const corpse=child.items.find(p=>p.id===corpseId)!;
 expect(childIds).toContain((corpse.owner as {pawnId:number}).pawnId);
 expect(corpse.humanCorpse?.carried595?.pawn.id).toBe(f.dead.id);expect(corpse.humanCorpse?.carried595?.pawn.body?.pileId).toBe(corpseId);
 expect(groups.filter(s=>s.items.some(p=>p.id===corpseId))).toHaveLength(1);
 valid(w,'split');roundTrip(w);
 for(let i=0;i<500;i++)stepWorld(w,1,undefined,rt);
 valid(w,'after split');roundTrip(w);
},900_000);

test('a 595 caravan corpse is refused by the 594 contract',()=>{
 const f=camp(NEW);depart(f,[f.corpse]);
 const raw=JSON.parse(serializeWorld(f.w)) as {schemaVersion:number;battleLog653?:unknown};raw.schemaVersion=OLD;delete raw.battleLog653;
 expect(validatePrevious(raw)).toContain('Invalid away group possessions.');
},300_000);

test('a carried corpse may be left on the road for good (schema 658)',()=>{
 const f=camp(NEW),w=f.w;let rt=depart(f,[f.corpse]);const g=away(w)!;
 expect(applyCommand(w,{type:'caravan-abandon658',groupId:g.id,thingId:f.corpse.id,quantity:1}).ok).toBe(true);
 expect(away(w)!.items.some(p=>p.item==='human-corpse')).toBe(false);valid(w,'abandoned');roundTrip(w);
 rt=runtime(w);for(let i=0;i<600;i++)stepWorld(w,1,undefined,rt);valid(w,'later');roundTrip(w);
},300_000);
