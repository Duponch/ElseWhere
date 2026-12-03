import {isCapturedCoreData297} from './native-message-capture';
import {ANIMAL_SPECIES_IDS} from '../sim/animal-species';
import {ADDITIONAL_WORLD_CUES,GAME_SOUND_CUE_KINDS} from '../audio/game-sounds';
import type {World,Pawn} from '../sim/types';
import {registeredMapId,selectedRegisteredMap} from '../sim/world-map-context';
import {campaignAuthority,secondaryContext,selectedMap} from '../sim/secondary-site-context';
import type {WildAnimal} from '../sim/wildlife-state';
import type {Mechanoid} from '../sim/mechanoid-state';
import type {PresentationSegment} from '../sim/travel-timing';
import {CORE_HUMAN_REQUIRED297,CORE_HUMAN_OPTIONAL297,CORE_ANIMAL_REQUIRED297,CORE_ANIMAL_OPTIONAL297,CORE_MECH_REQUIRED297,CORE_MECH_OPTIONAL297,
 type CoreActorMode297,type CoreActorProjection297,type CorePhaseAnchor297,type CorePhaseEnvelope297,type CoreProjectileTrace297} from './core-phase-projection-297';

type Data=Record<string,unknown>;
const own=Object.hasOwn;
export const coreInteger297=(n:unknown,min=0,max=Number.MAX_SAFE_INTEGER):n is number=>typeof n==='number'&&Number.isSafeInteger(n)&&n>=min&&n<=max;
export function coreOwnRecord297(v:unknown):v is Data {
 if(!v||typeof v!=='object'||Array.isArray(v)||Object.getPrototypeOf(v)!==Object.prototype)return false;
 return Reflect.ownKeys(v).every(k=>typeof k==='string'&&Object.getOwnPropertyDescriptor(v,k)?.enumerable===true&&own(Object.getOwnPropertyDescriptor(v,k)!,'value'));
}
function exact(v:Data,keys:readonly string[]):boolean{if(Reflect.ownKeys(v).length!==keys.length)return false;for(const k of keys)if(!own(v,k))return false;return true;}
function dense(v:unknown):v is unknown[]{if(!Array.isArray(v)||Object.getPrototypeOf(v)!==Array.prototype||Reflect.ownKeys(v).length!==v.length+1)return false;for(let i=0;i<v.length;i++){const d=Object.getOwnPropertyDescriptor(v,String(i));if(!d?.enumerable||!own(d,'value'))return false;}return true;}
/* readCorePhaseData297 on a captured envelope reads only values made by the
 * fixed capture (native-message-capture.ts): there every object is a frozen
 * Object.prototype record of own enumerable string-keyed data and every array
 * a frozen dense own-data array. On those values both predicates reduce to
 * their kind tests, without rereading every descriptor; everywhere else they
 * are the complete checks. */
