import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { addGroundMaterial, applyCommand, deserializeWorld, serializeWorld, stepWorld, validateWorld } from '../src/sim/index';
import { constructionMaterials, constructionRecipe, validConstructionMaterial } from '../src/sim/construction-materials';
import { structureFlammability, structureMaxHp } from '../src/sim/thing-damage-rules';
import { structureBeauty } from '../src/sim/room-beauty';
import { structureRoomMarketValue } from '../src/sim/room-market-value';
import { buildingSupportNeed256 } from '../src/sim/bridge-rules';
import { additionalStuff553, STUFF_BUILDING_FACTS_553 } from '../src/sim/stuff-buildings-553';
import { BUILDING_MAP } from '../src/import/rimworld/map-buildings';
import { convertRwsSave } from '../src/import/rimworld/convert';
import { readRwsSave } from '../src/import/rimworld/rws-save';
import { placementMaterial } from '../src/ui/construction-controls';
import { SCHEMA_VERSION, type Structure } from '../src/sim/types';
import { deconstructionCamp, fixtureBuilding } from './scenarios/deconstruction';
import { asNumberOnly } from './scenarios/old-schema';

const thing=(kind:string,material:string):Structure=>({id:1,kind,x:0,z:0,orientation:0,footprint:'standard',material} as unknown as Structure);

