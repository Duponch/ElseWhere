import {HERD_MIGRATION_RADIUS_463,HERD_MIGRATION_JOB_CORE_463} from '../../sim/herd-migration-463.ts';
import {validHerdMigration463} from '../../sim/herd-migration-save-463.ts';
import {createAnimalNavigationReader} from '../../sim/wildlife-navigation.ts';
import {validWildlifeMotionTiming} from '../../sim/wildlife-save.ts';
import {effectiveCore297} from '../../sim/core-phase-297.ts';
import type {Cell} from '../../sim/types.ts';
import type {WildAnimal} from '../../sim/wildlife-state.ts';
import {at,items,num,text} from './xml.ts';
import {parseCell,referencedThingId} from './rws-save.ts';
import type {ImportContext} from './convert.ts';

/** Reconnect the readable neutral Core lord to those exact imported animals.
 * The lord stores a shared near/radius, while each animal owns its Goto toil. */
export function importHerdMigrations463(ctx:ImportContext):void {
 const lords=items(ctx.map.node,'lordManager/lords').filter(lord=>{
  const cls=at(lord,'lordJob')?.attrs?.Class;return cls==='LordJob_ExitMapNear'||cls==='Verse.AI.Group.LordJob_ExitMapNear';
 });
 if(!lords.length)return;
 const animals=new Map((ctx.w.wildlife?.animals??[]).map(a=>[a.id,a])),claims=new Set<number>(),sourceThings=new Map(ctx.map.things.map(t=>[t.id,t]));
 let nav:ReturnType<typeof createAnimalNavigationReader>|undefined;
 const nowCore=effectiveCore297(ctx.w),translated=(time:number)=>nowCore-(ctx.save.ticksGame-time);
 for(const lord of lords){
  const job=at(lord,'lordJob'),cls=job?.attrs?.Class;
  if(cls!=='LordJob_ExitMapNear'&&cls!=='Verse.AI.Group.LordJob_ExitMapNear')continue;
  const label='Migration animale',fail=(reason:string)=>ctx.notes.def('active-jobs',label,'dropped',undefined,reason,1,'model');
  const position=parseCell(text(job,'near')),radius=num(job,'radius'),locomotion=text(job,'locomotion');
  if(!position||radius!==HERD_MIGRATION_RADIUS_463||locomotion!=='Walk'||text(job,'canDig')==='True'||text(job,'useAvoidGridSmart')==='True'||num(lord,'curLordToilIdx')!==0){fail('La cible, le rayon, l’allure ou la phase du départ Core ne correspond pas au pilote natif.');continue;}
  const faction=text(lord,'faction');if(faction&&faction!=='null'){fail('Une mission de départ avec faction ne représente pas une migration sauvage.');continue;}
  const near=ctx.coordinates.cell(position),staged:{animal:WildAnimal;projection:WildAnimal}[]=[];
  let reason:string|undefined;
  for(const reference of items(lord,'ownedPawns')){
   const sourceId=referencedThingId(text(reference)??''),id=sourceId?ctx.thingIds.get(sourceId):undefined;
   const animal=id===undefined?undefined:animals.get(id),source=sourceId?sourceThings.get(sourceId):undefined;
   if(!animal||!source||claims.has(animal.id)||staged.some(r=>r.animal===animal)){reason='Un membre du troupeau est absent, répété ou rattaché à plusieurs missions.';break;}
   if(animal.domestic||animal.hive||animal.traderCarrier390||animal.state==='dead'){reason='Le propriétaire converti du membre ne permet pas une migration sauvage.';break;}
   const rawActive=at(source.node,'jobs/curJob'),active=rawActive?.attrs?.IsNull==='True'?undefined:rawActive,def=text(active,'def'),target=parseCell(text(active,'targetA'));
   const state:NonNullable<WildAnimal['herdMigration463']>={near:{...near}};
   const projection={...animal,herdMigration463:state};
   if(active){
    if(def!=='Goto'||text(active,'exitMapOnArrival')!=='True'||text(active,'locomotionUrgency')!=='Walk'||!target){reason='Le travail individuel de migration n’est pas un trajet de sortie lisible.';break;}
    const expiry=num(active,'expiryInterval');
    // Goto stores its actual expiry beside startTick. A target-only path
    // without that clock cannot acquire a fresh 999999-Core lifetime.
    const started=num(active,'startTick');
    if(expiry!==HERD_MIGRATION_JOB_CORE_463||!Number.isSafeInteger(started)||started!<0||started!>ctx.save.ticksGame){reason='Le délai original du trajet de migration ne peut pas être reconstitué.';break;}
    const destination=ctx.coordinates.cell(target);
    const search=(nav??=createAnimalNavigationReader(ctx.w))(animal).wanderSearch(animal),path=search.pathTo(destination);
    if(!path){reason='Le point de sortie du trajet source est inaccessible sur la carte convertie.';break;}
    state.expiresAtCore=translated(started!+expiry);
    projection.path=path;projection.exiting={destination,nextFoodCheck:ctx.w.tick+100};projection.nextDecision=ctx.w.tick;
    projection.state=path.length?'moving':'idle';
    const total=num(source.node,'pather/nextCellCostInitial')??0,left=num(source.node,'pather/nextCellCostLeft')??0;
    if(left>0&&left<total){
     const rawNext=parseCell(text(source.node,'pather/nextCell')),next=rawNext?ctx.coordinates.cell(rawNext):undefined;
     if(!next||!path[0]||next.x!==path[0].x||next.z!==path[0].z||text(source.node,'pather/moving')==='False'){reason='Le pas de déplacement payé par Core ne correspond pas à la route convertie.';break;}
     const from:Cell={x:animal.x,z:animal.z},motion={from,to:next,start:(nowCore-(total-left))/10,end:(nowCore+left)/10,speedFactor:30*Math.hypot(next.x-from.x,next.z-from.z)/total,terrainDelay:0};
     if(!validWildlifeMotionTiming(ctx.w.tick,ctx.w.schemaVersion,animal,motion,nowCore)){reason='Le coût du pas payé ne respecte pas le corps et l’allure de cet animal.';break;}
     projection.motion=motion;projection.x=next.x;projection.z=next.z;projection.path=path.slice(1);
    }else if(left!==0&&left!==total){reason='Le compteur du pas source est contradictoire.';break;}
   }else if(animal.path.length||animal.motion&&animal.motion.end>ctx.w.tick){reason='Le déplacement converti ne possède pas son travail source.';break;}
   if(!validHerdMigration463(ctx.w,ctx.w.schemaVersion,projection)){reason='La destination ou l’horloge Core du troupeau est hors des bornes natives.';break;}
   staged.push({animal,projection});
  }
  if(reason||!staged.length){fail(reason??'La mission ne contient aucun animal local identifiable.');continue;}
  for(const {animal,projection} of staged){Object.assign(animal,projection);claims.add(animal.id);animal.nextDecision=Math.min(animal.nextDecision,ctx.w.tick);}
  ctx.notes.def('active-jobs',label,'adapted','migration animale',`La cible de sortie et les ${staged.length} membres réels sont conservés. Les étapes non lisibles restent déclarées.`,1,'model');
 }
}
