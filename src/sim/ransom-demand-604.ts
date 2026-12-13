import {arrivalEntry} from './arrival-entry.ts';
import {captureStandability} from './furniture-travel.ts';
import {isPowerActive} from './power-rules.ts';
import {orbitalCoverage,orbitalPoweredBeacon} from './orbital-rules.ts';
import {orbitalLandingCells} from './orbital-transfer.ts';
import {reservedSource} from './materials.ts';
import {markPileContentWrite379} from './ordinary-pile-source-379.ts';
import {appendPileEntries,splicePileEntries} from './pile-identity-directory.ts';
import {humanMarketValue} from './pawn-market-value.ts';
import {commitJoinedPlayer259} from './world-affiliation-259.ts';
import {registeredCampaign,registeredMapId,registeredMaps} from './world-map-context.ts';
import {prepareWorldPawnRemoval256} from './world-pawn-life-256.ts';
import {nativeWorldPawnOrderCurrent256,commitNativeWorldPawnOrder256} from './world-pawn-native-order-256.ts';
import {removeNativeWorldPawnOrder256} from './native-world-pawn-order-256.ts';
import {cancelWorldPawnGC256} from './world-pawn-gc-256.ts';
import {terminalWorldPawn256,type WorldPawnOwner256} from './world-pawn-state-256.ts';
import {WORLD_FACTION_TECH_LEVEL_259} from './world-faction-catalog.ts';
import {isLetter352,resolveDecisionLetter352,sendLetter352,type Letter352} from './letters-352.ts';
import {isPerishable,rotAge} from './food-preservation.ts';
import {civilianAdmissionFits} from './civilian-away.ts';
import type {Cell,CommandResult,MaterialPile,World} from './types.ts';
import {RANSOM_SCHEMA_604,RANSOM_TIMEOUT_604,RANSOM_FEE_FACTOR_604,RANSOM_WALK_IN_BELOW_TECH_604,RANSOM_PENDING_MAX_604,type RansomDemand604} from './ransom-demand-state-604.ts';

/** Core IncidentWorker_RansomDemand and ChoiceLetter_RansomDemand.
 *
 * A faction holding a kidnapped colonist offers, by radio, to return them for
 * silver. The incident needs a powered comms console of the player and a
 * kidnapped human of the player faction without an open ransom letter. The
 * fee is the colonist's market value times a factor drawn in [1.2, 2.2]
 * (DiplomacyTuning.RansomFeeMarketValueFactorRange), truncated. The letter
 * waits one day (60 000 Core ticks). Accepting needs that much silver near
 * powered orbital trade beacons; the colonist walks in from the edge for a
 * faction below the industrial level, otherwise arrives at the trade drop
 * spot, and the silver is launched. Refusing only closes the letter.
 *
 * Draws come from the Misc lottery's own stream: one for the colonist, one
 * for the factor (Core: TryRandomElement, then FloatRange.RandomInRange). */
export {RANSOM_SCHEMA_604,RANSOM_TIMEOUT_604,RANSOM_FEE_FACTOR_604,RANSOM_WALK_IN_BELOW_TECH_604,type RansomDemand604,type RansomDemands604} from './ransom-demand-state-604.ts';
type HumanRow=Extract<WorldPawnOwner256,{kind:'human'}>;
type Kidnapped604={row:HumanRow;factionId:number};
const f=Math.fround;
const log=(w:World,message:string)=>{w.events.push({tick:w.tick,type:'command',message});if(w.events.length>80)w.events.splice(0,w.events.length-80);};
const refuse=(reason:string):CommandResult=>({ok:false,code:'invalid-command',reason});

/** CommsConsoleUtility.PlayerHasPoweredCommsConsole: a console of the
 * player's faction whose power is on. Structures the player built carry no
 * faction; a console owned by another faction never counts. */
export function playerPoweredComms604(w:World):boolean {
 const player=registeredCampaign(w).worldFactions?.playerFactionId;
 return w.structures.some(s=>s.kind==='comms-console'&&(s.factionId===undefined||s.factionId===player)&&isPowerActive(s));
}
/** Colonists named by an open ransom letter, on every registered map (Core
 * removes the kidnapped pawn of each ChoiceLetter_RansomDemand in the stack). */
