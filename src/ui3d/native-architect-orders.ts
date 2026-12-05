import {contiguousMineVeinJobIds437} from '../sim/mine-vein-437';
import {foggedCell256} from '../sim/exploration-state-256';
import {materialAllowedForPlayer256,materialPermissionRefusal256} from '../sim/material-permission-256';
import type {Command,JobKind,World} from '../sim/types';
import type {Tool} from '../ui/layout';

const jobKinds={
 mine:['mine'],'mine-vein':['mine'],chop:['chop'],harvest:['harvest'],cut:['cut'],uninstall:['uninstall'],
 'smooth-surface':['smooth-floor','smooth-wall'],deconstruct:['deconstruct'],
} as const satisfies Partial<Record<Tool,readonly JobKind[]>>;
export type NativeBulkOrder='allow'|'forbid'|'cancel'|'strip'|'haul-chunks'|'open-container'|'fill-in'|keyof typeof jobKinds;
export function hasBulkOrder(tool:Tool):tool is NativeBulkOrder{
 return tool==='fill-in'||tool==='open-container'||tool==='allow'||tool==='forbid'||tool==='cancel'||tool==='strip'||tool==='haul-chunks'||Object.hasOwn(jobKinds,tool);
}
/** Read only, on opening/accepting the menu. The Worker still validates each
 * actual owner and physical restitution through its existing commands. */
export function nativeBulkOrderCommands(world:World,tool:NativeBulkOrder):Command[] {
 if(tool==='allow'||tool==='forbid')return [...world.piles.filter(pile=>{
  const owner=pile.owner,forbidden=tool==='forbid';
  return owner.type==='ground'&&Number.isSafeInteger(owner.x)&&Number.isSafeInteger(owner.z)
   &&owner.x>=0&&owner.z>=0&&owner.x<world.width&&owner.z<world.height
   &&!foggedCell256(world,owner.z*world.width+owner.x)
   &&materialAllowedForPlayer256(pile)===forbidden&&!materialPermissionRefusal256(world,pile,forbidden);
 }).map(pile=>({type:'material-forbid' as const,pileId:pile.id,forbidden:tool==='forbid'})),...world.schemaVersion>=514?world.packed.flatMap(pack=>{
  const o=pack.owner;if(pack.minifiedId514===undefined||o.type!=='ground'||!Number.isSafeInteger(o.x)||!Number.isSafeInteger(o.z)||o.x<0||o.z<0||o.x>=world.width||o.z>=world.height||foggedCell256(world,o.z*world.width+o.x)||!!pack.forbidden514===(tool==='forbid'))return [];
  return [{type:'material-forbid' as const,pileId:pack.minifiedId514,forbidden:tool==='forbid'}];
 }):[]];
 if(tool==='open-container'||tool==='fill-in')return (world.service439??[]).filter(d=>d.kind===(tool==='fill-in'?'fill-in':'open')).map(d=>({type:'service-order',...d,enabled:false}));
 const commands:Command[]=[],scheduled=new Set<number>();
 if(tool!=='strip'&&tool!=='haul-chunks'){
  const kinds:readonly JobKind[]|undefined=tool==='cancel'?undefined:jobKinds[tool];
  for(const job of world.jobs){
   if(scheduled.has(job.id))continue;
   // Roof/sowing/maintenance are automatic work in an area, not designations.
   if(tool==='mine-vein'&&!job.mineVein)continue;
   if(tool==='mine'&&job.mineVein)continue;
   if(kinds?!kinds.includes(job.kind):['repair','fix-breakdown','sow','build-roof','remove-roof'].includes(job.kind))continue;
   if(!job.wallDoor296||job.wallDoor296.manual){commands.push({type:'cancel-job',jobId:job.id});if(job.mineVein)for(const id of contiguousMineVeinJobIds437(world,new Set([job.id])))scheduled.add(id);}
   if(job.wallDoor296?.plan)commands.push({type:'cancel-job',jobId:job.wallDoor296.plan.id});
  }
 }
 if(tool==='cancel'||tool==='haul-chunks')for(const pile of world.piles)if(pile.kind==='chunk'&&pile.owner.type==='ground'&&pile.haulRequested)commands.push({type:'cancel-pile',pileId:pile.id});
 if(tool==='cancel')for(const animalId of world.hunting?.targets??[])commands.push({type:'hunt',animalId,enabled:false});
 if(tool==='cancel')for(const d of world.service439??[])commands.push({type:'service-order',...d,enabled:false});
 if(tool==='cancel'||tool==='strip')for(const designation of world.strip351??[])commands.push({type:'strip-designate',targetId:designation.targetId,enabled:false});
 return commands;
}
