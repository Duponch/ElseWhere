/**
 * Schema 649: a colonist mans the player's mortar, as in Core 1.6.
 *
 * Core: CompMannable (the "Man" order, manWorkType Violent), JobDriver_ManTurret
 * (refuel the barrel, load a shell, go to the interaction cell, man for a tick
 * every tick), Building_TurretGun (forced target, hold fire, TryFindNewTarget,
 * burst cooldown counted only while manned), CompChangeableProjectile and its
 * allowed shells (MortarShells but firefoam and antigrain by default),
 * CompRefuelable of the mortar (a reinforced barrel gives 20 shots).
 */
import {isColonist} from './affiliation.ts';
import {violentWorkRefusal} from './colonist-backgrounds.ts';
import {candidateAccess} from './candidate-access.ts';
import {effectiveCore297} from './core-phase-297.ts';
import {healthRandom} from './health.ts';
import {materialAllowedForPlayer256} from './material-permission-256.ts';
import {refreshStock,reservedSource} from './materials.ts';
import {MORTAR_BARREL_404,MORTAR_BARREL_SHOTS_404,MORTAR_SHELLS_404,MORTAR_WARMUP_404,isMortarShell404,type MortarShell404} from './mortar-shells-404.ts';
import {foreignMortar644,mortarCapable404,mortarContact404} from './mortar-404.ts';
import {turretTargetAllowed} from './mini-turret.ts';
import {markPileContentWrite379} from './ordinary-pile-source-379.ts';
import {blockedCells,routeToCell} from './pathfinding.ts';
import {appendPileEntries,filterPileEntries} from './pile-identity-directory.ts';
import {roofKindAt} from './roof-rules.ts';
import {structureById,structuresOfKind} from './structure-navigation.ts';
import {planPawnDrops,releaseWork} from './work-release.ts';
import {dropRetainingIdentity} from './ground-placement.ts';
import {clearQueuedOrders} from './player-orders.ts';
import {cancelShooting} from './shooting-state.ts';
import {cancelMelee} from './melee-state.ts';
import type {NeedContext} from './needs.ts';
import type {Cell,CommandResult,MaterialPile,Pawn,Structure,World} from './types.ts';

export const MORTAR_MAN_SCHEMA_649=649;
/** JobDriver_ManTurret: shells and barrels are searched within 40 cells of
 * the mortar; refuelling waits 240 ticks touching it. */
export const MORTAR_MAN_CORE_649=Object.freeze({searchRadius:40,refuelTicks:240,minRange:29.9,range:500});
/** defaultStorageSettings of Artillery_Mortar: MortarShells but firefoam and antigrain. */
export const MORTAR_DEFAULT_SHELLS_649:readonly MortarShell404[]=Object.freeze((Object.keys(MORTAR_SHELLS_404) as MortarShell404[]).filter(s=>s!=='shell-firefoam'&&s!=='shell-antigrain'));
export type MortarManPhase649='go'|'man'|'fetch'|'carry'|'refuel';
export interface MortarMan649 {
  pawnId:number;
  phase:MortarManPhase649;
  /** The stack fetched (fetch) or the one in hand (carry, refuel). */
  pileId?:number;
  /** End of the refuelling wait, in Core ticks. */
  untilCore?:number;
  /** Drafted when the order was given: a draft change ends the job (Pawn_DraftController). */
  drafted?:true;
}
export type MortarManCommand649=
  |{type:'mortar-man';structureId:number;pawnId:number}
  |{type:'mortar-hold-fire';structureId:number;enabled:boolean}
  |{type:'mortar-shells';structureId:number;shells:MortarShell404[]}
  |{type:'mortar-extract-660';structureId:number};

const fail=(reason:string):CommandResult=>({ok:false,code:'invalid-command',reason});
const sq=(a:Cell,b:Cell)=>(a.x-b.x)**2+(a.z-b.z)**2;
export const allowedShells649=(s:Structure):readonly MortarShell404[]=>s.mortar404?.shells649??MORTAR_DEFAULT_SHELLS_649;
const playerMortar=(w:World,s:Structure|undefined):s is Structure=>s?.kind==='mortar'&&!!s.mortar404&&!foreignMortar644(w,s);
/** CompMannable: a tool user able to do violent work, free and conscious. */
const operatorAvailable=(p:Pawn)=>isColonist(p)&&!violentWorkRefusal(p)&&!p.prisoner&&!p.burning&&!p.mental?.crisis&&p.state!=='downed'&&p.state!=='dead';
const roofed=(w:World,s:Structure)=>roofKindAt(w,s.z*w.width+s.x)!==undefined;

