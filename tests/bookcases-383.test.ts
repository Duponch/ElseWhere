import {expect,test} from 'vitest';
import {stuffCount554} from '../src/sim/stuff-volume-554';
import {readFileSync} from 'node:fs';
import {applyCommand,stepWorld} from '../src/sim/engine';
import {constructionMaterials,constructionRecipe,validConstructionMaterial} from '../src/sim/construction-materials';
import {COMPLEX_FURNITURE_RESEARCH_COST} from '../src/sim/research';
import {addGroundMaterial,refreshStock} from '../src/sim/materials';
import {newShelfStorage,shelfStorageCells,storageCellAccepts,groundMaxStacks} from '../src/sim/shelf-storage';
import {storageCapacity,groundCapacity} from '../src/sim/ground-placement';
import {mayImproveStorage} from '../src/sim/idle-logistics';
import {footprintCells} from '../src/sim/definitions';
import {validShelfBuildingShape,validShelfGround} from '../src/sim/shelf-save';
import {serializeWorld,deserializeWorld,validateWorld} from '../src/sim/serialization';
import {validNovelHistoricalTransport295,validNovelPile295} from '../src/sim/book-save-295';
import {bookcaseMaxHp383,bookcaseRoomBonus383,type BookcaseKind383} from '../src/sim/bookcase-383';
import {BARRICADE_MATERIALS_382,BARRICADE_STUFF_382} from '../src/sim/barricade-382';
import {structureMaxHp,structureFlammability} from '../src/sim/thing-damage-rules';
import {structureRoomMarketValue} from '../src/sim/room-market-value';
import {damageStructure} from '../src/sim/thing-damage';
import {bookcaseBonusAt383} from '../src/sim/bookcase-room-383';
import {RoomTopologyCache} from '../src/sim/room-topology';
import {beautyMapAt,worldBeautyInput} from '../src/sim/beauty-need';
import {BeautyMapCache} from '../src/sim/room-beauty';
import {habitatPartsForStructure} from '../src/render/habitat-parts';
import {pileIdentitySurfaces} from '../src/render/pile-surfaces';
import {readRwsSave} from '../src/import/rimworld/rws-save';
import {convertRwsSave} from '../src/import/rimworld/convert';
import {deconstructionCamp} from './scenarios/deconstruction';
import {enclosedRoom} from './scenarios/cleanliness';
import type {Cell,MaterialPile,Structure,World} from '../src/sim/types';

function fixtureBookcase(w:World,kind:BookcaseKind383,cell:Cell):Structure {
 const s:Structure={id:w.nextId++,kind,...cell,orientation:0,footprint:'standard',material:'wood'};
 s.shelf=newShelfStorage(footprintCells(s).map(()=>w.nextId++),w.schemaVersion,kind);w.structures.push(s);return s;
}
function book(w:World,cell:Cell):MaterialPile {
 const p:MaterialPile={id:w.nextId++,kind:'book',item:'novel',quantity:1,owner:{type:'ground',x:cell.x,z:cell.z},book:{revision:1,quality:'normal',title:'Le livre témoin',description:'Un récit réel et indépendant.'}};
 w.piles.push(p);return p;
}

