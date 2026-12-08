import {readFileSync} from 'node:fs';
import {expect,test} from 'vitest';
import {applyCommand,stepWorld} from '../src/sim/engine.ts';
import {constructionMaterials,constructionRecipe,newConstructionRecipe379,validConstructionMaterial} from '../src/sim/construction-materials.ts';
import {structureMaxHp,structureFlammability} from '../src/sim/thing-damage-rules.ts';
import {structureRoomMarketValue} from '../src/sim/room-market-value.ts';
import {validatePower} from '../src/sim/power-save.ts';
import {newPowerState} from '../src/sim/power-rules.ts';
import {addGroundMaterial,refreshStock} from '../src/sim/materials.ts';
import {deserializeWorld,serializeWorld,validateWorld} from '../src/sim/serialization.ts';
import {WORKBENCH_METALS_483} from '../src/sim/workbench-stuff-483.ts';
import {placementMaterial} from '../src/ui/construction-controls.ts';
import {constructionThingLabel,CONSTRUCTION_STUFF_KINDS} from '../src/ui/construction-material-presentation.ts';
import {buildingMaterialColor} from '../src/render/building-material-color.ts';
import {convertRwsSave} from '../src/import/rimworld/convert.ts';
import {readRwsSave} from '../src/import/rimworld/rws-save.ts';
import {medicalCamp} from './scenarios/health.ts';
import {asOldSchema,numberOnlyWorld} from './scenarios/old-schema.ts';
import type {ConstructionMaterial} from '../src/sim/building-materials.ts';
import type {Structure} from '../src/sim/types.ts';

const building=(kind:Structure['kind'],material:ConstructionMaterial):Structure=>({id:1,kind,x:10,z:10,orientation:0,footprint:'standard',material});

test('483 adds exactly thirty Core pairs and retains the fixed-cost exclusions and pre-483 gates',()=>{
 const kinds=['butcher-table','tailor-bench','electric-tailor-bench','stonecutter','research-bench','hi-tech-research-bench','sarcophagus'] as const;
 let added=0;
 for(const kind of kinds)for(const material of ['wood','steel','jade','granite-blocks',...WORKBENCH_METALS_483] as const){
  if(validConstructionMaterial(kind,material,483)&&!validConstructionMaterial(kind,material,482)){
   added++;expect(constructionMaterials(kind),kind).toContain(material);expect(placementMaterial(kind,material),kind).toBe(material);
  }
 }
 expect(added).toBe(30);
 for(const kind of ['butcher-table','hi-tech-research-bench'])expect(CONSTRUCTION_STUFF_KINDS.has(kind)).toBe(true);
 for(const kind of ['fueled-stove','electric-stove','machining-table']){
  expect(constructionMaterials(kind)).toEqual(['steel']);
  for(const material of WORKBENCH_METALS_483)expect(validConstructionMaterial(kind,material,483)).toBe(false);
 }
 expect(validConstructionMaterial('butcher-table','granite-blocks',483)).toBe(false);
 expect(validConstructionMaterial('tailor-bench','jade',483)).toBe(false);
 expect(validConstructionMaterial('hi-tech-research-bench','wood',483)).toBe(false);
 expect(constructionRecipe({kind:'butcher-table',material:'wood'})).toEqual({ingredients:[{item:'wood',quantity:95}],work:140,coreWork:1400});
 expect(constructionRecipe({kind:'hi-tech-research-bench',material:'steel'})).toEqual({ingredients:[{item:'steel',quantity:250},{item:'component',quantity:10}],work:500,coreWork:5000});
 expect(constructionRecipe({kind:'electric-tailor-bench',material:'steel'}).ingredients).toEqual([{item:'steel',quantity:50},{item:'component',quantity:2}]);
 expect(newConstructionRecipe379({kind:'electric-tailor-bench',material:'steel'}).ingredients).toEqual([{item:'steel',quantity:125},{item:'component',quantity:2}]);
 expect(structureMaxHp(building('hi-tech-research-bench','steel'))).toBe(250);
});