function openRansomPawns604(w:World):Set<number> {
 const ids=new Set<number>();
 for(const map of registeredMaps(w))for(const d of map.ransomDemands604?.pending??[])ids.add(d.pawnId);
 for(const d of w.ransomDemands604?.pending??[])ids.add(d.pawnId);
 return ids;
}
/** The faction holding this person, if it still does: a captive row of the
 * player faction, alive, referenced by the captor's tracker. */
const held604=(r:WorldPawnOwner256,factionId:number,player:number|undefined):r is HumanRow=>r.kind==='human'&&r.captivity261?.factionId===factionId
 &&r.factionId===player&&!terminalWorldPawn256(r)&&r.actor.state!=='dead'&&!r.actor.health?.death;
function heldRow604(w:World,pawnId:number,factionId:number):HumanRow|undefined {
 const root=registeredCampaign(w),player=root.worldFactions?.playerFactionId;
 return root.worldPawns?.owners.find((r):r is HumanRow=>r.actor.id===pawnId&&held604(r,factionId,player));
}
/** RandomKidnappedColonist candidates: factions in registry order, then each
 * faction's kidnapped list in its order of capture. */
export function kidnappedColonists604(w:World):Kidnapped604[] {
 const root=registeredCampaign(w),factions=root.worldFactions,state=root.worldPawns;
 if(!factions||!state)return [];
 const open=openRansomPawns604(w),out:Kidnapped604[]=[];
 for(const faction of factions.factions){
  if(faction.id===factions.playerFactionId)continue;
  for(const row of state.owners){
   if(held604(row,faction.id,factions.playerFactionId)&&!open.has(row.actor.id))out.push({row,factionId:faction.id});
  }
 }
 return out;
}
/** CanFireNowSub. No draw: the stream is Elsewhere's, not Core's Rand. */
export function canFireRansomDemand604(w:World):boolean {
 const root=registeredCampaign(w),state=w.ransomDemands604;
 return Number(w.schemaVersion)>=RANSOM_SCHEMA_604&&registeredMapId(w)!==undefined&&root.tick===w.tick
  &&!!root.worldFactions&&!!root.worldPawns&&(state?.serial??0)<Number.MAX_SAFE_INTEGER&&(state?.pending.length??0)<RANSOM_PENDING_MAX_604
  &&Number.isSafeInteger(w.tick+RANSOM_TIMEOUT_604)&&playerPoweredComms604(w)&&kidnappedColonists604(w).length>0;
}
/** FloatRange(1.2f, 2.2f).RandomInRange applied to Pawn.MarketValue, then
 * the (int) cast of Core. */
export function ransomFee604(marketValue:number,u:number):number {
 const [min,max]=RANSOM_FEE_FACTOR_604,factor=f(f(f(u)*f(f(max)-f(min)))+f(min));
 return Math.max(0,Math.trunc(f(f(marketValue)*factor)));
}
/** TryExecuteWorker. */
export function offerRansomDemand604(w:World,draw:()=>number):boolean {
 if(!canFireRansomDemand604(w))return false;
 const candidates=kidnappedColonists604(w),chosen=candidates[Math.min(candidates.length-1,Math.floor(draw()*candidates.length))]!;
 const fee=ransomFee604(humanMarketValue(chosen.row.actor),draw());
 const faction=registeredCampaign(w).worldFactions!.factions.find(x=>x.id===chosen.factionId)!;
 const state=w.ransomDemands604??{serial:0,pending:[]};
 const demand:RansomDemand604={id:state.serial+1,pawnId:chosen.row.actor.id,factionId:faction.id,fee,openedAt:w.tick,expiresAt:w.tick+RANSOM_TIMEOUT_604};
 state.serial=demand.id;state.pending.push(demand);w.ransomDemands604=state;
 const name=chosen.row.actor.name;
 log(w,`${faction.name} demande ${fee} d’argent pour rendre ${name}.`);
 sendLetter352(w,{cls:'positive',title:'Demande de rançon',
  text:`Quelqu’un de ${faction.name} vous contacte par radio. Cette faction détient ${name}, enlevé à votre colonie, et propose de le rendre contre ${fee} d’argent.\n\nL’argent doit se trouver près d’une balise commerciale orbitale alimentée. La faction attend votre réponse pendant une journée.`,
  offer:{kind:'ransom',id:demand.id,expiresAt:demand.expiresAt}});
 return true;
}

