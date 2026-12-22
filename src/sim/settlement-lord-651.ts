/** Schema 651: the two kinds of Lord of a faction settlement.
 * LordJob_DefendBase holds the people around the centre of the base until a
 * trigger makes them attack (LordToil_AssaultColony); LordJob_ManTurrets
 * keeps each mortar's crew at its piece, fed from the shells lying nearby. */
import {activeThreat,distanceSquared,hostileTo,isColonist} from './affiliation.ts';
import {MORTAR_WARMUP_404,isMortarShell404} from './mortar-shells-404.ts';
import {mortarContact404} from './mortar-404.ts';
import {effectiveCore297} from './core-phase-297.ts';
import {healthRandom} from './health.ts';
import {roofKindAt} from './roof-rules.ts';
import {structureById,structuresOfKind} from './structure-navigation.ts';
import {appendPileEntries,filterPileEntries} from './pile-identity-directory.ts';
import {assignPileOwner} from './pile-index.ts';
import {markPileContentWrite379} from './ordinary-pile-source-379.ts';
import {newTactics} from './tactics-state.ts';
import {processTactics} from './tactics.ts';
import {moveToward} from './travel.ts';
import type {Cell,MaterialPile,Pawn,Structure,World} from './types.ts';
import type {NavigationGrid,SearchBudget} from './work-planner.ts';
import type {LightReader} from './light-environment.ts';

export const SETTLEMENT_LORD_651=Object.freeze({
 lostFraction:.2,harmChance:.4,buildingHarmChance:.4,assaultEveryCore:2500,assaultChance:.03,
 /** LordJob_DefendBase.delayBeforeAssault. */
 assaultAfterCore:25000,
 /** Need_Food.PercentageThreshUrgentlyHungry, in percent. */
 urgentHunger:12,
 shellRadius:40,turretRadius:50,
});
export interface SettlementLord651 {
 toil:'defend'|'assault';
 /** Core tick of the entry in this toil. */
 sinceCore:number;
 /** Members already lost when the map was made (recalled wounded). */
 lostAtBirth:number;
 /** Injuries of the members and damage of the buildings already judged. */
 harmSeen:number;damageSeen:number;
 /** LordJob_ManTurrets: each crew member and the mortar it serves. */
 crew:{pawnId:number;structureId:number|null}[];
}
type Defence651={factionId:number;memberIds:readonly number[];base651?:SettlementLord651};
const lost=(p:Pawn|undefined)=>!p||p.state==='dead'||p.state==='downed'||!!p.prisoner||p.faction!=='outlaws';
const inCrew=(l:SettlementLord651,id:number)=>l.crew.some(c=>c.pawnId===id);
const group=(w:World,d:Defence651,l:SettlementLord651)=>{const by=new Map(w.pawns.map(p=>[p.id,p]));return d.memberIds.filter(id=>!inCrew(l,id)).map(id=>by.get(id));};
const injuries=(members:readonly (Pawn|undefined)[])=>members.reduce((n,p)=>n+Math.max(0,(p?.health?.nextInjuryId??1)-1),0);
const damage=(w:World,factionId:number)=>{let n=0;for(const s of w.structures)if(s.factionId===factionId)n+=s.damage??0;return n;};
export function newSettlementLord651(w:World,d:Defence651,crew:SettlementLord651['crew']):SettlementLord651 {
 const l:SettlementLord651={toil:'defend',sinceCore:w.tick*10,lostAtBirth:0,harmSeen:0,damageSeen:0,crew},members=group(w,d,l);
 l.lostAtBirth=members.filter(lost).length;l.harmSeen=injuries(members);l.damageSeen=damage(w,d.factionId);return l;
}
const chance=(w:World,p:number)=>healthRandom(w)<p;
/** The triggers of the transition from the defence to the attack, in Core's
 * order, once per Elsewhere tick (ten Core ticks). */
