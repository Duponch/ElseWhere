import {expect,test} from 'vitest';
import {applyCommand} from '../src/sim/engine.ts';
import {CARE_GROUPS_660,applyMedicalDefaults660,careGroup660,defaultCare660} from '../src/sim/medical-defaults-660.ts';
import {medicalCare} from '../src/sim/medicine-rules.ts';
import {createScenarioWorld} from '../src/sim/new-game.ts';
import {createPrisonerState} from '../src/sim/prisoner-state.ts';
import {deserializeWorld,serializeWorld,validateWorld} from '../src/sim/serialization.ts';
import type {Command,World} from '../src/sim/types.ts';
import {commitCapturedGuest259,commitJoinedPlayer259} from '../src/sim/world-affiliation-259.ts';
import {SnapshotDecoder,SnapshotEncoder} from '../src/bridge/snapshots.ts';
import {medicalCamp} from './scenarios/health.ts';
import {asOldSchema} from './scenarios/old-schema.ts';

const valid=(w:World)=>expect(validateWorld(w).join(' | ')).toBe('');
const ok=(w:World,c:Command)=>{const r=applyCommand(w,c);expect(r.ok,JSON.stringify(r)).toBe(true);valid(w);return r;};
const refused=(w:World,c:unknown)=>{const before=serializeWorld(w);expect(applyCommand(w,c as Command).ok,JSON.stringify(c)).toBe(false);expect(serializeWorld(w)).toBe(before);};

test('the seven groups keep the defaults of Core until the player moves one, and only the difference is stored',()=>{
 const w=medicalCamp(2,32,2000);
 expect(CARE_GROUPS_660.map(g=>[g.id,defaultCare660(w,g.id)])).toEqual([['colonist','best'],['prisoner','herbal'],['tame-animal','herbal'],['friendly','herbal'],['neutral','herbal'],['hostile','herbal'],['no-faction','herbal']]);
 expect(ok(w,{type:'medical-defaults-660',group:'prisoner',care:'herbal'})).toMatchObject({affected:0});expect(Object.hasOwn(w,'medicalDefaults660')).toBe(false);
 ok(w,{type:'medical-defaults-660',group:'prisoner',care:'dry'});expect(w.medicalDefaults660).toEqual({prisoner:'dry'});
 const copy=deserializeWorld(serializeWorld(w));expect(copy.medicalDefaults660).toEqual({prisoner:'dry'});expect(serializeWorld(copy)).toBe(serializeWorld(w));
 // The window reads the value from the published world.
 const shown=new SnapshotDecoder().adopt(structuredClone(new SnapshotEncoder().encode(w,0,1)));expect(shown.status==='applied'&&shown.world.medicalDefaults660).toEqual({prisoner:'dry'});
 ok(w,{type:'medical-defaults-660',group:'prisoner',care:'herbal'});expect(Object.hasOwn(w,'medicalDefaults660')).toBe(false);
 refused(w,{type:'medical-defaults-660',group:'wildlife',care:'dry'});refused(w,{type:'medical-defaults-660',group:'prisoner',care:'magic'});refused(w,{type:'medical-defaults-660',group:'prisoner',care:'dry',extra:1});
});
test('those already met keep their care; a newcomer, a captive and a recruit take the default of their new group',()=>{
 const w=medicalCamp(3,32,2000),[a,b,c]=w.pawns as [World['pawns'][number],World['pawns'][number],World['pawns'][number]];
 for(const p of w.pawns){delete p.medicalCare;delete p.careDisabled;}
 b.medicalCare='dry';
 ok(w,{type:'medical-defaults-660',group:'colonist',care:'industrial'});
 expect([medicalCare(a),medicalCare(b),medicalCare(c)]).toEqual(['best','dry','best']);
 // Pawn_PlayerSettings.ResetMedicalCare: the former choice is forgotten.
 commitJoinedPlayer259(w,b);expect(b.medicalCare).toBeUndefined();applyMedicalDefaults660(w);
 expect([medicalCare(a),medicalCare(b),medicalCare(c)]).toEqual(['best','industrial','best']);
 ok(w,{type:'medical-defaults-660',group:'prisoner',care:'none'});
 c.prisoner=createPrisonerState(w,c);commitCapturedGuest259(w,c);expect(careGroup660(w,c)).toBe('prisoner');applyMedicalDefaults660(w);expect(medicalCare(c)).toBe('none');
});
test('the starting colonists take the best care, as in Core, and an older save keeps what it wrote',()=>{
 const w=createScenarioWorld(4242,250,'crashlanded');
 expect(w.pawns.every(p=>p.medicalCare===undefined&&medicalCare(p)==='best')).toBe(true);valid(w);
});
test('the save refuses a malformed or older record of defaults',()=>{
 const w=medicalCamp(1,32,2000),bad=(medicalDefaults660:unknown)=>expect(validateWorld({...w,medicalDefaults660} as World).length,JSON.stringify(medicalDefaults660)).toBeGreaterThan(0);
 for(const value of [{},{colonist:'best'},{prisoner:'herbal'},{prisoner:'magic'},{wildlife:'dry'},[],null,'dry'])bad(value);
 const text=asOldSchema(serializeWorld({...w,medicalDefaults660:{prisoner:'dry'}} as World),659),old=JSON.parse(text) as World;expect('medicalDefaults660'in old).toBe(false);
 expect(validateWorld({...old,medicalDefaults660:{prisoner:'dry'}} as World).length).toBeGreaterThan(0);expect('medicalDefaults660'in deserializeWorld(text)).toBe(false);
 expect(applyCommand(old,{type:'medical-defaults-660',group:'prisoner',care:'dry'}).ok).toBe(false);
});
test('inverting an allowed area swaps every cell of the map, twice gives it back',()=>{
 const w=medicalCamp(1,32,2000);ok(w,{type:'allowed-area-create',label:'Village'});const area=()=>w.allowedAreas![0]!,id=area().id;
 ok(w,{type:'allowed-area-paint',areaId:id,enabled:true,from:{x:4,z:4},to:{x:9,z:6}});const before=[...area().cells];
 ok(w,{type:'allowed-area-invert',areaId:id});expect(area().cells).toHaveLength(32*32-before.length);expect(area().cells.some(n=>before.includes(n))).toBe(false);
 ok(w,{type:'allowed-area-invert',areaId:id});expect(area().cells).toEqual(before);
 refused(w,{type:'allowed-area-invert',areaId:id+999});refused(w,{type:'allowed-area-invert',areaId:id,enabled:true});
});
