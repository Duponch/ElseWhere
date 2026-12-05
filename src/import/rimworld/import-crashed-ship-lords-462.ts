import {CRASHED_SHIP_CONTENT_462,CRASHED_SHIP_SCHEMA_462,isCrashedShipKind462} from '../../sim/crashed-ship-state-462.ts';
import {effectiveCore297} from '../../sim/core-phase-297.ts';
import type {Mechanoid} from '../../sim/mechanoid-state.ts';
import type {ImportContext} from './convert.ts';
import {parseCell,referencedThingId,type RwsThing} from './rws-save.ts';
import {at,items,num,text,type XmlNode} from './xml.ts';

type Member={thing:RwsThing;actor:Mechanoid};
export const isCrashedShipLordJob462=(value:string|undefined)=>value==='LordJob_SleepThenMechanoidsDefend'||value==='LordJob_MechanoidsDefend';

/** Reuse the native Core ship duty. A Lord that protects several things, a
 * cluster, or one whose non-defending toil lost the hull has a different owner. */
export function importCrashedShipLord462(ctx:ImportContext,lord:XmlNode,members:readonly Member[],references:ReadonlyMap<string,number>):boolean {
 const {w,notes,save}=ctx,job=at(lord,'lordJob'),kind=job?.attrs?.Class;
 const asleepToil=kind==='LordJob_SleepThenMechanoidsDefend';
 const phase=num(lord,'curLordToilIdx')??0,sleeping=asleepToil&&phase===0;
 const allocator=w.worldMaps,group=allocator?.nextLordId,faction=text(lord,'faction');
 const falseFlag=(name:string)=>text(job,name)===undefined||text(job,name)==='False';
 if(w.schemaVersion<CRASHED_SHIP_SCHEMA_462||!allocator||group===undefined||!Number.isSafeInteger(group)||group>=2147483645
  ||!(asleepToil?(phase===0||phase===1):phase===0)||!faction||text(job,'faction')!==faction
  ||!falseFlag('canAssaultColony')||!falseFlag('isMechCluster')||!falseFlag('awakeOnClamor')
  ||num(job,'defendRadius')!==CRASHED_SHIP_CONTENT_462.defendRadius||items(job,'thingsToNotifyOnDefeat').length
  ||members.length!==items(lord,'ownedPawns').length)return false;
 if(members.some(({actor,thing})=>!actor.worldFaction259||actor.state==='dead'||thing.faction!==faction||actor.raid||actor.temple||actor.site263||actor.crashedShip462||references.get(thing.id)!==1))return false;
 const protectedThings=items(job,'things').map(n=>referencedThingId(text(n)));
 const oldPart=referencedThingId(text(job,'shipPart'));
 if(oldPart&&oldPart!=='null'&&oldPart!=='Null')protectedThings.push(oldPart);
 if(protectedThings.length!==1||!protectedThings[0])return false;
 const id=ctx.thingIds.get(protectedThings[0]),pointRws=parseCell(text(job,'defSpot'));
 const part=w.structures.find(s=>s.id===id)??w.crashedShipIncoming462?.find(p=>p.partId===id)?.part;
 if(!part?.crashedShip462||!isCrashedShipKind462(part.kind)||part.factionId!==members[0]!.actor.worldFaction259!.factionId||!pointRws)return false;
 const point=ctx.coordinates.cell(pointRws);if(!ctx.inside(point))return false;
 const core=effectiveCore297(w),elapsed=num(lord,'ticksInToil')??0;
 if(!Number.isSafeInteger(elapsed)||elapsed<0||elapsed>save.ticksGame)return false;
 const phaseAt=Math.max(0,core-elapsed),bornAtCore=Math.min(phaseAt,part.crashedShip462.landedAtCore);
 if(asleepToil&&members.some(({thing})=>{
  const wake=num(thing.node,'wokeUpTick'),scheduled=num(thing.node,'wakeUpOnTick');
  return scheduled!==undefined&&scheduled>-2147483648
   ||(sleeping?wake!==undefined&&wake>-2147483648:wake===undefined||wake<0||wake>save.ticksGame||Math.max(0,core-(save.ticksGame-wake))!==phaseAt);
 }))return false;
 const duty={revision:1 as const,group,partId:part.id,bornAtCore,awakeAtCore:sleeping?null:phaseAt,point,goal:null,phase:'defend' as const};
 allocator.nextLordId=group+1;
 for(const {actor} of members)actor.crashedShip462={...duty,point:{...point}};
 notes.adapted('colonists',`Défense du fragment ${part.id} : ${members.length} mécanoïde(s) du groupe source repris ${sleeping?'en sommeil':'en défense'}, sur le point d’origine.`);
 return true;
}
