import {worldCreationCalendarFacts262} from './world-creation-calendar-262';
import type {StartingNameBank} from '../sim/starting-name-bank.ts';
import {startingOriginalRequestFromRoster256} from '../sim/starting-original-request-256';
import {createWorldCreationFlow256} from './world-creation-flow';
import {createWorldDraftParameters,defaultWorldCreationSettings,type WorldDraftParameters} from './world-draft-controls';
import {createWorldCreationSite256} from './world-creation-site';
import type {WorldCreationCallbacks256,WorldCreationPlayer256,WorldCreationProgress256} from './world-creation-contract';
import {SETTLEMENT_LIMIT_CHOICES,type SettlementLimit} from './settlement-limit-settings';
import {THREAT_PAUSE_CHOICES,type ThreatPauseMode} from './threat-pause-settings';
import { DEFAULT_MAP_SIZE } from '../sim/map-config';
import { AUTOSAVE_MINUTES } from './autosave';
import type { SiteOptions } from '../sim/site';
import {designationMinCellPixels,designationVisibilityLabel} from './designation-visibility';
import {itemLabelMinCellPixels,itemLabelVisibilityLabel} from './item-label-visibility';
import {UI_FONT_CHOICES,DEFAULT_UI_FONT,type UiFontId} from './ui-fonts';
import {UI_THEME_PRESETS} from '../ui3d/ui-theme';
import {DEFAULT_LIGHTING_SETTINGS,LIGHTING_AMBIENT_TOGGLE,LIGHTING_CONTROLS,parseLightingSettings,lightingPercentLabel,type LightingRangeKey,type LightingSettings} from '../render/lighting-settings';
import {UI_ATLAS_URL} from './pictograms';
import { randomSiteSeed } from './front-site';
import './front-world.css';
import { createStartingPawnsConfiguration,type StartingPawnsConfiguration } from './front-starting-pawns';
import { startingPartyFromRoster,startingPartyMissingWork,type StartingCandidateDescriptor,type StartingParty } from '../sim/starting-candidates';
import { BACKGROUND_WORK_LABELS } from '../sim/colonist-backgrounds';
import type {StartingWorld} from '../sim/starting-world';
import { testColonyUrl, type TestColony } from './test-colonies';
import type { RimWorldImportStarter } from './rimworld-import';
import './front-menu.css';
import {FRONT_MENU_BACKGROUND_URL} from './front-menu-background';
import { renderPerformanceLayout, bindRenderPerformanceControls } from './render-performance-controls';
import { DEFAULT_SHADOW_SETTINGS, type ShadowSettings } from '../render/shadow-settings';
import { DEFAULT_ANIMATION_SETTINGS, type AnimationSettings } from '../render/animation-settings';
import {normalizeGraphicsStylePreferences,ORIGAMI_STYLE_CONTROLS,PASTEL_STYLE_CONTROL_KEYS,DEFAULT_PASTEL_STYLE_CONTROLS,activeStyleControls,origamiStyleDisplayScale,formatOrigamiStyleValue,type OrigamiStyleControl,type GraphicsStylePreferences} from '../ui3d/native-preferences';
import {developerPageUrl,type DeveloperPage} from './developer-pages';
import { DIFFICULTY_DESCRIPTIONS_646, DIFFICULTY_IDS_646, DIFFICULTY_LABELS_646, customStartingValues646, type DifficultyId646 } from '../sim/difficulty-646';
import type { StoryChoices646 } from './world-creation-contract';
const STORYTELLER_NAMES_646 = { cassandra: 'Cassandra Classique', phoebe: 'Phoebe Amicale', randy: 'Randy Aléatoire' } as const;

export interface FrontMenuDraft {
  seed: number;
  size: number;
  site: SiteOptions;
  startingParty:StartingParty;
  startingWorld:StartingWorld;
}

export interface FrontMenuSave {
  key: string;
  label: string;
  detail: string;
  disabled?: boolean;
  kind?:'manual'|'recovery'|'named'|'auto'|'commitment';
  savedAt?:number;
}

export interface FrontMenuOptions {
  /** Closing a dialog opened from the pause menu returns to that menu,
   * without releasing its simulation pause. */
  onReturnToGameMenu?: () => void;
  getUiTheme?:()=>import('../ui3d/ui-theme').UiTheme;
  onUiThemeChange?:(theme:import('../ui3d/ui-theme').UiTheme)=>boolean;
  getJournalBubblesEnabled?:()=>boolean;
  /** Core Prefs.EdgeScreenScroll and Prefs.ZoomToMouse (Options → Interface). */
  getCameraControls?:()=>import('./camera-controls-preference').CameraControlsPreference;
  /** Core KeyPrefs: the player's keys, kept by this browser. */
  onKeyPreferencesChange?:(value:import('./key-bindings').KeyPreferences)=>boolean;
  onCameraControlsChange?:(value:import('./camera-controls-preference').CameraControlsPreference)=>boolean;
  onJournalBubblesEnabledChange?:(enabled:boolean)=>boolean;
  getGraphicsStylePreferences?:()=>GraphicsStylePreferences;
  /** Historical or new models; a display preference, never saved in a World. */
  getAssetSet?:()=>import('../render/asset-set').AssetSet;
  onAssetSetChange?:(value:import('../render/asset-set').AssetSet)=>boolean|Promise<boolean>;
  onGraphicsStylePreferencesChange?:(value:GraphicsStylePreferences)=>boolean|Promise<boolean>;
  getGraphicsStyleMeasurement?:()=>string;
  onMeasureGraphicsStyle?:()=>Promise<void>;
  canMeasureGraphicsStyle?:()=>boolean;
  getUiAutoHide?:()=>{bottom:boolean;notifications:boolean};
  onUiAutoHideChange?:(value:{bottom:boolean;notifications:boolean})=>boolean;
  getUiScale?:()=>number;
  onUiScaleChange?:(scale:number)=>boolean;
  worldCreation?:WorldCreationCallbacks256;
  getWorldCreationPlayer?:()=>WorldCreationPlayer256;
  getMaxSettlements?:()=>SettlementLimit;getMaxSettlementsPending?:()=>boolean;onMaxSettlementsChange?:(value:SettlementLimit)=>Promise<boolean>;
  /** Learning helper (browser knowledge shared by all colonies): on/off and a
   * reset of every notion, as Core's Options → Gameplay. */
  getLearningHelperEnabled?:()=>boolean;onLearningHelperEnabledChange?:(value:boolean)=>boolean;onLearningHelperReset?:()=>boolean;
  /** A one-time learning message (Core TriggeredModal concept), already
   * marked learned when returned; undefined once known. */
  learningNotice?:(id:'max-colonies')=>{title:string;text:string}|undefined;
  getThreatPauseMode?:()=>ThreatPauseMode;getThreatPausePending?:()=>boolean;onThreatPauseModeChange?:(mode:ThreatPauseMode)=>Promise<boolean>;
  /** « Textes de RimWorld » : the player's installed RimWorld texts shown in
   * place of Elsewhere's (src/lore/rimworld-texts.ts). */
  rimWorldTexts?:import('../lore/rimworld-texts').RimWorldTextsController;
  /** Options → « Développeur »: the developer pages this build serves
   * (src/ui/developer-pages.ts, developerPagesForMode). */
  developerPages?:readonly DeveloperPage[];
  /** Options → « Développeur » → « Mode développeur » (src/ui/developer-mode.ts): a browser preference, off by default. */
  developerMode?:{enabled:()=>boolean;set:(enabled:boolean)=>boolean};
  getAutosaveMinutes?:()=>number;
  onAutosaveMinutesChange?:(minutes:number)=>boolean;
  onExport?:()=>Promise<void>;
  onHelp?:()=>void;
  getShadowSettings?: () => ShadowSettings;
  onShadowSettingsChange?: (settings: ShadowSettings) => boolean;
  getAnimationSettings?: () => AnimationSettings;
  onAnimationSettingsChange?: (settings: AnimationSettings) => boolean;
  getUiFont?:()=>UiFontId;
  onUiFontChange?:(font:UiFontId)=>void;
  getDecorOcclusion?:()=>boolean;
  onDecorOcclusionChange?:(enabled:boolean)=>boolean;
  getDesignationMinCellPixels?: () => number;
  getItemLabelMinCellPixels?: () => number;
  onItemLabelMinCellPixelsChange?: (value:number) => boolean;
  onDesignationMinCellPixelsChange?: (value:number) => boolean;
  /** Schema 349: the tutorial's lessons on the creation pages (Core TutorSystem
   * Notify_Event / AllowAction). `allow` returns the refusal message. */
  tutorialLessons?:{begin():void;end():void;notify(tag:string):void;allow(tag:string):string|undefined};
  onStart: (draft: FrontMenuDraft) => Promise<void>;
  onLoad: (key: string) => Promise<void>;
  onResume: () => Promise<void>;
  getTexturesEnabled: () => boolean;
  onTexturesEnabledChange: (enabled: boolean) => boolean | Promise<boolean>;
  getGroundGrassEnabled: () => boolean;
  onGroundGrassEnabledChange: (enabled: boolean) => boolean;
  getDioramaEnabled: () => boolean;
  onDioramaEnabledChange: (enabled: boolean) => boolean;
  getRoomEnabled: () => boolean;
  onRoomEnabledChange: (enabled: boolean) => boolean;
  getLightingSettings: () => LightingSettings;
  onLightingSettingsChange: (settings: LightingSettings) => boolean;
  getSoundEnabled: () => boolean;
  onSoundEnabledChange: (enabled: boolean) => boolean;
  getSoundVolume: () => number;
  onSoundVolumeChange: (volume: number) => boolean;
  onTestSound: () => Promise<void>;
  getMusicEnabled: () => boolean;
  onMusicEnabledChange: (enabled: boolean) => boolean;
  getMusicVolume: () => number;
  onMusicVolumeChange: (volume: number) => boolean;
  getSaves: () => FrontMenuSave[];
  getTestColonies: () => Promise<TestColony[]>;
  onLoadTest: (save: TestColony) => Promise<void>;
  onImport: (file: File) => Promise<void>;
  /** « Importer une sauvegarde RimWorld » (native front only): converts a
   * .rws file off the main thread (src/ui/rimworld-import.ts). */
  startRimWorldImport?: RimWorldImportStarter;
  /** Adopts the converted Elsewhere save exactly like loading a save file. */
  onLoadConverted?: (save: string) => Promise<void>;
}

