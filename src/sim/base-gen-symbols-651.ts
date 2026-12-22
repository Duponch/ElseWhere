/** Schema 651: Core's BaseGen symbol stack and the resolvers a faction
 * settlement uses (RimWorld.BaseGen, RuleDefs of Core without extensions).
 * A symbol is popped last in first out, its rule is drawn by weight among the
 * ones that can resolve, and every symbol draws from its own seeded flow.
 * Nothing here writes the World: see base-gen-map-651.ts. */
import {combineWorldSeed,WorldGenerationRandom} from './world-generation-random.ts';
import {BaseRandom651,area651,contains651,contract651,edgeCellCount651,edgeCells651,height651,interaction651,occupied651,rect651,rotatable651,rotatedSize651,sideCells651,size651,width651,type BaseGenMap651,type BaseThing651,type Rect651,type Rot651} from './base-gen-map-651.ts';
import {CARPET_FLOORS_355} from './carpet-355.ts';
import {PLANT_DEFINITIONS} from './plants.ts';
import {cropProduct,type CropKind} from './crops.ts';
import {ITEM_DEFINITIONS} from './items.ts';
import {BEDROLL_MATERIALS_256} from './bedroll-textiles-256.ts';
import {START_STRUCTURE_PHYSICS_256} from './player-start-physics-256.ts';
import type {ConstructionMaterial} from './construction-materials.ts';
import type {FloorKind} from './flooring.ts';
import type {ItemId} from './items.ts';
import type {Cell,StructureKind} from './types.ts';

export type SettlementSymbol651='pawnGroup'|'outdoorLighting'|'firefoamPopper'|'edgeDefense'|'edgeSandbags'|'edgeMannedMortar'|'mannedMortar'|'edgeThing'|'thing'|'bed'
 |'ensureCanReachMapEdge'|'basePart_outdoors'|'basePart_outdoors_division'|'basePart_outdoors_leafPossiblyDecorated'|'basePart_outdoors_leafDecorated'|'basePart_outdoors_leaf'
 |'basePart_indoors'|'basePart_indoors_division'|'basePart_indoors_leaf'|'floor'|'bridge'|'street'|'edgeStreet'|'farm'|'cultivatedPlants'|'emptyRoom'|'doors'|'extraDoor'|'roof'|'edgeWalls'|'clear'
 |'refuel'|'fillWithThings'|'fillWithBeds'|'indoorLighting'|'interior_barracks'|'interior_brewery'|'interior_diningRoom'|'interior_batteryRoom'|'chargeBatteries'|'addWortToFermentingBarrels'
 |'placeChairsNearTables'|'randomlyPlaceMealsOnTables';
/** ResolveParams: the fields a settlement sets, inherited by every push. */
interface Params651 {
 readonly rect:Rect651;readonly wall?:ConstructionMaterial;readonly floor?:FloorKind;readonly pathway?:FloorKind;readonly horizontal?:boolean;
 readonly thing?:StructureKind;readonly stuff?:ConstructionMaterial;readonly item?:ItemId;readonly stack?:number;readonly rot?:Rot651;readonly padding?:number;
 readonly beds?:number;readonly defense?:number;readonly mustReach?:boolean;readonly avoid?:boolean;readonly skipIfWipe?:boolean;readonly plant?:CropKind;
}
/** A manned mortar and the cell its crew serves it from. */
export interface SettlementCrew651 {readonly mortar:BaseThing651;readonly cell:number}
export interface SettlementPlan651 {
 readonly map:BaseGenMap651;readonly rect:Rect651;readonly crews:SettlementCrew651[];
 /** Cells the group is placed on, one per person, in its own order. */
 readonly groupCells:number[];
 readonly counts:{buildings:number;barracks:number;emptyNodes:number;farms:number;powerPlants:number;breweries:number;batteryRooms:number;diningRooms:number};
 readonly edgeDefenseWidth:number;
}
/** Symbol order and draws are Core's; these are its published numbers. */
export const SETTLEMENT_CORE_651=Object.freeze({
 size:[34,38] as const,edgeMargin:12,minBuildings:1,minBarracks:1,pawnsPoints:[1150,1600] as const,lootMarketValue:1800,
 emptyNodesPerCell:.17/144,cellsPerTurret:30,cellsPerMortar:75,sandbagLine:[2,5] as const,sandbagGap:[1,5] as const,
 firefoam:{chance:.75,cellsEach:400},decoratedChance:.25,extraDoorChance:.25,
 outdoorsLeaf:{empty:.01,farm:.65,powerPlant:.3,building:1},indoorsLeaf:{barracks:1.25,brewery:.75,diningRoom:1.25,batteryRoom:1},
 maxCoverage:{farm:.55,powerPlant:.09,brewery:.08,batteryRoom:.06},grid:{rooms:[2,4] as const,pathway:[1,5] as const,minRoom:6},
 cellsPerTable:20,mealChance:.15,charge:[.1,.3] as const,shells:[5,8] as const,
 barrelMaxSafe:32,glow:{'torch-lamp':10,'standing-lamp':12,campfire:10,heater:3,'wood-generator':6} as Readonly<Partial<Record<StructureKind,number>>>,
 cold:{passiveCoolerAbove:22,heaterBelow:3,secondHeaterBelow:-45,campfireBelow:-20,torchAtMost:18,brewHeaterBelow:7},
});
const glowRadius651=(kind:StructureKind):number|undefined=>SETTLEMENT_CORE_651.glow[kind];
const STONES:readonly ConstructionMaterial[]=['sandstone-blocks','granite-blocks','limestone-blocks','slate-blocks','marble-blocks'];
const BASIC_FLOORS:readonly FloorKind[]=['ancient-tile','paved-tile','wood-planks','sandstone-tile'];
/** CorrespondingTerrainDef(wall stuff, beautiful: false). */
const plainFloor=(stuff:ConstructionMaterial):FloorKind=>stuff==='wood'?'wood-planks':stuff.endsWith('-blocks')?`${stuff.slice(0,-7)}-flagstone` as FloorKind:'concrete';
/** Sowable, harvestable, not a tree, growing at 0..58 degrees by default. */
const FARM_CROPS:readonly CropKind[]=['rice','potato','corn','strawberry','haygrass','cotton','devilstrand','healroot','hops','smokeleaf','tinctoria','psychoid'];
const FIXED_STUFF:Readonly<Partial<Record<StructureKind,ConstructionMaterial>>>={
 'torch-lamp':'wood','passive-cooler':'wood',campfire:'wood','fermenting-barrel':'wood',sandbags:'cloth','dining-chair':'wood',
};
const QUALITY=new Set<StructureKind>(['bed','bedroll','table-square','dining-chair']);
const QUALITIES=['awful','poor','normal','good','excellent'] as const;

