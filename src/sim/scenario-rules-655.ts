import type {ScenarioCondition655,ScenarioIncident655,ScenarioQuest655,ScenarioStat655} from './scenario-catalog-655.ts';
import type {Scenario655,ScenarioPart655,ScenarioPartOf655} from './scenario-model-655.ts';
import type {StructureKind,World} from './types.ts';

/** Schema 655: the rules a scenario keeps for the whole game (Core reads
 * Find.Scenario where the rule applies). Every reader asks this module; a
 * game without a scenario of its own costs one property read. */
export interface ScenarioRules655 {
 /** ScenPart_DisableIncident, read by IncidentWorker.CanFireNow. */
 readonly incidents:ReadonlySet<ScenarioIncident655>;
 /** ScenPart_DisableQuest, read by QuestScriptDef.CanRun. */
 readonly quests:ReadonlySet<ScenarioQuest655>;
 /** GameRules, filled by the ScenPart_Rule parts at PostGameStart. */
 readonly buildings:ReadonlySet<StructureKind>;
 readonly noGrowing:boolean;readonly noMining:boolean;readonly noHunting:boolean;readonly noTaming:boolean;
 /** Scenario.GetStatFactor: the product of the StatFactor parts. */
 readonly stats:ReadonlyMap<ScenarioStat655,number>;
 readonly explode?:ScenarioPartOf655<'OnPawnDeathExplode'>;
 readonly conditions:readonly ScenarioCondition655[];
 readonly creates:readonly ScenarioPartOf655<'CreateIncident'>[];
 readonly createQuests:readonly ScenarioQuest655[];
 /** Planetkiller: the Core tick at which the world ends. */
 readonly endCore?:number;
 /** Modifiers that reach people the player did not start with. */
 readonly others:readonly Extract<ScenarioPart655,{context:unknown}>[];
}
const known=new WeakMap<Scenario655,ScenarioRules655>();
function build(scenario:Scenario655):ScenarioRules655 {
 const parts=scenario.parts,has=(def:ScenarioPart655['def'])=>parts.some(p=>p.def===def);
 const of=<D extends ScenarioPart655['def']>(def:D)=>parts.filter((p):p is ScenarioPartOf655<D>=>p.def===def);
 const stats=new Map<ScenarioStat655,number>();
 for(const part of of('StatFactor'))stats.set(part.stat,(stats.get(part.stat)??1)*part.factor);
 const explode=of('OnPawnDeathExplode')[0],killer=of('GameCondition_Planetkiller')[0];
 return Object.freeze({
  incidents:new Set(of('DisableIncident').map(p=>p.incident)),quests:new Set(of('DisableQuest').map(p=>p.quest)),
  buildings:new Set(of('Rule_DisallowBuilding').map(p=>p.building)),
  noGrowing:has('Rule_DisallowDesignator_ZoneAdd_Growing'),noMining:has('Rule_DisallowDesignator_Mine'),noHunting:has('Rule_DisallowDesignator_Hunt'),noTaming:has('Rule_DisallowDesignator_Tame'),
  stats,conditions:of('PermanentGameCondition').map(p=>p.condition),creates:of('CreateIncident'),createQuests:of('CreateQuest').map(p=>p.quest),
  others:parts.filter((p):p is Extract<ScenarioPart655,{context:unknown}>=>Object.hasOwn(p,'context')&&(p as {context:string}).context!=='PlayerStarter'),
  ...explode?{explode}:{},...killer?{endCore:Math.round(killer.days*60000)}:{},
 });
}
type Profiled=Partial<Pick<World,'gameProfile'>>;
export function scenarioRules655(world:Profiled):ScenarioRules655|undefined {
 const scenario=world.gameProfile?.scenario655;if(!scenario)return undefined;
 let rules=known.get(scenario);if(!rules){rules=build(scenario);known.set(scenario,rules);}
 return rules;
}
export const buildingAllowed655=(world:Profiled,kind:string):boolean=>!world.gameProfile?.scenario655||!scenarioRules655(world)!.buildings.has(kind as StructureKind);
export const questDisabled655=(world:Profiled,quest:ScenarioQuest655):boolean=>!!world.gameProfile?.scenario655&&scenarioRules655(world)!.quests.has(quest);
/** GameRules.DesignatorAllowed for the four designators a scenario can take away. */
export function designatorRefusal655(world:Profiled,designator:'growing'|'mine'|'hunt'|'tame'):string|undefined {
 const rules=scenarioRules655(world);
 if(!rules||!{growing:rules.noGrowing,mine:rules.noMining,hunt:rules.noHunting,tame:rules.noTaming}[designator])return undefined;
 return {growing:'Le scénario de cette partie interdit les zones de culture.',mine:'Le scénario de cette partie interdit de miner.',
  hunt:'Le scénario de cette partie interdit la chasse.',tame:'Le scénario de cette partie interdit d’apprivoiser.'}[designator];
}

