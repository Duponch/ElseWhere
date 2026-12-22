import {tribalStart655} from './scenario-start-655.ts';
import {artificialPartCovering} from './artificial-parts-rules.ts';
import {recordChemicalDamage397} from './drug-complications-397.ts';
import {createMedicalRecord,partMissing} from './injury-state.ts';
import type {MedicalRecord} from './injury-types.ts';
import type {Chemical395} from './drug-clinical-395.ts';
import type {Pawn} from './types.ts';
import type {StartingBirthRandom447} from './starting-bio-traits-447.ts';
import type {ClassicScenarioSelection436} from './classic-start-436.ts';

/** Resolved Core-only ChemicalDef order, read via DirectXmlLoader's actual
 * DirectoryInfo.GetFiles frontier on the installed 1.6.4871 tree. No local
 * alphabetic sort: Alcohol, Ambrosia, GoJuice, Luciferium, Psychite, Smokeleaf,
 * WakeUp. Luciferium's only drug has Ultra tech; neither player faction can
 * randomly generate that addiction. Psychite remains eligible for a tribe
 * because its tea is Neolithic, regardless of yayo/flake's higher tech.
 * Neither starter PawnKind has forcedAddictions. */
export const STARTING_ADDICTION_CHEMICALS_447=['alcohol','ambrosia','go-juice','psychite','smokeleaf','wake-up'] as const;
export const FACTIONLESS_BIRTH_CHEMICALS_518=['alcohol','ambrosia','go-juice','luciferium','psychite','smokeleaf','wake-up'] as const;
export type StartingChemical447=typeof FACTIONLESS_BIRTH_CHEMICALS_518[number];
const toleranceChemicals:ReadonlySet<StartingChemical447>=new Set(['alcohol','ambrosia','psychite','smokeleaf']);
const f=Math.fround;
const alcohol=(record:MedicalRecord)=>record.alcohol??={bornAt:record.tick,high:0,tolerance:0,hangover:0,lastDoseTick:null,dosesToday:0};
function alreadyAddicted(record:MedicalRecord|undefined,chemical:StartingChemical447):boolean {
 return chemical==='alcohol'?!!record?.alcohol?.addiction:chemical==='ambrosia'?!!record?.ambrosia382?.addiction:!!record?.drugs395?.addictions?.[chemical];
}
function makeAddiction(record:MedicalRecord,chemical:StartingChemical447,severity:number,need:number):void {
 if(chemical==='alcohol')alcohol(record).addiction={severity,need};
 else if(chemical==='ambrosia')(record.ambrosia382??={}).addiction={bornAtCore:record.tick*10,ageCore:0,severity,need};
 else {const state=record.drugs395??={};(state.addictions??={})[chemical]={severity,need};}
}
function makeTolerance(record:MedicalRecord,chemical:StartingChemical447,severity:number):void {
 if(chemical==='alcohol')alcohol(record).tolerance=severity;
 else if(chemical==='ambrosia')(record.ambrosia382??={}).tolerance={bornAtCore:record.tick*10,ageCore:0,severity};
 else {const state=record.drugs395??={};(state.tolerance??={})[chemical as Chemical395]=severity;}
}
function generatedComplication(record:MedicalRecord,chemical:StartingChemical447,random:StartingBirthRandom447):void {
 if(chemical!=='alcohol'&&chemical!=='psychite')return;
 // HediffGiver_Event uses Value even for an impossible anatomical application.
 if(random.value()>=f(.15))return;
 if(chemical==='alcohol'){
  if(record.alcohol?.cirrhosis||partMissing(record,'liver')||artificialPartCovering(record,'liver'))return;
  // Single eligible liver: weighted list selection consumes no draw.
  random.value(); // Hediff.PostMake, chanceToCauseNoPain=0.
  alcohol(record).cirrhosis=true;return;
 }
 const damage=record.drugs395?.chemicalDamage397??0;
 const kidneys=(['left-kidney','right-kidney'] as const).filter((part,index)=>!(damage&(index===0?2:4))&&!partMissing(record,part)&&!artificialPartCovering(record,part));
 if(!kidneys.length)return;
 // Both kidneys have equal absolute coverage in the human anatomy. The
 // ToList in HediffGiverUtility selects by weight; a singleton skips Rand.
 const part=kidneys.length===1?kidneys[0]!:kidneys[random.value()<=.5?0:1]!;
 random.value(); // The newly made ChemicalDamageSevere's no-pain check.
 if(!recordChemicalDamage397(record,'ChemicalDamageSevere',part))throw Error('Initial psychite complication lost its anatomical owner');
}

