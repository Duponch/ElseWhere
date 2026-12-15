import {expect,it} from 'vitest';
import {malariaGeographicCamp454} from './scenarios/malaria-geography-v454.ts';
import {actualMechanicalBirthFaction259} from '../src/sim/mechanoid-world-faction-259.ts';
import {appearanceOf} from '../src/sim/pawn-appearance.ts';
import {asOldSchema,asNumberOnly,withHistoricalVersion} from './scenarios/old-schema.ts';
import {effectiveCore297} from '../src/sim/core-phase-297.ts';
import {eligibleCrashedShip462,captureCrashedShip462,drawCrashedShipDefenders462,advanceCrashedShipParts462} from '../src/sim/crashed-ship-runtime-462.ts';
import {defoliatorRadius462,type ActualCrashedShip462,type CrashedShipKind462} from '../src/sim/crashed-ship-state-462.ts';
import {advanceDefoliator462,advancePsychicShip462,crashedShipDroneLevel462,harmDefoliatorPlant462} from '../src/sim/crashed-ship-effects-462.ts';
import {wakeCrashedShipMechs462,withinCrashedShipDuty462,sleepingCrashedShipMech462} from '../src/sim/crashed-ship-mechs-462.ts';
import {validCrashedShipBuilding462,validateCrashedShipState462} from '../src/sim/crashed-ship-save-462.ts';
import {planNaturalHiveLoss256,validNaturalHiveLoss256} from '../src/sim/cave-hive-loss-256.ts';
import {planCrashedShipKill462} from '../src/sim/crashed-ship-leavings-462.ts';
import {damageStructure} from '../src/sim/thing-damage.ts';
import {plantLeafless,createPlantLife} from '../src/sim/plant-life.ts';
import {healthRandom} from '../src/sim/health.ts';
import {serializeWorld,deserializeWorld,validateWorld} from '../src/sim/serialization.ts';
import {stepWorld} from '../src/sim/engine.ts';
import {psychicDroneThought350} from '../src/sim/mood-pool-350.ts';
import {pictoSvg} from '../src/ui/picto-artwork.ts';
import {readFileSync} from 'node:fs';
import type {World,Resource} from '../src/sim/types.ts';
import type {Mechanoid} from '../src/sim/mechanoid-state.ts';
import {admitRwsCrashedShip462,importRwsCrashedShipIncoming462} from '../src/import/rimworld/import-crashed-ships-462.ts';
import {ImportContext} from '../src/import/rimworld/convert.ts';
import {ImportNotes} from '../src/import/rimworld/notes.ts';
import {readRwsSave,readThing} from '../src/import/rimworld/rws-save.ts';
import {parseXml} from '../src/import/rimworld/xml.ts';

/** Acquired Planet3, true settled200? map and original faction/leader owners.
 * The V454 camp explicitly declares its flat-soil control landscape. No map
 * marker, fictional faction registry or post-tick repair is supplied here. */
function arena(){return malariaGeographicCamp454('temperate-forest',1).w;}
function mechanicalFaction(w:World){const faction=actualMechanicalBirthFaction259(w.worldFactions);if(!faction)throw Error('Acquired geographic camp requires its Core mech faction');return faction;}

function installed(w:World,kind:CrashedShipKind462='defoliator-ship-part'){
 w.shipCrashHistory462??={};
 const core=effectiveCore297(w),part:ActualCrashedShip462={id:w.nextId++,kind,x:16,z:9,orientation:0,footprint:'standard',factionId:mechanicalFaction(w).factionId,crashedShip462:kind==='defoliator-ship-part'?{revision:1,kind:'defoliator',landedAtCore:core,ageAtCore:core,ageCore:0,nextHarmCore:core+1}:{revision:1,kind:'psychic',landedAtCore:core,gender:'male',level:2,nextIncreaseCore:core+150000,nextPulseCore:core+60000}};
 w.structures.push(part);return part;
}
const check=(w:World)=>expect(validateWorld(w)).toEqual([]);
function checkpoint(w:World){check(w);const text=serializeWorld(w),copy=deserializeWorld(text);expect(serializeWorld(copy)).toBe(text);return copy;}

