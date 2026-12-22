import {SHIP_LAUNCH_REASONS_SCHEMA_565,shipLaunchFailReasons565} from '../sim/ship-launch-reasons-565.ts';
import {isAnimalBedKind440} from '../sim/animal-bed-kinds-440';
import {medicalModel} from '../sim/body-model';
import {immuneDiseaseEpisodes425} from '../sim/immune-diseases-types';
import {ANIMAL_SPECIES} from '../sim/animal-species';
import {itemTitle} from '../lore/lore-text';
import {FUEL_UNIT_TICKS} from '../sim/fuel';
import {podLauncherPort409} from '../sim/transport-pod-content-409';
import {podMass409} from '../sim/transport-pods-409';
import {groupPackedMassGrams258} from '../sim/group-freight-mass-258';
import {travelPackLabel256} from '../ui/group-travel-readers-256';
import {packedBuildingDetail654} from './native-post-extras-654';
import {buildingCard,infoControl} from './native-stat-card';
import {CORE_DRUGS_395,isCoreDrug395} from '../sim/core-drugs-395';
import {captureBedOwners} from '../render/bed-owner-labels';
import {isBookcaseKind383} from '../sim/bookcase-383';
import {isDoubleBedKind} from '../sim/bed-kinds';
import {constructionCostText} from '../ui/construction-material-presentation';
import { IED_COMMON_357,IED_TRAPS_357,iedsUnlocked357,isIedTrapKind357 } from '../sim/ied-traps-357';
import { toolCabinetWorkSpeedOffset355 } from '../sim/tool-cabinet-355';
import {isSchema298OrLater} from '../sim/schema-compatibility-257.ts';
import type { NativeControl, NativeGesture, NativePage, NativeRow, NativeUiActions, NativeUiState } from './native-contract';
import {personalOrderCommands378} from '../ui/order-queue-378';
import type { Cell, Command, Pawn, Structure, World } from '../sim/types';
import type { MedicalRecord } from '../sim/injury-types';
import type { LinkedStorageGroup286 } from '../sim/linked-storage-state-286';
import type { ShipCasketPatient277, ShipCasketCommand277 } from '../sim/ship-casket-state-277';
import type { CryptosleepCommand271 } from '../sim/cryptosleep-state-271';
import { growingCultureChoices, growingCultureHelp } from '../ui/growing-controls';
import { growingPlantLabel291 } from '../sim/forestry-content-291';
import { knownBuilding256, knownPosition256 } from '../ui/exploration-readers-256';
import { buildingLabels } from '../ui/building-labels';
import { targetBuildingPlayerUse263 } from '../sim/world-target-building-263';
import { registeredMapId } from '../sim/world-map-context';
import { normalizeLinkedStorageName286 } from '../sim/linked-storage-plan-286';
import { isShelfKind } from '../sim/shelf-storage';
import {blueprintStorageJob380,blueprintStorageSettings380} from '../sim/blueprint-storage-380';
import {createNativeStorageEditor} from './native-storage-editor';
import {storageFurnitureControlOptions} from '../ui/shelf-inspection';
import { isColonist } from '../sim/affiliation';
import { isBedKind } from '../sim/bed-kinds';
import { footprintCells } from '../sim/definitions';
import { roomRoleTitle } from '../sim/room-role';
import { WorkEnvironmentCache } from '../sim/work-environment';
import { RoomQualityCapture } from '../sim/room-quality';
import { IMPRESSION_LABELS } from '../sim/room-impressiveness';
import { roofKindAt } from '../sim/roof-rules';
import { temperatureAt } from '../sim/temperature';
import { cookingSpot } from '../sim/cooking-bills';
import { stationRecipes } from '../sim/production-recipes';
import { FILTH_DEFINITIONS } from '../sim/filth-rules';
import { backgroundWorkRefusal } from '../sim/colonist-backgrounds';
import { medicalWorkRefusal, pawnBody } from '../sim/health-rules';
import { burialReason, graveAccepts } from '../sim/burial';
import { isBurialContainer256 } from '../sim/ancient-monument-runtime-256';
import { corpseStage } from '../sim/corpses';
import { firefoamManualCapable290, queryFirefoamUseReason290 } from '../sim/firefoam-manual-290';
import { FIREFOAM_CONTENT_290 } from '../sim/firefoam-content-290';
import { cryptosleepActorCapable271, cryptosleepHuman271, cryptosleepLastColonist271, cryptosleepIntent271 } from '../sim/cryptosleep-intent-271';
import { isPlayerCasket271 } from '../sim/cryptosleep-state-271';
import { isShipCasket277 } from '../sim/ship-casket-state-277';
import { shipCasketActorCapable277, shipCasketIntent277 } from '../sim/ship-casket-intent-277';
import { shipCasketOccupantLabel277 } from '../sim/ship-casket-task-277';
import { readShipReactorStart275 } from '../sim/ship-reactor-runtime-275';
import {isShipPartKind298} from '../sim/ship-graph-298';
import {isShipComputerSensorsKind298} from '../sim/ship-computer-sensors-content-298';
import { indexShipParts276, readShipAssembly276 } from '../sim/ship-part-reader-276';
import { animalBody } from '../sim/wildlife-health';
import { animalNutritionMax } from '../sim/animal-life';
import { animalSpecies,type AnimalSpeciesId } from '../sim/animal-species';
import { penAnimalsForVersion,penRegion } from '../sim/animal-pens';
import { adultFoodPerDay,penCapacity,penFood } from '../sim/pen-food';
import { AUTO_CUT_SCHEMA_564, autoCutFixedFilter564, autoCutPlantLabel564, penCutDefault564, windCutDefault564 } from '../sim/auto-cut-564';
import { mechaAssessment } from '../sim/mechanoid-health';
import { ITEM_DEFINITIONS } from '../sim/items';
import { BODY_PARTS } from '../sim/body-definition';
import { INJURY_RULES, HP_UNIT } from '../sim/injury-rules';
import { FLU_UNIT } from '../sim/flu-rules';
import { IMMUNE_DISEASE_UNIT } from '../sim/immune-diseases-rules';
import { FOOD_POISON_UNIT } from '../sim/food-poisoning';
import { ANESTHETIC_UNIT } from '../sim/anesthetic';
import { lungRotRows632 } from '../ui/lung-rot-inspection';
import { prisonBedOwners660 } from '../ui/group-gizmos-660';
import { capturePrisonTopology } from '../sim/prison-space';

type ExtendedState = NativeUiState & { epoch?: number };
type ExtendedActions = NativeUiActions & { readState?: () => NativeUiState; closePage?: () => void };
interface Scope { epoch?: number; mapId: number | undefined; seed: number; width: number; height: number }
interface LinkChoice { id: number; label: string; groupId?: number; stamp: string }
let lastState: ExtendedState, actions: ExtendedActions, pending = false;
const environmentCache = new WorkEnvironmentCache();
const percent = (value: number) => `${(value * 100).toFixed(1).replace('.0', '')} %`;
const row = (id: string, label: string, value?: string, detail?: string): NativeRow => ({ id, label, value, hint: detail });
const now = (): ExtendedState => actions.readState?.() ?? lastState;
const worldNow = (): World => { const world = now().world; if (!world) throw Error('La carte inspectée n’est plus disponible.'); return world; };
const close = () => { actions.closePage?.(); actions.refresh(); };
const scopeOf = (state: ExtendedState): Scope => ({ epoch: state.epoch, mapId: state.world ? registeredMapId(state.world) : undefined, seed: state.world?.seed ?? 0, width: state.world?.width ?? 0, height: state.world?.height ?? 0 });
function assertScope(scope: Scope): World {
  const current = scopeOf(now());
  if (current.epoch !== scope.epoch || current.mapId !== scope.mapId || current.seed !== scope.seed || current.width !== scope.width || current.height !== scope.height) throw Error('La carte a changé. Fermez ce panneau et confirmez le choix dans la vue actuelle.');
  return worldNow();
}
function show(title: string, rows: NativeRow[], controls: NativeControl[] = []): void {
  for (const entry of rows) { if (entry.detail) { entry.hint = [entry.hint, entry.detail].filter(Boolean).join(' · '); delete entry.detail; } if (entry.hint) for (const action of entry.controls ?? []) action.hint = [action.hint, entry.hint].filter(Boolean).join(' · '); }
  actions.showPage({ id: `inspect-special-${title}`, title, modal: true, rows, actions: [...controls, button('special-close', 'Retour', close)], onClose: close, layout: 'inspector', width: 600, height: 430 });
}
function button(id: string, label: string, action: (gesture?:NativeGesture) => unknown, disabled = false, active = false, hint?: string): NativeControl {
  return { id, label, disabled, active, hint: hint ?? label, onActivate: async gesture => {
    if (disabled || pending || now().busy) return;
    pending = true;
    try { await action(gesture); } catch (cause) { show('Choix non appliqué', [row('special-error', cause instanceof Error ? cause.message : String(cause))]); }
    finally { pending = false; actions.refresh(); }
  } };
}
async function send(command: Command): Promise<void> {
  const result = await actions.command(command);
  if (result && typeof result === 'object' && 'ok' in result && result.ok === false) throw Error('reason' in result ? String(result.reason) : 'La commande a été refusée.');
}
async function sendPersonal(world:World,command:Command,gesture?:NativeGesture):Promise<void>{for(const order of personalOrderCommands378(world,command,!!gesture?.shift))await send(order);}
function confirm(title: string, message: string, action: () => Promise<unknown>, extra: NativeRow[] = []): void {
  show(title, [row('special-confirmation', message), ...extra], [button('special-confirm', 'Confirmer', async () => { await action(); close(); })]);
}
/** Building_Bed.SetBedOwnerTypeByInterface: asks before other people lose the
 * beds of the room, for one bed or a group of them. */
