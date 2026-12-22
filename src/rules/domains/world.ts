import type { RuleDomain } from '../rules-types.ts';
import { at, code, DAY, days, pinned, rule, sim, table } from '../rules-helpers.ts';
import { SCHEMA_VERSION } from '../../sim/types.ts';
import { ANCIENT_RUINS_630, ANCIENT_RUIN_KINDS_630, FUEL_NODE_HEAT_PER_CELL_630, FUEL_NODE_PUDDLE_CHANCE_630, FUEL_NODE_RADIUS_630, FUEL_NODE_WICK_CORE_630 } from '../../sim/ancient-decor-data-628.ts';
import { ANCIENT_CRATE_GLOW_630, ANCIENT_CRATE_OPEN_CORE_630 } from '../../sim/ancient-crate-630.ts';
import { ANCIENT_DECOR_PARAMS_628, ANCIENT_DECOR_SEEDS_628 } from '../../sim/ancient-decor-generation-628.ts';
import { GAME_ENDER_CHECK_TICKS, GAME_ENDER_COUNTDOWN_TICKS, GAME_ENDER_MIN_TICK, NEW_WANDERERS_COUNT, NEW_WANDERERS_DELAY_TICKS, NEW_WANDERERS_RESPITE_TICKS } from '../../sim/game-ender-state-627.ts';
import { researchProjects } from '../../ui/research-projects.ts';
import { researchCostFactor656, researchTechLevel656, TECH_LEVEL_LABELS_656 } from '../../sim/research-tech-656.ts';
import { RESEARCH_PREREQUISITES, RESEARCH_PARENT_LABELS } from '../../sim/research-prerequisites.ts';
import { TRADE_CATALOGUE } from '../../sim/trade-catalogue.ts';
import { TAINTED_VALUE_FACTOR_327 } from '../../sim/trade-prices.ts';
import { WORLD_FACTION_DEFINITIONS_256, initialWorldGoodwill256, type WorldFactionDef256 } from '../../sim/world-faction-catalog.ts';
import { EXIT_HEALTHY_GAIN_645, EXIT_LEADER_GAIN_645, EXIT_TEND_CAP_645, FRIENDLY_EXIT_MIN_GAIN_645, NATURAL_GOODWILL_INTERVAL_CORE_645, NATURAL_GOODWILL_RANGE_645, NATURAL_GOODWILL_STEP_645, TRADER_REQUEST_COOLDOWN_CORE_645, TRADER_REQUEST_COST_645, TRADER_REQUEST_DELAY_CORE_645 } from '../../sim/diplomacy-state-645.ts';

import { CARAVAN_TRADER_KINDS_332, CARAVAN_STAY_MAX_CORE_332, CARAVAN_STAY_MIN_CORE_332 } from '../../sim/trader-caravans-332.ts';
import { ORBITAL_SHIP_LIMIT } from '../../sim/orbital-state.ts';
import { CARAVAN_SLAVES_MAX_626, CARAVAN_SLAVES_MIN_626 } from '../../sim/slave-trade-626.ts';
import { ORBITAL_STOCK } from '../../sim/orbital-stock.ts';
import { orbitalKindName626 } from '../../sim/orbital-arms-626.ts';
import { ORBITAL_MELEE_COUNT_RANGE_631, ORBITAL_MELEE_DEF_RANGE_631 } from '../../sim/orbital-melee-631.ts';
import { SOLD_PRISONERS_MAX_631 } from '../../sim/sold-prisoner-group-631.ts';
import { ORBITAL_ANIMAL_TAGS_636, orbitalWillTradeHuman636 } from '../../sim/orbital-pawn-sale-636.ts';
import { COMMERCIAL_RESTOCK_TICKS } from '../../sim/commercial-state.ts';
import { WORLD_ROADS } from '../../sim/world-roads.ts';
import { BIG_THREATS_328, FORCE_RAID_DAYS_328 } from '../../sim/big-threats-328.ts';
import { RANDY_CATEGORIES, RANDY_CHECK_INTERVAL, RANDY_FIRST_CHECK, RANDY_MAX_THREAT_BIG_TICKS, RANDY_MIN_POPULATION_FACTOR, RANDY_MTB_DAYS, RANDY_POINTS_FACTOR_MAX, RANDY_POINTS_FACTOR_MIN, RANDY_SMALL_REFIRE_TICKS } from '../../sim/randy-main-629.ts';
import { RANDY_ASSIST_COUNT_629 } from '../../sim/assist-incidents-482.ts';
import { QUEST_SPACING_446, RANDY_QUEST_SPACING_629 } from '../../sim/natural-quests-446.ts';
import { CASSANDRA_ACTIVE_TICKS, CASSANDRA_CYCLE_START, CASSANDRA_CYCLE_TICKS, CASSANDRA_MIN_SPACING, INTRO_RAID_TICK } from '../../sim/cassandra-raids.ts';
import { MISC_CATEGORY_CHANCE, MISC_CHECK_INTERVAL } from '../../sim/cassandra-misc.ts';
import { computeThreatPoints } from '../../sim/threat-points.ts';
import { RAID_KINDS_331 } from '../../sim/raid-factions-331.ts';
import { RAID_ARRIVAL_MODES_333 } from '../../sim/raid-arrival-333.ts';
import { RECENT_STORY_WEIGHT_FACTORS_341 } from '../../sim/recent-incidents-341.ts';
import { SHIP_CHUNK_CHECK_INTERVAL, SHIP_CHUNK_EXPLOSION_DAMAGE, SHIP_CHUNK_EXPLOSION_RADIUS, shipChunkDropMtbDays } from '../../sim/ship-chunk-drop.ts';
import { STRANGER_DELAY_TICKS, STRANGER_MIN_GREATEST_POPULATION, STRANGER_REFIRE_TICKS } from '../../sim/stranger-in-black-state.ts';
import { CRASHED_SHIP_CONTENT_462 } from '../../sim/crashed-ship-state-462.ts';
import { MINERAL_LUMP_SLATE_POINTS, MINERAL_LUMP_THREAT_CHANCE, MINERAL_LUMP_TIMEOUT_DAYS } from '../../sim/long-range-scanner-412.ts';
import { DISTANT_FIGHT_POINTS_CURVE, QUEST_SITE_TIMEOUT_DAYS, QUEST_THREAT_PARTS, distantFightPoints } from '../../sim/quest-site-parts.ts';
import { ITEM_STASH_CHALLENGE_RATINGS, ITEM_STASH_LEADER_ASKER_WEIGHT, ITEM_STASH_NO_ASKER_WEIGHT, ITEM_STASH_THREAT_CHANCE } from '../../sim/item-stash-quest.ts';
import { BANDIT_CAMP_HOSTILE_ASKER_WEIGHT, BANDIT_CAMP_REWARD_FACTOR, BANDIT_CAMP_ROOT_MIN_POINTS, DEFAULT_REWARD_VALUE_CURVE } from '../../sim/bandit-camp-quest.ts';
import { BANDIT_OFFER_EXPIRE_DAYS_611, BANDIT_OFFER_RELOCATE_RANGE_611 } from '../../sim/bandit-camp-offer-611.ts';
import { GOODWILL_REWARD_CEILING_611, MARKET_VALUE_FILLERS_611, MIN_GENERATED_REWARD_VALUE_611, POP_INCREASING_REWARD_WEIGHT_CURVE_611, REWARD_VALUE_TO_GOODWILL_CURVE_611 } from '../../sim/quest-rewards-611.ts';
import { HELD_FOOD_LEVEL_619 } from '../../sim/prisoner-joiner-held-580.ts';
import { RAID_KIND_RESISTANCE_334 } from '../../sim/prisoner-resistance-334.ts';
import { PRISON_BREAK_BASE_MTB_DAYS } from '../../sim/prison-break-state.ts';
import { PRISON_CHAT_INTERVAL } from '../../sim/prisoner-state.ts';
import { LOCAL_BIOME_DATA_256 } from '../../sim/local-biome-data-v256.ts';
import { BIOME_DISEASE_FACTS_256 } from '../../sim/biome-disease-facts-256.ts';
import { CARAVAN_DISEASE_MTB_FACTOR_657 } from '../../sim/caravan-diseases-657.ts';
import { BIOME_LABELS } from '../../sim/site.ts';
import { ITEM_DEFINITIONS } from '../../sim/items.ts';
import { GEOGRAPHIC_CREATION_SIZES_262 } from '../../sim/geographic-creation-options-262.ts';
import { DEFAULT_MAP_SIZE } from '../../sim/map-config.ts';
import { POPULATION_MULTIPLIERS } from '../../sim/world-climate-settings.ts';
import { listedScenarioEntries } from '../../sim/scenario-definitions.ts';
import { CLASSIC_SCENARIOS_655 } from '../../sim/scenario-classics-655.ts';
import { SCENARIO_CHOICES_MAX_655, SCENARIO_PART_DEFS_655, SCENARIO_PART_FACTS_655, SCENARIO_PARTS_MAX_655 } from '../../sim/scenario-model-655.ts';
import { SCENARIO_CONDITION_LABELS_655, SCENARIO_CONDITIONS_655, SCENARIO_INCIDENTS_655, SCENARIO_STAT_LABELS_655, SCENARIO_STATS_655 } from '../../sim/scenario-catalog-655.ts';
import { startPlan655, type ClassicScenarioId655 } from '../../sim/scenario-start-655.ts';
import { SCENARIO_PART_LABELS_655 } from '../../ui/scenario-text-655.ts';
import { CORE_DIFFICULTIES_646, DIFFICULTY_FIELDS_646, DIFFICULTY_FIELD_LABELS_646, DIFFICULTY_LABELS_646, type PresetDifficultyId646 } from '../../sim/difficulty-646.ts';
import { COMMITMENT_SAVE_KEYS } from '../../ui/save-slots.ts';
import { MAX_SAVE_UTF8_BYTES } from '../../sim/save-text-limit.ts';
import { AUTOSAVE_MINUTES, DEFAULT_AUTOSAVE_MINUTES } from '../../ui/autosave.ts';
import { CARAVAN_ANIMAL_ARRIVAL_RADIUS_589 } from '../../sim/caravan-animals-exit-589.ts';
import { RAID_ROLE_COST } from '../../sim/raid-state.ts';
import { PIRATE_MAKERS_571, pirateRoleCost571 } from '../../sim/pirate-raids-571.ts';
import { combatKindCore574 } from '../../sim/combat-gear-570.ts';
import { TAKE_EVERY_CORE_574, coreDrugKind574, coreTechKind574 } from '../../sim/raider-gear-574.ts';
import { SHIP_REACTOR_CONSTRUCTION_275, SHIP_REACTOR_PHYSICS_275 } from '../../sim/ship-reactor-content-275.ts';
import { SHIP_REACTOR_STARTUP_CORE_275 } from '../../sim/ship-reactor-state-275.ts';
import { SHIP_BEAM_CONTENT_276, SHIP_ENGINE_CONTENT_276, SHIP_REQUIREMENTS_276 } from '../../sim/ship-part-content-276.ts';
import { SHIP_CASKET_CONTENT_277 } from '../../sim/ship-casket-content-277.ts';
import { SHIP_COMPUTER_CONTENT_298, SHIP_SENSORS_CONTENT_298 } from '../../sim/ship-computer-sensors-content-298.ts';
import { AVERAGE_SKILL_CURVE, BEAUTY_PRICE_FACTOR, HUMAN_BASE_MARKET_VALUE, HUMAN_LIFE_STAGE_PRICE_FACTORS, MIN_PAWN_PRICE_FACTOR, ROUND_TO_FIVE_OVER, TRAIT_PRICE_OFFSETS } from '../../sim/pawn-market-value.ts';
import { TRAITS } from '../../sim/traits.ts';
import { RANSOM_FEE_FACTOR_604, RANSOM_TIMEOUT_604 } from '../../sim/ransom-demand-state-604.ts';
import { CORE_WORLD_FEATURE_DEFS_607, WORLD_FEATURE_DEFAULTS_607, WORLD_FEATURE_DRAW_SIZE_FACTOR_607 } from '../../sim/world-features-generation-607.ts';
import { WORLD_FEATURE_LABELS_607 } from '../../sim/world-features-607.ts';
import { animalSpecies } from '../../sim/animal-species.ts';
import { caravanWillTradeAnimal615, caravanWillTradeHuman615 } from '../../sim/pawn-trade-615.ts';
import { postWillBuy642 } from '../../sim/post-buyback-642.ts';
import { POST_ANIMALS_654, POST_SLAVES_654, buildingSellFactor654 } from '../../sim/post-extras-654.ts';
import { TRADER_PACK_STOCK_654 } from '../../sim/trader-packs-654.ts';
import { groupPackedMassGrams258 } from '../../sim/group-freight-mass-258.ts';
import { POD_FUEL_CAPACITY_409, POD_MASS_GRAMS_409 } from '../../sim/transport-pod-content-409.ts';
import { FUEL_PER_TILE_409, POD_MAX_TILES_409 } from '../../sim/transport-flight-409.ts';
import { UNLOAD_CARRIER_TICKS_658 } from '../../sim/unload-everything-658.ts';
import { CARAVAN_NOT_MOVING_FACTOR_658, caravanVisibility261 } from '../../sim/caravan-incident-calculation-261.ts';
import { SETTLEMENT_DETECTION_CORE_658, SITE_DETECTION_DAYS_658, SITE_DETECTION_FACTOR_658 } from '../../sim/detection-raids-658.ts';
import { DETECTION_NEXT_HOURS_658, DETECTION_NOTICE_DAYS_658, DETECTION_RAID_FACTOR_658 } from '../../sim/camp-pressure-state-260.ts';
import type { PackedFurniture } from '../../sim/furniture-rules.ts';
const POST_BUYBACK_SAMPLE_642 = ['revolver', 'steel-longsword', 'elephant-tusk', 'cloth-parka', 'steel-plate-armor', 'flak-vest', 'shield-belt', 'orbital-power-beam-targeter', 'bionic-arm', 'ai-core', 'shell-high-explosive', 'neurotrainer-shooting', 'go-juice', 'herbal-medicine', 'medicine', 'glitterworld-medicine', 'neutroamine', 'chemfuel', 'gold', 'hyperweave', 'pemmican', 'chicken-egg-fertilized', 'skull'] as const;
import { TRADER_ANIMAL_RACES_407 } from '../../sim/trader-animal-facts-407.ts';
import { MOOD_POOL_MEMORIES_350 } from '../../sim/mood-pool-memories-350.ts';
import { GRUDGE_RULES } from '../../sim/grudge-rules.ts';
import { CORPSE_MAX_HIT_POINTS, CORPSE_MEAT_STAT_BASE, CORPSE_VALUE_FACTOR, MECH_BUTCHER_PRODUCTS, animalCorpseBaseMarketValue, finalizeCorpseMarketValue, humanCorpseBaseMarketValue, mechCorpseBaseMarketValue } from '../../sim/corpse-market-value.ts';
import { SETTLEMENT_CORE_651 } from '../../sim/base-gen-symbols-651.ts';
import { SETTLEMENT_LOOT_651 } from '../../sim/settlement-loot-651.ts';
import { SETTLEMENT_LORD_651 } from '../../sim/settlement-lord-651.ts';
import { SETTLEMENT_POINTS_651 } from '../../sim/settlement-people-651.ts';
import { SETTLEMENT_POWER_651 } from '../../sim/settlement-power-651.ts';
import type { RaidRole } from '../../sim/raid-state.ts';
import type { World } from '../../sim/types.ts';

const CORE_HOUR = 2500;
const CORE_DAY = 60000;
const projectTitle = (id: string): string => researchProjects.find(p => p.id === id)?.title ?? id;
const itemLabel = (id: string): string => (ITEM_DEFINITIONS as Readonly<Record<string, { label: string }>>)[id]?.label ?? id;
const biomeLabel = (id: string): string => (BIOME_LABELS as Readonly<Record<string, string>>)[id] ?? id;

const R = 'recherche';
/** The one fact the cost factor reads: whose colony it is. */
const TRIBE_656 = { worldFactions: { playerFactionId: 1, factions: [{ id: 1, def: 'PlayerTribe' }] } } as unknown as Pick<World, 'worldFactions'>;
export const RESEARCH_DOMAIN: RuleDomain = {
  id: R, label: 'Recherche', coverage: 'partial',
  missing: ['Effet de la température et de la propreté en détail'],
  summary: 'Projets, coûts, prérequis et vitesse de recherche.',
  rules: [
    rule(R, {
      id: 'vitesse', title: 'Vitesse de recherche',
      text: 'Un chercheur produit {perTick} point par tic du jeu de base, multiplié par sa vitesse personnelle ({base} plus {perLevel} par niveau d’Intellectuel, pondérée par la manipulation, la vue et la vitesse de travail générale : lumière, traits, drogues, inspiration) et par celle de l’établi : {hiTech} pour un établi de haute technologie, {simple} pour un établi simple, plus {analyzer} avec un multi-analyseur relié à {analyzerRange} cases au plus. Dehors, l’établi est multiplié par {outdoor} ; hors d’un laboratoire, par {notLab}.',
      formula: 'points = {perTick} × personnel × établi',
      values: [
        pinned('perTick', 'Points par tic', 0.0825, sim('research.ts', 'researchRate'), '.0825*personal*bench*RESEARCH_SCALE'),
        pinned('base', 'Vitesse au niveau zéro', 0.08, sim('research.ts', 'researchSpeed'), '(.08+.115*intellectualSkill(pawn).level)'),
        pinned('perLevel', 'Gain par niveau', 0.115, sim('research.ts', 'researchSpeed'), '(.08+.115*intellectualSkill(pawn).level)'),
        pinned('hiTech', 'Établi de haute technologie', 1, sim('research.ts', 'benchSpeedFactor'), "hi-tech-research-bench'?1:.75"),
        pinned('simple', 'Établi simple', 0.75, sim('research.ts', 'benchSpeedFactor'), "hi-tech-research-bench'?1:.75"),
        pinned('analyzer', 'Bonus du multi-analyseur', 0.1, sim('research.ts', 'benchSpeedFactor'), '?.1:0'),
        pinned('analyzerRange', 'Portée du multi-analyseur', 8, sim('research-facilities.ts', 'researchFacilityLinked'), 'centerDistance(desk,analyzer)>8'),
        pinned('outdoor', 'Facteur dehors', 0.75, sim('research.ts', 'benchSpeedFactor'), '(outdoor?.75:1)'),
        pinned('notLab', 'Facteur hors laboratoire', 0.8, sim('research.ts', 'benchSpeedFactor'), "room.role!=='laboratory'?.8:1"),
      ],
      fidelity: 'core', notes: ['docs/development/research.md', 'docs/gameplay/research-guidance-v357.md'], related: ['projets', 'competences.niveaux'],
    }),
    rule(R, {
      id: 'projets', title: 'Projets de recherche',
      text: 'Chaque projet coûte un nombre de points et n’est disponible qu’après ses prérequis. Les prérequis cachés ne s’affichent pas dans l’arbre mais doivent aussi être terminés.',
      tables: [table('projets', 'Projets', ['Projet', 'Coût (points)', 'Prérequis', 'Prérequis cachés'],
        researchProjects.map(p => {
          const prerequisites = (RESEARCH_PREREQUISITES as Readonly<Record<string, { visible: readonly string[]; hidden: readonly string[] }>>)[p.id];
          return [p.title, p.cost, prerequisites?.visible.map(id => (RESEARCH_PARENT_LABELS as Readonly<Record<string, string>>)[id] ?? id).join(', ') || '—',
            prerequisites?.hidden.map(projectTitle).join(', ') || '—'];
        }), at('src/ui/research-projects.ts', 'researchProjects'))],
      sources: [sim('research-prerequisites.ts', 'RESEARCH_PREREQUISITES')],
      fidelity: 'core', fidelityNote: 'Prérequis du jeu de base depuis le schéma 530. Une partie plus ancienne garde deux prérequis adaptés (repas de survie sans pâte nutritive, lit d’hôpital sans matériaux stériles), et une partie antérieure au schéma 340 ses tourelles après l’armurerie.', notes: ['docs/gameplay/architect-research-v358.md', 'docs/development/codex-import59-20261205.md'], related: ['vitesse', 'niveau'],
    }),
    rule(R, {
      id: 'niveau', title: 'Niveau technologique de la colonie',
      text: 'Chaque projet a un niveau technologique. Une tribu est néolithique, toute autre colonie industrielle. Un projet coûte {perLevel} fois son coût de base en plus par niveau de retard de la colonie ; un projet spatial compte comme industriel pour ce calcul. Une colonie industrielle paie donc toujours le coût de base, une tribu paie {medieval} fois un projet médiéval et {industrial} fois un projet industriel ou spatial. La fenêtre de recherche affiche le coût que paie votre colonie.',
      formula: 'coût payé = coût × (un + {perLevel} × niveaux de retard)',
      values: [
        pinned('perLevel', 'Surcoût par niveau de retard', 0.5, sim('research-tech-656.ts', 'researchCostFactor656'), 'playerTechLevel656(world))*.5'),
        code('medieval', 'Projet médiéval pour une tribu', researchCostFactor656(TRIBE_656, 'smithing'), sim('research-tech-656.ts', 'researchCostFactor656')),
        code('industrial', 'Projet industriel pour une tribu', researchCostFactor656(TRIBE_656, 'electricity'), sim('research-tech-656.ts', 'researchCostFactor656')),
      ],
      tables: [table('niveaux', 'Niveau de chaque projet', ['Projet', 'Niveau', 'Facteur pour une tribu'],
        researchProjects.map(p => [p.title, TECH_LEVEL_LABELS_656[researchTechLevel656(p.id)], researchCostFactor656(TRIBE_656, p.id)]), sim('research-tech-656.ts', 'researchTechLevel656'))],
      fidelity: 'core', fidelityNote: 'ResearchProjectDef.CostFactor et CostApparent du jeu de base ; appliqué à toutes les parties depuis le lot 656.',
      notes: ['docs/development/gestion-colonie-656-20261222.md'], related: ['projets', 'vitesse'],
    }),
  ],
};