export class SettlementBaseGen651 {
 readonly #stack:{symbol:SettlementSymbol651;p:Params651}[]=[];
 readonly #counts={buildings:0,barracks:0,emptyNodes:0,farms:0,powerPlants:0,breweries:0,batteryRooms:0,diningRooms:0};
 readonly #coverage={farm:0,powerPlant:0,brewery:0,batteryRoom:0};
 readonly #crews:SettlementCrew651[]=[];readonly #groupCells:number[]=[];
 #minEmptyNodes=0;#edgeDefense=0;#seedCounter=0;#r:BaseRandom651;#main:Rect651;
 constructor(readonly map:BaseGenMap651,private readonly seed:number,private readonly tech:number,private readonly temperature:number,private readonly people:number){
  this.#r=new BaseRandom651(new WorldGenerationRandom(seed));this.#main=rect651(0,0,1,1);
 }
 #push(symbol:SettlementSymbol651,p:Params651):void{this.#stack.push({symbol,p});}
 /** SymbolResolver_Settlement on the chosen rect, then the whole stack. */
 run(main:Rect651):SettlementPlan651 {
  this.#main=main;const r=this.#nextRandom(),p:Params651={rect:main,beds:this.people};
  const width=width651(main)>=20&&height651(main)>=20&&(this.tech>=4||r.bool())?r.bool()?2:4:0,nodes=area651(main)*SETTLEMENT_CORE_651.emptyNodesPerCell;
  this.#edgeDefense=width;this.#minEmptyNodes=nodes<1?0:r.roundRandom(nodes);
  this.#push('pawnGroup',p);this.#push('outdoorLighting',p);
  if(this.tech>=4){const n=r.chance(SETTLEMENT_CORE_651.firefoam.chance)?r.roundRandom(area651(main)/SETTLEMENT_CORE_651.firefoam.cellsEach):0;for(let i=0;i<n;i++)this.#push('firefoamPopper',p);}
  if(width)this.#push('edgeDefense',{...p,defense:width,mustReach:true});
  const inside={...p,rect:contract651(main,width)};
  this.#push('ensureCanReachMapEdge',inside);this.#push('basePart_outdoors',inside);this.#push('bridge',p);
  for(let guard=0;this.#stack.length;guard++){
   if(guard>20000)throw Error('Settlement symbol stack does not end');
   const {symbol,p:params}=this.#stack.pop()!;this.#r=this.#nextRandom();this.#resolve(symbol,{...params,rect:this.map.clip(params.rect)});
  }
  return {map:this.map,rect:main,crews:this.#crews,groupCells:this.#groupCells,counts:this.#counts,edgeDefenseWidth:width};
 }
 #nextRandom():BaseRandom651{return new BaseRandom651(new WorldGenerationRandom(combineWorldSeed(this.seed,this.#seedCounter++)));}
 get #wallStuff():ConstructionMaterial{return this.tech<=2?'wood':this.#r.element(STONES);}
 #basicFloor(carpet=false):FloorKind{return carpet&&this.tech>2&&this.#r.chance(.1)?this.#r.element(CARPET_FLOORS_355):BASIC_FLOORS[Math.min(3,Math.floor(this.#r.value()*4))]!;}
 /** BaseGenUtility.CheapStuffFor / RandomStuffInexpensiveFor. */
 #cheapStuff(kind:StructureKind):ConstructionMaterial|undefined {
  if(kind==='bed'||kind==='table-square')return this.#r.element(STONES);
  if(kind==='bedroll')return this.#r.weighted(BEDROLL_MATERIALS_256.filter(m=>m==='cloth'||m==='light-leather'),m=>m==='cloth'?1:.075);
  return kind==='sleeping-spot'?undefined:FIXED_STUFF[kind]??'steel';
 }
 #quality():typeof QUALITIES[number] {
  const r=this.#r;if(r.value()<.3)return 'normal';
  const a=Math.max(r.value(),1e-7),b=r.value(),g=Math.sqrt(-2*Math.log(a))*Math.sin(2*Math.PI*b)+2.5;
  return QUALITIES[Math.trunc(Math.max(0,Math.min(4,g)))]!;
 }
 #share(rect:Rect651):number{return area651(rect)/area651(this.#main);}

