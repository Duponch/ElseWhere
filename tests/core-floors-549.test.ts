import { describe, expect, it } from 'vitest';
import { applyCommand, createWorld, stepWorld } from '../src/sim/engine';
import { addGroundMaterial, refreshStock } from '../src/sim/materials';
import { deserializeWorld, serializeWorld, validateWorld } from '../src/sim/serialization';
import { FLOOR_DEFINITIONS, FLOOR_KINDS, floorAvailable, flooringRecipe } from '../src/sim/flooring';
import { CORE_FLOORS_549 } from '../src/sim/core-floors-549';
import { floorBeauty } from '../src/sim/room-beauty';
import { floorRoomMarketValue } from '../src/sim/room-market-value';
import { architectToolAvailable } from '../src/ui/architect-availability';
import { TERRAIN_MAP } from '../src/import/rimworld/map-terrain';
import { exact } from '../src/import/rimworld/mapping';
import { SMITHING_RESEARCH_COST, STONECUTTING_RESEARCH_COST } from '../src/sim/research';
import { asNumberOnly } from './scenarios/old-schema';
import { initializeDeclaredFixtureTick297 } from './scenarios/initial-core-clock-v492';
import { SCHEMA_VERSION, type Pawn, type World } from '../src/sim/types';

function open():World {
  const w=createWorld(549,40,40);initializeDeclaredFixtureTick297(w,2000);
  if(w.deterioration)w.deterioration.lastTick=w.tick;
  w.tiles=w.tiles.map(()=>({terrain:'grass'}));w.resources=[];w.piles=[];w.jobs=[];w.structures=[];w.stockpiles=[];
  w.pawns=w.pawns.slice(0,1);
  const p=w.pawns[0]!;p.x=8;p.z=8;p.path=[];p.state='idle';p.hunger=100;p.rest=100;p.recreation.level=100;
  refreshStock(w);return w;
}
function builder(w:World):Pawn {
  const p=w.pawns[0]!;p.schedule.fill('work');
  for(const key of Object.keys(p.priorities) as (keyof Pawn['priorities'])[])p.priorities[key]=0;
  p.priorities.build=1;p.priorities.haul=1;p.skills.construction={level:8,xp:0,dailyXp:0,passion:0};return p;
}
function unlock(w:World):void {
  w.research={project:null,points:0,stonecutting:{points:STONECUTTING_RESEARCH_COST,completedAt:0},smithing:{points:SMITHING_RESEARCH_COST,completedAt:0}};
}
function until(w:World,done:()=>boolean,limit=6000):void {
  for(let i=0;i<limit&&!done();i++)stepWorld(w);
  expect(done(),JSON.stringify({tick:w.tick,jobs:w.jobs.map(j=>({kind:j.kind,status:j.status}))})).toBe(true);
  expect(validateWorld(w)).toEqual([]);
}
const quantity=(w:World,item:string)=>w.piles.filter(p=>p.item===item).reduce((n,p)=>n+p.quantity,0);
const floorAt=(w:World,x:number,z:number)=>w.tiles[z*w.width+x]!.floor;

describe('schema 549: Core concrete, paved, silver and gold floors', () => {
  it('takes every number from Terrain_Floors.xml', () => {
    expect(FLOOR_KINDS).toEqual(expect.arrayContaining([...CORE_FLOORS_549]));
    expect(FLOOR_DEFINITIONS.concrete).toMatchObject({item:'steel',quantity:1,coreWork:100,cleanliness:0,cleaningTime:.8,flammability:0,pathCost:0,skill:0,research:'stonecutting'});
    expect(FLOOR_DEFINITIONS['paved-tile']).toMatchObject({item:'steel',quantity:2,coreWork:300,cleanliness:0,cleaningTime:.8,skill:0,research:'stonecutting'});
    expect(FLOOR_DEFINITIONS['silver-tile']).toMatchObject({item:'silver',quantity:70,coreWork:800,cleanliness:.2,cleaningTime:.6,skill:3,research:'smithing'});
    expect(FLOOR_DEFINITIONS['gold-tile']).toMatchObject({item:'gold',quantity:70,coreWork:800,cleanliness:.2,cleaningTime:.6,skill:3,research:'smithing'});
    expect(CORE_FLOORS_549.map(floor=>floorBeauty({terrain:'grass',floor}))).toEqual([-1,0,4,11]);
    expect(floorRoomMarketValue({terrain:'grass',floor:'gold-tile'})).toBeCloseTo(700+800*.0036,12);
    for(const floor of CORE_FLOORS_549){
      expect(floorAvailable(floor,549)).toBe(true);expect(floorAvailable(floor,548)).toBe(false);
      const w=open();unlock(w);
      expect(architectToolAvailable(w,floor)).toBe(true);expect(architectToolAvailable({...w,schemaVersion:548} as unknown as World,floor)).toBe(false);
    }
  });

  it('imports the four Core terrains as themselves', () => {
    for(const [core,floor] of [['Concrete','concrete'],['PavedTile','paved-tile'],['SilverTile','silver-tile'],['GoldTile','gold-tile']] as const)
      expect(TERRAIN_MAP[core]).toEqual(exact({kind:'floor',floor}));
  });

  for(const [floor,item,stock] of [['concrete','steel',1],['silver-tile','silver',70],['gold-tile','gold',70]] as const){
    it(`builds then removes ${floor} with its real material`, () => {
      const w=open();builder(w);
      unlock(w);
      addGroundMaterial(w,item,stock,{x:10,z:10},item);refreshStock(w);
      expect(applyCommand(w,{type:'designate',kind:'lay-floor',x:12,z:12,floor})).toMatchObject({ok:true});
      until(w,()=>floorAt(w,12,12)===floor);
      expect(quantity(w,item)).toBe(0);
      const reloaded=deserializeWorld(serializeWorld(w));expect(reloaded).toEqual(w);
      expect(applyCommand(w,{type:'designate',kind:'remove-floor',x:12,z:12})).toMatchObject({ok:true});
      until(w,()=>floorAt(w,12,12)===undefined);
      const returned=quantity(w,item),lost=item==='steel'?w.deconstructed!.lostSteel??0:item==='silver'?w.deconstructed!.lostSilver??0:w.deconstructed!.lostGold298??0;
      expect(returned+lost).toBe(stock);
      if(stock===70)expect(returned).toBe(35);else expect([0,1]).toContain(returned);
    }, 60000);
  }

  it('migrates 548 by the number only and refuses the new floors there', () => {
    const w=open();
    const current=serializeWorld(w);
    expect(deserializeWorld(asNumberOnly(current,548)).schemaVersion).toBe(SCHEMA_VERSION);
    w.tiles[12*w.width+12]!.floor='concrete';
    const raw=JSON.parse(serializeWorld(w)) as {schemaVersion:number};raw.schemaVersion=548;
    expect(()=>deserializeWorld(JSON.stringify(raw))).toThrow();
  });

  it('refuses the order on an older world', () => {
    const w=open();(w as {schemaVersion:number}).schemaVersion=548;
    expect(applyCommand(w,{type:'designate',kind:'lay-floor',x:12,z:12,floor:'concrete'}).ok).toBe(false);
  });
});
