import {animalTitle,itemTitle,traitLabel} from '../lore/lore-text';
import {ANIMAL_SPECIES} from '../sim/animal-species';
import {ITEM_DEFINITIONS,type ItemId} from '../sim/items';
import {SCENARIO_CONDITION_LABELS_655,SCENARIO_HEDIFFS_655,SCENARIO_INCIDENT_FACTS_655,SCENARIO_NEED_LABELS_655,SCENARIO_QUEST_LABELS_655,SCENARIO_STAT_LABELS_655} from '../sim/scenario-catalog-655';
import {SCENARIO_PART_FACTS_655,type Scenario655,type ScenarioContext655,type ScenarioPart655,type ScenarioPartDef655} from '../sim/scenario-model-655';
import type {ResearchProject} from '../sim/research';
import type {StructureKind} from '../sim/types';
import {toolDefinitions} from '../ui3d/native-catalog';
import {researchProjects} from './research-projects';

/** Schema 655: names of the parts and Scenario.GetFullInformationText (what
 * ScenarioUI shows), in Elsewhere's words. Text only: nothing here decides. */
const upper=(text:string)=>text.charAt(0).toLocaleUpperCase('fr')+text.slice(1);
export const scenarioItemLabel655=(item:ItemId|'ship-chunk'):string=>item==='ship-chunk'?'Débris de vaisseau':upper(itemTitle(item,ITEM_DEFINITIONS[item].label));
export const scenarioAnimalLabel655=(kind:string|null):string=>kind===null?'Animal de compagnie au hasard':upper(animalTitle(kind,ANIMAL_SPECIES[kind as keyof typeof ANIMAL_SPECIES]?.label??kind));
const buildings=new Map<string,string>(toolDefinitions.map(tool=>[tool.id,tool.title])),projects=new Map<string,string>(researchProjects.map(node=>[node.id,node.title]));
export const scenarioBuildingLabel655=(kind:StructureKind):string=>buildings.get(kind)??kind;
export const scenarioResearchLabel655=(project:ResearchProject):string=>projects.get(project)??project;
export const SCENARIO_CONTEXT_LABELS_655:Readonly<Record<ScenarioContext655,string>>={All:'Tout le monde',PlayerStarter:'Les colons du départ',NonPlayer:'Les autres personnes'};
export const SCENARIO_FACTION_LABELS_655={PlayerColony:'Nouveaux arrivants',PlayerTribe:'Nouvelle tribu'} as const;
/** ScenPartDef.label. */
export const SCENARIO_PART_LABELS_655:Readonly<Record<ScenarioPartDef655,string>>={
 ConfigPage_ConfigureStartingPawns:'Personnes au départ',PlayerPawnsArriveMethod:'Mode d’arrivée',GameStartDialog:'Texte de début',PawnFilter_Age:'Âge des colons',OnPawnDeathExplode:'Explosion à la mort',
 ForcedTrait:'Trait imposé',ForcedHediff:'État de santé imposé',Naked:'Sans vêtements',SetNeedLevel:'Niveau d’un besoin',StartingResearch:'Recherche connue',StartingAnimal:'Animal de départ',
 GameCondition_Planetkiller:'Tueur de planète',PermanentGameCondition:'Condition permanente',NoPossessions:'Sans possessions',Rule_DisallowDesignator_ZoneAdd_Growing:'Interdire les cultures',
 Rule_DisallowDesignator_Mine:'Interdire le minage',Rule_DisallowDesignator_Hunt:'Interdire la chasse',Rule_DisallowDesignator_Tame:'Interdire l’apprivoisement',StatFactor:'Multiplicateur de statistique',
 CreateIncident:'Créer un incident',DisableIncident:'Supprimer un incident',CreateQuest:'Créer une quête',DisableQuest:'Supprimer une quête',Rule_DisallowBuilding:'Interdire un bâtiment',
 StartingThing_Defined:'Objets de départ',ScatterThingsNearPlayerStart:'Objets semés près du départ',ScatterThingsAnywhere:'Objets semés sur la carte',
};
const percent=(value:number)=>`${Math.round(value*100)} %`;
const days=(value:number)=>`${value.toLocaleString('fr-FR',{maximumFractionDigits:1})} jour${value>=2?'s':''}`;
/** Groups of ScenSummaryList: one heading, one line per part. */
const LISTS:Partial<Record<ScenarioPartDef655,readonly [tag:string,intro:string]>>={
 StartingThing_Defined:['start','Vous commencez avec'],StartingAnimal:['start','Vous commencez avec'],ScatterThingsNearPlayerStart:['near','Éparpillés près du point d’arrivée'],ScatterThingsAnywhere:['map','Éparpillés sur la carte'],
 PermanentGameCondition:['condition','Conditions permanentes'],CreateIncident:['create','Incidents créés'],DisableIncident:['disable','Incidents supprimés'],Rule_DisallowBuilding:['building','Bâtiments interdits'],
 CreateQuest:['create-quest','Quêtes créées'],DisableQuest:['disable-quest','Quêtes supprimées'],
};
function entry(part:ScenarioPart655):string {
 switch(part.def){
  case 'StartingThing_Defined':case 'ScatterThingsNearPlayerStart':case 'ScatterThingsAnywhere':return `${scenarioItemLabel655(part.item)} × ${part.count}`;
  case 'StartingAnimal':return `${scenarioAnimalLabel655(part.kind)} × ${part.count}`;
  case 'PermanentGameCondition':{const [label,description]=SCENARIO_CONDITION_LABELS_655[part.condition];return `${upper(label)} : ${description}`;}
  case 'CreateIncident':case 'DisableIncident':return SCENARIO_INCIDENT_FACTS_655[part.incident].label;
  case 'CreateQuest':case 'DisableQuest':return SCENARIO_QUEST_LABELS_655[part.quest];
  case 'Rule_DisallowBuilding':return scenarioBuildingLabel655(part.building);
  default:return '';
 }
}
/** ScenPart.Summary of a part that has a sentence of its own. */
function sentence(part:ScenarioPart655):string|undefined {
 const who=(p:{context:ScenarioContext655;chance:number})=>`${SCENARIO_CONTEXT_LABELS_655[p.context]} : ${percent(p.chance)} de chances`;
 switch(part.def){
  case 'ConfigPage_ConfigureStartingPawns':return part.count===1?'Vous commencez avec une seule personne.':`Vous commencez avec ${part.count} personnes.`;
  case 'PlayerPawnsArriveMethod':return part.method==='DropPods'?'Vous arrivez dans des capsules de survie.':undefined;
  case 'PawnFilter_Age':return part.min<=15?`Les colons ont ${part.max} ans au plus.`:part.max>=120?`Les colons ont au moins ${part.min} ans.`:`Les colons ont entre ${part.min} et ${part.max} ans.`;
  case 'OnPawnDeathExplode':return `Toute créature explose en mourant (${part.damage==='Bomb'?'bombe':'flammes'}, rayon ${part.radius.toLocaleString('fr-FR',{maximumFractionDigits:1})}).`;
  case 'ForcedTrait':return `${who(part)} d’avoir le trait « ${traitLabel(part.trait)} ».`;
  case 'ForcedHediff':return `${who(part)} de commencer avec : ${SCENARIO_HEDIFFS_655[part.hediff].label}.`;
  case 'SetNeedLevel':return `${who(part)} de commencer avec le besoin « ${SCENARIO_NEED_LABELS_655[part.need]} » entre ${percent(part.min)} et ${percent(part.max)}.`;
  case 'Naked':return `${who(part)} d’arriver sans vêtements.`;
  case 'StartingResearch':return `Recherche déjà connue : ${scenarioResearchLabel655(part.project)}.`;
  case 'GameCondition_Planetkiller':return `Un tueur de planète frappera ce monde dans ${days(part.days)}.`;
  case 'NoPossessions':return 'Les colons arrivent sans possessions personnelles.';
  case 'Rule_DisallowDesignator_ZoneAdd_Growing':return 'Les zones de culture sont interdites.';
  case 'Rule_DisallowDesignator_Mine':return 'Le minage est interdit.';
  case 'Rule_DisallowDesignator_Hunt':return 'La chasse est interdite.';
  case 'Rule_DisallowDesignator_Tame':return 'L’apprivoisement est interdit.';
  case 'StatFactor':return `${upper(SCENARIO_STAT_LABELS_655[part.stat])} : multipliée par ${part.factor.toLocaleString('fr-FR',{maximumFractionDigits:2})}.`;
  default:return undefined;
 }
}
/** Scenario.GetFullInformationText without the title: description, then the
 * parts from the most to the least important, equal ones by definition name. */