export function advanceSettlementLord651(w:World):void {
 const d=w.worldDefence263,l=d?.base651;if(!d||!l)return;
 // Trigger_BecameNonHostileToPlayer: back to the base, without a trigger to
 // attack until the two factions are enemies again.
 const f=w.worldFactions,relation=f?.relations.find(r=>r.aId===Math.min(d.factionId,f.playerFactionId)&&r.bId===Math.max(d.factionId,f.playerFactionId));
 if(relation&&relation.kind!=='hostile'){l.toil='defend';l.sinceCore=w.tick*10;return;}
 if(l.toil!=='defend')return;
 const R=SETTLEMENT_LORD_651,members=group(w,d,l),core=w.tick*10,missing=members.filter(lost).length;if(missing===members.length)return;
 const harm=injuries(members),broken=damage(w,d.factionId);let attack=missing-l.lostAtBirth>=Math.max(1,members.length*R.lostFraction);
 for(let k=l.harmSeen;!attack&&k<harm;k++)attack=chance(w,R.harmChance);l.harmSeen=harm;
 if(!attack&&core%R.assaultEveryCore===0)attack=chance(w,R.assaultChance);
 if(!attack)attack=core-l.sinceCore>=R.assaultAfterCore||members.some(p=>p&&!lost(p)&&p.hunger<R.urgentHunger);
 if(!attack&&broken>l.damageSeen)attack=chance(w,R.buildingHarmChance);l.damageSeen=broken;
 if(!attack)return;
 l.toil='assault';l.sinceCore=core;
 for(const p of members){if(!p||lost(p))continue;delete p.tactics;p.path=[];p.planCooldown=0;if(p.state==='sleeping')p.state='idle';}
 const name=w.worldFactions?.factions.find(f=>f.id===d.factionId)?.name;
 w.events.push({tick:w.tick,type:'command',message:`Les défenseurs${name?` de ${name}`:''} passent à l’attaque.`});if(w.events.length>80)w.events.splice(0,w.events.length-80);
}
/** JobGiver_AIFightEnemies, then JobGiver_AIGotoNearestHostile. */
export function processSettlementAssault651(w:World,p:Pawn,getBlocked:NavigationGrid,budget:SearchBudget,getLight:LightReader):void {
 // A failed search for a target must not hold back the road to it.
 const ready=!p.planCooldown;
 p.tactics??=newTactics();processTactics(w,p,getBlocked,budget,getLight,undefined,false,true);
 if(p.tactics?.targetId!==null&&p.tactics?.targetId!==undefined)return;
 delete p.tactics;
 let next:Pawn|undefined,best=Infinity;
 for(const q of w.pawns)if(isColonist(q)&&activeThreat(q)&&hostileTo(p,q,w)){const far=distanceSquared(p,q);if(far<best){best=far;next=q;}}
 if(ready&&!p.path.length)p.planCooldown=0;
 if(next)moveToward(w,p,{x:next.x,z:next.z},false,getBlocked,budget,false,getLight);else{p.path=[];p.state='idle';}
}
const inRange=(s:Structure,c:Cell)=>{const d=distanceSquared(s,c);return d>=29.9**2&&d<=500**2;};
const at=(p:Pawn,c:Cell)=>p.x===c.x&&p.z===c.z;
/** Building_TurretGun.TryFindNewTarget of a manned hostile mortar: half the
 * time a building of the player, else the nearest colonist in the open. */
function aim(w:World,s:Structure,p:Pawn):void {
 const m=s.mortar404!,core=effectiveCore297(w);if(m.order||!m.shell||!m.barrelShots||core<m.cooldownUntilCore||s.emp||roofKindAt(w,s.z*w.width+s.x))return;
 const player=w.worldFactions?.playerFactionId;let target:Cell|undefined;
 const threats=w.pawns.filter(q=>isColonist(q)&&activeThreat(q)&&inRange(s,q)&&roofKindAt(w,q.z*w.width+q.x)!=='natural-thick');
 const own=w.structures.filter(b=>b.factionId===player&&Object.hasOwn(b,'factionId')&&inRange(s,b));
 if(!threats.length&&!own.length)return;
 if(chance(w,.5)&&own.length){const b=own[Math.floor(healthRandom(w)*own.length)]!;target={x:b.x,z:b.z};}
 if(!target&&threats.length){const q=threats.reduce((a,b)=>distanceSquared(s,b)<distanceSquared(s,a)?b:a);target={x:q.x,z:q.z};}
 if(target)m.order={pawnId:p.id,target,readyCore:core+MORTAR_WARMUP_404};
}
const heldShell=(w:World,p:Pawn)=>w.piles.find(q=>q.owner.type==='inventory'&&q.owner.pawnId===p.id&&isMortarShell404(q.item));
function takeOne(w:World,p:Pawn,pile:MaterialPile):void {
 if(pile.quantity===1){assignPileOwner(pile,{type:'inventory',pawnId:p.id});delete markPileContentWrite379(pile).forbidden;return;}
 markPileContentWrite379(pile).quantity--;appendPileEntries(w.piles,{id:w.nextId++,kind:pile.kind,item:pile.item,quantity:1,owner:{type:'inventory',pawnId:p.id}});
}
/** JobGiver_ManTurretsNearSelf and JobDriver_ManTurret. False: no mortar to
 * serve or an enemy at hand, the crew defends like the others. */
