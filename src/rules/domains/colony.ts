import type { RuleDomain } from '../rules-types.ts';
import { ROPE_WORK_TICKS377 } from '../../sim/animal-leading-377.ts';
import { REVENGE_WARNING_CHANCE } from '../../sim/animal-area-orders.ts';
import { BUILD_CATEGORIES } from '../../ui/architect-order.ts';
import { BASE_HUMAN_COMBAT_POWER_648, HUMANLIKE_PREY_MALUS_648 } from '../../sim/wildlife-predation.ts';
import { PREDATOR_WARNING_INTERVAL_CORE_648, PREDATOR_WARNING_RADIUS_648 } from '../../sim/predator-notices-648.ts';
import { PEN_DENSITY_TOLERANCE } from '../../sim/pen-balance.ts';
import { PASTURE_UNDERESTIMATE } from '../../sim/pen-food.ts';
import { SAFE_TEMPERATURE_MARGIN, WILD_LEAVE_MTB_HOURS } from '../../sim/wildlife-leaving.ts';
import { ROAM_ANYWHERE_RADIUS_648, ROAM_CHECK_CORE_648, ROAM_COOLDOWN_CORE_648, ROAM_EDGE_WAIT_MAX_648, ROAM_EDGE_WAIT_MIN_648, ROAM_GRACE_CORE_648, ROAM_MAX_CORE_648, ROAM_WAIT_MAX_648, ROAM_WAIT_MIN_648, ROAM_WANDER_RADIUS_648 } from '../../sim/roaming-648.ts';
import { HITCH_ARRIVAL_RADIUS643, ROPED_NEED_RADIUS643, ROPED_WANDER_RADIUS643, ROPED_WANDER_WAIT_MAX643, ROPED_WANDER_WAIT_MIN643 } from '../../sim/hitching-state-643.ts';
import { code, pinned, rule, sim, sorted, table } from '../rules-helpers.ts';
import { SCHEMA_VERSION, TICKS_PER_DAY, TICKS_PER_SECOND } from '../../sim/types.ts';
import type { Pawn } from '../../sim/types.ts';
import { CORE_MOVE_DIAGONAL297, HUMAN_MOVE_SPEED297, coreMoveDuration297 } from '../../sim/human-move-core-297.ts';
import { DOOR_CLOSE_DELAY, FENCE_GATE_OPEN_SPEED_303, manualDoorOpenTicks } from '../../sim/door-rules.ts';
import { DOOR_TO_DOOR_CORE303 } from '../../sim/door-to-door-303.ts';
import { ALLOWED_AREA_LIMIT, OUTSIDE_ALLOWED_AREA_SEARCH_COST } from '../../sim/allowed-area-state.ts';
import { NATURAL_TERRAIN_DEFINITIONS_256 } from '../../sim/local-terrain-definitions-256.ts';
import { snowCorePathCost } from '../../sim/snow-rules.ts';
import { BUILDING_MATERIALS } from '../../sim/building-materials.ts';
import { constructionMaterials, constructionRecipe } from '../../sim/construction-materials.ts';
import { constructionSpeed } from '../../sim/skills.ts';
import { constructionSuccessChance301 } from '../../sim/construction-success-301.ts';
import type { BodyAssessment } from '../../sim/body-capacities.ts';
import { CHUNK_CHANCE, PICK_DAMAGE, ROCK_HP } from '../../sim/mining-rules.ts';
import { miningYield } from '../../sim/mining-skills.ts';
import { ORE_DEFINITIONS } from '../../sim/ore.ts';
import { SMOOTH_FLOOR_CORE_WORK_281 } from '../../sim/smooth-floor-281.ts';
import { SMOOTH_WALL_CORE_WORK_367, SMOOTHED_WALL_BEAUTY_367 } from '../../sim/smooth-wall-367.ts';
import { FLOOR_BEAUTY, FILTH_BEAUTY } from '../../sim/room-beauty.ts';
import { FLOOR_DEFINITIONS } from '../../sim/flooring.ts';
import { ROUGH_ROCK_BEAUTY_373 } from '../../sim/rock-beauty-373.ts';
import { HARVEST_MIN_GROWTH, PLANT_DEFINITIONS, plantTemperatureFactor } from '../../sim/plants.ts';
import { BIOME_FLORA, FLORA_DEFINITIONS } from '../../sim/biome-flora.ts';
import { HYDROPONIC_FERTILITY } from '../../sim/hydroponics.ts';
import { BIOME_LABELS } from '../../sim/site.ts';
import { CROP_BLIGHT_RADIUS } from '../../sim/plant-blight.ts';
import { ANIMAL_SPECIES } from '../../sim/animal-species.ts';
import { animalWildness315 } from '../../sim/animal-domestic-v256.ts';
import { animalRevengeChances348 } from '../../sim/animal-manhunter-revenge-348.ts';
import { ANIMAL_TRAINING_INTERVAL_CORE_282, ANIMAL_TRAINING_MIN_BODY_SIZE_282, ANIMAL_TRAINING_STEPS_282 } from '../../sim/animal-training-state-282.ts';
import { ANIMAL_PRODUCTS_256 } from '../../sim/animal-products-v256.ts';
import { ANIMAL_EGG_CONTENT_256 } from '../../sim/animal-egg-content-v256.ts';
import { SLAUGHTER_WORK_TICKS } from '../../sim/animal-slaughter.ts';
import { ANIMAL_FEED_HUNGER } from '../../sim/animal-feeding-rules.ts';
import { handlingSkill } from '../../sim/animal-handling.ts';
import { ITEM_DEFINITIONS } from '../../sim/items.ts';
import { PRODUCTION_RECIPES } from '../../sim/production-recipes.ts';
import { ROT_DAYS } from '../../sim/food-preservation.ts';
import { cookFoodPoisonChance, rawFoodPoisonChance, roomFoodPoisonChance } from '../../sim/food-poisoning.ts';
import { INGEST_TICKS } from '../../sim/eating.ts';
import { ROUGH_HEWN_STONE_FACTS_557 } from '../../sim/rough-hewn-stone-557.ts';
import { BORDER as HOME_BORDER_578 } from '../../sim/auto-home-578.ts';
import { BED_ROLE_SCORE, ROOM_ROLE_LABEL, ROOM_ROLE_SCORE } from '../../sim/room-role.ts';
import { COLONY_NAME_LIMIT_657, LABEL_LIMIT_657, NAMING_AGE_657 } from '../../sim/names-657.ts';
import { MAP_DATA_OPACITY_657, TEMPERATURE_COLORS_657 } from '../../ui/map-data-overlay-657.ts';
import { degradationPeriodCore593, tamenessFades593 } from '../../sim/legacy-pets-593.ts';
import { BOND_CHANCES_606, MASTER_BOND_INTERVAL_606, MASTER_BOND_RADIUS_606, OTHER_BOND_FACTOR_606 } from '../../sim/animal-bonds.ts';
import { STERILIZE_MEDICINE_SKILL_556, STERILIZE_WORK_556 } from '../../sim/animal-sterilize-556.ts';
import { ATE_CORPSE_MOOD_568, CORPSE_MALNUTRITION_568 } from '../../sim/desperate-corpse-568.ts';
import { MALNUTRITION_UNIT } from '../../sim/malnutrition.ts';
import type { AnimalSpeciesId } from '../../sim/animal-species.ts';
import type { ItemId } from '../../sim/items.ts';

const itemLabel = (id: string): string => (ITEM_DEFINITIONS as Readonly<Record<string, { label: string }>>)[id]?.label ?? id;
const HEALTHY_BODY = { capacities: { manipulation: 1, sight: 1 } } as unknown as BodyAssessment;
const skilled = (skill: string, level: number): Pawn => ({ skills: { [skill]: { level, xp: 0, dailyXp: 0, passion: 0 } } }) as unknown as Pawn;
const CORE_DAY = 60000;

