import {existsSync,readFileSync,writeFileSync} from 'node:fs';
import {beforeAll,expect,test} from 'vitest';
import {sha415,runtime415} from './helpers/reform-v260-fixture.ts';
import {INPUT261_SHA,sources261} from './helpers/caravan-encounter261-acquired.ts';
import {readArchivedTestRun} from './test-output.ts';
import {previewGroupReform260,reformSourceChoices260} from '../src/sim/group-reform-260.ts';
import {applyCommand} from '../src/sim/engine.ts';
import {flushRegisteredMap,registeredMap} from '../src/sim/world-map-context.ts';
import {injurePawn} from '../src/sim/health.ts';
import {advanceHumanCorpses} from '../src/sim/human-corpses.ts';
import {serializeCampaign,deserializeCampaign,validateWorld} from '../src/sim/serialization.ts';
import {groupCaravanPileMass256} from '../src/sim/group-caravan-mass-256.ts';
import {mapHumanCorpseGear595,humanCorpseBodyGrams595} from '../src/sim/caravan-human-corpse-mass-595.ts';
import {SCHEMA_VERSION,type MaterialPile,type Pawn,type World} from '../src/sim/types.ts';

// Declared preparation: the acquired Camp736 of the Reform fixture (people 7
// and 8, four finite stacks) with its home resident dead beside it, killed by
// a heart wound. The Reform itself is the real command; the preparation is
// cached after its first (slow) migration in tmp/host-cache.
const SOURCE='tmp/test-runs/reform-v415-complete11-2026-10-17T22-21-45.321Z-20704/artifacts/reform-v415/07-existing-camp736-before-real-work-order-RAW-BEFORE-ADMISSION.json';
const CACHE='tmp/host-cache/camp736-schema619.json';
function admitted(raw:string):World {
 const root=deserializeCampaign(raw);
 if(!('pawns'in root)||root.schemaVersion!==SCHEMA_VERSION||root.planet?.revision!==3||!root.worldMaps||!root.worldGroups||!root.worldPawns||!root.worldFactions)throw Error('Expected the admitted geographic camp');
 return root;
}
let raw='',campMapId=0,homeMapId=0,destination=0;
beforeAll(()=>{
 if(existsSync(CACHE))raw=readFileSync(CACHE,'utf8');
 else{
  const input=readArchivedTestRun(SOURCE);expect(sha415(input)).toBe(INPUT261_SHA);
  raw=serializeCampaign(admitted(input));writeFileSync(CACHE,raw);
 }
 const root=admitted(raw);homeMapId=root.worldMaps!.rootMapId!;campMapId=root.worldMaps!.selectedMapId!;destination=root.planet!.homeTile;
},1_500_000);
function scenario(){
 const root=admitted(raw),camp=registeredMap(root,campMapId)!,home=registeredMap(root,homeMapId)!;
 const dead=home.pawns.find(p=>!camp.pawns.some(q=>q.id===p.id))!;
 // The resident of the home map lies in the Camp: its things go with it.
 home.pawns=home.pawns.filter(p=>p!==dead);
 const held=home.piles.filter(p=>'pawnId'in p.owner&&p.owner.pawnId===dead.id);home.piles=home.piles.filter(p=>!held.includes(p));
 const living=camp.pawns[0]!;
 Object.assign(dead,{x:living.x+1,z:living.z});dead.path=[];dead.state='idle';delete dead.motion;delete dead.allowedAreaId;Object.assign(dead,{bedId:null,jobId:null});delete (dead as {bedSlot?:unknown}).bedSlot;
 camp.pawns.push(dead);camp.piles.push(...held);
 flushRegisteredMap(home);flushRegisteredMap(camp);
 injurePawn(camp,dead,'heart','bruise',15000);advanceHumanCorpses(camp);flushRegisteredMap(camp);
 const corpse=camp.piles.find(p=>p.humanCorpse?.pawnId===dead.id)!;
 return {root,camp,dead,corpse,runtime:runtime415(root)};
}
const draft=(corpse:MaterialPile,members:number[]=[7,8])=>({originMapId:campMapId,memberIds:members,sources:[...sources261.map(p=>({...p})),{pileId:corpse.id,quantity:1}],destination});

test('a human corpse of the camp is offered and reformed with its person and things',()=>{
 const f=scenario(),{root,camp,dead,corpse}=f;
 expect(dead.state,'the resident died').toBe('dead');expect(corpse,'the corpse exists').toBeDefined();
 const errors=validateWorld(root);expect(errors,errors.join(' | ')).toEqual([]);
 expect(reformSourceChoices260(camp).some(c=>c.pile.id===corpse.id)).toBe(true);
 const gear=mapHumanCorpseGear595(camp,dead.id);
 const before=serializeCampaign(root),preview=previewGroupReform260(camp,draft(corpse));
 expect(preview.ok,preview.ok?'':preview.reason).toBe(true);expect(serializeCampaign(root)).toBe(before);if(!preview.ok)throw Error(preview.reason);
 const result=applyCommand(root,{type:'group-reform',...draft(corpse),quote:preview.quote},f.runtime);expect(result.ok,result.reason).toBe(true);
 const record=root.worldGroups!.groups.find(r=>'items'in r.state&&r.state.items.some(p=>p.id===corpse.id))!;expect(record,'the caravan carries the corpse').toBeDefined();
 const g=record.state;if(!('members'in g))throw Error('Reform yielded no travelling caravan');
 const carried=g.items.find(p=>p.id===corpse.id)!;
 expect(carried).toBe(corpse);expect(carried.humanCorpse?.carried595?.pawn).toBe(dead);expect(carried.humanCorpse!.carried595!.items.map(p=>p.id).sort()).toEqual(gear.map(p=>p.id).sort());
 expect(carried.owner.type).toBe('inventory');expect(g.members.some(p=>p.id===dead.id)).toBe(false);
 // The mass of the corpse counts with its body and carried things.
 expect(groupCaravanPileMass256(carried,true,SCHEMA_VERSION)!).toBeGreaterThanOrEqual(humanCorpseBodyGrams595(dead)!);
 expect(registeredMap(root,campMapId)).toBeUndefined();
 const after=validateWorld(root);expect(after,after.join(' | ')).toEqual([]);
 const text=serializeCampaign(root);expect(serializeCampaign(deserializeCampaign(text))).toBe(text);
},900_000);

test('a corpse that is reserved for a burial or still carries a load stays at the camp',()=>{
 const f=scenario(),{camp,dead,corpse}=f;
 const actor=camp.pawns.find(p=>p.id!==dead.id)!;
 (actor as Pawn).burial={bodyPawnId:dead.id} as Pawn['burial'];
 expect(reformSourceChoices260(camp).some(c=>c.pile.id===corpse.id)).toBe(false);
 const preview=previewGroupReform260(camp,draft(corpse));expect(preview.ok).toBe(false);if(!preview.ok)expect(preview.reason).toContain('inhumation');
},900_000);