export function confirmPrisonBeds660(state: NativeUiState, nativeActions: NativeUiActions, bedIds: readonly number[], enabled: boolean, apply: () => Promise<unknown>): Promise<unknown> | void {
  lastState = state; actions = nativeActions;
  const world = worldNow(), rooms = capturePrisonTopology(world);
  const names = prisonBedOwners660(world, bedIds, enabled, bed => { const room = rooms.at(bed.x, bed.z); return room?.kind === 'space' && !room.touchesMapEdge ? room.id : undefined; });
  if (!names.length) return apply();
  confirm(enabled ? 'Lits de prison' : 'Lits de colons', `${enabled ? 'Tous les lits de la pièce seront réservés aux prisonniers.' : 'Tous les lits de la pièce redeviendront des lits de colons.'} Ces personnes perdront leur lit : ${names.join(', ')}.`, apply);
}
/** ITab_PenAnimals: every species that lives in a pen, in label order. */
function penSpeciesPage(scope: Scope, markerId: number): void {
  const world=assertScope(scope),pen=world.structures.find(s=>s.id===markerId)?.pen;if(!pen)throw Error('Ce marqueur d’enclos n’est plus là.');
  const all=[...penAnimalsForVersion(Number(world.schemaVersion))].sort((a,b)=>animalSpecies(a).label.localeCompare(animalSpecies(b).label,'fr'));
  const set=async (ids:readonly AnimalSpeciesId[],accepted:boolean)=>{
    for(const species of ids){const now=assertScope(scope).structures.find(s=>s.id===markerId)?.pen;if(now&&now.accepted.includes(species)!==accepted)await send({type:'pen-species',markerId,species,accepted});}
    penSpeciesPage(scope,markerId);
  };
  show('Animaux acceptés dans l’enclos',all.map(species=>toggle(`pen-species-${species}`,animalSpecies(species).label,pen.accepted.includes(species),accepted=>set([species],accepted))),[
    button('pen-species-all','Tout accepter',()=>set(all,true),all.every(id=>pen.accepted.includes(id))),button('pen-species-none','Tout refuser',()=>set(all,false),!pen.accepted.length)]);
}
const perDay=(value:number)=>`${value.toLocaleString('fr-FR',{maximumFractionDigits:2})} par jour`;
const PEN_QUADRUMS=['avrimai','juillêt','septobre','décembary'] as const;
/** ITab_PenFood: size, growth, consumption, stock and the animals of an enclosed pen. */
function penFoodRows(scope: Scope, world: World, markerId: number): NativeRow[] {
  const food=penFood(world,markerId);if(!food)return [row('pen-food','Nourriture','Fermez l’enclos pour la calculer')];
  const short=food.consumption>food.growthToday,rows=[row('pen-food-size','Taille',food.size,`${food.soilCells} cases de terre libre.`),
    row('pen-food-growth','Nourriture qui repousse',perDay(food.growthToday)+(short?' · insuffisant':''),`Moyenne de ce que donnent les plantes sauvages de l’enclos. Elle dépend de la saison ; la météo et les bêtes sauvages la font varier. ${PEN_QUADRUMS.map((name,i)=>`${name} : ${food.growthByQuadrum[i]!.toLocaleString('fr-FR',{maximumFractionDigits:2})}`).join(' · ')}.`),
    row('pen-food-consumption','Nourriture consommée',perDay(food.consumption)+(short?' · plus que la repousse':''),'Ce que mangent les animaux présents. Pour les nourrir, agrandissez l’enclos vers de l’herbe ou déposez du foin à l’intérieur.')];
  if(food.stockNutrition>0)rows.push(row('pen-food-stock','Nourriture en réserve',food.stockNutrition.toLocaleString('fr-FR',{maximumFractionDigits:2}),food.stock.map(s=>`${ITEM_DEFINITIONS[s.item].label} × ${s.count} : ${s.nutrition.toLocaleString('fr-FR',{maximumFractionDigits:2})}`).join(' · ')));
  if(food.daysLeft!==undefined)rows.push(row('pen-food-days','Jours avant la fin de la réserve',String(food.daysLeft),'Les animaux mangent plus que ce qui repousse. Ils finiront la réserve, puis mourront de faim.'));
  for(const a of food.animals)rows.push(row(`pen-food-animal-${a.species}`,`${animalSpecies(a.species).label} × ${a.count}`,perDay(a.perDay),`Seule dans l’enclos, cette espèce pourrait compter ${penCapacity(food,a.species)} adultes.`));
  rows.push({id:'pen-food-capacity',label:'Capacité par espèce',controls:[button('pen-food-capacity','Voir…',()=>{
    const current=penFood(assertScope(scope),markerId);if(!current)throw Error('Cet enclos est ouvert.');
    show('Capacité de l’enclos par espèce',[...penAnimalsForVersion(Number(world.schemaVersion))].sort((a,b)=>adultFoodPerDay(b)-adultFoodPerDay(a)).map(species=>
      row(`pen-capacity-${species}`,animalSpecies(species).label,`au plus ${penCapacity(current,species)}`,`${perDay(adultFoodPerDay(species))} pour un adulte, sans autre animal dans l’enclos ni foin apporté.`)));
  })]});
  return rows;
}
function toggle(id: string, label: string, value: boolean, commit: (value: boolean) => Promise<unknown>, disabled = false): NativeRow {
  return { id, label, value: value ? 'Oui' : 'Non', controls: [button(id, value ? 'Désactiver' : 'Activer', () => commit(!value), disabled, value)] };
}
const workers = (world: World) => world.pawns.filter(pawn => isColonist(pawn) && !pawn.prisoner && !pawn.visitor && !['dead', 'downed'].includes(pawn.state));

/** Human-readable presentations for the uncommon conditions formerly exposed
 * as raw component fields. Values retain each condition's actual scale. */