let capturedShape297=false;
const rec297=(v:unknown):v is Data=>capturedShape297?v!==null&&typeof v==='object'&&!Array.isArray(v):coreOwnRecord297(v);
const arr297=(v:unknown):v is unknown[]=>capturedShape297?Array.isArray(v):dense(v);
/** Own-data copy only. It creates no native receipt or renderer input. */
export function copyCoreData297<T>(value:T):T {
 const active=new Set<object>(),budget={left:1048576};
 const copy=(v:unknown,depth:number):unknown=>{
  if(--budget.left<0||depth>24)throw Error('Core phase payload budget exceeded');
  if(v===undefined||v===null||typeof v==='string'||typeof v==='boolean')return v;
  if(typeof v==='number'){if(!Number.isFinite(v))throw Error('Nonfinite Core phase number');return v;}
  if(typeof v!=='object'||active.has(v))throw Error('Cyclic or non-data Core phase value');active.add(v);
  try{
   if(dense(v)){const a=v.map(x=>copy(x,depth+1));return Object.freeze(a);}
   if(!coreOwnRecord297(v))throw Error('Core phase requires plain own data');const out:Data={};
   for(const key of Object.keys(v))Object.defineProperty(out,key,{value:copy(v[key],depth+1),enumerable:true,writable:false,configurable:false});return Object.freeze(out);
  }finally{active.delete(v);}
 };
 return copy(value,0) as T;
}
function physicalFields297(required:readonly string[],optional:readonly string[]){
 return {required,optional,allowed:new Set([...required,...optional])};
}
const actorFields297={
 human:physicalFields297(CORE_HUMAN_REQUIRED297,CORE_HUMAN_OPTIONAL297),
 animal:physicalFields297(CORE_ANIMAL_REQUIRED297,CORE_ANIMAL_OPTIONAL297),
 mechanical:physicalFields297(CORE_MECH_REQUIRED297,CORE_MECH_OPTIONAL297)
};
const fields=(kind:CoreActorProjection297['kind'])=>kind==='human'?actorFields297.human:kind==='animal'?actorFields297.animal:actorFields297.mechanical;
export function captureCoreActor297(kind:'human',index:number,actor:Pawn):CoreActorProjection297;
export function captureCoreActor297(kind:'animal',index:number,actor:WildAnimal):CoreActorProjection297;
export function captureCoreActor297(kind:'mechanical',index:number,actor:Mechanoid):CoreActorProjection297;
export function captureCoreActor297(kind:CoreActorProjection297['kind'],index:number,actor:Pawn|WildAnimal|Mechanoid):CoreActorProjection297 {
 const spec=fields(kind),source=actor as unknown as Data,data:Data={};
 for(const key of [...spec.required,...spec.optional]){const d=Object.getOwnPropertyDescriptor(source,key);if(!d){if(spec.required.includes(key))throw Error('Missing physical actor field');continue;}if(!d.enumerable||!own(d,'value'))throw Error('Physical actor field is not own data');Object.defineProperty(data,key,{value:d.value,enumerable:true,writable:true,configurable:true});}
 return copyCoreData297({kind,id:actor.id,index,fields:data}) as unknown as CoreActorProjection297;
}
/** Actual producer contexts only. A legacy secondary has no registry Map ID;
 * identity with the real weakly bound context supplies1, never a public flag. */
export function coreMapId297(w:World):number {
 const root=campaignAuthority(w);
 if(!root.worldMaps){
  if(w!==root){if(root.secondarySite&&secondaryContext(root)===w)return 1;throw Error('Core map is not its actual legacy secondary context');}
  // Projection headers and mapless roots cannot borrow a physical map ID.
  if(w.campaignMap||!Array.isArray(w.tiles))throw Error('Core map requires its actual local owner');
  return 0;
 }
 const id=registeredMapId(w);if(!coreInteger297(id))throw Error('Missing attested active Core map identity');return id;
}
/** No campaign projection/people capture. Select the actual local owner that
 * the same Engine transaction just stepped; a globe-only campaign has none. */