/** Presentation origin is independent of hasGame: the illustrated title menu
 * can be visited with a suspended colony. */
export type FrontMenuOrigin = 'home' | 'game';

export interface FrontMenu {
  showOptions?(origin?:FrontMenuOrigin):void;
  showHome(hasGame?: boolean): void;
  setHasGame(hasGame: boolean): void;
  showCreation(): void;
  showLoad(origin?:FrontMenuOrigin): void;
  hide(): void;
  isOpen(): boolean;
  isGameOverlay(): boolean;
  setBusy(busy: boolean, message?: string): void;
  showError(message: string): void;
}

type Page = 'home' | 'scenario' | 'story' | 'world' | 'site' | 'pawns' | 'load' | 'tests' | 'options';
type Control = HTMLButtonElement | HTMLInputElement | HTMLSelectElement;

const scenery = `<img class="front-landscape" src="${FRONT_MENU_BACKGROUND_URL}" alt="" aria-hidden="true" decoding="async" fetchpriority="high">`;

function element<K extends keyof HTMLElementTagNameMap>(tag: K, className = '', text?: string): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function atlasMark(className: string, column: number, row: number): HTMLSpanElement {
  const mark = element('span', className);
  mark.setAttribute('aria-hidden', 'true');
  mark.style.backgroundImage = `url('${UI_ATLAS_URL}')`;
  mark.style.backgroundSize = '400% 500%';
  mark.style.backgroundPosition = `${column * 100 / 3}% ${row * 25}%`;
  mark.style.backgroundRepeat = 'no-repeat';
  return mark;
}

function action(label: string, handler: () => void, className = ''): HTMLButtonElement {
  const button = element('button', className, label);
  button.type = 'button';
  button.addEventListener('click', handler);
  return button;
}

function unavailable(label: string, note = 'À venir'): HTMLButtonElement {
  const button = element('button', 'front-unavailable', label);
  button.type = 'button';
  button.disabled = true;
  button.title = `${label} : ${note.toLocaleLowerCase('fr')}`;
  button.append(element('span', 'front-choice-note', note));
  return button;
}

