import {expect,test} from 'vitest';
import {appearanceOf} from '../src/sim/pawn-appearance';
import {newApparelState} from '../src/sim/apparel-rules';
import {apparelAppearance} from '../src/render/character-apparel';
import {appearanceShape,BODY_PROPORTIONS,MARINE_BODY_TYPE,wornBodyProportions} from '../src/render/pawn-appearance-shape';
import type {MaterialPile} from '../src/sim/types';
import {deconstructionCamp} from './scenarios/deconstruction';

test('worn marine armor selects a separate torso profile without changing head or hair',()=>{
  const world=deconstructionCamp(),pawn=world.pawns[0]!,identity=appearanceOf(pawn,world.seed);
  const piece=(item:'marine-armor'|'recon-armor'):MaterialPile=>
    ({id:1,item,kind:'apparel',quantity:1,owner:{type:'apparel',pawnId:pawn.id},apparel:newApparelState(item)});
  const old=apparelAppearance([piece('recon-armor')]),marine=apparelAppearance([piece('marine-armor')]);
  expect(old.silhouette).toBe(marine.silhouette);
  const reconShape=appearanceShape(identity,old.marine),marineShape=appearanceShape(identity,marine.marine);
  expect(marineShape[0]).toBe(MARINE_BODY_TYPE);
  expect(marineShape.slice(1)).toEqual(reconShape.slice(1));
  expect(wornBodyProportions(marineShape[0])![0]).toBeGreaterThan(Math.max(...BODY_PROPORTIONS.map(row=>row[0])));
  expect(wornBodyProportions(reconShape[0])).toBe(BODY_PROPORTIONS[reconShape[0]]);
});
