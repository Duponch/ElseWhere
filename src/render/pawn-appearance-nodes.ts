import type Node from 'three/src/nodes/core/Node.js';
import { Fn, If, attribute, bool, float, mix, uint, vec3, vec4 } from 'three/tsl';
import { BODY_PROPORTIONS,MARINE_BODY_PROPORTIONS } from './pawn-appearance-shape';
import {MACE_DYE269} from './mace-parts269';
import {SNIPER_RIFLE_DYE342} from './weapon-shape';
import {WORK_TOOL} from './origami/work-tools';
import {HUMAN_LIMB_VISUALS} from './human-anatomy-presentation';
import {ORIGAMI_HUMAN_BIND,HUMAN_REFERENCE_SCALE,ORIGAMI_DUSTER_DYE} from './origami/human-geometry';
import {ORIGAMI_NOSE_DYE} from './origami/human-reference';
import {HUMAN_CHEST_RISE,HUMAN_CHEST_STEPS,COAT_BODY_HALF_DEPTH} from './human-bind-fit';
import {HUMAN_HAIR_SIDE_FIT,HUMAN_HAIR_LONG_SIDE_FIT,HUMAN_HAIR_MIN_BAND_HEIGHT,HUMAN_HAIR_SIDE_HEM_WIDTH,HUMAN_HAIR_SIDE_HEM_DEPTH} from './human-headgear-fit';
import {humanHeadgearFitNodes} from './human-headgear-fit-nodes';

/** Original CPU aliases remain inspectable; the Origami shader spends one
 * vertex location on both traits, keeping real UVs within the device limit. */
export function pawnBoneNode(origami=false):Node<'float'> {
  return origami?attribute('pawnRigTraits','vec4').x:attribute('boneId','float');
}
export function pawnDyeNode(origami=false):Node<'float'> {
  return origami?attribute('pawnRigTraits','vec4').y:attribute('dye','float');
}

export const clothMaskSwatch396=()=>attribute('aShape','vec4').z.toUint().shiftRight(uint(15));

/** One vector lookup supplies both a rigid part and its bind pivot. */
export function pawnMorphProfile(){
  const shape=attribute('aShape','vec4'),bodyType=shape.x.mod(10);
  const dimensions=BODY_PROPORTIONS.reduce<Node<'vec4'>>((value,row,i)=>bodyType.equal(i).select(vec4(...row),value),vec4(...MARINE_BODY_PROPORTIONS)).toVar();
  return {shape,dimensions};
}