export function nativeClinicalConditionRows(health: MedicalRecord | undefined, suspended = false): NativeRow[] {
  if (!health) return [];
  const rows: NativeRow[] = [], clock = health.tick * 10;
  const episode = (id: string, label: string, state: { severity: number; immunity: number; tend?: { quality: number; expiresAtCore: number }; vomit?: unknown }, unit: number) => {
    rows.push({ ...row(`${id}-severity`, label, `Gravité ${percent(state.severity / unit)} · Immunité ${percent(state.immunity / unit)}`, 'La gravité et l’immunité progressent séparément ; les soins et le repos influencent leur évolution.'), meter: { value: state.severity, max: unit, color: '#b77b68', secondary: { value: state.immunity, max: unit, label: `Immunité ${percent(state.immunity / unit)}`, color: '#89a48b' } } });
    if (state.tend) rows.push(row(`${id}-tend`, 'Derniers soins', `Qualité ${percent(state.tend.quality / 1000)}`, `${Math.max(0, state.tend.expiresAtCore - clock) / 2500} h cliniques restantes${suspended ? ' · Horloge suspendue' : ''}`));
    if (state.vomit) rows.push(row(`${id}-vomit`, 'Épisode de vomissement en cours'));
  };
  if (health.flu) episode('flu', 'Grippe', health.flu, FLU_UNIT);
  if (health.scaria261) rows.push(row('scaria', 'Scaria', health.scaria261.manhunterCore > 0
    ? `Épuisement dans ${(Math.max(0, health.scaria261.manhunterCore + 300_000 - health.tick * 10) / 60_000).toFixed(1)} j`
    : 'Infection déclarée'));
  for (const [kind, shared] of Object.entries(health.immuneDiseases ?? {})) if (shared) for(const [index,state] of immuneDiseaseEpisodes425(shared).entries()) episode(index?`${kind}-${index}`:kind, kind === 'malaria' ? 'Paludisme' : kind === 'plague' ? 'Peste' : kind === 'animal-flu' ? 'Grippe animale' : kind === 'animal-plague' ? 'Peste animale' : kind === 'scaria-infection' ? `Infection de scaria${state.part425?' ('+medicalModel(health).byId[state.part425].label+')':''}` : 'Maladie du sommeil', state, IMMUNE_DISEASE_UNIT);
  for (const [kind, state] of Object.entries(health.parasites306 ?? {})) if (state) {
    const left = state.tend ? Math.max(0, state.tend.expiresAtCore - clock) : 0;
    rows.push(row(`${kind}-cure`, kind === 'gut-worms' ? 'Vers intestinaux' : 'Parasites musculaires', `Guérison ${percent(state.totalTend / 3000)}`, `${kind === 'gut-worms' ? 'Faim deux fois plus rapide' : 'Fatigue deux fois plus rapide, manipulation et déplacement −30 points'} · douleur +20 % · ${left > 0 ? `soin de qualité ${percent(state.tend!.quality / 1000)}, ${(left / 2500).toFixed(1)} h restantes` : 'aucun soin actif'}${suspended ? ' · Horloge suspendue' : ''}`));
  }
  for (const [kind, state] of Object.entries(health.mechanites307 ?? {})) if (state) {
    const left = state.tend ? Math.max(0, state.tend.expiresAtCore - clock) : 0, two = state.severity >= 12_000_000;
    rows.push(row(`${kind}-severity`, kind === 'fibrous-mechanites' ? 'Mécanites fibreuses' : 'Mécanites sensorielles', `Gravité ${percent(state.severity / 24_000_000)}`, `${kind === 'fibrous-mechanites' ? 'Manipulation, déplacement et circulation +50 points' : 'Vue, ouïe et parole +50 points, manipulation +30 points'} · douleur +${two ? 60 : 20} % · fatigue ×${two ? 2 : 1.7} · ${left > 0 ? `soin de qualité ${percent(state.tend!.quality / 1000)}, ${(left / 2500).toFixed(1)} h restantes` : 'aucun soin actif'} · disparition dans ${((state.disappearsAtCore - clock) / 60000).toFixed(1)} jours${suspended ? ' · Horloge suspendue' : ''}`));
  }
  for (const rot of lungRotRows632(health)) rows.push(row(rot.id, rot.label, rot.value, rot.detail + (suspended ? ' · Horloge suspendue' : '')));
  if (health.drugs395) {
    const damage=health.drugs395.chemicalDamage397??0;
    if(damage&1)rows.push(row('chemical-brain','Cerveau','Lésion chimique modérée'));
    if(damage&2)rows.push(row('chemical-left-kidney','Rein gauche','Lésion chimique sévère'));
    if(damage&4)rows.push(row('chemical-right-kidney','Rein droit','Lésion chimique sévère'));
    for (const [item, severity] of Object.entries(health.drugs395.highs ?? {})) {
      if (isCoreDrug395(item)) rows.push(row('high-'+item, 'Sous '+CORE_DRUGS_395[item].label, percent(severity)));
    }
    for (const [chemical, severity] of Object.entries(health.drugs395.tolerance ?? {}))
      rows.push(row('tolerance-'+chemical, 'Tolérance · '+chemical, percent(severity)));
    for (const [chemical, state] of Object.entries(health.drugs395.addictions ?? {}))
      rows.push(row('addiction-'+chemical, (state.need!==null&&state.need<=Math.fround(.01)?'Sevrage':'Dépendance')+' · '+chemical,
        state.need===null?percent(state.severity):percent(state.severity)+' · besoin '+percent(state.need)));
    if ((health.drugs395.overdose??0)>=.5) rows.push(row('drug-overdose','Surdose',percent(health.drugs395.overdose!)));
  }
  if (health.penoxycyline337 && !health.death && health.penoxycyline337.untilCore > clock) rows.push(row('penoxycyline', 'Pénoxycyline', `${Math.round((health.penoxycyline337.untilCore - clock) / 2500)} h`, 'Immunité contre le paludisme, la maladie du sommeil et la peste : bloque les nouvelles infections, ne soigne pas une infection déjà présente.'));
  if (health.foodPoisoning) rows.push(row('food-poisoning', 'Intoxication alimentaire', `Gravité ${percent(health.foodPoisoning.severity / FOOD_POISON_UNIT)}`, health.foodPoisoning.vomit ? 'Vomit' : undefined));
  if (health.toxicBuildup) rows.push(row('toxic-buildup', 'Charge toxique', percent(health.toxicBuildup.severity), health.toxicBuildup.vomit || health.toxicBuildup.vomitRequestedAt !== undefined ? 'Nausée ou vomissement engagé' : undefined));
  if (health.anesthetic) rows.push(row('anesthetic', 'Anesthésie', percent(health.anesthetic.severity / ANESTHETIC_UNIT), suspended ? 'Dissipation suspendue pendant le cryptosommeil' : 'Dissipation selon le temps clinique actif'));
  if(health.ambrosia382?.high)rows.push(row('ambrosia-high','Douceur d’ambroisie',percent(health.ambrosia382.high.severity)));
  if(health.ambrosia382?.tolerance)rows.push(row('ambrosia-tolerance','Tolérance à l’ambroisie',percent(health.ambrosia382.tolerance.severity)));
  if(health.ambrosia382?.addiction){const a=health.ambrosia382.addiction;rows.push(row('ambrosia-addiction',a.need<=Math.fround(.01)?'Sevrage de l’ambroisie':'Dépendance à l’ambroisie',`${percent(a.severity)} · Besoin ${percent(a.need)}`));}
  if (health.alcohol) {
    const alcohol = health.alcohol;
    rows.push(row('alcohol-high', 'Alcoolémie', percent(alcohol.high)), row('alcohol-tolerance', 'Tolérance à l’alcool', percent(alcohol.tolerance)), row('alcohol-hangover', 'Gueule de bois', percent(alcohol.hangover)), row('alcohol-doses', 'Doses aujourd’hui', String(alcohol.dosesToday)));
    if (alcohol.addiction) rows.push(row('alcohol-addiction', 'Dépendance à l’alcool', percent(alcohol.addiction.severity)), row('alcohol-need', 'Besoin chimique', percent(alcohol.addiction.need)));
    if (alcohol.cirrhosis) rows.push(row('cirrhosis', 'Cirrhose du foie'));
    if (alcohol.brainDamage) rows.push(row('alcohol-brain', 'Lésion cérébrale liée à l’alcool'));
    if (alcohol.vomit) rows.push(row('alcohol-vomit', 'Vomissement lié à l’alcool'));
  }
  if (health.sterilized556) rows.push(row('sterilized', 'Stérilisé', 'Corps entier', 'Ne peut plus se reproduire : ni accouplement, ni gestation, ni ponte.'));
  if (health.coveredInFirefoam290) rows.push(row('firefoam-protection', 'Couvert de mousse', `${(health.coveredInFirefoam290.remainingCore / 60).toFixed(1)} s restantes`, suspended ? 'Dossier suspendu' : 'Nouvel allumage empêché'));
  if (health.scaria261) rows.push(row('scaria', 'Scaria', 'Rage pathologique', health.scaria261.manhunterCore > 0 ? `Rage persistante depuis ${((clock - health.scaria261.manhunterCore) / 60000).toFixed(2)} jours cliniques` : 'Aucun début de rage persistante enregistré'));
  for(const c of health.organDecay457??[])rows.push(row('organ-decay-'+c.part,'Dégénérescence · '+BODY_PARTS[c.part].label,percent(c.severity),'Non soignable · Remplacement de l’organe'));
  const ageNames: Record<string, string> = { Carcinoma: 'Carcinome', BadBack: 'Lumbago', Frail: 'Fragilité', Cataract: 'Cataracte', HearingLoss: 'Perte d’audition', Dementia: 'Démence', Alzheimers: 'Maladie d’Alzheimer', Asthma: 'Asthme', HeartArteryBlockage: 'Obstruction d’une artère du cœur', HeartAttack: 'Crise cardiaque' };
  for (const condition of health.animalAgeConditions?.cases ?? []) rows.push(row(`condition-age-${condition.id}`, `${ageNames[condition.kind] ?? condition.kind} · ${condition.part===null?'Corps entier':BODY_PARTS[condition.part].label}`, percent(condition.severity), condition.tend ? `Qualité des soins ${percent(condition.tend.quality)}` : undefined));
  if (health.cryptosleepSickness) rows.push(row('cryptosleep-sickness', 'Mal de cryptosommeil', `${(health.cryptosleepSickness.remainingCore / 2500).toFixed(1)} h cliniques restantes`, health.cryptosleepSickness.vomit ? 'Vomit' : undefined));
  return rows;
}
function heldHumanRows(pawn: Pawn): NativeRow[] {
  const rows = [row('held-identity', pawn.name, pawn.prisoner ? 'Prisonnier · Cryptosommeil' : 'Cryptosommeil'), row('held-needs', 'Besoins suspendus', `Nourriture ${Math.round(pawn.hunger)} % · Repos ${Math.round(pawn.rest)} % · Humeur ${Math.round(pawn.mood)} %`)];
  for (const injury of pawn.health?.injuries ?? []) rows.push(row(`held-injury-${injury.id}`, BODY_PARTS[injury.part].label, `${injury.scar?.pain !== undefined ? 'Cicatrice' : INJURY_RULES[injury.kind].label} · −${(injury.severity / HP_UNIT).toFixed(2)} PV`, injury.tended === undefined ? 'Non soignée' : `Soignée · qualité ${Math.round(injury.tended / 10)} %`));
  for (const missing of pawn.health?.missing ?? []) rows.push(row(`held-missing-${missing.part}`, BODY_PARTS[missing.part].label, 'Partie perdue'));
  rows.push(row('held-consciousness', 'Conscience conservée', percent(pawnBody(pawn).capacities.consciousness)), row('held-moving', 'Mobilité conservée', percent(pawnBody(pawn).capacities.moving)), row('held-manipulation', 'Manipulation conservée', percent(pawnBody(pawn).capacities.manipulation)), ...nativeClinicalConditionRows(pawn.health, true));
  return rows;
}

function environmentRows(state: ExtendedState, cell: Cell): NativeRow[] {
  const world = state.world!; if (!knownPosition256(world, cell)) return [];
  const environment = environmentCache.read(world), room = environment.room(cell), topology = environment.topology.at(cell.x, cell.z), quality = new RoomQualityCapture(world, environment.topology).room(cell), roof = roofKindAt(world, cell.z * world.width + cell.x);
  const rows: NativeRow[] = [row('room-status', topology?.kind === 'solid' ? 'Paroi' : topology?.kind === 'doorway' ? 'Seuil' : topology?.touchesMapEdge ? 'Extérieur ouvert vers le bord de la carte' : room ? 'Pièce' : 'Extérieur', room ? `${room.covered} / ${room.space.cellCount} cases couvertes` : undefined), row('room-role', 'Usage', room ? roomRoleTitle(room.role, room.owners) : 'Extérieur'), row('room-temperature', 'Température', `${temperatureAt(world, cell).toFixed(1)} °C`), row('room-light', 'Lumière', percent(environment.lightAt(cell))), row('room-light-speed', 'Facteur de marche et de travail lié à la lumière', percent(environment.speedAt(cell))), row('room-roof', 'Toit de la case', roof === 'natural-thick' ? 'Naturel épais' : roof === 'natural-thin' ? 'Naturel mince' : roof ? 'Construit' : 'Aucun')];
  if (quality) rows.push(row('room-cleanliness', 'Propreté de la pièce', quality.cleanliness.toFixed(2)), row('room-beauty', 'Beauté de la pièce', quality.beauty.toFixed(2)), row('room-impression', 'Impression', `${quality.impressiveness.toFixed(1)} · ${IMPRESSION_LABELS[quality.stage]}`), row('room-wealth', 'Richesse', quality.wealth.toFixed(1)), row('room-space', 'Espace', quality.space.toFixed(1)));
  const station = world.structures.find(structure => stationRecipes(structure).length > 0 && footprintCells(structure).some(position => position.x === cell.x && position.z === cell.z));
  if (station) { const factors = environment.production(station, cookingSpot(station), false, toolCabinetWorkSpeedOffset355(world, station)); rows.push(row('production-total', 'Facteur de production', percent(factors.total)), row('production-factors', 'Contributions à la production', `Lumière ×${factors.lighting.toFixed(2)} · Extérieur ×${factors.outdoors.toFixed(2)} · Pièce ×${factors.roomRole.toFixed(2)} · Poste ×${factors.station.toFixed(2)}`)); }
  const traces = world.filth?.items.filter(filth => filth.x === cell.x && filth.z === cell.z) ?? [];
  rows.push(row('cell-filth', 'Traces physiques sur la case', traces.map(filth => `${FILTH_DEFINITIONS[filth.kind].label} ×${filth.thickness}`).join(' · ') || 'Aucune'));
  return rows;
}
function environmentPage(scope: Scope, cell: Cell): void {
  const world = assertScope(scope), rows = environmentRows(now(), cell);
  for (const pawn of workers(world)) {
    const reason = medicalWorkRefusal(pawn) ?? backgroundWorkRefusal(pawn, 'clean') ?? (pawn.draft ? 'Colon mobilisé' : !pawn.priorities.clean ? 'Nettoyage désactivé' : undefined);
    rows.push({ id: `clean-with-${pawn.id}`, label: `Nettoyer avec ${pawn.name}`, detail: reason, controls: [button(`clean-room-${pawn.id}`, 'Nettoyer cette pièce', async () => { assertScope(scope); await send({ type: 'clean-room', pawnId: pawn.id, x: cell.x, z: cell.z }); environmentPage(scope, cell); }, !!reason)] });
  }
  rows.push(row('cleaning-guidance', 'Le nettoyage suit le travail physique', undefined, 'Les traces restent présentes jusqu’au travail. Le nettoyage automatique dépend du foyer et des priorités du colon.'));
  show('Environnement et nettoyage', rows);
}

