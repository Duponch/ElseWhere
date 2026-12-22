/** Core Pawn_RecordsTracker: the counters of a person (RecordDef, tab
 * « Bilans » of the information card).
 *
 * The rows are those of schema 407/408 (`history407.pawnRecords`, one list of
 * 67 values per actor in the order of Core's DefMap, imported from a RimWorld
 * save); lot 652 only adds the missing increments, so no field is added. Every
 * call sits at the real completion of an action, with Core's condition:
 * Increment adds 1, AddTo rounds an Int record and adds a Float one as is.
 * Nothing is counted for what happened before the lot. */
import {woundedTale659} from './combat-tales-659.ts';
import {CORE_RECORD_DEFS_407} from './history-core-defs-407.ts';
import {emptyHistory407,type History407} from './history-407.ts';
import {HP_UNIT} from './injury-rules.ts';
import {campaignAuthority} from './secondary-site-context.ts';
import type {JobKind,World} from './types.ts';

export type RecordDef652=typeof CORE_RECORD_DEFS_407[number];
type Counters=NonNullable<History407['pawnRecords']>;
/** The 43 first defs are counts (Records_Misc), the others durations. */
export const FIRST_TIME_RECORD_652=CORE_RECORD_DEFS_407.indexOf('TimeAsColonistOrColonyAnimal');
/** RecordType Float; every other misc record is an Int. */
const FLOAT_RECORDS:ReadonlySet<RecordDef652>=new Set<RecordDef652>(['ResearchPointsResearched','NutritionEaten']);
const INDEX=new Map<RecordDef652,number>(CORE_RECORD_DEFS_407.map((def,index)=>[def,index]));
const LIMIT=4096;
const indices=new WeakMap<Counters,Map<number,number[]>>();

/** FoodPreferability of Core's cooked meals, MealAwful (7) and above. */
const isMeal652=(item:string):boolean=>item.endsWith('-meal')||item==='pemmican';
export const recordIndex652=(def:RecordDef652):number=>INDEX.get(def)!;
export const isTimeRecord652=(def:RecordDef652):boolean=>recordIndex652(def)>=FIRST_TIME_RECORD_652;

export function countersFor652(history:History407,actorId:number):number[]|undefined {
  const rows=history.pawnRecords??=[];
  let index=indices.get(rows);
  if(!index){index=new Map(rows.map(row=>[row.actorId,row.values]));indices.set(rows,index);}
  const found=index.get(actorId);
  if(found)return found;
  if(rows.length>=LIMIT)return;
  const values=Array<number>(CORE_RECORD_DEFS_407.length).fill(0);
  const position=rows.findIndex(row=>row.actorId>actorId);
  rows.splice(position<0?rows.length:position,0,{actorId,values});
  index.set(actorId,values);
  return values;
}
/** The person's counters, or undefined when nothing was ever counted. */
export const recordValues652=(world:World,actorId:number):readonly number[]|undefined=>
  campaignAuthority(world).history407?.pawnRecords?.find(row=>row.actorId===actorId)?.values;

/** Pawn_RecordsTracker.AddTo. */
export function addToRecord652(world:World,actor:{id:number}|undefined,def:RecordDef652,amount:number):void {
  if(!actor||Number(world.schemaVersion)<408||!Number.isFinite(amount))return;
  const added=FLOAT_RECORDS.has(def)||isTimeRecord652(def)?amount:Math.round(amount);
  if(!(added>0))return;
  const root=campaignAuthority(world),values=countersFor652(root.history407??=emptyHistory407(0),actor.id);
  if(!values)return;
  const i=recordIndex652(def);values[i]=Math.fround(values[i]!+added);
}
/** Pawn_RecordsTracker.Increment. */
export const incrementRecord652=(world:World,actor:{id:number}|undefined,def:RecordDef652):void=>addToRecord652(world,actor,def,1);