/** TradeUtility.AllLaunchableThingsForTrade restricted to silver: ground
 * silver in the cells of powered beacons. A quantity reserved by a hauling
 * colonist is left out, as for the other launches of Elsewhere. */
export function launchableSilver604(w:World):{pile:MaterialPile;available:number}[] {
 if(!orbitalPoweredBeacon(w))return [];
 const covered=orbitalCoverage(w),out:{pile:MaterialPile;available:number}[]=[];
 for(const pile of w.piles){
  const o=pile.owner;if(pile.item!=='silver'||o.type!=='ground'||!covered.has(o.z*w.width+o.x))continue;
  const available=Math.max(0,pile.quantity-reservedSource(w,pile.id));if(available>0)out.push({pile,available});
 }
 return out;
}
export const launchableSilverTotal604=(w:World):number=>launchableSilver604(w).reduce((sum,s)=>sum+s.available,0);
/** Disabled reason of the accept option (NeedSilverLaunchable), or undefined. */
export function ransomAcceptBlock604(w:World,demandId:number):string|undefined {
 const demand=w.ransomDemands604?.pending.find(d=>d.id===demandId);if(!demand)return undefined;
 return launchableSilverTotal604(w)>=demand.fee?undefined:`Il faut ${demand.fee} d’argent près des balises commerciales alimentées.`;
}
/** TradeUtility.LaunchSilver: whole fee, pile after pile. */
function launchSilver604(w:World,fee:number):void {
 let debt=fee;
 for(const {pile,available} of launchableSilver604(w)){
  if(debt<=0)break;
  const n=Math.min(debt,available);markPileContentWrite379(pile).quantity-=n;debt-=n;
  if(pile.quantity<=0)splicePileEntries(w.piles,w.piles.indexOf(pile),1);
 }
}
/** CellFinder.TryFindRandomEdgeCellWith(Standable), without reachability. */
function anyEdgeCell604(w:World,salt:number):Cell|null {
 const stands=captureStandability(w),occupied=new Set(w.pawns.map(p=>p.z*w.width+p.x)),cells:Cell[]=[];
 const add=(x:number,z:number)=>{if(!occupied.has(z*w.width+x)&&stands({x,z}))cells.push({x,z});};
 for(let x=0;x<w.width;x++){add(x,0);if(w.height>1)add(x,w.height-1);}
 for(let z=1;z<w.height-1;z++){add(0,z);if(w.width>1)add(w.width-1,z);}
 return cells.length?cells[(salt>>>0)%cells.length]!:null;
}
/** Where the released colonist appears: the edge for a faction below the
 * industrial level, otherwise the trade drop spot (DropCellFinder.TradeDropSpot,
 * read through Elsewhere's orbital landing cells). */
export function ransomArrivalCell604(w:World,pawnId:number,techLevel:number):Cell|null {
 const landing=()=>orbitalLandingCells(w)[0]??null;
 if(techLevel<RANSOM_WALK_IN_BELOW_TECH_604)return arrivalEntry(w,pawnId)??anyEdgeCell604(w,pawnId)??landing();
 return landing()??arrivalEntry(w,pawnId)??anyEdgeCell604(w,pawnId);
}

function closeDemand604(w:World,demand:RansomDemand604,outcome:'accepted'|'rejected'|'expired'|'unavailable'):void {
 const state=w.ransomDemands604!;state.pending=state.pending.filter(d=>d!==demand);
 resolveDecisionLetter352(w,'ransom',demand.id,outcome);
}
/** LetterWithTimeout and CanShowInLetterStack: the letter leaves at its
 * deadline, or as soon as the faction no longer holds the colonist. */