export function physicalVisibleCoreMap297(w:World):World|undefined {
 const root=campaignAuthority(w);if(root.worldMaps)return selectedRegisteredMap(root);
 return Array.isArray(root.tiles)?selectedMap(root):undefined;
}
export function coreAnchor297(w:World,epoch:number,revision:number,core:number,mapId=coreMapId297(w)):CorePhaseAnchor297 {
 if(!coreInteger297(epoch,1)||!coreInteger297(revision,1)||!coreInteger297(core)||!coreInteger297(mapId)||!coreInteger297(w.width,1)||!coreInteger297(w.height,1)||!coreInteger297(w.nextId,1))throw Error('Invalid Core phase anchor');
 const layout={human:w.pawns.map(a=>a.id),animal:(w.wildlife?.animals??[]).map(a=>a.id),mechanical:(w.mechanoids??[]).map(a=>a.id)};
 const ids=[...layout.human,...layout.animal,...layout.mechanical];if(new Set(ids).size!==ids.length||ids.some(id=>!coreInteger297(id,1,w.nextId-1)))throw Error('Invalid Core phase membership');
 return copyCoreData297({epoch,mapId,revision,core,width:w.width,height:w.height,nextId:w.nextId,layout});
}
export function sameCoreLayout297(before:CorePhaseAnchor297|undefined,next:CorePhaseAnchor297):before is CorePhaseAnchor297 {
 return !!before&&before.epoch===next.epoch&&before.mapId===next.mapId&&before.width===next.width&&before.height===next.height
  &&(['human','animal','mechanical'] as const).every(kind=>{
   const current=next.layout[kind],previous=before.layout[kind];
   return current.length===previous.length&&current.every((id,index)=>id===previous[index]);
  });
}
const finite=(v:unknown,min=-Infinity,max=Infinity):v is number=>typeof v==='number'&&Number.isFinite(v)&&v>=min&&v<=max;
const cellKeys297=['x','z'];
const actorHeader297=['kind','id','index','fields'];
const stopKeys297=['from','to','start','end','fromFraction','toFraction','stop297'];
const intervalKeys297=['start','end'];
const cooldownKeys297=['moveCooldown','planCooldown','nextDecision'];
const booleanMotion297=['animalFlight','snowEntryPending','coreMove297','coreMoveWalk297'];
const fractionKeys297=['fromFraction','toFraction'];
const factorKeys297=['speedFactor','terrainDelay'];
const intervalListKeys297=['stagger','stuns'];
const actorStates297=new Set(['idle','moving','working','eating','sleeping','hungry','downed','dead','resting','recreating']);
const motionKeys=new Set(['from','to','start','end','terrainDelay','speedFactor','stagger','stuns','animalFlight','snowEntryPending','edgeStart','fromFraction','toFraction','coreMove297','coreMoveWalk297','stop297']);
/** Captured records have only enumerable string data properties. Avoid
 * allocating an array for every row or point. Inherited names never count. */
