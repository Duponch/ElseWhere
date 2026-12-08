import { describe, expect, it } from 'vitest';
import { addGroundMaterial, applyCommand, createWorld, deserializeWorld, serializeWorld, stepWorld, validateWorld } from '../src/sim/index';
import { constructionRecipe, validConstructionMaterial } from '../src/sim/construction-materials';
import { structureRoomMarketValue } from '../src/sim/room-market-value';
import { structureMaxHp } from '../src/sim/thing-damage-rules';
import { structureBeauty } from '../src/sim/room-beauty';
import { refreshStock } from '../src/sim/materials';
import { newCookingBill, validBillSettings } from '../src/sim/cooking-bills';
import { PRODUCTION_RECIPES } from '../src/sim/production-recipes';
import { smithingMaterials267, smithingProduct267, smithingUnits267, smithingWorkTicks267 } from '../src/sim/smithing-content-267';
import { ART_MATERIALS, artUnits554, artWorkTotal, isArtMaterial } from '../src/sim/art-rules';
import { sculptureMaxHitPoints, sculptureWorkToMakeCore } from '../src/sim/furniture-stats';
import { stuffCount554 } from '../src/sim/stuff-volume-554';
import { ancientMonumentRecipe256 } from '../src/sim/ancient-monument-props-256';
import { cancelArtWork } from '../src/sim/art-work';
import { createDeteriorationState } from '../src/sim/deterioration-content';
import { initializeDeclaredFixtureTick297 } from './scenarios/initial-core-clock-v492';
import { asNumberOnly, asOldSchema } from './scenarios/old-schema';
import { SCHEMA_VERSION, type Command, type Pawn, type Structure, type World } from '../src/sim/types';

const thing=(kind:string,material:string):Structure=>({id:1,kind,x:0,z:0,orientation:0,footprint:'standard',material} as unknown as Structure);
const command=(w:World,c:Command)=>{const r=applyCommand(w,c);if(!r.ok)throw Error(`${JSON.stringify(c)}: ${r.reason}`);};
const amount=(w:World,item:string)=>w.piles.filter(p=>p.item===item).reduce((n,p)=>n+p.quantity,0);

function artCamp():{w:World;artist:Pawn;bench:Structure} {
  const w=createWorld(554,32,32);
  initializeDeclaredFixtureTick297(w,2000);w.deterioration=createDeteriorationState(w.seed,w.tick);
  w.tiles=w.tiles.map(()=>({terrain:'grass'}));
  w.resources=[];w.jobs=[];w.structures=[];w.piles=[];w.stockpiles=[];w.packed=[];
  w.pawns=w.pawns.slice(0,1);if(w.wildlife)w.wildlife.animals=[];delete w.arrivals;delete w.raids;
  const artist=w.pawns[0]!;artist.x=8;artist.z=8;artist.schedule.fill('work');
  for(const work of Object.keys(artist.priorities) as (keyof Pawn['priorities'])[])artist.priorities[work]=0;
  artist.priorities.art=1;artist.skills.artistic={level:8,xp:0,dailyXp:0,passion:1};
  const bench:Structure={id:w.nextId++,kind:'art-bench',x:12,z:12,orientation:0,footprint:'standard',material:'wood',bills:[]};
  w.structures.push(bench);
  return {w,artist,bench};
}
function until(w:World,done:()=>boolean,limit:number):void {
  for(let n=0;n<limit&&!done();n++){for(const p of w.pawns){p.hunger=100;p.rest=100;p.recreation.level=100;}stepWorld(w);}
  expect(done(),`tick ${w.tick} ${JSON.stringify(w.pawns[0]!.cooking)}`).toBe(true);
}

