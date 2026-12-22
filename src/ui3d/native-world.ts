import {adjustedCount} from './native-quantity';
import {findCaravanPile619} from '../sim/caravan-corpse-contents-619.ts';
import type {NativeUiState,NativeUiActions,NativePage,NativeRow,NativeControl} from './native-contract';
import {liveNativePage} from './native-page-refresh';
import type {World,Pawn,Command,MaterialPile} from '../sim/types';
import {TICKS_PER_DAY} from '../sim/types';
import {COLONY_NAME_LIMIT_657,NAMES_SCHEMA_657,settlementName657} from '../sim/names-657';
import {caravanBanishPreview616} from '../sim/caravan-banish-616';
import {BIOME_LABELS,HILLINESS_LABELS} from '../sim/site';
import {factionDescription,factionLeaderTitle,factionTypeLabel as loreFactionTypeLabel} from '../lore/lore-text';
import type {CampaignGroupSummary,WorldGroupRecord} from '../sim/world-map-state';
import type {GroupPanelSnapshot,GroupPanelFacts,GroupDraft} from '../ui/group-panel';
import type {GroupFormationPreview,GroupMassView} from '../sim/group-panel-state';
import type {RetainedArrival261} from '../sim/caravan-encounter-state-261';
import type {CommercialBuyLine,CommercialStockPile} from '../sim/commercial-state';
import {ITEM_DEFINITIONS} from '../sim/items';
import {QUALITY_LABELS,weaponLabel} from '../sim/equipment-rules';
import {apparelLabel,apparelHitPointsMaximum525} from '../sim/apparel-rules';
import {isColonist} from '../sim/affiliation';
import {campaignUIFacts,mapDisplayName,groupDisplayLabel,readMapRegistryState,readJumpToEntries,type CampaignUIState} from '../ui/map-registry-adapter';
import {groupWorld,groupEntryActions} from '../sim/world-map-authority';
import {groupMemberChoices,groupSourceChoices,previewGroupFormation,groupRoutePreview,groupPermission,groupTradeQuote} from '../sim/group-authority';
import {actualCampReform260,reformMemberReason260,reformSourceChoices260,previewGroupReform260} from '../sim/group-reform-260';
import {worldTargetRetreatAvailable263} from '../sim/world-target-access-263';
import {previewPlayerRetreat261} from '../sim/caravan-player-retreat-261';
import {groupAnimalChoices256} from '../sim/group-animal-formation-256';
import {groupBedrollChoices256} from '../sim/group-bedroll-loading-256';
import {validGroupFreightPack258,groupFreightUnitMass258,groupPackedMassGrams258} from '../sim/group-freight-contract-258';
import {groupSplitCommand256,groupMergeCommand256} from '../ui/group-reorganization-panel-256';
import {travelActorLabel256,travelAnimalNeeds256,travelPackLabel256,travelAnimals256,travelPacks256} from '../ui/group-travel-readers-256';
import {quoteGroupGift274} from '../sim/group-gift-274';
import {quoteTradeRequestFulfill284} from '../sim/trade-request-fulfill-284';
import {tradeRequestContent284} from '../sim/trade-request-content-284';
import type {TradeRequest284} from '../sim/trade-request-state-284';
import {quoteMeetingTrade261,type MeetingTradeLine261} from '../sim/caravan-meeting-trade-261';
import {previewGroupItinerary,previewGenericItinerary261,type GroupTravelEstimateResult} from '../sim/group-travel-estimate';
import {worldTargetChoices263,worldSiteLabel263} from '../ui/world-target-ui-263';
import {effectiveCore297} from '../sim/core-phase-297';
import {worldTargetActions263} from '../sim/world-target-access-263';
import type {WorldEntryTarget263,WorldSite263} from '../sim/world-sites-state-263';
import {worldSettlementAccess256} from '../sim/world-faction-access';
import {WORLD_FACTION_DEFINITIONS_256} from '../sim/world-faction-catalog';
import {worldGoodwillChange274,worldNaturalGoodwill274} from '../sim/world-diplomacy-274';
import {nativeFactionColor} from './native-faction-color';
import {NATIVE_FACTIONS} from './native-main-tab-metrics';
import {settlementProximityWarning263} from '../sim/world-settlement-proximity-263';
import {settlementProximityText263} from '../ui/settlement-proximity-263';
import {planetTile,planetTileCount,planetGeography256} from '../sim/planet-geography-256';
import {worldFeaturesShown607} from '../sim/world-features-607';
import {scoutEligible} from '../sim/caravan-trip';
import {commercialPreparationReason,previewCommercialLoading} from '../sim/commercial-loading';
import {commercialPhaseView,commercialCargoSources} from '../ui/commercial-panel';
import {quoteCommercial,quoteCommercialSell} from '../sim/commercial-post';
import {reservedSourcesByPile} from '../sim/materials';
import {itemCard,openStatCard} from './native-stat-card';
import {createNativeWorldTradeDraft,worldTradeAmount,type NativeWorldTradeDraft,type WorldTradeGood,type WorldTradeView} from './native-world-trade-draft';
import {createNativeTradeRequestDelivery,type NativeTradeDeliveryView} from './native-trade-request-delivery';
import type {CaravanEncounterProgressMessage261,CampEntryProgressMessage256} from '../bridge/protocol';
import type {NativeWorldMarker,NativeWorldRoutePreview} from './native-world-selection';

/** Every draft below contains choices/quantities only, never cloned owners. */
type NativeWorldState=NativeUiState&{caravanProgress?:CaravanEncounterProgressMessage261;campProgress?:CampEntryProgressMessage256};
type NativeWorldActions=NativeUiActions&{cancelCampEntry?:(id:number,groupId:number)=>Promise<unknown>};
let state:NativeWorldState|undefined,actions:NativeWorldActions|undefined;
let tab:'maps'|'groups'|'individual'|'factions'='maps';
let selectedTile:number|undefined;
let selectedObjects:readonly string[]=[];
let scope='',campaignIdentity='',scopeRevision=0,lastTick=-1,pending=false;
let worldJumpIdentity='',worldJumpKey='';
let activeWorldTrade:NativeWorldTradeDraft|undefined,shownWorldPage:NativePage|undefined,tradeOpenRevision=0;
let activeDelivery:ReturnType<typeof createNativeTradeRequestDelivery>|undefined;
let deliverySyncRevision:number|undefined,deliverySyncTick:number|undefined;
const kg=(grams:number)=>`${(grams/1000).toLocaleString('fr-FR',{maximumFractionDigits:3})} kg`;
const days=(core:number)=>`${Math.max(0,core/(TICKS_PER_DAY*10)).toLocaleString('fr-FR',{maximumFractionDigits:2})} j`;
const b=(id:string,label:string,onActivate:NativeControl['onActivate'],extra:Partial<NativeControl>={}):NativeControl=>({id,label,onActivate,...extra});
const r=(id:string,label:string,value?:string,detail?:string,controls?:NativeControl[]):NativeRow=>({id,label,value,detail,controls});
const source=():CampaignUIState=>{const value=state?.world??state?.campaign;if(!value)throw Error('La campagne n’est plus disponible.');return value;};
const local=():World=>{if(!state?.world)throw Error('Affichez la vraie carte locale avant cette opération.');return state.world;};
function show(page:NativePage):void {
 if(activeWorldTrade&&!activeWorldTrade.owns(page)){activeWorldTrade.dispose();activeWorldTrade=undefined;}
 if(activeDelivery&&!activeDelivery.owns(page)){activeDelivery.dispose();activeDelivery=undefined;}
 shownWorldPage=page;actions?.showPage(page);
}
function liveWorldPage(page:NativePage,next:NativeUiState,callbacks:NativeUiActions,build:NonNullable<NativePage['refreshFromState']>):NativePage {
 return liveNativePage(page,next,(fresh,host)=>{
  update(fresh,host);const replacement=build(fresh,host);
  if(shownWorldPage===page)shownWorldPage=replacement??undefined;
  return replacement;
 });
}
const worldPageCurrent=(page:NativePage)=>shownWorldPage===page&&(actions?.isCurrentPage?.(page)??true);
function rootPage():void {if(state&&actions)show(buildNativeWorld(state,actions));}
function page(id:string,title:string,rows:NativeRow[],controls:NativeControl[]=[],back:()=>void=rootPage):NativePage {return {id,title,rows,width:8.2,modal:true,actions:[...controls,b(`${id}-back`,'Retour',back)],onClose:back};}
function integer(value:string,min=0,max=Number.MAX_SAFE_INTEGER):number {const n=Number(value);if(value.trim()===''||!Number.isSafeInteger(n)||n<min||n>max)throw Error(`Entier de ${min} à ${max} requis.`);return n;}
function numberRow(id:string,label:string,value:number,commit:(value:number)=>void,min=0,max=Number.MAX_SAFE_INTEGER,detail?:string,transfer=false):NativeRow{
 const input:NonNullable<NativeRow['input']>={value:String(value),kind:'number',onCommit:text=>{const next=integer(text,min,max);commit(next);input.value=String(next);return true;}};
 const controls=[
  b(`${id}-less`,'−',gesture=>commit(adjustedCount(value,-1,min,max,gesture)),{disabled:value<=min}),
  b(`${id}-more`,'+',gesture=>commit(adjustedCount(value,1,min,max,gesture)),{disabled:value>=max}),
 ];
 if(transfer){
  controls.unshift(b(`${id}-none`,'<<',()=>commit(min),{disabled:value<=min,hint:'Ne rien embarquer'}));
  controls.push(b(`${id}-all`,'>>',()=>commit(max),{disabled:value>=max,hint:'Tout embarquer'}));
 }
 return {id,label,detail,input,controls};
}
function quantities(values:ReadonlyMap<number,number>):CommercialBuyLine[]{return [...values].filter(([,n])=>n!==0).map(([pileId,quantity])=>{if(!Number.isSafeInteger(quantity)||quantity<0)throw Error('Quantité entière positive ou nulle requise.');return {pileId,quantity};}).sort((a,b)=>a.pileId-b.pileId);}
function toggle(set:Set<number>,id:number):void {set.has(id)?set.delete(id):set.add(id);}
function actorNeeds(pawn:Pawn):string{return `Faim ${Math.round(pawn.hunger)} % · repos ${Math.round(pawn.rest)} % · ${pawn.state}${pawn.prisoner?' · Prisonnier':''}`;}
function tileLabel(id:number):string {const planet=source().planet,tile=planet&&planetTile(planet,id);return tile?`Case ${id} · ${tile.biome==='ocean'?'Océan':tile.biome==='lake'?'Lac':BIOME_LABELS[tile.biome]} · ${HILLINESS_LABELS[tile.hilliness]}`:`Case ${id}`;}
function changeTab(next:typeof tab):void {tab=next;rootPage();}
export function setNativeWorldTab(next:'maps'|'groups'|'individual'|'factions'):void {tab=next;}
export function resetNativeWorldSession():void{
 tab='maps';selectedTile=undefined;selectedObjects=[];worldJumpKey='';formation=undefined;tradeOpenRevision++;
 activeWorldTrade?.dispose();activeWorldTrade=undefined;activeDelivery?.dispose();activeDelivery=undefined;shownWorldPage=undefined;
 factionBrowser.search='';factionBrowser.sort='name';scope=`${campaignIdentity}:${++scopeRevision}`;
}
async function send(command:Command):Promise<unknown>{
 const current=actions?.readState?.()??state;
 if(!actions||current?.busy||current?.fault||pending)throw Error(current?.fault??'Attendez la fin de l’opération courante.');
 pending=true;
 try {const result=await actions.command(command);if(result&&typeof result==='object'&&'ok'in result&&result.ok===false)throw Error('reason'in result&&typeof result.reason==='string'?result.reason:'Commande refusée.');return result;}
 finally {pending=false;actions.refresh();}
}
async function pause():Promise<void>{if(!actions)throw Error('La pause est indisponible.');await actions.speed(0);}
/** The player's names from the World tab, at any time (Core asks once). */
function renameColony657(kind:'faction'|'settlement',current:string,back:()=>void=rootPage):void {
 const id=`colony-rename-${kind}`;let draft=current;
 const accept=b(`${id}-confirm`,'OK',async()=>{await send({type:'colony-names-657',[kind]:draft.trim()});back();});
 show({...page(id,kind==='faction'?'Nom de votre faction':'Nom de la colonie',[{...r(`${id}-input`,'Nom',undefined,'1 à 64 caractères, sans \\ / : * ? " < > | ni crochets.'),input:{value:draft,maxLength:COLONY_NAME_LIMIT_657,onCommit:value=>{draft=value;}}}],[accept],back),forcePause:true,onAccept:()=>accept.onActivate()});
}
const canRename657=():boolean=>!!state?.world&&Number(state.world.schemaVersion)>=NAMES_SCHEMA_657;
function confirm(id:string,title:string,rows:NativeRow[],commit:()=>Promise<unknown>,back:()=>void=rootPage):void {
 const accept=b(`${id}-confirm`,'Confirmer',async()=>{await commit();back();});
 show({...page(id,title,rows,[accept],back),forcePause:true,onAccept:()=>accept.onActivate()});
}
/** Schema 616: CaravanAbandonOrBanishUtility's Banish button and
 * PawnBanishUtility.GetBanishPawnDialogText. */
