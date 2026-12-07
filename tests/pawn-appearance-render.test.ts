import {test,expect} from 'vitest';
import * as THREE from 'three/webgpu';
import {PawnLayer} from '../src/render/PawnLayer';
import {pawnGeometry,PAWN_EYE_OPEN,PAWN_EYE_CLOSED,PAWN_EYE_CROSS} from '../src/render/pawn-geometry';
import {createWorld} from '../src/sim/index';
import {startingPawn} from '../src/sim/starting-pawns';
import {appearanceOf,HAIR_STYLES} from '../src/sim/pawn-appearance';
import {appearanceShape} from '../src/render/pawn-appearance-shape';
import {HAIR_PARTS,BEARD_PARTS,HAIR_MASKS} from '../src/render/pawn-appearance-shape';
import {portraitDataUrl,portraitExpressionOf,portraitCacheSize} from '../src/ui/pawn-portrait';
import {apparelAppearance,OPEN_HEADGEAR_HAIR,visibleHairMask} from '../src/render/character-apparel';
import {HUMAN_REFERENCE_SCALE,origamiHumanParts} from '../src/render/origami/human-geometry';
import {HUMAN_CHEST_PEAK_X,HUMAN_CHEST_RISE,HUMAN_CHEST_STEPS,HUMAN_CHEST_Y,fitHumanBindPoint,humanTorsoFraction} from '../src/render/human-bind-fit';
import {HumanModels} from '../src/render/models/HumanModels';
import {assertHalfUvFaceStrokeHeaders} from '../src/render/surfaces/FaceStrokeTable';
import {humanHairFitTag} from '../src/render/human-headgear-fit';
import {BODY_PROPORTIONS} from '../src/render/pawn-appearance-shape';

test('resident appearance survives actor growth, reordering and restored legacy identity without mutating gameplay',()=>{
  const world=createWorld(42,32,32),layer=new PawnLayer();
  const old=world.pawns[0]!;delete old.appearance;
  const before=JSON.stringify(world);layer.update(world,1,true);
  const geometry=layer.feedbackSource!,material=(layer.group.children[0] as THREE.Mesh).material;
  expect(JSON.stringify(world)).toBe(before);
  const instances=geometry.getAttribute('aShape') as THREE.InterleavedBufferAttribute;
  const expected=appearanceShape(appearanceOf(old,world.seed));
  expect(Array.from({length:4},(_,i)=>instances.getComponent(0,i))).toEqual(expected);
  const identities=world.pawns.map(p=>({...p}));
  for(let i=0;i<100;i++)world.pawns.push(startingPawn(world.nextId++,`Test ${i}`,12,12,0,55,world.seed));
  layer.update(world,1,false);
  const grown=layer.feedbackSource!,shape=grown.getAttribute('aShape') as THREE.InterleavedBufferAttribute;
  expect((layer.group.children[0] as THREE.Mesh).material).toBe(material);
  expect(shape.count).toBeGreaterThanOrEqual(world.pawns.length);
  expect(shape.data).toBe((grown.getAttribute('aSkin') as THREE.InterleavedBufferAttribute).data);
  expect(shape.data).toBe((grown.getAttribute('aEquipment') as THREE.InterleavedBufferAttribute).data);
  expect(Array.from({length:4},(_,i)=>shape.getComponent(0,i))).toEqual(expected);
  world.pawns.reverse();layer.update(world,1,false);
  const index=world.pawns.findIndex(p=>p.id===old.id);
  expect(Array.from({length:4},(_,i)=>shape.getComponent(index,i))).toEqual(expected);
  expect(world.pawns.find(p=>p.id===old.id)).toEqual(identities[0]);
  // WebGPU guarantees eight buffer slots and sixteen attributes. Unused fire/selection
  // attributes live on the geometry but are not requested by the human shader.
  const names=['position','normal','color','boneId','bindPivot','dye','aFrom','aTo','aMotion','aTravel','aCargo','aTint','aEquipment','aSkin','aHairBlood','aShape'];
  const buffers=new Set(names.map(n=>{const a=grown.getAttribute(n);return a instanceof THREE.InterleavedBufferAttribute?a.data:a;}));
  expect(buffers.size).toBeLessThanOrEqual(8);expect(names.length).toBeLessThanOrEqual(16);
});

