import {createHash} from 'node:crypto';
import {expect,it} from 'vitest';
import {importedBackground426} from '../src/import/rimworld/import-background-426.ts';
import {CORE_BACKSTORIES_370,CORE_BACKSTORY_LIST_370,coreBackstoryRoleAllowed370} from '../src/sim/core-backstories-370.ts';
import {CORE_SOLID_BACKSTORY_FACT_LIST_487,isCoreSolidBackstoryId487} from '../src/sim/core-solid-backstory-facts-487.ts';
import {backgroundGains,validBackground} from '../src/sim/colonist-backgrounds.ts';
import {drawStartingSolidBio487} from '../src/sim/starting-solid-bio-487.ts';
import {createStartingCandidateRoster,previewStartingCandidate} from '../src/sim/starting-candidates.ts';
import {startingNameContext,type StartingSolidBio487} from '../src/sim/starting-name-bank.ts';
import {deserializeWorld,serializeWorld} from '../src/sim/serialization.ts';
import {HUMAN_YEAR_TICKS} from '../src/sim/human-age.ts';
import {SCHEMA_VERSION} from '../src/sim/types.ts';
import {handMadeStartingNames} from './helpers/hand-made-starting-names.ts';
import {medicalCamp} from './scenarios/health.ts';
import {asNumberOnly,asOldSchema} from './scenarios/old-schema.ts';

const tribal:StartingSolidBio487={childhood:'NathanCustomChildhood',adulthood:'NathanCustomAdulthood',gender:'either',rare:false,pirateKing:false,name:{first:'Anda',nick:'Tal',last:'Dun'}};
const spacer:StartingSolidBio487={childhood:'ForestChild83',adulthood:'AIProgrammer22',gender:'female',rare:false,pirateKing:false,name:{first:'Sina',nick:'Fauve',last:'Vail'}};

it('admits exactly the SolidBio reference catalogue, including the eight rare adult usages of Childhood defs',()=>{
 const ids=CORE_SOLID_BACKSTORY_FACT_LIST_487.map(fact=>fact.id);
 expect(ids).toHaveLength(616);
 expect(createHash('sha256').update(ids.join('\n')).digest('hex')).toBe('c8480341cb47197a1c722b3499b1e193659e2c750c3944f5aa009cf2debe7926');
 expect(CORE_SOLID_BACKSTORY_FACT_LIST_487.filter(row=>!row.solidBioRoles.includes(row.declaredSlot))).toHaveLength(8);
 expect(CORE_BACKSTORY_LIST_370).toHaveLength(166);
 expect(CORE_BACKSTORIES_370.AIProgrammer22).toMatchObject({gains:{intellectual:7,crafting:6},disables:['plant-work']});
 expect(CORE_BACKSTORIES_370.NathanCustomAdulthood.description).toMatch(/roche|mine/);
 expect(CORE_BACKSTORIES_370.NathanCustomAdulthood.slot).toBe('childhood');
 expect(coreBackstoryRoleAllowed370(tribal.adulthood,'adulthood',SCHEMA_VERSION)).toBe(true);
 expect(coreBackstoryRoleAllowed370(tribal.adulthood,'childhood',SCHEMA_VERSION)).toBe(false);
 expect(coreBackstoryRoleAllowed370(tribal.adulthood,'adulthood',486)).toBe(false);
});

it('imports actual IDs and effects, including an adulthood saved before twenty, and keeps the previous schema strict',()=>{
 const w=medicalCamp(),pawn=w.pawns[0]!,before=serializeWorld(w);
 expect(serializeWorld(deserializeWorld(asOldSchema(before,486)))).toBe(asNumberOnly(before,486));
 const juvenile=19*HUMAN_YEAR_TICKS;
 const {background,choice}=importedBackground426(tribal.childhood,tribal.adulthood,juvenile,SCHEMA_VERSION);
 expect(choice).toEqual({childhood:tribal.childhood,adulthood:tribal.adulthood,childhoodDistance:0,adulthoodDistance:0});
 expect(background.importedAdulthood426).toEqual({def:tribal.adulthood,biologicalTicks:juvenile});
 expect(backgroundGains(background)).toEqual({construction:5,mining:9});
 pawn.age={biologicalTicks:juvenile,chronologicalTicks:juvenile};
 expect(validBackground(background,SCHEMA_VERSION,pawn.age)).toBe(true);
 expect(validBackground(background,486,pawn.age)).toBe(false);
 pawn.background=background;
 const saved=serializeWorld(w);
 expect(serializeWorld(deserializeWorld(saved))).toBe(saved);
 expect(()=>deserializeWorld(asOldSchema(saved,486))).toThrow(/Invalid version486 save.*background/is);
});

it('takes twenty proposals before filtering and retries a rare result on the continued birth stream',()=>{
 const wrong={...spacer,gender:'male' as const},rare={...spacer,rare:true};
 const bank={...handMadeStartingNames(),solidBios487:[rare,wrong,spacer]};
 const proposals=[0,...Array(19).fill(1),2,...Array(19).fill(1)],values=[.2,.9,.4,.9];
 const calls:string[]=[];
 const random={value:()=>{calls.push('value');return values.shift()!;},integer:(start:number,end:number)=>{expect([start,end]).toEqual([0,3]);calls.push('proposal');return proposals.shift()!;},float:()=>{throw Error('Only one proposal qualified in each draw');}};
 expect(drawStartingSolidBio487(random,'crashlanded','female',startingNameContext(bank,[],[]))).toEqual(spacer);
 expect(calls).toEqual(['value','value',...Array(20).fill('proposal'),'value','value',...Array(20).fill('proposal')]);
});

it('rejects both ways a NameTriple can already be in use, and applies the player scenario category',()=>{
 const bank={...handMadeStartingNames(),solidBios487:[tribal,spacer]};
 const random={value:()=>0,integer:()=>0,float:(_:number,max:number)=>max};
 expect(drawStartingSolidBio487(random,'lost-tribe','male',startingNameContext(bank,[],[]))).toEqual(tribal);
 expect(drawStartingSolidBio487(random,'rich-explorer','male',startingNameContext(bank,[],[]))).toBeUndefined();
 expect(drawStartingSolidBio487(random,'lost-tribe','male',startingNameContext(bank,[],['Tal']))).toBeUndefined();
 expect(drawStartingSolidBio487(random,'lost-tribe','male',startingNameContext(bank,[],[],[['Anda','Dun']]))).toBeUndefined();
});

it('carries a solid draw through the real chooser without putting external biographies in a Pawn',()=>{
 const options={scenario:'lost-tribe' as const,startingNames:{...handMadeStartingNames(),solidBios487:[tribal]}};
 const generated=[];
 for(const seed of [197,289,391]){
  const roster=createStartingCandidateRoster(seed,options);
  const pawns=roster.map(descriptor=>previewStartingCandidate(seed,descriptor,SCHEMA_VERSION,options.scenario));
  const named=pawns.filter(pawn=>isCoreSolidBackstoryId487(pawn.background?.childhood));
  expect(named.length).toBeLessThanOrEqual(1);
  const restored=structuredClone(roster).map(descriptor=>previewStartingCandidate(seed,descriptor,SCHEMA_VERSION,options.scenario));
  expect(restored).toEqual(pawns);
  generated.push(...named);
 }
 expect(generated.length).toBeGreaterThan(0);
 for(const pawn of generated){
  expect(pawn.background?.childhood).toBe(tribal.childhood);
  expect(pawn.name).toBe('Anda « Tal » Dun');
  expect(pawn).not.toHaveProperty('nameContext');
 }
});