export function advanceRansomDemands604(w:World):void {
 const state=w.ransomDemands604;if(!state?.pending.length)return;
 for(const demand of state.pending.slice()){
  if(w.tick>=demand.expiresAt){
   closeDemand604(w,demand,'expired');
   log(w,'La demande de rançon a expiré sans réponse.');
  }else if(!heldRow604(w,demand.pawnId,demand.factionId))closeDemand604(w,demand,'unavailable');
 }
}

/** The accept, reject and (by not answering) postpone options. */
export function answerRansomDemand604(w:World,demandId:number,accept:boolean):CommandResult {
 const demand=w.ransomDemands604?.pending.find(d=>d.id===demandId);
 if(!Number.isSafeInteger(demandId)||!demand||typeof accept!=='boolean'||w.tick>=demand.expiresAt)return refuse('Cette demande de rançon n’est plus disponible.');
 const root=registeredCampaign(w),state=root.worldPawns,row=heldRow604(w,demand.pawnId,demand.factionId);
 const faction=root.worldFactions?.factions.find(x=>x.id===demand.factionId);
 if(!state||!row||!faction)return refuse('Cette faction ne détient plus la personne enlevée.');
 if(!accept){
  closeDemand604(w,demand,'rejected');
  log(w,`La demande de rançon de ${faction.name} pour ${row.actor.name} a été refusée.`);
  return {ok:true};
 }
 const block=ransomAcceptBlock604(w,demand.id);if(block)return refuse(block);
 if(!civilianAdmissionFits(w,1,row.items.length)||state.atCore!==w.tick*10||root.tick!==w.tick)return refuse('La carte ne peut pas accueillir cette personne maintenant.');
 const cell=ransomArrivalCell604(w,row.actor.id,WORLD_FACTION_TECH_LEVEL_259[faction.def]);
 if(!cell)return refuse('Aucune case ne peut recevoir la personne libérée.');
 const nativeBefore=state.nativeOrder;if(!nativeWorldPawnOrderCurrent256(state,nativeBefore))return refuse('Le registre des personnes du monde n’est pas disponible.');
 const removal=prepareWorldPawnRemoval256(row,state.atCore);
 if(!removal.ok||removal.draft.kind!=='human')return refuse('La personne enlevée ne peut pas encore rejoindre la carte.');
 // KidnappedPawnsTracker.RemoveKidnappedPawn, WorldPawns.RemovePawn, then
 // GenSpawn: the same person and possessions, never a copy.
 const draft=removal.draft.actor;delete removal.draft.captivity261;
 draft.x=cell.x;draft.z=cell.z;draft.path=[];draft.moveCooldown=0;draft.planCooldown=0;delete draft.motion;
 draft.state=draft.state==='downed'?'downed':'idle';draft.faction='colony';commitJoinedPlayer259(w,draft);
 if(!w.foodPolicies.some(p=>p.id===draft.foodPolicyId))draft.foodPolicyId=w.foodPolicies[0]!.id;
 if(draft.apparelPolicyId!==undefined&&w.apparelPolicies&&!w.apparelPolicies.some(p=>p.id===draft.apparelPolicyId))draft.apparelPolicyId=w.apparelPolicies[0]!.id;
 const nativeAfter=nativeBefore?removeNativeWorldPawnOrder256(nativeBefore,row.actor.id):undefined;
 cancelWorldPawnGC256(state);
 const p=row.actor;for(const key of Object.keys(p))delete(p as unknown as Record<string,unknown>)[key];Object.assign(p,draft);
 for(const item of row.items)if(isPerishable(item.item)&&item.rot)item.rot={progress:rotAge(item,w.tick),atTick:w.tick};
 state.owners=state.owners.filter(r=>r!==row);commitNativeWorldPawnOrder256(state,nativeBefore,nativeAfter);
 w.pawns.push(p);appendPileEntries(w.piles,...row.items);w.packed.push(...row.packed);
 launchSilver604(w,demand.fee);
 // PawnDiedOrDownedThoughtsUtility.RemoveLostThoughts: the "lost" memories
 // others keep about this colonist end with the return.
 const groups=root.worldGroups;if(groups?.lostMemories.some(m=>m.otherId===p.id))groups.lostMemories=groups.lostMemories.filter(m=>m.otherId!==p.id);
 closeDemand604(w,demand,'accepted');
 log(w,`${faction.name} libère ${p.name} contre ${demand.fee} d’argent.`);
 return {ok:true};
}

