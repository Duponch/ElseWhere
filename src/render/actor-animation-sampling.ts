import type {BufferGeometry} from 'three/webgpu';
import {ActorAnimationCache,type CachedActorPose} from './ActorAnimationCache';
import {HUMAN_GAIT_RADIANS_PER_UNIT} from './gait-presentation';
import {WORK_TOOL} from './origami/work-tools';
import {MELEE_SWING_SECONDS,WORK_ACTIVITY,WORK_POSE,WORK_SWING} from './work-presentation';
import {animalIdleProfile,evaluateAnimalGesture,evaluateHumanGesture,restingAnimalGesture,restingHumanChest,type AnimalIdleProfile,type ScalarAnimalGesture} from './actor-idle-gestures';

const STILL_ANIMAL:Readonly<ScalarAnimalGesture>=Object.freeze({headPitch:0,headYaw:0,tail:0,wing:0,roll:0,breath:0,wiggle:0});
import {TICKS_PER_SECOND} from '../sim/types';
import {PAWN_MODEL_SCALE,WORLD_SCALE} from '../world/scale';

const clamp=(x:number,a=0,b=1)=>Math.max(a,Math.min(b,x));
const lerp=(a:number,b:number,t:number)=>a+(b-a)*t;

/** Dynamic coefficients only. Morphology, masks and authored bind geometry
 * stay in the resident graph. This function is never called for near actors. */
