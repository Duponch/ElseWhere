import { AREA_REVEALED_MIN_659 } from '../../sim/notices-659.ts';
import { MESSAGE_LIFE_SECONDS_659 } from '../../sim/messages-659.ts';
import { taleRule659, UNUSED_VOLATILE_LIMIT_659 } from '../../sim/tales-659.ts';
import { TALE_TEXTS_659 } from '../../sim/tale-texts-659.ts';
import { CORE_TALES_407 } from '../../sim/history-core-defs-407.ts';
import type { RuleDomain } from '../rules-types.ts';
import {tailoringTemperatureFactor} from '../../sim/crafting-quality';
import { at, code, DAY, days, formatNumber, pinned, rule, sim, table } from '../rules-helpers.ts';
import { TICKS_PER_DAY, TICKS_PER_SECOND } from '../../sim/types.ts';
import { CORE_TICKS_PER_SECOND } from '../../bridge/clock-rate.ts';
import { TICKS_PER_YEAR } from '../../sim/site-climate.ts';
import { INITIAL_CALENDAR_YEAR_256 } from '../../sim/initial-calendar-256.ts';
import { SCHEDULE_ASSIGNMENTS, defaultSchedule } from '../../sim/schedule.ts';
import { SUSTAINED_TICKS_660, WORK_ORDER_GIVERS_660 } from '../../sim/work-order-state-660.ts';
import { BED_REST_PER_TICK, GROUND_REST_PER_TICK, HUNGER_PER_TICK, REST_PER_TICK, restFallFactor } from '../../sim/human-need-rates.ts';
import { adultHungerFactor } from '../../sim/items.ts';

import { RECREATION_DURATION, RECREATION_GAIN, RECREATION_KINDS, recreationMood } from '../../sim/recreation-rules.ts';
import { COLONY_EXPECTATIONS } from '../../sim/expectations.ts';
import { JOY_TABLES_354 } from '../../sim/joy-tables-354.ts';
import { BASIC_NEED_SOON_618, GO_FOR_WALK_618, GRAVE_ROOM_CURVE_618, GRAVE_WEIGHT_618, SKYGAZE_618, VISIT_GRAVE_618, WALK_PATH_618 } from '../../sim/joy-outdoors-618.ts';
import { joyQualityFactor366 } from '../../sim/view-art-366.ts';
import { SNOWMAN_623 } from '../../sim/snowman-623.ts';
import { HUMAN_COMFY_MAX_343, HUMAN_COMFY_MIN_343 } from '../../sim/first-days-memories-343.ts';
import { ROOM_SIZE_INITIAL_345 } from '../../sim/room-size-need-345.ts';
import { MOOD_BASE, MOOD_FALL_PER_HOUR, MOOD_RISE_PER_HOUR, MOOD_THOUGHTS_FOR_RULES } from '../../sim/mood.ts';
import { BREAK_MTB_DAYS, CATHARSIS_DURATION } from '../../sim/mental-state.ts';
import { MENTAL_CRISIS_CATALOG } from '../../sim/mental-catalog.ts';
import { MOOD_POOL_MEMORIES_350 } from '../../sim/mood-pool-memories-350.ts';
import { PSYCHIC_STAGES_350 } from '../../sim/mood-pool-350.ts';
import { DEATH_THOUGHT_RULES } from '../../sim/death-thoughts-rules.ts';
import { GUILTY_DURATION_613 } from '../../sim/guilt-613.ts';
import { DEATH_CHANCE_BANISHED_TO_DIE_616 } from '../../sim/caravan-banish-616.ts';
import { INSPIRATIONS_360, INSPIRATION_DURATION_360, INSPIRATION_MIN_MOOD_360, INSPIRATION_MTB_DAYS_AT_MAX_360, INSPIRATION_MTB_DAYS_AT_MIN_360 } from '../../sim/inspirations-360.ts';
import { TRAITS } from '../../sim/traits.ts';
import { XP_SCALE, xpRequired } from '../../sim/skills.ts';
import { BACKGROUND_SKILL_IDS, BACKGROUND_WORK_LABELS } from '../../sim/colonist-backgrounds.ts';
import { RIM_WORK_GIVER_TABLE, RIM_WORK_TYPES } from '../../sim/work-givers-rimworld.ts';
import { PLAN_INTERVAL } from '../../sim/work-planner.ts';
import type { RecreationKind } from '../../sim/recreation-rules.ts';
import { LAY_DOWN_OVERRIDE_CORE_467, NEED_INTERVAL_CORE_467 } from '../../sim/map-need-cadence-467.ts';
import { KILLED_MY_PER_KIND_583, KILLED_MY_PER_OTHER_583, KILLED_MY_RULES_583, KILLED_MY_STACK_583 } from '../../sim/killed-my-rules-583.ts';
import { KIND_AGE_591 } from '../../sim/core-kind-age-591.ts';
import { FAMILY_DEATH_MOOD, FAMILY_THOUGHT_OF_580, RELATIONSHIP_IMPORTANCE, RELATIONSHIP_INCEST_OPINION, RELATIONSHIP_OPINION } from '../../sim/relationship-state.ts';
import type { RelationshipViewKind } from '../../sim/relationship-state.ts';
import { OPINION_RELATION_LABELS } from '../../sim/social-state.ts';
import { FAMILY_DEATH_DURATION } from '../../sim/family-bereavement.ts';
import { SADISTIC_RAGE_MAX_HITS, TARGETED_TANTRUM_MIN_VALUE } from '../../sim/tantrum-variants.ts';
import { CATATONIC_MAX_CORE, CATATONIC_MIN_CORE } from '../../sim/catatonic-state.ts';
import { SLAUGHTER_MAX, SLAUGHTER_PAUSE_CORE } from '../../sim/malicious-state.ts';
import { GRUDGE_RULES } from '../../sim/grudge-rules.ts';
import { ADMINISTERED_DRUG_ITEMS_640, ADMINISTERED_DRUGS_640, drugLabel640 } from '../../sim/administer-drug-640.ts';
import { THOUGHTS_620 } from '../../sim/thoughts-audit-620.ts';
import { NAKED_MOOD_634, PRISON_BARRACKS_THOUGHTS_634, PRISON_CELL_THOUGHTS_634, LOVE_READING_MOODS_634, TEXTBOOK_MOODS_634 } from '../../sim/thoughts-634.ts';
import { RAW_HUMAN_DAYS_634, RAW_HUMAN_OPINION_634, TALE_DAYS_634, TALE_OPINIONS_634 } from '../../sim/tale-opinions-634.ts';
import { IMPRESSION_LABELS } from '../../sim/room-impressiveness.ts';
import { ROMANCE_KINDS_620, ROMANCE_KINDS_625, ROMANCE_MEMORY_DEFINITIONS } from '../../sim/romance-memories.ts';
import { RESCUE_COLONIST_WEIGHT_625, rescueNobodyWeight625 } from '../../sim/rescue-relatives-625.ts';
import { JOINER_COLONIST_FACTOR_637, REFUGEE_COLONIST_FACTOR_637, relationNobodyWeight637 } from '../../sim/arrival-relatives-637.ts';
import { coreTechKind574 } from '../../sim/raider-gear-574.ts';
import { CORE_RECORD_DEFS_407 } from '../../sim/history-core-defs-407.ts';
import { FIRST_TIME_RECORD_652 } from '../../sim/pawn-records-652.ts';
import { CORE_INTERACTIONS_407 } from '../../sim/history-core-defs-407.ts';
import { PLAY_LOG_LIMIT_407 } from '../../sim/history-407.ts';
import { SOCIAL_LINES_653 } from '../../sim/pawn-log-653.ts';
import { PERSON_STATS } from '../../ui/stats/person-stats.ts';
import { MEDICINE_STOCK_MAX_657, PACK_FOOD_657, RAW_FOOD_DROP_TICK_657, STOCK_CHECK_657, TAKE_GROUP_MAX_657 } from '../../sim/personal-stock-657.ts';
import { RECORD_TEXTS } from '../../ui/stats/record-view.ts';
import { INTERACTION_LABELS_653 } from '../../ui3d/native-pawn-log-653.ts';
import { CORPSE_CHECK_CORE, CORPSE_TABLE_CHANCE, GRAVE_OPEN_CORE, HUMAN_COMFY_MAX, HUMAN_COMFY_MIN, RUN_WILD_COMMONALITY, RUN_WILD_TEMPERATURE_MARGIN } from '../../sim/remaining-breaks-state.ts';

/** Skill names as the game shows them (ids come from BACKGROUND_SKILL_IDS). */
export const SKILL_LABELS: Readonly<Record<typeof BACKGROUND_SKILL_IDS[number], string>> = Object.freeze({
  shooting: 'Tir', melee: 'Mêlée', construction: 'Construction', mining: 'Minage', cooking: 'Cuisine',
  plants: 'Plantes', animals: 'Animaux', crafting: 'Artisanat', artistic: 'Artistique', medicine: 'Médecine',
  social: 'Social', intellectual: 'Intellectuel',
});
const RECREATION_KIND_LABELS: Readonly<Record<RecreationKind, string>> = Object.freeze({
  solitary: 'Solitaire', dexterity: 'Adresse', cerebral: 'Cérébral', social: 'Social', television: 'Télévision', chemical: 'Chimique', reading: 'Lecture',
  telescope: 'Télescope', highCulture: 'Musique', gluttonous: 'Gourmandise',
});
const SCHEDULE_LABELS: Readonly<Record<typeof SCHEDULE_ASSIGNMENTS[number], string>> = Object.freeze({
  anything: 'Libre', work: 'Travail', sleep: 'Sommeil', recreation: 'Loisirs',
});
const signed = (n: number): string => `${n > 0 ? '+' : n < 0 ? '−' : ''}${Math.abs(n)}`;
const hours = (ticks: number): number => ticks / (DAY / 24);

const T = 'temps';
export const TIME_DOMAIN: RuleDomain = {
  id: T, label: 'Temps et vitesse', coverage: 'complete', missing: [],
  summary: 'Le tic local, la journée, le calendrier et les vitesses de jeu.',
  rules: [
    rule(T, {
      id: 'tic', title: 'Le tic, unité de simulation',
      text: 'Toute la simulation avance par tics. Le jeu fait {local} tics locaux par seconde à vitesse normale ; chaque tic local vaut {ratio} tics du jeu de base, soit {core} tics du jeu de base par seconde comme dans RimWorld.',
      values: [
        code('local', 'Tics locaux par seconde', TICKS_PER_SECOND, sim('types.ts', 'TICKS_PER_SECOND')),
        code('ratio', 'Tics du jeu de base par tic local', CORE_TICKS_PER_SECOND / TICKS_PER_SECOND, at('src/bridge/clock-rate.ts', 'CORE_TICKS_PER_SECOND')),
        code('core', 'Tics du jeu de base par seconde', CORE_TICKS_PER_SECOND, at('src/bridge/clock-rate.ts', 'CORE_TICKS_PER_SECOND')),
      ],
      fidelity: 'adaptation', fidelityNote: 'Le rythme du jeu de base est conservé ; le tic local regroupe dix tics du jeu de base pour alléger la simulation.',
      notes: ['docs/development/simulation.md'], related: ['jour', 'vitesses'],
    }),
    rule(T, {
      id: 'jour', title: 'La journée',
      text: 'Une journée compte {ticks} tics locaux, soit {perHour} tics par heure sur {hours} heures.',
      values: [
        code('ticks', 'Tics locaux par jour', TICKS_PER_DAY, sim('types.ts', 'TICKS_PER_DAY')),
        code('perHour', 'Tics locaux par heure', TICKS_PER_DAY / 24, sim('types.ts', 'TICKS_PER_DAY')),
        pinned('hours', 'Heures par jour', 24, sim('schedule.ts', 'hourOfDay'), '* 24 / TICKS_PER_DAY'),
      ],
      fidelity: 'core', notes: ['docs/development/simulation.md'], related: ['calendrier', 'travail.emploi-du-temps'],
    }),
    rule(T, {
      id: 'calendrier', title: 'Calendrier et saisons',
      text: 'Une année dure {year} jours, en quatre quadrimestres de {quadrum} jours qui portent chacun une saison (printemps, été, automne, hiver ; décalées de deux dans l’hémisphère sud). Le calendrier commence en l’an {start}. Une nouvelle partie démarre à {startHour} h du matin.',
      values: [
        code('year', 'Jours par an', days(TICKS_PER_YEAR), sim('site-climate.ts', 'TICKS_PER_YEAR'), 'jours'),
        pinned('quadrum', 'Jours par quadrimestre', 15, sim('site-climate.ts', 'climateDate'), 'day%15+1', 'jours'),
        code('start', 'Année de départ', INITIAL_CALENDAR_YEAR_256, sim('initial-calendar-256.ts', 'INITIAL_CALENDAR_YEAR_256')),
        pinned('startHour', 'Heure de départ', 6, sim('calendar.ts', 'calendarTick'), 'TICKS_PER_DAY / 4'),
      ],
      fidelity: 'core', notes: ['docs/development/site-climate.md'], related: ['climat.temperature-exterieure'],
    }),
    rule(T, {
      id: 'vitesses', title: 'Vitesses de jeu',
      text: 'Le joueur choisit pause, vitesse normale, rapide ou très rapide (multiplicateurs {x1}, {x3} et {x6}), qui valent les vitesses un, deux et trois du jeu de base. À vitesse normale une journée dure {minutes} de temps réel. Une image ne rattrape jamais plus de {cap} ms de retard, pour que le jeu ralentisse au lieu de sauter du temps.',
      values: [
        pinned('x1', 'Vitesse normale', '×1', at('src/bridge/simulation-runtime.ts', "request.type === 'speed'"), '[0, 1, 3, 6].includes(request.speed)'),
        pinned('x3', 'Vitesse rapide', '×3', at('src/bridge/simulation-runtime.ts', "request.type === 'speed'"), '[0, 1, 3, 6].includes(request.speed)'),
        pinned('x6', 'Vitesse très rapide', '×6', at('src/bridge/simulation-runtime.ts', "request.type === 'speed'"), '[0, 1, 3, 6].includes(request.speed)'),
        code('minutes', 'Durée d’une journée à vitesse normale', `${Math.floor(TICKS_PER_DAY / TICKS_PER_SECOND / 60)} min ${TICKS_PER_DAY / TICKS_PER_SECOND % 60} s`, sim('types.ts', 'TICKS_PER_DAY')),
        pinned('cap', 'Retard rattrapé au plus par passe', 250, at('src/bridge/fixed-core-clock-297.ts', 'reserve'), 'Math.min(250,this.gapMs)'),
      ],
      fidelity: 'core', fidelityNote: 'Mêmes tics par seconde que le jeu de base ; la borne de rattrapage est propre au client.',
      notes: ['docs/development/three-speed-fluency-20261031.md'], related: ['tic'],
    }),
  ],
};

