import {scenarioFiring655} from './scenario-rules-655.ts';
import {animalCore256,isAnimalSpecies256} from './animal-core-v256.ts';
import {animalSpecies} from './animal-species.ts';
import {captureStandability} from './furniture-travel.ts';
import {blockedCells} from './pathfinding.ts';
import {candidateAccess} from './candidate-access.ts';
import {captureGeographicRenewalSpace262,type RenewalRandom262} from './geographic-renewal-space-262.ts';
import {constructFreshInitialWildAnimal256} from './initial-animal-constructor-256.ts';
import {INITIAL_ANIMAL_FACTS_256,type InitialAnimalFact256} from './initial-animal-data-256.ts';
import {localBiomeRules256} from './local-biome-rules-v256.ts';
import {actors352,journalLetter352} from './letter-producers-352.ts';
import {isRoofed} from './roof-rules.ts';
import {doorOpenness,isPassageDoor} from './door-rules.ts';
import {footprintCells} from './definitions.ts';
import {effectiveCore297} from './core-phase-297.ts';
import {stopExitTargeting,cancelAnimalExit,atMapEdge} from './wildlife-exit.ts';
import {MAX_WILDLIFE,type WildAnimal} from './wildlife-state.ts';
import {wildlifeRandom} from './wildlife-state.ts';
import {roundWorldInteger} from './world-rivers.ts';
import type {AnimalNavigationReader} from './wildlife-navigation.ts';
import type {Cell,Orientation,World} from './types.ts';

/** Core4871 HerdMigration / ExitMapNear. All distances are map cells and all
 * saved expiry times are Core ticks. This stores one duty on the actual owner. */
export const HERD_MIGRATION_SCHEMA_463=463;
export const HERD_MIGRATION_RADIUS_463=12;
export const HERD_MIGRATION_JOB_CORE_463=999999;
export interface HerdMigration463 {near:Cell;expiresAtCore?:number}
const allowedBiomes=new Set(['sea-ice','ice-sheet','tundra','desert','extreme-desert']);
const facts:Readonly<Record<string,InitialAnimalFact256>>=INITIAL_ANIMAL_FACTS_256;
const f=Math.fround;
const legacyWildness:Readonly<Record<string,number>>={hare:.75,'snow-hare':.75,deer:.75,muffalo:.6,gazelle:.75,dromedary:.25,'red-fox':.75};
const distance=(a:Cell,b:Cell)=>(a.x-b.x)**2+(a.z-b.z)**2;
const edge=(w:Pick<World,'width'|'height'>,c:Cell)=>c.x===0||c.z===0||c.x===w.width-1||c.z===w.height-1;
const randomFor=(value:()=>number):RenewalRandom262=>({
 value,integer:(min,max)=>max<=min?min:min+Math.floor(value()*(max-min)),
 float:(min,max)=>max<=min?f(min):f(f(value()*f(f(max)-f(min)))+f(min)),
});
const edges=(w:Pick<World,'width'|'height'>):Cell[]=>{
 const out:Cell[]=[];
 for(let x=0;x<w.width;x++)out.push({x,z:0},{x,z:w.height-1});
 for(let z=1;z<w.height-1;z++)out.push({x:0,z},{x:w.width-1,z});
 return out;
};
function shuffled<T>(values:readonly T[],random:RenewalRandom262):T[]{
 const out=[...values];
 for(let n=out.length;n>1;){n--;const index=random.integer(0,n+1),last=out[n]!;out[n]=out[index]!;out[index]=last;}
 return out;
}
/** EdgeRoadChance_Ignore and Animal are zero in the acquired Core. A failed
 * hundred attempts uses the same shuffled complete edge fallback. */
export function tryMigrationEdge463(w:Pick<World,'width'|'height'>,random:RenewalRandom262,accept:(cell:Cell)=>boolean):Cell|undefined {
 for(let attempt=0;attempt<100;attempt++){
  let c:Cell;
  if(random.value()<.5)c={x:random.value()<.5?0:w.width-1,z:random.integer(0,w.height)};
  else {const z=random.value()<.5?0:w.height-1;c={x:random.integer(0,w.width),z};}
  if(accept(c))return c;
 }
 return shuffled(edges(w),random).find(accept);
}
/** Core samples eight reachable edges and keeps the farthest from entry.
 * The first selection consumes its own validation draws before execution. */
