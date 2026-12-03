import type {ImportContext} from './convert.ts';
import type {GapOrigin} from './gap-origin.ts';
import {at,num,text,type XmlNode} from './xml.ts';
import {referencedThingId} from './rws-save.ts';
import {importedMovementCell,readImportedMovement,applyImportedMovement} from './import-movement.ts';
import {blockedCells,canStep,reachableCells,routeToCell} from '../../sim/pathfinding.ts';
import {allowedAreaAllows} from '../../sim/allowed-area-state.ts';
import {isDiningSeat,seatAt} from '../../sim/dining.ts';
import {recreationSiteValid} from '../../sim/recreation-space.ts';
import {validateRecreation} from '../../sim/recreation-save.ts';
import {reservedServiceCells} from '../../sim/service-reservations.ts';
import {joyTableCapable354} from '../../sim/joy-table-recreation-354.ts';
import {canSocialize} from '../../sim/social.ts';
import type {OrdinaryRecreationTask} from '../../sim/recreation-rules.ts';
import type {Pawn} from '../../sim/types.ts';

type JobContext={ctx:ImportContext;p:Pawn;node:XmlNode;job:XmlNode;driver:XmlNode|undefined;def:string;forced:boolean;toil:number|undefined};
type Outcome={ok:true;detail:string}|{ok:false;reason:string;origin:GapOrigin};
const reject=(reason:string,origin:GapOrigin='source'):Outcome=>({ok:false,reason,origin});

/** Core JobDriver_SocialRelax, JobDriver_PlayBilliards and
 * JobDriver_SitFacingBuilding (PlayPoker). Only durable travel/wait toils are
 * resumed: instant selection/reservation/release toils have no saved outcome.
 * Native tasks own the actual place and shared building claims; source XML,
 * joy, skills, cargo and RNG remain untouched. */
