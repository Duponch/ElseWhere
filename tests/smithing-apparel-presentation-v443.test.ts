import {expect,test} from 'vitest';
import {Color} from 'three/webgpu';
import {createWorld} from '../src/sim/engine';
import {APPAREL,newApparelState} from '../src/sim/apparel-rules';
import {SMITHING_APPAREL_ITEMS267,ARMOR_STUFFS267,WAR_MASK_403} from '../src/sim/smithing-apparel-267';
import {appearanceOf} from '../src/sim/pawn-appearance';
import {apparelAppearance,SIMPLE_HELMET_ITEMS267} from '../src/render/character-apparel';
import {pawnGeometry,PLATE_ARMOR_DYE,SIMPLE_HELMET_DYE,FLAK_HELMET_DYE,RECON_ARMOR_DYE,TUQUE_DYE} from '../src/render/pawn-geometry';
import {PawnLayer,packPawnPigment} from '../src/render/PawnLayer';
import {ITEM_VISUAL_IDS,itemCargoKind} from '../src/render/item-presentation';
import {readHumanPartUnion} from '../src/render/origami/actor-part-union';
import {portraitDataUrl} from '../src/ui/pawn-portrait';
import type {MaterialPile} from '../src/sim/types';
import type {ApparelItem} from '../src/sim/apparel-rules';
import {HUMAN_RIG_VERTICES,PLATE_ARMOR_VERTICES,HUMAN_LAYER_VERTICES} from './scenarios/human-rig-counts';

const piece=(id:number,pawnId:number,item:ApparelItem):MaterialPile=>({id,item,kind:'apparel',quantity:1,owner:{type:'apparel',pawnId},apparel:newApparelState(item)});

test('an open shell retains a genuine Middle vest and independent shirt, shell and trouser pigments',()=>{
 const w=createWorld(443,32,32),pawn=w.pawns[0]!;w.pawns=[pawn];
 const items=['plainleather-shirt','flak-vest','foxfur-duster','bluefur-pants'] as const;
 w.piles=items.map(item=>piece(w.nextId++,pawn.id,item));
 const layer=new PawnLayer();
 try{
  layer.update(w,1,true);
  const g=layer.feedbackSource!,equipped=g.getAttribute('aEquipment'),tint=g.getAttribute('aTint');
  expect(equipped.getY(0)).toBe(3);
  expect(Math.floor(equipped.getZ(0))%2).toBe(1);
  expect([tint.getX(0),tint.getY(0),tint.getZ(0)]).toEqual([items[0],items[2],items[3]].map(item=>packPawnPigment(new Color(APPAREL[item].color))));
  const union=readHumanPartUnion(g,1);
  expect(union.reliable).toBe(true);
  const traits=g.getAttribute('pawnRigTraits');
  const selected=Array.from(g.index!.array.slice(0,g.drawRange.count));
  expect(selected.some(vertex=>traits.getY(vertex)===-2)).toBe(true);
  expect(apparelAppearance([piece(100,1,'cloth-parka'),piece(101,1,'flak-vest')]).vest).toBe(false);
  expect(apparelAppearance([piece(100,1,'cloth-jacket')])).toMatchObject({silhouette:4,jacket:true});
 }finally{layer.dispose();}
});

test('all worn plate and simple helmet variants keep material pigment and distinct original silhouettes',()=>{
 const solidArmor=SMITHING_APPAREL_ITEMS267.filter(item=>item!==WAR_MASK_403);
 for(const item of solidArmor){const look=apparelAppearance([piece(10,1,item)]);
  if(item.endsWith('-plate-armor'))expect(look).toMatchObject({plateArmor:true,silhouette:6,color:APPAREL[item].color,vest:false,helmet:false});
  else expect(look).toMatchObject({simpleHelmet:true,helmet:true,reconHelmet:false,tuque:0,simpleHelmetColor:APPAREL[item].color,simpleHelmetMaterial:SIMPLE_HELMET_ITEMS267.indexOf(item as typeof SIMPLE_HELMET_ITEMS267[number])+1});
  expect(itemCargoKind(item)).toBeGreaterThanOrEqual(200);
 }
 const armorKinds=solidArmor.map(itemCargoKind);
 expect(new Set(armorKinds).size).toBe(armorKinds.length);
 const originalEquipment=['flak-helmet','recon-helmet','recon-armor','cloth-tuque','muffalo-wool-tuque'] as const;
 expect(new Set(originalEquipment.map(itemCargoKind)).size).toBe(originalEquipment.length);
 // The live cargo catalogue collapses only its declared model aliases.
 const residents=new Set(ITEM_VISUAL_IDS.map(itemCargoKind));
 expect(residents.size).toBe(ITEM_VISUAL_IDS.length);
 for(const item of Object.keys(APPAREL) as ApparelItem[])expect(residents.has(itemCargoKind(item)),item).toBe(true);
});

