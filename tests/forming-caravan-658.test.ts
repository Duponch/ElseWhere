import {expect,test} from 'vitest';
import {harness,preparing,away,resumed} from './helpers/group-admission-v412.ts';
import {registryCamp,markCaravanSourceAtHome} from './helpers/world-maps-v255.ts';
import {applyCommand,deserializeCampaign,serializeCampaign,validateWorld} from '../src/sim/index.ts';
import {registeredMap,flushRegisteredMap} from '../src/sim/world-map-context.ts';
import {addMaterial} from '../src/sim/materials.ts';
import {adultAgeTicks} from '../src/sim/animal-life.ts';
import {TAMENESS_DECAY} from '../src/sim/animal-handling.ts';
import {createMedicalRecord,addResolvedInjury} from '../src/sim/injury-state.ts';
import {forceDepartWarning658,lateJoinRefusal658,validFormingCaravanCommand658,waitingGoods658} from '../src/sim/forming-caravan-658.ts';
import {rimWorkGiver} from '../src/sim/work-givers-rimworld.ts';
import {SCHEMA_VERSION} from '../src/sim/types.ts';
import type {Pawn} from '../src/sim/types.ts';
import {asOldSchema} from './scenarios/old-schema.ts';

/** The declared two-person camp with a muffalo and eight stacks of four meals.
 * The formation, its corrections and the unloading are the real commands and engine. */
function camp(animal=true){
 const root=registryCamp(),map=registeredMap(root,root.worldMaps!.rootMapId!)!;
 const beast={id:map.nextId++,species:'muffalo' as const,sex:'female' as const,ageTicks:adultAgeTicks('muffalo'),x:16,z:15,food:1,rest:1,state:'idle' as const,path:[],nextDecision:map.tick,domestic:{since:map.tick,care:'herbal' as const,tameness:5,nextDecay:map.tick+TAMENESS_DECAY}} as unknown as NonNullable<typeof map.wildlife>['animals'][number];
 map.wildlife={profile:'temperate-hares-v1',rng:1,animals:animal?[beast]:[],eatenPlants:0,eatenNutrition:0,eatenItems:0};
 map.piles=map.piles.filter(p=>p.owner.type!=='ground'||p.item!=='survival-meal');
 let placed=0;for(let z=10;z<24&&placed<8;z++)for(let x=10;x<24&&placed<8;x++){if(map.piles.some(p=>p.owner.type==='ground'&&p.owner.x===x&&p.owner.z===z))continue;try{addMaterial(map,'food',4,{type:'ground',x,z},'survival-meal');placed++;}catch{/* impassable declared cell */}}
 flushRegisteredMap(map);for(const pile of map.piles)if(pile.owner.type==='ground'&&pile.item==='survival-meal')markCaravanSourceAtHome(root,pile);
 const sources=map.piles.filter(p=>p.owner.type==='ground'&&p.item==='survival-meal').map(p=>({pileId:p.id,quantity:p.quantity}));
 const [a,b]=map.pawns as [Pawn,Pawn],f=harness(root),mapId=root.worldMaps!.rootMapId!;
 const begin=(people:readonly Pawn[],animals:readonly number[]=[],lines=sources)=>{f.command({type:'group-start',originMapId:mapId,memberIds:people.map(p=>p.id),...animals.length?{animalIds:[...animals]}:{},sources:lines,destination:52});return root.worldGroups!.selectedGroupId!;};
 const units=()=>map.piles.filter(p=>p.item==='survival-meal').reduce((n,p)=>n+p.quantity,0);
 const held=(id:number)=>map.piles.filter(p=>p.owner.type==='inventory'&&p.owner.pawnId===id&&p.item==='survival-meal');
 return {f,root,map,a,b,beast,sources,begin,units,held};
}
const unloading=(f:ReturnType<typeof harness>)=>f.w.worldGroups!.groups.map(r=>r.state).filter(g=>g.phase==='unloading');
const gone=(f:ReturnType<typeof harness>,id:number)=>f.w.worldGroups!.groups.some(r=>r.state.id===id&&'members'in r.state);
const check=(f:ReturnType<typeof harness>)=>{expect(validateWorld(f.w)).toEqual([]);const raw=serializeCampaign(f.w);expect(serializeCampaign(deserializeCampaign(raw))).toBe(raw);};

