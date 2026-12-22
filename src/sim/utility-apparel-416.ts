import {noteItemUsed653} from './battle-log-653.ts';
import {startOrbitalBombardment421,startOrbitalPowerBeam421} from './fire.ts';
import {startTornado421} from './tornado-421.ts';
import {applyPsychicLance417,eligiblePsychicTarget417} from './psychic-lance-targets-417.ts';
import {combatCell297,combatTarget,isPawnTarget,type LivingTarget} from './combat-target.ts';
import {structureById} from './structure-navigation.ts';
import {isGunTurret406} from './autocannon-406.ts';
import {advanceReload417,reserveReload417,validReload417,type UtilityReload417} from './utility-reload-417.ts';
import {advanceResurrection417,reserveResurrection417,validResurrectionJob417,type ResurrectionJob417} from './resurrection-job-417.ts';
import {RESURRECTION_SERUM_417} from './resurrection-content-417.ts';
import {factionsHostile,isColonist} from './affiliation.ts';
import {blindSmokeOnLine402,saturateBlindSmoke402} from './blind-smoke-402.ts';
import {captureBombCells} from './bomb-cells.ts';
import {violentWorkRefusal} from './colonist-backgrounds.ts';
import {findShotLine} from './combat-space.ts';
import {captureWorldShotGrid} from './combat-world.ts';
import {effectiveCore297} from './core-phase-297.ts';
import {addFilth} from './filth.ts';
import {applyFirefoamActor290} from './firefoam-actor-290.ts';
import {extinguishFire} from './fire.ts';
import {firePosition} from './fire-rules.ts';
import {healthRandom,injurePawn,reconcilePawnHealth} from './health.ts';
import {interruptWork} from './interrupted-cargo.ts';
import {createMedicalRecord} from './injury-state.ts';
import {HP_UNIT} from './injury-rules.ts';
import {pileCell,refreshStock,reservedSourcesByPile} from './materials.ts';
import {startPsychicBerserk416} from './mental-break.ts';
import {cancelMelee} from './melee-state.ts';
import {markPileContentWrite379} from './ordinary-pile-source-379.ts';
import {blockedCells,reachableCells,routeToBestCellByCostAndLength,workNeighbours} from './pathfinding.ts';
import {pileById,splicePileEntries} from './pile-identity-directory.ts';
import {wornPiles} from './pile-index.ts';
import {clearQueuedOrders} from './player-orders.ts';
import {psychicSensitivityWithFoil408} from './psychic-foil-408.ts';
import {carrierOf} from './rescue-state.ts';
import {cancelShooting} from './shooting-state.ts';
import {ORBITAL_BOMBARDMENT_421,isOrbitalTargeter421,LANCE_RANGE_416,LANCE_WARMUP_CORE_416,PACK_RADIUS_416,PACK_RELOAD_CORE_416,PSYCHIC_SHOCK_CORE_416,UTILITY_APPAREL_416,isPackApparel416,isUtilityApparel416,type UtilityApparel416} from './utility-apparel-content-416.ts';
import {notifyHarmfulPsychicUse416} from './visitor-hostility-384.ts';
import {planPawnDrops,releaseWork} from './work-release.ts';
import type {NeedContext} from './needs.ts';
import type {Cell,CommandResult,MaterialPile,Pawn,World} from './types.ts';

export type UtilityApparelCommand416=
  |{type:'utility-use';pawnId:number;itemId:number;targetId?:number;targetCell?:Cell}
  |{type:'utility-reload';pawnId:number;itemId:number}
  |{type:'utility-cancel';pawnId:number};
export type UtilityApparelJob416=
  |UtilityReload417
  |ResurrectionJob417
  |{kind:'orbital-target-421';itemId:number;target:Cell;endCore:number}
  |{kind:'lance';itemId:number;targetId:number;endCore:number}
  |{kind:'reload';itemId:number;fuelId:number;contact:Cell;endCore?:number};