it('retains the Core plant radius curve and its Single interpolation',()=>{
 expect(defoliatorRadius462(0)).toBe(5);expect(defoliatorRadius462(90000)).toBe(18);expect(defoliatorRadius462(360000)).toBe(40);expect(defoliatorRadius462(1200000)).toBe(100);expect(defoliatorRadius462(1800000)).toBe(100);
 expect(defoliatorRadius462(45000)).toBe(11.5);
});

it('checks incident eligibility without drawing, spending IDs or scanning a defender group',()=>{
 const w=arena(),before=JSON.stringify(w);expect(eligibleCrashedShip462(w,'defoliator-ship-part',399)).toBe(false);expect(eligibleCrashedShip462(w,'defoliator-ship-part',400)).toBe(true);expect(JSON.stringify(w)).toBe(before);
 const part=installed(w);expect(eligibleCrashedShip462(w,'defoliator-ship-part',400)).toBe(false);expect(eligibleCrashedShip462(w,'psychic-droner-ship-part',400)).toBe(true);
 w.structures=[];w.shipCrashHistory462={'defoliator-ship-part':effectiveCore297(w)};expect(eligibleCrashedShip462(w,part.kind,400)).toBe(false);expect(eligibleCrashedShip462(w,'psychic-droner-ship-part',400)).toBe(false);
});

it('keeps an unrepresented Core centipede choice explicit before schema 612 instead of changing its type',()=>{
 const values=[.94,.2];const result=drawCrashedShipDefenders462(10000,()=>values.shift()??.2,611);
 expect(result?.unrepresented).toBe('Mech_CentipedeBlaster');
});

it.each(['defoliator-ship-part','psychic-droner-ship-part'] as const)('owns the real %s component, its strict old gate and original pictogram',kind=>{
 const w=arena(),part=installed(w,kind),core=effectiveCore297(w);
 expect(validCrashedShipBuilding462(part,w.schemaVersion,w,true,core)).toBe(true);
 expect(validCrashedShipBuilding462(part,461,w,true,core)).toBe(false);
 const text=serializeWorld(w);expect(()=>deserializeWorld(withHistoricalVersion(JSON.parse(text),461))).toThrow();
 expect(readFileSync('public/assets/ui/elsewhere/pictograms-20261107/'+kind+'.svg','utf8')).toBe(pictoSvg(kind)+'\n');
 const copy=checkpoint(w);stepWorld(w,3);stepWorld(copy,3);expect(copy).toEqual(w);
});

it('makes a real leafy plant leafless, kills crops and gives an already leafless original the separate five-percent roll',()=>{
 const w=arena(),core=effectiveCore297(w),tree:Resource={id:w.nextId++,kind:'tree',species:'oak',amount:46,x:9,z:8,growth:.6,growthTick:w.tick};tree.plantLife=createPlantLife(w,tree);w.resources.push(tree);
 expect(harmDefoliatorPlant462(w,tree,core,()=>.9)).toBe(false);expect(plantLeafless(w,tree)).toBe(true);expect(tree.plantLife.poisonLeaflessCore462).toBe(core);
 expect(harmDefoliatorPlant462(w,tree,core,()=>.051)).toBe(false);expect(w.resources).toContain(tree);
 expect(harmDefoliatorPlant462(w,tree,core,()=>.049)).toBe(true);expect(w.resources).not.toContain(tree);
 const rice:Resource={id:w.nextId++,kind:'rice',amount:6,x:10,z:8,growth:.6,growthTick:w.tick};rice.plantLife=createPlantLife(w,rice);w.resources.push(rice);
 expect(harmDefoliatorPlant462(w,rice,core,()=>.9)).toBe(true);expect(w.resources).not.toContain(rice);
});