test('the war mask uses the common face rig without admitting plate and helmet geometry',()=>{
 const w=createWorld(443,32,32),pawn=w.pawns[0]!,layer=new PawnLayer();
 w.pawns=[pawn];w.piles=[];
 try{
  layer.update(w,1,true);const common=layer.feedbackSource!;
  const mask=piece(w.nextId++,pawn.id,WAR_MASK_403);w.piles=[mask];
  expect(apparelAppearance([mask])).toMatchObject({maskColor:APPAREL[WAR_MASK_403].color,helmet:false,plateArmor:false});
  layer.update(w,1,false);
  expect(layer.feedbackSource).toBe(common);
  expect(itemCargoKind(WAR_MASK_403)).toBe(itemCargoKind('cloth-tuque'));
 }finally{layer.dispose();}
});

test('plate limbs and open simple helmet share the existing rigid bones, finite normals and index buffer',()=>{
 const g=pawnGeometry(true);try{const pos=g.getAttribute('position'),normal=g.getAttribute('normal'),dye=g.getAttribute('dye'),bone=g.getAttribute('boneId'),pivot=g.getAttribute('bindPivot');
  expect(pos.count).toBe(HUMAN_RIG_VERTICES.smithing);expect(normal.count).toBe(pos.count);expect(pivot.count).toBe(pos.count);
  const plates=new Set<number>();let plateCount=0,helmetCount=0,flak=0,recon=0,tuque=0;
  for(let i=0;i<pos.count;i++){for(const v of [pos.getX(i),pos.getY(i),pos.getZ(i),normal.getX(i),normal.getY(i),normal.getZ(i)])expect(Number.isFinite(v)).toBe(true);
   if(dye.getX(i)===PLATE_ARMOR_DYE){plateCount++;plates.add(bone.getX(i));}
   if(dye.getX(i)===SIMPLE_HELMET_DYE){helmetCount++;expect(bone.getX(i)).toBe(1);expect(pivot.getY(i)).toBeCloseTo(1.04,6);expect(pos.getY(i)).toBeGreaterThan(1.28);}
   if(dye.getX(i)===FLAK_HELMET_DYE)flak++;if(dye.getX(i)===RECON_ARMOR_DYE)recon++;if(dye.getX(i)===TUQUE_DYE)tuque++;
  }
  expect(plateCount).toBe(PLATE_ARMOR_VERTICES);expect(helmetCount).toBe(72);expect([...plates].sort()).toEqual([0,2,3,4,5,6,7]);expect(flak).toBeGreaterThan(60);expect(recon).toBeGreaterThan(100);expect(tuque).toBe(72);
  expect(g.index).not.toBeNull();for(const i of g.index!.array)expect(i).toBeLessThan(pos.count);
 }finally{g.dispose();}
});

test('confirmed actor projection keeps silhouette and headgear codes with the real helmet pigment',()=>{
 // Prepared publication fixture, no claim of a played manufacture/equip job.
 const w=createWorld(443,32,32),pawn=w.pawns[0]!;w.pawns=[pawn];w.piles=[];const layer=new PawnLayer();
 try{
  for(const item of SIMPLE_HELMET_ITEMS267){
   const plate=item.replace('-simple-helmet','-plate-armor') as ApparelItem;w.piles=[piece(w.nextId++,pawn.id,plate),piece(w.nextId++,pawn.id,item)];const before=structuredClone(w);
   layer.update(w,1,true);const g=layer.feedbackSource!,a=g.getAttribute('aEquipment');expect(a.itemSize).toBe(4);expect(a.getY(0)).toBe(6);expect(a.getZ(0)).toBe(10);expect(a.getW(0)).toBe(packPawnPigment(new Color(APPAREL[item].color)));expect(w).toEqual(before);
  }
  for(const [item,code]of [['flak-helmet',2],['recon-helmet',4],['cloth-tuque',6],['muffalo-wool-tuque',8]] as const){w.piles=[piece(w.nextId++,pawn.id,item)];layer.update(w,1,true);expect(layer.feedbackSource!.getAttribute('aEquipment').getZ(0)).toBe(code);}
  w.piles=[piece(w.nextId++,pawn.id,'flak-vest'),piece(w.nextId++,pawn.id,'plasteel-flak-helmet')];layer.update(w,1,true);const old=layer.feedbackSource!.getAttribute('aEquipment');expect(old.getZ(0)).toBe(3);expect(old.getW(0)).toBe(packPawnPigment(new Color(APPAREL['plasteel-flak-helmet'].color)));
 }finally{layer.dispose();}
});

