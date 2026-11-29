import type Node from 'three/src/nodes/core/Node.js';
import { Fn, If, attribute, bool, float, mix, uint, vec3, vec4 } from 'three/tsl';
import { BODY_PROPORTIONS,HUMAN_WAIST_Y,HUMAN_CHEST_SPAN,HUMAN_PELVIS_END,HUMAN_JAW_END,HUMAN_BUST_DEPTH } from './pawn-appearance-shape';
import {LONGSWORD_DYE270} from './longsword-parts270';
import {SPEAR_DYE272} from './spear-parts272';
import {MACE_DYE269} from './mace-parts269';
import {RECURVE_BOW_DYE326,GREATBOW_DYE326,AUTOPISTOL_DYE340,MACHINE_PISTOL_DYE340,CHAIN_SHOTGUN_DYE342,HEAVY_SMG_DYE342,LMG_DYE342,ASSAULT_RIFLE_DYE342,SNIPER_RIFLE_DYE342} from './weapon-shape';
import {WORK_TOOL} from './origami/work-tools';
import {HUMAN_LIMB_VISUALS} from './human-anatomy-presentation';
import {ORIGAMI_HUMAN_BIND} from './origami/human-geometry';

/** Original CPU aliases remain inspectable; the Origami shader spends one
 * vertex location on both traits, keeping real UVs within the device limit. */
export function pawnBoneNode(origami=false):Node<'float'> {
  return origami?attribute('pawnRigTraits','vec4').x:attribute('boneId','float');
}
export function pawnDyeNode(origami=false):Node<'float'> {
  return origami?attribute('pawnRigTraits','vec4').y:attribute('dye','float');
}

/** One vector lookup supplies both a rigid part and its bind pivot. */
export function pawnMorphProfile(){
  const shape=attribute('aShape','vec4'),bodyType=shape.x.mod(10);
  const dimensions=BODY_PROPORTIONS.reduce<Node<'vec4'>>((value,row,i)=>bodyType.equal(i).select(vec4(...row),value),vec4(1)).toVar();
  return {shape,dimensions};
}

/** Applied equally to vertices and rigid-bone pivots, before pose animation. */
export function pawnMorph(point:Node<'vec3'>,origami=false,traits?:{bone:Node<'float'>;dye:Node<'float'>},profile=pawnMorphProfile()) {
  const bone=traits?.bone??pawnBoneNode(origami),dye=traits?.dye??pawnDyeNode(origami),{shape,dimensions}=profile;
  const {x:shoulder,y:waist,z:hip,w:depth}=dimensions;
  const chest=point.y.sub(origami?HUMAN_WAIST_Y:.76).div(origami?HUMAN_CHEST_SPAN:.20).clamp(0,1).toVar();
  const torso=mix(waist,shoulder,chest);
  const legs=bone.greaterThanEqual(4),arms=bone.greaterThanEqual(2).and(bone.lessThanEqual(3));
  const head=bone.equal(1),female=shape.y.greaterThanEqual(6),narrow=shape.y.mod(6).greaterThanEqual(3),jaw=shape.y.mod(3);
  const lower=point.y.lessThan(origami?HUMAN_JAW_END:1.18);
  const headWidth=narrow.select(float(.87),float(1)).mul(female.select(float(.97),float(1)))
    .mul(lower.select(jaw.equal(1).select(float(.84),jaw.equal(2).select(float(1.12),float(1))),float(1)));
  const pelvis=origami?legs.or(bone.equal(0).and(point.y.lessThan(HUMAN_PELVIS_END))):legs;
  const ordinaryDepth=point.z.mul(depth);
  const shapedDepth=origami?ordinaryDepth.add(female.and(bone.equal(0)).select(point.z.max(0).mul(chest).mul(HUMAN_BUST_DEPTH),float(0))):ordinaryDepth;
  const body=vec3(point.x.mul(pelvis.select(hip,arms.select(shoulder,torso))),point.y,shapedDepth);
  const shaped=head.select(vec3(point.x.mul(headWidth),point.y,point.z),body);
  // Weapons preserve their dimensions, with only their holster shifted outwards.
  const weapon=dye.equal(-1).or(dye.equal(-4)).or(dye.equal(-5)).or(dye.equal(-16)).or(dye.equal(-17)).or(dye.equal(RECURVE_BOW_DYE326)).or(dye.equal(GREATBOW_DYE326)).or(dye.equal(AUTOPISTOL_DYE340)).or(dye.equal(MACHINE_PISTOL_DYE340)).or(dye.equal(CHAIN_SHOTGUN_DYE342)).or(dye.equal(HEAVY_SMG_DYE342)).or(dye.equal(LMG_DYE342)).or(dye.equal(ASSAULT_RIFLE_DYE342)).or(dye.equal(SNIPER_RIFLE_DYE342)).or(dye.equal(MACE_DYE269)).or(dye.equal(LONGSWORD_DYE270)).or(dye.equal(SPEAR_DYE272));
  const equipped=weapon.select(vec3(point.x.add(shoulder.sub(1).mul(.205)),point.y,point.z),shaped);
  if(!origami)return equipped;
  // Keep each tool rigid; the hand and its grip have bind Z = 0.
  const workTool=dye.lessThanEqual(WORK_TOOL.axe).and(dye.greaterThanEqual(WORK_TOOL.hammer));
  return workTool.select(vec3(point.x.add(shoulder.sub(1).mul(ORIGAMI_HUMAN_BIND.shoulderX)),point.yz),equipped);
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
