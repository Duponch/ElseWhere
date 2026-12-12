import {beforeAll,expect,test} from 'vitest';
import {existsSync,readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {deserializeCampaign,serializeCampaign,setMigrationStepValidation,validateWorld} from '../src/sim/serialization.ts';
import {SnapshotEncoder,SnapshotDecoder} from '../src/bridge/snapshots.ts';
import {ResidentPresentationAssembler} from '../src/bridge/resident-presentation-assembler.ts';
import {SCHEMA_VERSION} from '../src/sim/types.ts';

const input='tmp/diplomatic-gifts-v450/native-ui/2026-10-21T20-33-51-940Z/given.json';
const hash='a5acc56aefa61a98e68c469e9076f8155b47359b369710fc46633787c4c72250';
const sha=()=>createHash('sha256').update(readFileSync(input)).digest('hex');
let loaded:{original:Record<string,unknown>;current:ReturnType<typeof deserializeCampaign>;numberOnly:string}|undefined;
// The 274 campaign crosses every later migration, each one revalidated by the
// suite (tests/setup-migration-steps.ts): paid once here, as in lot 558.
beforeAll(()=>{
  if(!existsSync(input))return;
  const text=readFileSync(input,'utf8');expect(sha()).toBe(hash);const original=JSON.parse(text);expect(original.schemaVersion).toBe(274);
  const current=deserializeCampaign(text);
  // Oracle: the same document numbered 275. Its own strict275 validation always
  // runs (chain origin); the later steps it shares with the load above were
  // just revalidated one by one, so they are not checked a second time.
  setMigrationStepValidation(false);
  try{loaded={original,current,numberOnly:serializeCampaign(deserializeCampaign(JSON.stringify({...original,schemaVersion:275})))};}
  finally{setMigrationStepValidation(true);}
},600_000);
test.skipIf(!existsSync(input))('acquired actual V450 gift campaign advances strict274 by number alone and preserves both public readers',()=>{
  const {original,current,numberOnly}=loaded!;if(!('pawns'in current))throw Error('Expected original loaded colony');
  // 274->275 changes the number alone; later documented migrations (297 phase
  // and path budget, 308 apparel materials, 332 trader caravans, 382 research)
  // apply alike to both, so the whole result equals the number-only document's.
  expect(validateWorld(current)).toEqual([]);const migrated=JSON.parse(serializeCampaign(current));expect(migrated).toEqual(JSON.parse(numberOnly));
  // Migration 296->297 (movement V492) adds the prospective phase and path budget.
  expect(migrated.phaseCore297).toBe(0);expect(migrated.corePathBudget297).toEqual({tick:original.tick,remaining:8,pairs:32768});
  expect(Object.hasOwn(current,'shipReactorThreats275')).toBe(false);expect(current.structures.some(s=>s.kind==='ship-reactor')).toBe(false);
  const packet=new SnapshotEncoder().encode(current,0,0),full=new SnapshotDecoder().adopt(structuredClone(packet)),resident=new ResidentPresentationAssembler().adopt(structuredClone(packet));
  expect(full.status).toBe('applied');expect(resident.status).toBe('applied');if(full.status!=='applied'||resident.status!=='applied')throw Error('Actual gift continuation refused');
  expect(JSON.parse(JSON.stringify(resident.world))).toEqual(JSON.parse(JSON.stringify(full.world)));expect(sha()).toBe(hash);
},120000);