function phaseKeys297(v:Data,required:readonly string[],allowed?:ReadonlySet<string>):boolean{
 for(let i=0;i<required.length;i++)if(!own(v,required[i]!))return false;
 if(!capturedShape297){
  const keys=Reflect.ownKeys(v);return allowed?keys.every(k=>typeof k==='string'&&allowed.has(k)):keys.length===required.length;
 }
 if(allowed){
  for(const key in v)if(!allowed.has(key)&&own(v,key))return false;
 }else{
  let count=0;for(const key in v)if(own(v,key)&&++count>required.length)return false;
 }
 return true;
}
const emptyRequired297:readonly string[]=[];
function cell(v:unknown,a:CorePhaseAnchor297,fromOwnedRecord:boolean):boolean {
 return rec297(v)&&(fromOwnedRecord?phaseKeys297(v,cellKeys297):exact(v,cellKeys297))&&coreInteger297(v.x,0,a.width-1)&&coreInteger297(v.z,0,a.height-1);
}
function segment(v:unknown,a:CorePhaseAnchor297,allowStop=true):v is PresentationSegment {
 if(!rec297(v)||!phaseKeys297(v,emptyRequired297,motionKeys)||!cell(v.from,a,own(v,'from'))||!cell(v.to,a,own(v,'to'))||!finite(v.start,0)||!finite(v.end,v.start))return false;
 if(own(v,'stop297'))return allowStop&&v.stop297===true&&phaseKeys297(v,stopKeys297)&&v.start===v.end&&coreInteger297(Number(v.start)*10)&&v.fromFraction===0&&v.toFraction===0&&(v.from as Data).x===(v.to as Data).x&&(v.from as Data).z===(v.to as Data).z;
 for(const k of booleanMotion297)if(own(v,k)&&v[k]!==true)return false;
 if(own(v,'coreMoveWalk297')&&v.coreMove297!==true)return false;
 for(const k of fractionKeys297)if(own(v,k)&&!finite(v[k],0,1))return false;
 if(own(v,'edgeStart')&&!finite(v.edgeStart,0,Number(v.start)))return false;
 for(const k of factorKeys297)if(own(v,k)&&!finite(v[k],k==='speedFactor'?Number.MIN_VALUE:0))return false;
 for(const k of intervalListKeys297)if(own(v,k)){
  const ranges=v[k];if(!arr297(ranges))return false;
  for(let i=0;i<ranges.length;i++){const s=ranges[i];if(!rec297(s)||!phaseKeys297(s,intervalKeys297)||!finite(s.start,0)||!finite(s.end,Number(s.start)))return false;}
 }
 return true;
}
function actor(row:unknown,a:CorePhaseAnchor297):row is CoreActorProjection297 {
 if(!rec297(row)||!phaseKeys297(row,actorHeader297))return false;
 const name=String(row.kind);
 if(!(name==='human'||name==='animal'||name==='mechanical')||!coreInteger297(row.index)||!coreInteger297(row.id,1,a.nextId-1)||!rec297(row.fields))return false;
 const kind=row.kind as CoreActorProjection297['kind'],ids=a.layout[kind];if(ids[row.index]!==row.id)return false;
 const spec=fields(kind),v=row.fields;if(!phaseKeys297(v,spec.required,spec.allowed))return false;
 if(!coreInteger297(v.x,0,a.width-1)||!coreInteger297(v.z,0,a.height-1)||!arr297(v.path)||v.path.length>a.width*a.height)return false;
 for(let i=0;i<v.path.length;i++)if(!cell(v.path[i],a,true))return false;
 if(!actorStates297.has(String(v.state)))return false;
 for(const k of cooldownKeys297)if(own(v,k)&&!finite(v[k],0))return false;
 if(own(v,'heading')&&!finite(v.heading))return false;
 if(own(v,'motion')&&v.motion!==undefined&&v.motion!==null&&!segment(v.motion,a,false))return false;
 return true;
}
export function validCoreTrace297(v:unknown,a:CorePhaseAnchor297,toCore:number):v is CoreProjectileTrace297 {
 if(!rec297(v)||!exact(v,['id','emittedAtCore','endCore','durationCore','delayCore','from','to','emp',...own(v,'arc')?['arc']:[]])||!coreInteger297(v.id,1,a.nextId-1)||!coreInteger297(v.emittedAtCore,0,toCore)||!coreInteger297(v.endCore,Number(v.emittedAtCore))||!finite(v.durationCore,.001)||!finite(v.delayCore,0,1)||v.delayCore!==Math.ceil(v.durationCore)-v.durationCore||v.endCore>v.emittedAtCore+Math.ceil(v.durationCore)||typeof v.emp!=='boolean'||own(v,'arc')&&v.arc!==.2&&v.arc!==2)return false;
 for(const p of [v.from,v.to])if(!rec297(p)||!exact(p,['x','z'])||!finite(p.x)||!finite(p.z))return false;return true;
}
const coreAudioKinds297=new Set(['mining.hit','woodcutting.hit','construction.hit','cooking.work','crafting.work','tailoring.work','butchering.work','research.work','weapon.gunshot','weapon.melee','weapon.impact-ground','weapon.impact-barrier','weapon.impact-flesh','weapon.explosion','door.open','door.close','haul.pickup','haul.drop','farming.sow','farming.harvest','eating.work','cleaning.work','medical.tend','maintenance.work','firefighting.beat','power.switch-on','power.switch-off','deconstruction.work','building.deconstructed','autodoor.open','autodoor.close','weather.thunder','ui.threat','ui.colonist-death','ui.colonist-downed','ui.research-complete','fencegate.move','building.complete','woodcutting.fell','ui.click','ui.reject','ui.panel']);
const audioAnimalSpecies297=new Set<string>(ANIMAL_SPECIES_IDS.filter(s=>s!=='snow-hare'));
for (const kind of ADDITIONAL_WORLD_CUES) coreAudioKinds297.add(kind);
function audioKind297(value:string):boolean {if(coreAudioKinds297.has(value)||GAME_SOUND_CUE_KINDS.has(value)||/^human\.hurt\.(male|female)$/.test(value))return true;const match=/^animal\.(hurt|death)\.([a-z][a-z-]{0,63})$/.exec(value);return !!match&&audioAnimalSpecies297.has(match[2]!)&&!(match[1]==='death'&&match[2]==='red-fox');}
/** Eligibility only; it neither consumes cues nor grants Native admission. */
export function validCoreAudioCues297(cues:unknown,fromCore:number,toCore:number):boolean {
 if(!coreInteger297(fromCore)||!coreInteger297(toCore,fromCore))return false;
 return !(!arr297(cues)||cues.length>128||!cues.every(c=>rec297(c)&&exact(c,['id','tick','kind','x','z',...own(c,'intensity')?['intensity']:[],...own(c,'pitch')?['pitch']:[]])&&typeof c.id==='string'&&c.id.length>0&&c.id.length<=256&&typeof c.kind==='string'&&audioKind297(c.kind)&&finite(c.tick,fromCore/10,toCore/10)&&finite(c.x)&&finite(c.z)&&(!own(c,'intensity')||finite(c.intensity,0,16))&&(!own(c,'pitch')||finite(c.pitch,.25,4))));
}
/** Strict representation validator. Native source, predecessor and rendering
 * authority are checked separately by the private lane owner. */
