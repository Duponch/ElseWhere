import {expect,test} from 'vitest';
import {harness,olderCamp,preparing,away,exact} from './helpers/group-admission-v412.ts';
import {createMedicalRecord,addResolvedInjury,medicalStatus} from '../src/sim/injury-state.ts';
import {flushRegisteredMap} from '../src/sim/world-map-context.ts';
import type {Pawn,World} from '../src/sim/types.ts';
import {registryCamp,markCaravanSourceAtHome} from './helpers/world-maps-v255.ts';
import {registeredMap} from '../src/sim/world-map-context.ts';
import {addMaterial} from '../src/sim/materials.ts';
import {adultAgeTicks} from '../src/sim/animal-life.ts';
import {validateWorld} from '../src/sim/serialization.ts';

// Declared injuries put a member down after the real formation started; the
// fall itself is a test stimulus, everything after it is played.
function fell(f:ReturnType<typeof harness>,p:Pawn){
 p.health=createMedicalRecord(f.w.tick);
 for(const part of ['left-arm','right-arm','left-leg','right-leg'] as const)addResolvedInjury(p.health,part,'bruise',16000,()=>.9);
 addResolvedInjury(p.health,'torso','bruise',8000,()=>.9);expect(medicalStatus(p.health)).toBe('downed');p.state='downed';p.path=[];p.motion=null;
 flushRegisteredMap(f.map);
}
const run=(version?:number)=>{
 const f=harness(version===undefined?undefined:olderCamp(version)),[a,b]=f.map.pawns;if(!a||!b)throw Error('Declared two-person camp absent');
 const id=f.start([a,b]);
 f.until(()=>{const r=f.w.worldGroups!.groups.find(r=>r.state.id===id);return !!r&&'manifest'in r.state&&(r.state.humanPreparation?.releaseIds.length??0)===0;},200);
 for(let i=0;i<5;i++)f.step();
 fell(f,b);f.step();
 return {f,a,b,id};
};

test('a member who goes down while the caravan forms is carried and departs with it (LordJob_FormAndSendCaravan.Notify_PawnLost)',()=>{
 const {f,a,b,id}=run();
 const g=preparing(f,id);expect(g.humanPreparation!.passengers).toEqual([{pawnId:b.id,carrierId:a.id,phase:'approach'}]);
 expect(g.manifest.slice(g.cursor).every(l=>l.carrierId===a.id)).toBe(true);exact(f.w,'downed-member-kept-567');
 f.until(()=>f.w.worldGroups!.groups.some(r=>r.state.id===id&&'members'in r.state),2400);
 const away1=away(f,id);expect(away1.members).toContain(b);expect(away1.members).toContain(a);expect(b.state).toBe('downed');
 exact(f.w,'downed-member-departed-567');
});

test('before schema 567 the same fall cancels the formation',()=>{
 const {f,id}=run(566);expect(f.w.worldGroups!.groups.some(r=>r.state.id===id)).toBe(false);
});

test('when no colonist is left able to lead, the formation ends',()=>{
 const f=harness(),[a]=f.map.pawns;if(!a)throw Error('Declared camp absent');
 const id=f.start([a]);for(let i=0;i<5;i++)f.step();
 fell(f,a);f.step();expect(f.w.worldGroups!.groups.some(r=>r.state.id===id)).toBe(false);void (null as unknown as World);
});

test('goods carried towards a pack animal go back to the ground and to another member when their carrier falls',()=>{
 const root=registryCamp(),map=registeredMap(root,root.worldMaps!.rootMapId!)!;
 const a={id:map.nextId++,species:'muffalo' as const,sex:'female' as const,ageTicks:adultAgeTicks('muffalo'),x:16,z:15,food:1,rest:1,state:'idle' as const,path:[],nextDecision:map.tick,domestic:{since:map.tick,care:'herbal' as const,tameness:5,nextDecay:map.tick+6000,productFullness:0}};
 map.wildlife={profile:'temperate-hares-v1',rng:1,animals:[a],eatenPlants:0,eatenNutrition:0,eatenItems:0};
 map.piles=map.piles.filter(p=>p.owner.type!=='ground'||p.item!=='survival-meal');
 // Declared provisions on free ground cells near the animal.
 let placed=0;for(let z=10;z<22&&placed<4;z++)for(let x=10;x<22&&placed<4;x++){if(map.piles.some(p=>p.owner.type==='ground'&&p.owner.x===x&&p.owner.z===z))continue;try{addMaterial(map,'food',4,{type:'ground',x,z},'survival-meal');placed++;}catch{/* impassable */}}
 flushRegisteredMap(map);for(const pile of map.piles)if(pile.owner.type==='ground'&&pile.item==='survival-meal')markCaravanSourceAtHome(root,pile);
 const sources=map.piles.filter(p=>p.owner.type==='ground'&&p.item==='survival-meal').map(p=>({pileId:p.id,quantity:p.quantity}));
 const [m1,m2]=map.pawns;if(!m1||!m2)throw Error('Declared two-person camp absent');
 const f=harness(root);
 f.command({type:'group-start',originMapId:root.worldMaps!.rootMapId!,memberIds:[m1.id,m2.id],animalIds:[a.id],sources,destination:52});
 const id=root.worldGroups!.selectedGroupId!;
 // Play until a member holds a line bound for the muffalo.
 let held:{carrier:Pawn;pileId:number}|undefined;
 for(let i=0;i<3000&&!held;i++){f.step();const r=root.worldGroups!.groups.find(r=>r.state.id===id);if(!r||!('manifest'in r.state))break;const g=r.state;
  const line=g.manifest.slice(0,g.cursor).find(l=>l.animalCarrierId===a.id&&!l.deliveredToAnimal);if(line)held={carrier:map.pawns.find(p=>p.id===line.carrierId)!,pileId:line.carriedPileId!};}
 if(!held)throw Error('No goods were carried towards the muffalo');
 const pile=map.piles.find(p=>p.id===held!.pileId)!,other=held.carrier===m1?m2:m1;
 fell(f,held.carrier);f.step();
 const g=preparing(f,id);expect(pile.owner.type).toBe('ground');
 expect(g.manifest.slice(g.cursor).some(l=>l.animalCarrierId===a.id&&l.carrierId===other.id)).toBe(true);
 expect(validateWorld(root)).toEqual([]);
 f.until(()=>root.worldGroups!.groups.some(r=>r.state.id===id&&'members'in r.state),4000);
 const moving=away(f,id);expect(moving.members).toContain(held.carrier);
},120_000);
