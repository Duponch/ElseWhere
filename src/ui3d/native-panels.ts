import {animalSterilizeChoice556} from '../sim/animal-sterilize-request-556';
import {activeSiteQuest637,allowsGoodwillRewards637,canEverGiveGoodwillRewards637,isQuestPrefs637} from '../sim/quest-prefs-637.ts';
import {ROTATABLE_TOOLS} from '../ui/placement-rotation.ts';
import {PAINT_COLORS_438,type PaintColor438} from '../sim/surface-paint-state-438';
import {CORE_MESSAGES_407,HISTORY_SERIES_407} from '../sim/history-core-defs-407.ts';
import {narrativeEntries407,recordedPlot407} from './native-history-source-407.ts';
import {CORE_DRUGS_395,CORE_DRUG_ITEMS_395,coreDrugInVersion395,type CoreDrug395} from '../sim/core-drugs-395';
import {coreDrugPolicyOf395} from '../sim/alcohol-policy-265';
import {journalPictogram} from '../ui/journal-events';
import { storedPriority } from '../sim/work-types.ts';
import {liveNativePage} from './native-page-refresh';
import {CARPET_COLORS_355,CARPET_FLOORS_355,carpetColor355,isCarpetFloor355} from '../sim/carpet-355';
import {LETTER_CLASSES_352,isSchema352OrLater} from '../sim/letters-352';
import {DEFAULT_PLAN_COLOR_369,PLAN_COLORS_369,PLAN_COLOR_DEFS_369,planColorHex369} from '../sim/plans-369';
import {storytellerIncidents347,tutorialMode347} from '../sim/game-profile';
import {DIFFICULTY_LABELS_646,isDifficultySchema646} from '../sim/difficulty-646';
import {STORYTELLER_DESCRIPTIONS_646,STORYTELLER_LABELS_646,difficultyRows646,storytellerSelect646} from './native-difficulty-646';
import {STORYTELLER_IDS_646} from '../sim/difficulty-646';
import {isCorePhysicalSchema297} from '../sim/physical-schema-297.ts';
import {READING_POLICIES_295,effectiveReadingPolicy295} from '../sim/reading-state-295';
import {BOOK_EFFECTS_560,BOOK_KINDS_560,BOOK_KIND_LABELS_560,effectiveReadingPolicies560,isReadingPolicySchema560,pawnReadingPolicy560,type BookEffect560} from '../sim/reading-policy-560';
import type {NativeUiState,NativeUiActions,NativePage,NativeRow,NativeControl,NativeGesture} from './native-contract';
import {personalOrderCommands378} from '../ui/order-queue-378';
import {buildNativeWorld,syncNativeWorldState,resetNativeWorldSession,nativePaidAiSiteFacts298,focusNativePaidAiSite298,focusNativeMineralSite412,focusNativeEscapeShip419,focusNativeRescueSite447,focusNativeTradeRequestDestination,nativeTradeRequestVisitors,nativeWorldChooseTile,setNativeWorldTab} from './native-world';
import {scanOreLabel412,mineralLumpQuestName,mineralLumpThreatened} from '../sim/long-range-scanner-412';
import {itemStashQuestName,itemStashThreatSummary} from '../sim/item-stash-quest';
import {rescueQuestDescription621,rescueQuestName621} from '../sim/rescue-quest-621';
import {questAskerFactionName621} from '../sim/quest-asker-621';
import {banditCampQuestName} from '../sim/bandit-camp-quest';
import {banditCampOfferDescription611,banditOfferAvailable611,questChoiceValue611,questPeriodText611,questRewardChoiceText611,questRewardLine611,type BanditCampOffer611} from '../sim/bandit-camp-offer-611';
import {groupDisplayLabel} from '../ui/map-registry-adapter';
import {effectiveCore297} from '../sim/core-phase-297';
import {nativeArrivalRows} from './native-arrivals';
import {NATIVE_HISTORY,NATIVE_MENU,NATIVE_QUESTS} from './native-main-tab-metrics';
import {NATIVE_MESSAGE} from './native-dialog-metrics';
import {buildingCard,hasBuildingCard,infoControl} from './native-stat-card';
import {nativeTextEntitiesFor} from './native-text-entities';
import {ORDERS_PALETTE_ORDER,toolDefinitions,workColumns} from './native-catalog';
import {BUILD_CATEGORIES as categories,CATEGORY_ORDERS,compareArchitectTools} from '../ui/architect-order';
import type {ArchitectCategory,Tool} from '../ui/layout';
import {architectCategoryAvailable,architectToolAvailable} from '../ui/architect-availability';
import {isColonist} from '../sim/affiliation';
import {backgroundWorkRefusal} from '../sim/colonist-backgrounds';
import {miningSkill,miningWorkSpeed,miningYield} from '../sim/mining-skills';
import {plantSkill,plantWorkSpeed} from '../sim/plant-skills';
import {cookingSkill,cookingSpeed,butcheryEfficiency} from '../sim/cooking-statistics';
import {artisticSkill} from '../sim/art-rules';
import {constructionSpeed,learningFactor} from '../sim/skills';
import {traitLabel} from '../lore/lore-text';
import {appearanceOf} from '../sim/pawn-appearance';
import {queryPawnStatus} from '../sim/diagnostics';
import {calendarTick} from '../sim/calendar';
import {hourOfDay,type ScheduleAssignment} from '../sim/schedule';
import {TICKS_PER_DAY,type Command,type Pawn,type WorkType,type World} from '../sim/types';
import {animalSpecies} from '../sim/animal-species';
import {actualAnimalName256} from '../sim/starting-pet-state-256';
import {knownPosition256} from '../ui/exploration-readers-256';
import {animalActivity} from '../ui/animal-activity';
import {animalLifeStage,animalNutritionMax,gestationTicks} from '../sim/animal-life';
import {animalBody} from '../sim/wildlife-health';
import {canTameSpecies} from '../sim/animal-handling';
import {isManhunterRevengeSchema348,manhunterOnDamageChance348,manhunterOnTameFailChance348} from '../sim/animal-manhunter-revenge-348';
import {slaughterRefusal} from '../sim/animal-slaughter';
import {readAnimalTraining282,trainingRefusal282} from '../sim/animal-training-282';
import {MEDICAL_CARE,medicalCare,MEDICINES,type MedicineItem} from '../sim/medicine-rules';
import {MEDICINE_STOCK_MAX_657,medicineStockOf657} from '../sim/personal-stock-657';
import {animalColumns657,type AnimalCells657,type AnimalColumn657} from './native-animal-columns-657';
import {nativeMedicalCare} from './native-medical-care';
import {CARE_GROUPS_660,defaultCare660} from '../sim/medical-defaults-660';
import {productKind,productFullness} from '../sim/animal-products';
import {animalPenStatus} from '../ui/pen-status';
import {supportsAnimalAreas287,currentAnimalAreaChoice287} from '../sim/animal-area-policy-287';
import type {AnimalAreaChoice287} from '../sim/animal-area-state-287';
import {visibleAutoSlaughterSpecies,defaultAutoSlaughterConfig,type AutoSlaughterConfig,type AutoSlaughterSpecies} from '../sim/auto-slaughter-state';
import {autoSlaughterCounts,autoSlaughterTargets} from '../sim/auto-slaughter';
import {buildNativeResearch,resetNativeResearch} from './native-research';
import {expectationForWealth} from '../sim/expectations';
import {ITEM_DEFINITIONS} from '../sim/items';
import {FOOD_ITEMS} from '../sim/food-policy';
import {ambrosiaPolicyOf383,effectiveDrugPolicies265,penoxycylinePolicyOf337,type BeerPolicy265} from '../sim/alcohol-policy-265';
import {isPenoxycyline337,type PenoxycylinePolicy337} from '../sim/penoxycyline-337';
import {APPAREL,type ApparelItem} from '../sim/apparel-rules';
import {APPAREL_POLICY_MATERIALS267,apparelPolicyMaterialLabel267} from '../sim/apparel-policy';
import {WEAPON_QUALITIES,QUALITY_LABELS} from '../sim/equipment-rules';
import {tradeRequestContent284} from '../sim/trade-request-content-284';
import {worldSettlementAccess256} from '../sim/world-faction-access';
import {peaceTalksFacts293} from '../ui/peace-talks-293';
import {constructionMaterials,validConstructionMaterial,type ConstructionMaterial} from '../sim/construction-materials';
import {hasBulkOrder,nativeBulkOrderCommands,type NativeBulkOrder} from './native-architect-orders';
import {CONSTRUCTION_STUFF_KINDS,constructionToolObject,constructionMaterialLines,constructionMaterialLabel,constructionThingLabel,constructionCostText} from '../ui/construction-material-presentation';
import {createNativeStorageEditor} from './native-storage-editor';
import {registeredMapId} from '../sim/world-map-context';
import {previewBackgroundSkills} from '../sim/background-generation';
import {startingSkills} from '../sim/skills';
import {biologicalYears,chronologicalYears} from '../sim/human-age';
import {backgroundInspectionRows,backgroundSkillSummary,BACKGROUND_SKILL_LABELS} from '../ui/background-inspection';
import {WORK_COLUMN_LABEL,nextPawnTableSort,type PawnTableSort} from './native-pawn-table';
import {isSchema344OrLater,simpleWorkTab344,shownWorkPriority344,nextCellPriority344,nextWorkSort344,sortWorkRows344,relevantSkills344,relevantSkillAverage344,relevantPassion344,veryBadSkill344,type WorkClick344,type WorkSort344} from '../sim/work-tab-344';
import {offeredRelationshipText} from '../ui/relationship-inspection';
import {copyWorkPriorities,hasWorkPriorityClipboard,pasteWorkPriorities,workPriorityPastePlan} from '../ui/work-priority-clipboard';
import {withRotationKeys} from '../ui/key-bindings';
import {toolKeyLabel} from '../ui/main-tab-hotkeys';
import type {JoinerQuest} from '../sim/quest-state';
import type {TradeRequest284} from '../sim/trade-request-state-284';
import type {SourceQuest580} from '../sim/source-quest-580';

/** Native drafts only. Confirmed World objects are borrowed and never edited. */
let latest:NativeUiState|undefined;
let host:NativeUiActions|undefined;
let scheduleBrush:ScheduleAssignment='anything';
let scheduleClipboard:ScheduleAssignment[]|undefined;
let lastIdentity='',lastTick=-1;
let panelSessionRevision=0;
let dispatching=false;
let architectSearch='',architectIdentity='',architectCollapsed=false,architectCategory:ArchitectCategory|undefined;
const assignmentLabels:Record<ScheduleAssignment,string>={anything:'Temps libre',work:'Travail',sleep:'Dormir',recreation:'Loisir'};
const assignmentSymbols:Record<ScheduleAssignment,string>={anything:'·',work:'T',sleep:'Z',recreation:'L'};
const stageLabels={baby:'Petit',juvenile:'Jeune',adult:'Adulte'} as const;
const money=(value:number)=>`${value.toLocaleString('fr-FR',{maximumFractionDigits:2})} argent`;
const days=(ticks:number)=>`${Math.max(0,ticks/TICKS_PER_DAY).toLocaleString('fr-FR',{maximumFractionDigits:2})} j`;
const signed=(n:number)=>`${n>0?'+':''}${n}`;
const button=(id:string,label:string,onActivate:NativeControl['onActivate'],extra:Partial<NativeControl>={}):NativeControl=>({id,label,onActivate,...extra});
const row=(id:string,label:string,value?:string,detail?:string,controls?:NativeControl[]):NativeRow=>({id,label,value,detail,controls});
function currentWorld():World {const world=latest?.world;if(!world)throw Error('La carte locale n’est plus disponible.');return world;}
function currentPawn(id:number):Pawn {const pawn=currentWorld().pawns.find(p=>p.id===id);if(!pawn)throw Error('Cette personne n’est plus présente sur la carte.');return pawn;}
function currentAnimal(id:number){const animal=currentWorld().wildlife?.animals.find(a=>a.id===id);if(!animal)throw Error('Cet animal n’est plus présent sur la carte.');return animal;}
async function send(command:Command):Promise<unknown>{
 if(!host||!latest||dispatching||(host.readState?.()??latest).busy)throw Error('Attendez la fin de l’opération courante.');
 dispatching=true;
 try {const result=await host.command(command);if(result&&typeof result==='object'&&'ok'in result&&result.ok===false)throw Error('reason'in result&&typeof result.reason==='string'?result.reason:'La commande a été refusée.');return result;}
 finally {dispatching=false;host.refresh();}
}
function open(page:NativePage):void {host?.showPage({...page,textEntities:page.textEntities??nativeTextEntitiesFor(latest?.world,latest?.campaign)});}
/** Read-only dossiers are live projections. The separate editor factories
 * continue to own their drafts and are deliberately opened with open(). */
function livePanelPage(make:()=>NativePage|null):NativePage|null {
 const page=make(),state=latest;if(!page||!state)return null;
 return liveNativePage(page,state,(next,actions)=>{syncNativePanelState(next,actions);return livePanelPage(make);});
}
function openLive(make:()=>NativePage|null):void {const page=livePanelPage(make);if(page)open(page);}
function redraw():void {host?.refresh();}
function back():void {const state=latest,actions=host;if(!state||!actions)return;const page=buildNativePanel(state,actions);if(page)open(page);}
function detailPage(id:string,title:string,rows:NativeRow[],actions:NativeControl[]=[],onBack:()=>void=back):NativePage{return {id,title,rows,actions:[...actions,button(`${id}-back`,'Retour',onBack)],modal:true,width:7.8,onClose:onBack};}
function pausedDetail(page:NativePage,acceptId?:string):NativePage{
 const accept=page.actions?.find(control=>control.id===acceptId);
 return {...page,forcePause:true,onAccept:accept?()=>accept.onActivate():page.onAccept};
}
function choose(id:string,title:string,choices:{id:string;label:string;detail?:string;active?:boolean;disabled?:boolean;choose:()=>void|Promise<unknown>}[],after:()=>void=back):void {
 const rows=choices.map(choice=>row(choice.id,choice.label,undefined,choice.detail,[button(`${choice.id}-choose`,choice.active?'Choisi':'Choisir',async()=>{await choice.choose();after();},{active:choice.active,disabled:choice.disabled})]));
 open(detailPage(id,title,rows,[],after));
}
function confirm(id:string,title:string,detail:string,action:()=>Promise<unknown>):void {open(pausedDetail(detailPage(id,title,[row(`${id}-message`,detail)], [button(`${id}-confirm`,'Confirmer',async()=>{await action();back();})]),`${id}-confirm`));}
function inputPage(id:string,title:string,value:string,onCommit:(value:string)=>void|Promise<unknown>,detail?:string,maxLength=60):void {
 let draft=value;
 const input:NativeRow={id:`${id}-input`,label:'Nom',detail,input:{value,placeholder:'Saisir un nom',maxLength,onCommit:text=>{draft=text;}}};
 open(pausedDetail(detailPage(id,title,[input],[button(`${id}-apply`,'Appliquer',async()=>{await onCommit(draft);back();})]),`${id}-apply`));
}