/** Applied equally to vertices and rigid-bone pivots, before pose animation. */
export function pawnMorph(point:Node<'vec3'>,origami=false,traits?:{bone:Node<'float'>;dye:Node<'float'>},profile=pawnMorphProfile(),fitGeometry=false) {
  const bone=traits?.bone??pawnBoneNode(origami),dye=traits?.dye??pawnDyeNode(origami),{shape,dimensions}=profile;
  const {x:shoulder,y:waist,z:hip,w:depth}=dimensions;
  const torso=mix(waist,shoulder,point.y.sub(origami ? .76*HUMAN_REFERENCE_SCALE : .76).div(origami ? .44*HUMAN_REFERENCE_SCALE : .20).clamp(0,1));
  const legs=bone.greaterThanEqual(4),arms=bone.greaterThanEqual(2).and(bone.lessThanEqual(3));
  const head=bone.equal(1),narrow=shape.y.mod(6).greaterThanEqual(3),jaw=shape.y.mod(3);
  // Preserve the original jaw region's fractional head height. This stays
  // below the source eyes (bottom 1.415), keeping each 3D eye block rigid.
  const sourceJawCut=1.23+(1.18-1.04)/.30*.38;
  const lower=point.y.lessThan(origami?sourceJawCut*HUMAN_REFERENCE_SCALE:1.18);
  const upperHeadWidth=narrow.select(float(.87),float(1)).mul(shape.y.greaterThanEqual(6).select(float(.97),float(1)));
  const headWidth=upperHeadWidth.mul(lower.select(jaw.equal(1).select(float(.84),jaw.equal(2).select(float(1.12),float(1))),float(1)));
  // Same as coatDepth(): the open coat is carried by a deeper body, not stretched.
  const half=float(COAT_BODY_HALF_DEPTH*HUMAN_REFERENCE_SCALE);
  const bodyZ=origami?dye.equal(ORIGAMI_DUSTER_DYE).and(depth.greaterThan(1)).select(point.z.add(point.z.clamp(half.negate(),half).mul(depth.sub(1))),point.z.mul(depth)):point.z.mul(depth);
  const body=vec3(point.x.mul(legs.select(hip,arms.select(shoulder,torso))),point.y,bodyZ);
  const shaped=head.select(vec3(point.x.mul(headWidth),point.y,point.z),body);
  // Weapons preserve their dimensions. The tags from mace (-13) through
  // sniper rifle (-26) are contiguous and share the holster offset.
  const weapon=dye.equal(-1).or(dye.equal(-4)).or(dye.equal(-5))
    .or(dye.lessThanEqual(MACE_DYE269).and(dye.greaterThanEqual(SNIPER_RIFLE_DYE342)));
  const equipped=weapon.select(vec3(point.x.add(shoulder.sub(1).mul(.205)),point.y,point.z),shaped);
  if(!origami)return equipped;
  // Keep each tool rigid; the hand and its grip have bind Z = 0.
  const workTool=dye.lessThanEqual(WORK_TOOL.axe).and(dye.greaterThanEqual(WORK_TOOL.hammer));
  const result=workTool.select(vec3(point.x.add(shoulder.sub(1).mul(ORIGAMI_HUMAN_BIND.shoulderX)),point.yz),equipped);
  if(!fitGeometry)return result;
  return Fn(()=>{
    const fitted=result.toVar(),fit=attribute('bindPivot','vec4').w,headgear=attribute('aEquipment','vec4').z.toUint().bitAnd(uint(14));
    If(fit.notEqual(0),()=>{
      If(fit.greaterThan(0),()=>{
        const rise=fit.mul(.5).floor();
        fitted.x.addAssign(fit.sub(rise.mul(2)).sub(1).mul(shoulder.sub(waist)));
        If(shape.y.greaterThanEqual(6),()=>{fitted.z.addAssign(rise.mul(HUMAN_CHEST_RISE*HUMAN_REFERENCE_SCALE/HUMAN_CHEST_STEPS));});
      }).ElseIf(headgear.notEqual(uint(0)).and(headgear.notEqual(uint(4))),()=>{
        // Same authored underside/opening as the CPU portrait and atlas fit.
        const scale=HUMAN_REFERENCE_SCALE;
        const table=humanHeadgearFitNodes(headgear,fit);
        const rim=table.rim.mul(scale).toVar(),lock=table.lock.mul(scale).toVar();
        const along=fitted.y.sub(lock.x).div(lock.y.sub(lock.x)).clamp(0,1).toVar();
        const bottom=lock.w.greaterThan(0).select(lock.x.min(rim.x.sub(HUMAN_HAIR_MIN_BAND_HEIGHT*scale)),lock.x);
        fitted.y.assign(mix(bottom,rim.x,along));
        If(fit.equal(HUMAN_HAIR_SIDE_FIT).or(fit.equal(HUMAN_HAIR_LONG_SIDE_FIT)),()=>{
          fitted.x.mulAssign(mix(float(HUMAN_HAIR_SIDE_HEM_WIDTH),float(1),along));
          fitted.z.assign(lock.z.add(fitted.z.sub(lock.z).mul(mix(float(HUMAN_HAIR_SIDE_HEM_DEPTH),float(1),along))));
        });
        const halfX=rim.y.mul(upperHeadWidth);
        fitted.x.assign(mix(fitted.x,fitted.x.clamp(halfX.negate(),halfX),along));
        fitted.z.assign(mix(fitted.z,fitted.z.clamp(rim.z,rim.w),along));
      });
    }).ElseIf(dye.equal(ORIGAMI_NOSE_DYE),()=>{
      If(clothMaskSwatch396().notEqual(uint(0)),()=>{
        const scale=HUMAN_REFERENCE_SCALE;
        // Expand the original nose faces into a fitted lower-face panel.
        fitted.x.mulAssign(4.9);
        fitted.y.assign(fitted.y.sub(1.41*scale).mul(1.45).add(1.35*scale));
        // Core draws the mask apparel layer above the beard. A visible beard
        // (low five bits of aShape.w) reaches z≈.26: the panel then sits just in front.
        const bearded=shape.w.toUint().bitAnd(uint(31)).notEqual(uint(0));
        fitted.z.assign(fitted.z.sub(.19*scale).mul(.44).add(bearded.select(float(.272*scale),float(.197*scale))));
      });
    });
    return fitted;
  })();
}

export function hiddenAppearancePart(origami=false) {
  return Fn(()=>{
    const dye=pawnDyeNode(origami),shape=attribute('aShape','vec4'),hidden=bool(false).toVar();
    If(dye.greaterThanEqual(100),()=>{
      const hair=dye.lessThan(200),mask=hair.select(shape.z,shape.w).toUint();
      const index=dye.sub(hair.select(float(100),float(200))).toUint();
      hidden.assign(mask.shiftRight(index).bitAnd(uint(1)).equal(0));
    });
    return hidden;
  })();
}

export function absentPawnLimb(bone:Node<'float'>) {
  return Fn(()=>{
    const mask=attribute('aShape','vec4').x.div(100).toUint(),absent=bool(false).toVar();
    If(mask.notEqual(0),()=>{
      const bit=HUMAN_LIMB_VISUALS.reduce<Node<'uint'>>((value,limb)=>{
        const member=limb.bones.reduce((matches,id)=>matches.or(bone.equal(id)),bone.equal(-1));
        return member.select(uint(limb.bit),value);
      },uint(0));
      absent.assign(mask.bitAnd(bit).notEqual(0));
    });
    return absent;
  })();
}