test('a person taken out unloads alone and the caravan forms on without it (RemovePawnFromCaravan)',()=>{
 const c=camp(),{f,a,b,beast}=c,id=c.begin([a,b],[beast.id]);
 // Until the second person carries something towards the muffalo or has delivered it.
 f.until(()=>{const r=f.w.worldGroups!.groups.find(r=>r.state.id===id)!.state;return 'manifest'in r&&r.cursor>=2&&r.manifest.slice(0,r.cursor).some(l=>l.carrierId===b.id);},3000);
 const before=preparing(f,id),lines=before.manifest.reduce((n,l)=>n+l.quantity,0),total=c.units();
 f.command({type:'forming-remove658',groupId:id,pawnId:b.id});check(f);
 const g=preparing(f,id);
 expect(g.memberIds).toEqual([a.id]);expect(g.manifest.every(l=>l.carrierId===a.id||l.deliveredToAnimal)).toBe(true);
 expect(g.manifest.reduce((n,l)=>n+l.quantity,0)).toBeLessThanOrEqual(lines);
 expect(b.path).toEqual([]);
 f.until(()=>c.held(b.id).length===0&&unloading(f).length===0,1500);
 f.until(()=>gone(f,id),6000);
 expect(away(f,id).members.map(p=>p.id)).toEqual([a.id]);expect(f.map.pawns).toContain(b);
 expect(c.units()+away(f,id).items.filter(p=>p.item==='survival-meal').reduce((n,p)=>n+p.quantity,0)).toBeLessThanOrEqual(total);
 check(f);
},240_000);

test('the last person able to lead taken out, the formation stops and it lays its goods down (StopFormingCaravan)',()=>{
 const c=camp(false),{f,a}=c,id=c.begin([a]);
 f.until(()=>preparing(f,id).cursor>=2,3000);const total=c.units();expect(c.held(a.id).length).toBeGreaterThan(0);
 f.command({type:'forming-remove658',groupId:id,pawnId:a.id});
 expect(f.w.worldGroups!.groups.find(r=>r.state.id===id)!.state).toMatchObject({phase:'unloading',memberIds:[a.id]});check(f);
 f.until(()=>f.w.worldGroups!.groups.length===0,1500);
 expect(c.held(a.id)).toEqual([]);expect(c.units()).toBe(total);
},240_000);

test('a colonist empties a pack animal to storage, one thing at a time (UnloadCarriers)',()=>{
 expect(rimWorkGiver('UnloadCarriers')).toMatchObject({work:'haul'});
 const c=camp(),{f,a,b,beast,map}=c,id=c.begin([a],[beast.id]);
 f.until(()=>preparing(f,id).manifest.filter(l=>l.deliveredToAnimal).length>=3,6000);
 const total=c.units(),loaded=c.held(beast.id).reduce((n,p)=>n+p.quantity,0);expect(loaded).toBeGreaterThanOrEqual(12);
 for(const p of [a,b])f.command({type:'priority',pawnId:p.id,work:'haul',value:1});
 let zone:{x:number;z:number}|undefined;for(let z=2;z<map.height-2&&!zone;z++)for(let x=2;x<map.width-2&&!zone;x++){if(applyCommand(f.w,{type:'stockpile',x,z,enabled:true,capacity:75,filters:{wood:false,food:true}},f.runtime).ok)zone={x,z};}
 expect(zone).toBeDefined();
 // The animal alone leaves the caravan: nobody of its own group can empty it.
 f.command({type:'forming-remove658',groupId:id,pawnId:beast.id});expect(preparing(f,id).animalPreparation).toBeUndefined();check(f);
 const own=unloading(f)[0]!;expect(own).toMatchObject({memberIds:[],animalIds:[beast.id]});
 f.until(()=>map.pawns.some(p=>p.haul?.unload658!==undefined),1500);
 const helper=map.pawns.find(p=>p.haul?.unload658!==undefined)!;expect(helper).toBe(b);check(f);
 // Below 658 neither the task nor the group of an animal alone exists.
 const old=JSON.parse(serializeCampaign(f.w)) as {schemaVersion:number};old.schemaVersion=657;expect(()=>deserializeCampaign(JSON.stringify(old))).toThrow();
 expect(asOldSchema(serializeCampaign(f.w),657)).not.toContain('unload658');
 // The same continuation from the save.
 const copy=resumed(f.w),steps=200;for(let i=0;i<steps;i++){f.step();copy.step();}
 expect(serializeCampaign(copy.w)).toBe(serializeCampaign(f.w));
 f.until(()=>c.held(beast.id).length===0,4000);expect(unloading(f)).toEqual([]);
 f.until(()=>map.pawns.every(p=>!p.haul),1500);
 // What the helpers took out lies in the storage, not beside the animal.
 const stored=map.piles.filter(p=>p.item==='survival-meal'&&p.owner.type==='ground'&&p.owner.x===zone!.x&&p.owner.z===zone!.z).reduce((n,p)=>n+p.quantity,0);
 expect(stored).toBeGreaterThanOrEqual(8);expect(c.units()).toBeLessThanOrEqual(total);
},240_000);