export function migrationDestination463(w:Pick<World,'width'|'height'>,start:Cell,random:RenewalRandom262,reachable:(cell:Cell)=>boolean):Cell|undefined {
 let best:Cell|undefined;
 for(let attempt=0;attempt<8;attempt++){
  const next=tryMigrationEdge463(w,random,reachable);if(!next)break;
  if(!best||distance(next,start)>distance(best,start))best=next;
 }
 return best;
}
export const herdMigrationCount463=(baseBodySize:number,random:RenewalRandom262):number=>
 Math.max(random.integer(3,6),Math.ceil(f(4/f(baseBodySize))));
export function herdMigrationKinds463(w:World):InitialAnimalFact256[]{
 const biome=localBiomeRules256(w.site?.biome??w.wildlife?.population?.biome,w.schemaVersion);
 if(!biome)return [];
 return biome.wildAnimals.filter(row=>row.commonality>0).flatMap(row=>{
  const fact=facts[row.defId];
  return fact&&fact.species!=='thrumbo'?[fact]:[];
 });
}
export function selectHerdMigrationKind463(w:World,draw:()=>number):InitialAnimalFact256|undefined {
 const rows=herdMigrationKinds463(w);if(!rows.length)return;
 if(rows.length===1)return rows[0];
 const weight=(fact:InitialAnimalFact256)=>f(f(.2)+f(f(.8)*(isAnimalSpecies256(fact.species)?animalCore256(fact.species).stats.Wildness:legacyWildness[fact.species]!)));
 const total=rows.reduce((sum,row)=>f(sum+weight(row)),0);
 let ticket=f(draw()*total);
 for(const row of rows){ticket=f(ticket-weight(row));if(ticket<=0)return row;}
 return rows.at(-1);
}
function captureMigrationSpace(w:World){
 const stands=captureStandability(w),blocked=blockedCells(w,true),empty=new Set<number>();
 // The incident's initial start→end proof forces fences to block every kind.
 for(const s of w.structures)if(s.kind==='fence'||isPassageDoor(s.kind)&&(!s.door?.open||s.door.forbidden||doorOpenness(s,w.tick)<1-1e-9))
  for(const c of footprintCells(s))blocked[c.z*w.width+c.x]=1;
 const geographic=w.site?.revision===3?captureGeographicRenewalSpace262(w):undefined;
 return {
  entry:(random:RenewalRandom262)=>{
   if(geographic)return geographic.entry(random);
   return tryMigrationEdge463(w,random,c=>stands(c)&&!isRoofed(w,c.z*w.width+c.x)&&!blocked[c.z*w.width+c.x]);
  },
  reach:(start:Cell)=>candidateAccess(w,start,blocked,empty),
  nearby:(start:Cell,random:RenewalRandom262)=>{
   if(geographic)return geographic.nearby(start,10,empty,random);
   const reach=candidateAccess(w,start,blocked,empty),choices:Cell[]=[];
   for(let z=Math.max(0,start.z-10);z<=Math.min(w.height-1,start.z+10);z++)for(let x=Math.max(0,start.x-10);x<=Math.min(w.width-1,start.x+10);x++){
    const c={x,z},i=z*w.width+x;if(distance(c,start)<=100&&stands(c)&&reach.has(i))choices.push(c);
   }
   return choices.length?choices[random.integer(0,choices.length)]:undefined;
  },
 };
}
/** No full-map work is paid while this incident is absent. This capture is
 * requested by the storyteller's genuine Misc opportunity only. */