function creationStorageEditor(onBack:()=>void=back):void {
 if(!latest||!host)return;
 open(createNativeStorageEditor({id:'creation-storage',title:'Réglages de la nouvelle réserve',initial:latest.creationStorage,
  show:open,onApply:settings=>host!.creationStorage(settings),onBack,applyLabel:'Appliquer aux prochaines zones'}));
}
/** Map designations keep their own owner, separate from construction categories. */
export function buildNativeToolPalette(state:NativeUiState,actions:NativeUiActions,kind:'orders'|'zones'):NativePage {
 syncNativePanelState(state,actions);
 const tools=toolDefinitions.filter(tool=>tool.category===kind&&tool.id!=='select'&&!!state.world&&architectToolAvailable(state.world,tool.id));
 if(kind==='orders'){const rank=(id:Tool):number=>{const at=ORDERS_PALETTE_ORDER.indexOf(id);return at<0?ORDERS_PALETTE_ORDER.length:at;};tools.sort((a,b)=>rank(a.id)-rank(b.id));}
 const controls=tools.map(tool=>nativeToolControl(tool,state,actions));
 if(kind==='zones')controls.push(button('zones-areas-open','Zones autorisées',()=>areaEditor(()=>{if(latest&&host)open(buildNativeToolPalette(latest,host,'zones'));}),{icon:'zones',hint:'Gérer les dix zones autorisées · noms, couleurs, agrandissement et réduction.'}));
 if(kind==='zones')controls.push(button('architect-storage-settings-open','Réglages du stockage',()=>creationStorageEditor(()=>{if(latest&&host)open(buildNativeToolPalette(latest,host,'zones'));}),{icon:'settings',hint:'Réglages de la nouvelle réserve\nObjets acceptés, priorité, conservation, qualité et points de vie. Les réglages sont appliqués aux prochaines réserves tracées.'}));
 return {id:`map-tools-${kind}`,title:kind==='orders'?'Ordres':'Zones',layout:'palette',palette:kind,width:600,
  rows:[{id:`${kind}-tools`,label:'',region:'catalogue',controlStyle:'icon',controls}],onClose:()=>{actions.closePage?.();void actions.panel(null);}};
}
/** Schema 369: Core's Planifier opens its colour grid; a colour arms the tool. */
function planColorPage369(state:NativeUiState,actions:NativeUiActions):void {
 const current=state.planColor369??DEFAULT_PLAN_COLOR_369,reopen=()=>{if(latest&&host)open(buildNativeToolPalette(latest,host,'orders'));};
 const page=detailPage('plan-colors-369','Couleur du plan',[
  {id:'plan-colors',label:'Couleurs',compact:true,presentation:'plain',controls:PLAN_COLORS_369.map(color=>button(`plan-color-${color}`,PLAN_COLOR_DEFS_369[color].label,()=>actions.planColor369!(color),
   {color:`#${planColorHex369(color).toString(16).padStart(6,'0')}`,caption:color===current?'Choisie':undefined,hint:`Planifier en ${PLAN_COLOR_DEFS_369[color].label.toLowerCase()}`}))},
 ],[],reopen);
 page.width=600;open(page);
}
/** A menu from a previous map/session cannot arm a tool or edit new owners. */
function architectGuard<T extends unknown[]>(state:NativeUiState,actions:NativeUiActions,action:(state:NativeUiState,...args:T)=>void|Promise<unknown>):(...args:T)=>void|Promise<unknown> {
 const key=colonistTableKey(state),revision=panelSessionRevision;
 return (...args)=>{
  if(revision!==panelSessionRevision)return;
  const current=actions.readState?.()??state;
  if(colonistTableKey(current)!==key)throw Error('Ce menu appartient à une autre carte.');
  if(current.busy)throw Error('Attendez la fin de l’opération courante.');
  syncNativePanelState(current,actions);return action(current,...args);
 };
}
function presentConstructionMaterials(world:World,tool:string):Map<ConstructionMaterial,number>{
 const allowed=constructionMaterials(tool).filter(material=>validConstructionMaterial(tool,material,Number(world.schemaVersion))),counts=new Map(allowed.map(material=>[material,0]));
 for(const pile of world.piles){
  if(pile.owner.type!=='ground')continue;
  const material=pile.item as ConstructionMaterial,count=counts.get(material);
  if(count!==undefined&&knownPosition256(world,pile.owner))counts.set(material,count+pile.quantity);
 }
 return counts;
}
function constructionMaterialMenu(tool:(typeof toolDefinitions)[number],state:NativeUiState,actions:NativeUiActions,gesture?:NativeGesture):void {
 const counts=presentConstructionMaterials(state.world!,tool.id),materials=[...counts].filter(([,count])=>count>0);
 if(!materials.length)throw Error('Aucun matériau disponible pour cette construction.');
 open({id:`architect-materials-${tool.id}`,title:tool.title,floatMenu:{x:gesture?.x??24,y:gesture?.y??120},rows:materials.map(([material,count])=>{
  const label=`${constructionMaterialLabel(material)} (${count})`;
  return row(`architect-stuff-${material}`,label,undefined,undefined,[button(`architect-stuff-${material}-choose`,label,
   architectGuard(state,actions,current=>{
    if(!(presentConstructionMaterials(current.world!,tool.id).get(material)??0))throw Error('Ce matériau n’est plus disponible sur la carte.');
    actions.tool(tool.id);if(!actions.readState||actions.readState().tool===tool.id)actions.material(material);
   }),{hint:constructionCostText(constructionToolObject(tool.id,material),true)})]);
 })});
}
function bulkOrderMenu(tool:NativeBulkOrder,state:NativeUiState,actions:NativeUiActions,gesture?:NativeGesture):void {
 const count=nativeBulkOrderCommands(state.world!,tool).length,label=tool==='allow'?`Tout autoriser (${count})`:tool==='forbid'?`Tout interdire (${count})`:tool==='cancel'?`Retirer toutes les désignations (${count})`:`Retirer toutes les désignations de ce type (${count})`;
 open({id:`orders-all-${tool}`,title:'Ordres',floatMenu:{x:gesture?.x??24,y:gesture?.y??120},rows:[row(`orders-all-${tool}-row`,label,undefined,undefined,[button(`orders-all-${tool}-accept`,label,
  architectGuard(state,actions,async current=>{
   const world=current.world!,commands=nativeBulkOrderCommands(world,tool);
   if(tool==='allow'||tool==='forbid'){
    if(commands.length)await send({type:'area',action:tool,from:{x:0,z:0},to:{x:world.width-1,z:world.height-1}});
   }else for(const command of commands){
    const live=actions.readState?.()??latest;
    if(!live||colonistTableKey(live)!==colonistTableKey(current))throw Error('Ce menu appartient à une autre carte.');
    syncNativePanelState(live,actions);await send(command);
   }
  }),{disabled:count===0,disabledReason:count===0?'Aucune cible correspondante sur la carte.':undefined})])]});
}
function nativeToolControl(tool:(typeof toolDefinitions)[number],state:NativeUiState,actions:NativeUiActions,keepCategory=false):NativeControl {
 const id=tool.id,selected=state.tool===id,entity=selected?constructionToolObject(id,state.constructionMaterial):undefined,toolKey=toolKeyLabel(tool.category,id)||(tool.key==='Échap'?tool.key:'');
 return button(`tool-${tool.id}-select`,tool.title,architectGuard(state,actions,(current,gesture?:NativeGesture)=>{
  if((tool.id==='paint-building'||tool.id==='paint-floor')&&actions.paintColor438){const chosen=tool.id;const colors=Object.entries(PAINT_COLORS_438) as [PaintColor438,number][];const page=detailPage('paint-colors-438','Couleur de peinture',[{id:'paint-colors',label:'Une teinture par surface',compact:true,presentation:'plain',controls:colors.map(([color,rgb],i)=>button(`paint-color-${i}`,Object.values(CARPET_COLORS_355).find(c=>c.core===color)?.label??color,()=>actions.paintColor438!(color,chosen),{color:'#'+rgb.toString(16).padStart(6,'0'),caption:state.paintColor438===color?'Choisie':undefined,hint:'Choisir la couleur puis tracer les surfaces à peindre.'}))}],[],()=>open(buildNativeToolPalette(current,actions,'orders')));page.width=600;open(page);return;}
  if(tool.id==='plan'&&actions.planColor369)return planColorPage369(current,actions);
  if(CONSTRUCTION_STUFF_KINDS.has(tool.id))return constructionMaterialMenu(tool,current,actions,gesture);
  return keepCategory?actions.tool(tool.id,true):actions.tool(tool.id);
 }),{
  icon:tool.id,caption:toolKey||undefined,hint:`${entity?constructionThingLabel(tool.title,entity):tool.title}${toolKey?` · ${toolKey}`:''}\n${[entity?constructionCostText(entity,true):'',withRotationKeys(tool.hint)].filter(Boolean).join('\n')}`,active:selected,
  ...hasBulkOrder(id)?{onSecondary:architectGuard(state,actions,(current,gesture?:NativeGesture)=>bulkOrderMenu(id,current,actions,gesture))}:{},
 });
}
function architect(state:NativeUiState,actions:NativeUiActions,world:World):NativePage {
 const identity=colonistTableKey(state);
 if(identity!==architectIdentity){architectSearch='';architectCollapsed=false;architectCategory=undefined;architectIdentity=identity;}
 const category=state.category==='orders'||state.category==='zones'?'structure':state.category;
 if(architectCategory!==category){architectCollapsed=false;architectCategory=category;}
 const query=colonistSearchText(architectSearch.trim());
 // Schema 355: one carpet tile (Core's Floor_Carpet dropdown); its colour is chosen below.
 const carpetShown=isCarpetFloor355(state.tool)?state.tool:CARPET_FLOORS_355[0];
 const tools=toolDefinitions.filter(tool=>(query?categories.some(([id])=>id===tool.category)&&colonistSearchText(tool.title).includes(query):!architectCollapsed&&tool.category===category)&&architectToolAvailable(world,tool.id)&&(!isCarpetFloor355(tool.id)||tool.id===carpetShown));
 tools.sort((a,b)=>compareArchitectTools(a.id,b.id));
 // Core: the orders of the category come first, then its buildings.
 const orders=query||architectCollapsed?[]:CATEGORY_ORDERS[category].flatMap(id=>architectToolAvailable(world,id)?toolDefinitions.filter(tool=>tool.id===id):[]);
 const shown=[...orders,...tools.filter(tool=>!orders.includes(tool))];
 const selected=tools.find(tool=>tool.id===state.tool),materials=selected?constructionMaterials(selected.id):[];
 const rows:NativeRow[]=[
  {id:'architect-categories',label:'',region:'navigation',controlStyle:'navigation',controls:categories.filter(([id])=>architectCategoryAvailable(world,id)).map(([id,label])=>button(`category-${id}`,label,architectGuard(state,actions,()=>{architectCollapsed=id===category?!architectCollapsed:false;architectCategory=id;architectSearch='';actions.category(id);redraw();}),{icon:id,hint:`${label}\nAfficher ou refermer les constructions de cette catégorie.`,active:id===category&&!architectCollapsed}))},
  {id:'architect-search',label:'',region:'catalogue',compact:true,input:{value:architectSearch,placeholder:'Rechercher une construction…',maxLength:100,onCommit:architectGuard(state,actions,(_current,value:string)=>{architectSearch=value;redraw();})}},
  {id:'architect-tools',label:'',region:'catalogue',controlStyle:'tile',controls:shown.map(tool=>nativeToolControl(tool,state,actions,orders.includes(tool)))},
 ];
 if(query&&!tools.length)rows.push({...row('architect-no-results','Aucune construction disponible.'),region:'catalogue',emphasis:'muted'});
 if(selected){
  const entity=constructionToolObject(selected.id,state.constructionMaterial),material=entity.material;
  rows.push({...row('architect-selected',constructionThingLabel(selected.title,entity),undefined,withRotationKeys(selected.hint),hasBuildingCard(entity.kind)?[infoControl('architect-selected',selected.title,actions,()=>buildingCard({kind:entity.kind as import('../sim/types').StructureKind,material:entity.material},world))]:undefined),region:'details',emphasis:'heading'});
  for(const line of constructionMaterialLines(entity,world,undefined,true).sort((a,b)=>b.required-a.required))rows.push({...row(`architect-cost-${line.item}`,line.label,String(line.required)),region:'details',compact:true});
  if(materials.length>1&&material)rows.push({...row('architect-material','Matériau',undefined,undefined,[button(`tool-${selected.id}-material`,constructionMaterialLabel(material),()=>{}, {hint:'Matériau de la construction sélectionnée',select:{value:material,options:materials.map(material=>({value:material,label:constructionMaterialLabel(material)})),onChange:value=>{const material=materials.find(item=>item===value);if(material)actions.material(material);}}})]),region:'details',compact:true});
  if(isCarpetFloor355(selected.id))rows.push({...row('architect-carpet-color','Couleur',undefined,undefined,[button(`tool-${selected.id}-color`,carpetColor355(selected.id).label,()=>{},{hint:'Couleur du tapis : les 63 teintes du jeu de base',select:{value:selected.id,options:CARPET_FLOORS_355.map(id=>({value:id,label:carpetColor355(id).label})),onChange:value=>{if(isCarpetFloor355(value))actions.tool(value);}}})]),region:'details',compact:true});
  if(selected.id==='animal-sleeping-box'||selected.id==='animal-bed')rows.push({...row('architect-rotation','Orientation','Fixe','Couchage animal 1 × 1, sans rotation.'),region:'details',compact:true});
  else if(selected.id==='ship-computer'||selected.id==='ship-sensors')rows.push({...row('architect-rotation','Orientation','Fixe','Édifice 2 × 2 fixe, sans rotation.'),region:'details',compact:true});
  else if(!ROTATABLE_TOOLS.has(selected.id))rows.push({...row('architect-rotation','Orientation','Fixe','Cette construction ne tourne pas, comme dans le jeu de base.'),region:'details',compact:true});
  else rows.push({...row('architect-rotation','Orientation',`${state.orientation*90}°`,'Q / E tourne les constructions orientables.',[button('rotate-left','↶',()=>actions.rotate(-1),{hint:'Tourner à gauche · Q'}),button('rotate-right','↷',()=>actions.rotate(1),{hint:'Tourner à droite · E'})]),region:'details',compact:true});
 }else rows.push({...row('architect-instruction','Choisir une construction',undefined,'Choisissez une carte du catalogue, puis désignez son emplacement sur le terrain. Q / E tourne les constructions orientables.'),region:'details'});
 const pending=world.jobs.filter(job=>job.status==='pending').length;
 rows.push({...row('architect-job-count',world.jobs.length?`${world.jobs.length} ordre(s) · ${pending} en attente`:'Aucun ordre en cours'),region:'details',emphasis:'muted'});
 return {id:'architect',title:'Architecte',layout:'architect',width:1420,height:900,rows,
  onAccept:query&&tools.length===1?()=>nativeToolControl(tools[0]!,state,actions).onActivate():undefined,onClose:()=>void actions.panel(null)};
}
const passionLabels=['Sans passion','Passion','Passion brûlante'] as const;
function workSkill(pawn:Pawn,work:WorkType):{caption?:string;hint?:string} {
 const zero={level:0,xp:0,dailyXp:0,passion:0 as const};
 const skill=work==='mine'?miningSkill(pawn):work==='grow'||work==='gather'?plantSkill(pawn):work==='cook'?cookingSkill(pawn):work==='art'?artisticSkill(pawn):work==='handle'?pawn.skills.animals??zero:work==='warden'?pawn.skills.social??zero:work==='doctor'?pawn.skills.medicine:work==='build'?pawn.skills.construction:work==='hunt'?pawn.skills.shooting??zero:work==='craft'||work==='smith'||work==='tailor'?pawn.skills.crafting??zero:work==='research'?pawn.skills.intellectual??zero:undefined;
 if(!skill)return {};
 const label=work==='mine'?'Minage':work==='grow'||work==='gather'?'Plantes':work==='cook'?'Cuisine':work==='art'?'Artistique':work==='handle'?'Animaux':work==='warden'?'Social':work==='doctor'?'Médecine':work==='hunt'?'Tir':work==='craft'||work==='smith'||work==='tailor'?'Artisanat':work==='research'?'Intellectuel':'Construction';
 const stats=work==='mine'?`vitesse ${Math.round(miningWorkSpeed(pawn)*100)} % avant lumière · rendement minéral ${Math.round(miningYield(pawn)*100)} % ; moyenne pondérée par les dégâts des coups sur le gisement`:work==='grow'||work==='gather'?`vitesse ${Math.round(plantWorkSpeed(pawn)*100)} % avant lumière · semis, récolte et abattage`:work==='cook'?`cuisson ${Math.round(cookingSpeed(pawn)*100)} % · rendement de boucherie ${Math.round(butcheryEfficiency(pawn)*100)} % avant poste`:work==='art'?'qualité des sculptures, sans effet direct sur la vitesse':work==='handle'?'Apprivoisement et entretien des lièvres · niveau Animaux 8 requis':work==='warden'?'nourrit les prisonniers et mène les conversations selon le mode choisi':work==='build'?`vitesse ${Math.round(constructionSpeed(pawn)*100)} % · apprentissage ${Math.round(learningFactor(skill,pawn)*100)} %`:`apprentissage ${Math.round(learningFactor(skill,pawn)*100)} %`;
 return {caption:`${skill.level}${' ♨'.repeat(skill.passion)}`,hint:`${label} ${skill.level}/20 · ${passionLabels[skill.passion]} · ${stats}`};
}
type ColonistTableKind='work'|'schedule'|'assign';
const colonistTableSearches:Record<ColonistTableKind,string>={work:'',schedule:'',assign:''};
const colonistTableSorts:Partial<Record<ColonistTableKind,PawnTableSort>>={};
let colonistTableIdentity='';
const colonistSearchText=(value:string)=>value.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase('fr');
function colonistTableKey(state:NativeUiState):string {
 const world=state.world;return world?`${state.epoch??''}:${registeredMapId(world)??''}:${world.seed}:${world.width}:${world.height}`:'none';
}
function colonistTableSearch(kind:ColonistTableKind):string {
 const key=colonistTableKey(latest!);if(key!==colonistTableIdentity){for(const id of ['work','schedule','assign'] as const){colonistTableSearches[id]='';delete colonistTableSorts[id];}scheduleClipboard=undefined;workSort=undefined;colonistTableIdentity=key;}
 return colonistTableSearches[kind];
}
/** Local view callbacks never reuse the owner or scope captured by an older map. */
function colonistTableGuard<T extends unknown[]>(action:(...args:T)=>void|Promise<unknown>):(...args:T)=>void|Promise<unknown> {
 const key=colonistTableKey(latest!),revision=panelSessionRevision;
 return (...args)=>{if(revision!==panelSessionRevision)return;const current=host?.readState?.()??latest;if(!current||colonistTableKey(current)!==key)throw Error('Ce tableau appartient à une autre carte.');if(current.busy)throw Error('Attendez la fin de l’opération courante.');latest=current;return action(...args);};
}
function colonistTableControl(id:string,label:string,onActivate:NativeControl['onActivate'],extra:Partial<NativeControl>={}):NativeControl {
 const control=button(id,label,onActivate,extra);
 return {...control,onActivate:colonistTableGuard(control.onActivate),
  ...(control.select?{select:{...control.select,onChange:colonistTableGuard(control.select.onChange)}}:{}),
  ...(control.paint?{paint:{...control.paint,apply:colonistTableGuard(control.paint.apply)}}:{}),
  ...(control.onSecondary?{onSecondary:colonistTableGuard(control.onSecondary)}:{})};
}
function colonistTableRows(kind:ColonistTableKind,world:World):{all:Pawn[];shown:Pawn[];search:string} {
 const search=colonistTableSearch(kind),needle=colonistSearchText(search.trim());
 const all=world.pawns.filter(p=>isColonist(p)&&(kind==='schedule'||!p.prisoner));
 return {all,search,shown:needle?all.filter(p=>colonistSearchText(`${p.name} ${p.id}`).includes(needle)):all};
}
function colonistTableToolbar(kind:ColonistTableKind,search:string,shown:number,total:number):NativeRow {
 return {id:`${kind}-search`,label:`Rechercher · ${shown}/${total}`,region:'navigation',hint:'Recherche locale par nom ou identifiant. Aucune affectation n’est modifiée.',input:{value:search,placeholder:'Nom ou identifiant…',maxLength:80,onCommit:colonistTableGuard((value:string)=>{colonistTableSearches[kind]=value;back();})}};
}
function colonistTablePawn(id:number,kind:ColonistTableKind):Pawn {
 const pawn=currentPawn(id);if(!isColonist(pawn)||(kind!=='schedule'&&pawn.prisoner))throw Error('Cette personne n’est plus dans ce tableau.');return pawn;
}
/** Only the view is sorted; tie breaking keeps the original roster order. */
function sortedColonists(kind:ColonistTableKind,pawns:Pawn[],world:World):Pawn[] {
 const sort=colonistTableSorts[kind];if(!sort)return pawns;
 const value=(p:Pawn):string|number=>{
  if(sort.key==='name')return p.name;if(sort.key==='activity')return host?.pawnActivity?.(p.id)??queryPawnStatus(world,p).reason;
  if(kind==='schedule')return p.schedule[Number(sort.key)]??'anything';
  switch(sort.key){case 'Régime':return world.foodPolicies.find(v=>v.id===p.foodPolicyId)?.name??'';case 'Hostilité':return p.hostilityResponse??'flee';case 'Soins':return Object.keys(MEDICAL_CARE).indexOf(medicalCare(p));case 'Zone':return p.allowedAreaId?world.allowedAreas?.find(a=>a.id===p.allowedAreaId)?.label??'':'Sans restriction';case 'Tenue':return world.apparelPolicies?.find(v=>v.id===p.apparelPolicyId)?.label??'';case 'Auto':return Number(!!p.apparelAutomation);case 'Port forcé':return world.piles.filter(a=>a.owner.type==='apparel'&&a.owner.pawnId===p.id&&a.apparel?.forced).length;case 'Drogues':return effectiveDrugPolicies265(world).find(v=>v.id===p.drugPolicyId)?.name??'';case 'Lecture':return effectiveReadingPolicy295(p);case 'Réserve':return medicineStockOf657(p).count;default:return '';}
 };
 const values=new Map(pawns.map(p=>[p,value(p)]));
 return [...pawns].sort((a,b)=>{const av=values.get(a)!,bv=values.get(b)!,compared=typeof av==='number'&&typeof bv==='number'?av-bv:String(av).localeCompare(String(bv),'fr',{numeric:true,sensitivity:'base'});return sort.descending?-compared:compared;});
}
function colonistHeading(kind:ColonistTableKind,key:string,label:string):{label:string;control:NativeControl} {
 const sort=colonistTableSorts[kind],suffix=sort?.key===key?(sort.descending?' ↓':' ↑'):'';
 const activate=(secondary:boolean)=>(gesture?:NativeGesture)=>{if(gesture?.shift)return;colonistTableSorts[kind]=nextPawnTableSort(colonistTableSorts[kind],key,secondary);if(kind==='work')workSort=undefined;back();};
 return {label:label+suffix,control:colonistTableControl(`${kind}-sort-${key}`,label,activate(false),{hint:`Trier par ${label.toLocaleLowerCase('fr')} · clic droit : parcourir les sens dans l’autre ordre.`,onSecondary:activate(true)})};
}
function colonistName(kind:ColonistTableKind,pawn:Pawn):NativeControl {return colonistTableControl(`${kind}-name-${pawn.id}`,pawn.name,()=>{colonistTablePawn(pawn.id,kind);host?.selectPawn(pawn.id);host?.panel(null);},{hint:`Aller à ${pawn.name} et fermer le tableau`});}
/** Table order only (Core PawnTable sorting is not saved); reset with the map. */
let workSort:WorkSort344|undefined;
/** WidgetsWork.DrawWorkBoxBackground: Awful → Bad below 4, Bad → Mid up to
 * 14, Mid → Excellent up to 20, by the relevant skill average. */