/** The colonists manning a mortar, by id (job registry; no pawn field). */
export function mortarOperators649(w:World):ReadonlyMap<number,Structure>|undefined {
  if(Number(w.schemaVersion)<MORTAR_MAN_SCHEMA_649)return;
  let map:Map<number,Structure>|undefined;
  for(const s of structuresOfKind(w,'mortar')){const id=s.mortar404?.man649?.pawnId;if(id!==undefined)(map??=new Map()).set(id,s);}
  return map;
}
/** The stack carried for a mortar by this pawn (saved carry ownership). */
export function mortarCarry649(w:World,p:Pawn,pileId:number|undefined):boolean {
  return pileId!==undefined&&structuresOfKind(w,'mortar').some(s=>{const m=s.mortar404?.man649;return m?.pawnId===p.id&&(m.phase==='carry'||m.phase==='refuel')&&m.pileId===pileId;});
}
/** CompMannable.MannedNow: the operator stands on the interaction cell, manning. */
export function mannedBy649(w:World,s:Structure):Pawn|undefined {
  const m=s.mortar404?.man649;if(m?.phase!=='man')return;
  const p=w.pawns.find(q=>q.id===m.pawnId),c=mortarContact404(s);
  return p&&p.x===c.x&&p.z===c.z&&(p.motion?.end??0)<=w.tick&&!p.path.length&&operatorAvailable(p)&&!p.stun?p:undefined;
}
/** End the job (Pawn_JobTracker.EndCurrentJob): a stack still in hand is
 * dropped near the operator, the warm-up under way is lost. */
export function stopManningMortar649(w:World,pawnId:number):void {
  if(Number(w.schemaVersion)<MORTAR_MAN_SCHEMA_649)return;
  for(const s of structuresOfKind(w,'mortar')){
    const m=s.mortar404,job=m?.man649;
    if(!m||job?.pawnId!==pawnId)continue;
    const p=w.pawns.find(q=>q.id===pawnId);
    const held=job.pileId!==undefined&&(job.phase==='carry'||job.phase==='refuel')?w.piles.find(q=>q.id===job.pileId&&q.owner.type==='pawn'&&q.owner.pawnId===pawnId):undefined;
    delete m.man649;
    if(m.order?.pawnId===pawnId)delete m.order;
    if(held&&p&&dropRetainingIdentity(w,held,p))refreshStock(w);
  }
}
function endJob(w:World,s:Structure,p:Pawn):void {
  stopManningMortar649(w,p.id);
  p.path=[];if(p.state==='working'||p.state==='moving')p.state='idle';
}

/** GunNeedsRefueling / GunNeedsLoading. */
const needsBarrel=(s:Structure)=>s.mortar404!.barrelShots<=0;
const needsShell=(s:Structure)=>s.mortar404!.shell===null;
/** FindAmmoForTurret / FindFuelForTurret: the closest allowed, unforbidden
 * stack within 40 cells of the mortar that the colonist can reach. */
function findStack(w:World,p:Pawn,s:Structure,barrel:boolean):MaterialPile|undefined {
  const allowed=barrel?undefined:new Set<string>(allowedShells649(s));
  const centre={x:s.x+.5,z:s.z+.5},r2=MORTAR_MAN_CORE_649.searchRadius**2;
  const candidates=w.piles.filter(q=>q.owner.type==='ground'&&(barrel?q.item===MORTAR_BARREL_404:allowed!.has(q.item))&&materialAllowedForPlayer256(q)
    &&sq(q.owner,centre)<=r2&&q.quantity>reservedSource(w,q.id)).sort((a,b)=>sq(a.owner as Cell,centre)-sq(b.owner as Cell,centre)||a.id-b.id);
  if(!candidates.length)return;
  const reach=candidateAccess(w,p,blockedCells(w),new Set());
  return candidates.find(q=>{const c=q.owner as Cell;return c.x===p.x&&c.z===p.z||!!routeToCell(w,c,reach);});
}
/** refuelIfNeeded / loadIfNeeded: the stack to fetch, else the job ends
 * with Core's message (MessageOutOfNearbyFuelFor, MessageOutOfNearbyShellsFor). */