test('hairlines and beard cheeks wrap the actual head without coplanar front faces; portraits project the same mesh',()=>{
  // The face occupies z = .15 and y = 1.04..1.34 before the V109 morph.
  const crown=HAIR_PARTS[0]!,nape=HAIR_PARTS[1]!;
  expect(crown.center[2]+crown.size[2]/2).toBeGreaterThan(.15);
  for(const index of [2,3]){
    const fringe=HAIR_PARTS[index]!;
    expect(fringe.center[2]-fringe.size[2]/2).toBeGreaterThan(.15);
    expect(fringe.center[1]+fringe.size[1]/2).toBeGreaterThan(crown.center[1]-crown.size[1]/2);
  }
  const napeBase=nape.center[1]-nape.size[1]/2;
  for(const index of [4,5]){
    const side=HAIR_PARTS[index]!;
    expect(side.center[1]-side.size[1]/2).toBeGreaterThan(napeBase);
    expect(side.center[1]-side.size[1]/2).toBeLessThan(1.24);
    expect(side.center[2]+side.size[2]/2).toBeGreaterThan(.15);
  }
  for(const style of ['long','wavy','tails'] as const){
    for(const index of [1,6,8,9])expect(HAIR_MASKS[style] & 2**index).not.toBe(0);
    for(const index of [4,5])expect(HAIR_MASKS[style] & 2**index).toBe(0);
  }
  for(const index of [8,9])expect(HAIR_PARTS[index]!.center[1]-HAIR_PARTS[index]!.size[1]/2).toBeLessThan(napeBase);
  expect(HAIR_PARTS[6]!.center[1]-HAIR_PARTS[6]!.size[1]/2).toBeLessThan(HAIR_PARTS[8]!.center[1]-HAIR_PARTS[8]!.size[1]/2);
  expect(HAIR_PARTS).toHaveLength(15);
  for(const index of [3,4]){
    const cheek=BEARD_PARTS[index]!;
    expect(cheek.center[1]-cheek.size[1]/2).toBeLessThanOrEqual(1.04);
    expect(cheek.center[2]+cheek.size[2]/2).toBeGreaterThan(.18);
  }
  for(const style of ['afro','curly'] as const)for(const index of [0,4,5,11,12,13])expect(HAIR_MASKS[style] & 2**index).not.toBe(0);
  const pawn=createWorld(42,32,32).pawns[0]!,appearance=appearanceOf(pawn,42);
  const svg=decodeURIComponent(portraitDataUrl(appearance,apparelAppearance()).split(',')[1]!);
  expect(svg).toContain('data-source="pawn-geometry"');
  expect((svg.match(/<polygon /g)??[]).length).toBeGreaterThan(30);
  expect(svg).not.toContain('<path'); // no independent cartoon head/hair shapes
});

test('all hair identities have mirrored outlines except the intentional side sweep',()=>{
  const parts=origamiHumanParts();
  try{
    const key=(x:number,y:number,z:number)=>[x,y,z].map(n=>Math.round(n*1e6)).join(':');
    for(const {id,shape} of HAIR_STYLES){
      const vertices:THREE.Vector3[]=[];
      for(const part of parts){
        const bit=part.dye-100;
        if(bit<0||bit>14||!(HAIR_MASKS[shape]&2**bit))continue;
        const positions=part.geometry.getAttribute('position');
        const offset=new THREE.Vector3(...part.at);
        for(let i=0;i<positions.count;i++)vertices.push(new THREE.Vector3().fromBufferAttribute(positions,i).add(offset));
      }
      const corners=new Set(vertices.map(({x,y,z})=>key(x,y,z)));
      if(shape==='none'){expect(vertices.length,id).toBe(0);continue;}
      expect(vertices.length,id).toBeGreaterThan(0);
      expect(vertices.every(({x,y,z})=>corners.has(key(-x,y,z))),id).toBe(shape!=='swept');
    }
  }finally{for(const part of parts)part.geometry.dispose();}
});