export function samplePawnRig(cache:ActorAnimationCache,slot:number,g:BufferGeometry,root:CachedActorPose,time:number,travelTime:number):void {
  const motion=g.getAttribute('aMotion'),from=g.getAttribute('aFrom'),cargo=g.getAttribute('aCargo');
  const shape=g.getAttribute('aShape'),hair=g.getAttribute('aHairBlood');
  const x=motion.getX(slot),activity=motion.getY(slot),pose=motion.getZ(slot),phase=motion.getW(slot);
  const packed=-x-1,transitionWalk=packed>8192,walking=x<-.5?(transitionWalk?1:0):x;
  let crouch=pose===WORK_POSE.ground||pose===WORK_POSE.groundMelee?1:0;
  if(x<-.5){const payload=transitionWalk?packed-8192:packed,start=(Math.floor(payload)-16)/(4*TICKS_PER_SECOND);
    const t=clamp((travelTime-start)/.28);crouch=lerp(payload-Math.floor(payload),crouch,t*t*(3-2*t));}
  const stride=walking>0?Math.sin(phase+Math.hypot(root.x-from.getX(slot),root.z-from.getZ(slot))*HUMAN_GAIT_RADIANS_PER_UNIT)*walking:0;
  const idle=pose===0&&walking<.5&&activity===0;
  const load=Math.abs(cargo.getX(slot));
  const swing=pose===WORK_POSE.mine?WORK_SWING.mine:pose===WORK_POSE.chop?WORK_SWING.chop:pose===WORK_POSE.build?(activity===WORK_TOOL.hammer?WORK_SWING.build:WORK_SWING.smooth):undefined;
  const craft=pose===WORK_POSE.craft?(activity===WORK_ACTIVITY.careful?WORK_SWING.careful:activity===WORK_ACTIVITY.heavy?WORK_SWING.heavy:activity===WORK_ACTIVITY.butcher?WORK_SWING.butcher:WORK_SWING.bench):undefined;
  const busy=!!swing||!!craft||pose===WORK_POSE.ground;
  const brawl=pose===22||pose===8,fight=time*8+(shape.getX(slot)%10)*3.7+hair.getX(slot)*7;
  const reach=Math.sin(clamp((travelTime-phase)/MELEE_SWING_SECONDS+.5)*Math.PI),strike=pose===8?reach:0;
  const shooting=pose===7||pose===15,breath=Math.sin(time+phase);
  const strokePhase=time*WORK_SWING.rate+phase,stroke=busy?Math.sin(strokePhase):0;
  const following=busy?Math.sin(strokePhase-WORK_SWING.lag):0;
  const kneeStroke=crouch>0?(busy?stroke:Math.sin(strokePhase)):0;
  const recoil=pose===15?clamp(1-(travelTime-phase)/.30):0;
  cache.set(slot,3,crouch,Math.sin(time+phase*1.97)>.994?1:0,recoil,reach);
  let height=pose===1||pose===18||pose===19?.28:pose===6?1.3:WORLD_SCALE.carriedHeight;
  if(pose>1.5&&pose<3.5)height=Math.sin(time*4+phase)*(activity===14?0:.08)+1.32;
  if(pose===3)height+=WORLD_SCALE.stoolHeight-.605*PAWN_MODEL_SCALE;
  cache.set(slot,4,height,pose,activity);
  // Sleepers and bodies (the static middle rigs resampled at middleHz) take a
  // scalar shortcut; a far actor (under farPixels on screen, sampled once)
  // keeps its plain pose: the gestures would not show at that size.
  const resting=pose===18||pose===19||cache.level(slot)===2;
  const gesture=resting?undefined:evaluateHumanGesture(activity,pose,walking,load,time,phase,travelTime);
  const upper=!!gesture&&gesture.upper!==0&&crouch<=0,arms=!!gesture&&gesture.arms!==0&&crouch<=0;
  const lean=gesture?gesture.lean:0,headYaw=gesture?gesture.yaw:0,wiggle=gesture?gesture.wiggle:0;
  cache.set(slot,5,Math.cos(lean),Math.sin(lean),Math.cos(headYaw),Math.sin(headYaw));
  cache.set(slot,6,Math.cos(wiggle),Math.sin(wiggle),gesture?gesture.chest:restingHumanChest(pose,time,phase),0);
  const release=pose===4?Math.sin(time*2+phase):0;
  for(let bone=0;bone<8;bone++){
    const sign=bone===3||bone===4||bone===6?-1:1,work=bone===1||bone===2?following:stroke;let angle=0;
    if(bone>1.5){
      angle=stride*sign*.65;
      if(bone<3.5){
        if(activity>0&&pose<10.5)angle+=Math.sin(time*12+phase)*.35-.8;
        if(bone===3&&walking>0&&activity<=WORK_TOOL.axe&&activity>=WORK_TOOL.hammer)angle=stride*.16-.36;
        if(load>.5){angle=-.9+stride*.06;if(pose>1.5)angle=-1.3+Math.sin(time*4+phase)*.22;}
      }
    }
    if(busy&&bone===0)angle=stroke*(pose===WORK_POSE.mine||pose===WORK_POSE.chop?-.13:-.065);
    if(busy&&bone===1)angle=work*-WORK_SWING.head[0]+WORK_SWING.head[1];
    if(swing&&bone>1.5&&bone<3.5)angle=bone===3?stroke*swing[0]+swing[1]:work*-WORK_SWING.free[0]-WORK_SWING.free[1];
    if(craft&&bone>1.5&&bone<3.5)angle=bone===3?stroke*craft[0]+craft[1]:work*-.12-1.13;
    if(walking>.5&&bone<1.5)angle=bone===0?stride*.035+.055:stride*-.045;
    if(idle){if(bone===0)angle=breath*.018;else if(bone===1)angle=breath*.026;else if(bone>1.5&&bone<3.5)angle=breath*(bone===3?-.025:.025)+.035;}
    if(pose>2.5&&pose<3.5&&bone>3.5)angle=bone<5.5?-Math.PI/2:0;
    if(pose===WORK_POSE.groundMelee&&bone>1.5&&bone<3.5)angle=bone===3?reach*-.9-.2:-.43;
    if(brawl&&bone>1.5&&bone<3.5)angle=Math.sin(fight)*sign*.29*(1-strike)-.95-strike*(bone===3?.59:.3);
    if(brawl&&(bone===0||bone===1))angle=Math.sin(fight)*(bone===0?.105:.06)-strike*.11;
    if(brawl&&bone>3.5)angle=Math.sin(fight+(bone===4||bone===6?0:Math.PI))*(bone<5.5?.12:.055);
    if(shooting&&bone<3.5)angle=bone===3?-1.54-recoil*.16:bone===2?-1.12-recoil*.05:bone===0?.07-recoil*.075:-recoil*.04;
    if(pose===4&&bone<3.5)angle=bone===3?release*1.1-.35:release*(bone===0?.085:-.045)+.07;
    if(crouch>0&&!brawl&&bone<3.5&&pose!==WORK_POSE.groundMelee){
      const low=bone===0?stroke*-.085-.09:bone===1?work*-.055+.055:bone===3?stroke*WORK_SWING.ground[0]+WORK_SWING.ground[1]:work*.14-.70;
      angle=lerp(angle,low,crouch);
    }
    if(crouch>0&&bone>3.5)angle=lerp(angle,kneeStroke*-sign*(bone<5.5?.045:.025),crouch);
    if(upper&&bone<1.5)angle=bone===0?gesture!.torso:gesture!.head;
    if(arms&&bone>1.5&&bone<3.5)angle=bone===2?gesture!.arm2:gesture!.arm3;
    if(bone===0)angle+=lean;
    let y=0,z=0;if(busy&&bone<3.5)y=work*WORK_SWING.rise;if(idle&&bone<3.5){y+=breath*.007;z+=breath*.004;}
    // Pre-crouch offsets and post-crouch brawl offsets occupy separate cells.
    cache.set(slot,8+bone,Math.cos(angle),Math.sin(angle),y,z);
    cache.set(slot,16+bone,brawl&&bone<3.5?Math.sin(fight*2)*.014:0,brawl&&bone<3.5?Math.sin(fight)*.025:0);
  }
}