/** The refusal of a player command that a banned designator would have given:
 * hunting, taming, mining (Designator_MineVein descends from Designator_Mine)
 * and growing zones, new or extended. Cancelling stays possible. */
export function scenarioCommandRefusal655(world:Profiled,command:{type:string}):string|undefined {
 if(!world.gameProfile?.scenario655)return undefined;
 const c=command as {type:string;action?:unknown;kind?:unknown;enabled?:unknown};
 const act=c.type==='area'||c.type==='thing-area'?c.action:c.type==='designate'?c.kind:c.type==='tame-wild-human'?'tame':c.type==='hunt'||c.type==='tame'?c.type:undefined;
 if(c.enabled===false||act===undefined)return undefined;
 return act==='growing'?designatorRefusal655(world,'growing'):act==='mine'||act==='mine-vein'?designatorRefusal655(world,'mine'):act==='hunt'||act==='tame'?designatorRefusal655(world,act):undefined;
}

/** GameCondition_Planetkiller.End: the impact ends the game for good. */
export const planetDestroyed655=(world:Profiled&Pick<World,'tick'>):boolean=>{
 const end=world.gameProfile?.scenario655?scenarioRules655(world)!.endCore:undefined;return end!==undefined&&world.tick*10>=end;
};

/** The ids of Elsewhere's incident lotteries and their Core IncidentDef. */
export const INCIDENT_OF_ROW_655:Readonly<Record<string,ScenarioIncident655>>=Object.freeze({
 'heat-wave':'HeatWave','flashstorm':'Flashstorm','refugee-pod':'RefugeePodCrash','cold-snap':'ColdSnap','resource-pod':'ResourcePodCrash','psychic-soothe':'PsychicSoothe',
 'self-tame':'SelfTame','ambrosia-sprout':'AmbrosiaSprout','farm-animals':'FarmAnimalsWanderIn','wanderer-join':'WandererJoin','thrumbo-passes':'ThrumboPasses','ransom-demand':'RansomDemand',
 'meteorite':'MeteoriteImpact','herd-migration':'HerdMigration','wild-man':'WildManWandersIn','psychic-drone':'PsychicDrone','toxic-fallout':'ToxicFallout','volcanic-winter':'VolcanicWinter',
 'short-circuit':'ShortCircuit','crop-blight':'CropBlight','alphabeavers':'Alphabeavers',
 'raid':'RaidEnemy','infestation':'Infestation','manhunter-pack':'ManhunterPack','defoliator-ship-part':'DefoliatorShipPartCrash','psychic-ship-part':'PsychicEmanatorShipPartCrash','mass-animal-insanity':'AnimalInsanityMass',
 'animal-insanity-single':'AnimalInsanitySingle','visitor-group':'VisitorGroup','traveler-group':'TravelerGroup','trader-caravan':'TraderCaravanArrival','orbital-trader':'OrbitalTraderArrival','ship-chunk-drop':'ShipChunkDrop',
 'eclipse':'Eclipse','solar-flare':'SolarFlare','aurora':'Aurora','animal-flu':'Disease_AnimalFlu','animal-plague':'Disease_AnimalPlague',
});
export const incidentDisabled655=(world:Profiled,incident:ScenarioIncident655):boolean=>!!world.gameProfile?.scenario655&&scenarioRules655(world)!.incidents.has(incident);
/** The same question for a lottery row. */
export const rowDisabled655=(world:Profiled,row:string):boolean=>!!world.gameProfile?.scenario655&&!!INCIDENT_OF_ROW_655[row]&&scenarioRules655(world)!.incidents.has(INCIDENT_OF_ROW_655[row]!);

/** A CreateIncident part calls IncidentWorker.TryExecute itself: neither the
 * first day, nor the refire delay, nor the storyteller settings of
 * CanFireNow apply. The eligibility readers ask `scenarioFiring655` for them;
 * the scope is synchronous and closed by the caller. */
let firing=0;
export const scenarioFiring655=():boolean=>firing>0;
export function whileScenarioFires655<T>(run:()=>T):T {
 firing++;try{return run();}finally{firing--;}
}
/** What the validators of those calendars still ask of such a game: no refire
 * delay, and no budget of storyteller opportunities. */
export const refireFloor655=(world:Profiled,delay:number):number=>scenarioDates655(world)?0:delay;
export const opportunityLimit655=(world:Profiled,opportunities:number):number=>scenarioDates655(world)?Number.MAX_SAFE_INTEGER:opportunities;
/** A calendar of a game whose scenario creates incidents has starts that no
 * storyteller date explains: its validators keep the shapes, not the dates. */
export const scenarioDates655=(world:Profiled):boolean=>!!world.gameProfile?.scenario655&&scenarioRules655(world)!.creates.length>0;