function fetch(w:World,p:Pawn,s:Structure,barrel:boolean,context:NeedContext):void {
  const m=s.mortar404!.man649!,pile=findStack(w,p,s,barrel);
  if(!pile){
    context.event(barrel?`${p.name} ne trouve aucun canon renforcé à moins de 40 cases pour le mortier.`:`${p.name} ne trouve aucun obus autorisé à moins de 40 cases pour le mortier.`);
    endJob(w,s,p);return;
  }
  Object.assign(m,{phase:'fetch',pileId:pile.id});delete m.untilCore;
}
/** The jumps of JobDriver_ManTurret: the man toil loads first, then refuels;
 * a finished refuel falls through to loadIfNeeded; the job starts with
 * refuelIfNeeded, which jumps to gotoTurret when the barrel is fine. */
function plan(w:World,p:Pawn,s:Structure,from:'start'|'refueled'|'man',context:NeedContext):void {
  const m=s.mortar404!.man649!;
  if(from==='man'&&needsShell(s)||from==='refueled'&&needsShell(s)){fetch(w,p,s,false,context);return;}
  if(from!=='refueled'&&needsBarrel(s)){fetch(w,p,s,true,context);return;}
  m.phase='go';delete m.pileId;delete m.untilCore;
}

/** The float menu entry: null when not offered (another faction's mortar,
 * already manning it), else the refusal or undefined. */
export function mortarManReason649(w:World,p:Pawn,s:Structure):string|undefined|null {
  if(!playerMortar(w,s)||s.mortar404!.man649?.pawnId===p.id)return null;
  if(violentWorkRefusal(p))return 'Incapable de violence.';
  if(!operatorAvailable(p))return 'Ce colon ne peut pas servir le mortier.';
  if(s.mortar404!.man649)return 'Un autre colon sert déjà ce mortier.';
  const contact=mortarContact404(s);
  if(contact.x<0||contact.z<0||contact.x>=w.width||contact.z>=w.height)return 'La case de service est hors de la carte.';
  if(!(p.x===contact.x&&p.z===contact.z)&&!routeToCell(w,contact,candidateAccess(w,p,blockedCells(w),new Set())))return 'Aucun trajet praticable.';
  return undefined;
}
export function applyMortarMan649(w:World,c:MortarManCommand649):CommandResult {
  if(Number(w.schemaVersion)<MORTAR_MAN_SCHEMA_649)return fail('Cette commande demande une sauvegarde plus récente.');
  const s=structureById(w,c.structureId);
  if(!playerMortar(w,s))return fail('Mortier indisponible.');
  const m=s.mortar404!;
  if(c.type==='mortar-hold-fire'){
    if(typeof c.enabled!=='boolean')return fail('Réglage invalide.');
    // Building_TurretGun's toggle also resets the forced target.
    if(c.enabled){m.holdFire649=true;delete m.order;delete m.forced649;}else delete m.holdFire649;
    return {ok:true};
  }
  if(c.type==='mortar-shells'){
    if(!Array.isArray(c.shells)||c.shells.some(x=>!isMortarShell404(x))||new Set(c.shells).size!==c.shells.length)return fail('Liste d’obus invalide.');
    const sorted=(Object.keys(MORTAR_SHELLS_404) as MortarShell404[]).filter(x=>c.shells.includes(x));
    if(sorted.length===MORTAR_DEFAULT_SHELLS_649.length&&sorted.every((x,i)=>x===MORTAR_DEFAULT_SHELLS_649[i]))delete m.shells649;else m.shells649=sorted;
    return {ok:true};
  }
  if(c.type==='mortar-extract-660'){
    if(!m.shell)return fail('Ce mortier n’a pas d’obus chargé.');
    return extractShell660(w,s)?{ok:true}:fail('Aucune place à proximité pour l’obus.');
  }
  const p=w.pawns.find(q=>q.id===c.pawnId);
  if(!p||!operatorAvailable(p))return fail('Ce colon ne peut pas servir le mortier.');
  if(violentWorkRefusal(p))return fail('Ce colon est incapable de violence.');
  if(m.man649&&m.man649.pawnId!==p.id)return fail('Un autre colon sert déjà ce mortier.');
  if(m.man649?.pawnId===p.id)return {ok:true};
  const contact=mortarContact404(s);
  if(contact.x<0||contact.z<0||contact.x>=w.width||contact.z>=w.height)return fail('La case de service est hors de la carte.');
  if(!(p.x===contact.x&&p.z===contact.z)&&!routeToCell(w,contact,candidateAccess(w,p,blockedCells(w),new Set())))return fail('La case de service du mortier est inaccessible.');
  const drops=planPawnDrops(w,new Set([p.id]));
  if(!drops||!releaseWork(w,p,drops))return fail('Impossible de libérer le travail précédent.');
  clearQueuedOrders(w,p);cancelShooting(p);cancelMelee(p);
  if(p.draft){p.draft.target=null;p.draft.queue=[];p.draft.lastActiveTick=w.tick;}
  m.man649={pawnId:p.id,phase:'go',...p.draft?{drafted:true as const}:{}};
  p.path=[];p.planCooldown=0;
  return {ok:true};
}