export function bindImportedRecreation452(j:JobContext):Outcome {
 const {ctx,p,node,job,driver,def,toil}=j,w=ctx.w;
 const social=def==='SocialRelax',billiards=def==='Play_Billiards',poker=def==='Play_Poker';
 if(!social&&!billiards&&!poker)return reject('Pilote de loisir non traduit.','importer');
 const cls=social?'JobDriver_SocialRelax':billiards?'JobDriver_PlayBilliards':'JobDriver_PlayPoker';
 if(driver?.attrs?.Class&&![cls,'RimWorld.'+cls].includes(driver.attrs.Class))return reject('Classe du driver de loisir contradictoire.');
 if(!driver||!at(driver,'curToilIndex')||num(driver,'curToilIndex')!==toil)return reject('Toil de loisir absent ou contradictoire.');
 for(const field of ['ended','wantBeginNextToil','asleep'])if(at(driver,field)&&text(driver,field)!=='False')return reject('Driver de loisir terminé, endormi ou en transition.');
 if(at(driver,'nextToilIndex')&&num(driver,'nextToilIndex')!==-1)return reject('Transition de toil de loisir non achevée.');
 if(text(job,'doUntilGatheringEnded')==='True')return reject('La fin de ce jeu dépend du rassemblement Core, absent de cette tâche native.','model');
 if(text(job,'targetC'))return reject(social?'La détente avec boisson et son ingestion finale ne sont pas représentées par la tâche native.':'Troisième cible inattendue du jeu Core.','model');
 if(p.interruptedCargo)return reject('Un objet réellement porté empêche la reprise de ce loisir.','model');
 const buildingId=ctx.thingIds.get(referencedThingId(text(job,'targetA')??'')??''),building=w.structures.find(s=>s.id===buildingId);
 // SocialRelax rewrites its chair target to the exact reserved cell before
 // starting its toils; poker may retain the single-cell chair itself in B.
 const secondId=ctx.thingIds.get(referencedThingId(text(job,'targetB')??'')??''),second=w.structures.find(s=>s.id===secondId);
 const cell=importedMovementCell(ctx,job,'targetB'),target=cell??(poker&&second&&isDiningSeat(second.kind)&&second.kind!=='couch'?{x:second.x,z:second.z}:undefined);
 if(!building||!target)return reject('Bâtiment ou place exacte du loisir absent.');
 if(social?!canSocialize(w,p,true):!joyTableCapable354(p,billiards?'billiards':'poker'))return reject('Capacités nécessaires au loisir indisponibles.','model');
 const activeToil=billiards?3:1,travel=toil===activeToil-1,active=toil===activeToil;
 if(!travel&&!active)return reject('Toil instantané de sélection, réservation ou fin de loisir non repris.','importer');
 const left=num(driver,'ticksLeftThisToil'),duration=billiards?600:4000;
 if(active&&(!Number.isSafeInteger(left)||left!<=0||left!>duration||p.x!==target.x||p.z!==target.z||p.moveCooldown!==0||(p.motion?.end??0)>w.tick||text(node,'pather/moving')==='True'))return reject('Attente de loisir hors de sa place réelle ou de son horloge source.');
 const activity=social?'social-relax':billiards?'billiards':'poker',seat=billiards?undefined:w.structures.find(s=>isDiningSeat(s.kind)&&seatAt(s,target));
 if(second&&(!poker||!seat||second.id!==seat.id))return reject('Siège source différent de la place de loisir conservée.','model');
 let elapsed=active?Math.floor((duration-left!)/10):0,since354:number|undefined,shot354:number|undefined;
 if(billiards){
  const start=num(driver,'startTick'),now=ctx.save.ticksGame;
  if(!Number.isSafeInteger(start)||start!<0||start!>now)return reject('Début de partie de billard absent ou incohérent.');
  const age=now-start!;
  if(age>=4000||Math.floor(age/10)>w.tick)return reject('Horloge de partie de billard hors de la durée représentable.','model');
  shot354=active?Math.floor((600-left!)/10):0;
  if(active&&age<600-left!)return reject('Le coup de billard précède le début sauvegardé de la partie.');
  elapsed=Math.floor(age/10);
  // The native clock is integral in ten-Core-tick units. A first travel
  // shorter than one unit has no elapsed native game yet.
  if(active||elapsed>0)since354=w.tick-elapsed;
 }
 const task:OrdinaryRecreationTask={activity,buildingId:building.id,target,...seat?{seatId:seat.id}:{},phase:travel?'travel':'active',elapsed,...billiards?{shot354,...since354!==undefined?{since354}:{}}:{}};
 if(!allowedAreaAllows(w,p,target)||!recreationSiteValid(w,task))return reject('Bâtiment, siège ou contact réel du loisir incompatible avec la carte conservée.','model');
 if(reservedServiceCells(w,p.id).has(ctx.index(target)))return reject('Place réelle du loisir déjà réservée par une autre tâche native.','model');
 if(travel&&text(node,'pather/moving')!=='False'){
  const destination=text(node,'pather/destination'),savedCell=importedMovementCell(ctx,node,'pather/destination'),savedId=ctx.thingIds.get(referencedThingId(destination??'')??''),mode=text(node,'pather/peMode');
  if(mode&&mode!=='OnCell'||destination&&!(savedCell?savedCell.x===target.x&&savedCell.z===target.z:!!seat&&savedId===seat.id))return reject('Destination ou mode de contact du trajet Core contradictoire.');
 }
 const blocked=travel?blockedCells(w):undefined,occupied=new Set<number>(),movement=travel?readImportedMovement(ctx,p,node,from=>{
  const path=routeToCell(w,target,reachableCells(w,from,blocked!,occupied));return path&&path.every(c=>allowedAreaAllows(w,p,c))?path:undefined;
 },(from,to)=>canStep(w,from,to,blocked!,occupied)&&allowedAreaAllows(w,p,to)):undefined;
 if(travel&&!movement)return reject('Place réelle du loisir inaccessible.','model');
 const old={...p,recreation:{...p.recreation}};
 p.recreation={...p.recreation,task};p.planCooldown=0;
 if(movement)applyImportedMovement(p,movement);else{p.path=[];p.moveCooldown=0;delete p.motion;p.state='recreating';}
 const errors=validateRecreation(w,w.schemaVersion);
 if(errors.length){for(const key of Object.keys(p))if(!Object.hasOwn(old,key))delete (p as unknown as Record<string,unknown>)[key];Object.assign(p,old);return reject(errors.join(' '),'model');}
 return {ok:true,detail:'Même bâtiment et même place Core réservés par la tâche native. '+(billiards?'Début de partie et progression du coup conservés à la résolution native de dix ticks Core; âge de partie utilisé comme compteur local. ':'Attente conservée à la résolution native de dix ticks Core. ')+(movement?.detail??'Aucun gain de loisir ni expérience accordé pendant l’import.')};
}