function banishButton616(s:GroupPanelSnapshot,groupId:number,id:number,name:string):NativeControl[] {
 const g=s.group;if(!g||!('members'in g)||Number(s.world.schemaVersion)<616)return [];
 let preview:ReturnType<typeof caravanBanishPreview616>;
 // A presentation without the campaign calendar shows no Banish button.
 try{preview=caravanBanishPreview616(s.world,g,id);}catch{return [];}
 if(!preview.ok)return preview.reason.startsWith('Impossible')?[b(`group-member-${id}-banish`,'Bannir',()=>undefined,{disabled:true,hint:preview.reason,icon:'banish'})]:[];
 const animal=preview.target.kind==='animal',prisoner=preview.target.kind==='prisoner';
 const thoughts=preview.guilty?'Coupable : son bannissement n’attristera personne.'
  :animal?(preview.leftToDie?'Son maître lié le vivra comme une mort.':'Son maître lié en sera triste (−6, six jours).')
  :prisoner?(preview.leftToDie?'Les colons en seront tristes (−4, six jours).':'Aucune pensée pour les colons.')
  :preview.leftToDie?'Les colons en seront tristes (−6, six jours) et ses proches le pleureront.':'Les colons en seront tristes (−3, six jours).';
 const rows:NativeRow[]=[r(`group-banish-${id}-question`,`Bannir ${name} de la caravane ?`,animal?'L’animal sera abandonné ici.':'Cette personne quittera la caravane avec ses vêtements et son équipement ; son inventaire reste aux autres.')];
 if(preview.leftToDie)rows.push(r(`group-banish-${id}-death`,'Abandon à une mort probable',`Blessé, malade ou exposé à une température dangereuse sur cette case, ${name} a quatre chances sur cinq d’y mourir.`));
 rows.push(r(`group-banish-${id}-thoughts`,'Humeur',thoughts));
 return [b(`group-member-${id}-banish`,'Bannir',()=>confirm(`group-banish-${id}`,'Bannir',rows,()=>send({type:'caravan-banish616',groupId,pawnId:id}),()=>groupDetail(groupId)),{icon:'banish',hint:`Bannir ${name} de la caravane.`})];
}
function groupRow(id:number):CampaignGroupSummary {const row=campaignUIFacts(source())?.groups.find(g=>g.id===id);if(!row)throw Error('Cette caravane n’existe plus.');return row;}
function snapshot(groupId:number|null=null):GroupPanelSnapshot {
 const input=source(),campaign=campaignUIFacts(input),row=groupId===null?undefined:campaign?.groups.find(g=>g.id===groupId),world=groupId===null?('width'in input?input:groupWorld(input,null)):groupWorld(input,groupId);
 if(!world||groupId!==null&&!row)throw Error('Le contexte confirmé de cette caravane n’est plus disponible.');
 return {world,planet:input.planet,group:groupId===null?world.group:row!.state,losses:world.groupLosses??[],campaign,originMapId:row?.localMapId??row?.originMapId??campaign?.activeMapId??world.worldMaps?.selectedMapId??0,...groupId!==null?{entryActions:groupEntryActions(input,groupId)}:{}};
}
/** Same sim readers as group-adapter, without its transitive legacy globe/CSS. */
function facts(s:GroupPanelSnapshot,retreat=false):GroupPanelFacts {
 const world=s.world,site=(world.worldMaps?.sites??(world.campaignMap?.revision===2?world.campaignMap.maps:[])).find(m=>m.id===(world.campaignMap?.revision===2?world.campaignMap.activeMapId:world.worldMaps?.selectedMapId));
 const canRetreat=world.schemaVersion>=261&&!world.group&&!!site&&(site.kind==='battlefield'||worldTargetRetreatAvailable263(world,site)),reform=actualCampReform260(world)&&!world.group&&!(canRetreat&&retreat),origin=s.campaign?.maps.find(m=>m.id===s.originMapId)??world.worldMaps?.sites.find(m=>m.id===s.originMapId);
 return {...groupPermission(world),...!s.group&&origin?.tile!==null&&origin?.tile!==undefined?{originTile:origin.tile,originLabel:mapDisplayName(origin)}:{},canRetreat,retreat:canRetreat&&retreat,reform,maximumSources:world.piles.length,...canRetreat&&site?.tile!==null?{retreatTile:site?.tile??undefined}:{},candidates:reform?world.pawns.filter(p=>p.state!=='dead').map(pawn=>{const reason=reformMemberReason260(world,pawn);return {pawn,ok:!reason,...reason?{reason}:{}};}):groupMemberChoices(world),sources:reform?reformSourceChoices260(world):groupSourceChoices(world),animals:groupAnimalChoices256(world),bedrolls:reform?world.packed.filter(p=>p.owner.type==='ground'||p.owner.type==='inventory').map(pack=>{const ok=validGroupFreightPack258(pack,world,world.schemaVersion);return {pack,ok,...!ok?{reason:'Miniature ou composants inadmissibles.'}:{}};}):groupBedrollChoices256(world)};
}
const warnings:Record<string,string>={'no-food':'Presque aucune nourriture admissible.','short-food':'Moins de cinq jours de nourriture estimés.','rot-soon':'Au moins 75 % de la nutrition risque de pourrir avant cinq jours.','disliked-food':'Au moins la moitié des aliments humains risque de déplaire.','no-social':'Aucun membre choisi ne peut assurer les échanges sociaux.'};
function provisionsRows(value:GroupTravelEstimateResult|undefined):NativeRow[]{if(!value)return [];if(!value.ok)return [r('provisions-refused','Estimation indisponible',value.reason)];return [r('provisions-food','Autonomie alimentaire',`${value.foodDays.toLocaleString('fr-FR',{maximumFractionDigits:2})} j`,`${value.nutrition.toLocaleString('fr-FR',{maximumFractionDigits:2})} nutrition · cueillette ${value.forageNutritionPerDay.toLocaleString('fr-FR',{maximumFractionDigits:2})}/jour · conservation ${value.rotDays.toLocaleString('fr-FR',{maximumFractionDigits:2})} j`),...value.warnings.map(w=>r(`warning-${w}`,'Avertissement',warnings[w]??w))];}
function massRows(mass:GroupMassView):NativeRow[]{return [r('mass-total','Charge',`${kg(mass.grams)} / ${kg(mass.capacityGrams)}`,`Rations ${mass.rations} · pemmican ${mass.pemmicanUnits} · nutrition ${mass.provisionNutrition.toLocaleString('fr-FR',{maximumFractionDigits:2})}${mass.ridingFactor!==undefined?` · monture ×${mass.ridingFactor.toFixed(2)}`:''}`),...mass.byMember.map(m=>r(`mass-${m.pawnId}`,`Porteur #${m.pawnId}`,`${kg(m.grams)} / ${kg(m.capacityGrams)}`))];}
function commercialDraftRows(world:World,pawnId:number|undefined,quantity:number,silver:number,cargo:CommercialBuyLine[]):NativeRow[]{
 const pawn=world.pawns.find(pawn=>pawn.id===pawnId);if(!pawn)return [r('commercial-draft-missing','Choisissez le voyageur pour calculer la charge.')];
 const mass=previewCommercialLoading(world,pawn,quantity,silver,cargo.length?cargo:undefined);return mass?[r('commercial-draft-mass','Charge du brouillon',`${kg(mass.grams)} / ${kg(mass.capacityGrams)}`,mass.grams>mass.capacityGrams?'La charge dépasse la capacité du voyageur.':undefined)]:[r('commercial-draft-refusal','Chargement du brouillon non admissible')];
}

/** Only the trade drafts reread the host here. Other world operations keep
 * their existing send/preview contract. A replacement campaign with the same
 * seed is nevertheless a different owner if its session epoch changed. */
function liveTradeScope():string {
 const callbacks=actions,fresh=callbacks?.readState?.()??state;
 if(!callbacks||!fresh||fresh.busy||fresh.fault||pending)throw Error(fresh?.fault??'Attendez la fin de l’opération courante.');
 update(fresh,callbacks);return JSON.stringify([fresh.epoch,scope]);
}
async function checkTradeOpening():Promise<string>{
 const start=liveTradeScope(),token=++tradeOpenRevision,origin=shownWorldPage&&actions?.isCurrentPage?.(shownWorldPage)?shownWorldPage:undefined;
 await Promise.resolve();
 if(liveTradeScope()!==start||token!==tradeOpenRevision||origin&&actions?.isCurrentPage&&!actions.isCurrentPage(origin))throw Error('Le contexte commercial a changé. Rouvrez le commerce.');
 return start;
}
function openWorldTrade(config:Omit<Parameters<typeof createNativeWorldTradeDraft>[0],'show'|'isCurrent'|'send'>):void {
 activeWorldTrade?.dispose();
 const owner=createNativeWorldTradeDraft({...config,show,send,isCurrent:page=>activeWorldTrade===owner&&(actions?.isCurrentPage?.(page)??true)});
 activeWorldTrade=owner;try{owner.open();}catch(error){owner.dispose();if(activeWorldTrade===owner)activeWorldTrade=undefined;throw error;}
}
const cash=(piles:readonly MaterialPile[],owner?:number)=>piles.reduce((sum,pile)=>sum+(pile.item==='silver'&&pile.owner.type==='inventory'&&(owner===undefined||pile.owner.pawnId===owner)?pile.quantity:0),0);
const postCash=(piles:readonly CommercialStockPile[])=>piles.reduce((sum,pile)=>sum+(pile.item==='silver'?pile.quantity:0),0);
function worldTradeGood(pile:MaterialPile|CommercialStockPile,side:WorldTradeGood['side'],available:number,unitPrice:number|null,refusal?:string):WorldTradeGood {
 const quality=pile.book?.quality??pile.weapon?.quality??pile.apparel?.quality;
 const label=pile.book?pile.book.title:'owner'in pile&&pile.weapon?weaponLabel(pile):'owner'in pile&&pile.apparel?apparelLabel(pile):ITEM_DEFINITIONS[pile.item].label;
 const detail=[quality?QUALITY_LABELS[quality]:undefined,'owner'in pile&&pile.owner.type==='inventory'?`Porteur n° ${pile.owner.pawnId}`:undefined,'owner'in pile&&pile.apparel?`${pile.apparel.hitPoints}/${apparelHitPointsMaximum525(pile)} PV`:pile.damage!==undefined?`Usure ${pile.damage}`:undefined].filter(Boolean).join(' · ');
 return {id:pile.id,label,side,available,unitPrice,refusal,icon:`item-${pile.item}`,detail:detail||undefined,info:()=>{if(actions)openStatCard(actions,itemCard(pile.item,undefined,pile as Partial<MaterialPile>));}};
}
function returnToGroupTrade(id:number,openedScope:string):void {
 try{if(liveTradeScope()===openedScope&&campaignUIFacts(source())?.groups.some(group=>group.id===id)){groupDetail(id);return;}}catch{/* The visit ended; the world root remains available. */}
 rootPage();
}

