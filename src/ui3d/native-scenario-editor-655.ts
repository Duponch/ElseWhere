import {CLASSIC_SCENARIOS_655} from '../sim/scenario-classics-655';
import {SCENARIO_BUILDINGS_655,SCENARIO_CONDITIONS_655,SCENARIO_CONDITION_LABELS_655,SCENARIO_HEDIFFS_655,SCENARIO_INCIDENTS_655,SCENARIO_INCIDENT_FACTS_655,SCENARIO_NEEDS_655,SCENARIO_NEED_LABELS_655,
 SCENARIO_QUESTS_655,SCENARIO_QUEST_LABELS_655,SCENARIO_STATS_655,SCENARIO_STAT_LABELS_655,scenarioCatalog655,type ScenarioHediff655,type ScenarioNeed655} from '../sim/scenario-catalog-655';
import {SCENARIO_CHOICES_MAX_655,SCENARIO_COUNT_MAX_655,SCENARIO_PARTS_MAX_655,SCENARIO_PART_FACTS_655,SCENARIO_SINGLE_MAX_655,SCENARIO_TEXT_LIMITS_655,canMovePart655,isScenarioModifier655,sameScenario655,scenarioIssue655,validScenario655,validScenarioPart655,
 type Scenario655,type ScenarioContext655,type ScenarioPart655,type ScenarioPartDef655} from '../sim/scenario-model-655';
import {addableParts655,offeredResearch655,randomPart655,randomScenario655,validAges655} from '../sim/scenario-random-655';
import {startPlan655,type ClassicScenarioId655,type StartSelection655} from '../sim/scenario-start-655';
import {TRAITS} from '../sim/traits';
import {VerseRand} from '../sim/verse-rand';
import {traitLabel} from '../lore/lore-text';
import {ITEM_DEFINITIONS,type ItemId} from '../sim/items';
import {STORAGE_FILTER_TREE,storageNodeLeaves} from '../ui/storage-filter-tree';
import {copyScenario655,decodeScenarioFile655,deleteScenario655,encodeScenarioFile655,readScenarioLibrary655,saveScenario655,scenarioFileName655,type ScenarioStorage655} from '../ui/scenario-library-655';
import {SCENARIO_CONTEXT_LABELS_655,SCENARIO_FACTION_LABELS_655,SCENARIO_PART_LABELS_655,scenarioAnimalLabel655,scenarioBuildingLabel655,scenarioInformation655,scenarioItemLabel655,scenarioResearchLabel655,scenarioSummary655} from '../ui/scenario-text-655';
import type {NativeControl,NativePage,NativeRow} from './native-contract';

/** Schema 655: Page_SelectScenario and Page_ScenarioEditor. The front menu
 * lends its guarded controls and keeps the chosen scenario; this module holds
 * the draft of the editor and the library of the player's own scenarios. */
export interface ScenarioPagesHost655 {
 control:(id:string,label:string,action:()=>unknown,disabled?:boolean,active?:boolean)=>NativeControl;
 input:(id:string,label:string,value:string,commit:(value:string)=>unknown,kind?:'text'|'number',maxLength?:number)=>NativeRow;
 storage:()=>ScenarioStorage655|undefined;
 /** A word seed (GenText.RandomSeedString). */
 seed:()=>string;
 selected:()=>StartSelection655;
 choose:(selection:StartSelection655)=>void;
 open:(page:'scenario'|'scenario-editor'|'story')=>void;
 back:()=>NativeControl;
 ask:(question:{title:string;message:string;acceptLabel:string;accept:()=>unknown;other?:{label:string;run:()=>unknown}})=>void;
 download:(name:string,text:string)=>void;
 pickFile:(use:(text:string)=>void)=>void;
}
export interface ScenarioPages655 {renderSelect():NativePage;renderEditor():NativePage;/** Back to the list, after a question when the draft changed. */close():void;reset():void}