/** Wildlife's fractional shell influences are finite values authored in its
 * geometry. They are each sampled once, rather than trig per shell vertex. */
export function sampleAnimalRig(cache:ActorAnimationCache,slot:number,g:BufferGeometry,root:CachedActorPose,time:number,travelTime:number,rate:number,bones:readonly number[],profile:AnimalIdleProfile=animalIdleProfile('')):void {
  const state=g.getAttribute('aAnimal'),from=g.getAttribute('aFrom'),carrier=g.getAttribute('aCarrier');
  const moving=state.getX(slot),eating=state.getY(slot),posture=state.getZ(slot),seed=state.getW(slot);
  // As for people: lying or dead still animals take the scalar shortcut, far ones keep their plain pose.
  const gesture=cache.level(slot)===2?STILL_ANIMAL:restingAnimalGesture(moving,posture,seed,carrier.getX(slot),time,profile.tailAmplitude)??evaluateAnimalGesture(moving,eating,posture,seed,carrier.getX(slot),time,travelTime,profile);
  const {headYaw,tail,wing,roll,wiggle}=gesture;
  cache.set(slot,4,Math.cos(headYaw),Math.sin(headYaw),Math.cos(tail),Math.sin(tail));
  cache.set(slot,5,Math.cos(wing),Math.sin(wing),Math.cos(roll),Math.sin(roll));
  cache.set(slot,6,Math.cos(wiggle),Math.sin(wiggle),gesture.breath,0);
  const phase=seed+Math.hypot(root.x-from.getX(slot),root.z-from.getZ(slot))*rate;
  const pulse=Math.sin(phase),breath=Math.sin(time+seed);
  let height:number=WORLD_SCALE.carriedHeight;const carrierPose=carrier.getY(slot);
  if(carrierPose===1||carrierPose===18||carrierPose===19)height=.28;
  if(carrierPose>1.5&&carrierPose<3.5)height=Math.sin(time*4+carrier.getZ(slot))*.08+1.32;
  if(carrierPose===3)height+=WORLD_SCALE.stoolHeight-.605*PAWN_MODEL_SCALE;
  if(carrierPose===6)height=1.3;
  cache.set(slot,3,Math.abs(pulse)*.08*moving,moving<.5&&eating<.5&&posture<.5?breath*.006:0,height);
  for(let index=0;index<bones.length;index++){const bone=bones[index]!;
    let angle=0;if(bone===1)angle=pulse*.5*moving;else if(bone===2)angle=Math.sin(phase+Math.PI)*.6*moving;
    else if(bone>=3){angle=moving>.5?pulse*.06:eating>1?Math.sin(clamp((travelTime-seed)*10,0,Math.PI))*.9:eating*(Math.sin(time*5)*.12+.48);
      if(moving<.5&&eating<.5&&posture<.5)angle=breath*.03;angle+=gesture.headPitch;if(bone>=4)angle*=bone-4;}
    cache.set(slot,8+index,Math.cos(angle),Math.sin(angle));
  }
}

export function sampleMechRig(cache:ActorAnimationCache,slot:number,g:BufferGeometry,root:CachedActorPose,travelTime:number):void {
  const rig=g.getAttribute('aRig'),gait=g.getAttribute('aGait'),from=g.getAttribute('aFrom');
  const phase=gait.getX(slot)+Math.hypot(root.x-from.getX(slot),root.z-from.getZ(slot))*(2*Math.PI/1.12);
  const attack=Math.sin(clamp((travelTime-rig.getY(slot))/Math.max(.001,rig.getZ(slot)))*Math.PI);
  for(let bone=0;bone<8;bone++){
    let angle=0;
    if(bone===1||bone===2){angle=Math.sin(phase+(bone===2?Math.PI:0))*.14*rig.getX(slot);if(gait.getY(slot)===bone&&rig.getZ(slot)>0)angle+=attack*-1.1;}
    if(bone===3||bone===4||bone===6||bone===7){angle=Math.sin(phase+(bone===4||bone===6?Math.PI:0))*.48*rig.getX(slot);if(gait.getY(slot)===bone&&rig.getZ(slot)>0)angle+=attack*-.8;}
    if(bone===5&&gait.getY(slot)===9&&rig.getZ(slot)>0)angle=attack*.45;
    cache.set(slot,8+bone,Math.cos(angle),Math.sin(angle));
  }
}