const fail=(reason:string):CommandResult=>({ok:false,reason});
const distanceSquared=(a:Cell,b:Cell)=>(a.x-b.x)**2+(a.z-b.z)**2;
const BEAM_WARMUP_CORE_421=180,BEAM_RANGE_421=44.9;
function orbitalAim421(w:World,p:Pawn,cell:Cell|undefined):cell is Cell {
  return !!cell&&Number.isInteger(cell.x)&&Number.isInteger(cell.z)&&cell.x>=0&&cell.z>=0&&cell.x<w.width&&cell.z<w.height&&distanceSquared(p,cell)<=BEAM_RANGE_421**2;
}
const capable=(p:Pawn)=>p.state!=='dead'&&p.state!=='downed'&&!p.medicalSleep&&!p.mental?.crisis&&
  p.cryptosleepHeldAt271===undefined&&p.shipCryptosleepHeldAt277===undefined&&!p.prisoner;
const worn=(w:World,p:Pawn,id:number)=>{
  const pile=pileById(w,id);
  return pile&&pile.apparel&&pile.owner.type==='apparel'&&pile.owner.pawnId===p.id&&isUtilityApparel416(pile.item)?pile:undefined;
};

export function stopUtilityApparel416(p:Pawn):void {
  if(!p.utilityApparelJob416)return;
  delete p.utilityApparelJob416;
  p.path=[];
  if(p.state==='working'||p.state==='moving')p.state='idle';
}
export function cancelUtilityApparel417(w:World,p:Pawn):void {
  if(p.utilityApparelJob416?.kind==='resurrect-417')interruptWork(w,p,true);
  else stopUtilityApparel416(p);
}

function spendCharge(w:World,pile:MaterialPile):void {
  const a=markPileContentWrite379(pile.apparel!);
  a.charges416!--;
  if(a.charges416===0&&!isPackApparel416(pile.item)){
    splicePileEntries(w.piles,w.piles.indexOf(pile),1);
    refreshStock(w);
  }
}

function burst(w:World,center:Cell,pile:MaterialPile):void {
  const grid=captureWorldShotGrid(w,{minX:center.x-5,minZ:center.z-5,maxX:center.x+5,maxZ:center.z+5});
  const primary=captureBombCells(w,center,PACK_RADIUS_416,true);
  const exposed=primary.filter(i=>!grid.blocksSight(i%w.width,Math.floor(i/w.width)));
  if(pile.item==='smokepop-belt'){
    for(const i of exposed)saturateBlindSmoke402(w,i);
  }else{
    const affected=new Set(primary);
    for(const i of exposed){
      const x=i%w.width,z=Math.floor(i/w.width);
      addFilth(w,{x,z},'firefoam',3);
      for(let dz=-1;dz<=1;dz++)for(let dx=-1;dx<=1;dx++){
        const nx=x+dx,nz=z+dz;
        if(nx>=0&&nx<w.width&&nz>=0&&nz<w.height)affected.add(nz*w.width+nx);
      }
    }
    const hit=(c:Cell)=>affected.has(c.z*w.width+c.x);
    for(const fire of [...w.fires?.items??[]]){
      const c=firePosition(w,fire);
      if(c&&hit(c))extinguishFire(w,fire.id,999999);
    }
    for(const target of w.pawns)if(hit(target))applyFirefoamActor290(w,`pawn:${target.id}`);
    for(const target of w.wildlife?.animals??[])if(hit(target))applyFirefoamActor290(w,`animal:${target.id}`);
    for(const target of w.mechanoids??[])if(hit(target))applyFirefoamActor290(w,`mech:${target.id}`);
  }
  spendCharge(w,pile);
}

const spawned417=(p:Pawn)=>p.state!=='dead'&&p.cryptosleepHeldAt271===undefined&&p.shipCryptosleepHeldAt277===undefined;
function chargedPack417(w:World,p:Pawn,item:'firefoam-pack'|'smokepop-belt'):MaterialPile|undefined {
  return wornPiles(w,p.id).find(pile=>pile.item===item&&(pile.apparel?.charges416??0)>0);
}

/** CompAIUsablePack checks the wearer's own hash, independent from orders or
 * the player's mode. No fire list is read by actors without a charged pack. */
