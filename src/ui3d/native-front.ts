import type { FrontMenu, FrontMenuOptions, FrontMenuOrigin } from '../ui/front-menu';
import type {StartingNameBank} from '../sim/starting-name-bank.ts';
import {UI_THEME_PRESETS,uiThemeHex,readableUiInk,uiContrast,type UiTheme} from './ui-theme';
import type { NativeControl, NativePage, NativeRow } from './native-contract';
import {MAX_PREFERRED_STARTING_NAMES,PREFERRED_STARTING_INPUT_LENGTH} from '../lore/rimworld-texts.ts';
import { createWorldCreationFlow256 } from '../ui/world-creation-flow';
import {startingSocialRows,STARTING_RELATION_LABELS} from '../ui/starting-social-rows.ts';
import type { WorldCreationProgress256 } from '../ui/world-creation-contract';
import { planetGenerationStep } from '../ui/launch-progress';
import { loadingTips, nativeTipRow } from './native-tips';
import { worldCreationCalendarFacts262, CREATION_SEASON_LABELS_262 } from '../ui/world-creation-calendar-262';
import { randomSiteSeed } from '../ui/front-site';
import { defaultWorldGenerationSettings, validWorldGenerationSettings, isIntrinsicWorldFaction, CONFIGURABLE_WORLD_FACTIONS, type ConfigurableWorldFaction } from '../sim/world-generation-settings';
import { GEOGRAPHIC_CREATION_SIZES_262, GEOGRAPHIC_CREATION_SEASONS_262, type GeographicCreationOptions262 } from '../sim/geographic-creation-options-262';
import { canPlaceWorldSettlement } from '../sim/world-settlement-placement';
import { describeWorldSite } from '../sim/world-site-geography';
import {BIOME_LABELS,HILLINESS_LABELS} from '../sim/site';
import {STONE_LABELS} from '../sim/geology';
import { previewStartingCandidate, previewStartingParty, validStartingCandidateName, startingPartyMissingWork, type StartingCandidateDescriptor } from '../sim/starting-candidates';
import { startingOriginalRequestFromRoster256 } from '../sim/starting-original-request-256';
import {startingNameEdit515} from '../sim/starting-name-edit-515.ts';
import {classicStartCount436,type ClassicScenarioSelection436} from '../sim/classic-start-436';
import {startPlan655} from '../sim/scenario-start-655';
import {createScenarioPages655} from './native-scenario-editor-655';
import {SCENARIO_FILE_LIMIT_655} from '../ui/scenario-library-655';
import { BACKGROUND_SKILL_IDS, BACKGROUND_WORK_LABELS, backgroundSkillRefusal, backgroundWorkRefusal, violentWorkRefusal } from '../sim/colonist-backgrounds';
import { storyTitle, storyDescription, traitLabel, traitTooltip, itemTitle, biomeTitle, factionTypeLabel } from '../lore/lore-text';
import { startingPossessions370 } from '../sim/starting-possessions-370';
import { STARTING_POSSESSION_ITEMS_501 } from '../sim/starting-possession-defs-501';
import {startingBookItem513} from '../sim/starting-books-513.ts';
import {startingPackedPossessionLabel514} from '../sim/starting-packed-content-514.ts';
import {startingExtraPossessionLabel507} from '../sim/starting-loose-content-507.ts';
import {DIFFICULTY_DESCRIPTIONS_646,DIFFICULTY_IDS_646,DIFFICULTY_LABELS_646} from '../sim/difficulty-646.ts';
import {STORYTELLER_DESCRIPTIONS_646,STORYTELLER_LABELS_646,customValues646,difficultyRows646,type DifficultyChoice646} from './native-difficulty-646.ts';
import {startingLooseApparelLabel512} from '../sim/starting-loose-apparel-512.ts';
import { ITEM_DEFINITIONS,type ItemId } from '../sim/items';
import { biologicalYears, chronologicalYears } from '../sim/human-age';
import { captureRelationshipIndex, relationshipKinds } from '../sim/relationship-state';
import { SCHEMA_VERSION,type WorkType } from '../sim/types';
import { DEFAULT_LIGHTING_SETTINGS, LIGHTING_AMBIENT_TOGGLE, LIGHTING_CONTROLS, parseLightingSettings, type LightingSettings } from '../render/lighting-settings';
import { castsFamily, DEFAULT_SHADOW_SETTINGS, SHADOW_FAMILIES, SHADOW_FREQUENCY_OPTIONS, SHADOW_RESOLUTION_OPTIONS, parseShadowSettings } from '../render/shadow-settings';
import { DEFAULT_ANIMATION_SETTINGS, parseAnimationSettings, ANIMATION_SETTING_LIMITS } from '../render/animation-settings';
import { AUTOSAVE_MINUTES } from '../ui/autosave';
import { THREAT_PAUSE_CHOICES } from '../ui/threat-pause-settings';
import { SETTLEMENT_LIMIT_CHOICES } from '../ui/settlement-limit-settings';
import type { UiFontId } from '../ui/ui-fonts';
import { testColonyUrl, type TestColony } from '../ui/test-colonies';
import { XP_SCALE, xpRequired, learningFactor } from '../sim/skills';
import { BODY_PARTS } from '../sim/body-definition';
import { HP_UNIT, INJURY_RULES } from '../sim/injury-rules';
import { APPAREL } from '../sim/apparel-rules';
import { appearanceOf } from '../sim/pawn-appearance';
import { apparelAppearance } from '../render/character-apparel';
import { humanLimbVisualMask } from '../render/human-anatomy-presentation';
import { portraitDataUrl, portraitExpressionOf } from '../ui/pawn-portrait';
import { nativeClinicalConditionRows } from './native-special-inspection';
import { NATIVE_UI_SCALE_LIMITS,normalizeGraphicsStylePreferences,ORIGAMI_STYLE_CONTROLS,PASTEL_STYLE_CONTROL_KEYS,DEFAULT_PASTEL_STYLE_CONTROLS,activeStyleControls,origamiStyleDisplayScale,formatOrigamiStyleValue,type GraphicsStylePreferences,type OrigamiControlKey } from './native-preferences';
import {presentNativeFront} from './native-front-presentation';
import {NATIVE_MESSAGE,NATIVE_OPTIONS} from './native-dialog-metrics';
import {createKeyBindingPages} from './native-key-bindings';
import {keyPreferences} from '../ui/key-bindings';
import {NATIVE_CREATION,NATIVE_FILE_LIST} from './native-front-metrics';
import {tutorialBiomeTag349} from '../ui/tutorial-actions-349';
import {rimWorldReportFileName,type RimWorldImportJob} from '../ui/rimworld-import';
import {developerPageUrl} from '../ui/developer-pages';
import type {RwsImportProgress,RwsImportOutcome,RwsFamilyCount,RwsFamilyDetail,RwsImportFacts,RwsPlanetMode} from '../import/rimworld/import-job';
import {GAP_ORIGIN_LABEL} from '../import/rimworld/gap-origin';

type Page = 'home' | 'scenario' | 'scenario-editor' | 'story' | 'world' | 'site' | 'pawns' | 'load' | 'tests' | 'options' | 'rimworld';
const names: Record<string, string> = {
  OutlanderCivil: 'Union civile', OutlanderRough: 'Union hostile', TribeCivil: 'Tribu paisible', TribeRough: 'Tribu hostile', TribeSavage: 'Tribu farouche', Pirate: 'Pirates', Mechanoid: 'Mécanoïdes', Insect: 'Insectes',
  shooting: 'Tir', melee: 'Mêlée', construction: 'Construction', mining: 'Minage', cooking: 'Cuisine', plants: 'Plantes', animals: 'Animaux', crafting: 'Artisanat', artistic: 'Artistique', medicine: 'Médecine', social: 'Social', intellectual: 'Intellectuel',
};
const fonts: readonly { id: UiFontId; label: string }[] = [
  { id: 'comfortaa', label: 'Comfortaa' }, { id: 'baloo-2', label: 'Baloo 2' }, { id: 'bree-serif', label: 'Bree Serif' },
  { id: 'grandstander', label: 'Grandstander' }, { id: 'patrick-hand', label: 'Patrick Hand' }, { id: 'quicksand', label: 'Quicksand' },
];
const storageFailure = 'Le choix s’applique maintenant, mais ce navigateur ne peut pas le conserver pour la prochaine visite.';
const errorMessage = (cause: unknown) => cause instanceof Error ? cause.message : String(cause);

/** Data-only front screens. The renderer owns every visible control, input,
 * layout and hit test. Only the explicit import gesture creates a file picker. */