const D = 'deplacement';
export const MOVEMENT_DOMAIN: RuleDomain = {
  id: D, label: 'Déplacements et chemins', coverage: 'partial',
  missing: ['Coût de chaque meuble traversé', 'Algorithme de recherche de chemin en détail', 'Vitesse des animaux espèce par espèce (voir Animaux)'],
  summary: 'Vitesse de marche, coût des cases, portes et zones autorisées.',
  rules: [
    rule(D, {
      id: 'marche', title: 'Vitesse de marche',
      text: 'Un humain avance de {speed} cases par seconde à vitesse normale, multipliée par la lumière, la capacité de mouvement, les vêtements, la météo et les traits. Un pas en diagonale coûte {diagonal} fois plus. Le coût d’une case s’ajoute au pas ; un pas ne dépasse jamais {cap} tics du jeu de base. Un colon entravé va à {restrained} de sa vitesse, un colon qui porte quelqu’un à {carry}.',
      formula: 'durée d’un pas (tics du jeu de base) = soixante ÷ (vitesse × facteurs) × diagonale + coût de la case',
      values: [
        code('speed', 'Vitesse humaine', HUMAN_MOVE_SPEED297, sim('human-move-core-297.ts', 'HUMAN_MOVE_SPEED297'), 'cases par seconde'),
        code('diagonal', 'Facteur diagonal', CORE_MOVE_DIAGONAL297, sim('human-move-core-297.ts', 'CORE_MOVE_DIAGONAL297')),
        pinned('cap', 'Pas le plus long', 450, sim('human-move-core-297.ts', 'coreMoveDuration297'), 'Math.min(450,base+terrainDelay*10)'),
        pinned('restrained', 'Facteur entravé', 0.35, sim('human-move-speed-297.ts', 'humanMoveSpeedFactor297'), 'factor*=.35'),
        pinned('carry', 'Facteur en portant', 0.6, sim('human-move-speed-297.ts', 'humanMoveSpeedFactor297'), 'factor*=.6'),
      ],
      tables: [table('pas', 'Durée d’un pas d’humain sain (tics locaux)', ['Case', 'Droit', 'Diagonale'],
        [['Sol libre', coreMoveDuration297({ x: 0, z: 0 }, { x: 1, z: 0 }, 1, 0, false), coreMoveDuration297({ x: 0, z: 0 }, { x: 1, z: 1 }, 1, 0, false)],
          ['Sol naturel (coût deux)', coreMoveDuration297({ x: 0, z: 0 }, { x: 1, z: 0 }, 1, .2, false), coreMoveDuration297({ x: 0, z: 0 }, { x: 1, z: 1 }, 1, .2, false)]],
        sim('human-move-core-297.ts', 'coreMoveDuration297'))],
      fidelity: 'core', notes: ['docs/gameplay/deplacement-et-redirection-20261027.md', 'docs/development/animal-movement297.md'], related: ['terrains', 'portes', 'animaux.especes'],
    }),
    rule(D, {
      id: 'terrains', title: 'Coût des terrains et de la neige',
      text: 'Chaque terrain naturel a un coût de passage en tics du jeu de base. La neige ajoute un coût selon son épaisseur ; l’eau profonde ne se traverse pas.',
      tables: [
        table('terrains', 'Terrains naturels', ['Terrain', 'Coût de passage', 'Fertilité', 'Marchable'],
          Object.entries(NATURAL_TERRAIN_DEFINITIONS_256).map(([id, t]) => [id, t.pathCostCore, t.fertility, t.affordances.includes('Walkable') ? 'oui' : 'non']), sim('local-terrain-definitions-256.ts', 'NATURAL_TERRAIN_DEFINITIONS_256')),
        table('neige', 'Coût de la neige', ['Épaisseur', 'Coût ajouté'], [0.1, 0.3, 0.6, 0.9].map(depth => [depth, snowCorePathCost(depth)]), sim('snow-rules.ts', 'snowCorePathCost')),
      ],
      fidelity: 'core', notes: ['docs/gameplay/natural-travel-save-v411.md', 'docs/gameplay/tundra-snow-v376.md'], related: ['marche'],
    }),
    rule(D, {
      id: 'portes', title: 'Portes',
      text: 'Ouvrir une porte prend quarante-cinq tics du jeu de base divisés par la vitesse du matériau (bois plus rapide, blocs de pierre plus lents) ; une porte automatique alimentée s’ouvre quatre fois plus vite et un portail de clôture {gate} fois plus vite. Une porte reste ouverte {close} tics locaux après le passage. Passer d’une porte fermée directement à une autre ajoute {doorToDoor} tics du jeu de base.',
      values: [
        code('gate', 'Facteur du portail', FENCE_GATE_OPEN_SPEED_303, sim('door-rules.ts', 'FENCE_GATE_OPEN_SPEED_303')),
        code('close', 'Délai de fermeture', DOOR_CLOSE_DELAY, sim('door-rules.ts', 'DOOR_CLOSE_DELAY'), 'tics'),
        code('doorToDoor', 'Surcoût porte à porte', DOOR_TO_DOOR_CORE303, sim('door-to-door-303.ts', 'DOOR_TO_DOOR_CORE303'), 'tics'),
      ],
      tables: [table('ouverture-portes', 'Ouverture d’une porte manuelle (tics locaux)', ['Matériau', 'Durée'],
        (['wood', 'steel', 'granite-blocks'] as const).map(material => [itemLabel(material), manualDoorOpenTicks({ material })]), sim('door-rules.ts', 'manualDoorOpenTicks'))],
      fidelity: 'core', notes: ['docs/development/doors.md', 'docs/development/bilan-nuit-20261111.md'], related: ['marche'],
    }),
    rule(D, {
      id: 'zones', title: 'Zones autorisées',
      text: 'Le joueur peut définir jusqu’à {limit} zones autorisées par carte. Un colon limité à une zone n’en sort pas : la recherche de chemin pénalise de {cost} chaque case extérieure. « Inverser » échange les cases de la zone et toutes les autres.',
      values: [
        code('limit', 'Zones par carte', ALLOWED_AREA_LIMIT, sim('allowed-area-state.ts', 'ALLOWED_AREA_LIMIT')),
        code('cost', 'Pénalité d’une case hors zone', OUTSIDE_ALLOWED_AREA_SEARCH_COST, sim('allowed-area-state.ts', 'OUTSIDE_ALLOWED_AREA_SEARCH_COST')),
      ],
      fidelity: 'core', notes: ['docs/gameplay/allowed-areas-v312.md'], related: ['marche', 'animaux.aires'],
    }),
  ],
};