/** One turn of the operator (JobDriver_ManTurret's toils). False: no job. */
export function processMortarMan649(w:World,p:Pawn,s:Structure,context:NeedContext):boolean {
  const m=s.mortar404?.man649;
  if(!m||m.pawnId!==p.id||structureById(w,s.id)!==s)return false;
  if(!playerMortar(w,s)||!operatorAvailable(p)||!!p.draft!==!!m.drafted){endJob(w,s,p);return false;}
  if(p.draft)p.draft.lastActiveTick=w.tick;
  if(p.stun){p.state='idle';return true;}
  const core=effectiveCore297(w),contact=mortarContact404(s);
  const at=(c:Cell)=>p.x===c.x&&p.z===c.z;
  if(m.phase==='fetch'){
    const pile=w.piles.find(q=>q.id===m.pileId);
    const wanted=pile&&pile.owner.type==='ground'&&materialAllowedForPlayer256(pile)&&pile.quantity>reservedSource(w,pile.id)
      &&(needsBarrel(s)?pile.item===MORTAR_BARREL_404:needsShell(s)&&allowedShells649(s).includes(pile.item as MortarShell404));
    if(!wanted){plan(w,p,s,'man',context);return true;}
    const cell=pile.owner as Cell;
    if(!at(cell)){p.state='moving';context.move(cell,true);return true;}
    // Toils_Haul.StartCarryThing, one unit.
    let held:MaterialPile;
    if(pile.quantity===1){held=pile;w.piles=filterPileEntries(w.piles,q=>q!==pile);held={...pile,owner:{type:'pawn',pawnId:p.id}};delete held.forbidden;}
    else{markPileContentWrite379(pile).quantity--;held={id:w.nextId++,kind:pile.kind,item:pile.item,quantity:1,owner:{type:'pawn',pawnId:p.id}};}
    appendPileEntries(w.piles,held);refreshStock(w);
    m.phase='carry';m.pileId=held.id;p.path=[];p.state='moving';
    return true;
  }
  if(m.phase==='carry'||m.phase==='refuel'){
    const held=w.piles.find(q=>q.id===m.pileId&&q.owner.type==='pawn'&&q.owner.pawnId===p.id);
    if(!held){plan(w,p,s,'man',context);return true;}
    if(!at(contact)){p.state='moving';context.move(contact,true);return true;}
    if(held.item===MORTAR_BARREL_404){
      // Wait 240 ticks, then Toils_Refuel.FinalizeRefueling (one barrel, x20).
      if(m.phase==='carry'){m.phase='refuel';m.untilCore=core+MORTAR_MAN_CORE_649.refuelTicks;p.state='working';return true;}
      if(core<m.untilCore!){p.state='working';return true;}
      s.mortar404!.barrelShots=Math.min(MORTAR_BARREL_SHOTS_404,s.mortar404!.barrelShots+MORTAR_BARREL_SHOTS_404);
      w.piles=filterPileEntries(w.piles,q=>q!==held);refreshStock(w);
      delete m.pileId;delete m.untilCore;plan(w,p,s,'refueled',context);return true;
    }
    // loadShell: CompChangeableProjectile.LoadShell, the carried shell is consumed.
    if(isMortarShell404(held.item)&&needsShell(s))s.mortar404!.shell=held.item;
    w.piles=filterPileEntries(w.piles,q=>q!==held);refreshStock(w);
    delete m.pileId;m.phase='go';
  }
  if(m.phase==='go'){
    // refuelIfNeeded heads the job; a barrel still lacking after a load is the same jump.
    if(needsBarrel(s)){plan(w,p,s,'start',context);return true;}
    if(!at(contact)){p.state='moving';context.move(contact,true);return true;}
    m.phase='man';p.path=[];
  }
  // The man toil: load or refuel first, else man for this tick.
  if(needsShell(s)||needsBarrel(s)){plan(w,p,s,'man',context);return true;}
  p.state='working';p.path=[];
  aimMortar649(w,s,p,core);
  return true;
}