test('a person and an animal join while the caravan loads, and take their share (LateJoinFormingCaravan)',()=>{
 const c=camp(),{f,a,b,beast,map}=c,id=c.begin([a]);
 f.until(()=>preparing(f,id).cursor>=1,3000);
 expect(lateJoinRefusal658(map,b.id)).toBeUndefined();expect(lateJoinRefusal658(map,a.id)).toBe('Déjà dans une caravane en formation.');
 f.command({type:'forming-add658',groupId:id,pawnId:b.id});f.command({type:'forming-add658',groupId:id,pawnId:beast.id});check(f);
 const g=preparing(f,id);expect(g.memberIds).toEqual([a.id,b.id]);expect(g.meeting).toHaveLength(2);expect(g.exits).toHaveLength(2);
 const share=(p:Pawn)=>g.manifest.slice(g.cursor).filter(l=>l.carrierId===p.id).length;
 expect(Math.abs(share(a)-share(b))).toBeLessThanOrEqual(1);expect(share(b)).toBeGreaterThan(0);
 expect(g.animalPreparation!.lines).toMatchObject([{animalId:beast.id,mode:'lead'}]);
 f.until(()=>gone(f,id),9000);
 const g2=away(f,id);expect(g2.members.map(p=>p.id).sort()).toEqual([a.id,b.id].sort());expect(g2.animalOwners!.members.map(x=>x.id)).toEqual([beast.id]);
 expect(g2.items.filter(p=>p.item==='survival-meal').reduce((n,p)=>n+p.quantity,0)).toBeGreaterThan(28);check(f);
},240_000);

test('the forced departure leaves the downed and what is not loaded yet (ForceCaravanDepart)',()=>{
 const c=camp(),{f,a,b,beast,map}=c,id=c.begin([a,b],[beast.id]);
 f.until(()=>preparing(f,id).cursor>=3,3000);
 b.health=createMedicalRecord(f.w.tick);for(const part of ['left-arm','right-arm','left-leg','right-leg'] as const)addResolvedInjury(b.health,part,'bruise',16000,()=>.9);addResolvedInjury(b.health,'torso','bruise',8000,()=>.9);b.state='downed';b.path=[];b.motion=null;flushRegisteredMap(map);
 f.step();
 const g=preparing(f,id),warning=forceDepartWarning658(map,g);
 expect(waitingGoods658(g)).toEqual(warning.waiting);expect(warning.waiting).toMatchObject([{item:'survival-meal'}]);expect(warning.waiting[0]!.quantity).toBeGreaterThan(0);
 expect(warning.staying.map(s=>s.id)).toContain(b.id);
 const left=c.units();
 f.command({type:'forming-depart658',groupId:id});check(f);
 const g2=preparing(f,id);expect(g2.phase).toBe('leaving');expect(g2.memberIds).toEqual([a.id]);expect(g2.cursor).toBe(g2.manifest.length);expect(waitingGoods658(g2)).toEqual([]);
 expect(applyCommand(f.w,{type:'forming-depart658',groupId:id},f.runtime).ok).toBe(false);
 f.until(()=>gone(f,id),4000);expect(map.pawns).toContain(b);expect(b.state).toBe('downed');
 expect(away(f,id).items.filter(p=>p.item==='survival-meal').reduce((n,p)=>n+p.quantity,0)).toBeLessThan(left);check(f);
},240_000);

test('a promised stack that disappears is no longer loaded, the caravan leaves without it',()=>{
 const c=camp(false),{f,a,b,map}=c,id=c.begin([a,b]);
 f.until(()=>preparing(f,id).cursor>=1,3000);
 const g=preparing(f,id),lost=g.manifest.at(-1)!;map.piles=map.piles.filter(p=>p.id!==lost.pileId);flushRegisteredMap(map);
 f.step();const now=preparing(f,id);expect(now.manifest.some(l=>l.pileId===lost.pileId&&l.carriedPileId===undefined)).toBe(false);
 expect(f.w.worldGroups!.events.concat(map.events as never[]).some(e=>/sans des biens disparus/.test((e as {message:string}).message))).toBe(true);
 f.until(()=>gone(f,id),6000);check(f);
},240_000);

test('the commands are read strictly, and only for a caravan that forms',()=>{
 expect(SCHEMA_VERSION).toBeGreaterThanOrEqual(658);
 expect(validFormingCaravanCommand658({type:'forming-remove658',groupId:1,pawnId:2})).toBe(true);
 for(const bad of [{type:'forming-remove658',groupId:1},{type:'forming-remove658',groupId:0,pawnId:2},{type:'forming-depart658',groupId:1,pawnId:2},{type:'forming-add658',groupId:1,pawnId:1.5},null,[]])expect(validFormingCaravanCommand658(bad)).toBe(false);
 const {f,a}=camp(false);expect(applyCommand(f.w,{type:'forming-remove658',groupId:9,pawnId:a.id},f.runtime)).toMatchObject({ok:false});
});