function burialPage(scope: Scope, bodyId: number): void {
  const world = assertScope(scope), body = world.pawns.find(pawn => pawn.id === bodyId); if (!body || body.state !== 'dead') throw Error('La dépouille humaine inspectée n’est plus disponible.');
  const pile = world.piles.find(pile => pile.id === body.body?.pileId), rows: NativeRow[] = [row('burial-body', body.name, body.body?.lostAt !== undefined ? 'Dépouille détruite' : pile?.owner.type === 'grave' ? 'Inhumée' : pile?.owner.type === 'pawn' ? 'Déjà portée' : 'Dépouille sur place', pile?.humanCorpse ? `État : ${corpseStage(pile, world.tick)}` : undefined), row('burial-guidance', 'Une sépulture arrête le renouvellement des pensées de corps vu', undefined, 'Les souvenirs d’un décès ou d’un corps déjà vu persistent jusqu’à leur propre expiration.')];
  for (const pawn of workers(world)) {
    const reason = burialReason(world, pawn, body);
    rows.push({ id: `bury-auto-${pawn.id}`, label: `Porteur : ${pawn.name}`, detail: reason, controls: [button(`bury-auto-${pawn.id}`, 'Sépulture compatible disponible', async gesture => {const current=assertScope(scope); await sendPersonal(current,{ type: 'order-bury', pawnId: pawn.id, bodyPawnId: bodyId },gesture); close(); }, !!reason)] });
    if (!reason) for (const grave of world.structures.filter(grave => isBurialContainer256(grave.kind, world.schemaVersion) && knownBuilding256(world, grave))) {
      const accepted = graveAccepts(world, grave, body, pawn.id);
      rows.push({ id: `bury-${pawn.id}-${grave.id}`, label: `${pawn.name} → ${buildingLabels[grave.kind]} ${grave.id} (${grave.x}, ${grave.z})`, controls: [button(`bury-command-${pawn.id}-${grave.id}`, 'Inhumer ici', async gesture => {const current=assertScope(scope); await sendPersonal(current,{ type: 'order-bury', pawnId: pawn.id, bodyPawnId: bodyId, graveId: grave.id },gesture); close(); }, !accepted)] });
    }
  }
  show('Inhumer la dépouille', rows);
}
function gravePolicyRows(world: World, grave: Structure, scope: Scope): NativeRow[] {
  if (!grave.grave) return [];
  const settings = grave.grave, occupied = settings.corpseId !== undefined, occupant = world.piles.find(pile => pile.id === settings.corpseId)?.humanCorpse;
  const rows: NativeRow[] = [row('grave-occupant', 'Sépulture', occupied ? world.pawns.find(pawn => pawn.id === occupant?.pawnId)?.name ?? 'Occupée' : 'Vide'), toggle('grave-colonists', 'Accepter les colons', settings.colonists, async colonists => { assertScope(scope); await send({ type: 'grave-policy', graveId: grave.id, colonists, strangers: settings.strangers }); }, occupied), toggle('grave-strangers', 'Accepter les étrangers', settings.strangers, async strangers => { assertScope(scope); await send({ type: 'grave-policy', graveId: grave.id, colonists: settings.colonists, strangers }); }, occupied)];
  rows.push({ id: 'grave-assignment', label: 'Attribution de la sépulture', value: world.pawns.find(pawn => pawn.id === settings.assignedPawnId)?.name ?? 'Aucune', controls: [button('grave-unassign', 'Aucune attribution', async () => { assertScope(scope); await send({ type: 'assign-grave', graveId: grave.id, pawnId: null }); }, occupied), ...world.pawns.filter(isColonist).map(pawn => button(`grave-assign-${pawn.id}`, `${pawn.name}${pawn.state === 'dead' ? ' · Décédé' : ''}`, async () => { assertScope(scope); await send({ type: 'assign-grave', graveId: grave.id, pawnId: pawn.id }); }, occupied, settings.assignedPawnId === pawn.id))] });
  return rows;
}
function bedPolicyRows(world: World, bed: Structure, scope: Scope): NativeRow[] {
  if (isAnimalBedKind440(bed.kind)) {
    const occupant = world.wildlife?.animals.find(animal => animal.animalRest?.spotId === bed.id && animal.animalRest.phase === 'sleep'), claimant = world.wildlife?.animals.find(animal => animal.domestic?.bedId === bed.id), carrier = world.pawns.find(pawn => pawn.animalRescue?.spotId === bed.id);
    return [toggle('animal-spot-medical', 'Couchage animal médical', !!bed.medical, async enabled => { assertScope(scope); await send({ type: 'animal-spot-medical', spotId: bed.id, enabled }); }), row('animal-spot-occupant', 'Occupation', occupant ? `${animalSpecies(occupant.species).label} ${occupant.id}` : carrier ? `Secours en cours · ${carrier.name}` : claimant ? `Attribué à ${animalSpecies(claimant.species).label} ${claimant.id}` : 'Disponible')];
  }
  if (!isBedKind(bed.kind)) return [];
  const double = isDoubleBedKind(bed.kind), rows: NativeRow[] = [];
  if (!double) rows.push(toggle('special-medical-bed', 'Usage médical', !!bed.medical, async enabled => { assertScope(scope); await send({ type: 'medical-bed', bedId: bed.id, enabled }); }), toggle('special-prison-bed', 'Réservé aux prisonniers', !!bed.prisoner, async enabled => { assertScope(scope); await confirmPrisonBeds660(now(), actions, [bed.id], enabled, () => send({ type: 'prison-bed', bedId: bed.id, enabled })); }));
  else rows.push(row('double-bed-civil', 'Deux places civiles indépendantes', undefined, 'Usage médical et prisonniers indisponibles. Une attribution automatique dans le lit d’un autre colon est réservée à son partenaire.'));
  const assigned=captureBedOwners(world).get(bed.id)??[];
  if(bed.medical){
    rows.push(row('special-bed-medical-owner','Propriétaire','Aucun — lit médical','Un lit médical accueille les patients sans attribution permanente.'));
    const patient=world.pawns.find(pawn=>pawn.need?.kind==='sleep'&&pawn.need.phase==='sleep'&&pawn.need.bedId===bed.id&&(pawn.state==='sleeping'||pawn.state==='resting'||pawn.state==='downed'));
    if(patient)rows.push(row('special-bed-patient','Patient',patient.name));
  }else if(bed.prisoner){
    rows.push(row('special-bed-prison-owner','Propriétaire',assigned.map(owner=>owner.pawn.name).join(', ')||'Non attribué','Les prisonniers prennent leur lit par les règles de détention ; ce réglage ne permet pas une attribution civile.'));
  }else for (const slot of double ? [0, 1] as const : [undefined]) {
    const current = assigned.find(owner=>slot===undefined||owner.slot===slot)?.pawn, choices = world.pawns.filter(pawn => isColonist(pawn) && pawn.state !== 'dead' && (!double || !pawn.prisoner && !pawn.visitor && !pawn.raid && !pawn.podRescue && !pawn.health?.death));
    const id = `special-bed-assign-${slot ?? 0}`;
    const setOwner = async (value: string) => {
      assertScope(scope);
      const pawnId = value === '' ? null : choices.find(pawn => String(pawn.id) === value)?.id;
      if (pawnId === undefined) throw Error('Cette personne ne peut plus être choisie.');
      await send({ type: 'assign-bed', bedId: bed.id, pawnId, ...(slot === undefined ? {} : { slot }) });
      actions.refresh();
    };
    const label = double ? `Attribuer la place ${slot! + 1}` : 'Attribuer le lit';
    rows.push({ id: `special-bed-slot-${slot ?? 0}`, label, value: current?.name ?? 'Non attribué', controls: [{
      ...button(id, label, () => {}),
      ...(slot !== 1 ? {hotKey: 'Misc4' as const} : {}),
      select: { value: current ? String(current.id) : '', options: [{value: '', label: 'Non attribué'}, ...choices.map(pawn => ({value: String(pawn.id), label: pawn.name}))], onChange: setOwner },
    }] });
  }
  return rows;
}

const linkedGroup = (world: World, shelf: Structure): LinkedStorageGroup286 | undefined => world.linkedStorage286?.groups.find(group => group.id === shelf.shelf?.linked286?.groupId);
const usableShelf = (world: World, shelf: Structure) => isShelfKind(shelf.kind) && !!shelf.shelf && knownBuilding256(world, shelf) && targetBuildingPlayerUse263(world, shelf);
const shelfStamp = (world: World, shelf: Structure) => JSON.stringify([shelf.id, shelf.kind, shelf.x, shelf.z, shelf.orientation, shelf.shelf?.linked286?.groupId ?? null, shelf.shelf?.settings, linkedGroup(world, shelf) ?? null]);
function linkedChoices(world: World, source: Structure): LinkChoice[] {
  const mapId = registeredMapId(world), own = linkedGroup(world, source), independent: LinkChoice[] = [], groups = new Map<number, { shelf: Structure; group: LinkedStorageGroup286 }>();
  for (const shelf of world.structures) {
    if (shelf.id === source.id || !usableShelf(world, shelf)||isBookcaseKind383(shelf.kind)!==isBookcaseKind383(source.kind)) continue;
    const group = linkedGroup(world, shelf);
    if (shelf.shelf?.linked286?.groupId === undefined) independent.push({ id: shelf.id, label: `${buildingLabels[shelf.kind]} ${shelf.id} (${shelf.x}, ${shelf.z}) · Indépendante`, stamp: shelfStamp(world, shelf) });
    else if (group && group.originMapId === mapId && group.id !== own?.id && group.memberIds.includes(shelf.id)) { const prior = groups.get(group.id); if (!prior || shelf.id < prior.shelf.id) groups.set(group.id, { shelf, group }); }
  }
  return [...independent.sort((a, b) => a.id - b.id), ...[...groups.values()].sort((a, b) => a.group.id - b.group.id).map(({ shelf, group }) => ({ id: shelf.id, groupId: group.id, label: `« ${group.name} » · ${group.memberIds.length} membres · Étagère ${shelf.id}`, stamp: shelfStamp(world, shelf) }))];
}
function checkedShelf(scope: Scope, id: number, expected: string): { world: World; shelf: Structure } {
  const world = assertScope(scope), shelf = world.structures.find(shelf => shelf.id === id);
  if (!shelf || !usableShelf(world, shelf) || shelfStamp(world, shelf) !== expected) throw Error('L’étagère, son groupe ou ses réglages ont changé. Actualisez les choix avant de confirmer.');
  return { world, shelf };
}
/** ITab_WindTurbineAutoCut / ITab_PenAutoCut: the plants the building has cut,
 * among the wild plants of its map, and one immediate pass. */