/** Presentation only: the caller owns pause acknowledgements, persistence and world publication. */
export function createFrontMenu(host: HTMLElement, options: FrontMenuOptions): FrontMenu {
  const root = element('section', 'front-menu');
  root.hidden = true;
  root.setAttribute('role', 'dialog');
  root.setAttribute('aria-modal', 'true');
  root.setAttribute('aria-labelledby', 'front-title');
  root.innerHTML = `${scenery}<div class="front-shade" aria-hidden="true"></div>
    <header class="front-top"><span class="front-wordmark">ELSEWHERE</span><span>Un simulateur de colonie</span></header>
    <div class="front-frame">
      <div class="front-heading"><p class="front-eyebrow"></p><h1 id="front-title" tabindex="-1"></h1><ol class="front-steps" aria-label="Étapes de création"></ol></div>
      <div class="front-content"></div>
      <div class="front-feedback"><p class="front-error" role="alert" hidden></p><p class="front-status" role="status" aria-live="polite" hidden></p></div>
      <footer class="front-footer"></footer>
    </div><div class="front-bottom"><span>ELSEWHERE · EN DÉVELOPPEMENT</span><span class="front-pause-note"></span></div>`;
  host.append(root);

  const find = <T extends HTMLElement>(selector: string) => root.querySelector<T>(selector)!;
  const title = find<HTMLHeadingElement>('#front-title');
  const eyebrow = find<HTMLParagraphElement>('.front-eyebrow');
  const steps = find<HTMLOListElement>('.front-steps');
  const content = find<HTMLDivElement>('.front-content');
  const footer = find<HTMLElement>('.front-footer');
  const error = find<HTMLParagraphElement>('.front-error');
  const status = find<HTMLParagraphElement>('.front-status');
  const pauseNote = find<HTMLSpanElement>('.front-pause-note');
  let page: Page = 'home';
  let origin: FrontMenuOrigin = 'home';
  let hasGame = false;
  let busy = false;
  let operationPending = false;
  let previousFocus: HTMLElement | null = null;
  let enabledBeforeBusy: Control[] = [];
  let seed = '';
  const backend=options.worldCreation;
  const worldCreation=backend&&typeof backend.generate==='function'&&typeof backend.confirmSite==='function'&&typeof backend.start==='function'?createWorldCreationFlow256(backend):undefined;
  let worldParameters:WorldDraftParameters={seed:'',settings:defaultWorldCreationSettings(),size:250,season:'auto'};
  let worldGenerationRun=0;
  let selectedTile:number|null=null;
  let teamSeed=0;
  let roster:StartingCandidateDescriptor[]=[];
  let startingNames:StartingNameBank|undefined,preferredNames:readonly string[]|undefined;
  let disposePage:(()=>void)|undefined;
  let disposeDialog:(()=>void)|undefined;
  let pawnsPage:StartingPawnsConfiguration|undefined;
  let difficultyChosen = false;
  let reloadChosen = false;
  /** Schema 646: the three storytellers, every Core difficulty (Custom starts from Rough) and Commitment. */
  let storyChoice:{narrator:'cassandra'|'phoebe'|'randy';difficulty:DifficultyId646;commitment:boolean}={narrator:'cassandra',difficulty:'adventure-story',commitment:false};
  let selectedSave: string | undefined;
  let homeResume: HTMLButtonElement | undefined;
  let homeStart: HTMLButtonElement | undefined;

  function clearError(): void {
    error.hidden = true;
    error.textContent = '';
  }

  function showError(message: string): void {
    error.textContent = message;
    error.hidden = false;
  }

  function setBusy(next: boolean, message = 'Préparation de la colonie…'): void {
    if (next && !busy) {
      enabledBeforeBusy = [...root.querySelectorAll<Control>('button, input, select')].filter(control => !control.disabled);
      for (const control of enabledBeforeBusy) control.disabled = true;
    } else if (!next && busy) {
      for (const control of enabledBeforeBusy) if (control.isConnected) control.disabled = false;
      enabledBeforeBusy = [];
    }
    busy = next;
    content.inert=next;
    pawnsPage?.setBusy(next);
    root.setAttribute('aria-busy', String(busy));
    status.hidden = !busy;
    status.textContent = busy ? message : '';
  }

  async function run(operation: () => Promise<void>, message: string): Promise<void> {
    if (busy || operationPending) return;
    operationPending = true;
    clearError();
    setBusy(true, message);
    try {
      await operation();
    } catch (cause) {
      showError(cause instanceof Error ? cause.message : 'L’opération a échoué. Vos choix et vos sauvegardes sont conservés.');
    } finally {
      operationPending = false;
      setBusy(false);
      if (!root.hidden && !root.contains(document.activeElement)) title.focus();
    }
  }

  function reveal(): void {
    if (root.hidden) previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    root.hidden = false;
    pauseNote.textContent = hasGame ? 'COLONIE EN PAUSE' : '';
  }

  function navigate(next: Page): void {
    if (busy || operationPending) return;
    disposeDialog?.();disposeDialog=undefined;
    disposePage?.();disposePage=undefined;pawnsPage=undefined;
    if((page==='site'&&next==='world')||(['world','site','pawns'].includes(page)&&!['world','site','pawns'].includes(next))){worldCreation?.cancel();selectedTile=null;}
    page = next;
    clearError();
    content.replaceChildren();
    footer.replaceChildren();
    steps.replaceChildren();
    root.dataset.page = page;
    root.dataset.origin = origin;
    eyebrow.textContent = page === 'home' ? 'UNE HISTOIRE À CONSTRUIRE' : page === 'tests' ? 'EXPLORER ET ESSAYER' : page === 'load' ? 'VOS COLONIES' : page === 'options' ? 'PRÉFÉRENCES LOCALES' : 'NOUVELLE PARTIE';
    title.textContent = { home: 'Elsewhere', scenario: 'Choisir un scénario', story: 'Choisir votre narrateur', world:'Créer un monde',site:'Choisir un lieu de départ',pawns:'Créer les personnages',load: 'Charger une partie', tests: 'Colonies de test', options: 'Options' }[page];
    if (page === 'home') renderHome();
    else if (page === 'scenario') renderScenario();
    else if (page === 'story') renderStory();
    else if (page === 'world') renderWorld();
    else if (page === 'site') renderSite();
    else if (page === 'pawns') renderPawns();
    else if (page === 'tests') renderTests();
    else if (page === 'options') renderOptions();
    else renderLoad();
    reveal();
    title.focus({ preventScroll: true });
    content.scrollTop = 0;
  }

  function resumeAction(): HTMLButtonElement {
    return action('Reprendre la colonie', () => {
      if (hasGame) void run(options.onResume, 'Reprise de la colonie…');
    }, 'front-primary');
  }

  function renderHome(): void {
    const intro = element('div', 'front-home-intro');
    intro.append(element('p', '', 'Trois vies. Un nouveau foyer.'), element('p', 'front-home-subtitle', 'À vous d’écrire la suite.'));
    const nav = element('nav', 'front-home-actions');
    nav.setAttribute('aria-label', 'Menu principal');
    homeResume = hasGame ? resumeAction() : undefined;
    if (homeResume) nav.append(homeResume);
    homeStart = action('Nouvelle partie', showCreation, hasGame ? '' : 'front-primary');
    nav.append(homeStart, action('Charger une partie', () => showLoad()));
    if (options.onHelp) nav.append(action('Aide', () => {
      if (busy || operationPending) return;
      options.onHelp?.();
    }));
    const later = element('div', 'front-later');
    later.append(unavailable('Tutoriel'), action('Options', () => navigate('options')), unavailable('Mods'), unavailable('Crédits'));
    nav.append(later);
    content.append(intro, nav);
  }

  function renderOptions(): void {
    const card = element('section', 'front-card front-options');
    if(options.getAutosaveMinutes&&options.onAutosaveMinutesChange){
      card.append(element('h2','','Sauvegardes'));
      const setting=element('label','front-relief front-texture-setting');
      const select=element('select');select.id='front-autosave-minutes';
      for(const minutes of AUTOSAVE_MINUTES){const choice=element('option','',minutes===0?'Désactivée':`${minutes} min`);choice.value=String(minutes);select.append(choice);}
      select.value=String(options.getAutosaveMinutes());
      const text=element('span');text.append(element('strong','','Sauvegarde automatique'),element('span','','Minutes réelles de jeu actif. Trois copies conservées dans ce navigateur.'));
      select.addEventListener('change',()=>{
        clearError();if(!options.onAutosaveMinutesChange!(Number(select.value)))showError('Le choix s’applique maintenant, mais ce navigateur ne peut pas le conserver.');
      });
      setting.append(select,text);card.append(setting);
    }
    if(options.getThreatPauseMode&&options.onThreatPauseModeChange){
      card.append(element('h2','','Jeu'));
      const setting=element('label','front-relief front-texture-setting'),select=element('select'),text=element('span');select.id='front-threat-pause-mode';select.dataset.threatPauseMode='';
      for(const choice of THREAT_PAUSE_CHOICES){const option=element('option','',choice.label);option.value=choice.value;select.append(option);}
      const title=element('strong','','Pause automatique'),description=element('span','','Nouvelles menaces sur les cartes de la partie. La vue actuelle est conservée.'),status=element('span');status.dataset.threatPauseStatus='';status.setAttribute('role','status');
      title.id='front-threat-pause-label';description.id='front-threat-pause-description';select.setAttribute('aria-labelledby',title.id);select.setAttribute('aria-describedby',description.id);
      select.value=options.getThreatPauseMode();select.disabled=options.getThreatPausePending?.()??false;status.textContent=select.disabled?'Application du choix en attente…':'';
      select.addEventListener('change',async()=>{const mode=select.value as ThreatPauseMode;select.value=options.getThreatPauseMode!();select.disabled=true;clearError();
        try{if(!await options.onThreatPauseModeChange!(mode))showError('Le choix s’applique maintenant, mais ce navigateur ne peut pas le conserver pour la prochaine visite.');}
        catch(cause){showError(cause instanceof Error?cause.message:String(cause));}
        finally{select.value=options.getThreatPauseMode!();select.disabled=options.getThreatPausePending?.()??false;}
      });
      text.append(title,description,status);setting.append(select,text);card.append(setting);
    }
    if(options.getMaxSettlements&&options.onMaxSettlementsChange){
      if(!options.getThreatPauseMode)card.append(element('h2','','Jeu'));
      const setting=element('label','front-relief front-texture-setting'),select=element('select'),text=element('span');select.id='front-max-settlements';select.dataset.maxSettlements='';
      for(const value of SETTLEMENT_LIMIT_CHOICES){const option=element('option','',String(value));option.value=String(value);select.append(option);}
      const title=element('strong','','Nombre maximal de colonies'),description=element('span','','Option globale. Les camps ne comptent pas ; diminuer la limite conserve les colonies existantes.'),status=element('span');status.dataset.maxSettlementsStatus='';status.setAttribute('role','status');
      title.id='front-max-settlements-label';description.id='front-max-settlements-description';select.setAttribute('aria-labelledby',title.id);select.setAttribute('aria-describedby',description.id);
      select.value=String(options.getMaxSettlements());select.disabled=options.getMaxSettlementsPending?.()??false;status.textContent=select.disabled?'Application du choix en attente…':'';
      select.addEventListener('change',async()=>{const value=Number(select.value) as SettlementLimit;select.value=String(options.getMaxSettlements!());select.disabled=true;clearError();try{if(!await options.onMaxSettlementsChange!(value))showError('Le choix s’applique maintenant, mais ce navigateur ne peut pas le conserver pour la prochaine visite.');}catch(cause){showError(cause instanceof Error?cause.message:String(cause));}finally{select.value=String(options.getMaxSettlements!());select.disabled=options.getMaxSettlementsPending?.()??false;}});
      text.append(title,description,status);setting.append(select,text);card.append(setting);
    }
    card.append(element('h2', '', 'Affichage'));
    if(options.getGraphicsStylePreferences&&options.onGraphicsStylePreferencesChange){
      const current=()=>normalizeGraphicsStylePreferences(options.getGraphicsStylePreferences!());
      const styleSetting=element('label','front-relief front-texture-setting'),style=element('select'),styleText=element('span');
      style.id='front-graphics-style';style.setAttribute('aria-label','Style graphique');
      for(const [value,label] of [['default','Pastel'],['origami','Gouache']] as const){const entry=element('option','',label);entry.value=value;style.append(entry);}
      styleText.append(element('strong','','Style graphique'),element('span','','Choix visuel conservé dans ce navigateur, indépendant des colonies.'));
      styleSetting.append(style,styleText);card.append(styleSetting);
      const drawingsSetting=element('label','front-relief front-texture-setting'),drawings=element('input'),drawingsText=element('span');
      drawings.type='checkbox';drawings.id='front-personalized-textures';drawings.setAttribute('aria-label','Dessins personnalisés');
      drawingsText.append(element('strong','','Dessins personnalisés'),element('span','','Pelages, coutures et illustrations propres aux modèles, par-dessus la peinture de base ou sur des couleurs unies.'));
      drawingsSetting.append(drawings,drawingsText);card.append(drawingsSetting);
      const controls=element('div','front-origami-settings');controls.setAttribute('role','group');controls.setAttribute('aria-label','Réglages Origami');card.append(controls);
      const sliders:{control:OrigamiStyleControl;slider:HTMLInputElement;output:HTMLOutputElement;setting:HTMLElement}[]=[];let treeRow:HTMLElement|undefined;
      const treeFill=element('input');treeFill.type='checkbox';treeFill.id='front-origami-tree-fill';treeFill.setAttribute('aria-label','Imperfection du remplissage sur les arbres');
      const refresh=()=>{const settings=current();style.value=settings.style;drawings.checked=settings.personalizedTextures;treeFill.checked=settings.treeFillImperfection;const origami=settings.style==='origami',values=activeStyleControls(settings);for(const {control,slider,output,setting} of sliders){setting.hidden=!origami&&!PASTEL_STYLE_CONTROL_KEYS.includes(control.key);slider.value=String(values[control.key]*origamiStyleDisplayScale(control));output.textContent=formatOrigamiStyleValue(control,values[control.key]);}if(treeRow)treeRow.hidden=!origami;};
      const apply=(patch:Partial<GraphicsStylePreferences>,origamiOnly=false)=>{
        if(root.hidden||page!=='options'||busy||operationPending||!card.isConnected)return;
        const settings=current();if(origamiOnly&&settings.style!=='origami')return;
        void run(async()=>{if(!await options.onGraphicsStylePreferencesChange!(normalizeGraphicsStylePreferences({...settings,...patch})))showError('Le choix s’applique maintenant, mais ce navigateur ne peut pas le conserver pour la prochaine visite.');},'Application du style graphique…').finally(refresh);
      };
      // Pastel keeps its own values of the same controls (Gouache's are untouched).
      const applyControl=(key:OrigamiStyleControl['key'],value:number)=>{
        const settings=current();
        if(settings.style==='origami')apply({[key]:value},true);
        else apply({pastel:{...(settings.pastel??DEFAULT_PASTEL_STYLE_CONTROLS),[key]:value}});
      };
      style.addEventListener('change',()=>{if(style.value==='default'||style.value==='origami')apply({style:style.value});else refresh();});
      drawings.addEventListener('change',()=>apply({personalizedTextures:drawings.checked}));
      for(const control of ORIGAMI_STYLE_CONTROLS){
        const {key,label,min,max,step}=control,scale=origamiStyleDisplayScale(control);
        const setting=element('label','front-relief front-texture-setting front-volume-setting'),text=element('span'),slider=element('input'),output=element('output');
        slider.id=`front-origami-${key}`;slider.type='range';slider.min=String(min*scale);slider.max=String(max*scale);slider.step=String(step*scale);slider.setAttribute('aria-label',label);output.setAttribute('for',slider.id);
        text.append(element('strong','',label),output);setting.append(text,slider);controls.append(setting);sliders.push({control,slider,output,setting});
        slider.addEventListener('input',()=>{const value=Number(slider.value);if(Number.isFinite(value))applyControl(key,value/scale);else refresh();});
        if(key==='contourImperfection'){
          const treeSetting=element('label','front-relief front-texture-setting'),treeText=element('span');
          treeText.append(element('strong','','Imperfection du remplissage sur les arbres'),element('span','','Désactivée : toutes les essences d’arbres restent entièrement peintes.'));
          treeSetting.append(treeFill,treeText);controls.append(treeSetting);treeRow=treeSetting;
          treeFill.addEventListener('change',()=>apply({treeFillImperfection:treeFill.checked},true));
        }
      }
      refresh();
    }
    if(options.onMeasureGraphicsStyle){
      const information=element('p','front-small',options.getGraphicsStyleMeasurement?.()||'Mettez la colonie en pause pour mesurer les intervalles, les soumissions CPU, les appels et les triangles. GPU non mesuré.');
      information.id='front-graphics-measurement';information.style.whiteSpace='pre-line';
      const measure=action('Mesurer ce style (5 s)',()=>{
        if(root.hidden||page!=='options'||busy||operationPending||!card.isConnected||!options.canMeasureGraphicsStyle?.())return;
        void run(options.onMeasureGraphicsStyle!,'Mesure du style graphique…').finally(()=>{
          if(root.hidden){const failure=error.hidden?'':error.textContent;navigate('options');if(failure)showError(failure);}
          else if(card.isConnected){information.textContent=options.getGraphicsStyleMeasurement?.()||'Mettez la colonie en pause pour mesurer les intervalles, les soumissions CPU, les appels et les triangles. GPU non mesuré.';measure.disabled=!options.canMeasureGraphicsStyle?.();}
        });
      });
      measure.id='front-graphics-measure';measure.disabled=!options.canMeasureGraphicsStyle?.();
      card.append(element('p','front-small','Le changement de style prépare les ressources avant la mesure. La scène sera affichée pendant une seconde de préparation, puis cinq secondes de mesure.'),information,measure);
    }
    const setting = element('label', 'front-relief front-texture-setting');
    const checkbox = element('input');
    checkbox.type = 'checkbox';
    checkbox.checked = options.getTexturesEnabled();
    checkbox.setAttribute('aria-labelledby', 'front-textures-label');
    checkbox.setAttribute('aria-describedby', 'front-textures-description');
    checkbox.addEventListener('change', () => {
      clearError();
      void Promise.resolve().then(() => options.onTexturesEnabledChange(checkbox.checked)).then(stored => { if (!stored) showError('Le choix s’applique maintenant, mais ce navigateur ne peut pas le conserver pour la prochaine visite.'); }, error => { checkbox.checked=options.getTexturesEnabled();showError(error instanceof Error ? error.message : String(error)); });
    });
    const text = element('span');
    const label = element('strong', '', 'Peinture de base des modèles');
    label.id = 'front-textures-label';
    const description = element('span', '', 'Grain et matière du style choisi, sol, murs et eau. Désactivée : couleurs unies ; les dessins personnalisés restent réglables à part. Choix conservé dans ce navigateur.');
    description.id = 'front-textures-description';
    text.append(label, description);
    setting.append(checkbox, text);
    card.append(setting);
    const grassSetting = element('label', 'front-relief front-texture-setting');
    const grassCheckbox = element('input');
    grassCheckbox.type = 'checkbox';
    grassCheckbox.checked = options.getGroundGrassEnabled();
    grassCheckbox.setAttribute('aria-labelledby', 'front-ground-grass-label');
    grassCheckbox.setAttribute('aria-describedby', 'front-ground-grass-description');
    grassCheckbox.addEventListener('change', () => {
      clearError();
      if (!options.onGroundGrassEnabledChange(grassCheckbox.checked)) showError('Le choix s’applique maintenant, mais ce navigateur ne peut pas le conserver pour la prochaine visite.');
    });
    const grassText = element('span');
    const grassLabel = element('strong', '', 'Tapis d’herbe');
    grassLabel.id = 'front-ground-grass-label';
    const grassDescription = element('span', '', 'Brins décoratifs sur la terre visible. Désactivé : aucun brin ni traitement associé.');
    grassDescription.id = 'front-ground-grass-description';
    grassText.append(grassLabel, grassDescription);
    grassSetting.append(grassCheckbox, grassText);
    card.append(grassSetting);
    const dioramaSetting = element('label', 'front-relief front-texture-setting');
    const dioramaCheckbox = element('input');
    dioramaCheckbox.id = 'front-diorama-enabled';
    dioramaCheckbox.type = 'checkbox';
    dioramaCheckbox.checked = options.getDioramaEnabled();
    dioramaCheckbox.setAttribute('aria-labelledby', 'front-diorama-label');
    dioramaCheckbox.setAttribute('aria-describedby', 'front-diorama-description');
    dioramaCheckbox.addEventListener('change', () => {
      clearError();
      if (!options.onDioramaEnabledChange(dioramaCheckbox.checked)) showError('Le choix s’applique maintenant, mais ce navigateur ne peut pas le conserver pour la prochaine visite.');
    });
    const dioramaText = element('span');
    const dioramaLabel = element('strong', '', 'Diorama en carton');
    dioramaLabel.id = 'front-diorama-label';
    const dioramaDescription = element('span', '', 'Table et boîte en carton autour de la carte. Choix conservé dans ce navigateur.');
    dioramaDescription.id = 'front-diorama-description';
    dioramaText.append(dioramaLabel, dioramaDescription);
    dioramaSetting.append(dioramaCheckbox, dioramaText);
    card.append(dioramaSetting);
    const roomSetting = element('label', 'front-relief front-texture-setting');
    const roomCheckbox = element('input');
    roomCheckbox.id = 'front-room-enabled';
    roomCheckbox.type = 'checkbox';
    roomCheckbox.checked = options.getRoomEnabled();
    roomCheckbox.setAttribute('aria-labelledby', 'front-room-label');
    roomCheckbox.setAttribute('aria-describedby', 'front-room-description');
    roomCheckbox.addEventListener('change', () => {
      clearError();
      if (!options.onRoomEnabledChange(roomCheckbox.checked)) showError('Le choix s’applique maintenant, mais ce navigateur ne peut pas le conserver pour la prochaine visite.');
    });
    const roomText = element('span');
    const roomLabel = element('strong', '', 'Chambre autour de la carte');
    roomLabel.id = 'front-room-label';
    const roomDescription = element('span', '', 'Décor de chambre autour de la carte, indépendant du diorama. Choix conservé dans ce navigateur.');
    roomDescription.id = 'front-room-description';
    roomText.append(roomLabel, roomDescription);
    roomSetting.append(roomCheckbox, roomText);
    card.append(roomSetting);
    const decorSetting=element('label','front-relief front-texture-setting');
    const decorCheckbox=element('input');decorCheckbox.id='front-decor-occlusion-enabled';decorCheckbox.type='checkbox';
    decorCheckbox.checked=options.getDecorOcclusion?.()??true;
    decorCheckbox.setAttribute('aria-labelledby','front-decor-occlusion-label');
    decorCheckbox.setAttribute('aria-describedby','front-decor-occlusion-description');
    decorCheckbox.addEventListener('change',()=>{clearError();if(options.onDecorOcclusionChange&&!options.onDecorOcclusionChange(decorCheckbox.checked))showError('Le choix s’applique maintenant, mais ce navigateur ne peut pas le conserver pour la prochaine visite.');});
    const decorText=element('span'),decorTitle=element('strong','','Masquer le décor devant la carte');decorTitle.id='front-decor-occlusion-label';
    const decorDescription=element('span','','Masque les parties des nuages et suspensions qui passent entre la caméra et le plateau, dans les deux vues.');decorDescription.id='front-decor-occlusion-description';
    decorText.append(decorTitle,decorDescription);decorSetting.append(decorCheckbox,decorText);card.append(decorSetting);
    const lightingSliders: { key: LightingRangeKey; ambient: boolean; slider: HTMLInputElement; output: HTMLOutputElement }[] = [];
    const ambientCheckbox = element('input'); ambientCheckbox.id = 'front-lighting-ambient-enabled'; ambientCheckbox.type = 'checkbox';
    const refreshLighting = () => {
      const settings = parseLightingSettings(options.getLightingSettings());
      ambientCheckbox.checked = settings.ambientEnabled;
      for (const { key, ambient, slider, output } of lightingSliders) {
        slider.value = String(Math.round(settings[key] * 100)); output.textContent = lightingPercentLabel(settings[key]);
        slider.disabled = ambient && !settings.ambientEnabled;
      }
    };
    for (const { key, label, description, min, max, step, ambient } of LIGHTING_CONTROLS) {
      if (key === 'ambient') {
        // The switch heads the ambiance sliders, greyed while it is off.
        const setting = element('label', 'front-relief front-texture-setting'), text = element('span');
        const title = element('strong', '', LIGHTING_AMBIENT_TOGGLE.label); title.id = 'front-lighting-ambient-enabled-label';
        const detail = element('span', '', LIGHTING_AMBIENT_TOGGLE.description); detail.id = 'front-lighting-ambient-enabled-description';
        ambientCheckbox.setAttribute('aria-labelledby', title.id); ambientCheckbox.setAttribute('aria-describedby', detail.id);
        ambientCheckbox.addEventListener('change', () => {
          clearError();
          const stored = options.onLightingSettingsChange({ ...options.getLightingSettings(), ambientEnabled: ambientCheckbox.checked });
          refreshLighting();
          if (!stored) showError('Le choix s’applique maintenant, mais ce navigateur ne peut pas le conserver pour la prochaine visite.');
        });
        text.append(title, detail); setting.append(ambientCheckbox, text); card.append(setting);
      }
      const setting = element('label', 'front-relief front-texture-setting front-volume-setting'), text = element('span');
      const title = element('strong', '', label); title.id = `front-lighting-${key}-label`;
      const detail = element('span', '', description); detail.id = `front-lighting-${key}-description`;
      const output = element('output'); output.id = `front-lighting-${key}-value`;
      const slider = element('input'); slider.id = `front-lighting-${key}`; slider.type = 'range';
      slider.min = String(min); slider.max = String(max); slider.step = String(step);
      slider.setAttribute('aria-labelledby', title.id); slider.setAttribute('aria-describedby', `${detail.id} ${output.id}`);
      lightingSliders.push({ key, ambient, slider, output });
      slider.addEventListener('input', () => {
        clearError();
        const stored = options.onLightingSettingsChange({ ...options.getLightingSettings(), [key]: Number(slider.value) / 100 });
        refreshLighting();
        if (!stored) showError('Le choix s’applique maintenant, mais ce navigateur ne peut pas le conserver pour la prochaine visite.');
      });
      text.append(title, detail, output); setting.append(text, slider); card.append(setting);
    }
    refreshLighting();
    const resetLighting = element('button', 'front-secondary', 'Réinitialiser l’éclairage');
    resetLighting.id = 'front-lighting-reset'; resetLighting.type = 'button';
    resetLighting.addEventListener('click', () => {
      clearError(); const stored = options.onLightingSettingsChange({ ...DEFAULT_LIGHTING_SETTINGS }); refreshLighting();
      if (!stored) showError('Le choix s’applique maintenant, mais ce navigateur ne peut pas le conserver pour la prochaine visite.');
    });
    card.append(resetLighting);
    const iconSetting=element('label','front-relief front-texture-setting front-volume-setting');
    const iconText=element('span');
    const iconLabel=element('strong','','Icônes des ordres');iconLabel.id='front-designation-label';
    const iconDescription=element('span','','Seuil de zoom : 0 les affiche toujours ; sinon elles disparaissent quand une case devient plus petite que ce seuil.');iconDescription.id='front-designation-description';
    const iconOutput=element('output');iconOutput.id='front-designation-value';
    const iconSlider=element('input');iconSlider.id='front-designation-visibility';iconSlider.type='range';iconSlider.min='0';iconSlider.max='96';iconSlider.step='1';
    iconSlider.value=String(designationMinCellPixels(options.getDesignationMinCellPixels?.()));
    iconOutput.textContent=designationVisibilityLabel(Number(iconSlider.value));
    iconSlider.setAttribute('aria-labelledby',iconLabel.id);iconSlider.setAttribute('aria-describedby',`${iconDescription.id} ${iconOutput.id}`);
    iconSlider.addEventListener('input',()=>{
      clearError();const value=designationMinCellPixels(iconSlider.value);
      iconOutput.textContent=designationVisibilityLabel(value);
      if(options.onDesignationMinCellPixelsChange && !options.onDesignationMinCellPixelsChange(value))showError('Le choix s’applique maintenant, mais ce navigateur ne peut pas le conserver pour la prochaine visite.');
    });
    iconText.append(iconLabel,iconDescription,iconOutput);iconSetting.append(iconText,iconSlider);card.append(iconSetting);
    const labelsSetting=element('label','front-relief front-texture-setting front-volume-setting');
    const labelsText=element('span');
    const labelsTitle=element('strong','','Quantités et qualités des objets');labelsTitle.id='front-item-label-label';
    const labelsDescription=element('span','','Seuil de zoom des chiffres et qualités au-dessus des objets. 0 : toujours visibles.');labelsDescription.id='front-item-label-description';
    const labelsOutput=element('output');labelsOutput.id='front-item-label-value';
    const labelsSlider=element('input');labelsSlider.id='front-item-label-visibility';labelsSlider.type='range';labelsSlider.min='0';labelsSlider.max='160';labelsSlider.step='1';
    labelsSlider.value=String(itemLabelMinCellPixels(options.getItemLabelMinCellPixels?.()));labelsOutput.textContent=itemLabelVisibilityLabel(Number(labelsSlider.value));
    labelsSlider.setAttribute('aria-labelledby',labelsTitle.id);labelsSlider.setAttribute('aria-describedby',`${labelsDescription.id} ${labelsOutput.id}`);
    labelsSlider.addEventListener('input',()=>{clearError();const value=itemLabelMinCellPixels(labelsSlider.value);labelsOutput.textContent=itemLabelVisibilityLabel(value);if(options.onItemLabelMinCellPixelsChange&&!options.onItemLabelMinCellPixelsChange(value))showError('Le choix s’applique maintenant, mais ce navigateur ne peut pas le conserver pour la prochaine visite.');});
    labelsText.append(labelsTitle,labelsDescription,labelsOutput);labelsSetting.append(labelsText,labelsSlider);card.append(labelsSetting);
    const fontSetting=element('label','front-relief front-texture-setting');
    const fontText=element('span'),fontTitle=element('strong','','Typographie');fontTitle.id='front-ui-font-label';
    fontText.append(fontTitle,element('span','','Police de toute l’interface. Choix conservé dans ce navigateur.'));
    const fontSelect=element('select');fontSelect.id='front-ui-font';fontSelect.setAttribute('aria-labelledby',fontTitle.id);
    for(const font of UI_FONT_CHOICES){const option=element('option','',font.label);option.value=font.id;fontSelect.append(option);}
    fontSelect.value=options.getUiFont?.()??DEFAULT_UI_FONT;
    fontSelect.addEventListener('change',()=>{clearError();options.onUiFontChange?.(fontSelect.value as UiFontId);});
    fontSetting.append(fontText,fontSelect);card.append(fontSetting);
    if(options.getUiTheme&&options.onUiThemeChange){
      card.append(element('h2','','Couleurs de l’interface'));
      const fields=new Map<'background'|'text',HTMLInputElement>();
      const refresh=()=>{const current=options.getUiTheme!();for(const [key,input]of fields)input.value=current[key];};
      const apply=(patch:Partial<import('../ui3d/ui-theme').UiTheme>)=>{clearError();if(!options.onUiThemeChange!({...options.getUiTheme!(),...patch}))showError('Le choix ne peut pas être conservé par ce navigateur.');refresh();};
      for(const [key,label]of [['background','Fond des fenêtres'],['text','Couleur du texte']] as const){const setting=element('label','front-relief front-texture-setting'),input=element('input'),labelText=element('span');input.type='color';input.id=`front-ui-theme-${key}`;input.setAttribute('aria-label',label);labelText.append(element('strong','',label));input.addEventListener('change',()=>apply({[key]:input.value}));fields.set(key,input);setting.append(labelText,input);card.append(setting);}
      const presets=element('div','front-actions');for(const preset of UI_THEME_PRESETS)presets.append(action(preset.label,()=>apply(preset.theme)));card.append(presets,element('p','front-small','Codes des couleurs : ocre pour les titres, personnes et actions ; vert pour les objets et états favorables ; bleu pour le repos ; orange pour les besoins pressants et la mobilisation ; rouge pour les alertes ; violet pour les valeurs ; encre atténuée pour les informations secondaires.'));refresh();
    }
    if(options.getJournalBubblesEnabled&&options.onJournalBubblesEnabledChange){const setting=element('label','front-relief front-texture-setting'),input=element('input'),copy=element('span');input.type='checkbox';input.checked=options.getJournalBubblesEnabled();input.id='front-journal-bubbles';copy.append(element('strong','','Bulles du journal des colons'),element('span','','Affiche brièvement les nouvelles entrées au-dessus des colons.'));input.addEventListener('change',()=>{clearError();if(!options.onJournalBubblesEnabledChange!(input.checked))showError('Le choix ne peut pas être conservé par ce navigateur.');});setting.append(input,copy);card.append(setting);}
    content.append(card);
    const performanceCard = element('section', 'front-card front-options presentation-settings');
    performanceCard.append(element('h2', '', 'Performances visuelles'));
    const performanceControls = element('div', 'render-performance-settings');
    performanceControls.innerHTML = renderPerformanceLayout('front-');
    performanceCard.append(performanceControls);content.append(performanceCard);
    bindRenderPerformanceControls(performanceControls, 'front-', {
      getShadows: options.getShadowSettings ?? (() => ({...DEFAULT_SHADOW_SETTINGS})),
      setShadows: settings => options.onShadowSettingsChange?.(settings) ?? true,
      getAnimations: options.getAnimationSettings ?? (() => ({...DEFAULT_ANIMATION_SETTINGS})),
      setAnimations: settings => options.onAnimationSettingsChange?.(settings) ?? true,
      onStorageFailure: () => showError('Le choix s’applique maintenant, mais ce navigateur ne peut pas le conserver pour la prochaine visite.'),
    });
    const audioCard = element('section', 'front-card front-options');
    audioCard.append(element('h2', '', 'Son'));
    const soundSetting = element('label', 'front-relief front-texture-setting');
    const soundCheckbox = element('input');
    soundCheckbox.type = 'checkbox';
    soundCheckbox.checked = options.getSoundEnabled();
    soundCheckbox.addEventListener('change', () => {
      clearError();
      if (!options.onSoundEnabledChange(soundCheckbox.checked)) showError('Le choix s’applique maintenant, mais ce navigateur ne peut pas le conserver pour la prochaine visite.');
    });
    const soundText = element('span');
    soundText.append(element('strong', '', 'Effets sonores'), element('span', '', 'Bruitages et ambiances, indépendants de la musique.'));
    soundSetting.append(soundCheckbox, soundText);
    audioCard.append(soundSetting);
    const volumeSetting = element('label', 'front-relief front-texture-setting front-volume-setting');
    const volumeText = element('span');
    volumeText.append(element('strong', '', 'Volume des effets'));
    const volumeSlider = element('input');
    volumeSlider.type = 'range';
    volumeSlider.min = '0'; volumeSlider.max = '100'; volumeSlider.step = '1';
    volumeSlider.value = String(Math.round(options.getSoundVolume() * 100));
    volumeSlider.addEventListener('input', () => {
      clearError();
      if (!options.onSoundVolumeChange(Number(volumeSlider.value) / 100)) showError('Le choix s’applique maintenant, mais ce navigateur ne peut pas le conserver pour la prochaine visite.');
    });
    volumeSetting.append(volumeText, volumeSlider);
    audioCard.append(volumeSetting);
    const testSound = action('Essayer le son', () => {
      if (testSound.disabled) return;
      clearError();
      testSound.disabled = true;
      testResult.textContent = 'Chargement du son d’essai…';
      void options.onTestSound().then(() => {
        testResult.textContent = 'Son d’essai lancé. Vérifiez le volume de votre appareil si vous ne l’entendez pas.';
      }).catch(cause => {
        testResult.textContent = '';
        showError(cause instanceof Error ? cause.message : 'Le son d’essai a échoué.');
      }).finally(() => { if (testSound.isConnected) testSound.disabled = false; });
    });
    testSound.id = 'front-test-sound';
    const testResult = element('p', 'front-small');
    testResult.setAttribute('role', 'status');
    audioCard.append(testSound, testResult);
    const musicSetting = element('label', 'front-relief front-texture-setting');
    const musicCheckbox = element('input');
    musicCheckbox.type = 'checkbox';
    musicCheckbox.id = 'front-music-enabled';
    musicCheckbox.checked = options.getMusicEnabled();
    musicCheckbox.addEventListener('change', () => {
      clearError();
      if (!options.onMusicEnabledChange(musicCheckbox.checked)) showError('Le choix s’applique maintenant, mais ce navigateur ne peut pas le conserver pour la prochaine visite.');
    });
    const musicText = element('span');
    musicText.append(element('strong', '', 'Musique'), element('span', '', 'Compositions instrumentales longues, jouées entre des pauses.'));
    musicSetting.append(musicCheckbox, musicText);
    audioCard.append(musicSetting);
    const musicVolumeSetting = element('label', 'front-relief front-texture-setting front-volume-setting');
    const musicVolumeText = element('span');
    musicVolumeText.append(element('strong', '', 'Volume de la musique'));
    const musicVolumeSlider = element('input');
    musicVolumeSlider.type = 'range';
    musicVolumeSlider.id = 'front-music-volume';
    musicVolumeSlider.min = '0'; musicVolumeSlider.max = '100'; musicVolumeSlider.step = '1';
    musicVolumeSlider.value = String(Math.round(options.getMusicVolume() * 100));
    musicVolumeSlider.addEventListener('input', () => {
      clearError();
      if (!options.onMusicVolumeChange(Number(musicVolumeSlider.value) / 100)) showError('Le choix s’applique maintenant, mais ce navigateur ne peut pas le conserver pour la prochaine visite.');
    });
    musicVolumeSetting.append(musicVolumeText, musicVolumeSlider);
    audioCard.append(musicVolumeSetting);
    content.append(audioCard);
    if (options.developerPages?.length) {
      // Options → « Développeur »: the developer pages of this build (src/ui/developer-pages.ts).
      const developerCard = element('section', 'front-card front-options front-developer');
      developerCard.append(element('h2', '', 'Développeur'), element('p', 'front-small', 'Pages de contrôle du projet. Chacune s’ouvre dans un nouvel onglet, sans quitter la partie.'));
      for (const page of options.developerPages) {
        const entry = element('p', 'front-relief'), link = element('a', '', page.title);
        link.href = developerPageUrl(page); link.target = '_blank'; link.rel = 'noopener';
        entry.append(link, element('span', 'front-small', ` — ${page.description}`));
        developerCard.append(entry);
      }
      content.append(developerCard);
    }
    footer.append(action('Retour', backToMenu, 'front-back'));
  }

  function addNavigation(back: () => void, nextLabel?: string, next?: () => void): void {
    footer.append(action('Retour', back, 'front-back'));
    if (nextLabel && next) footer.append(action(nextLabel, next, 'front-primary front-next'));
  }

  function renderScenario(): void {
    content.innerHTML = `<div class="front-split">
      <div class="front-choice-list" aria-label="Scénarios">
        <button type="button" class="front-scenario-selected" aria-pressed="true"><strong>Atterrissage forcé</strong><span>Trois personnes pour bâtir une colonie.</span><span class="front-tag">Adaptation partielle</span></button>
      </div>
      <article class="front-card front-scenario-detail"><p class="front-kicker">LE DÉPART CLASSIQUE</p><h2>Atterrissage forcé</h2>
        <p>Trois survivants arrivent dans un territoire inconnu. Vos provisions vous laissent le temps de choisir un abri, de vous installer et de préparer les prochaines récoltes.</p>
        <h3>Vos provisions</h3><dl class="front-supplies">
          <div><dt>Bois</dt><dd>300</dd></div><div><dt>Acier</dt><dd>450</dd></div><div><dt>Composants</dt><dd>30</dd></div>
          <div><dt>Rations de survie</dt><dd>50</dd></div><div><dt>Médicaments</dt><dd>30</dd></div><div><dt>Argent</dt><dd>800</dd></div>
          <div><dt>Fusil à verrou</dt><dd>1</dd></div><div><dt>Revolver</dt><dd>1</dd></div><div><dt>Couteau en plastacier</dt><dd>1</dd></div><div><dt>Gilet pare-balles</dt><dd>1</dd></div><div><dt>Pantalon pare-balles</dt><dd>1</dd></div><div><dt>Casque pare-balles en plastacier</dt><dd>1</dd></div>
        </dl><p class="front-small">Trois personnes choisies parmi huit candidats. Chaque personne porte une chemise en tissu. Taille de pierre, Mobilier complexe, Vêtements complexes, Climatisation et Pâte nutritive sont déjà connus.</p>
        <div class="front-limitation"><strong>Une adaptation encore partielle</strong><p>Les survivants, leurs fournitures et un animal de compagnie arrivent en capsules ; des provisions sont dispersées autour. Tout arrive interdit, comme dans le jeu de base : autorisez ce que vous voulez utiliser. Le conteur et une partie du contenu restent incomplets.</p></div>
      </article></div>`;
    const list = find<HTMLDivElement>('.front-choice-list');
    list.append(unavailable('Tribu perdue'), unavailable('Le riche explorateur'), unavailable('Brutalité nue'), unavailable('Personnalisé'),unavailable('Steam Workshop'));
    addNavigation(() => navigate('home'), 'Suivant', () => navigate('story'));
  }

  function radioChoice(group: HTMLFieldSetElement, name: string, label: string, checked: boolean, disabled: boolean, onChange?: () => void): HTMLInputElement {
    const row = element('label', `front-radio${disabled ? ' front-radio-disabled' : ''}`);
    const input = element('input');
    input.type = 'radio';
    input.name = name;
    input.value = label;
    input.checked = checked;
    input.disabled = disabled;
    if (onChange) input.addEventListener('change', onChange);
    row.append(input, element('span', '', label));
    if (disabled) row.append(element('small', '', 'À venir'));
    group.append(row);
    return input;
  }

  function storyRequest646():StoryChoices646 {
    const {narrator,difficulty,commitment}=storyChoice;
    return {...narrator==='cassandra'?{}:{storyteller:narrator},
      ...difficulty!=='adventure-story'||commitment?{choices646:{difficulty,...difficulty==='custom'?{custom:customStartingValues646()}:{},...commitment?{commitment:true as const}:{}}}:{}};
  }
  function renderStory(): void {
    const split = element('div', 'front-story-layout');
    const list=element('div','front-choice-list front-storytellers');list.setAttribute('aria-label','Narrateurs');
    for(const id of ['cassandra','phoebe','randy'] as const){
      const button=action(STORYTELLER_NAMES_646[id],()=>{storyChoice={...storyChoice,narrator:id};navigate('story');},storyChoice.narrator===id?'front-scenario-selected':undefined);
      button.setAttribute('aria-pressed',String(storyChoice.narrator===id));list.append(button);
    }
    const narrator = element('article', 'front-card front-narrator');
    narrator.innerHTML=`<svg class="front-storyteller-illustration" viewBox="0 0 300 310" aria-hidden="true"><path fill="#cde7dc" d="M12 10h276v284H12z"/><path fill="#8faa9c" d="m12 242 42-42 34 29 59-58 71 63 34-25 36 34v51H12z"/><path fill="#554338" d="m95 87 17-42 57-12 43 38-7 80-37 27-68-36z"/><path fill="#e5bf99" d="m118 68 63 4 15 59-39 29-40-23-16-36z"/><path fill="#554338" d="m100 97 23-15 17-21 24 17 33 13-11-37-40-9-33 15z"/><path fill="#775c4d" d="m126 99 11-1 1 8-11 1zm39 1 10 1-1 8-10-1z"/><path fill="#dda691" d="m147 127 18-1-8 8z"/><path fill="#6f8f7b" d="m111 150-37 22-17 100 170 3-13-109-36-19-21 18z"/><path fill="#eee3bc" d="m132 150 21 25 20-27-8 74-30-5z"/><path fill="#e6cdb1" d="m89 224 23-16 34 27-11 16-31-11zm115-3-31-10-15 28 17 13 27-15z"/><path fill="#8d7160" stroke="#3b3e45" stroke-width="4" d="m103 211 50 14 48-9-9 44-42 7-41-17z"/><path fill="#f2e6c9" d="m111 218 40 12 38-6-6 29-33 8-33-15z"/><path fill="none" stroke="#897766" stroke-width="3" d="m150 230 1 29m-29-28 16 6m-15 4 14 6m30-10 12-3m-14 11 12-4"/></svg>`;
    narrator.insertAdjacentHTML('beforeend', `<p class="front-kicker">NARRATEUR</p><h2>Cassandra Classique</h2><span class="front-tag">Introduction partielle</span><p>Une installation, des rencontres et des menaces : Cassandra donne un rythme au début de la colonie.</p><p class="front-small">La suite du narrateur et la variété de ses événements restent incomplètes.</p>`);
    const choices = element('div', 'front-story-choices');
    const difficulty = element('fieldset', 'front-fieldset');
    difficulty.append(element('legend', '', 'Niveau d’aventure'));
    let difficultyInput: HTMLInputElement | undefined;
    for (const id of DIFFICULTY_IDS_646) {
      const input = radioChoice(difficulty, 'front-difficulty', DIFFICULTY_LABELS_646[id], difficultyChosen && storyChoice.difficulty === id, false, () => { difficultyChosen = true; storyChoice={...storyChoice,difficulty:id}; clearError(); });
      if (!difficultyInput || difficultyChosen && storyChoice.difficulty === id) difficultyInput = input;
    }
    const help = element('p', 'front-choice-help', DIFFICULTY_DESCRIPTIONS_646[storyChoice.difficulty]+(storyChoice.difficulty==='custom'?' Ici, les valeurs de Lutte pour la survie ; chaque réglage se change depuis le menu de la partie.':''));
    help.id = 'front-difficulty-help';
    difficultyInput!.setAttribute('aria-describedby', help.id);
    difficulty.append(help);
    const saving = element('fieldset', 'front-fieldset');
    saving.append(element('legend', '', 'Mode de sauvegarde'));
    const reloadInput = radioChoice(saving, 'front-save-mode', 'Rechargeable à tout moment', reloadChosen && !storyChoice.commitment, false, () => { reloadChosen = true; storyChoice={...storyChoice,commitment:false}; clearError(); });
    reloadInput.setAttribute('aria-describedby', 'front-save-help');
    radioChoice(saving, 'front-save-mode', 'Engagement', reloadChosen && storyChoice.commitment, false, () => { reloadChosen = true; storyChoice={...storyChoice,commitment:true}; clearError(); });
    const saveHelp = element('p', 'front-choice-help', 'Rechargeable : sauvegardez et revenez à une partie enregistrée dans ce navigateur. Engagement : une seule sauvegarde, réécrite à chaque fois, sans retour en arrière.');
    saveHelp.id = 'front-save-help';
    saving.append(saveHelp);
    choices.append(difficulty, saving);
    split.append(list,choices,narrator);
    content.append(split);
    addNavigation(() => navigate('scenario'), 'Suivant', () => {
      if (!difficultyChosen || !reloadChosen) {
        showError(!difficultyChosen && !reloadChosen ? 'Choisissez une difficulté et le mode de sauvegarde pour continuer.' : !difficultyChosen ? 'Choisissez un niveau d’aventure pour continuer.' : 'Choisissez le mode de sauvegarde pour continuer.');
        (!difficultyChosen ? difficultyInput : reloadInput)?.focus();
        return;
      }
      navigate('world');
    });
  }

  function renderWorld():void {
    const parameters=createWorldDraftParameters({value:worldParameters,onChange:next=>{worldParameters=next;seed=next.seed;worldCreation?.cancel();selectedTile=null;clearError();},onRandom:()=>randomSiteSeed(),onError:showError});
    content.append(parameters.element);disposePage=parameters.dispose;
    addNavigation(()=>navigate('story'),'Générer',()=>{
      const input=parameters.validate();if(!input||!worldCreation||!options.getWorldCreationPlayer)return;
      let player:WorldCreationPlayer256;try{player=options.getWorldCreationPlayer();}catch(cause){showError(cause instanceof Error?cause.message:'Le scénario de départ est indisponible.');return;}worldParameters=input;selectedTile=null;const mine=++worldGenerationRun;
      clearError();setBusy(true,'Préparation de la planète…');
      const cancel=action('Annuler la génération',()=>{if(mine!==worldGenerationRun)return;worldGenerationRun++;worldCreation.cancel();setBusy(false);navigate('world');});
      cancel.id='front-cancel-world-generation';footer.append(cancel);cancel.focus();
      const progress=(p:WorldCreationProgress256)=>{if(mine!==worldGenerationRun)return;const phases:Record<string,string>={mesh:'Géométrie de la planète',terrain:'Reliefs et biomes',lakes:'Lacs',rivers:'Rivières','ancient-sites':'Sites anciens','foreign-factions':'Factions et implantations','ancient-roads':'Anciennes routes',roads:'Routes','terrain-modifiers':'Particularités du terrain','world-features':'Régions du monde'};status.textContent=`${phases[p.phase]??'Génération du monde'}${p.total?` · ${p.completed} / ${p.total}`:''}…`;};
      void worldCreation.generate({seed:input.seed,settings:input.settings,player},progress).then(async preview=>{
        if(mine!==worldGenerationRun)return;
        teamSeed=preview.geography.surface.generationSeed;
        roster=await worldCreation!.preparePawns({seed:teamSeed,...startingNames?{startingNames}:{},...preferredNames?{preferredNames}:{}});
        if(mine!==worldGenerationRun||root.hidden)return;
        setBusy(false);navigate('site');
      }).catch(cause=>{if(mine!==worldGenerationRun)return;setBusy(false);showError(cause instanceof Error?cause.message:'Le monde n’a pas pu être généré.');}).finally(()=>cancel.remove());
    });
    if(!worldCreation||typeof options.getWorldCreationPlayer!=='function'){footer.querySelector<HTMLButtonElement>('.front-next')!.disabled=true;showError('La préparation du monde n’est pas disponible. Vous pouvez conserver vos paramètres.');}
    const resets=element('div','front-world-resets');resets.append(action('Réinitialiser tout',()=>{try{worldCreation?.cancel();worldParameters={seed:randomSiteSeed(),settings:defaultWorldCreationSettings(),size:250,season:'auto'};seed=worldParameters.seed;selectedTile=null;navigate('world');}catch{showError('La graine aléatoire est indisponible.');}}));footer.insertBefore(resets,footer.lastElementChild);
  }

  function confirmDraft(message:string,accept:()=>void):void {
    disposeDialog?.();
    const dialog=element('dialog','front-world-advanced');dialog.setAttribute('aria-label','Confirmer le départ');
    const previous=document.activeElement;
    const close=()=>{if(dialog.open)dialog.close();dialog.remove();disposeDialog=undefined;if(previous instanceof HTMLElement&&previous.isConnected)previous.focus({preventScroll:true});};
    disposeDialog=close;
    dialog.append(element('p','',message),action('Annuler',close),action('Confirmer',()=>{close();accept();},'front-primary'));
    dialog.addEventListener('keydown',event=>event.stopPropagation());dialog.addEventListener('cancel',event=>{event.preventDefault();close();});content.append(dialog);dialog.showModal();
  }

  function renderSite():void {
    const preview=worldCreation?.preview;if(!preview){navigate('world');return;}
    const configuration=createWorldCreationSite256({preview,choices:{size:worldParameters.size,season:worldParameters.season},selected:selectedTile,onSelected:id=>{selectedTile=id;clearError();const next=footer.querySelector<HTMLButtonElement>('.front-next');if(next)next.disabled=!configuration.canContinue();},onError:showError});
    content.append(configuration.element);disposePage=configuration.dispose;
    addNavigation(()=>{worldCreation!.cancel();navigate('world');},'Suivant',()=>{
      const tile=configuration.validate();if(tile===undefined)return;
      const calendar=worldCreationCalendarFacts262(preview.geography.surface.tiles[tile]!,worldParameters.season);
      confirmDraft(`Confirmer ce lieu de départ · ${worldParameters.size} × ${worldParameters.size} · ${calendar.choice} · ${calendar.date} ?`,()=>{
        // Navigation follows an actual worker ACK; selecting a tile alone
        // never creates a local map or invents a confirmed colony.
        const mine=worldGenerationRun;setBusy(true,'Confirmation du lieu de départ…');
        void worldCreation!.confirmSite(tile,{size:worldParameters.size,season:worldParameters.season}).then(()=>{if(mine!==worldGenerationRun||root.hidden)return;setBusy(false);navigate('pawns');}).catch(cause=>{if(mine!==worldGenerationRun||root.hidden)return;worldCreation!.cancel();selectedTile=null;setBusy(false);navigate('world');showError(cause instanceof Error?cause.message:'Le lieu n’a pas pu être confirmé. Générez le monde à nouveau.');});
      });
    });
    footer.querySelector<HTMLButtonElement>('.front-next')!.disabled=!configuration.canContinue();
  }

  function renderPawns():void {
    if(!worldCreation?.preview||!worldCreation.ticket){navigate('world');return;}
    const configuration=createStartingPawnsConfiguration({seed:teamSeed,roster,readRelations:()=>worldCreation.startingRelations,onReroll:async(rows,serial)=>{
      const mine=worldGenerationRun;setBusy(true,'Préparation du personnage…');
      try{return await worldCreation.rerollPawn(rows,serial);}
      finally{if(mine===worldGenerationRun&&!root.hidden)setBusy(false);}
    },onRosterChange:next=>{roster=next;clearError();},onError:showError});
    content.append(configuration.element);pawnsPage=configuration;disposePage=configuration.dispose;
    addNavigation(()=>navigate('site'),'Démarrer',()=>{
      if(!configuration.validate())return;
      const startingParty=startingOriginalRequestFromRoster256(teamSeed,roster);
      const launch=()=>void run(async()=>{
        const progressBar=element('progress','front-creation-progress');progressBar.setAttribute('aria-label','Préparation de la colonie');progressBar.max=1;progressBar.value=0;
        const cancel=action('Annuler la préparation',()=>{cancel.disabled=true;worldCreation.cancel();status.textContent='Annulation demandée…';progressBar.removeAttribute('value');});cancel.id='front-cancel-local-generation';
        footer.append(progressBar,cancel);cancel.focus();
        try{await worldCreation.start(startingParty,p=>{
          const phases:Record<string,string>={'physical10-220':'Terrain et reliefs',Roads390:'Routes',ScatterShrines750:'Sites anciens',ScatterRuinsSimple750:'Ruines',FindPlayerStartSpot850:'Lieu d’arrivée',ScenParts875:'Personnages et possessions',Plants900:'Végétation',SteamGeysers950:'Geysers',RockChunks970:'Roches et débris',CaveHives1120:'Grottes',Snow1150:'Neige',Animals1200:'Faune',Fog1500:'Exploration',MutatorFinal1600:'Finitions','validated-private-candidate':'Vérification de la colonie'};
          status.textContent=`${phases[p.phase]??'Préparation de la colonie'}…`;progressBar.max=Math.max(1,p.total);progressBar.value=p.completed;
        },storyRequest646());}catch(cause){worldCreation.cancel();selectedTile=null;throw cause;}finally{cancel.remove();progressBar.remove();}
      },'Génération de la carte et préparation de la colonie…').then(()=>{if(!root.hidden&&!worldCreation.ticket){const failure=error.hidden?undefined:error.textContent;navigate('world');showError(failure??'Le monde préparé n’est plus disponible. Générez-le à nouveau.');}});
      const missing=startingPartyMissingWork(teamSeed,startingParty.selected);
      if(missing.length)confirmDraft(`Personne dans cette équipe ne peut assurer : ${missing.map(work=>BACKGROUND_WORK_LABELS[work]).join(', ')}. Commencer malgré ces incapacités ?`,launch);
      else launch();
    });
  }

  function renderLoad(): void {
    let saves: FrontMenuSave[];
    try {
      saves = options.getSaves();
    } catch (cause) {
      saves = [];
      showError(cause instanceof Error ? cause.message : 'Les sauvegardes de ce navigateur ne sont pas accessibles.');
    }
    content.append(element('p', 'front-load-intro', 'Choisissez une sauvegarde, puis confirmez le chargement. La colonie sera ouverte en pause.'));
    const extra = element('div','front-load-actions');
    const file = element('input'); file.type='file'; file.accept='.json,application/json'; file.hidden=true;
    file.addEventListener('change',()=>{const chosen=file.files?.[0];file.value='';if(chosen)void run(()=>options.onImport(chosen),'Vérification du fichier et préparation de la colonie…');});
    extra.append(action('Colonies de test',()=>navigate('tests')),action('Importer un fichier',()=>file.click()),file);
    if(hasGame&&options.onExport)extra.append(action('Exporter la partie actuelle',()=>void run(options.onExport!,'Préparation du fichier de la partie actuelle…')));
    content.append(extra);
    const list = element('fieldset', 'front-save-list');
    list.append(element('legend', 'front-visually-hidden', 'Sauvegardes disponibles'));
    const loadButton = action('Charger', () => {
      if (selectedSave === undefined) return;
      const key = selectedSave;
      void run(() => options.onLoad(key), 'Vérification et chargement de la sauvegarde…');
    }, 'front-primary front-next');
    loadButton.disabled = true;
    selectedSave = undefined;
    for (const save of saves) {
      const row = element('label', `front-save${save.disabled ? ' front-save-disabled' : ''}`);
      const radio = element('input');
      radio.type = 'radio';
      radio.name = 'front-save';
      radio.value = save.key;
      radio.disabled = save.disabled ?? false;
      const text = element('span');
      text.append(element('strong', '', save.label), element('span', '', save.detail));
      if(save.savedAt!==undefined)text.append(element('span','',`${save.kind==='auto'?'Automatique · ':''}${new Date(save.savedAt).toLocaleString('fr-FR')}`));
      if (save.disabled) text.append(element('span', 'front-save-unavailable', 'Indisponible'));
      radio.addEventListener('change', () => { selectedSave = save.key; loadButton.disabled = false; clearError(); });
      row.append(radio, text);
      list.append(row);
    }
    if (saves.length === 0) {
      const empty = element('div', 'front-empty');
      empty.append(atlasMark('front-empty-mark',0,3), element('h2', '', 'Aucune colonie enregistrée'), element('p', '', 'Vos sauvegardes apparaîtront ici après avoir commencé et enregistré une partie.'));
      content.append(empty);
    } else content.append(list);
    addNavigation(backToMenu);
    footer.append(loadButton);
  }

  function renderTests(): void {
    const intro = element('p','front-load-intro','Des colonies prêtes à jouer pour explorer les systèmes et comparer les performances. Chaque chargement ouvre une nouvelle copie en pause.');
    content.append(intro);
    addNavigation(()=>navigate('load'));
    void run(async()=>{
      const saves=await options.getTestColonies();
      const split=element('div','front-test-layout');
      const list=element('fieldset','front-test-list');
      list.append(element('legend','front-visually-hidden','Configurations de test'));
      const detail=element('article','front-card front-test-detail');
      let selected=saves[0]!;
      const describe=(save:TestColony)=>{
        selected=save;
        detail.replaceChildren(element('span','front-tag',save.prepared?'Situation préparée':'Colonie jouée'),element('h2','',save.label),element('p','',save.description));
        const metadata=element('p','front-test-metadata',`${save.colonists} colons · carte ${save.width} × ${save.height}`);
        const focus=element('p','front-test-focus',save.focus.join(' · '));
        const instructions=element('ol','front-test-instructions');
        for(const step of save.steps)instructions.append(element('li','',step));
        detail.append(metadata,focus,element('h3','','À essayer'),instructions,element('p','front-small',save.provenance));
      };
      for(const [index,save] of saves.entries()) {
        const row=element('label','front-save front-test-save'),radio=element('input');
        radio.type='radio';radio.name='test-colony';radio.value=save.id;radio.checked=index===0;
        radio.addEventListener('change',()=>{describe(save);clearError();});
        const text=element('span');text.append(element('strong','',save.label),element('span','',`${save.colonists} colons · ${save.width} × ${save.height}`));
        row.append(radio,text);list.append(row);
      }
      describe(selected);split.append(list,detail);content.append(split);
      content.append(element('p','front-small front-test-preservation','La sauvegarde manuelle reste intacte. Si une colonie est ouverte, elle est conservée dans « Colonie précédente ». Sauvegardez votre progression avant de multiplier les essais.'));
      footer.append(action('Télécharger le fichier',()=>{
        const link=element('a');link.href=testColonyUrl(selected);link.download=selected.filename;link.click();
      },'front-quiet'),action('Charger cette colonie',()=>{void run(()=>options.onLoadTest(selected),'Chargement de la colonie de test…');},'front-primary front-next'));
    },'Chargement du catalogue de test…');
  }

  function showHome(nextHasGame = hasGame): void {
    if (busy || operationPending) return;
    hasGame = nextHasGame;
    origin = 'home';
    navigate('home');
  }

  function setHasGame(next: boolean): void {
    const changed = hasGame !== next;
    hasGame = next;
    pauseNote.textContent = hasGame ? 'COLONIE EN PAUSE' : '';
    if (!changed || page !== 'home') return;
    const nav = content.querySelector('.front-home-actions');
    if (!nav) return;
    const restoreFocus = homeResume === document.activeElement;
    homeResume?.remove();
    homeResume = hasGame ? resumeAction() : undefined;
    if (homeResume) {
      nav.prepend(homeResume);
      if (busy || operationPending) {
        homeResume.disabled = true;
        enabledBeforeBusy.push(homeResume);
      }
    }
    homeStart?.classList.toggle('front-primary', !hasGame);
    if (restoreFocus && !root.hidden) title.focus({ preventScroll: true });
  }

  function showCreation(): void {
    if (busy || operationPending) return;
    origin = 'home';
    difficultyChosen = false;
    reloadChosen = false;
    storyChoice={narrator:'cassandra',difficulty:'adventure-story',commitment:false};
    seed = '';
    worldCreation?.cancel();selectedTile=null;
    try { seed = randomSiteSeed(); } catch { /* Manual entry remains available. */ }
    worldParameters={seed,settings:defaultWorldCreationSettings(),size:250,season:'auto'};
    startingNames=options.rimWorldTexts?.startingNames?.();preferredNames=options.rimWorldTexts?.preferredStartingNames?.();roster=[];
    navigate('scenario');
  }

  function showLoad(nextOrigin: FrontMenuOrigin = 'home'): void {
    if (busy || operationPending) return;
    origin = nextOrigin;
    navigate('load');
  }

  function showOptions(nextOrigin: FrontMenuOrigin = 'home'): void {
    if (busy || operationPending) return;
    origin = nextOrigin;
    navigate('options');
  }

  function backToMenu(): void {
    if (busy || operationPending) return;
    if (origin === 'game') {
      hide();
      options.onReturnToGameMenu?.();
    } else navigate('home');
  }

  function hide(): void {
    worldGenerationRun++;worldCreation?.cancel();if(busy&&!operationPending)setBusy(false);
    disposeDialog?.();disposeDialog=undefined;
    disposePage?.();disposePage=undefined;pawnsPage=undefined;
    root.hidden = true;
    origin = 'home';
    if (previousFocus?.isConnected) previousFocus.focus({ preventScroll: true });
    previousFocus = null;
  }

  root.addEventListener('keydown', event => {
    event.stopPropagation();
    if (event.key === 'Escape') {
      event.preventDefault();
      if (busy || operationPending) return;
      if(page==='pawns')navigate('site');
      else if(page==='site')navigate('world');
      else if(page==='world')navigate('story');
      else if (page === 'story') navigate('scenario');
      else if (page === 'tests') navigate('load');
      else if (page !== 'home') backToMenu();
      else if (hasGame) void run(options.onResume, 'Reprise de la colonie…');
    } else if (event.key === 'Tab') {
      const candidates = [...root.querySelectorAll<HTMLElement>('button:not(:disabled), input:not(:disabled), select:not(:disabled), [tabindex="0"]')].filter(node => node.getClientRects().length > 0);
      const first = candidates[0];
      const last = candidates.at(-1);
      if (!first || !last) {
        event.preventDefault();
        title.focus();
      } else if (event.shiftKey && (document.activeElement === first || document.activeElement === title)) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }
  });
  for (const type of ['keyup', 'pointerdown', 'pointerup', 'click', 'dblclick', 'wheel'] as const) {
    root.addEventListener(type, event => event.stopPropagation());
  }

  return { showHome, setHasGame, showCreation, showOptions, showLoad, hide, isOpen: () => !root.hidden, isGameOverlay:()=>!root.hidden&&origin==='game', setBusy, showError };
}