const WORK_BOX:readonly (readonly [number,readonly [number,number,number]])[]=[[0,[201,147,124]],[4,[211,185,143]],[14,[183,192,143]],[20,[144,181,124]]];
function workBoxColor(average:number):string {
 const value=Math.max(0,Math.min(20,average));let i=0;while(i<WORK_BOX.length-2&&value>WORK_BOX[i+1]![0])i++;
 const [a,from]=WORK_BOX[i]!,[b,to]=WORK_BOX[i+1]!,t=(value-a)/(b-a);
 return '#'+from.map((c,k)=>Math.round(c+(to[k]!-c)*t).toString(16).padStart(2,'0')).join('');
}
const decimal=(value:number)=>value.toLocaleString('fr-FR',{maximumFractionDigits:1});
function workCell(pawn:Pawn,work:WorkType,label:string,simple:boolean):NativeControl {
 const refusal=backgroundWorkRefusal(pawn,work),stored=storedPriority(pawn,work),shown=refusal?0:shownWorkPriority344(pawn,work,simple),skill=workSkill(pawn,work);
 const skills=relevantSkills344(work),average=relevantSkillAverage344(pawn,work),warning=!refusal&&veryBadSkill344(pawn,work,shown);
 // The click reads the CURRENT pawn and mode: a retained cell never replays an old value.
 const click=(button:WorkClick344)=>()=>{const current=colonistTablePawn(pawn.id,'work'),mode=simpleWorkTab344(currentWorld());return send({type:'priority',pawnId:current.id,work,value:nextCellPriority344(shownWorkPriority344(current,work,mode),mode,button)});};
 const state=refusal?'impossible':simple?shown>0?'activé':'désactivé':shown===0?'désactivé':`priorité ${shown}${shown===1?' (faite en premier)':shown===4?' (la plus basse)':''}`;
 const hint=[`${label} · ${pawn.name} : ${state}`,
  refusal?`${pawn.name} ne peut pas faire ce travail. ${refusal} Priorité enregistrée : ${stored}. Un ordre direct ne permet pas de contourner cette incapacité.`:undefined,
  !refusal&&skills.length?`Compétences utiles : ${skills.map(id=>BACKGROUND_SKILL_LABELS[id]).join(', ')} · moyenne ${decimal(average)}/20`:undefined,
  warning?'Compétence très faible pour ce travail.':undefined,
  refusal?undefined:skill.hint,
  refusal?undefined:simple?'Clic : cocher ou décocher.':'Clic gauche : priorité plus haute (vide → 4 → 1 → vide) · clic droit : plus basse.'].filter(Boolean).join('\n');
 const passion=relevantPassion344(pawn,work);
 return colonistTableControl(`work-${pawn.id}-${work}`,refusal?'':simple?shown>0?'Activé':'':shown>0?String(shown):'',click('primary'),{
  ...(passion?{passion:passion>=2?2 as const:1 as const}:{}),hint,disabled:!!refusal||pawn.state==='dead',
  color:refusal?undefined:workBoxColor(average),...(simple&&shown>0?{mark:'check' as const}:{}),onSecondary:click('secondary'),...(simple?{paint:{group:`work-${work}`,value:shown===0,apply:(value:string|number|boolean)=>{const current=colonistTablePawn(pawn.id,'work');if(typeof value!=='boolean'||backgroundWorkRefusal(current,work))return;return send({type:'priority',pawnId:current.id,work,value:value?3:0});}}}:{})});
}
function workHeader(work:WorkType,label:string,full:string,simple:boolean):{label:string;hint:string;control:NativeControl} {
 const sorted=workSort?.work===work?workSort.descending?' ↑':' ↓':'';
 const act=(button:WorkClick344)=>(gesture?:NativeGesture)=>{
  if(gesture?.shift){const ids=sortWorkRows344(colonistTableRows('work',currentWorld()).shown,workSort).map(p=>p.id);return ids.length?send({type:'priority-column',work,pawnIds:ids,click:button}):undefined;}
  delete colonistTableSorts.work;workSort=nextWorkSort344(workSort,work,button);back();
 };
 const hint=[full,
  workSort?.work===work?(workSort.descending?'Trié : compétence croissante de haut en bas.':'Trié : compétence décroissante de haut en bas.'):undefined,
  'Clic : trier par compétence moyenne (clic suivant : sens inverse, puis ordre normal ; clic droit : sens opposé).',
  simple?'Maj + clic gauche : cocher toute la colonne · Maj + clic droit : tout décocher.':'Maj + clic gauche : toute la colonne un cran plus haut · Maj + clic droit : un cran plus bas.'].filter(Boolean).join('\n');
 return {label:label+sorted,hint:full,control:colonistTableControl(`work-column-${work}`,full,act('primary'),{hint,onSecondary:act('secondary')})};
}
/** Core Work tab copy/paste column (PawnColumnWorker_CopyPasteWorkPriorities): the copy stays in the interface. */
const workClipboardHeaders=[{label:'Copier',hint:'Copier les priorités de travail d’un colon'},{label:'Coller',hint:'Coller les priorités copiées ; un travail impossible pour ce colon garde sa valeur'}];
function workClipboardCells(pawn:Pawn):NativeControl[] {
 const works=workColumns.map(c=>c.id),dead=pawn.state==='dead';
 return [colonistTableControl(`work-copy-${pawn.id}`,'Copier',()=>{copyWorkPriorities(colonistTablePawn(pawn.id,'work'),works,simpleWorkTab344(currentWorld()));redraw();},{disabled:dead,hint:`Copier les priorités de travail de ${pawn.name}. Un travail qu’il ne peut pas faire est copié désactivé.`}),
  colonistTableControl(`work-paste-${pawn.id}`,'Coller',()=>{const current=colonistTablePawn(pawn.id,'work');if(!hasWorkPriorityClipboard())return;return pasteWorkPriorities(send,current.id,workPriorityPastePlan(currentWorld(),current,works));},{disabled:dead||!hasWorkPriorityClipboard(),hint:`Coller les priorités copiées chez ${pawn.name}. Un travail qu’il ne peut pas faire garde sa valeur.`})];
}
function workPanel(world:World):NativePage {
 const {all,shown,search}=colonistTableRows('work',world),simple=simpleWorkTab344(world),pawns=sortedColonists('work',sortWorkRows344(shown,workSort),world);
 const manualToggle=colonistTableControl('work-manual-priorities','Priorités manuelles',()=>send({type:'work-tab-mode',manual:simpleWorkTab344(currentWorld())}),{active:!simple,
  hint:simple?'Désactivé : chaque travail est simplement coché ou non, tous au même rang (priorité 3).\nCliquer pour régler des priorités de 1 à 4 ; celles déjà réglées reviennent.':'Activé : priorités 1 à 4, la priorité 1 est faite en premier.\nCliquer pour revenir aux cases à cocher ; les priorités réglées sont conservées.'});
 return {id:'work',title:'Travail',layout:'table',tableProfile:'colonists',contentKey:`work:${colonistTableKey(latest!)}:${search}`,
  subtitle:simple?'Cases à cocher : un travail coché est fait, dans l’ordre naturel des travaux. Le transport livre aussi les chantiers.':'Priorités manuelles : 1 est fait en premier, 4 en dernier, vide désactivé. Le transport livre aussi les chantiers.',
  width:1480,rows:[
  {id:'work-headings',label:colonistHeading('work','name','Colon').label,labelControl:colonistHeading('work','name','Colon').control,value:colonistHeading('work','activity','Activité').label,valueControl:colonistHeading('work','activity','Activité').control,compact:true,columns:[...workClipboardHeaders,...workColumns.map(c=>workHeader(c.id,WORK_COLUMN_LABEL[c.id]??c.label,c.label,simple))]},
  ...(isSchema344OrLater(world.schemaVersion)?[{id:'work-manual-row',label:'',region:'navigation' as const,controlStyle:'button' as const,controls:[manualToggle]}]:[]),
  colonistTableToolbar('work',search,pawns.length,all.length),
  ...pawns.map(pawn=>({...row(`worker-${pawn.id}`,pawn.name,host?.pawnActivity?.(pawn.id)??queryPawnStatus(world,pawn).reason,pawn.traits?.map(id=>traitLabel(id,appearanceOf(pawn,world.seed).sex)).join(' · ')??'Aucun trait attribué',[...workClipboardCells(pawn),...workColumns.map(({id,label})=>workCell(pawn,id,label,simple))]),labelControl:colonistName('work',pawn),compact:true})),
 ],onClose:()=>void host?.panel(null)};
}
const assignmentColors:Record<ScheduleAssignment,string>={anything:'#e9d2a9',work:'#dfb7a4',sleep:'#c2d5e0',recreation:'#c9dfc1'};
function schedulePanel(world:World):NativePage {
 const hour=hourOfDay(calendarTick(world)),{all,shown,search}=colonistTableRows('schedule',world),pawns=sortedColonists('schedule',shown,world);
 const rows:NativeRow[]=[{id:'schedule-headings',label:colonistHeading('schedule','name','Colon').label,labelControl:colonistHeading('schedule','name','Colon').control,compact:true,columns:[{label:'Copier'},{label:'Coller'},...Array.from({length:24},(_,h)=>({...colonistHeading('schedule',String(h),String(h)),hint:`${h} h – ${h+1} h${h===hour?' · heure actuelle':''}`}))]},
  colonistTableToolbar('schedule',search,pawns.length,all.length),
  {id:'schedule-brush',label:'',region:'navigation',controlStyle:'button',hint:'Choisir une activité puis cliquer ou glisser sur les heures. La plage indique une priorité, pas un ordre instantané.',controls:(Object.keys(assignmentLabels) as ScheduleAssignment[]).map(id=>colonistTableControl(`brush-${id}`,assignmentLabels[id],()=>{scheduleBrush=id;redraw();},{color:assignmentColors[id],active:scheduleBrush===id}))},
 ];
 for(const pawn of pawns){
  rows.push({...row(`schedule-${pawn.id}`,pawn.name,undefined,undefined,((c:NativeControl[])=>[...c.slice(24),...c.slice(0,24)])([...Array.from({length:24},(_,h)=>{
   const assignment=pawn.schedule[h]??'anything';
   const apply=(value:string|number|boolean)=>{if(typeof value!=='string'||!Object.hasOwn(assignmentLabels,value))return;const current=colonistTablePawn(pawn.id,'schedule');return send({type:'schedule-paint',pawnId:current.id,hours:[h],assignment:value as ScheduleAssignment});};
   return colonistTableControl(`hour-${pawn.id}-${h}`,assignmentSymbols[assignment],()=>apply(scheduleBrush),{hint:`${pawn.name} · ${h} h – ${h+1} h : ${assignmentLabels[assignment]}`,color:assignmentColors[assignment],active:h===hour,disabled:pawn.state==='dead',paint:{group:'schedule',value:scheduleBrush,apply}});
  }),colonistTableControl(`copy-${pawn.id}`,'Copier',()=>{scheduleClipboard=[...colonistTablePawn(pawn.id,'schedule').schedule];redraw();},{hint:`Copier les 24 heures de ${pawn.name}`}),colonistTableControl(`paste-${pawn.id}`,'Coller',()=>{const current=colonistTablePawn(pawn.id,'schedule');if(!scheduleClipboard)return;return send({type:'schedule-replace',pawnId:current.id,assignments:[...scheduleClipboard]});},{disabled:!scheduleClipboard||pawn.state==='dead',hint:`Coller les 24 heures chez ${pawn.name}`})])),labelControl:colonistName('schedule',pawn),compact:true});
 }
 const help=()=>open(detailPage('schedule-help','Planning · repères',[
  row('schedule-instructions','Peindre les horaires',undefined,'Choisir une activité puis cliquer ou glisser sur les heures, y compris d’un colon à l’autre. Les cases rencontrées sont modifiées immédiatement.'),
  row('schedule-priorities','Les plages sont des priorités',undefined,'Temps libre : le colon gère ses besoins et son travail. Dormir exige un couchage accessible ; travailler permet toujours de manger. Loisir favorise les activités accessibles sous 95 % de satisfaction ; temps libre sous 35 %. Répéter la même famille crée de la lassitude.'),
  row('schedule-profile',world.restRules==='legacy'?'Sauvegarde historique : ancienne vitesse de fatigue conservée. Les horaires sont modifiables.':'Profil adulte : repos nocturne de 22 h à 6 h par défaut. Le sommeil peut continuer en plage libre jusqu’à récupération complète.'),
 ]));
 return {id:'schedule',title:'Planning',layout:'table',tableProfile:'colonists',contentKey:`schedule:${colonistTableKey(latest!)}:${search}`,rows,width:1480,actions:[colonistTableControl('schedule-help-open','Aide du planning',help)],onClose:()=>void host?.panel(null)};
}
function animalArea(id:number):void {
 const world=currentWorld(),animal=currentAnimal(id),current=currentAnimalAreaChoice287(world,animal);
 const choices:{id:string;label:string;choice:AnimalAreaChoice287|null}[]=[{id:'unrestricted',label:'Sans restriction',choice:null},{id:'home',label:'Zone de foyer',choice:{kind:'home'}},...(world.allowedAreas??[]).map(area=>({id:`area-${area.id}`,label:area.label,choice:{kind:'allowed' as const,areaId:area.id}}))];
 choose(`animal-area-${id}`,'Zone autorisée',choices.map(choice=>({id:choice.id,label:choice.label,active:JSON.stringify(current)===JSON.stringify(choice.choice),choose:()=>send({type:'animal-area-assign',animalId:id,choice:choice.choice})})));
}
function animalDetails(id:number):void {openLive(()=>animalDetailsPage(id));}
function animalDetailsPage(id:number):NativePage|null {
 const world=currentWorld(),animal=world.wildlife?.animals.find(animal=>animal.id===id);if(!animal)return null;
 const species=animalSpecies(animal.species),name=actualAnimalName256(animal)??`${species.label} ${animal.id}`;
 const rows:NativeRow[]=[row('animal-state','État',animalActivity(world,animal)),row('animal-age','Âge',`${(animal.ageTicks/(TICKS_PER_DAY*60)).toLocaleString('fr-FR',{maximumFractionDigits:2})} an · ${stageLabels[animalLifeStage(animal)]}`),row('animal-food','Nourriture',`${Math.round(100*animal.food/animalNutritionMax(animal))} %`),row('animal-mobility','Mobilité',`${Math.round(100*animalBody(animal).capacities.moving)} %`),row('animal-position','Position',`${animal.x}, ${animal.z}`)];
 if(animal.pregnancy)rows.push(row('animal-pregnancy','Gestation',`${Math.round(100*animal.pregnancy.progress/gestationTicks(animal.species))} %`));
 if(animal.domestic){
  rows.push({...row('animal-care','Soins',undefined,undefined,[...nativeMedicalCare(`animal-care-${id}`,animal.domestic.care,animalTableGuard(care=>{tableAnimal('animals',id);return send({type:'animal-care-policy',animalId:id,care});})).cells!]),controlStyle:'icon'});
  if(world.schemaVersion>=287&&supportsAnimalAreas287(animal.species))rows.push(row('animal-area','Zone autorisée',animalAreaLabel(world,animal),undefined,[button('animal-area-edit','Choisir',()=>animalArea(id))]));
  if(world.schemaVersion>=282)for(const skill of ['obedience','haul'] as const){const training=readAnimalTraining282(animal,skill),refusal=trainingRefusal282(world,animal,skill);rows.push(row(`training-${skill}`,skill==='haul'?'Transport':'Obéissance',`${training.steps}/${training.maxSteps}${training.learned?' · acquis':''}`,refusal??'Les leçons exigent un dresseur, la nourriture et les prérequis physiques.',[button(`training-${skill}-toggle`,training.wanted?'Demandé':'Demander',()=>send({type:'animal-training',animalId:id,skill,wanted:!readAnimalTraining282(currentAnimal(id),skill).wanted}),{active:training.wanted,disabled:!!refusal})]));}
 }
 return detailPage(`animal-${id}`,name,rows,[button('animal-locate','Repérer',()=>host?.selectPawn(id))]);
}
function animalAreaLabel(world:World,animal:NonNullable<World['wildlife']>['animals'][number]):string {
 if(world.schemaVersion<287||!supportsAnimalAreas287(animal.species))return animalPenStatus(world,animal)??'Libre';
 const choice=currentAnimalAreaChoice287(world,animal);return choice===null?'Sans restriction':choice.kind==='home'?'Zone de foyer':world.allowedAreas?.find(a=>a.id===choice.areaId)?.label??'Zone indisponible';
}
function quotaEditor(species:AutoSlaughterSpecies):void {
 let draft={...(currentWorld().autoSlaughter?.find(c=>c.species===species)??defaultAutoSlaughterConfig(species))};
 const fields:readonly [keyof Pick<AutoSlaughterConfig,'maxTotal'|'maxMales'|'maxMalesYoung'|'maxFemales'|'maxFemalesYoung'>,string][]=[['maxTotal','Total'],['maxMales','Mâles adultes'],['maxMalesYoung','Jeunes mâles'],['maxFemales','Femelles adultes'],['maxFemalesYoung','Jeunes femelles']];
 const make=():NativePage=>detailPage(`quota-${species}`,`${animalSpecies(species).label} · abattage automatique`,[
  row('quota-help','Limites',undefined,'−1 signifie sans limite. Les plus âgés excédentaires sont désignés ; le travail reste physique. Les désignations manuelles sont indépendantes.'),
  ...fields.map(([key,label]):NativeRow=>({id:`quota-${key}`,label,input:{value:String(draft[key]),kind:'number',onCommit:value=>{const n=Number(value);if(!Number.isSafeInteger(n)||n< -1)throw Error('Limite entière supérieure ou égale à −1 requise.');draft={...draft,[key]:n};}}})),
  row('quota-pregnant','Inclure les femelles gestantes',draft.allowPregnant?'Oui':'Non',undefined,[button('quota-pregnant-toggle',draft.allowPregnant?'Oui':'Non',()=>{draft={...draft,allowPregnant:!draft.allowPregnant};open(make());},{active:draft.allowPregnant})]),
  ...(currentWorld().schemaVersion>=382?[row('quota-bonded','Inclure les animaux liés',draft.allowBonded382?'Oui':'Non',undefined,[button('quota-bonded-toggle',draft.allowBonded382?'Oui':'Non',()=>{if(draft.allowBonded382)delete draft.allowBonded382;else draft.allowBonded382=true;open(make());},{active:!!draft.allowBonded382})])]:[]),
 ],[button('quota-apply','Appliquer',async()=>{await send({type:'auto-slaughter-policy',config:{...draft}});back();})]);open(make());
}
type AnimalTableKind='animals'|'wildlife';
type TableAnimal=NonNullable<World['wildlife']>['animals'][number];
type AnimalTableView={search:string;filter:string;sort?:PawnTableSort};
const animalTableViews:Record<AnimalTableKind,AnimalTableView>={animals:{search:'',filter:'all'},wildlife:{search:'',filter:'all'}};
let animalTableIdentity='';
const animalSearchText=(value:string)=>value.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase('fr');
const animalTableAgeFormat=new Intl.NumberFormat('fr-FR',{maximumFractionDigits:2});
const animalTableCollator=new Intl.Collator('fr',{numeric:true,sensitivity:'base'});
function animalTableKey(state:NativeUiState):string {
 const world=state.world;return world?`${state.epoch??''}:${registeredMapId(world)??''}:${world.seed}:${world.width}:${world.height}`:'none';
}
function animalTableView(kind:AnimalTableKind):AnimalTableView {
 const key=animalTableKey(latest!);
 if(key!==animalTableIdentity){for(const view of Object.values(animalTableViews))Object.assign(view,{search:'',filter:'all',sort:undefined});animalTableIdentity=key;}
 return animalTableViews[kind];
}
/** Every retained callback re-reads the real scope before exposing or ordering an actor. */
function animalTableGuard<T extends unknown[]>(action:(...args:T)=>void|Promise<unknown>):(...args:T)=>void|Promise<unknown> {
 const key=animalTableKey(latest!),revision=panelSessionRevision;
 return (...args)=>{if(revision!==panelSessionRevision)return;const current=host?.readState?.()??latest;if(!current||animalTableKey(current)!==key||current.busy)return;latest=current;return action(...args);};
}
function tableAnimal(kind:AnimalTableKind,id:number):TableAnimal {
 const world=currentWorld(),animal=currentAnimal(id);
 if(kind==='animals'?(!animal.domestic||animal.state==='dead'):(!!animal.domestic||!knownPosition256(world,animal)))throw Error('Cet animal n’est plus disponible dans cette liste.');
 return animal;
}
function animalTableButton(id:string,label:string,activate:NativeControl['onActivate'],extra:Partial<NativeControl>={}):NativeControl {
 const match=/^(animal|wildlife)-(\d+)-(slaughter|hunt|tame)$/.exec(id);
 if(match){const animalId=Number(match[2]),kind=match[1]==='animal'?'animals':'wildlife',field=match[3]!;
  const current=tableAnimal(kind,animalId),enabled=field==='slaughter'?!!current.domestic?.slaughter:field==='hunt'?!!currentWorld().hunting?.targets.includes(animalId):!!current.taming?.designated;
  extra={...extra,paint:{group:`${kind}-${field}`,value:!enabled,apply:value=>{const animal=tableAnimal(kind,animalId);if(typeof value!=='boolean')return;if(field==='slaughter'){if(value&&slaughterRefusal(currentWorld(),animal))return;return send({type:'slaughter',animalId,enabled:value});}return send({type:field as 'hunt'|'tame',animalId,enabled:value});}}};
 }
 return button(id,label,extra.disabled?()=>{}:animalTableGuard(activate),{...extra,...(extra.paint?{paint:{...extra.paint,apply:animalTableGuard(extra.paint.apply)}}:{})});
}
function animalAreaCell(world:World,animal:TableAnimal,label:string):NativeControl {
 const id=animal.id,current=currentAnimalAreaChoice287(world,animal),selected=current?.kind==='home'?-1:current?.kind==='allowed'?current.areaId:0;
 const apply=animalTableGuard((value:string|number|boolean)=>{tableAnimal('animals',id);const areaId=Number(value);if(!Number.isSafeInteger(areaId)||areaId< -1||areaId>0&&!currentWorld().allowedAreas?.some(a=>a.id===areaId))return;return send({type:'animal-area-assign',animalId:id,choice:areaId===0?null:areaId===-1?{kind:'home'}:{kind:'allowed',areaId}});});
 return {id:`animal-${id}-area`,label,onActivate:()=>{},cells:[{id:0,label:'Sans restriction',color:0xe9d2a9},{id:-1,label:'Zone de foyer',color:0x7fa18b},...(world.allowedAreas??[])].map(a=>animalTableButton(`animal-${id}-area-${a.id}`,a.id===0?'—':a.id===-1?'F':Array.from(a.label)[0]??'…',()=>apply(a.id),{hint:a.label,color:`#${a.color.toString(16).padStart(6,'0')}`,active:selected===a.id,paint:{group:'animal-area',value:a.id,apply}}))};
}
function animalName(kind:AnimalTableKind,animal:TableAnimal,label:string):NativeControl {return animalTableButton(`${kind}-name-${animal.id}`,label,()=>{tableAnimal(kind,animal.id);host?.selectPawn(animal.id);host?.panel(null);},{hint:`Aller à ${label} et fermer le tableau`});}
/** The training, following, master and bond columns of schema 657. */
const animalCells657=():AnimalCells657=>({world:currentWorld,animal:id=>tableAnimal('animals',id),send,button:animalTableButton,fact:animalFact,guard:animalTableGuard});
function animalColumnList657(world:World,animals:readonly TableAnimal[]):AnimalColumn657[] {const c=animalColumns657(world,animals);return [c.pregnant,...c.training,...c.bond,...c.release];}
/** Shift + click on a heading switches every listed animal (PawnColumnWorker.HeaderClicked). */
const animalColumnAll657=(column:AnimalColumn657)=>column.all?async(on:boolean):Promise<void>=>{
 const world=currentWorld(),listed=filteredTableAnimals('animals',world,(world.wildlife?.animals??[]).filter(a=>!!a.domestic&&a.state!=='dead'));
 for(const animal of listed){const order=column.all!(world,animal,on);if(order)await send(order);}
}:undefined;
function animalHeading(kind:AnimalTableKind,key:string,label:string,all?:(on:boolean)=>Promise<void>):{label:string;control:NativeControl} {
 const view=animalTableView(kind),suffix=view.sort?.key===key?(view.sort.descending?' ↓':' ↑'):'';
 const act=(secondary:boolean)=>(gesture?:NativeGesture)=>{if(gesture?.shift)return all?.(!secondary);view.sort=nextPawnTableSort(view.sort,key,secondary);back();};
 return {label:label+suffix,control:animalTableButton(`${kind}-sort-${key}`,label,act(false),{hint:`Trier par ${label.toLocaleLowerCase('fr')} · clic droit : parcourir les sens dans l’autre ordre.${all?' Majuscule + clic : tout cocher ; majuscule + clic droit : tout décocher.':''}`,onSecondary:animalTableGuard(act(true))})};
}
function animalFact(id:string,label:string,hint=label):NativeControl{return button(id,label,()=>{},{disabled:true,readOnly:true,hint});}
function animalTableToolbar(kind:AnimalTableKind):NativeRow[] {
 const view=animalTableView(kind),refresh=()=>back();
 const filters=kind==='animals'?[['all','Tous'],['female','Femelles'],['male','Mâles'],['young','Jeunes'],['slaughter','Abattage demandé'],['haul','Transport demandé'],['ready','Produit prêt']]:[['all','Tous'],['female','Femelles'],['male','Mâles'],['hunt','Chasse désignée'],['tame','Apprivoisement demandé']];
 const select=(suffix:string,label:string,value:string,choices:string[][],write:(value:string)=>void):NativeControl=>animalTableButton(`${kind}-${suffix}`,`${label} : ${choices.find(([key])=>key===value)?.[1]??value}`,()=>{}, {select:{value,options:choices.map(([value,label])=>({value:value!,label:label!})),onChange:animalTableGuard((value:string)=>{if(!choices.some(([key])=>key===value))return;write(value);refresh();})}});
 return [
  {id:`${kind}-search`,label:'Rechercher',region:'navigation',compact:true,presentation:'plain',input:{value:view.search,placeholder:'Nom, espèce ou activité…',maxLength:160,onCommit:animalTableGuard((value:string)=>{view.search=value;refresh();})}},
  {id:`${kind}-filters`,label:'',region:'navigation',compact:true,presentation:'plain',controls:[select('filter','Filtrer',view.filter,filters,value=>{view.filter=value;})]},
 ];
}
function filteredTableAnimals(kind:AnimalTableKind,world:World,animals:TableAnimal[],targets?:ReturnType<typeof autoSlaughterTargets>):TableAnimal[] {
 const view=animalTableView(kind),needle=animalSearchText(view.search.trim()),sort=view.sort?.key??'name';
 const activities=new Map<TableAnimal,string>();
 const activity=(animal:TableAnimal)=>{let value=activities.get(animal);if(value===undefined){value=animalActivity(world,animal,kind==='animals'?targets:undefined);activities.set(animal,value);}return value;};
 const name=(animal:TableAnimal)=>actualAnimalName256(animal)??`${animalSpecies(animal.species).label} ${animal.id}`;
 const filtered=animals.filter(animal=>{
  const filter=view.filter,match=filter==='all'||filter==='female'&&animal.sex==='female'||filter==='male'&&animal.sex==='male'||filter==='young'&&animalLifeStage(animal)!=='adult'||filter==='slaughter'&&!!animal.domestic?.slaughter||filter==='haul'&&readAnimalTraining282(animal,'haul').wanted||filter==='ready'&&!!productKind(animal)&&productFullness(animal)>=1||filter==='hunt'&&!!world.hunting?.targets.includes(animal.id)||filter==='tame'&&!!animal.taming?.designated;
  return match&&(!needle||animalSearchText([name(animal),animalSpecies(animal.species).label,animal.sex==='female'?'Femelle':'Mâle',activity(animal),kind==='animals'?animalAreaLabel(world,animal):'',animal.id].join(' ')).includes(needle));
 });
 const textKeys=new Map<TableAnimal,string>();
 const text=(animal:TableAnimal)=>{let value=textKeys.get(animal);if(value===undefined){value=sort==='sex'?animal.sex:sort==='activity'?activity(animal):sort==='area'?animalAreaLabel(world,animal):name(animal);textKeys.set(animal,value);}return value;};
 const column=kind==='animals'?animalColumnList657(world,animals).find(c=>c.key===sort):undefined,columnValues=new Map(column?filtered.map(a=>[a,column.value(world,a)]):[]);
 const number=(a:TableAnimal):number=>sort==='care'?Object.keys(MEDICAL_CARE).indexOf(a.domestic?.care??'none'):sort==='stage'?['baby','juvenile','adult'].indexOf(animalLifeStage(a)):sort==='slaughter'?Number(!!a.domestic?.slaughter):sort==='sterile'?(a.health?.sterilized556?-1:a.surgery466?.sterilize556?0:1):sort==='hunt'?Number(!!world.hunting?.targets.includes(a.id)):Number(!!a.taming?.designated);
 return filtered.sort((a,b)=>{const left=columnValues.get(a),right=columnValues.get(b),compared=left!==undefined&&right!==undefined?(typeof left==='number'&&typeof right==='number'?left-right:animalTableCollator.compare(String(left),String(right))):['care','stage','sterile','slaughter','hunt','tame'].includes(sort)?number(a)-number(b):sort==='age'?a.ageTicks-b.ageTicks:sort==='product'?productFullness(a)-productFullness(b):sort==='position'?a.z-b.z||a.x-b.x:sort==='harm-rage'?manhunterOnDamageChance348(world,a)-manhunterOnDamageChance348(world,b):sort==='tame-rage'?manhunterOnTameFailChance348(a)-manhunterOnTameFailChance348(b):animalTableCollator.compare(text(a),text(b));return (view.sort?.descending?-compared:compared)||a.id-b.id;});
}
function animalQuotaOverview():void {openLive(animalQuotaOverviewPage);}
function animalQuotaOverviewPage():NativePage {
 const world=currentWorld(),rows:NativeRow[]=[{id:'quotas-headings',label:'Espèce',value:'Total',compact:true,columns:['Adultes ♂','Adultes ♀','Jeunes ♂','Jeunes ♀','Gestantes','Limite','Modifier'].map(label=>({label}))}];
 for(const species of visibleAutoSlaughterSpecies(world)){const counts=autoSlaughterCounts(world,species),config=world.autoSlaughter?.find(row=>row.species===species)??defaultAutoSlaughterConfig(species);
  rows.push({id:`quota-${species}`,label:animalSpecies(species).label,value:String(counts.total),compact:true,presentation:'plain',controls:[...[[counts.males,'males'],[counts.females,'females'],[counts.malesYoung,'males-young'],[counts.femalesYoung,'females-young'],[counts.pregnant,'pregnant'],[config.maxTotal<0?'∞':config.maxTotal,'limit']].map(([value,suffix])=>animalFact(`quota-${species}-${suffix}`,String(value))),animalTableButton(`quota-${species}-edit`,'Quotas',()=>quotaEditor(species))]});
 }
 const page=detailPage('animals-quotas','Abattage automatique',rows);page.layout='table';page.width=1140;return page;
}
function animalsPanel(world:World):NativePage {
 const all=world.wildlife?.animals.filter(animal=>!!animal.domestic&&animal.state!=='dead')??[],targets=autoSlaughterTargets(world),animals=filteredTableAnimals('animals',world,all,targets);
 const extra=animalColumns657(world,all),cells=animalCells657(),heading=(key:string,label:string,all?:(on:boolean)=>Promise<void>)=>animalHeading('animals',key,label,all),headings=(columns:readonly AnimalColumn657[])=>columns.map(column=>heading(column.key,column.label,animalColumnAll657(column)));
 const rows:NativeRow[]=[...animalTableToolbar('animals'),{id:'animals-headings',label:animalHeading('animals','name','Animal').label,labelControl:animalHeading('animals','name','Animal').control,value:animalHeading('animals','activity','Activité').label,valueControl:animalHeading('animals','activity','Activité').control,region:'catalogue',compact:true,columns:[heading('sex','Sexe'),heading('age','Âge'),heading('stage','Maturité'),...headings([extra.pregnant,...extra.training,...extra.bond]),heading('sterile','Stériliser'),heading('slaughter','Abattre'),heading('care','Soins'),...headings(extra.release),heading('area','Zone / enclos'),heading('product','Produit'),{label:'Repérer'},{label:'Dossier'}]}];
 for(const animal of animals){
  const id=animal.id,identity=actualAnimalName256(animal)??`${animalSpecies(animal.species).label} ${id}`,product=productKind(animal),refusal=slaughterRefusal(world,animal),extraCells=(columns:readonly AnimalColumn657[])=>columns.map(column=>column.cell(cells,world,animal,identity));
  const areaValue=animalAreaLabel(world,animal),area=areaValue==='Aucun enclos attribué'?'Sans enclos':areaValue,productLabel=product?`${product==='milk'?'Lait':'Laine'} ${Math.round(100*Math.max(0,Math.min(1,productFullness(animal))))} %`:'—';
  const areaControl=world.schemaVersion>=287&&supportsAnimalAreas287(animal.species)?animalAreaCell(world,animal,area):animalFact(`animal-${id}-area`,area,areaValue);
  // Core PawnColumnWorker_Sterilize: an icon once sterile, else a request that can be cancelled.
  const sterile=animal.health?.sterilized556===true,sterilizeChoice=sterile?undefined:animalSterilizeChoice556(world,animal),sterilizeWanted=!!animal.surgery466?.sterilize556;
  const sterileControl=sterile?animalFact(`animal-${id}-sterile`,'Stérile','Déjà stérilisé'):!sterilizeChoice?animalFact(`animal-${id}-sterile-unavailable`,'—'):animalTableButton(`animal-${id}-sterilize`,sterilizeWanted?'Annuler':'Stériliser',()=>{const current=tableAnimal('animals',id);if(current.surgery466?.sterilize556)return send({type:'animal-surgery466',animalId:id});const choice=animalSterilizeChoice556(currentWorld(),current);if(!choice||choice.reason)return;return send({type:'animal-surgery466',animalId:id,operation:choice.operation});},{active:sterilizeWanted,disabled:!!sterilizeChoice.reason&&!sterilizeWanted,hint:sterilizeWanted?`Annuler la stérilisation de ${identity}`:sterilizeChoice.reason??`Stériliser ${identity} : plus d’accouplement, de gestation ni de ponte`});
  const careControl=nativeMedicalCare(`animal-${id}-care`,animal.domestic!.care,animalTableGuard(care=>{tableAnimal('animals',id);return send({type:'animal-care-policy',animalId:id,care});}),false,'animal-care');
  const controls=[animalFact(`animal-${id}-sex`,animal.sex==='female'?'F':'M',animal.sex==='female'?'Femelle':'Mâle'),animalFact(`animal-${id}-age`,`${animalTableAgeFormat.format(animal.ageTicks/(TICKS_PER_DAY*60))} an`),animalFact(`animal-${id}-stage`,stageLabels[animalLifeStage(animal)]),...extraCells([extra.pregnant,...extra.training,...extra.bond]),sterileControl,
   animalTableButton(`animal-${id}-slaughter`,animal.domestic!.slaughter?'Annuler l’abattage':'Désigner pour abattage',()=>{const current=tableAnimal('animals',id);return send({type:'slaughter',animalId:id,enabled:!current.domestic!.slaughter});},{glyph:animal.domestic!.slaughter?'allow':'forbid',active:!!animal.domestic!.slaughter,disabled:!!refusal&&!animal.domestic!.slaughter,hint:refusal??`Abattage manuel de ${identity}`}),careControl,...extraCells(extra.release),areaControl,animalFact(`animal-${id}-product`,productLabel),
   animalTableButton(`animal-${id}-locate`,'Repérer',()=>{tableAnimal('animals',id);host?.selectPawn(id);}),animalTableButton(`animal-${id}-details`,'Dossier',()=>{tableAnimal('animals',id);animalDetails(id);})];
  const activity=animalActivity(world,animal,targets);
  rows.push({id:`animal-${id}`,label:identity,labelControl:animalName('animals',animal,identity),value:activity,region:'catalogue',compact:true,presentation:'plain',controls});
 }
 if(!animals.length)rows.push({id:'animals-empty',label:all.length?'Aucun animal ne correspond à la recherche et au filtre.':'Aucun animal domestique.',region:'catalogue',presentation:'plain'});
 return {id:'animals',title:`Animaux · ${animals.length} / ${all.length}`,layout:'table',contentKey:JSON.stringify([animalTableKey(latest!),animalTableView('animals')]),rows,width:1730,actions:world.schemaVersion>=228?[animalTableButton('animals-quotas-open','Abattage automatique',animalQuotaOverview)]:undefined,onClose:()=>void host?.panel(null)};
}
function wildlifePanel(state:NativeUiState,world:World):NativePage {
 const all=world.wildlife?.animals.filter(animal=>!animal.domestic&&knownPosition256(world,animal))??[],animals=filteredTableAnimals('wildlife',world,all);
 const rows:NativeRow[]=[...animalTableToolbar('wildlife')];
 if(!world.wildlife)rows.push({...row('wildlife-enable','Partie historique',undefined,'Introduire la faune adopte le circuit existant.',[animalTableButton('enable-wildlife','Introduire la faune',()=>send({type:'enable-wildlife'}))]),region:'navigation',presentation:'plain'});
 // Schema 348: Core's ManhunterOnDamageChance and ManhunterOnTameFailChance
 // columns, beside Hunt and Tame, now that the simulation draws both chances.
 const revenge=isManhunterRevengeSchema348(world.schemaVersion);
 rows.push({id:'wildlife-headings',label:animalHeading('wildlife','name','Animal').label,labelControl:animalHeading('wildlife','name','Animal').control,value:animalHeading('wildlife','activity','Activité').label,valueControl:animalHeading('wildlife','activity','Activité').control,region:'catalogue',compact:true,columns:['Sexe','Âge','Position','Chasse',...(revenge?['Rage si blessé']:[]),'Apprivoiser',...(revenge?['Rage si raté']:[]),'Repérer','Tirer','Mêlée'].map(label=>{const key:Record<string,string>={'Sexe':'sex','Âge':'age','Position':'position','Chasse':'hunt','Rage si blessé':'harm-rage','Apprivoiser':'tame','Rage si raté':'tame-rage'};return key[label]?animalHeading('wildlife',key[label]!,label):{label};})});
 for(const animal of animals){
  const id=animal.id,hunted=world.hunting?.targets.includes(id)??false,drafted=state.selectedPawnIds.length>0&&state.selectedPawnIds.every(id=>world.pawns.some(pawn=>pawn.id===id&&isColonist(pawn)&&!pawn.prisoner&&pawn.draft&&pawn.state!=='dead'&&pawn.state!=='downed'));
  const combat=async(type:'shoot'|'melee',gesture?:NativeGesture)=>{
   const current=host?.readState?.()??latest!,fresh=current.world!;tableAnimal('wildlife',id);
   if(!current.selectedPawnIds.length||!current.selectedPawnIds.every(id=>fresh.pawns.some(pawn=>pawn.id===id&&isColonist(pawn)&&!pawn.prisoner&&pawn.draft&&pawn.state!=='dead'&&pawn.state!=='downed')))return;
   for(const order of personalOrderCommands378(fresh,{type,pawnIds:[...current.selectedPawnIds],targetId:id},!!gesture?.shift))await send(order);
  };
  const controls=[animalFact(`wildlife-${id}-sex`,animal.sex==='female'?'Femelle':'Mâle'),animalFact(`wildlife-${id}-age`,`${animalTableAgeFormat.format(animal.ageTicks/(TICKS_PER_DAY*60))} an`),animalFact(`wildlife-${id}-position`,`${animal.x}, ${animal.z}`),
   animalTableButton(`wildlife-${id}-hunt`,hunted?'Annuler la chasse':'Désigner pour chasse',()=>{tableAnimal('wildlife',id);return send({type:'hunt',animalId:id,enabled:!currentWorld().hunting?.targets.includes(id)});},{glyph:hunted?'allow':'forbid',active:hunted,disabled:animal.state==='dead'}),
   ...(revenge?[revengeFact(`wildlife-${id}-harm-rage`,manhunterOnDamageChance348(world,animal),'blessé')]:[]),
   canTameSpecies(animal.species,world.schemaVersion)?animalTableButton(`wildlife-${id}-tame`,animal.taming?.designated?'Annuler l’apprivoisement':'Demander l’apprivoisement',()=>{const current=tableAnimal('wildlife',id);return send({type:'tame',animalId:id,enabled:!current.taming?.designated});},{glyph:animal.taming?.designated?'allow':'forbid',active:!!animal.taming?.designated,disabled:animal.state==='dead'}):animalFact(`wildlife-${id}-tame-unavailable`,'—'),
   ...(revenge?[revengeFact(`wildlife-${id}-tame-rage`,manhunterOnTameFailChance348(animal),'raté')]:[]),
   animalTableButton(`wildlife-${id}-focus`,'Repérer',()=>{tableAnimal('wildlife',id);host?.selectPawn(id);}),animalTableButton(`wildlife-${id}-shoot`,'Tirer',gesture=>combat('shoot',gesture),{disabled:!drafted||animal.state==='dead'}),animalTableButton(`wildlife-${id}-melee`,'Mêlée',gesture=>combat('melee',gesture),{disabled:!drafted||animal.state==='dead'})];
  rows.push({id:`wildlife-${id}`,label:actualAnimalName256(animal)??`${animalSpecies(animal.species).label} ${id}`,labelControl:animalName('wildlife',animal,actualAnimalName256(animal)??`${animalSpecies(animal.species).label} ${id}`),value:animalActivity(world,animal),region:'catalogue',compact:true,presentation:'plain',controls});
 }
 if(world.wildlife&&!animals.length)rows.push({id:'wildlife-empty',label:all.length?'Aucun animal ne correspond à la recherche et au filtre.':'Aucun animal sauvage connu.',region:'catalogue',presentation:'plain'});
 return {id:'wildlife',title:`Faune · ${animals.length} / ${all.length}`,subtitle:'Les ordres de combat utilisent les colons mobilisés sélectionnés.',layout:'table',contentKey:JSON.stringify([animalTableKey(latest!),animalTableView('wildlife')]),rows,width:revenge?1480:1280,onClose:()=>void host?.panel(null)};
}
/** A Core percentage cell ('—' for zero) with the rule that uses it. */
function revengeFact(id:string,chance:number,cause:'blessé'|'raté'):NativeControl {
 const label=chance>0?`${Math.round(chance*100)} %`:'—';
 return animalFact(id,label,cause==='blessé'
  ?`Chance de rage quand on le blesse : ${label} (espèce × difficulté). Elle est tirée à chaque coup reçu, triplée puis réduite par la discrétion de chasse de l’agresseur (compétences Tir et Animaux).`
  :`Chance de rage quand un apprivoisement échoue : ${label}.`);
}
type NarrativeSource=World|NonNullable<NativeUiState['campaign']>;
type QuestTab='available'|'active'|'history';
interface QuestDossier {id:string;tab:QuestTab;kind:string;rows:NativeRow[];auxiliary?:boolean}
const narrativeView={identity:'',historySearch:'',historyAll:false,historyPinnedOnly:false,
 historyTab:'messages' as 'messages'|'graph'|'stats'|'tales',historySeries:0,historySelected:undefined as string|undefined,historyShowLetters:true,historyShowMessages:true,
 questTab:undefined as QuestTab|undefined,questSelected:undefined as string|undefined,questSearch:'',questSelectionExplicit:false,tradeChoices:new Map<number,number>()};