const C = 'construction';
const BUILD_KINDS = ['wall', 'door', 'table', 'bed'] as const;
export const CONSTRUCTION_DOMAIN: RuleDomain = {
  id: C, label: 'Construction, minage et démolition', coverage: 'partial',
  missing: ['Coût de chaque bâtiment (le tableau ne montre que des exemples)', 'Réparation', 'Toits en détail (effondrement)'],
  summary: 'Construire coûte du travail et des matériaux ; miner, lisser et démolir suivent les règles du jeu de base ; la zone domestique s’étend d’elle-même autour des constructions.',
  rules: [
    rule(C, {
      id: 'travail', title: 'Travail de construction',
      text: 'Le travail d’un ouvrage est celui de la définition multiplié par le facteur du matériau, plus son décalage. La vitesse de construction vaut {base} plus {perLevel} par niveau de Construction, multipliée par les capacités et la lumière.',
      formula: 'vitesse = {base} + {perLevel} × niveau',
      values: [
        pinned('base', 'Vitesse au niveau zéro', constructionSpeed({ skills: { construction: { level: 0 } } } as unknown as Pawn), sim('skills.ts', 'constructionSpeed'), '(3000+875*'),
        pinned('perLevel', 'Gain par niveau', 0.0875, sim('skills.ts', 'constructionSpeed'), '(3000+875*'),
      ],
      tables: [
        table('materiaux', 'Matériaux de construction', ['Matériau', 'Facteur de travail', 'Décalage de travail'],
          Object.entries(BUILDING_MATERIALS).map(([id, m]) => [itemLabel(id), m.workFactor, m.workOffset]), sim('building-materials.ts', 'BUILDING_MATERIALS')),
        table('ouvrages', 'Exemples d’ouvrages', ['Ouvrage', 'Matériau', 'Matériaux requis', 'Travail (tics du jeu de base)'],
          BUILD_KINDS.flatMap(kind => constructionMaterials(kind).slice(0, 3).map(material => {
            const recipe = constructionRecipe({ kind, material });
            return [kind, itemLabel(material), recipe.ingredients.map(i => `${i.quantity} ${itemLabel(i.item)}`).join(', '), recipe.coreWork];
          })), sim('construction-materials.ts', 'constructionRecipe')),
      ],
      fidelity: 'core', notes: ['docs/development/construction.md', 'docs/development/construction-materials.md'], related: ['echec', 'travail.types'],
    }),
    rule(C, {
      id: 'echec', title: 'Échec de construction',
      text: 'À chaque étape du travail d’un colon sur un chantier, sols et ponts compris, le chantier peut échouer. Sur toute la construction, la chance de réussir est celle du tableau, selon la compétence de Construction, la manipulation (poids {manipulation}) et la vue (poids {sight}) ; à partir du niveau {sure}, un colon en bonne santé ne rate plus. Un échec détruit le chantier : chaque pile livrée rend sa quantité × {left}, au moins une unité, le reste est perdu, et un nouveau plan identique prend sa place. Rien n’échoue pendant le tutoriel ni quand on installe un meuble déjà fabriqué.',
      values: [
        pinned('manipulation', 'Poids de la manipulation', 0.3, sim('construction-success-301.ts', 'constructionSuccessChance301'), '9999),F(.3)'),
        pinned('sight', 'Poids de la vue', 0.2, sim('construction-success-301.ts', 'constructionSuccessChance301'), 'capacities.sight,1),F(.2)'),
        code('sure', 'Premier niveau sans échec (colon sain)', Array.from({ length: 21 }, (_, level) => level).find(level => constructionSuccessChance301(skilled('construction', level), HEALTHY_BODY) >= 1)!, sim('construction-success-301.ts', 'constructionSuccessChance301')),
        pinned('left', 'Part rendue par pile', 0.5, sim('construction-failure.ts', 'failConstructionFrame'), 'pile.quantity*.5'),
      ],
      tables: [table('reussite-construction', 'Chance de réussite (colon sain)', ['Niveau de Construction', 'Chance'], [0, 1, 2, 3, 4, 5, 6, 7, 8].map(level => [level, constructionSuccessChance301(skilled('construction', level), HEALTHY_BODY)]), sim('construction-success-301.ts', 'constructionSuccessChance301'))],
      sources: [sim('construction-failure.ts', 'constructionStepFails'), sim('construction-failure.ts', 'failConstructionFrame'), sim('construction-success-301.ts', 'constructionSuccessChance301'), sim('wall-frame-failure-301.ts', 'failWoodWallFrame301')],
      fidelity: 'core', fidelityNote: 'Les tirages des chantiers autres que le mur en bois viennent d’un flux privé.',
      notes: ['docs/development/construction-finish301.md'], related: ['travail'],
    }),
    rule(C, {
      id: 'minage', title: 'Minage',
      text: 'Chaque coup de pioche inflige {damage} points à la roche brute et aux gisements, mais {soft} seulement aux éboulis et aux murs lissés. La roche naturelle laisse un fragment {chunk} fois sur un ; un gisement rend sa quantité multipliée par le rendement de minage du mineur, au plus {maxYield}. Une roche naturelle minée, ou écrasée par un toit effondré, laisse un sol dégrossi de sa pierre : il coûte {hewn} au passage au lieu de {rough} pour la roche brute, accepte toutes les saletés et se lisse comme elle. Un gisement ou un mur lissé laisse son sol d’origine.',
      values: [
        code('damage', 'Dégâts par coup sur la roche brute et les gisements', PICK_DAMAGE, sim('mining-rules.ts', 'PICK_DAMAGE')),
        pinned('soft', 'Dégâts par coup sur un éboulis ou un mur lissé', 40, sim('mining-rules.ts', 'miningPickDamage'), 'tile.smoothedWall367)?40:PICK_DAMAGE'),
        code('chunk', 'Chance de fragment', CHUNK_CHANCE, sim('mining-rules.ts', 'CHUNK_CHANCE')),
        pinned('maxYield', 'Rendement maximal', 1.25, sim('mining-skills.ts', 'miningYield'), 'Math.min(1.25,'),
        code('hewn', 'Coût de passage du sol dégrossi', ROUGH_HEWN_STONE_FACTS_557.pathCostCore, sim('rough-hewn-stone-557.ts', 'ROUGH_HEWN_STONE_FACTS_557'), 'tics'),
        code('rough', 'Coût de passage de la roche brute', NATURAL_TERRAIN_DEFINITIONS_256['rough-stone'].pathCostCore, sim('local-terrain-definitions-256.ts', 'NATURAL_TERRAIN_DEFINITIONS_256'), 'tics'),
      ],
      tables: [
        table('roches', 'Roches', ['Roche', 'Points de vie'], Object.entries(ROCK_HP).map(([id, hp]) => [id, hp]), sim('mining-rules.ts', 'ROCK_HP')),
        table('gisements', 'Gisements', ['Gisement', 'Points de vie', 'Quantité', 'Objet'], Object.values(ORE_DEFINITIONS).map(o => [o.label, o.hp, o.yield, itemLabel(o.item)]), sim('ore.ts', 'ORE_DEFINITIONS')),
        table('rendement-minage', 'Rendement de minage (colon sain)', ['Niveau de Minage', 'Rendement'], [0, 4, 8, 12, 16, 20].map(level => [level, miningYield(skilled('mining', level))]), sim('mining-skills.ts', 'miningYield')),
      ],
      fidelity: 'core', notes: ['docs/development/mining.md', 'docs/development/mining-skills-v204.md', 'docs/development/codex-import59-20261205.md', 'docs/development/pierre-degrossie-557-20261208.md'], related: ['travail', 'lissage', 'deplacement.terrains'],
    }),
    rule(C, {
      id: 'demolition', title: 'Démolition',
      text: 'Démolir rend la moitié (arrondie en dessous) de chaque matériau, plus une unité une fois sur deux si la moitié n’est pas entière. Une colonne électrique et une torche ne rendent rien.',
      values: [],
      sources: [sim('deconstruction.ts', 'finishDeconstruction'), sim('deconstruction-rules.ts', 'deconstructionDuration')],
      fidelity: 'core', notes: ['docs/development/deconstruction.md'], related: ['travail'],
    }),
    rule(C, {
      id: 'lissage', title: 'Lisser les sols et les murs',
      text: 'Lisser un sol rocheux demande {floor} tics de travail du jeu de base, un mur {wall}. Un mur lissé gagne en beauté selon sa roche.',
      values: [
        code('floor', 'Travail pour un sol', SMOOTH_FLOOR_CORE_WORK_281, sim('smooth-floor-281.ts', 'SMOOTH_FLOOR_CORE_WORK_281')),
        code('wall', 'Travail pour un mur', SMOOTH_WALL_CORE_WORK_367, sim('smooth-wall-367.ts', 'SMOOTH_WALL_CORE_WORK_367')),
      ],
      tables: [table('murs-lisses', 'Beauté des murs', ['Roche', 'Brut', 'Lissé'],
        Object.entries(SMOOTHED_WALL_BEAUTY_367).map(([stone, beauty]) => [stone, ROUGH_ROCK_BEAUTY_373[stone as keyof typeof ROUGH_ROCK_BEAUTY_373], beauty]), sim('smooth-wall-367.ts', 'SMOOTHED_WALL_BEAUTY_367'))],
      fidelity: 'core', notes: ['docs/gameplay/smooth-floors-v458.md', 'docs/gameplay/smooth-walls-v367.md', 'docs/gameplay/rock-beauty-v373.md'], related: ['beaute'],
    }),
    rule(C, {
      id: 'beaute', title: 'Beauté des sols et des saletés',
      text: 'La beauté perçue d’une pièce additionne celle des sols, des meubles et des saletés. Le tableau donne les sols et saletés les plus marquants.',
      tables: [
        table('beaute-sols', 'Sols', ['Sol', 'Beauté'], Object.entries(FLOOR_BEAUTY).filter(([, b]) => b !== 0).map(([id, b]) => [(FLOOR_DEFINITIONS as Readonly<Record<string, { label: string }>>)[id]?.label ?? id, b]), sim('room-beauty.ts', 'FLOOR_BEAUTY')),
        table('beaute-salete', 'Saletés', ['Saleté', 'Beauté'], Object.entries(FILTH_BEAUTY).map(([id, b]) => [id, b]), sim('room-beauty.ts', 'FILTH_BEAUTY')),
      ],
      fidelity: 'core', notes: ['docs/development/room-quality.md'], related: ['besoins.beaute', 'lissage'],
    }),
    rule(C, {
      id: 'roles-pieces', title: 'Rôle d’une pièce',
      text: 'Chaque pièce fermée prend le rôle qui a la meilleure note. Un lit l’emporte sur tous les meubles : un seul lit, ou plusieurs lits tous occupés par un même groupe d’amoureux, font une chambre ({bedroom}) ; sinon chaque lit ordinaire compte {barracks} pour un dortoir. Un lit médical fait un hôpital ({hospital}), sauf s’il partage la pièce avec un lit ordinaire. Les lits de prisonniers font une cellule ou, à deux ou plus, un dortoir de prison ; un lit de prisonnier mêlé à d’autres lits annule ces rôles. Sans rôle, c’est une simple pièce. Le rôle décide des souvenirs de sommeil, de la vitesse des établis et des œuvres que chacun peut contempler.',
      values: [
        code('bedroom', 'Chambre', BED_ROLE_SCORE.bedroom, sim('room-role.ts', 'BED_ROLE_SCORE')),
        code('barracks', 'Dortoir, par lit ordinaire', BED_ROLE_SCORE.barracks, sim('room-role.ts', 'BED_ROLE_SCORE')),
        code('hospital', 'Hôpital', BED_ROLE_SCORE.hospital, sim('room-role.ts', 'BED_ROLE_SCORE')),
      ],
      tables: [table('notes-roles', 'Note par meuble', ['Rôle', 'Note'], Object.entries(ROOM_ROLE_SCORE).map(([role, score]) => [ROOM_ROLE_LABEL[role as keyof typeof ROOM_ROLE_SCORE], score]), sim('room-role.ts', 'ROOM_ROLE_SCORE'))],
      fidelity: 'core', notes: ['docs/development/roles-pieces-20261222.md'], related: ['beaute'],
    }),
    rule(C, {
      id: 'zone-domestique', title: 'Extension automatique de la zone domestique',
      text: 'Tant que le réglage d’extension automatique est actif (il l’est par défaut ; bouton de la colonne de vue, en bas à droite), chaque cadre de construction et chaque bâtiment du joueur qui apparaît (construction terminée, emplacement posé, meuble réinstallé, mur lissé, bâtiment revendiqué) ajoute à la zone domestique un rectangle qui le déborde de {border} cases de chaque côté. Chaque case ajoutée à une zone de stockage ou de culture y ajoute le carré de {zone} cases de côté centré sur elle. Le conduit enterré, les pièges et les tombes n’étendent pas la zone, leurs cadres si. La zone n’est jamais réduite d’elle-même. Réparations, nettoyage, lutte contre le feu et entretien des pannes travaillent dans cette zone ; un objet lâché ou un cadavre posé hors d’elle est interdit.',
      values: [
        code('border', 'Bordure autour d’un bâtiment', HOME_BORDER_578, sim('auto-home-578.ts', 'BORDER'), 'cases'),
        code('zone', 'Côté du carré autour d’une case de zone', 2 * HOME_BORDER_578 + 1, sim('auto-home-578.ts', 'homeCellsAroundZoneCells578'), 'cases'),
      ],
      sources: [sim('auto-home-578.ts', 'expandsHomeArea578')],
      fidelity: 'core', fidelityNote: 'AutoHomeAreaMaker du jeu de base, depuis le schéma 578 ; rien n’est ajouté rétroactivement autour des bâtiments d’une partie plus ancienne.',
      notes: ['docs/development/zone-domestique-auto-578-20261211.md'], related: ['combat.lacher', 'deplacement.zones'],
    }),
    rule(C, {
      id: 'reconstruction', title: 'Reconstruction automatique',
      text: 'Le réglage de reconstruction automatique, inactif par défaut (bouton de la colonne de vue, en bas à droite), repose un plan identique (même construction, même matériau, même orientation) chaque fois qu’un bâtiment, un chantier commencé ou un pont de la colonie est détruit dans la zone domestique, par un combat, un feu ou un effondrement. Le plan ne se pose que si la recherche est acquise et si la place est libre. Une étagère reconstruite garde ses réglages de stockage. Une déconstruction voulue ne laisse aucun plan.',
      sources: [sim('auto-rebuild-656.ts', 'rebuildDestroyed656')],
      fidelity: 'core', fidelityNote: 'PlaySettings.autoRebuild et ThingUtility.CheckAutoRebuildOnDestroyed du jeu de base, depuis le schéma 656. Comme dans le jeu de base, les factures d’un poste détruit ne reviennent pas.',
      notes: ['docs/development/gestion-colonie-656-20261222.md'], related: ['zone-domestique', 'demolition'],
    }),
    rule(C, {
      id: 'noms', title: 'Nommer la colonie, les zones et les factures',
      text: 'Après {age} jours, dès que la colonie compte au moins deux colons et qu’aucun ennemi n’est présent, un colon propose de nommer la faction et la colonie. La fenêtre met le jeu en pause et ne se ferme qu’une fois les noms acceptés ({colony} caractères au plus). Une zone de stockage ou de culture prend un nom unique de {label} caractères au plus ; une facture prend le nom voulu. Une zone sans nom garde son numéro.',
      values: [
        code('age', 'Âge de la colonie', NAMING_AGE_657 / TICKS_PER_DAY, sim('names-657.ts', 'NAMING_AGE_657'), 'jours'),
        code('colony', 'Longueur d’un nom de colonie', COLONY_NAME_LIMIT_657, sim('names-657.ts', 'COLONY_NAME_LIMIT_657'), 'caractères'),
        code('label', 'Longueur d’un nom de zone', LABEL_LIMIT_657, sim('names-657.ts', 'LABEL_LIMIT_657'), 'caractères'),
      ],
      sources: [sim('names-657.ts', 'namingDue657'), sim('names-657.ts', 'applyNameCommand657')],
      fidelity: 'core', fidelityNote: 'NamePlayerFactionAndSettlementUtility, Dialog_GiveName et Dialog_Rename du jeu de base. Elsewhere permet en plus de renommer la faction et la colonie depuis l’onglet Monde ; une ancienne partie sans nom n’est pas interrompue.',
      notes: ['docs/development/noms-tableaux-657-20261222.md'], related: ['zone-domestique'],
    }),
    rule(C, {
      id: 'superpositions', title: 'Fertilité, solidité du sol et température sur la carte',
      text: 'Trois boutons de la colonne de vue colorent les cases connues, avec une opacité de {opacity}. La fertilité ne montre que les sols cultivables, du jaune au vert. La solidité laisse sans couleur le sol qui porte tout bâtiment et signale en jaune, orange ou rouge celui qui porte moins. La température suit l’échelle du tableau, dedans comme dehors.',
      values: [code('opacity', 'Opacité', MAP_DATA_OPACITY_657, { file: 'src/ui/map-data-overlay-657.ts', symbol: 'MAP_DATA_OPACITY_657' })],
      tables: [table('temperature-couleurs', 'Échelle de température', ['Température (°C)', 'Rouge', 'Vert', 'Bleu'], TEMPERATURE_COLORS_657.map(([celsius, color]) => [celsius, ...color]), { file: 'src/ui/map-data-overlay-657.ts', symbol: 'TEMPERATURE_COLORS_657' })],
      sources: [{ file: 'src/ui/map-data-overlay-657.ts', symbol: 'mapDataOverlayPixels657' }],
      fidelity: 'core', fidelityNote: 'PlaySettings, FertilityGrid, TerrainGrid et MapTemperature du jeu de base.',
      notes: ['docs/development/noms-tableaux-657-20261222.md'], related: ['deplacement.terrains'],
    }),
  ],
};

