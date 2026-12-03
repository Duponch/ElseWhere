import {readFileSync} from 'node:fs';
import {expect,test} from 'vitest';
import {ImportContext} from '../src/import/rimworld/convert.ts';
import {ImportNotes} from '../src/import/rimworld/notes.ts';
import {parseXml} from '../src/import/rimworld/xml.ts';
import {readRwsSave,readThing} from '../src/import/rimworld/rws-save.ts';
import {importHerdMigrations463} from '../src/import/rimworld/import-herd-migration-463.ts';
import {captureHerdMigration463} from '../src/sim/herd-migration-463.ts';
import {createWorld,stepWorld} from '../src/sim/engine.ts';
import {enableBiomeWildlife} from '../src/sim/wildlife.ts';
import {stagedCampArrivalRandom256} from '../src/sim/camp-center-entry-256.ts';
import {serializeWorld,deserializeWorld,validateWorld} from '../src/sim/serialization.ts';
import {refreshStock} from '../src/sim/materials.ts';

function fixture(){
 const w=createWorld(43829,32,32);w.tiles=w.tiles.map(()=>({terrain:'grass'}));w.resources=[];w.structures=[];w.jobs=[];w.piles=[];w.stockpiles=[];refreshStock(w);
 enableBiomeWildlife(w,'tundra');w.wildlife!.animals=[];
 expect(captureHerdMigration463(w,stagedCampArrivalRandom256(9137).value)?.fire()).toBe(true);
 const a=w.wildlife!.animals[0]!;w.wildlife!.animals=[a];
 a.x=5;a.z=16;a.path=[];delete a.motion;delete a.herdMigration463;
 const save={...readRwsSave(readFileSync('tests/fixtures/rws/petite-colonie.rws','utf8')),ticksGame:w.tick*10};
 const source=readThing(parseXml('<thing Class="Pawn"><def>Hare</def><id>Animal1</id><pos>(5,0,15)</pos></thing>'));
 const map={...save.maps[0]!,width:32,height:32,things:[source],node:parseXml('<map/>')};
 const ctx=new ImportContext(save,map,w,new ImportNotes(),false);ctx.thingIds.set('Animal1',a.id);
 return {w,a,ctx,source};
}
function lord(extra='',job=''){
 return parseXml(`<lordManager><lords><li><loadID>4</loadID><faction IsNull="True"/><curLordToilIdx>0</curLordToilIdx><lordJob Class="LordJob_ExitMapNear"><near>(31,0,15)</near><radius>12</radius><locomotion>Walk</locomotion>${extra}</lordJob><ownedPawns><li>Thing_Animal1</li></ownedPawns>${job}</li></lords></lordManager>`);
}

test('a neutral migration lord rebinds its exact imported wild original and reflects the same exit target',()=>{
 const f=fixture(),{w,a,ctx}=f,beforeRng=w.rng,beforeWild=w.wildlife!.rng,nextId=w.nextId;
 ctx.map.node.children.push(lord());importHerdMigrations463(ctx);
 expect(a.herdMigration463).toEqual({near:{x:31,z:16}});
 expect(w.nextId).toBe(nextId);expect(w.rng).toBe(beforeRng);expect(w.wildlife!.rng).toBe(beforeWild);
 expect(validateWorld(w)).toEqual([]);
 const saved=serializeWorld(w);expect(serializeWorld(deserializeWorld(saved))).toBe(saved);
});

test('an active Goto migration uses its real expiry and exit path before continuing after an exact reload',()=>{
 const {w,a,ctx,source}=fixture();
 ctx.map.node.children.push(lord());
 source.node.children.push(...parseXml(`<thing><jobs><curJob><def>Goto</def><targetA>(31,0,15)</targetA><exitMapOnArrival>True</exitMapOnArrival><locomotionUrgency>Walk</locomotionUrgency><startTick>${w.tick*10}</startTick><expiryInterval>999999</expiryInterval></curJob><curDriver Class="JobDriver_Goto"><curToilIndex>0</curToilIndex></curDriver></jobs><pather><moving>False</moving><nextCellCostInitial>0</nextCellCostInitial><nextCellCostLeft>0</nextCellCostLeft></pather></thing>`).children);
 importHerdMigrations463(ctx);
 expect(a.herdMigration463).toEqual({near:{x:31,z:16},expiresAtCore:w.tick*10+999999});
 expect(a.exiting?.destination).toEqual({x:31,z:16});expect(a.path.at(-1)).toEqual({x:31,z:16});
 const saved=serializeWorld(w),copy=deserializeWorld(saved);
 stepWorld(w,20);stepWorld(copy,20);expect(copy).toEqual(w);expect(validateWorld(w)).toEqual([]);
});

test.each(['radius','locomotion','actor','expiry'] as const)('an unreadable %s cannot create a migration or reset a source owner',scenario=>{
 const {w,a,ctx,source}=fixture();const node=lord();
 if(scenario==='radius')node.children[0]!.children[0]!.children.find(c=>c.name==='lordJob')!.children.find(c=>c.name==='radius')!.text='20';
 if(scenario==='locomotion')node.children[0]!.children[0]!.children.find(c=>c.name==='lordJob')!.children.find(c=>c.name==='locomotion')!.text='Jog';
 if(scenario==='actor')ctx.thingIds.clear();
 if(scenario==='expiry')source.node.children.push(parseXml('<jobs><curJob><def>Goto</def><targetA>(31,0,15)</targetA><exitMapOnArrival>True</exitMapOnArrival><locomotionUrgency>Walk</locomotionUrgency></curJob></jobs>'));
 ctx.map.node.children.push(node);const before=serializeWorld(w);importHerdMigrations463(ctx);
 expect(a.herdMigration463).toBeUndefined();expect(serializeWorld(w)).toBe(before);
 expect([...ctx.notes.tallies.get('active-jobs')!.values()].some(row=>row.status==='dropped'&&row.note)).toBe(true);
});
