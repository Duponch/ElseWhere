import {test,expect} from 'vitest';
import * as THREE from 'three/webgpu';
import {PawnLayer} from '../src/render/PawnLayer';
import {pawnGeometry,PAWN_EYE_OPEN,PAWN_EYE_CLOSED,PAWN_EYE_CROSS} from '../src/render/pawn-geometry';
import {createWorld} from '../src/sim/index';
import {startingPawn} from '../src/sim/starting-pawns';
import {appearanceOf,HAIR_STYLES} from '../src/sim/pawn-appearance';
import {appearanceShape} from '../src/render/pawn-appearance-shape';
import {HAIR_MASKS,humanBindMorph} from '../src/render/pawn-appearance-shape';
import {portraitDataUrl,portraitExpressionOf,portraitCacheSize} from '../src/ui/pawn-portrait';
import {apparelAppearance,visibleHairMask} from '../src/render/character-apparel';
import {HUMAN_REFERENCE_SCALE,origamiHumanParts} from '../src/render/origami/human-geometry';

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

test('all open headgear leave the long hair entirely below the rim in every facing',()=>{
  const parts=origamiHumanParts(true,false,false,false,true);
  const byId=new Map(parts.map(p=>[p.id,p]));
  const edge=(id:string,bound:'min'|'max',axis:'y'|'z')=>{
    const p=byId.get(id)!;
    p.geometry.computeBoundingBox();
    return p.geometry.boundingBox![bound][axis]+p.at[axis==='y'?1:2];
  };
  try{
    const open=[[2,'apparel-flak-rim'],[6,'apparel-tuque-cuff'],[8,'apparel-tuque-cuff'],
      [10,'apparel-simple-rim'],[12,'apparel-cowboy-brim'],[14,'apparel-bowler-brim']] as const;
    for(const {id,shape} of HAIR_STYLES){
      const raw=HAIR_MASKS[shape],long=shape==='long'||shape==='tails'||shape==='wavy';
      expect(visibleHairMask(raw,0),id).toBe(raw);
      expect(visibleHairMask(raw,4),id).toBe(0);
      expect(visibleHairMask(raw,0,true),id).toBe(0);
      for(const [code,rim] of open){
        const hair=visibleHairMask(raw,code);
        expect(hair,id).toBe(long?832:0);
        for(const index of [6,8,9])if(hair&(1<<index)){
          // The head, its hat and its hair pivot together. A vertical gap
          // between rim and strand is preserved by every quarter turn.
          expect(edge(`identity-hair-${index}`,'max','y'),id+' / '+rim).toBeLessThan(edge(rim,'min','y'));
        }
      }
    }
    expect(edge('identity-hair-8','max','z')).toBeLessThan(.07);
    expect(edge('identity-hair-9','max','z')).toBeLessThan(.07);
  }finally{for(const part of parts)part.geometry.dispose();}
  const pawn=createWorld(42,32,32).pawns[0]!,appearance=appearanceOf(pawn,42);
  const svg=decodeURIComponent(portraitDataUrl(appearance,apparelAppearance()).split(',')[1]!);
  expect(svg).toContain('data-source="pawn-geometry"');
  expect((svg.match(/<polygon /g)??[]).length).toBeGreaterThan(30);
  expect(svg).not.toContain('<path');
});

test('the bust is local to the front of the torso and retains clearance at every garment layer',()=>{
  const parts=origamiHumanParts(true,false,false,false,true),S=HUMAN_REFERENCE_SCALE;
  const ids=['reference-torso','apparel-flak-vest','apparel-duster-right','apparel-recon-body','apparel-parka-coat','apparel-plate-breast'];
  try{
    const front=ids.map(id=>{
      const p=parts.find(p=>p.id===id)!,positions=p.geometry.getAttribute('position');
      return Math.max(...Array.from({length:positions.count},(_,i)=>Math.abs(positions.getY(i)+p.at[1]-1.105)<1e-6?(positions.getZ(i)+p.at[2])*S:-Infinity));
    });
    for(const body of [1,2,3,4]){
      const profiles=front.map(z=>humanBindMorph([0,1.105*S,z],0,body,6)[2]);
      for(let i=1;i<profiles.length;i++)expect(profiles[i]).toBeGreaterThan(profiles[i-1]!);
      expect(profiles[0]! - humanBindMorph([0,1.105*S,front[0]!],0,body,0)[2]).toBeGreaterThan(.04);
      for(const p of [[0,.79*S,.12*S],[0,1.105*S,-.15*S]] as const)expect(humanBindMorph(p,0,body,6)).toEqual(humanBindMorph(p,0,body,0));
    }
  }finally{for(const part of parts)part.geometry.dispose();}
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
      expect(vertices.length,id).toBeGreaterThan(0);
      expect(vertices.every(({x,y,z})=>corners.has(key(-x,y,z))),id).toBe(shape!=='swept');
    }
  }finally{for(const part of parts)part.geometry.dispose();}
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
  expect(counts.get(PAWN_EYE_OPEN)).toBe(12);
  expect(counts.get(PAWN_EYE_CLOSED)).toBe(12);
  expect(counts.get(PAWN_EYE_CROSS)).toBe(24);
  expect(front.get(PAWN_EYE_OPEN)).toBeCloseTo(.181*.91*HUMAN_REFERENCE_SCALE,6);
  expect(front.get(PAWN_EYE_CLOSED)).toBeCloseTo(.182*.91*HUMAN_REFERENCE_SCALE,6);
  expect(front.get(PAWN_EYE_CROSS)).toBeCloseTo(.184*.91*HUMAN_REFERENCE_SCALE,6);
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