test('open headgear retains the fitted original hairline and locks; bare heads keep their exact authored hair',()=>{
  const parts=origamiHumanParts(true,false,false,false,true);
  try{
    for(const [name,raw] of Object.entries(HAIR_MASKS)){
      expect(visibleHairMask(raw,0),name).toBe(raw);
      expect(visibleHairMask(raw,4),name).toBe(0);
      expect(visibleHairMask(raw,0,true),name).toBe(0);
      for(const code of [2,6,8,10,12,14])expect(visibleHairMask(raw,code),name).toBe(raw&OPEN_HEADGEAR_HAIR);
    }
    for(const lock of parts.filter(p=>p.dye>=100&&p.dye<200)){
      const positions=lock.geometry.getAttribute('position'),scale=HUMAN_REFERENCE_SCALE;
      const points=Array.from({length:positions.count},(_,i)=>[0,1,2].map(k=>(positions.getComponent(i,k)+lock.at[k]!)*scale) as [number,number,number]);
      const fit=humanHairFitTag(lock.dye);
      expect(points.map(p=>fitHumanBindPoint(p,fit,0,false,false,scale))).toEqual(points);
    }
  }finally{for(const p of parts)p.geometry.dispose();}
});

test('paired female chest crests share the original rig and fit inside every outer layer',()=>{
  const geometry=pawnGeometry(true),position=geometry.getAttribute('position'),fit=geometry.getAttribute('bindPivot');
  const ranges=geometry.userData.origamiHumanParts as {id:string;start:number;count:number;bone:number;dye:number}[];
  const point=(i:number):[number,number,number]=>[position.getX(i),position.getY(i),position.getZ(i)];
  try{
    const fitted=ranges.filter(p=>Array.from({length:p.count},(_,i)=>fit.getW(p.start+i)).some(v=>v>0));
    const clearances=new Map<string,number>();
    expect(fitted.map(p=>p.id).sort()).toEqual([
      'apparel-duster-left','apparel-duster-right','apparel-flak-vest','apparel-parka-coat',
      'apparel-plate-breast','apparel-plate-plackart','apparel-recon-body','apparel-recon-breastplate','reference-torso',
    ]);
    for(const range of fitted){
      const indices=Array.from({length:range.count},(_,i)=>range.start+i).filter(i=>fit.getW(i));
      expect(range.bone).toBe(0);
      const front=indices.filter(i=>geometry.getAttribute('normal').getZ(i)>.9);
      expect(front.length,range.id).toBeGreaterThan(6);
      expect(front.length%3,range.id).toBe(0);
      for(const [shoulder,waist] of BODY_PROPORTIONS)for(const i of indices){
        const original=point(i),coefficient=fit.getW(i);
        const male=fitHumanBindPoint(original,coefficient,shoulder-waist,false,false,HUMAN_REFERENCE_SCALE);
        const female=fitHumanBindPoint(original,coefficient,shoulder-waist,true,false,HUMAN_REFERENCE_SCALE);
        expect(male[2]).toBe(original[2]);
        expect(female.slice(0,2)).toEqual(male.slice(0,2));
        const bins=Math.floor(coefficient/2);
        expect(female[2]-male[2]).toBeCloseTo(bins/HUMAN_CHEST_STEPS*HUMAN_CHEST_RISE*HUMAN_REFERENCE_SCALE,7);
      }
    }
    for(const [shoulder,waist,,depth] of BODY_PROPORTIONS){
      const fronts=new Map(fitted.map(range=>[range.id,Array.from({length:range.count},(_,i)=>range.start+i)
        .filter(i=>geometry.getAttribute('normal').getZ(i)>.9)
        .map(i=>{
          const [x,y,z]=point(i),width=waist+(shoulder-waist)*humanTorsoFraction(y/HUMAN_REFERENCE_SCALE);
          return new THREE.Vector3(...fitHumanBindPoint([x*width,y,z*depth],fit.getW(i),shoulder-waist,true,false,HUMAN_REFERENCE_SCALE));
        })]));
      const frontDepth=(id:string,x:number,y:number)=>{
        const ray=new THREE.Ray(new THREE.Vector3(x,y,2),new THREE.Vector3(0,0,-1)),points=fronts.get(id)!;
        for(let i=0;i<points.length;i+=3){
          const hit=ray.intersectTriangle(points[i]!,points[i+1]!,points[i+2]!,false,new THREE.Vector3());
          if(hit)return hit.z;
        }
      };
      const crest=HUMAN_CHEST_PEAK_X*HUMAN_REFERENCE_SCALE*(waist+(shoulder-waist)*humanTorsoFraction(HUMAN_CHEST_Y));
      const center=frontDepth('reference-torso',0,HUMAN_CHEST_Y*HUMAN_REFERENCE_SCALE)!;
      for(const side of [-1,1])expect(frontDepth('reference-torso',side*crest,HUMAN_CHEST_Y*HUMAN_REFERENCE_SCALE)!-center).toBeGreaterThan(.045);
      const layers=[
        ['apparel-flak-vest','reference-torso'],['apparel-parka-coat','reference-torso'],
        ['apparel-duster-left','apparel-flak-vest'],['apparel-duster-right','apparel-flak-vest'],
        ['apparel-plate-breast','reference-torso'],['apparel-recon-body','reference-torso'],
        ['apparel-plate-plackart','apparel-plate-breast'],['apparel-recon-breastplate','apparel-recon-body'],
      ];
      for(const [outer,inner] of layers)for(let x=-.24;x<=.24;x+=.012)for(let y=.90;y<=1.12;y+=.011){
        const outerZ=frontDepth(outer!,x*HUMAN_REFERENCE_SCALE,y*HUMAN_REFERENCE_SCALE);
        const innerZ=frontDepth(inner!,x*HUMAN_REFERENCE_SCALE,y*HUMAN_REFERENCE_SCALE);
        const key=`${outer}/${inner}`;
        if(outerZ!==undefined&&innerZ!==undefined)clearances.set(key,Math.min(clearances.get(key)??Infinity,outerZ-innerZ));
      }
    }
    expect(clearances.size).toBe(8);
    expect([...clearances].filter(([,margin])=>margin<=.001)).toEqual([]);
  }finally{geometry.dispose();}
});