export function autoFirefoam417(w:World,p:Pawn):void {
  if(w.schemaVersion<417||!w.fires?.items.length||(w.tick*10+p.id)%60>=10||!spawned417(p)||
    isColonist(p)&&!p.prisoner||p.state==='downed'||p.state==='sleeping'||p.medicalSleep||p.mental?.crisis||carrierOf(w,p.id))return;
  const pack=chargedPack417(w,p,'firefoam-pack');
  if(!pack)return;
  const c=combatCell297(Number(w.schemaVersion),p,w.tick*10),center={x:Math.floor(c.x),z:Math.floor(c.z)};
  let chance=0;
  for(const fire of w.fires.items){
    const position=firePosition(w,fire);
    if(fire.attachedPawnId===p.id||position&&distanceSquared(center,position)===0){chance=1;break;}
    if(position&&distanceSquared(center,position)<=1.9**2)chance=.2;
  }
  if(chance&&healthRandom(w)<chance)burst(w,center,pack);
}

/** Bullet notifies the hit actor and the nine cells around the impact. Caller
 * has already dispatched all explosive and non-ballistic projectiles. */
export function autoSmokeAtImpact417(w:World,launcherKey:string,impact:Cell,core:number,hit?:Pawn):boolean {
  if(w.schemaVersion<417||!launcherKey.startsWith('structure:'))return false;
  const turret=structureById(w,Number(launcherKey.slice(10)));
  if(!turret||!isGunTurret406(turret.kind)||turret.factionId===null)return false;
  const affiliation={faction:'colony' as const,...turret.factionId!==undefined?{worldAffiliation259:{revision:1 as const,factionId:turret.factionId,hostFactionId:null,guestStatus:'Guest' as const}}:{}};
  let changed=false;
  for(const p of hit?[hit,...w.pawns.filter(p=>p!==hit)]:w.pawns){
    if(!spawned417(p)||isColonist(p)||carrierOf(w,p.id)||!factionsHostile(affiliation,p,w))continue;
    const c=combatCell297(Number(w.schemaVersion),p,core);
    const x=Math.floor(c.x),z=Math.floor(c.z);
    if(p!==hit&&(Math.abs(x-impact.x)>1||Math.abs(z-impact.z)>1)||w.blindSmoke402?.[z*w.width+x])continue;
    const pack=chargedPack417(w,p,'smokepop-belt');
    if(pack){burst(w,{x,z},pack);changed=true;}
  }
  return changed;
}

function orbitalLine421(w:World,p:Pawn,target:Cell):boolean {
  const grid=captureWorldShotGrid(w,{minX:Math.min(p.x,target.x)-2,minZ:Math.min(p.z,target.z)-2,maxX:Math.max(p.x,target.x)+2,maxZ:Math.max(p.z,target.z)+2});
  return findShotLine(grid,p,{cell:target,leans:false},BEAM_RANGE_421).ok;
}

function lanceTarget(w:World,p:Pawn,id:number):LivingTarget|undefined {
  if(w.schemaVersion>=417){
    const target=combatTarget(w,id);
    if(!target||target===p||distanceSquared(p,target)>LANCE_RANGE_416**2||!eligiblePsychicTarget417(w,target))return;
    const grid=captureWorldShotGrid(w,{minX:Math.min(p.x,target.x)-2,minZ:Math.min(p.z,target.z)-2,maxX:Math.max(p.x,target.x)+2,maxZ:Math.max(p.z,target.z)+2});
    return findShotLine(grid,p,{cell:target,leans:true},LANCE_RANGE_416).ok?target:undefined;
  }
  const target=w.pawns.find(candidate=>candidate.id===id);
  if(!target||target===p||target.state==='dead'||target.state==='downed'||target.cryptosleepHeldAt271!==undefined||
    target.shipCryptosleepHeldAt277!==undefined||carrierOf(w,target.id)||distanceSquared(p,target)>LANCE_RANGE_416**2||
    psychicSensitivityWithFoil408(target,w.schemaVersion,wornPiles(w,target.id))<=0||
    blindSmokeOnLine402(w,p,target))return;
  const grid=captureWorldShotGrid(w,{minX:Math.min(p.x,target.x)-2,minZ:Math.min(p.z,target.z)-2,maxX:Math.max(p.x,target.x)+2,maxZ:Math.max(p.z,target.z)+2});
  return findShotLine(grid,p,{cell:target,leans:true},LANCE_RANGE_416).ok?target:undefined;
}