it('leaves clocks, actors, plants and RNG alone before the defoliator deadline',()=>{
 const w=arena(),part=installed(w),before=JSON.stringify(w);
 expect(advanceDefoliator462(w,part,effectiveCore297(w))).toBe(false);expect(JSON.stringify(w)).toBe(before);
});

it('raises a psychic source at the real deadline and uses the strongest matching-sex condition until destruction',()=>{
 const w=arena(),part=installed(w,'psychic-droner-ship-part'),p=w.pawns[0]!;p.appearance={...appearanceOf(p,w.seed),sex:'male'};p.traits=[];
 const state=part.crashedShip462;if(state.kind!=='psychic')throw Error('Prepared psychic part required');
 expect(crashedShipDroneLevel462(w,'male')).toBe('low');expect(crashedShipDroneLevel462(w,'female')).toBeUndefined();expect(psychicDroneThought350(w,p)?.offset).toBe(-12);
 state.nextIncreaseCore=effectiveCore297(w);expect(advancePsychicShip462(w,part,effectiveCore297(w))).toBe(true);expect(state.level).toBe(3);expect(psychicDroneThought350(w,p)?.offset).toBe(-22);
 expect(damageStructure(w,part,1200,'bullet',w.rng)).toBe(true);expect(crashedShipDroneLevel462(w,'male')).toBeUndefined();expect(psychicDroneThought350(w,p)).toBeUndefined();
});

it('wakes actual defenders as one group, bounds their defense and makes them assault only after destruction',()=>{
 const w=arena(),part=installed(w),core=effectiveCore297(w),m:Mechanoid={id:w.nextId++,mechKind:'scyther',x:13,z:9,state:'idle',path:[],heading:0,moveCooldown:0,planCooldown:0,worldFaction259:{...mechanicalFaction(w)},crashedShip462:{revision:1,group:part.id,partId:part.id,bornAtCore:core,awakeAtCore:null,point:{x:part.x,z:part.z},goal:null,phase:'defend'}};
 w.mechanoids=[m];expect(sleepingCrashedShipMech462(m)).toBe(true);wakeCrashedShipMechs462(w,part.id,core);expect(sleepingCrashedShipMech462(m)).toBe(false);expect(m.crashedShip462!.phase).toBe('defend');expect(withinCrashedShipDuty462(m,{x:part.x+29,z:part.z})).toBe(false);
 expect(damageStructure(w,part,1200,'bullet',w.rng)).toBe(true);expect(w.destroyed).toMatchObject({count:1,lost:{},natural:{'defoliator-ship-part':1}});expect(validNaturalHiveLoss256(w.destroyed,461)).toBe(false);expect(validNaturalHiveLoss256(w.destroyed,w.schemaVersion)).toBe(true);expect(planNaturalHiveLoss256(w.destroyed,'insect-hive',w.schemaVersion)?.natural).toEqual({'defoliator-ship-part':1,'insect-hive':1});expect(m.crashedShip462!.phase).toBe('assault');expect(withinCrashedShipDuty462(m,{x:1000,z:1000})).toBe(true);checkpoint(w);
});

it('plans all eight exact killed-leaving Things before accepting a terminal hit',()=>{
 const w=arena(),part=installed(w),view={...w,structures:[]},before=JSON.stringify(w),plan=planCrashedShipKill462(view,part,part,w.rng)!;
 expect(plan).toBeDefined();expect(plan.drops.filter(d=>d.item==='slag-steel-chunk').reduce((n,d)=>n+d.quantity,0)).toBe(4);
 expect(plan.drops.filter(d=>d.item==='steel').reduce((n,d)=>n+d.quantity,0)).toBe(60);expect(plan.drops.filter(d=>d.item==='plasteel').reduce((n,d)=>n+d.quantity,0)).toBe(10);expect(JSON.stringify(w)).toBe(before);
});