function autoCutPage564(scope: Scope, id: number, owner: 'wind' | 'pen'): void {
  const world = assertScope(scope), building = world.structures.find(s => s.id === id), fixed = autoCutFixedFilter564(world);
  const saved = owner === 'wind' ? building?.wind && (building.wind.allowed562 ?? windCutDefault564(world)) : building?.pen && (building.pen.cut407?.allowed ?? penCutDefault564(world));
  if (!building || !saved) throw Error('Le bâtiment n’est plus disponible.');
  const title = owner === 'wind' ? 'Coupe automatique de l’éolienne' : 'Coupe automatique de l’enclos';
  let allowed = new Set(saved);
  const edit = async (defs: string[], allow: boolean) => {
    assertScope(scope);
    await send(owner === 'wind' ? { type: 'wind-auto-cut-filter', structureId: id, defs, allowed: allow } : { type: 'pen-auto-cut-filter', markerId: id, defs, allowed: allow });
    // The accepted command is the new filter: the page follows it without waiting for the next publication.
    allowed = new Set(allowed); for (const def of defs) if (allow) allowed.add(def); else allowed.delete(def);
    render();
  };
  const render = () => {
    const open = owner === 'pen' && !penRegion(assertScope(scope), id)?.closed;
    const rows = [row('auto-cut-scope', owner === 'wind' ? 'Plantes coupées dans le couloir de vent' : 'Plantes coupées dans l’enclos', `${[...allowed].filter(def => fixed.includes(def)).length} sur ${fixed.length}`, 'Les plantes cultivées dans une zone de culture ou un bac ne sont jamais coupées.')];
    if (open) rows.push(row('auto-cut-open', 'L’enclos n’est pas fermé', 'Aucune coupe tant que la clôture est ouverte'));
    for (const def of fixed) rows.push(toggle(`auto-cut-${def}`, autoCutPlantLabel564(def), allowed.has(def), allow => edit([def], allow)));
    show(title, rows, [
      button('auto-cut-now', 'Couper maintenant', async () => { assertScope(scope); await send(owner === 'wind' ? { type: 'wind-auto-cut-now', structureId: id } : { type: 'pen-auto-cut-now', markerId: id }); }, open, false, 'Désigne tout de suite les plantes choisies, même si la coupe automatique est désactivée.'),
      button('auto-cut-all', 'Tout autoriser', () => edit([...fixed], true), fixed.every(def => allowed.has(def))),
      button('auto-cut-none', 'Tout interdire', () => edit([...fixed], false), !fixed.some(def => allowed.has(def))),
    ]);
  };
  render();
}
function autoCutRow564(scope: Scope, world: World, structure: Structure, owner: 'wind' | 'pen'): NativeRow {
  const fixed = autoCutFixedFilter564(world), allowed = owner === 'wind' ? structure.wind?.allowed562 ?? windCutDefault564(world) : structure.pen?.cut407?.allowed ?? penCutDefault564(world);
  return { id: `special-${owner}-auto-cut-filter564`, label: 'Plantes à couper', value: `${allowed.filter(def => fixed.includes(def)).length} sur ${fixed.length}`, controls: [button(`special-${owner}-auto-cut-filter564`, 'Choisir les plantes', () => autoCutPage564(scope, structure.id, owner), false, false, 'Choisir les plantes coupées automatiquement, ou les faire couper maintenant.')] };
}
function linkedStoragePage(scope: Scope, id: number): void {
  const world = assertScope(scope), shelf = world.structures.find(shelf => shelf.id === id); if (!shelf || !usableShelf(world, shelf)) throw Error('L’étagère installée et contrôlée est indisponible.');
  const group = linkedGroup(world, shelf), sourceStamp = shelfStamp(world, shelf), mapId = registeredMapId(world);
  if (shelf.shelf?.linked286 && (!group || group.originMapId !== mapId || !group.memberIds.includes(id))) throw Error('Le groupe lié confirmé est indisponible.');
  const rows = [row('linked-storage-summary', group ? `« ${group.name} » · Groupe ${group.id}` : 'Réglages indépendants', group ? `${group.memberIds.length} membres au total` : undefined), row('linked-storage-scope', 'Les filtres et la priorité sont communs au groupe', undefined, 'Chaque étagère conserve sa capacité et son contenu. Les membres emballés ou absents de cette vue gardent leur véritable appartenance.')];
  const controls: NativeControl[] = [button('linked-refresh', 'Actualiser les choix', () => linkedStoragePage(scope, id))];
  for (const choice of linkedChoices(world, shelf)) rows.push({ id: `link-choice-${choice.id}`, label: choice.label, controls: [button(`link-to-${choice.id}`, 'Lier les réglages…', () => {
    const message = choice.groupId !== undefined ? `L’étagère ${id} rejoindra ${choice.label}. Les réglages du groupe destination gagnent ; les autres membres de son ancien groupe restent dans leur groupe.` : group ? `Ajouter ${choice.label} au groupe « ${group.name} ». Les réglages actuels de ce groupe gagnent.` : `Créer un groupe pour les étagères ${id} et ${choice.id}. Les réglages actuels de l’étagère ${id} gagnent.`;
    confirm('Confirmer la liaison', message, async () => { const checked = checkedShelf(scope, id, sourceStamp), target = checked.world.structures.find(target => target.id === choice.id); if (!target || !usableShelf(checked.world, target) || shelfStamp(checked.world, target) !== choice.stamp) throw Error('La destination a changé. Actualisez les choix.'); await send({ type: 'shelf-link', structureIds: choice.groupId === undefined ? [id, choice.id] : [choice.id, id] }); });
  })] });
  if (rows.length === 2) rows.push(row('linked-no-choice', 'Aucune autre étagère indépendante ou groupe compatible installé et connu sur cette carte.'));
  if (group) {
    controls.push(button('linked-unlink', 'Délier cette étagère…', () => confirm('Délier cette étagère', `L’étagère ${id} conservera ses réglages effectifs actuels.${group.memberIds.length === 2 ? ' Le groupe de deux sera dissous ; l’autre étagère conservera aussi ces réglages.' : ' Les autres membres resteront liés.'}`, async () => { checkedShelf(scope, id, sourceStamp); await send({ type: 'shelf-unlink', structureId: id }); })));
    let proposed = group.name;
    const renamePage = () => show('Renommer le groupe', [{ id: 'linked-group-name', label: 'Nom du groupe', input: { value: proposed, maxLength: 64, onCommit: value => { proposed = value; renamePage(); } } }], [button('linked-rename-confirm', 'Confirmer', async () => { const name = normalizeLinkedStorageName286(proposed); if (!name) throw Error('Le nom doit contenir de 1 à 64 caractères après retrait des espaces aux extrémités, sans caractère de contrôle.'); checkedShelf(scope, id, sourceStamp); await send({ type: 'shelf-group-rename', structureId: id, name }); close(); })]);
    controls.push(button('linked-rename', 'Renommer le groupe…', renamePage));
  }
  show('Réglages liés des étagères', rows, controls);
}