export function createNativeFrontMenu(options: FrontMenuOptions, show: (page: NativePage | null, origin: FrontMenuOrigin) => void): FrontMenu {
  const backend = options.worldCreation;
  const flow = backend && typeof backend.generate === 'function' && typeof backend.confirmSite === 'function' && typeof backend.start === 'function' ? createWorldCreationFlow256(backend) : undefined;
  let page: Page = 'home', open = false, hasGame = false, busy = false, pending = false;
  let origin:FrontMenuOrigin='home';
  let externalPage=false;
  let error = '', status = '', generation = 0, difficultyChosen = false, reloadChosen = false;
  /** Schema 629: Cassandra by default, Randy Random on request (never for the tutorial).
   * Schema 646: Phoebe too, every Core difficulty or Custom, and Commitment mode. */
  let narratorChoice:'cassandra'|'phoebe'|'randy'='cassandra';
  let difficultyChoice:DifficultyChoice646={difficulty:'adventure-story'},commitmentChoice=false,customOpen=false;
  /** Core "Learn to play" (MainMenuDrawer.InitLearnToPlay): scenario Tutorial,
   * storyteller Tutor at Easy; the scenario and storyteller pages are skipped. */
  let tutorial = false;
  let classicScenario:ClassicScenarioSelection436='crashlanded';
  /** Planet generation progress, 0..1, shown with the status. */
  let statusMeter:number|undefined;
  let parameters = { seed: '', settings: defaultWorldGenerationSettings(), size: 250 as GeographicCreationOptions262['size'], season: 'auto' as GeographicCreationOptions262['season'] };
  let teamSeed = 0, roster: StartingCandidateDescriptor[] = [], inspected = 1;
  let startingNames:StartingNameBank|undefined,preferredNames:readonly string[]|undefined;
  let showCandidateClothes = true;
  let selectedTile: number | null = null, eligible: number[] = [], siteOffset = 0;
  let tests: TestColony[] | undefined;
  const testCatalogue={search:'',selected:undefined as string|undefined};
  const optionSections=[{id:'game',label:'Jeu',icon:'people'},{id:'interface',label:'Interface',icon:'information'},{id:'controls',label:'Commandes',icon:'settings'},{id:'graphics',label:'Graphismes',icon:'paint'},{id:'lighting',label:'Éclairage',icon:'lamp'},{id:'shadows',label:'Ombres',icon:'lamp'},{id:'audio',label:'Audio',icon:'speaker'},{id:'rimworld-texts',label:'Textes de RimWorld',icon:'history'},{id:'developer',label:'Développeur',icon:'settings'}] as const;
  let optionSection:typeof optionSections[number]['id']='game';
  let graphicsPreferenceGeneration=0;
  let loadSearch='',selectedLoadKey:string|undefined;
  let confirmation: { message: string; accept: () => unknown; title?: string; acceptLabel?: string; other?: { label: string; run: () => unknown } } | undefined;
  let notice: { title: string; text: string } | undefined;
  let tipTicker: ReturnType<typeof setInterval> | undefined, shownTip: string | undefined;
  /** RimWorld save import (page 'rimworld'). The converted save is kept here
   * only until « Jouer cette colonie », « Annuler » or leaving the page. */
  let rimworld: { key: number; fileName: string; fileSize: number; developerTest?:true; job?: RimWorldImportJob; progress?: RwsImportProgress; result?: RwsImportOutcome; view: string } | undefined;
  let rimworldKey = 0;
  // A change of the RimWorld texts (read, language, folder) repaints the open
  // page: Options and the candidates' stories and traits.
  options.rimWorldTexts?.subscribe(() => { if (open && !externalPage) paint(); });

  /** Gameplay tips during world creation's long steps only (planet, site,
   * colony map), as on the reference loading screens; the tip moves on with
   * real time while the step lasts. */
  function loadingTip(): string | undefined {
    const active = open && !externalPage && busy && !!status && (page === 'world' || page === 'site' || page === 'pawns');
    if (!active) {
      if (tipTicker !== undefined) { clearInterval(tipTicker); tipTicker = undefined; }
      if (shownTip !== undefined) { shownTip = undefined; loadingTips.reset(); }
      return undefined;
    }
    shownTip = loadingTips.current(performance.now());
    tipTicker ??= setInterval(() => {
      if (!(open && !externalPage && busy && status)) { loadingTip(); return; }
      if (loadingTips.current(performance.now()) !== shownTip) paint();
    }, 1000);
    return shownTip;
  }

  function paint(): void {
    if (!open||externalPage) return;
    if (confirmation) {
      const accept=control('confirm-accept', confirmation.acceptLabel ?? 'Confirmer', () => { const accept = confirmation!.accept; confirmation = undefined; return accept(); });
      show({ id: 'front-confirm', title: confirmation.title ?? 'Confirmer le départ', modal: true, forcePause:true,onAccept:()=>accept.onActivate(),closeOwnsNavigation:true, layout:'message',width:NATIVE_MESSAGE.width,height:NATIVE_MESSAGE.height,rows: [{ id: 'confirmation',label: confirmation.message }], actions: [
        control('confirm-cancel', 'Annuler', () => { confirmation = undefined; }),
        ...confirmation.other ? [control('confirm-other', confirmation.other.label, () => { const other = confirmation!.other!; confirmation = undefined; return other.run(); })] : [],
        accept,
      ], onClose: () => { confirmation = undefined; paint(); } },origin);
      return;
    }
    if (notice) {
      const accept=control('learning-notice-accept', 'Compris', () => { notice = undefined; });
      show({ id: 'front-learning-notice', title: notice.title, modal: true, forcePause:true,onAccept:()=>accept.onActivate(),closeOwnsNavigation:true, layout:'message',width:NATIVE_MESSAGE.width,height:NATIVE_MESSAGE.height,rows: [{ id: 'learning-notice',label: notice.text }], actions: [
        accept,
      ], onClose: () => { notice = undefined; paint(); } },origin);
      return;
    }
    if(page==='options'&&keyPages.isOpen()){show(keyPages.render(),origin);return;}
    const result = renderPage();
    if (error) result.rows.unshift({ id: 'front-error', label: error });
    if (status) result.rows.unshift({ id: 'front-status', label: status, ...statusMeter!==undefined?{meter:{value:statusMeter,max:1,label:`${Math.floor(statusMeter*100)} %`,color:'#63885d'}}:{} });
    const tip = loadingTip();
    if (tip) result.rows.splice(1, 0, nativeTipRow(tip, 'navigation'));
    result.id = `front-${page}`; result.modal = true;result.closeOwnsNavigation=true;
    const primary:Partial<Record<Page,string>>={scenario:'scenario-next',story:'story-next',world:'generate-world',pawns:'start-colony',options:'front-back'};
    const accept=result.actions?.find(control=>control.id===primary[page]);
    if(accept&&!accept.disabled)result.onAccept=()=>accept.onActivate();
    result.onClose = () => { if (!busy && !pending) back(); };
    show(presentNativeFront(result,page,{button:control,field:input,tests:testCatalogue}),origin);
  }
  function navigate(next: Page): void { if (next !== 'rimworld') discardRimWorld(); const previous=open?page:undefined;externalPage=false;page = next; open = true; error = ''; status = '';statusMeter=undefined; confirmation = undefined; notice = undefined; tutorialPages(previous,next); paint(); }
  /** Core Page.DoNext/DoBack (PageClosed) and Page.PostOpen (PageStart-<page>)
   * of the three creation pages, while the tutorial is being prepared. */
  const CORE_PAGES:Partial<Record<Page,string>>={world:'CreateWorldParams',site:'SelectStartingSite',pawns:'ConfigureStartingPawns'};
  function tutorialPages(previous:Page|undefined,next:Page|undefined):void {
    const lessons=options.tutorialLessons;if(!lessons||!tutorial||previous===next)return;
    if(previous&&CORE_PAGES[previous])lessons.notify('PageClosed');
    if(next&&CORE_PAGES[next])lessons.notify(`PageStart-${CORE_PAGES[next]}`);
    else lessons.end();
  }
  /** Core AllowAction tags of the creation pages' controls. */
  function tutorialTag(id:string):string|undefined {
    if(!tutorial||!CORE_PAGES[page])return undefined;
    if(id==='front-back')return 'GotoPrevPage';
    if(id==='generate-world'||id==='start-colony'||id==='confirm-site')return 'GotoNextPage';
    if(/^(?:promote|up|down)-\d+$/.test(id))return 'ReorderPawn';
    if(/^reroll-\d+$/.test(id))return 'RandomizePawn';
    if(id==='site-view-facts')return 'ITab-Terrain-Open';
    if(id==='site-view-places'||id==='site-view-factions')return 'ITab-Planet-Open';
    return undefined;
  }
  function fail(cause: unknown): void { error = errorMessage(cause); paint(); }
  function control(id: string, label: string, action: () => unknown, disabled = false, active = false, allowBusy = false): NativeControl {
    return { id, label, disabled: disabled || (!allowBusy && (busy || pending)), active, onActivate: async () => {
      if (disabled || (!allowBusy && (busy || pending))) return;
      error = '';
      const tag=tutorialTag(id),refusal=tag?options.tutorialLessons?.allow(tag):undefined;
      if(refusal!==undefined){error=refusal;paint();return;}
      try { await action(); } catch (cause) { error = errorMessage(cause); }
      paint();
    } };
  }
  function input(id: string, label: string, value: string, commit: (value: string) => unknown, kind: 'text' | 'number' = 'text', maxLength?: number): NativeRow {
    return { id, label, input: { value, kind, maxLength, onCommit: async next => {
      if (busy || pending) return false;
      error = ''; try { const accepted=await commit(next);paint();return accepted!==false; } catch (cause) { error = errorMessage(cause);paint();return false; }
    } } };
  }
  function choice<T extends string | number>(id: string, label: string, value: T, values: readonly T[], change: (value: T) => unknown, labelOf: (value: T) => string = String, disabled = false): NativeRow {
    const entries=values.map((candidate,index)=>control(`${id}-${index}`,labelOf(candidate),()=>change(candidate),disabled,candidate===value));
    const select=control(id,labelOf(value),()=>undefined,disabled);
    select.select={value:String(value),options:values.map(candidate=>({value:String(candidate),label:labelOf(candidate)})),onChange:async text=>{const index=values.findIndex(candidate=>String(candidate)===text);if(index>=0)await entries[index]!.onActivate();}};
    return {id,label,compact:true,controls:[select]};
  }
  function range(id: string, label: string, value: number, min: number, max: number, step: number, change: (value: number) => unknown, disabled = false, unit = ''): NativeRow {
    const format = (next:number) => `${Math.round(next * 1000) / 1000}${unit}`;
    const action = control(id, label, () => undefined, disabled);
    return { id, label, compact:true, controls: [{...action,kind:'slider',slider:{min,max,step,value,format,update:async next=>{
      if(disabled||busy||pending)return;
      if(!Number.isFinite(next))throw Error('Saisissez un nombre valide.');
      const rounded=Math.round((next-min)/step)*step+min;
      await control(`${id}-change`,label,()=>change(Math.max(min,Math.min(max,Number(rounded.toFixed(8))))),disabled).onActivate();
    }}}] };
  }
  function toggle(id: string, label: string, value: boolean, change: (value: boolean) => unknown): NativeRow {
    return { id, label, value: value ? 'Activé' : 'Désactivé', controls: [control(id, value ? 'Désactiver' : 'Activer', () => change(!value), false, value)] };
  }
  async function preference(result: boolean | void | Promise<boolean | void>): Promise<void> { if (await result === false) error = storageFailure; }
  async function run(action: () => Promise<unknown>, message: string): Promise<boolean> {
    if (busy || pending) return false;
    busy = pending = true; status = message;statusMeter=undefined; error = ''; paint();
    try { await action(); return true; } catch (cause) { error = errorMessage(cause); return false; }
    finally { busy = pending = false; status = ''; paint(); }
  }
  function back(): void {
    if(origin==='game'&&(page==='options'||page==='load')){hide();options.onReturnToGameMenu?.();return;}
    if (page === 'home') { if (hasGame) void run(options.onResume, 'Reprise de la colonie…'); return; }
    if (page === 'scenario-editor') { scenarioPages.close(); paint(); return; }
    if (page === 'site') { flow?.cancel(); selectedTile = null; navigate('world'); }
    else navigate(({ pawns: 'site', world: tutorial ? 'home' : 'story', story: 'scenario', 'scenario-editor': 'scenario', tests: 'load', rimworld: 'load' } as Partial<Record<Page, Page>>)[page] ?? 'home');
  }
  /** Schema 655: Page_SelectScenario and Page_ScenarioEditor. */
  const scenarioPages=createScenarioPages655({control,input,
    storage:()=>{try{return globalThis.localStorage;}catch{return undefined;}},seed:randomSiteSeed,
    selected:()=>classicScenario,choose:next=>{classicScenario=next;roster=[];inspected=1;invalidateDraft();},open:next=>navigate(next),back:()=>control('front-back','Retour',back),
    ask:question=>{confirmation=question;},
    download:(name,text)=>{const url=URL.createObjectURL(new Blob([text],{type:'application/json'})),link=document.createElement('a');link.href=url;link.download=name;document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);},
    pickFile:use=>{
      const picker=document.createElement('input');picker.type='file';picker.accept='.json,application/json';picker.hidden=true;
      const cleanup=()=>{picker.removeEventListener('change',selected);picker.removeEventListener('cancel',cleanup);picker.remove();};
      const selected=()=>{const file=picker.files?.[0],from=page;cleanup();if(!file)return;
        void (async()=>{error='';try{if(file.size>SCENARIO_FILE_LIMIT_655)throw Error('Ce fichier est trop gros pour un scénario.');const text=await file.text();if(!open||page!==from)return;use(text);}catch(cause){error=errorMessage(cause);}paint();})();};
      picker.addEventListener('change',selected,{once:true});picker.addEventListener('cancel',cleanup,{once:true});document.body.append(picker);picker.click();
    }});
  const navigation = (next?: NativeControl): NativeControl[] => [control('front-back', 'Retour', back), ...(next ? [next] : [])];
  /** Core Dialog_KeyBindings, opened from Options. */
  const keyPages=createKeyBindingPages({control,paint,current:keyPreferences,save:value=>preference(options.onKeyPreferencesChange!(value))});
  function invalidateDraft(): void { generation++; flow?.cancel(); selectedTile = null; eligible = []; }
  function progress(p: WorldCreationProgress256): void {
    const planet=planetGenerationStep(p.phase,p.completed,p.total);
    if(planet){status=`Génération du monde · ${planet.label}…`;statusMeter=Math.max(statusMeter??0,planet.fraction);}
    else status = `${p.phase}${p.total ? ` · ${p.completed} / ${p.total}` : ''}…`;
    paint();
  }

  async function generateWorld(): Promise<void> {
    if (!flow || !options.getWorldCreationPlayer) throw Error('La préparation du monde n’est pas disponible.');
    if (!validWorldGenerationSettings(parameters.settings)) throw Error('Les paramètres du monde sont invalides. Vérifiez les factions.');
    const player = {...options.getWorldCreationPlayer(),scenario:tutorial?'tutorial':classicScenario,
      playerDef:startPlan655(classicScenario).faction};
    invalidateDraft(); const mine = generation;
    busy = true; status = 'Préparation de la planète…';statusMeter=0; paint();
    try {
      const preview = await flow.generate({ seed: parameters.seed, settings: parameters.settings, player }, p => { if (mine === generation) progress(p); });
      if (mine !== generation || !open) return;
      teamSeed=preview.geography.surface.generationSeed;
      roster=await flow.preparePawns({seed:teamSeed,...tutorial?{capableOfViolence:true}:{},...startingNames?{startingNames}:{},...preferredNames?{preferredNames}:{}});
      if(mine!==generation||!open)return;inspected=roster[0]!.serial;
      const occupied = new Set(preview.settlements.map(settlement => settlement.tile));
      eligible = preview.geography.surface.tiles.filter(tile => canPlaceWorldSettlement(preview.geography.surface.tiles, tile.id, { settlementTiles: occupied })).map(tile => tile.id);
      siteOffset = 0; busy = false; navigate('site');
    } catch (cause) { if (mine === generation && open) { busy = false; status = '';statusMeter=undefined; fail(cause); } }
  }
  async function confirmSite(): Promise<void> {
    if (!flow?.preview || selectedTile === null || !eligible.includes(selectedTile)) throw Error('Sélectionnez un lieu de départ disponible.');
    const tile = selectedTile, mine = generation;
    const accepted = await run(() => flow.confirmSite(tile, { size: parameters.size, season: parameters.season }), 'Confirmation du lieu de départ…');
    if (mine !== generation || !open) return;
    if (accepted) navigate('pawns');
    else { const reason = error; invalidateDraft(); navigate('world'); error = reason; paint(); }
  }
  async function start(): Promise<void> {
    if (!flow?.preview || !flow.ticket) throw Error('Confirmez le lieu de départ avant de démarrer.');
    const request = startingOriginalRequestFromRoster256(teamSeed, roster, classicScenario);
    const story=tutorial?{}:{...narratorChoice==='cassandra'?{}:{storyteller:narratorChoice},
      ...difficultyChoice.difficulty!=='adventure-story'||commitmentChoice?{choices646:{difficulty:difficultyChoice.difficulty,...difficultyChoice.difficulty==='custom'?{custom:customValues646(difficultyChoice)}:{},...commitmentChoice?{commitment:true as const}:{}}}:{}};
    const accepted = await run(() => flow.start(request, progress, story), 'Génération de la carte et préparation de la colonie…');
    if (accepted) hide();
    else if (open) { const reason = error; invalidateDraft(); navigate('world'); error = reason; paint(); }
  }
  function askStart(): void {
    const request = startingOriginalRequestFromRoster256(teamSeed, roster, classicScenario), missing = startingPartyMissingWork(teamSeed, request.selected,classicScenario);
    // Core Page_ConfigureStartingPawns: in the tutorial every starting colonist can fight.
    if (tutorial) {
      const unable = request.selected.map(d => previewStartingCandidate(teamSeed, d)).filter(p => violentWorkRefusal(p) !== undefined);
      if (unable.length) throw Error(`Le tutoriel demande trois colons capables de se battre : ${unable.map(p => p.name).join(', ')} ne peu${unable.length > 1 ? 'vent' : 't'} pas. Remplacez-le${unable.length > 1 ? 's' : ''} par un autre candidat.`);
    }
    if (missing.length) confirmation = { message: `Personne dans cette équipe ne peut assurer : ${missing.map(work => BACKGROUND_WORK_LABELS[work]).join(', ')}. Commencer malgré ces incapacités ?`, accept: start };
    else void start();
  }

  function renderOptions(): NativePage {
    const rows: NativeRow[] = [];
    let texturesShown=false;
    const texturesRow=():NativeRow=>({...toggle('textures', 'Peinture de base des modèles', options.getTexturesEnabled(), value => run(()=>preference(options.onTexturesEnabledChange(value)),'Application de la peinture de base…')),
      hint:'Grain et matière du style choisi (Pastel ou Gouache), ainsi que le sol, les murs et l’eau. Désactivée : couleurs unies, les dessins personnalisés restent réglables à part.'});
    const renderGeneration=++graphicsPreferenceGeneration;
    if(options.getGraphicsStylePreferences&&options.onGraphicsStylePreferencesChange){
      const settings=normalizeGraphicsStylePreferences(options.getGraphicsStylePreferences()),mine=renderGeneration;
      const apply=(patch:Partial<GraphicsStylePreferences>,origamiOnly=false)=>{
        if(!open||externalPage||page!=='options'||optionSection!=='graphics'||mine!==graphicsPreferenceGeneration||busy||pending)return false;
        const current=normalizeGraphicsStylePreferences(options.getGraphicsStylePreferences!());
        if(origamiOnly&&current.style!=='origami')return false;
        graphicsPreferenceGeneration++;
        return run(()=>preference(options.onGraphicsStylePreferencesChange!(normalizeGraphicsStylePreferences({...current,...patch}))),'Application du style graphique…');
      };
      rows.push(choice('graphics-style','Texture des modèles',settings.style,['default','origami'] as const,style=>apply({style}),style=>style==='origami'?'Gouache':'Pastel'));
      if(options.getAssetSet&&options.onAssetSetChange)rows.push({...choice('asset-set','Modèles',options.getAssetSet(),['classic','new'] as const,set=>{
        if(!open||externalPage||page!=='options'||optionSection!=='graphics'||mine!==graphicsPreferenceGeneration||busy||pending)return false;
        graphicsPreferenceGeneration++;
        return run(()=>preference(options.onAssetSetChange!(set)),'Application des modèles…');
      },set=>set==='new'?'Nouveaux':'Anciens'),
        hint:'Nouveaux : les modèles refaits remplacent les anciens là où ils existent déjà ; les autres gardent leur ancien modèle. Même peinture et mêmes contours dans les deux cas. Bâtiments, objets au sol et plantes sauvages changent aussitôt ; le reste (cultures, arbres, herbe, animaux, mécanoïdes, objets et armes portés) au prochain démarrage du jeu.'});
      // Two independent paint layers: the base paint of the chosen style and
      // the custom drawings above it. All four combinations are valid.
      rows.push(texturesRow());texturesShown=true;
      rows.push({...toggle('graphics-personalized-textures','Dessins personnalisés',settings.personalizedTextures,personalizedTextures=>apply({personalizedTextures})),
        hint:'Pelages, coutures et illustrations propres aux modèles, par-dessus la peinture de base ou, si elle est désactivée, sur des couleurs unies.'});
      // Pastel keeps its own values of the same controls; Gouache's flat
      // fields stay untouched while the player adjusts Pastel.
      const applyPastel=(key:OrigamiControlKey,value:number)=>{
        const current=normalizeGraphicsStylePreferences(options.getGraphicsStylePreferences!());
        if(current.style!=='default')return false;
        return apply({pastel:{...(current.pastel??DEFAULT_PASTEL_STYLE_CONTROLS),[key]:value}});
      };
      const origami=settings.style==='origami',values=activeStyleControls(settings);
      for(const control of ORIGAMI_STYLE_CONTROLS){
        if(!origami&&!PASTEL_STYLE_CONTROL_KEYS.includes(control.key))continue;
        const {key,label,min,max,step,unit}=control,scale=origamiStyleDisplayScale(control),value=unit==='%'?Math.round(values[key]*scale):values[key];
        rows.push({...range(`${origami?'origami':'pastel'}-${key}`,label,value,min*scale,max*scale,step*scale,next=>origami?apply({[key]:next/scale},true):applyPastel(key,next/scale),false,` ${unit}`),value:formatOrigamiStyleValue(control,values[key]),compact:true,dense:true});
        if(origami&&key==='contourImperfection')rows.push({...toggle('origami-tree-fill','Imperfection du remplissage sur les arbres',settings.treeFillImperfection,treeFillImperfection=>apply({treeFillImperfection},true)),
          hint:'Désactivée : les arbres de toutes les essences restent entièrement peints, les autres modèles gardent l’imperfection réglée ci-dessus.',compact:true,dense:true});
      }
    }
    if(options.onMeasureGraphicsStyle)rows.push(
      {id:'graphics-measure-help',label:'Le changement de style prépare les ressources avant la mesure. La scène sera affichée pendant une seconde de préparation, puis cinq secondes de mesure.'},
      {id:'graphics-measurement',label:options.getGraphicsStyleMeasurement?.()||'Mettez la colonie en pause pour mesurer les intervalles, les soumissions CPU, les appels et les triangles. GPU non mesuré.'},
      {id:'graphics-measure',label:'Comparer les styles',controls:[control('graphics-measure','Mesurer ce style (5 s)',async()=>{
        if(!open||externalPage||page!=='options'||optionSection!=='graphics'||renderGeneration!==graphicsPreferenceGeneration||!options.canMeasureGraphicsStyle?.())return;
        await run(options.onMeasureGraphicsStyle!,'Mesure du style graphique…');
        // The callback hides Options to sample the real scene. Reopen only after
        // the shared pending guard has cleared, preserving its result/error.
        if(!open){externalPage=false;page='options';open=true;paint();}
      },!options.canMeasureGraphicsStyle?.())]});
    if(options.getUiScale&&options.onUiScaleChange)rows.push(range('ui-scale','Échelle de l’interface',Math.round(options.getUiScale()*100),NATIVE_UI_SCALE_LIMITS.min*100,NATIVE_UI_SCALE_LIMITS.max*100,NATIVE_UI_SCALE_LIMITS.step*100,value=>preference(options.onUiScaleChange!(value/100)),false,' %'));
    if(options.getUiTheme&&options.onUiThemeChange){
      const theme=options.getUiTheme(),apply=async(next:UiTheme)=>{if(!open||externalPage||page!=='options'||optionSection!=='interface'||renderGeneration!==graphicsPreferenceGeneration||busy||pending)return false;await preference(options.onUiThemeChange!(next));paint();return true;};
      rows.push({id:'ui-theme-heading',label:'Couleurs de l’interface',emphasis:'heading'},
        {id:'ui-theme-presets',label:'Palette',controls:UI_THEME_PRESETS.map(({theme:choice,label},index)=>({...control(`ui-theme-preset-${index}`,label,()=>apply(choice),false,choice.background===theme.background&&choice.text===theme.text),color:choice.background}))});
      for(const [key,label]of [['background','Fond des fenêtres'],['text','Couleur du texte']] as const){
        rows.push({id:`ui-theme-${key}`,label,value:theme[key],hint:'Choisissez une couleur RVB hexadécimale, par exemple #e8d7b9.',input:{value:theme[key],placeholder:'#RRGGBB',maxLength:7,onCommit:async text=>{const color=uiThemeHex(text);if(!color)return false;return apply({...options.getUiTheme!(),[key]:color});}}});
      }
      rows.push({id:'ui-theme-legend',label:'Légende des couleurs',detail:'Ocre : titres, noms et actions. Vert : objets et effets favorables. Bleu : repos et loisirs. Orange : besoin pressant ou mobilisation. Rouge : alertes et effets défavorables. Violet : valeurs. Encre atténuée : inactivité et informations secondaires.'});
      if(uiContrast(theme.text,theme.background)<4.5)rows.push({id:'ui-theme-contrast',label:`Contraste ajusté pour la lisibilité : ${readableUiInk(theme.text,theme.background)}`,emphasis:'muted'});
    }
    if(options.getJournalBubblesEnabled&&options.onJournalBubblesEnabledChange)rows.push({...toggle('journal-bubbles','Bulles du journal des colons',options.getJournalBubblesEnabled(),enabled=>preference(options.onJournalBubblesEnabledChange!(enabled))),hint:'Affiche quelques secondes les nouvelles entrées au-dessus de leur auteur.'});
    if(options.onKeyPreferencesChange)rows.push({id:'key-bindings',label:'Configuration du clavier',controls:[control('key-bindings','Modifier',()=>keyPages.open())]});
    if(options.getCameraControls&&options.onCameraControlsChange){
      const camera=options.getCameraControls();
      rows.push({...toggle('camera-edge-scroll','Défilement par les bords de l’écran',camera.edgeScroll,edgeScroll=>preference(options.onCameraControlsChange!({...options.getCameraControls!(),edgeScroll}))),
        hint:'En plein écran, la caméra se déplace quand la souris touche un bord (sauf dans les coins ; en bas, après un court instant). Maj gauche accélère la caméra.'},
        {...toggle('camera-zoom-to-mouse','Zoom vers la souris',camera.zoomToMouse,zoomToMouse=>preference(options.onCameraControlsChange!({...options.getCameraControls!(),zoomToMouse}))),
        hint:'La molette zoome vers le point visé plutôt que vers le centre de l’écran.'});
    }
    if(options.getUiAutoHide&&options.onUiAutoHideChange){
      const settings=options.getUiAutoHide();
      rows.push(toggle('auto-hide-bottom','Barre du bas escamotable',settings.bottom,bottom=>preference(options.onUiAutoHideChange!({...options.getUiAutoHide!(),bottom}))),
        toggle('auto-hide-notifications','Notifications escamotables',settings.notifications,notifications=>preference(options.onUiAutoHideChange!({...options.getUiAutoHide!(),notifications}))));
    }
    if (options.getAutosaveMinutes && options.onAutosaveMinutesChange) rows.push(choice('autosave', 'Sauvegarde automatique', options.getAutosaveMinutes(), AUTOSAVE_MINUTES, value => preference(options.onAutosaveMinutesChange!(value)), value => value ? `${value} min` : 'Désactivée'));
    if (options.getThreatPauseMode && options.onThreatPauseModeChange) rows.push(choice('threat', 'Pause automatique', options.getThreatPauseMode(), THREAT_PAUSE_CHOICES.map(c => c.value), async value => {
      await run(() => preference(options.onThreatPauseModeChange!(value)), 'Application du choix…');
    }, value => THREAT_PAUSE_CHOICES.find(c => c.value === value)!.label, options.getThreatPausePending?.()));
    if (options.getMaxSettlements && options.onMaxSettlementsChange) rows.push(choice('settlements', 'Nombre maximal de colonies', options.getMaxSettlements(), SETTLEMENT_LIMIT_CHOICES, async value => {
      const before = options.getMaxSettlements!();
      await run(() => preference(options.onMaxSettlementsChange!(value)), 'Application du choix…');
      // Core Dialog_Options: a raised limit above one shows its note once.
      if (value !== before && value > 1) notice = options.learningNotice?.('max-colonies') ?? notice;
    }, String, options.getMaxSettlementsPending?.()));
    if (options.getLearningHelperEnabled && options.onLearningHelperEnabledChange) rows.push(
      { ...toggle('learning-helper', 'Assistant d’apprentissage', options.getLearningHelperEnabled(), value => preference(options.onLearningHelperEnabledChange!(value))),
        hint: 'Propose, pendant la partie, des notions sur les commandes et les règles, au bon moment. Ce que vous avez appris est gardé par ce navigateur pour toutes vos colonies.' });
    if (options.onLearningHelperReset) rows.push({ id: 'learning-helper-reset', label: 'Notions apprises', hint: 'Oublier toutes les notions apprises : l’assistant les proposera de nouveau. Les premiers gestes du carnet ne changent pas.',
      controls: [control('learning-helper-reset', 'Réinitialiser l’assistant', () => { confirmation = { title: 'Réinitialiser l’assistant', acceptLabel: 'Réinitialiser',
        message: 'Toutes les notions de l’assistant d’apprentissage seront oubliées dans ce navigateur et pourront être proposées de nouveau. Cette action ne touche ni vos colonies ni le parcours des premiers gestes.',
        accept: () => preference(options.onLearningHelperReset!()) }; })] });
    if(!texturesShown)rows.push(texturesRow());
    rows.push(toggle('grass', 'Tapis d’herbe', options.getGroundGrassEnabled(), value => preference(options.onGroundGrassEnabledChange(value))),
      toggle('diorama', 'Diorama en carton', options.getDioramaEnabled(), value => preference(options.onDioramaEnabledChange(value))),
      toggle('room', 'Chambre autour de la carte', options.getRoomEnabled(), value => preference(options.onRoomEnabledChange(value))));
    if (options.getDecorOcclusion && options.onDecorOcclusionChange) rows.push(toggle('occlusion', 'Masquer le décor devant la carte', options.getDecorOcclusion(), value => preference(options.onDecorOcclusionChange!(value))));
    const lighting = parseLightingSettings(options.getLightingSettings());
    const setLighting = (patch: Partial<LightingSettings>) => preference(options.onLightingSettingsChange({ ...parseLightingSettings(options.getLightingSettings()), ...patch }));
    for (const light of LIGHTING_CONTROLS) {
      // The ambiance switch heads its own sliders, which stay greyed while it is off.
      if (light.key === 'ambient') rows.push({ ...toggle('light-ambient-enabled', LIGHTING_AMBIENT_TOGGLE.label, lighting.ambientEnabled, enabled => setLighting({ ambientEnabled: enabled })), hint: LIGHTING_AMBIENT_TOGGLE.description });
      rows.push({ ...range(`light-${light.key}`, light.label, Math.round(lighting[light.key] * 100), light.min, light.max, light.step, value => setLighting({ [light.key]: value / 100 }), light.ambient && !lighting.ambientEnabled, ' %'), hint: light.description });
    }
    rows.push({ id: 'light-reset', label: 'Éclairage', controls: [control('light-reset', 'Réinitialiser', () => preference(options.onLightingSettingsChange({ ...DEFAULT_LIGHTING_SETTINGS })))] });
    if (options.onDesignationMinCellPixelsChange) rows.push(range('designation', 'Icônes des ordres — seuil de zoom', options.getDesignationMinCellPixels?.() ?? 0, 0, 96, 1, value => preference(options.onDesignationMinCellPixelsChange!(value)), false, ' px'));
    if (options.onItemLabelMinCellPixelsChange) rows.push(range('item-label', 'Quantités et qualités — seuil de zoom', options.getItemLabelMinCellPixels?.() ?? 0, 0, 160, 1, value => preference(options.onItemLabelMinCellPixelsChange!(value)), false, ' px'));
    if (options.onUiFontChange) rows.push(choice('font', 'Typographie', options.getUiFont?.() ?? 'comfortaa', fonts.map(font => font.id), value => options.onUiFontChange!(value), value => fonts.find(font => font.id === value)!.label));
    const shadows = parseShadowSettings(options.getShadowSettings?.() ?? DEFAULT_SHADOW_SETTINGS);
    if (options.onShadowSettingsChange) rows.push(
      choice('shadow-frequency', 'Fréquence des ombres', shadows.frequency, SHADOW_FREQUENCY_OPTIONS.map(c => c.value), value => preference(options.onShadowSettingsChange!({ ...shadows, frequency: value })), value => SHADOW_FREQUENCY_OPTIONS.find(c => c.value === value)!.label),
      choice('shadow-resolution', 'Résolution des ombres', shadows.resolution, SHADOW_RESOLUTION_OPTIONS.map(c => c.value), value => preference(options.onShadowSettingsChange!({ ...shadows, resolution: value }))));
    if (options.onShadowSettingsChange) for (const { id, label } of SHADOW_FAMILIES) rows.push(
      toggle(`shadow-family-${id}`, label, castsFamily(shadows, id), enabled => {
        const current = parseShadowSettings(options.getShadowSettings?.());
        return preference(options.onShadowSettingsChange!({ ...current, casters: { ...current.casters, [id]: enabled } }));
      }));
    const animations = parseAnimationSettings(options.getAnimationSettings?.() ?? DEFAULT_ANIMATION_SETTINGS);
    if (options.onAnimationSettingsChange) {
      rows.push(toggle('animation', 'Adapter les animations à la distance', animations.enabled, enabled => preference(options.onAnimationSettingsChange!({ ...animations, enabled }))));
      for (const [key, label] of [['nearPixels', 'Animations complètes'], ['farPixels', 'Arrêt des animations éloignées'], ['middleHz', 'Fréquence à mi-distance']] as const) {
        const limits = ANIMATION_SETTING_LIMITS[key];
        rows.push(range(`animation-${key}`, label, animations[key], limits.min, key === 'farPixels' ? Math.min(limits.max, animations.nearPixels - 1) : limits.max, limits.step, value => preference(options.onAnimationSettingsChange!(parseAnimationSettings({ ...animations, [key]: value }))), !animations.enabled, key === 'middleHz' ? ' Hz' : ' px'));
      }
    }
    if (options.onShadowSettingsChange || options.onAnimationSettingsChange) rows.push({ id: 'performance-presets', label: 'Performances visuelles', controls: [
      control('balanced', 'Équilibré', async () => { await preference(options.onShadowSettingsChange?.({ ...DEFAULT_SHADOW_SETTINGS })); await preference(options.onAnimationSettingsChange?.({ ...DEFAULT_ANIMATION_SETTINGS })); }),
      control('continuous', 'Tout animer à chaque image', async () => { await preference(options.onShadowSettingsChange?.({ ...shadows, frequency: 0 })); await preference(options.onAnimationSettingsChange?.({ ...animations, enabled: false })); }),
    ] });
    rows.push(toggle('sound', 'Effets sonores', options.getSoundEnabled(), value => preference(options.onSoundEnabledChange(value))),
      range('sound-volume', 'Volume des effets', Math.round(options.getSoundVolume() * 100), 0, 100, 1, value => preference(options.onSoundVolumeChange(value / 100)), false, ' %'),
      { id: 'test-sound', label: 'Essayer le son', controls: [control('test-sound', 'Essayer', async () => { if (await run(options.onTestSound, 'Chargement du son d’essai…')) status = 'Son d’essai lancé.'; })] },
      toggle('music', 'Musique', options.getMusicEnabled(), value => preference(options.onMusicEnabledChange(value))),
      range('music-volume', 'Volume de la musique', Math.round(options.getMusicVolume() * 100), 0, 100, 1, value => preference(options.onMusicVolumeChange(value / 100)), false, ' %'));
    rows.push(...rimWorldTextRows(),...developerRows());
    const sectionOf=(id:string):typeof optionSections[number]['id']=>{
      if(id.startsWith('rimworld-texts'))return 'rimworld-texts';
      if(id.startsWith('developer-'))return 'developer';
      if(['autosave','threat','settlements','learning-helper','learning-helper-reset'].includes(id))return 'game';
      if(['key-bindings','camera-edge-scroll','camera-zoom-to-mouse'].includes(id))return 'controls';
      if(id.startsWith('ui-theme-')||['ui-scale','auto-hide-bottom','auto-hide-notifications','designation','item-label','font','journal-bubbles'].includes(id))return 'interface';
      if(id.startsWith('light-'))return 'lighting';
      if(id.startsWith('shadow-family-'))return 'shadows';
      if(['sound','sound-volume','test-sound','music','music-volume'].includes(id))return 'audio';
      return 'graphics';
    };
    const category=optionSections.find(section=>section.id===optionSection)!;
    // « Textes de RimWorld » only where the page has its controller, « Développeur » where pages are listed.
    const catalogue:NativeRow[]=optionSections.filter(section=>(section.id!=='shadows'||options.onShadowSettingsChange)&&(section.id!=='controls'||options.onKeyPreferencesChange||options.onCameraControlsChange)&&(section.id!=='rimworld-texts'||options.rimWorldTexts)&&(section.id!=='developer'||options.developerPages?.length||options.developerMode)).map(section=>({id:`option-section-${section.id}`,label:'',region:'catalogue',controls:[{...control(`option-section-${section.id}`,section.label,()=>{optionSection=section.id;},false,optionSection===section.id),icon:section.icon}]}));
    const details:NativeRow[]=[{id:'option-section-title',label:category.label,emphasis:'heading',region:'details'},
      ...rows.filter(row=>sectionOf(row.id)===optionSection).map(row=>({...row,region:'details' as const,column:undefined}))];
    return { id:'',title:'Options',rows:[...catalogue,...details],width:NATIVE_OPTIONS.width,height:NATIVE_OPTIONS.height,layout:'options',contentKey:`options-${optionSection}`,actions:[control('front-back','OK',back)] };
  }

  /** Options → « Développeur »: one row per developer page of this build
   * (src/ui/developer-pages.ts), each opened in a new tab. */
  function developerRows(): NativeRow[] {
    const pages = options.developerPages ?? [];
    const mode = options.developerMode;
    const modeRows: NativeRow[] = mode ? [
      { id: 'developer-mode-about', label: 'Mode développeur : une barre en haut de l’écran ouvre des actions magiques pour tester les mécaniques (régler un besoin ou l’humeur, soigner, poser un objet, lancer un incident, avancer le temps…) et un mode divin. Chaque action est un ordre ordinaire joué par la simulation. Ce choix reste dans ce navigateur, jamais dans une sauvegarde, et vaut « désactivé » par défaut.' },
      toggle('developer-mode', 'Mode développeur', mode.enabled(), value => preference(mode.set(value))),
    ] : [];
    if (!pages.length) return modeRows;
    return [
      ...modeRows,
      { id: 'developer-about', label: 'Pages de contrôle du projet. Chacune s’ouvre dans un nouvel onglet, sans quitter la partie.' },
      ...pages.map(page => ({ id: `developer-page-${page.id}`, label: page.title, detail: page.description,
        controls: [control(`developer-open-${page.id}`, 'Ouvrir', () => { window.open(developerPageUrl(page), '_blank', 'noopener'); }, false, false, true)] })),
    ];
  }

  /** Options → « Textes de RimWorld »: the folder of the player's RimWorld,
   * its language and what is shown. The picker and the permission request
   * open inside the click (the controller calls them before any wait). */
  function rimWorldTextRows(): NativeRow[] {
    const texts = options.rimWorldTexts;
    if (!texts) return [];
    const state = texts.state(), reading = state.status === 'reading', unsupported = state.status === 'unsupported';
    const status = { unsupported: 'Indisponible dans ce navigateur', none: 'Textes d’Elsewhere', permission: 'Autorisation à renouveler', denied: 'Lecture refusée', reading: 'Lecture…', loaded: 'Textes de RimWorld affichés', error: 'Textes d’Elsewhere' }[state.status];
    const rows: NativeRow[] = [
      { id: 'rimworld-texts-about', label: 'Si RimWorld est installé sur cet ordinateur, Elsewhere peut afficher ses textes (histoires, traits, factions, noms et descriptions des choses). Rien n’est copié ni envoyé. Les fichiers sont lus dans votre dossier et gardés en mémoire. Le navigateur retient le dossier choisi et vos réglages.' },
      { id: 'rimworld-texts-status', label: 'État', value: status, hint: state.message },
      { id: 'rimworld-texts-message', label: state.message },
      { id: 'rimworld-texts-folder', label: 'Dossier de RimWorld', value: state.folder ?? 'Aucun', hint: 'Choisissez le dossier d’installation de RimWorld, celui qui contient « Data » (par exemple steamapps/common/RimWorld).', controls: [
        control('rimworld-texts-choose', state.folder ? 'Changer de dossier…' : 'Choisir le dossier…', () => texts.choose(), unsupported || reading, false, true),
        ...(state.folder ? [control('rimworld-texts-forget', 'Oublier ce dossier', () => texts.forget(), reading, false, true)] : []),
      ] },
    ];
    if (state.status === 'permission') rows.push({ id: 'rimworld-texts-allow', label: 'Le navigateur demande de nouveau l’autorisation de lire ce dossier.', controls: [control('rimworld-texts-allow', 'Autoriser la lecture', () => texts.allow(), false, false, true)] });
    if (state.languages.length && state.language) rows.push(choice('rimworld-texts-language', 'Langue des textes', state.language, state.languages, value => texts.setLanguage(value), String, reading));
    if (state.status === 'loaded') rows.push({ id: 'rimworld-texts-count', label: 'Textes du jeu', value: String(state.loaded), hint: `${state.loaded} textes du jeu remplacent ceux d’Elsewhere ; ${state.missing} entrées sans définition dans le jeu gardent le texte d’Elsewhere${state.durationMs !== undefined ? ` · lecture en ${state.durationMs} ms` : ''}. La comparaison entrée par entrée est sur la page /lore.html, « Jeu installé ».` });
    const bank=texts.startingNames?.(),setPreferred=texts.editPreferredStartingName;
    if((bank?.solidBios487||bank?.solidNames490)&&setPreferred){
      const preferred=texts.preferredStartingNames?.()??[];
      for(let index=0;index<Math.min(preferred.length+1,MAX_PREFERRED_STARTING_NAMES);index++){
        rows.push({...input(`rimworld-texts-preferred-${index}`,index<preferred.length?'Nom préféré':'Ajouter un nom préféré',preferred[index]??'',value=>setPreferred(index,value),'text',PREFERRED_STARTING_INPUT_LENGTH),
          hint:index<preferred.length?'Effacez le champ pour retirer ce nom.':"Saisissez un nom du catalogue chargé au format Prénom 'Surnom' Nom."});
      }
    }
    return rows;
  }

  const nativeSiteView={scope:'',tab:'facts' as 'facts'|'places'|'factions'};
  const nativeSiteRiverNames={'huge-river':'Fleuve','large-river':'Grande rivière',river:'Rivière',creek:'Ruisseau'} as const;
  const nativeSiteRoadNames={'dirt-path':'Sentier','dirt-road':'Route en terre','stone-road':'Route pavée','ancient-asphalt-road':'Ancienne route asphaltée','ancient-asphalt-highway':'Ancienne autoroute'} as const;
  const nativeSiteBiome=(biome:ReturnType<typeof describeWorldSite>['biome'])=>biome==='ocean'?'Océan':biome==='lake'?'Lac':biomeTitle(biome,BIOME_LABELS[biome]);

  function renderWorld(): NativePage {
    const update=(action:()=>void)=>{invalidateDraft();action();};
    const catalogue=(row:NativeRow):NativeRow=>({...row,region:'catalogue',presentation:'plain',dense:true,compact:true});
    const details=(row:NativeRow):NativeRow=>({...row,region:'details',presentation:'plain',dense:true,compact:true});
    const rows:NativeRow[]=[{id:'world-help',region:'navigation',presentation:'plain',compact:true,label:'Préparer la planète',value:'Paramètres à gauche · factions à droite',hint:'Les choix sont appliqués au prochain monde généré. Changer un paramètre invalide le brouillon actuel, comme auparavant.'},
      catalogue(input('world-seed','Graine',parameters.seed,value=>update(()=>{parameters.seed=value;}))),
      catalogue({id:'random-seed',label:'Graine aléatoire',controls:[control('random-seed','Aléatoire',()=>update(()=>{parameters.seed=randomSiteSeed();}))]}),
      catalogue(choice('coverage','Couverture de la planète',parameters.settings.coverage,[.3,.5,1] as const,value=>update(()=>{parameters.settings.coverage=value;}),value=>`${value*100} %`))];
    if(parameters.settings.coverage===1)rows.push(catalogue({id:'coverage-warning',label:'Une planète complète demande davantage de temps de préparation et de mémoire.'}));
    for(const[key,label]of[['rainfall','Précipitations'],['temperature','Température'],['population','Population']]as const)rows.push(catalogue(range(`world-${key}`,label,parameters.settings[key],0,6,1,value=>update(()=>{parameters.settings[key]=value as typeof parameters.settings[typeof key];}))));
    rows.push(catalogue(choice('map-size','Taille de la carte',parameters.size,GEOGRAPHIC_CREATION_SIZES_262,value=>update(()=>{parameters.size=value;}),value=>`${value} × ${value}`)),
      catalogue(choice('season','Saison de départ',parameters.season,GEOGRAPHIC_CREATION_SEASONS_262,value=>update(()=>{parameters.season=value;}),value=>CREATION_SEASON_LABELS_262[value])));
    if(parameters.size>280)rows.push(catalogue({id:'size-warning',label:'Les grandes cartes augmentent le coût de simulation et peuvent modifier les déplacements.'}));
    if(parameters.season==='winter')rows.push(catalogue({id:'winter-warning',label:'Commencer en hiver peut rendre la survie plus difficile.'}));
    rows.push(catalogue({id:'world-explanation',emphasis:'muted',label:'La population règle les implantations du monde ; elle ne change pas votre équipe. Auto choisit la première période chaude du lieu ou son été.'}));
    rows.push(details({id:'world-factions-heading',label:'Factions installées',emphasis:'heading'}));
    parameters.settings.factions.forEach((def,index)=>{
      if(isIntrinsicWorldFaction(def))return;
      rows.push({...details({id:`faction-${index}`,label:factionTypeLabel(def,names[def]??def),controls:[control(`remove-faction-${index}`,'Retirer',()=>update(()=>{parameters.settings.factions.splice(index,1);}))]}),presentation:'record'});
    });
    const humans=parameters.settings.factions.filter(def=>!isIntrinsicWorldFaction(def)&&def!=='Mechanoid'&&def!=='Insect').length;
    rows.push(details({id:'human-faction-count',label:`${humans} / 12 factions humaines`,emphasis:'muted',detail:humans?undefined:'Vous avez retiré toutes les factions humaines.'}));
    const addControls=CONFIGURABLE_WORLD_FACTIONS.filter(def=>!isIntrinsicWorldFaction(def)).map(def=>{
      const hidden=def==='Mechanoid'||def==='Insect';
      return control(`add-faction-${def}`,factionTypeLabel(def,names[def]??def),()=>{
        // Keep the same live maximum/uniqueness constraints as the displayed
        // availability, even if a control was retained across a repaint.
        const currentHumans=parameters.settings.factions.filter(value=>!isIntrinsicWorldFaction(value)&&value!=='Mechanoid'&&value!=='Insect').length;
        if(hidden?parameters.settings.factions.includes(def):currentHumans>=12)return;
        update(()=>{parameters.settings.factions.push(def as ConfigurableWorldFaction);});
      },hidden?parameters.settings.factions.includes(def):humans>=12);
    });
    rows.push(details({id:'world-add-factions-heading',label:'Ajouter une faction',emphasis:'heading'}),details({id:'world-add-factions',label:'',controls:addControls}),
      details({id:'reset-factions',label:'Revenir aux factions par défaut',controls:[control('reset-factions','Réinitialiser',()=>update(()=>{parameters.settings.factions=defaultWorldGenerationSettings().factions;}))]}));
    const primary=busy&&!pending?control('cancel-generation','Annuler la génération',()=>{invalidateDraft();busy=false;status='';paint();},false,false,true):control('generate-world','Générer',generateWorld,!flow||!options.getWorldCreationPlayer);
    return{id:'',title:tutorial?'Tutoriel · Créer le monde':'Créer le monde',layout:'setup',rows,actions:[...navigation(),control('reset-world','Réinitialiser tout',()=>update(()=>{parameters={seed:randomSiteSeed(),settings:defaultWorldGenerationSettings(),size:250,season:'auto'};})),primary]};
  }

  /** Core ChooseLandingSite: only the tiles whose ChooseBiome tag the lesson
   * allows (temperate forest, flat, no landmark) are offered, and one of them
   * is marked on the globe (Core: a smoothed patch near the screen center;
   * here the allowed tile with the most allowed neighbours). */
  let siteChoices:{key:string;tiles:number[];suggested:number|null}|undefined;
  function tutorialSiteChoices(surface:{tiles:readonly {biome:string;hilliness:string;neighbours:readonly number[]}[]},scope:string):{tiles:number[];suggested:number|null} {
    const lessons=options.tutorialLessons;
    const filtering=!!lessons&&tutorial&&lessons.allow('ChooseBiome-Elsewhere-None-None')!==undefined;
    if(!filtering)return {tiles:eligible,suggested:null};
    const key=`${scope}:${eligible.length}`;if(siteChoices?.key===key)return siteChoices;
    const tiles=eligible.filter(id=>{const tile=surface.tiles[id]!;return lessons!.allow(tutorialBiomeTag349(tile.biome,tile.hilliness))===undefined;});
    const set=new Set(tiles);let suggested:number|null=null,best=-1;
    for(const id of tiles){const score=surface.tiles[id]!.neighbours.filter(n=>set.has(n)).length;if(score>best){best=score;suggested=id;}}
    siteChoices={key,tiles,suggested};return siteChoices;
  }
  function renderSite(): NativePage {
    const preview=flow?.preview;
    if(!preview)return{id:'',title:'Lieu de départ',rows:[{id:'missing-preview',label:'Le monde préparé n’est plus disponible.'}],actions:[control('regenerate','Revenir aux paramètres',()=>navigate('world'))]};
    const surface=preview.geography.surface,scope=`${generation}:${preview.generation}:${preview.key}`,offered=tutorialSiteChoices(surface,scope).tiles,suggested=tutorialSiteChoices(surface,scope).suggested;
    if(nativeSiteView.scope!==scope){nativeSiteView.scope=scope;nativeSiteView.tab='facts';}
    const choose=(id:number)=>{
      if(!open||page!=='site'||busy||pending||flow?.preview!==preview)throw Error('Le choix du lieu n’est plus disponible dans cette préparation.');
      if(!Number.isSafeInteger(id)||!eligible.includes(id))throw Error('Ce lieu de départ est indisponible.');
      selectedTile=id;nativeSiteView.tab='facts';
    };
    const changeView=(tab:typeof nativeSiteView.tab)=>{if(open&&page==='site'&&!busy&&!pending&&flow?.preview===preview)nativeSiteView.tab=tab;};
    const random=control('tile-random','Lieu aléatoire',()=>{
      const limit=Math.floor(0x100000000/offered.length)*offered.length;let draw:number;
      do{draw=crypto.getRandomValues(new Uint32Array(1))[0]!;}while(draw>=limit);
      choose(offered[draw%offered.length]!);siteOffset=Math.floor(offered.indexOf(selectedTile!)/16)*16;
    },!offered.length);
    const rows:NativeRow[]=[{id:'site-views',region:'navigation',label:'',controlStyle:'tab',compact:true,controls:[
      control('site-view-facts','Lieu choisi',()=>changeView('facts'),false,nativeSiteView.tab==='facts'),
      control('site-view-places','Lieux disponibles',()=>changeView('places'),false,nativeSiteView.tab==='places'),
    ]},{...input('tile-input','Numéro de case',selectedTile===null?'':String(selectedTile),value=>choose(Number(value)),'number'),region:'navigation',compact:true},
      {id:'site-selection-tools',region:'navigation',presentation:'plain',compact:true,label:`${offered.length} lieux disponibles`,hint:'La sélection ne génère pas de carte locale. Suivant valide ce lieu avant le choix des personnages.'}];
    const detail=(row:NativeRow):NativeRow=>({...row,region:'details',presentation:'plain',dense:true,compact:true});
    if(nativeSiteView.tab==='facts'){
      if(selectedTile===null)rows.push(detail({id:'site-list-summary',label:'Choisissez un lieu sur le globe ou dans la liste.',hint:'Le numéro de case et le bouton Lieu aléatoire restent disponibles au-dessus.'}));
      else{
        const site=describeWorldSite(surface,preview.geography.roads,selectedTile),calendar=worldCreationCalendarFacts262(surface.tiles[selectedTile]!,parameters.season);
        const facts=[['Case',String(site.tileId)],['Biome',nativeSiteBiome(site.biome)],['Coordonnées',`${site.latitude.toFixed(2)}° / ${site.longitude.toFixed(2)}°`],['Relief',HILLINESS_LABELS[site.hilliness]],
          ['Altitude',`${Math.round(site.elevation)} m`],['Température moyenne',`${site.meanTemperature.toFixed(1)} °C`],['Précipitations',`${Math.round(site.rainfall)} mm/an`],
          ['Roches naturelles',site.hasBedrock?site.naturalRocks.map(stone=>STONE_LABELS[stone]).join(', '):'Aucune roche de sous-sol'],['Côte océanique',site.coastAngle===null?'Non':'Oui'],
          ['Cours d’eau',site.rivers.map(river=>nativeSiteRiverNames[river.river]).join(', ')||'Aucun'],['Routes',site.roads.map(road=>nativeSiteRoadNames[road.road]).join(', ')||'Aucune'],['Voisins',surface.tiles[selectedTile]!.neighbours.join(', ')],
          ['Taille de la carte',`${parameters.size} × ${parameters.size}`],['Saison choisie',calendar.choice],['Date de départ',calendar.date],['Cycle saisonnier',calendar.seasonalRange]];
        facts.forEach(([label,value],index)=>rows.push(detail({id:`site-fact-${index+2}`,label:label!,value:value!})));
      }
    }else if(nativeSiteView.tab==='places'){
      rows.push(detail({id:'site-list-summary',label:'Choisissez une ligne pour lire le lieu.',emphasis:'muted',hint:'Choisir une ligne ouvre les informations du lieu sans créer de carte.'}));
      for(const id of offered.slice(siteOffset,siteOffset+16)){
        const tile=surface.tiles[id]!;
        rows.push(detail({id:`tile-${id}`,label:`Case ${id} · ${nativeSiteBiome(tile.biome)}`,value:`${tile.meanTemperature.toFixed(1)} °C · ${Math.round(tile.rainfall)} mm/an · ${HILLINESS_LABELS[tile.hilliness]}`,controls:[control(`choose-tile-${id}`,'Choisir',()=>choose(id),false,selectedTile===id)]}));
      }
      rows.push(detail({id:'tile-pagination',label:`${siteOffset+(offered.length?1:0)}–${Math.min(siteOffset+16,offered.length)} / ${offered.length}`,controls:[
        control('tiles-previous','Précédents',()=>{siteOffset=Math.max(0,siteOffset-16);},siteOffset===0),
        control('tiles-next','Suivants',()=>{siteOffset+=16;},siteOffset+16>=offered.length),
      ]}));
    }else{
      for(const faction of preview.factions.filter(faction=>!faction.hidden)){
        const count=preview.settlements.filter(settlement=>settlement.factionId===faction.id).length;
        rows.push(detail({id:`world-faction-${faction.id}`,label:faction.name,value:`${count} implantation${count===1?'':'s'}`}));
      }
    }
    const next=control('confirm-site','Suivant',async()=>{
      if(selectedTile===null)return;
      // Page_SelectStartingSite.CanDoNext: the tile's ChooseBiome tag.
      const chosen=surface.tiles[selectedTile]!,refusal=tutorial?options.tutorialLessons?.allow(tutorialBiomeTag349(chosen.biome,chosen.hilliness)):undefined;
      if(refusal!==undefined)throw Error(refusal);
      await confirmSite();
    },selectedTile===null);
    return{id:'',title:'Choisir le lieu de départ',layout:'setup',columnRatio:.58,contentKey:`${scope}:${nativeSiteView.tab}:${selectedTile??'none'}`,rows,onAccept:()=>next.onActivate(),
      visual:{kind:'planet',surface,roads:preview.geography.roads,features:preview.geography.definition.features,selected:selectedTile,markers:[...preview.settlements.map(settlement=>({tile:settlement.tile,label:settlement.name,color:0x8d7e9c})),...suggested!==null?[{tile:suggested,label:'Lieu conseillé',color:0xd9993e}]:[]],onSelect:id=>{
        error='';try{choose(id);siteOffset=Math.max(0,Math.floor(offered.indexOf(id)/16)*16);}catch(cause){error=errorMessage(cause);}paint();
      }},actions:[...navigation(),random,control('site-view-factions','Factions',()=>changeView('factions'),false,nativeSiteView.tab==='factions'),next]};
  }

  function renderPawns(): NativePage {
    const count=classicStartCount436(classicScenario);
    const draftGeneration=generation,draftSeed=teamSeed,party=previewStartingParty(teamSeed,roster.slice(0,count),undefined,classicScenario);
    const selectedProfiles=new Map(party.pawns.map(pawn=>[pawn.id,pawn] as const));
    const profiles=roster.map(descriptor=>selectedProfiles.get(descriptor.serial)??previewStartingCandidate(teamSeed,descriptor,undefined,classicScenario));
    const look=apparelAppearance([]);
    // The view preference is shared by the selected portrait and the list;
    // it never modifies the actual candidate or his starting possessions.
    if(showCandidateClothes){look.shirt=true;look.silhouette=1;look.color=APPAREL['cloth-shirt'].color;look.signature='cloth-shirt';}
    const portraitOf=(pawn:typeof profiles[number])=>{
      const gear=roster.find(candidate=>candidate.serial===pawn.id)?.birthGear496;
      return portraitDataUrl(appearanceOf(pawn,teamSeed),gear?apparelAppearance(showCandidateClothes?gear.filter(item=>item.kind==='apparel'):[]):look,undefined,portraitExpressionOf(pawn),humanLimbVisualMask(pawn));
    };
    const current=()=>open&&page==='pawns'&&generation===draftGeneration&&teamSeed===draftSeed;
    const live=(serial:number,version:number)=>current()?roster.find(candidate=>candidate.serial===serial&&candidate.generation===version):undefined;
    const reorder=(serial:number,target:number)=>{
      if(!current()||!Number.isSafeInteger(target)||target<0||target>=roster.length)return;
      const from=roster.findIndex(candidate=>candidate.serial===serial);if(from<0||from===target)return;
      const next=[...roster];next.splice(target,0,next.splice(from,1)[0]!);roster=next;
      // Page_ConfigureStartingPawns: ReorderPawn, and ReorderPawnOptionalToStarting
      // when a left-behind candidate joins the starting group.
      if(tutorial){options.tutorialLessons?.notify('ReorderPawn');if(from>=3&&target<3)options.tutorialLessons?.notify('ReorderPawnOptionalToStarting');}
    };
    // Core ReorderableWidget (Page_ConfigureStartingPawns.DrawPawnList): a
    // dragged candidate takes its final place in the one list; the first three
    // leave, so the group sizes never change. The moved candidate is shown.
    const dragReorder=(serial:number,from:number,to:number)=>{
      if(!current()||busy||pending||roster[from]?.serial!==serial)return;
      const refusal=tutorial?options.tutorialLessons?.allow('ReorderPawn'):undefined;
      if(refusal!==undefined){error=refusal;paint();return;}
      error='';reorder(serial,to);inspected=serial;paint();
    };
    const rows: NativeRow[]=[];
    for(const [index,descriptor] of roster.entries()){
      if(index===0||index===count)rows.push({id:index===0?'party-selected-heading':'party-reserve-heading',region:'catalogue',presentation:'plain',compact:true,emphasis:'heading',label:index===0?'Au départ':'Laissés sur place'});
      const pawn=profiles[index]!,story=pawn.background?storyTitle(pawn.background.adulthood?'adulthood':'childhood',pawn.background.adulthood??pawn.background.childhood,appearanceOf(pawn,teamSeed).sex):'Passé non renseigné';
      rows.push({id:`candidate-${descriptor.serial}`,region:'catalogue',label:'',compact:true,controlStyle:'button',controls:[{
        ...control(`inspect-${descriptor.serial}`,pawn.name,()=>{if(live(descriptor.serial,descriptor.generation))inspected=descriptor.serial;},false,inspected===descriptor.serial),
        caption:story,portraitUrl:portraitOf(pawn),
        hint:[pawn.name,index<count?'Au départ':'Laissé sur place',story,pawn.age?`${biologicalYears(pawn.age)} ans biologiques · ${chronologicalYears(pawn.age)} ans chronologiques`:'Âge non renseigné','Glisser pour changer sa place'].join('\n'),
        reorder:{group:'starting-pawns',index,split:count,onReorder:(from,to)=>dragReorder(descriptor.serial,from,to)},
      }]});
    }
    rows.push({id:'party-help',region:'catalogue',presentation:'plain',compact:true,emphasis:'muted',label:'Glissez un nom pour changer sa place.',hint:`${count===1?'Le premier part':`Les ${count} premiers partent`}. Glissez un candidat dans la liste, ou choisissez sa place avec les boutons du dossier : tous les profils et leur ordre relatif sont conservés.`});
    let portrait:NativePage['portrait'];
    const descriptor=roster.find(candidate=>candidate.serial===inspected)??roster[0];
    if(descriptor){
      const position=roster.findIndex(candidate=>candidate.serial===descriptor.serial),pawn=profiles[position]!,selected=position<count;
      const details=(row:NativeRow,setupColumn:0|1|2=0):NativeRow=>({...row,region:'details',setupColumn,dense:true,compact:true});
      const heading=(id:string,label:string,setupColumn:0|1|2=0):NativeRow=>details({id,label,emphasis:'heading',presentation:'plain'},setupColumn);
      portrait={url:portraitOf(pawn),label:`Portrait de ${pawn.name}`};
      const identity=input('candidate-name','Nom',pawn.name,value=>{
        if(!live(descriptor.serial,descriptor.generation))return false;
        const name=value.trim();if(!validStartingCandidateName(name))throw Error('Le nom doit contenir 1 à 80 caractères, sans caractères de contrôle.');
        roster=roster.map(candidate=>candidate.serial===descriptor.serial?{...candidate,nameOverride:name}:candidate);
      },'text',80);
      identity.controls=[{...control(`reroll-${descriptor.serial}`,'↻',async()=>{
        if(!live(descriptor.serial,descriptor.generation)||!flow)return;
        await run(async()=>{const next=await flow.rerollPawn(roster,descriptor.serial);if(!current())return;roster=next;if(tutorial)options.tutorialLessons?.notify('RandomizePawn');},'Préparation du personnage…');
      }),hint:'Renouveler ce candidat : les autres profils et leur ordre sont conservés.'}];
      // The name field and Core's Randomize button sit in the card's name zone (below).
      rows.push({id:'candidate-actions',region:'details',label:'',compact:true,controls:[
        {...control(`promote-${descriptor.serial}`,selected?'Laisser sur place':'Choisir pour le départ',()=>{if(live(descriptor.serial,descriptor.generation))reorder(descriptor.serial,roster.findIndex(candidate=>candidate.serial===descriptor.serial)<count?count:count-1);}),hint:selected?'Le candidat suivant rejoint le départ.':'La dernière personne choisie passe dans les réserves.'},
        {...control(`up-${descriptor.serial}`,'↑',()=>{if(live(descriptor.serial,descriptor.generation))reorder(descriptor.serial,roster.findIndex(candidate=>candidate.serial===descriptor.serial)-1);},position===0),hint:'Monter ce candidat d’une place.'},
        {...control(`down-${descriptor.serial}`,'↓',()=>{if(live(descriptor.serial,descriptor.generation))reorder(descriptor.serial,roster.findIndex(candidate=>candidate.serial===descriptor.serial)+1);},position===roster.length-1),hint:'Descendre ce candidat d’une place.'},
        control('candidate-clothing',showCandidateClothes?'Masquer les vêtements':'Montrer les vêtements',()=>{if(current())showCandidateClothes=!showCandidateClothes;},false,showCandidateClothes),
      ]});
      // The portrait's clothing toggle and the reorder actions stay beside
      // the Bio card, in the selected candidate's dossier.
      // The same Bio card as the « Bio » tab (Core DrawCharacterCard in creation
      // mode): the name field and the renewal button in its name zone, then
      // stories, traits, incapacities and skills; the age is in its top stack.
      const sex=appearanceOf(pawn,teamSeed).sex,bio=pawn.age?biologicalYears(pawn.age):undefined,chrono=pawn.age?chronologicalYears(pawn.age):undefined;
      const stories:{phase:string;chip:{id:string;label:string;hint:string}}[]=[];
      if(pawn.background){
        // Titles and texts: the installed RimWorld's when loaded (Options), else Elsewhere's.
        const background=pawn.background,person={name:pawn.name,sex,title:storyTitle(background.adulthood?'adulthood':'childhood',background.adulthood??background.childhood,sex)};
        stories.push({phase:'Enfance',chip:{id:'childhood',label:storyTitle('childhood',background.childhood,sex),hint:storyDescription('childhood',background.childhood,person)}});
        if(background.adulthood)stories.push({phase:'Adulte',chip:{id:'adulthood',label:storyTitle('adulthood',background.adulthood,sex),hint:storyDescription('adulthood',background.adulthood,person)}});
      }
      const incapable=(Object.keys(BACKGROUND_WORK_LABELS) as WorkType[]).flatMap(work=>{const refusal=backgroundWorkRefusal(pawn,work);return refusal?[{id:`refused-${work}`,label:BACKGROUND_WORK_LABELS[work],hint:refusal}]:[];});
      const skills=BACKGROUND_SKILL_IDS.map(skill=>{
        const record=pawn.skills[skill]??{level:0,xp:0,dailyXp:0,passion:0 as const},refusal=backgroundSkillRefusal(pawn,skill),passion=record.passion===2?'Forte passion':record.passion===1?'Passion':'Sans passion';
        return {id:`skill-${skill}`,label:names[skill]!,level:record.level,passion:record.passion,disabled:!!refusal,hint:[names[skill],refusal?`${refusal} · Niveau enregistré ${record.level} / 20`:undefined,passion,`${(record.xp/XP_SCALE).toFixed(1)} / ${xpRequired(record.level)/XP_SCALE} XP`,`Apprentissage ${Math.round(learningFactor(record,pawn)*100)} %`].filter(Boolean).join('\n')};
      });
      const renew=identity.controls.map(button=>({...button,icon:'rotate-right'}));
      // Core DoTopStack: the person's faction (the player's colony, `Faction.OfPlayer`) is a chip here too.
      const colonyName=options.getWorldCreationPlayer?.().playerName,faction=colonyName?{id:'candidate-faction',label:colonyName,hint:`Faction

${pawn.name} appartient à ${colonyName}, votre colonie.`}:undefined;
      rows.push({id:'candidate-name',label:'',region:'details',input:pawn.nativeHuman?undefined:identity.input,controls:renew,bio:{creation:true,name:pawn.nativeHuman?pawn.name:'',buttons:renew,faction,description:{label:`${sex==='female'?'Femme':'Homme'}${bio!==undefined?`, ${bio} ans${chrono!==bio?` (${chrono})`:''}`:''}`,hint:bio!==undefined?`Âge biologique : ${bio} ans. Âge chronologique : ${chrono} ans.`:'Âge non renseigné.'},
        stories,traits:(pawn.traits??[]).map(id=>({id:`candidate-trait-${id}`,label:traitLabel(id,sex),hint:traitTooltip(id,{name:pawn.name,sex})})),incapable,skills}});
      if(pawn.nativeHuman){
        const name=pawn.nativeHuman.name;
        for(const [part,label,maxLength] of [['first','Prénom',12],['nick','Surnom',16],['last','Nom de famille',12]] as const){
          rows.push(details(input(`candidate-name-${part}`,label,name[part],value=>{
            if(!live(descriptor.serial,descriptor.generation))return false;
            const edited={first:name.first,nick:name.nick,last:name.last,[part]:value};
            const nameParts515=startingNameEdit515(edited.first,edited.nick,edited.last);
            roster=roster.map(candidate=>{if(candidate.serial!==descriptor.serial)return candidate;const {nameOverride:_,...original}=candidate;return {...original,nameParts515};});
          },'text',maxLength)));
        }
      }
      const possessions=descriptor.possessions501?.map(row=>({
        item:STARTING_POSSESSION_ITEMS_501[row.def]??startingBookItem513(row.def),quantity:row.count,
        label:startingPackedPossessionLabel514(row.def)??startingExtraPossessionLabel507(row.def)??startingLooseApparelLabel512(row.def),
      }))??(startPlan655(classicScenario).noPossessions?[]:startingPossessions370(teamSeed,descriptor,pawn,SCHEMA_VERSION));
      if(possessions.length){rows.push(heading('candidate-possessions','Possessions'));for(const [index,own] of possessions.entries()){
        const item=own.item as ItemId|undefined;
        const label=item?itemTitle(item,ITEM_DEFINITIONS[item].label):'label'in own?own.label:undefined;
        rows.push(details({id:`candidate-possession-${index}`,label:label??'Objet du jeu de base indisponible',value:`× ${own.quantity}`,hint:label?'Déposée avec les réserves au point d’arrivée.':undefined}));
      }}
      if(descriptor.birthGear496?.length){rows.push(heading('candidate-gear','Équipement'));for(const item of descriptor.birthGear496)rows.push(details({id:`candidate-gear-${item.id}`,label:itemTitle(item.item,ITEM_DEFINITIONS[item.item].label),value:item.owner.type==='apparel'?'Porté au départ':`Dans le sac · × ${item.quantity}`}));}
      const health=pawn.health;
      const conditions:NativeRow[]=[...(health?.injuries??[]).map(injury=>({id:`candidate-injury-${injury.id}`,label:BODY_PARTS[injury.part].label,value:`${injury.scar?.pain!==undefined?'Cicatrice':INJURY_RULES[injury.kind].label} · −${(injury.severity/HP_UNIT).toFixed(1)} PV`})),
        ...(health?.missing??[]).map(part=>({id:`candidate-missing-${part.part}`,label:BODY_PARTS[part.part].label,value:'Partie perdue'})),
        ...(health?.ageAilments??[]).map(ailment=>({id:`candidate-age-condition-${ailment}`,label:ailment==='bad-back'?'Lumbago':'Frêle',hint:ailment==='bad-back'?'Mouvement −30 points · Manipulation −10 points':'Mouvement et manipulation −30 points'})),
        ...nativeClinicalConditionRows(health)];
      rows.push(heading('candidate-health-heading','Santé',2),...conditions.map(row=>details(row,2)));
      if(!conditions.length)rows.push(details({id:'candidate-health-none',label:'Aucun problème de santé enregistré'},2));
      if(descriptor.birthId496!==undefined){
        const known=startingSocialRows(flow?.startingRelations??[],roster,descriptor.birthId496);
        if(known.length)rows.push(heading('candidate-relations-heading','Relations',2),...known.map(row=>
          details({id:`relationship-${row.id}`,label:row.name,value:row.relation},2)));
      }else{
        rows.push(heading('candidate-relations-heading','Relations',2));
        const relationships=captureRelationshipIndex(party.relationships,{implied617:true});let related=0; // A new game is at the current schema (617+).
        for(const other of party.pawns){const kinds=relationshipKinds(relationships,pawn.id,other.id);if(kinds.length){related++;rows.push(details({id:`relationship-${other.id}`,label:other.name,value:kinds.map(kind=>STARTING_RELATION_LABELS[kind]).join(', ')},2));}}
        if(!related)rows.push(details({id:'candidate-relations-none',label:'Aucun lien connu dans l’équipe choisie'},2));
      }
      BACKGROUND_SKILL_IDS.forEach(skill=>{
        const usable=party.pawns.filter(person=>!backgroundSkillRefusal(person,skill));
        const best=usable.reduce<typeof usable[number]|undefined>((previous,person)=>{const record=person.skills[skill],before=previous?.skills[skill];return!previous||(record?.level??0)>(before?.level??0)||(record?.level??0)===(before?.level??0)&&(record?.passion??0)>(before?.passion??0)?person:previous;},undefined);
        rows.push({id:`team-${skill}`,region:'graph',presentation:'plain',dense:true,compact:true,label:names[skill]!,labelWidth:100,value:best?`${best.skills[skill]?.level??0} / 20`:'—',meter:{value:best?.skills[skill]?.level??0,max:20,passion:best?.skills[skill]?.passion??0,label:best?`${best.skills[skill]?.level??0} / 20`:'Incapable'},hint:[`Compétence utilisable de l’équipe · ${names[skill]}`,best?`Meilleur niveau : ${best.name}`:'Aucune personne choisie ne peut pratiquer cette compétence.',...party.pawns.map(person=>`${person.name} : ${backgroundSkillRefusal(person,skill)?'Incapable':`${person.skills[skill]?.level??0} / 20 · ${person.skills[skill]?.passion===2?'Forte passion':person.skills[skill]?.passion===1?'Passion':'Sans passion'}`}`)].join('\n')});
      });
    }
    if(busy&&pending)rows.push({id:'cancel-local',region:'navigation',label:'Préparation de la colonie',controls:[control('cancel-local','Annuler la préparation',()=>{flow?.cancel();status='Annulation demandée…';},false,false,true)]});
    return{id:'',title:'Préparer les personnages',layout:'setup',contentKey:`${draftGeneration}:${draftSeed}`,detailsKey:`${descriptor?.serial??''}`,setupCatalogueWidth:NATIVE_CREATION.rosterWidth,rows,portrait,actions:navigation(control('start-colony','Démarrer',askStart,!flow?.ticket))};
  }

  function importFile(): void {
    // Browser-owned picker only: hidden, never measured or used for native UI
    // layout. DOM ownership keeps it alive until selection or cancellation.
    const picker = document.createElement('input'); picker.type = 'file'; picker.accept = '.json,application/json'; picker.hidden = true;
    const cleanup = () => { picker.removeEventListener('change', selected); picker.removeEventListener('cancel', cleanup); picker.remove(); };
    const selected = () => { try { const file = picker.files?.[0]; if (file) void run(() => options.onImport(file), 'Vérification du fichier et préparation de la colonie…'); } finally { cleanup(); } };
    picker.addEventListener('change', selected, { once: true }); picker.addEventListener('cancel', cleanup, { once: true });
    try { document.body.append(picker); picker.click(); } catch (cause) { cleanup(); throw cause; }
  }
  // ---- « Importer une sauvegarde RimWorld » (step 3 of the importer) ----
  // The conversion runs in its own Worker (src/ui/rimworld-import.ts); this
  // page only shows its progress and outcome. « Jouer cette colonie » hands
  // the converted Elsewhere save to the ordinary load path.
  function pickRimWorldSave(developerTest?:true): void {
    if(developerTest===true&&!options.developerMode?.enabled())return;
    // Same browser-owned hidden picker as « Importer un fichier ».
    const picker = document.createElement('input'); picker.type = 'file'; picker.accept = '.rws'; picker.hidden = true;
    const cleanup = () => { picker.removeEventListener('change', selected); picker.removeEventListener('cancel', cleanup); picker.remove(); };
    const selected = () => { try { const file = picker.files?.[0]; if (file) beginRimWorldImport(file,developerTest); } finally { cleanup(); } };
    picker.addEventListener('change', selected, { once: true }); picker.addEventListener('cancel', cleanup, { once: true });
    try { document.body.append(picker); picker.click(); } catch (cause) { cleanup(); throw cause; }
  }
  /** Stops a running conversion and drops the converted save, if any. */
  function discardRimWorld(): void { const state = rimworld; rimworld = undefined; state?.job?.cancel(); }
  function beginRimWorldImport(file: File,developerTest?:true): void {
    const start = options.startRimWorldImport;
    if (busy || pending || !start || developerTest===true&&!options.developerMode?.enabled()) return;
    discardRimWorld();
    const state: NonNullable<typeof rimworld> = { key: ++rimworldKey, fileName: typeof file.name === 'string' && file.name ? file.name : 'sauvegarde.rws', fileSize: file.size, view: 'summary',...developerTest===true?{developerTest}:{} };
    rimworld = state; navigate('rimworld');
    let job: RimWorldImportJob;
    const onProgress=(progress:RwsImportProgress)=>{ if (rimworld !== state) return; state.progress = progress; paint(); };
    try { job = developerTest===true?start(file,onProgress,true):start(file,onProgress); }
    catch (cause) { state.result = { status: 'failed', fileName: state.fileName, message: errorMessage(cause) }; paint(); return; }
    state.job = job;
    void job.done.then(result => {
      if (rimworld !== state) return;
      state.job = undefined;
      if (result.status !== 'cancelled') state.result = result;
      paint();
    });
  }
  function playRimWorld(): Promise<boolean> {
    const state = rimworld, result = state?.result, adopt = options.onLoadConverted;
    if (!state || result?.status !== 'converted' || !adopt) throw Error('La colonie convertie n’est plus disponible. Importez de nouveau la sauvegarde.');
    return run(async () => {
      if(state.developerTest===true&&!options.developerMode?.enabled())throw Error('Activez le mode développeur avant de charger cette partie de test.');
      await adopt(result.save); if (rimworld === state) rimworld = undefined;
    }, 'Chargement de la colonie importée…');
  }
  function downloadRimWorldReport(): void {
    const result = rimworld?.result;
    if (!result?.report) throw Error('Aucun rapport à télécharger.');
    const url = URL.createObjectURL(new Blob([result.report], { type: 'text/markdown;charset=utf-8' }));
    const link = document.createElement('a'); link.href = url; link.download = rimWorldReportFileName(result.fileName);
    document.body.append(link); link.click(); link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  const RIMWORLD_STATUS = { exact: 'repris', adapted: 'adapté', dropped: 'perdu', unknown: 'inconnu' } as const;
  const RIMWORLD_MESSAGE = { mapped: 'repris', adapted: 'adapté', lost: 'perdu' } as const;
  const RIMWORLD_DIFFICULTY: Readonly<Record<string, string>> = { Peaceful: 'Pacifique', Easy: 'Bâtisseur de communauté', Medium: 'Récit d’aventure', Rough: 'Lutte pour la survie', Hard: 'De sang et de poussière', Extreme: 'Perdre est amusant' };
  const RIMWORLD_PLANET: Readonly<Record<RwsPlanetMode, string>> = { save: 'Reconstruite case par case depuis la sauvegarde, colonie sur sa case', seed: 'Régénérée par Elsewhere depuis la même graine, colonie sur une case du même biome', none: 'Carte seule, sans planète' };
  const fileSize = (bytes: number) => bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024)).toLocaleString('fr-FR')} Ko` : `${(bytes / 1024 / 1024).toLocaleString('fr-FR', { maximumFractionDigits: 1 })} Mo`;
  /** French count: singular for 0 and 1. */
  const counted = (n: number, singular: string, plural: string) => `${n} ${n > 1 ? plural : singular}`;
  const familyTally = (count: RwsFamilyCount) => `${count.exact} repris · ${counted(count.adapted, 'adapté', 'adaptés')} · ${counted(count.dropped + count.unknown, 'perdu', 'perdus')}`;
  function rimworldFacts(facts: RwsImportFacts): NativeRow[] {
    const fact = (id: string, label: string, value: string): NativeRow => ({ id: `rimworld-fact-${id}`, label, value, region: 'details', dense: true });
    const storyteller = [facts.storyteller === 'Tutor' ? 'Tuteur' : facts.storyteller, facts.difficulty ? RIMWORLD_DIFFICULTY[facts.difficulty] ?? facts.difficulty : undefined].filter(Boolean).join(' · ');
    return [
      fact('game', 'Partie RimWorld', `version ${facts.version || 'inconnue'} · ${counted(facts.days, 'jour', 'jours')} de jeu`),
      ...(storyteller || facts.scenario ? [fact('story', 'Conteur et scénario', [storyteller, facts.scenario ? `« ${facts.scenario} »` : ''].filter(Boolean).join(' · '))] : []),
      fact('map', 'Carte', `${facts.mapSize ?? 'aucune'} · ${counted(facts.colonists, 'colon', 'colons')} · ${counted(facts.pawns, 'être vivant', 'êtres vivants')}`),
      fact('world', 'Monde', [facts.worldSeed !== undefined ? `graine « ${facts.worldSeed} »` : '', facts.coverage !== undefined ? `couverture ${Math.round(facts.coverage * 100)} %` : '', counted(facts.factions, 'faction', 'factions')].filter(Boolean).join(' · ')),
      ...(facts.mods.length ? [fact('mods', 'Modules', facts.mods.join(', '))] : []),
    ];
  }
  function rimworldSummary(result: Extract<RwsImportOutcome, { status: 'converted' }>, file: NativeRow): NativeRow[] {
    return [
      { id: 'rimworld-colony', label: result.facts.playerFaction ? `Colonie « ${result.facts.playerFaction} »` : 'Colonie convertie', emphasis: 'heading', region: 'details' }, file,
      ...rimworldFacts(result.facts),
      { id: 'rimworld-planet', label: 'Planète', value: RIMWORLD_PLANET[result.planetMode], region: 'details', dense: true },
      { id: 'rimworld-population', label: 'Dans Elsewhere', value: `${counted(result.colonists, 'colon', 'colons')} · ${counted(result.animals, 'animal', 'animaux')} de la colonie`, region: 'details', dense: true },
      ...(result.warnings?.length ? [{id:'rimworld-warnings',label:'Avertissements de jouabilité',emphasis:'heading' as const,region:'details' as const},...result.warnings.map((warning,index):NativeRow=>({id:`rimworld-warning-${index}`,label:warning,region:'details'}))]:[]),
      { id: 'rimworld-families-heading', label: 'Bilan par famille', emphasis: 'heading', region: 'details' },
      ...result.families.map((count): NativeRow => ({ id: `rimworld-family-${count.family}`, label: count.label, value: familyTally(count), region: 'details', dense: true })),
      { id: 'rimworld-families-help', label: 'Chaque élément est compté par définition du jeu : une case de terrain, un objet, un trait… Choisissez une famille à gauche pour son détail.', emphasis: 'muted', region: 'details' },
      ...(result.losses.length ? [{ id: 'rimworld-losses-heading', label: 'Principales pertes', emphasis: 'heading' as const, region: 'details' as const },
        ...result.losses.map((loss, index): NativeRow => ({ id: `rimworld-loss-${index}`, label: `${loss.count}`, labelWidth: 56, value: loss.note ?? loss.def, hint: `${loss.label} · ${loss.def}${loss.origin?` · ${GAP_ORIGIN_LABEL[loss.origin]}`:''}`, region: 'details', dense: true }))] : []),
      { id: 'rimworld-keep', label: 'Ce qui sera gardé', detail: '« Jouer cette colonie » ouvre la colonie convertie en pause, comme une sauvegarde chargée ; la colonie ouverte, s’il y en a une, reste dans « Colonie précédente ». La sauvegarde automatique et vos copies s’appliquent ensuite. Le fichier RimWorld n’est pas conservé ; le rapport complet se télécharge.', region: 'details' },
    ];
  }
  function rimworldFamily(detail: RwsFamilyDetail, count: RwsFamilyCount | undefined): NativeRow[] {
    return [
      { id: 'rimworld-detail-heading', label: detail.label, ...(count ? { value: familyTally(count) } : {}), emphasis: 'heading', region: 'details' },
      ...(count && (count.before !== undefined || count.after !== undefined) ? [{ id: 'rimworld-detail-counts', label: 'Dans la sauvegarde · créés dans Elsewhere', value: `${count.before ?? '—'} · ${count.after ?? '—'}`, region: 'details' as const, dense: true }] : []),
      ...detail.messages.map((message, index): NativeRow => ({ id: `rimworld-message-${index}`, label: message.text, value: RIMWORLD_MESSAGE[message.kind], region: 'details' })),
      ...detail.rows.map((row, index): NativeRow => {
        const explanation = [row.to !== undefined ? `Dans Elsewhere : ${row.toLabel ?? row.to}` : '', row.origin?`Origine : ${GAP_ORIGIN_LABEL[row.origin]}`:'', row.note ?? ''].filter(Boolean).join(' — ');
        return { id: `rimworld-def-${index}`, label: row.def, value: `${row.count} · ${RIMWORLD_STATUS[row.status]}`, ...(explanation ? { detail: explanation } : {}), region: 'details', dense: true };
      }),
    ];
  }
  function renderRimWorld(): NativePage {
    const state = rimworld, title = state?.developerTest===true?'Importer une sauvegarde de test RimWorld':'Importer une sauvegarde RimWorld';
    if (!state) return { id: '', title, rows: [{ id: 'rimworld-none', label: 'Aucune sauvegarde RimWorld en cours d’import.', region: 'details' }], actions: navigation() };
    const file: NativeRow = { id: 'rimworld-file', label: 'Fichier', value: `${state.fileName} · ${fileSize(state.fileSize)}`, region: 'details', dense: true };
    const result = state.result, other = control('rimworld-other', 'Choisir un autre fichier', ()=>pickRimWorldSave(state.developerTest));
    const report = control('rimworld-report', 'Télécharger le rapport', downloadRimWorldReport);
    if (!result) {
      const progress = state.progress ?? { stage: 'read', label: 'Lecture de la sauvegarde', fraction: 0 };
      return { id: '', title, subtitle: 'La conversion se fait à côté du jeu ; vous pouvez l’annuler à tout moment.', contentKey: `rimworld-${state.key}-running`, rows: [
        { id: 'rimworld-progress', region: 'navigation', label: `${progress.label}…`, meter: { value: progress.fraction, max: 1, label: `${Math.floor(progress.fraction * 100)} %`, color: '#63885d' } },
        { id: 'rimworld-running', label: 'Conversion en cours', emphasis: 'heading', region: 'details' }, file,
        { id: 'rimworld-running-help', label: 'Que se passe-t-il ?', detail: 'La sauvegarde est lue puis convertie en colonie Elsewhere : planète, carte, bâtiments, plantes, colons, animaux, objets, zones et recherche. Sur une grande colonie, cela prend de quinze secondes à une minute. Rien n’est enregistré avant « Jouer cette colonie » ; Annuler ou Échap arrête tout.', region: 'details' },
      ], actions: [control('rimworld-cancel', 'Annuler l’import', () => navigate('load'))] };
    }
    if (result.status === 'refused') return { id: '', title, subtitle: 'Cette sauvegarde ne peut pas être importée.', contentKey: `rimworld-${state.key}-refused`, rows: [
      { id: 'rimworld-refused', label: 'Sauvegarde refusée', emphasis: 'heading', region: 'details' }, file,
      ...result.reasons.map((reason, index): NativeRow => ({ id: `rimworld-refusal-${index}`, label: reason, region: 'details' })),
      ...rimworldFacts(result.facts),
      { id: 'rimworld-accepted', label: 'Ce que l’import accepte', detail: 'Une sauvegarde de RimWorld 1.6 avec le jeu de base seul (sans extension ni mod) et une carte de colonie. Votre colonie actuelle et vos sauvegardes sont conservées.', region: 'details' },
    ], actions: [...navigation(), report, other] };
    if (result.status === 'failed') return { id: '', title, subtitle: 'La conversion n’a pas abouti.', contentKey: `rimworld-${state.key}-failed`, rows: [
      { id: 'rimworld-failed', label: 'Import impossible', emphasis: 'heading', region: 'details' }, file,
      { id: 'rimworld-failure', label: result.message, region: 'details' },
      ...(result.facts ? rimworldFacts(result.facts) : []),
      { id: 'rimworld-failed-kept', label: 'Votre colonie actuelle et vos sauvegardes sont conservées.', emphasis: 'muted', region: 'details' },
    ], actions: [...navigation(), ...(result.report ? [report] : []), other] };
    const counts = new Map(result.families.map(count => [count.family as string, count]));
    if (state.view !== 'summary' && !result.details.some(detail => detail.family === state.view)) state.view = 'summary';
    const views = [{ id: 'summary', label: 'Résumé' }, ...result.details.map(detail => ({ id: detail.family as string, label: detail.label }))];
    const catalogue = views.map((view): NativeRow => {
      const count = counts.get(view.id);
      return { id: `rimworld-view-${view.id}`, label: '', region: 'catalogue', controls: [{ ...control(`rimworld-view-${view.id}`, view.label, () => { if (rimworld === state) state.view = view.id; }, false, state.view === view.id), ...(count ? { hint: `${view.label} : ${familyTally(count)}` } : {}) }] };
    });
    const detail = result.details.find(entry => entry.family === state.view);
    return { id: '', title, subtitle: 'Conversion réussie : lisez le bilan, puis jouez la colonie ou annulez.', setupCatalogueWidth: 240, contentKey: `rimworld-${state.key}-${state.view}`,
      rows: [...catalogue, ...(detail ? rimworldFamily(detail, counts.get(detail.family)) : rimworldSummary(result, file))],
      actions: [control('rimworld-cancel', 'Annuler', () => navigate('load')), report, control('rimworld-play', 'Jouer cette colonie', playRimWorld)] };
  }
  function downloadTest(save: TestColony): void {
    // Browser download service, as in the original catalogue. This unattached
    // link supplies no visible control/layout and also works without the File
    // System Access API (notably Firefox).
    const link=document.createElement('a');link.href=testColonyUrl(save);link.download=save.filename;link.click();
  }
  async function loadTestCatalogue(): Promise<void> {
    navigate('tests');
    if (tests) return;
    const loaded = await run(async () => { tests = await options.getTestColonies(); }, 'Chargement du catalogue de test…');
    if (loaded) paint();
  }
  function renderLoad():NativePage {
    let saves:ReturnType<FrontMenuOptions['getSaves']>=[];try{saves=options.getSaves();}catch(cause){error=errorMessage(cause);}
    const scope=loadSearch;
    const kinds={manual:'Sauvegarde manuelle',recovery:'Colonie précédente',named:'Sauvegarde nommée',auto:'Copie automatique',commitment:'Partie en Engagement'} as const;
    const shortKinds={manual:'Manuelle',recovery:'Précédente',named:'Nommée',auto:'Automatique',commitment:'Engagement'} as const;
    const entries=saves.map(save=>{
      const caption=[save.kind?kinds[save.kind]:'Colonie enregistrée',save.savedAt===undefined?'':new Date(save.savedAt).toLocaleString('fr-FR')].filter(Boolean).join(' · ');
      // Keep the former load control and its fresh repository lookup intact.
      const load=control(`load-save-${save.key}`,'Charger',()=>{
        if(!open||externalPage||page!=='load'||loadSearch!==scope)return;
        return run(async()=>{const current=options.getSaves().find(entry=>entry.key===save.key);if(!current||current.disabled)throw Error('Cette sauvegarde n’est plus disponible. Actualisez la liste avant de la charger.');await options.onLoad(current.key);},'Vérification et chargement de la sauvegarde…');
      },save.disabled);
      return{save,caption,load};
    });
    const fold=(value:string)=>value.normalize('NFD').replace(/\p{M}/gu,'').toLocaleLowerCase('fr');
    const query=fold(loadSearch.trim()),visible=entries.filter(({save,caption})=>!query||fold([save.label,caption,save.detail].join(' ')).includes(query));
    const selected=entries.find(({save})=>save.key===selectedLoadKey);
    const search={...input('load-search','Rechercher une colonie',loadSearch,value=>{loadSearch=value;selectedLoadKey=undefined;},'text',160),region:'navigation' as const};
    const rows:NativeRow[]=[search,{id:'load-count',label:`${visible.length} / ${saves.length} copies`,region:'navigation',dense:true},
      ...visible.map(({save,caption,load},index):NativeRow=>({id:`save-${save.key}`,label:'',region:'catalogue',
        fileEntry:{date:save.savedAt===undefined?'—':new Date(save.savedAt).toLocaleDateString('fr-FR'),kind:save.kind?shortKinds[save.kind]:'Colonie enregistrée',index},controls:[{
        ...control(`select-save-${save.key}`,save.label,()=>{if(open&&!externalPage&&page==='load')selectedLoadKey=save.key;},false,selectedLoadKey===save.key),hint:[save.label,caption,save.detail].join('\n'),
        },{...load,hint:[`Charger « ${save.label} »`,caption,save.detail].join('\n')}]}))];
    if(!visible.length)rows.push({id:'no-save',label:saves.length?'Aucune copie ne correspond à la recherche.':'Aucune colonie enregistrée',emphasis:'muted',region:'catalogue'});
    if(selected){
      rows.push({id:'selected-save-name',label:selected.save.label,emphasis:'heading',region:'details'},
        {id:'selected-save-kind',label:'Type de copie',value:selected.save.kind?kinds[selected.save.kind]:'Colonie enregistrée',region:'details'},
        {id:'selected-save-time',label:'Enregistrée',value:selected.save.savedAt===undefined?'Date non enregistrée':new Date(selected.save.savedAt).toLocaleString('fr-FR'),region:'details'},
        {id:'selected-save-detail',label:'Détails',detail:selected.save.detail,region:'details'},
        {id:'selected-save-availability',label:selected.save.disabled?'Chargement indisponible':'Copie sélectionnée',detail:'La sélection ne charge pas la colonie. Le bouton Charger vérifie de nouveau sa disponibilité.',region:'details'});
    }else rows.push({id:'load-selection-help',label:'Choisissez une copie',detail:'Sélectionnez une sauvegarde pour lire ses informations, puis utilisez Charger.',region:'details'});
    const load=selected?control('load-selected','Charger',()=>{
      if(selectedLoadKey!==selected.save.key)throw Error('Le choix de sauvegarde a changé. Sélectionnez de nouveau une copie.');
      return selected.load.onActivate();
    },!!selected.load.disabled):control('load-selected','Charger',()=>{},true);
    return{id:'',title:'Charger une partie',subtitle:'Sélectionnez une copie pour ses détails, ou cliquez sur Charger pour ouvrir la colonie en pause.',rows,width:NATIVE_FILE_LIST.width,height:NATIVE_FILE_LIST.height,layout:'files',contentKey:`load-${loadSearch}`,
      actions:[...navigation(),control('test-colonies','Colonies de test',loadTestCatalogue),control('import','Importer un fichier',importFile),
        ...(options.startRimWorldImport&&options.onLoadConverted?[{...control('import-rimworld','Importer une sauvegarde RimWorld',()=>pickRimWorldSave()),maxWidth:300,hint:'Convertit une sauvegarde RimWorld 1.6 (.rws, jeu de base seul) en colonie Elsewhere. Rien n’est enregistré avant « Jouer cette colonie ».'},...options.developerMode?.enabled()?[{...control('import-rimworld-developer','Importer une sauvegarde de test RimWorld',()=>pickRimWorldSave(true)),maxWidth:340,hint:'Réservé au mode développeur. Marque la colonie importée comme partie de test. Elle suit les mêmes règles que l’import ordinaire.'}]:[]]:[]),
        ...(hasGame&&options.onExport?[control('export','Exporter la partie actuelle',()=>run(options.onExport!,'Préparation du fichier de la partie actuelle…'))]:[]),load]};
  }

  function renderPage(): NativePage {
    if (page === 'options') return renderOptions();
    if (page === 'rimworld') return renderRimWorld();
    if (page === 'world') return renderWorld();
    if (page === 'site') return renderSite();
    if (page === 'pawns') return renderPawns();
    if (page === 'home') return { id: '', title: 'Elsewhere', subtitle: 'Trois vies. Un nouveau foyer. À vous d’écrire la suite.', closable:hasGame,rows: [
      ...(hasGame ? [{ id: 'resume', label: 'Colonie en pause', controls: [control('resume', 'Reprendre la colonie', () => run(options.onResume, 'Reprise de la colonie…'))] }] : []),
      { id: 'home-tutorial', label: 'Apprendre à jouer', controls: [control('tutorial', 'Tutoriel', showTutorial)] },
      { id: 'home-new', label: 'Nouvelle partie', controls: [control('new-game', 'Nouvelle partie', showCreation)] },
      { id: 'home-load', label: 'Vos colonies', controls: [control('load-game', 'Charger une partie', () => navigate('load'))] },
      { id: 'home-options', label: 'Préférences locales', controls: [control('options', 'Options', () => navigate('options'))] },
      ...(options.onHelp ? [{ id: 'home-help', label: 'Aide', controls: [control('help', 'Aide', () => {externalPage=true;options.onHelp!();})] }] : []),
      { id: 'later', label: 'En développement', controls: ['Mods', 'Crédits'].map(label => control(`later-${label}`, label, () => {}, true)) },
    ] };
    if (page === 'scenario') return scenarioPages.renderSelect();
    if (page === 'scenario-editor') return scenarioPages.renderEditor();
    if (page === 'story') {
      const narrators=(['cassandra','phoebe','randy'] as const).map(id=>control(id==='cassandra'?'narrator-current':`narrator-${id}`,STORYTELLER_LABELS_646[id],()=>{narratorChoice=id;},false,narratorChoice===id));
      const custom=difficultyChosen&&difficultyChoice.difficulty==='custom'?difficultyRows646({prefix:'story',choice:difficultyChoice,disabled:busy||pending,expanded:customOpen,
        toggle:()=>{customOpen=!customOpen;paint();},apply:next=>{difficultyChoice=next;paint();}}).slice(1):[];
      return { id: '', title: 'Narrateur et aventure', rows: [
      { id: 'narrator', label: STORYTELLER_LABELS_646[narratorChoice], detail: STORYTELLER_DESCRIPTIONS_646[narratorChoice], controls: narrators },
      { id: 'difficulty', label: 'Niveau d’aventure', detail: difficultyChosen?DIFFICULTY_DESCRIPTIONS_646[difficultyChoice.difficulty]:undefined, controls: DIFFICULTY_IDS_646.map(id => control(`difficulty-${id}`, DIFFICULTY_LABELS_646[id], () => { difficultyChosen = true; difficultyChoice = id==='custom'?{difficulty:'custom',custom:customValues646({difficulty:'custom'})}:{difficulty:id}; }, false, difficultyChosen && difficultyChoice.difficulty === id)) },
      { id: 'saving', label: 'Mode de sauvegarde', detail: reloadChosen?(commitmentChoice?'Engagement : une seule sauvegarde, réécrite à chaque fois. Impossible de revenir en arrière.':'Rechargeable à tout moment : sauvegardes nommées, copies et chargement libres.'):undefined, controls: [control('reloadable', 'Rechargeable à tout moment', () => { reloadChosen = true; commitmentChoice = false; }, false, reloadChosen && !commitmentChoice), control('commitment', 'Engagement', () => { reloadChosen = true; commitmentChoice = true; }, false, reloadChosen && commitmentChoice)] },
      ...custom.map(row=>({...row,id:`difficulty-custom-${row.id}`})),
    ], actions: navigation(control('story-next', 'Suivant', () => { if (!difficultyChosen || !reloadChosen) throw Error('Choisissez une difficulté et le mode de sauvegarde pour continuer.'); navigate('world'); })) };
    }
    if (page === 'tests') {
      const rows: NativeRow[] = [];
      for (const save of tests ?? []) {
        const caption=`${save.colonists} colons · ${save.width} × ${save.height} · ${save.prepared?'Situation préparée':'Colonie jouée'}`;
        const description=[save.description,save.focus.length?`À explorer : ${save.focus.join(' · ')}`:'',...save.steps.map((step,index)=>`${index+1}. ${step}`),save.provenance].filter(Boolean).join('\n');
        rows.push({id:`test-${save.id}`,label:'',controlStyle:'card',controls:[
          {...control(`load-test-${save.id}`,save.label,()=>run(()=>options.onLoadTest(save),'Chargement de la colonie de test…')),presentation:'card',icon:'load',color:'#f3ead6',caption,description,hint:[save.label,caption,description].join('\n')},
          {...control(`download-test-${save.id}`,'Télécharger ce fichier',()=>downloadTest(save)),presentation:'icon',icon:'load',hint:`Télécharger « ${save.label} » sans ouvrir la colonie.`},
        ]});
      }
      rows.push({ id: 'test-preservation', label: 'La sauvegarde manuelle reste intacte. La colonie ouverte est conservée dans « Colonie précédente ». Sauvegardez votre progression avant de multiplier les essais.' });
      return { id: '', title: 'Colonies de test', rows, actions: navigation() };
    }
    return renderLoad();
  }

  function showCreation(): void { startCreation(false); }
  /** Core InitLearnToPlay: straight to the world parameters, then the site
   * and the colonists, with the Tutor at Easy and saves always reloadable. */
  function showTutorial(): void { startCreation(true); }
  function startCreation(learn: boolean): void {
    if (busy || pending) return;
    origin='home';
    if(learn)options.tutorialLessons?.begin();else if(tutorial)options.tutorialLessons?.end();
    tutorial = learn; classicScenario='crashlanded';scenarioPages.reset();narratorChoice='cassandra';difficultyChoice={difficulty:'adventure-story'};commitmentChoice=false;customOpen=false;difficultyChosen = reloadChosen = learn; invalidateDraft();
    let seed = ''; try { seed = randomSiteSeed(); } catch { /* Manual entry remains available. */ }
    parameters = { seed, settings: defaultWorldGenerationSettings(), size: 250, season: 'auto' };
    startingNames=options.rimWorldTexts?.startingNames?.();preferredNames=options.rimWorldTexts?.preferredStartingNames?.();
    roster=[];inspected=1;navigate(learn ? 'world' : 'scenario');
  }
  function hide(): void { discardRimWorld(); if(open)tutorialPages(page,undefined); generation++; flow?.cancel(); confirmation = undefined; notice = undefined; open = false; origin='home'; if (!pending) busy = false; show(null,origin); }
  return {
    showHome(nextHasGame = hasGame) { if (busy || pending) return; hasGame = nextHasGame; origin='home'; navigate('home'); },
    setHasGame(next) { hasGame = next; if (page === 'home') paint(); },
    showCreation,
    showOptions(nextOrigin='home'){if(!busy&&!pending){origin=nextOrigin;navigate('options');}},
    showLoad(nextOrigin='home') { if (!busy && !pending) {origin=nextOrigin;navigate('load');} },
    hide, isOpen: () => open, isGameOverlay:()=>open&&origin==='game',
    setBusy(next, message = 'Préparation de la colonie…') { busy = next; status = next ? message : ''; paint(); },
    showError(message) { error = message; paint(); },
  };
}