function applyLance(w:World,pile:MaterialPile,target:Pawn):void {
  if(pile.item==='psychic-insanity-lance')startPsychicBerserk416(w,target);
  else{
    const health=target.health??=createMedicalRecord(w.tick);
    health.psychicShockUntil416=health.tick+PSYCHIC_SHOCK_CORE_416/10;
    reconcilePawnHealth(w,target);
  }
  if(target.state!=='dead'&&healthRandom(w)<.3)injurePawn(w,target,'brain','burn',HP_UNIT*(1+Math.floor(healthRandom(w)*5)));
  notifyHarmfulPsychicUse416(w,target);
  spendCharge(w,pile);
}

function reloadFuel(w:World,p:Pawn,id:number,quantity:number,reserved=reservedSourcesByPile(w,p.id)):MaterialPile|undefined {
  const pile=pileById(w,id);
  if(!pile||pile.item!=='chemfuel'||pile.forbidden||pile.owner.type!=='ground'&&
    (!(pile.owner.type==='inventory'||pile.owner.type==='pawn')||pile.owner.pawnId!==p.id))return;
  return pile.quantity-(reserved.get(id)??0)>=quantity?pile:undefined;
}

function reserveReload(w:World,p:Pawn,pile:MaterialPile,item:Extract<UtilityApparel416,'firefoam-pack'|'smokepop-belt'>):UtilityApparelJob416|undefined {
  const quantity=UTILITY_APPAREL_416[item].chemfuel,grid=blockedCells(w),reserved=reservedSourcesByPile(w,p.id);
  const candidates=w.piles.filter(stack=>stack.item==='chemfuel'&&reloadFuel(w,p,stack.id,quantity,reserved))
    .map(stack=>({stack,cell:pileCell(w,stack)})).filter((entry):entry is {stack:MaterialPile;cell:Cell}=>!!entry.cell);
  candidates.sort((a,b)=>distanceSquared(p,a.cell)-distanceSquared(p,b.cell)||a.stack.id-b.stack.id);
  for(const {stack,cell} of candidates){
    if(w.pawns.some(other=>other!==p&&other.utilityApparelJob416?.kind==='reload'&&other.utilityApparelJob416.fuelId===stack.id))continue;
    const goals=[cell,...workNeighbours(cell)].filter(c=>c.x>=0&&c.z>=0&&c.x<w.width&&c.z<w.height&&!grid[c.z*w.width+c.x]);
    const route=routeToBestCellByCostAndLength(w,goals,reachableCells(w,p,grid,new Set(),new Set(goals.map(c=>c.z*w.width+c.x))));
    if(route)return {kind:'reload',itemId:pile.id,fuelId:stack.id,contact:route.at(-1)??{x:p.x,z:p.z}};
  }
}