const P = 'plantes';
export const PLANTS_DOMAIN: RuleDomain = {
  id: P, label: 'Plantes, cultures et flore sauvage', coverage: 'partial',
  missing: ['Rendement de récolte par niveau', 'Repousse sauvage en détail', 'Gel et arbres sans feuilles'],
  summary: 'Croissance selon la lumière, la température et la fertilité ; récoltes, maladie des cultures, flore sauvage et coupe automatique.',
  rules: [
    rule(P, {
      id: 'croissance', title: 'Croissance',
      text: 'Une plante pousse de jour, proportionnellement à la lumière, à la température et à la fertilité du sol pondérée par sa sensibilité. La température donne un facteur nul sous zéro, qui monte jusqu’à un à {warm} °C, reste plein jusqu’à {hot} °C puis retombe à zéro à {max} °C. On ne sème qu’entre zéro et {max} °C. Une récolte est possible dès {harvest} de croissance.',
      formula: 'gain par tic = lumière × facteur de température × (un − sensibilité + fertilité × sensibilité) ÷ (jours de croissance × tics par jour)',
      values: [
        pinned('warm', 'Pleine croissance dès', 6, sim('plants.ts', 'plantTemperatureFactor'), 'temperature < 6 ? clamp(temperature / 6)'),
        pinned('hot', 'Pleine croissance jusqu’à', 42, sim('plants.ts', 'plantTemperatureFactor'), 'temperature > 42 ?'),
        pinned('max', 'Température maximale', 58, sim('plants.ts', 'plantTemperatureFactor'), 'clamp((58 - temperature) / 16)'),
        code('harvest', 'Croissance minimale de récolte', `${HARVEST_MIN_GROWTH * 100} %`, sim('plants.ts', 'HARVEST_MIN_GROWTH')),
      ],
      tables: [
        table('cultures', 'Cultures', ['Culture', 'Jours de croissance', 'Fertilité minimale', 'Sensibilité', 'Rendement'],
          Object.values(PLANT_DEFINITIONS).map(p => [p.label, p.growDays, p.minFertility, p.sensitivity, p.yield]), sim('plants.ts', 'PLANT_DEFINITIONS')),
        table('facteur-temperature', 'Facteur de température', ['Température (°C)', 'Facteur'], [-5, 0, 3, 6, 25, 42, 50, 58].map(t => [t, plantTemperatureFactor(t)]), sim('plants.ts', 'plantTemperatureFactor')),
      ],
      fidelity: 'core', notes: ['docs/development/farming.md', 'docs/development/plant-temperature.md'], related: ['flore', 'climat.temperature-exterieure'],
    }),
    rule(P, {
      id: 'hydroponie', title: 'Bacs hydroponiques',
      text: 'Un bac hydroponique a une fertilité de {fertility} et n’accepte que certaines cultures.',
      values: [code('fertility', 'Fertilité', HYDROPONIC_FERTILITY, sim('hydroponics.ts', 'HYDROPONIC_FERTILITY'))],
      fidelity: 'core', notes: ['docs/gameplay/hydroponics-v268.md'], related: ['croissance', 'energie.consommation'],
    }),
    rule(P, {
      id: 'brulure', title: 'Fléau des cultures',
      text: 'Une culture atteinte se propage dans un rayon de {radius} cases une fois sa gravité à {threshold}. Le délai moyen de propagation passe alors de {mtbStart} heures à {mtbEnd} heures à gravité pleine.',
      values: [
        code('radius', 'Rayon', CROP_BLIGHT_RADIUS, sim('plant-blight.ts', 'CROP_BLIGHT_RADIUS'), 'cases'),
        pinned('threshold', 'Gravité de propagation', 0.28, sim('plant-blight.ts', 'advanceCropBlight'), 'state.severity<.28'),
        pinned('mtbStart', 'Délai moyen au début', 16.8, sim('plant-blight.ts', 'advanceCropBlight'), 'mtbHours=16.8+(2.1-16.8)'),
        pinned('mtbEnd', 'Délai moyen à la fin', 2.1, sim('plant-blight.ts', 'advanceCropBlight'), 'mtbHours=16.8+(2.1-16.8)'),
      ],
      fidelity: 'core', notes: ['docs/gameplay/crop-blight-v270.md'], related: ['croissance', 'conteur.divers'],
    }),
    rule(P, {
      id: 'flore', title: 'Flore sauvage',
      text: 'Chaque biome a une densité de plantes et repousse vers son nombre initial en un nombre de jours donné. Chaque espèce y a un poids.',
      tables: [
        table('flore', 'Plantes sauvages', ['Plante', 'Jours de croissance', 'Fertilité minimale', 'Rendement', 'Produit'],
          Object.values(FLORA_DEFINITIONS).map(f => [f.label, f.growDays, f.minFertility, f.yield, f.product ? itemLabel(f.product) : '—']), sim('biome-flora.ts', 'FLORA_DEFINITIONS')),
        table('biomes-flore', 'Flore par biome', ['Biome', 'Densité', 'Repousse (jours)'],
          Object.entries(BIOME_FLORA).map(([id, b]) => [(BIOME_LABELS as Readonly<Record<string, string>>)[id] ?? id, b.plantDensity, b.regrowDays]), sim('biome-flora.ts', 'BIOME_FLORA')),
      ],
      fidelity: 'core', notes: ['docs/development/biomes-flora.md', 'docs/gameplay/forestry-v471.md'], related: ['croissance', 'monde.biomes'],
    }),
    rule(P, {
      id: 'coupe-automatique', title: 'Coupe automatique de l’éolienne et des enclos',
      text: 'Une éolienne dont la coupe automatique est activée examine son couloir de vent, et un enclos sa surface, tous les {interval} tics locaux. Chacun désigne pour la coupe les plantes que son filtre autorise : par défaut, les arbres qui bloquent le vent pour l’éolienne ; les arbres, cactus saguaros, champignons arborescents et souches pour l’enclos. Le filtre se règle parmi les plantes sauvages de la carte et les souches, avec un bouton « Couper maintenant ». Jamais coupées : une plante cultivée (dans une zone de culture réglée sur elle ou dans un bac), une plante qui porte déjà un ordre, et l’ambroisie, la racine de soin et la tinctoria. L’ordre posé est « couper », jeunes pousses comprises.',
      values: [pinned('interval', 'Intervalle d’examen', 200, sim('wind.ts', 'advanceWind'), '(w.tick+s.id)%200!==0', 'tics')],
      sources: [sim('auto-cut-564.ts', 'autoCutDesignates564'), sim('wind-auto-cut-562.ts', 'WIND_BLOCKING_PLANTS_562'), sim('pen-settings-407.ts', 'penCutDefault407')],
      fidelity: 'core', fidelityNote: 'CompAutoCut du jeu de base, depuis les schémas 562 et 564.',
      notes: ['docs/development/coupe-eolienne-562-20261209.md', 'docs/development/repos-animal-coupe-automatique-564-20261209.md'], related: ['croissance', 'energie.production', 'animaux.aires'],
    }),
  ],
};