function narrativeIdentity(state:NativeUiState):string {
 const world=state.world,campaign=state.campaign;
 return world?['local',state.epoch,registeredMapId(world),world.seed,world.width,world.height].join(':'):campaign?['campaign',state.epoch,campaign.campaignSeed,campaign.activeMapId].join(':'):'none';
}
function syncNarrativeView(state:NativeUiState):void {
 const identity=narrativeIdentity(state);if(identity===narrativeView.identity)return;
 narrativeView.identity=identity;narrativeView.historySearch='';narrativeView.historyAll=false;narrativeView.historyPinnedOnly=false;
 narrativeView.historyTab='messages';narrativeView.historySelected=undefined;narrativeView.historyShowLetters=true;narrativeView.historyShowMessages=true;
 narrativeView.questTab=undefined;narrativeView.questSelected=undefined;narrativeView.questSearch='';narrativeView.questSelectionExplicit=false;narrativeView.tradeChoices.clear();
}
/** View navigation and retained buttons borrow the current scope, never a captured World. */
function narrativeGuard<T extends unknown[]>(action:(state:NativeUiState,...args:T)=>void|Promise<unknown>):(...args:T)=>void|Promise<unknown> {
 const identity=narrativeIdentity(latest!),revision=panelSessionRevision;
 return (...args)=>{if(revision!==panelSessionRevision)return;const current=host?.readState?.()??latest;if(!current||current.busy||narrativeIdentity(current)!==identity)return;latest=current;return action(current,...args);};
}
function narrativeButton(id:string,label:string,activate:(state:NativeUiState)=>void|Promise<unknown>,extra:Partial<NativeControl>={}):NativeControl {
 return button(id,label,extra.disabled?()=>{}:narrativeGuard(activate),extra);
}
const narrativeHeading=(id:string,label:string):NativeRow=>({id,label,emphasis:'heading',presentation:'plain',compact:true});
const narrativeFact=(id:string,label:string,value?:string,detail?:string):NativeRow=>({...row(id,label,value,detail),presentation:'plain',compact:true});
function questDuration(ticks:number,elapsed=false):string {
 const exact=Math.max(0,ticks)*1440/TICKS_PER_DAY,minutes=elapsed?Math.floor(exact):Math.ceil(exact);
 if(minutes<60)return String(minutes)+' min';
 const hours=Math.floor(minutes/60),rest=minutes%60;return String(hours)+' h'+(rest?' '+rest+' min':'');
}
const questAgo=(ticks:number):string=>ticks<=0||questDuration(ticks,true)==='0 min'?'à l’instant':'il y a '+questDuration(ticks,true);
function joinerQuestTiming(quest:JoinerQuest,world:World):string {
 if(quest.status==='offered')return 'Répondre sous '+questDuration(quest.expiresAt-world.tick)+'. Après acceptation : arrivée dans '+questDuration(quest.joinDelay)+', poursuite dans '+questDuration(quest.raidDelay)+'. Une bordure bloquée peut retarder ces entrées.';
 if(quest.status==='accepted'){
  if(quest.raidGroupId!==undefined)return 'La poursuite est apparue. Conclusion dans '+questDuration((quest.raidAt??world.tick)+60-world.tick)+'. Le combat peut continuer après la conclusion du dossier.';
  if(quest.arrivedAt!==undefined){const due=Math.max((quest.acceptedAt??world.tick)+quest.raidDelay,quest.arrivedAt+quest.raidDelay-quest.joinDelay);return world.tick<due?'Personne arrivée. Poursuite prévue dans '+questDuration(due-world.tick)+'.':'Personne arrivée. La poursuite attend une bordure libre ou la fin de l’attaque en cours.';}
  const due=(quest.acceptedAt??world.tick)+quest.joinDelay;return world.tick<due?'Arrivée attendue dans '+questDuration(due-world.tick)+'.':'Arrivée attendue : une bordure libre manque encore.';
 }
 return (quest.status==='concluded'?'Conclusion neutre ; le combat et les blessés peuvent rester présents. ':quest.status==='refused'?'Refus sans pénalité. ':'Expiration sans pénalité. ')+questAgo(world.tick-(quest.endedAt??quest.offeredAt))+'.';
}
function tradeDurationCore(core:number):string {
 const minutes=Math.ceil(Math.max(0,core)*1440/60000),days=Math.floor(minutes/1440),hours=Math.floor(minutes%1440/60),rest=minutes%60;
 return days?String(days)+' j'+(hours?' '+hours+' h':''):hours?String(hours)+' h'+(rest?' '+rest+' min':''):String(minutes)+' min';
}
function tradeRequestAvailable(source:NarrativeSource,request:TradeRequest284):boolean {
 const settlement=source.worldFactions?.settlements.find(s=>s.id===request.settlementId);
 if(request.status!=='offered'||source.tick*10>=request.offerExpiresAtCore||request.destinationLost||!source.worldFactions||!settlement||settlement.factionId!==request.factionId||settlement.tile!==request.tile)return false;
 const access=worldSettlementAccess256(source.worldFactions,request.settlementId);return !!access.ok&&!!access.canTrade;
}
function freshTradeRequest(state:NativeUiState,id:number):{source:NarrativeSource;request:TradeRequest284}|undefined {
 const source=state.world??state.campaign,request=source?.tradeRequests284?.entries.find(request=>request.id===id);return source&&request?{source,request}:undefined;
}
/** Schema 611: a bandit camp offer still open to acceptance in this state. */
function freshBanditOffer611(state:NativeUiState,id:number):BanditCampOffer611|undefined {
 const source=state.world??state.campaign,offer=source?.worldSites263?.offers611?.find(entry=>entry.id===id);
 return source&&offer&&banditOfferAvailable611(offer,source.tick*10)?offer:undefined;
}
/** Schema 580: an imported Core quest's own description, shown like the
 * closed quests' text; Elsewhere's facts follow it. */
const sourceQuestRows580=(id:string,quest:SourceQuest580|undefined):NativeRow[]=>quest?.body?[narrativeFact(id+'-description',quest.body)]:[];
const tradeRewardText=(option:TradeRequest284['options'][number]):string=>[...option.original.map(p=>String(p.quantity)+' '+ITEM_DEFINITIONS[p.item].label+(p.quality?' ('+QUALITY_LABELS[p.quality]+')':'')),option.goodwill?'Relations +'+option.goodwill:''].filter(Boolean).join(' · ');
/** Core MainTabWindow_History, Messages tab (schema 352): the archived
 * letters and pinned journal lines, newest first. Pinning keeps an entry
 * beyond the 200 most recent unpinned ones (Archive.MaxNonPinnedArchivables). */
