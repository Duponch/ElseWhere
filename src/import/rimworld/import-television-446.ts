import type {ImportContext} from './convert.ts';
import {at,num,text,type XmlNode} from './xml.ts';
import {referencedThingId} from './rws-save.ts';
import {importedMovementCell,readImportedMovement,applyImportedMovement} from './import-movement.ts';
import {blockedCells,canStep,reachableCells,routeToCell} from '../../sim/pathfinding.ts';
import {allowedAreaAllows} from '../../sim/allowed-area-state.ts';
import {validateRecreation} from '../../sim/recreation-save.ts';
import {recreationSiteValid} from '../../sim/recreation-space.ts';
import {isBedKind} from '../../sim/bed-kinds.ts';
import {isDiningSeat,seatAt} from '../../sim/dining.ts';
import {bedTelevisionSiteValid446} from '../../sim/bed-television-446.ts';
import {pawnBody} from '../../sim/health-rules.ts';
import type {Pawn} from '../../sim/types.ts';
import type {OrdinaryRecreationTask} from '../../sim/recreation-rules.ts';
import type {GapOrigin} from './gap-origin.ts';

export function bindImportedTelevision446(ctx:ImportContext,p:Pawn,node:XmlNode,job:XmlNode,driver:XmlNode|undefined):
 {ok:true;detail:string}|{ok:false;reason:string;origin:GapOrigin} {
 const reject=(reason:string,origin:GapOrigin='source')=>({ok:false as const,reason,origin}),w=ctx.w;
 const structure=(key:string)=>w.structures.find(s=>s.id===ctx.thingIds.get(referencedThingId(text(job,key)??'')??'')),tv=structure('targetA'),third=structure('targetC'),
  hasThird=!!text(job,'targetC')&&text(job,'targetC')!=='null',bed=third&&isBedKind(third.kind)?third:undefined,target=importedMovementCell(ctx,job,'targetB');
 if(!tv||!target||p.interruptedCargo||hasThird&&!third)return reject('Télévision, case ou meuble cible exact absent.');
 if(bed&&w.schemaVersion<446)return reject('Télévision couchée indisponible dans ce schéma.','model');
 const cls=driver?.attrs?.Class;if(cls&&cls!=='JobDriver_WatchTelevision'&&cls!=='RimWorld.JobDriver_WatchTelevision')return reject('Classe du driver de télévision contradictoire.');
 if(!driver||!at(driver,'curToilIndex'))return reject('Toil de télévision absent.');
 for(const field of ['ended','wantBeginNextToil','asleep'])if(at(driver,field)&&text(driver,field)!=='False')return reject('Driver de télévision terminé, endormi ou en transition.');
 if(at(driver,'nextToilIndex')&&num(driver,'nextToilIndex')!==-1)return reject('Transition de toil de télévision non achevée.');
 const toil=num(driver,'curToilIndex'),activeToil=bed?2:1,travel=toil===activeToil-1,left=num(driver,'ticksLeftThisToil');
 if(!travel&&toil!==activeToil)return reject('Toil instantané de télévision non repris.','importer');
 if(travel&&text(node,'pather/moving')!=='False'){
  const destination=text(node,'pather/destination'),cell=importedMovementCell(ctx,node,'pather/destination'),mode=text(node,'pather/peMode');
  if(mode&&mode!=='OnCell'||destination&&(cell?cell.x!==target.x||cell.z!==target.z:!bed||ctx.thingIds.get(referencedThingId(destination)??'')!==bed.id))return reject('Destination ou mode d’arrivée source contradictoire avec la place de télévision.');
 }
 if(!travel&&(!Number.isSafeInteger(left)||left!<=0||left!>4000||p.x!==target.x||p.z!==target.z||p.moveCooldown!==0||(p.motion?.end??0)>w.tick))return reject('Attente de télévision hors de sa place ou de son horloge source.');
 const body=pawnBody(p);if(!body.canBeAwake||body.capacities.sight<=0)return reject('Spectateur incapable de regarder la télévision.','model');
 const seat=!bed?w.structures.find(s=>isDiningSeat(s.kind)&&seatAt(s,target)):undefined;
 if(hasThird&&!bed&&(!seat||seat.id!==third?.id))return reject('Siège source différent de la place de télévision conservée.','model');
 const task:OrdinaryRecreationTask={activity:'watch-television',buildingId:tv.id,target,...bed?{televisionBedId446:bed.id}:seat?{seatId:seat.id}:{},phase:travel?'travel':'active',elapsed:travel?0:Math.floor((4000-left!)/10)};
 if(bed?!bedTelevisionSiteValid446(w,p,task,tv):!recreationSiteValid(w,task))return reject('Lit, place, orientation ou visibilité de télévision incompatible avec la carte conservée.','model');
 const blocked=travel?blockedCells(w):undefined,occupied=new Set<number>(),movement=travel?readImportedMovement(ctx,p,node,from=>{
  const path=routeToCell(w,target,reachableCells(w,from,blocked!,occupied));return path&&path.every(c=>allowedAreaAllows(w,p,c))?path:undefined;
 },(from,to)=>canStep(w,from,to,blocked!,occupied)&&allowedAreaAllows(w,p,to)):undefined;
 if(travel&&!movement)return reject('Place de télévision inaccessible.','model');
 const old={...p,recreation:{...p.recreation}};
 p.recreation={...p.recreation,task};p.planCooldown=0;
 if(movement)applyImportedMovement(p,movement);else{p.path=[];p.moveCooldown=0;delete p.motion;p.state='recreating';}
 const errors=validateRecreation(w,w.schemaVersion);
 if(errors.length){for(const key of Object.keys(p))if(!Object.hasOwn(old,key))delete (p as unknown as Record<string,unknown>)[key];Object.assign(p,old);return reject(errors.join(' '),'model');}
 return {ok:true,detail:(bed?'Même télévision, lit et place de couchage Core conservés. ':'Même télévision et place Core conservées. ')+(movement?.detail??'Attente reprise sans gain de loisir pendant l’import; horloge locale de dix ticks Core.')};
}
