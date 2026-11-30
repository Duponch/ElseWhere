import {expect,test} from 'vitest';
import {AdditionalAudioEvents} from '../src/bridge/audio-events-20261129.ts';
import type {AudioCue} from '../src/bridge/audio-cues.ts';
import {createBulletFlight} from '../src/sim/bullet-flight.ts';
import {advanceWorldCore297} from '../src/sim/engine.ts';
import {addMaterial} from '../src/sim/materials.ts';
import {registerWorldProjectile} from '../src/sim/projectile-system.ts';
import {projectileProfile} from '../src/sim/ranged-statistics.ts';
import {deserializeWorld,serializeWorld} from '../src/sim/serialization.ts';
import {asOldSchema} from './scenarios/old-schema.ts';
import {deconstructionCamp} from './scenarios/deconstruction.ts';

test.each([[1.1,'absorb','combat.impact-metal'],[.02,'break','building.collapse-metal']] as const)(
 'reports real projectile shield contact at charge %s and produces one cue', (energy,kind,sound)=>{
   const w=deconstructionCamp(2),[shooter,target]=w.pawns;
   shooter!.x-=3;
   addMaterial(w,'apparel',1,{type:'apparel',pawnId:target!.id},'shield-belt');
   const belt=w.piles.find(p=>p.item==='shield-belt')!;
   belt.apparel!.shield396!.energy=Math.fround(energy);
   const center={x:target!.x+.5,z:target!.z+.5},key=`pawn:${target!.id}` as const;
   const flight=createBulletFlight({launcherKey:`pawn:${shooter!.id}`,equipmentKey:'pile:1',intendedKey:key,usedKey:key,
     flags:7,preventFriendlyFire:false,origin:{x:center.x-.2,z:center.z},destination:center,speedPerCoreTick:projectileProfile('pump-shotgun','normal')!.projectileTilesPerCoreTick});
   const projectile=registerWorldProjectile(w,flight,'normal',{friendlyPawnIds:[],friendlyFireFactor:1},w.rng,0,'pump-shotgun');
   const sounds=new AdditionalAudioEvents(),cues:AudioCue[]=[];
   sounds.capture(w,false,cue=>cues.push(cue));
   for(let i=0;i<7&&!projectile.arrival;i++)advanceWorldCore297(w);
   expect(projectile.arrival).toMatchObject({kind:'impact',effect:'shield',targetKey:key});
   expect(target!.stagger).toBeUndefined();
   const burst=w.events.find(row=>row.shieldImpact397)?.shieldImpact397;
   expect(burst).toMatchObject({pawnId:target!.id,kind,dx:kind==='absorb'?-1:0,dz:0});
   sounds.capture(w,true,cue=>cues.push(cue));
   sounds.capture(w,true,cue=>cues.push(cue));
   expect(cues.filter(cue=>cue.id.includes(':shield:'))).toMatchObject([{kind:sound,x:center.x,z:center.z}]);
   const saved=serializeWorld(w);
   expect(serializeWorld(deserializeWorld(saved))).toBe(saved);
   expect(()=>deserializeWorld(asOldSchema(saved,396))).toThrow(/historical|version396/);
 });