function letterArchiveRows(source:NarrativeSource):NativeRow[] {
 const state=source.letters352,archive=state?.archive??[],pinned=new Set(state?.pinned??[]),stacked=new Set(state?.stack??[]);
 const needle=colonistSearchText(narrativeView.historySearch.trim()),kept=archive.filter(entry=>{
  const letter='cls'in entry;
  return (letter?narrativeView.historyShowLetters:narrativeView.historyShowMessages)&&(!narrativeView.historyPinnedOnly||pinned.has(entry.id))
    &&(!needle||colonistSearchText(letter?entry.title+' '+entry.text:entry.message).includes(needle));
 });
 const ordered=[...kept].reverse(),shown=narrativeView.historyAll?ordered:ordered.slice(0,30);
 const rows:NativeRow[]=[narrativeHeading('history-letters-heading','Lettres archivées'),
  narrativeFact('history-letters-count','Archive',`${archive.length} entrée${archive.length===1?'':'s'} · ${pinned.size} épinglée${pinned.size===1?'':'s'}`,
   'Les 200 entrées non épinglées les plus récentes sont gardées ; une lettre encore dans la pile n’est jamais retirée.')];
 for(const entry of shown){
  const letter='cls'in entry,pin=pinned.has(entry.id);
  const controls=[...letter?[narrativeButton(`archive-open-${entry.id}`,'Ouvrir',()=>host?.openLetter352?.(entry.id),{icon:'history-letter',color:LETTER_CLASSES_352[entry.cls].color,hint:'Ouvrir la lettre complète'})]:[],
   narrativeButton(`archive-pin-${entry.id}`,pin?'Désépingler':'Épingler',async()=>{await host?.command({type:'archive-pin',id:entry.id,pinned:!pin});back();},{icon:'history-pin',active:pin,hint:pin?'Retirer l’épingle : l’entrée pourra quitter l’archive avec le temps.':'Garder cette entrée dans l’archive.'})];
  rows.push({...narrativeFact(`archive-${entry.id}`,'Jour '+(1+Math.floor(entry.tick/TICKS_PER_DAY)),letter?entry.title:entry.message,
   letter?LETTER_CLASSES_352[entry.cls].label+(stacked.has(entry.id)?' · dans la pile':''):entry.source407?.messageDef?CORE_MESSAGES_407[entry.source407.messageDef]:entry.source407?'Message archivé':'Ligne du journal épinglée'),labelWidth:90,controls,
   historyEntry:{kind:letter?'letter':'journal',body:letter?entry.text:entry.message,...!letter?{icon:journalPictogram({tick:entry.tick,type:entry.journal,message:entry.message})}:{},...letter?{color:LETTER_CLASSES_352[entry.cls].color}:{}}});
 }
 if(!shown.length)rows.push(narrativeFact('history-letters-empty',narrativeView.historyPinnedOnly?'Aucune entrée épinglée.':'Aucune lettre reçue.'));
 return rows;
}
function historyEconomyRows(state:NativeUiState):NativeRow[] {
 const rows:NativeRow[]=[];
 if(state.world){
  const economy=state.world.economy;rows.push(narrativeHeading('history-economy-heading','Patrimoine de la colonie'));
  if(economy){
   const wealth=economy.wealth,expect=expectationForWealth(wealth.knownTotal),missing=(wealth.unpricedPileIds?.length??0)+(wealth.unpricedPackedIds?.length??0)+(wealth.unpricedStructureIds?.length??0);
   rows.push(narrativeFact('economy-total','Patrimoine évalué',money(wealth.knownTotal)+(wealth.complete?'':' au minimum')),
    narrativeFact('economy-items','Objets',money(wealth.items)),narrativeFact('economy-buildings','Bâtiments',money(wealth.structures)),narrativeFact('economy-floors','Sols',money(wealth.floors)),
    narrativeFact('economy-expectations','Attentes',expect.label+' ('+signed(expect.moodOffset)+' humeur)'+(wealth.complete?'':' · palier provisoire')),
    narrativeFact('economy-coverage','Couverture',wealth.complete?'Complète':'Valeurs manquantes',String(wealth.unpricedPawnIds.length)+(wealth.unpricedPawnIds.length===1?' personne':' personnes')+' et '+missing+' autres biens non évalués.'),
    narrativeFact('economy-sample','Dernier relevé','Jour '+(1+Math.floor(economy.sampledAt/TICKS_PER_DAY)),'Montants du dernier relevé. Les attentes sont provisoires si des valeurs manquent.'));
  }else rows.push({...row('economy-adopt','Patrimoine',undefined,'Cette partie conserve ses règles historiques. Activer le suivi part des biens présents, sans inventer les relevés passés.',[narrativeButton('economy-enable','Activer le suivi économique',current=>{if(current.world&&!current.world.economy)return send({type:'adopt-economy'});})]),presentation:'plain'});
 }else rows.push(narrativeFact('history-economy-off-map','Aucune colonie locale sélectionnée.'));
 return rows;
}
function historyPanel(state:NativeUiState):NativePage {
 syncNarrativeView(state);
 const source=state.world??state.campaign,tab=narrativeView.historyTab,narratives=tab==='tales',rows:NativeRow[]=[
  {id:'history-tabs',label:'',region:'toolbar',controlStyle:'tab',controls:([['graph','Graphiques'],['messages','Messages'],['stats','Statistiques'],['tales','Récits']] as const).filter(([kind])=>kind!=='tales'||Number(source?.schemaVersion)>=407).map(([kind,label])=>
   narrativeButton('history-tab-'+kind,label,()=>{narrativeView.historyTab=kind;back();},{active:kind===tab}))},
 ];
 const close=()=>void host?.panel(null);
 if(tab!=='messages'&&tab!=='tales'){
  const series=source?.history407?.series??[],recorded=tab==='graph'?series[narrativeView.historySeries%series.length]:undefined;
  const economy=state.world?.economy;
  if(recorded){
   const def=HISTORY_SERIES_407[recorded.def];
   rows.push({id:'history-series-controls',label:'Courbe historique',region:'details',controls:[
     narrativeButton('history-series-next','Courbe suivante',()=>{narrativeView.historySeries=(narrativeView.historySeries+1)%series.length;back();}),
   ]});
   rows.push({id:'history-recorded-graph',label:def.label,region:'details',historyGraph:{sample:`${recorded.values.length} relevés · intervalle ${def.interval/60000} j`,total:recorded.values.at(-1)!,complete:true,bars:[],plot:recordedPlot407(recorded)}});
  }else if(tab==='graph'&&economy){
   const wealth=economy.wealth;
   rows.push({id:'history-wealth-graph',label:'Patrimoine actuel',region:'details',
    historyGraph:{sample:'Jour '+(1+Math.floor(economy.sampledAt/TICKS_PER_DAY))+' · dernier relevé',total:wealth.knownTotal,complete:wealth.complete,
      bars:[{label:'Objets',value:wealth.items,color:'#9db77e'},{label:'Bâtiments',value:wealth.structures,color:'#c2ab82'},{label:'Sols',value:wealth.floors,color:'#94b5c1'},{label:'Personnes évaluées',value:wealth.pawnsKnown,color:'#dcb267'}]},
    hint:'La simulation garde le dernier relevé du patrimoine, pas une série historique. Aucune courbe passée n’est inventée.'});
  }else rows.push(...historyEconomyRows(state).map(row=>({...row,region:'details' as const})));
  return {id:'history',title:'Historique',layout:'history',historyMode:tab,width:NATIVE_HISTORY.width,height:NATIVE_HISTORY.height,
   contentKey:JSON.stringify([narrativeIdentity(state),tab,recorded?.def,recorded?.values.length]),rows,onClose:close};
 }
 const messages:NativeRow[]=[];
 const letters352=!narratives&&!!source&&isSchema352OrLater(source.schemaVersion);
 if(narratives&&source?.history407){
  const history=source.history407,needle=colonistSearchText(narrativeView.historySearch.trim());
  const found=narrativeEntries407(history).filter(entry=>!needle||colonistSearchText(entry.title+' '+entry.body).includes(needle));
  for(const entry of (narrativeView.historyAll?found:found.slice(0,30))){
   const day=1+Math.floor((entry.date-history.startAbsCore)/60000),date=day<1?'Avant la fondation':`Jour ${day}`;
   messages.push({...narrativeFact(entry.id,date,entry.title),labelWidth:100,historyEntry:{kind:'journal',body:entry.body?`${entry.title}\n${entry.body}`:entry.title}});
  }
 }
 if(letters352&&(narrativeView.historyShowLetters||narrativeView.historyShowMessages))messages.push(...letterArchiveRows(source!));
 // Journal lines already copied into the archive by a pin.
 const archived=letters352?source!.letters352:undefined,pinnedLines=new Set<string>();
 for(const entry of archived?.archive??[])if(!('cls'in entry)&&archived!.pinned.includes(entry.id))pinnedLines.add(`${entry.tick}|${entry.journal}|${entry.message}`);
 const events=narratives?[]:source?.events??[],needle=narrativeView.historySearch.trim().normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase('fr'),matches:number[]=[];
 for(let i=events.length-1;i>=0;i--)if(!needle||events[i]!.message.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase('fr').includes(needle))matches.push(i);
 const shown=!narratives&&narrativeView.historyShowMessages?(narrativeView.historyAll?matches:matches.slice(0,30)):[];
 rows.push({id:'history-search',label:'',region:'toolbar',hint:'Rechercher dans le titre, la lettre et le journal',input:{value:narrativeView.historySearch,placeholder:'Rechercher…',maxLength:160,onCommit:narrativeGuard((_current,value:string)=>{narrativeView.historySearch=value;narrativeView.historySelected=undefined;back();})}},
   ...!narratives?[{id:'history-filters',label:'',region:'toolbar',controlStyle:'button' as const,controls:[
     narrativeButton('history-filter-letters','Lettres',()=>{narrativeView.historyShowLetters=!narrativeView.historyShowLetters;narrativeView.historySelected=undefined;back();},{active:narrativeView.historyShowLetters}),
     narrativeButton('history-filter-messages','Messages',()=>{narrativeView.historyShowMessages=!narrativeView.historyShowMessages;narrativeView.historySelected=undefined;back();},{active:narrativeView.historyShowMessages}),
   ]} as NativeRow]:[]);
 if(!narratives&&narrativeView.historyShowMessages)messages.push(narrativeHeading('history-journal-heading','Journal de la colonie'),
  narrativeFact('history-count','Événements',shown.length+' / '+matches.length+(needle?' correspondants':'')+' · '+events.length+' au total'));
 for(const index of shown){const event=events[index]!,pinned=pinnedLines.has(`${event.tick}|${event.type}|${event.message}`);
  messages.push({...narrativeFact('event-'+index,'Jour '+(1+Math.floor(event.tick/TICKS_PER_DAY)),event.message),labelWidth:90,
   historyEntry:{kind:'journal',body:event.message,icon:journalPictogram(event)},...letters352?{controls:[narrativeButton(`event-pin-${index}`,pinned?'Épinglée':'Épingler',async()=>{await host?.command({type:'journal-pin',tick:event.tick,journal:event.type,message:event.message});back();},{icon:'history-pin',active:pinned,disabled:pinned,hint:'Copier cette ligne dans l’archive des lettres, où elle reste.'})]}:{}});}
 if(!narratives&&narrativeView.historyShowMessages&&!shown.length)messages.push(narrativeFact('history-empty',events.length?'Aucun événement ne correspond à la recherche.':'Aucun événement consigné.'));
 const selected=messages.find(row=>row.historyEntry&&row.id===narrativeView.historySelected)??messages.find(row=>row.historyEntry);
 narrativeView.historySelected=selected?.id;
 for(const message of messages){
  message.region='navigation';
  if(message.historyEntry)(message.controls??=[]).push(narrativeButton('history-select-'+message.id,message.value??message.label,
   ()=>{narrativeView.historySelected=message.id;back();},{active:selected?.id===message.id,hint:message.historyEntry.body,presentation:'history-row'}));
  rows.push(message);
 }
 if(selected){
  rows.push({...narrativeHeading('history-selected-date',selected.label+(selected.detail?' · '+selected.detail:'')),region:'details'});
  if(selected.historyEntry!.kind==='letter')rows.push({...narrativeFact('history-selected-title',selected.value??selected.label),region:'details'});
  rows.push({...narrativeFact('history-selected-body',selected.historyEntry!.body),region:'details'});
  const open=selected.controls?.find(control=>control.id.startsWith('archive-open-'));
  if(open)rows.push({...row('history-selected-open','',undefined,undefined,[{...open,id:'history-detail-open',label:'Ouvrir la lettre',icon:'history-letter'}]),region:'details'});
 }else rows.push({...narrativeFact('history-selected-empty',narratives?'Aucun récit sélectionné.':'Aucun message sélectionné.'),region:'details'});
 const navigationKey=JSON.stringify([narrativeIdentity(state),tab,narrativeView.historySearch,narrativeView.historyAll,narrativeView.historyPinnedOnly,narrativeView.historyShowLetters,narrativeView.historyShowMessages]);
 return {id:'history',title:'Historique',layout:'history',historyMode:'messages',width:NATIVE_HISTORY.width,height:NATIVE_HISTORY.height,navigationKey,contentKey:JSON.stringify([navigationKey,selected?.id]),rows,actions:[
  ...letters352?[narrativeButton('history-pinned-only',narrativeView.historyPinnedOnly?'Toute l’archive':'Épinglées seulement',()=>{narrativeView.historyPinnedOnly=!narrativeView.historyPinnedOnly;back();})]:[],
  ...narratives?[]:[narrativeButton('history-range',narrativeView.historyAll?'30 derniers événements':'Tout le journal',()=>{narrativeView.historyAll=!narrativeView.historyAll;back();},{hint:'Le journal complet reste conservé. Cette commande change uniquement son affichage.'})],
 ],onClose:close};
}

function policyList(kind:'food'|'apparel'|'drug'|'reading'):void {
 openLive(()=>{
  const world=currentWorld();
  const title=kind==='food'?'Régimes alimentaires':kind==='apparel'?'Politiques de tenue':kind==='reading'?'Politiques de lecture':'Politiques de drogues';
  const controls=kind==='food'?[colonistTableControl('food-new','Nouveau régime',()=>inputPage('new-food','Nouveau régime','Nouveau régime',colonistTableGuard((name:string)=>send({type:'food-policy-create',name})))),...world.foodPolicies.map(policy=>colonistTableControl(`food-edit-${policy.id}`,policy.name,()=>foodEditor(policy.id)))]
   :kind==='apparel'?(world.apparelPolicies??[]).map(policy=>colonistTableControl(`apparel-edit-${policy.id}`,policy.label,()=>apparelEditor(policy.id)))
   :kind==='reading'?[colonistTableControl('reading-new','Nouvelle politique',()=>send({type:'reading-policy-create-560'})),...effectiveReadingPolicies560(world).map(policy=>colonistTableControl(`reading-edit-${policy.id}`,policy.label,()=>readingEditor(policy.id)))]
   :[colonistTableControl('drug-new','Nouvelle politique',()=>inputPage('new-drug','Nouvelle politique','Nouvelle politique',colonistTableGuard((name:string)=>send({type:'drug-policy-create',name})))),...effectiveDrugPolicies265(world).map(policy=>colonistTableControl(`drug-edit-${policy.id}`,policy.name,()=>drugEditor(policy.id)))];
  return pausedDetail(detailPage(`assign-${kind}-policies`,title,[row(`manage-${kind}`,title,undefined,undefined,controls)]));
 });
}
function foodEditor(id:number):void {
 const policy=currentWorld().foodPolicies.find(p=>p.id===id);if(!policy)throw Error('Ce régime n’existe plus.');
 let name=policy.name;const allowed=new Set(policy.allowed);
 const make=():NativePage=>pausedDetail(detailPage(`food-policy-${id}`,policy.name,[
  {id:'food-name',label:'Nom du régime',input:{value:name,maxLength:60,onCommit:value=>{name=value;}}},
  row('food-users','Utilisateurs présents',currentWorld().pawns.filter(p=>p.foodPolicyId===id).map(p=>p.name).join(', ')||'Aucun','Modifier ce régime partagé affecte toutes les personnes qui l’utilisent.'),
  row('food-policies','',undefined,undefined,[button('food-policies-open','Tous les régimes',()=>policyList('food'))]),
  row('food-all','Aliments',undefined,undefined,[button('food-allow-all','Tout autoriser',()=>{for(const item of FOOD_ITEMS)allowed.add(item);open(make());}),button('food-deny-all','Tout interdire',()=>{allowed.clear();open(make());})]),
  ...FOOD_ITEMS.map(item=>{
   const apply=(value:string|number|boolean)=>{if(value===true)allowed.add(item);else allowed.delete(item);open(make());};
   const active=allowed.has(item);
   return row(`food-${item}`,ITEM_DEFINITIONS[item].label,undefined,undefined,[button(`food-${item}-toggle`,active?'Autorisé':'Interdit',()=>apply(!active),{active,paint:{group:'food-allowed',value:!active,apply}})]);
  }),
 ],[button('food-apply','Appliquer',async()=>{await send({type:'food-policy-update',policyId:id,name,allowed:[...allowed]});back();}),button('food-copy','Dupliquer',()=>inputPage(`food-copy-${id}`,'Dupliquer le régime',`${policy.name} copie`,value=>send({type:'food-policy-create',name:value,copyFromId:id}))),button('food-delete','Supprimer',()=>confirm(`food-delete-${id}`,'Supprimer ce régime ?',`La commande vérifie les utilisateurs et le régime de remplacement.`,()=>send({type:'food-policy-delete',policyId:id})))]),'food-apply');
 open(make());
}
function drugEditor(id:number):void {
 const policy=effectiveDrugPolicies265(currentWorld()).find(p=>p.id===id);if(!policy)throw Error('Cette politique n’existe plus.');
 let name=policy.name,beer:BeerPolicy265={...policy.beer};
 const withCoreDrugs=currentWorld().schemaVersion>=395;
 const availableDrugs=CORE_DRUG_ITEMS_395.filter(item=>coreDrugInVersion395(item,currentWorld().schemaVersion));
 let selectedCoreDrug:CoreDrug395='go-juice';
 const coreDrugs395=Object.fromEntries(availableDrugs.map(item=>[item,{...coreDrugPolicyOf395(policy,item)}])) as Record<CoreDrug395,BeerPolicy265>;
 const withAmbrosia=currentWorld().schemaVersion>=383;let ambrosia:BeerPolicy265={...ambrosiaPolicyOf383(policy)};
 const withPenoxycyline=isPenoxycyline337(currentWorld().schemaVersion);let penoxycyline:PenoxycylinePolicy337={...penoxycylinePolicyOf337(policy)};
 const penoxycylineNumbers:readonly [keyof Pick<PenoxycylinePolicy337,'daysFrequency'|'onlyIfMoodBelow'|'onlyIfJoyBelow'>,string,number,number,number][]=[['daysFrequency','Pénoxycyline : fréquence en jours',1,.1,25],['onlyIfMoodBelow','Pénoxycyline : seulement si humeur inférieure (%)',100,1,100],['onlyIfJoyBelow','Pénoxycyline : seulement si loisir inférieur (%)',100,1,100]];
 const booleans:readonly [keyof Pick<BeerPolicy265,'allowedForAddiction'|'allowedForJoy'|'allowScheduled'>,string][]=[['allowedForAddiction','Autoriser pour dépendance'],['allowedForJoy','Autoriser pour loisir'],['allowScheduled','Prise programmée']];
 const numbers:readonly [keyof Pick<BeerPolicy265,'daysFrequency'|'onlyIfMoodBelow'|'onlyIfJoyBelow'|'takeToInventory'>,string,number,number,number][]=[['daysFrequency','Fréquence en jours',1,.1,25],['onlyIfMoodBelow','Seulement si humeur inférieure (%)',100,1,100],['onlyIfJoyBelow','Seulement si loisir inférieur (%)',100,1,100],['takeToInventory','Quantité dans l’inventaire',1,0,3]];
 const make=():NativePage=>pausedDetail(detailPage(`drug-policy-${id}`,policy.name,[
  {id:'drug-name',label:'Nom',input:{value:name,maxLength:60,onCommit:value=>{name=value;}}},row('drug-policies','',undefined,undefined,[button('drug-policies-open','Toutes les politiques',()=>policyList('drug'))]),
  row('drug-item','Substance','Bière','Les effets passent par une consommation physique ; ce réglage ne donne aucun objet.'),
  ...booleans.map(([key,label])=>row(`drug-${key}`,label,undefined,undefined,[button(`drug-${key}-toggle`,beer[key]?'Oui':'Non',()=>{beer={...beer,[key]:!beer[key]};open(make());},{active:beer[key]})])),
  ...numbers.map(([key,label,scale,min,max]):NativeRow=>({id:`drug-${key}`,label,input:{value:String(beer[key]*scale),kind:'number',onCommit:value=>{const n=Number(value);if(!Number.isFinite(n)||n<min||n>max||key==='takeToInventory'&&!Number.isInteger(n))throw Error(`Valeur attendue entre ${min} et ${max}.`);beer={...beer,[key]:n/scale};}}})),
  ...(withAmbrosia?[
   row('drug-ambrosia','Substance','Ambroisie','Le fruit consommé donne nutrition, loisir chimique et une pensée agréable. L’accumulation de tolérance peut provoquer une dépendance.'),
   ...booleans.map(([key,label])=>row(`drug-ambrosia-${key}`,`Ambroisie : ${label}`,undefined,undefined,[button(`drug-ambrosia-${key}-toggle`,ambrosia[key]?'Oui':'Non',()=>{ambrosia={...ambrosia,[key]:!ambrosia[key]};open(make());},{active:ambrosia[key]})])),
   ...numbers.map(([key,label,scale,min,max]):NativeRow=>({id:`drug-ambrosia-${key}`,label:`Ambroisie : ${label}`,input:{value:String(ambrosia[key]*scale),kind:'number',onCommit:value=>{const n=Number(value);if(!Number.isFinite(n)||n<min||n>max||key==='takeToInventory'&&!Number.isInteger(n))throw Error(`Valeur attendue entre ${min} et ${max}.`);ambrosia={...ambrosia,[key]:n/scale};}}})),
  ]:[]),
  ...(withCoreDrugs?[
   row('drug-core','Drogues',undefined,undefined,availableDrugs.map(item=>button('drug-select-'+item,CORE_DRUGS_395[item].label,()=>{selectedCoreDrug=item;open(make());},{active:selectedCoreDrug===item}))),
   ...booleans.map(([key,label])=>row('drug-core-'+key,label,undefined,undefined,[button('drug-core-'+key+'-toggle',coreDrugs395[selectedCoreDrug][key]?'Oui':'Non',()=>{const entry=coreDrugs395[selectedCoreDrug];entry[key]=!entry[key];open(make());},{active:coreDrugs395[selectedCoreDrug][key]})])),
   ...numbers.map(([key,label,scale,min,max]):NativeRow=>({id:'drug-core-'+key,label,input:{value:String(coreDrugs395[selectedCoreDrug][key]*scale),kind:'number',onCommit:value=>{const n=Number(value);if(!Number.isFinite(n)||n<min||n>max)throw Error('Valeur hors limites.');coreDrugs395[selectedCoreDrug][key]=n/scale;}}})),
  ]:[]),
  ...(withPenoxycyline?[
   row('drug-penoxycyline','Substance','Pénoxycyline','Médicament préventif : une dose protège environ 5,5 jours du paludisme, de la maladie du sommeil et de la peste. Le jeu de base conseille une prise tous les cinq jours ; la politique par défaut ne la programme pas.'),
   row('drug-penoxycyline-scheduled','Pénoxycyline : prise programmée',undefined,undefined,[button('drug-penoxycyline-scheduled-toggle',penoxycyline.allowScheduled?'Oui':'Non',()=>{penoxycyline={...penoxycyline,allowScheduled:!penoxycyline.allowScheduled};open(make());},{active:penoxycyline.allowScheduled})]),
   ...penoxycylineNumbers.map(([key,label,scale,min,max]):NativeRow=>({id:`drug-penoxycyline-${key}`,label,input:{value:String(penoxycyline[key]*scale),kind:'number',onCommit:value=>{const n=Number(value);if(!Number.isFinite(n)||n<min||n>max)throw Error(`Valeur attendue entre ${min} et ${max}.`);penoxycyline={...penoxycyline,[key]:n/scale};}}})),
  ]:[]),
 ],[button('drug-apply','Appliquer',async()=>{await send({type:'drug-policy-update',policyId:id,name,beer:{...beer},...(withCoreDrugs?{coreDrugs395}:{}),...(withAmbrosia?{ambrosia383:{...ambrosia}}:{}),...(withPenoxycyline?{penoxycyline337:{...penoxycyline}}:{})});back();}),button('drug-copy','Dupliquer',()=>inputPage(`drug-copy-${id}`,'Dupliquer',`${name} copie`,value=>send({type:'drug-policy-create',name:value,copyFromId:id}))),button('drug-default','Choisir par défaut',async()=>{await send({type:'drug-policy-default',policyId:id});back();}),button('drug-delete','Supprimer',()=>confirm(`drug-delete-${id}`,'Supprimer cette politique ?',policy.name,()=>send({type:'drug-policy-delete',policyId:id})))]),'drug-apply');
 open(make());
}
function apparelEditor(id:number):void {
 const policy=currentWorld().apparelPolicies?.find(p=>p.id===id);if(!policy)throw Error('Cette tenue n’existe plus.');
 const items=new Set(policy.allowedItems),materials=new Set(policy.allowedMaterials);
 let minQuality=policy.minQuality,maxQuality=policy.maxQuality,minHitPointsPercent=policy.minHitPointsPercent,maxHitPointsPercent=policy.maxHitPointsPercent;
 // Schema 374: Core's "allow tainted apparel" filter of the policy.
 const taintedFilter=currentWorld().schemaVersion>=374;let taintedAllowed=policy.taintedAllowed374!==false;
 const range=(id:string,label:string,max:number,value:readonly [number,number],format:(value:number)=>string,apply:(low:number,high:number)=>void):NativeRow=>
  row(id,label,undefined,undefined,[button(id,label,()=>{},{kind:'range',slider:{min:0,max,step:1,value,format,update:(low,high)=>{
   if(high===undefined||!Number.isInteger(low)||!Number.isInteger(high)||low<0||low>high||high>max)return;
   apply(low,high);open(make());
  }}})]);
 const make=():NativePage=>pausedDetail(detailPage(`apparel-policy-${id}`,policy.label,[
  row('apparel-users','Utilisateurs présents',currentWorld().pawns.filter(p=>p.apparelPolicyId===id).map(p=>p.name).join(', ')||'Aucun','Appliquer modifie les filtres partagés ; les affectations, Auto et ports forcés sont indépendants.'),
  row('apparel-policies','',undefined,undefined,[button('apparel-policies-open','Toutes les tenues',()=>policyList('apparel'))]),
  range('apparel-quality','Qualité',WEAPON_QUALITIES.length-1,[WEAPON_QUALITIES.indexOf(minQuality),WEAPON_QUALITIES.indexOf(maxQuality)],value=>QUALITY_LABELS[WEAPON_QUALITIES[value]!],(low,high)=>{minQuality=WEAPON_QUALITIES[low]!;maxQuality=WEAPON_QUALITIES[high]!;}),
  range('apparel-hp','Points de vie',100,[Math.round(minHitPointsPercent*100),Math.round(maxHitPointsPercent*100)],value=>`${value} %`,(low,high)=>{minHitPointsPercent=low/100;maxHitPointsPercent=high/100;}),
  ...(taintedFilter?[row('apparel-tainted','Vêtements de mort',undefined,'Vêtements pris sur quelqu’un qui y est mort : les porter met mal à l’aise et les marchands les refusent.',[button('apparel-tainted-toggle',taintedAllowed?'Autorisés':'Interdits',()=>{taintedAllowed=!taintedAllowed;open(make());},{active:taintedAllowed})])]:[]),
  ...(Object.keys(APPAREL) as ApparelItem[]).map(item=>row(`apparel-item-${item}`,APPAREL[item].label,undefined,undefined,[button(`apparel-item-${item}-toggle`,items.has(item)?'Autorisé':'Interdit',()=>{items.has(item)?items.delete(item):items.add(item);open(make());},{active:items.has(item)})])),
  ...APPAREL_POLICY_MATERIALS267.map(material=>row(`apparel-material-${material}`,apparelPolicyMaterialLabel267(material),undefined,undefined,[button(`apparel-material-${material}-toggle`,materials.has(material)?'Autorisée':'Interdite',()=>{materials.has(material)?materials.delete(material):materials.add(material);open(make());},{active:materials.has(material)})])),
 ],[button('apparel-apply','Appliquer',async()=>{if(WEAPON_QUALITIES.indexOf(minQuality)>WEAPON_QUALITIES.indexOf(maxQuality)||minHitPointsPercent>maxHitPointsPercent)throw Error('Le minimum dépasse le maximum.');await send({type:'apparel-policy-update',policyId:id,allowedItems:[...items],allowedMaterials:[...materials],minQuality,maxQuality,minHitPointsPercent,maxHitPointsPercent,...(taintedFilter?{allowTainted374:taintedAllowed}:{})});back();}),button('apparel-copy','Copier les filtres confirmés',()=>inputPage(`apparel-copy-${id}`,'Copier la tenue',`${policy.label} copie`,label=>send({type:'apparel-policy-copy',policyId:id,label}))),button('apparel-rename','Renommer',()=>inputPage(`apparel-rename-${id}`,'Renommer la tenue',policy.label,label=>send({type:'apparel-policy-rename',policyId:id,label})))]),'apparel-apply');
 open(make());
}
/** Dialog_ManageReadingPolicies: the book kinds and their quality on the
 * left, the BookEffects filters on the right (hit points stay hidden). */