const human=(key:string|undefined):{id:number}|undefined=>key?.startsWith('pawn:')?{id:Number(key.slice(5))}:undefined;
const KILLS={human:'KillsHumanlikes',animal:'KillsAnimals',mechanoid:'KillsMechanoids'} as const;
const DOWNS={human:'PawnsDownedHumanlikes',animal:'PawnsDownedAnimals',mechanoid:'PawnsDownedMechanoids'} as const;
export type VictimKind652=keyof typeof KILLS;
/** RecordsUtility.Notify_PawnKilled and Notify_PawnDowned, for a blow whose
 * instigator (`pawn:<id>`) is a person. */
export function noteKill652(world:World,victim:VictimKind652,instigatorKey:string|undefined):void {
  const by=human(instigatorKey);if(!by)return;
  incrementRecord652(world,by,'Kills');incrementRecord652(world,by,KILLS[victim]);
}
export function noteDowned652(world:World,victim:VictimKind652,instigatorKey:string|undefined):void {
  const by=human(instigatorKey);if(!by)return;
  incrementRecord652(world,by,'PawnsDowned');incrementRecord652(world,by,DOWNS[victim]);
}
/** Pawn.PostApplyDamage (DamageTaken) and Thing.TakeDamage (DamageDealt):
 * the injuries really made, in Core hit points. `victim` only for a person. */
export function noteDamage652(world:World,victim:{id:number}|undefined,hitPoints:number,instigatorKey?:string):void {
  if(!(hitPoints>0))return;
  addToRecord652(world,victim,'DamageTaken',hitPoints);
  addToRecord652(world,human(instigatorKey),'DamageDealt',hitPoints);
}
/** Core body part group FullHead (the neck is not in it). */
const FULL_HEAD:ReadonlySet<string>=new Set(['head','skull','brain','left-eye','right-eye','left-ear','right-ear','nose','jaw','tongue']);
/** One anatomical impact: its layers, and Core's headshot for a projectile
 * that wounds a part of the head. */
export function noteImpact652(world:World,layers:readonly {part:string;severity:number}[],instigatorKey:string|undefined,projectile=false,victim?:{id:number}):void {
  let severity=0,head=false;
  for(const layer of layers){severity+=layer.severity;head||=FULL_HEAD.has(layer.part);}
  if(!(severity>0))return;
  noteDamage652(world,victim,severity/HP_UNIT,instigatorKey);
  if(victim&&'skills'in victim)woundedTale659(world,victim as import('./types.ts').Pawn,instigatorKey);
  if(projectile&&head)incrementRecord652(world,human(instigatorKey),'Headshots');
}
/** Bill_Medical.Notify_IterationCompleted: the surgeon and the patient,
 * whatever the result. */
export function noteOperation652(world:World,surgeon:{id:number},patient:{id:number}):void {
  incrementRecord652(world,surgeon,'OperationsPerformed');incrementRecord652(world,patient,'OperationsReceived');
}
/** RecordsUtility.Notify_BillDone, one unit of the product at a time: a meal,
 * else a thing with a quality, a weapon or a garment. */
export function noteProducts652(world:World,worker:{id:number},item:string,units:number,crafted:boolean):void {
  if(isMeal652(item))addToRecord652(world,worker,'MealsCooked',units);
  else if(crafted)addToRecord652(world,worker,'ThingsCrafted',units);
}
/** The end of a designated work (engine.completeJob). Harvests and mining
 * count at their own producer; roofs, smoothing and removals of floors have no
 * record in Core. */
export function noteCompletedJob652(world:World,worker:{id:number},kind:JobKind):void {
  if(kind==='deconstruct')incrementRecord652(world,worker,'ThingsDeconstructed');
  else if(kind==='sow')incrementRecord652(world,worker,'PlantsSown');
  else if(!NOT_BUILT.has(kind))incrementRecord652(world,worker,'ThingsConstructed');
}
const NOT_BUILT:ReadonlySet<JobKind>=new Set<JobKind>(['chop','harvest','cut','mine','remove-bridge','remove-floor','build-roof','remove-roof','smooth-floor','smooth-wall','install','uninstall','flick','repair','fix-breakdown','extract-tree','replant-tree']);