export function readCorePhaseData297(raw:unknown,a:CorePhaseAnchor297,expectedCore:number,expectedSeq:number,minimumNextId=a.nextId,knownProjectiles:ReadonlySet<number>=new Set(),actorMode:CoreActorMode297='same-civil'):CorePhaseEnvelope297 {
 const captured=isCapturedCoreData297(raw),v=(captured?raw:copyCoreData297(raw)) as unknown;
 const previousCapture=capturedShape297;
 capturedShape297=captured;
 try{
 if(!rec297(v)||!exact(v,['type','epoch','mapId','baseRevision','phaseSeq','nextId','fromCore','toCore','speed','actors','tracks','projectiles','audioCues',...own(v,'poses297')?['poses297']:[],...own(v,'doors297')?['doors297']:[],...own(v,'piles297')?['piles297']:[],...own(v,'paths297')?['paths297']:[],...own(v,'meals297')?['meals297']:[]])||!(v.type==='actor-phase-297'||v.type==='actor-frontier-297'&&actorMode==='frontier')||v.epoch!==a.epoch||v.mapId!==a.mapId||v.baseRevision!==a.revision||v.phaseSeq!==expectedSeq||v.fromCore!==expectedCore||!coreInteger297(v.nextId,minimumNextId)||!coreInteger297(v.toCore,expectedCore)||v.type==='actor-phase-297'&&Math.floor(v.toCore/10)!==Math.floor(a.core/10)||(typeof v.speed!=='number'||![0,1,3,6].includes(v.speed)))throw Error('Invalid Core phase header/predecessor');
 if(!validCoreAudioCues297(v.audioCues,Number(v.fromCore),Number(v.toCore)))throw Error('Invalid confirmed Core audio cues');
 if(!arr297(v.actors)||v.actors.length>a.layout.human.length+a.layout.animal.length+a.layout.mechanical.length)throw Error('Invalid physical actor phase');
 // The normal publisher emits actors in increasing ID order. Prove it on
 // this packet, so a single cursor can join rows with path patches. Public
 // callers may supply any row order: build the ordinary index on disorder.
 let previousId=0,ordered=true;
 for(let i=0;i<v.actors.length;i++){
  const row=v.actors[i];if(!actor(row,a))throw Error('Invalid physical actor phase');
  if(row.id<=previousId)ordered=false;previousId=row.id;
 }
 const actors=v.actors as CoreActorProjection297[];
 let byId:Map<number,CoreActorProjection297>|undefined;
 if(!ordered){
  byId=new Map();
  for(const row of actors){if(byId.has(row.id))throw Error('Invalid physical actor phase');byId.set(row.id,row);}
 }
 if(!arr297(v.tracks)||v.tracks.length>a.nextId||new Set(v.tracks.map(row=>rec297(row)?row.id:undefined)).size!==v.tracks.length)throw Error('Invalid Core motion patches');
 for(const p of v.tracks){if(!rec297(p)||!exact(p,['id','drop','keep','append'])||!coreInteger297(p.id,1,a.nextId-1)||!coreInteger297(p.drop)||!coreInteger297(p.keep)||!arr297(p.append)||!p.append.every(s=>segment(s,a)&&(!rec297(s)||s.stop297!==true||Number(s.start)*10<=Number(v.toCore))))throw Error('Invalid Core motion patch');}
 const p=v.projectiles;if(!rec297(p)||!exact(p,['upserted','removed'])||!arr297(p.upserted)||!arr297(p.removed)||!p.upserted.every(t=>validCoreTrace297(t,{...a,nextId:Number(v.nextId)},Number(v.toCore)))||!p.removed.every(id=>coreInteger297(id,1,Number(v.nextId)-1)&&(knownProjectiles.has(id)||(p.upserted as CoreProjectileTrace297[]).some(t=>t.id===id)))||new Set(p.upserted.map(t=>(t as CoreProjectileTrace297).id)).size!==p.upserted.length||new Set(p.removed).size!==p.removed.length)throw Error('Invalid Core projectile events');
 const births=(p.upserted as CoreProjectileTrace297[]).filter(t=>t.id>=minimumNextId).map(t=>t.id).sort((x,y)=>x-y);
 // A frontier World advances through calm Fulls: ids allocated to non-projectile
 // things (ground traces, items, jobs) are published by the next calm Full.
 // Same-civil phases keep the exact projectile-only allocator contract.
 const allocatorExplained=v.type==='actor-frontier-297'||births.length===Number(v.nextId)-minimumNextId&&births.every((id,i)=>id===minimumNextId+i);
 if(!allocatorExplained||(p.upserted as CoreProjectileTrace297[]).some(t=>t.id<minimumNextId&&!knownProjectiles.has(t.id)))throw Error('Unknown or skipped Core allocator birth');
 if(own(v,'poses297')){const poses=v.poses297;if(v.type!=='actor-frontier-297'||!arr297(poses)||poses.length===0||poses.length>a.layout.human.length||!poses.every(row=>humanPose(row,a))||new Set(poses.map(row=>(row as Data).id)).size!==poses.length)throw Error('Invalid Core pose patches');}
 if(own(v,'doors297')){const doors=v.doors297;if(v.type!=='actor-frontier-297'||!arr297(doors)||doors.length===0||doors.length>Number(v.nextId)||!doors.every(row=>doorPatch(row,Number(v.nextId)))||new Set(doors.map(row=>(row as Data).id)).size!==doors.length)throw Error('Invalid Core door patches');}
 if(own(v,'piles297')){const piles=v.piles297;if(v.type!=='actor-frontier-297'||!arr297(piles)||piles.length===0||piles.length>Number(v.nextId)||!piles.every((row,i)=>pilePatch(row,Number(v.nextId))&&(i===0||Number((row as Data).id)>Number((piles[i-1] as Data).id))))throw Error('Invalid Core pile patches');}
 if(own(v,'meals297')){
  const meals=v.meals297;
  if(v.type!=='actor-frontier-297'||!arr297(meals)||!meals.length||meals.length>a.layout.animal.length)throw Error('Invalid Core meal patches');
  let last=0;
  for(const row of meals){
   if(!rec297(row)||!exact(row,mealPatchKeys297)||!coreInteger297(row.id,last+1,a.nextId-1)||!coreInteger297(row.index,0,a.layout.animal.length-1)
    ||a.layout.animal[row.index]!==row.id||!animalMeal297(row.meal,Number(v.nextId))
    ||row.target!==null&&(row.meal===null||!cell(row.target,a,false)))throw Error('Invalid Core meal patch');
   last=row.id;
  }
 }
 if(own(v,'paths297')){
  const paths=v.paths297;
  if(v.type!=='actor-frontier-297'||!arr297(paths)||!paths.length||paths.length>v.actors.length)throw Error('Invalid Core path patches');
  let last=0,at=0;
  for(let i=0;i<paths.length;i++){
   const path=paths[i];
   if(!rec297(path)||!phaseKeys297(path,pathKeepKeys297)||!coreInteger297(path.id,last+1,a.nextId-1)||!coreInteger297(path.keep,0,a.width*a.height))throw Error('Invalid Core path patches');
   if(!byId)while(at<actors.length&&actors[at]!.id<path.id)at++;
   const row=byId?byId.get(path.id):actors[at];
   if(!row||row.id!==path.id||row.fields.path.length!==0)throw Error('Invalid Core path patches');
   last=path.id;
  }
 }
 return v as unknown as CorePhaseEnvelope297;
 }finally{capturedShape297=previousCapture;}
}
const pathKeepKeys297=['id','keep'];
const mealPatchKeys297=['id','index','meal','target'],mealKeys297=['kind','id','quantity','progress'];
function animalMeal297(meal:unknown,nextId:number):boolean {
 return meal===null||rec297(meal)&&exact(meal,mealKeys297)&&(meal.kind==='plant'||meal.kind==='pile')
  &&coreInteger297(meal.id,1,nextId-1)&&coreInteger297(meal.quantity,1,75)&&(meal.kind!=='plant'||meal.quantity===1)&&finite(meal.progress,0);
}
/** Frontier pile patch: an id and the pile's complete own-data record (with
 * its identity, quantity, item, kind and owner), or null once it is gone. */