/** Building_TurretGun.TryStartShootSomething of a manned player mortar:
 * the forced target, else TryFindNewTarget; the burst warms up 4 seconds. */
function aimMortar649(w:World,s:Structure,p:Pawn,core:number):void {
  const m=s.mortar404!;
  if(m.order||m.holdFire649||core<m.cooldownUntilCore||!m.shell||m.barrelShots<=0||s.emp||roofed(w,s))return;
  const target=m.forced649??findMortarTarget649(w,s);
  if(target)m.order={pawnId:p.id,target:{x:target.x,z:target.z},readyCore:core+MORTAR_WARMUP_404};
}
/** TryFindNewTarget: BestShootTargetFromCurrentPosition with NeedThreat,
 * NeedAutoTargetable and NeedNotUnderThickRoof, between 29.9 and 500 cells,
 * not fogged; GetRandomShootingTargetByScore weighs targets by
 * 60 - min(distance, 40) within 30 points of the best. */
export function findMortarTarget649(w:World,s:Structure):Cell|undefined {
  const centre={x:s.x,z:s.z},min=MORTAR_MAN_CORE_649.minRange**2,max=MORTAR_MAN_CORE_649.range**2;
  const scored:{cell:Cell;score:number;id:number}[]=[];
  const consider=(t:Parameters<typeof turretTargetAllowed>[0])=>{
    const d=sq(t,centre);if(d<min||d>max)return;
    const index=t.z*w.width+t.x;
    if(w.tiles[index]?.fogged||roofKindAt(w,index)==='natural-thick'||!turretTargetAllowed(t,w))return;
    scored.push({cell:{x:t.x,z:t.z},score:60-Math.min(Math.sqrt(d),40),id:t.id});
  };
  for(const t of w.pawns)consider(t);
  for(const t of w.mechanoids??[])consider(t);
  for(const t of w.wildlife?.animals??[])if(t.manhunter)consider(t);
  if(!scored.length)return;
  scored.sort((a,b)=>b.score-a.score||a.id-b.id);
  const best=scored[0]!.score;
  if(best<1)return scored[0]!.cell;
  const pool=scored.map(x=>({cell:x.cell,weight:(x.score-(best-30))/30})).filter(x=>x.weight>0);
  const total=pool.reduce((sum,x)=>sum+x.weight,0);
  if(pool.length===1||total<=0)return pool[0]?.cell??scored[0]!.cell;
  let r=healthRandom(w)*total;
  for(const x of pool){r-=x.weight;if(r<0)return x.cell;}
  return pool.at(-1)!.cell;
}

/** Building_TurretGun.ExtractShell: the loaded shell lies near the mortar. */
function extractShell660(w:World,s:Structure):boolean {
  const m=s.mortar404!;
  if(!m.shell||!Number.isSafeInteger(w.nextId+1))return false;
  const pile:MaterialPile={id:w.nextId,kind:'shell',item:m.shell,quantity:1,owner:{type:'ground',x:s.x,z:s.z}};
  if(!dropRetainingIdentity(w,pile,mortarContact404(s)))return false;
  w.nextId++;appendPileEntries(w.piles,pile);m.shell=null;delete m.order;refreshStock(w);
  return true;
}
/** Building_TurretGun.Tick: the burst cooldown runs down only while the
 * mortar is manned (burstCooldownTicksLeft); a player mortar left alone
 * keeps the rest of its cooldown. Called once a world tick (10 Core ticks). */