const CLASSIC_IDS=Object.keys(CLASSIC_SCENARIOS_655) as ClassicScenarioId655[];
const recordOf=(selection:StartSelection655):Readonly<Scenario655>=>typeof selection==='string'?CLASSIC_SCENARIOS_655[selection]:selection;
const PARAGRAPH=' ¶ ';
const shown=(text:string)=>text.replace(/\n\n?/g,PARAGRAPH),stored=(text:string)=>text.replace(/\r\n?/g,'\n').replace(/\t/g,' ').replace(/ *¶ */g,'\n\n');
const roomy=(value:number,digits=2)=>String(Math.round(value*10**digits)/10**digits);
const collator=new Intl.Collator('fr');
/** What a chosen item belongs to, as the storage lists name it. */
let itemGroups:readonly {id:string;label:string;items:readonly ItemId[]}[]|undefined;
function groups():readonly {id:string;label:string;items:readonly ItemId[]}[] {
 if(itemGroups)return itemGroups;
 const offered=new Set<string>(scenarioCatalog655().items),placed=new Set<string>(),out:{id:string;label:string;items:ItemId[]}[]=[];
 const add=(id:string,label:string,list:readonly string[])=>{const items=list.filter(item=>offered.has(item)&&!placed.has(item)) as ItemId[];for(const item of items)placed.add(item);if(items.length)out.push({id,label,items:items.sort((a,b)=>collator.compare(scenarioItemLabel655(a),scenarioItemLabel655(b)))});};
 for(const node of STORAGE_FILTER_TREE){
  if(node.children&&node.children.some(child=>child.children))for(const child of node.children)add(child.children?child.id:node.id+'-other',child.children?child.label:node.label,storageNodeLeaves(child));
  else add(node.id,node.label,storageNodeLeaves(node));
 }
 const merged=new Map<string,{id:string;label:string;items:ItemId[]}>();
 for(const group of out){const old=merged.get(group.id);if(old)old.items.push(...group.items);else merged.set(group.id,group);}
 const rest=[...offered].filter(item=>!placed.has(item)) as ItemId[];
 if(rest.length)merged.set('other',{id:'other',label:'Divers',items:rest.sort((a,b)=>collator.compare(scenarioItemLabel655(a),scenarioItemLabel655(b)))});
 return itemGroups=[...merged.values()];
}