const N = 'besoins';
const thought = MOOD_THOUGHTS_FOR_RULES;
export const NEEDS_DOMAIN: RuleDomain = {
  id: N, label: 'Besoins', coverage: 'partial',
  missing: ['Besoin de nourriture des animaux et des enfants', 'Détail du tirage de la malnutrition', 'Besoins des invités et des prisonniers'],
  summary: 'Nourriture, repos, loisirs, confort, beauté, espace, plein air et température : chaque besoin est une jauge de zéro à cent.',
  rules: [
    rule(N, {
      id: 'nourriture', title: 'Faim',
      text: 'La nutrition baisse de {perDay} points par jour pour un adulte. La baisse est ralentie quand la jauge est basse : facteur {f24} sous {t24}, {f12} sous {t12}, nulle à zéro. Un colon va manger à {eat} ou moins (à {eatSleep} s’il dort, à {eatCrisis} en crise) ; à {hungry} ou moins il passe à l’état « affamé ». Comme dans le jeu de base, les besoins d’une personne sur la carte avancent par pas de {step} tics du jeu de base, chacun à son propre moment.',
      values: [
        code('perDay', 'Baisse par jour', HUNGER_PER_TICK * DAY, sim('human-need-rates.ts', 'HUNGER_PER_TICK'), 'points'),
        pinned('t24', 'Seuil de ralentissement', 24, sim('items.ts', 'adultHungerFactor'), 'level < 24 ? 0.5'),
        code('f24', 'Facteur sous ce seuil', adultHungerFactor(20), sim('items.ts', 'adultHungerFactor')),
        pinned('t12', 'Second seuil', 12, sim('items.ts', 'adultHungerFactor'), 'level < 12 ? 0.25'),
        code('f12', 'Facteur sous le second seuil', adultHungerFactor(5), sim('items.ts', 'adultHungerFactor')),
        pinned('eat', 'Seuil pour aller manger', 30, sim('needs.ts', 'offerFoodNeed300'), "?12.5:30)"),
        pinned('eatSleep', 'Seuil pendant le sommeil', 12.5, sim('needs.ts', 'offerFoodNeed300'), "'sleep'?12.5:30"),
        pinned('eatCrisis', 'Seuil en crise', 5, sim('needs.ts', 'offerFoodNeed300'), 'pawn.mental?.crisis?5:'),
        pinned('hungry', 'Seuil « affamé »', 20, sim('needs.ts', 'processNeeds'), 'pawn.hunger <= 20'),
        code('step', 'Pas des besoins', NEED_INTERVAL_CORE_467, sim('map-need-cadence-467.ts', 'NEED_INTERVAL_CORE_467'), 'tics'),
      ],
      fidelity: 'core', fidelityNote: 'Le seuil de 12,5 pendant le sommeil n’a pas d’équivalent trouvé dans le jeu de base.',
      notes: ['docs/development/needs.md', 'docs/gameplay/mood-fidelity-v313.md', 'docs/development/malnutrition.md'],
      related: ['humeur.pensees', 'nourriture.manger', 'sante.exposition'],
    }),
    rule(N, {
      id: 'repos', title: 'Repos et sommeil',
      text: 'Le repos baisse de {perDay} points par jour, multiplié selon le niveau : {f28} au-dessus de {t28}, {f14} au-dessus de {t14}, {f1} au-dessus de {t1}, {f0} en dessous. Un lit remplit la jauge en {bedHours} heures, le sol avec un facteur {ground}. Un colon se couche sous {sleepSlot} pendant ses heures de sommeil, sous {sleepFree} sinon, et se réveille à {wake}. Réveillé, il reste allongé à sa place, toujours réservée, jusqu’au prochain examen de sa tâche, qui revient tous les {review} tics du jeu de base : il se lève alors et reprend ses activités. C’est aussi à cet examen qu’un dormeur affamé se lève pour aller manger. Un blessé qui cesse d’être à terre dans un lit y reste couché de la même façon ; dans un lit médical, il reste patient tant qu’il a des soins à recevoir, et le soin en cours n’est pas interrompu.',
      values: [
        code('perDay', 'Baisse par jour', REST_PER_TICK * DAY, sim('human-need-rates.ts', 'REST_PER_TICK'), 'points'),
        pinned('t28', 'Premier seuil', 28, sim('human-need-rates.ts', 'restFallFactor'), 'rest>=28?1:rest>=14?.7:rest>=1?.3:.6'),
        code('f28', 'Facteur au-dessus', restFallFactor(50), sim('human-need-rates.ts', 'restFallFactor')),
        pinned('t14', 'Deuxième seuil', 14, sim('human-need-rates.ts', 'restFallFactor'), 'rest>=14?.7'),
        code('f14', 'Facteur', restFallFactor(20), sim('human-need-rates.ts', 'restFallFactor')),
        pinned('t1', 'Troisième seuil', 1, sim('human-need-rates.ts', 'restFallFactor'), 'rest>=1?.3'),
        code('f1', 'Facteur', restFallFactor(5), sim('human-need-rates.ts', 'restFallFactor')),
        code('f0', 'Facteur à zéro', restFallFactor(0), sim('human-need-rates.ts', 'restFallFactor')),
        code('bedHours', 'Heures pour remplir la jauge au lit', hours(100 / BED_REST_PER_TICK), sim('human-need-rates.ts', 'BED_REST_PER_TICK')),
        code('ground', 'Facteur du sol', GROUND_REST_PER_TICK / BED_REST_PER_TICK, sim('human-need-rates.ts', 'GROUND_REST_PER_TICK')),
        pinned('sleepSlot', 'Coucher pendant les heures de sommeil', 75, sim('schedule.ts', 'wantsSleep'), "assignment === 'sleep' ? pawn.rest < 75"),
        pinned('sleepFree', 'Coucher le reste du temps', 30, sim('schedule.ts', 'wantsSleep'), 'pawn.rest < 30'),
        pinned('wake', 'Réveil', 100, sim('sleeping.ts', 'processSleeping'), 'pawn.rest >= 100'),
        code('review', 'Examen d’une personne allongée', LAY_DOWN_OVERRIDE_CORE_467, sim('map-need-cadence-467.ts', 'LAY_DOWN_OVERRIDE_CORE_467'), 'tics'),
      ],
      sources: [sim('lay-down-541.ts', 'awakeLayDown541'), sim('undowned-lay-down-596.ts', 'keepLyingWhenUndowned596')],
      fidelity: 'core', notes: ['docs/development/needs.md', 'docs/development/schedules.md', 'docs/development/codex-import62-20261205.md', 'docs/development/releve-lit-596-20261213.md'], related: ['epuisement', 'travail.emploi-du-temps'],
    }),
    rule(N, {
      id: 'epuisement', title: 'Effondrement d’épuisement',
      text: 'À repos nul, un tirage peut faire s’effondrer le colon sur place. Son délai moyen raccourcit avec le temps passé à zéro : {d0} jour au début, puis {d1}, {d2} et enfin {d3} jour.',
      values: [
        pinned('d0', 'Délai moyen au début', 0.25, sim('rest.ts', 'collapseProbability'), 'zeroTicks < 1500 ? 0.25'),
        pinned('d1', 'Après un quart de jour', 0.125, sim('rest.ts', 'collapseProbability'), 'zeroTicks < 3000 ? 0.125'),
        pinned('d2', 'Après un demi-jour', '1/12', sim('rest.ts', 'collapseProbability'), 'zeroTicks < 4500 ? 1 / 12'),
        pinned('d3', 'Ensuite', 0.0625, sim('rest.ts', 'collapseProbability'), ': 0.0625'),
      ],
      fidelity: 'core', notes: ['docs/development/needs.md'], related: ['repos'],
    }),
    rule(N, {
      id: 'loisirs', title: 'Loisirs et tolérance',
      text: 'Les loisirs baissent de {fall} points par jour (facteur {f30} sous {t30}, {f15} sous {t15}). Une activité rend {gain} points par heure, réduits par la tolérance du genre de loisir. La tolérance monte de {tol} point par point gagné et baisse chaque jour selon les attentes de la colonie ; au-dessus de {bored}, le colon se lasse de ce genre jusqu’à ce que la tolérance repasse sous {unbored}. Une séance dure {duration} tics locaux.',
      values: [
        pinned('fall', 'Baisse par jour', 60, sim('recreation-rules.ts', 'updateRecreation'), '- 60 / TICKS_PER_DAY * factor'),
        pinned('t30', 'Seuil', 30, sim('recreation-rules.ts', 'updateRecreation'), 'joy.level < 30 ? .7'),
        pinned('f30', 'Facteur', 0.7, sim('recreation-rules.ts', 'updateRecreation'), 'joy.level < 30 ? .7'),
        pinned('t15', 'Seuil', 15, sim('recreation-rules.ts', 'updateRecreation'), 'joy.level < 15 ? .4'),
        pinned('f15', 'Facteur', 0.4, sim('recreation-rules.ts', 'updateRecreation'), 'joy.level < 15 ? .4'),
        code('gain', 'Gain par heure', RECREATION_GAIN * DAY / 24, sim('recreation-rules.ts', 'RECREATION_GAIN'), 'points'),
        pinned('tol', 'Tolérance par point gagné', 0.65, sim('recreation-rules.ts', 'gainRecreation'), 'gained * .65'),
        pinned('bored', 'Seuil de lassitude', 50, sim('recreation-rules.ts', 'gainRecreation'), '> 50) joy.bored[kind] = true'),
        pinned('unbored', 'Fin de lassitude', 30, sim('recreation-rules.ts', 'updateRecreation'), 'joy.tolerance[kind] < 30'),
        code('duration', 'Durée d’une séance', RECREATION_DURATION, sim('recreation-rules.ts', 'RECREATION_DURATION'), 'tics'),
      ],
      tables: [
        table('genres-loisirs', 'Genres de loisirs', ['Identifiant', 'Genre'], RECREATION_KINDS.map(kind => [kind, RECREATION_KIND_LABELS[kind]]), sim('recreation-rules.ts', 'RECREATION_KINDS')),
        table('tables-de-jeu', 'Tables et jeux', ['Objet', 'Genre', 'Gain', 'Joueurs au plus'],
          Object.values(JOY_TABLES_354).map(t => [t.label, RECREATION_KIND_LABELS[t.joyKind as RecreationKind] ?? t.joyKind, t.joyGainFactor, t.maxParticipants]), sim('joy-tables-354.ts', 'JOY_TABLES_354')),
      ],
      fidelity: 'core', notes: ['docs/development/recreation.md', 'docs/gameplay/joy-tables-v354.md'], related: ['attentes', 'humeur.pensees'],
    }),
    rule(N, {
      id: 'loisirs-dehors', title: 'Promenade, recueillement sur une tombe et ciel',
      text: 'Trois loisirs méditatifs se jouent dehors. La promenade (poids de base {walkChance}, {walkDuration} tics locaux) n’est proposée que si l’extérieur est agréable (ni pluie, ni retombées toxiques, température dans la plage de confort du colon) et que le colon n’est pas sur le point d’avoir sommeil (sous {restSoon}) ou faim (sous {foodSoon}) : il tire un point de départ à découvert, ni sur une toiture, ni dans l’eau, la boue ou le marais, ni sur un piège, puis fait le tour de {nodes} points en pas de {stepMin} à {stepMax} cases, sans virage de plus de {turn} degrés ni point trop loin du départ, avant de revenir au départ ; son loisir monte à chaque tic de marche sans baisser en route, et la promenade cesse dès que l’extérieur cesse d’être agréable. Le recueillement sur une tombe (poids de base {graveChance}, {graveDuration} tics locaux) mène le colon à une tombe ou un sarcophage de la colonie qui abrite l’un des siens, un seul visiteur à la fois, à découvert seulement par beau temps ; chaque tombe pèse {graveBase} moins la distance, au moins {graveMin}. Le gain est multiplié par la pièce de la tombe (voir la courbe) et par la qualité du sarcophage, puis le récit « a rendu visite à une tombe » est noté. Observer le ciel exige la vue et le goût du plein air (un habitant des profondeurs ne regarde pas le ciel), cesse sous la pluie au-delà de {rain} et dès que l’extérieur n’est plus agréable ; sous une aurore, son poids est multiplié par {auroraChance} et son gain par {auroraGain}.',
      values: [
        code('walkChance', 'Poids de base de la promenade', GO_FOR_WALK_618.baseChance, sim('joy-outdoors-618.ts', 'GO_FOR_WALK_618')),
        code('walkDuration', 'Durée de la promenade', GO_FOR_WALK_618.duration, sim('joy-outdoors-618.ts', 'GO_FOR_WALK_618'), 'tics locaux'),
        code('restSoon', 'Sommeil sous lequel on ne part pas', BASIC_NEED_SOON_618.rest, sim('joy-outdoors-618.ts', 'BASIC_NEED_SOON_618'), 'points'),
        code('foodSoon', 'Nourriture sous laquelle on ne part pas', BASIC_NEED_SOON_618.hunger, sim('joy-outdoors-618.ts', 'BASIC_NEED_SOON_618'), 'points'),
        code('nodes', 'Points du tour', WALK_PATH_618.nodes, sim('joy-outdoors-618.ts', 'WALK_PATH_618')),
        code('stepMin', 'Pas minimal', WALK_PATH_618.stepMin, sim('joy-outdoors-618.ts', 'WALK_PATH_618'), 'cases'),
        code('stepMax', 'Pas maximal', WALK_PATH_618.stepMax, sim('joy-outdoors-618.ts', 'WALK_PATH_618'), 'cases'),
        code('turn', 'Virage maximal', WALK_PATH_618.maxTurn, sim('joy-outdoors-618.ts', 'WALK_PATH_618'), 'degrés'),
        code('graveChance', 'Poids de base du recueillement', VISIT_GRAVE_618.baseChance, sim('joy-outdoors-618.ts', 'VISIT_GRAVE_618')),
        code('graveDuration', 'Durée du recueillement', VISIT_GRAVE_618.duration, sim('joy-outdoors-618.ts', 'VISIT_GRAVE_618'), 'tics locaux'),
        code('graveBase', 'Poids d’une tombe à distance nulle', GRAVE_WEIGHT_618.base, sim('joy-outdoors-618.ts', 'GRAVE_WEIGHT_618')),
        code('graveMin', 'Poids minimal d’une tombe', GRAVE_WEIGHT_618.min, sim('joy-outdoors-618.ts', 'GRAVE_WEIGHT_618')),
        code('rain', 'Pluie au-delà de laquelle on ne regarde plus le ciel', SKYGAZE_618.maxRain, sim('joy-outdoors-618.ts', 'SKYGAZE_618')),
        code('auroraChance', 'Poids du ciel sous une aurore', SKYGAZE_618.auroraChance, sim('joy-outdoors-618.ts', 'SKYGAZE_618'), 'fois'),
        code('auroraGain', 'Gain du ciel sous une aurore', SKYGAZE_618.auroraGain, sim('joy-outdoors-618.ts', 'SKYGAZE_618'), 'fois'),
      ],
      tables: [
        table('tombe-pièce', 'Gain d’un recueillement selon l’impression de la pièce', ['Impression de la pièce', 'Facteur'],
          GRAVE_ROOM_CURVE_618.map(([impressiveness, factor]) => [impressiveness, factor]), sim('joy-outdoors-618.ts', 'GRAVE_ROOM_CURVE_618')),
        table('tombe-qualité', 'Gain d’un recueillement selon la qualité du sarcophage', ['Qualité', 'Facteur'],
          ([['awful', 'Épouvantable'], ['poor', 'Pauvre'], ['normal', 'Normale'], ['good', 'Bonne'], ['excellent', 'Excellente'], ['masterwork', 'Chef-d’œuvre'], ['legendary', 'Légendaire']] as const)
            .map(([quality, label]) => [label, joyQualityFactor366(quality)]), sim('view-art-366.ts', 'joyQualityFactor366')),
      ],
      fidelity: 'core', fidelityNote: 'Le point de départ de la promenade vient d’un bloc de douze cases voisin du colon (dix cases tirées par bloc, pas de second passage exhaustif) plutôt que de la région la plus proche ; un piège connu tient lieu de danger ; une tombe inaccessible est écartée et une autre tirée ; la température et la pluie sont relues tous les dix tics.',
      notes: ['docs/development/loisirs-etats-mentaux-618-20261215.md', 'docs/gameplay/joy-tables-v354.md'], related: ['loisirs', 'attentes'],
    }),
    rule(N, {
      id: 'bonhomme-de-neige', title: 'Bonhomme de neige',
      text: 'Quand la neige couvre assez la carte (au moins {totalDepth} de profondeur cumulée, toutes cases confondues), un colon qui s’ennuie et qui peut manipuler et construire peut se mettre à faire un bonhomme de neige (loisir méditatif, poids de base {chance}), à condition que l’extérieur soit agréable (ni pluie, ni retombées toxiques, température dans la plage de confort). Il choisit une case à découvert d’au moins {cellDepth} de neige, hors brouillard, sans bâtiment, dont les neuf cases (elle comprise) sont libres, libres de réservation et de zone interdite, et à plus de {spacing} cases de tout autre bonhomme de neige ; il se place contre elle, puis travaille {work} de travail à la vitesse de construction × {speed} par tic de Core (lumière, inspiration et traits compris) : son loisir monte à chaque tic de travail sauf le dernier, la passion pour la construction compte (« Passion pour son travail »), et le travail cesse dès que l’extérieur cesse d’être agréable. Le bonhomme (un bâtiment qu’on traverse, {hp} points de vie, beauté {beauty} pour la pièce) se dresse à la fin du travail et le récit « a construit un bonhomme de neige » est noté, aussi quand le loisir est plein avant. Au-dessus du point de gel, il fond : toutes les {rare} tics de Core, la chaleur lui fait perdre des points de pourriture (température × {melt} ÷ dix, arrondis au hasard), jusqu’à sa disparition.',
      values: [
        code('chance', 'Poids de base du loisir', SNOWMAN_623.baseChance, sim('snowman-623.ts', 'SNOWMAN_623')),
        code('totalDepth', 'Neige cumulée minimale sur la carte', SNOWMAN_623.minTotalDepth, sim('snowman-623.ts', 'SNOWMAN_623'), 'profondeur'),
        code('cellDepth', 'Neige minimale sous le bonhomme', SNOWMAN_623.minCellDepth, sim('snowman-623.ts', 'SNOWMAN_623'), 'profondeur'),
        code('spacing', 'Distance minimale entre deux bonshommes', SNOWMAN_623.spacing, sim('snowman-623.ts', 'SNOWMAN_623'), 'cases'),
        code('work', 'Travail à fournir', SNOWMAN_623.workCore, sim('snowman-623.ts', 'SNOWMAN_623'), 'points de travail'),
        code('speed', 'Multiplicateur de la vitesse de construction', SNOWMAN_623.speedFactor, sim('snowman-623.ts', 'SNOWMAN_623'), 'fois'),
        code('hp', 'Points de vie du bonhomme', SNOWMAN_623.maxHitPoints, sim('snowman-623.ts', 'SNOWMAN_623'), 'points'),
        code('beauty', 'Beauté du bonhomme', SNOWMAN_623.beauty, sim('snowman-623.ts', 'SNOWMAN_623')),
        code('melt', 'Fonte par tour pour dix degrés', SNOWMAN_623.meltPerTenDegrees, sim('snowman-623.ts', 'SNOWMAN_623'), 'points'),
        code('rare', 'Intervalle de la fonte', SNOWMAN_623.rareInterval * 10, sim('snowman-623.ts', 'SNOWMAN_623'), 'tics de Core'),
      ],
      fidelity: 'core', fidelityNote: 'La case vient d’un bloc de douze cases voisin du colon (cinq cases tirées par bloc, trois cercles de blocs au plus) plutôt que de la région la plus proche ; le bonhomme se dresse comme n’importe quel bâtiment sans pièce de rechange ; la destruction le traite comme les autres bâtiments (ruines). La colonie peut démonter un bonhomme de neige comme n’importe quel bâtiment, sans rien récupérer.',
      notes: ['docs/development/travaux-audit-623-20261215.md', 'docs/gameplay/joy-tables-v354.md'], related: ['loisirs', 'loisirs-dehors'],
    }),
    rule(N, {
      id: 'attentes', title: 'Attentes de la colonie',
      text: 'Le patrimoine de la colonie fixe ses attentes : une pensée d’humeur et la vitesse à laquelle la tolérance aux loisirs retombe. Plus la colonie est riche, plus les attentes sont hautes.',
      tables: [table('attentes', 'Paliers d’attentes', ['Attentes', 'Humeur', 'Baisse de tolérance par jour', 'Genres de loisirs requis', 'Patrimoine dès'],
        COLONY_EXPECTATIONS.map(e => [e.label, signed(e.moodOffset), e.joyToleranceDropPerDay, e.joyKindsNeeded, e.minWealth]), sim('expectations.ts', 'COLONY_EXPECTATIONS'))],
      fidelity: 'core', notes: ['docs/gameplay/mood-fidelity-v313.md'], related: ['loisirs', 'humeur.base'],
    }),
    rule(N, {
      id: 'confort', title: 'Confort',
      text: 'Le confort tend vers celui du meuble occupé : il monte de {up} points par heure et descend de {down} par heure.',
      values: [
        pinned('up', 'Montée par heure', 60, sim('wellbeing.ts', 'updateWellbeing'), 'pawn.comfort < ceiling ? 60 : -4'),
        pinned('down', 'Descente par heure', 4, sim('wellbeing.ts', 'updateWellbeing'), 'pawn.comfort < ceiling ? 60 : -4'),
      ],
      fidelity: 'core', notes: ['docs/development/habitat-comfort.md'], related: ['humeur.pensees'],
    }),
    rule(N, {
      id: 'beaute', title: 'Beauté',
      text: 'La jauge de beauté tend vers {base} plus {factor} fois la beauté perçue autour du colon ; elle monte de {up} points par heure et descend de {down}. Seuls les colons et les prisonniers éveillés la font évoluer : une personne endormie ou inconsciente garde sa valeur, et une personne aveugle ou portée tend vers {neutral}.',
      values: [
        pinned('base', 'Base', 40, sim('beauty-need.ts', 'advanceBeautyNeeds'), '40+perceived*10'),
        pinned('factor', 'Facteur de la beauté perçue', 10, sim('beauty-need.ts', 'advanceBeautyNeeds'), '40+perceived*10'),
        pinned('up', 'Montée par heure', 32, sim('beauty-need.ts', 'RISE_PER_HOUR'), 'RISE_PER_HOUR=32'),
        pinned('down', 'Descente par heure', 8, sim('beauty-need.ts', 'FALL_PER_HOUR'), 'FALL_PER_HOUR=8'),
        pinned('neutral', 'Valeur visée sans la vue', 50, sim('beauty-need.ts', 'advanceBeautyNeeds'), 'for(const pawn of neutral)advanceBeautyLevel(pawn,50);'),
      ],
      fidelity: 'core', notes: ['docs/development/habitat-comfort.md', 'docs/development/codex-import63-20261205.md'], related: ['construction.beaute', 'humeur.pensees'],
    }),
    rule(N, {
      id: 'espace', title: 'Besoin d’espace',
      text: 'À l’intérieur, la jauge d’espace suit la taille de la pièce. Elle part de {initial}. Sous {cramped} la pièce est exiguë ({cOff}), sous {veryCramped} confinée ({vOff}) ; à {spacious} ou plus elle est spacieuse ({sOff}).',
      values: [
        code('initial', 'Valeur de départ', ROOM_SIZE_INITIAL_345, sim('room-size-need-345.ts', 'ROOM_SIZE_INITIAL_345')),
        pinned('veryCramped', 'Seuil confiné', 0.01, sim('room-size-need-345.ts', 'roomSizeCategory345'), 'VERY_CRAMPED=f(.01)'),
        pinned('cramped', 'Seuil exigu', 0.3, sim('room-size-need-345.ts', 'roomSizeCategory345'), 'CRAMPED=f(.3)'),
        pinned('spacious', 'Seuil spacieux', 0.7, sim('room-size-need-345.ts', 'roomSizeCategory345'), 'SPACIOUS=f(.7)'),
        pinned('vOff', 'Humeur confinée', -10, sim('room-size-need-345.ts', 'roomSizeThought345'), "'Intérieur confiné',offset:-10"),
        pinned('cOff', 'Humeur exiguë', -5, sim('room-size-need-345.ts', 'roomSizeThought345'), "'Intérieur exigu',offset:-5"),
        pinned('sOff', 'Humeur spacieuse', 5, sim('room-size-need-345.ts', 'roomSizeThought345'), "'Intérieur spacieux',offset:5"),
      ],
      fidelity: 'core', fidelityNote: 'Jauge visible et gelée hors de la carte (adaptation).', notes: ['docs/gameplay/mood-basics-v345.md'], related: ['humeur.pensees'],
    }),
    rule(N, {
      id: 'plein-air', title: 'Plein air',
      text: 'Le besoin de plein air monte dehors et baisse sous un toit, plus vite sous un toit épais. Vitesses par jour (en millièmes de jauge) : dehors à découvert {outOpen}, dehors sous toit mince {outThin}, dedans à découvert {inOpen}. Les Troglodytes n’ont pas ce besoin mais celui d’intérieur.',
      values: [
        pinned('outOpen', 'Dehors à découvert', 8, sim('outdoors-need-359.ts', 'outdoorsStep359'), "'outdoors-open':8"),
        pinned('outThin', 'Dehors sous toit mince', 1, sim('outdoors-need-359.ts', 'outdoorsStep359'), "'outdoors-thin':1"),
        pinned('inOpen', 'Dedans à découvert', 5, sim('outdoors-need-359.ts', 'outdoorsStep359'), "'indoors-open':5"),
      ],
      fidelity: 'core', fidelityNote: 'Les invités en sont exclus (adaptation).', notes: ['docs/gameplay/outdoors-need-v359.md'], related: ['humeur.pensees'],
    }),
    rule(N, {
      id: 'temperature', title: 'Température ressentie',
      text: 'Un humain est à l’aise entre {min} et {max} °C ; les vêtements portés déplacent ces bornes. Au-delà, une pensée de froid ou de chaud apparaît, de plus en plus forte par paliers de {step} degrés d’écart : {o1}, {o2}, {o3} puis {o4}.',
      values: [
        code('min', 'Confort minimal', HUMAN_COMFY_MIN_343, sim('first-days-memories-343.ts', 'HUMAN_COMFY_MIN_343'), '°C'),
        code('max', 'Confort maximal', HUMAN_COMFY_MAX_343, sim('first-days-memories-343.ts', 'HUMAN_COMFY_MAX_343'), '°C'),
        pinned('step', 'Palier', 10, sim('thermal-mood-v460.ts', 'thermalMoodStage460'), 'excess<10?0:excess<20?1:excess<30?2:3'),
        pinned('o1', 'Premier palier', -4, sim('thermal-mood-v460.ts', 'thermalMoodThoughts460'), 'offsets=[-4,-8,-12,-16]'),
        pinned('o2', 'Deuxième palier', -8, sim('thermal-mood-v460.ts', 'thermalMoodThoughts460'), 'offsets=[-4,-8,-12,-16]'),
        pinned('o3', 'Troisième palier', -12, sim('thermal-mood-v460.ts', 'thermalMoodThoughts460'), 'offsets=[-4,-8,-12,-16]'),
        pinned('o4', 'Quatrième palier', -16, sim('thermal-mood-v460.ts', 'thermalMoodThoughts460'), 'offsets=[-4,-8,-12,-16]'),
      ],
      fidelity: 'core', notes: ['docs/gameplay/thermal-mood-v460.md'], related: ['sante.exposition', 'climat.temperature-exterieure'],
    }),
  ],
};