test('the retessellated chest keeps the resident paint header domain',()=>{
  const models=new HumanModels();
  try{
    for(const enabled of [false,true]){
      const {strokes}=models.get({smithing:enabled,mace:enabled,longsword:enabled,spear:enabled,hats353:enabled});
      expect(assertHalfUvFaceStrokeHeaders(strokes).halfFaces).toBeGreaterThan(0);
    }
  }finally{models.dispose();}
});

test('one resident head contains open, shut and crossed eye geometry without a new vertex stream',()=>{
  const geometry=pawnGeometry(),dye=geometry.getAttribute('dye'),position=geometry.getAttribute('position');
  expect(geometry.userData.origamiHumanReference).toBe(true);
  const counts=new Map<number,number>(),front=new Map<number,number>();
  for(let i=0;i<dye.count;i++){
    const tag=dye.getX(i);
    if(tag!==PAWN_EYE_OPEN&&tag!==PAWN_EYE_CLOSED&&tag!==PAWN_EYE_CROSS)continue;
    counts.set(tag,(counts.get(tag)??0)+1);
    front.set(tag,Math.max(front.get(tag)??0,position.getZ(i)));
  }
  expect(counts.get(PAWN_EYE_OPEN)).toBe(60);
  expect(counts.get(PAWN_EYE_CLOSED)).toBe(60);
  expect(counts.get(PAWN_EYE_CROSS)).toBe(120);
  // The opaque batch omits the two buried back triangles per eye box.
  expect(front.get(PAWN_EYE_OPEN)).toBeCloseTo((.18+.03/2)*HUMAN_REFERENCE_SCALE,6);
  expect(front.get(PAWN_EYE_CLOSED)).toBeCloseTo((.181+.03/2)*HUMAN_REFERENCE_SCALE,6);
  expect(front.get(PAWN_EYE_CROSS)).toBeCloseTo((.183+.03/2)*HUMAN_REFERENCE_SCALE,6);
  expect(geometry.getAttribute('dye')).toBeInstanceOf(THREE.InterleavedBufferAttribute);
  geometry.dispose();
});

