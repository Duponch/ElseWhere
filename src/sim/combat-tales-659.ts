import {recordTale659,playerParty659,type TaleParty659} from './tales-659.ts';
import {itemName659} from './notices-659.ts';
import {equippedWeapon,isRangedWeaponItem} from './equipment-rules.ts';
import {campaignAuthority} from './secondary-site-context.ts';
import {effectiveCore297} from './core-phase-297.ts';
import {VerseRand,hashCombineInt,stableStringHash} from './verse-rand.ts';
import {ANIMAL_SPECIES} from './animal-species.ts';
import {mechanoidDefinition} from './mechanoid-definition.ts';
import type {Mechanoid} from './mechanoid-state.ts';
import {hostileTo} from './affiliation.ts';
import {assessMedical} from './injury-state.ts';
import type {WildAnimal} from './wildlife-state.ts';
import type {Pawn,World} from './types.ts';

/* The tales of a fight (schema 659): Pawn_HealthTracker (Wounded, Downed) and
 * RimWorld.TaleUtility.Notify_PawnDied. The death of a colonist or of a colony
 * animal keeps its own tale of schema 634. */
type Victim=Pawn|WildAnimal|Mechanoid;
const isAnimal=(v:Victim):v is WildAnimal=>'species'in v;
const isMech=(v:Victim):v is Mechanoid=>'mechKind'in v;
const party=(v:Victim):TaleParty659=>isMech(v)?{name:mechanoidDefinition(v.mechKind).label,reference:`Pawn_${v.id}`,kind:'Mechanoid'}:v;
/** Everybody who can fight here: a person, an animal or a machine. */
function author(world:World,key:string|undefined):Victim|undefined {
  const cut=key?.indexOf(':')??-1;if(cut<0)return undefined;
  const id=Number(key!.slice(cut+1)),kind=key!.slice(0,cut);
  return kind==='pawn'?world.pawns.find(p=>p.id===id):kind==='animal'?world.wildlife?.animals.find(a=>a.id===id):kind==='mechanoid'||kind==='mech'?world.mechanoids?.find(m=>m.id===id):undefined;
}
const own=(v:Victim|undefined):boolean=>!!v&&!isMech(v)&&playerParty659(v);
const weaponName=(world:World,by:Victim|undefined):string|undefined=>{
  if(!by||isMech(by)||isAnimal(by))return undefined;
  const weapon=equippedWeapon(world,by);return weapon?itemName659(weapon.item):undefined;
};

/** Pawn_HealthTracker.PreApplyDamage: every blow that hurts, the victim first. */
export function woundedTale659(world:World,victim:Pawn|WildAnimal,instigatorKey:string|undefined):void {
  if(Number(world.schemaVersion)<659)return;
  const by=author(world,instigatorKey);if(!own(victim)&&!own(by))return;
  recordTale659(world,'Wounded',by?[party(victim),party(by)]:[party(victim)],{detail:weaponName(world,by)});
}
/** Pawn_HealthTracker.MakeDowned. */
export function downedTale659(world:World,victim:Victim,instigatorKey:string|undefined):void {
  if(Number(world.schemaVersion)<659)return;
  const by=author(world,instigatorKey);if(!own(victim)&&!own(by))return;
  recordTale659(world,'Downed',by?[party(victim),party(by)]:[party(victim)],{detail:weaponName(world,by)});
}

/** TaleUtility.KilledTaleLongRangeThreshold, and MajorThreatCurve: a victim of
 * 100 combat power never counts, one of 400 always does. */
export const LONG_RANGE_CELLS_659=35;
export const majorThreatChance659=(combatPower:number):number=>Math.max(0,Math.min(1,(combatPower-100)/300));
const combatPower=(v:Victim):number=>isMech(v)?mechanoidDefinition(v.mechKind).combatPower:isAnimal(v)?ANIMAL_SPECIES[v.species].combatPower:0;
const hostile=(v:Victim,by:Pawn):boolean=>isMech(v)?true:isAnimal(v)?!!v.manhunter:hostileTo(v,by);
/** ShouldBeDeadFromRequiredCapacity: the first lethal capacity at zero. */
function lostCapacity(victim:Victim):string|undefined {
  if(isMech(victim)||!victim.health)return undefined;
  if(victim.health.death?.cause==='blood-loss')return 'conscience';
  const c=assessMedical(victim.health).capacities;
  return c.consciousness<=0?'conscience':c.bloodPumping<=0?'circulation du sang':c.breathing<=0?'respiration':c.bloodFiltration<=0?'filtration du sang':c.digestion<=0?'digestion':undefined;
}
/** Notify_PawnDied: only a death by a blow, never a slaughter or an execution. */
export function killedTales659(world:World,victim:Victim,instigatorKey:string|undefined):void {
  if(Number(world.schemaVersion)<659)return;
  const by=author(world,instigatorKey);if(!by)return;
  const death=isMech(victim)?undefined:victim.health?.death?.cause,a=party(by),b=party(victim),weapon=weaponName(world,by);
  if(death==='execution'&&!isAnimal(victim))return;
  if(!own(victim)&&!own(by))return;
  recordTale659(world,'KilledBy',[b,a],{detail:weapon});
  if(isMech(by)||isAnimal(by))return;
  const person=by as Pawn,held=equippedWeapon(world,person);
  if((person as {man649?:unknown}).man649)recordTale659(world,'KilledMortar',[a,b],{detail:weapon});
  else if(Math.hypot(person.x-victim.x,person.z-victim.z)>=LONG_RANGE_CELLS_659)recordTale659(world,'KilledLongRange',[a,b],{detail:weapon});
  else if(held&&!isRangedWeaponItem(held.item))recordTale659(world,'KilledMelee',[a,b],{detail:weapon});
  const root=campaignAuthority(world),chance=majorThreatChance659(combatPower(victim));
  const roll=chance>0&&hostile(victim,person)&&new VerseRand(hashCombineInt(hashCombineInt(root.seed|0,effectiveCore297(root)|0),stableStringHash(`major:${victim.id}`))).value<chance;
  if(roll)recordTale659(world,'KilledMajorThreat',[a,b],{detail:weapon});
  const lost=lostCapacity(victim);if(lost)recordTale659(world,'KilledCapacity',[a,b],{detail:lost});
}