export function tickPlayerMortars649(w:World):void {
  if(Number(w.schemaVersion)<MORTAR_MAN_SCHEMA_649)return;
  const core=effectiveCore297(w);
  for(const s of structuresOfKind(w,'mortar')){
    const m=s.mortar404;
    if(!m||foreignMortar644(w,s))continue;
    const manned=mannedBy649(w,s);
    // Its operator takes out a loaded shell the filter no longer allows.
    if(manned&&m.shell&&!allowedShells649(s).includes(m.shell))extractShell660(w,s);
    // Not manned: Building_TurretGun.Tick resets the current target.
    if(m.order&&!manned&&!mortarCapable404(w,s,m.order.pawnId))delete m.order;
    if(m.cooldownUntilCore>core&&!manned)m.cooldownUntilCore+=10;
  }
}

/** The activity line of the operator. */
export function mortarManLabel649(s:Structure):string {
  const job=s.mortar404?.man649;
  return !job?'':job.phase==='fetch'?'Va chercher de quoi charger le mortier':job.phase==='carry'?'Apporte de quoi charger le mortier':job.phase==='refuel'?'Remplace le canon du mortier':job.phase==='go'?'Se rend au mortier':s.mortar404!.order?'Sert le mortier · prépare un tir':'Sert le mortier';
}
/** Save shape of the schema 649 mortar fields. */
export function validMortarMan649(w:World,s:Structure,version:number):boolean {
  const m=s.mortar404 as unknown as Record<string,unknown>|undefined;if(!m)return true;
  const has=(k:string)=>Object.hasOwn(m,k);
  if(version<MORTAR_MAN_SCHEMA_649)return !has('forced649')&&!has('holdFire649')&&!has('shells649')&&!has('man649');
  const cell=(v:unknown)=>!!v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).length===2&&Number.isInteger((v as Cell).x)&&Number.isInteger((v as Cell).z)
    &&(v as Cell).x>=0&&(v as Cell).z>=0&&(v as Cell).x<w.width&&(v as Cell).z<w.height;
  if(has('forced649')){const c=m.forced649;if(!cell(c))return false;const d=sq(c as Cell,s);if(d<MORTAR_MAN_CORE_649.minRange**2||d>MORTAR_MAN_CORE_649.range**2)return false;}
  if(has('holdFire649')&&m.holdFire649!==true)return false;
  if(has('shells649')){const v=m.shells649;if(!Array.isArray(v)||v.some(x=>!isMortarShell404(x))||new Set(v).size!==v.length)return false;}
  if((has('forced649')||has('holdFire649')||has('shells649')||has('man649'))&&foreignMortar644(w,s))return false;
  if(!has('man649'))return true;
  const j=m.man649 as Record<string,unknown>;
  if(!j||typeof j!=='object'||Array.isArray(j)||Object.keys(j).some(k=>!['pawnId','phase','pileId','untilCore','drafted'].includes(k)))return false;
  if(!Number.isSafeInteger(j.pawnId)||!w.pawns.some(p=>p.id===j.pawnId)||!['go','man','fetch','carry','refuel'].includes(j.phase as string))return false;
  if(Object.hasOwn(j,'drafted')&&j.drafted!==true)return false;
  const phase=j.phase as MortarManPhase649;
  if((phase==='fetch'||phase==='carry'||phase==='refuel')!==Object.hasOwn(j,'pileId'))return false;
  if(Object.hasOwn(j,'pileId')&&(!Number.isSafeInteger(j.pileId)||!w.piles.some(q=>q.id===j.pileId)))return false;
  if((phase==='refuel')!==Object.hasOwn(j,'untilCore'))return false;
  if(phase==='refuel'&&(!Number.isSafeInteger(j.untilCore)||(j.untilCore as number)<0))return false;
  if(phase==='carry'||phase==='refuel'){const q=w.piles.find(x=>x.id===j.pileId);if(!q||q.owner.type!=='pawn'||q.owner.pawnId!==j.pawnId)return false;}
  return structuresOfKind(w,'mortar').filter(o=>o.mortar404?.man649?.pawnId===j.pawnId).length===1;
}