const T = 'commerce';
const packKilos654 = (kind: string): number => groupPackedMassGrams258({ building: { kind } } as PackedFurniture, 654)! / 1000;
export const TRADE_DOMAIN: RuleDomain = {
  id: T, label: 'Commerce, factions et caravanes', coverage: 'partial',
  missing: ['Stocks de chaque marchand (plans du fournisseur militaire orbital)', 'Demandes commerciales et pourparlers en détail', 'Fourrage des caravanes', 'Colons restés qui aident à charger une caravane', 'Cadavres humains emportés à la reformation au camp', 'Rachat au comptoir d’une personne ou d’un animal qu’on vient d’y vendre'],
  summary: 'Prix, négociation, bonne volonté des factions, marchands ; formation, charge, vivres et cargaison des caravanes sur la planète.',
  rules: [
    rule(T, {
      id: 'prix', title: 'Prix d’achat et de vente',
      text: 'Le joueur achète à {buy} fois la valeur de l’objet, moins l’amélioration du négociateur ; il vend à {sell} fois la valeur multipliée par le facteur de vente de l’objet, plus l’amélioration, sans jamais dépasser le prix d’achat. L’amélioration vaut {perSocial} par niveau de Social, au plus {maxImprovement}. Un objet porté par un mort vaut {tainted} fois sa valeur.',
      formula: 'achat = valeur × {buy} × (un − amélioration) ; vente = valeur × {sell} × facteur de vente × (un + amélioration)',
      values: [
        pinned('buy', 'Facteur d’achat', 1.4, sim('trade-prices.ts', 'priceWithImprovement'), 'marketValue*1.4*(1+priceLoss)*(1-improvement)'),
        pinned('sell', 'Facteur de vente', 0.6, sim('trade-prices.ts', 'priceWithImprovement'), 'marketValue*.6*entry.sellPriceFactor'),
        pinned('perSocial', 'Amélioration par niveau', 0.015, sim('trade-negotiator.ts', 'tradeImprovement'), '.015*effectiveSkillLevel'),
        pinned('maxImprovement', 'Amélioration maximale', 0.395, sim('trade-negotiator.ts', 'tradeImprovement'), 'Math.min(.395,'),
        code('tainted', 'Facteur d’un objet de mort', TAINTED_VALUE_FACTOR_327, sim('trade-prices.ts', 'TAINTED_VALUE_FACTOR_327')),
      ],
      tables: [table('valeurs', 'Valeur de base des objets négociables', ['Objet', 'Valeur', 'Facteur de vente'],
        Object.entries(TRADE_CATALOGUE).filter(([, e]) => e.playerCanSell).map(([id, e]) => [itemLabel(id), e.baseMarketValue, e.sellPriceFactor]), sim('trade-catalogue.ts', 'TRADE_CATALOGUE'))],
      fidelity: 'core', notes: ['docs/development/trade.md', 'docs/gameplay/trade-fidelity-v327.md', 'docs/gameplay/trade-fidelity-v338.md'], related: ['factions'],
    }),
    rule(T, {
      id: 'valeur-personnes', title: 'Valeur d’une personne ou d’un animal',
      text: 'Une personne vaut la valeur de base d’un humain, {base}, multipliée par un facteur de qualité, plus la valeur des prothèses et implants installés. Le facteur part de la santé résumée, puis tient compte de chaque capacité (réduite s’il en est incapable, sinon selon son niveau compté sans les maladies, drogues et autres affections passagères), de la moyenne des compétences, du stade de vie, des traits et de {beauty} fois la beauté, sans descendre sous {floor}. Un animal suit le même calcul sans compétences ni traits, blessé ou non. Au-dessus de {round}, la valeur est arrondie à cinq. Cette valeur entre dans la richesse de la colonie et des caravanes, donc dans la force des menaces.',
      values: [
        code('base', 'Valeur de base d’un humain', HUMAN_BASE_MARKET_VALUE, sim('pawn-market-value.ts', 'HUMAN_BASE_MARKET_VALUE')),
        code('beauty', 'Facteur de la beauté', BEAUTY_PRICE_FACTOR, sim('pawn-market-value.ts', 'BEAUTY_PRICE_FACTOR')),
        code('floor', 'Facteur minimal', MIN_PAWN_PRICE_FACTOR, sim('pawn-market-value.ts', 'MIN_PAWN_PRICE_FACTOR')),
        code('round', 'Arrondi à cinq au-dessus de', ROUND_TO_FIVE_OVER, sim('pawn-market-value.ts', 'ROUND_TO_FIVE_OVER')),
      ],
      tables: [
        table('competences', 'Facteur de la moyenne des compétences (points de la courbe)', ['Moyenne', 'Facteur'], AVERAGE_SKILL_CURVE.map(([x, y]) => [x, y]), sim('pawn-market-value.ts', 'AVERAGE_SKILL_CURVE')),
        table('stades', 'Facteur du stade de vie', ['À partir de (années)', 'Facteur'], HUMAN_LIFE_STAGE_PRICE_FACTORS.map(s => [s.fromYears, s.factor]), sim('pawn-market-value.ts', 'HUMAN_LIFE_STAGE_PRICE_FACTORS')),
        table('traits', 'Traits qui changent le facteur', ['Trait', 'Écart'], Object.entries(TRAIT_PRICE_OFFSETS).map(([id, v]) => [(TRAITS as Readonly<Record<string, { label: string }>>)[id]?.label ?? id, v ?? 0]), sim('pawn-market-value.ts', 'TRAIT_PRICE_OFFSETS')),
      ],
      fidelity: 'core', notes: ['docs/development/valeur-personnes-20261213.md'], related: ['prix', 'caravanes', 'valeur-cadavres'],
    }),
    rule(T, {
      id: 'valeur-cadavres', title: 'Valeur d’un cadavre',
      text: 'Un cadavre vaut {factor} fois ce que rapporterait sa boucherie selon sa race : la viande ({meat} par unité de taille, ou la quantité de la race), le cuir de la race et, pour un mécanoïde, ses pièces. La valeur suit ensuite les points de vie du cadavre, sur {hp}, et tombe à rien dès qu’il n’est plus frais ; un mécanoïde ne pourrit pas. Un cadavre frais compte dans la richesse de la carte, de toute faction, et dans celle d’une caravane qui le porte ; les affaires d’un colon mort comptent tant que son corps est sur la carte. Dans la richesse d’une caravane, le cadavre porté ne compte que pour lui-même : ce qu’il contient (vêtements, armes, objets) n’y est pas ajouté, comme dans le jeu de base, même si une exigence peut le viser.',
      values: [
        code('factor', 'Part de la boucherie', CORPSE_VALUE_FACTOR, sim('corpse-market-value.ts', 'CORPSE_VALUE_FACTOR')),
        code('meat', 'Viande par unité de taille', CORPSE_MEAT_STAT_BASE, sim('corpse-market-value.ts', 'CORPSE_MEAT_STAT_BASE')),
        code('hp', 'Points de vie d’un cadavre', CORPSE_MAX_HIT_POINTS, sim('corpse-market-value.ts', 'CORPSE_MAX_HIT_POINTS')),
      ],
      tables: [table('valeur-cadavres', 'Valeur d’un cadavre frais et intact', ['Cadavre', 'Valeur'],
        ([[itemLabel('human-corpse'), humanCorpseBaseMarketValue()], ...(['cow', 'muffalo', 'hare', 'thrumbo', 'megaspider'] as const).map(id => [itemLabel(animalSpecies(id).corpseItem), animalCorpseBaseMarketValue(id)]),
          ...(Object.keys(MECH_BUTCHER_PRODUCTS) as (keyof typeof MECH_BUTCHER_PRODUCTS)[]).map(kind => [itemLabel(`${kind}-corpse`), mechCorpseBaseMarketValue(kind)])] as [string, number][])
          .map(([label, value]) => [label, finalizeCorpseMarketValue(value, 0, true)]), sim('corpse-market-value.ts', 'corpsePileMarketValue'))],
      fidelity: 'core', fidelityNote: 'Une exigence contre une caravane peut viser un cadavre porté et, depuis le lot 619, ce que contient le mort (vêtements, armes, objets, avec les mêmes seuils que les autres biens).', notes: ['docs/development/valeur-cadavres-20261213.md', 'docs/development/caravanes-sites-restes-619-20261215.md'], related: ['valeur-personnes', 'caravanes-cargaison'],
    }),
    rule(T, {
      id: 'factions', title: 'Factions et bonne volonté',
      text: 'Chaque faction a une bonne volonté envers le joueur, de moins cent à cent. Elle devient hostile à {hostile} ou moins et alliée à {ally} ou plus ; une faction hostile ou alliée redevient neutre en repassant par {neutral}. Au départ, une faction est hostile dès {startHostile}. Un changement qui rapproche de la bonne volonté naturelle ({natural}, ou {naturalEnemy} pour une faction ennemie naturelle) est augmenté du quart de l’écart. Quand une faction change de camp, une lettre l’annonce, et ses visiteurs présents sur la carte deviennent hostiles. Vendre à un marchand d’une faction rapporte un point par tranche de {perGoodwill} d’argent. Un prisonnier libéré qui quitte la carte sans saigner ni être en crise rapporte {exitHealthy} à sa faction ({exitLeader} de plus si c’est son chef) ; chaque soin donné par la colonie à un visiteur, un marchand ou un invité médical ajoute un point à son départ, au plus {tendCap}, et un visiteur soigné qui part en bonne santé rapporte aussi les {exitHealthy}, à condition que le total atteigne {friendlyMin}. Si la bonne volonté sort de l’intervalle de ±{range} autour de la valeur naturelle, elle y revient de {step} points tous les {driftDays} jours. Avec un allié, la console de communication peut demander une caravane commerciale ({requestCost} de bonne volonté) : le marchand choisi (tous sauf les esclavagistes) arrive {delayDays} jours plus tard si la température de saison le permet, et une nouvelle demande n’est possible que {cooldownDays} jours après. Dans la fenêtre d’échange, « Offrir des cadeaux » ne montre que les biens de la colonie et son argent ; rien n’est payé en retour et la faction gagne la valeur de vente divisée par {giftDivisor} (un prisonnier de la faction compte double), réduite à mesure que les relations montent, au plus {giftCap}.',
      values: [
        pinned('hostile', 'Seuil hostile', -75, sim('world-diplomacy-274.ts', 'worldRelationAfterChange274'), "kind!=='hostile'&&goodwill<=-75"),
        pinned('ally', 'Seuil allié', 75, sim('world-diplomacy-274.ts', 'worldRelationAfterChange274'), "kind!=='ally'&&goodwill>=75"),
        pinned('neutral', 'Retour à neutre', 0, sim('world-diplomacy-274.ts', 'worldRelationAfterChange274'), "kind==='hostile'&&goodwill>=0"),
        pinned('startHostile', 'Hostile au départ', -10, sim('world-faction-catalog.ts', 'worldRelationKind256'), "goodwill<=-10?'hostile'"),
        pinned('perGoodwill', 'Argent par point', 600, sim('trade-goodwill-338.ts', 'tradeGoodwillGain338'), 'f32(f32(sold)/600)'),
        pinned('natural', 'Bonne volonté naturelle', 0, sim('world-diplomacy-274.ts', 'worldNaturalGoodwill274'), 'naturalEnemy?-130:0'),
        pinned('naturalEnemy', 'Bonne volonté naturelle d’un ennemi', -130, sim('world-diplomacy-274.ts', 'worldNaturalGoodwill274'), '-130'),
        code('exitHealthy', 'Départ en bonne santé', EXIT_HEALTHY_GAIN_645, sim('diplomacy-state-645.ts', 'EXIT_HEALTHY_GAIN_645')),
        code('exitLeader', 'Chef libéré', EXIT_LEADER_GAIN_645, sim('diplomacy-state-645.ts', 'EXIT_LEADER_GAIN_645')),
        code('tendCap', 'Soins comptés au plus', EXIT_TEND_CAP_645, sim('diplomacy-state-645.ts', 'EXIT_TEND_CAP_645')),
        code('friendlyMin', 'Gain minimal d’un visiteur', FRIENDLY_EXIT_MIN_GAIN_645, sim('diplomacy-state-645.ts', 'FRIENDLY_EXIT_MIN_GAIN_645')),
        code('range', 'Écart toléré', NATURAL_GOODWILL_RANGE_645, sim('diplomacy-state-645.ts', 'NATURAL_GOODWILL_RANGE_645')),
        code('step', 'Pas de retour', NATURAL_GOODWILL_STEP_645, sim('diplomacy-state-645.ts', 'NATURAL_GOODWILL_STEP_645')),
        code('driftDays', 'Délai de retour', NATURAL_GOODWILL_INTERVAL_CORE_645 / CORE_DAY, sim('diplomacy-state-645.ts', 'NATURAL_GOODWILL_INTERVAL_CORE_645'), 'jours'),
        code('requestCost', 'Coût de la demande', TRADER_REQUEST_COST_645, sim('diplomacy-state-645.ts', 'TRADER_REQUEST_COST_645')),
        code('delayDays', 'Arrivée de la caravane', TRADER_REQUEST_DELAY_CORE_645 / CORE_DAY, sim('diplomacy-state-645.ts', 'TRADER_REQUEST_DELAY_CORE_645'), 'jours'),
        code('cooldownDays', 'Délai entre deux demandes', TRADER_REQUEST_COOLDOWN_CORE_645 / CORE_DAY, sim('diplomacy-state-645.ts', 'TRADER_REQUEST_COOLDOWN_CORE_645'), 'jours'),
        pinned('giftDivisor', 'Argent par point de cadeau', 40, sim('trade-gift-645.ts', 'quoteTradeGift645'), '/40'),
        pinned('giftCap', 'Plafond d’un cadeau', 200, sim('diplomatic-gift-value-274.ts', 'diplomaticGiftGainFromBase274'), 'Math.min(200'),
      ],
      tables: [table('factions', 'Factions', ['Faction', 'Ennemie naturelle', 'Ennemie permanente', 'Bonne volonté de départ'],
        Object.entries(WORLD_FACTION_DEFINITIONS_256).filter(([, f]) => !f.player && !f.hidden).map(([id, f]) => [id, f.naturalEnemy ? 'oui' : 'non', f.permanentEnemy ? 'oui' : 'non', initialWorldGoodwill256('PlayerColony', id as WorldFactionDef256)]), sim('world-faction-catalog.ts', 'WORLD_FACTION_DEFINITIONS_256'))],
      fidelity: 'core', notes: ['docs/gameplay/diplomatic-gifts-v450.md', 'docs/gameplay/trade-fidelity-v338.md', 'docs/development/diplomatie-645-20261219.md'], related: ['prix', 'conteur.raids'],
    }),
    rule(T, {
      id: 'marchands', title: 'Marchands en visite et en orbite',
      text: 'Une caravane marchande reste entre {stayMin} et {stayMax} heures. Au plus {orbital} vaisseaux marchands peuvent être en orbite en même temps. Un marchand ordinaire en visite porte aussi de un à quatre barils renforcés, qu’il achète et vend comme le reste de son stock. La faction d’une visite est tirée au hasard, à chances égales, parmi les factions amies qui peuvent en envoyer : les tribus envoient donc elles aussi des visiteurs. Le marchand d’une tribu porte de l’argent, du pemmican, des plantes médicinales, parfois une drogue néolithique et une arme à distance néolithique ; il n’a ni ne reprend composants, médicaments industriels, repas de survie ou barils. Il porte aussi au plus une arme de mêlée néolithique (massue, couteau, ikwa, lance ou hache de percée) et au plus un vêtement néolithique, chacun avec sa qualité et ses points de vie, et il rachète toute arme de mêlée. Son arme à distance est tirée selon la courbe de valeur de Core : l’arc court, le moins cher, sort plus souvent que le pilum. Un vaisseau en orbite qui fait commerce d’animaux en vend aussi des vivants (marchandises en vrac : {bulkKinds} espèces de ferme ou de compagnie, {bulkCount} bêtes chacune ; exotique : {exoticKinds} espèces rares, de combat ou de ferme, {exoticCount} bêtes ; esclavagistes : {pirateKinds} espèces de combat, {pirateCount} bêtes), avec un couple d’animaux de ferme quand il en vend ; le vaisseau d’esclavagistes vend aussi {slaves} esclaves de factions de la planète, au prix d’un esclave de caravane. Une personne ou une bête achetée arrive en capsule près de la balise commerciale ; la personne y devient un colon libre avec la pensée « libéré de l’esclavage », la bête un animal de la colonie. Certains marchands vendent aussi des bâtiments emballés : {packBulkCaravan} meubles pour la caravane de vrac, {packTvCaravan} télévisions et {packScopeCaravan} télescope pour la caravane exotique ; {packBulkShip} modèles de meubles, {packBulkShipEach} de chaque, pour le vaisseau de vrac ; {packTvShip} télévisions, un télescope et {packArtShip} œuvres d’art pour le vaisseau exotique. Tous rachètent les œuvres d’art (facteur {packSellArt}) ; un meuble, une télévision ou un télescope (facteur {packSellFurniture}) ne se revend qu’au marchand qui en vend. Le bâtiment se vend emballé, et il en garde la qualité, la matière et l’usure.',
      values: [
        code('stayMin', 'Séjour minimal', CARAVAN_STAY_MIN_CORE_332 / CORE_HOUR, sim('trader-caravans-332.ts', 'CARAVAN_STAY_MIN_CORE_332'), 'heures'),
        code('stayMax', 'Séjour maximal', CARAVAN_STAY_MAX_CORE_332 / CORE_HOUR, sim('trader-caravans-332.ts', 'CARAVAN_STAY_MAX_CORE_332'), 'heures'),
        code('orbital', 'Vaisseaux en orbite', ORBITAL_SHIP_LIMIT, sim('orbital-state.ts', 'ORBITAL_SHIP_LIMIT')),
        pinned('bulkKinds', 'Espèces vivantes (vrac)', '2 à 4', sim('orbital-pawns-639.ts', 'ORBITAL_ANIMAL_STOCK_639'), 'kindCount:[2,4]'),
        pinned('bulkCount', 'Bêtes par espèce (vrac)', '10 à 20', sim('orbital-pawns-639.ts', 'ORBITAL_ANIMAL_STOCK_639'), 'count:[10,20]'),
        pinned('exoticKinds', 'Espèces vivantes (exotique)', '1 à 2', sim('orbital-pawns-639.ts', 'ORBITAL_ANIMAL_STOCK_639'), 'kindCount:[1,2]'),
        pinned('exoticCount', 'Bêtes par espèce (exotique)', '2 à 3', sim('orbital-pawns-639.ts', 'ORBITAL_ANIMAL_STOCK_639'), 'count:[2,3]'),
        pinned('pirateKinds', 'Espèces vivantes (esclavagistes)', '1 à 2', sim('orbital-pawns-639.ts', 'ORBITAL_ANIMAL_STOCK_639'), 'kindCount:[1,2]'),
        pinned('pirateCount', 'Bêtes par espèce (esclavagistes)', '1 à 3', sim('orbital-pawns-639.ts', 'ORBITAL_ANIMAL_STOCK_639'), 'count:[1,3]'),
        pinned('slaves', 'Esclaves du vaisseau d’esclavagistes', '2 à 4', sim('orbital-pawns-639.ts', 'ORBITAL_SLAVES_639'), '[2,4]'),
        code('packBulkCaravan', 'Meubles (caravane de vrac)', TRADER_PACK_STOCK_654['outlander-bulk'].furniture[0], sim('trader-packs-654.ts', 'TRADER_PACK_STOCK_654')),
        code('packTvCaravan', 'Télévisions (caravane exotique)', TRADER_PACK_STOCK_654['outlander-exotic'].televisions.join(' à '), sim('trader-packs-654.ts', 'TRADER_PACK_STOCK_654')),
        code('packScopeCaravan', 'Télescopes (caravane exotique)', TRADER_PACK_STOCK_654['outlander-exotic'].telescope.join(' à '), sim('trader-packs-654.ts', 'TRADER_PACK_STOCK_654')),
        code('packBulkShip', 'Modèles de meubles (vaisseau de vrac)', TRADER_PACK_STOCK_654.bulk.furniture.join(' à '), sim('trader-packs-654.ts', 'TRADER_PACK_STOCK_654')),
        code('packBulkShipEach', 'Meubles par modèle (vaisseau de vrac)', TRADER_PACK_STOCK_654.bulk.furnitureCopies.join(' à '), sim('trader-packs-654.ts', 'TRADER_PACK_STOCK_654')),
        code('packTvShip', 'Télévisions (vaisseau exotique)', TRADER_PACK_STOCK_654.exotic.televisions.join(' à '), sim('trader-packs-654.ts', 'TRADER_PACK_STOCK_654')),
        code('packArtShip', 'Œuvres d’art (vaisseau exotique)', TRADER_PACK_STOCK_654.exotic.art.join(' à '), sim('trader-packs-654.ts', 'TRADER_PACK_STOCK_654')),
        code('packSellFurniture', 'Facteur de vente d’un meuble', buildingSellFactor654('bed'), sim('post-extras-654.ts', 'buildingSellFactor654')),
        code('packSellArt', 'Facteur de vente d’une œuvre', buildingSellFactor654('small-sculpture'), sim('post-extras-654.ts', 'buildingSellFactor654')),
      ],
      tables: [table('caravanes', 'Caravanes marchandes', ['Caravane', 'Famille'], Object.values(CARAVAN_TRADER_KINDS_332).map(k => [k.label, k.family]), sim('trader-caravans-332.ts', 'CARAVAN_TRADER_KINDS_332'))],
      fidelity: 'core', fidelityNote: 'Les animaux de bât transportent les marchandises vendues par la caravane. Visiteurs tribaux depuis le schéma 631, avec leur arme de mêlée et leur vêtement depuis le schéma 636 ; arme à distance tirée selon la courbe de valeur de Core pour toutes les parties depuis le lot 639. Animaux et esclaves des vaisseaux en orbite depuis le schéma 639 : ils ne vieillissent pas à bord et le prix d’un esclave est fixé à l’arrivée du vaisseau. Meubles, télévisions, télescopes et œuvres des marchands depuis le schéma 654, tirés sur une suite à part.', notes: ['docs/gameplay/trader-caravans-v332.md', 'docs/gameplay/orbital-trade-v281.md', 'docs/development/commerce-tribal-631-20261215.md', 'docs/development/commerce-biens-personnes-636-20261219.md', 'docs/development/commerce-fin-639-20261219.md', 'docs/development/caravanes-meubles-comptoirs-654-20261222.md'], related: ['prix', 'comptoirs', 'caravanes-meubles'],
    }),
    rule(T, {
      id: 'comptoirs', title: 'Comptoirs des colonies étrangères',
      text: 'Une caravane du joueur arrivée dans une colonie étrangère amie commerce avec son comptoir, dont le stock est refait tous les {restock} jours. Il tient {silver} d’argent et des composants ({components}). Un comptoir civil vend des médicaments industriels ({medicine}), du luciférium, puis des matériaux (acier : {steel} ; bois, plastacier, uranium, or, tissu), des composants avancés, du neutroamine, du carburant chimique, du chocolat, de la bière, des barils renforcés, des obus, des textiles, des aliments crus, des repas et des drogues. Un comptoir tribal ne vend ni médicaments industriels ni luciférium ; il propose acier, bois, tissu, or, pemmican ({pemmican}), plantes médicinales, textiles, matières brutes, aliments crus et drogues néolithiques. Un comptoir civil vend aussi {ranged} armes à distance, {meleeDefs} modèles d’armes de mêlée ({melee} de chaque), {basicClothing} vêtements simples, {clothing} autres vêtements, {armor} armures (plaques et casques simples en métal, ou en bois pour les plaques), {implants} implants, {artefacts} artefacts et {exotic} sortes d’objets exotiques (défense d’éléphant, corne de thrumbo, médicaments avancés par {glitter}, hypertissu par {hyperweave}, lance-roquettes triple ou apocalypse, neurotrainers ; {exoticCount} de chacun des autres) ; un comptoir tribal, {neoRanged} armes à distance et {neoMeleeDefs} modèles d’armes de mêlée néolithiques, {neoBasic} plus {neoClothing} vêtements néolithiques et {neoArtefacts} artefacts. Chaque arme et chaque vêtement a sa qualité, sa matière et ses points de vie, qu’il garde jusque dans la colonie. La caravane paie en argent et charge les achats dans la limite de ce que porte son voyageur. Elle revend au comptoir tout ce que la colonie étrangère accepte : un comptoir civil achète armes, vêtements, armures, implants, artefacts, obus, barils, cœur d’IA, neurotrainers, drogues, médicaments industriels et avancés, textiles, matières, aliments crus, pemmican, croquettes et carburant ; un comptoir tribal achète aussi les plantes médicinales, mais ni les armures sans l’étiquette de vêtement (gilet pare-balles, casques pare-balles, ceinture bouclier, armures de marine et de reconnaissance), ni les deux cibleurs orbitaux, ni la défense d’éléphant ni la corne de thrumbo, ni les médicaments industriels ou avancés, le neutroamine ou le carburant ; un implant, un composant, un obus ou un cœur d’IA y passent parce qu’ils valent au moins {expensive} d’argent par unité de volume. Aucun n’achète les plantes médicinales (civil), les œufs fécondés ni le crâne. Le prix de reprise est le prix de vente aux comptoirs (règle des prix : part de la valeur marchande, facteur de vente de l’objet, amélioration du négociateur), jamais au-dessus du prix d’achat. Une arme biométrique et un vêtement porté par un mort ne se vendent pas. L’objet vendu rejoint le stock avec sa qualité et son usure ; la caravane peut le racheter jusqu’au prochain renouvellement. Un comptoir civil vend aussi des meubles emballés ({furnitureDefs} modèles, {furniture} de chaque), {art} œuvres d’art, {tvDefs} modèles de télévision ({tv} de chaque) et {telescope} télescope, et les rachète ; un comptoir tribal n’en vend aucun mais achète les œuvres d’art. Chaque meuble a sa matière, sa qualité et, pour une œuvre, son auteur ; il voyage emballé avec la caravane, compte dans sa masse et se pose à l’arrivée. Le facteur de vente vaut {sellFurniture} pour un meuble, une télévision ou un télescope et {sellArt} pour une œuvre. Les deux comptoirs vendent des livres (deux sortes, {books} de chaque ; un schéma de plus au comptoir civil), {slaves} esclaves tant que la population de la colonie est sous l’intention du conteur, et des animaux de ferme et de compagnie ({animals} bêtes de {animalKinds} espèces au comptoir civil, {neoAnimals} de {neoAnimalKinds} espèces dociles au comptoir tribal). Un esclave acheté rejoint la caravane en homme libre, un animal acheté devient une bête de la colonie dans la caravane ; un prisonnier ou un animal de la caravane s’y vend. Comme dans le jeu de base, une caravane peut acheter plus que sa charge : elle reste alors sur place jusqu’à s’être allégée.',
      values: [
        code('restock', 'Renouvellement du stock', days(COMMERCIAL_RESTOCK_TICKS), sim('commercial-state.ts', 'COMMERCIAL_RESTOCK_TICKS'), 'jours'),
        pinned('silver', 'Argent du comptoir', '800 à 3000', sim('commercial-post-stock.ts', 'draftCommercialPostStock'), "add('silver',amount(800,3000))"),
        pinned('components', 'Composants (civil ; tribal)', 'civil 20 à 70, tribal 3 à 10', sim('commercial-post-stock.ts', 'draftCommercialPostStock'), 'neolithic?amount(3,10):amount(20,70)'),
        pinned('medicine', 'Médicaments industriels (civil)', '25 à 50', sim('commercial-post-stock.ts', 'draftCommercialPostStock'), "add('medicine',amount(25,50))"),
        pinned('steel', 'Acier (civil)', '500 à 800', sim('commercial-stock-631.ts', 'drawPostGoods631'), "single(draw,'steel',500,800)"),
        pinned('pemmican', 'Pemmican (tribal)', '500 à 1000', sim('commercial-stock-631.ts', 'drawPostGoods631'), "single(draw,'pemmican',500,1000)"),
        pinned('ranged', 'Armes à distance (civil)', '3 à 6', sim('commercial-arms-636.ts', 'drawPostArms636'), 'integer(state,3,6)'),
        pinned('meleeDefs', 'Modèles de mêlée (civil)', '3 à 4', sim('commercial-arms-636.ts', 'drawPostArms636'), '[3,4]'),
        pinned('melee', 'Armes par modèle de mêlée (civil)', '1 à 2', sim('commercial-arms-636.ts', 'drawPostArms636'), '[1,2]'),
        pinned('basicClothing', 'Vêtements simples (civil)', '8 à 12', sim('commercial-arms-636.ts', 'drawPostArms636'), 'integer(state,8,12)'),
        pinned('clothing', 'Autres vêtements (civil)', '2 à 4', sim('commercial-arms-636.ts', 'drawPostArms636'), 'integer(state,2,4)'),
        pinned('armor', 'Armures (civil)', '2 à 4', sim('commercial-arms-636.ts', 'drawPostArms636'), 'integer(state,2,4)'),
        pinned('implants', 'Implants (civil)', '2 à 4', sim('commercial-arms-636.ts', 'drawPostArms636'), 'orbitalTechHediff338(state,version,[2,4])'),
        pinned('artefacts', 'Artefacts (civil)', '1 à 4', sim('commercial-arms-636.ts', 'drawPostArms636'), 'drawPulserStock405(()=>random(state),1,4,version)'),
        pinned('neoRanged', 'Armes à distance (tribal)', '2 à 4', sim('commercial-arms-636.ts', 'drawPostArms636'), 'integer(state,2,4)'),
        pinned('neoMeleeDefs', 'Modèles de mêlée (tribal ; 1 à 3 armes chacun)', '2 à 4', sim('commercial-arms-636.ts', 'drawPostArms636'), '[2,4],[1,3]'),
        pinned('neoBasic', 'Vêtements simples (tribal)', '3 à 9', sim('commercial-arms-636.ts', 'drawPostArms636'), 'integer(state,3,9)'),
        pinned('neoClothing', 'Autres vêtements (tribal)', '1 à 3', sim('commercial-arms-636.ts', 'drawPostArms636'), 'integer(state,1,3)'),
        pinned('neoArtefacts', 'Artefacts (tribal)', '0 à 3', sim('commercial-arms-636.ts', 'drawPostArms636'), 'drawPulserStock405(()=>random(state),0,3,version)'),
        pinned('exotic', 'Objets exotiques (civil, ExoticMisc)', '1 à 4', sim('post-buyback-642.ts', 'drawPostExotic642'), 'integer(state,1,4)'),
        pinned('exoticCount', 'Quantité de chaque autre objet exotique', '1 à 2', sim('post-buyback-642.ts', 'drawPostExotic642'), '??[1,2]'),
        pinned('glitter', 'Médicaments avancés exotiques', '2 à 15', sim('post-buyback-642.ts', 'drawPostExotic642'), "'glitterworld-medicine':[2,15]"),
        pinned('hyperweave', 'Hypertissu exotique', '50 à 200', sim('post-buyback-642.ts', 'drawPostExotic642'), 'hyperweave:[50,200]'),
        pinned('furnitureDefs', 'Modèles de meubles (civil)', '3 à 4', sim('post-extras-654.ts', 'drawPostPacks654'), 'POST_FURNITURE_654,[3,4],[1,2]'),
        pinned('furniture', 'Meubles par modèle (civil)', '1 à 2', sim('post-extras-654.ts', 'drawPostPacks654'), 'POST_FURNITURE_654,[3,4],[1,2]'),
        pinned('art', 'Œuvres d’art (civil)', '5 à 10', sim('post-extras-654.ts', 'drawPostPacks654'), 'integer(state,5,10)'),
        pinned('tvDefs', 'Modèles de télévision (civil)', '1 à 2', sim('post-extras-654.ts', 'drawPostPacks654'), 'POST_TELEVISIONS_654,[1,2],[1,2]'),
        pinned('tv', 'Télévisions par modèle (civil)', '1 à 2', sim('post-extras-654.ts', 'drawPostPacks654'), 'POST_TELEVISIONS_654,[1,2],[1,2]'),
        pinned('telescope', 'Télescope (civil)', '0 ou 1', sim('post-extras-654.ts', 'drawPostPacks654'), 'integer(state,0,1)'),
        code('sellFurniture', 'Facteur de vente d’un meuble', buildingSellFactor654('bed'), sim('post-extras-654.ts', 'buildingSellFactor654')),
        code('sellArt', 'Facteur de vente d’une œuvre', buildingSellFactor654('small-sculpture'), sim('post-extras-654.ts', 'buildingSellFactor654')),
        pinned('books', 'Livres de chaque sorte (tirage, jamais sous zéro)', '−2 à 1', sim('post-extras-654.ts', 'drawPostBooks654'), 'integer(state,-2,1)'),
        code('slaves', 'Esclaves (tirage, jamais sous zéro)', `${POST_SLAVES_654[0]} à ${POST_SLAVES_654[1]}`, sim('post-extras-654.ts', 'POST_SLAVES_654')),
        code('animals', 'Animaux (civil)', POST_ANIMALS_654.outlander.count.join(' à '), sim('post-extras-654.ts', 'POST_ANIMALS_654')),
        code('animalKinds', 'Espèces (civil)', POST_ANIMALS_654.outlander.kindCount.join(' à '), sim('post-extras-654.ts', 'POST_ANIMALS_654')),
        code('neoAnimals', 'Animaux (tribal)', POST_ANIMALS_654.neolithic.count.join(' à '), sim('post-extras-654.ts', 'POST_ANIMALS_654')),
        code('neoAnimalKinds', 'Espèces (tribal)', POST_ANIMALS_654.neolithic.kindCount.join(' à '), sim('post-extras-654.ts', 'POST_ANIMALS_654')),
        pinned('expensive', 'Seuil de reprise des objets chers (BuyExpensiveSimple)', '15', sim('post-buyback-642.ts', 'postWillBuy642'), 'at least 15 silver per unit of volume'),
      ],
      tables: [
        table('comptoirs-rachats', 'Ce que rachète chaque comptoir (TraderKindDef.WillTrade)', ['Objet', 'Comptoir civil', 'Comptoir tribal'],
          POST_BUYBACK_SAMPLE_642.map(item => [ITEM_DEFINITIONS[item].label, postWillBuy642('outlander', item) ? 'oui' : 'non', postWillBuy642('neolithic', item) ? 'oui' : 'non']), sim('post-buyback-642.ts', 'postWillBuy642')),
      ],
      sources: [sim('commercial-goods-631.ts', 'POST_GOODS_631'), sim('commercial-stock-631.ts', 'postKindOfDef631'), sim('commercial-arms-636.ts', 'postUnitState636'), sim('post-buyback-642.ts', 'postBuybackRefusal642'), sim('commercial-owner-kernel.ts', 'draftOwnerTrade'), sim('post-extras-trade-654.ts', 'planPostExtras654')],
      fidelity: 'adaptation', fidelityNote: 'Biens de Core sans état propre depuis le schéma 631 ; armes, vêtements, armures, implants et artefacts avec leur état depuis le schéma 636. Coiffe tribale, masque de guerre (en bois), voile de guerre, capuche et robe de Core dans les vêtements des comptoirs et des visiteurs depuis le schéma 639, sur les mêmes tirages. Rachats des caravanes selon `TraderKindDef.WillTrade` et objets exotiques du comptoir civil depuis le schéma 642 ; seule la caravane achète un objet exotique ou un bien racheté, le voyageur seul garde le stock du schéma 636. Meubles, œuvres, télévisions, télescope, livres, esclaves et animaux depuis le schéma 654, sur leur propre suite de tirages. Une personne ou un animal vendu quitte la colonie pour de bon : on ne le retrouve pas dans le stock du comptoir. Le voyage commercial d’un colon seul n’est plus proposé ; un voyage déjà parti se termine.',
      notes: ['docs/development/commerce-tribal-631-20261215.md', 'docs/development/commerce-biens-personnes-636-20261219.md', 'docs/development/commerce-fin-639-20261219.md', 'docs/development/comptoirs-fin-642-20261219.md', 'docs/development/caravanes-meubles-comptoirs-654-20261222.md'], related: ['marchands', 'caravanes', 'caravanes-meubles'],
    }),
    rule(T, {
      id: 'vente-personnes', title: 'Vendre un prisonnier ou un animal',
      text: 'Une caravane marchande en visite propose de racheter les prisonniers de la colonie si c’est une caravane d’esclavagistes, et les animaux de la colonie dont elle fait commerce. Depuis la console, un vaisseau en orbite propose aussi de racheter les prisonniers (le vaisseau d’esclavagistes seul) et les animaux dont il fait commerce, où qu’ils soient sur la carte, sans balise ni contrôle de température ; un prisonnier à terre s’y vend aussi, et la personne ou l’animal vendu quitte aussitôt la carte, l’argent tombant en capsule. Un colon libre ne se vend jamais. Un prisonnier se vend s’il est tenu : ni libéré, ni en fuite, ni en évasion, ni en état mental violent, debout et atteignable par le marchand. Un animal se vend s’il n’est ni à terre ni en état mental, si le marchand peut l’atteindre et si la saison et la température lui conviennent. Le prix est la valeur marchande × {sell} × (un + amélioration), sans dépasser le prix d’achat. À la vente, la personne laisse tomber, interdits, son arme et ce qu’elle porte en poche ; elle garde ses vêtements. Elle rejoint ensuite le groupe de la caravane (au plus {groupMax} vendus par caravane), reste près du marchand et quitte la carte avec lui. Un animal vendu perd son maître et son lien, entre dans les bêtes à vendre de la caravane et peut être racheté. Chaque colon apprend la vente d’un prisonnier ({known}, {knownDays} jours, psychopathe épargné, sauf si le prisonnier est de la faction du marchand) ; un proche du prisonnier perd {loved} d’humeur et en veut au négociateur ({lovedOpinion}, {lovedDays} jours) ; le colon lié à l’animal vendu perd {bonded} d’humeur et en veut au négociateur ({bondedOpinion}, {bondedDays} jours).',
      formula: 'vente = min(valeur × {buy} × (un − amélioration), valeur × {sell} × (un + amélioration))',
      values: [
        pinned('buy', 'Facteur d’achat', 1.4, sim('pawn-trade-615.ts', 'pawnSellPrice615'), 'value*1.4*(1-improvement)'),
        pinned('sell', 'Facteur de vente d’une personne ou d’un animal', 0.6, sim('pawn-trade-615.ts', 'pawnSellPrice615'), 'value*.6*(1+improvement)'),
        code('known', 'Prisonnier vendu (humeur)', MOOD_POOL_MEMORIES_350['prisoner-sold'].offset, sim('mood-pool-memories-350.ts', 'MOOD_POOL_MEMORIES_350')),
        code('knownDays', 'Prisonnier vendu (durée)', MOOD_POOL_MEMORIES_350['prisoner-sold'].duration / DAY, sim('mood-pool-memories-350.ts', 'MOOD_POOL_MEMORIES_350'), 'jours'),
        code('loved', 'Un proche vendu (humeur)', MOOD_POOL_MEMORIES_350['sold-my-loved-one'].offset, sim('mood-pool-memories-350.ts', 'MOOD_POOL_MEMORIES_350')),
        code('lovedOpinion', 'Un proche vendu (opinion)', GRUDGE_RULES['sold-my-loved-one'].offset, sim('grudge-rules.ts', 'GRUDGE_RULES')),
        code('lovedDays', 'Un proche vendu (durée)', GRUDGE_RULES['sold-my-loved-one'].days, sim('grudge-rules.ts', 'GRUDGE_RULES'), 'jours'),
        code('bonded', 'Compagnon lié cédé (humeur)', MOOD_POOL_MEMORIES_350['sold-my-bonded-animal'].offset, sim('mood-pool-memories-350.ts', 'MOOD_POOL_MEMORIES_350')),
        code('bondedOpinion', 'Compagnon lié cédé (opinion)', GRUDGE_RULES['sold-my-bonded-animal'].offset, sim('grudge-rules.ts', 'GRUDGE_RULES')),
        code('bondedDays', 'Compagnon lié cédé (durée)', GRUDGE_RULES['sold-my-bonded-animal'].days, sim('grudge-rules.ts', 'GRUDGE_RULES'), 'jours'),
        code('groupMax', 'Vendus emmenés par caravane', SOLD_PRISONERS_MAX_631, sim('sold-prisoner-group-631.ts', 'SOLD_PRISONERS_MAX_631')),
      ],
      tables: [table('acheteurs', 'Ce que rachète chaque caravane', ['Caravane', 'Prisonniers', 'Animaux'],
        (Object.keys(CARAVAN_TRADER_KINDS_332) as (keyof typeof CARAVAN_TRADER_KINDS_332)[]).map(kind => [CARAVAN_TRADER_KINDS_332[kind].label, caravanWillTradeHuman615(kind) ? 'oui' : 'non',
          (Object.keys(TRADER_ANIMAL_RACES_407) as (keyof typeof TRADER_ANIMAL_RACES_407)[]).filter(id => caravanWillTradeAnimal615(kind, id)).map(id => animalSpecies(id).label).join(', ') || 'aucun']),
        sim('pawn-trade-615.ts', 'caravanWillTradeAnimal615')),
        table('acheteurs-orbitaux', 'Ce que rachète chaque vaisseau en orbite', ['Vaisseau', 'Prisonniers', 'Étiquettes d’animaux'],
          (['bulk', 'combat', 'exotic', 'pirate'] as const).map(kind => [orbitalKindName626(kind), orbitalWillTradeHuman636(kind) ? 'oui' : 'non', ORBITAL_ANIMAL_TAGS_636[kind].join(', ') || 'aucune']),
          sim('orbital-pawn-sale-636.ts', 'ORBITAL_ANIMAL_TAGS_636'))],
      fidelity: 'adaptation', fidelityNote: 'Règles du jeu de base pour les caravanes en visite depuis le schéma 615 ; un prisonnier vendu rejoint le groupe de la caravane depuis le schéma 631 (au-delà de la limite, il sort seul à pied) ; vente aux vaisseaux en orbite depuis le schéma 636. Un colon arrêté, un prisonnier dont le raid n’est pas fini ou qui appartient à une évasion, et une personne qui porte un meuble ne se vendent pas encore. Les comptoirs ne rachètent encore ni personnes ni animaux.',
      notes: ['docs/development/vente-personnes-animaux-615-20261214.md', 'docs/development/commerce-caravanes-restes-624-20261215.md', 'docs/development/commerce-biens-personnes-636-20261219.md'], related: ['prix', 'marchands', 'valeur-personnes'],
    }),
    rule(T, {
      id: 'achat-esclaves', title: 'Acheter un esclave',
      text: 'Une caravane d’esclavagistes (tribale ou étrangère) arrive avec de {slavesMin} à {slavesMax} esclaves en plus de son groupe : des personnes d’une faction au hasard, sans arme, vêtues et nourries comme un esclave de Core, avec leurs compétences et leurs traits ; certaines naissent dépendantes à une drogue ({addiction} de chances), avec leurs doses en poche. Ils suivent le marchand de près, ne défendent jamais la caravane et repartent avec elle. Dans la fenêtre de commerce, chacun est une ligne « esclave » que l’on achète pour sa valeur marchande × {buy} × (un − amélioration), sans seuil de bonne volonté ; l’achat lâche, interdits, son arme et ses poches puis fait de lui un colon libre, ses vêtements sur le dos, avec la pensée « libéré de l’esclavage » ({freed} d’humeur pendant {freedDays} jours). Un esclave occupé (repas, sommeil, crise) ou porté se refuse un instant. Acheter ne change pas la bonne volonté de la faction.',
      formula: 'achat = valeur × {buy} × (un − amélioration)',
      values: [
        code('slavesMin', 'Esclaves par caravane (minimum)', CARAVAN_SLAVES_MIN_626, sim('slave-trade-626.ts', 'CARAVAN_SLAVES_MIN_626')),
        code('slavesMax', 'Esclaves par caravane (maximum)', CARAVAN_SLAVES_MAX_626, sim('slave-trade-626.ts', 'CARAVAN_SLAVES_MAX_626')),
        pinned('buy', 'Facteur d’achat d’une personne', 1.4, sim('slave-trade-626.ts', 'slaveBuyPrice626'), 'value*1.4*(1-improvement)'),
        code('freed', 'Libéré de l’esclavage (humeur)', MOOD_POOL_MEMORIES_350['freed-from-slavery'].offset, sim('mood-pool-memories-350.ts', 'MOOD_POOL_MEMORIES_350')),
        code('freedDays', 'Libéré de l’esclavage (durée)', MOOD_POOL_MEMORIES_350['freed-from-slavery'].duration / DAY, sim('mood-pool-memories-350.ts', 'MOOD_POOL_MEMORIES_350'), 'jours'),
        pinned('addiction', 'Chance d’une dépendance chimique', 0.05, sim('starting-addictions-447.ts', 'generateStartingAddictions447'), "pawnKind==='Slave'||pawnKind==='StrangerInBlack'?.05"),
      ],
      fidelity: 'core', fidelityNote: 'Le jeu de base sans extension génère déjà ces esclaves (toutes les factions humaines y approuvent l’esclavage) ; dépendances et doses depuis le schéma 631. Comme dans le jeu de base, un prisonnier vendu à la caravane n’est pas reproposé à la vente. Le vaisseau d’esclavagistes orbital n’envoie ni esclaves ni animaux : une capsule ne transporte que des objets.',
      notes: ['docs/development/commerce-esclaves-orbital-626-20261215.md', 'docs/development/vente-personnes-animaux-615-20261214.md', 'docs/development/commerce-tribal-631-20261215.md'], related: ['vente-personnes', 'prix', 'marchands'],
    }),
    rule(T, {
      id: 'vaisseaux-orbitaux', title: 'Les quatre marchands orbitaux',
      text: 'Un vaisseau marchand qui arrive en orbite est tiré, d’un seul jet, parmi quatre types de même poids : gros, fournisseur militaire, exotique et vaisseau d’esclavagistes, ce dernier pesant selon la courbe d’intention de population de Core (aucun tant que la colonie est trop peuplée ou trop récente, autant que les autres puis trois fois plus à mesure que l’intention grandit). Le fournisseur militaire vend et rachète armes à distance et de mêlée, armures, obus de mortier et barils renforcés ; il apporte de {meleeDefsMin} à {meleeDefsMax} modèles d’armes de mêlée, {meleeMin} à {meleeMax} de chaque, en matières tirées selon leur fréquence (jamais de lame en bois ou en pierre) ; le vaisseau d’esclavagistes vend quelques armes et armures, des prothèses, des artefacts, des drogues, de la bière et du chocolat. Plaques et casques simples prennent un métal (ou du bois pour les plaques) selon sa fréquence. Aucun plan technologique : aucune recherche du jeu de base n’en demande. Les esclaves et animaux du vaisseau d’esclavagistes ne sont pas proposés.',
      values: [
        code('meleeDefsMin', 'Modèles de mêlée (minimum)', ORBITAL_MELEE_DEF_RANGE_631[0], sim('orbital-melee-631.ts', 'ORBITAL_MELEE_DEF_RANGE_631')),
        code('meleeDefsMax', 'Modèles de mêlée (maximum)', ORBITAL_MELEE_DEF_RANGE_631[1], sim('orbital-melee-631.ts', 'ORBITAL_MELEE_DEF_RANGE_631')),
        code('meleeMin', 'Armes par modèle (minimum)', ORBITAL_MELEE_COUNT_RANGE_631[0], sim('orbital-melee-631.ts', 'ORBITAL_MELEE_COUNT_RANGE_631')),
        code('meleeMax', 'Armes par modèle (maximum)', ORBITAL_MELEE_COUNT_RANGE_631[1], sim('orbital-melee-631.ts', 'ORBITAL_MELEE_COUNT_RANGE_631')),
      ],
      tables: [table('stock-orbital', 'Lignes de stock fixes des deux nouveaux vaisseaux', ['Vaisseau', 'Objet', 'Minimum', 'Maximum'],
        (['combat', 'pirate'] as const).flatMap(kind => ORBITAL_STOCK[kind].map(([item, min, max]) => [orbitalKindName626(kind), ITEM_DEFINITIONS[item].label, min, max])),
        sim('orbital-stock.ts', 'ORBITAL_STOCK'))],
      fidelity: 'adaptation', fidelityNote: 'Les tirages d’armes, d’armures, d’obus et d’implants suivent les courbes de valeur de Core ; plaques et casques simples tirés avec leur matière depuis le schéma 636 ; le générateur de plans garde son poids sans rien produire, comme dans le jeu de base sans extension. Les esclaves et animaux du vaisseau d’esclavagistes (une capsule ne livre que des objets) restent absents.',
      notes: ['docs/development/commerce-esclaves-orbital-626-20261215.md', 'docs/gameplay/orbital-trade-v281.md', 'docs/development/commerce-tribal-631-20261215.md', 'docs/development/commerce-biens-personnes-636-20261219.md'], related: ['marchands'],
    }),
    rule(T, {
      id: 'caravanes', title: 'Caravanes du joueur',
      text: 'Un humain porte {human} kg ; un animal de bât {animal} kg par unité de taille. La caravane additionne la masse et la capacité de tous ses membres : elle n’est refusée que si le total dépasse la capacité totale, et chaque pile part entière sur un seul porteur, d’abord la bête de bât la moins chargée. Une caravane surchargée en route s’immobilise. Une case de la planète prend {base} tics du jeu de base divisés par un facteur de charge, qui vaut {empty} à vide et descend jusqu’à un à pleine charge, puis multipliés par la difficulté de la case et par {road} sur une route. Une caravane s’arrête la nuit. Des capsules de transport dont la carte d’atterrissage a disparu avant leur arrivée forment une caravane sur la case visée si un colon libre est à bord, sinon donnent leur contenu à une caravane du joueur qui s’y trouve ; des objets que personne ne reçoit sont perdus, comme dans le jeu de base (des personnes ou des bêtes seules, elles, réessaient régulièrement).',
      values: [
        pinned('human', 'Charge d’un humain', 35, sim('group-animal-capacity-256.ts', 'caravanPawnCapacityGrams256'), 'animalCaravanCapacityGrams256(p):35000'),
        pinned('animal', 'Charge par unité de taille', 35, sim('group-animal-capacity-256.ts', 'animalCaravanCapacityGrams256'), 'animalBodySize(a)*35000'),
        pinned('base', 'Tics par case', 4420, sim('planet-navigation.ts', 'groupTicksPerMove'), '4420/(factor*(mass.ridingFactor??1))'),
        pinned('empty', 'Facteur de charge à vide', 2, sim('planet-navigation.ts', 'groupTicksPerMove'), '2-clamp(mass.grams/mass.capacityGrams,0,1)'),
        code('road', 'Facteur d’une route', WORLD_ROADS['dirt-road'].movement, sim('world-roads.ts', 'WORLD_ROADS')),
      ],
      sources: [sim('caravan-mass-590.ts', 'bestAnimalCarrier590'), sim('caravan-mass-590.ts', 'caravanTooHeavy590')],
      fidelity: 'core', fidelityNote: 'Masse mise en commun depuis le schéma 590. Pour choisir le porteur, la distance que le jeu de base ajoute au score de la bête est laissée de côté (adaptation).',
      notes: ['docs/development/planet-group-v216.md', 'docs/gameplay/caravan-rest-v442.md', 'docs/gameplay/group-freight-v413.md', 'docs/development/caravanes-masse-cadavres-590-20261213.md'], related: ['monde.deplacement', 'caravanes-formation'],
    }),
    rule(T, {
      id: 'caravanes-formation', title: 'Former une caravane',
      text: 'Le joueur choisit colons, bêtes et biens ; les colons chargent les biens, puis tout le monde gagne la sortie. Une bête menée s’y rend seule et la caravane part quand chacune se tient à {radius} cases au plus de la case de sortie de son meneur. Une bête occupée est acceptée : son transport s’arrête et l’objet tombe au sol ; un colon qui l’apprivoise, la dresse, la trait ou la tond abandonne sa tâche. Restent refusées une bête qu’on nourrit, qu’on secourt, qu’on chasse ou qu’on abat, ou qui appartient déjà à un autre groupe. Une bête rassemblée ne s’accouple pas. Les repas contaminés sont proposés, chargés et comptés dans les vivres comme les autres.',
      values: [code('radius', 'Distance d’arrivée à la sortie', CARAVAN_ANIMAL_ARRIVAL_RADIUS_589, sim('caravan-animals-exit-589.ts', 'CARAVAN_ANIMAL_ARRIVAL_RADIUS_589'), 'cases')],
      sources: [sim('caravan-busy-animal-589.ts', 'busyFormationAnimal589')],
      fidelity: 'adaptation', fidelityNote: 'Le jeu de base mène les bêtes encordées derrière leur meneur, au pas de la plus lente ; Elsewhere les fait marcher seules jusqu’à la sortie, où leur meneur les attend (schéma 589). Le résultat est le même : tout le monde est à la sortie avant le départ.',
      notes: ['docs/development/expedition-yes-566-20261210.md', 'docs/development/caravanes-depart-betes-589-20261213.md'], related: ['caravanes', 'caravanes-correction', 'caravanes-route'],
    }),
    rule(T, {
      id: 'caravanes-correction', title: 'Corriger une caravane qui se forme',
      text: 'Tant qu’une caravane se forme, on peut lui ajouter une personne ou une bête de la carte, ou lui en retirer une, sans tout annuler : ce que portait celle qui s’en va retourne à la réserve et le reste du chargement continue. Une personne à terre qu’on ajoute est portée, une bête est menée par un membre. « Forcer le départ » fait partir tout de suite ceux qui tiennent debout avec ce qui est déjà chargé ; ce qui manquait encore reste sur la carte, comme les personnes à terre ou en crise. Un membre qui meurt quitte la formation sans l’annuler, et un bien détruit est retiré de la liste. La page de la caravane donne l’étape en cours et ce qui reste à charger. Annuler la formation, ou rentrer à la colonie, fait déposer à chacun ce qu’il transporte, sauf les drogues de sa politique et les médicaments qu’il garde sur lui. Un colon chargé de transporter vide aussi les sacs des bêtes, une pile à la fois, en {ticks} tic du jeu par pile.',
      values: [code('ticks', 'Durée pour vider une pile', UNLOAD_CARRIER_TICKS_658, sim('unload-everything-658.ts', 'UNLOAD_CARRIER_TICKS_658'), 'tic')],
      sources: [sim('forming-caravan-658.ts', 'applyFormingCaravan658'), sim('forming-caravan-658.ts', 'forceDepartWarning658'), sim('unload-everything-658.ts', 'bornUnloading658'), sim('unload-everything-658.ts', 'unloadCarrierProposal658')],
      fidelity: 'adaptation', fidelityNote: 'Ordres du jeu de base depuis le schéma 658. Les colons qui restent n’aident pas encore à charger la caravane : seuls ses membres le font. Un colon qui vide un sac pose la pile à côté de lui si aucune réserve ne la veut.',
      notes: ['docs/development/voyages-658-20261222.md'], related: ['caravanes-formation', 'caravanes-route'],
    }),
    rule(T, {
      id: 'caravanes-route', title: 'Gérer une caravane en route',
      text: 'En route, la page de la caravane permet d’abandonner toute une pile ou une partie : ce qui est abandonné est perdu pour de bon. Les armes et les vêtements changent de mains aussitôt, sans travail, entre les sacs et les colons ou les prisonniers ; ce qui ne va plus avec rejoint les sacs de quelqu’un qui n’est pas surchargé, et un vêtement mis ainsi est porté de force. Un prisonnier ne prend pas d’arme, ni une personne incapable de violence, ni celle à qui l’arme n’est pas liée. Chaque membre peut changer de politique de drogues. La visibilité dit combien la caravane se fait remarquer : {one} % pour un corps de taille humaine, {six} % pour six, {max} % au plus à partir de douze, et {still} % de cette valeur quand la caravane n’avance pas. Elle multiplie la fréquence des embuscades, des exigences et des rencontres.',
      values: [
        code('one', 'Visibilité d’une personne seule', Math.round(caravanVisibility261(1, true) * 100), sim('caravan-incident-calculation-261.ts', 'caravanVisibility261'), '%'),
        code('six', 'Visibilité de six personnes', Math.round(caravanVisibility261(6, true) * 100), sim('caravan-incident-calculation-261.ts', 'caravanVisibility261'), '%'),
        code('max', 'Visibilité maximale', Math.round(caravanVisibility261(12, true) * 100), sim('caravan-incident-calculation-261.ts', 'caravanVisibility261'), '%'),
        code('still', 'Part gardée à l’arrêt', CARAVAN_NOT_MOVING_FACTOR_658 * 100, sim('caravan-incident-calculation-261.ts', 'CARAVAN_NOT_MOVING_FACTOR_658'), '%'),
      ],
      sources: [sim('caravan-abandon-658.ts', 'applyCaravanAbandon658'), sim('caravan-gear-658.ts', 'applyCaravanGear658'), sim('caravan-gear-658.ts', 'caravanGearRefusal658'), sim('caravan-gear-658.ts', 'applyCaravanDrugPolicy658')],
      fidelity: 'core', fidelityNote: 'Depuis le schéma 658. Une personne à terre ne reçoit pas d’arme, alors que le jeu de base regarde seulement si elle peut se servir de ses mains.',
      notes: ['docs/development/voyages-658-20261222.md'], related: ['caravanes', 'caravanes-correction', 'conteur.caravanes'],
    }),
    rule(T, {
      id: 'ce-qu-ils-achetent', title: 'Montrer ce qu’un marchand achète',
      text: 'Avant de partir ou de vendre, on peut lire la liste de tout ce qu’un marchand accepte d’acheter, que la colonie en ait ou non : objets par catégorie, meubles et œuvres, animaux, prisonniers. Le bouton se trouve sur chaque colonie étrangère du monde, sur la page d’une caravane qui la visite, et dans la fenêtre d’échange avec un marchand de passage ou un vaisseau. Une faction ennemie pour toujours ne commerce pas et ne montre rien. Pour une colonie déjà visitée, la fenêtre dit aussi quand son stock sera renouvelé : tous les {days} jours.',
      values: [code('days', 'Délai de renouvellement d’un comptoir', COMMERCIAL_RESTOCK_TICKS / 6000, sim('commercial-state.ts', 'COMMERCIAL_RESTOCK_TICKS'), 'jours')],
      sources: [sim('sellable-items-658.ts', 'sellable658'), sim('sellable-items-658.ts', 'settlementSellable658')],
      fidelity: 'core', fidelityNote: 'Depuis le schéma 658. La liste suit les biens que chaque marchand accepte vraiment dans Elsewhere.',
      notes: ['docs/development/voyages-658-20261222.md'], related: ['comptoirs', 'marchands', 'vaisseaux-orbitaux'],
    }),
    rule(T, {
      id: 'caravanes-meubles', title: 'Meubles emballés en voyage',
      text: 'Une caravane ou une capsule de transport emporte les bâtiments emballés : meubles, œuvres d’art, établis, télévisions, lampes, pièges, petite tourelle, tourelle à mousse, mortier et les autres bâtiments qu’on peut désinstaller. Un meuble emballé pèse la masse du meuble ({bed} kg pour un lit, {sculpture} kg pour une petite sculpture, {bench} kg pour un établi de tailleur, {turret} kg pour une petite tourelle, {mortar} kg pour un mortier) et garde sa matière, sa qualité, ses dégâts, son œuvre et son auteur, ses factures et ses réglages ; une tourelle garde ses munitions, un mortier son obus et l’usure de son canon. À la formation, les colons emballent d’abord ce qui est encore debout. Au départ d’un camp ou d’un site, la caravane peut aussi emporter tout ce qui y est debout et se désinstalle, sans propriétaire ou au joueur : c’est emballé au départ, sans travail, à condition que personne ne reste sur place. Un colon apporte un meuble emballé à une capsule comme une pile ; une capsule en porte {pod} kg au plus. À l’atterrissage, les meubles emballés tombent autour de la capsule ; à l’arrivée en caravane, ils sont dans l’inventaire. Envoyés en cadeau par capsule, ils comptent pour leur prix de vente.',
      values: [
        code('bed', 'Masse d’un lit', packKilos654('bed'), sim('group-freight-mass-258.ts', 'groupPackedMassGrams258'), 'kg'),
        code('sculpture', 'Masse d’une petite sculpture', packKilos654('small-sculpture'), sim('group-freight-mass-258.ts', 'groupPackedMassGrams258'), 'kg'),
        code('bench', 'Masse d’un établi de tailleur', packKilos654('tailor-bench'), sim('group-freight-mass-258.ts', 'groupPackedMassGrams258'), 'kg'),
        code('turret', 'Masse d’une petite tourelle', packKilos654('mini-turret'), sim('group-freight-mass-258.ts', 'groupPackedMassGrams258'), 'kg'),
        code('mortar', 'Masse d’un mortier', packKilos654('mortar'), sim('group-freight-mass-258.ts', 'groupPackedMassGrams258'), 'kg'),
        code('pod', 'Charge d’une capsule', POD_MASS_GRAMS_409 / 1000, sim('transport-pod-content-409.ts', 'POD_MASS_GRAMS_409'), 'kg'),
      ],
      sources: [sim('reform-installed-654.ts', 'reformInstalledChoices654'), sim('transport-packed-654.ts', 'podPackedGrams654'), sim('transport-pack-haul-654.ts', 'commitPodPack654')],
      fidelity: 'core', fidelityNote: 'Bâtiments debout emportés à la reformation et meubles emballés dans les capsules depuis le schéma 654. Une étagère liée à d’autres et un pot de fleurs planté se désinstallent d’abord à la main.',
      notes: ['docs/development/caravanes-meubles-comptoirs-654-20261222.md'], related: ['caravanes', 'caravanes-formation', 'comptoirs'],
    }),
    rule(T, {
      id: 'capsules', title: 'Capsules de transport groupées',
      text: 'Des capsules posées sur des lanceurs qui se touchent se chargent dans une seule fenêtre : personnes (prisonniers et blessés à terre compris), bêtes, objets avec leur quantité et meubles emballés, jusqu’à {pod} kg par capsule, la masse étant comptée pour tout le groupe. La fenêtre montre la masse, les jours de nourriture et la visibilité des voyageurs. La liste est répartie entre les capsules : les lignes les plus lourdes d’abord, chacune en parts égales. Les passagers aident à charger, puis montent quand il ne reste rien à apporter ; les porteurs de la colonie chargent en même temps qu’eux et amènent les personnes à terre. Annuler le chargement repose tout à côté des capsules. Un groupe part d’un seul coup : chaque lanceur paie {fuel} chimiocarburant par case du monde (au moins un), le moins rempli limite la portée de tout le groupe ({range} cases au plus avec {capacity}). Partir alors que des objets manquent encore demande une confirmation et les laisse sur place. Un lanceur a son niveau de carburant voulu, et peut prévoir lui-même une nouvelle capsule dès que la sienne est partie. À l’arrivée, on choisit : la case d’atterrissage sur une carte du joueur, former une caravane, commercer avec une colonie, l’attaquer ou visiter un site en tombant au bord ou au centre de la carte, donner le chargement à une caravane sur la case ou à côté, ou l’offrir en cadeau. Chaque capsule tombe sur sa propre case avec son contenu et perce les toits.',
      values: [
        code('pod', 'Charge d’une capsule', POD_MASS_GRAMS_409 / 1000, sim('transport-pod-content-409.ts', 'POD_MASS_GRAMS_409'), 'kg'),
        code('fuel', 'Chimiocarburant par case', FUEL_PER_TILE_409, sim('transport-flight-409.ts', 'FUEL_PER_TILE_409')),
        code('range', 'Portée d’un lanceur plein', POD_MAX_TILES_409, sim('transport-flight-409.ts', 'POD_MAX_TILES_409'), 'cases'),
        code('capacity', 'Réservoir d’un lanceur', POD_FUEL_CAPACITY_409, sim('transport-pod-content-409.ts', 'POD_FUEL_CAPACITY_409')),
      ],
      sources: [sim('transport-group-658.ts', 'planPodGroupLoad658'), sim('transport-group-658.ts', 'distributePodLoad658'), sim('transport-group-658.ts', 'placeAutoPod658'), sim('pod-drop-658.ts', 'planPodDrop658'), sim('pod-carry-658.ts', 'offerPodCarry658')],
      fidelity: 'core', fidelityNote: 'Chargement, départ et chute groupés depuis le schéma 658. Un cadeau ne contient que des objets : on n’offre ni personne ni bête. Un vol qui n’a à bord que des bêtes ou des prisonniers et que rien ne peut recevoir continue d’essayer, là où le jeu de base les bannit.',
      notes: ['docs/development/voyages-658-20261222.md'], related: ['caravanes', 'caravanes-meubles'],
    }),
    rule(T, {
      id: 'cartes-reperees', title: 'Renforts sur une carte repérée',
      text: 'Une caravane qui reste sur une carte étrangère finit par être repérée. Le compte à rebours part à la création de la carte : {base} jours pour une colonie attaquée, un champ de bataille ou un camp ; pour un site, la plus longue durée de ses éléments ({base} jours en général, {lump} pour un gisement, {refugee} pour un réfugié à secourir, {prisoner} pour un prisonnier à libérer), multipliée par {min} à {max}. Une lettre rouge prévient entre {noticeMin} et {noticeMax} jour après l’arrivée (à la moitié du délai au plus, après un jour exactement pour un camp), et le temps qui reste s’affiche alors. Un vrai raid arrive à l’échéance, par la faction du lieu, ou de mécanoïdes s’il n’appartient à personne qui attaque ; sa force est {factor} fois celle d’un raid de cette carte. Un autre suit toutes les {nextMin} à {nextMax} heures tant que la carte existe. Loin de la colonie, la richesse comptée est seulement ce que portent les colons libres et la valeur des animaux. Quand une colonie attaquée tombe, le compte à rebours continue si sa faction tient encore une autre colonie, et s’arrête sinon. Quitter la carte y met fin.',
      values: [
        code('base', 'Délai d’une colonie attaquée', SETTLEMENT_DETECTION_CORE_658 / 60000, sim('detection-raids-658.ts', 'SETTLEMENT_DETECTION_CORE_658'), 'jours'),
        code('lump', 'Délai d’un gisement', SITE_DETECTION_DAYS_658['precious-lump'], sim('detection-raids-658.ts', 'SITE_DETECTION_DAYS_658'), 'jours'),
        code('refugee', 'Délai d’un réfugié', SITE_DETECTION_DAYS_658['downed-refugee'], sim('detection-raids-658.ts', 'SITE_DETECTION_DAYS_658'), 'jours'),
        code('prisoner', 'Délai d’un prisonnier', SITE_DETECTION_DAYS_658['prisoner-joiner'], sim('detection-raids-658.ts', 'SITE_DETECTION_DAYS_658'), 'jours'),
        code('min', 'Facteur minimal d’un site', SITE_DETECTION_FACTOR_658[0], sim('detection-raids-658.ts', 'SITE_DETECTION_FACTOR_658')),
        code('max', 'Facteur maximal d’un site', SITE_DETECTION_FACTOR_658[1], sim('detection-raids-658.ts', 'SITE_DETECTION_FACTOR_658')),
        code('noticeMin', 'Avertissement au plus tôt', DETECTION_NOTICE_DAYS_658[0], sim('camp-pressure-state-260.ts', 'DETECTION_NOTICE_DAYS_658'), 'jour'),
        code('noticeMax', 'Avertissement au plus tard', DETECTION_NOTICE_DAYS_658[1], sim('camp-pressure-state-260.ts', 'DETECTION_NOTICE_DAYS_658'), 'jour'),
        code('nextMin', 'Intervalle minimal entre deux raids', DETECTION_NEXT_HOURS_658[0], sim('camp-pressure-state-260.ts', 'DETECTION_NEXT_HOURS_658'), 'heures'),
        code('nextMax', 'Intervalle maximal entre deux raids', DETECTION_NEXT_HOURS_658[1], sim('camp-pressure-state-260.ts', 'DETECTION_NEXT_HOURS_658'), 'heures'),
        code('factor', 'Facteur des points', DETECTION_RAID_FACTOR_658, sim('camp-pressure-state-260.ts', 'DETECTION_RAID_FACTOR_658')),
      ],
      sources: [sim('detection-raids-658.ts', 'bornDetection658'), sim('detection-raids-658.ts', 'launchDetectionRaid658'), sim('camp-pressure-260.ts', 'advanceCampPressure260'), sim('temp-map-incidents-261.ts', 'awayMapWealth658')],
      fidelity: 'core', fidelityNote: 'Colonies attaquées et sites de quête depuis le schéma 658 ; une carte déjà ouverte dans une partie plus ancienne n’a pas de compte à rebours. Les raids d’un camp et d’un champ de bataille arrivent toujours à pied par un bord.',
      notes: ['docs/development/voyages-658-20261222.md'], related: ['caravanes', 'capsules', 'conteur.quete-camp'],
    }),
    rule(T, {
      id: 'caravanes-vivres', title: 'Vivres et drogues en caravane',
      text: 'En route, un membre affamé mange d’abord ce qu’il préfère, puis ce qui pourrira le plus tôt. Œufs et chocolat comptent comme vivres ; l’ambroisie, la bière, le houblon, les feuilles de fumeuse et de psychoïde ne sont jamais mangés comme vivres. Les bêtes préfèrent croquettes et foin, puis les aliments crus, puis, si elles mangent la chair, les cadavres frais transportés, humains compris ; les repas viennent en dernier. Un colon affamé peut aussi manger un cadavre frais, humain compris, aux conditions de la carte : une partie du corps par repas, ce qui allège la caravane ; quand le torse est mangé, le cadavre disparaît avec ce que portait le mort. Une caravane emporte toutes les drogues : un membre dépendant prend sa dose quand le manque arrive, puis chacun suit l’emploi du temps de sa politique de drogues.',
      sources: [sim('caravan-food-585.ts', 'bestCaravanFood585'), sim('caravan-food-585.ts', 'caravanNeverFood584'), sim('caravan-corpse-food-590.ts', 'caravanAnimalFoodScore590'), sim('caravan-drugs-584.ts', 'takeCaravanDrugs584'), sim('caravan-human-corpse-meals-605.ts', 'commitCaravanHumanCorpseBite605')],
      fidelity: 'core', fidelityNote: 'Drogues depuis le schéma 584, choix du repas depuis le schéma 585, cadavres mangés en route depuis le schéma 590, cadavres humains depuis le schéma 605.',
      notes: ['docs/development/caravanes-core-584-20261212.md', 'docs/development/caravanes-nourriture-585-20261212.md', 'docs/development/caravanes-masse-cadavres-590-20261213.md', 'docs/development/caravanes-cadavres-humains-repas-20261213.md'], related: ['caravanes', 'nourriture.cadavres'],
    }),
    rule(T, {
      id: 'caravanes-cargaison', title: 'Cadavres et objets inachevés en caravane',
      text: 'Une caravane peut emporter des cadavres d’animaux, des carcasses de mécanoïdes et des objets inachevés, avec leur masse du jeu de base ; un objet inachevé quitte sa facture au chargement. Un cadavre humain pèse {perSize} kg par unité de taille, réduits à la part des parties naturelles qui lui restent, plus ce que portait le mort et {prosthesis} fois la masse de chaque prothèse : la personne et ses affaires partent avec la caravane et reviennent au sol à chaque arrivée. Les cadavres pourrissent en route sans disparaître. Un membre qui meurt en route est dépouillé, et un autre membre garde son corps nu. Au regroupement d’une caravane depuis un camp, le cadavre d’un colon mort sur place se propose et part comme à la formation : le défunt, ses vêtements, son équipement et son inventaire quittent le camp avec la caravane ; un corps réservé pour une inhumation ou qui porte encore un chargement reste au camp.',
      values: [
        pinned('perSize', 'Masse d’un corps humain par unité de taille', 60, sim('caravan-human-corpse-mass-595.ts', 'humanCorpseBodyGrams595'), 'Math.fround(60*bodySize(person))'),
        pinned('prosthesis', 'Part de la masse d’une prothèse', 0.9, sim('caravan-human-corpse-mass-595.ts', 'humanCorpseBodyGrams595'), 'Math.fround(Math.fround(mass/1000)*.9)'),
      ],
      sources: [sim('caravan-objects-587.ts', 'caravanObjectPile587'), sim('caravan-human-corpses-595.ts', 'releaseHumanCorpses595')],
      fidelity: 'core', fidelityNote: 'Cadavres d’animaux, carcasses et objets inachevés depuis le schéma 587, cadavres humains depuis le schéma 595 (regroupement depuis un camp compris depuis le lot 619) ; un cadavre frais compte dans la richesse de la caravane et peut être exigé.',
      notes: ['docs/development/caravanes-objets-587-20261212.md', 'docs/development/caravanes-cadavres-humains-595-20261213.md', 'docs/development/caravanes-sites-restes-619-20261215.md'], related: ['caravanes'],
    }),
    rule(T, {
      id: 'sites-personnes-retenues', title: 'Personne retenue par un site',
      text: 'Un site de sauvetage retient son réfugié blessé ou son prisonnier qui voudrait rejoindre la colonie : tant que personne n’y arrive, la personne reste sous la garde du site, dont le jeu de base maintient son besoin de nourriture à {food} % à chaque intervalle. Elle arrive donc sur la carte du site avec ce niveau, quel que soit le temps écoulé ; ses blessures, ses objets et son âge restent figés pendant la retenue (limite connue : le jeu de base les fait vieillir).',
      values: [
        code('food', 'Niveau du besoin de nourriture d’une personne retenue', HELD_FOOD_LEVEL_619, sim('prisoner-joiner-held-580.ts', 'HELD_FOOD_LEVEL_619'), '%'),
      ],
      sources: [sim('rescue-site-holder-447.ts', 'prepareRescueSiteTransfer447'), sim('prisoner-joiner-held-580.ts', 'resumeHeldRescueFood580')],
      fidelity: 'adaptation', fidelityNote: 'Seul le niveau de nourriture suit le jeu de base ; la santé, l’inventaire et l’âge d’une personne retenue restent suspendus (note du lot 619).',
      notes: ['docs/development/caravanes-sites-restes-619-20261215.md', 'docs/development/lot-580-20261211.md'], related: ['caravanes-cargaison'],
    }),
  ],
};