describe('schema 554: metal knives, metal sculptures and the Core small-volume cost', () => {
  it('makes the knife of any metal, the default filter leaving out silver and gold', () => {
    expect(smithingMaterials267('make-plasteel-knife')).toEqual(['steel','plasteel','uranium','silver','gold']);
    expect(smithingMaterials267('make-plasteel-knife').map(m=>smithingProduct267('make-plasteel-knife',m))).toEqual(['steel-knife','plasteel-knife','uranium-knife','silver-knife','gold-knife']);
    expect(['steel','silver','gold'].map(m=>smithingUnits267('make-plasteel-knife',m as 'steel'))).toEqual([30,300,300]);
    expect(['steel','plasteel','uranium','gold'].map(m=>Math.round(smithingWorkTicks267('make-plasteel-knife',m as 'steel')))).toEqual([180,396,342,162]);
    expect(newCookingBill(1,'make-plasteel-knife').filters).toEqual({steel:true,plasteel:true,uranium:true,silver:false,gold:false});
    expect(newCookingBill(1,'make-plasteel-knife',553).filters).toEqual({plasteel:true});
    expect(PRODUCTION_RECIPES['make-plasteel-knife'].label).toBe('Fabriquer un couteau');
  });

  it('admits the Metallic stuff in sculptures with their Core work, beauty and hit points', () => {
    expect(ART_MATERIALS).toEqual(expect.arrayContaining(['silver','gold','plasteel','uranium']));
    for(const metal of ['silver','gold','plasteel','uranium']){expect(isArtMaterial(metal,553)).toBe(false);expect(isArtMaterial(metal,554)).toBe(true);
      expect(validConstructionMaterial('small-sculpture',metal,553)).toBe(false);expect(validConstructionMaterial('small-sculpture',metal,554)).toBe(true);}
    expect([artUnits554('small-sculpture','gold'),artUnits554('large-sculpture','silver'),artUnits554('grand-sculpture','gold'),artUnits554('grand-sculpture','plasteel')]).toEqual([500,1000,4000,400]);
    expect([artWorkTotal('small-sculpture','gold'),artWorkTotal('small-sculpture','plasteel')]).toEqual([16200000,39600000]);
    expect([sculptureWorkToMakeCore('grand-sculpture','uranium'),sculptureMaxHitPoints('grand-sculpture','plasteel'),sculptureMaxHitPoints('small-sculpture','gold'),sculptureMaxHitPoints('large-sculpture','silver')]).toEqual([199500,840,54,105]);
    // The building's own maximum (inspection, damage, repair) reads the same Core value.
    for(const kind of ['small-sculpture','large-sculpture','grand-sculpture'] as const)for(const material of ['steel','silver','gold','plasteel','uranium'] as const)
      expect(structureMaxHp({kind,material}),`${kind}/${material}`).toBe(sculptureMaxHitPoints(kind,material));
    // Core: (50 × 4 + 20) × 1 for a normal small gold sculpture; above 100 → multiple of five.
    expect(structureBeauty({...thing('small-sculpture','gold'),quality:'normal'} as Structure)).toBe(220);
    expect(structureBeauty({...thing('small-sculpture','uranium'),quality:'normal'} as Structure)).toBe(25);
    // Core SculptureBase defaultIngredientFilter leaves out jade and the four metals.
    const filters=newCookingBill(1,'small-sculpture').filters as Record<string,boolean>;
    expect(Object.entries(filters).filter(([,on])=>!on).map(([m])=>m).sort()).toEqual(['gold','jade','plasteel','silver','uranium']);
    expect((newCookingBill(1,'small-sculpture',553).filters as Record<string,boolean>).jade).toBe(true);
    expect(Object.keys(newCookingBill(1,'small-sculpture',553).filters)).not.toContain('gold');
  });

  it('charges silver and gold ten units per stuff count, as Core CostListAdjusted', () => {
    expect(stuffCount554('gold',5)).toBe(50);expect(stuffCount554('steel',5)).toBe(5);
    expect(constructionRecipe(thing('wall','gold')).ingredients).toEqual([{item:'gold',quantity:50}]);
    expect(constructionRecipe(thing('wall','plasteel')).ingredients).toEqual([{item:'plasteel',quantity:5}]);
    expect(constructionRecipe(thing('hospital-bed','silver')).ingredients).toEqual([{item:'silver',quantity:400},{item:'steel',quantity:80},{item:'component',quantity:5}]);
    expect(constructionRecipe(thing('mini-turret','gold')).ingredients).toEqual([{item:'gold',quantity:300},{item:'steel',quantity:70},{item:'component',quantity:3}]);
    const royalSteel=constructionRecipe(thing('royal-bed','steel')).ingredients,royalGold=constructionRecipe(thing('royal-bed','gold')).ingredients;
    const fixedGold=royalSteel.find(c=>c.item==='gold')!.quantity,stuff=royalSteel.find(c=>c.item==='steel')!.quantity;
    expect(royalGold.find(c=>c.item==='gold')!.quantity).toBe(stuff*10+fixedGold);
    expect(constructionRecipe(thing('small-sculpture','gold')).ingredients).toEqual([{item:'gold',quantity:500}]);
    expect(ancientMonumentRecipe256('urn','silver').ingredients[0]!.quantity).toBe(stuffCount554('silver',ancientMonumentRecipe256('urn','steel').ingredients[0]!.quantity));
    // 5 gold × 10 at 10 silver each plus a little work, rounded to five above 200.
    expect(structureRoomMarketValue(thing('wall','gold'))).toBe(500);
  });

  it('gathers 500 gold into one workpiece, keeps it through a reload and refunds gold on cancel', () => {
    const {w,artist,bench}=artCamp();
    addGroundMaterial(w,'gold',500,{x:6,z:12},'gold');refreshStock(w);
    command(w,{type:'bill-add',structureId:bench.id,recipe:'small-sculpture'});
    const bill=bench.bills![0]!;
    command(w,{type:'bill-update',structureId:bench.id,billId:bill.id,settings:{...bill,filters:Object.fromEntries(PRODUCTION_RECIPES['small-sculpture'].inputs.map(m=>[m,m==='gold']))}});
    until(w,()=>!!w.piles.find(p=>p.item==='unfinished-sculpture'),3000);
    const piece=w.piles.find(p=>p.item==='unfinished-sculpture')!;
    expect(piece.artWork).toMatchObject({material:'gold',recipe:'small-sculpture',authorId:artist.id});
    expect(piece.artWork!.parts.reduce((n,p)=>n+p,0)).toBe(500);expect(amount(w,'gold')).toBe(0);
    expect(validateWorld(w)).toEqual([]);
    const copy=deserializeWorld(serializeWorld(w));expect(serializeWorld(copy)).toBe(serializeWorld(w));
    for(const p of w.pawns)p.cooking=null;
    expect(cancelArtWork(w,piece.id)).toEqual({ok:true});
    expect(amount(w,'gold')).toBeGreaterThanOrEqual(374);expect(amount(w,'gold')).toBeLessThanOrEqual(376);
  });

  it('a crafter turns 30 steel into one steel knife at a real crafting spot', () => {
    const {w,artist}=artCamp();artist.priorities.art=0;artist.priorities.craft=1;artist.skills.crafting={level:4,xp:0,dailyXp:0,passion:0};
    command(w,{type:'designate',kind:'crafting-spot',x:14,z:8});
    const spot=w.structures.find(s=>s.kind==='crafting-spot')!;
    addGroundMaterial(w,'steel',30,{x:6,z:8},'steel');addGroundMaterial(w,'plasteel',30,{x:6,z:10},'plasteel');refreshStock(w);
    command(w,{type:'bill-add',structureId:spot.id,recipe:'make-plasteel-knife'});
    const bill=spot.bills![0]!;
    command(w,{type:'bill-update',structureId:spot.id,billId:bill.id,settings:{...bill,filters:{...bill.filters,plasteel:false}}});
    until(w,()=>amount(w,'steel-knife')===1,40000);
    expect(amount(w,'steel')).toBe(0);expect(amount(w,'plasteel')).toBe(30);
    expect(w.piles.find(p=>p.item==='steel-knife')!.weapon).toBeDefined();
    expect(validateWorld(w)).toEqual([]);
    expect(serializeWorld(deserializeWorld(serializeWorld(w)))).toBe(serializeWorld(w));
  });

  it('migrates 553 by the number only and refuses the new choices there', () => {
    const w=createWorld(552,40,40);
    expect(deserializeWorld(asNumberOnly(serializeWorld(w),553)).schemaVersion).toBe(SCHEMA_VERSION);
    const bench:Structure={id:w.nextId++,kind:'crafting-spot',x:10,z:10,orientation:0,footprint:'standard',bills:[newCookingBill(w.nextId++,'make-plasteel-knife',553)]} as Structure;
    w.structures.push(bench);
    const migrated=deserializeWorld(asNumberOnly(serializeWorld(w),553));
    const knife=migrated.structures.find(s=>s.id===bench.id)!.bills![0]!;
    expect(knife.filters).toEqual({plasteel:true});expect(validBillSettings(knife,'make-plasteel-knife',SCHEMA_VERSION)).toBe(true);expect(validBillSettings({...knife,filters:{plasteel:true,steel:true}},'make-plasteel-knife',553)).toBe(false);
    const raw=JSON.parse(serializeWorld(w)) as {schemaVersion:number;structures:{id:number;bills?:{filters:Record<string,boolean>}[]}[]};
    raw.schemaVersion=553;raw.structures.find(s=>s.id===bench.id)!.bills![0]!.filters.steel=true;
    expect(()=>deserializeWorld(JSON.stringify(raw))).toThrow();
    // A current save projected to 553 drops the new filters and reloads.
    const current=createWorld(552,40,40);current.structures.push({...bench,id:current.nextId++,bills:[newCookingBill(current.nextId++,'make-plasteel-knife')]} as Structure);
    expect(deserializeWorld(asOldSchema(serializeWorld(current),553)).schemaVersion).toBe(SCHEMA_VERSION);
  });
});