export function scenarioInformation655(scenario:Readonly<Scenario655>):{description:string;lines:readonly {heading?:string;text:string}[]} {
 const lines:{heading?:string;text:string}[]=[],done=new Set<string>();
 lines.push({text:`Faction : ${SCENARIO_FACTION_LABELS_655[scenario.faction].toLocaleLowerCase('fr')}.`});
 const ordered=[...scenario.parts].sort((a,b)=>SCENARIO_PART_FACTS_655[b.def].priority-SCENARIO_PART_FACTS_655[a.def].priority||(a.def<b.def?-1:a.def>b.def?1:0));
 for(const part of ordered){
  const list=LISTS[part.def];
  if(!list){const text=sentence(part);if(text)lines.push({text});continue;}
  if(done.has(list[0]))continue;done.add(list[0]);
  lines.push({heading:list[1],text:ordered.filter(other=>LISTS[other.def]?.[0]===list[0]).map(entry).join('\n')});
 }
 return {description:scenario.description,lines};
}
/** Scenario.GetSummary: the author's, or the first words of the parts. */
export const scenarioSummary655=(scenario:Readonly<Scenario655>):string=>{
 if(scenario.summary)return scenario.summary;
 const people=scenario.parts.find(p=>p.def==='ConfigPage_ConfigureStartingPawns');
 return people&&people.def==='ConfigPage_ConfigureStartingPawns'?people.count===1?'1 personne':`${people.count} personnes`:'';
};