const S = 'conteur';
// The raid spawn births a drifter as Core's Drifter kind (raid-spawn.ts);
// every other role takes the Core kind of its combat gear.
const raidCoreKind = (role: RaidRole): string => role === 'drifter' ? 'Drifter' : combatKindCore574(role);
const RAID_ROLES: readonly RaidRole[] = [...Object.keys(RAID_ROLE_COST), ...Object.keys(RAID_KINDS_331)] as RaidRole[];
const PIRATE_MAKER_LABELS: Readonly<Record<string, string>> = Object.freeze({
  'pirate-mixed': 'Mélange', 'pirate-melee': 'Mêlée', 'pirate-ranged': 'Tireurs', 'pirate-explosive': 'Explosifs',
  'pirate-snipers': 'Tireurs d’élite', 'pirate-drifters': 'Vagabonds',
});
const threat = (wealth: number): number => computeThreatPoints({ knownWealth: wealth, freeColonists: 3, colonistHealthSum: 3, elapsedDays: 60, adaptationDays: 30, seedBucket: 0 }).points;
export const STORYTELLER_DOMAIN: RuleDomain = {
  id: S, label: 'Conteur et incidents', coverage: 'partial',
  missing: ['Loterie des incidents divers ligne par ligne', 'Quêtes autres que le gisement minéral, la cache d’objets et le camp de bandits', 'Petites menaces en détail', 'Incidents de la planète', 'Compositions des raids tribaux et étrangers'],
  summary: 'Cassandra et Phoebe choisissent menaces et événements selon des cycles, Randy par un tirage au hasard ; tous suivent la richesse de la colonie ou de la caravane visée.',
  rules: [
    rule(S, {
      id: 'cycle', title: 'Cycle des grosses menaces',
      text: 'Le premier raid arrive vers le jour {intro}. À partir du jour {start}, Cassandra suit un cycle de {cycle} jours dont {active} jours actifs, avec au moins {spacing} jours entre deux grosses menaces. Jusqu’au jour {force}, chaque grosse menace est un raid ; ensuite elle est tirée au poids.',
      values: [
        code('intro', 'Premier raid', days(INTRO_RAID_TICK), sim('cassandra-raids.ts', 'INTRO_RAID_TICK')),
        code('start', 'Début du cycle', days(CASSANDRA_CYCLE_START), sim('cassandra-raids.ts', 'CASSANDRA_CYCLE_START')),
        code('cycle', 'Durée du cycle', days(CASSANDRA_CYCLE_TICKS), sim('cassandra-raids.ts', 'CASSANDRA_CYCLE_TICKS')),
        code('active', 'Jours actifs', days(CASSANDRA_ACTIVE_TICKS), sim('cassandra-raids.ts', 'CASSANDRA_ACTIVE_TICKS')),
        code('spacing', 'Écart minimal', days(CASSANDRA_MIN_SPACING), sim('cassandra-raids.ts', 'CASSANDRA_MIN_SPACING')),
        code('force', 'Raids imposés jusqu’au jour', FORCE_RAID_DAYS_328, sim('big-threats-328.ts', 'FORCE_RAID_DAYS_328')),
      ],
      tables: [table('grosses-menaces', 'Grosses menaces', ['Menace', 'Poids', 'Points minimaux'], BIG_THREATS_328.map(t => [t.id, t.weight, t.minPoints]), sim('big-threats-328.ts', 'BIG_THREATS_328'))],
      fidelity: 'core', fidelityNote: 'La composition des raids au-delà du jour vingt reste en partie adaptée ; le flux de tirage est privé.', notes: ['docs/gameplay/storyteller-fidelity-v328.md'], related: ['points', 'raids'],
    }),
    rule(S, {
      id: 'points', title: 'Points de menace',
      text: 'La force d’une menace dépend de la richesse, du nombre et de la santé des colons, des animaux de combat, de l’adaptation du conteur et du temps écoulé. La difficulté règle l’échelle et l’intensité de l’adaptation. Sans profil, l’échelle vaut {factor}. La force est bornée à {max} points.',
      formula: 'points = (richesse + colons × (part libre + part en bonne santé) + animaux) × adaptation appliquée × échelle × facteur de temps',
      values: [
        pinned('factor', 'Échelle sans profil', 0.6, sim('threat-points.ts', 'computeThreatPoints'), '(input.difficulty?.threatScale??.6)'),
        pinned('max', 'Plafond', 10000, sim('threat-points.ts', 'computeThreatPoints'), 'Math.min(10000, Math.max(minimum, unclampedPoints))'),
      ],
      tables: [table('points-menace', 'Points pour trois colons en bonne santé au jour soixante', ['Richesse', 'Points'],
        [0, 14000, 50000, 100000, 200000, 400000, 700000, 1000000].map(w => [w, Math.round(threat(w))]), sim('threat-points.ts', 'computeThreatPoints'))],
      fidelity: 'core', notes: ['docs/gameplay/storyteller-fidelity-v329.md'], related: ['cycle'],
    }),
    rule(S, {
      id: 'divers', title: 'Incidents divers',
      text: 'Un incident divers est tiré en moyenne tous les {mtb} jours ; la loterie choisit d’abord un groupe selon la population, puis un incident au poids. Un incident survenu récemment voit son poids réduit.',
      values: [code('mtb', 'Délai moyen', MISC_CHECK_INTERVAL / MISC_CATEGORY_CHANCE / DAY, sim('cassandra-misc.ts', 'MISC_CATEGORY_CHANCE'), 'jours')],
      tables: [table('recents', 'Facteurs des incidents récents (du plus récent au plus ancien)', ['Rang', 'Facteur'], RECENT_STORY_WEIGHT_FACTORS_341.map((f, i) => [i + 1, f]), sim('recent-incidents-341.ts', 'RECENT_STORY_WEIGHT_FACTORS_341'))],
      fidelity: 'core', notes: ['docs/gameplay/storyteller-fidelity-v341.md', 'docs/gameplay/misc-incidents-v305.md'], related: ['cycle'],
    }),
    rule(S, {
      id: 'fragments', title: 'Fragments de vaisseau',
      text: 'Un fragment ancien, défoliateur ou émetteur psychique, peut tomber comme grosse menace à partir de {minPoints} points, au plus une fois tous les {refire} jours pour les deux sortes ensemble, et jamais si un fragment de la même sorte est déjà sur la carte. Des mécanoïdes dormants, achetés avec {mechFactor} fois les points et au moins {mechMin} points, le gardent dans un rayon de {radius} cases : ils s’éveillent quand on l’attaque et passent à l’assaut quand il est détruit. Le fragment a {hp} points de vie. L’émetteur psychique vise un sexe tiré à pile ou face : l’humeur des personnes de ce sexe baisse selon le niveau de l’onde, qui part de faible et monte d’un cran tous les {increase} jours jusqu’à extrême. Toutes les {pulseMin} à {pulseMax} jours, une impulsion rend fous furieux les animaux éveillés à {pulseRadius} cases au plus, apprivoisés compris : ils chassent les personnes. L’onde cesse quand le fragment est détruit.',
      values: [
        code('minPoints', 'Points minimaux', CRASHED_SHIP_CONTENT_462.minimumIncidentPoints, sim('crashed-ship-state-462.ts', 'CRASHED_SHIP_CONTENT_462')),
        code('refire', 'Écart minimal entre deux chutes', days(CRASHED_SHIP_CONTENT_462.minimumRefireCore / 10), sim('crashed-ship-state-462.ts', 'CRASHED_SHIP_CONTENT_462'), 'jours'),
        code('mechFactor', 'Part des points pour les défenseurs', CRASHED_SHIP_CONTENT_462.mechPointsFactor, sim('crashed-ship-state-462.ts', 'CRASHED_SHIP_CONTENT_462')),
        code('mechMin', 'Points des défenseurs au moins', CRASHED_SHIP_CONTENT_462.minimumMechPoints, sim('crashed-ship-state-462.ts', 'CRASHED_SHIP_CONTENT_462')),
        code('radius', 'Rayon de défense', CRASHED_SHIP_CONTENT_462.defendRadius, sim('crashed-ship-state-462.ts', 'CRASHED_SHIP_CONTENT_462'), 'cases'),
        code('hp', 'Points de vie du fragment', CRASHED_SHIP_CONTENT_462.maxHitPoints, sim('crashed-ship-state-462.ts', 'CRASHED_SHIP_CONTENT_462')),
        pinned('increase', 'Intervalle de montée de l’onde', days(150000 / 10), sim('crashed-ship-effects-462.ts', 'advancePsychicShip462'), 'state.nextIncreaseCore=core+150000', 'jours'),
        pinned('pulseMin', 'Écart minimal entre deux impulsions', days(60000 / 10), sim('crashed-ship-effects-462.ts', 'advancePsychicShip462'), 'core+60000+Math.floor(healthRandom(world)*90001)', 'jours'),
        pinned('pulseMax', 'Écart maximal entre deux impulsions', days(150000 / 10), sim('crashed-ship-effects-462.ts', 'advancePsychicShip462'), 'core+60000+Math.floor(healthRandom(world)*90001)', 'jours'),
        pinned('pulseRadius', 'Rayon de l’impulsion', 25, sim('crashed-ship-effects-462.ts', 'advancePsychicShip462'), '**2<=625', 'cases'),
      ],
      fidelity: 'core', fidelityNote: 'Depuis le schéma 612, les défenseurs comptent aussi le mille-pattes blaster, le mille-pattes mitrailleur et la termite de percée ; une partie plus ancienne suspend encore la chute quand elle en tire un ; l’onde cesse à l’instant de la destruction, sans la courte transition du jeu de base ; les tirages suivent le flux du conteur et celui de la carte.',
      notes: ['docs/development/emetteur-psychique-20261213.md', 'docs/development/codex-import42-20261203.md'], related: ['cycle', 'points', 'humeur.souvenirs'],
    }),
    rule(S, {
      id: 'debris', title: 'Débris de vaisseau',
      text: 'Avec Cassandra et Phoebe, un tirage a lieu toutes les {check} ticks. Le délai moyen entre deux chutes vaut {first} jours la première année, puis s’allonge avec l’âge de la partie jusqu’à {last} jours. Un à quatre débris tombent sur une case libre près du centre de la carte, loin de tout colon ; les suivants tombent tout près du premier. Un débris crève le toit, explose à l’impact (rayon {radius}, {damage} dégâts, sans s’endommager lui-même) puis reste au sol, démontable pour son acier et ses composants.',
      values: [
        code('check', 'Intervalle de tirage', SHIP_CHUNK_CHECK_INTERVAL, sim('ship-chunk-drop-state.ts', 'SHIP_CHUNK_CHECK_INTERVAL'), 'ticks'),
        code('first', 'Délai moyen la première année', shipChunkDropMtbDays(0), sim('ship-chunk-drop.ts', 'shipChunkDropMtbDays'), 'jours'),
        code('last', 'Délai moyen maximal', shipChunkDropMtbDays(3), sim('ship-chunk-drop.ts', 'shipChunkDropMtbDays'), 'jours'),
        code('radius', 'Rayon de l’explosion', SHIP_CHUNK_EXPLOSION_RADIUS, sim('ship-chunk-drop-state.ts', 'SHIP_CHUNK_EXPLOSION_RADIUS'), 'cases'),
        code('damage', 'Dégâts de l’explosion', SHIP_CHUNK_EXPLOSION_DAMAGE, sim('ship-chunk-drop-state.ts', 'SHIP_CHUNK_EXPLOSION_DAMAGE')),
      ],
      fidelity: 'core', fidelityNote: 'Les tirages viennent d’un flux propre au composant ; un débris qui ne trouve pas sa case va à la case libre la plus proche au lieu d’écraser un bâtiment.', notes: ['docs/development/debris-vaisseau-20261213.md'], related: ['divers'],
    }),
    rule(S, {
      id: 'homme-en-noir', title: 'L’homme en noir',
      text: 'Avec Cassandra et Phoebe, quand plus aucune personne du joueur hors prison ne tient debout, sur la carte comme en caravane, un essai est prévu {delay} ticks plus tard. Il faut {refire} jours depuis le passage précédent et que la colonie ait compté un jour au moins {population} colons (une partie plus ancienne est comptée au minimum). Un homme d’âge mûr arrive par le bord et rejoint aussitôt la colonie, bon tireur, capable de violence et de soins, avec une chance de {addiction} d’être dépendant, des vêtements gris sombre et un revolver de bonne qualité, des médicaments et des repas.',
      values: [
        code('delay', 'Délai avant l’arrivée', STRANGER_DELAY_TICKS, sim('stranger-in-black-state.ts', 'STRANGER_DELAY_TICKS'), 'ticks'),
        code('refire', 'Écart minimal entre deux passages', days(STRANGER_REFIRE_TICKS), sim('stranger-in-black-state.ts', 'STRANGER_REFIRE_TICKS'), 'jours'),
        code('population', 'Colons atteints un jour', STRANGER_MIN_GREATEST_POPULATION, sim('stranger-in-black-state.ts', 'STRANGER_MIN_GREATEST_POPULATION')),
        pinned('addiction', 'Chance d’une dépendance chimique', 0.05, sim('starting-addictions-447.ts', 'generateStartingAddictions447'), "pawnKind==='Slave'||pawnKind==='StrangerInBlack'?.05"),
      ],
      fidelity: 'core', fidelityNote: 'Elsewhere constate à la fin de chaque pas qu’il n’y a plus personne debout, au lieu de réagir à chaque chute, mort ou enlèvement ; les repas sont répartis en piles de taille limitée.', notes: ['docs/development/homme-en-noir-20261213.md'], related: ['divers'],
    }),
    rule(S, {
      id: 'fin-de-partie', title: 'Fin de partie et nouveaux vagabonds',
      text: 'Quand plus aucun colon, même à terre, ne se trouve sur une carte, en caravane ou en capsule, la partie « se termine » (contrôle toutes les {check} ticks, après {min} ticks de jeu). Tant qu’elle se termine, aucune menace majeure ni mineure ne se déclenche. La lettre « Fin de partie » arrive {countdown} ticks après la chute et ne se ferme plus. {delay} ticks plus tard, elle devient un choix : créer {count} nouveaux vagabonds ou continuer à observer. Les vagabonds entrent par le bord de la carte avec leurs affaires de départ ; la fin est annulée et aucune menace majeure ne tombe pendant {respite} jours. Un colon qui se tient de nouveau debout (l’homme en noir, un prisonnier recruté, une caravane qui rentre) annule la fin et retire la lettre.',
      values: [
        code('check', 'Intervalle de contrôle', GAME_ENDER_CHECK_TICKS, sim('game-ender-state-627.ts', 'GAME_ENDER_CHECK_TICKS'), 'ticks'),
        code('min', 'Jeu minimal avant une fin', GAME_ENDER_MIN_TICK, sim('game-ender-state-627.ts', 'GAME_ENDER_MIN_TICK'), 'ticks'),
        code('countdown', 'Délai de la lettre « Fin de partie »', GAME_ENDER_COUNTDOWN_TICKS, sim('game-ender-state-627.ts', 'GAME_ENDER_COUNTDOWN_TICKS'), 'ticks'),
        code('delay', 'Délai avant le choix', NEW_WANDERERS_DELAY_TICKS, sim('game-ender-state-627.ts', 'NEW_WANDERERS_DELAY_TICKS'), 'ticks'),
        code('count', 'Nouveaux vagabonds', NEW_WANDERERS_COUNT, sim('game-ender-state-627.ts', 'NEW_WANDERERS_COUNT')),
        code('respite', 'Répit sans menace majeure', days(NEW_WANDERERS_RESPITE_TICKS), sim('game-ender-state-627.ts', 'NEW_WANDERERS_RESPITE_TICKS'), 'jours'),
      ],
      fidelity: 'adaptation', fidelityNote: 'Elsewhere constate la chute toutes les dix ticks au lieu de réagir à chaque événement ; les vagabonds sont trois personnes tirées comme les colons de départ, sans fenêtre pour en changer le nombre ou les relancer, sans liens de parenté entre eux, et entrent par une case du bord sans test d’accès à la colonie ; les raids déjà en cours se retirent par leur règle propre (colonie à terre).', notes: ['docs/development/incidents-audit-627-20261215.md'], related: ['homme-en-noir', 'divers'],
    }),
    rule(S, {
      id: 'randy', title: 'Randy Aléatoire',
      text: 'Randy n’a ni cycle de grosses menaces ni introduction. À partir du jour {first}, toutes les {check} ticks, un tirage décide si un incident arrive (un tous les {mtb} jours en moyenne). Sa catégorie est tirée au poids (table ci-dessous). Une grosse menace est imposée quand plus de {max} jours se sont écoulés depuis la dernière : {max} jours est un plafond, pas un minimum, et deux grosses menaces peuvent se suivre. La force d’une menace est la force habituelle multipliée par un facteur tiré de {fmin} à {fmax}. Une catégorie qui ne peut rien lancer est écartée et le tirage reprend parmi les autres. Les incidents qui dépendent de la population gardent au moins {population} de chance relative, et les animaux enragés isolés attendent {refire} jours entre deux. Les maladies et les incidents de la planète commencent dès le premier intervalle, les aides alliées arrivent {assist} fois par an (quinze avec Cassandra et Phoebe) et les quêtes naturelles sont espacées de {quest} jour au lieu de {questOther}. Les visiteurs, les caravanes marchandes, les voyageurs, les marchands orbitaux et les chutes de débris viennent de ce tirage, jamais d’un calendrier propre. Il se choisit à la création de la partie, ou se retrouve dans une sauvegarde RimWorld jouée avec lui.',
      values: [
        code('first', 'Premier intervalle (jour)', days(RANDY_FIRST_CHECK - RANDY_CHECK_INTERVAL), sim('randy-main-629.ts', 'RANDY_FIRST_CHECK'), 'jours'),
        code('check', 'Intervalle de tirage', RANDY_CHECK_INTERVAL, sim('randy-main-629.ts', 'RANDY_CHECK_INTERVAL'), 'ticks'),
        code('mtb', 'Délai moyen entre deux incidents', RANDY_MTB_DAYS, sim('randy-main-629.ts', 'RANDY_MTB_DAYS'), 'jours'),
        code('max', 'Plafond entre deux grosses menaces', days(RANDY_MAX_THREAT_BIG_TICKS), sim('randy-main-629.ts', 'RANDY_MAX_THREAT_BIG_TICKS'), 'jours'),
        code('fmin', 'Facteur de force minimal', RANDY_POINTS_FACTOR_MIN, sim('randy-main-629.ts', 'RANDY_POINTS_FACTOR_MIN')),
        code('fmax', 'Facteur de force maximal', RANDY_POINTS_FACTOR_MAX, sim('randy-main-629.ts', 'RANDY_POINTS_FACTOR_MAX')),
        code('population', 'Chance relative minimale selon la population', RANDY_MIN_POPULATION_FACTOR, sim('randy-main-629.ts', 'RANDY_MIN_POPULATION_FACTOR')),
        code('refire', 'Écart entre deux animaux enragés isolés', days(RANDY_SMALL_REFIRE_TICKS), sim('randy-main-629.ts', 'RANDY_SMALL_REFIRE_TICKS'), 'jours'),
        code('assist', 'Aides alliées par an', RANDY_ASSIST_COUNT_629, sim('assist-incidents-482.ts', 'RANDY_ASSIST_COUNT_629')),
        code('quest', 'Écart entre deux quêtes naturelles (jours)', RANDY_QUEST_SPACING_629 / 60, sim('natural-quests-446.ts', 'RANDY_QUEST_SPACING_629'), 'jours'),
        code('questOther', 'Écart avec Cassandra (jours)', QUEST_SPACING_446 / 60, sim('natural-quests-446.ts', 'QUEST_SPACING_446'), 'jours'),
      ],
      tables: [table('randy-categories', 'Catégories de Randy', ['Catégorie', 'Poids'], RANDY_CATEGORIES.map(c => [c.id, c.weight]), sim('randy-main-629.ts', 'RANDY_CATEGORIES'))],
      fidelity: 'core', fidelityNote: 'Une grosse menace tirée sans faction ennemie disponible, ou dont le raid ne trouve pas d’entrée, consomme l’intervalle au lieu de passer à une autre catégorie.', notes: ['docs/development/conteur-randy-629-20261215.md'], related: ['cycle', 'points', 'divers'],
    }),
    rule(S, {
      id: 'demande-rancon', title: 'Demande de rançon',
      text: 'Quand une faction détient un colon enlevé et que la colonie a une console de communication alimentée, le tirage des incidents divers peut envoyer une demande de rançon (poids {weight}). La faction réclame la valeur marchande du colon multipliée par un facteur tiré entre {min} et {max}, tronquée. La lettre attend {timeout} jour. Accepter exige cette somme en argent près d’une balise commerciale alimentée : l’argent part et le colon revient avec ses affaires, à pied par le bord si la faction est d’un niveau technologique inférieur à l’industriel, sinon à côté de la balise ; les souvenirs « colon perdu » à son sujet s’effacent. Refuser laisse le colon à la faction ; la lettre se retire aussi d’elle-même si la faction cesse de le détenir.',
      values: [
        pinned('weight', 'Poids du ticket', 2, sim('cassandra-misc.ts', 'miscLotteryRows329'), "id:'ransom-demand',weight:2"),
        code('min', 'Facteur minimal', RANSOM_FEE_FACTOR_604[0], sim('ransom-demand-state-604.ts', 'RANSOM_FEE_FACTOR_604')),
        code('max', 'Facteur maximal', RANSOM_FEE_FACTOR_604[1], sim('ransom-demand-state-604.ts', 'RANSOM_FEE_FACTOR_604')),
        code('timeout', 'Délai de réponse', days(RANSOM_TIMEOUT_604), sim('ransom-demand-state-604.ts', 'RANSOM_TIMEOUT_604'), 'jours'),
      ],
      fidelity: 'core', fidelityNote: 'Le colon d’une faction industrielle ou plus avancée apparaît tout de suite à côté de la balise, sans capsule ni chute ; l’argent part dans l’ordre des piles d’Elsewhere et l’argent réservé par un transport n’est ni compté ni lancé ; les tirages suivent le flux du tirage divers.', notes: ['docs/development/rancon-20261213.md'], related: ['divers', 'homme-en-noir'],
    }),
    rule(S, {
      id: 'quete-gisement', title: 'Quête du gisement minéral',
      text: 'Quand le scanner minéral à longue portée trouve un gisement, la quête lit {slatePoints} points ; la courbe du combat lointain les porte à {floor}. Une menace garde le site avec la chance {threatChance}, tirée parmi les parties de site dont le minimum ne dépasse pas ces points. Le gisement est perdu au bout de {timeout} jours si sa carte n’a pas été ouverte.',
      values: [
        code('slatePoints', 'Points lus par la quête', MINERAL_LUMP_SLATE_POINTS, sim('long-range-scanner-412.ts', 'MINERAL_LUMP_SLATE_POINTS')),
        code('floor', 'Points après la courbe du combat lointain', distantFightPoints(MINERAL_LUMP_SLATE_POINTS), sim('quest-site-parts.ts', 'distantFightPoints')),
        code('threatChance', 'Chance d’une menace', `${MINERAL_LUMP_THREAT_CHANCE * 100} %`, sim('long-range-scanner-412.ts', 'MINERAL_LUMP_THREAT_CHANCE')),
        code('timeout', 'Délai avant la perte', MINERAL_LUMP_TIMEOUT_DAYS, sim('long-range-scanner-412.ts', 'MINERAL_LUMP_TIMEOUT_DAYS'), 'jours'),
      ],
      tables: [
        table('combat-lointain', 'Courbe du combat lointain', ['Points de la quête', 'Points du site'], DISTANT_FIGHT_POINTS_CURVE.map(([x, y]) => [x, y]), sim('quest-site-parts.ts', 'DISTANT_FIGHT_POINTS_CURVE')),
        table('parties-menace', 'Parties de site qui gardent une quête', ['Partie', 'Points minimaux', 'Faction obligatoire', 'Niveau technologique minimal'],
          QUEST_THREAT_PARTS.map(t => [t.kind, t.minThreatPoints, t.requiresFaction ? 'oui' : 'non', t.minTechLevel]), sim('quest-site-parts.ts', 'QUEST_THREAT_PARTS')),
      ],
      fidelity: 'core', fidelityNote: 'Les tirages ne suivent pas le flux global de Core ; la case du site reste une adaptation de la recherche de case de Core ; les animaux enragés ne sont pas relevés jusqu’à la puissance de leur espèce.', notes: ['docs/development/scanner-mineral-quete-20261213.md'], related: ['points'],
    }),
    rule(S, {
      id: 'quete-cache', title: 'Quête de la cache d’objets',
      text: 'Une cache d’objets tire une étoile selon le tableau. Elle multiplie les points de menace de la colonie par le facteur de l’étoile, puis les passe dans la courbe du combat lointain ; la menace et la valeur des objets lisent ce résultat. Un chef de faction en paix la signale avec le poids {leader}, contre {none} pour personne. Une menace la garde avec la chance {threat}. Elle est perdue au bout de {min} à {max} jours si sa carte n’a pas été ouverte.',
      values: [
        code('leader', 'Poids d’un chef qui la signale', ITEM_STASH_LEADER_ASKER_WEIGHT, sim('item-stash-quest.ts', 'ITEM_STASH_LEADER_ASKER_WEIGHT')),
        code('none', 'Poids d’aucun demandeur', ITEM_STASH_NO_ASKER_WEIGHT, sim('item-stash-quest.ts', 'ITEM_STASH_NO_ASKER_WEIGHT')),
        code('threat', 'Chance d’une menace', `${ITEM_STASH_THREAT_CHANCE * 100} %`, sim('item-stash-quest.ts', 'ITEM_STASH_THREAT_CHANCE')),
        code('min', 'Délai minimal', QUEST_SITE_TIMEOUT_DAYS.min, sim('quest-site-parts.ts', 'QUEST_SITE_TIMEOUT_DAYS'), 'jours'),
        code('max', 'Délai maximal', QUEST_SITE_TIMEOUT_DAYS.max, sim('quest-site-parts.ts', 'QUEST_SITE_TIMEOUT_DAYS'), 'jours'),
      ],
      tables: [table('etoiles-cache', 'Étoiles d’une cache', ['Étoiles', 'Poids', 'Facteur des points'], ITEM_STASH_CHALLENGE_RATINGS.map(r => [r.rating, r.weight, r.factor]), sim('item-stash-quest.ts', 'ITEM_STASH_CHALLENGE_RATINGS'))],
      fidelity: 'core', fidelityNote: 'Le chef qui signale la cache est sauvegardé depuis le schéma 621 : il donne son nom à la quête (« … de Ilse ») et s’affiche dans le dossier (« Signalée par ») ; la lettre ne donne ni le nombre d’ennemis ni l’espèce des animaux enragés.', notes: ['docs/development/cache-objets-quete-20261213.md'], related: ['quete-gisement', 'points'],
    }),
    rule(S, {
      id: 'quete-camp', title: 'Quête du camp de bandits',
      text: 'Un camp de bandits n’est proposé qu’à partir de {minPoints} points de menace. Il tire une étoile comme la cache, puis ses points passent dans la courbe du combat lointain. Le chef d’une faction le demande ; un chef hostile pèse {hostile}, un ennemi permanent jamais. Le camp appartient à une faction hostile à la colonie et au demandeur. La récompense vaut la courbe de récompense aux points du camp, multipliée par {factor}. La quête est d’abord proposée : une lettre « Quête disponible » l’annonce et elle expire au bout de {expireMin} à {expireMax} jours si elle n’est pas acceptée ; on peut la masquer puis la rétablir. Dans l’onglet Quêtes, on l’accepte en choisissant une des récompenses proposées (voir la règle des récompenses). Le camp n’apparaît sur la planète qu’à l’acceptation, sur la case annoncée ou, si elle est prise, sur une case libre à {relocate} pas au plus ; il part au bout du même délai que la cache, compté depuis l’acceptation, si sa carte n’a pas été ouverte. Chaque choix comprend aussi le butin du camp.',
      values: [
        code('minPoints', 'Points minimaux', BANDIT_CAMP_ROOT_MIN_POINTS, sim('bandit-camp-quest.ts', 'BANDIT_CAMP_ROOT_MIN_POINTS')),
        code('hostile', 'Poids d’un chef hostile', BANDIT_CAMP_HOSTILE_ASKER_WEIGHT, sim('bandit-camp-quest.ts', 'BANDIT_CAMP_HOSTILE_ASKER_WEIGHT')),
        code('factor', 'Facteur de la récompense', BANDIT_CAMP_REWARD_FACTOR, sim('bandit-camp-quest.ts', 'BANDIT_CAMP_REWARD_FACTOR')),
        code('expireMin', 'Délai d’acceptation minimal', BANDIT_OFFER_EXPIRE_DAYS_611.min, sim('bandit-camp-offer-611.ts', 'BANDIT_OFFER_EXPIRE_DAYS_611'), 'jours'),
        code('expireMax', 'Délai d’acceptation maximal', BANDIT_OFFER_EXPIRE_DAYS_611.max, sim('bandit-camp-offer-611.ts', 'BANDIT_OFFER_EXPIRE_DAYS_611'), 'jours'),
        code('relocate', 'Distance maximale du déplacement', BANDIT_OFFER_RELOCATE_RANGE_611, sim('bandit-camp-offer-611.ts', 'BANDIT_OFFER_RELOCATE_RANGE_611'), 'cases'),
      ],
      tables: [table('recompense-quete', 'Courbe de récompense', ['Points', 'Valeur'], DEFAULT_REWARD_VALUE_CURVE.map(([x, y]) => [x, y]), sim('bandit-camp-quest.ts', 'DEFAULT_REWARD_VALUE_CURVE'))],
      fidelity: 'core', fidelityNote: 'Les points ne sont pas relevés au minimum d’un groupe de colonie de la faction ; les tirages ne suivent pas le flux global de Core ; une caravane sur la case annoncée ne fait pas déplacer le camp.', notes: ['docs/development/camp-bandits-quete-20261213.md', 'docs/development/quetes-proposees-611-20261214.md'], related: ['quete-cache', 'recompenses-quete', 'points'],
    }),
    rule(S, {
      id: 'quete-secours', title: 'Quêtes de secours : réfugié blessé et prisonnier qui veut rejoindre',
      text: 'Le réfugié blessé et le prisonnier qui veut rejoindre la colonie sont deux quêtes de site. Un réfugié blessé est signalé par un chef de faction en paix avec le poids {leader} (contre {none} pour personne ; son nom entre alors dans le titre et le texte de la quête) ; le prisonnier n’a pas de demandeur, c’est lui qui appelle. Une menace garde le réfugié avec la chance {refugeeThreat}, le prisonnier toujours. Le réfugié est perdu au bout de {refugeeMin} à {refugeeMax} jours : la lettre « Quête expirée » annonce que son signal est perdu ; le prisonnier est perdu au bout de {prisonerMin} à {prisonerMax} jours : la lettre « Quête échouée » le dit. Le réfugié du site, la personne poursuivie qui rejoint la colonie et la personne offerte par le camp de bandits naissent avec une dépendance chimique avec la chance {addiction} ; leurs doses sont alors dans leur poche.',
      values: [
        code('leader', 'Poids d’un chef qui signale le réfugié', ITEM_STASH_LEADER_ASKER_WEIGHT, sim('item-stash-quest.ts', 'ITEM_STASH_LEADER_ASKER_WEIGHT')),
        code('none', 'Poids d’aucun demandeur', ITEM_STASH_NO_ASKER_WEIGHT, sim('item-stash-quest.ts', 'ITEM_STASH_NO_ASKER_WEIGHT')),
        pinned('refugeeThreat', 'Chance d’une menace pour le réfugié', 0.7, sim('rescue-site-447.ts', 'prepareRescueSite447'), 'random.chance(.7)'),
        pinned('refugeeMin', 'Délai minimal du réfugié', 7, sim('rescue-site-447.ts', 'prepareRescueSite447'), "kind==='downed-refugee'?7:12", 'jours'),
        pinned('refugeeMax', 'Délai maximal du réfugié', 15, sim('rescue-site-447.ts', 'prepareRescueSite447'), "kind==='downed-refugee'?15:28", 'jours'),
        pinned('prisonerMin', 'Délai minimal du prisonnier', 12, sim('rescue-site-447.ts', 'prepareRescueSite447'), "kind==='downed-refugee'?7:12", 'jours'),
        pinned('prisonerMax', 'Délai maximal du prisonnier', 28, sim('rescue-site-447.ts', 'prepareRescueSite447'), "kind==='downed-refugee'?15:28", 'jours'),
        pinned('addiction', 'Chance de dépendance d’un réfugié', 0.08, sim('starting-addictions-447.ts', 'generateStartingAddictions447'), "pawnKind==='SpaceRefugee'?.08"),
      ],
      fidelity: 'core', fidelityNote: 'Le rescapé du caisson tombé du ciel (incident à part) garde son profil de blessures local, son nom « Naufragé » et n’a pas de dépendance chimique ; aucun réfugié ne reçoit les implants que Core tire avec la chance 0,08.', notes: ['docs/development/quetes-restes-621-20261215.md'], related: ['quete-cache', 'recompenses-quete', 'commerce.sites-personnes-retenues'],
    }),
    rule(S, {
      id: 'recompenses-quete', title: 'Récompenses de quête au choix',
      text: 'La valeur de la récompense est divisée par le facteur de menace de la difficulté, borné de {clampMin} à {clampMax}, et n’est jamais inférieure à {minValue}. Une quête à accepter propose jusqu’à {variants} choix, un seul si le demandeur est hostile. Chaque choix tire d’abord s’il donne seulement des objets (chance {thingOnly}), seulement une récompense sociale (chance {socialOnly}) ou les deux, la part des objets étant tirée entre {shareMin} et {shareMax} ; les objets sont tirés en premier avec la chance {thingFirst}. Une récompense d’objets pèse {itemsWeight} contre une personne qui rejoint la colonie, dont le poids suit la courbe de l’intention de population ; la personne arrive à pied avec la chance {walkIn}, sinon en capsule. Une récompense sociale est de la bonne volonté du demandeur selon la courbe, bornée à {cap} moins sa bonne volonté actuelle, et rien n’est donné au-delà de {ceiling} ; un demandeur hostile reçoit en plus la moitié de son hostilité. Un reste d’au moins {fillerMin} est complété par un des métaux précieux ({fillers}). Les choix en double sont retirés et le choix de bonne volonté est montré en dernier. Le joueur reçoit le choix accepté au succès de la quête.',
      values: [
        pinned('clampMin', 'Facteur de menace minimal', 0.3, sim('bandit-camp-offer-611.ts', 'questRewardDifficultyFactor611'), 'Math.min(Math.max(f(threat),f(.3)),10)'),
        pinned('clampMax', 'Facteur de menace maximal', 10, sim('bandit-camp-offer-611.ts', 'questRewardDifficultyFactor611'), 'Math.min(Math.max(f(threat),f(.3)),10)'),
        code('minValue', 'Valeur minimale', MIN_GENERATED_REWARD_VALUE_611, sim('quest-rewards-611.ts', 'MIN_GENERATED_REWARD_VALUE_611'), 'argent'),
        pinned('variants', 'Choix d’une quête à accepter', 3, sim('quest-rewards-611.ts', 'generateQuestRewards611'), '(request.autoAccept?1:3)'),
        pinned('thingOnly', 'Chance d’objets seulement', 0.3, sim('quest-rewards-611.ts', 'generateQuestRewards611'), 'if(roll<f(.3)&&!hostile)'),
        pinned('socialOnly', 'Chance d’une récompense sociale seulement', 0.3, sim('quest-rewards-611.ts', 'generateQuestRewards611'), 'else if(roll<f(f(.3)+f(.3)))'),
        pinned('shareMin', 'Part minimale des objets', 0.3, sim('quest-rewards-611.ts', 'generateQuestRewards611'), 'random.float(.3,.7)'),
        pinned('shareMax', 'Part maximale des objets', 0.7, sim('quest-rewards-611.ts', 'generateQuestRewards611'), 'random.float(.3,.7)'),
        pinned('thingFirst', 'Chance de tirer les objets en premier', 0.65, sim('quest-rewards-611.ts', 'generateQuestRewards611'), 'random.draw()<f(.65)'),
        pinned('itemsWeight', 'Poids d’une récompense d’objets', 3, sim('quest-rewards-611.ts', 'generateQuestRewards611'), 'total=f(3+pawnWeight)'),
        pinned('walkIn', 'Chance d’arriver à pied', 0.5, sim('quest-rewards-611.ts', 'generateQuestRewards611'), "random.draw()<.5?'walk-in':'drop-pod'"),
        pinned('cap', 'Bonne volonté maximale', 100, sim('quest-rewards-611.ts', 'generateQuestRewards611'), 'Math.min(amount,100-g.goodwill)'),
        code('ceiling', 'Bonne volonté au-delà de laquelle rien n’est donné', GOODWILL_REWARD_CEILING_611, sim('quest-rewards-611.ts', 'GOODWILL_REWARD_CEILING_611')),
        pinned('fillerMin', 'Reste minimal complété', 200, sim('quest-rewards-611.ts', 'generateQuestRewards611'), 'remaining>=200', 'argent'),
        code('fillers', 'Compléments', MARKET_VALUE_FILLERS_611.map(id => ITEM_DEFINITIONS[id].label).join(', '), sim('quest-rewards-611.ts', 'MARKET_VALUE_FILLERS_611')),
      ],
      tables: [
        table('valeur-bonne-volonte', 'Bonne volonté selon la valeur', ['Valeur', 'Bonne volonté'], REWARD_VALUE_TO_GOODWILL_CURVE_611.map(([x, y]) => [x, y]), sim('quest-rewards-611.ts', 'REWARD_VALUE_TO_GOODWILL_CURVE_611')),
        table('poids-personne', 'Poids d’une personne selon l’intention de population', ['Intention', 'Poids'], POP_INCREASING_REWARD_WEIGHT_CURVE_611.map(([x, y]) => [x, y]), sim('quest-rewards-611.ts', 'POP_INCREASING_REWARD_WEIGHT_CURVE_611')),
      ],
      fidelity: 'core', fidelityNote: 'Le camp de bandits et la demande commerciale passent par ce générateur (cette dernière depuis le schéma 621, sans personne : une caravane n’accueille pas de nouveau membre) ; une personne arrivée en capsule apparaît sur place, sans capsule. La personne d’une récompense naît avec la parenté de RimWorld depuis le schéma 637.', notes: ['docs/development/quetes-proposees-611-20261214.md', 'docs/development/refugies-quetes-637-20261219.md'], related: ['quete-camp', 'onglet-quetes-637'],
    }),
    rule(S, {
      id: 'onglet-quetes-637', title: 'Masquer une quête et choisir les récompenses',
      text: 'Toute quête qui n’est pas terminée peut être masquée depuis l’onglet des quêtes, qu’elle soit à accepter ou déjà acceptée : elle passe dans l’historique et continue, son délai court toujours, et elle peut être rétablie. Le bouton « Choisir les récompenses » liste chaque faction qui peut donner de la bonne volonté (ni ennemie permanente, ni cachée) ; une faction décochée ne propose plus de bonne volonté en récompense de ses quêtes, ni seule ni en complément des objets, tant que le joueur ne la recoche pas. Bonne volonté acceptée par défaut : {perFaction}. Le choix est gardé dans la sauvegarde.',
      values: [
        pinned('perFaction', 'Préférence par faction (bonne volonté acceptée par défaut)', 'oui', sim('quest-prefs-637.ts', 'allowsGoodwillRewards637'), '!sites?.rewardPrefs637?.noGoodwill.includes(factionId)'),
      ],
      fidelity: 'core', fidelityNote: 'Masquer une quête acceptée vaut pour les quêtes portées par un site du monde (cache, réfugié, prisonnier, camp de bandits, gisement, vaisseau) et la demande commerciale ; les pourparlers et l’ancienne quête d’asile hors campagne ne se masquent pas encore. La faveur royale demande une extension.',
      notes: ['docs/development/refugies-quetes-637-20261219.md'], related: ['recompenses-quete'],
    }),
    rule(S, {
      id: 'raids', title: 'Raids',
      text: 'Un raid achète ses membres avec ses points selon le coût de chaque genre, choisit une façon d’arriver et peut se regrouper avant l’assaut. Un raid pirate tire d’abord une composition, selon sa fréquence, parmi celles qui peuvent dépenser ses points ; les raids tribaux et étrangers ont leurs propres compositions. Chaque membre naît avec l’histoire, les compétences, les vêtements, l’arme, les médicaments et la qualité d’équipement de son genre dans le jeu de base, et parfois un implant. Les genres qui en portent emportent des drogues de combat et en prennent une pendant l’assaut, au plus une fois toutes les {drugHours} heures. Les embuscades, les raids des cartes temporaires et les défenseurs des sites suivent les mêmes compositions.',
      values: [code('drugHours', 'Écart entre deux drogues de combat', TAKE_EVERY_CORE_574 / CORE_HOUR, sim('raider-gear-574.ts', 'TAKE_EVERY_CORE_574'), 'heures')],
      tables: [
        table('genres-raid', 'Membres des raids', ['Genre', 'Coût', 'Meneur', 'Chance d’implant', 'Chance de drogues de combat'],
          RAID_ROLES.map(role => {
            const core = raidCoreKind(role), leader = Object.hasOwn(RAID_KINDS_331, role) && RAID_KINDS_331[role as keyof typeof RAID_KINDS_331].leader;
            return [core, pirateRoleCost571(role), leader ? 'oui' : 'non', coreTechKind574(core)?.[0] ?? 0, coreDrugKind574(core)?.[0] ?? 0];
          }), sim('raid-factions-331.ts', 'RAID_KINDS_331')),
        table('compositions-pirates', 'Compositions des raids pirates', ['Composition', 'Fréquence', 'Points au plus', 'Genres possibles'],
          Object.entries(PIRATE_MAKERS_571).map(([id, m]) => [PIRATE_MAKER_LABELS[id] ?? id, m.commonality, m.maxTotalPoints ?? '—', m.options.map(o => raidCoreKind(o.kind)).join(', ')]), sim('pirate-raids-571.ts', 'PIRATE_MAKERS_571')),
        table('arrivees', 'Façons d’arriver', ['Mode'], RAID_ARRIVAL_MODES_333.map(m => [m]), sim('raid-arrival-333.ts', 'RAID_ARRIVAL_MODES_333')),
      ],
      sources: [sim('raid-state.ts', 'RAID_ROLE_COST'), sim('raider-gear-574.ts', 'coreTechKind574'), sim('raider-gear-574.ts', 'coreDrugKind574')],
      fidelity: 'core', fidelityNote: 'Équipement du jeu de base pour les raids tribaux et étrangers depuis le schéma 570, raids pirates depuis le schéma 571, embuscades et cartes temporaires depuis le schéma 572, implants et drogues de combat depuis le schéma 574. Les gardes des caravanes marchandes rencontrées sur la planète gardent l’ancienne composition pirate.',
      notes: ['docs/gameplay/raid-factions-v331.md', 'docs/gameplay/raid-arrival-v333.md', 'docs/gameplay/raid-staging-v330.md', 'docs/development/cadavres-humains-570-20261210.md', 'docs/development/raids-pirates-571-20261210.md', 'docs/development/embuscades-core-572-20261210.md', 'docs/development/drogues-implants-pillards-574-20261210.md'],
      related: ['points', 'prisonniers.resistance', 'combat.saccage'],
    }),
    rule(S, {
      id: 'caravanes', title: 'Menaces contre une caravane',
      text: 'Une embuscade, une meute enragée ou une exigence contre une caravane du joueur calcule ses points comme pour une carte, mais avec ce que porte la caravane : sa richesse comptée à {wealth} fois, ses colons libres selon leur santé, ses animaux de combat à {animals} fois, le tout multiplié par un tirage entre {low} et {high}. Une meute enragée garde {manhunter} fois ces points ; une exigence les multiplie par un tirage entre un et {demand}. Les gardes d’une caravane marchande, en visite à la colonie ou rencontrée sur la planète, ont leurs propres points : un tirage de {guardMin} à {guardMax}, moins le coût du marchand.',
      values: [
        pinned('wealth', 'Part de la richesse', 0.7, sim('caravan-threat-points-592.ts', 'caravanWealthForStoryteller592'), 'return sum*.7;'),
        pinned('animals', 'Part des animaux', 0.7, sim('caravan-threat-points-592.ts', 'caravanThreatPointsDetail592'), 'animalThreatPoints329(a,version)*.7'),
        pinned('low', 'Tirage minimal', 0.7, sim('caravan-threat-points-592.ts', 'caravanThreatPointsDetail592'), 'range(random,.7,.9)'),
        pinned('high', 'Tirage maximal', 0.9, sim('caravan-threat-points-592.ts', 'caravanThreatPointsDetail592'), 'range(random,.7,.9)'),
        pinned('manhunter', 'Facteur d’une meute', 0.75, sim('caravan-manhunter-261.ts', 'draftManhunterRoster261'), 'f(basePoints*.75)'),
        pinned('demand', 'Facteur maximal d’une exigence', 1.7, sim('caravan-threat-points-592.ts', 'caravanDemandPoints592'), 'range(random,1,1.7)'),
        pinned('guardMin', 'Points de garde au moins', 550, sim('trader-caravans-332.ts', 'caravanGuardPoints332'), '550+450*draw()'),
        pinned('guardMax', 'Points de garde au plus', 1000, sim('trader-caravans-332.ts', 'caravanGuardPoints332'), '550+450*draw()'),
      ],
      sources: [sim('caravan-threat-points-592.ts', 'caravanThreatPoints592')],
      fidelity: 'adaptation', fidelityNote: 'Calcul du jeu de base depuis le schéma 592. La richesse compte les biens et les meubles emballés, sans la valeur marchande des personnes ni des animaux, comme sur la carte ; l’adaptation du conteur reste celle de la colonie.',
      notes: ['docs/development/compagnon-lie-tue-592-20261213.md', 'docs/development/embuscades-core-572-20261210.md'], related: ['points', 'commerce.caravanes'],
    }),
  ],
};