function readingEditor(id:number):void {
 const policy=effectiveReadingPolicies560(currentWorld()).find(p=>p.id===id);if(!policy)throw Error('Cette politique n’existe plus.');
 let label=policy.label,minQuality=policy.minQuality,maxQuality=policy.maxQuality;
 const kinds=new Set(policy.kinds),denied=new Set(policy.deniedEffects);
 const effectLabel=(e:BookEffect560)=>e==='research'?'Recherche normale':BACKGROUND_SKILL_LABELS[e];
 const make=():NativePage=>pausedDetail(detailPage(`reading-policy-${id}`,policy.label,[
  {id:'reading-name',label:'Nom',input:{value:label,maxLength:60,onCommit:value=>{label=value;}}},
  row('reading-users','Utilisateurs présents',currentWorld().pawns.filter(p=>pawnReadingPolicy560(currentWorld(),p)?.id===id&&p.readingPolicy560!==undefined||p.readingPolicy560===undefined&&effectiveReadingPolicies560(currentWorld())[0]?.id===id&&isColonist(p)).map(p=>p.name).join(', ')||'Aucun','La lecture automatique choisit au hasard un livre autorisé, de préférence un livre encore utile au lecteur. Un ordre de lecture ignore la politique.'),
  row('reading-policies','',undefined,undefined,[button('reading-policies-open','Toutes les politiques',()=>policyList('reading'))]),
  row('reading-quality','Qualité',undefined,undefined,[button('reading-quality','Qualité',()=>{},{kind:'range',slider:{min:0,max:WEAPON_QUALITIES.length-1,step:1,value:[WEAPON_QUALITIES.indexOf(minQuality),WEAPON_QUALITIES.indexOf(maxQuality)],format:value=>QUALITY_LABELS[WEAPON_QUALITIES[value]!],update:(low,high)=>{if(high===undefined||low>high)return;minQuality=WEAPON_QUALITIES[low]!;maxQuality=WEAPON_QUALITIES[high]!;open(make());}}})]),
  ...BOOK_KINDS_560.map(kind=>row(`reading-kind-${kind}`,BOOK_KIND_LABELS_560[kind],undefined,undefined,[button(`reading-kind-${kind}-toggle`,kinds.has(kind)?'Autorisés':'Interdits',()=>{kinds.has(kind)?kinds.delete(kind):kinds.add(kind);open(make());},{active:kinds.has(kind)})])),
  ...BOOK_EFFECTS_560.map(effect=>row(`reading-effect-${effect}`,`Effet : ${effectLabel(effect)}`,undefined,undefined,[button(`reading-effect-${effect}-toggle`,denied.has(effect)?'Interdit':'Autorisé',()=>{denied.has(effect)?denied.delete(effect):denied.add(effect);open(make());},{active:!denied.has(effect)})])),
 ],[button('reading-apply','Appliquer',async()=>{await send({type:'reading-policy-update-560',policyId:id,label,kinds:[...kinds],minQuality,maxQuality,deniedEffects:[...denied]});back();}),
  button('reading-copy','Dupliquer',()=>inputPage(`reading-copy-${id}`,'Dupliquer la politique',`${policy.label} copie`.slice(0,60),value=>send({type:'reading-policy-create-560',copyFromId:id,label:value}))),
  button('reading-default','Choisir par défaut',async()=>{await send({type:'reading-policy-default-560',policyId:id});back();}),
  button('reading-delete','Supprimer',()=>confirm(`reading-delete-${id}`,'Supprimer cette politique ?',policy.label,()=>send({type:'reading-policy-delete-560',policyId:id})))]),'reading-apply');
 open(make());
}
function areaEditor(onBack:()=>void=back):void {host?.previewAllowedArea?.(undefined);openLive(()=>areaEditorPage(onBack));}
function areaEditorPage(onBack:()=>void):NativePage {
 const world=currentWorld(),returnToList=()=>areaEditor(onBack);
 const epoch=latest?.epoch,mapId=registeredMapId(world),seed=world.seed,width=world.width,height=world.height;
 const preview=(areaId:number|undefined):void=>{
  if(areaId===undefined){host?.previewAllowedArea?.(undefined);return;}
  const current=host?.readState?.()??latest,fresh=current?.world;
  if(!fresh||current?.epoch!==epoch||registeredMapId(fresh)!==mapId||fresh.seed!==seed||fresh.width!==width||fresh.height!==height)return;
  host?.previewAllowedArea?.(areaId!==undefined&&fresh.allowedAreas?.some(area=>area.id===areaId)?areaId:undefined);
 };
 const clearPreview=()=>preview(undefined),leaveList=()=>{clearPreview();onBack();};
 const page=detailPage('allowed-areas','Zones autorisées',[
  row('areas-help','Règles',`${world.allowedAreas?.length??0} / 10`,'Une zone vide équivaut à Sans restriction. Les trajets peuvent traverser le reste de la carte.'),
  ...(world.allowedAreas??[]).map(area=>row(`area-${area.id}`,area.label,`${area.cells.length} cases · #${area.color.toString(16).padStart(6,'0')}`,undefined,[
   button(`area-${area.id}-rename`,'Renommer',()=>renameAllowedArea(area.id,returnToList)),
   button(`area-${area.id}-color`,'Couleur',()=>colorAllowedArea(area.id,returnToList),{color:`#${area.color.toString(16).padStart(6,'0')}`,hint:`Couleur de ${area.label}`} ),
   ...(host?.paintAllowedArea?[button(`area-${area.id}-expand`,'Agrandir',()=>host?.paintAllowedArea?.(area.id,true)),button(`area-${area.id}-shrink`,'Réduire',()=>host?.paintAllowedArea?.(area.id,false))]:[]),
   button(`area-${area.id}-invert`,'Inverser',async()=>{await send({type:'allowed-area-invert',areaId:area.id});returnToList();},{hint:`${area.label} : les cases dans la zone en sortent, toutes les autres y entrent.`}),
   button(`area-${area.id}-paint`,'Coordonnées',()=>paintAreaCoordinates(area.id,returnToList)),
   button(`area-${area.id}-delete`,'Supprimer',()=>open(pausedDetail(detailPage(`area-delete-${area.id}`,'Supprimer cette zone ?',[row('area-delete-name',area.label)],
    [button(`area-delete-${area.id}-confirm`,'Confirmer',async()=>{await send({type:'allowed-area-delete',areaId:area.id});returnToList();})],returnToList),`area-delete-${area.id}-confirm`))),
  ])),
 ],[button('area-new','Nouvelle zone',async()=>{await send({type:'allowed-area-create'});returnToList();},{disabled:(world.allowedAreas?.length??0)>=10})],leaveList);
 // The actions of a zone share one preview; a dialog releases it first.
 for(const area of world.allowedAreas??[]){
  const entry=page.rows.find(row=>row.id===`area-${area.id}`);if(!entry)continue;
  const onHover=(hovered:boolean)=>preview(hovered?area.id:undefined);
  entry.controls=entry.controls?.map(action=>{
   const activate=action.onActivate;
   return {...action,onHover,onActivate:()=>{clearPreview();return activate();}};
  });
 }
 page.layout='table';page.width=1280;page.forcePause=true;
 for(const entry of page.rows){entry.compact=true;entry.presentation='plain';}
 page.rows.splice(1,0,{id:'areas-headings',label:'Zone',value:'Cases · couleur',compact:true,presentation:'plain',columns:['Renommer','Couleur',...(host?.paintAllowedArea?['Agrandir','Réduire']:[]),'Inverser','Coordonnées','Supprimer'].map(label=>({label}))});
 return page;
}
/** Core Dialog_MedicalDefaults: the care a newcomer of each group receives. */
function medicalDefaultsEditor():void {openLive(medicalDefaultsPage);}
function medicalDefaultsPage():NativePage {
 const world=currentWorld();
 const page=detailPage('medical-defaults','Soins par défaut',[
  row('medical-defaults-help','Règles',undefined,'Ces réglages valent pour les nouveaux venus. Les personnes et les animaux déjà présents gardent leurs soins.'),
  ...CARE_GROUPS_660.map(group=>({...row(`medical-default-${group.id}`,group.label,undefined,undefined,[nativeMedicalCare(`medical-default-${group.id}`,defaultCare660(world,group.id),async care=>{await send({type:'medical-defaults-660',group:group.id,care});medicalDefaultsEditor();},false,'medical-defaults')]),hint:group.hint})),
 ]);
 page.width=720;for(const entry of page.rows){entry.compact=true;entry.presentation='plain';}
 return page;
}
function renameAllowedArea(areaId:number,onBack:()=>void):void {
 const area=currentWorld().allowedAreas?.find(area=>area.id===areaId);if(!area)return;
 let draft=area.label;
 const page=detailPage(`area-rename-${areaId}`,'Nom de zone',[
  {id:`area-rename-${areaId}-input`,label:'Nom',compact:true,presentation:'plain',input:{value:draft,maxLength:64,onCommit:value=>{draft=value;}}},
 ],[button(`area-rename-${areaId}-apply`,'Appliquer',async()=>{await send({type:'allowed-area-settings',areaId,label:draft});onBack();})],onBack);
 page.width=480;open(pausedDetail(page,`area-rename-${areaId}-apply`));
}
/** Named painted swatches complement, rather than remove, the precise color. */
function colorAllowedArea(areaId:number,onBack:()=>void):void {
 const area=currentWorld().allowedAreas?.find(area=>area.id===areaId);if(!area)return;
 let draft=area.color.toString(16).padStart(6,'0');
 const palette=[['Sauge','8ca77b'],['Bleu','8eb0bd'],['Terre cuite','ca927b'],['Ocre','d5b36c'],['Lavande','b4a0bf'],['Rose','d2a5ab'],['Menthe','8db9aa'],['Sable','c9ba98']] as const;
 const make=():NativePage=>{
  const page=detailPage(`area-color-${areaId}`,'Couleur de zone',[
   {id:'area-color-palette',label:'Couleurs',compact:true,presentation:'plain',controls:palette.map(([label,hex])=>button(`area-color-${hex}`,label,()=>{draft=hex;open(make());},{color:`#${hex}`,caption:draft.toLowerCase()===hex?'Choisie':undefined,hint:`${label} · #${hex}`}))},
   {id:'area-color-input',label:'Code précis',compact:true,presentation:'plain',input:{value:draft,placeholder:'#RRGGBB',maxLength:7,onCommit:value=>{draft=value.replace(/^#/,'');open(make());}}},
   {id:'area-color-preview',label:'Aperçu',compact:true,presentation:'plain',controls:[button('area-color-current','Couleur choisie',()=>{},{color:/^[0-9a-fA-F]{6}$/.test(draft)?`#${draft}`:undefined,hint:`#${draft}`})]},
  ],[button('area-color-apply','Appliquer',async()=>{if(!/^[0-9a-fA-F]{6}$/.test(draft))throw Error('Six chiffres hexadécimaux requis.');await send({type:'allowed-area-settings',areaId,color:parseInt(draft,16)});onBack();})],onBack);
  page.width=600;return pausedDetail(page,'area-color-apply');
 };open(make());
}
/** Coordinate entry keeps the same bounded rectangle command. */
function paintAreaCoordinates(areaId:number,onBack:()=>void=()=>areaEditor()):void {
 const world=currentWorld();let fromX=latest?.selectedCell?.x??0,fromZ=latest?.selectedCell?.z??0,toX=fromX,toZ=fromZ,enabled=true;
 const make=():NativePage=>{
  const page=detailPage(`area-paint-${areaId}`,'Modifier la zone',[
   {...row('paint-mode','Opération',enabled?'Agrandir':'Réduire',undefined,[button('paint-toggle',enabled?'Ajouter les cases':'Retirer les cases',()=>{enabled=!enabled;open(make());})]),compact:true,presentation:'plain'},
   ...([['from-x','Début X',()=>fromX,(n:number)=>{fromX=n;},world.width],['from-z','Début Z',()=>fromZ,(n:number)=>{fromZ=n;},world.height],['to-x','Fin X',()=>toX,(n:number)=>{toX=n;},world.width],['to-z','Fin Z',()=>toZ,(n:number)=>{toZ=n;},world.height]] as const).map(([id,label,read,write,limit],index):NativeRow=>({id,label,column:index%2===0?0:1,compact:true,presentation:'plain',input:{value:String(read()),kind:'number',onCommit:value=>{const n=Number(value);if(!Number.isSafeInteger(n)||n<0||n>=limit)throw Error(`Coordonnée de 0 à ${limit-1} requise.`);write(n);}}})),
  ],[button('paint-apply','Appliquer le rectangle',async()=>{await send({type:'allowed-area-paint',areaId,enabled,from:{x:fromX,z:fromZ},to:{x:toX,z:toZ}});onBack();})],onBack);
  page.width=600;return pausedDetail(page,'paint-apply');
 };open(make());
}
/** Core's Assign columns first (hostility, medical care, apparel, food, drugs, reading, medicine to carry), the allowed area last as in the Restrict table. */
const assignOrder=<T,>(values:readonly T[]):T[]=>[1,7,3,4,5,0,6,8,9,2].filter(i=>i<values.length).map(i=>values[i]!);
function assignPanel(world:World):NativePage {
 const {all,shown,search}=colonistTableRows('assign',world),pawns=sortedColonists('assign',shown,world),reading=Number(world.schemaVersion)===295||Number(world.schemaVersion)===296||isCorePhysicalSchema297(Number(world.schemaVersion)),readingPolicies560=isReadingPolicySchema560(world.schemaVersion);
 const rows:NativeRow[]=[{id:'assign-headings',label:colonistHeading('assign','name','Colon').label,labelControl:colonistHeading('assign','name','Colon').control,value:colonistHeading('assign','activity','Activité').label,valueControl:colonistHeading('assign','activity','Activité').control,compact:true,columns:assignOrder(['Régime','Hostilité','Zone','Tenue','Auto','Port forcé','Drogues','Soins',...(reading?['Lecture']:[]),...(Number(world.schemaVersion)>=657?['Réserve']:[])]).map(label=>colonistHeading('assign',label,label))},colonistTableToolbar('assign',search,pawns.length,all.length)];
 for(const pawn of pawns){
  const food=world.foodPolicies.find(p=>p.id===pawn.foodPolicyId),apparel=world.apparelPolicies?.find(p=>p.id===pawn.apparelPolicyId),drug=effectiveDrugPolicies265(world).find(p=>p.id===pawn.drugPolicyId)??effectiveDrugPolicies265(world)[0]!;
  const area=pawn.allowedAreaId?world.allowedAreas?.find(a=>a.id===pawn.allowedAreaId)?.label??'Zone inconnue':'Sans restriction',response={flee:'Fuir',ignore:'Ignorer',attack:'Attaquer'}[pawn.hostilityResponse??'flee'];
  const values:Record<string,string>={food:food?.name??'Régime inconnu',response,area,apparel:apparel?.label??'Tenue indisponible',auto:pawn.apparelAutomation?'Actif':'Inactif',forced:'Libérer',drug:drug?.name??'Politique indisponible',reading:readingPolicies560?pawnReadingPolicy560(world,pawn)?.label??'Politique indisponible':READING_POLICIES_295.find(p=>p.id===effectiveReadingPolicy295(pawn))!.label};
  const dead=pawn.state==='dead'||!!pawn.health?.death||!!pawn.visitor;
  const owner=()=>colonistTablePawn(pawn.id,'assign');
  const controls:NativeControl[]=[
   colonistTableControl(`assign-food-${pawn.id}`,values.food!,()=>{},{disabled:dead,hint:`${pawn.name} · Régime : ${values.food}`,select:{value:String(pawn.foodPolicyId),options:world.foodPolicies.map(policy=>({value:String(policy.id),label:policy.name})),onChange:value=>{const id=Number(value),policy=currentWorld().foodPolicies.find(p=>p.id===id);if(!policy)return;return send({type:'food-policy-assign',pawnId:owner().id,policyId:policy.id});}}}),
   colonistTableControl(`assign-response-${pawn.id}`,response,()=>{},{disabled:dead,hint:`${pawn.name} · réaction hostile`,select:{value:pawn.hostilityResponse??'flee',options:([{value:'flee',label:'Fuir'},{value:'ignore',label:'Ignorer'},{value:'attack',label:'Attaquer'}]),onChange:value=>{if(value!=='flee'&&value!=='ignore'&&value!=='attack')return;return send({type:'hostility-response',pawnId:owner().id,response:value});}}}),
   colonistTableControl(`assign-area-${pawn.id}`,area,()=>{},{disabled:dead,hint:`${pawn.name} · zone autorisée : ${area}`,select:{value:String(pawn.allowedAreaId??0),options:[{value:'0',label:'Sans restriction'},...(world.allowedAreas??[]).map(a=>({value:String(a.id),label:a.label}))],onChange:value=>{const areaId=Number(value);if(!Number.isSafeInteger(areaId)||areaId!==0&&!currentWorld().allowedAreas?.some(a=>a.id===areaId))return;return send({type:'assign-allowed-area',pawnId:owner().id,areaId:areaId||null});}}}),
  ];
  if(world.schemaVersion>=90&&apparel){controls.push(
   colonistTableControl(`assign-apparel-${pawn.id}`,values.apparel!,()=>{},{disabled:dead,hint:`${pawn.name} · Tenue : ${values.apparel}`,select:{value:String(pawn.apparelPolicyId),options:(world.apparelPolicies??[]).map(policy=>({value:String(policy.id),label:policy.label})),onChange:value=>{const policy=(currentWorld().apparelPolicies??[]).find(p=>p.id===Number(value));if(!policy)return;const p=owner();return send({type:'apparel-policy-assign',pawnId:p.id,policyId:policy.id,automatic:!!p.apparelAutomation});}}}),
   colonistTableControl(`assign-auto-${pawn.id}`,values.auto!,()=>{const p=owner();return send({type:'apparel-policy-assign',pawnId:p.id,policyId:p.apparelPolicyId??apparel.id,automatic:!p.apparelAutomation});},{disabled:dead,active:!!pawn.apparelAutomation,hint:`${pawn.name} · automatisation de la tenue : ${pawn.apparelAutomation?'active':'inactive'}`}),
   colonistTableControl(`assign-forced-${pawn.id}`,'Libérer',()=>send({type:'apparel-clear-forced',pawnId:owner().id}),{disabled:dead,hint:`${pawn.name} · libérer le port forcé`}),
  );}else controls.push(...['apparel','auto','forced'].map(action=>button(`assign-${action}-${pawn.id}-unavailable`,'—',()=>{},{disabled:true,hint:'Indisponible dans cette partie.'})));
  if(world.schemaVersion>=265)controls.push(colonistTableControl(`assign-drug-${pawn.id}`,values.drug!,()=>{},{disabled:dead,hint:`${pawn.name} · Drogues : ${values.drug}`,select:{value:String(drug.id),options:effectiveDrugPolicies265(world).map(policy=>({value:String(policy.id),label:policy.name})),onChange:value=>{const policy=effectiveDrugPolicies265(currentWorld()).find(p=>p.id===Number(value));if(!policy)return;return send({type:'drug-policy-assign',pawnId:owner().id,policyId:policy.id});}}}));else controls.push(button(`assign-drug-${pawn.id}-unavailable`,'—',()=>{},{disabled:true,hint:'Indisponible dans cette partie.'}));
  controls.push(nativeMedicalCare(`assign-care-${pawn.id}`,medicalCare(pawn),care=>send({type:'medical-care',pawnId:owner().id,care}),dead,'assign-care'));
  if(reading&&readingPolicies560){const current=pawnReadingPolicy560(world,pawn);controls.push(colonistTableControl(`assign-reading-${pawn.id}`,values.reading!,()=>{},{disabled:dead,hint:`${pawn.name} · Lecture : ${values.reading}`,select:{value:String(current?.id??''),options:effectiveReadingPolicies560(world).map(policy=>({value:String(policy.id),label:policy.label})),onChange:value=>{const policy=effectiveReadingPolicies560(currentWorld()).find(p=>String(p.id)===value);if(!policy)return;return send({type:'reading-policy-assign-560',pawnId:owner().id,policyId:policy.id});}}}));}
  else if(reading)controls.push(colonistTableControl(`assign-reading-${pawn.id}`,values.reading!,()=>{},{disabled:dead,hint:`${pawn.name} · Lecture : ${values.reading}`,select:{value:String(effectiveReadingPolicy295(pawn)),options:READING_POLICIES_295.map(policy=>({value:String(policy.id),label:policy.label})),onChange:value=>{const policy=READING_POLICIES_295.find(p=>String(p.id)===value);if(!policy)return;return send({type:'reading-policy-295',pawnId:owner().id,policyId:policy.id});}}}));
  for(const [index,edit] of [[0,()=>foodEditor(owner().foodPolicyId)],[3,()=>{const p=owner();if(p.apparelPolicyId!==undefined)apparelEditor(p.apparelPolicyId);}],[6,()=>{const p=owner();drugEditor(p.drugPolicyId??effectiveDrugPolicies265(currentWorld())[0]!.id);}],...(readingPolicies560?[[8,()=>{const w=currentWorld(),policy=pawnReadingPolicy560(w,owner());if(policy)readingEditor(policy.id);}] as const]:[])] as const){const cell=controls[index];if(cell&&!cell.disabled&&cell.select)controls[index]={...cell,cells:[cell,colonistTableControl(`${cell.id}-edit`,'Modifier…',edit,{hint:`Modifier la politique de ${pawn.name}`})]};}
  // Core PawnColumnWorker_Carry: the medicine a colonist keeps on it, 0 to 3 doses.
  if(Number(world.schemaVersion)>=657){
   const stock=medicineStockOf657(pawn),key=(item:string,count:number)=>count?`${item}:${count}`:'0',text=stock.count?`${ITEM_DEFINITIONS[stock.item].label} ×${stock.count}`:'Aucun';
   const options=[{value:'0',label:'Aucun'},...(Object.keys(MEDICINES) as MedicineItem[]).flatMap(item=>Array.from({length:MEDICINE_STOCK_MAX_657},(_,i)=>({value:key(item,i+1),label:`${ITEM_DEFINITIONS[item].label} ×${i+1}`})))];
   controls.push(colonistTableControl(`assign-stock-${pawn.id}`,text,()=>{},{disabled:dead,hint:`${pawn.name} · Médicaments à garder sur soi : ${text}. Le colon va les chercher quand il n’a rien d’urgent à faire et s’en sert pour soigner.`,select:{value:key(stock.item,stock.count),options,onChange:value=>{
    const [item,count]=String(value).split(':');if(!count)return send({type:'medicine-stock657',pawnId:owner().id,item:'medicine',count:0});
    if(!Object.hasOwn(MEDICINES,item!))return;return send({type:'medicine-stock657',pawnId:owner().id,item:item as MedicineItem,count:Number(count)});}}}));
  }
  const applyArea=(value:string|number|boolean)=>{const areaId=Number(value);if(!Number.isSafeInteger(areaId)||areaId!==0&&!currentWorld().allowedAreas?.some(a=>a.id===areaId))return;return send({type:'assign-allowed-area',pawnId:owner().id,areaId:areaId||null});};
  controls[2]={...controls[2]!,select:undefined,cells:[{id:0,label:'Sans restriction',color:0xe9d2a9},...(world.allowedAreas??[])].map(a=>colonistTableControl(`assign-area-${pawn.id}-${a.id}`,a.id===0?'—':Array.from(a.label)[0]??'…',()=>applyArea(a.id),{hint:`${pawn.name} · ${a.label}`,color:`#${a.color.toString(16).padStart(6,'0')}`,active:(pawn.allowedAreaId??0)===a.id,disabled:dead,paint:{group:'assign-area',target:pawn.id,value:a.id,apply:applyArea}}))};
  rows.push({...row(`assign-${pawn.id}`,pawn.name,queryPawnStatus(world,pawn).reason,undefined,assignOrder(controls)),labelControl:colonistName('assign',pawn),compact:true,hint:[pawn.name,`Régime : ${values.food}`,`Hostilité : ${response}`,`Zone : ${area}`,`Tenue : ${values.apparel}`,`Auto : ${values.auto}`,`Drogues : ${values.drug}`].join('\n')});
 }
 const actions=[colonistTableControl('areas-manage','Zones',()=>areaEditor()),...(Number(world.schemaVersion)>=660?[colonistTableControl('medical-defaults-open','Soins par défaut…',medicalDefaultsEditor,{hint:'Choisir les soins que reçoit un nouveau venu : colon, prisonnier, animal, visiteur ou ennemi.'})]:[])];
 return {id:'assign',title:'Assignations',layout:'table',tableProfile:'colonists',contentKey:`assign:${colonistTableKey(latest!)}:${search}`,rows,actions,width:1480,onClose:()=>void host?.panel(null)};
}

function questsPanel(state:NativeUiState):NativePage {
 syncNarrativeView(state);
 const source=state.world??state.campaign,rows:NativeRow[]=[],entries:QuestDossier[]=[];
 const add=(id:string,tab:QuestTab,kind:string,dossier:NativeRow[],auxiliary=false)=>{if(dossier.length)entries.push({id,tab,kind,rows:dossier,auxiliary});};
 if(!source)return {id:'quests',title:'Quêtes',layout:'quests',width:NATIVE_QUESTS.width,height:NATIVE_QUESTS.height,rows:[{...narrativeFact('quests-empty','Aucune partie active.'),region:'details'}],onClose:()=>void host?.panel(null)};
 if(state.world){
  const world=state.world,eligible=storytellerIncidents347(world)&&world.raids?.profile==='cassandra-raids-v1';
  if(!world.quests&&eligible)add('quest-enable','available','Asile et poursuite',[{...row('quest-enable','Demandes d’asile',undefined,'Après activation, une première demande peut se présenter après huit jours de jeu.',[narrativeButton('quest-enable-action','Recevoir des demandes',fresh=>{if(fresh.world&&!fresh.world.quests&&fresh.world.gameProfile&&fresh.world.raids?.profile==='cassandra-raids-v1')return send({type:'enable-quests'});})]),presentation:'plain'}],true);
  for(const quest of [...(world.quests?.entries??[])].reverse()){
   const ongoing=quest.status==='offered'||quest.status==='accepted',id=quest.id,target:NativeRow[]=[];
   const status=({offered:'Offre en cours',accepted:'Acceptée',refused:'Refusée sans pénalité',expired:'Expirée sans pénalité',concluded:'Conclue · issue neutre'} as const)[quest.status];
   const answer=(accept:boolean)=>narrativeGuard((fresh:NativeUiState)=>{const current=fresh.world?.quests?.entries.find(q=>q.id===id);if(current?.status==='offered'&&fresh.world!.tick<current.expiresAt)return send({type:'answer-quest',questId:id,accept});});
   const controls:NativeControl[]=quest.status==='offered'?[button('quest-'+id+'-accept','Accueillir et poursuite',answer(true),{disabled:world.tick>=quest.expiresAt,hint:'Accueillir cette personne et accepter la poursuite annoncée.'}),button('quest-'+id+'-refuse','Refuser sans pénalité',answer(false),{disabled:world.tick>=quest.expiresAt})]:[];
   target.push({...row('quest-'+id,quest.name,status,joinerQuestTiming(quest,world),controls),presentation:'plain',compact:true});
   if(ongoing){
    if(quest.age)target.push(narrativeFact('quest-'+id+'-age','Âge biologique / chronologique',biologicalYears(quest.age)+' / '+chronologicalYears(quest.age)+' ans'));
    if(quest.relationship)target.push(narrativeFact('quest-'+id+'-relationship','Lien proposé',offeredRelationshipText(world,quest.relationship)));
    const stories=backgroundInspectionRows(quest);if(stories.length)target.push(narrativeFact('quest-'+id+'-background','Parcours',stories.map(story=>story.phase+' : '+story.label).join(' · ')));
    const skills=quest.background?previewBackgroundSkills(quest.profile,quest.background):startingSkills(quest.profile);
    target.push(narrativeFact('quest-'+id+'-skills','Compétences proposées',backgroundSkillSummary(skills,quest)),
     narrativeFact('quest-'+id+'-consequences','Engagement',quest.status==='offered'
      ?quest.coreThreat444?`Poursuite annoncée : ${describeJoinerThreat444(world,quest.coreThreat444)}. Aucun butin promis.`:'Un colon et sa chemise ; un bandit au couteau le poursuit. Aucun butin promis. Refuser ou laisser expirer ne crée aucune pénalité.'
      :'Préparez nourriture, couchage et défense. La poursuite engagée ne peut plus être annulée.'));
   }
   add('quest-'+id,quest.status==='offered'?'available':quest.status==='accepted'?'active':'history','Asile et poursuite',target);
  }
 }
 for(const request of [...(source.tradeRequests284?.entries??[])].reverse()){
  // Core's ShouldListNow lists no hidden quest in any tab.
  const quest580=request.sourceQuest580;if(quest580?.hidden)continue;
  const id=request.id,ongoing=request.status==='offered'||request.status==='accepted',target:NativeRow[]=[],content=tradeRequestContent284(request.family),family=content?.label??request.family,offered=request.status==='offered'&&source.tick*10<request.offerExpiresAtCore,available=tradeRequestAvailable(source,request);
  const chosen=request.selectedOptionId??narrativeView.tradeChoices.get(id),selected=request.options.find(option=>option.id===chosen);
  const controls:NativeControl[]=[];
  if(offered){
   controls.push(narrativeButton('trade-request-'+id+'-accept','Accepter la demande',fresh=>{
    const current=freshTradeRequest(fresh,id);if(!current||!tradeRequestAvailable(current.source,current.request)||!selected||narrativeView.tradeChoices.get(id)!==selected.id)return;
    const reward=current.request.options.find(option=>option.id===selected.id);if(!reward)return;
    const confirmAction=narrativeGuard(async actual=>{const value=freshTradeRequest(actual,id);if(!value||!tradeRequestAvailable(value.source,value.request)||narrativeView.tradeChoices.get(id)!==reward.id||!value.request.options.some(option=>option.id===reward.id))return;await send({type:'trade-request-answer',requestId:id,optionId:reward.id});});
    const returnToQuests=narrativeGuard(()=>back());
    open(pausedDetail({...detailPage('trade-answer-'+id,'Accepter la demande commerciale',[narrativeFact('trade-answer-detail',String(current.request.quantity)+' '+family,'À livrer à '+current.request.settlementName),narrativeFact('trade-answer-reward','Récompense choisie',tradeRewardText(reward))],[narrativeButton('trade-answer-'+id+'-confirm','Confirmer',async()=>{await confirmAction();returnToQuests();})],returnToQuests),layout:'message',width:NATIVE_MESSAGE.width,height:NATIVE_MESSAGE.height,closeOwnsNavigation:true},'trade-answer-'+id+'-confirm'));
   },{disabled:!available||!selected}));
   controls.push(narrativeButton('trade-request-'+id+'-dismiss',request.dismissed?'Réafficher la lettre':'Masquer la lettre',fresh=>{const current=freshTradeRequest(fresh,id);if(current&&current.request.status==='offered'&&current.source.tick*10<current.request.offerExpiresAtCore)return send({type:'trade-request-dismiss',requestId:id,dismissed:!current.request.dismissed});}));
  }
  // Schema 637: an accepted request can be dismissed too; it keeps running.
  if(request.status==='accepted'&&Number(source.schemaVersion)>=637)controls.push(narrativeButton('trade-request-'+id+'-dismiss',request.dismissed?'Rétablir la quête':'Masquer la quête',fresh=>{const current=freshTradeRequest(fresh,id);if(current&&current.request.status==='accepted')return send({type:'trade-request-dismiss',requestId:id,dismissed:!current.request.dismissed});},
   {hint:request.dismissed?'Ramener la quête parmi les quêtes actives.':'Ranger la quête dans l’historique ; elle continue et son délai court toujours.'}));
  const status=request.status==='offered'?(request.dismissed?'Offre masquée · délai maintenu':'Offre à accepter'):request.status==='accepted'?(request.dismissed?'Acceptée · quête masquée':'Acceptée'):request.status==='succeeded'?'Livraison effectuée':request.status==='failed'?'Échouée':'Expirée';
  const timing=request.status==='accepted'?'Livrer avec une caravane sous '+tradeDurationCore((request.expiresAtCore??source.tick*10)-source.tick*10)+'.':offered?'Accepter sous '+tradeDurationCore(request.offerExpiresAtCore-source.tick*10)+' ; puis '+tradeDurationCore(request.durationCore)+' pour livrer.':request.closed?.reason==='fulfilled'?'Récompense remise à la caravane qui a livré.':'Aucune récompense acquise par cette offre.';
  const demand=String(request.quantity)+' '+family;
  target.push({...row('trade-request-'+id,quest580?.title??demand,request.settlementName+' · case '+request.tile+' · '+status,timing,controls),presentation:'plain',compact:true});
  if(quest580)target.push(narrativeFact('trade-request-'+id+'-demand','Demande',demand),...sourceQuestRows580('trade-request-'+id,quest580));
  for(const option of request.options){
   if(request.status!=='offered'&&request.selectedOptionId!==undefined&&option.id!==request.selectedOptionId)continue;
   const choice=offered?[narrativeButton('trade-request-'+id+'-option-'+option.id,chosen===option.id?'Choisie':'Choisir',fresh=>{const current=freshTradeRequest(fresh,id);if(!current||!tradeRequestAvailable(current.source,current.request)||!current.request.options.some(candidate=>candidate.id===option.id))return;narrativeView.tradeChoices.set(id,option.id);back();},{active:chosen===option.id,disabled:!available,hint:'Choix local : accepter la demande reste une action séparée.'})]:[];
   target.push({...row('trade-request-'+id+'-reward-'+option.id,'Récompense '+option.id,tradeRewardText(option),undefined,choice),presentation:'plain',compact:true});
  }
  if(ongoing){
   const go=async(fresh:NativeUiState,groupId?:number)=>{
    const callbacks=host,anchor=narrativeIdentity(fresh);if(!callbacks)return;
    await callbacks.panel('world');const now=callbacks.readState?.()??latest;
    if(now&&now.panel==='world'&&narrativeIdentity(now)===anchor)focusNativeTradeRequestDestination(now,callbacks,id,groupId);
   };
   const liveDestination=!!(!request.destinationLost&&source.worldFactions?.settlements.some(entry=>entry.id===request.settlementId&&entry.tile===request.tile&&entry.factionId===request.factionId)&&(offered||request.status==='accepted'&&(request.expiresAtCore??-1)>source.tick*10));
   target.push({...narrativeFact('trade-request-'+id+'-delivery','Livraison',request.destinationLost?'La destination a disparu ; la livraison est indisponible.':'Biens dans les inventaires de la caravane : frais, de qualité normale ou meilleure si applicable, vêtements non souillés. La récompense suit la livraison complète.'),controls:liveDestination&&source.planet?[narrativeButton('trade-request-'+id+'-destination','Voir la destination',fresh=>go(fresh),{icon:'monde'})]:undefined});
   for(const group of nativeTradeRequestVisitors(source,request))target.push({...narrativeFact(`trade-request-${id}-group-${group.id}`,'Caravane présente',groupDisplayLabel(group),'Ouvrir les actions de cet inventaire réel, où les marchandises admissibles sont vérifiées.'),controls:[narrativeButton(`trade-request-${id}-group-${group.id}-open`,'Ouvrir la caravane',fresh=>go(fresh,group.id),{icon:'haul'})]});
  }
  if(request.status==='succeeded'&&request.fulfillment){
   const receipt=request.fulfillment,goodwill=receipt.goodwill;
   target.push(narrativeHeading(`trade-request-${id}-receipt`,'Reçu de livraison'),narrativeFact(`trade-request-${id}-receipt-group`,'Caravane n° '+receipt.groupId,`${receipt.consumed.reduce((sum,pile)=>sum+pile.quantity,0)} unités remises`,questAgo(source.tick-Math.floor(receipt.atCore/10))),
    ...receipt.delivered.map(pile=>narrativeFact(`trade-request-${id}-received-${pile.id}`,`${pile.quantity} ${ITEM_DEFINITIONS[pile.item].label}`,pile.quality?QUALITY_LABELS[pile.quality]:undefined,`Lot n° ${pile.id} reçu par le porteur n° ${pile.pawnId}.`)),
    narrativeFact(`trade-request-${id}-receipt-goodwill`,'Relations appliquées',`${goodwill.before} → ${goodwill.afterReward}`,`Après le bonus : ${goodwill.afterBonus} ; récompense demandée ${goodwill.rewardRequested}.`));
  }
  // Core: a dismissed offer leaves Available for the Historical tab, where it can be restored.
  add('trade-request-'+id,request.status==='offered'?(request.dismissed?'history':'available'):request.status==='accepted'?(request.dismissed&&Number(source.schemaVersion)>=637?'history':'active'):'history','Demandes commerciales',target);
 }
 // Schema 611: Core's NotYetAccepted bandit camp, with its "accept for"
 // choices (QuestPart_Choice) and the dismiss toggle; an expired offer stays
 // in the history as "the offer expired".
 for(const offer of [...(source.worldSites263?.offers611??[])].reverse()){
  const id='bandit-'+offer.id,core=source.tick*10,live=banditOfferAvailable611(offer,core),registry=source.worldFactions;
  const status=!live?'L’offre a expiré':offer.dismissed?'Quête masquée · délai maintenu':'Quête à accepter';
  const controls=live?[narrativeButton(id+'-dismiss',offer.dismissed?'Rétablir la quête':'Masquer la quête',fresh=>{const current=freshBanditOffer611(fresh,offer.id);if(current)return send({type:'bandit-camp-dismiss',offerId:offer.id,dismissed:!current.dismissed});},
   {hint:offer.dismissed?'Ramener la quête parmi les quêtes disponibles.':'Ranger la quête dans l’historique ; son délai d’acceptation continue de courir.'})]:[];
  const timing=live?'Expire dans '+tradeDurationCore(offer.acceptBeforeCore-core)+'. Une fois acceptée, le camp apparaît sur la planète et se déplace au bout de '+questPeriodText611(offer.durationCore)+'.':'L’offre a expiré sans être acceptée.';
  const dossier:NativeRow[]=[{...row(id,banditCampQuestName(offer),'Case '+offer.tile+' · '+status,timing,controls),presentation:'plain',compact:true}];
  if(registry)dossier.push(narrativeFact(id+'-description',banditCampOfferDescription611(offer,registry)));
  offer.choices.forEach((choice,index)=>{
   const value=questChoiceValue611(choice,source.schemaVersion);
   const accept=live?[narrativeButton(id+'-accept-'+index,'Accepter pour :',fresh=>{if(freshBanditOffer611(fresh,offer.id)?.choices[index])return send({type:'bandit-camp-accept',offerId:offer.id,choice:index});},{hint:'Accepter cette quête pour cette récompense.'})]:[];
   dossier.push({...row(id+'-choice-'+index,offer.choices.length>1?'Récompense '+(index+1):'Récompense',value>0?'Valeur totale : '+Math.round(value)+' $':undefined,questRewardChoiceText611(choice,registry),accept),presentation:'plain',compact:true});
  });
  add(id,live&&!offer.dismissed?'available':'history','Commissions de factions',dossier);
 }
 for(const site of source.worldSites263?.entries??[]){
  // Schema 580: an imported quest that Core lists in no tab stays out here too.
  const quest580=site.kind==='item-stash'||site.kind==='peace-talks'?site.sourceQuest580:undefined;if(quest580?.hidden)continue;
  if(site.kind==='peace-talks'){const facts=peaceTalksFacts293(source,site);add('peace-'+site.id,facts.active?'active':'history','Pourparlers diplomatiques',[{...row('peace-'+site.id,quest580?.title??facts.title,facts.status,facts.destination+' '+facts.body,[narrativeButton('peace-'+site.id+'-world','Monde',()=>host?.panel('world'))]),presentation:'plain',compact:true},...sourceQuestRows580('peace-'+site.id,quest580)]);}
  if(site.kind==='item-stash'&&site.rescue447){
   const rescue=site.rescue447,id='rescue-'+site.id,helped=rescue.helpedAtCore!==undefined;
   const title=rescue.kind==='downed-refugee'?'Signal de détresse':'Prisonnier à libérer';
   const remaining=site.expiresAtCore===null?null:site.expiresAtCore-effectiveCore297(source);
   const expired=remaining!==null&&remaining<=0;
   const active=!helped&&!site.closed&&!expired;
   const status=helped?'Secours apporté':site.closed?.reason==='expired'||!site.closed&&expired?'Délai écoulé':site.closed?'Site fermé':site.mapId===null?'Caravane à envoyer':'Secours à apporter sur place';
   const detail=active?(remaining===null?'Proposez votre aide sur place.':'Échéance dans '+tradeDurationCore(remaining)+'. Atteignez le site et proposez votre aide.'):undefined;
   const buttons=active&&source.planet?[narrativeButton(id+'-world','Inspecter sur le globe',async fresh=>{
    const callbacks=host,anchor=narrativeIdentity(fresh);if(!callbacks)return;
    await callbacks.panel('world');const now=callbacks.readState?.()??latest;
    if(now?.panel==='world'&&narrativeIdentity(now)===anchor)focusNativeRescueSite447(site.id);
   },{icon:'monde'})]:[];
   // Schema 621: Core's quest name, and its description (asker, person, threat clauses) while the person is still held.
   const named=Number(source.schemaVersion)>=621;
   add(id,active?'active':'history','Missions de secours',[{...row(id,quest580?.title??(named?rescueQuestName621(site):title+' · '+rescue.name),'Case '+site.tile+' · '+status,detail,buttons),presentation:'plain',compact:true},...sourceQuestRows580(id,quest580),
    ...named&&!quest580&&active?[narrativeFact(id+'-description',rescueQuestDescription621(site,source.worldFactions))]:[]]);
  }
  if(site.kind==='item-stash'&&site.bandit411){
    const finished=site.bandit411.paidAtCore!==undefined,status=finished?'Récompense livrée':site.closed?.reason==='expired'?'Quête expirée':site.closed?'Quête échouée':site.mapId===null?'Camp à visiter':'Camp à neutraliser';
    // Core's quest tab shows the remaining time of a timed site.
    const remaining=!finished&&!site.closed&&site.mapId===null&&site.expiresAtCore!==null?site.expiresAtCore-effectiveCore297(source):null;
    add('bandit-'+site.id,finished||site.closed?'history':'active','Commissions de factions',[
      row('bandit-'+site.id,banditCampQuestName(site),'Case '+site.tile+' · '+status,(remaining!==null&&remaining>0?'Échéance dans '+tradeDurationCore(remaining)+'. ':'')+'La commission se termine après la défaite des défenseurs et des tourelles.'),
      ...sourceQuestRows580('bandit-'+site.id,quest580),
      ...site.items.map(p=>narrativeFact('bandit-reward-'+p.id,ITEM_DEFINITIONS[p.item].label,String(p.quantity),'Paiement réservé')),
      ...(site.bandit411.packedRewards??[]).map(p=>narrativeFact('bandit-reward-pack-'+p.building.id,'Mobilier emballé','1','Paiement réservé')),
      // Schema 611: the rest of the chosen reward (goodwill, a person, the camp loot).
      ...(site.bandit411.accepted611?.rewards??[]).map((r,i)=>narrativeFact('bandit-'+site.id+'-reward-'+i,'Récompense choisie',undefined,questRewardLine611(r,source.worldFactions))),
    ]);
  }
  if(site.kind==='item-stash'&&site.mineral412){
    const status=site.closed?.reason==='expired'?'Quête expirée':site.closed?'Site clos':site.mapId===null?'Gisement à visiter':'Carte locale ouverte';
    // Core's quest tab shows the remaining time until the map is generated.
    const remaining=!site.closed&&site.mapId===null&&site.expiresAtCore!==null?site.expiresAtCore-effectiveCore297(source):null;
    const detail=(remaining!==null&&remaining>0?'Échéance dans '+tradeDurationCore(remaining)+'. ':'')+'Le minerai ('+scanOreLabel412(site.mineral412)+') se trouve dans la roche et doit être extrait.'
      +(mineralLumpThreatened(site)?' Le scanner capte une activité probablement hostile autour du gisement.':'');
    add('mineral-'+site.id,site.closed?'history':'active','Prospection minérale',[
      row('mineral-'+site.id,mineralLumpQuestName(site),'Case '+site.tile+' · '+status,detail,
       [narrativeButton('mineral-'+site.id+'-world','Inspecter sur le globe',async()=>{await host?.panel('world');focusNativeMineralSite412(site.id);})]),
      ...sourceQuestRows580('mineral-'+site.id,quest580),
    ]);
  }
  if(site.kind==='item-stash'&&site.escapeShip419){
    const result=site.escapeShip419.outcome?.kind;
    const status=result==='success'?'Décollage réussi':result==='fail'?'Quête échouée':site.mapId===null?'Vaisseau à rejoindre':'Réacteur à démarrer et à défendre';
    add('escape-ship-'+site.id,result?'history':'active','Évasion',[
      row('escape-ship-'+site.id,quest580?.title??'Un vaisseau vers les étoiles',status,
        'Le vaisseau permet de quitter la planète après le démarrage du réacteur.',
        site.closed?[]:[narrativeButton('escape-ship-'+site.id+'-world','Inspecter sur le globe',async()=>{await host?.panel('world');focusNativeEscapeShip419(site.id);})]),
      ...sourceQuestRows580('escape-ship-'+site.id,quest580),
    ]);
  }
  // A simple item stash (Core OpportunitySite_ItemStash, imported or produced
  // by Elsewhere) had no dossier: title, tile, state, deadline and contents.
  if(site.kind==='item-stash'&&!site.bandit411&&!site.mineral412&&!site.escapeShip419&&!site.rescue447&&!site.aiCoreInformation298){
    const id='stash-'+site.id,remaining=site.expiresAtCore===null?null:site.expiresAtCore-effectiveCore297(source);
    const status=site.closed?.reason==='expired'?'Quête expirée':site.closed?'Site clos':site.mapId!==null?'Carte locale ouverte':'À visiter';
    const detail=site.closed?(site.closed.reason==='expired'?'D’autres se sont emparés de la cache : les objets non récupérés sont perdus.':'La carte locale a été quittée.')
      :site.mapId!==null?'Les objets restants sont sur la carte locale.':remaining===null?undefined:remaining>0?'Échéance dans '+tradeDurationCore(remaining)+'. Atteignez le site avec une caravane. '+itemStashThreatSummary(site,source.worldFactions):'Délai écoulé.';
    const buttons=!site.closed&&source.planet?[narrativeButton(id+'-world','Inspecter sur le globe',async fresh=>{
     const callbacks=host,anchor=narrativeIdentity(fresh);if(!callbacks)return;
     await callbacks.panel('world');const now=callbacks.readState?.()??latest;
     if(now?.panel!=='world'||narrativeIdentity(now)!==anchor)return;
     const live=(now.world??now.campaign)?.worldSites263?.entries.find(entry=>entry.id===site.id);
     if(live?.kind!=='item-stash'||live.closed)return;
     setNativeWorldTab('maps');nativeWorldChooseTile(live.tile);
    },{icon:'monde'})]:[];
    add(id,site.closed?'history':'active','Planques d’objets',[{...row(id,itemStashQuestName(site),'Case '+site.tile+' · '+status,detail,buttons),presentation:'plain',compact:true},
     ...sourceQuestRows580(id,quest580),
     // Schema 621: the faction leader who reported the cache.
     ...site.asker621?[narrativeFact(id+'-asker','Signalée par',site.asker621.name,questAskerFactionName621(site.asker621,source.worldFactions))]:[],
     ...site.items.map(p=>{const quality=p.apparel?.quality??p.weapon?.quality;return narrativeFact(id+'-item-'+p.id,ITEM_DEFINITIONS[p.item].label,String(p.quantity),quality?QUALITY_LABELS[quality]:undefined);}),
     ...(site.closed?.lost??[]).map(p=>narrativeFact(id+'-lost-'+p.id,ITEM_DEFINITIONS[p.item].label,String(p.quantity),'Non récupéré'))]);
  }
  const paid=nativePaidAiSiteFacts298(site,effectiveCore297(source));if(paid&&site.kind==='item-stash')add('paid-ai-site-'+site.id,site.closed?'history':'active','Informations de sites acquises',[{...row('paid-ai-site-'+site.id,paid.title,'Case '+site.tile+' · '+paid.status,paid.deadline+'. '+paid.detail,[narrativeButton('paid-ai-site-'+site.id+'-world','Inspecter sur le globe',async()=>{await host?.panel('world');focusNativePaidAiSite298(site.id);})]),presentation:'plain',compact:true},narrativeFact('paid-ai-site-'+site.id+'-risk','Risque',paid.risk)]);
 }
 // Schema 637: a running site quest can be dismissed (Core's Quest.dismissed):
 // it moves to the history tab and keeps running until it is restored.
 if(isQuestPrefs637(source.schemaVersion))for(const entry of entries){
  const match=/^(?:rescue|bandit|mineral|escape-ship|stash|paid-ai-site)-(\d+)$/.exec(entry.id);if(!match)continue;
  const site=source.worldSites263?.entries.find(s=>s.id===Number(match[1]));
  if(site?.kind!=='item-stash'||!activeSiteQuest637(site))continue;
  if(site.dismissed637)entry.tab='history';
  entry.rows.push({...row(entry.id+'-dismiss-637',site.dismissed637?'Quête masquée · elle continue':'Quête en cours',undefined,undefined,[narrativeButton(entry.id+'-dismiss-637-action',site.dismissed637?'Rétablir la quête':'Masquer la quête',fresh=>{
   const live=(fresh.world??fresh.campaign)?.worldSites263?.entries.find(s=>s.id===site.id);
   if(live?.kind==='item-stash'&&activeSiteQuest637(live))return send({type:'quest-dismiss',siteId:site.id,dismissed:!live.dismissed637});
  },{hint:site.dismissed637?'Ramener la quête parmi les quêtes actives.':'Ranger la quête dans l’historique ; elle continue et son délai court toujours.'})]),presentation:'plain',compact:true});
 }
 // Schema 637: Dialog_RewardPrefsConfig, one goodwill checkbox per faction that can give goodwill.
 const prefsRegistry=source.worldFactions;
 if(isQuestPrefs637(source.schemaVersion)&&prefsRegistry){
  const prefRows=prefsRegistry.factions.filter(f=>canEverGiveGoodwillRewards637(prefsRegistry,f.id)).map(f=>{
   const allowed=allowsGoodwillRewards637(source.worldSites263,f.id);
   return {...row('reward-prefs-'+f.id,f.name,allowed?'Bonne volonté acceptée':'Bonne volonté refusée',undefined,[narrativeButton('reward-prefs-'+f.id+'-toggle',allowed?'Refuser':'Accepter',fresh=>{
    const live=fresh.world??fresh.campaign;if(!live?.worldFactions||!canEverGiveGoodwillRewards637(live.worldFactions,f.id))return;
    return send({type:'quest-reward-prefs',factionId:f.id,allowGoodwill:!allowsGoodwillRewards637(live.worldSites263,f.id)});
   },{active:allowed,hint:allowed?'Les quêtes de cette faction ne proposeront plus de bonne volonté en récompense.':'Les quêtes de cette faction pourront de nouveau proposer de la bonne volonté.'})]),presentation:'plain' as const,compact:true};
  });
  if(prefRows.length)add('reward-prefs-637','available','Choisir les récompenses',[narrativeFact('reward-prefs-637-intro','Accepter de la bonne volonté en récompense des quêtes de chaque faction.'),...prefRows],true);
 }
 const questOutcome={Success:'Réussie',Fail:'Échouée',InvalidPreAcceptance:'Invalidée avant acceptation',Unknown:'Clôturée'} as const;
 for(const q of source.history407?.quests408??[]){
  if(q.hidden)continue;
  const id='rws-quest-'+q.id,receiptRows=[narrativeFact(id,q.title,questOutcome[q.outcome])];
  if(q.body)receiptRows.push(narrativeFact(id+'-description',q.body));
  const day=(ticks:number)=>'Jour '+(1+Math.floor(ticks/60000));
  if(q.appearanceCore!==undefined)receiptRows.push(narrativeFact(id+'-offer','Offre',day(q.appearanceCore)));
  if(q.acceptanceCore!==undefined)receiptRows.push(narrativeFact(id+'-accepted','Acceptation',day(q.acceptanceCore)));
  add(id,'history','Anciennes quêtes',receiptRows);
 }
 add('arrivals','available','Arrivées et départs',nativeArrivalRows(state,host!),!state.world?.arrivals?.pending);
 const counts:Record<QuestTab,number>={available:0,active:0,history:0};
 for(const entry of entries)counts[entry.tab]++;
 const previous=entries.find(entry=>entry.id===narrativeView.questSelected);
 // When a selected quest is accepted or concludes, follow it to its new
 // tab. An explicit tab switch clears the selection instead.
 if(previous&&narrativeView.questTab&&previous.tab!==narrativeView.questTab)narrativeView.questTab=previous.tab;
 const tab=narrativeView.questTab??(counts.available?'available':counts.active?'active':counts.history?'history':'available');
 if(entries.length)narrativeView.questTab=tab;
 const needle=colonistSearchText(narrativeView.questSearch.trim()),visible=entries.filter(entry=>entry.tab===tab&&(!needle||colonistSearchText([entry.kind,...entry.rows.flatMap(row=>[row.label,row.value??'',row.detail??''])].join(' ')).includes(needle)));
 const retained=visible.find(entry=>entry.id===narrativeView.questSelected);
 const selected=retained&&(!retained.auxiliary||narrativeView.questSelectionExplicit)?retained:visible.find(entry=>!entry.auxiliary)??visible[0];
 if(selected?.id!==narrativeView.questSelected)narrativeView.questSelectionExplicit=false;
 narrativeView.questSelected=selected?.id;
 rows.push({id:'quests-tabs',label:'',region:'toolbar',controlStyle:'tab',controls:([['available','Disponibles'],['active','Actives'],['history','Historique']] as const).map(([kind,label])=>
  narrativeButton(kind==='history'?'quests-history-toggle':'quests-tab-'+kind,`${label} (${counts[kind]})`,()=>{narrativeView.questTab=kind;narrativeView.questSelected=undefined;narrativeView.questSelectionExplicit=false;back();},{active:kind===tab}))});
 rows.push({id:'quests-search',label:'',region:'toolbar',hint:`${visible.length} / ${counts[tab]} quête(s)`,input:{value:narrativeView.questSearch,placeholder:'Rechercher…',maxLength:120,
  onCommit:narrativeGuard((_state,value:string)=>{narrativeView.questSearch=value;narrativeView.questSelected=undefined;narrativeView.questSelectionExplicit=false;back();})}});
 for(const entry of visible){
  const primary=entry.rows[0]!;
  rows.push({id:'quests-entry-'+entry.id,label:'',region:'navigation',controlStyle:'button',controls:[
   narrativeButton('quests-select-'+entry.id,primary.label,()=>{narrativeView.questSelected=entry.id;narrativeView.questSelectionExplicit=true;back();},
    {active:selected?.id===entry.id,hint:[entry.kind,primary.label,primary.value].filter(Boolean).join(' · ')})]});
 }
 if(!visible.length)rows.push({...narrativeFact('quests-empty-list',needle?'Aucune quête ne correspond à la recherche.':'Aucune quête dans cette liste.'),region:'navigation'});
 if(selected)rows.push({...narrativeHeading('quests-kind',selected.kind),region:'details'},...selected.rows.map(row=>({...row,region:'details' as const})));
 else rows.push({...narrativeFact('quests-empty-selected','Aucune quête sélectionnée.'),region:'details'});
 const navigationKey=JSON.stringify([narrativeIdentity(state),tab,narrativeView.questSearch]);
 return {id:'quests',title:'Quêtes',layout:'quests',width:NATIVE_QUESTS.width,height:NATIVE_QUESTS.height,navigationKey,
  contentKey:JSON.stringify([navigationKey,selected?.id]),rows,onClose:()=>void host?.panel(null)};
}

const menuView={identity:'',legacy:false,copies:false,custom:false};
function menuPanel(state:NativeUiState,actions:NativeUiActions):NativePage {
 const identity=narrativeIdentity(state);if(menuView.identity!==identity){menuView.identity=identity;menuView.legacy=false;menuView.copies=false;}
 const world=state.world,legacy:NativeRow[]=[],rows:NativeRow[]=[],commitment=world?.gameProfile?.saveMode==='commitment';
 const compact=(id:string,label:string,controls?:NativeControl[],detail?:string):NativeRow=>({...row(id,label,undefined,detail,controls),presentation:'plain',compact:true});
 const menuAction=(id:string,label:string,run:(fresh:NativeUiState)=>void|Promise<unknown>,disabled=false):NativeControl=>narrativeButton(id,label,run,{disabled});
 if(world){
  if(!world.climate)legacy.push(compact('legacy-climate','Saisons et météo',[menuAction('legacy-climate-adopt','Activer les saisons',fresh=>{if(fresh.world&&!fresh.world.climate)return send({type:'climate-adopt'});},state.busy)],'Activation prospective à l’heure actuelle ; aucune croissance passée ajoutée.'));
  if(!world.raids)legacy.push(compact('legacy-raids','Raids du camp',[menuAction('legacy-raids-adopt','Activer les raids',fresh=>{if(fresh.world&&!fresh.world.raids)return send({type:'enable-raids'});},state.busy)],'Calendrier historique : première attaque dans 3,5 à 4 jours, puis 6 à 8 jours après chaque issue.'));
  if(!world.raids?.mechanoid||world.schemaVersion>=197&&!world.raids.mechanoid.ranged)legacy.push(compact('legacy-mech-raids','Raids mécaniques futurs',[menuAction('legacy-mech-adopt','Admettre les raids mécaniques futurs',fresh=>{const value=fresh.world;if(value&&value.schemaVersion>=194&&value.raids?.profile==='cassandra-raids-v1'&&(!value.raids.mechanoid||value.schemaVersion>=197&&!value.raids.mechanoid.ranged))return send({type:'enable-mech-raids'});},state.busy||world.schemaVersion<194||world.raids?.profile!=='cassandra-raids-v1')],'Concurrence prospective aux occasions Cassandra à partir du jour 45. Aucun raid créé maintenant.'));
  if(!world.gameProfile&&!world.heatwaves)legacy.push(compact('legacy-heatwaves','Canicules du camp',[menuAction('legacy-heatwaves-adopt','Activer les canicules',fresh=>{if(fresh.world&&!fresh.world.gameProfile&&!fresh.world.heatwaves)return send({type:'enable-heatwaves'});},state.busy)],'Calendrier historique : première canicule dans 6 à 7 jours, sans exposition passée.'));
 }
 rows.push({...compact('menu-game','',[
  {...menuAction('menu-resume','Reprendre',fresh=>{if(!fresh.fault)return host?.panel(null);},state.busy||!!state.fault),active:true},
  menuAction('menu-save',commitment?'Sauvegarder (Engagement)':'Sauvegarder',fresh=>{if(fresh.hasGame&&!fresh.fault)return host?.save();},state.busy||!state.hasGame||!!state.fault),
  // Schema 646: Core's main menu offers no loading during a Commitment game.
  ...commitment?[]:[menuAction('menu-load','Charger',()=>host?.front('load'),state.busy)],
 ]),region:'navigation'});
 if(state.fault)rows.push({...compact('menu-fault',state.fault),region:'navigation'});
 // Schema 347 tutorial: Core's ChooseStoryteller step (Options, storyteller
 // settings) hands the game to a real storyteller and ends the tutorial.
 if(world&&tutorialMode347(world))rows.push(compact('menu-storyteller','Narrateur : Tuteur (tutoriel)',STORYTELLER_IDS_646.map((id,index)=>
  menuAction(index?`menu-choose-storyteller-${id}`:'menu-choose-storyteller',`Choisir ${STORYTELLER_LABELS_646[id]}`,fresh=>{if(fresh.world&&tutorialMode347(fresh.world))return send({type:'choose-storyteller',storyteller:`${id}-partial`,difficulty:'adventure-story'});},state.busy)),
 'Pendant le tutoriel, aucun incident ni alerte, difficulté Bâtisseur de communauté. Choisir un narrateur termine le tutoriel, en Récit d’aventure : raids, visiteurs, maladies et autres événements commencent à partir de maintenant.'));
 else if(world?.gameProfile){
  // Schema 646: Page_SelectStorytellerInGame, storyteller and difficulty can change at any time (Commitment too).
  const profile=world.gameProfile,narrator=STORYTELLER_IDS_646.find(id=>profile.storyteller===`${id}-partial`)??'cassandra';
  rows.push(compact('menu-storyteller',isDifficultySchema646(world.schemaVersion)?'Narrateur':`Narrateur : ${STORYTELLER_LABELS_646[narrator]}`,
   isDifficultySchema646(world.schemaVersion)?[storytellerSelect646('menu-storyteller-select',narrator,state.busy,storyteller=>send({type:'set-storyteller-646',storyteller}))]:[],`${STORYTELLER_DESCRIPTIONS_646[narrator]} ${DIFFICULTY_LABELS_646[profile.difficulty]}${commitment?' · Engagement':''} · Paramètres actifs de la partie.`));
  if(isDifficultySchema646(world.schemaVersion))for(const entry of difficultyRows646({prefix:'menu',choice:{difficulty:profile.difficulty,...profile.customDifficulty646?{custom:profile.customDifficulty646}:{}},
   disabled:state.busy,expanded:menuView.custom,toggle:()=>{menuView.custom=!menuView.custom;back();},
   apply:next=>send({type:'set-difficulty-646',difficulty:next.difficulty,...next.difficulty==='custom'?{custom:next.custom!}:{}})}))
   rows.push({...entry,presentation:'plain',compact:true});
 }
 const saved=state.saves,named=saved.filter(save=>save.kind==='named').length,automatic=saved.filter(save=>save.kind==='auto').length;
 rows.push({...compact('menu-saves','Sauvegardes',[
  ...(actions.openSaveManager?[menuAction('native-manage-saves','Gérer les sauvegardes',()=>host?.openSaveManager?.(),state.busy)]:[]),
  menuAction('menu-copies-toggle',menuView.copies?'Masquer les copies':'Copies disponibles ('+saved.length+')',()=>{menuView.copies=!menuView.copies;back();},state.busy),
  ...commitment?[]:[menuAction('menu-export','Exporter',fresh=>{if(fresh.hasGame&&!fresh.fault)return host?.exportSave();},state.busy||!state.hasGame||!!state.fault)],
 ],String(named)+' nommée'+(named===1?'':'s')+' · '+automatic+' automatique'+(automatic===1?'':'s')+' · '+saved.length+' au total'),presentation:'summary'});
 if(menuView.copies){
  if(!saved.length)rows.push(compact('menu-copies-empty','Aucune copie disponible.'));
  for(const save of saved)rows.push({...row('menu-save-'+save.key,save.label,({manual:'Manuelle',recovery:'Colonie précédente',named:'Nommée',auto:'Automatique',commitment:'Engagement'} as const)[save.kind],save.detail),presentation:'plain',compact:true});
 }
 const settings=[
  ...(actions.openOptions?[menuAction('native-options','Options',()=>host?.openOptions?.(),state.busy)]:[]),
  ...(actions.openHelp?[menuAction('native-help','Aide',()=>host?.openHelp?.(),state.busy)]:[]),
 ];
 if(settings.length)rows.push({...compact('native-menu-details','',settings),region:'navigation'});
 const exchanges:NativeControl[]=[
  ...(actions.openVisitorTrade?[menuAction('native-visitor-trade','Visiteurs et commerce',()=>host?.openVisitorTrade?.(),state.busy)]:[]),
  ...(actions.openOrbitalTrade?[menuAction('native-orbital-trade','Commerce orbital',()=>host?.openOrbitalTrade?.(),state.busy)]:[]),
  ...(world&&world.schemaVersion>=298&&isCorePhysicalSchema297(world.schemaVersion)&&actions.openFactionComms298?[menuAction('native-faction-comms298','Communications de faction',()=>host?.openFactionComms298?.(),state.busy)]:[]),
 ];
 if(exchanges.length)rows.push({...compact('native-menu-trade','Échanges',exchanges),presentation:'record'});
 rows.push({...compact('menu-new','',[
  menuAction('menu-create','Nouvelle colonie',()=>host?.front('create'),state.busy),
  menuAction('menu-home','Accueil',()=>host?.front('home'),state.busy),
 ]),region:'navigation'});
 if(legacy.length){
  rows.push(compact('menu-legacy','Anciennes parties',[
   {...menuAction('menu-legacy-toggle',menuView.legacy?'Masquer les réglages historiques':'Réglages historiques ('+legacy.length+')',()=>{menuView.legacy=!menuView.legacy;back();},state.busy),glyph:menuView.legacy?'collapse':'expand'},
  ],'Activations prospectives des anciens formats ; aucune activation au simple dépliage.'));
  if(menuView.legacy)rows.push(...legacy);
 }
 const close=narrativeGuard(()=>host?.panel(null));
 return {id:'menu',title:'Menu',contentKey:identity,layout:'menu',forcePause:true,width:NATIVE_MENU.width,height:NATIVE_MENU.height,rows,onClose:close};
}


/** Refresh confirmed readers while an owned native editor keeps its draft. */
/** A genuine window close discards its local view, not orders already sent,
 * copied schedules, world facts, or the currently armed map tool. */
export function resetNativePanelSession(panel:NativeUiState['panel']):void{
 if(!panel)return;panelSessionRevision++;
 switch(panel){
  case 'architect':architectSearch='';architectCollapsed=false;architectCategory=undefined;break;
  case 'history':Object.assign(narrativeView,{historySearch:'',historyAll:false,historyPinnedOnly:false,historyTab:'messages',historySelected:undefined,historyShowLetters:true,historyShowMessages:true});break;
  case 'quests':Object.assign(narrativeView,{questTab:undefined,questSelected:undefined,questSearch:'',questSelectionExplicit:false});narrativeView.tradeChoices.clear();break;
  case 'menu':menuView.legacy=menuView.copies=false;break;
  case 'work':colonistTableSearches.work='';delete colonistTableSorts.work;workSort=undefined;break;
  case 'assign':colonistTableSearches.assign='';delete colonistTableSorts.assign;break;
  case 'schedule':colonistTableSearches.schedule='';delete colonistTableSorts.schedule;scheduleBrush='anything';break;
  case 'animals':case 'wildlife':Object.assign(animalTableViews[panel],{search:'',filter:'all',sort:undefined});break;
  case 'research':resetNativeResearch();break;
  case 'world':resetNativeWorldSession();break;
 }
}
export function syncNativePanelState(state:NativeUiState,actions:NativeUiActions):void {
 latest=state;host=actions;
 syncNativeWorldState(state,actions);
 const source=state.world??state.campaign,identity=state.world?`${state.world.seed}:${state.world.width}:${state.world.height}`:state.campaign?`campaign:${state.campaign.campaignSeed}`:'none';
 if(identity!==lastIdentity||(source&&source.tick<lastTick)){resetNativeResearch();scheduleClipboard=undefined;architectSearch='';architectCollapsed=false;architectCategory=undefined;lastIdentity=identity;}
 lastTick=source?.tick??-1;
}
/** Builds data for native meshes. It never reads a legacy control or emits HTML. */
function buildNativePanelContent(state:NativeUiState,actions:NativeUiActions):NativePage|null {
 syncNativePanelState(state,actions);
 if(state.panel===null)return null;
 if(state.panel==='menu')return menuPanel(state,actions);
 if(state.panel==='history')return historyPanel(state);
 if(state.panel==='quests')return questsPanel(state);
 if(state.panel==='world')return buildNativeWorld(state,actions);
 const world=state.world;
 if(!world)return {id:'no-local-map',title:'Carte locale nécessaire',rows:[row('no-local-map-message','Cette campagne n’a pas de carte locale active.')],onClose:()=>void actions.panel(null)};
 switch(state.panel){
  case 'architect':return architect(state,actions,world);
  case 'work':return workPanel(world);
  case 'schedule':return schedulePanel(world);
  case 'assign':return assignPanel(world);
  case 'animals':return animalsPanel(world);
  case 'wildlife':return wildlifePanel(state,world);
  case 'research':return buildNativeResearch(world,{...actions,command:send},redraw);
 }
}
export function buildNativePanel(state:NativeUiState,actions:NativeUiActions):NativePage|null {
 const page=buildNativePanelContent(state,actions);
 return page?liveNativePage({...page,textEntities:page.textEntities??nativeTextEntitiesFor(state.world,state.campaign)},state,
  (next,callbacks)=>next.panel===state.panel?buildNativePanel(next,callbacks):null):null;
}

export function selectNativeQuest(id:string):void{
 narrativeView.questSelected=id;narrativeView.questSelectionExplicit=true;narrativeView.questSearch='';
}
import {describeJoinerThreat444} from '../sim/joiner-threat-444';