interface Formation {scope:string;mapId:number;retreat:boolean;members:Set<number>;animals:Set<number>;packs:Set<number>;sources:Map<number,number>;sourceItem?:MaterialPile['item'];sourcePage:number;destination?:number;stationary:boolean}
let formation:Formation|undefined;
function formationContext(draft:Formation):{s:GroupPanelSnapshot;f:GroupPanelFacts}{
 if(draft.scope!==scope)throw Error('La partie a changé. Préparez de nouveau le départ.');
 const s=snapshot();if(s.originMapId!==draft.mapId||s.group)throw Error('La carte ou sa formation a changé. Reprenez le départ.');return {s,f:facts(s,draft.retreat)};
}
function formationDraft(d:Formation,f:GroupPanelFacts):GroupDraft {return {memberIds:[...d.members],sources:quantities(d.sources),animalIds:[...d.animals],packedIds:[...d.packs],...f.reform&&d.stationary?{}:{destination:d.destination}};}
function previewFormation(d:Formation):GroupFormationPreview {const {s,f}=formationContext(d),draft=formationDraft(d,f);if(f.retreat)return draft.destination===undefined?{ok:false,reason:'Choisissez la direction de fuite.'}:previewPlayerRetreat261(s.world,{type:'group-start',retreat261:true,originMapId:s.originMapId,...draft,destination:draft.destination});return f.reform?previewGroupReform260(s.world,{originMapId:s.originMapId!,...draft}):draft.destination===undefined?{ok:false,reason:'Choisissez une destination.'}:previewGroupFormation(s.world,draft.memberIds,draft.sources,draft.destination,draft.packedIds,draft.animalIds);}
function openFormation(retreat=false):void {
 const s=snapshot(),f=facts(s,retreat);if(s.group)throw Error('Une formation est déjà engagée sur cette carte.');
 if(!f.actions.start.ok&&!f.reform&&!f.retreat)throw Error(f.actions.start.reason??'Ce départ n’est pas admissible.');
 formation={scope,mapId:s.originMapId!,retreat,members:new Set(),animals:new Set(),packs:new Set(),sources:new Map(),sourcePage:0,destination:retreat?f.retreatTile:selectedTile,stationary:!!f.reform};renderFormation(formation);
}
function renderFormation(d:Formation):void {
 const {s,f}=formationContext(d),rows:NativeRow[]=[r('formation-origin','Origine',f.originLabel,`Case ${f.originTile}. ${f.reform?'Reformation directe depuis les originaux du camp.':'Rassemblement, prises et sortie physiques des mêmes personnes et biens.'}`),r('formation-choice','Sélection',`${d.members.size} personnes · ${d.animals.size} animaux · ${d.packs.size} meubles`)];
 if(f.reform)rows.push(r('formation-stationary','Destination',d.stationary?'Rester sur place':'Partir vers une destination',undefined,[b('formation-stationary-toggle',d.stationary?'Sans destination':'Avec destination',()=>{d.stationary=!d.stationary;renderFormation(d);},{active:d.stationary})]));
 if(!d.stationary)rows.push(numberRow('formation-destination','Case de destination',d.destination??0,n=>{d.destination=n;renderFormation(d);},0,s.planet?planetTileCount(s.planet)-1:0));
 for(const choice of f.candidates){const p=choice.pawn;rows.push(r(`formation-person-${p.id}`,p.name,actorNeeds(p),choice.reason,[b(`formation-person-${p.id}-toggle`,d.members.has(p.id)?'Choisi':'Choisir',()=>{toggle(d.members,p.id);renderFormation(d);},{active:d.members.has(p.id),disabled:!choice.ok&&!d.members.has(p.id)})]));}
 for(const choice of f.animals??[]){const a=choice.animal;rows.push(r(`formation-animal-${a.id}`,travelActorLabel256(a),travelAnimalNeeds256(a),choice.reason,[b(`formation-animal-${a.id}-toggle`,d.animals.has(a.id)?'Choisi':'Choisir',()=>{toggle(d.animals,a.id);renderFormation(d);},{active:d.animals.has(a.id),disabled:!choice.ok&&!d.animals.has(a.id)})]));}
 for(const choice of f.bedrolls??[]){const pack=choice.pack,grams=groupPackedMassGrams258(pack,s.world.schemaVersion);rows.push(r(`formation-pack-${pack.building.id}`,travelPackLabel256(pack),grams===undefined?'Masse inconnue':kg(grams),choice.reason,[b(`formation-pack-${pack.building.id}-toggle`,d.packs.has(pack.building.id)?'Choisi':'Choisir',()=>{toggle(d.packs,pack.building.id);renderFormation(d);},{active:d.packs.has(pack.building.id),disabled:!choice.ok&&!d.packs.has(pack.building.id)})]));}
 const sourceItems=new Map<MaterialPile['item'],string>();
 for(const choice of f.sources)if(!sourceItems.has(choice.pile.item))sourceItems.set(choice.pile.item,ITEM_DEFINITIONS[choice.pile.item].label);
 if(d.sourceItem!==undefined&&!sourceItems.has(d.sourceItem)){delete d.sourceItem;d.sourcePage=0;}
 rows.push(r('formation-sources-filter','Type de bien',undefined,undefined,[b('formation-item-filter',d.sourceItem===undefined?'Tous les biens':sourceItems.get(d.sourceItem)!,()=>{},{select:{
  value:d.sourceItem??'',options:[{value:'',label:'Tous les biens'},...[...sourceItems].map(([value,label])=>({value,label}))],onChange:value=>{
   if(formation!==d)throw Error('Reprenez le brouillon courant.');
   const fresh=formationContext(d).f.sources,item=value===''?undefined:fresh.find(choice=>choice.pile.item===value)?.pile.item;
   if(value!==''&&item===undefined)throw Error('Ce type de bien n’est plus dans les sources disponibles.');
   d.sourceItem=item;d.sourcePage=0;renderFormation(d);
  },
 }})]));
 const sourceChoices=d.sourceItem===undefined?f.sources:f.sources.filter(choice=>choice.pile.item===d.sourceItem);
 const sourcePageSize=16,totalSources=sourceChoices.length;
 d.sourcePage=Math.min(d.sourcePage,Math.max(0,Math.ceil(totalSources/sourcePageSize)-1));
 const sourceStart=d.sourcePage*sourcePageSize;
 for(const choice of sourceChoices.slice(sourceStart,sourceStart+sourcePageSize)){const pile=choice.pile,unit=groupFreightUnitMass258(pile,s.world.schemaVersion);rows.push({...numberRow(`formation-pile-${pile.id}`,`${ITEM_DEFINITIONS[pile.item].label} · ${choice.available} dispo.`,d.sources.get(pile.id)??0,n=>{if(n)d.sources.set(pile.id,n);else d.sources.delete(pile.id);renderFormation(d);},0,choice.available,undefined,true),hint:`${ITEM_DEFINITIONS[pile.item].label} · pile ${pile.id}\n${pile.quantity} présentes · ${choice.reserved} réservées · ${choice.available} disponibles${unit===undefined?'':` · ${kg(unit)}/unité`}${pile.owner.type==='ground'?` · sol (${pile.owner.x}, ${pile.owner.z})`:'pawnId'in pile.owner?` · détenteur #${pile.owner.pawnId}`:''}${choice.reason?` · ${choice.reason}`:''}`});}
 if(totalSources>sourcePageSize)rows.push(r('formation-sources-page','Sources au sol',`${sourceStart+1}–${Math.min(totalSources,sourceStart+sourcePageSize)} / ${totalSources}`,undefined,[
  b('formation-sources-previous','Précédents',()=>{d.sourcePage=Math.max(0,d.sourcePage-1);renderFormation(d);},{disabled:d.sourcePage===0,hint:'Afficher les sources précédentes. Les quantités choisies sont conservées.'}),
  b('formation-sources-next','Suivants',()=>{d.sourcePage++;renderFormation(d);},{disabled:sourceStart+sourcePageSize>=totalSources,hint:'Afficher les sources suivantes. Les quantités choisies sont conservées.'}),
 ]));
 const preview=previewFormation(d);rows.push(r('formation-draft-preview','Vérification du brouillon',preview.ok?'Choix admissibles':preview.reason));if(preview.ok)rows.push(...massRows(preview.mass),...provisionsRows(preview.provisions));
 rows.push(r('formation-cleanup','Choix devenus indisponibles',undefined,'Les choix ne sont jamais remplacés silencieusement.',[b('formation-cleanup-action','Retirer les indisponibles',()=>{const fresh=formationContext(d).f;for(const id of d.members)if(!fresh.candidates.some(c=>c.pawn.id===id&&c.ok))d.members.delete(id);for(const id of d.animals)if(!fresh.animals?.some(c=>c.animal.id===id&&c.ok))d.animals.delete(id);for(const id of d.packs)if(!fresh.bedrolls?.some(c=>c.pack.building.id===id&&c.ok))d.packs.delete(id);for(const [id,n]of d.sources)if(!fresh.sources.some(c=>c.pile.id===id&&!c.reason&&n<=c.available))d.sources.delete(id);renderFormation(d);})]));
 const accept=b('formation-preview','Vérifier la formation',()=>formationConfirmation(d));
 show({...page('formation',f.retreat?'Fuir par la bordure':f.reform?'Reformer la caravane':'Former une caravane',rows,[accept,b('formation-plan','Planifier des étapes',()=>itinerary(undefined,d))]),forcePause:true,onAccept:()=>accept.onActivate()});
}
function formationConfirmation(d:Formation):void {
 const {s,f}=formationContext(d),draft=formationDraft(d,f),preview=previewFormation(d);if(!preview.ok)throw Error(preview.reason);if(preview.provisions&&!preview.provisions.ok)throw Error(preview.provisions.reason);
 const key=JSON.stringify(draft),quote=preview.quote,warningKey=preview.provisions?.ok?preview.provisions.warnings.join(','):'';
 const accept=b('formation-commit',warningKey?'Former malgré ces avertissements':'Confirmer la formation',async()=>{
  const fresh=formationContext(d),next=formationDraft(d,fresh.f),checked=previewFormation(d);if(JSON.stringify(next)!==key||!checked.ok)throw Error(checked.ok?'Le choix de départ a changé.':checked.reason);if(checked.provisions&&!checked.provisions.ok)throw Error(checked.provisions.reason);const warningsNow=checked.provisions?.ok?checked.provisions.warnings.join(','):'';if(warningsNow!==warningKey||fresh.f.reform&&(!quote||checked.quote!==quote))throw Error('Les propriétaires, l’accès ou les avertissements ont changé. Vérifiez à nouveau.');
  if(fresh.f.reform){if(!checked.quote)throw Error('Le devis réel de reformation est absent.');await send({type:'group-reform',originMapId:fresh.s.originMapId!,...next,quote:checked.quote});}else {if(next.destination===undefined)throw Error('Destination absente.');await send({type:'group-start',...fresh.f.retreat?{retreat261:true as const}:{},originMapId:fresh.s.originMapId!,...next,destination:next.destination});}formation=undefined;rootPage();
 });
 show({...page('formation-confirm',f.reform?'Confirmer la reformation':'Confirmer le départ',[...massRows(preview.mass),r('formation-route','Itinéraire',preview.route.map(tileLabel).join(' → ')),...provisionsRows(preview.provisions),...preview.carriers.map(c=>r(`formation-carrier-${c.pileId}`,`Pile ${c.pileId}`,`${c.quantity} unités · porteur #${c.pawnId}`))],[accept],()=>renderFormation(d)),forcePause:true,onAccept:()=>accept.onActivate()});
}

function groupPeople(s:GroupPanelSnapshot):Pawn[]{const g=s.group;return !g?[]:'members'in g?g.members:g.memberIds.map(id=>{const p=s.world.pawns.find(p=>p.id===id);if(!p)throw Error('Un membre ne possède plus son propriétaire local.');return p;});}
function liveTradeRequestDestination(input:CampaignUIState,request:TradeRequest284):boolean {
 const core=input.tick*10,active=request.status==='offered'?request.offerExpiresAtCore>core:request.status==='accepted'&&(request.expiresAtCore??-1)>core;
 return !!(active&&!request.closed&&!request.fulfillment&&!request.destinationLost&&input.worldFactions?.settlements.some(entry=>entry.id===request.settlementId&&entry.tile===request.tile&&entry.factionId===request.factionId));
}
function deliveryGroupAt(record:CampaignGroupSummary,tile:number):boolean {
 const g=record.state;return 'members'in g&&g.phase==='at-site'&&g.segment===null&&g.tile===tile&&record.localMapId===null&&!record.pending261&&!record.pendingEntry263;
}
/** Quest links borrow only actual visited groups. A stock check is performed
 * when their dossier is opened, not for every quest on every refresh. */
export function nativeTradeRequestVisitors(input:CampaignUIState,request:TradeRequest284):readonly CampaignGroupSummary[]{
 if(request.status!=='accepted'||!liveTradeRequestDestination(input,request))return [];
 return (campaignUIFacts(input)?.groups??[]).filter(record=>deliveryGroupAt(record,request.tile));
}
export function focusNativeTradeRequestDestination(next:NativeUiState,callbacks:NativeUiActions,requestId:number,groupId?:number):boolean {
 update(next,callbacks);const input=next.world??next.campaign,request=input?.tradeRequests284?.entries.find(entry=>entry.id===requestId);
 if(!input||!request||next.busy||next.fault||!liveTradeRequestDestination(input,request))return false;
 if(groupId!==undefined){if(!nativeTradeRequestVisitors(input,request).some(entry=>entry.id===groupId))return false;tab='groups';groupDetail(groupId);return true;}
 if(!input.planet||!planetTile(input.planet,request.tile))return false;
 tab='maps';nativeWorldChooseTile(request.tile);return true;
}
/** A request belongs to the visited settlement, independently of an ordinary
 * merchant, its stock or a suitable negotiator. There is no remote handover. */
function activeDeliveryRequests(s:GroupPanelSnapshot,record:CampaignGroupSummary):TradeRequest284[]{
 const g=s.group;if(s.world.planet?.revision!==3||!g||!('members'in g)||!deliveryGroupAt(record,g.tile))return [];
 return (s.world.tradeRequests284?.entries??[]).filter(request=>request.status==='accepted'&&request.tile===g.tile&&liveTradeRequestDestination(s.world,request));
}
function deliveryIdentity(openedScope:string,record:CampaignGroupSummary,request:TradeRequest284):string{
 const g=record.state;
 return JSON.stringify([openedScope,record.id,record.originMapId,record.localMapId,g.startedAt,'departedAt'in g?g.departedAt:null,'tile'in g?g.tile:null,request.id,request.settlementId,request.factionId,request.homeMapId,request.offeredAtCore,request.acceptedAtCore,request.selectedOptionId]);
}
function groupDetail(id:number):void {const page=groupDetailPage(id);if(page)show(page);}
function groupDetailPage(id:number):NativePage|null {
 if(!campaignUIFacts(source())?.groups.some(group=>group.id===id))return null;
 const s=snapshot(id),g=s.group;if(!g)throw Error('Cette caravane n’existe plus.');const f=facts(s),row=groupRow(id),people=groupPeople(s),animals=travelAnimals256(s),owners=new Set([...people.map(p=>p.id),...animals.map(a=>a.id)]);
 const parentScope=JSON.stringify([state?.epoch,scope]);let parent:NativePage;
 const goods='items'in g?g.items:s.world.piles.filter(p=>'pawnId'in p.owner&&owners.has(p.owner.pawnId)),packs=travelPacks256(s,owners);
 const rows:NativeRow[]=[r('group-phase',groupDisplayLabel(row),`Destination ${tileLabel(g.destination)}`,`Origine ${tileLabel(f.originTile)}${'tile'in g?` · position ${tileLabel(g.tile)}`:''}${'stop'in g&&g.stop?` · arrêt ${g.stop.kind}`:''}`),...f.mass?massRows(f.mass):[]];
 for(const request of activeDeliveryRequests(s,row)){
  const q=quoteTradeRequestFulfill284(s.world,request.id,id),family=tradeRequestContent284(request.family)?.label??request.family,identity=deliveryIdentity(parentScope,row,request);
  const reason=q.ok?(state?.fault??(state?.busy||pending?'Attendez la fin de l’opération courante.':undefined)):q.reason;
  rows.push({...r(`group-request-${request.id}`,`${worldTradeAmount(request.quantity)} ${family}`,request.settlementName,`${days(request.expiresAtCore!-s.world.tick*10)} restant(s). ${q.ok?`${worldTradeAmount(q.available)} unités admissibles dans les inventaires.`:q.reason}`,[b(`group-deliver-${request.id}`,'Remplir la demande commerciale',()=>{if(!reason)return deliverRequest(parent,id,request.id,identity,parentScope);},{disabled:!!reason,hint:reason??'Vérifier la remise complète des marchandises et recevoir la récompense choisie.',icon:'haul'})]),presentation:'record'});
 }
 if(row.arrival261)rows.push(r('group-arrival-confirmed','Action d’arrivée confirmée',arrivalLabel(row.arrival261.action),tileLabel(row.arrival261.tile)));
 else rows.push(r('group-arrival-confirmed','Action d’arrivée confirmée','S’arrêter sur la tuile'));
 for(const p of people)rows.push(r(`group-person-${p.id}`,p.name,actorNeeds(p),p.caravanCarrySick===false?'Portage en cas de maladie désactivé':'Portage en cas de maladie autorisé',[
  ...s.world.pawns.includes(p)?[b(`group-person-${p.id}-inspect`,'Dossier',()=>actions?.selectPawn(p.id))]:[],
  ...banishButton616(s,id,p.id,p.name),
  ...'members'in g&&s.world.schemaVersion>=256?[b(`group-person-${p.id}-carry`,p.caravanCarrySick===false?'Autoriser le portage':'Désactiver le portage',()=>send({type:'group-carry-sick',groupId:id,pawnId:p.id,enabled:groupPeople(snapshot(id)).find(q=>q.id===p.id)?.caravanCarrySick===false}),{disabled:g.travel?.revision!==1})]:[],
 ]));
 for(const a of animals)rows.push(r(`group-animal-${a.id}`,travelActorLabel256(a),travelAnimalNeeds256(a),undefined,'members'in g?[b(`group-animal-${a.id}-carry`,a.caravanCarrySick===false?'Autoriser le portage':'Désactiver le portage',()=>send({type:'group-carry-sick',groupId:id,pawnId:a.id,enabled:travelAnimals256(snapshot(id)).find(q=>q.id===a.id)?.caravanCarrySick===false}),{disabled:g.travel?.revision!==1&&!g.animalOwners?.interval}),...banishButton616(s,id,a.id,travelActorLabel256(a))]:undefined));
 for(const pile of goods){const holderId='pawnId'in pile.owner?pile.owner.pawnId:undefined,holder=[...people,...animals].find(p=>p.id===holderId),unit=groupFreightUnitMass258(pile,s.world.schemaVersion),quality=pile.apparel?.quality??pile.weapon?.quality??pile.book?.quality;rows.push(r(`group-good-${pile.id}`,`${pile.quantity} ${pile.book?.title??ITEM_DEFINITIONS[pile.item].label}`,holder?travelActorLabel256(holder):pile.owner.type,`Pile ${pile.id} · ${pile.owner.type}${unit===undefined?'':` · ${kg(unit*pile.quantity)}`}${quality?` · ${QUALITY_LABELS[quality]}`:''}`));}
 for(const pack of packs){const mass=groupPackedMassGrams258(pack,s.world.schemaVersion);rows.push(r(`group-pack-${pack.building.id}`,travelPackLabel256(pack),mass===undefined?'Masse indisponible':kg(mass),pack.owner.type==='ground'?`Au sol ${pack.owner.x}, ${pack.owner.z}`:`Détenu par #${pack.owner.pawnId}`));}
 if('manifest'in g)for(const [index,line]of g.manifest.entries())rows.push(r(`manifest-${index}`,`${line.quantity} ${ITEM_DEFINITIONS[line.item].label}`,`Porteur #${line.carrierId}`,line.carriedPileId===undefined?'Prise physique en attente':line.animalCarrierId!==undefined?line.deliveredToAnimal?'Remis à l’animal':'Pris ; remise à l’animal attendue':'Pris au contact'));
 const controls:NativeControl[]=[];
 for(const [action,label,command]of [
  ['cancel','Annuler la formation',():Command=>({type:'group-cancel',groupId:id})],
  ['pause','members'in g&&g.paused?'Reprendre la marche':'Suspendre la marche',():Command=>{const current=snapshot(id).group;if(!current||!('members'in current))throw Error('Cette caravane n’est plus hors carte.');return {type:'group-pause',groupId:id,paused:!current.paused};}],
  ['return','Revenir à l’origine',():Command=>({type:'group-route',groupId:id,destination:f.originTile})],
  ['unload','Décharger les biens portés',():Command=>({type:'group-unload',originMapId:s.originMapId!,groupId:id,memberIds:people.map(p=>p.id),animalIds:animals.map(a=>a.id)})],
 ] as const){const permission=f.actions[action];if(permission.ok)controls.push(b(`group-${action}`,label,async()=>{await send(command());groupDetail(id);}));}
 if('members'in g){
  controls.push(b('group-route','Destination et arrivée',()=>routeEditor(id),{disabled:!f.actions.route.ok,hint:f.actions.route.reason}),b('group-split','Séparer',()=>splitEditor(id)),b('group-merge','Regrouper',()=>mergeEditor(id)),b('group-itinerary','Planifier des étapes',()=>itinerary(id)));
  if(f.trade)controls.push(b('group-buy','Acheter',()=>tradeEditor(id,'buy'),{disabled:!f.actions.buy.ok,hint:f.actions.buy.reason}),b('group-sell','Vendre',()=>tradeEditor(id,'sell'),{disabled:!f.actions.sell.ok,hint:f.actions.sell.reason}));
  const gift=quoteGroupGift274(s.world,[]);if(gift.ok)controls.push(b('group-gift','Faire un cadeau',()=>tradeEditor(id,'gift')));
  for(const mode of ['visit','camp','settle'] as const){const permission=s.entryActions?.[mode];if(permission?.ok)controls.push(b(`group-enter-${mode}`,{visit:'Entrer sur la carte',camp:'Former un camp temporaire',settle:'S’installer'}[mode],()=>enterGroup(id,mode)));}
  if(['at-site','stationary','awaiting-entry'].includes(g.phase))for(const choice of worldTargetChoices263(s.world,g.tile))controls.push(b(`target-${choice.key}`,choice.label,()=>targetOrder(id,g.tile,choice.key),{disabled:!choice.ok,hint:choice.reason}));
 }
 parent=page(`group-${id}`,'Caravane',rows,controls);return liveWorldPage(parent,state!,actions!,()=>groupDetailPage(id));
}
function arrivalLabel(action:RetainedArrival261):string {if(!action)return 'S’arrêter sur la tuile';switch(action.kind){case 'enter':return `Entrer sur la carte ${action.mapId}`;case 'trade':return `Commercer à l’établissement ${action.settlementId}`;case 'attack-settlement':return `Attaquer l’établissement ${action.settlementId}`;case 'visit-site':return `Visiter le site ${action.siteId}`;case 'peace-talks':return `Participer aux pourparlers ${action.siteId}`;}}
function arrivalChoices(s:GroupPanelSnapshot,tile:number):{id:string;label:string;action:RetainedArrival261;disabled?:boolean;reason?:string;confirmAttack?:boolean}[]{
 const result:{id:string;label:string;action:RetainedArrival261;disabled?:boolean;reason?:string;confirmAttack?:boolean}[]=[{id:'none',label:'S’arrêter sur la tuile',action:null}];
 for(const map of s.campaign?.maps??[])if(map.tile===tile)result.push({id:`map-${map.id}`,label:`Entrer · ${mapDisplayName(map)}`,action:{kind:'enter',mapId:map.id}});
 for(const settlement of s.world.worldFactions?.settlements??[])if(settlement.tile===tile){const access=worldSettlementAccess256(s.world.worldFactions!,settlement.id);if(access.ok&&access.canTrade)result.push({id:`trade-${settlement.id}`,label:`Commerce · ${settlement.name}`,action:{kind:'trade',settlementId:settlement.id,factionId:settlement.factionId,postId:settlement.postId}});}
 for(const choice of worldTargetChoices263(s.world,tile))result.push({id:choice.key,label:choice.label,action:choice.target,disabled:!choice.ok,reason:choice.reason,confirmAttack:choice.confirmAttack});return result;
}
function routeCommand(version:number,id:number,destination:number,action:RetainedArrival261):Command {
 return version>=261?{type:'caravan-order',groupId:id,destination,action}:{type:'group-route',groupId:id,destination};
}

function availableGlobeCaravans(keys:readonly string[]):CampaignGroupSummary[]{
 if(!keys.length)return [];
 return (campaignUIFacts(source())?.groups??[]).filter(group=>keys.includes(`caravan:${group.id}`)&&
  group.localMapId===null&&'members'in group.state&&!group.pending261&&!group.pendingEntry263);
}

function globeRoutePreview(tile:number,keys:readonly string[]):NativeWorldRoutePreview {
 const paths:(readonly number[])[]=[],reachable:number[]=[],lines:string[]=[];
 let durationCore=0;
 const input=source();
 for(const group of availableGlobeCaravans(keys)){
  const world=groupWorld(input,group.id);
  if(!world)continue;
  const preview=groupRoutePreview(world,tile);
  if(preview.ok){
   paths.push(preview.route[0]===group.tile||group.tile===null?preview.route:[group.tile,...preview.route]);
   reachable.push(group.id);
   durationCore=Math.max(durationCore,preview.durationCore);
  }
  lines.push(`${groupDisplayLabel(group)} · ${preview.ok?`Arrivée dans ${days(preview.durationCore)}`:preview.reason}`);
 }
 return {tile,paths,reachable,hint:lines.join('\n'),durationCore};
}

function globeOrderMenu(tile:number,marker:NativeWorldMarker|undefined,at:{x:number;y:number},preview:NativeWorldRoutePreview|undefined):NativePage|null {
 const input=source(),keys=selectedObjects,identity=worldJumpIdentity;
 const groups=availableGlobeCaravans(keys),group=groups.length===1?groups[0]:undefined;
 const eta=preview?.hint,controls:NativeControl[]=[];
 // Menus can survive a publication. Resolve the campaign and permissions again at activation.
 const live=()=>{
  const fresh=actions?.readState?.();
  if(fresh&&actions)update(fresh,actions);
  if(identity!==worldJumpIdentity||keys!==selectedObjects)throw Error('La sélection a changé.');
  return source();
 };
 const sendRoute=async(id:number,action:RetainedArrival261)=>{
  const latest=live();
  if(!availableGlobeCaravans(keys).some(group=>group.id===id))throw Error('Cette caravane n’est plus disponible.');
  await send(routeCommand(latest.schemaVersion,id,tile,action));
 };
 const reachable=preview?.reachable??[];
 if(groups.length){
  const label=groups.length===1?'Aller ici':`Envoyer ${reachable.length} / ${groups.length} caravanes`;
  controls.push(b('world-order-travel',preview&&reachable.length?`${label} · ${days(preview.durationCore)}`:label,async()=>{
   for(const id of reachable)await sendRoute(id,null);
  },{disabled:!reachable.length,hint:eta}));
 }
 if(group){
  const id=group.id,current=snapshot(id),there=group.tile===tile;
  const immediate=there&&'members'in group.state&&!group.state.segment;
  if(marker&&current.world.schemaVersion>=261){
   for(const choice of arrivalChoices(current,tile).filter(choice=>choice.action&&!(immediate&&current.entryActions?.visit.ok&&choice.action.kind==='enter'))){
    const captured=JSON.stringify(choice.action);
    const check=()=>{
     live();
     const now=arrivalChoices(snapshot(id),tile).find(entry=>entry.id===choice.id);
     if(!now||now.disabled||JSON.stringify(now.action)!==captured||now.confirmAttack&&!choice.confirmAttack)
      throw Error('La cible ou son accès a changé. Vérifiez à nouveau.');
     return now.action;
    };
    controls.push(b(`world-order-${choice.id}`,choice.label,()=>{
     check();
     const execute=async()=>{await sendRoute(id,check());};
     if(choice.confirmAttack)confirm('world-globe-attack',choice.label,[r('world-order-diplomacy','Conséquences diplomatiques','Cette faction est neutre ou amie. Confirmer l’attaque et les conséquences ordinaires ?')],execute);
     else return execute();
    },{disabled:choice.disabled||!reachable.includes(id),hint:choice.reason??eta}));
   }
  }
  if(immediate){
   if(current.entryActions?.visit.ok&&current.campaign?.maps.some(map=>map.tile===tile))
    controls.push(b('world-order-enter-now','Entrer sur la carte',()=>{live();if(groupRow(id).tile!==tile)throw Error('La caravane a quitté cette case.');return enterGroup(id,'visit');}));
   for(const mode of ['camp','settle'] as const)if(current.entryActions?.[mode].ok)
    controls.push(b(`world-order-${mode}`,mode==='camp'?'Former un camp temporaire':'S’installer ici',()=>{
     live();if(groupRow(id).tile!==tile)throw Error('La caravane a quitté cette case.');return enterGroup(id,mode);
    }));
   const permissions=facts(current);
   if(permissions.trade)for(const direction of ['buy','sell'] as const)
    controls.push(b(`world-order-${direction}`,direction==='buy'?'Acheter au comptoir':'Vendre au comptoir',()=>{
     live();if(groupRow(id).tile!==tile||!facts(snapshot(id)).trade)throw Error('Le comptoir n’est plus accessible.');return tradeEditor(id,direction);
    },{disabled:!permissions.actions[direction].ok,hint:permissions.actions[direction].reason}));
  }
 }
 if(marker?.kind==='map'){
  const id=marker.id,map=readMapRegistryState(input)?.maps.find(map=>map.id===id);
  if(map?.view.ok){
   const check=()=>{if(!readMapRegistryState(live())?.maps.find(map=>map.id===id)?.view.ok)throw Error('Cette carte n’est plus disponible.');};
   controls.push(b('world-order-view','Afficher la carte',async()=>{check();await send({type:'map-view',mapId:id});await actions?.panel(null);}));
   if(!groups.length)controls.push(b('world-order-form','Préparer une caravane',async()=>{
    check();if(!map.active)await send({type:'map-view',mapId:id});await send({type:'group-select',groupId:null});openFormation();
   }));
  }
 }
 if(marker?.kind==='caravan')controls.push(b('world-order-dossier','Dossier et actions',()=>{live();groupDetail(marker.id);}));
 return controls.length?{id:'world-globe-orders',title:marker?.label??`Case ${tile}`,floatMenu:at,
  rows:controls.map(control=>r(control.id,control.label,undefined,undefined,[control])),onClose:()=>{}}:null;
}
function routeEditor(id:number,initialDestination=selectedTile):void {
 const s=snapshot(id),g=s.group;if(!g||!('members'in g))throw Error('La caravane doit être hors carte.');let destination=initialDestination??g.destination,arrival='none';
 const make=():NativePage=>{const current=snapshot(id),choices=arrivalChoices(current,destination);return page(`route-${id}`,'Destination et action à l’arrivée',[
  numberRow('route-tile','Destination',destination,n=>{destination=n;arrival='none';show(make());},0,current.planet?planetTileCount(current.planet)-1:0),
  ...choices.map(choice=>r(`arrival-${choice.id}`,choice.label,undefined,choice.reason,[b(`arrival-${choice.id}-choose`,arrival===choice.id?'Choisie':'Choisir',()=>{arrival=choice.id;show(make());},{active:arrival===choice.id,disabled:choice.disabled})])),
 ],[b('route-check','Calculer la route',()=>{const fresh=snapshot(id),preview=groupRoutePreview(fresh.world,destination),choice=arrivalChoices(fresh,destination).find(c=>c.id===arrival);if(!preview.ok)throw Error(preview.reason);if(!choice||choice.disabled)throw Error(choice?.reason??'L’action d’arrivée n’est plus disponible.');const target=JSON.stringify(choice.action),warning=choice.confirmAttack?'Cet établissement appartient à une faction neutre ou amie. L’attaque aura les conséquences diplomatiques ordinaires.':undefined;
  show(page('route-confirm','Confirmer le nouvel ordre',[r('route-result',tileLabel(destination),`${preview.route.length} cases · ${days(preview.durationCore)}`,choice.label),...provisionsRows(preview.provisions),...warning?[r('route-attack-warning','Confirmer l’attaque',warning)]:[]],[b('route-commit','Confirmer l’ordre',async()=>{const checked=snapshot(id),permission=facts(checked).actions.route,route=groupRoutePreview(checked.world,destination),now=arrivalChoices(checked,destination).find(c=>c.id===arrival);if(!permission.ok||!route.ok||!now||now.disabled||JSON.stringify(now.action)!==target||now.confirmAttack&&!choice.confirmAttack)throw Error('La route, la permission ou la cible a changé. Vérifiez à nouveau.');await send(routeCommand(checked.world.schemaVersion,id,destination,now.action));groupDetail(id);})],()=>show(make())));
 })],()=>groupDetail(id));};show(make());
}
function targetOrder(id:number,tile:number,key:string):void {
 const s=snapshot(id),choice=worldTargetChoices263(s.world,tile).find(c=>c.key===key);if(!choice?.ok)throw Error(choice?.reason??'Cette cible est indisponible.');const captured=JSON.stringify(choice.target);
 confirm('world-target-confirm',choice.label,[r('target-tile',tileLabel(tile)),...choice.confirmAttack?[r('target-warning','Conséquences diplomatiques','Cette faction est neutre ou amie. Confirmer l’attaque et les conséquences ordinaires ?')]:[]],async()=>{const fresh=snapshot(id),now=worldTargetChoices263(fresh.world,tile).find(c=>c.key===key),route=groupRoutePreview(fresh.world,tile);if(!now?.ok||JSON.stringify(now.target)!==captured||now.confirmAttack&&!choice.confirmAttack||!route.ok)throw Error('La cible ou son accès a changé. Vérifiez à nouveau.');await send({type:'caravan-order',groupId:id,destination:tile,action:now.target});},()=>groupDetail(id));
}
async function enterGroup(id:number,mode:'visit'|'camp'|'settle'):Promise<void> {
 const s=snapshot(id),g=s.group;if(!g||!('members'in g))throw Error('La caravane n’est plus hors carte.');const tile=g.tile,warning=mode==='settle'?settlementProximityText263(settlementProximityWarning263(s.world,tile)):'';
 const commit=async()=>{const fresh=snapshot(id);if(!fresh.group||!('members'in fresh.group)||fresh.group.tile!==tile||!fresh.entryActions?.[mode].ok||mode==='settle'&&settlementProximityText263(settlementProximityWarning263(fresh.world,tile))!==warning)throw Error('La situation de l’entrée a changé.');await send({type:'group-enter',groupId:id,mode});rootPage();};
 if(warning)confirm('settlement-entry-confirm','S’installer ici ?',[r('settlement-warning',warning)],commit,()=>groupDetail(id));else await commit();
}

async function splitEditor(id:number):Promise<void>{
 await pause();const s=snapshot(id),g=s.group;if(!g||!('members'in g))throw Error('La caravane doit être hors carte.');
 const people=new Set<number>(),animals=new Set<number>(),packs=new Set<number>(),inventory=new Map<number,string>();
 const make=():NativePage=>{const current=snapshot(id),group=current.group;if(!group||!('members'in group))throw Error('La caravane confirmée a changé.');return page(`split-${id}`,'Séparer la caravane',[
  r('split-help','Le jeu reste en pause',undefined,'Les vêtements et équipements suivent leur personne. Les originaux choisis vont dans la nouvelle caravane stationnée ; la caravane d’origine conserve route et progression.'),
  ...group.members.map(p=>r(`split-person-${p.id}`,p.name,actorNeeds(p),undefined,[b(`split-person-${p.id}-toggle`,people.has(p.id)?'Nouvelle caravane':'Caravane d’origine',()=>{toggle(people,p.id);show(make());},{active:people.has(p.id)})])),
  ...(group.animalOwners?.members??[]).map(a=>r(`split-animal-${a.id}`,travelActorLabel256(a),travelAnimalNeeds256(a),undefined,[b(`split-animal-${a.id}-toggle`,animals.has(a.id)?'Nouvelle caravane':'Caravane d’origine',()=>{toggle(animals,a.id);show(make());},{active:animals.has(a.id)})])),
  ...group.items.filter(p=>p.owner.type==='inventory').map(p=>({...numberRow(`split-pile-${p.id}`,`${ITEM_DEFINITIONS[p.item].label} · pile ${p.id}`,Number(inventory.get(p.id)??0),n=>{inventory.set(p.id,String(n));show(make());},0,p.quantity,`${p.quantity} unités dans l’inventaire original`)})),
  r('split-draft-summary','Nouvelle caravane',`${people.size} personnes · ${animals.size} animaux · ${packs.size} meubles · ${[...inventory.values()].reduce((sum,value)=>sum+Number(value),0)} unités d’inventaire choisies`),
  ...(group.packed??[]).map(pack=>r(`split-pack-${pack.building.id}`,travelPackLabel256(pack),undefined,undefined,[b(`split-pack-${pack.building.id}-toggle`,packs.has(pack.building.id)?'Nouvelle caravane':'Caravane d’origine',()=>{toggle(packs,pack.building.id);show(make());},{active:packs.has(pack.building.id)})])),
 ],[b('split-confirm','Confirmer la séparation',async()=>{const command=groupSplitCommand256(snapshot(id),{people,animals,packs,inventory});await send(command);rootPage();})],()=>groupDetail(id));};show(make());
}
async function mergeEditor(id:number):Promise<void>{
 await pause();const selected:number[]=[];
 const make=():NativePage=>{const s=snapshot(id);return page(`merge-${id}`,'Regrouper des caravanes',[
  r('merge-help','Le jeu reste en pause',undefined,'L’ordre de sélection est conservé. Le serveur vérifie la proximité réelle ; aucun membre ni bien ne se déplace à distance.'),
  ...(s.campaign?.groups??[]).filter(g=>g.localMapId===null&&'members'in g.state).map(g=>r(`merge-${g.id}`,groupDisplayLabel(g),g.tile===null?undefined:tileLabel(g.tile),undefined,[b(`merge-${g.id}-toggle`,selected.includes(g.id)?`Choix ${selected.indexOf(g.id)+1}`:'Choisir',()=>{const at=selected.indexOf(g.id);at<0?selected.push(g.id):selected.splice(at,1);show(make());},{active:selected.includes(g.id)})])),
 ],[b('merge-confirm','Confirmer le regroupement',async()=>{await send(groupMergeCommand256(snapshot(id),selected));rootPage();},{disabled:selected.length<2})],()=>groupDetail(id));};show(make());
}

async function tradeEditor(id:number,direction:'buy'|'sell'|'gift'):Promise<void>{
 const openedScope=await checkTradeOpening();
 const read=():WorldTradeView=>{
  const live=liveTradeScope(),record=groupRow(id),g=record.state,world=groupWorld(source(),id);
  if(!world||!('members'in g)||g.phase!=='at-site'||live!==openedScope)throw Error('La caravane n’est plus au véritable comptoir.');
  const identity=JSON.stringify([live,id,g.startedAt,g.departedAt,g.tile,record.originMapId,record.postId]);
  if(direction==='gift'){
   const base=quoteGroupGift274(world,[]);if(!base.ok)throw Error(base.reason);
   return {identity:JSON.stringify([identity,base.settlementId,base.postId,base.factionId]),navigation:[r('trade-funds',base.settlementName,base.factionName,`Négociateur ${g.members.find(p=>p.id===base.negotiatorId)?.name??`#${base.negotiatorId}`} · Relations ${base.goodwillBefore}. Le destinataire ne verse pas d’argent.`)],goods:base.goods.map(good=>worldTradeGood(good.pile,'gift',good.available,good.unitPrice)),quote:lines=>{
    const q=quoteGroupGift274(world,lines);if(!q.ok)return q;
    return {ok:true,signature:q.signature,preview:[r('trade-draft-value','Valeur reconnue du cadeau',worldTradeAmount(q.recognizedValue)),r('trade-draft-goodwill','Relations prévues',`${q.goodwillBefore} → ${q.goodwillAfter}`),...massRows(q.mass)],reviewTitle:`Cadeau à ${q.factionName}`,review:[r('gift-value','Valeur reconnue',worldTradeAmount(q.recognizedValue)),r('gift-goodwill','Relations',`${q.goodwillBefore} → ${q.goodwillAfter}`,`Gain demandé ${q.requestedGain} · gain appliqué ${q.appliedGain}`),...massRows(q.mass)],command:()=>({type:'group-gift274',groupId:id,lines,quote:q.signature})};
   }};
  }
  const view=groupPermission(world),trade=view.trade,permission=view.actions[direction];if(!trade||!permission.ok)throw Error(permission.reason??'La caravane n’est plus au véritable comptoir.');
  return {identity,navigation:[r('trade-funds','Comptoir réel',`Caravane ${worldTradeAmount(trade.groupSilver)} argent · poste ${worldTradeAmount(trade.postSilver)} argent`,trade.negotiator?`Négociateur ${trade.negotiator.name}`:trade.refusal)],goods:(direction==='buy'?trade.buys:trade.sells).map(good=>worldTradeGood(good.pile,direction,good.available,good.unitPrice,good.reason)),quote:lines=>{
   const q=groupTradeQuote(world,direction,lines);if(!q.ok)return q;
   return {ok:true,signature:q.signature,preview:[r('trade-draft-total','Total du panier',`${q.totalSilver} argent`),...massRows(q.mass)],review:[r('trade-total','Total',`${q.totalSilver} argent`),...massRows(q.mass)],command:()=>({type:direction==='buy'?'group-buy':'group-sell',groupId:id,lines,quote:q.signature})};
  }};
 };
 openWorldTrade({id:`group-${direction}-${id}`,title:direction==='buy'?'Achats au comptoir':direction==='sell'?'Ventes de l’inventaire':'Cadeau diplomatique',prefix:'trade',goodPrefix:'trade-good',verifyId:'trade-quote',confirmId:direction==='gift'?'gift-confirm':'trade-confirm',confirmTitle:direction==='buy'?'Confirmer les achats':direction==='sell'?'Confirmer les ventes':'Confirmer le cadeau',mode:direction,sourceLabel:'Caravane',partnerLabel:direction==='gift'?'Destinataire':'Comptoir',read,back:()=>returnToGroupTrade(id,openedScope)});
}
async function deliverRequest(parent:NativePage,id:number,requestId:number,expectedIdentity:string,openedScope:string):Promise<void>{
 if(!worldPageCurrent(parent)||activeDelivery?.owns(parent))return;
 const read=():NativeTradeDeliveryView=>{
  const live=liveTradeScope();if(live!==openedScope)throw Error('La campagne a changé.');
  const s=snapshot(id),record=groupRow(id),g=s.group,request=activeDeliveryRequests(s,record).find(entry=>entry.id===requestId);
  if(!g||!('members'in g)||!request)throw Error('Cette caravane ou cette demande ne se trouve plus à l’établissement demandé.');
  const identity=deliveryIdentity(live,record,request);if(identity!==expectedIdentity)throw Error('Le contexte de cette remise a changé.');
  const q=quoteTradeRequestFulfill284(s.world,requestId,id),registry=s.world.worldFactions!,faction=registry.factions.find(entry=>entry.id===request.factionId),relation=registry.relations.find(entry=>entry.aId===Math.min(registry.playerFactionId,request.factionId)&&entry.bId===Math.max(registry.playerFactionId,request.factionId)),option=request.options.find(entry=>entry.id===request.selectedOptionId),natural=faction&&worldNaturalGoodwill274(faction);
  const bonus=relation&&natural!==undefined?worldGoodwillChange274(relation.goodwill,relation.kind,natural,12):undefined,reward=bonus&&natural!==undefined&&option?worldGoodwillChange274(bonus.goodwillAfter,bonus.kindAfter,natural,option.goodwill):undefined;
  const carriers=new Map([...g.members,...travelAnimals256(s)].map(actor=>[actor.id,travelActorLabel256(actor)]));
  const carrierLabel=(id:number)=>carriers.get(id)??`Porteur n° ${id}`;
  return {identity,request,quote:q,groupLabel:groupDisplayLabel(record),paused:state?.speed===0,carrierLabel,
   relation:q.ok&&relation&&bonus&&reward?{before:relation.goodwill,afterBonus:bonus.goodwillAfter,afterReward:reward.goodwillAfter}:undefined,
   consumedLabel:(pileId,item)=>{const pile=g.items.find(entry=>entry.id===pileId),label=pile?.weapon?weaponLabel(pile):pile?.apparel?apparelLabel(pile):pile?.book?.title??ITEM_DEFINITIONS[item].label;return `${label} · lot n° ${pileId}${pile?.owner.type==='inventory'?` · ${carrierLabel(pile.owner.pawnId)}`:''}`;}};
 };
 activeDelivery?.dispose();tradeOpenRevision++;
 const owner=createNativeTradeRequestDelivery({parent,requestId,groupId:id,read,pause,send,show,isCurrent:page=>activeDelivery===owner&&worldPageCurrent(page),back:()=>returnToGroupTrade(id,openedScope)});
 activeDelivery=owner;
 try{await owner.open();}catch(error){owner.dispose();if(activeDelivery===owner)activeDelivery=undefined;throw error;}
}

async function itinerary(groupId?:number,draft?:Formation):Promise<void>{
 await pause();const s=groupId===undefined?snapshot():snapshot(groupId),f=facts(s),g=s.group;
 const plan=draft?previewFormation(draft):undefined,mass=plan?.ok?plan.mass:f.mass;
 const generic=!mass,origin=g&&'tile'in g?g.tile:f.originTile;let points:number[]=generic?[]:[origin],next=selectedTile??origin;
 const query=()=>{const current=groupId===undefined?snapshot():snapshot(groupId);return generic?previewGenericItinerary261(current.world,points):previewGroupItinerary(current.world,points,mass!);};
 const make=():NativePage=>page('world-itinerary',generic?'Estimation sans caravane':'Planifier des étapes',[
  r('itinerary-help','Plan temporaire',undefined,generic?'Estimation selon une vitesse moyenne ; aucune autonomie alimentaire n’est inventée.':'Accepter choisit seulement la première destination. Les étapes suivantes ne sont pas enregistrées comme des ordres.'),
  numberRow('itinerary-next','Case à ajouter',next,n=>{next=n;show(make());},0,s.planet?planetTileCount(s.planet)-1:0),
  ...points.map((tile,index)=>r(`itinerary-point-${index}`,`${index+1}. ${tileLabel(tile)}`,undefined,undefined,index>0||generic?[b(`itinerary-point-${index}-remove`,'Retirer',()=>{points=points.filter((_,i)=>i!==index).filter((v,i,a)=>i===0||v!==a[i-1]);show(make());})]:undefined)),
 ],[b('itinerary-add','Ajouter la case',()=>{if(points.length>=25)throw Error('Le plan accepte au plus 25 points.');if(points.at(-1)===next)throw Error('Cette case est déjà la dernière étape.');points=[...points,next];const result=query();if(!result.ok){points=points.slice(0,-1);throw Error(result.reason);}show(make());}),b('itinerary-check','Calculer les étapes',()=>{const result=query();if(!result.ok)throw Error(result.reason);show(page('itinerary-result','Itinéraire calculé',[r('itinerary-duration','Durée finale',days(result.durationCore)),...result.points.map((tile,index)=>r(`itinerary-result-${index}`,tileLabel(tile),days(result.waypointCore[index]??0)))],!generic&&points.length>=2?[b('itinerary-accept','Choisir la première destination',()=>{if(draft){draft.destination=points[1]!;draft.stationary=false;renderFormation(draft);}else if(groupId!==undefined)routeEditor(groupId,points[1]);})]:[],()=>show(make())));})],draft?()=>renderFormation(draft):groupId===undefined?rootPage:()=>groupDetail(groupId));show(make());
}

function encounterRecord(row:CampaignGroupSummary):WorldGroupRecord{return {originMapId:row.originMapId,localMapId:row.localMapId,context:row.context,state:row.state,...row.encounters261?{encounters261:row.encounters261}:{},...row.pending261?{pending261:row.pending261}:{}};}
function encounterPage(row:CampaignGroupSummary):NativePage {
 const p=row.pending261,pendingEntry=row.pendingEntry263,g=row.state,progress=state?.caravanProgress?.groupId===row.id?state.caravanProgress:undefined;
 if(pendingEntry){const controls:NativeControl[]=[];if('tile'in g){if(progress?.phase==='refused')controls.push(b('entry-retry','Réessayer cette entrée',()=>send({type:'caravan-order',groupId:row.id,destination:g.tile,action:pendingEntry.target})));controls.push(b('entry-cancel','Annuler cette entrée',()=>send({type:'caravan-order',groupId:row.id,destination:g.tile,action:null})));}return {id:`encounter-entry-${row.id}`,title:pendingEntry.target.kind==='attack-settlement'?'Entrée dans l’établissement':'Visite du site',modal:true,width:7.8,rows:[r('entry-state','Préparation des mêmes voyageurs et biens',progress?.reason??progress?.phase??'Préparation de l’entrée','La décision réelle possède la pause.'),r('entry-location',tileLabel('tile'in g?g.tile:g.destination))],actions:controls,onClose:()=>{}};}
 if(!p)throw Error('Cette rencontre n’est plus présente.');
 const title=p.kind==='meeting'?'Rencontre de caravanes':p.kind==='demand'?'Demande de paiement':p.kind==='peace-talks'?'Attaque après les pourparlers':'Embuscade';
 const rows:NativeRow[]=[r('encounter-state',p.decision==='open'?'Votre décision est attendue':'Préparation du champ de bataille',progress?.reason??progress?.phase,'La caravane et ses interlocuteurs sont les propriétaires réels. La simulation reste en pause.')];
 if(p.kind==='demand'&&'members'in g)for(const [index,line]of p.demands.entries()){
  let label:string;
  if(line.kind==='human')label=g.members.find(a=>a.id===line.id)?.name??`Personne ${line.id}`;
  else if(line.kind==='animal'){const a=g.animalOwners?.members.find(a=>a.id===line.id);label=a?travelActorLabel256(a):`Animal ${line.id}`;}
  else if(line.kind==='packed'){const pack=g.packed?.find(pack=>pack.building.id===line.id);label=pack?`${line.quantity} ${travelPackLabel256(pack)}`:`Mobilier ${line.id}`;}
  else {if(!('quantity'in line))throw Error('La quantité de cette demande est absente.');const pile=findCaravanPile619(g.items,line.id);label=`${line.quantity} ${pile?ITEM_DEFINITIONS[pile.item].label:'bien'} · pile ${line.id}`;}
  rows.push(r(`demand-${index}`,'Demandé',label));
 }
 const controls:NativeControl[]=[];
 if(p.decision==='open'){
  if(p.kind==='meeting')controls.push(b('encounter-trade','Commerce',()=>meetingTrade(row.id)),b('encounter-attack','Attaquer',()=>confirm('encounter-attack-confirm','Attaquer cette caravane ?',[r('encounter-attack-warning','Les mêmes adversaires et voyageurs entreront dans leur vrai champ de bataille.')],()=>send({type:'caravan-encounter-choice',groupId:row.id,choice:'attack'}),()=>show(encounterPage(groupRow(row.id))))),b('encounter-continue','Continuer',()=>send({type:'caravan-encounter-choice',groupId:row.id,choice:'continue'})));
  else if(p.kind==='demand')controls.push(b('encounter-give','Donner',()=>confirm('encounter-give-confirm','Céder les biens et personnes demandés ?',rows.slice(1),()=>send({type:'caravan-encounter-choice',groupId:row.id,choice:'give'}),()=>show(encounterPage(groupRow(row.id))))),b('encounter-fight','Combattre',()=>send({type:'caravan-encounter-choice',groupId:row.id,choice:'fight'})));
 }else if(progress?.phase==='refused')controls.push(b('encounter-retry','Réessayer cette entrée',()=>send({type:'caravan-encounter-choice',groupId:row.id,choice:'retry'})));
 return {id:`encounter-${row.id}`,title,rows,actions:controls,modal:true,width:7.8,onClose:()=>{}};
}
function meetingTrade(id:number):void {
 const openedScope=liveTradeScope();tradeOpenRevision++;
 const read=():WorldTradeView=>{
  const live=liveTradeScope(),input=source(),record=groupRow(id),g=record.state,p=record.pending261,base=quoteMeetingTrade261(input,encounterRecord(record),[]);
  if(!base.ok)throw Error(base.reason);if(live!==openedScope||!('members'in g)||p?.kind!=='meeting')throw Error('Cette rencontre commerciale a changé.');
  const identity=JSON.stringify([live,id,g.startedAt,p.atCore,p.traderId,p.factionId,record.originMapId]),owners=new Map([...g.items,...p.items].map(pile=>[pile.id,pile]));
  const goods=base.goods.map(good=>{const pile=owners.get(good.id);if(!pile)throw Error('Le propriétaire commercial du lot est absent.');return worldTradeGood(pile,good.side,good.available,good.unitPrice,good.refusal);});
  return {identity,goods,navigation:[r('meeting-trade-help','Stocks réellement portés',`Caravane ${worldTradeAmount(cash(g.items))} argent · marchand ${worldTradeAmount(cash(p.items,p.traderId))} argent`,'Achats et ventes utilisent seulement les inventaires originaux de cette rencontre. L’équipement porté et les meubles gardent leurs propriétaires.'),r('meeting-trade-parties',`Négociateur : ${g.members.find(pawn=>pawn.id===base.negotiatorId)?.name??`#${base.negotiatorId}`}`,`Marchand : ${p.people.find(pawn=>pawn.id===base.traderId)?.name??`#${base.traderId}`}`)],quote:(lines:MeetingTradeLine261[])=>{
   const q=quoteMeetingTrade261(input,encounterRecord(record),lines);if(!q.ok)return q;
   return {ok:true,signature:q.signature,forgone:q.forgone,preview:[r('meeting-draft-payment','Paiement du panier',`${q.paid} argent`,q.forgone?`${q.forgone} argent sans contrepartie, soumis à acceptation explicite`:undefined)],review:[r('meeting-payment','Paiement',`${q.paid} argent`,q.forgone?`${q.forgone} argent abandonné explicitement`:undefined)],command:acceptShortfall=>({type:'caravan-meeting-trade',groupId:id,lines,quote:q.signature,acceptShortfall})};
  }};
 };
 const back=()=>{try{if(liveTradeScope()===openedScope){const record=groupRow(id);if(record.pending261||record.pendingEntry263){show(encounterPage(record));return;}}}catch{/* The decision ended. */}rootPage();};
 openWorldTrade({id:`meeting-trade-${id}`,title:'Commerce de rencontre',prefix:'meeting',goodPrefix:'meeting-good',verifyId:'meeting-quote',confirmId:'meeting-confirm',confirmTitle:'Confirmer le commerce',mode:'mixed',sourceLabel:'Caravane',partnerLabel:'Marchand',read,back});
}

/** Root may give this page priority over any ordinary panel. No UI close resumes it. */
export function buildNativeEncounter(next:NativeUiState,callbacks:NativeUiActions):NativePage|null {
 update(next,callbacks);if(!next.world&&!next.campaign)return null;const rows=campaignUIFacts(source())?.groups??[],pendingRow=rows.find(g=>g.pending261||g.pendingEntry263);return pendingRow?encounterPage(pendingRow):null;
}

function scoutEditor():void {
 const world=local();let pawnId=world.pawns.find(p=>scoutEligible(world,p)===null)?.id,pileId=world.piles.find(p=>p.item==='survival-meal'&&p.owner.type==='ground'&&p.quantity>=2&&!p.foodPoison)?.id,quantity:2|3=2;
 const make=():NativePage=>{const current=local();if(current.scout)throw Error('Une reconnaissance est déjà engagée.');const candidates=current.pawns.filter(p=>scoutEligible(current,p)===null),foods=current.piles.filter(p=>p.item==='survival-meal'&&p.owner.type==='ground'&&p.quantity>=2&&!p.foodPoison);return page('scout-draft','Préparer la reconnaissance',[
  r('scout-help','Voyage individuel',undefined,'Ce circuit reste une sortie abstraite de six heures vers le même foyer. Le chargement et la sortie sont physiques ; aucune récompense n’est créée.'),
  ...candidates.map(p=>r(`scout-person-${p.id}`,p.name,actorNeeds(p),undefined,[b(`scout-person-${p.id}-choose`,pawnId===p.id?'Choisi':'Choisir',()=>{pawnId=p.id;show(make());},{active:pawnId===p.id})])),
  ...foods.map(p=>r(`scout-food-${p.id}`,`Repas de survie · pile ${p.id}`,`${p.quantity} unités`,p.owner.type==='ground'?`Sol ${p.owner.x}, ${p.owner.z}`:undefined,[b(`scout-food-${p.id}-choose`,pileId===p.id?'Choisie':'Choisir',()=>{pileId=p.id;show(make());},{active:pileId===p.id})])),
  r('scout-food-quantity','Provisions',`${quantity} repas`,undefined,([2,3] as const).map(n=>b(`scout-quantity-${n}`,String(n),()=>{quantity=n;show(make());},{active:quantity===n}))),
 ],[b('scout-start','Préparer la reconnaissance',async()=>{const w=local(),p=w.pawns.find(p=>p.id===pawnId),food=w.piles.find(p=>p.id===pileId);if(!p||scoutEligible(w,p)!==null||!food||food.owner.type!=='ground'||food.item!=='survival-meal'||food.quantity<quantity||food.foodPoison)throw Error('La personne ou les rations ne sont plus admissibles.');await send({type:'scout-start',pawnId:p.id,pileId:food.id,quantity});rootPage();},{disabled:pawnId===undefined||pileId===undefined})]);};show(make());
}
function commercialEditor():void {
 const world=local();let pawnId=world.pawns.find(p=>scoutEligible(world,p)===null&&commercialPreparationReason(world,p)===null)?.id,foodId=world.piles.find(p=>p.item==='survival-meal'&&p.owner.type==='ground'&&p.quantity>=2&&!p.foodPoison)?.id,quantity:2|3=2,silver=100;const cargo=new Map<number,number>();
 const make=():NativePage=>{const w=local();if(w.commercialTrip||w.scout)throw Error('Terminez le voyage individuel engagé avant un autre départ.');const reserved=reservedSourcesByPile(w),candidates=w.pawns.filter(p=>scoutEligible(w,p)===null&&commercialPreparationReason(w,p)===null),foods=w.piles.filter(p=>p.item==='survival-meal'&&p.owner.type==='ground'&&p.quantity>=2&&!p.foodPoison),money=w.piles.reduce((n,p)=>n+(p.item==='silver'&&p.owner.type==='ground'?Math.max(0,p.quantity-(reserved.get(p.id)??0)):0),0);return page('commercial-draft','Préparer le voyage commercial',[
  r('commercial-help','Comptoir civil',undefined,'Trois heures à l’aller, trois heures au retour. Rations, argent et textiles sont chargés au contact. Les invendus reviennent avec leur propriétaire.'),
  ...candidates.map(p=>r(`commercial-person-${p.id}`,p.name,actorNeeds(p),undefined,[b(`commercial-person-${p.id}-choose`,pawnId===p.id?'Choisi':'Choisir',()=>{pawnId=p.id;show(make());},{active:pawnId===p.id})])),
  ...foods.map(p=>r(`commercial-food-${p.id}`,`Repas de survie · pile ${p.id}`,`${Math.max(0,p.quantity-(reserved.get(p.id)??0))} disponibles`,undefined,[b(`commercial-food-${p.id}-choose`,foodId===p.id?'Choisie':'Choisir',()=>{foodId=p.id;show(make());},{active:foodId===p.id})])),
  r('commercial-rations','Provisions',`${quantity} repas`,undefined,([2,3] as const).map(n=>b(`commercial-quantity-${n}`,String(n),()=>{quantity=n;show(make());},{active:quantity===n}))),
  numberRow('commercial-silver','Argent à embarquer',silver,n=>{silver=n;show(make());},0,money,`${money} argent au sol disponibles`),
  ...commercialCargoSources(w).map(p=>numberRow(`commercial-cargo-${p.pileId}`,`${ITEM_DEFINITIONS[p.item].label} · pile ${p.pileId}`,cargo.get(p.pileId)??0,n=>{cargo.set(p.pileId,n);show(make());},0,p.available,`${p.quantity} présentes · ${p.reserved} réservées · sol ${p.cell}`)),
  ...commercialDraftRows(w,pawnId,quantity,silver,quantities(cargo)),
 ],[b('commercial-preview','Vérifier le chargement',()=>{const current=local(),p=current.pawns.find(p=>p.id===pawnId),food=current.piles.find(p=>p.id===foodId),lines=quantities(cargo),reserved=reservedSourcesByPile(current);if(!p||scoutEligible(current,p)!==null||commercialPreparationReason(current,p)!==null||!food||food.owner.type!=='ground'||food.item!=='survival-meal'||food.quantity-(reserved.get(food.id)??0)<quantity||food.foodPoison)throw Error('La personne ou les rations ne sont plus disponibles.');if(silver===0&&!lines.length)throw Error('Embarquez de l’argent ou des textiles.');const mass=previewCommercialLoading(current,p,quantity,silver,lines.length?lines:undefined);if(!mass||mass.grams>mass.capacityGrams)throw Error('La charge ou les possessions ne sont pas admissibles.');confirm('commercial-confirm','Confirmer le voyage',[r('commercial-load','Charge prévue',`${kg(mass.grams)} / ${kg(mass.capacityGrams)}`),r('commercial-money','Argent',String(silver)),r('commercial-rations','Repas de survie',String(quantity))],async()=>{const w=local(),pawn=w.pawns.find(q=>q.id===p.id),checked=pawn&&previewCommercialLoading(w,pawn,quantity,silver,lines.length?lines:undefined);if(!pawn||scoutEligible(w,pawn)!==null||commercialPreparationReason(w,pawn)!==null||!checked||checked.grams>checked.capacityGrams)throw Error('La situation du départ a changé.');await send({type:'commercial-start',pawnId:p.id,foodPileId:food.id,quantity,silver,...lines.length?{cargo:lines}:{}});},rootPage);})]);};show(make());
}
async function individualTrade(direction:'buy'|'sell'):Promise<void>{
 const openedScope=await checkTradeOpening();
 const read=():WorldTradeView=>{
  const live=liveTradeScope(),world=local(),trip=world.commercialTrip,post=world.civilianPost,quote=(lines:CommercialBuyLine[])=>direction==='buy'?quoteCommercial(world,lines):quoteCommercialSell(world,lines),base=quote([]);
  if(!base.ok)throw Error(base.reason);if(live!==openedScope||trip?.phase!=='at-post'||!post)throw Error('Le voyageur n’est plus au comptoir.');
  const identity=JSON.stringify([live,campaignUIFacts(world)?.activeMapId,trip.pawn.id,trip.startedAt,trip.arrivedAt,trip.decisionUntil,post.generation]),piles=new Map((direction==='buy'?post.stock:trip.items).map(pile=>[pile.id,pile]));
  return {identity,navigation:[r('individual-trade-help',trip.pawn.name,`Voyageur ${worldTradeAmount(cash(trip.items,trip.pawn.id))} argent · poste ${worldTradeAmount(postCash(post.stock))} argent`,'Les achats et ventes sont arrondis et confirmés séparément. Les stocks et fonds du poste restent finis.')],goods:base.goods.map(good=>{const pile=piles.get(good.pileId);if(!pile)throw Error('Le lot commercial est absent.');return worldTradeGood(pile,direction,good.available,good.unitPrice);}),quote:lines=>{
   const q=quote(lines);if(!q.ok)return q;
   return {ok:true,signature:q.signature,preview:[r('individual-draft-total','Total du panier',`${q.totalSilver} argent`,`${q.remainingSilver} argent après l’échange`),r('individual-draft-mass','Charge après l’échange',`${kg(q.mass.grams)} / ${kg(q.mass.capacityGrams)}`)],review:[r('individual-total','Total',`${q.totalSilver} argent`,`${q.remainingSilver} argent portés après l’échange`),r('individual-mass','Charge finale',`${kg(q.mass.grams)} / ${kg(q.mass.capacityGrams)}`)],command:()=>({type:direction==='buy'?'commercial-buy':'commercial-sell',lines,quote:q.signature})};
  }};
 };
 openWorldTrade({id:`individual-${direction}`,title:direction==='buy'?'Achats individuels':'Ventes individuelles',prefix:'individual',goodPrefix:'individual-good',verifyId:'individual-trade-check',confirmId:'individual-trade-confirm',confirmTitle:'Confirmer l’échange',mode:direction,sourceLabel:'Voyageur',partnerLabel:'Comptoir',read,back:rootPage});
}
function individualRows():NativeRow[]{
 const w=state?.world;if(!w)return [r('individual-no-map','Voyages individuels','Affichez une carte locale pour préparer un départ.')];
 const rows:NativeRow[]=[];
 if(w.scout){const trip=w.scout,pawn='pawn'in trip?trip.pawn:w.pawns.find(p=>p.id===trip.pawnId);rows.push(r('individual-scout','Reconnaissance',trip.phase,pawn?actorNeeds(pawn):undefined,trip.phase==='loading'||trip.phase==='leaving'?[b('scout-cancel','Annuler la préparation',()=>send({type:'scout-cancel'}))]:undefined));if('returnAt'in trip)rows.push(r('scout-time','Retour prévu',days((trip.returnAt-w.tick)*10),`${trip.consumed} rations consommées`));if('items'in trip)for(const p of trip.items)rows.push(r(`scout-good-${p.id}`,`${p.quantity} ${ITEM_DEFINITIONS[p.item].label}`,p.owner.type));}
 else {rows.push(r('individual-scout','Reconnaissance',undefined,'Un colon part six heures puis revient au même foyer.',[b('scout-prepare','Préparer la reconnaissance',scoutEditor)]));for(const p of w.pawns.filter(p=>isColonist(p)&&!p.visitor&&!p.prisoner)){const inventory=w.piles.filter(i=>i.owner.type==='inventory'&&i.owner.pawnId===p.id);if(inventory.length===1&&inventory[0]!.item==='survival-meal'&&inventory[0]!.quantity>=1&&inventory[0]!.quantity<=3)rows.push(r(`scout-unload-${p.id}`,p.name,`${inventory[0]!.quantity} rations restantes`,undefined,[b(`scout-unload-${p.id}-action`,'Décharger les rations',()=>send({type:'scout-unload',pawnId:p.id}))]));}}
 const view=commercialPhaseView(w);rows.push(r('individual-commercial','Voyage commercial',view.status,view.needs));if(view.possessions)rows.push(r('commercial-possessions','Possessions',view.possessions));if(view.mass)rows.push(r('commercial-mass','Charge',`${kg(view.mass.grams)} / ${kg(view.mass.capacityGrams)}`));
 if(!w.commercialTrip&&!w.scout)rows.push(r('commercial-prepare','Commerce individuel',undefined,undefined,[b('commercial-prepare-action','Préparer l’expédition',commercialEditor)]));
 if(view.canCancel)rows.push(r('commercial-cancel','Préparation / dépôt',undefined,undefined,[b('commercial-cancel-action',w.commercialTrip?.phase==='unloading'?'Arrêter le déchargement':'Annuler la préparation',()=>send({type:'commercial-cancel'}))]));
 if(view.atPost)rows.push(r('commercial-shop','Comptoir civil',undefined,undefined,[b('commercial-buy','Acheter',()=>individualTrade('buy')),b('commercial-sell','Vendre',()=>individualTrade('sell')),b('commercial-return','Repartir',()=>send({type:'commercial-return'}))]));
 if(!w.commercialTrip)for(const p of w.pawns.filter(p=>isColonist(p)&&!p.prisoner&&!p.visitor)){const inventory=w.piles.filter(i=>i.owner.type==='inventory'&&i.owner.pawnId===p.id);if(inventory.length)rows.push(r(`commercial-unload-${p.id}`,`${p.name} · inventaire`,inventory.map(i=>`${i.quantity} ${ITEM_DEFINITIONS[i.item].label}`).join(', '),undefined,[b(`commercial-unload-${p.id}-action`,'Décharger les biens',()=>send({type:'commercial-unload',pawnId:p.id}))]));}
 return rows;
}

/** Confirmed scalar presentation only. Paid information is never a delivered
 * reward; hidden ambush tickets, points and held contents are not displayed. */
export function nativePaidAiSiteFacts298(site:WorldSite263,atCore:number):{title:string;status:string;deadline:string;detail:string;risk:string}|undefined {
 if(site.kind!=='item-stash'||!site.aiCoreInformation298)return;
 const remaining=site.expiresAtCore===null?undefined:Math.max(0,site.expiresAtCore-atCore),closed=site.closed;
 const status=closed?(closed.reason==='expired'?'Expirée':'Site clos'):site.mapId!==null?'Carte locale ouverte':remaining===0?'Délai écoulé':'Cache signalée';
 const deadline=closed?'Dossier conservé':site.mapId!==null?'La carte locale conserve les objets restants':remaining===undefined?'Délai indisponible':`Expire dans ${days(remaining)}`;
 return {title:'Cache de cœur d’IA',status,deadline,detail:closed?'Ce dossier ne garantit plus un objet disponible.': 'L’information a été payée. Il faut encore atteindre le site, récupérer le cœur physique et le rapporter ; le paiement n’a livré aucun objet.',risk:'Non vérifié : des dangers peuvent se révéler sur place.'};
}
function nativeWorldSiteLabel263(site:WorldSite263,atCore:number):string {const paid=nativePaidAiSiteFacts298(site,atCore);return paid?`${paid.title} · ${paid.status} · ${paid.deadline}`:worldSiteLabel263(site,atCore);}
/** View-only focus: resolve the same live Site, show the actual maps tab and
 * selected tile. This emits no travel, formation, entry or reward command. */
export function focusNativePaidAiSite298(siteId:number):void {
 const input=source(),site=input.worldSites263?.entries.find(s=>s.id===siteId);
 if(!site||!nativePaidAiSiteFacts298(site,effectiveCore297(input)))throw Error('La cache de cœur d’IA n’est plus dans ce dossier.');
 if(!input.planet||!planetTile(input.planet,site.tile))throw Error('La case réelle de cette cache est indisponible.');
 tab='maps';nativeWorldChooseTile(site.tile);
}
export function focusNativeMineralSite412(siteId:number):void {
 const input=source(),site=input.worldSites263?.entries.find(s=>s.id===siteId);
 if(site?.kind!=='item-stash'||!site.mineral412||!input.planet||!planetTile(input.planet,site.tile))throw Error('Le gisement n’est plus dans ce dossier.');
 tab='maps';nativeWorldChooseTile(site.tile);
}
export function focusNativeEscapeShip419(siteId:number):void {
 const input=source(),site=input.worldSites263?.entries.find(s=>s.id===siteId);
 if(site?.kind!=='item-stash'||!site.escapeShip419||site.closed||!input.planet||!planetTile(input.planet,site.tile))throw Error('Le vaisseau n’est plus disponible sur le globe.');
 tab='maps';nativeWorldChooseTile(site.tile);
}
export function focusNativeRescueSite447(siteId:number):boolean {
 const input=source(),site=input.worldSites263?.entries.find(s=>s.id===siteId);
 if(site?.kind!=='item-stash'||!site.rescue447||site.closed||site.rescue447.helpedAtCore!==undefined
   ||(site.expiresAtCore===null?site.mapId===null:site.expiresAtCore<=effectiveCore297(input))
   ||!input.planet||!planetTile(input.planet,site.tile))return false;
 tab='maps';nativeWorldChooseTile(site.tile);return true;
}
function mapRows(inspected=selectedTile):NativeRow[]{
 const input=source(),registry=readMapRegistryState(input),rows:NativeRow[]=[];
 if(registry){rows.push(r('world-map-count','Cartes',`${registry.settlements} colonie(s) · plafond ${registry.maxSettlements}`,`${registry.maps.length} cartes conservées. Afficher une carte ne déplace personne.`));for(const map of registry.maps)rows.push(r(`map-${map.id}`,map.name,`${map.people} personne${map.people===1?'':'s'} · ${mapDisplayName({id:map.id,kind:map.kind,tile:null})}`,map.campPressure?`Prochain raid du camp dans ${days(map.campPressure.raidAtCore-input.tick*10)} · ${map.campPressure.raidsSent} raids déjà envoyés${map.campPressure.alert?' · alerte active':''}`:undefined,[
  b(`map-${map.id}-view`,map.active?'Carte active':'Afficher',()=>send({type:'map-view',mapId:map.id}),{active:map.active,disabled:!map.view.ok,hint:map.view.reason}),
  ...map.kind==='settlement'&&map.active&&canRename657()?[b(`map-${map.id}-rename`,'Renommer',()=>renameColony657('settlement',settlementName657(source(),map.id)??''),{hint:'Donner un nom à cette colonie.'})]:[],
  b(`map-${map.id}-prepare`,'Préparer une caravane',async()=>{if(!map.active)await send({type:'map-view',mapId:map.id});await send({type:'group-select',groupId:null});openFormation();},{disabled:!map.view.ok,hint:map.view.reason}),
  b(`map-${map.id}-settle`,'S’installer',()=>{const warning=map.settleWarning263?.();confirm(`settle-${map.id}`,'S’installer sur cette carte ?',[r('settle-map',map.name,warning)],async()=>{const current=readMapRegistryState(source())?.maps.find(m=>m.id===map.id);if(!current?.settle.ok||current.settleWarning263?.()!==warning)throw Error('La situation de l’installation a changé.');await send({type:'map-settle',mapId:map.id});});},{disabled:!map.settle.ok,hint:map.settle.reason}),
  b(`map-${map.id}-abandon`,'Abandonner',()=>{const fingerprint=JSON.stringify([map.abandonedPeople,map.groundItems,map.structures]);confirm(`abandon-${map.id}`,'Abandonner cette carte ?',[r('abandon-map',map.name),r('abandon-people','Personnes',map.abandonedPeople.map(p=>p.name).join(', ')||'Aucune'),r('abandon-goods','Biens laissés',`${map.groundItems} objets au sol · ${map.structures} structures`)],async()=>{const current=readMapRegistryState(source())?.maps.find(m=>m.id===map.id);if(!current?.abandon.ok||JSON.stringify([current.abandonedPeople,current.groundItems,current.structures])!==fingerprint)throw Error('Les propriétaires ou conséquences ont changé. Vérifiez à nouveau l’abandon.');await send({type:'map-abandon',mapId:map.id,confirm:true});});},{disabled:!map.abandon.ok,hint:map.abandon.reason}),
 ]));}
 const planet=input.planet;if(!planet){rows.push(r('world-adopt','Géographie historique',undefined,'Adopter le circuit existant conserve les propriétaires actuels.',[b('world-adopt-action','Ouvrir le globe',()=>send({type:'planet-adopt'}))]));return rows;}
 rows.push(numberRow('world-tile','Numéro de case à inspecter',inspected??planet.homeTile,nativeWorldChooseTile,0,planetTileCount(planet)-1));
 const tile=inspected??planet.homeTile,value=planetTile(planet,tile);if(value)rows.push(r('world-selected-tile',tileLabel(tile),'meanTemperature'in value?`${value.meanTemperature.toFixed(1)} °C`:'',`Voisines : ${value.neighbours.join(', ')}`,[b('world-plan-generic','Estimer un trajet',()=>itinerary()),...campaignUIFacts(input)?.groups.filter(g=>'members'in g.state).map(g=>b(`world-route-group-${g.id}`,`Destination caravane ${g.id}`,()=>routeEditor(g.id,tile)))??[]]));
 for(const settlement of input.worldFactions?.settlements??[]){
  const faction=input.worldFactions?.factions.find(f=>f.id===settlement.factionId)?.name,tile=tileLabel(settlement.tile);
  rows.push({...r(`world-settlement-${settlement.id}`,settlement.name,faction,tile,[b(`world-settlement-${settlement.id}-inspect`,'Inspecter la case',()=>nativeWorldChooseTile(settlement.tile))]),
   hint:[settlement.name,tile,faction].filter(Boolean).join('\n')});
 }
 for(const site of input.worldSites263?.entries??[])rows.push(r(`world-site-${site.id}`,nativeWorldSiteLabel263(site,effectiveCore297(input)),tileLabel(site.tile),'closed'in site&&site.closed?'Site clos':undefined,[b(`world-site-${site.id}-inspect`,'Inspecter la case',()=>nativeWorldChooseTile(site.tile))]));
 return rows;
}
function groupRows():NativeRow[]{
 const input=source(),campaign=campaignUIFacts(input),rows:NativeRow[]=[];
 if(state?.world){const s=snapshot(),f=facts(s);if(!s.group)rows.push(r('group-formation','Départ depuis la carte actuelle',f.originLabel,undefined,[b('group-formation-open',f.reform?'Reformer la caravane':'Former une caravane',()=>openFormation(),{disabled:!f.actions.start.ok&&!f.reform,hint:f.actions.start.reason}),...f.canRetreat?[b('group-retreat-open','Fuir par la bordure',()=>openFormation(true))]:[]]));}
 for(const group of campaign?.groups??[])rows.push(r(`world-group-${group.id}`,groupDisplayLabel(group),group.mass?`${kg(group.mass.grams)} / ${kg(group.mass.capacityGrams)}`:undefined,`${group.tile===null?'Sur carte':tileLabel(group.tile)} · destination ${tileLabel(group.state.destination)}`,[b(`world-group-${group.id}-open`,'Dossier et actions',()=>groupDetail(group.id)),b(`world-group-${group.id}-select`,'Sélectionner',()=>send({type:'group-select',groupId:group.id}),{active:campaign?.selectedGroupId===group.id}),...group.pending261||group.pendingEntry263?[b(`world-group-${group.id}-encounter`,'Décision de rencontre',()=>show(encounterPage(groupRow(group.id))))]:[]]));
 if(!campaign?.groups.length)rows.push(r('groups-empty','Aucune caravane engagée.'));
 // Schema 605: a stranger whose carried corpse was eaten is no death of the colony.
 for(const loss of input.groupLosses??[])if(loss.corpseEaten605===undefined||isColonist(loss.pawn)||loss.pawn.prisoner)rows.push(r(`group-loss-${loss.groupId}-${loss.pawn.id}`,`${loss.pawn.name} · décès hors carte`,tileLabel(loss.tile),`Jour ${1+Math.floor(loss.tick/TICKS_PER_DAY)} · ${loss.items.map(p=>`${p.quantity} ${ITEM_DEFINITIONS[p.item].label}`).join(', ')||'Aucun bien'}`));
 for(const loss of campaign?.animalLosses??[])rows.push(r(`animal-loss-${loss.animal.id}`,travelActorLabel256(loss.animal),`Décès hors carte · ${tileLabel(loss.tile)}`));
 return rows;
}
function factionRows():NativeRow[]{
 const registry=source().worldFactions;if(!registry)return [r('factions-empty','Cette partie ne possède pas de registre de factions.')];
 const rows:NativeRow[]=[];
 for(const faction of registry.factions.filter(f=>!f.hidden)){const relation=registry.relations.find(r=>r.aId===Math.min(faction.id,registry.playerFactionId)&&r.bId===Math.max(faction.id,registry.playerFactionId)),leader=registry.leaders.find(l=>l.factionId===faction.id);rows.push(r(`faction-${faction.id}`,faction.name,faction.id===registry.playerFactionId?'Votre faction':relation?`${relation.kind} · ${relation.goodwill>0?'+':''}${relation.goodwill}`:'Relation inconnue',`${faction.def}${leader?` · dirigeant ${leader.pawn.name}`:''}${faction.lifecycle259?.defeated?' · vaincue':''}`));for(const settlement of registry.settlements.filter(s=>s.factionId===faction.id))rows.push(r(`faction-settlement-${settlement.id}`,settlement.name,tileLabel(settlement.tile),undefined,[b(`faction-settlement-${settlement.id}-view`,'Inspecter la case',()=>{tab='maps';nativeWorldChooseTile(settlement.tile);})]));}
 return rows;
}
function update(next:NativeUiState,callbacks:NativeUiActions):void {
 state=next;actions=callbacks;const input=next.world??next.campaign,key=input?String(campaignUIFacts(input)?.campaignSeed??('seed'in input?input.seed:input.campaignSeed)):'none';
 if(campaignIdentity!==key||input&&input.tick<lastTick){campaignIdentity=key;scope=`${key}:${++scopeRevision}`;formation=undefined;selectedTile=undefined;}lastTick=input?.tick??-1;
 const jumpIdentity=[next.epoch,scope].join(':');if(worldJumpIdentity!==jumpIdentity){worldJumpIdentity=jumpIdentity;worldJumpKey='';selectedObjects=[];}
}
export function syncNativeWorldState(next:NativeUiState,callbacks:NativeUiActions):void {
 const tick=(next.world??next.campaign)?.tick;
 const changed=next.world!==state?.world||next.campaign!==state?.campaign||next.epoch!==state?.epoch||next.speed!==state?.speed||next.busy!==state?.busy||next.fault!==state?.fault||deliverySyncRevision!==next.publicationRevision||deliverySyncTick!==tick;
 deliverySyncRevision=next.publicationRevision;deliverySyncTick=tick;
 update(next,callbacks);if(changed)activeDelivery?.refresh();
}
/** Main has already checked the authoritative settlement-arrival notice.
 * Resolve its actual group again; opening the dossier never selects a basket
 * or sends an order, and a group that has since left keeps the current page. */
export function focusNativeCaravanTrade(next:NativeUiState,callbacks:NativeUiActions,groupId:number):boolean {
 update(next,callbacks);const input=next.world??next.campaign;if(!input)return false;
 const row=campaignUIFacts(input)?.groups.find(group=>group.id===groupId);
 if(!row||!('members'in row.state)||row.state.phase!=='at-site')return false;
 const current=snapshot(groupId);if(!facts(current).trade)return false;
 tab='groups';groupDetail(groupId);return true;
}
/** Globe selection and tile-list selection share the same native draft value. */
export function nativeWorldChooseTile(tile:number):void {const planet=source().planet;if(!planet||!planetTile(planet,tile))throw Error('Cette case géographique n’existe pas.');selectedObjects=[];selectedTile=tile;rootPage();}
export function buildNativeWorld(next:NativeUiState,callbacks:NativeUiActions):NativePage {
 return liveWorldPage(buildNativeWorldPage(next,callbacks),next,callbacks,buildNativeWorld);
}
function buildNativeWorldPage(next:NativeUiState,callbacks:NativeUiActions):NativePage {
 update(next,callbacks);if(!next.world&&!next.campaign)return {id:'world',title:'Monde',rows:[r('world-no-game','Aucune partie active.')],onClose:()=>void callbacks.panel(null)};
 const controls:NativeControl[]=(['maps','groups','individual','factions'] as const).map(id=>b(`world-tab-${id}`,{maps:'Cartes et globe',groups:'Caravanes',individual:'Voyages individuels',factions:'Factions'}[id],()=>changeTab(id),{active:tab===id}));
 const rows:NativeRow[]=[{...r('world-tabs','',undefined,undefined,controls),region:'navigation',controlStyle:'tab'}];
 const jumpEntries=readJumpToEntries(source()).filter(entry=>entry.kind==='map'||entry.kind==='group');
 if(jumpEntries.length){
  const keyOf=(entry:{kind:string;id:number})=>entry.kind+':'+entry.id;
  const allowed=(entry:{kind:string;id:number},input:CampaignUIState)=>entry.kind==='map'?!!readMapRegistryState(input)?.maps.find(map=>map.id===entry.id)?.view.ok:entry.kind==='group'&&!!campaignUIFacts(input)?.groups.some(group=>group.id===entry.id);
  if(!jumpEntries.some(entry=>keyOf(entry)===worldJumpKey))worldJumpKey=keyOf(jumpEntries.find(entry=>entry.active)??jumpEntries[0]!);
  // Display facts are read once per page. Activation still rereads live permission.
  const shownMapAccess=new Map((readMapRegistryState(source())?.maps??[]).map(map=>[map.id,map.view.ok] as const));
  const shownGroupIds=new Set((campaignUIFacts(source())?.groups??[]).map(group=>group.id));
  const shownAllowed=(entry:{kind:string;id:number})=>entry.kind==='map'?shownMapAccess.get(entry.id)===true:entry.kind==='group'&&shownGroupIds.has(entry.id);
  const chosenKey=worldJumpKey,selected=jumpEntries.find(entry=>keyOf(entry)===chosenKey)!,identity=worldJumpIdentity;
  const live=():NativeUiState|undefined=>{
   const fresh=callbacks.readState?.()??state;if(!fresh||fresh.busy||fresh.fault||pending)return;
   update(fresh,callbacks);return worldJumpIdentity===identity?fresh:undefined;
  };
  const chooser=b('world-jump-choice',selected.label,()=>{},{disabled:next.busy||!!next.fault,select:{value:chosenKey,options:jumpEntries.map(entry=>({value:keyOf(entry),label:entry.label,disabled:!shownAllowed(entry)})),onChange:value=>{
   const fresh=live(),input=fresh?.world??fresh?.campaign;if(!input)return;
   const target=readJumpToEntries(input).find(entry=>(entry.kind==='map'||entry.kind==='group')&&keyOf(entry)===value);if(!target||!allowed(target,input))return;
   worldJumpKey=value;rootPage();
  }}});
  const go=b('world-jump-go','Aller',async()=>{
   const fresh=live(),input=fresh?.world??fresh?.campaign;if(!input||worldJumpKey!==chosenKey)return;
   const target=readJumpToEntries(input).find(entry=>(entry.kind==='map'||entry.kind==='group')&&keyOf(entry)===chosenKey);if(!target||!allowed(target,input))return;
   if(target.kind==='map'){
    await send({type:'map-view',mapId:target.id});
    const current=live(),actual=current?.world??current?.campaign;
    if(actual&&worldJumpKey===chosenKey&&campaignUIFacts(actual)?.activeMapId===target.id)await callbacks.panel(null);
    return;
   }
   if(target.kind!=='group')return;
   await send({type:'group-select',groupId:target.id});
   const current=live(),actual=current?.world??current?.campaign;if(!actual||worldJumpKey!==chosenKey)return;
   const row=campaignUIFacts(actual)?.groups.find(group=>group.id===target.id),owned=row&&groupWorld(actual,target.id);
   if(!row||!owned?.group||owned.group.id!==target.id)return;
   tab='groups';groupDetail(target.id);
  },{disabled:next.busy||!!next.fault||!shownAllowed(selected)});
 rows.push({id:'world-quickjump',label:'Aller à',region:'navigation',presentation:'record',compact:true,controls:[chooser,go]});
 }
 const preparation=state?.campProgress;if(preparation)rows.push(r('camp-preparation','Préparation de la carte locale',preparation.progress.phase,undefined,[b('camp-preparation-cancel','Annuler la préparation',()=>{if(!actions?.cancelCampEntry)throw Error('L’annulation de cette préparation est indisponible.');return actions.cancelCampEntry(preparation.id,preparation.groupId);},{disabled:!actions?.cancelCampEntry})]));
 const inspection=(row:NativeRow)=>row.id==='world-tile'||row.id==='world-selected-tile';
 const input=source(),planet=input.planet,geography=tab==='maps'&&planet?.revision===3?planetGeography256(planet):undefined;
 let visual:NativePage['visual'];
 if(geography&&planet){
  const campaign=campaignUIFacts(input),factions=input.worldFactions;
  const markers:NativeWorldMarker[]=[
   ...(campaign?.groups??[]).flatMap(group=>group.tile===null?[]:[{key:`caravan:${group.id}`,kind:'caravan' as const,type:'caravan',id:group.id,tile:group.tile,label:groupDisplayLabel(group),color:0xa66f5d}]),
   ...(campaign?.maps??[]).flatMap(map=>map.tile===null?[]:[{key:`map:${map.id}`,kind:'map' as const,type:`map:${map.kind}`,id:map.id,tile:map.tile,label:mapDisplayName(map),color:0x71958b}]),
   ...(factions?.settlements??[]).filter(settlement=>factions?.factions.some(faction=>faction.id===settlement.factionId&&!faction.hidden)).map(settlement=>({key:`settlement:${settlement.id}`,kind:'settlement' as const,type:'settlement',id:settlement.id,tile:settlement.tile,label:settlement.name,color:0x8d7e9c})),
   ...(input.worldSites263?.entries??[]).filter(site=>!('closed'in site)||!site.closed).map(site=>({key:`site:${site.id}`,kind:'site' as const,type:`site:${site.kind}`,id:site.id,tile:site.tile,label:nativeWorldSiteLabel263(site,effectiveCore297(input)),color:0xbb8792})),
  ];
  const selection=selectedObjects.filter(key=>markers.some(marker=>marker.key===key));
  if(selection.length!==selectedObjects.length)selectedObjects=selection;
  const picked=markers.filter(marker=>selection.includes(marker.key));
  for(const marker of picked){
   const dossier=marker.kind==='caravan'?[b(`world-picked-${marker.key}-open`,'Dossier et actions',()=>groupDetail(marker.id))]:undefined;
   rows.push(r(`world-picked-${marker.key}`,marker.label,tileLabel(marker.tile),undefined,dossier));
   marker.color=0xe5bc72;
  }
  const selectedCaravans=availableGlobeCaravans(selection);
  // Schema 607: the region names and the game's display toggle.
  const features=geography.definition.features,featuresShown=worldFeaturesShown607(input as {schemaVersion:unknown;worldFeaturesHidden607?:true});
  if(features?.features.length)rows.push({...r('world-features-toggle','Noms des régions',featuresShown?'Affichés':'Masqués',undefined,
   [b('world-features-toggle-button',featuresShown?'Masquer':'Afficher',()=>send({type:'world-features-mode',shown:!featuresShown}),{disabled:next.busy||!!next.fault})]),region:'navigation'});
  visual={kind:'planet',surface:geography.surface,roads:geography.roads,features,showFeatures:featuresShown,selected:picked.length===1?picked[0]!.tile:picked.length?null:selectedTile??planet.homeTile,
   markers:picked.length?[...markers.filter(marker=>!selection.includes(marker.key)),...picked]:markers,onSelect:nativeWorldChooseTile,world:{markers,selection,
    orderKey:selectedCaravans.length?`${worldJumpIdentity}:${selectedCaravans.map(group=>group.id).join(',')}`:undefined,
    preview:tile=>globeRoutePreview(tile,selection),
    onSelection:(keys,tile)=>{
     if(keys.length===selectedObjects.length&&keys.every((key,index)=>key===selectedObjects[index])&&(tile===null||tile===selectedTile))return;
     selectedObjects=keys;if(tile!==null)selectedTile=tile;rootPage();
    },
    onOrder:(tile,key,at,preview)=>globeOrderMenu(tile,markers.find(marker=>marker.key===key),at,preview),
   }};
 }
 const destination=visual?.selected??selectedTile??planet?.homeTile;
 if(tab==='maps'){
  const world=next.world,flights=(world??next.campaign)?.podFlights409??[];
  for(const flight of flights)rows.push({...r(`pod-flight-${flight.id}`,'Capsule en vol',tileLabel(flight.arrival.tile),
    flight.retryAt>flight.arrivesAt?'Arrivée différée':undefined),region:'navigation'});
  const pods=world?.structures.filter(s=>s.kind==='transport-pod'&&s.podContents409)??[];
  if(pods.length&&destination!==undefined){
    const land=readMapRegistryState(source())?.maps.some(map=>map.tile===destination)??destination===planet?.homeTile;
    const settlement=world?.worldFactions?.settlements.find(s=>s.tile===destination);
    const site=world?.worldSites263?.entries.find(s=>s.tile===destination&&s.kind==='item-stash');
    const target:WorldEntryTarget263|undefined=settlement?{kind:'attack-settlement',settlementId:settlement.id,factionId:settlement.factionId,confirmed:true}:
      site?{kind:'visit-site',siteId:site.id}:undefined;
    const accessible=world&&target&&worldTargetActions263(world,target,destination).ok;
    for(const pod of pods){
      const podIds=[pod.id],contents=pod.podContents409!;
      const controls:NativeControl[]=[];
      if(land)controls.push(b(`pod-land-${pod.id}`,'Déposer sur la carte',()=>send({type:'pod-launch409',podIds,arrival:{kind:'land',tile:destination}})));
      if(contents.people.length)controls.push(b(`pod-caravan-${pod.id}`,'Former une caravane',()=>send({type:'pod-launch409',podIds,arrival:{kind:'caravan',tile:destination}})));
      if(target&&accessible&&contents.people.length)controls.push(b(`pod-target-${pod.id}`,
        target.kind==='attack-settlement'?'Attaquer l’établissement':'Visiter le site',
        ()=>send({type:'pod-launch409',podIds,arrival:{kind:'target410',tile:destination,target}})));
      if(settlement&&!land&&!contents.people.length&&!contents.animals.length)
        controls.push(b(`pod-gift-${pod.id}`,'Envoyer en cadeau',()=>send({type:'pod-launch409',podIds,arrival:{kind:'gift',tile:destination,settlementId:settlement.id}})));
      if(controls.length)rows.push({...r(`pod-launch-${pod.id}`,'Capsule chargée',tileLabel(destination),undefined,controls),region:'navigation'});
    }
  }
 }
 const section=tab==='maps'?mapRows(visual?.selected??selectedTile):tab==='groups'?groupRows():tab==='individual'?individualRows():factionRows();
 rows.push(...section.filter(inspection),...section.filter(row=>!inspection(row)));
 return {id:'world',title:'Monde',subtitle:'Glisser pour sélectionner · Clic droit pour les ordres · Bouton du milieu pour tourner',layout:'world',contentKey:JSON.stringify([scope,tab,selectedTile??planet?.homeTile??null,selectedObjects]),rows,width:1120,height:740,visual,onClose:()=>void callbacks.panel(null)};
}
type NativeFactionRegistry=NonNullable<CampaignUIState['worldFactions']>;
type NativeFaction=NativeFactionRegistry['factions'][number];
type NativeFactionSort='name'|'relation'|'settlements';
const factionBrowser={identity:'',search:'',sort:'name' as NativeFactionSort};
// The installed RimWorld's faction names when loaded (Options), else Elsewhere's.
const factionTypeLabel=(def:NativeFaction['def']):string=>loreFactionTypeLabel(def,({PlayerColony:'Colonie',PlayerTribe:'Tribu du joueur',OutlanderCivil:'Union civile',OutlanderRough:'Union hostile',TribeCivil:'Tribu paisible',TribeRough:'Tribu hostile',TribeSavage:'Tribu farouche',Pirate:'Pirates',Mechanoid:'Mécanoïdes',Insect:'Insectes',Ancients:'Anciens',AncientsHostile:'Anciens hostiles'} as const)[def]);
const factionSearchText=(text:string)=>text.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase('fr');
function factionBrowserIdentity(next:NativeUiState):string {
 const input=next.world??next.campaign;if(!input)return 'none';const campaign=campaignUIFacts(input);
 return ['factions',next.epoch,campaign?.campaignSeed??('seed'in input?input.seed:input.campaignSeed),campaign?.activeMapId??('seed'in input?input.seed:'none')].join(':');
}
/** These controls navigate borrowed current registry facts, never cached owners. */
function factionBrowserGuard<T extends unknown[]>(next:NativeUiState,callbacks:NativeUiActions,run:(fresh:NativeUiState,...args:T)=>void|Promise<unknown>):(...args:T)=>void|Promise<unknown> {
 const identity=factionBrowserIdentity(next);
 return (...args)=>{const fresh=callbacks.readState?.()??state;if(!fresh||fresh.busy||factionBrowserIdentity(fresh)!==identity)return;update(fresh,callbacks);return run(fresh,...args);};
}
function factionRelationFact(registry:NativeFactionRegistry,faction:NativeFaction):{label:string;goodwill:number|undefined;kind:NonNullable<NativeRow['factionEntry']>['relation']} {
 if(faction.id===registry.playerFactionId)return{label:'Votre faction',goodwill:undefined,kind:'your'};
 const relation=registry.relations.find(value=>value.aId===Math.min(faction.id,registry.playerFactionId)&&value.bId===Math.max(faction.id,registry.playerFactionId));
 return relation?{label:({hostile:'Hostile',neutral:'Neutre',ally:'Alliée'} as const)[relation.kind]+' · '+(relation.goodwill>0?'+':'')+relation.goodwill,goodwill:relation.goodwill,kind:relation.kind}:{label:'Relation inconnue',goodwill:undefined,kind:'unknown'};
}
function factionNaturalGoodwill(registry:NativeFactionRegistry,faction:NativeFaction):number|undefined{
 return faction.id===registry.playerFactionId||WORLD_FACTION_DEFINITIONS_256[faction.def].permanentEnemy?undefined:worldNaturalGoodwill274(faction);
}
const factionSigned=(value:number|undefined)=>value===undefined?'—':(value>0?'+':'')+value;
function factionDossier(next:NativeUiState,callbacks:NativeUiActions,id:number):void {const page=factionDossierPage(next,callbacks,id);if(page)show(page);}
function factionDossierPage(next:NativeUiState,callbacks:NativeUiActions,id:number):NativePage|null {
 update(next,callbacks);
 const registry=(next.world??next.campaign)?.worldFactions,faction=registry?.factions.find(value=>value.id===id&&!value.hidden);if(!registry||!faction)return null;
 const relation=factionRelationFact(registry,faction),leader=registry.leaders.find(value=>value.factionId===id),settlements=registry.settlements.filter(value=>value.factionId===id);
 const back=factionBrowserGuard(next,callbacks,fresh=>show(buildNativeFactions(fresh,callbacks)));
 const rows:NativeRow[]=[
  {...r('faction-detail-type','Type',factionTypeLabel(faction.def),factionDescription(faction.def)??faction.def),presentation:'plain',compact:true},
  {...r('faction-detail-relation','Relations',relation.label),presentation:'plain',compact:true},
  {...r('faction-detail-natural','Bonne volonté naturelle',factionSigned(factionNaturalGoodwill(registry,faction)),
    'Cible naturelle de la relation, distincte de la bonne volonté actuelle.'),presentation:'plain',compact:true},
  {...r('faction-detail-leader',factionLeaderTitle(faction.def,'Dirigeant',(leader?.pawn as {appearance?:{sex:'male'|'female'}}|undefined)?.appearance?.sex),leader?.pawn.name??'Non enregistré'),presentation:'plain',compact:true},
  {...r('faction-detail-status','État',faction.lifecycle259?.defeated?'Vaincue':faction.lifecycle259?.temporary?'Temporaire':faction.lifecycle259?'Persistante':'Non enregistré'),presentation:'plain',compact:true},
  {id:'faction-detail-settlements',label:'Établissements · '+settlements.length,emphasis:'heading',presentation:'plain',compact:true},
 ];
 for(const settlement of settlements){
  const access=worldSettlementAccess256(registry,settlement.id),target={id:settlement.id,factionId:settlement.factionId,tile:settlement.tile};
  rows.push({...r('faction-settlement-'+target.id,settlement.name,tileLabel(target.tile),access.ok?(access.canTrade?'Commerce admissible à destination.':'Commerce indisponible à destination.'):access.reason,[b('faction-settlement-'+target.id+'-view','Inspecter la case',factionBrowserGuard(next,callbacks,fresh=>{
   const current=(fresh.world??fresh.campaign)?.worldFactions,owner=current?.factions.find(value=>value.id===id&&!value.hidden),actual=current?.settlements.find(value=>value.id===target.id);
   if(!owner||!actual||actual.factionId!==target.factionId||actual.tile!==target.tile)return;
   tab='maps';nativeWorldChooseTile(actual.tile);
  }))]),presentation:'record',compact:true});
 }
 if(!settlements.length)rows.push({id:'faction-detail-no-settlements',label:'Aucun établissement enregistré.',presentation:'plain',compact:true});
 return liveWorldPage({id:'faction-detail-'+id,title:faction.name,layout:'dialog',modal:true,width:820,rows,actions:[...id===registry.playerFactionId&&canRename657()?[b('faction-detail-rename','Renommer',()=>renameColony657('faction',faction.name,back),{hint:'Donner un autre nom à votre faction.'})]:[],b('faction-detail-back','Retour aux factions',back)],onClose:back},next,callbacks,(fresh,host)=>factionDossierPage(fresh,host,id));
}
export function buildNativeFactions(next:NativeUiState,callbacks:NativeUiActions):NativePage {
 return liveWorldPage(buildNativeFactionsPage(next,callbacks),next,callbacks,buildNativeFactions);
}
function buildNativeFactionsPage(next:NativeUiState,callbacks:NativeUiActions):NativePage {
 update(next,callbacks);const identity=factionBrowserIdentity(next);if(factionBrowser.identity!==identity){factionBrowser.identity=identity;factionBrowser.search='';factionBrowser.sort='name';}
 const input=next.world??next.campaign,registry=input?.worldFactions;
 const close=factionBrowserGuard(next,callbacks,()=>{factionBrowser.search='';factionBrowser.sort='name';return callbacks.panel(null);});
 if(!input)return{id:'factions',title:'Factions',rows:[r('factions-no-game','Aucune partie active.')],onClose:close};
 if(!registry)return{id:'factions',title:'Factions',rows:[r('factions-empty','Cette partie ne possède pas de registre de factions.')],onClose:close};
 const refresh=factionBrowserGuard(next,callbacks,fresh=>show(buildNativeFactions(fresh,callbacks)));
 const factions=registry.factions.filter(faction=>!faction.hidden),hostilities=new Map<number,Set<number>>();
 for(const relation of registry.relations)if(relation.kind==='hostile'){
  for(const [a,b] of [[relation.aId,relation.bId],[relation.bId,relation.aId]] as const){
   let enemies=hostilities.get(a);if(!enemies)hostilities.set(a,enemies=new Set());enemies.add(b);
  }
 }
 const all=factions.map(faction=>{
  const relation=factionRelationFact(registry,faction),leader=registry.leaders.find(value=>value.factionId===faction.id)?.pawn,settlements=registry.settlements.filter(value=>value.factionId===faction.id);
  return{faction,relation,leader,settlements};
 });
 const needle=factionSearchText(factionBrowser.search.trim()),visible=all.filter(value=>!needle||factionSearchText([value.faction.name,value.faction.def,factionTypeLabel(value.faction.def),value.relation.label,value.leader?.name??'',...value.settlements.map(settlement=>settlement.name)].join(' ')).includes(needle));
 visible.sort((a,b)=>{
  const compare=factionBrowser.sort==='settlements'?b.settlements.length-a.settlements.length:factionBrowser.sort==='relation'?(b.relation.goodwill??-Infinity)-(a.relation.goodwill??-Infinity):0;
  return (Number.isNaN(compare)?0:compare)||a.faction.name.localeCompare(b.faction.name,'fr',{numeric:true})||a.faction.id-b.faction.id;
 });
 const rows:NativeRow[]=[
  {id:'factions-search',label:'Rechercher',region:'navigation',presentation:'plain',compact:true,input:{value:factionBrowser.search,placeholder:'Faction, dirigeant ou établissement…',maxLength:160,onCommit:factionBrowserGuard(next,callbacks,(_fresh,value:string)=>{factionBrowser.search=value;refresh();})}},
  {id:'factions-sort',label:'Trier',region:'navigation',presentation:'plain',compact:true,controls:([['name','Nom'],['relation','Relations'],['settlements','Établissements']] as const).map(([sort,label])=>b('factions-sort-'+sort,label,factionBrowserGuard(next,callbacks,()=>{factionBrowser.sort=sort;refresh();}),{active:factionBrowser.sort===sort}))},
  {id:'factions-count',label:'Factions',value:visible.length+' / '+all.length,region:'navigation',presentation:'plain',compact:true},
  {id:'factions-heading',label:'Faction · type · dirigeant',columns:[{label:'Info',hint:'Dossier de la faction'},{label:''},{label:'Relations'},
   {label:'Cible',hint:'Bonne volonté naturelle'},{label:'Ennemis',hint:'Autres factions visibles actuellement hostiles'},{label:'Sites',hint:'Établissements enregistrés'},{label:'État'}],compact:true},
 ];
 for(const value of visible){
  const faction=value.faction,open=factionBrowserGuard(next,callbacks,fresh=>factionDossier(fresh,callbacks,faction.id));
  const naturalGoodwill=factionNaturalGoodwill(registry,faction),enemies=factions.filter(other=>other.id!==registry.playerFactionId&&hostilities.get(faction.id)?.has(other.id))
   .map(other=>({id:other.id,name:other.name,color:nativeFactionColor(other.def,other.colorFromSpectrum)}));
  const facts=[factionTypeLabel(faction.def),value.relation.label,value.leader?.name??'Non enregistré',String(value.settlements.length),faction.lifecycle259?.defeated?'Vaincue':faction.lifecycle259?.temporary?'Temporaire':faction.lifecycle259?'Persistante':'Non enregistré','Ouvrir',factionSigned(naturalGoodwill),enemies.map(other=>other.name).join(', ')||'Aucun'];
  const hints=[factionDescription(faction.def)??faction.def,value.relation.label,'Ouvrir le dossier de '+faction.name,'Établissements : '+facts[3],
   facts[4],'Ouvrir le dossier de '+faction.name,'Bonne volonté naturelle : '+facts[6],'Ennemis : '+facts[7]];
  rows.push({id:'faction-'+faction.id,label:faction.name,compact:true,
   factionEntry:{color:nativeFactionColor(faction.def,faction.colorFromSpectrum),leaderTitle:factionLeaderTitle(faction.def,'Dirigeant',(value.leader as {appearance?:{sex:'male'|'female'}}|undefined)?.appearance?.sex),
    relation:value.relation.kind,goodwill:value.relation.goodwill,permanentEnemy:WORLD_FACTION_DEFINITIONS_256[faction.def].permanentEnemy,naturalGoodwill,enemies},
   controls:facts.map((label,index)=>b('faction-'+faction.id+'-field-'+index,label,open,{hint:hints[index],...index===5?{icon:'information'}:{}}))});
 }
 if(!visible.length)rows.push({id:'factions-search-empty',label:'Aucune faction ne correspond à la recherche.',presentation:'plain',compact:true});
 return{id:'factions',title:'Factions',contentKey:JSON.stringify([identity,factionBrowser.search,factionBrowser.sort]),layout:'table',tableProfile:'factions',width:NATIVE_FACTIONS.width,height:NATIVE_FACTIONS.height,rows,actions:[b('factions-back','Retour',close)],onClose:close};
}