const P = 'prisonniers';
export const PRISON_DOMAIN: RuleDomain = {
  id: P, label: 'Prisonniers et recrutement', coverage: 'partial',
  missing: ['Libération et exécution en détail', 'Lits des prisonniers'],
  summary: 'Résistance, conversations du geôlier, recrutement, évasions, nourriture et dépendances des captifs.',
  rules: [
    rule(P, {
      id: 'resistance', title: 'Résistance et recrutement',
      text: 'Un prisonnier commence avec une résistance tirée selon son genre. Un geôlier lui parle au plus toutes les {interval} tics ; chaque conversation retire sa capacité de négociation ({base} plus {perSocial} par niveau de Social, au moins {min}) multipliée par l’humeur du prisonnier et son opinion du geôlier. À résistance nulle, le prisonnier est recruté.',
      values: [
        code('interval', 'Intervalle des conversations', PRISON_CHAT_INTERVAL, sim('prisoner-state.ts', 'PRISON_CHAT_INTERVAL'), 'tics'),
        pinned('base', 'Négociation de base', 0.4, sim('prisoner-state.ts', 'prisonerNegotiation'), '(.4+.075*(pawn.skills.social?.level??0))'),
        pinned('perSocial', 'Gain par niveau', 0.075, sim('prisoner-state.ts', 'prisonerNegotiation'), '(.4+.075*(pawn.skills.social?.level??0))'),
        pinned('min', 'Négociation minimale', 0.4, sim('prisoner-state.ts', 'prisonerNegotiation'), 'Math.max(.4,'),
      ],
      tables: [table('resistance', 'Résistance initiale', ['Genre', 'Minimum', 'Maximum'], Object.entries(RAID_KIND_RESISTANCE_334).map(([id, [min, max]]) => [id, min, max]), sim('prisoner-resistance-334.ts', 'RAID_KIND_RESISTANCE_334'))],
      fidelity: 'core', notes: ['docs/gameplay/prisoner-resistance-v334.md', 'docs/development/prisoners.md'], related: ['evasion', 'competences.niveaux'],
    }),
    rule(P, {
      id: 'evasion', title: 'Évasions',
      text: 'Une évasion survient en moyenne tous les {mtb} jours, divisés par la capacité de mouvement et le nombre de portes donnant dehors ; ce délai est bien plus court juste après la capture. Une évasion gagne les prisonniers des pièces proches, chacun selon un tirage ; chaque groupe se rassemble, puis file vers sa propre sortie, en contournant les tourelles quand sa faction est hostile.',
      values: [code('mtb', 'Délai moyen de base', PRISON_BREAK_BASE_MTB_DAYS, sim('prison-break-state.ts', 'PRISON_BREAK_BASE_MTB_DAYS'), 'jours')],
      fidelity: 'core', fidelityNote: 'Vérifié tous les deux cent cinquante tics locaux (adaptation de la cadence). Révoltes en groupe depuis les schémas 538 et 543.', notes: ['docs/gameplay/prison-break-v269.md', 'docs/development/codex-import61-20261205.md', 'docs/development/codex-import62-20261205.md'], related: ['resistance', 'combat.tourelles'],
    }),
    rule(P, {
      id: 'arrestation', title: 'Arrestation',
      text: 'Arrêter quelqu’un réussit avec une chance de {base} plus {perSocial} par niveau de Social, pondérée par la manipulation, entre {min} et un.',
      values: [
        pinned('base', 'Chance de base', 0.6, sim('arrest-rules.ts', 'arrestSuccessChance'), '(.6+.075*social)'),
        pinned('perSocial', 'Gain par niveau', 0.075, sim('arrest-rules.ts', 'arrestSuccessChance'), '(.6+.075*social)'),
        pinned('min', 'Chance minimale', 0.6, sim('arrest-rules.ts', 'arrestSuccessChance'), 'Math.max(.6,'),
      ],
      fidelity: 'core', notes: ['docs/gameplay/colonist-arrest-v278.md'], related: ['resistance'],
    }),
    rule(P, {
      id: 'escorte', title: 'Conduire un prisonnier à son lit',
      text: 'Un prisonnier détenu et debout qui n’a aucun lit de prison utilisable dans la pièce où il se trouve, alors qu’un lit de prison libre existe dans une autre pièce, est pris dans les bras par un colon affecté au travail de geôlier et porté jusqu’à ce lit, qui devient le sien. Le lit qui lui appartenait passe en premier, puis le plus proche ; un lit médical n’est pas choisi pour un prisonnier valide. Un prisonnier à libérer, en évasion ou en crise n’est pas concerné. Un prisonnier à terre est secouru comme tout blessé.',
      sources: [sim('escort-633.ts', 'escortBeds633'), sim('escort-633.ts', 'escortable633')],
      fidelity: 'core', notes: ['docs/development/gestes-autrui-633-20261217.md'], related: ['resistance', 'evasion'],
    }),
    rule(P, {
      id: 'captifs', title: 'Nourriture et dépendances des captifs',
      text: 'Prisonniers, invités et personnes sauvages mangent aussi la nourriture interdite. Un captif offert par une quête naît dépendant {slave} fois sur un, une personne sauvage {wild} fois sur un, et un occupant de caisson ancien {ancient} fois sur un ; chacun porte alors de {dosesMin} à {dosesMax} doses de sa drogue. Quand son manque atteint {level} ou moins, un prisonnier ou une personne sauvage prend une dose : d’abord dans ses poches, sinon la plus proche qu’il peut atteindre, sans politique de drogues et sans tenir compte des marques d’interdiction.',
      values: [
        pinned('slave', 'Chance d’un captif dépendant', 0.05, sim('starting-addictions-447.ts', 'generateStartingAddictions447'), "pawnKind==='Slave'||pawnKind==='StrangerInBlack'?.05"),
        pinned('wild', 'Chance d’une personne sauvage dépendante', 0.03, sim('starting-addictions-447.ts', 'generateStartingAddictions447'), "pawnKind==='WildMan'?.03"),
        pinned('ancient', 'Chance d’un occupant de caisson dépendant', 0.08, sim('starting-addictions-447.ts', 'generateStartingAddictions447'), "pawnKind==='AncientSoldier'?.08"),
        pinned('dosesMin', 'Doses au moins', 2, sim('starting-inventory-496.ts', 'drawStartingInventory496'), 'quantity:random.integer(2,6)'),
        pinned('dosesMax', 'Doses au plus', 5, sim('starting-inventory-496.ts', 'drawStartingInventory496'), 'quantity:random.integer(2,6)'),
        pinned('level', 'Niveau du manque', 0.1, sim('captive-chemical-need-588.ts', 'processCaptiveChemicalNeed588'), 'level<=f(.1)'),
      ],
      sources: [sim('captive-food-591.ts', 'captiveIgnoresForbidden591'), sim('captive-addictions-588.ts', 'drawCaptiveAddictions588')],
      fidelity: 'core', fidelityNote: 'Dépendances des captifs et des personnes sauvages depuis le schéma 588, nourriture interdite et occupants des caissons anciens depuis le schéma 591. La condition de carte du foyer n’est pas testée pour la nourriture : les captifs d’Elsewhere vivent sur la carte de la colonie.',
      notes: ['docs/development/captifs-sauvages-dependances-588-20261212.md', 'docs/development/captifs-naissances-591-20261213.md'], related: ['resistance', 'nourriture.interdits'],
    }),
  ],
};