export function applyUtilityApparel416(w:World,c:UtilityApparelCommand416):CommandResult {
  const p=w.pawns.find(pawn=>pawn.id===c.pawnId);
  if(w.schemaVersion<416||!p||!isColonist(p))return fail('Colon indisponible.');
  if(c.type==='utility-cancel'){cancelUtilityApparel417(w,p);return {ok:true};}
  if(!capable(p)||carrierOf(w,p.id))return fail('Ce colon ne peut pas employer son équipement.');
  let task:UtilityApparelJob416|undefined;
  if(c.type==='utility-use'&&pileById(w,c.itemId)?.item===RESURRECTION_SERUM_417){
    if(Number.isSafeInteger(c.targetId))task=reserveResurrection417(w,p,c.itemId,c.targetId!);
    if(!task)return fail('Il faut un corps organique accessible qui ne soit pas desséché.');
  }else{
    const pile=worn(w,p,c.itemId);
    if(!pile)return fail('Le colon ne porte plus cet équipement.');
    const item=pile.item as UtilityApparel416,charges=pile.apparel!.charges416!;
    if(c.type==='utility-use'&&isPackApparel416(item)){
      if(!charges||item==='smokepop-belt'&&!p.draft)return fail('La charge ou la mobilisation manque.');
      burst(w,p,pile);return {ok:true};
    }
    if(c.type==='utility-reload'){
      if(!isPackApparel416(item)||charges>=UTILITY_APPAREL_416[item].charges)return fail('Cet équipement ne se recharge pas ou est plein.');
      task=w.schemaVersion>=417?reserveReload417(w,p,pile.id,item):reserveReload(w,p,pile,item);
      if(!task)return fail('Pas assez de chimiocarburant accessible.');
    }else if(isOrbitalTargeter421(item)){
      if(w.schemaVersion<421||!p.draft||!charges||violentWorkRefusal(p)||!orbitalAim421(w,p,c.targetCell)||!orbitalLine421(w,p,c.targetCell))return fail('Cible orbitale hors de portée ou colon indisponible.');
      task={kind:'orbital-target-421',itemId:pile.id,target:{x:c.targetCell.x,z:c.targetCell.z},endCore:effectiveCore297(w)+BEAM_WARMUP_CORE_421};
    }else{
      if(!p.draft||!charges||violentWorkRefusal(p)||!Number.isSafeInteger(c.targetId)||!lanceTarget(w,p,c.targetId!))return fail('Cible psychique hors de portée, cachée ou immunisée.');
      task={kind:'lance',itemId:pile.id,targetId:c.targetId!,endCore:effectiveCore297(w)+LANCE_WARMUP_CORE_416};
    }
  }
  const drops=planPawnDrops(w,new Set([p.id]));
  if(!drops||!releaseWork(w,p,drops))return fail('Le colon ne peut pas libérer son activité.');
  if(task.kind==='resurrect-417')delete markPileContentWrite379(pileById(w,task.itemId)!).forbidden;
  clearQueuedOrders(w,p);cancelShooting(p);cancelMelee(p);
  if(p.draft){p.draft.target=null;p.draft.queue=[];p.draft.lastActiveTick=w.tick;}
  p.path=[];p.utilityApparelJob416=task;p.state=task.kind==='lance'||task.kind==='orbital-target-421'?'working':'moving';
  return {ok:true};
}

export function processUtilityApparel416(w:World,p:Pawn,context:NeedContext):boolean {
  const task=p.utilityApparelJob416;
  if(!task)return false;
  if(task.kind==='resurrect-417'){
    const state=capable(p)?advanceResurrection417(w,p,task,context):'stop';
    if(state==='stop'){cancelUtilityApparel417(w,p);return false;}
    if(state==='done'){stopUtilityApparel416(p);return true;}
    if(p.draft)p.draft.lastActiveTick=w.tick;
    p.state=state;
    return true;
  }
  const pile=worn(w,p,task.itemId);
  if(!pile||!capable(p)){stopUtilityApparel416(p);return false;}
  const item=pile.item as UtilityApparel416,core=effectiveCore297(w);
  if(task.kind==='reload-417'){
    const state=isPackApparel416(item)?advanceReload417(w,p,task,item,pile,core,context):'stop';
    if(state==='done'||state==='stop'){stopUtilityApparel416(p);return state==='done';}
    if(p.draft)p.draft.lastActiveTick=w.tick;
    p.state=state;
    return true;
  }
  if(task.kind==='reload'){
    if(!isPackApparel416(item)){stopUtilityApparel416(p);return false;}
    const facts=UTILITY_APPAREL_416[item],fuel=reloadFuel(w,p,task.fuelId,facts.chemfuel),cell=fuel&&pileCell(w,fuel);
    if(!fuel||!cell||distanceSquared(cell,task.contact)>1||pile.apparel!.charges416===facts.charges){
      stopUtilityApparel416(p);return false;
    }
    if(distanceSquared(p,cell)>1){delete task.endCore;context.move(task.contact,true);return true;}
    task.endCore??=core+PACK_RELOAD_CORE_416;
    if(core>=task.endCore){
      markPileContentWrite379(fuel).quantity-=facts.chemfuel;
      if(!fuel.quantity)splicePileEntries(w.piles,w.piles.indexOf(fuel),1);
      markPileContentWrite379(pile.apparel!).charges416=facts.charges;
      refreshStock(w);stopUtilityApparel416(p);return true;
    }
  }else if(task.kind==='orbital-target-421'){
    if(!p.draft||!pile.apparel!.charges416||!orbitalAim421(w,p,task.target)){
      stopUtilityApparel416(p);return false;
    }
    if(core>=task.endCore){
      const strike=pile.item==='tornado-generator'?startTornado421:pile.item===ORBITAL_BOMBARDMENT_421?startOrbitalBombardment421:startOrbitalPowerBeam421;
      if(orbitalLine421(w,p,task.target)&&strike(w,task.target,p.id,core))spendCharge(w,pile);
      stopUtilityApparel416(p);return true;
    }
  }else{
    if(!p.draft||!pile.apparel!.charges416){stopUtilityApparel416(p);return false;}
    if(core>=task.endCore){
      const target=lanceTarget(w,p,task.targetId);
      if(target){
        noteItemUsed653(w,p,target,pile.item);
        if(w.schemaVersion>=417){applyPsychicLance417(w,target,pile.item==='psychic-shock-lance');spendCharge(w,pile);}
        else if(isPawnTarget(target))applyLance(w,pile,target);
      }
      stopUtilityApparel416(p);return true;
    }
  }
  if(p.draft)p.draft.lastActiveTick=w.tick;
  p.state='working';
  return true;
}