function ordinaryCasketPage(scope: Scope, casketId: number): void {
  const world = assertScope(scope), casket = world.structures.find(casket => casket.id === casketId); if (!casket || !isPlayerCasket271(casket) || !casket.cryptosleep) throw Error('Le caisson réel n’est plus disponible.');
  const rows = [row('cryptosleep-status', casket.cryptosleep.human ? `Occupant : ${casket.cryptosleep.human.name}` : 'Caisson vide', 'Sans électricité', 'Une autre personne doit se rendre sur place pour ouvrir le caisson.')];
  if (casket.cryptosleep.human) rows.push(...heldHumanRows(casket.cryptosleep.human));
  for (const item of casket.cryptosleep.items) rows.push(row(`held-item-${item.id}`, ITEM_DEFINITIONS[item.item].label, `× ${item.quantity}`));
  for (const item of casket.cryptosleep.packed) rows.push(row(`held-pack-${item.building.id}`, buildingLabels[item.building.kind], 'Emballé · Possession conservée'));
  const apply = async (command: CryptosleepCommand271,gesture?:NativeGesture) => { const current = assertScope(scope), intent = cryptosleepIntent271(current, command); if (!intent.ok) throw Error(intent.reason); await sendPersonal(current,command,gesture); close(); };
  for (const pawn of world.pawns.filter(pawn => cryptosleepActorCapable271(world, pawn))) {
    if (casket.cryptosleep.human) rows.push({ id: `open-casket-${pawn.id}`, label: `${pawn.name} · Ouvrir le caisson`, controls: [button(`open-casket-${pawn.id}`, 'Ordonner l’ouverture', gesture => apply({ type: 'order-open-cryptosleep', pawnId: pawn.id, casketId },gesture))] });
    else {
      rows.push({ id: `enter-casket-${pawn.id}`, label: `${pawn.name} · Entrer`, controls: [button(`enter-casket-${pawn.id}`, 'Entrer en cryptosommeil', gesture => {
        const current = assertScope(scope), last = cryptosleepLastColonist271(current, pawn.id);
        if (last) confirm('Dernier colon libre', `${pawn.name} est le dernier colon libre. Ce caisson exige une autre personne sur place pour être ouvert. Confirmer son entrée ?`, () => apply({ type: 'order-enter-cryptosleep', pawnId: pawn.id, casketId, confirmLastColonist: true },gesture));
        else return apply({ type: 'order-enter-cryptosleep', pawnId: pawn.id, casketId },gesture);
      })] });
      for (const patient of world.pawns.filter(patient => patient.id !== pawn.id && patient.state === 'downed' && cryptosleepHuman271(patient))) rows.push({ id: `carry-casket-${pawn.id}-${patient.id}`, label: `${pawn.name} → ${patient.name}`, controls: [button(`carry-casket-${pawn.id}-${patient.id}`, 'Porter vers le caisson', gesture => apply({ type: 'order-carry-cryptosleep', pawnId: pawn.id, patientId: patient.id, casketId },gesture))] });
    }
  }
  show('Caisson de cryptosommeil', rows);
}
function shipCasketPage(scope: Scope, casketId: number): void {
  const world = assertScope(scope), casket = world.structures.find(casket => casket.id === casketId); if (!casket || !isShipCasket277(casket) || !casket.shipCryptosleep277) throw Error('Le caisson spatial réel n’est plus disponible.');
  const holder = casket.shipCryptosleep277, occupant = holder.occupant, rows = [row('ship-casket-status', occupant ? `Occupant : ${shipCasketOccupantLabel277(occupant)}` : 'Caisson spatial vide', 'Sans alimentation requise · Éjection directe')];
  if (occupant?.kind === 'human') rows.push(...heldHumanRows(occupant.pawn));
  else if (occupant) {
    const body = occupant.kind === 'animal' ? animalBody(occupant.animal) : mechaAssessment(occupant.mech), actor = occupant.kind === 'animal' ? occupant.animal : occupant.mech;
    if (occupant.kind === 'animal') rows.push(row('held-animal-needs', 'Besoins suspendus', `Nourriture ${percent(occupant.animal.food / animalNutritionMax(occupant.animal))} · Repos ${percent(occupant.animal.rest)}`));
    else rows.push(row('held-mechanical-needs', 'Aucun besoin organique', 'État mécanique conservé'));
    rows.push(row('held-consciousness', 'Conscience', percent(body.capacities.consciousness)), row('held-moving', 'Mobilité', percent(body.capacities.moving)), row('held-manipulation', 'Manipulation', percent(body.capacities.manipulation)), row('held-injuries', 'Dossier conservé', `${actor.health?.injuries.length ?? 0} blessures · ${actor.health?.missing.length ?? 0} parties perdues`), ...nativeClinicalConditionRows(actor.health, true));
  }
  for (const item of holder.items) rows.push(row(`spatial-held-item-${item.id}`, ITEM_DEFINITIONS[item.item].label, `× ${item.quantity}`));
  for (const item of holder.packed) rows.push(row(`spatial-held-pack-${item.building.id}`, buildingLabels[item.building.kind], 'Possession conservée'));
  const controls: NativeControl[] = [];
  if (occupant) controls.push(button('ship-casket-eject', 'Éjecter l’occupant', async () => { assertScope(scope); await send({ type: 'eject-ship-casket', casketId }); close(); }));
  else {
    const apply = async (command: Exclude<ShipCasketCommand277, { type: 'eject-ship-casket' }>,gesture?:NativeGesture) => { const current = assertScope(scope), intent = shipCasketIntent277(current, command); if (!intent.ok) throw Error(intent.reason); await sendPersonal(current,command,gesture); close(); };
    const patients: { patient: ShipCasketPatient277; label: string }[] = [...world.pawns.filter(pawn => pawn.state === 'downed').map(pawn => ({ patient: { kind: 'human' as const, id: pawn.id }, label: pawn.name })), ...(world.wildlife?.animals ?? []).filter(animal => animal.state === 'downed').map(animal => ({ patient: { kind: 'animal' as const, id: animal.id }, label: `${animalSpecies(animal.species).label} ${animal.id}` })), ...(world.mechanoids ?? []).filter(mech => mech.state === 'downed').map(mech => ({ patient: { kind: 'mechanical' as const, id: mech.id }, label: `Mécanoïde ${mech.id}` }))];
    for (const pawn of world.pawns.filter(pawn => shipCasketActorCapable277(world, pawn))) {
      rows.push({ id: `enter-spatial-${pawn.id}`, label: `${pawn.name} · Entrer`, controls: [button(`enter-spatial-${pawn.id}`, 'Entrer dans le caisson', gesture => apply({ type: 'order-enter-ship-casket', pawnId: pawn.id, casketId },gesture))] });
      for (const { patient, label } of patients) if (patient.kind !== 'human' || patient.id !== pawn.id) rows.push({ id: `spatial-carry-${pawn.id}-${patient.kind}-${patient.id}`, label: `${pawn.name} → ${label}`, controls: [button(`spatial-carry-${pawn.id}-${patient.kind}-${patient.id}`, 'Porter vers le caisson', gesture => apply({ type: 'order-carry-ship-casket', pawnId: pawn.id, patient, casketId },gesture))] });
    }
  }
  show('Caisson spatial de cryptosommeil', rows, controls);
}
function shipAssemblyPage(scope: Scope, structureId: number): void {
  const world = assertScope(scope), index = indexShipParts276(world.structures, world.width, world.height);
  if (!index.ok) throw Error('L’assemblage physique est indisponible.');
  const report = readShipAssembly276(index.index, structureId); if (!report.ok) throw Error('Les pièces reliées ne peuvent pas être inspectées.');
  const rows = report.requirements.map((requirement, index) => row(`ship-requirement-${index}`, requirement.label, `${requirement.present} / ${requirement.required}`));
  rows.push(row('ship-reactors-running', 'Réacteurs opérationnels', `${report.parts.filter(part => part.kind === 'ship-reactor' && part.source.shipReactor275?.state === 'running').length} / ${report.counts.reactor}`), row('ship-occupied-caskets', 'Caissons spatiaux occupés', `${report.occupiedCaskets} / ${report.counts.casket}`), row('ship-development', isSchema298OrLater(Number(world.schemaVersion))?'Seuls les occupants des caissons reliés partiront.':'Embarquement et lancement restent en développement.'));
  show(`Vaisseau relié · ${report.partIds.length} pièces`, rows);
}

/** Storage settings belong to the selected plan's durable Job ID, not its
 * cell: a cancelled/replaced/completed blueprint can never inherit this draft. */
export function nativeBlueprintStoragePage380(state:NativeUiState,nativeActions:NativeUiActions,jobId:number):NativePage|null {
 const original=state.world,job=original&&blueprintStorageJob380(original,jobId),initial=original&&blueprintStorageSettings380(original,jobId);
 if(!original||!job||!initial||!state.selectedObjects.some(selected=>selected.kind==='job'&&selected.id===jobId))return null;
 const scope=scopeOf(state),identity=JSON.stringify([job.id,job.kind,job.x,job.z,job.orientation,job.footprint]),policy=JSON.stringify(initial);
 const fresh=()=>{
  const next=(nativeActions as ExtendedActions).readState?.()??state,current=scopeOf(next),world=next.world;
  if(!world||current.epoch!==scope.epoch||current.mapId!==scope.mapId||current.seed!==scope.seed||current.width!==scope.width||current.height!==scope.height
   ||!next.selectedObjects.some(selected=>selected.kind==='job'&&selected.id===jobId))throw Error('Le plan sélectionné ou la carte a changé. Rouvrez ses réglages.');
  const target=blueprintStorageJob380(world,jobId),settings=blueprintStorageSettings380(world,jobId);
  if(!target||!settings||JSON.stringify([target.id,target.kind,target.x,target.z,target.orientation,target.footprint])!==identity||JSON.stringify(settings)!==policy)throw Error('Ce plan ou ses réglages ont changé. Rouvrez ses réglages.');
  return world;
 };
 return createNativeStorageEditor({id:`blueprint-storage-${jobId}`,title:`${buildingLabels[job.kind as import('../sim/shelf-storage').ShelfKind]} · Stockage`,initial,
  fixedAllows:storageFurnitureControlOptions(job.kind).fixedAllows,show:page=>nativeActions.showPage(page),
  onBack:()=>{(nativeActions as ExtendedActions).closePage?.();nativeActions.refresh();},
  onApply:async settings=>{
   fresh();const result=await nativeActions.command({type:'blueprint-storage-policy',jobId,settings});
   if(result&&typeof result==='object'&&'ok'in result&&result.ok===false)throw Error('reason'in result?String(result.reason):'Les réglages ont été refusés.');
  }});
}

/** Extra native controls for genuinely present owners. Opening a chooser never
 * issues a command, advances a clock, changes a World or creates an occupant. */
function podLoadPage409(scope:Scope,podId:number,page=0):void {
  const world=assertScope(scope),pod=world.structures.find(s=>s.id===podId&&s.kind==='transport-pod');
  if(!pod)throw Error('La capsule a disparu.');
  const near=(a:{x:number;z:number},b:{x:number;z:number})=>Math.abs(a.x-b.x)<=1&&Math.abs(a.z-b.z)<=1;
  const people=workers(world),queued=world.podLoadOrders410??[];
  const passengerIds=new Set(queued.filter(l=>l.kind==='human').map(l=>l.id));
  const itemIds=new Set(queued.filter(l=>l.kind==='item').map(l=>l.id));
  const animalIds=new Set(queued.filter(l=>l.kind==='animal').map(l=>l.id));
  const localQueue=queued.filter(l=>l.podId===podId);
  const rows:NativeRow[]=people.filter(p=>!passengerIds.has(p.id)).map(p=>({id:`pod-board-${p.id}`,label:p.name,
    controls:[button(`pod-board-${p.id}`,'Embarquer',async()=>{
      assertScope(scope);
      await send({type:'pod-queue410',podId,target:{kind:'human',id:p.id}});
      podLoadPage409(scope,podId);
    })]}));
  if(world.schemaVersion>=421)for(const animal of world.wildlife?.animals??[]){
    if(!animal.domestic||animal.domestic.slaughter||animal.state==='dead'||animal.traderCarrier390||animalIds.has(animal.id))continue;
    rows.push({id:`pod-animal-${animal.id}`,label:animalSpecies(animal.species).label,
      controls:[button(`pod-animal-${animal.id}`,'Charger l’animal',async()=>{
        assertScope(scope);
        await send({type:'pod-queue410',podId,target:{kind:'animal',id:animal.id}});
        podLoadPage409(scope,podId);
      })]});
  }
  const piles=world.piles.filter(p=>p.owner.type==='ground'&&!itemIds.has(p.id)&&!p.forbidden&&!p.apparel?.forbidden
    &&p.kind!=='corpse'&&p.kind!=='mech-corpse'&&p.kind!=='plant'&&p.kind!=='unfinished');
  const pages=Math.max(1,Math.ceil(piles.length/30));page=Math.min(page,pages-1);
  for(const pile of piles.slice(page*30,page*30+30)){
    rows.push({id:`pod-item-${pile.id}`,label:itemTitle(pile.item,ITEM_DEFINITIONS[pile.item].label),value:`× ${pile.quantity}`,
      controls:[button(`pod-item-${pile.id}`,'Charger la pile',async()=>{
        assertScope(scope);await send({type:'pod-queue410',podId,target:{kind:'item',id:pile.id}});
        podLoadPage409(scope,podId,page);
      })]});
  }
  // Schema 654: packed buildings, with their material, quality, mass and card.
  const packIds=new Set(queued.filter(l=>l.kind==='packed654').map(l=>l.id));
  if(world.schemaVersion>=654)for(const pack of world.packed){
    if(pack.owner.type!=='ground'||pack.forbidden514||packIds.has(pack.building.id))continue;
    const id=pack.building.id,label=travelPackLabel256(pack),grams=groupPackedMassGrams258(pack,world.schemaVersion);
    rows.push({id:`pod-pack-${id}`,label,detail:packedBuildingDetail654(pack.building,grams,world.schemaVersion)||undefined,
      controls:[button(`pod-pack-${id}`,'Charger le meuble emballé',async()=>{
        assertScope(scope);await send({type:'pod-queue410',podId,target:{kind:'packed654',id}});
        podLoadPage409(scope,podId,page);
      },grams===undefined),infoControl(`pod-pack-${id}`,label,actions,()=>buildingCard({...pack.building},world))]});
  }
  for(const a of world.wildlife?.animals??[]){
    const p=a.domestic&&near(a,pod)?people.find(p=>near(p,a)&&near(p,pod)):undefined;
    if(!p)continue;
    rows.push({id:`pod-animal-${a.id}`,label:ANIMAL_SPECIES[a.species].label,
      controls:[button(`pod-animal-${a.id}`,'Embarquer l’animal',async()=>{
        assertScope(scope);await send({type:'pod-load409',podId,pawnId:p.id,target:{kind:'animal',id:a.id}});
        podLoadPage409(scope,podId);
      })]});
  }
  if(pages>1)rows.push({id:'pod-pages',label:'Piles',value:`${page+1} / ${pages}`,controls:[
    button('pod-prev','Précédent',()=>podLoadPage409(scope,podId,Math.max(0,page-1))),
    button('pod-next','Suivant',()=>podLoadPage409(scope,podId,page+1))]});
  if(localQueue.length)rows.unshift({id:'pod-pending',label:'Chargements en attente',value:String(localQueue.length),controls:[
    button('pod-cancel-load','Annuler la liste',async()=>{await send({type:'pod-cancel-load410',podId});podLoadPage409(scope,podId,page);})]});
  if(!rows.length)rows.push(row('pod-contacts-empty','Aucune personne ni pile disponible.'));
  show('Charger la capsule',rows);
}