const M = 'humeur';
const thoughtRows = (group: string, list: readonly { label: string; offset: number; description: string }[]) =>
  list.map(t => [group, t.label, signed(t.offset), t.description]);
export const MOOD_DOMAIN: RuleDomain = {
  id: M, label: 'Humeur, pensées et crises', coverage: 'partial',
  missing: ['Culpabilité et pensées qui en dépendent', 'Pensées de chaque trait', 'Détail des crises une par une'],
  summary: 'L’humeur suit la somme des pensées ; sous les seuils de rupture, une crise peut éclater ; tuer un proche laisse une rancune durable.',
  rules: [
    rule(M, {
      id: 'base', title: 'Humeur et pensées',
      text: 'L’humeur tend vers {base} plus la somme des pensées, bornée entre zéro et cent. Elle monte de {up} points par heure et descend de {down}. Elle reste figée pendant le sommeil et l’inconscience.',
      values: [
        code('base', 'Humeur de base', MOOD_BASE, sim('mood.ts', 'MOOD_BASE')),
        code('up', 'Montée par heure', MOOD_RISE_PER_HOUR, sim('mood.ts', 'MOOD_RISE_PER_HOUR')),
        code('down', 'Descente par heure', MOOD_FALL_PER_HOUR, sim('mood.ts', 'MOOD_FALL_PER_HOUR')),
      ],
      fidelity: 'core', notes: ['docs/development/mood.md', 'docs/gameplay/mood-fidelity-v313.md'], related: ['pensees', 'ruptures'],
    }),
    rule(M, {
      id: 'pensees', title: 'Pensées de situation et souvenirs de repas',
      text: 'Chaque besoin bas, chaque douleur ou maladie et chaque repas ajoute une pensée. Les souvenirs de repas durent un jour.',
      tables: [
        table('pensees-situation', 'Pensées de situation', ['Origine', 'Pensée', 'Humeur', 'Condition'], [
          ...thoughtRows('Faim', thought.hunger), ...thoughtRows('Malnutrition', thought.starvation), ...thoughtRows('Repos', thought.fatigue),
          ...thoughtRows('Confort', thought.comforts), ...thoughtRows('Beauté', thought.beauty), ...thoughtRows('Loisirs', thought.leisure),
          ...thoughtRows('Douleur', thought.pains), ...thoughtRows('Maladie', [thought.sick]), ...thoughtRows('Vêtements', thought.apparel),
        ], sim('mood.ts', 'MOOD_THOUGHTS_FOR_RULES')),
        table('souvenirs-repas', 'Souvenirs de repas', ['Souvenir', 'Humeur'],
          Object.entries(thought.memoryOffsets).map(([id, offset]) => [thought.memoryLabels[id as keyof typeof thought.memoryLabels], signed(offset)]), sim('mood.ts', 'MOOD_THOUGHTS_FOR_RULES')),
        table('loisirs-humeur', 'Humeur selon les loisirs', ['Loisirs', 'Humeur'],
          [0, 10, 20, 50, 80, 100].map(level => [level, signed(recreationMood(level))]), sim('recreation-rules.ts', 'recreationMood')),
      ],
      fidelity: 'core', notes: ['docs/gameplay/mood-fidelity-v313.md'], related: ['base', 'besoins.nourriture', 'besoins.loisirs'],
    }),
    rule(M, {
      id: 'souvenirs', title: 'Souvenirs marquants',
      text: 'Certains événements laissent un souvenir qui dure plusieurs jours et peut se cumuler.',
      tables: [
        table('souvenirs-morts', 'Morts et deuils', ['Souvenir', 'Humeur', 'Durée (jours)', 'Cumul au plus'],
          Object.values(DEATH_THOUGHT_RULES).map(r => [r.label, signed(r.offset), days(r.duration), r.limit]), sim('death-thoughts-rules.ts', 'DEATH_THOUGHT_RULES')),
        table('souvenirs-divers', 'Autres souvenirs', ['Souvenir', 'Humeur', 'Durée (jours)', 'Cumul au plus'],
          Object.values(MOOD_POOL_MEMORIES_350).map(r => [r.label, signed(r.offset), days(r.duration), r.stack]), sim('mood-pool-memories-350.ts', 'MOOD_POOL_MEMORIES_350')),
        table('ondes-psychiques', 'Ondes psychiques', ['Onde', 'Humeur'],
          Object.values(PSYCHIC_STAGES_350).map(s => [s.label, signed(s.offset)]), sim('mood-pool-350.ts', 'PSYCHIC_STAGES_350')),
      ],
      fidelity: 'core', notes: ['docs/gameplay/death-thoughts-v274.md', 'docs/gameplay/mood-pool-v350.md'], related: ['base'],
    }),
    rule(M, {
      id: 'meurtre', title: 'A tué mon…',
      text: 'Quand une personne en tue une autre, par balle, explosion, corps à corps ou exécution, chaque proche de la victime garde contre le tueur un souvenir d’opinion. Le lien de parenté ou de couple donne la valeur du tableau ; sinon, l’opinion du proche envers la victime décide : un ami (opinion d’au moins {friend}) donne « A tué un ami », un rival (opinion d’au plus l’opposé de ce seuil) « A tué un rival », avec une force qui va de {weak} à un selon cette opinion. La personne liée à un animal tué par balle, en mêlée, à l’abattage ou à la chasse garde « A tué mon compagnon lié ». Chaque proche garde au plus {perOther} souvenirs d’une même sorte contre un même tueur, et {perKind} en tout ; plusieurs souvenirs semblables se cumulent en perdant {stack} de leur force à chaque rang. Une mort plus tard par hémorragie, une chute de toit, un feu, un piège ou une tourelle n’a pas d’auteur et ne laisse rien.',
      values: [
        pinned('friend', 'Opinion d’un ami', 20, sim('killed-my-rules-583.ts', 'killedMyOpinionFactor583'), 'f(f(opinion-20)/80)'),
        pinned('weak', 'Force la plus faible', 0.15, sim('killed-my-rules-583.ts', 'killedMyOpinionFactor583'), 'f(f(.15)+f(f(f(1)-f(.15))*t))'),
        code('perOther', 'Souvenirs par tueur et par sorte', KILLED_MY_PER_OTHER_583, sim('killed-my-rules-583.ts', 'KILLED_MY_PER_OTHER_583')),
        code('perKind', 'Souvenirs par sorte', KILLED_MY_PER_KIND_583, sim('killed-my-rules-583.ts', 'KILLED_MY_PER_KIND_583')),
        code('stack', 'Facteur de cumul', KILLED_MY_STACK_583, sim('killed-my-rules-583.ts', 'KILLED_MY_STACK_583')),
      ],
      tables: [table('tue-mon', 'Souvenirs « a tué mon… »', ['Souvenir', 'Opinion', 'Durée (jours)'],
        Object.values(KILLED_MY_RULES_583).map(r => [r.label, signed(r.offset), r.days]), sim('killed-my-rules-583.ts', 'KILLED_MY_RULES_583'))],
      fidelity: 'core', fidelityNote: 'Souvenirs du schéma 583, compagnon lié depuis le schéma 592. Seules les personnes ont des opinions dans Elsewhere : un animal ou un mécanoïde qui tue ne laisse aucun souvenir.',
      notes: ['docs/development/tue-mon-pourparlers-583-20261212.md', 'docs/development/compagnon-lie-tue-592-20261213.md'], related: ['souvenirs', 'animaux.apprivoisement'],
    }),
    rule(M, {
      id: 'parente-derivee', title: 'Parenté dérivée, deuils de la famille et relations incestueuses',
      text: 'Les liens directs (parent, fratrie, couple) suffisent à Elsewhere, comme à RimWorld, pour déduire toute la parenté : grands-parents, oncles, cousins et, depuis le lot de la parenté dérivée, beaux-parents et enfants du conjoint. Un beau-parent (remariage) est le conjoint, même mort, d’un de mes parents sans être lui-même mon parent ; un beau-fils ou une belle-fille est l’enfant de mon conjoint sans être le mien ; mes beaux-parents sont les parents de mon conjoint ; mon gendre ou ma bru est le conjoint de mon enfant. Un lien déduit n’est jamais enregistré : il apparaît dans les fiches Bio et sociale avec le nom qu’il porte selon le sexe de la personne (père ou mère, oncle ou tante, gendre ou bru), il ajoute son opinion de parenté ({stepOpinion} pour une relation par alliance), et la relation la plus importante donne la pensée de deuil, qui dure {grief} jours. Les relations par alliance n’ont pas de pensée de deuil, de souvenir de meurtre ni de facteur de séduction : « a tué mon… » et « Mort de… » ne les concernent pas. Le proche mort garde son nom par sexe dans la pensée (« Mort de X (grand-mère) »), les sept parentés éloignées partageant la pensée « parent éloigné ». Ceux qui savent que deux personnes se connaissent jugent mal une relation amoureuse entre proches parents : la personne dont l’amant ou l’amante est son parent ou son enfant perd {incestParent} d’opinion, son frère ou sa sœur, demi-frère ou demi-sœur, oncle ou tante, cousin ou cousine {incestSibling} ; l’amant ou l’amante n’est pas jugé par celui ou celle qui en fait partie, ni par un amant déjà mort. Ces opinions dépendent seulement du graphe de liens : elles s’appliquent à toutes les parties. Un deuil enregistré avant ces relations reste valable à la sauvegarde. Les valeurs de chaque relation sont dans le tableau.',
      values: [
        code('stepOpinion', 'Opinion d’une relation par alliance', RELATIONSHIP_OPINION.stepparent, sim('relationship-state.ts', 'RELATIONSHIP_OPINION')),
        code('incestParent', 'Opinion envers qui aime son parent ou son enfant', RELATIONSHIP_INCEST_OPINION.parent!, sim('relationship-state.ts', 'RELATIONSHIP_INCEST_OPINION')),
        code('incestSibling', 'Opinion envers qui aime sa fratrie, un oncle, une tante ou un cousin', RELATIONSHIP_INCEST_OPINION.sibling!, sim('relationship-state.ts', 'RELATIONSHIP_INCEST_OPINION')),
        code('grief', 'Durée de la pensée de deuil', FAMILY_DEATH_DURATION / TICKS_PER_DAY, sim('family-bereavement.ts', 'FAMILY_DEATH_DURATION'), 'jours'),
      ],
      tables: [table('parentes', 'Relations de parenté', ['Relation', 'Importance', 'Opinion', 'Deuil', 'Relation incestueuse'],
        (Object.keys(RELATIONSHIP_IMPORTANCE) as RelationshipViewKind[]).sort((a, b) => RELATIONSHIP_IMPORTANCE[b] - RELATIONSHIP_IMPORTANCE[a]).map(view => {
          const thought = FAMILY_THOUGHT_OF_580[view], incest = RELATIONSHIP_INCEST_OPINION[view];
          return [OPINION_RELATION_LABELS[view], RELATIONSHIP_IMPORTANCE[view], signed(RELATIONSHIP_OPINION[view] ?? 0), thought ? signed(FAMILY_DEATH_MOOD[thought]) : '—', incest === undefined ? '—' : signed(incest)];
        }), sim('relationship-state.ts', 'RELATIONSHIP_IMPORTANCE'))],
      fidelity: 'core', fidelityNote: 'Les relations dérivées existent depuis les schémas 580 (parenté de sang) et 617 (alliance). Le réfugié à terre d’un site de secours peut depuis le schéma 625 être de la famille d’un colon (parent, enfant ou fratrie) ; depuis le schéma 637, le naufragé d’une capsule, la personne qui rejoint par une quête ou en récompense et les nouveaux vagabonds de fin de partie naissent aussi avec la parenté de Core (règle « Parenté et implants à la naissance ») ; le voyageur qui demande à rejoindre et l’ancienne quête d’asile hors campagne gardent la parenté de l’adaptation locale.',
      notes: ['docs/development/parente-derivee-617-20261215.md', 'docs/development/lot-580-20261211.md'], related: ['meurtre', 'souvenirs'],
    }),
    rule(M, {
      id: 'ruptures', title: 'Seuils de rupture et crises',
      text: 'Le seuil de rupture mineure vaut {minor} plus les décalages des traits ; le seuil majeur en vaut les quatre septièmes et l’extrême un septième. Il faut rester plus de {exposure} tics du jeu de base sous un seuil ; un tirage a alors lieu avec un délai moyen de {m0} jours (mineure), {m1} (majeure) ou {m2} (extrême). La crise est tirée au poids parmi celles de l’intensité la plus haute possible. Après la crise vient une catharsis de {catharsis} jours.',
      formula: 'mineur = {minor} + traits ; majeur = mineur × quatre septièmes ; extrême = mineur ÷ sept',
      values: [
        pinned('minor', 'Seuil mineur de base', 35, sim('traits.ts', 'minorBreakThreshold'), 'Math.min(50,(35+'),
        pinned('exposure', 'Exposition requise', 2000, sim('mental-break.ts', 'updateMentalBreak'), 'm.below[2]>2000?2'),
        code('m0', 'Délai moyen, rupture mineure', BREAK_MTB_DAYS[0], sim('mental-state.ts', 'BREAK_MTB_DAYS'), 'jours'),
        code('m1', 'Délai moyen, rupture majeure', BREAK_MTB_DAYS[1], sim('mental-state.ts', 'BREAK_MTB_DAYS'), 'jours'),
        code('m2', 'Délai moyen, rupture extrême', BREAK_MTB_DAYS[2], sim('mental-state.ts', 'BREAK_MTB_DAYS'), 'jours'),
        code('catharsis', 'Durée de la catharsis', days(CATHARSIS_DURATION), sim('mental-state.ts', 'CATHARSIS_DURATION'), 'jours'),
      ],
      tables: [table('crises', 'Crises mentales', ['Crise', 'Intensité', 'Poids', 'Durée (jours du jeu de base)', 'Délai moyen de guérison (jours)'],
        Object.values(MENTAL_CRISIS_CATALOG).map(c => [c.label, ['mineure', 'majeure', 'extrême'][c.intensity] ?? `${c.intensity}`, c.weight, `${formatNumber(c.minCore / 60000)} à ${formatNumber(c.maxCore / 60000)}`, c.recoveryMtb]), sim('mental-catalog.ts', 'MENTAL_CRISIS_CATALOG'))],
      fidelity: 'core', notes: ['docs/development/mental-break.md', 'docs/gameplay/mood-pool-v350.md'], related: ['base', 'competences.traits'],
    }),
    rule(M, {
      id: 'destructions', title: 'Destruction ciblée, dans sa chambre et rage sadique',
      text: 'Une crise de destruction ciblée vise une chose d’au moins {min} de valeur (valeur fois quantité), tirée au hasard pondéré par cette valeur, jusqu’à la détruire. Une crise de destruction dans sa chambre n’éclate que si le lit du colon est dans une pièce fermée qui contient une chose destructible : elle vise ce que la pièce contient et ce qui la borde, murs et porte compris. Une rage sadique frappe les prisonniers debout de la colonie avec les coups du corps (poings, dents, tête), jamais l’arme tenue, et cesse après {hits} attaques. Une crise de destruction redonne un coup dès que le précédent finit.',
      values: [
        code('min', 'Valeur minimale d’une cible', TARGETED_TANTRUM_MIN_VALUE, sim('tantrum-variants.ts', 'TARGETED_TANTRUM_MIN_VALUE')),
        code('hits', 'Attaques d’une rage sadique', SADISTIC_RAGE_MAX_HITS, sim('tantrum-variants.ts', 'SADISTIC_RAGE_MAX_HITS')),
      ],
      fidelity: 'core', fidelityNote: 'Les objets au sol de grande valeur ne sont pas encore visés ; la cible d’une destruction ciblée est revérifiée périodiquement plutôt qu’à chaque tic.', notes: ['docs/development/crises-destruction-variantes-20261213.md'], related: ['ruptures'],
    }),
    rule(M, {
      id: 'frenesies', title: 'Frénésies de drogue et catatonie',
      text: 'Une frénésie de drogue vise une drogue de la carte, hors du brouillard, sous un toit ou à courte distance, et atteignable ; jamais le luciférium. La frénésie majeure prend une drogue douce, l’extrême une drogue dure, ou une douce à défaut. Son poids grandit avec chaque dépendance dont la drogue est atteignable et avec l’attirance pour les drogues ; l’abstinent n’en a pas. La catatonie couche le colon presque inconscient pendant {min} à {max} jours du jeu de base, puis lui donne la catharsis.',
      values: [
        code('min', 'Durée minimale de la catatonie', CATATONIC_MIN_CORE / 60000, sim('catatonic-state.ts', 'CATATONIC_MIN_CORE'), 'jours'),
        code('max', 'Durée maximale de la catatonie', CATATONIC_MAX_CORE / 60000, sim('catatonic-state.ts', 'CATATONIC_MAX_CORE'), 'jours'),
      ],
      fidelity: 'core', fidelityNote: 'Les dépendances sont parcourues dans l’ordre des drogues de Core, non dans l’ordre où le colon les a contractées.', notes: ['docs/development/frenesies-drogue-catatonie-20261213.md'], related: ['ruptures'],
    }),
    rule(M, {
      id: 'evasions-sauvetages', title: 'Évasions, emprisonnement et sauvetages',
      text: 'Quand un prisonnier de la colonie quitte la carte à pied sans avoir été libéré, chaque colon vivant, sur la carte ou en caravane, sauf un psychopathe, garde « un prisonnier s’est évadé » ({escaped}) pendant {escapedDays} jours ; toutes les évasions se cumulent dans un même souvenir. Un colon arrêté puis libéré, ou une personne sauvage libérée, garde « a été emprisonné » ({imprisoned}) pendant {imprisonedDays} jours. La personne secourue qui accepte l’offre d’aide et rejoint la colonie garde « secouru » ({rescued}) pendant {rescuedDays} jours, ainsi que « m’a recruté » et « m’a secouru » ({rescuedMe} d’opinion) envers son sauveteur.',
      values: [
        code('escaped', 'Humeur d’une évasion', MOOD_POOL_MEMORIES_350['colony-prisoner-escaped'].offset, sim('mood-pool-memories-350.ts', 'MOOD_POOL_MEMORIES_350')),
        code('escapedDays', 'Durée du souvenir d’évasion', MOOD_POOL_MEMORIES_350['colony-prisoner-escaped'].duration / TICKS_PER_DAY, sim('mood-pool-memories-350.ts', 'MOOD_POOL_MEMORIES_350'), 'jours'),
        code('imprisoned', 'Humeur après l’emprisonnement', MOOD_POOL_MEMORIES_350['was-imprisoned'].offset, sim('mood-pool-memories-350.ts', 'MOOD_POOL_MEMORIES_350')),
        code('imprisonedDays', 'Durée du souvenir d’emprisonnement', MOOD_POOL_MEMORIES_350['was-imprisoned'].duration / TICKS_PER_DAY, sim('mood-pool-memories-350.ts', 'MOOD_POOL_MEMORIES_350'), 'jours'),
        code('rescued', 'Humeur d’une personne secourue', MOOD_POOL_MEMORIES_350.rescued.offset, sim('mood-pool-memories-350.ts', 'MOOD_POOL_MEMORIES_350')),
        code('rescuedDays', 'Durée du souvenir de secours', MOOD_POOL_MEMORIES_350.rescued.duration / TICKS_PER_DAY, sim('mood-pool-memories-350.ts', 'MOOD_POOL_MEMORIES_350'), 'jours'),
        code('rescuedMe', 'Opinion envers le sauveteur', GRUDGE_RULES['rescued-me-offering-help'].offset, sim('grudge-rules.ts', 'GRUDGE_RULES')),
      ],
      fidelity: 'core', fidelityNote: 'La parenté des réfugiés secourus est absente ; une personne sauvage ne peut pas encore être capturée, donc pas libérée.', notes: ['docs/development/pensees-prison-sauvetage-20261213.md'], related: ['rancunes', 'culpabilite'],
    }),
    rule(M, {
      id: 'culpabilite', title: 'Culpabilité',
      text: 'Une personne devient coupable pendant {days} jour quand elle frappe, tire ou lance une grenade sur un colon, un colon arrêté ou un animal de la colonie qui n’est pas en crise agressive, sauf si elle est mobilisée ; quand elle tombe à terre en attaquant la colonie (jamais le garde d’une caravane marchande) ; et à chaque instant d’une révolte de prisonniers. Une personne en crise agressive (rage, frénésie meurtrière, bagarre…) est coupable tant que dure la crise. Exécuter une personne coupable, l’euthanasier ou la tuer en prélevant ses organes donne « exécution justifiée » ({justified}) au lieu de {executed}. Quand un prisonnier innocent meurt autrement que par une exécution, les colons de la carte, sauf le responsable (l’auteur du coup, sinon le colon libre le plus proche), un psychopathe et un assoiffé de sang, gardent « mort d’un prisonnier innocent » ({innocent}) pendant {innocentDays} jours. Bannir une personne coupable ne donne aucune pensée de bannissement, et un colon coupable accepte toujours d’être arrêté. Le bouton « Exécuter » de la fiche d’un colon coupable le désigne : un geôlier va le trouver et l’égorge, et les témoins gardent « exécution justifiée » ({colonistJustified}, un psychopathe excepté) ; la désignation s’efface quand la culpabilité expire. Un colon coupable à terre peut être capturé par un colon même non mobilisé. La fiche de la personne montre la culpabilité, son temps restant et l’exécution ordonnée.',
      values: [
        code('days', 'Durée de la culpabilité', GUILTY_DURATION_613 / TICKS_PER_DAY, sim('guilt-613.ts', 'GUILTY_DURATION_613'), 'jour'),
        code('justified', 'Humeur d’une exécution justifiée', DEATH_THOUGHT_RULES['guest-executed-justified613'].offset, sim('death-thoughts-rules.ts', 'DEATH_THOUGHT_RULES')),
        code('executed', 'Humeur d’une exécution', DEATH_THOUGHT_RULES['guest-executed'].offset, sim('death-thoughts-rules.ts', 'DEATH_THOUGHT_RULES')),
        code('innocent', 'Humeur de la mort d’un prisonnier innocent', DEATH_THOUGHT_RULES['prisoner-died-innocent613'].offset, sim('death-thoughts-rules.ts', 'DEATH_THOUGHT_RULES')),
        code('innocentDays', 'Durée du souvenir', DEATH_THOUGHT_RULES['prisoner-died-innocent613'].duration / TICKS_PER_DAY, sim('death-thoughts-rules.ts', 'DEATH_THOUGHT_RULES'), 'jours'),
        code('colonistJustified', 'Humeur de l’exécution d’un colon coupable', DEATH_THOUGHT_RULES['colonist-executed-justified613'].offset, sim('death-thoughts-rules.ts', 'DEATH_THOUGHT_RULES')),
      ],
      fidelity: 'core', fidelityNote: 'Les pensées d’exécution gardent chacune leur limite de cumul au lieu d’une limite commune par pensée de Core.', notes: ['docs/development/culpabilite-ventes-613-20261214.md', 'docs/development/bannissement-execution-616-20261214.md'], related: ['evasions-sauvetages', 'rancunes', 'bannissement-caravane'],
    }),
    rule(M, {
      id: 'bannissement-caravane', title: 'Bannir depuis une caravane',
      text: 'Dans la fenêtre d’une caravane sur la carte du monde, chaque colon, prisonnier de la colonie et animal apprivoisé a un bouton « Bannir », refusé pour le dernier colon. Le membre est abandonné à une mort probable s’il est à terre, saigne de plus de {bleed} par jour, porte une maladie ou une blessure mortelle, ou si la température moyenne de cette période de l’année sur la case sort de sa plage de confort élargie de {margin} °C. Les colons gardent alors « colon banni » ({banished}) ou « colon banni vers la mort » ({banishedToDie}, ses proches le pleurent comme un mort) ; un prisonnier banni vers la mort donne « prisonnier banni vers la mort » ({prisoner}) pendant {prisonerDays} jours ; un animal donne « compagnon lié banni » ({animal}) à son maître lié, ou sa mort s’il est abandonné à la mort. Rien de cela pour une personne coupable, et jamais pour un psychopathe. Son inventaire reste à la caravane, ses vêtements et son équipement partent avec lui. Abandonné à la mort, il meurt dans {deathChance} % des cas, sinon ses blessures non permanentes guérissent et il devient immunisé contre ses maladies. Le colon banni rejoint une faction humaine au hasard ; il reste une personne du monde.',
      values: [
        code('banished', 'Humeur d’un colon banni', MOOD_POOL_MEMORIES_350['colonist-banished'].offset, sim('mood-pool-memories-350.ts', 'MOOD_POOL_MEMORIES_350')),
        code('banishedToDie', 'Humeur d’un colon banni vers la mort', MOOD_POOL_MEMORIES_350['colonist-banished-to-die'].offset, sim('mood-pool-memories-350.ts', 'MOOD_POOL_MEMORIES_350')),
        code('prisoner', 'Humeur d’un prisonnier banni vers la mort', DEATH_THOUGHT_RULES['prisoner-banished-to-die616'].offset, sim('death-thoughts-rules.ts', 'DEATH_THOUGHT_RULES')),
        code('prisonerDays', 'Durée du souvenir', DEATH_THOUGHT_RULES['prisoner-banished-to-die616'].duration / TICKS_PER_DAY, sim('death-thoughts-rules.ts', 'DEATH_THOUGHT_RULES'), 'jours'),
        code('animal', 'Humeur d’un compagnon lié banni', DEATH_THOUGHT_RULES['bonded-animal-banished616'].offset, sim('death-thoughts-rules.ts', 'DEATH_THOUGHT_RULES')),
        code('deathChance', 'Mort d’un membre abandonné à la mort', DEATH_CHANCE_BANISHED_TO_DIE_616 * 100, sim('caravan-banish-616.ts', 'DEATH_CHANCE_BANISHED_TO_DIE_616'), '%'),
        pinned('bleed', 'Saignement qui abandonne à la mort (par jour)', 0.4, sim('banish-risk-378.ts', 'clinicallyLeftToDie378'), 'medicalBleed(h)>.4'),
        pinned('margin', 'Élargissement de la plage de confort', 10, sim('caravan-banish-616.ts', 'safeRange'), 'min:min-10,max:max+10', '°C'),
      ],
      fidelity: 'core', fidelityNote: 'Un animal banni devient un animal du monde sans faction (Core le donne à une faction tirée au hasard ; on ne le revoit dans aucun des deux). Le bannissement depuis une capsule de transport n’existe pas : une capsule qui ne peut pas atterrir réessaie au lieu de proposer de bannir.', notes: ['docs/development/bannissement-execution-616-20261214.md'], related: ['culpabilite', 'evasions-sauvetages'],
    }),
    rule(M, {
      id: 'rancunes', title: 'Rancunes',
      text: 'Un coup de violence extérieure non arrêté par un bouclier laisse à la victime le souvenir « m’a blessé » contre un auteur humain qui n’est pas son ennemi, ou de sa faction pendant un état mental ; un nouveau coup du même auteur le remplace. Le patient qui survit à un échec d’opération garde « a raté mon opération » contre le chirurgien. Un prisonnier a {prisoner} d’opinion envers chaque membre de la faction qui le détient, et toute personne a {disfigured} envers une connaissance défigurée (œil, oreille, nez, mâchoire ou langue blessés ou perdus sans prothèse), sauf si elle est aveugle, bienveillante ou ascète.',
      values: [
        pinned('prisoner', 'Opinion du prisonnier envers ses geôliers', -25, sim('trait-opinions-361.ts', 'traitOpinionCauses361'), "cause('holding-me-prisoner',-25"),
        pinned('disfigured', 'Opinion envers une personne défigurée', -15, sim('trait-opinions-361.ts', 'traitOpinionCauses361'), "cause('disfigured',-15"),
      ],
      tables: [table('rancunes', 'Souvenirs de rancune', ['Souvenir', 'Opinion', 'Durée (jours)'],
        Object.values(GRUDGE_RULES).filter(r => r.offset < 0).map(r => [r.label, signed(r.offset), r.days]), sim('grudge-rules.ts', 'GRUDGE_RULES'))],
      fidelity: 'core', fidelityNote: 'Un coup mortel ne laisse pas de souvenir au mort ; les pensées des idéologies sont absentes.', notes: ['docs/development/rancunes-opinion-20261213.md'], related: ['meurtre'],
    }),
    rule(M, {
      id: 'pensees-audit-620', title: 'Pensées complétées d’après les définitions du jeu de base',
      text: 'Au stade étourdi de l’anesthésie, y compris hors de la carte, une personne gagne {anesthetic} d’humeur ; sans langue et sans pièce ajoutée sur la langue, la mâchoire, la tête ou le cou, elle perd {tongue}. Un pyromane dont l’arme principale est incendiaire gagne {pyroHappy}, même hors de la carte, et {pyroUsed} pendant {pyroDays} jour après avoir lancé une arme incendiaire sur un ennemi ou près de lui. Qui partage un lit double avec quelqu’un qui n’est ni amant, ni fiancé, ni conjoint subit la valeur de la formule, calculée sur le voisin de lit qu’il apprécie le moins, sans jamais dépasser zéro. Un colon dont la caravane se prépare depuis {earlyHours} heures gagne {early} d’humeur, depuis {lateHours} heures {late} ; mobilisé, il perd cette pensée. Un abstinent a {addict} d’opinion envers une personne dépendante et {drunk} envers une personne ivre. Un mariage donne à chaque époux la lune de miel et efface « a divorcé de moi » du couple ; le divorce, comme la mort d’un époux, retire à chacun tous les souvenirs de mariage et la lune de miel du couple, et le divorce laisse à celui qui est quitté le souvenir « a divorcé de moi » et son humeur ; une demande en mariage refusée laisse les trois souvenirs du tableau, une demande acceptée les efface. Un vêtement qui ne craint pas l’usure, comme la ceinture bouclier, n’entre plus dans la pensée de vêtement abîmé.',
      formula: 'min(zéro ; {bedPerOpinion} × opinion + {bedBase})',
      values: [
        code('anesthetic', 'Ivresse de l’anesthésique', THOUGHTS_620.anestheticHigh, sim('thoughts-audit-620.ts', 'THOUGHTS_620')),
        code('tongue', 'Langue manquante', THOUGHTS_620.missingTongue, sim('thoughts-audit-620.ts', 'THOUGHTS_620')),
        code('pyroHappy', 'Pyromane armé de feu', THOUGHTS_620.pyromaniacHappy, sim('thoughts-audit-620.ts', 'THOUGHTS_620')),
        code('pyroUsed', 'A usé d’une arme incendiaire', MOOD_POOL_MEMORIES_350['pyro-used'].offset, sim('mood-pool-memories-350.ts', 'MOOD_POOL_MEMORIES_350')),
        code('pyroDays', 'Durée de ce souvenir (jours)', MOOD_POOL_MEMORIES_350['pyro-used'].duration / TICKS_PER_DAY, sim('mood-pool-memories-350.ts', 'MOOD_POOL_MEMORIES_350')),
        code('bedPerOpinion', 'Poids de l’opinion du voisin de lit', THOUGHTS_620.sharedBedPerOpinion, sim('thoughts-audit-620.ts', 'THOUGHTS_620')),
        code('bedBase', 'Terme fixe du lit partagé', THOUGHTS_620.sharedBedBase, sim('thoughts-audit-620.ts', 'THOUGHTS_620')),
        code('earlyHours', 'Attente de caravane, première étape (heures)', THOUGHTS_620.travelEarlyHours, sim('thoughts-audit-620.ts', 'THOUGHTS_620')),
        code('early', 'Impatient de voyager', THOUGHTS_620.travelEarly, sim('thoughts-audit-620.ts', 'THOUGHTS_620')),
        code('lateHours', 'Attente de caravane, seconde étape (heures)', THOUGHTS_620.travelLateHours, sim('thoughts-audit-620.ts', 'THOUGHTS_620')),
        code('late', 'Très excité à l’idée du voyage', THOUGHTS_620.travelLate, sim('thoughts-audit-620.ts', 'THOUGHTS_620')),
        pinned('addict', 'Opinion d’un abstinent envers un dépendant', -25, sim('trait-opinions-361.ts', 'traitOpinionCauses361'), "cause('teetotaler-vs-addict',-25"),
        pinned('drunk', 'Opinion d’un abstinent envers un ivre', -10, sim('trait-opinions-361.ts', 'traitOpinionCauses361'), "cause('drunk',-10"),
      ],
      tables: [table('souvenirs-romance-620', 'Souvenirs de mariage, de divorce et de demande refusée', ['Souvenir', 'Valeur', 'Durée (jours)', 'Cumul au plus'],
        ROMANCE_KINDS_620.map(kind => { const r = ROMANCE_MEMORY_DEFINITIONS[kind]; return [r.label, signed(r.offset), r.days, r.limit]; }), sim('romance-memories.ts', 'ROMANCE_MEMORY_DEFINITIONS'))],
      fidelity: 'core', fidelityNote: 'Les grappes mécaniques, le chef ennemi vaincu et le vêtement sexué sont absents ; la vente ou l’enlèvement d’un époux retire ses souvenirs de mariage comme sa mort (schéma 625). La puanteur de pourriture (schéma 632) et les drogues forcées (schéma 640) ont leurs propres règles.',
      notes: ['docs/development/pensees-audit-620-20261215.md'], related: ['souvenirs', 'rancunes'],
    }),
    rule(M, {
      id: 'pensees-restantes-634', title: 'Nudité, cellule, manuel et récits qui marquent',
      text: 'Une personne sans pantalon, ou sans haut pour une femme, a {naked} d’humeur, y compris hors de la carte ; un nudiste et une personne sauvage n’en ont pas, et qui n’a plus de jambes n’a pas besoin de pantalon. Un prisonnier non ascète juge la pièce où il se trouve selon son impression : cellule s’il n’y a qu’un lit, dortoir carcéral à partir de deux, sans effet dès qu’un lit non réservé aux prisonniers touche la pièce. Pendant qu’on lit, une passion pour l’intellectuel donne {likes}, ou {loves} pour une passion dévorante. Lire un manuel qui enseigne une compétence pour laquelle on a une passion donne {interested}, ou {amazed} pour une passion dévorante, le temps de la lecture. Certains actes restent dans les récits : tant que dure le récit, un colon juge son auteur selon le tableau, à pleine force pendant {full} % de la durée puis de moins en moins. Manger de la chair humaine crue laisse aux autres colons et aux prisonniers de la colonie un souvenir de {raw} d’opinion pendant {rawDays} jours, sauf aux cannibales et à qui a lui-même dépecé un humain ou mangé de sa chair crue depuis moins de {own} jours.',
      values: [
        code('naked', 'Nu', NAKED_MOOD_634, sim('thoughts-634.ts', 'NAKED_MOOD_634')),
        code('likes', 'J’aime lire', LOVE_READING_MOODS_634[0], sim('thoughts-634.ts', 'LOVE_READING_MOODS_634')),
        code('loves', 'J’aime vraiment lire', LOVE_READING_MOODS_634[1], sim('thoughts-634.ts', 'LOVE_READING_MOODS_634')),
        code('interested', 'Manuel intéressant', TEXTBOOK_MOODS_634[0], sim('thoughts-634.ts', 'TEXTBOOK_MOODS_634')),
        code('amazed', 'Manuel passionnant', TEXTBOOK_MOODS_634[1], sim('thoughts-634.ts', 'TEXTBOOK_MOODS_634')),
        pinned('full', 'Part de la durée d’un récit à pleine force', 70, sim('tale-opinions-634.ts', 'taleOpinionFactor634'), 'HOLD_634=Math.fround(.7)', '%'),
        code('raw', 'A mangé de la chair humaine crue', RAW_HUMAN_OPINION_634, sim('tale-opinions-634.ts', 'RAW_HUMAN_OPINION_634')),
        code('rawDays', 'Durée de ce souvenir (jours)', RAW_HUMAN_DAYS_634, sim('tale-opinions-634.ts', 'RAW_HUMAN_DAYS_634')),
        code('own', 'Ancienneté des récits qui retirent ce jugement (jours)', TALE_DAYS_634.ButcheredHumanlikeCorpse, sim('tale-opinions-634.ts', 'TALE_DAYS_634')),
      ],
      tables: [
        table('recits-634', 'Récits jugés par les colons', ['Récit', 'Opinion envers l’auteur', 'Durée (jours)'],
          Object.values(TALE_OPINIONS_634).map(r => [r.label, signed(r.offset), TALE_DAYS_634[r.def]]), sim('tale-opinions-634.ts', 'TALE_OPINIONS_634')),
        table('cellule-634', 'Humeur d’un prisonnier selon l’impression de sa pièce', ['Impression', 'Cellule', 'Dortoir carcéral'],
          IMPRESSION_LABELS.map((label, i) => [label, PRISON_CELL_THOUGHTS_634[i] ? signed(PRISON_CELL_THOUGHTS_634[i]![1]) : '—', PRISON_BARRACKS_THOUGHTS_634[i] ? signed(PRISON_BARRACKS_THOUGHTS_634[i]![1]) : '—']),
          sim('thoughts-634.ts', 'PRISON_CELL_THOUGHTS_634')),
      ],
      fidelity: 'core', fidelityNote: 'Le souvenir de la chair crue est donné aux colons et aux prisonniers de la colonie. Le chef ennemi vaincu, les grappes mécaniques et le vêtement sexué restent absents ; les drogues forcées ont leur règle (schéma 640).',
      notes: ['docs/development/pensees-restantes-634-20261217.md'], related: ['pensees-audit-620', 'souvenirs', 'culpabilite'],
    }),
    rule(M, {
      id: 'drogues-forcees-640', title: 'Faire prendre une drogue à quelqu’un',
      text: 'Un colon libre dont le travail Médecin est actif peut faire prendre une drogue à un autre colon ou à un prisonnier détenu, couché dans un lit (endormi, alité ou à terre dans un lit) : clic droit sur la personne, « Faire prendre une drogue à… », puis la drogue, prise dans la pile atteignable la plus proche. Il va chercher une dose, l’apporte au chevet et travaille le temps d’ingestion de la drogue, sans vitesse de travail ni expérience, puis la personne l’ingère avec tous ses effets (euphorie, tolérance, dépendance, surdose, nourriture). L’administration ne rate jamais et ne coûte aucune relation. Un abstinent forcé à prendre une drogue non médicale garde « m’a forcé à prendre de la drogue » ({drugsOpinion} d’opinion envers le médecin pendant {drugsDays} jours, un par médecin) et « forcé à prendre de la drogue » ({drugsMood} d’humeur pendant {moodDays} jours) ; à défaut, un puriste du corps forcé à prendre du luciférium garde « m’a forcé à prendre du luciférium » ({lucOpinion} pendant {lucDays} jours) et son humeur ({lucMood}). Le menu le signale avant l’ordre.',
      values: [
        code('drugsOpinion', 'M’a forcé à prendre de la drogue', GRUDGE_RULES['forced-me-drugs'].offset, sim('grudge-rules.ts', 'GRUDGE_RULES')),
        code('drugsDays', 'Durée de ce souvenir (jours)', GRUDGE_RULES['forced-me-drugs'].days, sim('grudge-rules.ts', 'GRUDGE_RULES')),
        code('drugsMood', 'Forcé à prendre de la drogue', MOOD_POOL_MEMORIES_350['forced-drugs-mood'].offset, sim('mood-pool-memories-350.ts', 'MOOD_POOL_MEMORIES_350')),
        code('moodDays', 'Durée de l’humeur (jours)', MOOD_POOL_MEMORIES_350['forced-drugs-mood'].duration / TICKS_PER_DAY, sim('mood-pool-memories-350.ts', 'MOOD_POOL_MEMORIES_350')),
        code('lucOpinion', 'M’a forcé à prendre du luciférium', GRUDGE_RULES['forced-me-luciferium'].offset, sim('grudge-rules.ts', 'GRUDGE_RULES')),
        code('lucDays', 'Durée de ce souvenir (jours)', GRUDGE_RULES['forced-me-luciferium'].days, sim('grudge-rules.ts', 'GRUDGE_RULES')),
        code('lucMood', 'Forcé à prendre du luciférium', MOOD_POOL_MEMORIES_350['forced-luciferium-mood'].offset, sim('mood-pool-memories-350.ts', 'MOOD_POOL_MEMORIES_350')),
      ],
      tables: [table('drogues-640', 'Drogues que l’on peut faire prendre', ['Drogue', 'Catégorie', 'Travail (secondes de jeu)'],
        ADMINISTERED_DRUG_ITEMS_640.map(item => [drugLabel640(item), ADMINISTERED_DRUGS_640[item].category === 'medical' ? 'médicale' : ADMINISTERED_DRUGS_640[item].category === 'hard' ? 'dure' : 'sociale', formatNumber(ADMINISTERED_DRUGS_640[item].workTicks * 10 / CORE_TICKS_PER_SECOND)]), sim('administer-drug-640.ts', 'ADMINISTERED_DRUGS_640'))],
      fidelity: 'adaptation', fidelityNote: 'Dans RimWorld, c’est une opération de l’onglet Santé que le médecin fait de lui-même quand le patient s’est couché ; ici c’est un ordre direct, refusé tant que la personne n’est pas couchée dans un lit, et la dose reste dans les mains du médecin pendant le travail. Les invités et les animaux ne peuvent pas en recevoir.',
      notes: ['docs/development/drogues-forcees-640-20261219.md'], related: ['rancunes', 'pensees-audit-620'],
    }),
    rule(M, {
      id: 'romance-625', title: 'Romance, liaisons et parenté d’un réfugié',
      text: 'Une avance amoureuse n’est possible qu’entre personnes d’au moins {rampStart} ans (l’attirance monte de zéro à plein entre {rampStart} et {adultAge} ans), à mon opinion d’au moins {minOpinion} de part et d’autre, et si l’attirance de celui qui avance vaut au moins {minChance} ; la courbe d’âge est celle de RimWorld, selon le sexe de celui qui regarde, puis le lien de parenté, l’orientation et la beauté. Le poids pour être choisi comme initiateur est {selection} × l’attirance (de {minChance} à plein) × l’opinion (de {minOpinion} à {fullOpinion}) ; il est multiplié par {womanFactor} pour une femme qui n’est pas gaie et par {sameSexFactor} pour une paire de même sexe sauf si les deux sont gais (ou pour une paire de sexes différents dont l’un est gai). Une personne qui a déjà un amant, un fiancé ou un conjoint vivant n’est plus écartée. Quand elle a exactement un lien amoureux vivant, elle n’avance qu’à contrecœur : son poids est multiplié par une valeur qui va de zéro (partenaire apprécié à {fondOpinion} ou plus) à plein (partenaire à {coldOpinion} ou moins) ; avec deux liens ou plus, rien ne la retient. La chance de réussite est {success} × l’attirance du destinataire × son opinion (de {minOpinion} à {fullOpinion}) ; un destinataire déjà engagé la multiplie par {loverFactor} (amant), {fianceFactor} (fiancé) ou {spouseFactor} (conjoint), par l’opinion de son partenaire (plein à zéro, de {fullOpinion} à zéro) et par le complément de son attirance pour ce partenaire. Quand l’avance réussit, chacun des deux qui n’avait qu’un lien amoureux vivant rompt avec son amant, ou son fiancé à défaut (jamais avec un conjoint) : le partenaire quitté devient ex-amant et reçoit « m’a trompé » ({cheatedOpinion} d’opinion pendant {cheatedDays} jours) et « trompé par » ({cheatedMood} d’humeur pendant {cheatedMoodDays} jours, deux au plus) envers celui qui a trompé. Une lettre d’infidélité (négative) paraît si l’un des deux reste avec deux liens amoureux vivants, sinon une lettre de nouveaux amants si un ancien partenaire est quitté. Un conjoint dont le partenaire a une liaison ({affair}) l’ajoute à son opinion de lui ; une demande en mariage est refusée si l’un des deux a déjà un fiancé ou un conjoint vivant. La vente ou l’enlèvement d’un époux retire à son conjoint vivant tous les souvenirs de noces et de lune de miel, comme sa mort. Enfin, le réfugié à terre d’un site de secours est de la famille d’un colon avec la chance {nobody} de ne l’être de personne (plus {perColonist} par colon, contre le poids {colonistWeight} d’un colon, multiplié par les facteurs de faction de la règle « Parenté et implants à la naissance ») : si le colon apparenté voit le réfugié rejoindre la colonie, il gagne « a secouru » ({rescued}, {rescuedDays} jours, cinq au plus) ; si le réfugié meurt ou si le site expire sans visite, il subit « n’a pas pu secourir » ({failed}, {failedDays} jours, cinq au plus).',
      values: [
        pinned('rampStart', 'Âge où la courbe d’âge commence à monter (ans)', 16, sim('romance-core-625.ts', 'lovinAgeFactor625'), 'inverseLerp625(16,18,years)'),
        pinned('adultAge', 'Âge où la courbe d’âge est entière (ans)', 18, sim('romance-core-625.ts', 'lovinAgeFactor625'), 'inverseLerp625(16,18,years)'),
        pinned('fullOpinion', 'Opinion qui donne tout le poids', 100, sim('romance.ts', 'romanceSelectionWeight'), 'inverseLerp(5,100,opinion)'),
        pinned('fondOpinion', 'Opinion du partenaire qui retient le plus', 50, sim('romance-core-625.ts', 'initiatorLoveFactor625'), 'inverseLerp625(50,-50,bestOpinion)'),
        pinned('coldOpinion', 'Opinion du partenaire qui ne retient plus', -50, sim('romance-core-625.ts', 'initiatorLoveFactor625'), 'inverseLerp625(50,-50,bestOpinion)'),
        pinned('minOpinion', 'Opinion minimale de chacun', 5, sim('romance.ts', 'romanceSelectionWeight'), 'chance<.15||opinion<5'),
        pinned('minChance', 'Attirance minimale du poids de sélection', 0.15, sim('romance.ts', 'romanceSelectionWeight'), 'chance<.15||opinion<5'),
        pinned('selection', 'Facteur du poids de sélection', 1.15, sim('romance.ts', 'romanceSelectionWeight'), '1.15*selectionSexFactor625'),
        pinned('womanFactor', 'Facteur d’une initiatrice qui n’est pas gaie', 0.15, sim('romance-core-625.ts', 'selectionSexFactor625'), "gayA?1:sexA==='female'?.15:1"),
        pinned('sameSexFactor', 'Facteur d’une paire de même sexe (ou mixte avec un gai)', 0.15, sim('romance-core-625.ts', 'selectionSexFactor625'), '(gayA&&gayB?1:.15):(gayA||gayB?.15:1)'),
        pinned('success', 'Chance de réussite de base', 0.6, sim('romance.ts', 'romanceSuccessChance'), '.6*secondary(world,b,a)'),
        pinned('loverFactor', 'Facteur d’un destinataire qui a un amant', 0.6, sim('romance-core-625.ts', 'recipientPartnerFactor625'), '?.6:fiance?.otherId===partner.otherId?.1:.3'),
        pinned('fianceFactor', 'Facteur d’un destinataire fiancé', 0.1, sim('romance-core-625.ts', 'recipientPartnerFactor625'), '?.6:fiance?.otherId===partner.otherId?.1:.3'),
        pinned('spouseFactor', 'Facteur d’un destinataire marié', 0.3, sim('romance-core-625.ts', 'recipientPartnerFactor625'), '?.6:fiance?.otherId===partner.otherId?.1:.3'),
        code('cheatedOpinion', 'M’a trompé (opinion)', ROMANCE_MEMORY_DEFINITIONS['cheated-opinion'].offset, sim('romance-memories.ts', 'ROMANCE_MEMORY_DEFINITIONS')),
        code('cheatedDays', 'Durée de « m’a trompé » (jours)', ROMANCE_MEMORY_DEFINITIONS['cheated-opinion'].days, sim('romance-memories.ts', 'ROMANCE_MEMORY_DEFINITIONS')),
        code('cheatedMood', 'Trompé par (humeur)', ROMANCE_MEMORY_DEFINITIONS['cheated-mood'].offset, sim('romance-memories.ts', 'ROMANCE_MEMORY_DEFINITIONS')),
        code('cheatedMoodDays', 'Durée de « trompé par » (jours)', ROMANCE_MEMORY_DEFINITIONS['cheated-mood'].days, sim('romance-memories.ts', 'ROMANCE_MEMORY_DEFINITIONS')),
        pinned('affair', 'Liaison de son conjoint (opinion)', -70, sim('love-relations-625.ts', 'affairOpinionOffset625'), '?0:-70'),
        code('colonistWeight', 'Poids d’un colon apparenté au réfugié', RESCUE_COLONIST_WEIGHT_625, sim('rescue-relatives-625.ts', 'RESCUE_COLONIST_WEIGHT_625')),
        code('nobody', 'Poids de « apparenté à personne » avec 3 colons', rescueNobodyWeight625(3), sim('rescue-relatives-625.ts', 'rescueNobodyWeight625')),
        code('perColonist', 'Poids de « apparenté à personne » par colon', rescueNobodyWeight625(1) - rescueNobodyWeight625(0), sim('rescue-relatives-625.ts', 'rescueNobodyWeight625')),
        code('rescued', 'A secouru (humeur)', ROMANCE_MEMORY_DEFINITIONS['rescued-relative-mood'].offset, sim('romance-memories.ts', 'ROMANCE_MEMORY_DEFINITIONS')),
        code('rescuedDays', 'Durée de « a secouru » (jours)', ROMANCE_MEMORY_DEFINITIONS['rescued-relative-mood'].days, sim('romance-memories.ts', 'ROMANCE_MEMORY_DEFINITIONS')),
        code('failed', 'N’a pas pu secourir (humeur)', ROMANCE_MEMORY_DEFINITIONS['failed-rescue-relative-mood'].offset, sim('romance-memories.ts', 'ROMANCE_MEMORY_DEFINITIONS')),
        code('failedDays', 'Durée de « n’a pas pu secourir » (jours)', ROMANCE_MEMORY_DEFINITIONS['failed-rescue-relative-mood'].days, sim('romance-memories.ts', 'ROMANCE_MEMORY_DEFINITIONS')),
      ],
      tables: [table('souvenirs-romance-625', 'Souvenirs de tromperie et de secours d’un parent', ['Souvenir', 'Valeur', 'Durée (jours)', 'Cumul au plus'],
        ROMANCE_KINDS_625.map(kind => { const r = ROMANCE_MEMORY_DEFINITIONS[kind]; return [r.label, signed(r.offset), r.days, r.limit]; }), sim('romance-memories.ts', 'ROMANCE_MEMORY_DEFINITIONS'))],
      fidelity: 'core', fidelityNote: 'Les poids, l’infidélité (le jeu de base la décourage par le précepte de l’idéologie classique, qui existe sans l’extension) et les deux souvenirs de secours suivent Core. Absents : les facteurs de grossesse et d’enfants communs de la demande en mariage (pas de grossesse humaine), la parenté de Core au-delà de parent, enfant et fratrie pour un réfugié, et l’âge minimal de 18 ans du couple qui s’aime au lit (toujours symétrique). Philanderer, Kind et Jealous n’existent pas dans la romance du jeu de base. Le message de Core devient une lettre.',
      notes: ['docs/development/romance-relations-625-20261215.md'], related: ['parente-derivee', 'pensees-audit-620'],
    }),
    rule(M, {
      id: 'journal-interactions', title: 'Journal des interactions',
      text: 'Chaque interaction laisse une entrée : qui a parlé à qui, de quoi, et ce qui en est sorti (une bagarre, une avance refusée, une recrue). La partie garde les {limit} dernières. La phrase n’est pas enregistrée : elle est composée à l’affichage par une grammaire, à partir du numéro de l’entrée, et reste donc toujours la même. L’onglet Social montre les {social} dernières de la personne, à demi effacées après {fade} tics de RimWorld ; l’onglet Journal les range parmi ses combats. Un clic mène à l’autre personne.',
      values: [
        code('limit', 'Interactions gardées', PLAY_LOG_LIMIT_407, sim('history-407.ts', 'PLAY_LOG_LIMIT_407')),
        code('social', 'Interactions de l’onglet Social', SOCIAL_LINES_653, sim('pawn-log-653.ts', 'SOCIAL_LINES_653')),
        pinned('fade', 'Âge d’une interaction effacée', 7500, { file: 'src/ui3d/native-inspector.ts', symbol: 'interactionSpecs' }, 'logAge(world, line.at) > 7500', 'tics'),
      ],
      tables: [table('interactions', 'Les interactions racontées', ['Interaction', 'Définition du jeu de base'], CORE_INTERACTIONS_407.map(def => [INTERACTION_LABELS_653[def], def]), { file: 'src/ui3d/native-pawn-log-653.ts', symbol: 'INTERACTION_LABELS_653' })],
      sources: [sim('log-phrases-653.ts', 'interactionPhrase653'), sim('verse-grammar.ts', 'grammarResolve'), sim('history-407.ts', 'appendInteraction407')],
      fidelity: 'core', fidelityNote: 'PlayLog, PlayLogEntry_Interaction, GrammarResolver et InteractionCardUtility.DrawInteractionsLog du jeu de base ; phrases écrites pour Elsewhere, depuis le schéma 653.',
      notes: ['docs/development/journaux-interactions-653-20261222.md'], related: ['rancunes', 'combat.journal-combats'],
    }),
    rule(M, {
      id: 'avis-659', title: 'Lettres et messages',
      text: 'Tout événement important prévient le joueur. Les plus graves envoient une lettre, qui met en pause selon les réglages et mène à ce qu’elle décrit : évasion, proche parmi des arrivants, zone d’au moins {area} cases révélée, toit effondré sur quelque chose, plaie infectée, surdose, nouvelle dépendance, affection produite par le corps, mort d’un animal de la colonie, établissement vaincu. Les autres laissent un message en haut à gauche pendant {life} secondes : chef-d’œuvre, filon trouvé, saison qui change, guérison complète, effondrement d’épuisement, récolte perdue, nouvelle ruche, lit perdu, vêtement en loques, objet détruit par l’usure, rupture ou demande en mariage. Un clic sur le message mène à son sujet, et un même message ne revient pas aussitôt.',
      values: [
        code('area', 'Cases ouvertes d’une zone révélée', AREA_REVEALED_MIN_659, sim('notices-659.ts', 'AREA_REVEALED_MIN_659'), 'cases'),
        code('life', 'Durée d’un message', MESSAGE_LIFE_SECONDS_659, sim('messages-659.ts', 'MESSAGE_LIFE_SECONDS_659'), 's'),
      ],
      sources: [sim('messages-659.ts', 'sendMessage659'), sim('letters-352.ts', 'sendLetter352'), sim('health-notices-659.ts', 'infectionNotice659'), sim('material-notices-659.ts', 'advanceSeasons659')],
      fidelity: 'core', fidelityNote: 'LetterDef, MessageTypeDef, cible et regroupement du jeu de base, schéma 659 ; textes écrits pour Elsewhere. Écart : le seuil de la zone révélée est propre à Elsewhere, et une crise en caravane n’existe pas ici.',
      notes: ['docs/development/avis-recits-sante-659-20261222.md'], related: ['journal-interactions', 'recits-659'],
    }),
    rule(M, {
      id: 'recits-659', title: 'Récits et œuvres d’art',
      text: 'Les moments marquants laissent un récit que les œuvres et les tombes peuvent représenter. Chaque récit a un intérêt de départ, divisé à chaque œuvre qu’il inspire (par un plus trois fois leur nombre) et qui s’efface avec les jours. Un récit historique reste toujours ; un récit passager s’oublie après sa durée ; parmi les autres, seuls les {limit} plus intéressants qui n’ont inspiré aucune œuvre sont gardés. Presque tous ne concernent que les gens et les animaux du joueur.',
      values: [code('limit', 'Récits ordinaires sans œuvre gardés', UNUSED_VOLATILE_LIMIT_659, sim('tales-659.ts', 'UNUSED_VOLATILE_LIMIT_659'))],
      tables: [table('recits', 'Les récits', ['Récit', 'Durée'], CORE_TALES_407.filter(def => TALE_TEXTS_659[def]).map(def => {
        const kept = taleRule659(def);
        return [TALE_TEXTS_659[def]!.label, kept.kind === 'historical' ? 'pour toujours' : kept.kind === 'expirable' ? `${kept.days} jours` : 'tant qu’il intéresse'];
      }), sim('tales-659.ts', 'taleRule659'))],
      sources: [sim('tales-659.ts', 'recordTale659'), sim('art-tale-facts-408.ts', 'ART_TALE_FACTS_408')],
      fidelity: 'core', fidelityNote: 'TaleRecorder, TaleManager et TaleDef du jeu de base ; phrases écrites pour Elsewhere. Écart : les récits dont l’événement n’existe pas ici (naissance d’un enfant, chef de faction vaincu, prière) ne sont jamais enregistrés.',
      notes: ['docs/development/avis-recits-sante-659-20261222.md'], related: ['avis-659'],
    }),
    rule(M, {
      id: 'parente-naissance-637', title: 'Parenté et implants à la naissance',
      text: 'Une personne qui naît en cours de partie tire sa parenté comme RimWorld : parmi toutes les personnes connues, vivantes ou mortes, chaque lien possible (parent, enfant, frère ou sœur) pèse selon les âges, puis {differentFaction} si les deux n’ont pas la même faction, {hostile} si l’une est hostile à l’autre, {notPlayer} si l’autre est un colon et elle non, et enfin le facteur de colon de son producteur si l’autre est un colon ; « apparentée à personne » pèse {nobodyBase} plus {perPlayer} par personne de la faction du joueur. Le facteur de colon vaut {refugeeFactor} pour le naufragé d’une capsule, le réfugié à terre d’un site de secours et les nouveaux vagabonds de fin de partie (qui peuvent aussi être parents entre eux ou d’un colon mort), et {joinerFactor} pour la personne qui rejoint par une quête et celle d’une récompense. Le naufragé a une faction avec la chance {podFaction}, et ses blessures sont tirées jusqu’à ce qu’il soit à terre, plaies qui saignent comprises, en au plus {podTries} essais. Un naufragé ou une personne de quête porte un implant avec la chance {refugeeImplant} ; un nouveau vagabond, comme un colon, avec la chance {colonistImplant}.',
      values: [
        pinned('differentFaction', 'Facteur de deux factions différentes', 0.65, sim('arrival-relatives-637.ts', 'coreBaseGenerationFactor637'), 'factor*=.65'),
        pinned('hostile', 'Facteur d’une faction hostile', 0.7, sim('arrival-relatives-637.ts', 'coreBaseGenerationFactor637'), 'factor*=.7'),
        pinned('notPlayer', 'Facteur d’un colon pour qui n’est pas du joueur', 0.5, sim('arrival-relatives-637.ts', 'coreBaseGenerationFactor637'), 'factor*=.5'),
        code('nobodyBase', 'Poids de « apparentée à personne »', relationNobodyWeight637(0), sim('arrival-relatives-637.ts', 'relationNobodyWeight637')),
        code('perPlayer', 'Poids ajouté par personne du joueur', Math.round((relationNobodyWeight637(1) - relationNobodyWeight637(0)) * 10) / 10, sim('arrival-relatives-637.ts', 'relationNobodyWeight637')),
        code('refugeeFactor', 'Facteur de colon d’un réfugié ou d’un vagabond', REFUGEE_COLONIST_FACTOR_637, sim('arrival-relatives-637.ts', 'REFUGEE_COLONIST_FACTOR_637')),
        code('joinerFactor', 'Facteur de colon d’une personne de quête', JOINER_COLONIST_FACTOR_637, sim('arrival-relatives-637.ts', 'JOINER_COLONIST_FACTOR_637')),
        pinned('podFaction', 'Chance d’une faction pour le naufragé', 0.6, sim('pod-rescue-joining.ts', 'selectPodRescueOrigin'), '.4*0x100000000'),
        pinned('podTries', 'Essais pour mettre le naufragé à terre', 10, sim('pod-rescue.ts', 'openPod'), 'attempt<10'),
        code('refugeeImplant', 'Chance d’implant d’un réfugié', coreTechKind574('SpaceRefugee')![0], sim('raider-gear-574.ts', 'coreTechKind574')),
        code('colonistImplant', 'Chance d’implant d’un colon', coreTechKind574('Colonist')![0], sim('raider-gear-574.ts', 'coreTechKind574')),
      ],
      fidelity: 'core', fidelityNote: 'Les liens hors du sang que RimWorld tire ensuite (amant, conjoint, fiancé, ex) ne sont pas tirés ; la population pesée est celle que le jeu connaît (personnes de la carte, voyageurs, départs), pas toute la réserve du monde ; tirage sur la population entière plutôt que sur quarante échantillons (même espérance). Le naufragé avec une faction appartient toujours aux civils extérieurs. Les colons d’une nouvelle partie n’ont toujours ni implant ni parenté de sang entre eux.',
      notes: ['docs/development/refugies-quetes-637-20261219.md', 'docs/development/romance-relations-625-20261215.md'], related: ['parente-derivee', 'romance-625'],
    }),
    rule(M, {
      id: 'crises-malveillantes', title: 'Incitation à l’évasion et crise d’abattage',
      text: 'L’incitation à l’évasion n’éclate que s’il y a un prisonnier éveillé, debout et accessible : le colon va lui parler, la révolte part de ce prisonnier, puis la crise devient sans lettre une retraite dans sa chambre, sinon une errance triste. La crise d’abattage n’éclate que s’il y a un animal de la colonie accessible : le colon en abat un au hasard, sans désignation, attend {pause} tics du jeu de base avant le suivant, et la crise cesse au bout de {max} animaux ou quand il n’en reste plus. Les prisonniers en révolte ignorent un colon en incitation à l’évasion, en frénésie alimentaire, en errance triste ou retiré dans sa chambre.',
      values: [
        code('pause', 'Attente entre deux abattages', SLAUGHTER_PAUSE_CORE, sim('malicious-state.ts', 'SLAUGHTER_PAUSE_CORE'), 'tics du jeu de base'),
        code('max', 'Animaux abattus au plus', SLAUGHTER_MAX, sim('malicious-state.ts', 'SLAUGHTER_MAX')),
      ],
      fidelity: 'core', fidelityNote: 'L’échange n’apparaît ni dans le journal des interactions ni en bulle.', notes: ['docs/development/crises-malveillantes-20261213.md'], related: ['ruptures', 'prisonniers.evasion'],
    }),
    rule(M, {
      id: 'crises-restantes', title: 'Obsession des cadavres, abandon et retour à l’état sauvage',
      text: 'L’obsession des cadavres n’éclate que si un corps humain repose dans une tombe ou un sarcophage accessible : le colon va au plus proche, l’ouvre en {open} tics du jeu de base, emporte le corps et le dépose interdit, avec une chance de {table} sur une table de la colonie, sinon juste à l’extérieur de la colonie ; tant qu’il ne l’a pas déposé, il revérifie le corps tous les {check} tics du jeu de base et la crise cesse s’il n’en reste aucun. L’abandon ne pèse rien jusqu’à {giveUpZero} colons et tout son poids à partir de {giveUpFull} : le colon marche jusqu’à un point tiré au hasard sur le bord de la carte, puis quitte la faction et la carte avec ses affaires, sans catharsis, sauf s’il change d’avis en route. Le retour à l’état sauvage pèse {runWild} fois le poids de la colère meurtrière ; il n’éclate que sans retombées toxiques et quand la température de la saison reste à moins de {margin} degrés de la plage de confort humaine, de {comfyMin} à {comfyMax} degrés : le colon devient une personne sauvage sans faction, qu’on peut apprivoiser ou arrêter, et reçoit la catharsis.',
      values: [
        code('open', 'Ouverture de la tombe', GRAVE_OPEN_CORE, sim('remaining-breaks-state.ts', 'GRAVE_OPEN_CORE'), 'tics du jeu de base'),
        code('table', 'Chance de la table', `${CORPSE_TABLE_CHANCE * 100} %`, sim('remaining-breaks-state.ts', 'CORPSE_TABLE_CHANCE')),
        code('check', 'Contrôle du corps', CORPSE_CHECK_CORE, sim('remaining-breaks-state.ts', 'CORPSE_CHECK_CORE'), 'tics du jeu de base'),
        pinned('giveUpZero', 'Colons sans abandon possible', 7, sim('remaining-breaks-state.ts', 'giveUpExitPopulationFactor'), '(population-7)/5'),
        pinned('giveUpFull', 'Colons pour le plein poids de l’abandon', 12, sim('remaining-breaks-state.ts', 'giveUpExitPopulationFactor'), '(population-7)/5'),
        code('runWild', 'Facteur du retour à l’état sauvage', RUN_WILD_COMMONALITY, sim('remaining-breaks-state.ts', 'RUN_WILD_COMMONALITY')),
        code('margin', 'Marge de température', RUN_WILD_TEMPERATURE_MARGIN, sim('remaining-breaks-state.ts', 'RUN_WILD_TEMPERATURE_MARGIN'), '°C'),
        code('comfyMin', 'Confort humain minimal', HUMAN_COMFY_MIN, sim('remaining-breaks-state.ts', 'HUMAN_COMFY_MIN'), '°C'),
        code('comfyMax', 'Confort humain maximal', HUMAN_COMFY_MAX, sim('remaining-breaks-state.ts', 'HUMAN_COMFY_MAX'), '°C'),
      ],
      fidelity: 'core', fidelityNote: 'Sans régions : la place juste à l’extérieur de la colonie lit les espaces de pièce, leurs toits et la grille de tir ; la tombe la plus proche est choisie à vol d’oiseau ; le point de sortie ignore danger et zones ; la faction donnée par le monde ne préfère pas les factions médiévales.',
      notes: ['docs/development/crises-restantes-20261213.md'], related: ['ruptures', 'crises-malveillantes'],
    }),
    rule(M, {
      id: 'etats-mentaux-core', title: 'États mentaux du jeu de base',
      text: 'Chaque état mental du jeu de base qui peut naître sans extension existe dans le jeu : les crises tirées par l’humeur (voir la table des crises), les états des animaux (enragé, enragé permanent des meutes, des embuscades, des sites et de la scaria) et la fureur permanente de la scaria. Trois états de Core n’ont aucun déclencheur hors extensions : la fureur des mécanoïdes (donnée seulement par le chargeur de mécanoïdes de l’extension Biotech et par le neuroquake de l’extension Royauté), le cocon dérangé (aucun cocon n’existe sans extension) et l’errance psychotique courte (définie dans les fichiers de Core, mais qu’aucune classe n’appelle) ; ils ne sont donc pas créés.',
      tables: [table('etats-core', 'États mentaux de Core et leur place dans le jeu', ['État de Core', 'Dans le jeu', 'Déclencheur'], [
        ['Wander_Sad', 'Errance triste', 'Rupture mineure d’humeur'],
        ['Wander_Psychotic', 'Errance psychotique', 'Rupture majeure d’humeur'],
        ['Wander_OwnRoom', 'Retraite dans sa chambre', 'Rupture mineure d’humeur'],
        ['Wander_Psychotic_Short', 'Absent', 'Aucun appel dans Core'],
        ['BerserkPermanent', 'Fureur permanente de la scaria', 'Infection de scaria'],
        ['ManhunterPermanent', 'Enragé permanent', 'Meutes, embuscades, sites de chasseurs, scaria'],
        ['BerserkMechanoid', 'Absent', 'Chargeur de mécanoïdes (Biotech), neuroquake (Royauté)'],
        ['CocoonDisturbed', 'Absent', 'Cocon dérangé (extensions)'],
      ], sim('mental-catalog.ts', 'MENTAL_CRISIS_CATALOG'))],
      fidelity: 'core', fidelityNote: 'Les trois états absents n’ont aucun déclencheur sans extension ; ils rejoindront le jeu avec elles.',
      notes: ['docs/development/loisirs-etats-mentaux-618-20261215.md'], related: ['ruptures', 'crises-restantes'],
    }),
    rule(M, {
      id: 'inspirations', title: 'Inspirations',
      text: 'Quand l’humeur dépasse {minMood}, une inspiration peut survenir : son délai moyen passe de {mtbMin} jours à cette humeur à {mtbMax} jours à l’humeur maximale. Elle dure {duration} jours.',
      values: [
        code('minMood', 'Humeur minimale', `${INSPIRATION_MIN_MOOD_360 * 100} %`, sim('inspirations-360.ts', 'INSPIRATION_MIN_MOOD_360')),
        code('mtbMin', 'Délai moyen au seuil', INSPIRATION_MTB_DAYS_AT_MIN_360, sim('inspirations-360.ts', 'INSPIRATION_MTB_DAYS_AT_MIN_360')),
        code('mtbMax', 'Délai moyen au maximum', INSPIRATION_MTB_DAYS_AT_MAX_360, sim('inspirations-360.ts', 'INSPIRATION_MTB_DAYS_AT_MAX_360')),
        code('duration', 'Durée', days(INSPIRATION_DURATION_360), sim('inspirations-360.ts', 'INSPIRATION_DURATION_360')),
      ],
      tables: [table('inspirations', 'Inspirations', ['Inspiration', 'Âge minimal', 'Effet'],
        INSPIRATIONS_360.map(i => [i.label, i.minAge, i.begin]), sim('inspirations-360.ts', 'INSPIRATIONS_360'))],
      fidelity: 'core', fidelityNote: 'Flux de tirage privé (adaptation).', notes: ['docs/gameplay/inspirations-v360.md'], related: ['base'],
    }),
  ],
};