test('HUD and Bio portraits cache distinct awake, sleeping and dead eyes only on state changes',()=>{
  const world=createWorld(82,32,32),pawn=world.pawns[0]!,appearance=appearanceOf(pawn,world.seed);
  const look={...apparelAppearance(),signature:'expression-test'};
  const before=portraitCacheSize();
  const awake=portraitDataUrl(appearance,look,undefined,portraitExpressionOf(pawn));
  pawn.state='sleeping';
  const asleep=portraitDataUrl(appearance,look,undefined,portraitExpressionOf(pawn));
  pawn.state='dead';
  const dead=portraitDataUrl(appearance,look,undefined,portraitExpressionOf(pawn));
  expect(new Set([awake,asleep,dead]).size).toBe(3);
  expect(portraitCacheSize()).toBe(before+3);
  for(const [expression,url] of [['awake',awake],['sleep',asleep],['dead',dead]] as const){
    const svg=decodeURIComponent(url.split(',')[1]!);
    expect(svg).toContain(`data-expression="${expression}"`);
    expect(portraitDataUrl(appearance,look,undefined,expression)).toBe(url);
  }
  const art=(url:string)=>decodeURIComponent(url.split(',')[1]!).replace(/ data-expression="(?:awake|sleep|dead)"/,'');
  expect(art(awake)).not.toBe(art(asleep));
  expect(art(asleep)).not.toBe(art(dead));
  expect(portraitExpressionOf({...pawn,state:'downed',medicalSleep:true})).toBe('sleep');
});

test('the cached mesh portrait follows the physical primary weapon and removes it on drop',()=>{
  const geometry=pawnGeometry(),position=geometry.getAttribute('position'),dye=geometry.getAttribute('dye');
  const rifleBounds={minX:Infinity,maxX:-Infinity,minY:Infinity,maxY:-Infinity};
  for(let i=0;i<position.count;i++)if(dye.getX(i)===-4){
    rifleBounds.minX=Math.min(rifleBounds.minX,position.getX(i));rifleBounds.maxX=Math.max(rifleBounds.maxX,position.getX(i));
    rifleBounds.minY=Math.min(rifleBounds.minY,position.getY(i));rifleBounds.maxY=Math.max(rifleBounds.maxY,position.getY(i));
  }
  expect(rifleBounds.maxY-rifleBounds.minY).toBeGreaterThan((rifleBounds.maxX-rifleBounds.minX)*4);
  geometry.dispose();
  const world=createWorld(42,32,32),appearance=appearanceOf(world.pawns[0]!,world.seed),look=apparelAppearance();
  const decode=(weapon?:string)=>decodeURIComponent(portraitDataUrl(appearance,look,weapon).split(',')[1]!);
  const empty=decode(),rifleSvg=decode('bolt-action-rifle'),revolver=decode('revolver'),knife=decode('plasteel-knife');
  expect(empty).toContain('data-weapon=""');
  for(const [weapon,svg] of [['bolt-action-rifle',rifleSvg],['revolver',revolver],['plasteel-knife',knife]] as const){
    expect(svg).toContain(`data-weapon="${weapon}"`);
    expect((svg.match(/<polygon /g)??[]).length).toBeGreaterThan((empty.match(/<polygon /g)??[]).length);
    expect(svg).not.toBe(empty);
  }
  expect(portraitDataUrl(appearance,look,'bolt-action-rifle')).toBe(portraitDataUrl(appearance,look,'bolt-action-rifle'));
  expect(decode()).toBe(empty);
});
