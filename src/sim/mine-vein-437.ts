import type {AreaCommand,Job,Tile,World} from './types.ts';
import type {AreaQuery} from './designation.ts';
import {foggedCell256} from './exploration-state-256.ts';
import {inBounds} from './pathfinding.ts';
import {strokeBounds,validStrokeCells} from './designation-stroke.ts';

/** Core Designator_MineVein / FloodFiller: visible, same ThingDef, cardinal
 * connectivity. The ore family is the exact Mineable ThingDef in this model. */
export const veinOre437=(tile:Tile|undefined):Tile['ore']=>tile?.terrain==='rock'&&!tile.collapsedRock?tile.ore:undefined;
const neighbours=(w:Pick<World,'width'|'height'>,i:number):number[]=>{
 const x=i%w.width,z=Math.floor(i/w.width),out:number[]=[];
 // Verse.GenAdj.CardinalDirectionsAround, with the local map Z reflected.
 if(z+1<w.height)out.push(i+w.width);if(x>0)out.push(i-1);
 if(z>0)out.push(i-w.width);if(x+1<w.width)out.push(i+1);return out;
};
const mineJobs=(w:World)=>new Map(w.jobs.filter(j=>j.kind==='mine').map(j=>[j.z*w.width+j.x,j]));
function flood(w:World,root:number,ore:Tile['ore'],pass:(i:number)=>boolean):number[]{
 if(!ore||veinOre437(w.tiles[root])!==ore||!pass(root))return [];
 const queue=[root],seen=new Set(queue);
 for(let n=0;n<queue.length;n++)for(const i of neighbours(w,queue[n]!))if(!seen.has(i)){
  seen.add(i);if(veinOre437(w.tiles[i])===ore&&pass(i))queue.push(i);
 }
 return queue;
}
export function queryMineVeinArea437(w:World,c:AreaCommand):AreaQuery{
 if(w.schemaVersion<437)return {ok:false,code:'invalid-command',reason:'Cette partie historique ne permet pas le minage de filon.'};
 if(!c.from||!c.to||!inBounds(w,c.from.x,c.from.z)||!inBounds(w,c.to.x,c.to.z))return {ok:false,code:'out-of-bounds',reason:'Rectangle hors de la carte.'};
 if(!validStrokeCells(w,c)||c.floor!==undefined||c.targetZoneId!==undefined)return {ok:false,code:'invalid-command',reason:'Tracé de filon invalide.'};
 const bounds=strokeBounds(c),roots=c.cells??Array.from({length:(bounds.maxX-bounds.minX+1)*(bounds.maxZ-bounds.minZ+1)},(_,n)=>(bounds.minZ+Math.floor(n/(bounds.maxX-bounds.minX+1)))*w.width+bounds.minX+n%(bounds.maxX-bounds.minX+1));
 const jobs=mineJobs(w),blocked=new Set(w.jobs.filter(j=>j.kind!=='mine').map(j=>j.z*w.width+j.x)),selected=new Set<number>();let skipped=0;
 for(const root of roots){
  if(selected.has(root))continue;
  const ore=veinOre437(w.tiles[root]);
  if(!ore||foggedCell256(w,root)||jobs.get(root)?.mineVein){skipped++;continue;}
  for(const i of flood(w,root,ore,i=>!foggedCell256(w,i)&&!jobs.get(i)?.mineVein&&!blocked.has(i)))selected.add(i);
 }
 return {ok:true,bounds,cells:[...selected],selected:selected.size+skipped,skipped};
}
/** Reuse the actual Mine Job and its captured pick cadence/worker when an
 * ordinary Mine designation becomes MineVein. No work occurs on designation. */