const A = 'animaux';
const species = sorted(Object.values(ANIMAL_SPECIES), s => s.label);
export const ANIMALS_DOMAIN: RuleDomain = {
  id: A, label: 'Animaux', coverage: 'partial',
  missing: ['Reproduction et gestation par espèce', 'Prédation et chasse sauvage', 'Équilibrage des animaux entre enclos', 'Repos des animaux et sauvetage par un animal dressé'],
  summary: 'Espèces, apprivoisement, dressage et oubli, stérilisation, produits, abattage et animaux enragés.',
  rules: [
    rule(A, {
      id: 'especes', title: 'Espèces',
      text: 'Chaque espèce a une taille, une faim quotidienne, une vitesse et un caractère sauvage qui rend l’apprivoisement plus difficile, demande un dresseur plus compétent et fait oublier plus vite ce qui a été appris.',
      tables: [table('especes', 'Espèces animales', ['Espèce', 'Taille', 'Nourriture par jour', 'Vitesse (cases/s)', 'Sauvagerie', 'Rage si apprivoisement raté', 'Compétence Animaux requise', 'Perte d’apprivoisement tous les (jours)'],
        species.map(s => {
          const id = s.id as AnimalSpeciesId;
          return [s.label, s.bodySize, s.foodPerDay, TICKS_PER_SECOND / s.moveTicks, animalWildness315(id), animalRevengeChances348(id).onTameFail,
            handlingSkill(id), tamenessFades593(id, SCHEMA_VERSION) ? degradationPeriodCore593(id) / CORE_DAY : 'jamais'];
        }), sim('animal-species.ts', 'ANIMAL_SPECIES'))],
      fidelity: 'core', notes: ['docs/development/fauna-diversity.md', 'docs/gameplay/work-animal-fidelity-v315.md'], related: ['apprivoisement', 'deplacement.marche'],
    }),
    rule(A, {
      id: 'apprivoisement', title: 'Apprivoisement et dressage',
      text: 'La chance d’apprivoiser vaut celle du dresseur multipliée par un facteur de sauvagerie (deux fois un moins la sauvagerie) ; il faut au moins la compétence Animaux donnée par le tableau des espèces pour apprivoiser ou dresser. Un dressage compte des étapes : apprivoisement {tameness}, obéissance {obedience}, transport {haul}, une tentative au plus tous les {interval} tics du jeu de base. Le transport exige une taille d’au moins {haulSize}. Un échec d’apprivoisement peut rendre l’animal enragé (colonne du tableau des espèces). Sans leçon d’entretien, un animal apprivoisé perd une étape de ce qu’il a appris à chaque période de dégradation, de {slow} jours pour une sauvagerie nulle à {fast} jours pour une sauvagerie de un ; quand son apprivoisement tombe à zéro, il retourne à l’état sauvage et un message le signale. Les animaux d’enclos et ceux dont la sauvagerie ne dépasse pas {tame} ne perdent rien, et rien ne se perd pendant un voyage en caravane. Chaque offrande de nourriture vaut {ration} fois la nourriture maximale de l’espèce, {rationMax} au plus, arrondie à l’unité de nourriture la plus proche (au moins une). Un animal né ou éclos dans la colonie est entièrement apprivoisé et ne commence à oublier qu’une période entière après sa naissance.',
      values: [
        code('tameness', 'Étapes d’apprivoisement', ANIMAL_TRAINING_STEPS_282.tameness, sim('animal-training-state-282.ts', 'ANIMAL_TRAINING_STEPS_282')),
        code('obedience', 'Étapes d’obéissance', ANIMAL_TRAINING_STEPS_282.obedience, sim('animal-training-state-282.ts', 'ANIMAL_TRAINING_STEPS_282')),
        code('haul', 'Étapes de transport', ANIMAL_TRAINING_STEPS_282.haul, sim('animal-training-state-282.ts', 'ANIMAL_TRAINING_STEPS_282')),
        code('interval', 'Intervalle entre tentatives', ANIMAL_TRAINING_INTERVAL_CORE_282, sim('animal-training-state-282.ts', 'ANIMAL_TRAINING_INTERVAL_CORE_282')),
        code('haulSize', 'Taille minimale pour le transport', ANIMAL_TRAINING_MIN_BODY_SIZE_282.haul, sim('animal-training-state-282.ts', 'ANIMAL_TRAINING_MIN_BODY_SIZE_282')),
        pinned('slow', 'Période de dégradation à sauvagerie nulle', 12, sim('legacy-pets-593.ts', 'degradationPeriodCore593'), 'single(single(single(12)+single(single(-6)', 'jours'),
        pinned('fast', 'Période de dégradation à sauvagerie un', 6, sim('legacy-pets-593.ts', 'degradationPeriodCore593'), 'single(12)+single(single(-6)', 'jours'),
        pinned('tame', 'Sauvagerie sans perte', 0.101, sim('starting-pet-four-tameness-256.ts', 'startingPetFourNoTamenessDecay256'), 'Wildness<=Math.fround(.101)'),
        pinned('ration', 'Part de la nourriture maximale par offrande', 0.15, sim('animal-handling.ts', 'handlingFeedUnits'), 'f(.15)'),
        pinned('rationMax', 'Nourriture maximale d’une offrande', 0.3, sim('animal-handling.ts', 'handlingFeedUnits'), 'f(.3)'),
      ],
      sources: [sim('animal-handling.ts', 'tameChance'), sim('animal-domestic-v256.ts', 'tameWildnessFactor315'), sim('animal-handling.ts', 'handlingSkill'), sim('legacy-pets-593.ts', 'tamenessFades593'), sim('animal-handling.ts', 'advanceTameness')],
      fidelity: 'core', fidelityNote: 'Le renard roux et le lièvre des neiges suivent ces règles depuis le schéma 593. La ration arrondie à l’unité la plus proche et la première échéance d’un petit d’une période entière s’appliquent à toutes les parties ; une offrande déjà commencée garde sa ration arrondie au-dessus.',
      notes: ['docs/gameplay/animal-hauling-v459.md', 'docs/gameplay/manhunter-v348.md', 'docs/development/compagnons-anciens-593-20261213.md', 'docs/development/liens-animaux-20261213.md'], related: ['especes', 'liens'],
    }),
    rule(A, {
      id: 'liens', title: 'Noms et liens',
      text: 'Un animal qui rejoint la colonie sans nom (apprivoisé, acheté, arrivé seul, né ou éclos dans la colonie) reçoit le nom de son espèce suivi du premier numéro libre. Un colon peut se lier à un animal d’une dressabilité au moins intermédiaire : chance de base {tame} quand il l’apprivoise, {training} à chaque leçon réussie (entretien de l’apprivoisement compris), {tend} à chaque soin, et {master} toutes les {interval} tics du jeu de base quand le maître respecté se tient à {radius} cases au plus, en ligne de vue. Chaque autre animal vivant lié à ce colon multiplie la chance par {other}. Un psychopathe ne se lie jamais ; un animal déjà lié à un colon vivant ne se lie pas à un autre. Le lien donne un vrai nom à l’animal qui n’avait qu’un nom numéroté et l’annonce par un message ; il ne change pas le maître. L’animal lié apprend cinq fois plus facilement avec ce colon, et sa mort pèse sur l’humeur du colon.',
      values: [
        code('tame', 'Chance à l’apprivoisement', BOND_CHANCES_606.tame, sim('animal-bonds.ts', 'BOND_CHANCES_606')),
        code('training', 'Chance à une leçon réussie', BOND_CHANCES_606.training, sim('animal-bonds.ts', 'BOND_CHANCES_606')),
        code('tend', 'Chance à un soin', BOND_CHANCES_606.tend, sim('animal-bonds.ts', 'BOND_CHANCES_606')),
        code('master', 'Chance auprès du maître', BOND_CHANCES_606.master, sim('animal-bonds.ts', 'BOND_CHANCES_606')),
        code('interval', 'Intervalle auprès du maître', MASTER_BOND_INTERVAL_606, sim('animal-bonds.ts', 'MASTER_BOND_INTERVAL_606'), 'tics'),
        code('radius', 'Distance au maître', MASTER_BOND_RADIUS_606, sim('animal-bonds.ts', 'MASTER_BOND_RADIUS_606'), 'cases'),
        code('other', 'Facteur par autre lien du colon', OTHER_BOND_FACTOR_606, sim('animal-bonds.ts', 'OTHER_BOND_FACTOR_606')),
      ],
      sources: [sim('animal-bonds.ts', 'tryDevelopBondRelation606'), sim('animal-bonds.ts', 'generateNecessaryName606'), sim('animal-bonds.ts', 'checkRespectedMasterBond606')],
      fidelity: 'core', fidelityNote: 'Le nom tiré au lien vient du lexique d’Elsewhere des animaux de départ, pas des noms du jeu de base. Un animal n’a qu’un lien : lié à un colon vivant parti en caravane, il ne se lie pas à un autre, là où le jeu de base ne refuse que si ce colon est sur une carte.',
      notes: ['docs/development/liens-animaux-20261213.md'], related: ['apprivoisement'],
    }),
    rule(A, {
      id: 'maitre', title: 'Maître et suivi',
      text: 'Un animal qui a appris l’obéissance peut recevoir un maître, choisi dans l’onglet Animaux ou dans sa fiche. Le colon auquel il est lié peut toujours l’être ; un autre doit avoir la compétence Animaux que demande l’espèce. Deux réglages indépendants du maître disent si l’animal le suit quand il est mobilisé et quand il travaille dehors (chasse, apprivoisement, minage). Un animal séparé du colon auquel il est lié se voit dans la colonne Lien.',
      sources: [sim('animal-master-657.ts', 'masterRefusal657'), sim('animal-master-657.ts', 'setAnimalMaster657'), sim('animal-master-follow-407.ts', 'changeAnimalFollow407')],
      fidelity: 'core', fidelityNote: 'TrainableUtility.CanBeMaster et MasterSelectButton, Pawn_PlayerSettings et les colonnes de la table Animals du jeu de base ; appliqué à toutes les parties depuis le lot 657.',
      notes: ['docs/development/noms-tableaux-657-20261222.md'], related: ['liens', 'apprivoisement'],
    }),
    rule(A, {
      id: 'sterilisation', title: 'Stérilisation',
      text: 'Tout animal de la colonie peut être stérilisé, par la colonne « Stériliser » de l’onglet Animaux ou par l’opération de sa fiche Santé. Un médecin de Médecine {skill} au moins opère sur la couche de l’animal : {work} de travail, aucun médicament, ni la propreté de la pièce ni le lit ne comptent. Un animal réglé « sans soins » peut donc être stérilisé. L’animal stérile ne cherche plus de partenaire, n’est plus choisi comme partenaire, ne devient plus gestant, et une femelle pondeuse ne pond plus. Un échec suit la table des autres opérations des animaux.',
      values: [
        code('skill', 'Médecine requise', STERILIZE_MEDICINE_SKILL_556, sim('animal-sterilize-556.ts', 'STERILIZE_MEDICINE_SKILL_556')),
        code('work', 'Travail de l’opération', STERILIZE_WORK_556, sim('animal-sterilize-556.ts', 'STERILIZE_WORK_556'), 'travail'),
      ],
      sources: [sim('animal-sterilize-556.ts', 'animalSterile556')],
      fidelity: 'core', notes: ['docs/development/sterilisation-556-20261208.md'], related: ['produits', 'sante.chirurgie'],
    }),
    rule(A, {
      id: 'produits', title: 'Lait, laine et autres produits',
      text: 'Un animal producteur se remplit pendant un nombre de jours fixe ; un colon le trait ou le tond alors pour une quantité qui dépend de sa compétence Animaux.',
      tables: [
        table('produits', 'Produits animaux', ['Espèce', 'Geste', 'Produit', 'Quantité', 'Tous les (jours)'],
          Object.entries(ANIMAL_PRODUCTS_256).map(([id, p]) => [ANIMAL_SPECIES[id as AnimalSpeciesId]?.label ?? id, p.kind === 'shear' ? 'tonte' : 'traite', itemLabel(p.item), p.quantity, p.days]), sim('animal-products-v256.ts', 'ANIMAL_PRODUCTS_256')),
        table('oeufs', 'Pontes', ['Espèce', 'Tous les (jours)', 'Éclosion (jours)'],
          Object.entries(ANIMAL_EGG_CONTENT_256).map(([id, e]) => [ANIMAL_SPECIES[id as AnimalSpeciesId]?.label ?? id, e.intervalDays, e.hatchDays]), sim('animal-egg-content-v256.ts', 'ANIMAL_EGG_CONTENT_256')),
      ],
      fidelity: 'core', notes: ['docs/development/animal-products.md', 'docs/gameplay/egg-box-v374.md'], related: ['especes'],
    }),
    rule(A, {
      id: 'soins', title: 'Nourrir et abattre',
      text: 'Un animal domestique sans accès à la nourriture est nourri par un colon quand sa jauge passe sous {hunger} de son maximum. L’abattage prend {slaughter} tics locaux.',
      values: [
        code('hunger', 'Seuil de nourrissage', ANIMAL_FEED_HUNGER, sim('animal-feeding-rules.ts', 'ANIMAL_FEED_HUNGER')),
        code('slaughter', 'Durée de l’abattage', SLAUGHTER_WORK_TICKS, sim('animal-slaughter.ts', 'SLAUGHTER_WORK_TICKS'), 'tics'),
      ],
      fidelity: 'adaptation', fidelityNote: 'Abattage en dix-huit tics locaux pour les cent quatre-vingts du jeu de base.',
      notes: ['docs/gameplay/animal-feeding-v279.md', 'docs/gameplay/slaughter-v309.md', 'docs/gameplay/auto-slaughter-v318.md'], related: ['especes'],
    }),
    rule(A, {
      id: 'aires', title: 'Aires des animaux',
      text: 'Chaque animal peut être limité à une zone autorisée de sa carte, comme un colon.',
      sources: [sim('animal-area-policy-287.ts', 'supportsAnimalAreas287')],
      fidelity: 'core', notes: ['docs/gameplay/animal-areas-v465.md'], related: ['deplacement.zones'],
    }),
    rule(A, {
      id: 'ordres-rectangle', title: 'Chasser, apprivoiser et abattre au rectangle',
      text: 'Les outils Chasser, Apprivoiser et Abattre un animal de la palette Ordres désignent tous les animaux connus du rectangle qui acceptent l’ordre : les animaux sauvages pour la chasse, les animaux sauvages apprivoisables et les personnes sauvages pour l’apprivoisement, les animaux de la colonie pour l’abattage. Chasser et apprivoiser se remplacent, abattre et relâcher aussi. Annuler retire ces ordres comme les autres. Une espèce dont la chance d’attaquer atteint {warning} donne un avertissement au moment de l’ordre, une fois par espèce. Seul un colon armé à distance part chasser, avec une arme qui blesse et dont le projectile n’explose pas.',
      values: [
        code('warning', 'Seuil d’avertissement', REVENGE_WARNING_CHANCE, sim('animal-area-orders.ts', 'REVENGE_WARNING_CHANCE')),
      ],
      sources: [sim('animal-area-orders.ts', 'applyThingArea'), sim('animal-area-orders.ts', 'cancelAnimalOrders'), sim('hunting.ts', 'isHuntingWeapon')],
      fidelity: 'core', fidelityNote: 'Designator_Hunt, Designator_Tame, Designator_Slaughter, Designator_Cancel et WorkGiver_HunterHunt.HasHuntingWeapon du jeu de base.',
      notes: ['docs/development/ordres-rectangle-animaux-20261222.md'], related: ['apprivoisement'],
    }),
    rule(A, {
      id: 'architecte-categories', title: 'Catégories de l’Architecte',
      text: 'Les {count} catégories de construction suivent l’ordre de RimWorld : Structure, Production, Mobilier, Énergie, Sécurité, Divers, Sols, Loisirs, Vaisseau, Température. Chaque catégorie montre d’abord ses ordres (Annuler, Déconstruire, puis Lisser ou Retirer), ensuite ses bâtiments rangés comme dans RimWorld. Un ordre pris depuis une catégorie la laisse ouverte telle quelle.',
      values: [code('count', 'Catégories de construction', BUILD_CATEGORIES.length, { file: 'src/ui/architect-order.ts', symbol: 'BUILD_CATEGORIES' })],
      sources: [{ file: 'src/ui/architect-order.ts', symbol: 'BUILD_CATEGORIES' }, { file: 'src/ui/architect-order.ts', symbol: 'CATEGORY_ORDERS' }],
      fidelity: 'core', fidelityNote: 'DesignationCategories.xml, designationCategory et uiOrder du jeu de base.',
      notes: ['docs/development/architecte-categories-20261222.md'], related: ['ordres-rectangle'],
    }),
    rule(A, {
      id: 'attache', title: 'Poste d’attache de caravane',
      text: 'Un animal d’enclos apprivoisé qui n’est dans aucun enclos fermé et pour qui aucun enclos ne convient est mené au poste d’attache le plus proche de lui (distance en cases, horizontale plus verticale) que le dresseur peut atteindre et utiliser ; l’enclos passe toujours avant. Le dresseur l’attache en {rope} tics, emmène au passage jusqu’à dix animaux à moins de {gather} cases qui vont au même poste, marche jusqu’au poste et les y attache dès qu’il en est à {arrival} cases. Un animal attaché erre à moins de {wander} cases de son point d’attache, avec des pauses de {waitMin} à {waitMax} tics, ne mange qu’à moins de {need} cases et ne cherche pas de lit. Un animal attaché à un point qui n’est pas un poste d’attache (le lieu de rendez-vous d’une caravane annulée), sans enclos ni poste pour lui, est détaché en {rope} tics. La corde casse si l’animal meurt, tombe à terre, brûle ou devient enragé, si un dresseur le reprend ou si une caravane le rassemble ; le retrait du poste le détache.',
      values: [
        code('rope', 'Travail d’attache ou de détache', ROPE_WORK_TICKS377, sim('animal-leading-377.ts', 'ROPE_WORK_TICKS377'), 'tics'),
        pinned('gather', 'Rayon de rassemblement', 10, sim('hitching-643.ts', 'processHitching643'), '<=100', 'cases'),
        code('arrival', 'Arrivée au poste', HITCH_ARRIVAL_RADIUS643, sim('hitching-state-643.ts', 'HITCH_ARRIVAL_RADIUS643'), 'cases'),
        code('wander', 'Rayon d’errance attaché', ROPED_WANDER_RADIUS643, sim('hitching-state-643.ts', 'ROPED_WANDER_RADIUS643'), 'cases'),
        code('waitMin', 'Pause minimale', ROPED_WANDER_WAIT_MIN643, sim('hitching-state-643.ts', 'ROPED_WANDER_WAIT_MIN643'), 'tics'),
        code('waitMax', 'Pause maximale', ROPED_WANDER_WAIT_MAX643, sim('hitching-state-643.ts', 'ROPED_WANDER_WAIT_MAX643'), 'tics'),
        code('need', 'Rayon des besoins attaché', ROPED_NEED_RADIUS643, sim('hitching-state-643.ts', 'ROPED_NEED_RADIUS643'), 'cases'),
      ],
      sources: [sim('hitching-643.ts', 'hitchingPostFor643'), sim('hitching-643.ts', 'processUnrope643'), sim('hitching-643.ts', 'reconcileRopes643')],
      fidelity: 'core', fidelityNote: 'WorkGiver_TakeToPen, JobDriver_RopeRoamerToHitchingPost, JobDriver_Unrope, Pawn_RopeTracker et JobGiver_WanderRoped du jeu de base, schéma 643. Écarts : l’arrivée ne vérifie pas le district ; le poste n’affiche ni l’épingle ni la corde de l’animal attaché.',
      notes: ['docs/development/attache-animaux-643-20261219.md'], related: ['aires'],
    }),
    rule(A, {
      id: 'predateurs-humains', title: 'Prédateurs qui chassent les humains',
      text: 'Un prédateur affamé choisit sa proie parmi les animaux et, sauf si la difficulté l’interdit (paisible, bâtisseur), parmi les humains de la carte : colons, prisonniers, visiteurs et pillards. Une proie convient si sa taille ne dépasse pas la taille de proie maximale de l’espèce et, tant qu’elle est debout, si sa puissance de combat est au plus le double de celle du prédateur et si puissance × santé × taille reste inférieure à celle du prédateur ; un prédateur à moins de {weak} de santé ne prend que des proies à terre. Un humain a la puissance de son type de pillard, sinon {power}. Le prédateur prend la proie de meilleur score : moins la distance, moins {factor} × santé² × (puissance de la proie / puissance du prédateur) × facteur d’âge, la santé d’une proie à terre comptant au plus {downed}, et {malus} de moins pour un humain. Quand la proie est un colon à moins de {radius} cases, une lettre de menace avertit le joueur (un message pour un animal de la colonie), au plus une fois par chasse et toutes les {interval} tics pour un même prédateur ; le premier coup porté donne le message « attaqué par un prédateur » et ne surprend pas un colon. Le prédateur tue sa proie puis mange son cadavre.',
      values: [
        code('power', 'Puissance de combat d’un humain', BASE_HUMAN_COMBAT_POWER_648, sim('wildlife-predation.ts', 'BASE_HUMAN_COMBAT_POWER_648')),
        code('malus', 'Malus de score d’un humain', HUMANLIKE_PREY_MALUS_648, sim('wildlife-predation.ts', 'HUMANLIKE_PREY_MALUS_648')),
        code('radius', 'Portée de l’avertissement', PREDATOR_WARNING_RADIUS_648, sim('predator-notices-648.ts', 'PREDATOR_WARNING_RADIUS_648'), 'cases'),
        code('interval', 'Intervalle des avertissements', PREDATOR_WARNING_INTERVAL_CORE_648, sim('predator-notices-648.ts', 'PREDATOR_WARNING_INTERVAL_CORE_648'), 'tics'),
        pinned('weak', 'Santé d’un prédateur affaibli', '25 %', sim('wildlife-predation.ts', 'acceptableHumanPrey648'), 'health<.25&&!downed'),
        pinned('factor', 'Facteur de santé du score', 56, sim('wildlife-predation.ts', 'humanPreyScore648'), '-56*health*health'),
        pinned('downed', 'Santé plafonnée d’une proie à terre', '0,2', sim('wildlife-predation.ts', 'humanPreyScore648'), "prey.state==='downed'?.2:1"),
      ],
      sources: [sim('wildlife-predation.ts', 'acceptableHumanPrey648'), sim('wildlife-predation.ts', 'humanPreyScore648'), sim('predator-notices-648.ts', 'warnPlayerOfPredator648')],
      fidelity: 'core', fidelityNote: 'FoodUtility.BestPawnToHuntForPredator, IsAcceptablePreyFor, GetPreyScoreFor et JobDriver_PredatorHunt du jeu de base, schéma 648. Écarts : les colons ne tiennent pas encore un prédateur en chasse pour hostile (GenHostility.IsPredatorHostileTo) ; la recherche couvre toute la carte et non les seules régions voisines ; le malus de 17 d’un animal protégé par une clôture manque.',
      notes: ['docs/development/predateurs-enclos-648-20261219.md'],
    }),
    rule(A, {
      id: 'errance', title: 'Errance des animaux d’enclos',
      text: 'Un animal d’enclos de la colonie qui peut atteindre le bord de la carte (les clôtures et les portes l’arrêtent, pas les chatières) tente sa chance au plus une fois toutes les {check} tics : il part en errance avec la probabilité d’un événement de durée moyenne « jours d’errance » de son espèce sur une heure (deux jours pour le muffalo, cinq pour le mouton). Jamais avant le tic {grace} de la partie (cinquième jour), jamais hors de la colonie, attaché, mené par un dresseur ou dans une caravane en formation, ni moins de {cooldown} tics après une errance ou son apprivoisement. Un message prévient le joueur et une alerte liste les animaux en errance. L’animal choisit une case de sortie au hasard sur un bord ({tries} essais), se promène une fois sur deux autour de lui (rayon {anywhere}) et sinon autour de cette sortie (rayon {wander}), avec des pauses de {waitMin} à {waitMax} tics ; s’il a faim d’urgence ou est très fatigué, il mange ou dort d’abord. Arrivé à {wander} cases de la sortie, il attend {edgeMin} à {edgeMax} tics, puis quitte la carte, au plus tard {max} tics après le début de l’errance ; il est alors perdu pour la colonie. Un dresseur qui lui passe la corde met fin à l’errance : le travail « ramener les animaux errants à l’enclos » (priorité {giver}) passe avant « mener à l’enclos » ({takeToPen}).',
      values: [
        code('check', 'Intervalle des tentatives', ROAM_CHECK_CORE_648, sim('roaming-648.ts', 'ROAM_CHECK_CORE_648'), 'tics'),
        code('grace', 'Début possible', ROAM_GRACE_CORE_648, sim('roaming-648.ts', 'ROAM_GRACE_CORE_648'), 'tics'),
        code('cooldown', 'Délai entre deux errances', ROAM_COOLDOWN_CORE_648, sim('roaming-648.ts', 'ROAM_COOLDOWN_CORE_648'), 'tics'),
        pinned('tries', 'Essais de case de sortie', 40, sim('roaming-648.ts', 'findRoamExit648'), 'EXIT_SPOT_TRIES=40', 'essais'),
        code('anywhere', 'Rayon de promenade', ROAM_ANYWHERE_RADIUS_648, sim('roaming-648.ts', 'ROAM_ANYWHERE_RADIUS_648'), 'cases'),
        code('wander', 'Rayon autour de la sortie', ROAM_WANDER_RADIUS_648, sim('roaming-648.ts', 'ROAM_WANDER_RADIUS_648'), 'cases'),
        code('waitMin', 'Pause minimale', ROAM_WAIT_MIN_648, sim('roaming-648.ts', 'ROAM_WAIT_MIN_648'), 'tics'),
        code('waitMax', 'Pause maximale', ROAM_WAIT_MAX_648, sim('roaming-648.ts', 'ROAM_WAIT_MAX_648'), 'tics'),
        code('edgeMin', 'Attente au bord minimale', ROAM_EDGE_WAIT_MIN_648, sim('roaming-648.ts', 'ROAM_EDGE_WAIT_MIN_648'), 'tics'),
        code('edgeMax', 'Attente au bord maximale', ROAM_EDGE_WAIT_MAX_648, sim('roaming-648.ts', 'ROAM_EDGE_WAIT_MAX_648'), 'tics'),
        code('max', 'Durée maximale avant le départ', ROAM_MAX_CORE_648, sim('roaming-648.ts', 'ROAM_MAX_CORE_648'), 'tics'),
        pinned('takeToPen', 'Priorité de « mener à l’enclos »', 130, sim('work-givers-rimworld.ts', 'RIM_WORK_GIVER_TABLE'), "['TakeToPen','Handling',130,false]"),
        pinned('giver', 'Priorité du travail de retour', 160, sim('work-givers-rimworld.ts', 'RIM_WORK_GIVER_TABLE'), "['TakeRoamingAnimalsToPen','Handling',160,false]"),
      ],
      sources: [sim('roaming-648.ts', 'tryStartRoaming648'), sim('roaming-648.ts', 'processRoaming648'), sim('animal-leading.ts', 'leadingProposal')],
      fidelity: 'core', fidelityNote: 'ThinkNode_ChancePerDay_Roam, MentalStateWorker_Roaming, MentalState_Roaming, JobGiver_WanderNearRoamingExit, RCellFinder.TryFindRandomExitSpot et WorkGiver_TakeRoamingAnimalsToPen du jeu de base, schéma 648. Écarts : la case de sortie est revérifiée toutes les heures et non à chaque tic ; l’animal garde sa zone autorisée et son pas ordinaire ; sans enclos fermé, il n’est pas mené à un enclos ouvert.',
      notes: ['docs/development/predateurs-enclos-648-20261219.md'], related: ['attache', 'aires'],
    }),
    rule(A, {
      id: 'departs-saison', title: 'Départ des animaux sauvages',
      text: 'Un animal sauvage quitte la carte quand il meurt de faim sans rien trouver, et aussi de lui-même dans trois cas : la saison ne convient plus à son espèce (température moyenne de la saison hors de sa plage de confort), l’air du dehors sort de cette plage de plus de {margin} degrés, ou par hasard, une fois toutes les {mtb} heures en moyenne. Cette décision passe avant la faim et le sommeil. Il marche vers une case de sortie tirée au hasard sur le bord ; il court quand la température le chasse. Aucun message ne l’annonce, et l’animal n’est plus sur la carte. Les espèces qui arrivent pour repeupler la carte sont choisies parmi celles que la saison supporte. Les bêtes de la colonie, les insectes, les troupeaux en migration et les bêtes de somme des marchands ne sont pas concernés.',
      values: [
        code('margin', 'Écart toléré autour du confort', SAFE_TEMPERATURE_MARGIN, sim('wildlife-leaving.ts', 'SAFE_TEMPERATURE_MARGIN'), '°C'),
        code('mtb', 'Durée moyenne avant un départ au hasard', WILD_LEAVE_MTB_HOURS, sim('wildlife-leaving.ts', 'WILD_LEAVE_MTB_HOURS'), 'heures'),
      ],
      sources: [sim('wildlife-leaving.ts', 'wildLeaveCause'), sim('wildlife-leaving.ts', 'randomExitPath'), sim('wildlife.ts', 'advanceWildlife')],
      fidelity: 'core', fidelityNote: 'ThinkNode_ConditionalAnimalWrongSeason, ThinkNode_ConditionalDangerousTemperature, JobGiver_ExitMapRandom et l’ordre de l’arbre Animal.xml du jeu de base.',
      notes: ['docs/development/nature-enclos-20261222.md'], related: ['errance'],
    }),
    rule(A, {
      id: 'equilibre-enclos', title: 'Répartition entre les enclos',
      text: 'Quand la colonie a plusieurs enclos fermés qui acceptent une espèce, les dresseurs déplacent les bêtes à la corde vers le moins chargé. La charge d’un enclos est la somme des tailles corporelles divisée par le nombre de cases ; un autre enclos est préféré si sa charge, augmentée de {tolerance}, reste inférieure à celle de l’enclos actuel sans la bête. Ce travail passe après les autres travaux d’enclos (priorité {rebalance}). Un animal à relâcher n’est jamais déplacé. En route, un dresseur n’ajoute à sa corde que des bêtes qui doivent aller au même enclos.',
      values: [
        code('tolerance', 'Écart toléré entre deux enclos', PEN_DENSITY_TOLERANCE, sim('pen-balance.ts', 'PEN_DENSITY_TOLERANCE')),
        pinned('rebalance', 'Priorité du rééquilibrage', 60, sim('work-givers-rimworld.ts', 'RIM_WORK_GIVER_TABLE'), "['RebalanceAnimalsInPens','Handling',60,false]"),
      ],
      sources: [sim('pen-balance.ts', 'balancedPen'), sim('animal-leading.ts', 'rebalanceProposal')],
      fidelity: 'core', fidelityNote: 'AnimalPenBalanceCalculator, AnimalPenUtility.GetPenAnimalShouldBeTakenTo et WorkGiver_RebalanceAnimalsInPens du jeu de base.',
      notes: ['docs/development/nature-enclos-20261222.md'], related: ['errance', 'nourriture-enclos'],
    }),
    rule(A, {
      id: 'nourriture-enclos', title: 'Brouter et nourriture d’un enclos',
      text: 'Un animal ne broute une plante qu’une fois mûre à {ripe} (un arbre à tout âge, pour les espèces qui en mangent), sans feuilles tombées ni neige au-dessus. Une bouchée rend croissance × valeur nutritive ; une plante qu’on peut semer perd encore en valeur quand elle est jeune, une plante sauvage garde au moins la moitié. Le marqueur d’un enclos fermé affiche ce qui repousse par jour, ce que mangent les bêtes, la réserve posée au sol et le nombre de jours qu’elle durera. La repousse additionne, pour chaque case fertile et chaque plante sauvage du milieu, la nutrition d’une plante mûre divisée par son temps de retour et de croissance, avec la température et la lumière moyennes du jour, puis retire une marge (facteur {under}).',
      values: [
        code('ripe', 'Maturité pour brouter', HARVEST_MIN_GROWTH, sim('plants.ts', 'HARVEST_MIN_GROWTH')),
        code('under', 'Facteur de prudence', PASTURE_UNDERESTIMATE, sim('pen-food.ts', 'PASTURE_UNDERESTIMATE')),
      ],
      sources: [sim('wildlife-food.ts', 'grazeablePlant'), sim('biome-flora.ts', 'plantNutrition'), sim('pen-food.ts', 'penFood')],
      fidelity: 'core', fidelityNote: 'Plant.IngestibleNow, PlantUtility.NutritionFactorFromGrowth, PenFoodCalculator et SimplifiedPastureNutritionSimulator du jeu de base. Différence d’affichage : la capacité est donnée pour toutes les espèces d’enclos au lieu d’une liste à compléter.',
      notes: ['docs/development/nature-enclos-20261222.md'], related: ['equilibre-enclos'],
    }),
  ],
};