const S = 'competences';
const SKILL_DECAY = [100, 200, 400, 600, 1000, 1800, 2800, 4000, 6000, 8000, 12000] as const;
export const SKILLS_DOMAIN: RuleDomain = {
  id: S, label: 'Compétences, passions et traits', coverage: 'partial',
  missing: ['Gains d’expérience de chaque travail', 'Tirage des histoires et des traits à la naissance en détail'],
  summary: 'Douze compétences de zéro à vingt, apprises en travaillant, oubliées lentement au-delà du niveau dix ; traits et âge à la naissance.',
  rules: [
    rule(S, {
      id: 'niveaux', title: 'Niveaux et expérience',
      text: 'Chaque compétence va de zéro à {max}. L’expérience nécessaire pour passer au niveau suivant est donnée par le tableau.',
      values: [pinned('max', 'Niveau maximal', 20, sim('skills.ts', 'learnSkill'), 'skill.level<20')],
      tables: [
        table('competences', 'Les compétences', ['Identifiant', 'Compétence'], BACKGROUND_SKILL_IDS.map(id => [id, SKILL_LABELS[id]]), sim('colonist-backgrounds.ts', 'BACKGROUND_SKILL_IDS')),
        table('experience', 'Expérience par niveau', ['Niveau', 'Expérience pour passer au suivant'],
          Array.from({ length: 20 }, (_, level) => [level, xpRequired(level) / XP_SCALE]), sim('skills.ts', 'xpRequired')),
      ],
      fidelity: 'core', notes: ['docs/development/skills.md'], related: ['apprentissage'],
    }),
    rule(S, {
      id: 'apprentissage', title: 'Apprentissage et passions',
      text: 'L’expérience gagnée est multipliée par la passion : {none} sans passion, {minor} pour une passion, {major} pour une passion brûlante, puis par les traits. Au-delà de {cap} points gagnés dans la journée, le gain tombe à {capped}. Le compteur quotidien se remet à zéro dans la première heure de la journée.',
      values: [
        pinned('none', 'Sans passion', 0.35, sim('skills.ts', 'learningFactor'), '[0.35,1,1.5]'),
        pinned('minor', 'Passion', 1, sim('skills.ts', 'learningFactor'), '[0.35,1,1.5]'),
        pinned('major', 'Passion brûlante', 1.5, sim('skills.ts', 'learningFactor'), '[0.35,1,1.5]'),
        pinned('cap', 'Plafond quotidien', 4000, sim('skills.ts', 'learningFactor'), 'skill.dailyXp>4000*XP_SCALE ? .2'),
        pinned('capped', 'Facteur au-delà', 0.2, sim('skills.ts', 'learningFactor'), 'skill.dailyXp>4000*XP_SCALE ? .2'),
      ],
      fidelity: 'core', notes: ['docs/development/skills.md', 'docs/gameplay/skills-passions-v372.md'], related: ['niveaux', 'oubli', 'travail.passion'],
    }),
    rule(S, {
      id: 'oubli', title: 'Oubli au-delà du niveau dix',
      text: 'À partir du niveau {from}, une compétence perd de l’expérience tous les {interval} tics locaux ; la perte grandit avec le niveau. Le trait « Grande mémoire » la divise par deux.',
      values: [
        pinned('from', 'Premier niveau concerné', 10, sim('skills.ts', 'tickSkillsAt'), 'decay[skill.level-10]'),
        pinned('interval', 'Intervalle', 20, sim('skills.ts', 'tickSkillsAt'), '(tick%20+pawn.id%20)%20'),
      ],
      tables: [table('oubli', 'Perte d’expérience par jour', ['Niveau', 'Perte par jour'],
        SKILL_DECAY.map((loss, i) => [10 + i, loss / XP_SCALE * DAY / 20]), sim('skills.ts', 'tickSkillsAt'), '[100,200,400,600,1000,1800,2800,4000,6000,8000,12000]')],
      fidelity: 'core', notes: ['docs/development/skills.md'], related: ['niveaux'],
    }),
    rule(S, {
      id: 'naissance', title: 'Compétences et passions à la naissance',
      text: 'Les compétences de départ viennent des histoires d’enfance et d’adulte, des traits et de l’âge, comme dans le jeu de base. Les passions se tirent sur un budget de {budget} points plus un écart gaussien ; une passion brûlante coûte {major} point.',
      values: [
        pinned('budget', 'Budget de passions', 5, sim('skill-generation-372.ts', 'generateCoreSkills372'), 'points=f(5+clamp(gaussian(birth.draw),-4,4))'),
        pinned('major', 'Coût d’une passion brûlante', 1.5, sim('skill-generation-372.ts', 'generateCoreSkills372'), 'points>=1.5&&birth.draw()<.5'),
      ],
      fidelity: 'core', fidelityNote: 'Mêmes formules (PawnGenerator) ; flux de naissance privé.', notes: ['docs/gameplay/skills-passions-v372.md', 'docs/gameplay/backstories-v370.md'], related: ['traits'],
    }),
    rule(S, {
      id: 'ages', title: 'Âge des personnes nées en cours de partie',
      text: 'Une personne qui naît pendant la partie avec un type du jeu de base (pillard, marchand, garde, captif, personne sauvage, réfugié, occupant d’un caisson ancien) tire son âge biologique de nouveau tant qu’il sort des bornes de son type. Selon la chance de cryptosommeil de son type, son âge chronologique peut ensuite dépasser de loin son âge biologique : moins d’un siècle {short} fois sur un, quelques siècles {long} fois sur un, plus d’un millénaire sinon. Un occupant de caisson ancien a toujours dormi.',
      values: [
        pinned('short', 'Chance d’un sommeil de moins d’un siècle', 0.7, sim('core-kind-age-591.ts', 'coreKindHumanAge591'), 'branch<.7?[0,100]'),
        pinned('long', 'Chance d’un sommeil de quelques siècles', 0.25, sim('core-kind-age-591.ts', 'coreKindHumanAge591'), 'branch<.95?[100,1000]'),
      ],
      tables: [table('ages-types', 'Bornes d’âge par type du jeu de base', ['Type', 'Âge minimal', 'Âge maximal', 'Chance de cryptosommeil'],
        Object.entries(KIND_AGE_591).map(([kind, [min, max, sleep]]) => [kind, min, max >= 999 ? '—' : max, sleep]), sim('core-kind-age-591.ts', 'KIND_AGE_591'))],
      fidelity: 'adaptation', fidelityNote: 'Bornes et chances du jeu de base (schéma 591, personnes proposées depuis le schéma 594). Le tirage de l’âge biologique reste celui d’Elsewhere pour un adulte (18 à 99 ans), alors que la courbe du jeu de base admet aussi 14 à 17 ans ; les tirages sont privés à la personne.',
      notes: ['docs/development/captifs-naissances-591-20261213.md', 'docs/development/naissances-passages-594-20261213.md'], related: ['naissance'],
    }),
    rule(S, {
      id: 'traits', title: 'Traits',
      text: 'Chaque personne porte de un à trois traits tirés selon leur fréquence et leurs incompatibilités. Un trait peut changer l’humeur, l’apprentissage, le seuil de rupture, la vitesse de travail ou de marche, ou interdire des travaux.',
      tables: [table('traits', 'Les traits', ['Trait', 'Effet'], Object.values(TRAITS).map(t => [t.label, t.description]), sim('traits.ts', 'TRAITS'))],
      fidelity: 'core', notes: ['docs/gameplay/traits-v361.md', 'docs/gameplay/trait-links-v362.md'], related: ['humeur.ruptures'],
    }),
    rule(S, {
      id: 'fiche-statistiques', title: 'Fiche d’information',
      text: 'Le bouton « i » ouvre une fiche qui range les statistiques par catégorie, avec à droite le calcul de la ligne choisie : valeur de base, compétence, santé, lumière, traits, matière, qualité, état. Les valeurs sont celles que la partie applique à cet instant ; une personne en compte jusqu’à {persons}. Le travail qu’une personne ne fait jamais garde sa ligne, sans valeur. La recherche surligne les lignes dont le nom correspond.',
      values: [code('persons', 'Statistiques d’une personne', PERSON_STATS.length, { file: 'src/ui/stats/person-stats.ts', symbol: 'PERSON_STATS' })],
      sources: [{ file: 'src/ui/stats/item-stats.ts', symbol: 'itemStats' }, { file: 'src/ui/stats/structure-stats.ts', symbol: 'structureStats' }, { file: 'src/ui/stats/creature-stats.ts', symbol: 'animalStats' }, { file: 'src/ui/stats/nature-stats.ts', symbol: 'plantStats' }],
      fidelity: 'core', fidelityNote: 'StatsReportUtility, StatWorker et StatDef du jeu de base ; textes adaptés, statistiques que la partie n’applique pas absentes.',
      notes: ['docs/development/fiche-statistiques-652-20261222.md'], related: ['traits', 'niveaux'],
    }),
    rule(S, {
      id: 'bilans', title: 'Bilans d’une personne',
      text: 'L’onglet Bilans de la fiche compte ce qu’une personne a fait : {times} durées à gauche, {counts} nombres à droite (ennemis tués, dégâts, repas, soins, récoltes…). Les durées avancent toutes les {interval} tics de RimWorld, les nombres au moment où l’action se termine. Rien n’est compté pour ce qui s’est passé avant.',
      values: [
        code('times', 'Durées', CORE_RECORD_DEFS_407.length - FIRST_TIME_RECORD_652, sim('pawn-records-652.ts', 'FIRST_TIME_RECORD_652')),
        code('counts', 'Nombres', FIRST_TIME_RECORD_652, sim('pawn-records-652.ts', 'FIRST_TIME_RECORD_652')),
        pinned('interval', 'Mise à jour des durées', 80, sim('native-history-408.ts', 'advancePawnRecords408'), 'values[i]!+80', 'tics'),
      ],
      tables: [table('bilans', 'Les bilans', ['Bilan', 'Ce qui est compté'], CORE_RECORD_DEFS_407.map(def => [...RECORD_TEXTS[def]]), { file: 'src/ui/stats/record-view.ts', symbol: 'RECORD_TEXTS' })],
      fidelity: 'core', fidelityNote: 'Records_Misc.xml, Records_Time.xml et RecordsCardUtility du jeu de base.',
      notes: ['docs/development/fiche-statistiques-652-20261222.md'], related: ['fiche-statistiques'],
    }),
  ],
};