test('483 applies mixed costs, Core material work, HP, fire, electrical custody and actual high-tech value',()=>{
 expect(constructionRecipe({kind:'butcher-table',material:'steel'})).toEqual({ingredients:[{item:'steel',quantity:75},{item:'wood',quantity:20}],work:200,coreWork:2000});
 expect(constructionRecipe({kind:'electric-tailor-bench',material:'gold'})).toEqual({ingredients:[{item:'gold',quantity:750},{item:'steel',quantity:50},{item:'component',quantity:2}],work:225,coreWork:2250});
 expect(constructionRecipe({kind:'stonecutter',material:'plasteel'})).toEqual({ingredients:[{item:'plasteel',quantity:75},{item:'steel',quantity:30}],work:440,coreWork:4400});
 expect(constructionRecipe({kind:'research-bench',material:'jade'})).toEqual({ingredients:[{item:'jade',quantity:75},{item:'steel',quantity:25}],work:1400,coreWork:14000});
 expect(constructionRecipe({kind:'hi-tech-research-bench',material:'uranium'})).toEqual({ingredients:[{item:'uranium',quantity:150},{item:'steel',quantity:100},{item:'component',quantity:10}],work:950,coreWork:9500});
 expect(constructionRecipe({kind:'sarcophagus',material:'silver'})).toEqual({ingredients:[{item:'silver',quantity:600}],work:240,coreWork:2400});
 for(const [material,hp180,hp250,fire] of [['silver',126,175,.4],['gold',108,150,.4],['plasteel',505,700,0],['uranium',450,625,0]] as const){
  for(const kind of ['butcher-table','tailor-bench','electric-tailor-bench','stonecutter'] as const){
   const s=building(kind,material);expect(structureMaxHp(s)).toBe(hp180);expect(structureFlammability(s)).toBe(fire);
  }
  for(const kind of ['research-bench','hi-tech-research-bench','sarcophagus'] as const){
   const s=building(kind,material);expect(structureMaxHp(s)).toBe(hp250);expect(structureFlammability(s)).toBe(fire);
   expect(constructionThingLabel('Ouvrage',s)).toContain(' en ');expect(buildingMaterialColor(material)).toBeTypeOf('number');
  }
  const w=medicalCamp(0);
  for(const kind of ['electric-tailor-bench','hi-tech-research-bench'] as const){
   const s={...building(kind,material),id:w.nextId++,power:newPowerState(kind)};w.structures.push(s);
   expect(validatePower(w,483)).toEqual([]);expect(validatePower(w,482)).not.toEqual([]);w.structures=[];
  }
 }
 expect(structureRoomMarketValue(building('hi-tech-research-bench','gold'))).toBe(15525);
});