export function designateMineVeinCells437(w:World,cells:readonly number[]):number{
 const jobs=mineJobs(w);let affected=0;
 for(const i of cells){
  const existing=jobs.get(i);if(existing){if(!existing.mineVein){existing.mineVein=true;affected++;}continue;}
  const job:Job={id:w.nextId++,kind:'mine',mineVein:true,x:i%w.width,z:Math.floor(i/w.width),orientation:0,footprint:'standard',status:'pending',reservedBy:null,progress:0,escrow:{wood:0,food:0}};
  w.jobs.push(job);jobs.set(i,job);affected++;
 }
 return affected;
}
/** JobDriver_Mine.DoDamage calls this after DestroyMined has revealed rock.
 * It tries eight adjacent roots; each component itself uses cardinal edges. */
export function expandMinedVein437(w:World,cell:{x:number;z:number},ore:Tile['ore']):void{
 if(w.schemaVersion<437||!ore)return;
 const jobs=mineJobs(w),claimed=new Set<number>();
 for(const [dx,dz] of [[0,-1],[1,0],[0,1],[-1,0],[1,1],[1,-1],[-1,-1],[-1,1]]){
  if(!inBounds(w,cell.x+dx!,cell.z+dz!))continue;
  const root=(cell.z+dz!)*w.width+cell.x+dx!;
  for(const i of flood(w,root,ore,i=>!foggedCell256(w,i)&&!jobs.get(i)?.mineVein&&!claimed.has(i)))claimed.add(i);
 }
 designateMineVeinCells437(w,[...claimed]);
}
/** Cancel only the surviving contiguous designations. An excavated gap splits
 * the component, exactly like Designator_MineVein.RemoveContiguousDesignations. */
export function contiguousMineVeinJobIds437(w:World,ids:ReadonlySet<number>):Set<number>{
 const result=new Set(ids);if(w.schemaVersion<437)return result;
 const jobs=mineJobs(w),visited=new Set<number>();
 for(const [i,job]of jobs)if(ids.has(job.id)&&job.mineVein&&!visited.has(i))for(const n of flood(w,i,veinOre437(w.tiles[i]),n=>!!jobs.get(n)?.mineVein)){visited.add(n);result.add(jobs.get(n)!.id);}
 return result;
}
export function validateMineVein437(w:World,version:number):string[]{
 const errors:string[]=[];
 for(const job of w.jobs){
  const d=Object.getOwnPropertyDescriptor(job,'mineVein');
  if(!d){if('mineVein'in job)errors.push('Inherited mine vein designation.');continue;}
  if(version<437||!Object.hasOwn(d,'value')||!d.enumerable||d.value!==true||job.kind!=='mine'||!veinOre437(w.tiles[job.z*w.width+job.x])||foggedCell256(w,job.z*w.width+job.x))errors.push('Invalid or future mine vein designation.');
 }
 return errors;
}
/** Raw historical boundaries must reject even an undefined field, including
 * nested local map owners, before any migration can erase that evidence. */
export function validMineVeinTransport437(value:unknown,version:number):boolean{
 const active=new Set<object>();
 const walk=(v:unknown):boolean=>{
  if(!v||typeof v!=='object')return true;if(active.has(v))return false;active.add(v);
  if(!Array.isArray(v)&&Object.getPrototypeOf(v)!==Object.prototype)return false;
  const flag=Object.getOwnPropertyDescriptor(v,'mineVein');
  if(flag&&(version<437||!Object.hasOwn(flag,'value')||flag.enumerable!==true||flag.value!==true||(v as Job).kind!=='mine')||!flag&&'mineVein'in v)return false;
  for(const key of Array.isArray(v)?Object.keys(v):['world','jobs','worldMaps','maps','sites','map','secondarySite','campaignMap','campaign','worldGroups','groups','group','context','state','upserted']){
   if(!Object.hasOwn(v,key))continue;
   const d=Object.getOwnPropertyDescriptor(v,key)!;if(!Object.hasOwn(d,'value'))return false;
   if(key==='mineVein'&&(version<437||d.value!==true||(v as Job).kind!=='mine'))return false;
   if(!walk(d.value))return false;
  }
  active.delete(v);return true;
 };
 try{return walk(value);}catch{return false;}
}