 #resolve(symbol:SettlementSymbol651,p:Params651):void {
  if(area651(p.rect)<=0)return;
  switch(symbol){
   case 'pawnGroup':return this.#pawnGroup(p);
   case 'outdoorLighting':return this.#outdoorLighting(p);
   case 'firefoamPopper':return this.#firefoam(p);
   case 'edgeDefense':return this.#edgeDefenseSymbol(p);
   case 'edgeSandbags':return this.#edgeSandbags(p);
   case 'edgeMannedMortar':return this.#edgeMannedMortar(p);
   case 'mannedMortar':return this.#mannedMortar(p);
   case 'edgeThing':return this.#edgeThing(p);
   case 'thing':return this.#thing(p);
   case 'bed':return this.#thing({...p,skipIfWipe:true});
   case 'ensureCanReachMapEdge':return this.#ensureCanReachMapEdge(p);
   case 'basePart_outdoors':return this.#outdoors(p);
   case 'basePart_outdoors_division':return this.#outdoorsDivision(p);
   case 'basePart_outdoors_leafPossiblyDecorated':return this.#push(width651(p.rect)>=10&&height651(p.rect)>=10&&this.#r.chance(SETTLEMENT_CORE_651.decoratedChance)?'basePart_outdoors_leafDecorated':'basePart_outdoors_leaf',p);
   case 'basePart_outdoors_leafDecorated':return this.#leafDecorated(p);
   case 'basePart_outdoors_leaf':return this.#outdoorsLeaf(p);
   case 'basePart_indoors':{const w=width651(p.rect),h=height651(p.rect);return this.#push(w>13||h>13||(w>=9||h>=9)&&this.#r.chance(.3)?'basePart_indoors_division':'basePart_indoors_leaf',p);}
   case 'basePart_indoors_division':return this.#indoorsSplit(p);
   case 'basePart_indoors_leaf':return this.#indoorsLeaf(p);
   case 'bridge':for(const c of this.map.cells(p.rect))this.map.setBridge(c);return;
   case 'floor':for(const c of this.map.cells(p.rect))this.map.setFloor(c,p.floor!);return;
   case 'street':return this.#street(p);
   case 'edgeStreet':return this.#edgeStreet(p);
   case 'farm':return this.#farm(p);
   case 'cultivatedPlants':return this.#cultivate(p);
   case 'emptyRoom':return this.#emptyRoom(p);
   case 'doors':{
    if(this.#r.chance(SETTLEMENT_CORE_651.extraDoorChance)||width651(p.rect)>=10&&height651(p.rect)>=10&&this.#r.chance(.8))this.#push('extraDoor',p);
    return this.#push('ensureCanReachMapEdge',p);
   }
   case 'extraDoor':return this.#extraDoor(p);
   case 'roof':for(const c of this.map.cells(p.rect))this.map.setRoof(c);return;
   case 'edgeWalls':{const stuff=p.wall??this.#wallStuff;for(const {x,z} of edgeCells651(p.rect)){const c=this.map.index(x,z);if(this.map.door(c))continue;this.map.clearCell(c);this.map.spawn('wall',x,z,0,stuff);}return;}
   case 'clear':for(const c of this.map.cells(p.rect))this.map.clearCell(c);return;
   case 'fillWithThings':return this.#fillWithThings(p);
   case 'fillWithBeds':return this.#fillWithBeds(p);
   case 'indoorLighting':{const lamp:StructureKind|undefined=this.tech>=4?'standing-lamp':this.temperature<=SETTLEMENT_CORE_651.cold.torchAtMost?'torch-lamp':undefined;if(lamp)this.#push('edgeThing',{...p,thing:lamp});return;}
   case 'interior_barracks':return this.#barracks(p);
   case 'interior_brewery':return this.#brewery(p);
   case 'interior_diningRoom':return this.#diningRoom(p);
   case 'interior_batteryRoom':{this.#push('indoorLighting',p);this.#push('chargeBatteries',p);return this.#push('fillWithThings',{...p,thing:'battery',rot:this.#r.bool()?0:1,padding:p.padding??1});}
   case 'chargeBatteries':for(const t of this.#thingsIn(p.rect,'battery'))t.stored=Math.min((t.stored??0)+this.#r.float(...SETTLEMENT_CORE_651.charge),1);return;
   case 'addWortToFermentingBarrels':{const progress=this.#r.float(.1,.9);for(const t of this.#thingsIn(p.rect,'fermenting-barrel')){t.wort=this.#r.inclusive(1,25);t.progress=progress;}return;}
   case 'refuel':for(const t of this.#thingsIn(p.rect,'wood-generator'))t.fuelFraction=this.#r.float(.5,1);return;
   case 'placeChairsNearTables':return this.#chairs(p);
   case 'randomlyPlaceMealsOnTables':return this.#meals(p);
  }
 }
 #thingsIn(rect:Rect651,kind:StructureKind):BaseThing651[] {
  const found=new Set<BaseThing651>();for(const c of this.map.cells(rect)){const t=this.map.edifice(c);if(t?.kind===kind)found.add(t);}return [...found];
 }

 // --- divisions ---------------------------------------------------------
 #outdoors(p:Params651):void {
  const w=width651(p.rect),h=height651(p.rect),divide=w>23||h>23||(w>=11||h>=11)&&this.#r.bool(),pathway=p.pathway??this.#basicFloor();
  this.#push(divide?'basePart_outdoors_division':'basePart_outdoors_leafPossiblyDecorated',{...p,pathway});
 }
 #roomSize(rooms:number,path:number,length:number):number{const n=length-(rooms-1)*path;return n%rooms?-1:n/rooms;}
 #gridOptions(rect:Rect651):{x:[number,number][];z:[number,number][]} {
  const G=SETTLEMENT_CORE_651.grid,options=(length:number)=>{const out:[number,number][]=[];for(let i=G.rooms[0];i<=G.rooms[1];i++)for(let j=G.pathway[0];j<=G.pathway[1];j++){const s=this.#roomSize(i,j,length);if(s>=G.minRoom&&s>=2*j-1)out.push([i,j]);}return out;};
  const w=width651(rect),h=height651(rect);let x=options(w),z=options(h);
  if(z.some(o=>o[0]>1))x=x.filter(o=>!(o[0]>=3&&this.#roomSize(o[0],o[1],w)<=7));
  if(x.some(o=>o[0]>1))z=z.filter(o=>!(o[0]>=3&&this.#roomSize(o[0],o[1],h)<=7));
  return {x,z};
 }
 /** SymbolResolver_BasePart_Outdoors_Division_Split.TryFindSplitPoint. */
 #splitPoint(length:number):{at:number;space:number}|undefined {
  const space=Math.min(this.#r.inclusive(1,2),length-10);if(space<1)return;return {at:this.#r.inclusive(5,length-5-space),space};
 }
 #outdoorsDivision(p:Params651):void {
  const w=width651(p.rect),h=height651(p.rect),grid=w>=12&&h>=12&&(w>=13||h>=13)?this.#gridOptions(p.rect):undefined,rules:('grid'|'split')[]=[];
  if(grid?.x.length&&grid.z.length)rules.push('grid');if(w>=3&&h>=3&&(w>=11||h>=11))rules.push('split');
  const rule=this.#r.weighted(rules,()=>1);if(rule==='grid')this.#grid(p,grid!);else if(rule==='split')this.#outdoorsSplit(p);
 }
 #grid(p:Params651,options:{x:[number,number][];z:[number,number][]}):void {
  const w=width651(p.rect),h=height651(p.rect),r=this.#r;let chosen:{x:[number,number];z:[number,number]}|undefined;
  const attempt=(size:number,path:number)=>{
   const all:{x:[number,number];z:[number,number]}[]=[];
   for(const x of options.x)for(const z of options.z)if(Math.abs(this.#roomSize(x[0],x[1],w)-this.#roomSize(z[0],z[1],h))<=size&&Math.abs(x[1]-z[1])<=path)all.push({x,z});
   if(all.length)chosen=r.element(all);return all.length>0;
  };
  if(r.chance(.2)||!attempt(0,0)&&!attempt(0,1))void(attempt(1,0)||attempt(2,0)||attempt(2,1)||attempt(999999,999999));
  if(!chosen)return;
  const [nx,px]=chosen.x,[nz,pz]=chosen.z,sx=this.#roomSize(nx,px,w),sz=this.#roomSize(nz,pz,h),{minX,minZ}=p.rect,floor=p.pathway??this.#basicFloor();
  const lamp:StructureKind|undefined=px>=3?this.tech<4?'torch-lamp':'standing-lamp':undefined;
  for(let i=0,at=sx;i<nx-1;i++,at+=sx+px)this.#push('street',{...p,rect:rect651(minX+at,minZ,px,h),floor,horizontal:false});
  for(let i=0,at=sz;i<nz-1;i++,at+=sz+pz)this.#push('street',{...p,rect:rect651(minX,minZ+at,w,pz),floor,horizontal:true});
  let children:{rect:Rect651;x:number;z:number;merged:boolean}[]=[];
  for(let k=0;k<nx;k++)for(let l=0;l<nz;l++)children.push({rect:rect651(minX+k*(sx+px),minZ+l*(sz+pz),sx,sz),x:k,z:l,merged:false});
  if(children.length>=4)for(let n=r.roundRandom(children.length/6);n>0;n--){
   const a=children.find(c=>!c.merged);if(!a)break;
   const b=children.find(c=>c!==a&&(Math.abs(c.x-a.x)===1&&c.z===a.z||Math.abs(c.z-a.z)===1&&c.x===a.x));if(!b)continue;
   children=children.filter(c=>c!==a&&c!==b);
   children.push({x:Math.min(a.x,b.x),z:Math.min(a.z,b.z),merged:true,rect:{minX:Math.min(a.rect.minX,b.rect.minX),minZ:Math.min(a.rect.minZ,b.rect.minZ),maxX:Math.max(a.rect.maxX,b.rect.maxX),maxZ:Math.max(a.rect.maxZ,b.rect.maxZ)}});
  }
  r.shuffle(children);
  for(const child of children){
   const x=child.rect.maxX+1,z=child.rect.maxZ;
   if(lamp&&contains651(p.rect,x,z)&&this.map.standable(this.map.index(x,z)))this.#push('thing',{...p,rect:rect651(x,z,1,1),thing:lamp});
   this.#push('basePart_outdoors',{...p,rect:child.rect});
  }
 }
 #outdoorsSplit(p:Params651):void {
  const w=width651(p.rect),h=height651(p.rect),{minX,minZ}=p.rect,r=this.#r;let horizontal=r.bool(),split=this.#splitPoint(horizontal?h:w);
  if(!split){horizontal=!horizontal;split=this.#splitPoint(horizontal?h:w);}
  if(!split)return;
  const {at,space}=split,floor=p.pathway??this.#basicFloor();
  const street=horizontal?rect651(minX,minZ+at,w,space):rect651(minX+at,minZ,space,h);
  const first=horizontal?rect651(minX,minZ,w,at):rect651(minX,minZ,at,h),second=horizontal?rect651(minX,minZ+at+space,w,h-at-space):rect651(minX+at+space,minZ,w-at-space,h);
  this.#push('street',{...p,rect:street,floor,horizontal});
  for(const rect of r.bool()?[first,second]:[second,first])this.#push('basePart_outdoors',{...p,rect});
 }
 #leafDecorated(p:Params651):void {
  const w=width651(p.rect),h=height651(p.rect),rules:('street'|'inner')[]=[];if(w>=3&&h>=3)rules.push('street');if(w<=15&&h<=15&&w>5&&h>5)rules.push('inner');
  const rule=this.#r.weighted(rules,()=>1),r=this.#r;
  if(rule==='street'){this.#push('edgeStreet',{...p,floor:p.pathway??this.#basicFloor()});this.#push('basePart_outdoors_leaf',{...p,rect:contract651(p.rect,1)});}
  else if(rule==='inner'){const nw=r.inclusive(5,w-1),nh=r.inclusive(5,h-1),dx=r.inclusive(0,w-nw),dz=r.inclusive(0,h-nh);this.#push('basePart_outdoors_leaf',{...p,rect:rect651(p.rect.minX+dx,p.rect.minZ+dz,nw,nh)});}
 }
 #outdoorsLeaf(p:Params651):void {
  const C=SETTLEMENT_CORE_651,w=width651(p.rect),h=height651(p.rect),count=this.#counts,built=count.buildings>=C.minBuildings,emptied=count.emptyNodes>=this.#minEmptyNodes,share=this.#share(p.rect);
  const rules:(keyof typeof C.outdoorsLeaf)[]=[];if(built)rules.push('empty');
  const crop=built&&emptied&&this.#coverage.farm+share<C.maxCoverage.farm&&w<=15&&h<=15?this.#cropFor(p.rect):undefined;if(crop)rules.push('farm');
  const plants=built&&emptied&&this.#coverage.powerPlant+share<C.maxCoverage.powerPlant&&this.tech>=4&&w<=13&&h<=13?this.#powerPlants(p.rect):[];if(plants.length)rules.push('powerPlant');
  if(w>=4&&h>=4&&(emptied||!built))rules.push('building');
  const rule=this.#r.weighted(rules,k=>C.outdoorsLeaf[k]);
  if(rule==='empty')count.emptyNodes++;
  else if(rule==='farm'){this.#push('farm',{...p,plant:crop!});this.#coverage.farm+=share;count.farms++;}
  else if(rule==='powerPlant'){const thing=this.#r.element(plants);this.#push('refuel',p);this.#push('fillWithThings',{...p,thing,padding:p.padding??Math.max(5-size651(thing)[0],1)});this.#coverage.powerPlant+=share;count.powerPlants++;}
  else if(rule==='building'){this.#push('basePart_indoors',{...p,wall:p.wall??this.#wallStuff,floor:p.floor??this.#basicFloor(true)});count.buildings++;}
 }
 #powerPlants(rect:Rect651):StructureKind[] {
  const w=width651(rect),h=height651(rect),out:StructureKind[]=[];
  if(w>=4&&h>=4){let open=0;for(const c of this.map.cells(rect))if(!this.map.roof[c])open++;if(open/area651(rect)>=.5)out.push('solar-generator');}
  if(w>=2&&h>=2)out.push('wood-generator');return out;
 }
 #indoorsSplit(p:Params651):void {
  const w=width651(p.rect),h=height651(p.rect),r=this.#r,{minX,minZ}=p.rect;if(w<9&&h<9)return;
  if(r.bool()&&h>=9||w<9){const n=r.inclusive(4,h-5);this.#push('basePart_indoors',{...p,rect:rect651(minX,minZ,w,n+1)});this.#push('basePart_indoors',{...p,rect:rect651(minX,minZ+n,w,h-n)});}
  else{const n=r.inclusive(4,w-5);this.#push('basePart_indoors',{...p,rect:rect651(minX,minZ,n+1,h)});this.#push('basePart_indoors',{...p,rect:rect651(minX+n,minZ,w-n,h)});}
 }
 #indoorsLeaf(p:Params651):void {
  const C=SETTLEMENT_CORE_651,w=width651(p.rect),h=height651(p.rect),count=this.#counts,housed=count.barracks>=C.minBarracks,share=this.#share(p.rect),rules:(keyof typeof C.indoorsLeaf)[]=[];
  if(w>=3&&h>=3)rules.push('barracks');
  if(housed&&w>=4&&h>=4&&this.tech>=3&&this.#coverage.brewery+share<C.maxCoverage.brewery)rules.push('brewery');
  if(housed&&w>=5&&h>=5)rules.push('diningRoom');
  if(housed&&w>=4&&h>=4&&this.tech>=4&&this.#coverage.batteryRoom+share<C.maxCoverage.batteryRoom)rules.push('batteryRoom');
  const rule=this.#r.weighted(rules,k=>C.indoorsLeaf[k]);if(!rule)return;
  const inside={...p,rect:contract651(p.rect,1)};
  this.#push('doors',p);
  if(rule==='barracks'){count.barracks++;this.#push('interior_barracks',inside);}
  else if(rule==='brewery'){count.breweries++;this.#coverage.brewery+=share;this.#push('interior_brewery',inside);}
  else if(rule==='diningRoom'){count.diningRooms++;this.#push('interior_diningRoom',inside);}
  else{count.batteryRooms++;this.#coverage.batteryRoom+=share;this.#push('interior_batteryRoom',inside);}
  this.#push('emptyRoom',p);
 }

 // --- shells of rooms, streets, doors --------------------------------------
 #emptyRoom(p:Params651):void {
  const wall=p.wall??this.#wallStuff;
  this.#push('roof',p);this.#push('edgeWalls',{...p,wall});this.#push('floor',{...p,floor:p.floor??plainFloor(wall)});this.#push('clear',p);
 }
 #causesStreet(x:number,z:number,floor:FloorKind):boolean {
  if(!this.map.inBounds(x,z))return false;const c=this.map.index(x,z);return !!this.map.wall(c)||this.map.door(c)||this.map.tiles[c]!.floor===floor;
 }
 #street(p:Params651):void {
  const {rect}=p,horizontal=p.horizontal??width651(rect)>=height651(rect),width=horizontal?height651(rect):width651(rect),length=horizontal?width651(rect):height651(rect),floor=p.floor??this.#basicFloor();
  const on=Array.from({length},(_,i)=>horizontal?this.#causesStreet(rect.minX+i,rect.minZ-1,floor)&&this.#causesStreet(rect.minX+i,rect.maxZ+1,floor):this.#causesStreet(rect.minX-1,rect.minZ+i,floor)&&this.#causesStreet(rect.maxX+1,rect.minZ+i,floor));
  let last=-1;for(let i=0;i<length;i++){if(on[i]){last=i;continue;}if(last<0||i-last>width)continue;for(let j=i+1;j<i+width+1&&j<length;j++)if(on[j]){on[i]=true;break;}}
  for(let i=0;i<length;i++)if(on[i]){let after=0,before=0;for(let j=i;j<length&&on[j];j++)after++;for(let j=i;j>=0&&on[j];j--)before++;if(before+after-1<width)on[i]=false;}
  for(let z=rect.minZ;z<=rect.maxZ;z++)for(let x=rect.minX;x<=rect.maxX;x++)if(on[horizontal?x-rect.minX:z-rect.minZ])this.map.setFloor(this.map.index(x,z),floor);
 }
 #edgeStreet(p:Params651):void {
  const {rect}=p,w=width651(rect),h=height651(rect),floor=p.floor??this.#basicFloor();
  this.#push('street',{...p,rect:rect651(rect.minX,rect.minZ,w,1),floor,horizontal:true});
  if(h>1)this.#push('street',{...p,rect:rect651(rect.minX,rect.maxZ,w,1),floor,horizontal:true});
  this.#push('street',{...p,rect:rect651(rect.minX,rect.minZ,1,h),floor,horizontal:false});
  if(w>1)this.#push('street',{...p,rect:rect651(rect.maxX,rect.minZ,1,h),floor,horizontal:false});
 }
 #passThrough(x:number,z:number):boolean{if(!this.map.inBounds(x,z))return false;const c=this.map.index(x,z);return this.map.standable(c)&&!this.map.edifice(c);}
 #extraDoor(p:Params651):void {
  const {rect}=p,r=this.#r,doors=edgeCells651(rect).filter(c=>this.map.door(this.map.index(c.x,c.z)));let best:Cell|undefined,distance=-1;
  for(const dir of [0,1,2,3] as const){
   if(sideCells651(rect,dir).some(c=>this.map.door(this.map.index(c.x,c.z))))continue;
   for(let i=0;i<2;i++){
    const vertical=dir===0||dir===2;if((vertical?width651(rect):height651(rect))<=2)continue;
    const line=dir===0?rect.maxZ:dir===2?rect.minZ:dir===1?rect.maxX:rect.minX;
    const n=vertical?r.where(rect.minX+1,rect.maxX-1,x=>this.#passThrough(x,line+1)&&this.#passThrough(x,line-1)):r.where(rect.minZ+1,rect.maxZ-1,z=>this.#passThrough(line+1,z)&&this.#passThrough(line-1,z));
    if(n===undefined)continue;const found=vertical?{x:n,z:line}:{x:line,z:n};
    const near=doors.length?Math.min(...doors.map(d=>Math.abs(d.x-found.x)+Math.abs(d.z-found.z))):Infinity;
    if(!best||near>distance){best=found;distance=near;if(near===Infinity)break;}
   }
  }
  if(best)this.#placeDoor(this.map.index(best.x,best.z),p.wall??this.map.wall(this.map.index(best.x,best.z))?.material??this.#wallStuff);
 }
 #placeDoor(c:number,stuff:ConstructionMaterial):void{const x=c%this.map.width;this.map.spawn('door',x,(c-x)/this.map.width,0,stuff);}
 #ensureCanReachMapEdge(p:Params651):void {
  const m=this.map,cells=this.#r.shuffle([...m.cells(p.rect)]);
  const wallOrRock=(c:number)=>m.rock(c)||!!m.wall(c);
  for(const loose of [false,true]){
   const can=(c:number)=>wallOrRock(c)||(loose||m.standable(c)&&!m.edifice(c))&&!m.impassable(c),visited=new Set<number>();
   for(const start of cells){
    if(!can(start))continue;let id=m.district(start);if(id<0)continue;
    // A district is told apart by one of its cells: the ids change with the map.
    if([...visited].some(c=>m.district(c)===id))continue;visited.add(start);
    if(m.reachesEdge(start))continue;
    const parent=new Map<number,number>([[start,start]]),queue=[start];let found=-1;
    for(let head=0;head<queue.length&&found<0;head++){
     const c=queue[head]!;if(m.reachesEdge(c)){found=c;break;}
     const x=c%m.width;for(const next of [c+m.width,x<m.width-1?c+1:-1,c-m.width,x>0?c-1:-1])if(next>=0&&next<m.count&&!parent.has(next)&&can(next)){parent.set(next,c);queue.push(next);}
    }
    if(found<0)continue;
    let path:number[]=[];for(let c=found;;c=parent.get(c)!){path.push(c);if(c===start)break;}path.reverse();
    const touches=(c:number)=>{const x=c%m.width;return [c+m.width,x<m.width-1?c+1:-1,c-m.width,x>0?c-1:-1].some(n=>n>=0&&n<m.count&&m.district(n)===id);};
    while(path.length>=2&&touches(path[0]!)&&touches(path[1]!))path=path.slice(1);
    let first=-1,last=-1,firstStuff:ConstructionMaterial|undefined,lastStuff:ConstructionMaterial|undefined;
    for(const c of path)if(wallOrRock(c)){const stuff=m.wall(c)?.material;if(first<0){first=c;firstStuff=stuff;}last=c;lastStuff=stuff;m.destroyEdifice(c);}
    if(first>=0)this.#placeDoor(first,firstStuff??p.wall??this.#wallStuff);
    if(last>=0&&last!==first&&Math.abs(last%m.width-first%m.width)+Math.abs(Math.floor(last/m.width)-Math.floor(first/m.width))!==1)this.#placeDoor(last,lastStuff??p.wall??this.#wallStuff);
   }
  }
 }

 // --- furniture --------------------------------------------------------
 #barracks(p:Params651):void {
  const C=SETTLEMENT_CORE_651.cold,t=this.temperature;
  if(t>C.passiveCoolerAbove)this.#push('edgeThing',{...p,thing:'passive-cooler'});
  let lit=false;
  if(t<C.heaterBelow){const kind:StructureKind=this.tech>=4?'heater':t<C.campfireBelow?'campfire':'torch-lamp';lit=this.tech<4;for(let i=0;i<(t<C.secondHeaterBelow?2:1);i++)this.#push('edgeThing',{...p,thing:kind});}
  if(!lit)this.#push('indoorLighting',p);
  this.#push('fillWithBeds',p);
 }
 #brewery(p:Params651):void {
  if(this.temperature>SETTLEMENT_CORE_651.barrelMaxSafe)this.#push('edgeThing',{...p,thing:'passive-cooler'});
  if(this.temperature<SETTLEMENT_CORE_651.cold.brewHeaterBelow)this.#push('edgeThing',{...p,thing:this.tech<4?'campfire':'heater'});
  this.#push('addWortToFermentingBarrels',p);this.#push('fillWithThings',{...p,thing:'fermenting-barrel',rot:this.#r.bool()?0:1,padding:p.padding??1});
 }
 #diningRoom(p:Params651):void {
  this.#push('indoorLighting',p);this.#push('randomlyPlaceMealsOnTables',p);this.#push('placeChairsNearTables',p);
  for(let n=Math.max(this.#r.roundRandom(area651(p.rect)/SETTLEMENT_CORE_651.cellsPerTable),1);n>0;n--)this.#push('thing',{...p,thing:'table-square'});
 }
 #chairs(p:Params651):void {
  for(const table of this.#thingsIn(p.rect,'table-square')){
   const cells=table.cells.map(c=>({x:c%this.map.width,z:Math.floor(c/this.map.width)})),r={minX:Math.min(...cells.map(c=>c.x))-1,maxX:Math.max(...cells.map(c=>c.x))+1,minZ:Math.min(...cells.map(c=>c.z))-1,maxZ:Math.max(...cells.map(c=>c.z))+1};let placed=false;
   for(const {x,z} of this.#r.order(edgeCells651(r))){
    if((x===r.minX||x===r.maxX)&&(z===r.minZ||z===r.maxZ)||!contains651(p.rect,x,z)||!this.#passThrough(x,z)||placed&&this.#r.bool())continue;
    this.#push('thing',{...p,rect:rect651(x,z,1,1),thing:'dining-chair',rot:x===r.minX?1:x===r.maxX?3:z===r.minZ?0:2});placed=true;
   }
  }
 }
 #meals(p:Params651):void {
  const meal:ItemId=this.tech>2?'simple-meal':'pemmican';
  for(const c of this.map.cells(p.rect))if(this.map.edifice(c)?.kind==='table-square'&&this.#r.chance(SETTLEMENT_CORE_651.mealChance)){
   const amount=Math.max(1,Math.min(ITEM_DEFINITIONS[meal].stackLimit,Math.round(.9*this.#r.float(.9,1.1)/(meal==='pemmican'?.05:.9)))),x=c%this.map.width;
   this.#push('thing',{...p,rect:rect651(x,(c-x)/this.map.width,1,1),item:meal,stack:amount});
  }
 }
 #fillWithBeds(p:Params651):void {
  const m=this.map,thing:StructureKind=this.tech<3?(['bed','bedroll','sleeping-spot'] as const)[Math.min(2,Math.floor(this.#r.value()*3))]!:'bed',stuff=this.#cheapStuff(thing),sideways=this.#r.bool(),rot:Rot651=sideways?3:0;let count=0;
  for(const c of m.cells(p.rect)){
   const x=c%m.width,z=(c-x)/m.width;if(sideways?x%3||z%2:x%2||z%3)continue;
   const at=occupied651(thing,x,z,rot);if(!m.inBounds(at.minX,at.minZ)||!m.inBounds(at.maxX,at.maxZ)||[...m.cells(at)].some(n=>m.edifice(n))||m.doorAdjacent(at))continue;
   this.#push('bed',{...p,rect:at,thing,...stuff!==undefined?{stuff}:{stuff:undefined as never},rot});if(++count>=(p.beds??Infinity))break;
  }
 }
 #fillWithThings(p:Params651):void {
  const thing=p.thing!,rot=p.rot??0,[w,h]=rotatedSize651(thing,rot),gap=Math.max(0,p.padding??0);if(width651(p.rect)<w||height651(p.rect)<h)return;
  for(let x=p.rect.minX;x<=p.rect.maxX-w+1;x+=w+gap)for(let z=p.rect.minZ;z<=p.rect.maxZ-h+1;z+=h+gap)this.#push('thing',{...p,rect:rect651(x,z,w,h),thing,rot});
  this.#push('clear',p);
 }
 /** SymbolResolver_SingleThing. */
 #thing(p:Params651):void {
  const m=this.map,r=this.#r;
  if(p.item){
   const at=r.cellInside(p.rect,(x,z)=>{const c=m.index(x,z);return !m.hasItem(c)&&m.takesItem(c)&&(m.standable(c)||m.edifice(c)?.kind==='table-square');});
   if(at)m.items.set(m.index(at.x,at.z),{item:p.item,quantity:Math.max(1,p.stack??1)});return;
  }
  const kind=p.thing!,stuff=p.stuff??this.#cheapStuff(kind),cells=[...m.cells(p.rect)].map(c=>({x:c%m.width,z:Math.floor(c/m.width)}));
  const inside=(o:Rect651)=>o.minX>=p.rect.minX&&o.maxX<=p.rect.maxX&&o.minZ>=p.rect.minZ&&o.maxZ<=p.rect.maxZ;
  const free=(x:number,z:number,rot:Rot651,o:Rect651)=>{for(const c of m.cells(o))if(!m.standable(c)||m.edifice(c))return false;const i=interaction651(kind,x,z,rot);return !i||m.inBounds(i.x,i.z)&&m.standable(m.index(i.x,i.z));};
  const find=(rot:Rot651):{x:number;z:number;wipe:boolean}|undefined=>{
   for(const pass of [0,1,2,3])for(const c of r.order(cells)){
    const o=occupied651(kind,c.x,c.z,rot);if(!inside(o))continue;
    if(pass<3&&!free(c.x,c.z,rot,o)||pass<2&&m.doorAdjacent(o)||pass===0&&!m.supportsAll(o,kind,stuff))continue;
    return {...c,wipe:pass===3};
   }return;
  };
  const rots:Rot651[]=p.rot!==undefined?[p.rot]:!rotatable651(kind)?[0]:r.shuffle([0,2,3,1] as Rot651[]);let best:{x:number;z:number;wipe:boolean}|undefined,rot:Rot651=rots[0]!;
  for(const turn of rots){const at=find(turn);if(at&&(!best||best.wipe&&!at.wipe)){best=at;rot=turn;}if(best&&!best.wipe)break;}
  // Core still places a thing that does not fit, over whatever is there; in
  // our rects that only concerns a bed (skipped) and never a lone 1x1 cell.
  if(!best||best.wipe&&p.skipIfWipe)return;
  m.spawn(kind,best.x,best.z,rot,stuff,QUALITY.has(kind)?{quality:this.#quality()}:{});
 }
 /** CellRect.TryFindRandomInnerRectTouchingEdge. */
 #innerTouchingEdge(rect:Rect651,w:number,h:number,valid:(r:Rect651)=>boolean):Rect651|undefined {
  if(width651(rect)<w||height651(rect)<h)return;
  const ok=edgeCells651({minX:rect.minX,minZ:rect.minZ,maxX:rect.maxX-w+1,maxZ:rect.maxZ-h+1}).map(c=>rect651(c.x,c.z,w,h)).filter(valid);return ok.length?this.#r.element(ok):undefined;
 }
 #edgeThing(p:Params651):void {
  const m=this.map,r=this.#r,kind=p.thing!,rots:Rot651[]=p.rot!==undefined?[p.rot]:!rotatable651(kind)?[0]:r.shuffle([0,1,2,3] as Rot651[]),stuff=p.stuff??this.#cheapStuff(kind);
  for(const rot of rots){
   const [w,h]=rotatedSize651(kind,rot);
   const base=(o:Rect651)=>{for(const c of m.cells(o))if(!m.standable(c)||m.edifice(c))return false;return !p.mustReach||m.reachesEdge(m.index(o.minX+Math.floor(width651(o)/2),o.minZ+Math.floor(height651(o)/2)));};
   const once=()=>this.#innerTouchingEdge(p.rect,w,h,o=>base(o)&&!m.doorAdjacent(o)&&m.supportsAll(o,kind,stuff))??this.#innerTouchingEdge(p.rect,w,h,o=>base(o)&&!m.doorAdjacent(o))??this.#innerTouchingEdge(p.rect,w,h,base);
   let at:Rect651|undefined;
   if(p.avoid){
    const others=edgeCells651(p.rect).filter(c=>m.edifice(m.index(c.x,c.z))?.kind===kind);let far=-1;
    for(let i=0;i<4;i++){const o=once();if(!o)continue;const d=others.length?Math.min(...others.map(c=>(c.x-o.minX)**2+(c.z-o.minZ)**2)):Infinity;if(!at||d>far){at=o;far=d;if(d===Infinity)break;}}
   }else at=once();
   if(at)return this.#push('thing',{...p,rect:at,thing:kind,rot});
  }
 }

 // --- farms ------------------------------------------------------------
 #cropFor(rect:Rect651):CropKind|undefined {
  let least=Infinity;for(const c of this.map.cells(rect)){const f=this.map.fertility(c);if(f>0)least=Math.min(least,f);}
  if(least===Infinity||this.temperature<0||this.temperature>58)return;
  const all=FARM_CROPS.filter(k=>(PLANT_DEFINITIONS[k].minFertility??0)<=least);return all.length?this.#r.element(all):undefined;
 }
 #farm(p:Params651):void {
  const plant=p.plant??this.#cropFor(p.rect);if(!plant)return;const {rect}=p,w=width651(rect),h=height651(rect),r=this.#r;
  if(w>=7&&h>=7&&(w>12||h>12||r.bool())){
   const store=rect651(rect.maxX-3,rect.maxZ-3,4,4),item=cropProduct(plant)! as ItemId,limit=ITEM_DEFINITIONS[item].stackLimit;
   for(let n=r.inclusive(2,3);n>0;n--)this.#push('thing',{...p,rect:contract651(store,1),item,stack:r.inclusive(Math.min(10,limit),Math.min(50,limit))});
   this.#push('ensureCanReachMapEdge',{...p,rect:store});this.#push('emptyRoom',{...p,rect:store});
  }
  this.#push('cultivatedPlants',{...p,plant});
 }
 #cultivate(p:Params651):void {
  const plant=p.plant!,definition=PLANT_DEFINITIONS[plant],growth=this.#r.float(.2,1),age=this.#r.value(),m=this.map;
  for(const c of m.cells(p.rect))if(!m.rock(c)&&!m.impassable(c)&&m.fertility(c)>0&&m.fertility(c)>=(definition.minFertility??0)){m.clearCell(c);m.plants.set(c,{kind:plant,growth,age});}
 }

 // --- edge defences and people ---------------------------------------------
 #edgeDefenseSymbol(p:Params651):void {
  const C=SETTLEMENT_CORE_651,width=Math.max(1,Math.min(p.defense!,Math.floor(Math.min(width651(p.rect),height651(p.rect))/2))),edge=edgeCellCount651(p.rect),armed=this.tech>=4;
  const turrets=armed&&width>1?Math.trunc(edge/C.cellsPerTurret):0,mortars=armed&&width>2?Math.trunc(edge/C.cellsPerMortar):0,twice=width>3||width===3&&!mortars;
  for(let j=0,rect=p.rect;j<width;j++,rect=contract651(rect,1))if(j%2===0){this.#push('edgeSandbags',{...p,rect});if(!twice)break;}
  for(let i=0;i<mortars;i++)this.#push('edgeMannedMortar',{...p,rect:width>3?contract651(p.rect,1):p.rect});
  for(let i=0;i<turrets;i++)this.#push('edgeThing',{...p,rect:width===1?p.rect:contract651(p.rect,1),thing:'mini-turret',avoid:true});
 }
 #edgeSandbags(p:Params651):void {
  const C=SETTLEMENT_CORE_651,m=this.map,r=this.#r,total=edgeCellCount651(p.rect);let line=0,gap=0,index=-1;
  if(total<(C.sandbagLine[1]+C.sandbagGap[1])*2)line=total;else if(r.bool())line=r.inclusive(...C.sandbagLine);else gap=r.inclusive(...C.sandbagGap);
  for(const {x,z} of edgeCells651(p.rect)){
   index++;
   if(gap>0){gap--;if(gap===0){if(index===total-2)gap=1;else line=r.inclusive(...C.sandbagLine);}continue;}
   const c=m.index(x,z);if(!m.standable(c)||m.roof[c]||!m.supports(c,'sandbags','cloth')||m.edifice(c)||m.hasItem(c))continue;
   if(line>0){line--;if(line===0)gap=r.inclusive(...C.sandbagGap);}
   m.spawn('sandbags',x,z,0,'cloth');
  }
 }
 #edgeMannedMortar(p:Params651):void {
  const m=this.map,free=(o:Rect651)=>{for(const c of m.cells(o))if(!m.standable(c)||m.edifice(c))return false;return true;},{rect}=p;
  const at=this.#innerTouchingEdge(rect,3,3,o=>free(o)&&m.supportsAll(o,'mortar','steel'))??this.#innerTouchingEdge(rect,3,3,free);
  if(at)this.#push('mannedMortar',{...p,rect:at,rot:at.minX===rect.minX?3:at.maxX===rect.maxX?1:at.minZ===rect.minZ?2:0});
 }
 #mannedMortar(p:Params651):void {
  const m=this.map,r=this.#r,rot=p.rot!,{rect}=p;if([...m.cells(rect)].filter(c=>m.standable(c)).length<2)return;
  const touches=(o:Rect651)=>rot===0?o.maxZ===rect.maxZ:rot===2?o.minZ===rect.minZ:rot===3?o.minX===rect.minX:o.maxX===rect.maxX;
  const at=r.cellInside(rect,(x,z)=>{const o=occupied651('mortar',x,z,rot),i=interaction651('mortar',x,z,rot)!;return m.inBounds(i.x,i.z)&&m.standable(m.index(i.x,i.z))&&o.minX>=rect.minX&&o.maxX<=rect.maxX&&o.minZ>=rect.minZ&&o.maxZ<=rect.maxZ&&touches(o);});
  if(!at)return;
  const post=interaction651('mortar',at.x,at.z,rot)!,thing=m.spawn('mortar',at.x,at.z,rot,'steel');if(!thing)return;
  this.#crews.push({mortar:thing,cell:m.index(post.x,post.z)});
  this.#push('thing',{...p,thing:undefined as never,item:r.element(['shell-high-explosive','shell-incendiary'] as const),stack:r.inclusive(...SETTLEMENT_CORE_651.shells)});
 }
 #pawnGroup(p:Params651):void {
  const m=this.map,taken=new Set(this.#crews.map(c=>c.cell));
  for(let i=0;i<this.people;i++){
   const at=this.#r.cellInside(p.rect,(x,z)=>{const c=m.index(x,z);return m.standable(c)&&m.reachesEdge(c)&&!taken.has(c);});if(!at)break;
   const c=m.index(at.x,at.z);taken.add(c);this.#groupCells.push(c);
  }
 }
 #outdoorLighting(p:Params651):void {
  const m=this.map,r=this.#r,lamp:StructureKind=this.tech<4?'torch-lamp':'standing-lamp',glowers:{x:number;z:number;radius:number}[]=[],seen=new Set<BaseThing651>();
  const wide=m.clip({minX:p.rect.minX-4,minZ:p.rect.minZ-4,maxX:p.rect.maxX+4,maxZ:p.rect.maxZ+4});
  for(const c of m.cells(wide)){const t=m.edifice(c),radius=t&&glowRadius651(t.kind);if(!t||!radius||seen.has(t)||!m.outdoors(c))continue;seen.add(t);glowers.push({x:t.x,z:t.z,radius});}
  for(let i=0;i<Math.floor(area651(p.rect)/4);i++){
   const x=r.inclusive(p.rect.minX,p.rect.maxX),z=r.inclusive(p.rect.minZ,p.rect.maxZ),c=m.index(x,z);
   if(!m.standable(c)||m.hasItem(c)||m.edifice(c)||this.#crews.some(k=>k.cell===c)||!m.outdoors(c)||glowers.some(g=>(g.x-x)**2+(g.z-z)**2<=(g.radius+2)**2)||m.doorAdjacent(rect651(x,z,1,1)))continue;
   m.spawn(lamp,x,z,0,this.#cheapStuff(lamp));glowers.push({x,z,radius:glowRadius651(lamp)!});
  }
 }
 #firefoam(p:Params651):void {
  const m=this.map,at=this.#r.cellInside(p.rect,(x,z)=>{const c=m.index(x,z);return m.standable(c)&&!m.doorAdjacent(rect651(x,z,1,1))&&!m.hasItem(c)&&!m.edifice(c);});
  if(at)m.spawn('firefoam-popper',at.x,at.z,0,'steel');
 }
}
/** Every kind a settlement can hold must have its Core physics. */
export const settlementKinds651=():StructureKind[]=>(['wall','door','bed','bedroll','sleeping-spot','table-square','dining-chair','torch-lamp','standing-lamp','heater','campfire','passive-cooler','fermenting-barrel','battery','solar-generator','wood-generator','firefoam-popper','sandbags','mini-turret','mortar','power-conduit'] as const).filter(kind=>!!START_STRUCTURE_PHYSICS_256[kind]);
