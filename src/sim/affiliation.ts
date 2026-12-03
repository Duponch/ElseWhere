import type { Pawn,World } from './types.ts';
import { prisonBreakActive } from './prison-break-state.ts';
import { terrainJournalReadOwner } from './terrain-read-scope.ts';
import type { WorldFactionRelation256 } from './world-faction-state.ts';

export type FactionId='colony'|'outlaws'|'outlanders';
/** Fallback for historical or unaffiliated map actors. */
const RELATIONS:Readonly<Record<FactionId,Readonly<Record<FactionId,'friendly'|'neutral'|'hostile'>>>>={
  colony:{colony:'friendly',outlaws:'hostile',outlanders:'neutral'},outlaws:{colony:'hostile',outlaws:'friendly',outlanders:'hostile'},outlanders:{colony:'neutral',outlaws:'hostile',outlanders:'friendly'},
};
/** Faction-only relation, independent of prisoners and involuntary hostility. */
export const factionRelation=(a:FactionId,b:FactionId):'friendly'|'neutral'|'hostile'=>RELATIONS[a][b];
export const factionOf=(p:Pick<Pawn,'faction'>):FactionId=>p.faction??'colony';
export const isColonist=(p:Pick<Pawn,'faction'>):boolean=>factionOf(p)==='colony';
type GuestAffiliation=Pick<Pawn,'faction'|'prisoner'|'podRescue'|'visitor'>;
/** A visit is not an invitation to colonial care. Its original owner and
 * goods remain unchanged when an explicit rescue admits it at pickup. */
export const isRescuableVisitor=(p:GuestAffiliation):boolean=>p.faction==='outlanders'&&!p.prisoner&&!p.podRescue&&!!p.visitor;
export const isAdmittedVisitorGuest=(p:GuestAffiliation):boolean=>isRescuableVisitor(p)&&p.visitor?.medicalGuestAt!==undefined;
export const isAdmittedGuest=(p:GuestAffiliation):boolean=>p.faction==='outlanders'&&!p.prisoner&&(p.podRescue?.admittedAt!==undefined||isAdmittedVisitorGuest(p));
export const isPlayerPatient=(p:Pick<Pawn,'faction'|'prisoner'>):boolean=>isColonist(p)||!!p.prisoner;
export const isCarePatient=(p:GuestAffiliation):boolean=>isPlayerPatient(p)||isAdmittedGuest(p);
type CombatAffiliation=Pick<Pawn,'faction'|'prisoner'>&Partial<Pick<Pawn,'mental'|'worldAffiliation259'|'wildMan470'>>;
type CombatWorld=Pick<World,'worldFactions'>&{schemaVersion:number};
export const playerCombatFaction={faction:'colony'} as const;
type CombatRelationIndex={length:number;byPair:Map<number,Map<number,number>>};
const combatRelations=new WeakMap<WorldFactionRelation256[],CombatRelationIndex>();

function combatRelation(rows:WorldFactionRelation256[],first:number,second:number):WorldFactionRelation256|undefined {
  if(!terrainJournalReadOwner())return rows.find(r=>r.aId===first&&r.bId===second);
  let index=combatRelations.get(rows);
  if(index?.length!==rows.length){
    const byPair=new Map<number,Map<number,number>>();
    for(let i=0;i<rows.length;i++){
      const row=rows[i]!;
      let following=byPair.get(row.aId);
      if(!following){following=new Map();byPair.set(row.aId,following);}
      if(!following.has(row.bId))following.set(row.bId,i);
    }
    index={length:rows.length,byPair};combatRelations.set(rows,index);
  }
  // Read the actual slot every time. Kind changes are immediate, and a
  // replaced or reordered slot never serves a different pair as a hit.
  const slot=index.byPair.get(first)?.get(second);
  const row=slot===undefined?undefined:rows[slot];
  if(row?.aId===first&&row.bId===second)return row;
  const actual=rows.find(r=>r.aId===first&&r.bId===second);
  if(actual)combatRelations.delete(rows);
  return actual;
}

export function factionsHostile(a:CombatAffiliation,b:CombatAffiliation,world?:CombatWorld):boolean {
  if(a.wildMan470||b.wildMan470)return false;
  const localA=factionOf(a),localB=factionOf(b);
  if(localA==='colony'&&localB==='colony')return false;
  const registry=world&&world.schemaVersion>=389?world.worldFactions:undefined;
  if(registry){
    const idA=a.worldAffiliation259?.factionId??(localA==='colony'?registry.playerFactionId:undefined);
    const idB=b.worldAffiliation259?.factionId??(localB==='colony'?registry.playerFactionId:undefined);
    if(idA!==undefined&&idB!==undefined){
      if(idA===idB)return false;
      const first=Math.min(idA,idB),second=Math.max(idA,idB);
      const relation=combatRelation(registry.relations,first,second);
      if(relation)return relation.kind==='hostile';
    }
  }
  return RELATIONS[localA][localB]==='hostile';
}
export const hostileTo=(a:CombatAffiliation,b:CombatAffiliation,world?:CombatWorld):boolean=>a!==b&&
  (!(a.prisoner&&b.prisoner&&(prisonBreakActive(a)||prisonBreakActive(b)))&&
  (a.mental?.crisis?.kind==='berserk'||b.mental?.crisis?.kind==='berserk'||prisonBreakActive(a)&&!b.prisoner&&isColonist(b)||prisonBreakActive(b)&&!a.prisoner&&isColonist(a)||!a.prisoner&&!b.prisoner&&factionsHostile(a,b,world)));
export const assaultTarget=(attacker:Pawn,target:Pawn):boolean=>activeThreat(target)||!!attacker.raid&&!attacker.raid.exiting&&target.state==='sleeping';
export const activeThreat=(p:Pawn):boolean=>p.state!=='downed'&&p.state!=='dead'&&p.state!=='sleeping';
export const distanceSquared=(a:{x:number;z:number},b:{x:number;z:number}):number=>(a.x-b.x)**2+(a.z-b.z)**2;