function pilePatch(row:unknown,nextId:number):boolean {
 if(!rec297(row)||!exact(row,['id','pile'])||!coreInteger297(row.id,1,nextId-1))return false;
 const p=row.pile;if(p===null)return true;
 return rec297(p)&&p.id===row.id&&finite(p.quantity,0)&&typeof p.item==='string'&&typeof p.kind==='string'&&rec297(p.owner)&&typeof p.owner.type==='string';
}
/** Frontier door patch: an id and the door's own-data state, of which the
 * renderer animates open/from/changedAt (and an autodoor duration). */
function doorPatch(row:unknown,nextId:number):boolean {
 if(!rec297(row)||!exact(row,['id','door'])||!coreInteger297(row.id,1,nextId-1))return false;
 const d=row.door;
 return rec297(d)&&typeof d.open==='boolean'&&finite(d.from,0,1)&&finite(d.changedAt,0)&&(!own(d,'duration')||finite(d.duration,0));
}
/** Frontier pose patch: an anchored human slot, its complete own-data record,
 * the referenced job (or null) and the Worker contact (pose, reach, facing). */
function humanPose(row:unknown,a:CorePhaseAnchor297):boolean {
 if(!rec297(row)||!exact(row,['id','index','actor','job','workPose','reach','yaw']))return false;
 if(!coreInteger297(row.id,1,a.nextId-1)||!coreInteger297(row.index,0,a.layout.human.length-1)||a.layout.human[row.index]!==row.id)return false;
 if(!rec297(row.actor)||row.actor.id!==row.id)return false;
 if(row.job!==null&&!(rec297(row.job)&&coreInteger297(row.job.id,1)))return false;
 const reach=row.reach;
 return coreInteger297(row.workPose,0,1023)&&rec297(reach)&&exact(reach,['x','z'])&&finite(reach.x,-4,4)&&finite(reach.z,-4,4)&&(row.yaw===null||finite(row.yaw));
}