/** Strict owner of the local calendar: every pending demand has exactly one
 * live ransom letter on this map, and every live ransom letter of this map a
 * pending demand. The colonist may have stopped being held: the next step
 * withdraws the letter, as Core's letter stack does. */
const object=(value:unknown):value is Record<string,unknown>=>!!value&&typeof value==='object'&&Object.getPrototypeOf(value)===Object.prototype&&Reflect.ownKeys(value).every(key=>typeof key==='string'&&Object.getOwnPropertyDescriptor(value,key)?.enumerable===true&&Object.hasOwn(Object.getOwnPropertyDescriptor(value,key)!,'value'));
const exact=(value:Record<string,unknown>,keys:readonly string[])=>keys.every(key=>Object.hasOwn(value,key))&&Reflect.ownKeys(value).every(key=>typeof key==='string'&&keys.includes(key));
const int=(value:unknown,min=0,max=Number.MAX_SAFE_INTEGER):value is number=>typeof value==='number'&&Number.isSafeInteger(value)&&value>=min&&value<=max;
export function validateRansomDemands604(w:World,version:number,activeMapId?:number):string[] {
 const field=Object.getOwnPropertyDescriptor(w,'ransomDemands604'),root=registeredCampaign(w),mapId=activeMapId??registeredMapId(w);
 const live=(root.letters352?.archive??[]).filter((entry):entry is Letter352=>isLetter352(entry)&&entry.mapId===mapId&&entry.offer?.kind==='ransom'&&!entry.offer.outcome);
 if(!field){
  if('ransomDemands604'in w)return ['Inherited ransom demand calendar refused.'];
  return live.length?['Ransom letter without its demand.']:[];
 }
 if(version<RANSOM_SCHEMA_604||!field.enumerable||!Object.hasOwn(field,'value')||!object(field.value)||!exact(field.value,['serial','pending'])||!int(field.value.serial,1))return ['Invalid ransom demand calendar.'];
 const state=field.value,pending=state.pending,factions=root.worldFactions;
 if(!Array.isArray(pending)||Object.getPrototypeOf(pending)!==Array.prototype||pending.length>RANSOM_PENDING_MAX_604||pending.some((_,i)=>!Object.hasOwn(pending,i)))return ['Invalid ransom demand list.'];
 let last=0;const pawns=new Set<number>();
 for(const d of pending as unknown[]){
  if(!object(d)||!exact(d,['id','pawnId','factionId','fee','openedAt','expiresAt'])||!int(d.id,last+1,state.serial as number)||!int(d.pawnId,1,w.nextId-1)||pawns.has(d.pawnId)
   ||!int(d.factionId,1)||!factions||d.factionId===factions.playerFactionId||!factions.factions.some(x=>x.id===d.factionId)||!int(d.fee)
   ||!int(d.openedAt,0,w.tick)||!int(d.expiresAt,w.tick+1)||d.expiresAt!==d.openedAt+RANSOM_TIMEOUT_604)return ['Invalid ransom demand or deadline.'];
  last=d.id;pawns.add(d.pawnId);
  const letters=live.filter(l=>l.offer?.id===d.id);
  if(letters.length!==1||letters[0]!.offer?.kind!=='ransom'||letters[0]!.offer.expiresAt!==d.expiresAt||letters[0]!.tick!==d.openedAt)return ['Ransom demand lost its real ChoiceLetter.'];
 }
 if(live.some(l=>!(pending as RansomDemand604[]).some(d=>d.id===l.offer?.id)))return ['Ransom letter without its demand.'];
 return [];
}