describe('schema 553: precious metals and jade in the stuffable buildings', () => {
  it('adds only the Core stuff categories of each building', () => {
    expect(constructionMaterials('wall')).toEqual(expect.arrayContaining(['wood','steel','jade','granite-blocks','silver','gold','plasteel','uranium']));
    expect(constructionMaterials('mini-turret')).toEqual(['steel','silver','gold','plasteel','uranium']);
    expect(constructionMaterials('mortar')).toEqual(['steel','silver','gold','plasteel','uranium']);
    for(const kind of ['art-bench','drug-lab','egg-box'])expect(constructionMaterials(kind)).toEqual(['wood','steel','silver','gold','plasteel','uranium']);
    expect(additionalStuff553('column','jade')).toBe(false);expect(validConstructionMaterial('column','jade',552)).toBe(true);
    for(const kind of Object.keys(STUFF_BUILDING_FACTS_553))for(const metal of ['silver','gold','plasteel','uranium']){
      expect(validConstructionMaterial(kind,metal,552)).toBe(false);expect(validConstructionMaterial(kind,metal,553)).toBe(true);
    }
    expect(validConstructionMaterial('wall','jade',552)).toBe(false);expect(validConstructionMaterial('mini-turret','jade')).toBe(false);
  });

  it('keeps the existing recipes and builds the new ones from the Core costs', () => {
    expect(constructionRecipe(thing('mini-turret','steel'))).toMatchObject({ingredients:[{item:'steel',quantity:100},{item:'component',quantity:3}],coreWork:1800});
    expect(constructionRecipe(thing('mortar','steel'))).toMatchObject({ingredients:[{item:'steel',quantity:50},{item:'component',quantity:6},{item:'reinforced-barrel',quantity:1}],coreWork:2000});
    expect(constructionRecipe(thing('art-bench','steel')).ingredients).toEqual([{item:'steel',quantity:125}]);
    expect(constructionRecipe(thing('wall','gold'))).toMatchObject({ingredients:[{item:'gold',quantity:50}],coreWork:122});
    expect(constructionRecipe(thing('wall','jade'))).toMatchObject({ingredients:[{item:'jade',quantity:5}],coreWork:675});
    expect(constructionRecipe(thing('mini-turret','gold')).ingredients).toEqual([{item:'gold',quantity:300},{item:'steel',quantity:70},{item:'component',quantity:3}]);
    expect(constructionRecipe(thing('autodoor','plasteel'))).toMatchObject({ingredients:[{item:'plasteel',quantity:25},{item:'steel',quantity:40},{item:'component',quantity:2}],coreWork:2420});
    expect(constructionRecipe(thing('drug-lab','uranium')).ingredients).toEqual([{item:'uranium',quantity:50},{item:'steel',quantity:75},{item:'component',quantity:6}]);
    expect(constructionRecipe(thing('mortar','silver')).ingredients).toEqual([{item:'silver',quantity:500},{item:'component',quantity:6},{item:'reinforced-barrel',quantity:1}]);
  });

  it('derives hit points, fire, beauty, support and value as Core does', () => {
    expect([structureMaxHp(thing('wall','gold')),structureMaxHp(thing('wall','plasteel')),structureMaxHp(thing('wall','jade')),structureMaxHp(thing('mortar','plasteel')),structureMaxHp(thing('column','uranium'))]).toEqual([180,840,150,505,400]);
    expect([structureFlammability(thing('wall','gold')),structureFlammability(thing('wall','uranium')),structureFlammability(thing('column','silver'))]).toEqual([.4,0,.4]);
    expect(structureFlammability(thing('mini-turret','steel'))).toBeCloseTo(.28,9);expect(structureFlammability(thing('mortar','plasteel'))).toBe(0);
    expect([structureBeauty(thing('wall','gold')),structureBeauty(thing('wall','jade')),structureBeauty(thing('spike-trap','gold')),structureBeauty(thing('spike-trap','marble-blocks')),structureBeauty(thing('mortar','steel')),structureBeauty(thing('mini-turret','silver'))]).toEqual([20,10,2,-17,-20,-14]);
    expect([buildingSupportNeed256({kind:'wall',material:'gold'}),buildingSupportNeed256({kind:'door',material:'jade'})]).toEqual(['Medium','Heavy']);
    // 50 steel + 6 components + the 600 reinforced barrel, plus the work.
    expect(structureRoomMarketValue(thing('mortar','steel'))).toBeGreaterThan(880);
    expect(structureRoomMarketValue(thing('wall','gold'))).toBeGreaterThan(structureRoomMarketValue(thing('wall','steel')));
    expect(placementMaterial('mini-turret','gold')).toBe('gold');expect(placementMaterial('mortar','jade')).toBe('steel');
  });

  it('builds a gold wall from delivered gold and reloads it', () => {
    const w=deconstructionCamp(2);
    for(const p of w.pawns)p.skills.construction={level:8,xp:0,dailyXp:0,passion:0};
    addGroundMaterial(w,'gold',50,{x:12,z:16},'gold');
    expect(applyCommand(w,{type:'designate',kind:'wall',material:'gold',x:17,z:18}).ok).toBe(true);
    for(let n=0;n<4000&&w.structures.length===0;n++)stepWorld(w);
    const wall=w.structures.find(s=>s.kind==='wall')!;
    expect(wall).toMatchObject({material:'gold'});expect(structureMaxHp(wall)).toBe(180);
    expect(w.piles.filter(p=>p.item==='gold')).toEqual([]);
    expect(validateWorld(w)).toEqual([]);expect(deserializeWorld(serializeWorld(w))).toEqual(w);
  }, 120000);

  it('imports metal and jade buildings and the retired colored lamps', () => {
    expect(BUILDING_MAP.StandingLamp_Green).toMatchObject({to:{kind:'standing-lamp'}});
    const source=readFileSync('tests/fixtures/rws/petite-colonie.rws','utf8');
    const additions='<thing Class="Building"><def>Wall</def><id>WallGold553</id><map>0</map><pos>(4,0,6)</pos><rot>0</rot><stuff>Gold</stuff><health>180</health></thing>'
      +'<thing Class="Building"><def>Wall</def><id>WallJade553</id><map>0</map><pos>(5,0,6)</pos><rot>0</rot><stuff>Jade</stuff><health>150</health></thing>'
      +'<thing Class="Building_TurretGun"><def>Turret_MiniTurret</def><id>TurretSilver553</id><map>0</map><pos>(7,0,6)</pos><rot>0</rot><stuff>Silver</stuff><health>70</health></thing>'
      +'<thing Class="Building_TurretGun"><def>Turret_Mortar</def><id>MortarGold553</id><map>0</map><pos>(12,0,4)</pos><rot>0</rot><stuff>Gold</stuff><health>108</health></thing>'
      +'<thing Class="Building"><def>StandingLamp_Blue</def><id>LampBlue553</id><map>0</map><pos>(10,0,10)</pos><rot>0</rot><faction>Faction_1</faction><health>150</health></thing>';
    const result=convertRwsSave(readRwsSave(source.replace('</things>',additions+'</things>')),{planet:false}),w=result.world;
    const at=(id:string)=>w.structures.find(s=>s.id===result.thingIds.get(id));
    expect(at('WallGold553'),JSON.stringify(result.notes.messages)).toMatchObject({kind:'wall',material:'gold'});
    expect(at('WallJade553')).toMatchObject({kind:'wall',material:'jade'});
    expect(at('TurretSilver553')).toMatchObject({kind:'mini-turret',material:'silver'});
    expect(at('MortarGold553')).toMatchObject({kind:'mortar',material:'gold'});
    expect(at('LampBlue553')).toMatchObject({kind:'standing-lamp',lightColor:{red:80,green:80,blue:217}});
    expect(validateWorld(w)).toEqual([]);expect(serializeWorld(deserializeWorld(serializeWorld(w)))).toBe(serializeWorld(w));
  }, 60000);

  it('migrates 552 by the number only and refuses a gold wall there', () => {
    const w=deconstructionCamp(2);
    expect(deserializeWorld(asNumberOnly(serializeWorld(w),552)).schemaVersion).toBe(SCHEMA_VERSION);
    const wall=fixtureBuilding(w,'wall',16,16);Object.assign(wall,{material:'gold'});
    expect(validateWorld(w)).toEqual([]);
    const raw=JSON.parse(serializeWorld(w)) as {schemaVersion:number};raw.schemaVersion=552;
    expect(()=>deserializeWorld(JSON.stringify(raw))).toThrow();
  });
});
