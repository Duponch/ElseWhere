import {expect,test} from 'vitest';
import {applyCommand,deserializeWorld,serializeWorld,stepWorld,validateWorld,addGroundMaterial} from '../src/sim/index';
import {COMPLEX_FURNITURE_RESEARCH_COST} from '../src/sim/research.ts';
import {furnitureBecomesArt558,grantFurnitureArt558,isFurnitureArtKind558} from '../src/sim/furniture-art-558.ts';
import {asNumberOnly,asOldSchema} from './scenarios/old-schema.ts';
import {deconstructionCamp} from './scenarios/deconstruction';
import {SCHEMA_VERSION,type Structure,type World} from '../src/sim/types';

/* Core 1.6: CompProperties_Art on Bed, DoubleBed, RoyalBed, DiningChair and
 * Dresser (minQualityForArtistic Excellent). Frame.CompleteConstruction sets
 * the quality (CompQuality.SetQuality -> CompArt.InitializeArt: a tale and a
 * title once CanShowArt) and JustCreatedBy signs it with the builder. */

function reload(w:World){const raw=serializeWorld(w),copy=deserializeWorld(raw);expect(serializeWorld(copy)).toBe(raw);return copy;}

test('a bed built Excellent or better becomes a signed artwork with its title, lower qualities stay plain',()=>{
  const w=deconstructionCamp(1),builder=w.pawns[0]!;
  w.research={project:null,points:0,complexFurniture:{points:COMPLEX_FURNITURE_RESEARCH_COST,completedAt:0}};
  builder.skills.construction={...builder.skills.construction,level:20};builder.priorities.haul=1;
  let art:Structure|undefined,plain:Structure|undefined,row=0;
  const before=new Set(w.structures.map(s=>s.id));
  while((!art||!plain)&&row<10){
    const x=3+row*3,z=22;addGroundMaterial(w,'wood',45,{x,z:26},'wood');
    expect(applyCommand(w,{type:'designate',kind:'bed',material:'wood',x,z}).ok).toBe(true);
    for(let n=0;n<4000&&!w.structures.some(s=>s.kind==='bed'&&s.x===x&&s.z===z);n++)stepWorld(w);
    const bed=w.structures.find(s=>s.kind==='bed'&&s.x===x&&s.z===z)!;expect(bed,`bed ${row}`).toBeDefined();expect(before.has(bed.id)).toBe(false);
    if(furnitureBecomesArt558(w.schemaVersion,bed.kind,bed.quality))art??=bed;else plain??=bed;
    expect(validateWorld(w)).toEqual([]);row++;
  }
  expect(art,'one Excellent+ bed').toBeDefined();
  expect(art!.art).toMatchObject({authorId:builder.id,inscription391:{author:builder.name}});
  expect(art!.art!.createdAt).toBeLessThanOrEqual(w.tick);expect(art!.art!.inscription391?.title?.length).toBeGreaterThan(0);
  if(plain)expect(plain.art).toBeUndefined();
  const copy=reload(w);expect(copy.structures.find(s=>s.id===art!.id)?.art).toEqual(art!.art);
  // A 557 save never held a native furniture signature.
  expect(()=>deserializeWorld(asOldSchema(serializeWorld(w),557))).toThrow();
  delete art!.art;expect(serializeWorld(deserializeWorld(asOldSchema(serializeWorld(w),557)))).toBe(asNumberOnly(serializeWorld(w),557));
},240_000);

test('the five Core kinds from Excellent, the world random state untouched, signatures refused elsewhere',()=>{
  for(const kind of ['bed','double-bed','royal-bed','dining-chair','dresser'])expect(isFurnitureArtKind558(kind)).toBe(true);
  for(const kind of ['table','stool','sarcophagus','armchair','bedroll'])expect(isFurnitureArtKind558(kind)).toBe(false);
  expect(furnitureBecomesArt558(SCHEMA_VERSION,'dresser','excellent')).toBe(true);
  expect(furnitureBecomesArt558(SCHEMA_VERSION,'dresser','legendary')).toBe(true);
  expect(furnitureBecomesArt558(SCHEMA_VERSION,'dresser','good')).toBe(false);
  expect(furnitureBecomesArt558(557,'dresser','masterwork')).toBe(false);
  const w=deconstructionCamp(1),p=w.pawns[0]!,rng=w.rng;
  const chair:Structure={id:w.nextId++,kind:'dining-chair',x:16,z:8,orientation:0,footprint:'standard',material:'wood',quality:'masterwork'};
  const table:Structure={id:w.nextId++,kind:'table',x:18,z:8,orientation:0,footprint:'standard',material:'wood',quality:'masterwork'} as Structure;
  grantFurnitureArt558(w,p,chair);grantFurnitureArt558(w,p,table);
  expect(chair.art?.authorId).toBe(p.id);expect(table.art).toBeUndefined();expect(w.rng).toBe(rng);
  // A signature on a non-artistic quality is refused by validation.
  w.structures.push({...chair,art:{...chair.art!},quality:'good'});
  expect(validateWorld(w).join(' ')).toMatch(/furniture art/);
});