const W = 'travail';
export const WORK_DOMAIN: RuleDomain = {
  id: W, label: 'Travail, priorités et emploi du temps', coverage: 'partial',
  missing: ['Liste complète des donneurs de travail et de leurs conditions', 'Vitesse de chaque travail'],
  summary: 'Vingt types de travail, quatre priorités et un emploi du temps heure par heure.',
  rules: [
    rule(W, {
      id: 'types', title: 'Types de travail',
      text: 'Le colon parcourt les types de travail dans l’ordre de ses priorités, puis dans l’ordre naturel du jeu (le plus grand d’abord). Le tableau donne cet ordre naturel et les compétences de chaque type. Le jeu compte {givers} donneurs de travail répartis entre ces types.',
      values: [code('givers', 'Donneurs de travail', RIM_WORK_GIVER_TABLE.length, sim('work-givers-rimworld.ts', 'RIM_WORK_GIVER_TABLE'))],
      tables: [table('types-travail', 'Types de travail du jeu de base', ['Type', 'Ordre naturel', 'Toujours actif', 'Compétences'],
        Object.values(RIM_WORK_TYPES).map(t => [BACKGROUND_WORK_LABELS[t.work], t.natural, t.always ? 'oui' : 'non', t.skills.map(s => SKILL_LABELS[s as keyof typeof SKILL_LABELS] ?? s).join(', ') || '—']), sim('work-givers-rimworld.ts', 'RIM_WORK_TYPES'))],
      fidelity: 'core', notes: ['docs/development/work-planner-rimworld.md'], related: ['priorites', 'planificateur'],
    }),
    rule(W, {
      id: 'priorites', title: 'Priorités',
      text: 'En mode manuel chaque travail reçoit une priorité de un (la plus haute) à {lowest}, ou zéro pour ne pas le faire. En mode simple, tout travail actif compte comme {simple}.',
      values: [
        pinned('lowest', 'Priorité la plus basse', 4, sim('work-tab-344.ts', 'nextCellPriority344'), 'shown-1<0?4:shown-1'),
        pinned('simple', 'Priorité en mode simple', 3, sim('work-tab-344.ts', 'nextCellPriority344'), 'shown>0?0:3'),
      ],
      fidelity: 'core', notes: ['docs/gameplay/work-tab-v344.md'], related: ['types', 'planificateur'],
    }),
    rule(W, {
      id: 'planificateur', title: 'Choix d’une tâche',
      text: 'Un colon libre cherche une tâche au plus tous les {interval} tics locaux. Les donneurs sont triés par priorité du colon, ordre naturel du type, priorité dans le type puis ordre de définition ; le premier qui trouve une cible l’emporte. La cible est cherchée par régions puis par distance.',
      values: [code('interval', 'Intervalle de recherche', PLAN_INTERVAL, sim('work-planner.ts', 'PLAN_INTERVAL'), 'tics')],
      sources: [sim('work-givers-rimworld.ts', 'compareRimWorkGivers')],
      fidelity: 'core', notes: ['docs/development/work-planner-rimworld.md'], related: ['types', 'priorites'],
    }),
    rule(W, {
      id: 'ordres-directs', title: 'Ordres directs au clic droit',
      text: 'Un clic droit avec un colon choisi propose « Prioriser » pour chaque travail à faire sur la case visée, dans l’ordre naturel des types de travail ; {givers} donneurs de travail passent par ce menu, en plus de la construction, des factures, du transport, des soins et de la chasse. Un ordre interrompt la tâche en cours et prend la cible à un autre colon qui la réservait. Il est refusé, avec sa raison, quand le colon est incapable de ce travail, quand le type est désactivé dans Travail, quand la cible est interdite, hors de sa zone ou sans chemin, ou quand il manque un objet. La recherche ne s’impose jamais sur un bureau. Un ordre de soin, d’opération, de dressage ou de conduite à l’enclos se poursuit tant qu’il reste à faire sur la même cible, {sustain} heures au plus. « Nettoyer cette pièce » vaut même si le nettoyage est désactivé dans Travail. Un colon mobilisé peut réparer un bâtiment et actionner un interrupteur ; il reste mobilisé.',
      values: [
        code('givers', 'Donneurs de travail proposés', WORK_ORDER_GIVERS_660.length, sim('work-order-state-660.ts', 'WORK_ORDER_GIVERS_660')),
        code('sustain', 'Durée d’un ordre qui se poursuit', SUSTAINED_TICKS_660 / (TICKS_PER_DAY / 24), sim('work-order-state-660.ts', 'SUSTAINED_TICKS_660'), 'heures'),
      ],
      sources: [sim('work-orders-660.ts', 'queryWorkOrders660'), sim('drafted-work-660.ts', 'processDraftedWork660')],
      fidelity: 'core', fidelityNote: 'FloatMenuOptionProvider_WorkGivers, FloatMenuOptionProvider_CleanRoom, FloatMenuOptionProvider_DraftedRepair et PriorityWork du jeu de base, depuis le schéma 660. Charger une bête de somme et porter quelqu’un hors de la carte manquent encore.',
      notes: ['docs/development/ordres-boutons-660-20261222.md'], related: ['priorites', 'planificateur', 'boutons-groupes'],
    }),
    rule(W, {
      id: 'boutons-groupes', title: 'Boutons de plusieurs bâtiments',
      text: 'Quand plusieurs bâtiments sont choisis, leurs boutons de même nom n’en font qu’un, et un clic agit sur tous. Si les états diffèrent, le bouton montre l’état inactif et le premier clic ne change que les inactifs. Un bâtiment qui ne peut pas obéir est passé, les autres obéissent. Tous les lits d’une même pièce fermée deviennent des lits de prison, ou cessent de l’être, ensemble.',
      sources: [sim('gizmo-group-660.ts', 'applyGizmoGroup660')],
      fidelity: 'core', fidelityNote: 'GizmoGridDrawer, Command_Toggle et Building_Bed.SetBedOwnerTypeByInterface du jeu de base.',
      notes: ['docs/development/ordres-boutons-660-20261222.md'], related: ['ordres-directs', 'roles-des-lits'],
    }),
    rule(W, {
      id: 'roles-des-lits', title: 'Lits médicaux et lits de prison',
      text: 'Tout lit peut devenir médical ou réservé aux prisonniers, les lits à deux places compris. Le changement retire les propriétaires. Un lit médical n’a pas de propriétaire : chacune de ses places reçoit n’importe quel patient, et on y opère. Un lit de prison double reçoit deux prisonniers. Un lit rattaché à une pièce qui sert déjà de prison en prend le rôle.',
      sources: [sim('medical-beds.ts', 'applyMedicalBed'), sim('prisoners.ts', 'applyPrisonBed'), sim('bed-slots.ts', 'pawnBedPlace660')],
      fidelity: 'core', fidelityNote: 'Building_Bed.Medical, Building_Bed.ForOwnerType, Room.Notify_RoomShapeChanged et RestUtility.CanUseBedNow du jeu de base. Avant le schéma 660, un lit double restait civil.',
      notes: ['docs/development/ordres-boutons-660-20261222.md'], related: ['boutons-groupes'],
    }),
    rule(W, {
      id: 'fusion-piles', title: 'Regrouper les piles entamées',
      text: 'Quand plus rien n’est à ranger, un transporteur regroupe les piles incomplètes du même objet d’une même réserve (une zone de stockage, une étagère, ou un groupe d’étagères liées) : il porte la plus petite sur une pile au moins aussi grande qui a encore de la place. Deux réserves différentes ne se mélangent jamais. Une pile interdite, réservée, en feu ou hors d’atteinte est laissée en place.',
      sources: [sim('haul-merge-656.ts', 'mergeProposal656')],
      fidelity: 'core', fidelityNote: 'WorkGiver_Merge et ListerMergeables du jeu de base, dernier donneur du travail Transporter ; appliqué à toutes les parties depuis le lot 656.',
      notes: ['docs/development/gestion-colonie-656-20261222.md'], related: ['planificateur', 'types'],
    }),
    rule(W, {
      id: 'inventaire-personnel', title: 'Ce qu’un colon garde sur lui',
      text: 'Un colon sans tâche dont la faim dépasse {hunger} % emporte un repas préparé situé à {radius} cases au plus, tant que les réserves de la colonie contiennent au moins {stored} de nutrition par colon ; il n’en prend pas un second. La colonne « Réserve » d’Affectation lui fait garder jusqu’à {medicine} médicaments ; quand il n’en trouve pas, il cherche de nouveau après {checkMin} à {checkMax} heures. La politique de drogues peut lui faire garder des drogues. Dans la zone domestique, il pose les aliments crus à partir du jour {raw} et les drogues que rien ne lui demande de garder. « Ramasser » au clic droit prend, sur la carte de la colonie, au plus {group} médicaments et {group} drogues. Un médecin soigne d’abord avec les médicaments qu’il porte.',
      values: [
        code('hunger', 'Faim au-dessus de laquelle un repas est emporté', PACK_FOOD_657.hungerAbove, sim('personal-stock-657.ts', 'PACK_FOOD_657'), '%'),
        code('radius', 'Distance du repas', PACK_FOOD_657.radius, sim('personal-stock-657.ts', 'PACK_FOOD_657'), 'cases'),
        code('stored', 'Nutrition en réserve par colon', PACK_FOOD_657.storedPerColonist / 100, sim('personal-stock-657.ts', 'PACK_FOOD_657')),
        code('medicine', 'Médicaments gardés au plus', MEDICINE_STOCK_MAX_657, sim('personal-stock-657.ts', 'MEDICINE_STOCK_MAX_657')),
        code('checkMin', 'Nouvelle recherche au plus tôt', STOCK_CHECK_657.min / (TICKS_PER_DAY / 24), sim('personal-stock-657.ts', 'STOCK_CHECK_657'), 'heures'),
        code('checkMax', 'Nouvelle recherche au plus tard', STOCK_CHECK_657.max / (TICKS_PER_DAY / 24), sim('personal-stock-657.ts', 'STOCK_CHECK_657'), 'heures'),
        code('raw', 'Jour à partir duquel les aliments crus sont posés', RAW_FOOD_DROP_TICK_657 / TICKS_PER_DAY, sim('personal-stock-657.ts', 'RAW_FOOD_DROP_TICK_657')),
        code('group', 'Objets d’un groupe ramassés sur la carte de la colonie', TAKE_GROUP_MAX_657, sim('personal-stock-657.ts', 'TAKE_GROUP_MAX_657')),
      ],
      fidelity: 'core', fidelityNote: 'JobGiver_PackFood, JobGiver_TakeForInventoryStock, JobGiver_MoveDrugsToInventory et JobGiver_DropUnusedInventory du jeu de base depuis le schéma 657. L’attente entre deux recherches de médicaments vient d’une graine privée.',
      notes: ['docs/development/inventaire-personnel-657-20261222.md'], related: ['besoins.nourriture', 'fusion-piles'],
    }),
    rule(W, {
      id: 'filtres-reserves', title: 'Ce qu’une réserve accepte',
      text: 'Une nouvelle zone de stockage accepte tout sauf les plantes, les blocs et les cadavres ; l’outil « Dépotoir » crée une zone qui n’accepte que les blocs et les cadavres. Chaque réserve a sa liste d’objets, ses bornes de points de vie et de qualité, le frais et le pourri, et des filtres spéciaux qui regardent l’état de l’objet : cadavre d’un colon, d’un étranger ou de grande taille, ouvrage inachevé, arme ou vêtement à fondre ou à brûler, arme à verrou biométrique, vêtement porté par un mort. Un filtre décoché retire les objets qu’il reconnaît, même s’ils sont dans la liste. Cocher ou décocher une catégorie fait suivre ses filtres.',
      sources: [sim('special-filters-660.ts', 'specialFiltersAccept660'), sim('storage-filters.ts', 'storageAccepts')],
      fidelity: 'core', fidelityNote: 'ThingFilter, SpecialThingFilterDef et StorageSettingsPreset du jeu de base, depuis le schéma 660. Trémies, tombes et mortiers n’ont pas encore d’onglet de stockage.',
      notes: ['docs/development/reserves-filtres-20261222.md'], related: ['fusion-piles', 'reserve-facture'],
    }),
    rule(W, {
      id: 'vitesse-atelier', title: 'Où un atelier travaille le mieux',
      text: 'Un atelier garde toute sa vitesse dans une pièce fermée, à une température douce et dans la pièce de son rôle : cuisine pour les cuisinières, laboratoire pour la table à drogues, atelier pour les autres. Sous {cold} °C ou au-dessus de {hot} °C, il travaille à {thermal} % ; dehors, à {outdoors} % ; dans une pièce d’un autre rôle, à {role} %. Ces parts se multiplient. Feu de camp, coin d’artisanat et table de couture manuelle partent de {basic} %. Un message prévient quand on pose un atelier au mauvais endroit.',
      values: [pinned('cold', 'Température minimale', 9, sim('crafting-quality.ts', 'tailoringTemperatureFactor'), 'temperature<9', '°C'), pinned('hot', 'Température maximale', 35, sim('crafting-quality.ts', 'tailoringTemperatureFactor'), 'temperature>35', '°C'),
        code('thermal', 'Vitesse au froid ou au chaud', Math.round(tailoringTemperatureFactor(0) * 100), sim('crafting-quality.ts', 'tailoringTemperatureFactor'), '%'),
        pinned('outdoors', 'Vitesse à l’extérieur', 80, sim('work-environment.ts', 'WorkEnvironment'), 'room?.psychologicallyOutdoors ? .8 : 1', '%'), pinned('role', 'Vitesse dans une autre pièce', 80, sim('work-environment.ts', 'WorkEnvironment'), 'room.role!==requiredRole ? .8 : 1', '%'),
        pinned('basic', 'Vitesse des postes rudimentaires', 50, sim('work-environment.ts', 'WorkEnvironment'), "station.kind==='electric-tailor-bench'&&!station.power?.on ? .5 : 1", '%')],
      sources: [sim('work-environment.ts', 'WorkEnvironment'), sim('crafting-quality.ts', 'tailoringTemperatureFactor')],
      fidelity: 'core', fidelityNote: 'StatPart_WorkTableTemperature, StatPart_WorkTableOutdoors, StatPart_WorkTableRoomRole et PlaceWorker_ReportWorkSpeedPenalties du jeu de base. La taille de pierre, l’atelier de fabrication et le feu de camp échappaient à la température avant le 22 décembre 2026.',
      notes: ['docs/development/alertes-reperes-20261222.md'], related: ['fonte'],
    }),
    rule(W, {
      id: 'fonte', title: 'Fondre, brûler, détruire',
      text: 'La fonderie électrique détruit une arme ou un vêtement qui contient du métal et rend {share} % de chacun de ses métaux, arrondis au hasard vers le haut ou vers le bas ; les composants sont perdus. La qualité et l’usure ne changent rien au métal rendu. Une nouvelle facture de fonte a tout coché, et « Brûler des vêtements » tout sauf les ceintures : réglez les filtres avant de laisser faire. Un feu de camp ou un crématorium ne brûle que ce qui est en tissu, en cuir ou en bois.',
      values: [pinned('share', 'Part de chaque métal rendue', 25, sim('smelt-or-destroy-433.ts', 'smeltCosts433'), 'cost.quantity*.25', '%')],
      sources: [sim('smelt-or-destroy-content-433.ts', 'smeltCosts433'), sim('smelting-content.ts', 'SMELTING_WEAPONS')],
      fidelity: 'core', fidelityNote: 'Recettes SmeltWeapon, SmeltApparel et BurnApparel du jeu de base. Une facture créée avant le schéma 660 garde ses cases d’origine.',
      notes: ['docs/development/reserves-filtres-20261222.md'], related: ['filtres-reserves'],
    }),
    rule(W, {
      id: 'reserve-facture', title: 'Réserve d’une facture',
      text: 'Une facture livre ses produits dans le meilleur stockage, les dépose au sol, ou les porte dans une seule réserve choisie (zone, étagère ou groupe d’étagères liées), même s’il en existe une plus proche ou plus prioritaire. Quand cette réserve est pleine, le produit est déposé au sol. Une facture « jusqu’à avoir » peut compter une seule réserve au lieu de toute la colonie ; elle ne compte alors ni ce qui est porté, ni ce qui est ailleurs. L’abattage, la taille de pierre et la destruction n’ont pas ce choix de comptage. Si la réserve choisie disparaît, la facture dépose ses produits au sol ; si c’est la réserve comptée, elle compte de nouveau toute la colonie. Un message le signale.',
      sources: [sim('bill-stores-656.ts', 'billStoreGroups656'), sim('bill-stores-656.ts', 'validateBillStore656')],
      fidelity: 'core', fidelityNote: 'BillStoreModeDefOf.SpecificStockpile, Bill_Production.includeGroup et ValidateSettings du jeu de base, depuis le schéma 656.',
      notes: ['docs/development/gestion-colonie-656-20261222.md'], related: ['fusion-piles', 'planificateur'],
    }),
    rule(W, {
      id: 'emploi-du-temps', title: 'Emploi du temps',
      text: 'Chaque heure de la journée porte une affectation. Par défaut, le colon dort de {sleep} h à {wake} h et fait ce qu’il veut le reste du temps. Une heure de travail ne déclenche jamais le sommeil.',
      values: [
        pinned('sleep', 'Coucher par défaut', 22, sim('schedule.ts', 'defaultSchedule'), "h >= 6 && h < 22 ? 'anything' : 'sleep'"),
        pinned('wake', 'Lever par défaut', 6, sim('schedule.ts', 'defaultSchedule'), "h >= 6 && h < 22 ? 'anything' : 'sleep'"),
      ],
      tables: [table('affectations', 'Affectations horaires', ['Identifiant', 'Affectation', 'Heures par défaut'],
        SCHEDULE_ASSIGNMENTS.map(a => [a, SCHEDULE_LABELS[a], defaultSchedule().filter(s => s === a).length]), sim('schedule.ts', 'SCHEDULE_ASSIGNMENTS'))],
      fidelity: 'core', notes: ['docs/development/schedules.md'], related: ['besoins.repos', 'temps.jour'],
    }),
    rule(W, {
      id: 'passion', title: 'Travail passionné',
      text: 'Un colon qui exerce une compétence pour laquelle il a une passion reçoit une pensée de {minor} (passion) ou {major} (passion brûlante) le temps du travail.',
      values: [
        pinned('minor', 'Passion', 8, sim('passionate-work-345.ts', 'passionateWorkThought345'), "'Passion pour son travail',offset:8"),
        pinned('major', 'Passion brûlante', 14, sim('passionate-work-345.ts', 'passionateWorkThought345'), "'Passion brûlante pour son travail',offset:14"),
      ],
      fidelity: 'core', notes: ['docs/gameplay/mood-basics-v345.md'], related: ['competences.apprentissage'],
    }),
  ],
};