const M = 'monde';
export const DIFFICULTY_LABELS: Readonly<Record<string, string>> = Object.freeze({
  colonistMoodOffset: 'Humeur des colons', playerPawnInfectionChanceFactor: 'Chance d’infection des colons', foodPoisonChanceFactor: 'Chance d’intoxication',
  enemyDeathOnDownedChanceFactor: 'Mort des ennemis à terre', researchSpeedFactor: 'Vitesse de recherche', cropYieldFactor: 'Rendement des cultures',
  mineYieldFactor: 'Rendement du minage', adaptationGrowthRateFactorOverZero: 'Adaptation du conteur', scariaRotChance: 'Pourriture des animaux à scarie',
  enemyReproductionRateFactor: 'Reproduction des ennemis',
});
const PRESETS_646 = Object.keys(CORE_DIFFICULTIES_646) as PresetDifficultyId646[];
type ShipPartRow = { readonly ingredients: readonly { readonly item: string; readonly quantity: number }[]; readonly coreWork: number; readonly constructionSkill: number };
const SHIP_PART_CONTENT: Readonly<Record<typeof SHIP_REQUIREMENTS_276[number]['id'], ShipPartRow>> = Object.freeze({
  beam: SHIP_BEAM_CONTENT_276, engine: SHIP_ENGINE_CONTENT_276,
  reactor: { ...SHIP_REACTOR_CONSTRUCTION_275, constructionSkill: SHIP_REACTOR_PHYSICS_275.constructionSkill },
  computer: SHIP_COMPUTER_CONTENT_298, sensors: SHIP_SENSORS_CONTENT_298, casket: SHIP_CASKET_CONTENT_277,
});
export const WORLD_DOMAIN: RuleDomain = {
  id: M, label: 'Monde, planète et voyages', coverage: 'partial',
  missing: ['Génération du relief, des rivières et des routes', 'Sites autres que la cache, le camp de bandits et les sauvetages', 'Températures et pluies par biome'],
  summary: 'Biomes, taille des cartes, difficulté, scénarios, déplacements sur la planète et vaisseau du départ.',
  rules: [
    rule(M, {
      id: 'biomes', title: 'Biomes',
      text: 'Chaque biome fixe la densité des animaux et des plantes, la difficulté de déplacement sur la planète et la fréquence des maladies. Une caravane en route attrape les maladies du biome qu’elle traverse, {caravanDisease} fois moins souvent qu’une colonie : ses colons et ses prisonniers d’un côté, ses animaux de l’autre.',
      values: [code('caravanDisease', 'Délai moyen d’une maladie en caravane, multiplié par', CARAVAN_DISEASE_MTB_FACTOR_657, sim('caravan-diseases-657.ts', 'CARAVAN_DISEASE_MTB_FACTOR_657'))],
      tables: [
        table('biomes', 'Biomes', ['Biome', 'Animaux', 'Plantes', 'Difficulté de déplacement', 'Fourrage'],
          Object.entries(LOCAL_BIOME_DATA_256).map(([id, b]) => [biomeLabel(id), b.scalars.animalDensity, b.scalars.plantDensity, b.scalars.movementDifficulty, b.scalars.forageability]), sim('local-biome-data-v256.ts', 'LOCAL_BIOME_DATA_256')),
        table('maladies-biome', 'Maladies par biome', ['Biome', 'Délai moyen (jours)'], Object.entries(BIOME_DISEASE_FACTS_256).map(([id, d]) => [biomeLabel(id), d.mtbDays]), sim('biome-disease-facts-256.ts', 'BIOME_DISEASE_FACTS_256')),
      ],
      fidelity: 'core', notes: ['docs/gameplay/world-generation-v408.md', 'docs/gameplay/biome-readiness-v375.md', 'docs/gameplay/malaria-geography-v454.md', 'docs/development/maladies-caravane-20261222.md'], related: ['plantes.flore', 'sante.maladies'],
    }),
    rule(M, {
      id: 'deplacement', title: 'Déplacement sur la planète',
      text: 'La difficulté d’une case vaut celle de son biome plus le relief ({small} pour des collines, {large} pour de grandes collines, {mountain} pour des montagnes) plus l’hiver.',
      values: [
        pinned('small', 'Collines', 0.5, sim('world-core-movement.ts', 'coreMovementDifficulty'), "'small-hills':.5"),
        pinned('large', 'Grandes collines', 1.5, sim('world-core-movement.ts', 'coreMovementDifficulty'), "'large-hills':1.5"),
        pinned('mountain', 'Montagnes', 3, sim('world-core-movement.ts', 'coreMovementDifficulty'), 'mountainous:3'),
      ],
      fidelity: 'core', notes: ['docs/gameplay/world-maps-v407.md', 'docs/development/world-foundations.md'], related: ['commerce.caravanes'],
    }),
    rule(M, {
      id: 'regions', title: 'Régions nommées de la planète',
      text: 'À la création de la planète, après les routes et les particularités du terrain, les régions reçoivent un nom dans l’ordre du tableau : îles, archipels, péninsules et baies, puis lacs, mers, golfes et océans, chaînes de montagnes, et enfin grandes étendues d’un même biome. Chaque case n’appartient qu’à une région : une sorte plus loin dans l’ordre ne prend que les cases restées libres, et une région n’est gardée que si sa taille tient entre les bornes de sa sorte. Une étendue de biome englobe les petites poches d’un biome voisin admis, de {pocket} cases au plus et jamais plus de la moitié de la région. Le nom est tiré du générateur de sa sorte, jamais deux fois le même sur la planète, sur un tirage propre à cette étape. Il s’écrit au cœur de la région, sur la case la plus éloignée de ses bords et, à égalité, la plus proche de son centre ; sa taille maximale vaut {factor} fois deux fois cette distance, lue sur la courbe ci-dessous, et un nom trop long revient à la ligne passé {wrap} pixels. Sur le globe, un nom n’apparaît qu’à une altitude de la caméra où il reste lisible, se fond à raison de {fade} fois son opacité pleine par seconde et se cache derrière l’horizon. Le bouton « Noms des régions » de la fenêtre Monde les masque tous ; une partie RimWorld importée garde ses régions et ce réglage.',
      values: [
        code('pocket', 'Poche d’un biome voisin englobée, au plus', WORLD_FEATURE_DEFAULTS_607.maxPossiblyAllowedSizeToTake, sim('world-features-generation-607.ts', 'WORLD_FEATURE_DEFAULTS_607'), 'cases'),
        code('factor', 'Facteur de taille du nom', WORLD_FEATURE_DRAW_SIZE_FACTOR_607, sim('world-features-generation-607.ts', 'WORLD_FEATURE_DRAW_SIZE_FACTOR_607')),
        pinned('wrap', 'Largeur avant retour à la ligne', 150, at('src/ui3d/native-globe-feature-labels.ts', 'FEATURE_WRAP_WIDTH'), 'FEATURE_WRAP_WIDTH=150', 'pixels'),
        pinned('fade', 'Fondu du nom', 5, at('src/ui3d/native-globe-feature-labels.ts', 'FEATURE_FADE_PER_SECOND'), 'FEATURE_FADE_PER_SECOND=5', 'par seconde'),
      ],
      tables: [
        table('regions', 'Sortes de régions, dans l’ordre de la génération', ['Sorte', 'Taille minimale (cases)', 'Taille maximale (cases)'],
          CORE_WORLD_FEATURE_DEFS_607.map(d => [WORLD_FEATURE_LABELS_607[d.def], d.minSize, d.maxSize >= 2147483647 ? 'sans limite' : d.maxSize]), sim('world-features-generation-607.ts', 'CORE_WORLD_FEATURE_DEFS_607')),
        table('taille-nom', 'Taille lisible du nom selon sa taille maximale (points de la courbe)', ['Taille maximale', 'Taille affichée'],
          [[10, 15], [25, 40], [50, 90], [100, 150], [200, 200]], at('src/ui3d/native-globe-feature-labels.ts', 'FEATURE_DRAW_SIZE_CURVE'), '[[10,15],[25,40],[50,90],[100,150],[200,200]]'),
      ],
      fidelity: 'core', fidelityNote: 'Cases, numéros, centres et tailles identiques au jeu de base (les 74 régions de la planète de référence Yes) ; noms construits comme dans le jeu, avec des mots français propres à Elsewhere. Une partie créée avant le schéma 607 n’a pas de régions.',
      notes: ['docs/development/regions-monde-20261213.md'], related: ['biomes', 'deplacement'],
    }),
    rule(M, {
      id: 'partie', title: 'Nouvelle partie',
      text: 'Une carte mesure {size} cases de côté par défaut. Les tailles proposées et les scénarios sont listés ci-dessous.',
      values: [code('size', 'Taille par défaut', DEFAULT_MAP_SIZE, sim('map-config.ts', 'DEFAULT_MAP_SIZE'))],
      tables: [
        table('tailles', 'Tailles de carte', ['Côté (cases)'], GEOGRAPHIC_CREATION_SIZES_262.map(s => [s]), sim('geographic-creation-options-262.ts', 'GEOGRAPHIC_CREATION_SIZES_262')),
        table('scenarios', 'Scénarios', ['Scénario', 'Description'], listedScenarioEntries().map(([, s]) => [s.label, s.description]), sim('scenario-definitions.ts', 'SCENARIOS')),
        table('population', 'Population de la planète', ['Réglage', 'Multiplicateur'], POPULATION_MULTIPLIERS.map((m, i) => [i, m]), sim('world-climate-settings.ts', 'POPULATION_MULTIPLIERS')),
      ],
      fidelity: 'adaptation', fidelityNote: 'Les scénarios reprennent en partie ceux du jeu de base.', notes: ['docs/gameplay/new-game-preparation-v333.md', 'docs/gameplay/geographic-continuation-v417.md'], related: ['difficulte', 'editeur-scenario'],
    }),
    // Schema 655: the scenario editor and the parts it knows.
    rule(M, {
      id: 'editeur-scenario', title: 'Éditeur de scénario',
      text: 'La page « Choisir un scénario » mène à l’éditeur : on y modifie une copie d’un scénario intégré ou un scénario à soi, élément par élément ({partsMax} au plus, et jusqu’à {choicesMax} candidats au départ), ou on en tire un au hasard à partir d’une graine. Les scénarios enregistrés restent dans le navigateur et s’échangent par fichier. La partie garde le sien : ses interdictions, incidents retirés, conditions permanentes et multiplicateurs valent jusqu’à la fin. Un élément sur les personnes vise tout le monde, les colons du départ ou les autres, avec une probabilité. {incidents} incidents peuvent être retirés, ou créés : un incident créé revient après un nombre de jours tiré entre ses deux dates. Le texte de début s’ouvre une fois, à l’arrivée.',
      values: [code('partsMax', 'Éléments par scénario (maximum)', SCENARIO_PARTS_MAX_655, sim('scenario-model-655.ts', 'SCENARIO_PARTS_MAX_655')), code('choicesMax', 'Candidats au départ (maximum)', SCENARIO_CHOICES_MAX_655, sim('scenario-model-655.ts', 'SCENARIO_CHOICES_MAX_655')),
        code('incidents', 'Incidents que l’on peut créer ou retirer', SCENARIO_INCIDENTS_655.length, sim('scenario-catalog-655.ts', 'SCENARIO_INCIDENTS_655'))],
      tables: [
        table('scenarios-integres-655', 'Scénarios intégrés, faits des mêmes éléments', ['Scénario', 'Personnes', 'Candidats', 'Éléments'], (Object.keys(CLASSIC_SCENARIOS_655) as ClassicScenarioId655[]).map(id => [CLASSIC_SCENARIOS_655[id].name, startPlan655(id).count, startPlan655(id).choices, CLASSIC_SCENARIOS_655[id].parts.length]), sim('scenario-classics-655.ts', 'CLASSIC_SCENARIOS_655')),
        table('elements-655', 'Éléments d’un scénario', ['Élément', 'Nombre maximal'], SCENARIO_PART_DEFS_655.map(def => [SCENARIO_PART_LABELS_655[def], SCENARIO_PART_FACTS_655[def].maxUses >= 9999 ? 'sans limite' : SCENARIO_PART_FACTS_655[def].maxUses]), sim('scenario-model-655.ts', 'SCENARIO_PART_FACTS_655')),
        table('conditions-655', 'Conditions permanentes', ['Condition', 'Effet'], SCENARIO_CONDITIONS_655.map(id => [SCENARIO_CONDITION_LABELS_655[id][0], SCENARIO_CONDITION_LABELS_655[id][1]]), sim('scenario-catalog-655.ts', 'SCENARIO_CONDITION_LABELS_655')),
        table('statistiques-655', 'Statistiques que l’on peut multiplier', ['Statistique'], SCENARIO_STATS_655.map(id => [SCENARIO_STAT_LABELS_655[id]]), sim('scenario-catalog-655.ts', 'SCENARIO_STATS_655')),
      ],
      fidelity: 'adaptation', fidelityNote: 'Mêmes éléments, probabilités et tirage au hasard que le jeu de base, sur le catalogue d’Elsewhere : meubles emballés, livres et qualité imposée ne sont pas proposés, et neuf statistiques seulement peuvent être multipliées.', notes: ['docs/development/editeur-scenario-655-20261222.md'], related: ['partie', 'difficulte'],
    }),
    rule(M, {
      id: 'colonies-etrangeres', title: 'Colonies étrangères : la carte d’une base attaquée',
      text: 'Attaquer la colonie d’une autre faction ouvre une carte où sa base est générée comme dans le jeu de base : un rectangle de {sizeMin} à {sizeMax} cases de côté, coupé par des rues en bâtiments de pierre ou de bois. On y trouve toujours au moins un dortoir, puis des salles à manger, brasseries, salles de batteries, champs (au plus {farm} % de la surface) et génératrices ({plant} %), chacun tiré selon son poids ; brasseries et salles de batteries ne dépassent pas {brewery} % et {batteries} %. Un bâtiment sur {decorated} a un sol décoré. Une tribu s’éclaire à la torche, se chauffe au feu de camp, dort sur des lits, des sacs de couchage ou à même le sol et n’a ni électricité, ni tourelle, ni mortier ; une civilisation extérieure ou des pirates ont lampes, radiateurs, batteries chargées et extincteurs. Autour de la base, une ceinture de sacs de sable (une fois sur deux seulement pour une tribu) et, hors des tribus, une tourelle pour {turret} cases de contour et parfois un mortier pour {mortar} cases, servi par une personne avec {shellsMin} à {shellsMax} obus. Les appareils isolés sont ensuite reliés au réseau le plus proche ou reçoivent un panneau solaire et une batterie chargée de {batteryMin} à {batteryMax} %. Les habitants sont achetés avec {pointsMin} à {pointsMax} points dans le groupe « colonie » de leur faction. Le butin, interdit au départ, est d’une seule sorte (armes, vêtements, matières ou marchandises) : {lootMin} à {lootMax} piles valant jusqu’à {lootValue} ; les réserves de repas et de bière de la base s’y ajoutent. Les habitants défendent le centre de la base, puis passent tous à l’attaque quand ils ont perdu {lost} % des leurs, à {harm} % de chance par blessure reçue, à {building} % quand un bâtiment est endommagé, à {hourly} % chaque heure, au bout de {delay} heures, ou dès que l’un d’eux a moins de {hunger} % de nourriture. Les servants restent au mortier, vont chercher les obus à moins de {shellRadius} cases et tirent sur les assaillants. Quand plus aucun défenseur ne tient debout, la colonie est détruite : ses bâtiments peuvent être revendiqués ou démontés et tout peut être emporté en reformant la caravane.',
      values: [
        code('sizeMin', 'Côté de la base (minimum)', SETTLEMENT_CORE_651.size[0], sim('base-gen-symbols-651.ts', 'SETTLEMENT_CORE_651'), 'cases'),
        code('sizeMax', 'Côté de la base (maximum)', SETTLEMENT_CORE_651.size[1], sim('base-gen-symbols-651.ts', 'SETTLEMENT_CORE_651'), 'cases'),
        code('decorated', 'Sol décoré d’un bâtiment : une chance sur', 1 / SETTLEMENT_CORE_651.decoratedChance, sim('base-gen-symbols-651.ts', 'SETTLEMENT_CORE_651')),
        code('farm', 'Part de la base en champs (maximum)', SETTLEMENT_CORE_651.maxCoverage.farm * 100, sim('base-gen-symbols-651.ts', 'SETTLEMENT_CORE_651'), '%'),
        code('plant', 'Part de la base en génératrices (maximum)', SETTLEMENT_CORE_651.maxCoverage.powerPlant * 100, sim('base-gen-symbols-651.ts', 'SETTLEMENT_CORE_651'), '%'),
        code('brewery', 'Part de la base en brasseries (maximum)', SETTLEMENT_CORE_651.maxCoverage.brewery * 100, sim('base-gen-symbols-651.ts', 'SETTLEMENT_CORE_651'), '%'),
        code('batteries', 'Part de la base en salles de batteries (maximum)', SETTLEMENT_CORE_651.maxCoverage.batteryRoom * 100, sim('base-gen-symbols-651.ts', 'SETTLEMENT_CORE_651'), '%'),
        code('turret', 'Contour gardé par une tourelle', SETTLEMENT_CORE_651.cellsPerTurret, sim('base-gen-symbols-651.ts', 'SETTLEMENT_CORE_651'), 'cases'),
        code('mortar', 'Contour gardé par un mortier', SETTLEMENT_CORE_651.cellsPerMortar, sim('base-gen-symbols-651.ts', 'SETTLEMENT_CORE_651'), 'cases'),
        code('shellsMin', 'Obus par mortier (minimum)', SETTLEMENT_CORE_651.shells[0], sim('base-gen-symbols-651.ts', 'SETTLEMENT_CORE_651')),
        code('shellsMax', 'Obus par mortier (maximum)', SETTLEMENT_CORE_651.shells[1], sim('base-gen-symbols-651.ts', 'SETTLEMENT_CORE_651')),
        code('batteryMin', 'Charge d’une nouvelle batterie (minimum)', SETTLEMENT_POWER_651.newBatteryStored[0] * 100, sim('settlement-power-651.ts', 'SETTLEMENT_POWER_651'), '%'),
        code('batteryMax', 'Charge d’une nouvelle batterie (maximum)', SETTLEMENT_POWER_651.newBatteryStored[1] * 100, sim('settlement-power-651.ts', 'SETTLEMENT_POWER_651'), '%'),
        code('pointsMin', 'Points des habitants (minimum)', SETTLEMENT_POINTS_651[0], sim('settlement-people-651.ts', 'SETTLEMENT_POINTS_651')),
        code('pointsMax', 'Points des habitants (maximum)', SETTLEMENT_POINTS_651[1], sim('settlement-people-651.ts', 'SETTLEMENT_POINTS_651')),
        code('lootMin', 'Piles du butin (minimum)', SETTLEMENT_LOOT_651.count[0], sim('settlement-loot-651.ts', 'SETTLEMENT_LOOT_651')),
        code('lootMax', 'Piles du butin (maximum)', SETTLEMENT_LOOT_651.count[1], sim('settlement-loot-651.ts', 'SETTLEMENT_LOOT_651')),
        code('lootValue', 'Valeur marchande du butin', SETTLEMENT_CORE_651.lootMarketValue, sim('base-gen-symbols-651.ts', 'SETTLEMENT_CORE_651')),
        code('lost', 'Part de la garnison perdue qui déclenche l’attaque', SETTLEMENT_LORD_651.lostFraction * 100, sim('settlement-lord-651.ts', 'SETTLEMENT_LORD_651'), '%'),
        code('harm', 'Chance de passer à l’attaque par blessure reçue', SETTLEMENT_LORD_651.harmChance * 100, sim('settlement-lord-651.ts', 'SETTLEMENT_LORD_651'), '%'),
        code('building', 'Chance de passer à l’attaque quand la base est endommagée', SETTLEMENT_LORD_651.buildingHarmChance * 100, sim('settlement-lord-651.ts', 'SETTLEMENT_LORD_651'), '%'),
        code('hourly', 'Chance de passer à l’attaque à chaque heure', SETTLEMENT_LORD_651.assaultChance * 100, sim('settlement-lord-651.ts', 'SETTLEMENT_LORD_651'), '%'),
        code('delay', 'Délai avant l’attaque', SETTLEMENT_LORD_651.assaultAfterCore / SETTLEMENT_LORD_651.assaultEveryCore, sim('settlement-lord-651.ts', 'SETTLEMENT_LORD_651'), 'heures'),
        code('hunger', 'Faim qui déclenche l’attaque', SETTLEMENT_LORD_651.urgentHunger, sim('settlement-lord-651.ts', 'SETTLEMENT_LORD_651'), '%'),
        code('shellRadius', 'Distance à laquelle un servant va chercher un obus', SETTLEMENT_LORD_651.shellRadius, sim('settlement-lord-651.ts', 'SETTLEMENT_LORD_651'), 'cases'),
      ],
      sources: [sim('settlement-base-651.ts', 'generateSettlementBase651'), sim('settlement-lord-651.ts', 'advanceSettlementLord651'), sim('settlement-power-651.ts', 'connectSettlementPower651')],
      fidelity: 'core', fidelityNote: 'Ordre des salles, tailles, poids et déclencheurs du jeu de base. Les tirages ont un flux propre par colonie : une même planète ne donne pas la base exacte de RimWorld. Pas de sols toxiques ni de meubles d’extensions ; une carte de colonie déjà ouverte dans une ancienne partie garde son ancienne base.',
      notes: ['docs/development/colonies-etrangeres-651-20261222.md'], related: ['ruines-decor'],
    }),
    rule(M, {
      id: 'ruines-decor', title: 'Ruines anciennes : épaves, clôtures, restes de marcheur, caisse hermétique et nœud de carburant',
      text: 'Sur une nouvelle carte, une dernière passe pose par-dessus la carte déjà générée des bâtiments anciens que la colonie peut croiser en dehors des ruines : quelques épaves de véhicules, de chars ou de bouches d’incendie (de {debrisMin} à {debrisMax}, de {debrisRoadMin} à {debrisRoadMax} quand la carte porte une route ancienne, alors posées sur la route), des clôtures et du fil barbelé, et les restes d’un marcheur de guerre. Chaque épave a une chance sur {engineBlockOdds} d’avoir un bloc moteur à moins de {engineBlockRadius} cases, et laisse des débris mécaniques et des taches d’huile autour d’elle. Une clôture suit les bords d’un carré de {fenceSideMin} à {fenceSideMax} cases de côté, sur {fenceShareMin} à {fenceShareMax} de son contour, chaque case étant omise une fois sur {fenceSkipOdds}. Les spots sont séparés d’au moins {minSpacing} cases, loin des bords et des ruines déjà générées, et à au moins {startClearance} cases du point d’arrivée de la colonie. La passe utilise ses propres flux de hasard (graines {seedDebris}, {seedFences} et {seedMechs}) : à graine égale, le terrain, les ressources et les ruines restent ceux d’avant. Une épave de véhicule, de char ou de marcheur ne se démonte pas : détruite, elle laisse des éclats d’acier à la place ; le reste (caisses, appareils, tuyaux, lampe) se démonte sans rien rendre, et seuls la lampe, les baies, les barils, le générateur, la table d’opération, le cylindre et les caisses de stockage peuvent être revendiqués. La lampe éclaire faiblement en jaune ; les autres ruines ne font qu’occuper et ralentir le terrain. La caisse hermétique ancienne est le seul vrai conteneur du jeu de base : un colon l’ouvre en {openCore} ticks de Core au contact de n’importe quel côté libre ; le contenu tombe alors à côté, sur des cases sans bâtiment, et la caisse vide reste en place. Tant qu’elle renferme quelque chose elle brille (rayon {glowRadius}, orange) ; fermée et pleine, on ne peut ni la revendiquer ni la démonter, et si elle est détruite elle laisse son contenu à côté. Le nœud de carburant ancien instable s’enflamme au premier coup extérieur qui le laisse debout : sa mèche brûle {wick} ticks de Core, puis il explose en flammes sur {radius} cases (chaleur ajoutée : {heat} par case), avec une chance sur {puddleOdds} de laisser une flaque de carburant sur chaque case avant les dégâts ; un coup qui le détruit le fait exploser aussitôt. Aucune passe de génération ne pose ces deux bâtiments (voir la note) : ils viennent d’une partie importée ou d’un autre mécanisme.',
      values: [
        code('debrisMin', 'Épaves de véhicule, sans route ancienne (minimum)', ANCIENT_DECOR_PARAMS_628.debrisCount[0], sim('ancient-decor-generation-628.ts', 'ANCIENT_DECOR_PARAMS_628')),
        code('debrisMax', 'Épaves de véhicule, sans route ancienne (maximum)', ANCIENT_DECOR_PARAMS_628.debrisCount[1], sim('ancient-decor-generation-628.ts', 'ANCIENT_DECOR_PARAMS_628')),
        code('debrisRoadMin', 'Épaves de véhicule, avec route ancienne (minimum)', ANCIENT_DECOR_PARAMS_628.debrisCountOnRoads[0], sim('ancient-decor-generation-628.ts', 'ANCIENT_DECOR_PARAMS_628')),
        code('debrisRoadMax', 'Épaves de véhicule, avec route ancienne (maximum)', ANCIENT_DECOR_PARAMS_628.debrisCountOnRoads[1], sim('ancient-decor-generation-628.ts', 'ANCIENT_DECOR_PARAMS_628')),
        code('engineBlockOdds', 'Bloc moteur : une chance sur', 1 / ANCIENT_DECOR_PARAMS_628.engineBlockChance, sim('ancient-decor-generation-628.ts', 'ANCIENT_DECOR_PARAMS_628')),
        code('engineBlockRadius', 'Distance du bloc moteur', ANCIENT_DECOR_PARAMS_628.engineBlockRadius, sim('ancient-decor-generation-628.ts', 'ANCIENT_DECOR_PARAMS_628'), 'cases'),
        code('fenceSideMin', 'Côté du carré de clôture (minimum)', ANCIENT_DECOR_PARAMS_628.fenceSide[0], sim('ancient-decor-generation-628.ts', 'ANCIENT_DECOR_PARAMS_628'), 'cases'),
        code('fenceSideMax', 'Côté du carré de clôture (maximum)', ANCIENT_DECOR_PARAMS_628.fenceSide[1], sim('ancient-decor-generation-628.ts', 'ANCIENT_DECOR_PARAMS_628'), 'cases'),
        code('fenceShareMin', 'Part du contour clôturée (minimum)', ANCIENT_DECOR_PARAMS_628.fenceRunShare[0], sim('ancient-decor-generation-628.ts', 'ANCIENT_DECOR_PARAMS_628')),
        code('fenceShareMax', 'Part du contour clôturée (maximum)', ANCIENT_DECOR_PARAMS_628.fenceRunShare[1], sim('ancient-decor-generation-628.ts', 'ANCIENT_DECOR_PARAMS_628')),
        code('fenceSkipOdds', 'Case de clôture omise : une fois sur', 1 / ANCIENT_DECOR_PARAMS_628.fenceSkipChance, sim('ancient-decor-generation-628.ts', 'ANCIENT_DECOR_PARAMS_628')),
        code('minSpacing', 'Écart minimal entre deux spots', ANCIENT_DECOR_PARAMS_628.minSpacing, sim('ancient-decor-generation-628.ts', 'ANCIENT_DECOR_PARAMS_628'), 'cases'),
        code('startClearance', 'Écart minimal au point d’arrivée', ANCIENT_DECOR_PARAMS_628.startClearance, sim('ancient-decor-generation-628.ts', 'ANCIENT_DECOR_PARAMS_628'), 'cases'),
        code('seedDebris', 'Graine des épaves', ANCIENT_DECOR_SEEDS_628.roadDebris, sim('ancient-decor-generation-628.ts', 'ANCIENT_DECOR_SEEDS_628')),
        code('seedFences', 'Graine des clôtures', ANCIENT_DECOR_SEEDS_628.fences, sim('ancient-decor-generation-628.ts', 'ANCIENT_DECOR_SEEDS_628')),
        code('seedMechs', 'Graine des restes de marcheur', ANCIENT_DECOR_SEEDS_628.mechs, sim('ancient-decor-generation-628.ts', 'ANCIENT_DECOR_SEEDS_628')),
        code('openCore', 'Ouverture de la caisse hermétique', ANCIENT_CRATE_OPEN_CORE_630, sim('ancient-crate-630.ts', 'ANCIENT_CRATE_OPEN_CORE_630'), 'ticks de Core'),
        code('glowRadius', 'Rayon de la lueur de la caisse pleine', ANCIENT_CRATE_GLOW_630.radius, sim('ancient-crate-630.ts', 'ANCIENT_CRATE_GLOW_630'), 'cases'),
        code('wick', 'Mèche du nœud de carburant', FUEL_NODE_WICK_CORE_630, sim('ancient-decor-data-628.ts', 'FUEL_NODE_WICK_CORE_630'), 'ticks de Core'),
        code('radius', 'Rayon de l’explosion du nœud', FUEL_NODE_RADIUS_630, sim('ancient-decor-data-628.ts', 'FUEL_NODE_RADIUS_630'), 'cases'),
        code('heat', 'Chaleur ajoutée par case de l’explosion du nœud', FUEL_NODE_HEAT_PER_CELL_630, sim('ancient-decor-data-628.ts', 'FUEL_NODE_HEAT_PER_CELL_630')),
        code('puddleOdds', 'Flaque de carburant sur une case de l’explosion : une chance sur', 1 / FUEL_NODE_PUDDLE_CHANCE_630, sim('ancient-decor-data-628.ts', 'FUEL_NODE_PUDDLE_CHANCE_630')),
      ],
      tables: [
        table('ruines', 'Bâtiments anciens', ['Ruine', 'Largeur', 'Profondeur', 'Points de vie', 'Couverture', 'Éclats d’acier', 'Démontable', 'Revendicable'],
          ANCIENT_RUIN_KINDS_630.map(kind => { const f = ANCIENT_RUINS_630[kind]; return [f.label, f.width, f.depth, f.hitPoints, f.fill, f.slag, f.deconstructible ? 'oui' : 'non', f.claimable ? 'oui' : 'non']; }),
          sim('ancient-decor-data-628.ts', 'ANCIENT_RUINS_630')),
      ],
      fidelity: 'adaptation', fidelityNote: 'Le jeu de base ne lance ces passes de génération qu’avec l’extension Ideology et ses cartes de référence n’en contiennent aucune : Elsewhere les ajoute par-dessus la carte, avec les graines, les listes et les probabilités de Core, sans jamais remplacer un bâtiment ni toucher une carte déjà générée. Les caisses, appareils et machines sont inertes et vides comme dans Core. La caisse hermétique et le nœud de carburant existent avec leur ouverture, leur contenu, leur mèche et leur explosion, mais Core ne les place qu’avec Ideology, Biotech ou Odyssey (temple ancien, complexes) : aucune passe de génération n’en pose sur une carte du jeu de base, pas plus que les tourelles anciennes, les bâtiments utilitaires, les plateformes d’atterrissage, les pipelines et les amas de ferraille, tous réservés à l’extension Ideology.', notes: ['docs/development/ruines-anciennes-decor-628-20261215.md', 'docs/development/ruines-conteneurs-630-20261215.md'], related: ['partie'],
    }),
    rule(M, {
      id: 'difficulte', title: 'Conteur, difficulté et mode de sauvegarde',
      text: 'À la création, on choisit le conteur (Cassandra Classique, Phoebe Amicale ou Randy Aléatoire), l’un des six niveaux de difficulté ou une difficulté personnalisée, et le mode de sauvegarde. Le tableau donne les valeurs de chaque niveau ; « Personnalisé » part des valeurs de Lutte pour la survie et laisse régler chaque ligne. Sans grandes menaces, ni raid d’introduction, ni grande menace, ni attaque de vengeance d’un animal ne surviennent, et le réacteur du vaisseau n’attire aucun raid. Sans essaims des grottes, la carte de départ n’en reçoit pas ; avec les temples paisibles, le temple ancien n’a pas de gardiens. Sans pièges, tourelles ou mortiers, ils ne se construisent plus (on peut encore installer un objet déjà démonté). Un intervalle de maladies au maximum ({diseaseCutoff} fois ou plus) supprime les maladies. Le facteur de boucherie multiplie viande et cuir. En partie, le menu change le conteur et la difficulté à tout moment, même en Engagement : le nouveau conteur part de la date du jour avec ses propres cycles et ses propres premiers jours, rien de passé n’est rejoué, et la date de la dernière grosse menace est gardée. En Engagement, la partie n’a qu’une sauvegarde (au plus {commitmentSlots} parties en Engagement à la fois), réécrite par chaque sauvegarde, chaque autosauvegarde et en quittant ; ni copie nommée, ni export, ni chargement en cours de partie.',
      values: [
        pinned('diseaseCutoff', 'Intervalle de maladies qui les supprime', 100, sim('game-profile.ts', 'diseasesDisabled646'), '>=100'),
        code('commitmentSlots', 'Parties en Engagement enregistrées', COMMITMENT_SAVE_KEYS.length, at('src/ui/save-slots.ts', 'COMMITMENT_SAVE_KEYS')),
      ],
      tables: [table('difficulte', 'Valeurs des niveaux de difficulté', ['Réglage', ...PRESETS_646.map(id => DIFFICULTY_LABELS_646[id])],
        DIFFICULTY_FIELDS_646.map(field => [DIFFICULTY_FIELD_LABELS_646[field], ...PRESETS_646.map(id => { const v = CORE_DIFFICULTIES_646[id][field]; return typeof v === 'boolean' ? (v ? 'oui' : 'non') : v; })]), sim('difficulty-646.ts', 'CORE_DIFFICULTIES_646'))],
      fidelity: 'adaptation', fidelityNote: 'Valeurs de DifficultyDefs.xml. Plusieurs réglages sont gardés sans effet faute du système concerné : perte sur les prix du commerce, quêtes violentes, richesse fixe, mort instantanée, prisonniers inébranlables, vieillissement, mortiers classiques, entretien des tourelles ; sans menaces d’introduction, Core remplace les premières menaces par un autre incident, Elsewhere les supprime seulement.',
      notes: ['docs/gameplay/tutorial-profile-v347.md', 'docs/development/creation-partie-646-20261219.md', 'docs/development/changer-conteur-20261222.md'], related: ['partie'],
    }),
    rule(M, {
      id: 'vaisseau', title: 'Le vaisseau du départ',
      text: 'Pour quitter la planète, la colonie assemble un vaisseau dont toutes les pièces du tableau sont reliées entre elles, chacune après sa recherche. L’ordinateur consomme un cœur d’IA, obtenu par une quête ou en achetant à une faction l’emplacement d’une cache. Une fois allumé, le réacteur met {startup} jours à démarrer ; pendant ce temps, son signal attire des raids humains ou mécanoïdes d’au moins {minPoints} points, d’autant plus fréquents que l’échelle de menace de la difficulté est haute. Le lancement se commande à l’ordinateur ; il reste refusé tant qu’une pièce manque, que le réacteur n’est pas prêt ou qu’aucun caisson n’est occupé. Seuls les occupants des caissons partent ; viennent alors les crédits, puis la partie peut reprendre avec ceux qui sont restés.',
      values: [
        code('startup', 'Démarrage du réacteur', SHIP_REACTOR_STARTUP_CORE_275 / CORE_DAY, sim('ship-reactor-state-275.ts', 'SHIP_REACTOR_STARTUP_CORE_275'), 'jours'),
        pinned('minPoints', 'Points minimaux d’un raid du réacteur', 500, sim('ship-reactor-threats-275.ts', 'advanceShipReactorThreats275'), 'return Math.max(500,computeThreatPoints('),
      ],
      tables: [table('pieces-vaisseau', 'Pièces du vaisseau', ['Pièce', 'Nombre requis', 'Matériaux', 'Travail (jeu de base)', 'Construction requise'],
        SHIP_REQUIREMENTS_276.map(r => {
          const part = SHIP_PART_CONTENT[r.id];
          return [r.label, r.required, part.ingredients.map(i => `${i.quantity} ${itemLabel(i.item)}`).join(', '), part.coreWork, part.constructionSkill];
        }), sim('ship-part-content-276.ts', 'SHIP_REQUIREMENTS_276'))],
      sources: [sim('ship-launch-reasons-565.ts', 'shipLaunchFailReasons565'), sim('ship-reactor-threats-275.ts', 'shipReactorThreatScale565')],
      fidelity: 'core', fidelityNote: 'Chaîne de victoire depuis le schéma 298 ; raids du réacteur selon la difficulté et refus du lancement dans l’ordre du jeu de base depuis le schéma 565. Le tirage des raids du réacteur utilise un flux propre à Elsewhere. Le vaisseau d’évasion de la quête « Offre de voyage » est généré complet.',
      notes: ['docs/development/ship-victory298.md', 'docs/gameplay/ship-parts-v452.md', 'docs/gameplay/ship-casket-v453.md', 'docs/development/vaisseau-yes-565-20261209.md'], related: ['recherche.projets', 'conteur.raids'],
    }),
  ],
};