/** Complete RANDOM-addiction branch for the four actual Core-only starter
 * requests, at the GenerateInitialHediffs stage. Caller retains the preceding
 * old-age/tech-health adaptations; no fake draws stand in for those producers.
 * Every generated condition is represented by an existing clinical owner.
 * No drug is ingested, so no dose, item, high or consumption receipt is made.
 * The only Core doToGeneratedPawnIfAddicted outcome is LuciferiumHigh, which
 * cannot be selected by these factions' random pool.
 */
export function generateStartingAddictions447(pawn:Pawn,scenario:ClassicScenarioSelection436,random:StartingBirthRandom447,factionTechLevel?:number|null,onAddiction?:(chemical:StartingChemical447)=>void,pawnKind?:'Drifter'|'Slave'|'WildMan'|'AncientSoldier'|'StrangerInBlack'|'SpaceRefugee',recordTick=0):void {
 // Schema 588: Core's Slave (0.05, the captor's technology) and WildMan
 // (0.03, the technology of the former faction it is generated for; without
 // any faction every chemical is possible, luciferium included) kinds.
 // Schema 591: AncientSoldier (0.08, the Ancients' Spacer technology).
 // Schema 598: StrangerInBlack (0.05, the player's technology).
 // Schema 621: SpaceRefugee (0.08, no faction at generation: every chemical).
 if(factionTechLevel===null&&pawnKind!=='Drifter'&&pawnKind!=='WildMan'&&pawnKind!=='SpaceRefugee'||typeof factionTechLevel==='number'&&(!Number.isInteger(factionTechLevel)||factionTechLevel<2||factionTechLevel>5))throw Error('Initial addiction faction technology is outside the represented Core factions');
 if(pawn.traits?.includes('teetotaler'))return;
 const tribe=tribalStart655(scenario),chance=f(pawnKind==='Drifter'?.12:pawnKind==='Slave'||pawnKind==='StrangerInBlack'?.05:pawnKind==='WildMan'?.03:pawnKind==='AncientSoldier'?.08:pawnKind==='SpaceRefugee'?.08:tribe ? .05 : .06);
 const factionless=factionTechLevel===null,industrial=factionless||(factionTechLevel??(tribe?2:4))>=4;
 const chemicals=factionless?FACTIONLESS_BIRTH_CHEMICALS_518:STARTING_ADDICTION_CHEMICALS_447;
 for(let index=0;index<3;index++){
  if(random.value()>=chance)break;
  const pool=chemicals.filter(chemical=>(industrial||chemical!=='go-juice'&&chemical!=='wake-up')&&!alreadyAddicted(pawn.health,chemical));
  if(!pool.length)break;
  const chemical=pool[random.integer(0,pool.length)]!;
  const record=pawn.health??=createMedicalRecord(recordTick);
  random.value(); // Real Hediff.PostMake reads chanceToCauseNoPain (zero).
  const severity=random.float(.6,1);
  // AddHediff adds the new chemical need. Its constructor initializes once;
  // Pawn_NeedsTracker.AddNeed initializes it again, and owns the latter value.
  random.float(.8,1);const need=random.float(.8,1);
  makeAddiction(record,chemical,severity,need);
  onAddiction?.(chemical);
  if(toleranceChemicals.has(chemical)&&random.value()<f(.8)){
   random.value(); // The tolerance's Hediff.PostMake no-pain check.
   makeTolerance(record,chemical,random.float(.1,.9));
  }
  generatedComplication(record,chemical,random);
  if(chemical==='luciferium'){
   // The generated-addict outcome gives the high directly. PostMake sets
   // the healing clock. There is no physical dose or consumption receipt.
   random.value();
   (record.drugs395!.highs??={}).luciferium=1;
   record.drugs395!.luciferiumHealLeft397=random.integer(15,30)*60000;
  }
 }
}