test.each(['bookcase','small-bookcase'] as const)('%s uses Core admission, real capacity, physical storage and native shape',kind=>{
 const w=deconstructionCamp(),s=fixtureBookcase(w,kind,{x:15,z:15}),cells=footprintCells(s),size=kind==='bookcase'?2:1;
 expect(cells).toHaveLength(size);expect(constructionRecipe({kind,material:'wood'}).ingredients).toEqual([{item:'wood',quantity:10*size}]);
 expect(structureMaxHp({kind,material:'wood'})).toBe(size===2?65:32);
 expect(constructionMaterials(kind)).toEqual(BARRICADE_MATERIALS_382);
 for(const material of BARRICADE_MATERIALS_382){const f=BARRICADE_STUFF_382[material],r=constructionRecipe({kind,material});expect(r.ingredients).toEqual([{item:material,quantity:stuffCount554(material,10*size)}]);expect(r.coreWork).toBe(Math.round(250*size*f.work+f.offset));expect(structureMaxHp({kind,material})).toBe(bookcaseMaxHp383(kind,f.hp));expect(structureFlammability({kind,material})).toBe(f.flammability);expect(structureRoomMarketValue({...s,material})).toBeGreaterThan(0);expect(validConstructionMaterial(kind,material,382)).toBe(false);expect(validShelfBuildingShape({...s,material},383)).toBe(true);}
 expect(validConstructionMaterial(kind,'wood',382)).toBe(false);expect(validShelfBuildingShape(s,382)).toBe(false);expect(validShelfBuildingShape(s,383)).toBe(true);
 expect(s.shelf?.settings).toMatchObject({priority:4,filters:{book:true,wood:false,food:false}});
 for(const c of shelfStorageCells(s)){
  expect(groundMaxStacks(w,c)).toBe(5);expect(storageCellAccepts(w,c,'novel')).toBe(true);expect(storageCellAccepts(w,c,'wood')).toBe(false);expect(groundCapacity(w,c,'wood')).toBe(0);
  const p=book(w,c);expect(storageCapacity(w,c,p)).toBe(4);
  for(let i=1;i<5;i++)book(w,c);
  expect(storageCapacity(w,c,p)).toBe(0);
 }
 expect(validShelfGround(w)).toBe(true);expect(habitatPartsForStructure(s).length).toBeGreaterThan(4);
 const surfaces=pileIdentitySurfaces(w);expect(surfaces.size).toBe(5*size);expect([...surfaces.values()].every(p=>p.shelfId===s.id&&p.y===.42)).toBe(true);
 expect(new Set([...surfaces.entries()].filter(([id])=>w.piles.find(p=>p.id===id)?.owner.type==='ground').map(([_,p])=>p.level)).size).toBe(5);
 refreshStock(w);expect(w.piles.every(p=>validNovelPile295(p,w.schemaVersion))).toBe(true);expect(validNovelHistoricalTransport295({structures:w.structures},w.schemaVersion)).toBe(true);expect(validNovelHistoricalTransport295(w,w.schemaVersion)).toBe(true);expect(validateWorld(w)).toEqual([]);const serialized=serializeWorld(w);expect(serializeWorld(deserializeWorld(serialized))).toBe(serialized);
 book(w,cells[0]!);expect(validShelfGround(w)).toBe(false);
});

test('bookcases add diminishing academic bonus in the same actual room only; beauty sparse reader matches full map',()=>{
 const w=deconstructionCamp();const room=enclosedRoom(w,{x:9,z:9},7),s=fixtureBookcase(w,'bookcase',{x:11,z:11});
 const small=fixtureBookcase(w,'small-bookcase',{x:13,z:12});
 expect(bookcaseRoomBonus383(0)).toBe(1);expect(bookcaseRoomBonus383(1000)).toBe(1.2);
 const topo=new RoomTopologyCache().read(w);
 expect(bookcaseBonusAt383(w,room.inside,topo)).toBe(1);
 for(const cell of footprintCells(s))for(let i=0;i<5;i++)book(w,cell);
 expect(bookcaseBonusAt383(w,room.inside,topo)).toBeCloseTo(1.06);
 book(w,small);expect(bookcaseBonusAt383(w,room.inside,topo)).toBeCloseTo(1.062);
 expect(bookcaseBonusAt383(w,{x:2,z:2},topo)).toBe(1);
 const sparse=beautyMapAt(w,[s]),full=new BeautyMapCache().read(worldBeautyInput(w));
 expect(sparse.at(s)).toBe(full.at(s));expect(full.thingsAtIndex(s.z*w.width+s.x)).toBe(10);
});

test('idle hauling can improve a bookcase until its fifth slot, never for ordinary goods even with permissive copied policy',()=>{
 const w=deconstructionCamp(),s=fixtureBookcase(w,'small-bookcase',{x:15,z:15});w.stockpiles=[];
 for(let i=0;i<3;i++)book(w,s);
 const candidate=book(w,{x:17,z:15});expect(mayImproveStorage(w)).toBe(true);
 book(w,s);expect(mayImproveStorage(w)).toBe(true);
 book(w,s);expect(mayImproveStorage(w)).toBe(false);
 w.piles=w.piles.filter(p=>p!==candidate);w.piles.pop();s.shelf!.settings.filters.wood=true;
 addGroundMaterial(w,'wood',20,{x:17,z:15});expect(mayImproveStorage(w)).toBe(false);
});