const V = 'sauvegardes';
export const SAVES_DOMAIN: RuleDomain = {
  id: V, label: 'Sauvegardes et schémas', coverage: 'complete', missing: [],
  summary: 'Le format des sauvegardes porte un numéro de schéma ; chaque ancienne sauvegarde est validée puis migrée pas à pas.',
  rules: [
    rule(V, {
      id: 'schema', title: 'Numéro de schéma et migrations',
      text: 'Le schéma actuel est le {schema}. Une sauvegarde plus ancienne est validée selon les règles de son propre schéma, puis migrée d’un numéro à la fois jusqu’au schéma actuel ; aucune ressource ni progression n’est offerte au passage. Une sauvegarde invalide ne remplace jamais la partie en cours.',
      values: [code('schema', 'Schéma actuel', SCHEMA_VERSION, sim('types.ts', 'SCHEMA_VERSION'))],
      sources: [sim('serialization.ts', 'deserializeCampaign'), sim('serialization.ts', 'validateWorld')],
      fidelity: 'elsewhere', notes: ['docs/development/save-storage.md'], related: ['taille'],
    }),
    rule(V, {
      id: 'taille', title: 'Taille et sauvegarde automatique',
      text: 'Une sauvegarde ne dépasse pas {max} Mo. La sauvegarde automatique a lieu toutes les {auto} minutes de jeu actif par défaut, réglable dans les Options.',
      values: [
        code('max', 'Taille maximale', MAX_SAVE_UTF8_BYTES / 1024 / 1024, sim('save-text-limit.ts', 'MAX_SAVE_UTF8_BYTES')),
        code('auto', 'Intervalle par défaut', DEFAULT_AUTOSAVE_MINUTES, at('src/ui/autosave.ts', 'DEFAULT_AUTOSAVE_MINUTES')),
      ],
      tables: [table('autosave', 'Intervalles proposés', ['Minutes (zéro : désactivée)'], AUTOSAVE_MINUTES.map(m => [m]), at('src/ui/autosave.ts', 'AUTOSAVE_MINUTES'))],
      fidelity: 'elsewhere', notes: ['docs/development/save-off-thread-20261111.md', 'docs/gameplay/save-library-v332.md'], related: ['schema'],
    }),
  ],
};
