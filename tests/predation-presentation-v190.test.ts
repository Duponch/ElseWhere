import { expect,test } from 'vitest';
import type { InterleavedBufferAttribute } from 'three/webgpu';
import { createWorld } from '../src/sim/engine';
import { createMedicalRecord } from '../src/sim/injury-state';
import { ANIMAL_SPECIES_IDS,type AnimalSpeciesId } from '../src/sim/animal-species';
import { adultAgeTicks } from '../src/sim/animal-life';
import { medicalModel } from '../src/sim/body-model';
import { isWithinPart } from '../src/sim/injury-rules';
import type { CorpseState } from '../src/sim/corpses';
import { corpseVisualMask,corpseVisualPartBit } from '../src/render/corpse-presentation';
import { hareGeometry } from '../src/render/hare-geometry';
import { PawnLayer } from '../src/render/PawnLayer';

function body(species:AnimalSpeciesId):CorpseState {
  const tick=10,ageTicks=adultAgeTicks(species);
  return {animalId:900,sex:'female',species,ageTicks,
    health:{...createMedicalRecord(tick),body:species,animalBirthTick:tick-ageTicks,death:{tick,cause:'blood-loss'}}};
}

function visibleParts(corpse:CorpseState):number[] {
  const geometry=hareGeometry(1,corpse.species),bits=geometry.getAttribute('corpsePartMask'),mask=corpseVisualMask(corpse);
  const visible=Array.from({length:bits.count},(_,i)=>bits.getX(i)).filter(bit=>Math.floor(mask/Math.max(1,bit))%2===0);geometry.dispose();return visible;
}

function visibleHead(corpse:CorpseState) {
  const head=medicalModel(corpse.health).parts.find(p=>p.id==='head'||p.nativeDefId?.endsWith('Head'));
  if(!head||!corpseVisualPartBit(head.id,corpse.species))throw Error(`Head has no visual part for ${corpse.species}`);
  return head.id;
}
test('the animal rig removes consumed subtrees without changing the frozen ante-mortem record',()=>{
  for(const species of ANIMAL_SPECIES_IDS){
    const corpse=body(species),history=structuredClone(corpse.health),whole=visibleParts(corpse);
    const head=visibleHead(corpse),model=medicalModel(corpse.health);
    const removed=model.parts.filter(p=>isWithinPart(p.id,head,model)).map(p=>corpseVisualPartBit(p.id,species)).filter(Boolean);
    expect(whole).toContain(corpseVisualPartBit(head,species));
    corpse.consumedParts=[{part:head,atTick:11}];
    const rest=visibleParts(corpse);
    expect(rest.length).toBeLessThan(whole.length);
    expect(rest.some(part=>removed.includes(part))).toBe(false);
    expect(rest).toContain(corpseVisualPartBit('torso',species));
    expect(corpse.health).toEqual(history);
  }
  const corpse=body('hare');corpse.consumedParts=[{part:'left-front-paw',atTick:11}];
  const rest=visibleParts(corpse);
  expect(rest.includes(corpseVisualPartBit('left-front-leg'))).toBe(true);
  expect(rest.includes(corpseVisualPartBit('left-front-paw'))).toBe(false);
});

test('the resident species rig uses exact anatomical bits for carried and ground bodies',()=>{
  for(const species of ANIMAL_SPECIES_IDS){
    const geometry=hareGeometry(1,species),bit=geometry.getAttribute('corpsePartMask');
    const normal=geometry.getAttribute('normal'),position=geometry.getAttribute('position');
    expect(bit.count).toBe(position.count);expect(normal.count).toBe(position.count);
    expect((bit as InterleavedBufferAttribute).data).toBe((position as InterleavedBufferAttribute).data);
    const corpse=body(species),head=visibleHead(corpse),model=medicalModel(corpse.health);
    const limb=model.parts.find(p=>(p.id==='left-front-leg'||/(?:Leg|Wing|Arm)$/.test(p.nativeDefId??''))&&corpseVisualPartBit(p.id,species));
    corpse.consumedParts=[{part:head,atTick:11},...(limb?[{part:limb.id,atTick:12}]:[])];
    const mask=corpseVisualMask(corpse),word=Math.fround(-1-mask);
    expect(-word-1).toBe(mask);
    const carried=new Set<number>();
    for(let i=0;i<bit.count;i++){
      const part=bit.getX(i);
      if(Math.floor((-word-1)/Math.max(part,1))%2===0)carried.add(part);
      expect(Math.hypot(normal.getX(i),normal.getY(i),normal.getZ(i))).toBeCloseTo(1,6);
    }
    expect(carried.has(corpseVisualPartBit(head,species))).toBe(false);
    if(limb)expect(carried.has(corpseVisualPartBit(limb.id,species))).toBe(false);
    expect(carried.has(corpseVisualPartBit('torso',species))).toBe(true);
    expect(carried).toEqual(new Set(visibleParts(corpse)));
    geometry.dispose();
  }
  expect(Math.fround(-1-(2**23-1))).toBe(-(2**23));
});

test('same-tick adoption updates the real carried mask while presentation and pawn capacity stay resident',()=>{
  const world=createWorld(),pawn=world.pawns[0]!,corpse=body('red-fox');world.piles=[];
  world.piles.push({id:corpse.animalId,kind:'corpse',item:'red-fox-corpse',quantity:1,owner:{type:'pawn',pawnId:pawn.id},corpse});
  const layer=new PawnLayer();layer.update(world,1,false);
  const geometry=layer.feedbackSource!,cargo=geometry.getAttribute('aCargo'),before=structuredClone(world);
  corpse.consumedParts=[{part:'head',atTick:11}];
  layer.update(world,1,false);
  expect(layer.feedbackSource).toBe(geometry);expect(geometry.getAttribute('aCargo')).toBe(cargo);
  expect(cargo.getY(0)).toBe(-1-corpseVisualMask(corpse));
  expect(world.tick).toBe(before.tick);expect(world.piles[0]!.quantity).toBe(1);
  expect(corpse.health).toEqual(before.piles[0]!.corpse!.health);
  layer.dispose();
});