test('483 preserves an old prepared recipe by number alone and builds a new steel butcher table with both physical ingredients',()=>{
 const historical=medicalCamp(0);
 expect(applyCommand(historical,{type:'designate',kind:'butcher-table',x:10,z:10,material:'wood'}).ok).toBe(true);
 const old=asOldSchema(serializeWorld(historical),482);
 expect(deserializeWorld(old)).toEqual(numberOnlyWorld(JSON.parse(old)));
 const w=medicalCamp(),p=w.pawns[0]!,x=p.x+3,z=p.z;
 p.priorities.haul=1;p.priorities.build=1;
 addGroundMaterial(w,'steel',75,{x:p.x+1,z:p.z},'steel');addGroundMaterial(w,'wood',20,{x:p.x,z:p.z+1},'wood');refreshStock(w);
 expect(applyCommand(w,{type:'designate',kind:'butcher-table',x,z,material:'steel'}).ok).toBe(true);
 const id=w.jobs.at(-1)!.id;
 for(let i=0;i<1200&&!w.piles.some(pile=>pile.owner.type==='job'&&pile.owner.jobId===id);i++)stepWorld(w);
 expect(w.jobs.find(j=>j.id===id)).toMatchObject({kind:'butcher-table',material:'steel',construction:'frame'});
 const frameErrors=validateWorld(w);expect(frameErrors,frameErrors.join(' ')).toEqual([]);
 const saved=serializeWorld(w),copy=deserializeWorld(saved);expect(serializeWorld(copy)).toBe(saved);
 expect(()=>deserializeWorld(asOldSchema(saved,482))).toThrow(/Invalid version482 save/);
 for(let i=0;i<2200&&w.jobs.some(j=>j.id===id);i++){stepWorld(w);stepWorld(copy);}
 expect(w.jobs.some(j=>j.id===id)).toBe(false);
 expect(w.structures.find(s=>s.x===x&&s.z===z)).toMatchObject({kind:'butcher-table',material:'steel'});
 expect(w.piles.filter(pile=>pile.item==='steel'||pile.item==='wood')).toEqual([]);
 expect(serializeWorld(copy)).toBe(serializeWorld(w));expect(validateWorld(w)).toEqual([]);
},60_000);

test('483 imports Core research Stuff, a sarcophagus and a partially supplied steel butcher frame',()=>{
 const source=readFileSync('tests/fixtures/rws/petite-colonie.rws','utf8');
 const additions='<thing Class="Building_ResearchBench"><def>SimpleResearchBench</def><id>ResearchGold483</id><map>0</map><pos>(4,0,6)</pos><rot>0</rot><stuff>Gold</stuff><health>140</health></thing>'
  +'<thing Class="Building_Sarcophagus"><def>Sarcophagus</def><id>SarcophagusPlasteel483</id><map>0</map><pos>(7,0,6)</pos><rot>0</rot><stuff>Plasteel</stuff><quality>Good</quality><health>690</health></thing>'
  +'<thing Class="Blueprint_Build"><def>Blueprint_SimpleResearchBench</def><id>ResearchJadePlan483</id><map>0</map><pos>(11,0,3)</pos><rot>0</rot><stuffToUse>Jade</stuffToUse></thing>'
  +'<thing Class="Frame"><def>Frame_TableButcher</def><id>ButcherSteelFrame483</id><map>0</map><pos>(4,0,3)</pos><rot>0</rot><stuff>Steel</stuff><workDone>100</workDone><resourceContainer><innerList><li><def>Steel</def><stackCount>25</stackCount></li><li><def>WoodLog</def><stackCount>20</stackCount></li></innerList></resourceContainer></thing>';
 const result=convertRwsSave(readRwsSave(source.replace('</things>',additions+'</things>')),{planet:false}),w=result.world;
 expect(w.structures.find(s=>s.id===result.thingIds.get('ResearchGold483')),JSON.stringify(result.notes.messages)).toMatchObject({kind:'research-bench',material:'gold',damage:10});
 expect(w.structures.find(s=>s.id===result.thingIds.get('SarcophagusPlasteel483'))).toMatchObject({kind:'sarcophagus',material:'plasteel',quality:'good',damage:10});
 expect(w.jobs.find(j=>j.id===result.thingIds.get('ResearchJadePlan483'))).toMatchObject({kind:'research-bench',material:'jade',construction:'blueprint'});
 const frame=w.jobs.find(j=>j.id===result.thingIds.get('ButcherSteelFrame483'))!;
 expect(frame).toMatchObject({kind:'butcher-table',material:'steel',construction:'frame'});
 expect(w.piles.filter(pile=>pile.owner.type==='job'&&pile.owner.jobId===frame.id).map(pile=>[pile.item,pile.quantity])).toEqual([['steel',25],['wood',20]]);
 expect(validateWorld(w)).toEqual([]);expect(serializeWorld(deserializeWorld(serializeWorld(w)))).toBe(serializeWorld(w));
},60_000);