export function processMortarCrew651(w:World,p:Pawn,getBlocked:NavigationGrid,budget:SearchBudget,getLight:LightReader):boolean {
 const d=w.worldDefence263,l=d?.base651,post=l?.crew.find(c=>c.pawnId===p.id);if(!d||!l||!post)return false;
 if(w.pawns.some(q=>q!==p&&Math.abs(q.x-p.x)<=1&&Math.abs(q.z-p.z)<=1&&activeThreat(q)&&hostileTo(p,q,w)))return false;
 const usable=(s:Structure|undefined):s is Structure=>s?.kind==='mortar'&&s.factionId===d.factionId&&!!s.mortar404&&s.mortar404.barrelShots>0;
 let s=post.structureId===null?undefined:structureById(w,post.structureId);
 if(!usable(s)){
  const alive=new Set(w.pawns.filter(q=>!lost(q)).map(q=>q.id)),taken=new Set(l.crew.filter(c=>c!==post&&alive.has(c.pawnId)).map(c=>c.structureId));
  s=[...structuresOfKind(w,'mortar')].filter(b=>usable(b)&&!taken.has(b.id)&&distanceSquared(b,p)<=SETTLEMENT_LORD_651.turretRadius**2).sort((a,b)=>distanceSquared(a,p)-distanceSquared(b,p)||a.id-b.id)[0];
  post.structureId=s?.id??null;if(!s)return false;
 }
 const m=s.mortar404!,contact=mortarContact404(s);
 const go=(c:Cell)=>{const end=p.path.at(-1);if(end&&!(end.x===c.x&&end.z===c.z))p.path=[];moveToward(w,p,c,true,getBlocked,budget,true,getLight);return true;};
 delete p.tactics;
 if(!m.shell){
  const held=heldShell(w,p);
  if(!held){
   let pile:MaterialPile|undefined,best=SETTLEMENT_LORD_651.shellRadius**2;
   for(const q of w.piles)if(q.owner.type==='ground'&&isMortarShell404(q.item)){const far=distanceSquared(q.owner,s);if(far<best){best=far;pile=q;}}
   if(!pile||pile.owner.type!=='ground')return false;
   if(!at(p,pile.owner))return go({x:pile.owner.x,z:pile.owner.z});
   takeOne(w,p,pile);p.path=[];p.state='idle';return true;
  }
  if(!at(p,contact))return go(contact);
  if(isMortarShell404(held.item))m.shell=held.item;
  if(held.quantity===1)w.piles=filterPileEntries(w.piles,q=>q!==held);else markPileContentWrite379(held).quantity--;
 }
 if(!at(p,contact))return go(contact);
 p.path=[];p.state='idle';aim(w,s,p);return true;
}
const object=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object'&&!Array.isArray(v),int=(v:unknown,min:number,max=Number.MAX_SAFE_INTEGER):v is number=>typeof v==='number'&&Number.isSafeInteger(v)&&v>=min&&v<=max;
const exact=(v:Record<string,unknown>,names:readonly string[])=>Object.keys(v).length===names.length&&names.every(k=>Object.hasOwn(v,k));
/** Strict shape of the optional `base651` of a settlement's defence. */
export function validSettlementLord651(v:unknown,w:World,d:Pick<Defence651,'memberIds'>&{bornAtCore:number}):boolean {
 if(!object(v)||!exact(v,['toil','sinceCore','lostAtBirth','harmSeen','damageSeen','crew'])||v.toil!=='defend'&&v.toil!=='assault'||!int(v.sinceCore,d.bornAtCore,w.tick*10)||!int(v.lostAtBirth,0,d.memberIds.length)||!int(v.harmSeen,0)||typeof v.damageSeen!=='number'||!Number.isFinite(v.damageSeen)||v.damageSeen<0||!Array.isArray(v.crew)||v.crew.length>d.memberIds.length)return false;
 const seen=new Set<number>();
 return v.crew.every(c=>object(c)&&exact(c,['pawnId','structureId'])&&int(c.pawnId,1)&&d.memberIds.includes(c.pawnId)&&!seen.has(c.pawnId)&&(seen.add(c.pawnId),c.structureId===null||int(c.structureId,1,w.nextId-1)));
}