test('linked bookcase policies do not link to plain shelves; destruction drops all original book identities',()=>{
 const w=deconstructionCamp(),a=fixtureBookcase(w,'bookcase',{x:10,z:10}),b=fixtureBookcase(w,'small-bookcase',{x:17,z:10});
 const shelf:Structure={id:w.nextId++,kind:'small-shelf',x:22,z:10,orientation:0,footprint:'standard',material:'wood',shelf:newShelfStorage([w.nextId++],w.schemaVersion)};w.structures.push(shelf);
 for(const c of footprintCells(a))for(let i=0;i<5;i++)book(w,c);
 const ids=w.piles.map(p=>p.id),before=serializeWorld(w);
 expect(applyCommand(w,{type:'shelf-link',structureIds:[a.id,shelf.id]}).ok).toBe(false);expect(serializeWorld(w)).toBe(before);
 expect(applyCommand(w,{type:'shelf-link',structureIds:[a.id,b.id]}).ok).toBe(true);expect(a.shelf?.linked286?.groupId).toBe(b.shelf?.linked286?.groupId);
 expect(damageStructure(w,a,structureMaxHp(a),'bullet')).toBe(true);expect(w.structures.some(s=>s.id===a.id)).toBe(false);expect(b.shelf?.linked286).toBeUndefined();
 for(const id of ids)expect(w.piles.find(p=>p.id===id)).toMatchObject({quantity:1,owner:{type:'ground'},book:{title:'Le livre témoin'}});
 expect(validateWorld(w)).toEqual([]);
});

test('native bookcase construction uses the existing planner and retains its own empty storage on save',()=>{
 const w=deconstructionCamp(),p=w.pawns[0]!;p.priorities.haul=1;p.skills.construction={level:16,xp:0,dailyXp:0,passion:0};
 const command={type:'designate' as const,kind:'small-bookcase' as const,x:17,z:18,material:'wood' as const};
 expect(applyCommand(w,command).ok).toBe(false);
 w.research={project:null,points:0,complexFurniture:{points:COMPLEX_FURNITURE_RESEARCH_COST,completedAt:w.tick}};
 addGroundMaterial(w,'wood',20,{x:13,z:14});refreshStock(w);
 expect(applyCommand(w,command).ok).toBe(true);
 for(let i=0;i<900&&!w.structures.some(s=>s.kind==='small-bookcase');i++)stepWorld(w);
 const built=w.structures.find(s=>s.kind==='small-bookcase');expect(built?.shelf?.cells).toHaveLength(1);expect(built?.shelf?.settings.filters.book).toBe(true);
 expect(validateWorld(w)).toEqual([]);
},60000);

test('RWS imports bookcases with an original nested novel; unsupported textbooks remain explicit gaps',()=>{
 const fixture=readFileSync('tests/fixtures/rws/petite-colonie.rws','utf8');
 const source=fixture.replace('<things>','<things><thing Class="Building_Bookcase"><def>BookcaseSmall</def><id>BookcaseSmall99990</id><map>0</map><pos>(16,0,5)</pos><health>32</health><stuff>WoodLog</stuff><innerContainer><innerList><li Class="Book"><def>Novel</def><id>Novel99991</id><health>60</health><joyFactor>1.6</joyFactor><title>Le roman importé</title><descriptionFlavor>Le véritable texte du roman.</descriptionFlavor></li><li Class="Book"><def>TextBook</def><id>TextBook99992</id></li></innerList></innerContainer></thing>');
 const result=convertRwsSave(readRwsSave(source),{planet:false}),w=result.world;
 const s=w.structures.find(s=>s.kind==='small-bookcase');expect(s?.shelf?.cells).toHaveLength(1);expect(s?.damage).toBeUndefined();
 expect(w.piles.find(p=>p.item==='novel')?.book?.title).toBe('Le roman importé');
 expect(w.piles.find(p=>p.item==='novel')?.owner).toEqual({type:'ground',x:s!.x,z:s!.z});
 expect(validateWorld(w)).toEqual([]);
});
