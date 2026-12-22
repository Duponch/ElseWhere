import {existsSync,readFileSync,writeFileSync} from 'node:fs';
import {beforeAll,expect,test} from 'vitest';
import {sha415,runtime415} from './helpers/reform-v260-fixture.ts';
import {INPUT261_SHA,sources261} from './helpers/caravan-encounter261-acquired.ts';
import {readArchivedTestRun} from './test-output.ts';
import {previewGroupReform260} from '../src/sim/group-reform-260.ts';
import {reformInstalledChoices654,reformPackChoices654} from '../src/sim/reform-installed-654.ts';
import {footprintCells} from '../src/sim/definitions.ts';
import {applyCommand} from '../src/sim/engine.ts';
import {flushRegisteredMap,registeredMap} from '../src/sim/world-map-context.ts';
import {foggedCell256} from '../src/sim/exploration-state-256.ts';
import {groupPackedMassGrams258} from '../src/sim/group-freight-mass-258.ts';
import {serializeCampaign,deserializeCampaign,validateWorld} from '../src/sim/serialization.ts';
import {SCHEMA_VERSION,type Structure,type World} from '../src/sim/types.ts';

// Declared preparation: the acquired Camp736 of the Reform fixture (people 7
// and 8, four finite stacks), its cached migration shared with lot 619, and
// buildings placed at the camp. The Reform itself is the real command.
const SOURCE='tmp/test-runs/reform-v415-complete11-2026-10-17T22-21-45.321Z-20704/artifacts/reform-v415/07-existing-camp736-before-real-work-order-RAW-BEFORE-ADMISSION.json';
const CURRENT=`tmp/host-cache/camp736-schema${SCHEMA_VERSION}.json`;
const CACHE='tmp/host-cache/camp736-schema619.json';
let raw='',mapId=0,destination=0;
beforeAll(()=>{
 if(existsSync(CURRENT))raw=readFileSync(CURRENT,'utf8');
 else if(existsSync(CACHE))raw=serializeCampaign(deserializeCampaign(readFileSync(CACHE,'utf8')));
 else{const input=readArchivedTestRun(SOURCE);expect(sha415(input)).toBe(INPUT261_SHA);raw=serializeCampaign(deserializeCampaign(input));writeFileSync(CACHE,raw);}
 if(!existsSync(CURRENT))writeFileSync(CURRENT,raw);
 const root=deserializeCampaign(raw) as World;mapId=root.worldMaps!.selectedMapId!;destination=root.planet!.homeTile;
},1_500_000);
function camp() {
 const root=deserializeCampaign(raw) as World,map=registeredMap(root,mapId)!,person=map.pawns.find(p=>p.id===7)!;
 const free=(s:Structure)=>footprintCells(s).every(({x:cx,z:cz})=>{const tile=map.tiles[cz*map.width+cx];return cx>0&&cz>0&&cx<map.width-1&&cz<map.height-1&&!!tile&&!foggedCell256(map,cz*map.width+cx)&&['grass','soil','fertile-soil','sand','soil-natural','gravel','rough-stone'].includes(tile.terrain)&&!map.resources.some(r=>r.x===cx&&r.z===cz)&&!map.structures.some(o=>Math.abs(o.x-cx)<4&&Math.abs(o.z-cz)<4)&&!map.piles.some(p=>p.owner.type==='ground'&&p.owner.x===cx&&p.owner.z===cz)&&!map.pawns.some(p=>p.x===cx&&p.z===cz);});
 const place=(record:Omit<Structure,'id'|'x'|'z'|'orientation'|'footprint'>&{[key:string]:unknown}):Structure=>{for(let r=1;r<60;r++)for(let dx=-r;dx<=r;dx++)for(let dz=-r;dz<=r;dz++){const s={id:root.nextId,x:person.x+dx,z:person.z+dz,orientation:0,footprint:'standard',...record} as unknown as Structure;if(!free(s))continue;root.nextId++;map.structures=[...map.structures,s];return s;}throw Error('No free cell at the camp');};
 const bed=place({kind:'bed',material:'wood',quality:'good',damage:3} as never),table=place({kind:'small-sculpture',material:'steel',quality:'excellent',art:{authorId:7,createdAt:0}} as never);
 flushRegisteredMap(map);
 return {root,map,person,bed,table,runtime:runtime415(root)};
}
const draft=(ids:number[],members:number[]=[7,8])=>({originMapId:mapId,memberIds:members,sources:sources261.map(p=>({...p})),packedIds:ids,destination});

test('the reform offers the standing furniture, packs it with its identity and saves the caravan',()=>{
 const f=camp(),{root,map,bed,table}=f,errors=validateWorld(root);expect(errors,errors.join(' | ')).toEqual([]);
 const choices=reformInstalledChoices654(map);
 expect(choices.filter(c=>[bed.id,table.id].includes(c.pack.building.id)).map(c=>c.reason??'ok')).toEqual(['ok','ok']);
 expect(reformPackChoices654(map).length).toBeGreaterThanOrEqual(2);
 const before=serializeCampaign(root),light=previewGroupReform260(map,draft([])),preview=previewGroupReform260(map,draft([bed.id,table.id]));
 expect(preview.ok,preview.ok?'':preview.reason).toBe(true);expect(serializeCampaign(root)).toBe(before);if(!preview.ok||!light.ok)throw Error('refused');
 const grams=[bed,table].reduce((n,s)=>n+groupPackedMassGrams258({building:s,owner:{type:'ground',x:s.x,z:s.z}},SCHEMA_VERSION)!,0);
 expect(preview.mass.grams).toBe(light.mass.grams+grams);
 const expected=[bed,table].map(s=>structuredClone(s));
 const result=applyCommand(root,{type:'group-reform',...draft([bed.id,table.id]),quote:preview.quote},f.runtime);expect(result.ok,result.reason).toBe(true);
 const g=root.worldGroups!.groups.at(-1)!.state;if(!('members'in g))throw Error('No caravan');
 expect(g.packed!.map(p=>p.building)).toEqual(expected);expect(g.packed!.every(p=>p.owner.type==='inventory')).toBe(true);
 expect(registeredMap(root,mapId)).toBeUndefined();
 const after=validateWorld(root);expect(after,after.join(' | ')).toEqual([]);
 const text=serializeCampaign(root);expect(serializeCampaign(deserializeCampaign(text))).toBe(text);
},300_000);

test('a building goes only when no colonist stays, and an owned bed keeps its owner',()=>{
 const f=camp(),{root,map,bed}=f,owner=map.pawns.find(p=>p.id===8)!;
 owner.bedId=bed.id;owner.mapBed={revision:1,mapId,bedId:bed.id};flushRegisteredMap(map);
 const errors=validateWorld(root);expect(errors,errors.join(' | ')).toEqual([]);
 const alone=previewGroupReform260(map,draft([bed.id],[7]));expect(alone).toMatchObject({ok:false,reason:expect.stringContaining('Un colon reste')});
 const preview=previewGroupReform260(map,draft([bed.id]));if(!preview.ok)throw Error(preview.reason);
 const result=applyCommand(root,{type:'group-reform',...draft([bed.id]),quote:preview.quote},f.runtime);expect(result.ok,result.reason).toBe(true);
 expect(owner.mapBed).toEqual({revision:1,mapId:null,bedId:bed.id});
 const after=validateWorld(root);expect(after,after.join(' | ')).toEqual([]);
},300_000);