export function captureHerdMigration463(w:World,draw:()=>number){
 if(w.schemaVersion<HERD_MIGRATION_SCHEMA_463||!w.wildlife||!scenarioFiring655()&&!allowedBiomes.has(w.site?.biome??w.wildlife.population?.biome??'')
   ||w.wildlife.animals.length>=MAX_WILDLIFE)return;
 const random=randomFor(draw),space=captureMigrationSpace(w);
 const route=()=>{
  const start=space.entry(random);if(!start)return;
  const reach=space.reach(start),end=migrationDestination463(w,start,random,c=>reach.has(c.z*w.width+c.x));
  return end?{start,end}:undefined;
 };
 if(!selectHerdMigrationKind463(w,draw)||!route())return;
 return {fire():boolean {
  const kind=selectHerdMigrationKind463(w,draw),path=route();if(!kind||!path)return false;
  const count=herdMigrationCount463(kind.baseBodySize,random);
  if(w.wildlife!.animals.length+count>MAX_WILDLIFE||!Number.isSafeInteger(w.nextId+count))return false;
  const made:WildAnimal[]=[];
  for(let i=0;i<count;i++){
   const result=constructFreshInitialWildAnimal256({fact:kind,id:w.nextId+i,cell:path.start,tick:w.tick,random});
   if(result.status==='blocked')return false;
   made.push(result.animal);
  }
  const dx=Math.floor(w.width/2)-path.start.x,dz=Math.floor(w.height/2)-path.start.z;
  const arrivalRotation=(Math.round(Math.atan2(dx,dz)/(Math.PI/2))+4)%4 as Orientation;
  for(const a of made){
   const at=space.nearby(path.start,random)??path.start;
   a.x=at.x;a.z=at.z;a.arrivalRotation=arrivalRotation;a.herdMigration463={near:{...path.end}};a.nextDecision=w.tick;
  }
  w.wildlife!.animals.push(...made);w.nextId+=count;
  w.events.push({tick:w.tick,type:'need',message:`Une migration de ${count} animaux (${animalSpecies(kind.species).label}) traverse la région. Le troupeau poursuit sa route et peut se défendre s’il est provoqué.`});
  if(w.events.length>80)w.events.splice(0,w.events.length-80);
  journalLetter352(w,'neutral','Migration animale',actors352([made[0]!.id]));return true;
 }};
}
type Navigation=ReturnType<AnimalNavigationReader>;
export interface HerdMigrationContext463 {nav:Navigation;takeSearch():boolean;move():void;depart():void}
/** The lord forbids satisfying long needs. Combat, panic and downing retain
 * their earlier native priorities; this lane owns the quiet walk only. */
export function processHerdMigration463(w:World,a:WildAnimal,context:HerdMigrationContext463):boolean {
 const duty=a.herdMigration463;if(!duty)return false;
 if(a.domestic||a.state==='dead'){delete a.herdMigration463;cancelAnimalExit(w,a);return false;}
 if(a.manhunter||a.confusion||a.burning||a.flee||a.threat||a.retaliation||a.strike||a.stun||a.state==='downed')return false;
 if(a.motion&&a.motion.end>w.tick)return true;
 if(a.exiting&&atMapEdge(w,a)&&!a.path.length){
  if(!stopExitTargeting(w,a.id))context.depart();
  return true;
 }
 const core=effectiveCore297(w);
 if(duty.expiresAtCore!==undefined&&core>=duty.expiresAtCore){cancelAnimalExit(w,a);delete duty.expiresAtCore;}
 if(!a.path.length&&a.nextDecision<=w.tick){
  if(!context.takeSearch())return true;
  const random=randomFor(()=>wildlifeRandom(w.wildlife!)),reach=context.nav.wanderSearch(a);
  const near=duty.near,r=HERD_MIGRATION_RADIUS_463;
  const minX=Math.max(0,near.x-r),maxX=Math.min(w.width-1,near.x+r),minZ=Math.max(0,near.z-r),maxZ=Math.min(w.height-1,near.z+r);
  const area=(maxX-minX+1)*(maxZ-minZ+1),accept=(c:Cell)=>distance(c,near)<r*r&&edge(w,c)&&reach.canReach(c);
  let destination:Cell|undefined;
  if(2*w.width+2*w.height-4<area)destination=tryMigrationEdge463(w,random,accept);
  else {
   const attempts=Math.max(roundWorldInteger(Math.sqrt(area)),5);
   for(let n=0;n<attempts&&!destination;n++){const c={x:random.integer(minX,maxX+1),z:random.integer(minZ,maxZ+1)};if(accept(c))destination=c;}
   if(!destination){const cells:Cell[]=[];for(let z=minZ;z<=maxZ;z++)for(let x=minX;x<=maxX;x++)cells.push({x,z});destination=shuffled(cells,random).find(accept);}
  }
  const path=destination?reach.pathTo(destination):undefined;
  if(path&&destination){a.path=path;a.exiting={destination,nextFoodCheck:w.tick+100};duty.expiresAtCore=core+HERD_MIGRATION_JOB_CORE_463;a.state=path.length?'moving':'idle';}
  else a.nextDecision=w.tick+10;
 }
 if(a.path.length)context.move();
 return true;
}