export function createScenarioPages655(host:ScenarioPagesHost655):ScenarioPages655 {
 const {control,input}=host;
 let draft:Scenario655|undefined,initial:Scenario655|undefined,seed:string|undefined,editing=false,savedName:string|undefined;
 const edited=()=>!!draft&&!sameScenario655(draft,initial);
 const library=()=>readScenarioLibrary655(host.storage());

 function select(id:string,current:string,options:readonly {value:string;label:string;hint?:string}[],change:(value:string)=>unknown,label?:string):NativeControl {
  const entry=control(id,label??options.find(option=>option.value===current)?.label??current,()=>undefined);
  const run=(value:string)=>control(id+'-pick','',()=>change(value)).onActivate();
  return {...entry,maxWidth:360,select:{value:current,options,onChange:value=>{if(value!==current||label!==undefined)return run(value);}}};
 }
 const field=(id:string,label:string,controls:NativeControl[]):NativeRow=>({id,label,compact:true,controls});
 function information(scenario:Readonly<Scenario655>):NativeRow[] {
  const {description,lines}=scenarioInformation655(scenario);
  return [{id:'scenario-description',label:scenario.name,detail:description||scenarioSummary655(scenario)},
   ...lines.map((line,index):NativeRow=>line.heading?{id:`scenario-line-${index}`,label:`${line.heading} :`,detail:line.text}:{id:`scenario-line-${index}`,label:line.text})];
 }
 function transfer(prefix:string,scenario:()=>Scenario655|undefined,received:(scenario:Scenario655)=>void):NativeControl[] {
  return [
   {...control(`${prefix}-import`,'Importer un fichier',()=>host.pickFile(text=>received(decodeScenarioFile655(text)))),hint:'Ajoute un scénario enregistré par Elsewhere. Le fichier est vérifié : un élément inconnu le fait refuser.'},
   {...control(`${prefix}-export`,'Exporter',()=>{const value=scenario();if(!value||!validScenario655(value))throw Error(problem(value)??'Ce scénario est incomplet.');host.download(scenarioFileName655(value),encodeScenarioFile655(value));}),hint:'Enregistre ce scénario dans un fichier à partager.'},
  ];
 }
 function problem(scenario:Scenario655|undefined):string|undefined {
  if(!scenario)return 'Aucun scénario.';
  if(!scenario.name.trim())return 'Donnez un nom au scénario.';
  const issue=scenarioIssue655(scenario.parts);if(!issue)return validScenario655(scenario)?undefined:'Un élément du scénario a une valeur impossible.';
  const part=scenario.parts[issue.part],label=part?SCENARIO_PART_LABELS_655[part.def]:'';
  if(issue.reason==='uses')return `Trop d’éléments « ${label} » : ${SCENARIO_PART_FACTS_655[part!.def].maxUses} au plus.`;
  if(issue.reason==='coexist')return `« ${label} » est incompatible avec un autre élément du scénario.`;
  if(issue.reason==='space')return `« ${label} » : il y a trop d’objets ou d’animaux pour une seule arrivée.`;
  return 'Le scénario doit fixer le nombre de personnes et leur mode d’arrivée.';
 }

 /* ------------------------------------------------ Page_SelectScenario */
 function renderSelect():NativePage {
  const chosen=host.selected(),own=library(),current=recordOf(chosen);
  const entry=(id:string,scenario:Readonly<Scenario655>,selection:StartSelection655,active:boolean):NativeRow=>({id:`scenario-${id}`,label:'',region:'catalogue',controlStyle:'button',
   controls:[{...control(id,scenario.name,()=>{if(!active)host.choose(selection);},false,active),caption:scenarioSummary655(scenario)||undefined}]});
  const catalogue:NativeRow[]=CLASSIC_IDS.map(id=>entry(id,CLASSIC_SCENARIOS_655[id],id,chosen===id));
  catalogue.push({id:'scenario-custom-heading',label:'Vos scénarios',region:'catalogue',emphasis:'heading'});
  for(const [index,scenario] of own.entries())catalogue.push(entry(`custom-${index}`,scenario,scenario,typeof chosen!=='string'&&chosen.name===scenario.name));
  // A scenario played once from the editor without being saved stays listed.
  if(typeof chosen!=='string'&&!own.some(scenario=>scenario.name===chosen.name))catalogue.push(entry('custom-current',chosen,chosen,true));
  else if(!own.length)catalogue.push({id:'scenario-custom-none',label:'(aucun)',region:'catalogue',emphasis:'muted'});
  const stored=typeof chosen!=='string'&&own.some(scenario=>scenario.name===chosen.name);
  catalogue.push({id:'scenario-files',label:'Fichiers',region:'catalogue',controls:[...transfer('scenario',()=>structuredClone(current) as Scenario655,scenario=>{
   const keep=()=>{if(!saveScenario655(host.storage(),scenario))throw Error('Ce navigateur ne peut pas conserver ce scénario.');host.choose(scenario);};
   if(library().some(other=>other.name===scenario.name&&!sameScenario655(other,scenario)))host.ask({title:'Remplacer le scénario',message:`Un scénario « ${scenario.name} » existe déjà. Le remplacer ?`,acceptLabel:'Remplacer',accept:keep});else keep();
  }),...(stored?[{...control('scenario-delete','Supprimer',()=>host.ask({title:'Supprimer le scénario',message:`Supprimer définitivement « ${current.name} » ?`,acceptLabel:'Supprimer',accept:()=>{
   if(!deleteScenario655(host.storage(),current.name))throw Error('Ce navigateur refuse de modifier la liste des scénarios.');host.choose('crashlanded');
  }})),color:'#8f3f35'}]:[])]});
  const start=startPlan655(chosen);
  return {id:'',title:'Choisir un scénario',contentKey:'front-scenario',detailsKey:current.name,rows:[...catalogue,...information(current),
    {id:'knowledge',label:start.count===1?`Une personne parmi ${start.choices} candidats`:`${start.count} personnes parmi ${start.choices} candidats`}],
   actions:[host.back(),{...control('scenario-editor','Éditeur de scénario',()=>openEditor(chosen)),maxWidth:300},control('scenario-next','Suivant',()=>host.open('story'))]};
 }
 function openEditor(selection:StartSelection655):void {
  // A built-in scenario is copied (Scenario.CopyForEditing), an own one is edited itself.
  draft=typeof selection==='string'?copyScenario655(CLASSIC_SCENARIOS_655[selection],library().map(entry=>entry.name)):structuredClone(selection);
  initial=structuredClone(draft);savedName=typeof selection==='string'?undefined:selection.name;seed=undefined;editing=typeof selection!=='string';host.open('scenario-editor');
 }

 /* ------------------------------------------------ Page_ScenarioEditor */
 const change=(next:Partial<Scenario655>)=>{draft={...draft!,...next};};
 function save(then?:()=>void):void {
  const value=draft!,refused=problem(value);if(refused)throw Error(refused);
  const keep=()=>{if(!saveScenario655(host.storage(),value))throw Error('Ce navigateur ne peut pas conserver ce scénario. Exportez-le dans un fichier.');initial=structuredClone(value);savedName=value.name;then?.();};
  if(value.name!==savedName&&library().some(entry=>entry.name===value.name))host.ask({title:'Remplacer le scénario',message:`Un scénario « ${value.name} » existe déjà. Le remplacer ?`,acceptLabel:'Remplacer',accept:keep});else keep();
 }
 function draw(next:string):void {seed=next;draft=randomScenario655(next);}
 function setPart(index:number,next:ScenarioPart655):void {
  if(!validScenarioPart655(next))throw Error('Cette valeur n’est pas possible pour cet élément.');
  change({parts:draft!.parts.map((part,at)=>at===index?next:part)});
 }
 function number(id:string,label:string,value:number,min:number,max:number,apply:(value:number)=>unknown,whole=true):NativeRow {
  return {...input(id,label,roomy(value),text=>{
   const next=Number(text.trim().replace(',','.'));if(!text.trim()||!Number.isFinite(next))throw Error('Saisissez un nombre.');
   if(next<min||next>max)throw Error(`Saisissez un nombre entre ${roomy(min)} et ${roomy(max)}.`);
   return apply(whole?Math.round(next):next);
  },'number',12),compact:true};
 }
 function slider(id:string,label:string,value:number,min:number,max:number,step:number,format:(value:number)=>string,apply:(value:number)=>unknown):NativeRow {
  const base=control(id,label,()=>undefined);
  return field(id,label,[{...base,kind:'slider',slider:{min,max,step,value,format,update:next=>control(id+'-set','',()=>apply(Math.max(min,Math.min(max,Math.round(next/step)*step)))).onActivate()}}]);
 }
 function span(id:string,label:string,low:number,high:number,min:number,max:number,step:number,format:(value:number)=>string,apply:(low:number,high:number)=>unknown):NativeRow {
  const base=control(id,label,()=>undefined),snap=(value:number)=>Math.max(min,Math.min(max,Math.round(Math.round(value/step)*step*1e6)/1e6));
  return field(id,label,[{...base,kind:'range',slider:{min,max,step,value:[low,high],format,update:(next,upper)=>control(id+'-set','',()=>{const a=snap(next),b=snap(upper??high);return apply(Math.min(a,b),Math.max(a,b));}).onActivate()}}]);
 }
 const percent=(value:number)=>`${Math.round(value*100)} %`;
 /** ScenPart.DoEditInterface of each class. */
 function partFields(part:ScenarioPart655,index:number):NativeRow[] {
  const id=(name:string)=>`part-${index}-${name}`,set=(next:Partial<ScenarioPart655>)=>setPart(index,{...part,...next} as ScenarioPart655);
  const pick=<T extends string>(name:string,label:string,current:T,values:readonly T[],labelOf:(value:T)=>string,apply:(value:T)=>unknown,sorted=true)=>{
   const options=values.map(value=>({value,label:labelOf(value)}));if(sorted)options.sort((a,b)=>collator.compare(a.label,b.label));
   return field(id(name),label,[select(id(name),current,options,value=>apply(value as T))]);
  };
  const modifier=():NativeRow[]=>{
   if(!isScenarioModifier655(part))return [];
   const rows=[pick('context','Qui',part.context,['All','PlayerStarter','NonPlayer'] as const,(value:ScenarioContext655)=>SCENARIO_CONTEXT_LABELS_655[value],context=>{const next={...part,context};if(context==='NonPlayer')delete next.hideOffMap;setPart(index,next);},false),
    slider(id('chance'),'Probabilité',part.chance,0,1,.01,percent,chance=>set({chance:Math.round(chance*100)/100} as Partial<ScenarioPart655>))];
   if(part.def==='ForcedHediff'&&part.context!=='NonPlayer')rows.push({...field(id('hide'),'Cacher avant l’arrivée',[control(id('hide'),part.hideOffMap?'Oui':'Non',()=>{const next={...part};if(part.hideOffMap)delete next.hideOffMap;else next.hideOffMap=true;setPart(index,next);},false,!!part.hideOffMap)]),hint:'L’état n’apparaît pas au choix des colons : il est tiré quand ils se posent.'});
   return rows;
  };
  const thing=(item:ItemId|'ship-chunk',count:number,chunk=false):NativeRow[]=>{
   const catalog=scenarioCatalog655(),list=groups(),own=item==='ship-chunk'?'ship-chunk':list.find(group=>group.items.includes(item))!.id;
   const change=(next:ItemId|'ship-chunk')=>set({item:next,count:Math.min(count,next==='ship-chunk'||catalog.single.has(next)?SCENARIO_SINGLE_MAX_655:SCENARIO_COUNT_MAX_655)} as Partial<ScenarioPart655>);
   const kinds=[...list.map(group=>({value:group.id,label:group.label})),...chunk?[{value:'ship-chunk',label:'Débris de vaisseau'}]:[]].sort((a,b)=>collator.compare(a.label,b.label));
   const controls=[select(id('group'),own,kinds,value=>change(value==='ship-chunk'?'ship-chunk':list.find(group=>group.id===value)!.items[0]!))];
   if(item!=='ship-chunk')controls.push(select(id('item'),item,list.find(group=>group.id===own)!.items.map(value=>({value,label:scenarioItemLabel655(value)})),value=>change(value as ItemId)));
   const max=item==='ship-chunk'||ITEM_DEFINITIONS[item].stackLimit===1?SCENARIO_SINGLE_MAX_655:SCENARIO_COUNT_MAX_655;
   return [field(id('item-row'),'Objet',controls),number(id('count'),'Quantité',count,1,max,next=>set({count:next} as Partial<ScenarioPart655>))];
  };
  const roof=(value:boolean)=>field(id('roof'),'Sous un toit aussi',[control(id('roof'),value?'Oui':'Non',()=>set({roof:!value} as Partial<ScenarioPart655>),false,value)]);
  switch(part.def){
   case 'ConfigPage_ConfigureStartingPawns':return [number(id('count'),'Personnes au départ',part.count,1,SCENARIO_CHOICES_MAX_655,count=>set({count,choices:Math.max(count,part.choices)} as Partial<ScenarioPart655>)),
    number(id('choices'),'Candidats proposés',part.choices,part.count,SCENARIO_CHOICES_MAX_655,choices=>set({choices} as Partial<ScenarioPart655>))];
   case 'PlayerPawnsArriveMethod':return [pick('method','Arrivée',part.method,['DropPods','Standing'] as const,value=>value==='DropPods'?'En capsules de survie':'À pied',method=>set({method} as Partial<ScenarioPart655>),false)];
   case 'StartingThing_Defined':return thing(part.item,part.count);
   case 'ScatterThingsNearPlayerStart':return [...thing(part.item,part.count),roof(part.roof)];
   case 'ScatterThingsAnywhere':return [...thing(part.item,part.count,true),roof(part.roof)];
   case 'StartingAnimal':return [field(id('kind'),'Animal',[select(id('kind'),part.kind??'',[{value:'',label:scenarioAnimalLabel655(null)},...scenarioCatalog655().animalList.map(value=>({value:value as string,label:scenarioAnimalLabel655(value)})).sort((a,b)=>collator.compare(a.label,b.label))],value=>set({kind:value||null} as Partial<ScenarioPart655>))]),
    number(id('count'),'Nombre',part.count,1,SCENARIO_SINGLE_MAX_655,count=>set({count} as Partial<ScenarioPart655>)),slider(id('bond'),'Chance d’être lié à un colon',part.bond,0,1,.01,percent,bond=>set({bond:Math.round(bond*100)/100} as Partial<ScenarioPart655>))];
   case 'StartingResearch':{const offered=offeredResearch655(draft!.faction);return [pick('project','Recherche',part.project,offered.includes(part.project)?offered:[part.project,...offered],scenarioResearchLabel655,project=>set({project} as Partial<ScenarioPart655>))];}
   case 'GameStartDialog':return [{...input(id('text'),'Texte',shown(part.text),value=>set({text:stored(value).trim()} as Partial<ScenarioPart655>),'text',SCENARIO_TEXT_LIMITS_655.dialog),hint:'Le signe ¶ sépare deux paragraphes.'}];
   case 'PawnFilter_Age':return [span(id('ages'),'Âge',part.min,part.max,15,120,1,String,(low,high)=>set(validAges655(low,high) as Partial<ScenarioPart655>))];
   case 'ForcedTrait':return [...modifier(),pick('trait','Trait',part.trait,scenarioCatalog655().traitList,value=>`${traitLabel(value)}`,trait=>set({trait} as Partial<ScenarioPart655>))];
   case 'ForcedHediff':{
    const top=SCENARIO_HEDIFFS_655[part.hediff].max;
    return [...modifier(),pick('hediff','État',part.hediff,Object.keys(SCENARIO_HEDIFFS_655) as ScenarioHediff655[],value=>SCENARIO_HEDIFFS_655[value].label,hediff=>{const max=SCENARIO_HEDIFFS_655[hediff].max;set({hediff,max:Math.min(part.max,max),min:Math.min(part.min,max)} as Partial<ScenarioPart655>);}),
     span(id('severity'),'Gravité',part.min,part.max,0,top,.01,percent,(min,max)=>set({min,max} as Partial<ScenarioPart655>))];
   }
   case 'SetNeedLevel':return [...modifier(),pick('need','Besoin',part.need,SCENARIO_NEEDS_655,(value:ScenarioNeed655)=>SCENARIO_NEED_LABELS_655[value],need=>set({need} as Partial<ScenarioPart655>)),span(id('level'),'Niveau',part.min,part.max,0,1,.01,percent,(min,max)=>set({min,max} as Partial<ScenarioPart655>))];
   case 'Naked':return modifier();
   case 'OnPawnDeathExplode':return [pick('damage','Explosion',part.damage,['Bomb','Flame'] as const,value=>value==='Bomb'?'Bombe':'Flammes',damage=>set({damage} as Partial<ScenarioPart655>),false),number(id('radius'),'Rayon (cases)',part.radius,.1,50,radius=>set({radius} as Partial<ScenarioPart655>),false)];
   case 'StatFactor':return [pick('stat','Statistique',part.stat,SCENARIO_STATS_655,value=>SCENARIO_STAT_LABELS_655[value],stat=>set({stat} as Partial<ScenarioPart655>)),number(id('factor'),'Multiplicateur (%)',part.factor*100,0,10_000,factor=>set({factor:factor/100} as Partial<ScenarioPart655>),false)];
   case 'PermanentGameCondition':return [{...pick('condition','Condition',part.condition,SCENARIO_CONDITIONS_655,value=>SCENARIO_CONDITION_LABELS_655[value][0],condition=>set({condition} as Partial<ScenarioPart655>)),hint:SCENARIO_CONDITION_LABELS_655[part.condition][1]}];
   case 'GameCondition_Planetkiller':return [number(id('days'),'Jours avant l’impact',part.days,.1,100_000,days=>set({days} as Partial<ScenarioPart655>),false)];
   case 'CreateIncident':return [pick('incident','Incident',part.incident,SCENARIO_INCIDENTS_655,value=>SCENARIO_INCIDENT_FACTS_655[value].label,incident=>set({incident} as Partial<ScenarioPart655>)),
    number(id('min'),'Au plus tôt (jours)',part.minDays,0,100_000,minDays=>set({minDays} as Partial<ScenarioPart655>),false),{...number(id('max'),'Au plus tard (jours)',part.maxDays,0,100_000,maxDays=>set({maxDays} as Partial<ScenarioPart655>),false),hint:'0 : toujours à la date la plus proche.'},
    field(id('repeat'),'Se répète',[control(id('repeat'),part.repeat?'Oui':'Non',()=>set({repeat:!part.repeat} as Partial<ScenarioPart655>),false,part.repeat)])];
   case 'DisableIncident':return [pick('incident','Incident',part.incident,SCENARIO_INCIDENTS_655,value=>SCENARIO_INCIDENT_FACTS_655[value].label,incident=>set({incident} as Partial<ScenarioPart655>))];
   case 'CreateQuest':case 'DisableQuest':return [pick('quest','Quête',part.quest,SCENARIO_QUESTS_655,value=>SCENARIO_QUEST_LABELS_655[value],quest=>set({quest} as Partial<ScenarioPart655>))];
   case 'Rule_DisallowBuilding':return [pick('building','Bâtiment',part.building,SCENARIO_BUILDINGS_655,scenarioBuildingLabel655,building=>set({building} as Partial<ScenarioPart655>))];
   default:return [];
  }
 }
 function renderEditor():NativePage {
  if(!draft)openEditorDraft();
  const value=draft!,own=library();
  const tools:NativeRow[]=[
   {id:'editor-files',label:'Fichier',region:'catalogue',controls:[
    {...select('editor-load','',own.length?own.map(entry=>({value:entry.name,label:entry.name,hint:scenarioSummary655(entry)})):[{value:'',label:'Aucun scénario enregistré'}],name=>{const found=library().find(entry=>entry.name===name);if(!found)return;draft=structuredClone(found);initial=structuredClone(found);savedName=found.name;seed=undefined;},'Charger…'),disabled:!own.length},
    control('editor-save','Enregistrer',()=>save()),
   ]},
   {id:'editor-transfer',label:'Partage',region:'catalogue',controls:transfer('editor',()=>draft,scenario=>{draft=scenario;initial=undefined;savedName=undefined;seed=undefined;})},
   {id:'editor-random',label:'Hasard',region:'catalogue',controls:[control('editor-randomize','Scénario aléatoire',()=>draw(host.seed()))]},
   ...(seed!==undefined&&!editing?[{...input('editor-seed','Graine',seed,text=>{if(!text.trim())throw Error('Saisissez une graine.');draw(text);},'text',64),region:'catalogue' as const}]:[]),
   {id:'editor-mode',label:'Mode édition',region:'catalogue',controls:[control('editor-mode',editing?'Activé':'Désactivé',()=>{editing=!editing;if(editing)seed=undefined;},false,editing)]},
  ];
  let details:NativeRow[];
  if(!editing)details=information(value);
  else{
   const addable=addableParts655(value.parts).filter(def=>SCENARIO_PART_FACTS_655[def].removable).map(def=>({value:def as string,label:SCENARIO_PART_LABELS_655[def]})).sort((a,b)=>collator.compare(a.label,b.label));
   tools.push({id:'editor-add',label:'Éléments',region:'catalogue',controls:[select('editor-add','',addable,def=>{
    if(draft!.parts.length>=SCENARIO_PARTS_MAX_655)throw Error(`Un scénario contient ${SCENARIO_PARTS_MAX_655} éléments au plus.`);
    const random=new VerseRand((Math.random()*0x100000000)>>>0);change({parts:[...draft!.parts,randomPart655(def as ScenarioPartDef655,random,draft!.faction)]});
   },'Ajouter un élément…')]});
   details=[
    {...input('editor-name','Titre',value.name,text=>change({name:text.trim()}),'text',SCENARIO_TEXT_LIMITS_655.name),compact:true},
    {...input('editor-summary','Résumé',shown(value.summary),text=>change({summary:stored(text).trim()}),'text',SCENARIO_TEXT_LIMITS_655.summary),compact:true},
    {...input('editor-description','Description',shown(value.description),text=>change({description:stored(text).trim()}),'text',SCENARIO_TEXT_LIMITS_655.description),compact:true,hint:'Le signe ¶ sépare deux paragraphes.'},
    {id:'editor-faction-heading',label:'Faction du joueur',emphasis:'heading'},
    field('editor-faction','Faction',[select('editor-faction',value.faction,(['PlayerColony','PlayerTribe'] as const).map(id=>({value:id,label:SCENARIO_FACTION_LABELS_655[id]})),id=>change({faction:id as Scenario655['faction']}))]),
   ];
   for(const [index,part] of value.parts.entries()){
    const step=(by:-1|1)=>{const parts=[...value.parts],other=parts[index+by]!;parts[index+by]=parts[index]!;parts[index]=other;change({parts});};
    details.push({id:`part-${index}-heading`,label:SCENARIO_PART_LABELS_655[part.def],emphasis:'heading',controls:SCENARIO_PART_FACTS_655[part.def].removable?[
     {...control(`part-${index}-up`,'↑',()=>step(-1),!canMovePart655(value.parts,index,-1)),hint:'Monter cet élément.'},{...control(`part-${index}-down`,'↓',()=>step(1),!canMovePart655(value.parts,index,1)),hint:'Descendre cet élément.'},
     {...control(`part-${index}-remove`,'✕',()=>change({parts:value.parts.filter((_,at)=>at!==index)})),hint:'Retirer cet élément.'}]:undefined},...partFields(part,index));
   }
  }
  const refused=problem(value);
  return {id:'',title:`Éditeur de scénario${edited()?' *':''}`,contentKey:'front-scenario-editor',detailsKey:editing?'edit':`info:${value.name}`,
   rows:[...tools,...refused?[{id:'editor-problem',label:refused,region:'catalogue' as const,emphasis:'muted' as const}]:[],...details],
   actions:[control('front-back','Retour',close),control('editor-next','Suivant',next,!!refused)]};
 }
 function close():void {
  if(edited())host.ask({title:'Quitter l’éditeur',message:'Les changements de ce scénario ne sont pas enregistrés. Quitter quand même ?',acceptLabel:'Quitter',accept:()=>{leave();host.open('scenario');}});
  else{leave();host.open('scenario');}
 }
 function openEditorDraft():void {draft=copyScenario655(recordOf(host.selected()),library().map(entry=>entry.name));initial=structuredClone(draft);}
 function leave():void {draft=initial=undefined;seed=savedName=undefined;editing=false;}
 /** CanDoNext: a changed scenario offers to be saved first, then is played. */
 function next():void {
  const value=draft!,refused=problem(value);if(refused)throw Error(refused);
  const play=()=>{host.choose(structuredClone(value));leave();host.open('story');};
  if(!edited()&&(savedName!==undefined||seed===undefined)){play();return;}
  host.ask({title:'Enregistrer le scénario ?',message:'Ce scénario a changé. L’enregistrer avant de continuer ?',acceptLabel:'Enregistrer',accept:()=>save(play),other:{label:'Continuer sans',run:play}});
 }
 return {renderSelect,renderEditor,close,reset:leave};
}