export function nativeSpecialRows(state: NativeUiState, nativeActions: NativeUiActions): NativeRow[] {
  lastState = state; actions = nativeActions; const world = state.world; if (!world) return [];
  const scope = scopeOf(state), selected = state.selectedObjects[0], pawn = world.pawns.find(pawn => pawn.id === state.selectedPawnIds[0]), structure = selected?.kind === 'structure' ? world.structures.find(structure => structure.id === selected.id) : undefined;
  const cell = pawn ?? state.selectedCell ?? structure, rows: NativeRow[] = [];
  if(structure?.kind==='pod-launcher'&&structure.fuel){
    const port=podLauncherPort409(structure),fuel=structure.fuel.ticks/FUEL_UNIT_TICKS;
    rows.push(row('pod-launcher-fuel','Chimiocarburant',`${Math.round(fuel*100)/100} / 150`));
    if(!world.structures.some(s=>s.kind==='transport-pod'&&s.x===port.x&&s.z===port.z)){
      rows.push({id:'pod-build',label:'Port du lanceur',controls:[button('pod-build','Construire une capsule',()=>send({
        type:'designate',kind:'transport-pod',x:port.x,z:port.z}))]});
    }
  }
  if(structure?.kind==='transport-pod'){
    const contents=structure.podContents409,grams=contents?podMass409(contents,world.schemaVersion):0;
    rows.push({id:'pod-contents',label:'Chargement',value:`${(grams??0)/1000} / 150 kg`,...contents?.packed654?{detail:contents.packed654.map(travelPackLabel256).join(', ')}:{},
      controls:[button('pod-load','Charger…',()=>podLoadPage409(scope,structure.id)),
        button('pod-unload','Décharger',()=>send({type:'pod-unload409',podId:structure.id}),!contents),
        button('pod-world','Choisir la destination…',()=>nativeActions.panel('world'),!contents)]});
  }
  if(selected?.kind==='job'&&blueprintStorageJob380(world,selected.id))rows.push({id:'special-blueprint-storage',label:'Stockage du plan',controls:[button('special-blueprint-storage','Régler le stockage…',()=>{const page=nativeBlueprintStoragePage380(now(),actions,selected.id);if(page)actions.showPage(page);})]});
  if(structure?.kind==='comms-console'&&isSchema298OrLater(Number(world.schemaVersion))&&actions.openFactionComms298)rows.push({id:'special-faction-comms298',label:'Communications de faction',controls:[button('special-faction-comms298','Appeler une faction…',()=>actions.openFactionComms298?.(structure.id))]});
  if(pawn?.visitor&&actions.openVisitorTrade) rows.push({id:'special-visitor-trade',label:'Échanges avec les visiteurs',controls:[button('special-visitor-trade','Ouvrir le commerce',()=>actions.openVisitorTrade?.())]});
  if (cell && (!pawn || pawn.state !== 'dead') && knownPosition256(world, cell)) rows.push({ id: 'special-environment', label: 'Pièce et hygiène', controls: [button('special-environment', 'Environnement et nettoyage', () => environmentPage(scope, { x: cell.x, z: cell.z }))] });
  const pile = selected?.kind === 'pile' ? world.piles.find(pile => pile.id === selected.id) : undefined;
  const body = pawn?.state === 'dead' ? pawn : pile?.humanCorpse ? world.pawns.find(pawn => pawn.id === pile.humanCorpse!.pawnId) : undefined;
  if (body) rows.push({ id: 'special-burial', label: `Dépouille de ${body.name}`, controls: [button('special-burial', 'Inhumer…', () => burialPage(scope, body.id))] });
  const growing = selected?.kind === 'growing' ? world.growingZones.find(zone => zone.id === selected.id)
    : structure?.kind === 'hydroponics-basin' && knownBuilding256(world,structure) && targetBuildingPlayerUse263(world,structure) ? world.growingZones.find(zone => zone.basinId === structure.id) : undefined;
  if (growing) {
    const zone = growing, choices = growingCultureChoices(zone, world);
    const choosePlant = (plant:typeof zone.plant) => button(`crop-${plant}`, growingPlantLabel291(plant), async () => {
      const current = assertScope(scope).growingZones.find(current => current.id === zone.id);
      if (!current) throw Error('La zone a disparu.');
      await send({ type: 'growing-policy', zoneId: current.id, plant, allowSow: current.allowSow, allowCut: current.allowCut });
    }, false, zone.plant === plant, growingCultureHelp(plant, world));
    const choice = button('special-crop-select', growingPlantLabel291(zone.plant), () => {}, false, false, growingCultureHelp(zone.plant, world));
    if(zone.plant==='strawberry')choice.icon='resource-strawberry';
    if(zone.plant==='daylily')choice.icon='resource-daylily';
    choice.select = { value: zone.plant, options: choices.map(plant => ({value:plant,label:growingPlantLabel291(plant),hint:growingCultureHelp(plant,world)})), onChange:async value => {
      const plant = choices.find(plant => plant === value); if (plant) await choosePlant(plant).onActivate();
    } };
    rows.push({ id:'special-crop-species',label:zone.basinId===undefined?'Culture':'Culture hydroponique',value:growingPlantLabel291(zone.plant),compact:true,presentation:'plain',hint:growingCultureHelp(zone.plant,world),controls:[choice] });
    if (selected?.kind !== 'growing') {
      rows.push(row('special-crop-size','Surface de culture',`${zone.cells.length} cases`));
      for (const [field,label] of [['allowSow','Autoriser les semis'],['allowCut','Couper les plantes indésirables']] as const) rows.push(toggle(`special-crop-${field}`,label,zone[field],async enabled=>{
        const current=assertScope(scope).growingZones.find(current=>current.id===zone.id);if(!current)throw Error('La zone a disparu.');
        await send({type:'growing-policy',zoneId:current.id,allowSow:field==='allowSow'?enabled:current.allowSow,allowCut:field==='allowCut'?enabled:current.allowCut});
      }));
    }
    if (zone.basinId !== undefined) rows.push(row('special-crop-basin-care','Bac hydroponique','Fertilité 280 % · 70 W en continu','Sans alimentation : nouveaux semis suspendus et plantes qui dépérissent. Prévoir une lumière horticole sous toit et une température adaptée. Retirer le bac détruit ses plantes.'));
  }
  const reactorStartRow = (rootId: number) => { const structure = { id: rootId }; return { id: 'special-reactor-start', label: 'Démarrer les réacteurs reliés', controls: [button('special-reactor-start', 'Démarrer…', () => { const current = assertScope(scope), plan = readShipReactorStart275(current, structure.id); if (!plan.ok) throw Error(plan.reason); const ids = [...plan.reactorIds]; confirm('Démarrer le réacteur stellaire', `${ids.length} réacteur(s) relié(s) vont commencer un démarrage de quatorze jours. Le signal attirera des attaques sur cette carte. Préparez les défenses avant de commencer.`, async () => { const fresh = assertScope(scope), next = readShipReactorStart275(fresh, structure.id); if (!next.ok || next.reactorIds.length !== ids.length || next.reactorIds.some((id, index) => id !== ids[index])) throw Error('Les réacteurs reliés ont changé. Confirmez à nouveau leur démarrage.'); await send({ type: 'ship-reactor-start', reactorId: structure.id, reactorIds: ids }); }); })] }; };
  if (!structure || !knownBuilding256(world, structure)) return rows;
  if (isShipPartKind298(structure.kind) && world.schemaVersion >= 276) rows.push({ id: 'special-ship-assembly', label: 'Assemblage du vaisseau', controls: [button('special-ship-assembly', 'Inspecter les pièces reliées', () => shipAssemblyPage(scope, structure.id))] });
  if(isShipComputerSensorsKind298(structure.kind))rows.push(row('special-ship-fixed','Pièce de vaisseau fixe','2 × 2 · terrain lourd · extérieur sans toit'),row('special-ship-transmitter','Réseau électrique','Transmet le courant · aucune consommation propre'));
  if (!targetBuildingPlayerUse263(world, structure)) return rows;
  // Schema 565: the computer core also offers the startup (ShipUtility.ShipStartupGizmos).
  if(structure.kind==='ship-computer'&&world.schemaVersion>=565&&readShipReactorStart275(world,structure.id).ok)rows.push(reactorStartRow(structure.id));
  if(isSchema298OrLater(Number(world.schemaVersion))&&structure.kind==='ship-computer'&&actions.launchShip298){
    // Schema 565: disabled with the first of ShipUtility.LaunchFailReasons.
    const reason=world.schemaVersion>=SHIP_LAUNCH_REASONS_SCHEMA_565?shipLaunchFailReasons565(world,structure.id)[0]:undefined;
    rows.push({id:'special-ship-launch298',label:'Départ du vaisseau',controls:[{...button('special-ship-launch298','Lancer…',()=>{assertScope(scope);actions.launchShip298?.(structure.id);},reason!==undefined,false,reason),...reason!==undefined?{disabledReason:reason}:{},icon:'rocket'}]});
  }
  if (structure.kind === 'comms-console' && actions.openOrbitalTrade) rows.push({id:'special-orbital-trade',label:'Communications orbitales',controls:[button('special-orbital-trade','Appeler un vaisseau',()=>actions.openOrbitalTrade?.(structure.id))]});
  if (structure.wind && world.schemaVersion >= AUTO_CUT_SCHEMA_564) rows.push(autoCutRow564(scope, world, structure, 'wind'));
  if (structure.kind === 'pen-marker') {
    const region=penRegion(world,structure.id);
    rows.push(row('pen-region',structure.pen?.name407??'Enclos',!region?'Région indisponible':!region.closed?'Périmètre ouvert':!region.accessible?`Fermé · ${region.cells.size} cases · portillon accessible requis`:`Fermé et accessible · ${region.cells.size} cases`));
    if(world.schemaVersion>=407&&structure.pen){
      rows.push({id:'pen-name407',label:'Nom de l’enclos',input:{value:structure.pen.name407??'Enclos',maxLength:80,onCommit:async name=>{
        assertScope(scope);await send({type:'pen-rename',markerId:structure.id,name:name.trim()});
      }}});
      rows.push(toggle('pen-auto-cut407','Coupe automatique',!!structure.pen.cut407?.enabled,async enabled=>{
        assertScope(scope);await send({type:'pen-auto-cut',markerId:structure.id,enabled});
      }));
      if(world.schemaVersion>=AUTO_CUT_SCHEMA_564)rows.push(autoCutRow564(scope,world,structure,'pen'));
    }
    const kept=structure.pen?.accepted??[],all=penAnimalsForVersion(Number(world.schemaVersion));
    rows.push({id:'pen-species',label:'Animaux acceptés',value:kept.length===all.length?'Toutes les espèces':kept.length?kept.map(id=>animalSpecies(id).label).join(', '):'Aucune espèce',controls:[button('pen-species','Choisir…',()=>penSpeciesPage(scope,structure.id))]});
    rows.push(...penFoodRows(scope,world,structure.id));
  }
  if (isIedTrapKind357(structure.kind)) {
    const facts=IED_TRAPS_357[structure.kind],wick=structure.iedWick357;
    rows.push(row('ied-trap-effect','Explosion',`${facts.damage==='bomb'?'Bombe (50 dégâts)':'Flammes et incendie'} · rayon ${IED_COMMON_357.radius.toLocaleString('fr-FR')} cases`,'Se déclenche au contact d’un intrus ou sous une balle ; 0,5 % par entrée pour un colon. Détruit par l’explosion, sans récupération.'));
    if(wick)rows.push(row('ied-trap-wick','Mèche','Allumée · explosion imminente'));
    if(iedsUnlocked357(world))rows.push(toggle('spike-trap-auto-rebuild','Reconstruire automatiquement le piège',!!structure.spikeTrap?.autoRebuild,async on=>{assertScope(scope);await send({type:'spike-trap-auto-rebuild',structureId:structure.id,on});}),row('ied-trap-rebuild-cost','Après explosion',`Nouveau plan, livraison de ${IED_COMMON_357.shellCount} ${facts.shell==='shell-incendiary'?'obus incendiaires':'obus explosifs'} et construction complète.`));
  }
  // Schema 630: Building_Crate shows what it holds once its contents are known; AncientFuelNode warns of its blast.
  if(structure.kind==='ancient-hermetic-crate'&&structure.crate630){
    const held=structure.crate630;
    rows.push(row('ancient-crate-contents','Contenu',held.items.length?held.contentsKnown?held.items.map(i=>`${ITEM_DEFINITIONS[i.item].label} × ${i.quantity}`).join(', '):'Contenu inconnu · à ouvrir':'Vide','Un colon l’ouvre en 100 ticks de Core, au contact de n’importe quel côté libre ; le contenu tombe à côté.'));
  }
  if(structure.kind==='ancient-fuel-node'){
    rows.push(row('ancient-fuel-effect','Explosion','Flammes et flaques de carburant · rayon 6,9 cases','S’enflamme au premier coup qui ne le détruit pas (mèche de 480 ticks de Core) ; un coup qui le détruit le fait exploser aussitôt.'));
    if(structure.fuelWick630)rows.push(row('ancient-fuel-wick','Mèche','Allumée · explosion imminente'));
  }
  if (structure.kind === 'spike-trap') rows.push(toggle('spike-trap-auto-rebuild','Reconstruire automatiquement le piège',!!structure.spikeTrap?.autoRebuild,async on=>{assertScope(scope);await send({type:'spike-trap-auto-rebuild',structureId:structure.id,on});}),row('spike-trap-rebuild-cost','Après déclenchement',`Nouveau plan, livraison de ${constructionCostText(structure)} et construction complète.`,'Les alliés conservent un risque d’accident.'));
  if(structure.kind==='flower-pot'&&structure.flower&&world.schemaVersion>=441){
    const flower=structure.flower;
    rows.push({id:'flower-pot-plant',label:'Fleur à semer',controls:[{...button('flower-pot-plant',flower.selectedSpecies==='rose'?'Rosier':'Hémérocalle',()=>{}),select:{value:flower.selectedSpecies??'daylily',options:[{value:'daylily',label:'Hémérocalle'},{value:'rose',label:'Rosier'}],onChange:async value=>{assertScope(scope);if(value==='daylily'||value==='rose')await send({type:'flower-pot-plant',structureId:structure.id,species:value});}}}]});
    rows.push(row('flower-pot-lived','Plante actuelle',flower.plant?(flower.plant.species==='rose'?'Rosier · beauté 14 · vie 7,5 jours':'Hémérocalle · beauté 18 · vie 4,5 jours'):'Pot vide'));
  }
  rows.push(...bedPolicyRows(world, structure, scope));
  if (isBurialContainer256(structure.kind, world.schemaVersion)) rows.push(...gravePolicyRows(world, structure, scope));
  if (structure.shelf && world.schemaVersion >= 286) rows.push({ id: 'special-linked-storage', label: 'Réglages liés des étagères', controls: [button('special-linked-storage', 'Lier, délier ou renommer…', () => linkedStoragePage(scope, structure.id))] });
  if (structure.kind === 'firefoam-popper' && structure.firefoam290) {
    const foam = structure.firefoam290;
    rows.push(row('firefoam-spec', 'Diffuseur de mousse', `Détection ${FIREFOAM_CONTENT_290.detectRadius} cases · Effet ${FIREFOAM_CONTENT_290.effectRadius} cases`, 'Le déclenchement consomme le dispositif. La reconstruction suit les matériaux, l’accès et le travail réellement disponibles.'), toggle('firefoam-rebuild', 'Reconstruire automatiquement après déclenchement', foam.autoRebuild, async on => { assertScope(scope); await send({ type: 'firefoam-auto-rebuild', structureId: structure.id, on }); }));
    if (foam.wick) rows.push(row('firefoam-wick', 'Déclenchement engagé', `${(Math.max(0, foam.wick.endCore - world.tick * 10) / 60).toFixed(1)} s restantes`));
    else rows.push({ id: 'firefoam-manual', label: 'Déclenchement manuel', controls: [button('firefoam-manual', 'Choisir le colon…', () => {
      const current = assertScope(scope), choices = current.pawns.filter(pawn => firefoamManualCapable290(pawn, current.tick));
      show('Déclencher le diffuseur de mousse', choices.map(pawn => ({ id: `foam-actor-${pawn.id}`, label: pawn.name, controls: [button(`foam-use-${pawn.id}`, 'Déclencher sur place', async gesture => { const fresh = assertScope(scope), reason = queryFirefoamUseReason290(fresh, pawn.id, structure.id); if (reason) throw Error(reason); await sendPersonal(fresh,{ type: 'firefoam-trigger', pawnId: pawn.id, structureId: structure.id },gesture); close(); })] })));
    })] });
  }
  if(structure.kind==='foam-turret'&&structure.foamTurret406){
    const state=structure.foamTurret406;
    rows.push(row('foam-turret-state','Tourelle à mousse',state.burst?'Projection en cours':state.cooldown?`Repressurisation · ${Math.ceil(state.cooldown/60)} s`:'Prête'),
      {id:'foam-turret-activate',label:'Activation sur place',controls:[button('foam-turret-activate','Choisir le colon…',()=>{
        const current=assertScope(scope),choices=current.pawns.filter(pawn=>firefoamManualCapable290(pawn,current.tick));
        show('Activer la tourelle à mousse',choices.map(pawn=>({id:`foam-actor-${pawn.id}`,label:pawn.name,controls:[button(`foam-use-${pawn.id}`,'Activer sur place',async gesture=>{
          const fresh=assertScope(scope),reason=queryFirefoamUseReason290(fresh,pawn.id,structure.id);if(reason)throw Error(reason);
          await sendPersonal(fresh,{type:'firefoam-trigger',pawnId:pawn.id,structureId:structure.id},gesture);close();
        })]})));
      })]});
  }
  if (isPlayerCasket271(structure)) rows.push({ id: 'special-cryptosleep', label: 'Cryptosommeil', controls: [button('special-cryptosleep', 'Occupant et ordres…', () => ordinaryCasketPage(scope, structure.id))] });
  if (isShipCasket277(structure)) rows.push({ id: 'special-ship-casket', label: 'Caisson spatial', controls: [button('special-ship-casket', 'Occupant, embarquement et éjection…', () => shipCasketPage(scope, structure.id))] });
  if (structure.kind === 'ship-reactor') {
    const reactor = structure.shipReactor275;
    rows.push(row('special-reactor-status', 'Réacteur stellaire', reactor?.state === 'running' ? 'Opérationnel · 1 000 W disponibles' : reactor?.state === 'starting' ? `Démarrage · ${(Math.max(0, reactor.endCore - world.tick * 10) / 60000).toFixed(1)} jours restants · Signal attirant les attaques` : 'En veille · Démarrage manuel · 1 000 W disponibles'));
    if (!reactor) rows.push(reactorStartRow(structure.id));
  }
  return rows;
}