export function validUtilityApparelJobs416(w:World,version:number):boolean {
  const fuelIds=new Set<number>(),core=w.tick*10;
  let resurrectionClaims:Set<number>|undefined;
  for(const p of w.pawns){
    if(!Object.hasOwn(p,'utilityApparelJob416'))continue;
    const task=p.utilityApparelJob416;
    if(version<416||!task||!isColonist(p)||!capable(p)||!Number.isSafeInteger(task.itemId)||
      p.state!=='moving'&&p.state!=='working'||p.orders.active!==null||p.orders.queue.length||
      p.draft&&(p.draft.target!==null||p.draft.queue.length)||p.shooting||p.melee)return false;
    if(task.kind==='resurrect-417'){
      resurrectionClaims??=new Set();
      if(resurrectionClaims.has(task.corpseId)||resurrectionClaims.has(task.itemId)||!validResurrectionJob417(w,p,version,task,core))return false;
      resurrectionClaims.add(task.corpseId);resurrectionClaims.add(task.itemId);
      continue;
    }
    const item=worn(w,p,task.itemId);
    if(!item||!isUtilityApparel416(item.item))return false;
    const end=task.endCore;
    if(task.kind==='reload-417'){
      if(!isPackApparel416(item.item)||!validReload417(w,p,version,task,item.item,core))return false;
    }else if(task.kind==='reload'){
      const fuel=pileById(w,task.fuelId),c=task.contact;
      if(!isPackApparel416(item.item)||!Number.isSafeInteger(task.fuelId)||fuelIds.has(task.fuelId)||
        !fuel||fuel.item!=='chemfuel'||fuel.owner.type!=='ground'&&(!(fuel.owner.type==='pawn'||fuel.owner.type==='inventory')||fuel.owner.pawnId!==p.id)||
        !c||Object.keys(c).length!==2||!Number.isInteger(c.x)||!Number.isInteger(c.z)||c.x<0||c.z<0||c.x>=w.width||c.z>=w.height||
        end!==undefined&&(!Number.isSafeInteger(end)||end<=core||end>core+PACK_RELOAD_CORE_416)||
        Object.keys(task).some(k=>!['kind','itemId','fuelId','contact','endCore'].includes(k)))return false;
      fuelIds.add(task.fuelId);
    }else if(task.kind==='orbital-target-421'){
      if(version<421||!isOrbitalTargeter421(item.item)||!p.draft||item.apparel?.charges416!==1||
        !orbitalAim421(w,p,task.target)||Object.keys(task.target).length!==2||Object.keys(task).length!==4||
        typeof end!=='number'||!Number.isSafeInteger(end)||end<=core||end>core+(w.phaseCore297??0)+BEAM_WARMUP_CORE_421)return false;
    }else if(task.kind!=='lance'||isOrbitalTargeter421(item.item)||isPackApparel416(item.item)||!p.draft||!Number.isSafeInteger(task.targetId)||
      task.targetId===p.id||task.targetId<=0||task.targetId>=w.nextId||typeof end!=='number'||!Number.isSafeInteger(end)||
      end<=core||end>core+LANCE_WARMUP_CORE_416||Object.keys(task).length!==4)return false;
  }
  return true;
}