test('an unarmored colony retains its common mesh and first worn armor extends it once without replacing shared trajectories or materials',()=>{
 const w=createWorld(443,32,32),pawn=w.pawns[0]!;w.pawns=[pawn];w.piles=[];const layer=new PawnLayer();let retiredDisposals=0;
 try{
  layer.update(w,1,true);const previous=layer.feedbackSource!;expect(previous.getAttribute('position').count).toBe(HUMAN_LAYER_VERTICES.ordinary);previous.addEventListener('dispose',()=>retiredDisposals++);
  const actor=layer.group.children.find(node=>node.name==='Colonists — procedural eight-bone GPU rig')!;
  const material=(actor as import('three/webgpu').Mesh).material,count=layer.group.children.length;
  const shared=['aFrom','aTo','aMotion','aCargo','aTravel','aEquipment','aSkin','aShape','aFire'];
  const attributes=new Map(shared.map(name=>[name,previous.getAttribute(name)]));
  // Ground/inventory armor does not expand a worn-person model.
  const plate=piece(w.nextId++,pawn.id,'wood-plate-armor');plate.owner={type:'ground',x:pawn.x,z:pawn.z};w.piles=[plate];layer.update(w,1,false);expect(layer.feedbackSource).toBe(previous);
  plate.owner={type:'apparel',pawnId:pawn.id};layer.update(w,1,false);const extended=layer.feedbackSource!;
  expect(extended).not.toBe(previous);expect(extended.getAttribute('position').count).toBe(HUMAN_LAYER_VERTICES.smithing);expect(extended.instanceCount).toBe(1);expect(retiredDisposals).toBe(0);
  for(const name of shared)expect(extended.getAttribute(name),name).toBe(attributes.get(name));
  expect(layer.group.children).toHaveLength(count);expect((actor as import('three/webgpu').Mesh).material).toBe(material);
  w.piles=[];layer.update(w,1,false);layer.update(w,1,true);expect(layer.feedbackSource).toBe(extended);expect(retiredDisposals).toBe(0);
 }finally{layer.dispose();}
 expect(retiredDisposals).toBe(1);
});

test('portraits project the same new geometry and material colors while preserving the visible face',()=>{
 const w=createWorld(443,32,32),pawn=w.pawns[0]!,identity=appearanceOf(pawn,w.seed);const portraits:string[]=[];
 const bare=decodeURIComponent(portraitDataUrl(identity,apparelAppearance()).split(',')[1]!);expect(bare).not.toContain('data-plate-armor');expect(bare).not.toContain('data-simple-helmet');
 for(const stuff of ARMOR_STUFFS267){const items:ApparelItem[]=[`${stuff}-plate-armor`];if(stuff!=='wood')items.push(`${stuff}-simple-helmet`);
  const look=apparelAppearance(items.map((item,i)=>piece(i+100,pawn.id,item))),svg=decodeURIComponent(portraitDataUrl(identity,look).split(',')[1]!);expect(svg).toContain('data-source="pawn-geometry"');expect(svg).toContain('data-plate-armor="true"');expect(svg).toContain('data-recon-helmet="false"');expect(svg).not.toBe(bare);expect(svg).not.toContain('NaN');
  if(stuff!=='wood'){expect(svg).toContain('data-simple-helmet="true"');expect(svg).toContain(`data-helmet-color="#${APPAREL[`${stuff}-simple-helmet`].color.toString(16).padStart(6,'0')}"`);}
  portraits.push(svg);
 }
 expect(new Set(portraits).size).toBe(6);
});