it('stages an actual incident, transfers each original once and never recreates a destroyed impacted part',()=>{
 const w=arena(),random={rng:25337};const plan=captureCrashedShip462(w,'defoliator-ship-part',400,()=>healthRandom(random));expect(plan?.unrepresented).toBeUndefined();expect(plan).toBeDefined();expect(plan!.fire()).toBe(true);
 const arrival=w.crashedShipIncoming462![0]!,partId=arrival.partId,ids=arrival.defenders.map(m=>m.id);expect(w.structures.some(s=>s.id===partId)).toBe(false);expect(w.mechanoids?.length??0).toBe(0);expect(validateCrashedShipState462(w)).toEqual([]);checkpoint(w);
 for(let i=0;i<12;i++)stepWorld(w);
 const landed=w.structures.find(s=>s.id===partId)!;expect(landed).toBeDefined();expect(w.mechanoids?.length??0).toBe(0);
 expect(damageStructure(w,landed,1200,'bullet',w.rng)).toBe(true);checkpoint(w);
 for(let i=0;i<18;i++)stepWorld(w);expect(w.structures.filter(s=>s.id===partId)).toHaveLength(0);expect(ids.every(id=>w.mechanoids?.some(m=>m.id===id&&m.crashedShip462?.phase==='assault'))).toBe(true);expect(w.crashedShipIncoming462).toBeUndefined();checkpoint(w);
});

it('migrates a prior empty arena by number only',()=>{
 const w=arena(),text=serializeWorld(w),old=asOldSchema(text,461);expect(serializeWorld(deserializeWorld(old))).toBe(asNumberOnly(text,461));
},120000);

it('imports separate psychic clocks and transfers the original falling hull once',()=>{
 const w=arena(),core=effectiveCore297(w),save=readRwsSave(readFileSync('tests/fixtures/rws/petite-colonie.rws','utf8'));
 const notes=new ImportNotes(),ctx=new ImportContext(save,{...save.maps[0]!,width:w.width,height:w.height},w,notes,false,new Map([['Faction_9',mechanicalFaction(w).factionId]]));
 const part=installed(w,'psychic-droner-ship-part');
 const existing=readThing(parseXml('<thing><def>PsychicDronerShipPart</def><faction>Faction_9</faction><gender>Female</gender><droneLevel>BadHigh</droneLevel><ticksToIncreaseDroneLevel>800</ticksToIncreaseDroneLevel><ticksToInsanityPulse>200</ticksToInsanityPulse></thing>'));
 expect(admitRwsCrashedShip462(ctx,existing,part)).toBe(true);
 expect(part.crashedShip462).toMatchObject({gender:'female',level:4,nextIncreaseCore:core+800,nextPulseCore:core+200});
 const skyfaller=readThing(parseXml('<thing Class="Skyfaller"><def>CrashedShipPartIncoming</def><id>Skyfaller7</id><pos>(17,0,10)</pos><ageTicks>66</ageTicks><ticksToImpact>14</ticksToImpact><hasHitRoof>True</hasHitRoof><innerContainer><innerList><li Class="Building"><def>DefoliatorShipPart</def><id>DefoliatorShipPart57</id><health>1100</health><faction>Faction_9</faction></li></innerList></innerContainer></thing>'));
 expect(importRwsCrashedShipIncoming462(ctx,skyfaller)).toBe(true);
 expect(w.crashedShipIncoming462,JSON.stringify([...notes.tallies])).toBeDefined();
 const original=w.crashedShipIncoming462![0]!;
 expect(original).toMatchObject({sourcePodOwnersElsewhere:true,partRoofHit:true,bornAtCore:core-66,impactCore:core+14,defenders:[],pods:[],part:{damage:100}});
 expect(ctx.thingIds.get('DefoliatorShipPart57')).toBe(original.partId);
 const replay=checkpoint(w);stepWorld(w,3);stepWorld(replay,3);expect(replay).toEqual(w);
 expect(w.crashedShipIncoming462).toBeUndefined();
 expect(w.structures.filter(s=>s.id===original.partId)).toHaveLength(1);
});