const F = 'nourriture';
const meals = Object.entries(PRODUCTION_RECIPES).filter(([, r]) => r.work === 'cook');
export const FOOD_DOMAIN: RuleDomain = {
  id: F, label: 'Nourriture, cuisine et nutrition', coverage: 'partial',
  missing: ['Ingrédients exacts de chaque recette', 'Politiques alimentaires', 'Équarrissage et rendement en viande', 'Choix du meilleur aliment en détail'],
  summary: 'Valeur nutritive des aliments, recettes de cuisine, intoxications, pourriture, cadavres et nourriture interdite.',
  rules: [
    rule(F, {
      id: 'manger', title: 'Manger',
      text: 'Un repas prend {ingest} tics locaux. Manger sans table donne une pensée négative (voir les souvenirs de repas). La nutrition d’un aliment s’ajoute à la jauge de faim.',
      values: [
        code('ingest', 'Durée d’un repas', INGEST_TICKS, sim('eating.ts', 'INGEST_TICKS'), 'tics'),
      ],
      tables: [table('aliments', 'Valeur nutritive (sur cent points de faim)', ['Aliment', 'Nutrition'],
        sorted(Object.values(ITEM_DEFINITIONS).filter(i => i.nutrition > 0), i => i.label).map(i => [i.label, i.nutrition]), sim('items.ts', 'ITEM_DEFINITIONS'))],
      fidelity: 'core', notes: ['docs/development/food-items.md', 'docs/development/dining.md'], related: ['besoins.nourriture', 'humeur.pensees'],
    }),
    rule(F, {
      id: 'recettes', title: 'Recettes de cuisine',
      text: 'Chaque recette demande des unités d’ingrédients et un temps de travail à un poste de cuisine.',
      tables: [table('recettes', 'Recettes de cuisine', ['Recette', 'Poste', 'Unités d’ingrédients', 'Travail (tics)', 'Produits'],
        meals.map(([, r]) => [r.label, r.station, r.units, r.workTicks, r.outputUnits]), sim('production-recipes.ts', 'PRODUCTION_RECIPES'))],
      fidelity: 'core', notes: ['docs/development/cooking.md', 'docs/gameplay/pemmican-v389.md', 'docs/gameplay/nutrient-paste-v282.md'], related: ['intoxication'],
    }),
    rule(F, {
      id: 'intoxication', title: 'Intoxication alimentaire',
      text: 'À la fin d’un plat, la propreté de la cuisine est tirée d’abord : la chance vaut moins deux moins la propreté, divisé par soixante, au plus {roomMax}, et {outdoor} dehors. Puis la compétence du cuisinier : de {cook0} au niveau zéro à {cook9} dès le niveau neuf. Manger cru ajoute {raw}.',
      values: [
        code('roomMax', 'Chance maximale due à la pièce', roomFoodPoisonChance(-100), sim('food-poisoning.ts', 'roomFoodPoisonChance')),
        code('outdoor', 'Chance dehors', roomFoodPoisonChance(null), sim('food-poisoning.ts', 'roomFoodPoisonChance')),
        code('cook0', 'Cuisinier niveau zéro', cookFoodPoisonChance(0), sim('food-poisoning.ts', 'cookFoodPoisonChance')),
        code('cook9', 'Cuisinier niveau neuf et plus', cookFoodPoisonChance(9), sim('food-poisoning.ts', 'cookFoodPoisonChance')),
        code('raw', 'Aliment cru', rawFoodPoisonChance('rice'), sim('food-poisoning.ts', 'rawFoodPoisonChance')),
      ],
      tables: [table('cuisinier', 'Chance d’intoxication selon le cuisinier', ['Niveau', 'Chance'], Array.from({ length: 11 }, (_, level) => [level, cookFoodPoisonChance(level)]), sim('food-poisoning.ts', 'cookFoodPoisonChance'))],
      fidelity: 'core', notes: ['docs/development/food-poisoning.md'], related: ['sante.intoxication', 'recettes'],
    }),
    rule(F, {
      id: 'pourriture', title: 'Pourriture',
      text: 'Un aliment pourrit à une vitesse égale à la température divisée par dix, entre zéro et un : rien sous zéro degré, pleine vitesse dès {full} °C. Il se gâte après le nombre de jours du tableau à pleine vitesse.',
      values: [pinned('full', 'Pleine vitesse dès', 10, sim('food-preservation.ts', 'rotRateAtTemperature'), 'temperature / 10')],
      tables: [table('pourriture', 'Jours avant pourriture', ['Objet', 'Jours'],
        sorted(Object.entries(ROT_DAYS).map(([id, d]) => [itemLabel(id as ItemId), d] as [string, number]), r => r[0]), sim('food-preservation.ts', 'ROT_DAYS'))],
      fidelity: 'core', notes: ['docs/development/food-preservation.md', 'docs/gameplay/deterioration-v396.md'], related: ['manger', 'climat.temperature-exterieure'],
    }),
    rule(F, {
      id: 'cadavres', title: 'Manger un cadavre en dernier recours',
      text: 'Un cadavre de chair, animal ou humain, est une nourriture de dernier recours, et seulement tant qu’il est frais. Une personne n’en mange que si sa faim est à zéro et que sa malnutrition dépasse {malnutrition} : elle en mange une partie extérieure après l’autre jusqu’à {full} de faim (manger le torse fait disparaître tout le corps avec ce qu’il portait). Elle garde le souvenir « A mangé un cadavre » ({mood}) pendant un jour, sauf un Ascète ; un cadavre humain ajoute la pensée de la chair humaine mangée crue, qu’un Cannibale remplace par la sienne. Les animaux qui mangent la chair dévorent aussi les cadavres frais, humains compris, partie par partie. Ce que vaut un cadavre dépend de la taille du corps et des parties naturelles qui lui restent.',
      values: [
        code('malnutrition', 'Gravité de malnutrition requise', CORPSE_MALNUTRITION_568 / MALNUTRITION_UNIT, sim('desperate-corpse-568.ts', 'CORPSE_MALNUTRITION_568')),
        pinned('full', 'Faim visée', 90, sim('desperate-corpse-568.ts', 'desperateCorpseEater568'), 'pawn.hunger>=90'),
        code('mood', 'Souvenir « A mangé un cadavre »', ATE_CORPSE_MOOD_568, sim('desperate-corpse-568.ts', 'ATE_CORPSE_MOOD_568')),
      ],
      sources: [sim('corpse-food-570.ts', 'humanCorpsePartNutrition570')],
      fidelity: 'core', fidelityNote: 'Cadavres d’animaux depuis le schéma 568, cadavres humains depuis le schéma 570, en caravane depuis le schéma 605.',
      notes: ['docs/development/siege-yes-568-20261210.md', 'docs/development/cadavres-humains-570-20261210.md'], related: ['besoins.nourriture', 'commerce.caravanes', 'sante.exposition'],
    }),
    rule(F, {
      id: 'interdits', title: 'Qui respecte la nourriture interdite',
      text: 'Les colons et les animaux de la colonie ne touchent pas à une nourriture interdite. N’en tiennent aucun compte : les prisonniers, les invités de la colonie, les personnes sauvages, les visiteurs et les marchands, toute personne en état mental, un animal de la colonie pris de folie, les bêtes sauvages et les bêtes de bât d’une caravane marchande. Un visiteur ou un marchand mange d’abord ses propres vivres ; une fois ceux-ci épuisés, il mange la nourriture de la colonie quand il a faim, sans politique alimentaire, et seulement tant que son groupe séjourne sur la carte.',
      sources: [sim('captive-food-591.ts', 'captiveIgnoresForbidden591'), sim('corpse-forbid-579.ts', 'animalIgnoresForbiddenFood579'), sim('prison-food.ts', 'selfAllowedFood')],
      fidelity: 'core', fidelityNote: 'Animaux de la colonie depuis le schéma 579, captifs et invités depuis le schéma 591, visiteurs et états mentaux depuis le schéma 594. Les captifs d’Elsewhere vivent sur la carte de la colonie : la condition de carte du foyer n’est pas testée (adaptation).',
      notes: ['docs/development/cadavres-interdits-579-20261211.md', 'docs/development/captifs-naissances-591-20261213.md', 'docs/development/naissances-passages-594-20261213.md'], related: ['manger', 'prisonniers.resistance'],
    }),
  ],
};

