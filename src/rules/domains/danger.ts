import { HEART_ATTACK_CURVE_659, HEART_ATTACK_POPULATION_659 } from '../../sim/age-heart-attack-659.ts';
import { SELF_TEND_CORE_659, SELF_TEND_PAUSE_659 } from '../../sim/self-tend-659.ts';
import { SAFE_MARGIN_659 } from '../../sim/prisoner-dressing-659.ts';
import { MELEE_WEAPON_DPS_659, WEAPON_REACH_659 } from '../../sim/pick-weapon-659.ts';
import { WATER_MAX_RADIUS_659, WATER_START_RADIUS_659 } from '../../sim/jump-in-water-659.ts';
import { FLEE_FIRES_659, FLEE_FIRE_NEAR_659, FLEE_FIRE_RADIUS_659 } from '../../sim/animal-flee-659.ts';
import { AIR_BURN_LEAST_659, AIR_BURN_MARGIN_659 } from '../../sim/air-burn-659.ts';
import { SHRAPNEL_COUNTS_659 } from '../../sim/skyfaller-shrapnel-659.ts';
import type { RuleDomain } from '../rules-types.ts';
import { CRYPTOSLEEP_ENTER_CORE_271 } from '../../sim/cryptosleep-state-271.ts';
import { POD_MASS_GRAMS_409 } from '../../sim/transport-pod-content-409.ts';
import { STRIP_GOODWILL_351 } from '../../sim/strip-state-351.ts';
import { CRAWL_CORE_649 } from '../../sim/crawl-649.ts';
import { CRAWL_SPEED_649 } from '../../sim/crawl-speed-649.ts';
import { MORTAR_MAN_CORE_649 } from '../../sim/mortar-man-649.ts';
import { MORTAR_BARREL_SHOTS_404, MORTAR_COOLDOWN_404, MORTAR_WARMUP_404 } from '../../sim/mortar-shells-404.ts';
import { code, days, pinned, rule, sim, sorted, table } from '../rules-helpers.ts';
import type { Structure } from '../../sim/types.ts';
import { INJURY_RULES, HEAL_INTERVAL } from '../../sim/injury-rules.ts';
import { HUMAN_BODY } from '../../sim/body-definition.ts';
import { PAIN_SHOCK_THRESHOLD_362, WIMP_PAIN_SHOCK_THRESHOLD_362 } from '../../sim/trait-links-362.ts';
import { IMMUNE_DISEASE_DEFINITIONS } from '../../sim/immune-diseases-rules.ts';
import { MEDICAL_CARE, MEDICINES } from '../../sim/medicine-rules.ts';
import { CARE_GROUPS_660 } from '../../sim/medical-defaults-660.ts';
import { SURGERY_WORK } from '../../sim/surgery-rules.ts';
import { INFECTION_DELAY_MIN_CORE, INFECTION_DELAY_MAX_CORE } from '../../sim/infection-rules.ts';
import { ARTIFICIAL_PARTS } from '../../sim/artificial-parts-rules.ts';
import { PROSTHETIC_DEFINITIONS_273 } from '../../sim/prosthetic-content-273.ts';
import { MALNUTRITION_LABELS } from '../../sim/malnutrition.ts';
import { HEAT_LABELS } from '../../sim/heat-severity.ts';
import { isRangedWeaponItem, QUALITY_LABELS, WEAPON_QUALITIES } from '../../sim/equipment-rules.ts';
import { rangedWeaponProfile, shootingAccuracy } from '../../sim/ranged-statistics.ts';
import { meleeDodgeChance, meleeHitChance } from '../../sim/melee-statistics.ts';
import { meleeStunCore318 } from '../../sim/stun.ts';
import { BULLET_STAGGER_CORE_TICKS } from '../../sim/stagger.ts';
import { BATTLE_ENTRY_LIMIT_653, BATTLE_EXIT_CORE_653, BATTLE_KEEP_CORE_653, BATTLE_LIMIT_653 } from '../../sim/battle-log-653.ts';
import { COMPACT_BULLET_MISS_653, COMPACT_FIRE_653, COMPACT_MELEE_MISS_653 } from '../../sim/pawn-log-653.ts';
import { MACE_DEFINITIONS_269 } from '../../sim/mace-content-269.ts';
import { LONGSWORD_DEFINITIONS_270 } from '../../sim/longsword-content-270.ts';
import { APPAREL_MATERIAL_DEFINITIONS } from '../../sim/apparel-definitions.ts';
import { WEATHER } from '../../sim/weather-definitions.ts';
import { CLIMATE_DEFINITIONS } from '../../sim/site-climate.ts';
import { FIRE_COMPLEX_CORE, FIRE_MAX_SIZE, FIRE_MIN_SIZE, FIREFIGHT_ORDER_LIMIT_CORE, fireSpreadInterval } from '../../sim/fire-rules.ts';
import { COLD_SNAP_MAX_OFFSET, COLD_SNAP_COOLDOWN } from '../../sim/cold-snap.ts';
import { VOLCANIC_WINTER_TEMPERATURE310 } from '../../sim/volcanic-winter-state-310.ts';
import { TOXIC_FALLOUT_COOLDOWN_DAYS294, TOXIC_FALLOUT_FIRST_DAY294 } from '../../sim/toxic-fallout-state-294.ts';
import { POWER_OUTPUT, CONNECTION_RANGE, isPowerTrader, powerDemand } from '../../sim/power-rules.ts';
import { DEEP_ROOF_TEMPERATURE } from '../../sim/temperature.ts';
import { SOLAR_MAX_OUTPUT } from '../../sim/solar-rules.ts';
import { WIND_RATED_OUTPUT } from '../../sim/wind-rules.ts';
import { GEOTHERMAL_POWER_WATTS_264 } from '../../sim/geothermal-state-264.ts';
import { BATTERY_CAPACITY, BATTERY_ENERGY_SCALE, BATTERY_LEAK_PER_CORE_TICK } from '../../sim/power-battery.ts';
import { BREAKDOWN_MTB_CORE_TICKS } from '../../sim/breakdowns.ts';
import { SHORT_CIRCUIT_COOLDOWN } from '../../sim/short-circuit.ts';
import { LAY_DOWN_OVERRIDE_CORE_467 } from '../../sim/map-need-cadence-467.ts';
import { ROT_STINK_CORPSE_AMOUNT632, ROT_STINK_DIFFUSION_MIN632, ROT_STINK_HUMAN_FACTOR632, ROT_STINK_MAX632, ROT_STINK_MEAT_AMOUNT632, ROT_STINK_RARE_CORE632 } from '../../sim/rot-stink-632.ts';
import { EXPOSURE_INTERVAL_CORE632, EXPOSURE_RECOVERY632, EXPOSURE_UNIT632, LUNG_ROT_DISAPPEAR_MAX_CORE632, LUNG_ROT_DISAPPEAR_MIN_CORE632, LUNG_ROT_GROWTH_PER_TICK632, LUNG_ROT_MIN_EXPOSURE632, LUNG_ROT_MTB_POINTS632, LUNG_ROT_UNIT632 } from '../../sim/lung-rot-state-632.ts';
import { ROT_STINK_THOUGHTS632 } from '../../sim/rot-stink-thoughts-632.ts';
import { STRUCTURE_DEFINITIONS } from '../../sim/definitions.ts';
import { ITEM_DEFINITIONS } from '../../sim/items.ts';
import { CLOSE_RADIUS, CLOSE_TRIES, DISTANT_TRIES } from '../../sim/raid-trash-581.ts';
import { HEAVY_CHARGE_BLASTER_PROFILE_612, MECH_MINIGUN_PROFILE_612, THUMP_CANNON_PROFILE_612, THUMP_EXPLOSION_612 } from '../../sim/mechanoid-ranged-profile.ts';
import { CENTIPEDE_BLASTER_612, CENTIPEDE_GUNNER_612, TERMITE_612 } from '../../sim/mech-defenders-612.ts';
import { BREACH_GIVE_UP_MIN_614, BREACH_MAX_RANGE_614, BREACH_UPDATE_TICKS_614 } from '../../sim/raid-breach-614.ts';
import { DANGEROUS_ROOM_COST_635, HARMED_FIGHT_RADIUS_635, HARMED_RECENTLY_CORE_635, NATURAL_WALL_EXTRA_635 } from '../../sim/raid-breach-635.ts';
import { NPC_MIN_MINING_SPEED_638, SAPPER_COSTS_638, SAP_EXPIRY_638, SAP_STRUCTURE_DAMAGE_650 } from '../../sim/raid-sapper-638.ts';
import { SAPPER_ESCORT_MELEE_650, SAPPER_ESCORT_RANGED_650, SAPPER_MINING_LEVEL_650, SAPPER_POINTS_FACTOR_650, SAPPER_WEIGHT_650, SAP_GIVE_UP_MIN_650, SAP_GIVE_UP_SPAN_650 } from '../../sim/raid-sappers-650.ts';
import { LOOT_MASS_PER_BODY_650, RAID_LOOT_MAKERS_650, raidLootCurve650 } from '../../sim/raid-loot-650.ts';
import { SIEGE_CORE_644 } from '../../sim/raid-siege-644.ts';
import { RAID_ARRIVAL_333 } from '../../sim/raid-arrival-333.ts';
import { SATISFIED_FRACTION_647, SATISFIED_MIN_DAMAGE_647 } from '../../sim/raid-assault-647.ts';
import { STEAL_CHECK_CORE_647, STEAL_COVER_CORE_647, STEAL_HARM_CORE_647, STEAL_MIN_VALUE_647, STEAL_RADIUS_INITIAL_647, STEAL_RADIUS_ONGOING_647 } from '../../sim/raid-steal-647.ts';
import { PICK_DAMAGE, PICK_TICKS } from '../../sim/mining-rules.ts';
import { MECH_BUTCHER_PRODUCTS } from '../../sim/corpse-market-value.ts';
import { CHEMREACTOR_SPAWN_641, PSYCHIC_EMANATOR_MOOD_641, PSYCHIC_EMANATOR_RADIUS_641, SPECIAL_BUILDINGS_641, VANOMETRIC_GLOW_641 } from '../../sim/special-buildings-data-641.ts';

const itemLabel = (id: string): string => (ITEM_DEFINITIONS as Readonly<Record<string, { label: string }>>)[id]?.label ?? id;
const CORE_DAY = 60000, CORE_HOUR = CORE_DAY / 24;

const H = 'sante';
const diseaseLabels: Readonly<Record<string, string>> = { malaria: 'Malaria', plague: 'Peste', 'sleeping-sickness': 'Maladie du sommeil' };
export const HEALTH_DOMAIN: RuleDomain = {
  id: H, label: 'Santé, blessures, maladies et chirurgie', coverage: 'partial',
  missing: ['Grippe et infections en détail', 'Drogues et alcool', 'Toutes les opérations', 'Calcul complet des capacités'],
  summary: 'Blessures, saignement, douleur, guérison, maladies, soins et opérations.',
  rules: [
    rule(H, {
      id: 'blessures', title: 'Blessures, douleur et saignement',
      text: 'Chaque blessure a un genre qui fixe sa douleur, son saignement et sa cicatrice. Le corps humain compte {parts} parties, chacune avec ses points de vie.',
      values: [code('parts', 'Parties du corps humain', HUMAN_BODY.length, sim('body-definition.ts', 'HUMAN_BODY'))],
      tables: [
        table('blessures', 'Genres de blessure', ['Blessure', 'Douleur', 'Saignement', 'Cicatrice'],
          Object.values(INJURY_RULES).map(r => [r.label, r.painUnits, r.bleedUnits, r.scar ? 'oui' : 'non']), sim('injury-rules.ts', 'INJURY_RULES')),
        table('corps', 'Parties du corps (vingt premières)', ['Partie', 'Points de vie', 'Exposition'],
          HUMAN_BODY.slice(0, 20).map(p => [p.label, p.hp, p.coverage]), sim('body-definition.ts', 'HUMAN_BODY')),
      ],
      fidelity: 'core', notes: ['docs/development/injuries.md', 'docs/development/body.md', 'docs/gameplay/health-fidelity-v317.md'], related: ['guerison', 'capacites', 'combat.armure'],
    }),
    rule(H, {
      id: 'guerison', title: 'Guérison',
      text: 'Tous les {interval} tics locaux, une blessure au hasard guérit de {standing} millièmes de point de vie debout, {lying} couché, plus le bonus du lit (quatre par jour, dix pour un lit d’hôpital). Une blessure soignée guérit en plus de {tendBase} plus la qualité du soin.',
      values: [
        code('interval', 'Intervalle', HEAL_INTERVAL, sim('injury-rules.ts', 'HEAL_INTERVAL'), 'tics'),
        pinned('standing', 'Debout', 80, sim('injury-evolution.ts', 'advanceMedical'), "posture==='standing'?80:120"),
        pinned('lying', 'Couché', 120, sim('injury-evolution.ts', 'advanceMedical'), "posture==='standing'?80:120"),
        pinned('tendBase', 'Base du soin', 40, sim('injury-evolution.ts', 'advanceMedical'), '(40+Math.min(1000,injury.tended!)*.08)'),
      ],
      fidelity: 'core', notes: ['docs/development/injuries.md', 'docs/gameplay/hospital-support-v276.md'], related: ['blessures', 'soins'],
    }),
    rule(H, {
      id: 'capacites', title: 'Capacités et chute',
      text: 'Une personne tombe au sol quand sa douleur atteint {shock} ({wimp} pour un Douillet), quand sa conscience passe sous {awake} ou quand son mouvement ne dépasse pas {moving}.',
      values: [
        code('shock', 'Seuil de choc', PAIN_SHOCK_THRESHOLD_362, sim('trait-links-362.ts', 'PAIN_SHOCK_THRESHOLD_362')),
        code('wimp', 'Seuil d’un Douillet', WIMP_PAIN_SHOCK_THRESHOLD_362, sim('trait-links-362.ts', 'WIMP_PAIN_SHOCK_THRESHOLD_362')),
        pinned('awake', 'Conscience minimale', 0.3, sim('body-capacities.ts', 'calculate'), 'canBeAwake=consciousness>=.3'),
        pinned('moving', 'Mouvement minimal', 0.15, sim('body-capacities.ts', 'calculate'), 'movingCapable:moving>.15'),
      ],
      fidelity: 'core', notes: ['docs/development/body.md'], related: ['blessures'],
    }),
    rule(H, {
      id: 'soins', title: 'Soins et médicaments',
      text: 'La qualité d’un soin vaut la compétence médicale du soignant multipliée par la puissance du médicament, plus le bonus d’un lit d’hôpital, bornée par la qualité maximale du médicament, puis tirée à plus ou moins {spread} près. Se soigner soi-même la multiplie par {self}.',
      values: [
        pinned('spread', 'Écart aléatoire', 0.25, sim('medicine-rules.ts', 'tendQuality'), '+random*.5-.25'),
        pinned('self', 'Facteur pour soi', 0.7, sim('medicine-rules.ts', 'tendQuality'), '(self?.7:1)'),
      ],
      tables: [table('medicaments', 'Médicaments', ['Médicament', 'Puissance', 'Qualité maximale'],
        [['Sans médicament', 0.3, 0.7], ...Object.entries(MEDICINES).map(([id, m]) => [itemLabel(id), m.potency, m.maxQuality])], sim('medicine-rules.ts', 'MEDICINES'))],
      fidelity: 'core', notes: ['docs/development/tending.md', 'docs/development/medicines.md'], related: ['guerison', 'maladies', 'repos-patient', 'soins-defaut'],
    }),
    rule(H, {
      id: 'soins-defaut', title: 'Soins par défaut',
      text: 'Chaque nouveau venu reçoit les soins par défaut de son groupe, réglables dans Affectation. Changer un défaut ne touche ni les personnes ni les animaux déjà présents. Une personne capturée ou recrutée perd le réglage de son ancien statut et prend le défaut du nouveau.',
      values: [],
      tables: [table('groupes', 'Soins par défaut de RimWorld', ['Groupe', 'Soins'], CARE_GROUPS_660.map(group => [group.label, MEDICAL_CARE[group.care]]), sim('medical-defaults-660.ts', 'CARE_GROUPS_660'))],
      fidelity: 'core', notes: ['docs/development/soins-defaut-zones-20261222.md'], related: ['soins'],
    }),
    rule(H, {
      id: 'repos-patient', title: 'Repos d’un patient',
      text: 'Un colon couché pour recevoir des soins ou pour récupérer relit ses travaux tous les {interval} ticks de Core tant qu’il est éveillé. Un travail mieux classé que son repos le fait lever : priorité plus haute, ou même priorité et rang naturel plus haut, comme soigner un autre blessé pour un médecin en simple repos ou éteindre un feu. Endormi, il reste couché ; garder le même lit ne change rien. Prisonniers et invités restent couchés. Les loisirs ordinaires ne le font pas lever, seule la télévision au lit reste permise.',
      values: [code('interval', 'Intervalle du réexamen (ticks de Core)', LAY_DOWN_OVERRIDE_CORE_467, sim('map-need-cadence-467.ts', 'LAY_DOWN_OVERRIDE_CORE_467'))],
      fidelity: 'core', notes: ['docs/development/repos-patient-20261213.md'], related: ['soins'],
    }),
    rule(H, {
      id: 'maladies', title: 'Maladies immunisantes',
      text: 'La gravité d’une maladie monte chaque jour ; l’immunité aussi. Une fois l’immunité pleine, la gravité redescend. Un soin fait baisser la gravité selon sa qualité. Une blessure peut s’infecter : le délai est tiré entre {min} et {max} heures.',
      values: [
        code('min', 'Délai minimal d’infection', INFECTION_DELAY_MIN_CORE / CORE_HOUR, sim('infection-rules.ts', 'INFECTION_DELAY_MIN_CORE')),
        code('max', 'Délai maximal d’infection', INFECTION_DELAY_MAX_CORE / CORE_HOUR, sim('infection-rules.ts', 'INFECTION_DELAY_MAX_CORE')),
      ],
      tables: [table('maladies', 'Maladies', ['Maladie', 'Gravité par jour', 'Gravité par jour, immunisé', 'Immunité par jour', 'Baisse par soin et par jour'],
        Object.entries(IMMUNE_DISEASE_DEFINITIONS).map(([id, d]) => [diseaseLabels[id] ?? id, d.severityPerDay, d.severityPerDayImmune, d.immunityPerDay, d.tendedPerDay]), sim('immune-diseases-rules.ts', 'IMMUNE_DISEASE_DEFINITIONS'))],
      fidelity: 'core', notes: ['docs/gameplay/immune-diseases-v272.md', 'docs/gameplay/sleeping-sickness-v309.md', 'docs/development/infections.md'], related: ['soins', 'monde.biomes'],
    }),
    rule(H, {
      id: 'puanteur', title: 'Puanteur de pourriture et pourriture des poumons',
      text: 'Un cadavre au stade de pourriture, posé à découvert ou gardé sur la carte, dégage toutes les {rare} ticks de Core un gaz proportionnel à sa taille ({corpse} par unité de taille, multiplié par {human} pour un humain), sauf par temps de gel ; la viande crue qui pourrit en laisse {meat} par unité. Le gaz s’étale vers les quatre cases voisines tant qu’une case en contient au moins {diffusion} sur {max} et s’efface en plein air deux fois plus vite que sous un toit. Murs et portes fermées l’arrêtent, une bouche d’aération ouverte l’égalise. Une personne ou un animal dans le gaz gagne une exposition selon la densité et sa résistance aux toxiques (masque en tissu, voile de guerre) ; hors du gaz elle redescend de {recovery} % toutes les {interval} ticks. À partir de {threshold} %, chaque moment passé dans le gaz peut donner la pourriture des deux poumons : en moyenne {slow} heures à ce seuil, {fast} heure à l’exposition maximale. La maladie s’aggrave de {growth} % par jour, se soigne, tue quand sa gravité est totale et disparaît au bout de {min} à {maxDays} jours. Le gaz donne les pensées « puanteur de pourriture » ({stink}, {awful} au-dessus de la moitié) puis « puanteur persistante » ({linger}), et ceux qui flânent l’évitent.',
      values: [
        code('rare', 'Intervalle d’émission (ticks de Core)', ROT_STINK_RARE_CORE632, sim('rot-stink-632.ts', 'ROT_STINK_RARE_CORE632')),
        code('corpse', 'Gaz par unité de taille', ROT_STINK_CORPSE_AMOUNT632, sim('rot-stink-632.ts', 'ROT_STINK_CORPSE_AMOUNT632')),
        code('human', 'Facteur d’un cadavre humain', ROT_STINK_HUMAN_FACTOR632, sim('rot-stink-632.ts', 'ROT_STINK_HUMAN_FACTOR632')),
        code('meat', 'Gaz par viande pourrie', ROT_STINK_MEAT_AMOUNT632, sim('rot-stink-632.ts', 'ROT_STINK_MEAT_AMOUNT632')),
        code('diffusion', 'Densité minimale de diffusion', ROT_STINK_DIFFUSION_MIN632, sim('rot-stink-632.ts', 'ROT_STINK_DIFFUSION_MIN632')),
        code('max', 'Densité maximale', ROT_STINK_MAX632, sim('rot-stink-632.ts', 'ROT_STINK_MAX632')),
        code('recovery', 'Baisse hors du gaz (%)', EXPOSURE_RECOVERY632 / EXPOSURE_UNIT632 * 100, sim('lung-rot-state-632.ts', 'EXPOSURE_RECOVERY632')),
        code('interval', 'Intervalle de l’exposition (ticks de Core)', EXPOSURE_INTERVAL_CORE632, sim('lung-rot-state-632.ts', 'EXPOSURE_INTERVAL_CORE632')),
        code('threshold', 'Exposition à risque (%)', LUNG_ROT_MIN_EXPOSURE632 / EXPOSURE_UNIT632 * 100, sim('lung-rot-state-632.ts', 'LUNG_ROT_MIN_EXPOSURE632')),
        code('slow', 'Délai moyen au seuil (heures)', LUNG_ROT_MTB_POINTS632[0][1], sim('lung-rot-state-632.ts', 'LUNG_ROT_MTB_POINTS632')),
        code('fast', 'Délai moyen à 100 % (heures)', LUNG_ROT_MTB_POINTS632[1][1], sim('lung-rot-state-632.ts', 'LUNG_ROT_MTB_POINTS632')),
        code('growth', 'Aggravation par jour (%)', LUNG_ROT_GROWTH_PER_TICK632 * 6000 / LUNG_ROT_UNIT632 * 100, sim('lung-rot-state-632.ts', 'LUNG_ROT_GROWTH_PER_TICK632')),
        code('min', 'Durée minimale (jours)', LUNG_ROT_DISAPPEAR_MIN_CORE632 / CORE_DAY, sim('lung-rot-state-632.ts', 'LUNG_ROT_DISAPPEAR_MIN_CORE632')),
        code('maxDays', 'Durée maximale (jours)', LUNG_ROT_DISAPPEAR_MAX_CORE632 / CORE_DAY, sim('lung-rot-state-632.ts', 'LUNG_ROT_DISAPPEAR_MAX_CORE632')),
        code('stink', 'Puanteur de pourriture', ROT_STINK_THOUGHTS632.stink.offset, sim('rot-stink-thoughts-632.ts', 'ROT_STINK_THOUGHTS632')),
        code('awful', 'Puanteur atroce', ROT_STINK_THOUGHTS632.awful.offset, sim('rot-stink-thoughts-632.ts', 'ROT_STINK_THOUGHTS632')),
        code('linger', 'Puanteur persistante', ROT_STINK_THOUGHTS632.lingering.offset, sim('rot-stink-thoughts-632.ts', 'ROT_STINK_THOUGHTS632')),
      ],
      sources: [sim('rot-stink-632.ts', 'advanceRotStink632'), sim('lung-rot-632.ts', 'advanceRotExposure632')],
      fidelity: 'core', notes: ['docs/development/puanteur-pourriture-632-20261217.md'], related: ['soins', 'maladies'],
    }),
    rule(H, {
      id: 'chirurgie', title: 'Chirurgie et prothèses',
      text: 'Une opération demande {work} tics de travail du jeu de base. Sa réussite vaut la chance du médecin multipliée par le lit, la pièce et le médicament, au plus {max}. Un échec est catastrophique {catastrophic} fois sur un ; sinon il peut être ridicule.',
      values: [
        code('work', 'Travail d’une opération', SURGERY_WORK, sim('surgery-rules.ts', 'SURGERY_WORK')),
        pinned('max', 'Réussite maximale', 0.98, sim('surgery-rules.ts', 'surgerySuccessChance'), 'Math.min(.98,'),
        pinned('catastrophic', 'Part d’échecs catastrophiques', 0.45, sim('surgery-outcomes.ts', 'resolveSurgeryOutcome'), "draw()<.45?'catastrophic'"),
      ],
      tables: [
        table('parties-artificielles', 'Parties artificielles', ['Partie', 'Efficacité'], Object.values(ARTIFICIAL_PARTS).map(p => [p.label, p.efficiency]), sim('artificial-parts-rules.ts', 'ARTIFICIAL_PARTS')),
        table('protheses', 'Prothèses industrielles', ['Prothèse', 'Efficacité', 'Travail'], Object.values(PROSTHETIC_DEFINITIONS_273).map(p => [p.label, p.efficiency, p.work]), sim('prosthetic-content-273.ts', 'PROSTHETIC_DEFINITIONS_273')),
      ],
      fidelity: 'core', notes: ['docs/development/surgery-v192.md', 'docs/gameplay/industrial-prostheses-v449.md', 'docs/gameplay/wooden-prostheses-v275.md'], related: ['soins'],
    }),
    rule(H, {
      id: 'exposition', title: 'Hypothermie, coup de chaleur et malnutrition',
      text: 'Au-delà de dix degrés hors de la plage de confort, l’hypothermie ou le coup de chaleur s’aggrave ; dans la plage, il régresse. La malnutrition monte à faim nulle et passe par plusieurs stades.',
      tables: [
        table('chaleur', 'Stades du coup de chaleur', ['Stade'], HEAT_LABELS.map(label => [label]), sim('heat-severity.ts', 'HEAT_LABELS')),
        table('malnutrition', 'Stades de malnutrition', ['Stade'], MALNUTRITION_LABELS.map(label => [label]), sim('malnutrition.ts', 'MALNUTRITION_LABELS')),
      ],
      sources: [sim('heat-severity.ts', 'nextHeatSeverity'), sim('cold-rules.ts', 'nextColdSeverity')],
      fidelity: 'core', notes: ['docs/development/malnutrition.md', 'docs/gameplay/clinical-survival-v362.md'], related: ['besoins.temperature', 'besoins.nourriture'],
    }),
    rule(H, {
      id: 'intoxication', title: 'Intoxication alimentaire',
      text: 'Une personne intoxiquée vomit et souffre pendant environ un jour ; les chances viennent de la cuisine (voir Nourriture).',
      sources: [sim('food-poisoning.ts', 'foodPoisoningStage')],
      fidelity: 'core', notes: ['docs/development/food-poisoning.md'], related: ['nourriture.intoxication'],
    }),
    rule(H, {
      id: 'gestes-autrui', title: 'Porter et habiller quelqu’un',
      text: 'Un colon mobilisé peut prendre dans ses bras une personne à terre : il marche jusqu’à elle, puis se déplace avec elle selon les ordres donnés (à {carry} de sa vitesse, sans attaquer de lui-même). Il peut la poser, la coucher dans un lit choisi ou, sur un lit de prison, la capturer ; il peut aussi la porter jusqu’à un caisson de cryptosommeil vide et l’y installer après {casket} tics de travail en restant mobilisé, ou jusqu’à une capsule de transport reliée à un lanceur et l’y charger telle qu’elle est, à terre comprise, dans la limite de {podMass} kg ; un nouvel ordre de déplacement pendant la marche vers la capsule la garde dans ses bras, pendant celle vers le caisson il la pose ; un ordre d’attaque, la démobilisation ou une incapacité la lui font poser sur sa case. Un colon, mobilisé ou non, peut aussi faire porter un vêtement à un autre colon, à un prisonnier détenu ou à une personne à terre : il va chercher le vêtement, le pose à côté d’elle, puis l’habille pendant qu’elle attend. Les pièces incompatibles sont retirées une à une, de la plus extérieure à la plus intérieure, chacune après son propre délai de port ; la durée totale est celle du vêtement plus celles des pièces retirées. Une pièce retirée à un hostile est interdite. Habiller de force le membre d’une faction qui n’est pas hostile change les relations de {goodwill}.',
      values: [
        pinned('carry', 'Facteur de vitesse en portant', 0.6, sim('human-move-speed-297.ts', 'humanMoveSpeedFactor297'), 'factor*=.6'),
        code('goodwill', 'Relations après un habillage forcé', STRIP_GOODWILL_351, sim('strip-state-351.ts', 'STRIP_GOODWILL_351')),
        code('casket', 'Travail de mise en caisson', CRYPTOSLEEP_ENTER_CORE_271, sim('cryptosleep-state-271.ts', 'CRYPTOSLEEP_ENTER_CORE_271'), 'tics'),
        code('podMass', 'Charge d’une capsule', POD_MASS_GRAMS_409 / 1000, sim('transport-pod-content-409.ts', 'POD_MASS_GRAMS_409'), 'kg'),
      ],
      sources: [sim('carry-633.ts', 'carryReason633'), sim('dress-633.ts', 'processDress633'), sim('carried-casket-643.ts', 'carriedToCasketReason643'), sim('carried-pod-643.ts', 'carriedToPodReason643')],
      fidelity: 'core', fidelityNote: 'FloatMenuOptionProvider_CarryPawn, _CarryingPawn, _DressOtherPawn et JobDriver_ForceTargetWear du jeu de base, schéma 633 ; caisson (JobDriver_CarryToCryptosleepCasket) et capsule (HaulToTransporter) depuis les bras au schéma 643. Écarts : le caisson d’Elsewhere n’accepte qu’un colon adulte libre (le jeu de base y met aussi prisonniers et animaux) ; porter un animal mobilisé reste absent.',
      notes: ['docs/development/gestes-autrui-633-20261217.md', 'docs/development/attache-animaux-643-20261219.md'],
    }),
    rule(H, {
      id: 'coeur-659', title: 'Crise cardiaque due à l’âge',
      text: 'Passé six dixièmes de son espérance de vie, une personne ou un animal peut faire une crise cardiaque sans autre cause. Le temps moyen entre deux crises est de {eighty} jours aux huit dixièmes de la vie et de {full} jours au-delà de sa durée. Une colonie de moins de {population} colons est épargnée. Une lettre prévient pour un colon, un patient ou un animal de la colonie.',
      values: [
        code('eighty', 'Temps moyen aux huit dixièmes', HEART_ATTACK_CURVE_659[1][1], sim('age-heart-attack-659.ts', 'HEART_ATTACK_CURVE_659'), 'jours'),
        code('full', 'Temps moyen au-delà', HEART_ATTACK_CURVE_659[2][1], sim('age-heart-attack-659.ts', 'HEART_ATTACK_CURVE_659'), 'jours'),
        code('population', 'Colons nécessaires', HEART_ATTACK_POPULATION_659, sim('age-heart-attack-659.ts', 'HEART_ATTACK_POPULATION_659')),
      ],
      fidelity: 'core', fidelityNote: 'HediffGiver_RandomAgeCurved du jeu de base, schéma 659. Écart : une personne d’une ancienne sauvegarde, sans dossier médical du jeu de base, n’est pas concernée ; les animaux d’une caravane non plus.',
      notes: ['docs/development/avis-recits-sante-659-20261222.md'],
    }),
    rule(H, {
      id: 'soins-visiteurs-659', title: 'Visiteurs blessés',
      text: 'Un visiteur, un marchand ou un renfort blessé se soigne lui-même, une plaie après l’autre et sans médicament, en {work} tics divisés par sa vitesse de soin. Il attend {pause} tics d’Elsewhere après une nouvelle blessure et entre deux plaies, et ne commence pas si un ennemi actif est proche.',
      values: [
        code('work', 'Travail d’un soin', SELF_TEND_CORE_659, sim('self-tend-659.ts', 'SELF_TEND_CORE_659'), 'tics'),
        code('pause', 'Pause', SELF_TEND_PAUSE_659, sim('self-tend-659.ts', 'SELF_TEND_PAUSE_659')),
      ],
      sources: [sim('self-tend-659.ts', 'processSelfTend659')],
      fidelity: 'core', fidelityNote: 'ThinkNode_ConditionalNPCCanSelfTendNow et JobGiver_SelfTend, schéma 659. Écart : le voisinage de cinq régions est lu comme un cercle.',
      notes: ['docs/development/avis-recits-sante-659-20261222.md'], related: ['soins'],
    }),
    rule(H, {
      id: 'prisonnier-habille-659', title: 'Prisonnier qui s’habille',
      text: 'Un prisonnier gardé dont les jambes, puis le torse, sont nus enfile un vêtement posé dans sa cellule, même interdit. Un nudiste ne le fait que si l’air descend à plus de {margin} degrés sous sa température de confort.',
      values: [code('margin', 'Marge de froid supportée', SAFE_MARGIN_659, sim('prisoner-dressing-659.ts', 'SAFE_MARGIN_659'), '°C')],
      sources: [sim('prisoner-dressing-659.ts', 'prisonerGetsDressed659')],
      fidelity: 'core', notes: ['docs/development/avis-recits-sante-659-20261222.md'],
    }),
    rule(H, {
      id: 'ramper', title: 'Ramper à terre',
      text: 'Une personne à terre mais consciente rampe si elle a au moins {age} ans et une manipulation d’au moins {manipulation} ; sinon elle attend sur place. Elle avance couchée à {speed} case par seconde multiplié par sa manipulation, un tiers seulement si elle est entravée, moins vite sous la pluie ou la neige. Elle rampe par reprises de {crawlMin} à {crawlMax} tics, séparées de pauses de {breakMin} à {breakMax} tics, et la première chose qu’elle fait après sa chute est une pause. Elle s’éloigne d’abord d’un feu ou d’un ennemi visible à moins de {danger} cases, vers une case à au moins {flee} cases du danger ; à défaut, un colon du joueur (ni prisonnier, ni invité) rampe vers le lit libre le plus proche, médical d’abord pour un blessé, et s’y couche, sauf pendant ses heures de travail ou de loisir s’il est assez reposé et n’a pas besoin de soins. Quand quelqu’un vient la porter, elle s’arrête.',
      values: [
        code('age', 'Âge minimal', CRAWL_CORE_649.age, sim('crawl-649.ts', 'CRAWL_CORE_649'), 'ans'),
        code('manipulation', 'Manipulation minimale', CRAWL_CORE_649.manipulation, sim('crawl-649.ts', 'CRAWL_CORE_649')),
        code('speed', 'Vitesse en rampant', CRAWL_SPEED_649, sim('crawl-speed-649.ts', 'CRAWL_SPEED_649'), 'c/s'),
        code('crawlMin', 'Reprise minimale', CRAWL_CORE_649.crawlTicks[0], sim('crawl-649.ts', 'CRAWL_CORE_649'), 'tics'),
        code('crawlMax', 'Reprise maximale', CRAWL_CORE_649.crawlTicks[1], sim('crawl-649.ts', 'CRAWL_CORE_649'), 'tics'),
        code('breakMin', 'Pause minimale', CRAWL_CORE_649.breakTicks[0], sim('crawl-649.ts', 'CRAWL_CORE_649'), 'tics'),
        code('breakMax', 'Pause maximale', CRAWL_CORE_649.breakTicks[1], sim('crawl-649.ts', 'CRAWL_CORE_649'), 'tics'),
        code('danger', 'Distance d’un danger', CRAWL_CORE_649.dangerDistance, sim('crawl-649.ts', 'CRAWL_CORE_649'), 'cases'),
        code('flee', 'Distance de fuite', CRAWL_CORE_649.fleeDistance, sim('crawl-649.ts', 'CRAWL_CORE_649'), 'cases'),
      ],
      sources: [sim('crawl-649.ts', 'processCrawl649'), sim('crawl-speed-649.ts', 'crawlSpeedFactor649')],
      fidelity: 'core', fidelityNote: 'Pawn_HealthTracker.CanCrawl, ThinkNode_CrawlInterrupt, JobGiver_FleeDanger et JobGiver_PatientGoToBed du jeu de base, schéma 649. Écarts : la fin d’une reprise tombe à l’échéance exacte au lieu du tic de hachage, le choix de la case de fuite parcourt un carré de 24 cases au lieu de 20 régions, et une personne qui rampe en saignant ne laisse pas encore de traînée de sang.',
      notes: ['docs/development/ramper-mortier-649-20261219.md'],
    }),
  ],
};

const K = 'combat';
const RANGED = Object.freeze(Object.keys(ITEM_DEFINITIONS).filter(isRangedWeaponItem));
export const RULES_RANGED_WEAPONS = RANGED;
export const COMBAT_DOMAIN: RuleDomain = {
  id: K, label: 'Combat', coverage: 'partial',
  missing: ['Couverture et angle de tir en détail', 'Pièges et tir des tourelles en détail', 'Outils de mêlée de chaque arme', 'Choix des cibles et des positions de tir en détail'],
  summary: 'Tir, mêlée, armures et dégâts ; saccage des pillards, évitement des tourelles, mille-pattes et termite, ce que lâchent les blessés et les morts.',
  rules: [
    rule(K, {
      id: 'mortier-servi', title: 'Servir un mortier',
      text: 'Un mortier du joueur ne tire que servi : clic droit d’un colon capable de violence, mobilisé ou non, sur le mortier, « Servir le mortier ». Si le canon est usé, le servant va chercher le canon renforcé le plus proche à moins de {radius} cases du mortier, l’apporte et le pose en {refuel} tics ({shots} tirs) ; il se rend ensuite à la case de service. Tant que la chambre est vide, il va chercher l’obus autorisé le plus proche dans le même rayon (par défaut tous sauf l’obus à mousse et l’ogive antigrain), le charge, puis revient servir. S’il ne trouve rien, il s’arrête et un message le dit. Servi, le mortier vise la cible imposée par le joueur, sinon un ennemi visible hors d’un toit épais, entre {minRange} et {range} cases, tiré au hasard parmi les meilleurs (un ennemi proche de {minRange} cases compte plus), puis tire après {warmup} tics de préparation ; le temps de recharge ({cooldown} tics) ne s’écoule que pendant le service. La cible imposée se fixe et s’annule même sans servant ; « Cesser le feu » l’empêche de tirer. Un obus chargé que le filtre n’autorise plus est extrait et posé à côté. Démobiliser un servant mobilisé, le mettre à terre ou lui donner un autre ordre arrête le service.',
      values: [
        code('radius', 'Rayon de recherche', MORTAR_MAN_CORE_649.searchRadius, sim('mortar-man-649.ts', 'MORTAR_MAN_CORE_649'), 'cases'),
        code('refuel', 'Pose du canon', MORTAR_MAN_CORE_649.refuelTicks, sim('mortar-man-649.ts', 'MORTAR_MAN_CORE_649'), 'tics'),
        code('shots', 'Tirs d’un canon', MORTAR_BARREL_SHOTS_404, sim('mortar-shells-404.ts', 'MORTAR_BARREL_SHOTS_404')),
        code('minRange', 'Portée minimale', MORTAR_MAN_CORE_649.minRange, sim('mortar-man-649.ts', 'MORTAR_MAN_CORE_649'), 'cases'),
        code('range', 'Portée maximale', MORTAR_MAN_CORE_649.range, sim('mortar-man-649.ts', 'MORTAR_MAN_CORE_649'), 'cases'),
        code('warmup', 'Préparation du tir', MORTAR_WARMUP_404, sim('mortar-shells-404.ts', 'MORTAR_WARMUP_404'), 'tics'),
        code('cooldown', 'Recharge entre deux tirs', MORTAR_COOLDOWN_404, sim('mortar-shells-404.ts', 'MORTAR_COOLDOWN_404'), 'tics'),
      ],
      sources: [sim('mortar-man-649.ts', 'processMortarMan649'), sim('mortar-man-649.ts', 'findMortarTarget649'), sim('mortar-404.ts', 'advanceMortar404')],
      fidelity: 'core', fidelityNote: 'CompMannable, JobDriver_ManTurret, Building_TurretGun (cible imposée, cesser le feu, TryFindNewTarget) et CompChangeableProjectile du jeu de base, schéma 649. Écarts : la pile la plus proche est choisie à vol d’oiseau puis vérifiée atteignable, au lieu du parcours des régions ; une tentative de tir revient à chaque tic d’Elsewhere au lieu de tous les 15 tics ; le réglage de difficulté « mortiers classiques » ne retire pas encore le canon.',
      notes: ['docs/development/ramper-mortier-649-20261219.md', 'docs/development/siege-644-20261219.md'],
    }),
    rule(K, {
      id: 'tir', title: 'Précision du tir',
      text: 'La précision par case d’un tireur vient de son niveau de Tir, de sa vue et de sa manipulation ; elle est élevée à la puissance de la distance, puis multipliée par la précision de l’arme à cette distance, la météo et la couverture de la cible.',
      tables: [
        table('precision-tireur', 'Précision par case (tireur sain)', ['Niveau de Tir', 'Précision par case'],
          [0, 2, 4, 6, 8, 10, 12, 14, 16, 18, 20].map(level => [level, shootingAccuracy(level, 1, 1).perCell]), sim('ranged-statistics.ts', 'shootingAccuracy')),
        table('armes-distance', 'Armes à distance (qualité normale)', ['Arme', 'Dégâts', 'Pénétration', 'Portée', 'Précision proche', 'Précision lointaine', 'Visée (tics du jeu de base)', 'Recharge (tics du jeu de base)'],
          RANGED.map(item => { const p = rangedWeaponProfile(item, 'normal')!; return [itemLabel(item), p.damage, p.armorPenetration, p.range, p.accuracy[1], p.accuracy[3], p.warmupCoreTicks, p.cooldownCoreTicks]; }), sim('ranged-statistics.ts', 'rangedWeaponProfile')),
      ],
      fidelity: 'core', notes: ['docs/development/shooting.md', 'docs/gameplay/combat-fidelity-v318.md', 'docs/gameplay/guns-v342.md', 'docs/gameplay/bows-v326.md'], related: ['qualite', 'armure', 'climat.meteo'],
    }),
    rule(K, {
      id: 'qualite', title: 'Qualité des armes',
      text: 'La qualité d’une arme multiplie sa précision (de {accMin} à {accMax}) et ses dégâts (de {dmgMin} à {dmgMax}).',
      values: [
        pinned('accMin', 'Précision, affreuse', 0.8, sim('ranged-statistics.ts', 'accuracyFactors'), 'accuracyFactors=[.8,.9,1,1.1,1.2,1.35,1.5]'),
        pinned('accMax', 'Précision, légendaire', 1.5, sim('ranged-statistics.ts', 'accuracyFactors'), 'accuracyFactors=[.8,.9,1,1.1,1.2,1.35,1.5]'),
        pinned('dmgMin', 'Dégâts, affreuse', 0.9, sim('ranged-statistics.ts', 'damageFactors'), 'damageFactors=[.9,1,1,1,1,1.25,1.5]'),
        pinned('dmgMax', 'Dégâts, légendaire', 1.5, sim('ranged-statistics.ts', 'damageFactors'), 'damageFactors=[.9,1,1,1,1,1.25,1.5]'),
      ],
      tables: [table('qualites', 'Revolver selon la qualité', ['Qualité', 'Dégâts', 'Précision proche'],
        WEAPON_QUALITIES.map(q => { const p = rangedWeaponProfile('revolver', q)!; return [QUALITY_LABELS[q], p.damage, p.accuracy[1]]; }), sim('equipment-rules.ts', 'WEAPON_QUALITIES'))],
      fidelity: 'core', notes: ['docs/development/shooting.md'], related: ['tir'],
    }),
    rule(K, {
      id: 'melee', title: 'Mêlée',
      text: 'La chance de toucher et d’esquiver au corps à corps dépend du niveau de Mêlée. Les dégâts d’un coup varient de plus ou moins vingt pour cent. Un coup contondant à la tête ou au torse peut étourdir {stun} tics du jeu de base ; une balle à fort arrêt fait chanceler {stagger} tics.',
      values: [
        code('stun', 'Étourdissement contondant', meleeStunCore318(Number.MAX_SAFE_INTEGER), sim('stun.ts', 'meleeStunCore318')),
        code('stagger', 'Chancellement', BULLET_STAGGER_CORE_TICKS, sim('stagger.ts', 'BULLET_STAGGER_CORE_TICKS')),
      ],
      tables: [
        table('melee', 'Toucher et esquive (combattant sain)', ['Niveau de Mêlée', 'Toucher', 'Esquive'],
          [0, 4, 8, 12, 16, 20].map(level => [level, meleeHitChance(level), meleeDodgeChance(level)]), sim('melee-statistics.ts', 'meleeHitChance')),
        table('masses', 'Masses selon le matériau', ['Matériau', 'Facteur contondant', 'Facteur de recharge'],
          Object.entries(MACE_DEFINITIONS_269).map(([id, m]) => [itemLabel(id), m.bluntMultiplier, m.cooldownMultiplier]), sim('mace-content-269.ts', 'MACE_DEFINITIONS_269')),
        table('epees', 'Épées longues selon le matériau', ['Matériau', 'Facteur tranchant'],
          Object.entries(LONGSWORD_DEFINITIONS_270).map(([id, m]) => [itemLabel(id), m.sharpMultiplier]), sim('longsword-content-270.ts', 'LONGSWORD_DEFINITIONS_270')),
      ],
      fidelity: 'core', notes: ['docs/development/melee.md', 'docs/gameplay/combat-fidelity-v318.md', 'docs/gameplay/maces-v445.md', 'docs/gameplay/longswords-v446.md'], related: ['armure'],
    }),
    rule(K, {
      id: 'armure', title: 'Armure',
      text: 'Chaque couche de vêtement est testée de l’extérieur vers l’intérieur, puis l’armure naturelle. L’armure utile vaut l’armure moins la pénétration : un tirage sous {deflect} fois cette armure dévie le coup, sous sa totalité il divise les dégâts par deux et les rend contondants. Chaque vêtement touché perd {wear} des dégâts en points de vie.',
      values: [
        pinned('deflect', 'Déviation', 0.5, sim('armor.ts', 'resolveArmor'), 'roll < effective / 2'),
        pinned('wear', 'Usure', 0.25, sim('armor.ts', 'resolveArmor'), 'amount / 4'),
      ],
      tables: [table('armure-tissus', 'Matières des vêtements', ['Matière', 'Tranchant', 'Contondant', 'Chaleur', 'Isolation au froid'],
        Object.values(APPAREL_MATERIAL_DEFINITIONS).map(m => [m.label, m.armor.sharp, m.armor.blunt, m.armor.heat, m.coldInsulation]), sim('apparel-definitions.ts', 'APPAREL_MATERIAL_DEFINITIONS'))],
      fidelity: 'core', notes: ['docs/development/armor.md', 'docs/gameplay/natural-armor-v321.md'], related: ['tir', 'melee', 'sante.blessures'],
    }),
    rule(K, {
      id: 'journal-combats', title: 'Journal des combats',
      text: 'Chaque tir, balle arrivée, coup, explosion, brûlure, chute et mort laisse une entrée qui nomme l’arme, la partie touchée et ce qu’elle devient, pour les personnes, les animaux et les mécanoïdes. Un échange qui touche quelqu’un déjà engagé rejoint son combat ; deux combats qui se rencontrent n’en font plus qu’un ; un combat cesse d’en accueillir après {quiet} tics de RimWorld sans nouvelle de cette personne. Au-delà de {battles} combats, les plus anciens disparaissent s’ils ont plus de {keep} tics, soit {keepDays} jours ; le journal entier garde au plus {entries} entrées. L’onglet Journal abrège : il montre tous les coups qui portent, un tir sur {fire}, une balle perdue sur {miss} (divisée par la longueur de la rafale) et un coup manqué, esquivé ou dévié sur {melee}, à moins de cocher « Tout afficher ». Les phrases sont composées à l’affichage, toujours les mêmes pour une entrée.',
      values: [
        code('quiet', 'Fin d’un combat', BATTLE_EXIT_CORE_653, sim('battle-log-653.ts', 'BATTLE_EXIT_CORE_653'), 'tics'),
        code('battles', 'Combats gardés', BATTLE_LIMIT_653, sim('battle-log-653.ts', 'BATTLE_LIMIT_653')),
        code('keep', 'Âge d’un combat oublié', BATTLE_KEEP_CORE_653, sim('battle-log-653.ts', 'BATTLE_KEEP_CORE_653'), 'tics'),
        code('keepDays', 'Âge d’un combat oublié', BATTLE_KEEP_CORE_653 / 60000, sim('battle-log-653.ts', 'BATTLE_KEEP_CORE_653'), 'jours'),
        code('fire', 'Tirs montrés, un sur', 1 / COMPACT_FIRE_653, sim('pawn-log-653.ts', 'COMPACT_FIRE_653')),
        code('miss', 'Balles perdues montrées, une sur', 1 / COMPACT_BULLET_MISS_653, sim('pawn-log-653.ts', 'COMPACT_BULLET_MISS_653')),
        code('melee', 'Coups manqués montrés, un sur', 1 / COMPACT_MELEE_MISS_653, sim('pawn-log-653.ts', 'COMPACT_MELEE_MISS_653')),
        code('entries', 'Entrées gardées au plus', BATTLE_ENTRY_LIMIT_653, sim('battle-log-653.ts', 'BATTLE_ENTRY_LIMIT_653')),
      ],
      sources: [sim('battle-log-653.ts', 'addBattleEntry653'), sim('log-phrases-653.ts', 'battlePhrase653'), sim('pawn-log-653.ts', 'pawnLog653')],
      fidelity: 'core', fidelityNote: 'BattleLog, Battle, BattleLogEntry_*, LogEntry_DamageResult et ITab_Pawn_Log_Utility du jeu de base ; phrases écrites pour Elsewhere, depuis le schéma 653. Adaptation : le nombre total d’entrées est borné, les plus anciennes partent d’abord.',
      notes: ['docs/development/journaux-interactions-653-20261222.md'], related: ['tir', 'melee', 'armure', 'humeur.journal-interactions'],
    }),
    rule(K, {
      id: 'saccage', title: 'Saccage de la colonie',
      text: 'À l’assaut, un pillard qui n’a pas d’ennemi à combattre saccage la colonie, dans cet ordre : un bâtiment ou une culture semée qu’il voit, parmi {close} cases tirées au hasard dans le carré de {side} cases centré sur lui ; puis un bâtiment parmi {distant} tirés dans toute la colonie ; sinon il marche vers le colon le plus proche qu’il peut atteindre ; à défaut il s’en prend aussi aux murs et aux portes, puis sape. Aux deux premières étapes, un bâtiment inerte (mur, porte, clôture, colonne, sacs de sable, barricade, conduit, tombe) n’est retenu qu’avec une chance de {inert}. Le geste est tiré : une culture est incendiée ; sinon, avec une hache de brèche, un coup de démolition {demolish} fois sur un ; sinon il met le feu au bâtiment {ignite} fois sur un s’il est inflammable, ne brûle pas déjà et n’est pas une porte ; sinon il le frappe jusqu’à le détruire. Un pillard armé de grenades à fragmentation les lance sur le bâtiment. Le travail expire au bout de {min} à {max} tics du jeu de base si des ennemis sont proches. Les mécanoïdes à l’assaut saccagent aussi, mais seulement au corps à corps : ils n’allument jamais de feu. Pièges, clôtures d’enclos et conduits enterrés ne sont jamais visés, et les colons ne sèment ni ne récoltent dans une zone de culture où brûle un feu.',
      values: [
        code('close', 'Cases examinées près du pillard', CLOSE_TRIES, sim('raid-trash-581.ts', 'CLOSE_TRIES')),
        code('side', 'Côté du carré examiné', 2 * CLOSE_RADIUS + 1, sim('raid-trash-581.ts', 'CLOSE_RADIUS'), 'cases'),
        code('distant', 'Bâtiments tirés dans la colonie', DISTANT_TRIES, sim('raid-trash-581.ts', 'DISTANT_TRIES')),
        pinned('inert', 'Chance de retenir un bâtiment inerte', 0.008, sim('raid-trash-581.ts', 'inertTrashChance581'), 'chanceSeeded(.008,seed)'),
        pinned('demolish', 'Chance d’un coup de démolition', 0.7, sim('raid-trash-581.ts', 'trashJob581'), 'next()<.7&&pawn.destroyerVerb'),
        pinned('ignite', 'Chance d’incendie', 0.35, sim('raid-trash-581.ts', 'trashJob581'), 'next()<.35&&pawn.canIgnite'),
        pinned('min', 'Expiration la plus courte', 450, sim('raid-trash-581.ts', 'trashJob581'), 'interval:450+Math.floor(next()*51)', 'tics'),
        pinned('max', 'Expiration la plus longue', 500, sim('raid-trash-581.ts', 'trashJob581'), 'interval:450+Math.floor(next()*51)', 'tics'),
      ],
      sources: [sim('mech-trash-582.ts', 'mechTrash582'), sim('grenade-trash-582.ts', 'grenadeTrash582')],
      fidelity: 'core', fidelityNote: 'TrashUtility du jeu de base : pillards depuis le schéma 581, mécanoïdes et grenadiers depuis le schéma 582. Le tirage d’un bâtiment inerte est graine, comme dans le jeu de base, et ne consomme aucun tirage.',
      notes: ['docs/development/saccage-pillards-581-20261212.md', 'docs/development/saccage-mecanoides-grenades-582-20261212.md'], related: ['tourelles', 'climat.feu', 'conteur.raids'],
    }),
    rule(K, {
      id: 'tourelles', title: 'Les ennemis évitent les tourelles',
      text: 'Chaque tourelle dangereuse (mini-tourelle, autocanon, tourelle à uranium, lance-roquettes) ajoute {weight} à une grille d’évitement sur chaque case qu’elle voit jusqu’à sa portée plus {extra} cases, hors de sa portée minimale, sans dépasser {cap} par case. Un ennemi qui suit cette grille paie {factor} fois sa valeur en coût de chemin ; pour choisir une position de tir, il préfère les cases les moins exposées, sauf s’il peut déjà tirer de sa case à couvert ou de près. Tout humain d’une faction hostile la lit pour choisir sa position de tir. Un assaut intelligent la suit pendant tout le raid ; un raid ordinaire seulement pour repartir, fuir ou enlever quelqu’un ; des prisonniers en révolte d’une faction hostile aussi. Les mécanoïdes et les insectes l’ignorent.',
      values: [
        pinned('weight', 'Poids d’une tourelle sur une case', 45, sim('raid-avoidance-477.ts', 'smartAvoidance477'), 'avoidance[i]=Math.min(255,avoidance[i]!+45)'),
        pinned('extra', 'Portée ajoutée', 4, sim('raid-avoidance-477.ts', 'smartAvoidance477'), 'Math.fround(range+4)', 'cases'),
        pinned('cap', 'Plafond par case', 255, sim('raid-avoidance-477.ts', 'smartAvoidance477'), 'avoidance[i]=Math.min(255,avoidance[i]!+45)'),
        pinned('factor', 'Multiplicateur du coût de chemin', 8, sim('raid-avoidance-477.ts', 'lordNavigationAvoidance'), '8*grid[index]!'),
      ],
      sources: [sim('cast-position-avoid-586.ts', 'readsTurretAvoidance586'), sim('cast-position-avoid-586.ts', 'raidExitAvoidsTurrets586')],
      fidelity: 'core', fidelityNote: 'AvoidGrid du jeu de base : assauts intelligents depuis le schéma 477, révoltes depuis le schéma 544, position de tir de tout humain hostile et départ des raids ordinaires depuis le schéma 586.',
      notes: ['docs/development/tourelles-evitement-586-20261212.md', 'docs/development/codex-import45-20261203.md', 'docs/development/codex-import62-20261205.md'], related: ['saccage', 'tir', 'conteur.raids'],
    }),
    rule(K, {
      id: 'mecanoides-lourds', title: 'Mille-pattes et termite',
      text: 'Le mille-pattes blaster tire des rafales de {blasterShots} décharges de {blasterDamage} dégâts à {blasterRange} cases, après {blasterWarmup} s de visée, avec {gap} tics entre deux décharges, puis recharge {blasterCooldown} s. Le mille-pattes mitrailleur tire des rafales de {gunnerShots} balles de {gunnerDamage} dégâts à {gunnerRange} cases, après {gunnerWarmup} s de visée, puis recharge {gunnerCooldown} s. Une rafale s’arrête dès que la cible meurt ou sort de la ligne de tir, et le reste est perdu si le tireur est étourdi. La termite tire un obus de percussion ({thumpDamage} dégâts dans un rayon de {thumpRadius} cases, après {thumpWarmup} s de visée) qui frappe les bâtiments infranchissables {impassable} fois plus fort, les autres bâtiments {passable} fois et les plantes {plant} fois ; il écrase les chairs. Les trois sortent dans les raids mécanoïdes (groupes « tous », « mille-pattes » et « percée » du jeu de base, une termite n’étant tirée qu’au groupe « percée ») et parmi les défenseurs d’un fragment de vaisseau tombé ; leur carcasse se démonte en {steel} acier et {plasteel} plastacier.',
      values: [
        code('blasterShots', 'Décharges d’une rafale du blaster', HEAVY_CHARGE_BLASTER_PROFILE_612.burst!.shots, sim('mechanoid-ranged-profile.ts', 'HEAVY_CHARGE_BLASTER_PROFILE_612')),
        code('blasterDamage', 'Dégâts d’une décharge', HEAVY_CHARGE_BLASTER_PROFILE_612.damage, sim('mechanoid-ranged-profile.ts', 'HEAVY_CHARGE_BLASTER_PROFILE_612')),
        code('blasterRange', 'Portée du blaster', HEAVY_CHARGE_BLASTER_PROFILE_612.range, sim('mechanoid-ranged-profile.ts', 'HEAVY_CHARGE_BLASTER_PROFILE_612'), 'cases'),
        code('blasterWarmup', 'Visée du blaster', HEAVY_CHARGE_BLASTER_PROFILE_612.warmupCoreTicks / 60, sim('mechanoid-ranged-profile.ts', 'HEAVY_CHARGE_BLASTER_PROFILE_612'), 's'),
        code('blasterCooldown', 'Recharge du blaster', HEAVY_CHARGE_BLASTER_PROFILE_612.cooldownCoreTicks / 60, sim('mechanoid-ranged-profile.ts', 'HEAVY_CHARGE_BLASTER_PROFILE_612'), 's'),
        code('gap', 'Tics entre deux tirs d’une rafale', HEAVY_CHARGE_BLASTER_PROFILE_612.burst!.ticksBetween, sim('mechanoid-ranged-profile.ts', 'HEAVY_CHARGE_BLASTER_PROFILE_612'), 'tics'),
        code('gunnerShots', 'Balles d’une rafale du mitrailleur', MECH_MINIGUN_PROFILE_612.burst!.shots, sim('mechanoid-ranged-profile.ts', 'MECH_MINIGUN_PROFILE_612')),
        code('gunnerDamage', 'Dégâts d’une balle', MECH_MINIGUN_PROFILE_612.damage, sim('mechanoid-ranged-profile.ts', 'MECH_MINIGUN_PROFILE_612')),
        code('gunnerRange', 'Portée du mitrailleur', MECH_MINIGUN_PROFILE_612.range, sim('mechanoid-ranged-profile.ts', 'MECH_MINIGUN_PROFILE_612'), 'cases'),
        code('gunnerWarmup', 'Visée du mitrailleur', MECH_MINIGUN_PROFILE_612.warmupCoreTicks / 60, sim('mechanoid-ranged-profile.ts', 'MECH_MINIGUN_PROFILE_612'), 's'),
        code('gunnerCooldown', 'Recharge du mitrailleur', MECH_MINIGUN_PROFILE_612.cooldownCoreTicks / 60, sim('mechanoid-ranged-profile.ts', 'MECH_MINIGUN_PROFILE_612'), 's'),
        code('thumpDamage', 'Dégâts de l’obus de percussion', THUMP_EXPLOSION_612.damage, sim('mechanoid-ranged-profile.ts', 'THUMP_EXPLOSION_612')),
        code('thumpRadius', 'Rayon de l’explosion', THUMP_EXPLOSION_612.radius, sim('mechanoid-ranged-profile.ts', 'THUMP_EXPLOSION_612'), 'cases'),
        code('thumpWarmup', 'Visée de la termite', THUMP_CANNON_PROFILE_612.warmupCoreTicks / 60, sim('mechanoid-ranged-profile.ts', 'THUMP_CANNON_PROFILE_612'), 's'),
        code('impassable', 'Facteur contre un bâtiment infranchissable', THUMP_EXPLOSION_612.buildingImpassable, sim('mechanoid-ranged-profile.ts', 'THUMP_EXPLOSION_612')),
        code('passable', 'Facteur contre un autre bâtiment', THUMP_EXPLOSION_612.buildingPassable, sim('mechanoid-ranged-profile.ts', 'THUMP_EXPLOSION_612')),
        code('plant', 'Facteur contre une plante', THUMP_EXPLOSION_612.plant, sim('mechanoid-ranged-profile.ts', 'THUMP_EXPLOSION_612')),
        code('steel', 'Acier d’une carcasse', MECH_BUTCHER_PRODUCTS.termite[0]!.count, sim('corpse-market-value.ts', 'MECH_BUTCHER_PRODUCTS')),
        code('plasteel', 'Plastacier d’une carcasse', MECH_BUTCHER_PRODUCTS.termite[1]!.count, sim('corpse-market-value.ts', 'MECH_BUTCHER_PRODUCTS')),
      ],
      tables: [
        table('mecanoides-lourds', 'Mécanoïdes lourds', ['Mécanoïde', 'Vitesse', 'Taille', 'Armure tranchante', 'Armure contondante', 'Puissance de combat'],
          ([CENTIPEDE_BLASTER_612, CENTIPEDE_GUNNER_612, TERMITE_612] as const).map(def => [def.label, def.moveSpeed, def.bodySize, def.armor.sharp, def.armor.blunt, def.combatPower]),
          sim('mech-defenders-612.ts', 'TERMITE_612')),
      ],
      sources: [sim('mechanoid-ranged.ts', 'advanceMechanoidBurst612'), sim('bomb-system.ts', 'startThumpExplosion612'), sim('mechanoid-raid-composition.ts', 'MECH_GROUPS_612')],
      fidelity: 'core', fidelityNote: 'Races, armes et groupes du jeu de base depuis le schéma 612. Depuis le schéma 614, la termite d’un raid de percée tire sur les murs de son chemin (règle « Raids de percée ») ; dans un autre raid, elle suit l’assaut ordinaire et ne vise que les personnes.',
      notes: ['docs/development/mecanoides-defenseurs-612-20261214.md'], related: ['tir', 'armure', 'conteur.raids', 'conteur.fragments'],
    }),
    rule(K, {
      id: 'percee', title: 'Raids de percée',
      text: 'Au-delà de {threshold} points, un raid pirate peut choisir de percer les murs (avec ou sans évitement des tourelles), avec un poids qui monte jusqu’à {weightPeople} à {peopleTop} points ; un raid de mécanoïdes aussi, jusqu’à {weightMech} à {mechTop} points. Ses points sont multipliés par un facteur qui descend jusqu’à {factor} à {factorTop} points. Il arrive à pied au bord de la carte et ses premiers membres sont des briseurs : des grenadiers destructeurs ({maxBreachers} au plus, selon les points) chez les pirates et les civilisations extérieures, des briseurs tribaux armés d’une hache de percée chez les tribus, une termite chez les mécanoïdes (un groupe humain sans briseur de ce genre ne tire jamais cette stratégie). Le groupe trace un seul chemin jusqu’à un lit de la colonie, un bâtiment ou un colon, en traversant les murs et la roche naturelle : chaque bâtiment coûte {wallBase} plus {wallHp} par point de vie (le double pour un mur), une case de roche autant plus {rockExtra}, une case libre son coût de déplacement (sol, meubles, tas, plantes, neige, et {fire} pour une case en feu, {fireNext} par feu voisin), une pièce dans le brouillard qui abrite une ruche, un caisson cryogénique ancien ou une machine endormie {room} sur chacune de ses cases et de ses bords ; un bruit ajoute {noise} sur certaines cases pour varier le tracé. Les briseurs abattent un à un les bâtiments et la roche du chemin (la roche subit les explosions, les balles et les haches comme un mur), depuis une position de tir sûre à {maxRange} cases au plus (un tireur ordinaire fait de même avec son arme à feu, une rafale à la fois, sans jamais viser à travers un camarade, et une machine sans arme de destruction avec son canon quand aucun briseur ne peut abattre le mur ; un lance-roquettes à plusieurs charges ou un lance-roquettes de l’apocalypse tire seul, un coup sur cinq quand une cible de la colonie est choisie, et les autres cessent alors de tirer ; une arme qui ne blesse pas, brouillage ou fumée, laisse son porteur en escorte ; une flamme exige une cible inflammable) ; chaque autre membre escorte un briseur à {escortRanged} cases (tireur) ou {escortMelee} cases (mêlée) et erre à {wander} cases autour de lui. Le plan est revu toutes les {update} s, et refait quand le groupe atteint sa destination. Un membre attaque d’abord un ennemi à {fight} cases ; une machine blessée depuis moins de {harmed} s répond d’abord à tout ennemi à {harmedRadius} cases. Un raid humain abandonne après {giveUp} heures. Sans briseur capable d’abattre un mur, le groupe passe à l’assaut ordinaire.',
      values: [
        pinned('threshold', 'Points sous lesquels la percée n’est jamais tirée', 700, sim('raid-breach-614.ts', 'breachSelectionWeight614'), '[[700,0],[2000,.6]]'),
        pinned('weightPeople', 'Poids de la stratégie pour des humains', 0.6, sim('raid-breach-614.ts', 'breachSelectionWeight614'), '[[700,0],[2000,.6]]'),
        pinned('peopleTop', 'Points du poids le plus haut pour des humains', 2000, sim('raid-breach-614.ts', 'breachSelectionWeight614'), '[[700,0],[2000,.6]]'),
        pinned('weightMech', 'Poids de la stratégie pour des mécanoïdes', 0.25, sim('raid-breach-614.ts', 'breachSelectionWeight614'), '[[700,0],[1000,.25]]'),
        pinned('mechTop', 'Points du poids le plus haut pour des mécanoïdes', 1000, sim('raid-breach-614.ts', 'breachSelectionWeight614'), '[[700,0],[1000,.25]]'),
        pinned('factor', 'Facteur des points le plus bas', 0.5, sim('raid-breach-614.ts', 'breachPointsFactor614'), '[[100,1],[1000,.7],[5000,.5]]'),
        pinned('factorTop', 'Points du facteur le plus bas', 5000, sim('raid-breach-614.ts', 'breachPointsFactor614'), '[[100,1],[1000,.7],[5000,.5]]'),
        pinned('maxBreachers', 'Briseurs requis au plus', 4, sim('raid-breach-614.ts', 'minGoodBreachers614'), '[[0,1],[200,1],[1000,3],[4000,4]]'),
        pinned('wallBase', 'Coût d’un bâtiment sur le chemin', 20, sim('raid-breach-614.ts', 'breachPath614'), 'cost+=20+roundToInt614'),
        pinned('wallHp', 'Coût par point de vie', 0.015, sim('raid-breach-614.ts', 'breachPath614'), 'hitPoints(m,s)*F(.015)'),
        pinned('noise', 'Coût du bruit', 30, sim('raid-breach-614.ts', 'breachPath614'), 'cost+=30'),
        code('rockExtra', 'Supplément d’une case de roche naturelle', NATURAL_WALL_EXTRA_635, sim('raid-breach-635.ts', 'NATURAL_WALL_EXTRA_635')),
        pinned('fire', 'Coût d’une case en feu sur le chemin', 1000, sim('raid-breach-635.ts', 'breachDirectCosts635'), 'dx||dz?150:1000'),
        pinned('fireNext', 'Coût d’un feu voisin sur le chemin', 150, sim('raid-breach-635.ts', 'breachDirectCosts635'), 'dx||dz?150:1000'),
        code('room', 'Coût d’une case de pièce piégée', DANGEROUS_ROOM_COST_635, sim('raid-breach-635.ts', 'DANGEROUS_ROOM_COST_635')),
        code('harmed', 'Mémoire d’une blessure d’une machine briseuse', HARMED_RECENTLY_CORE_635 / 60, sim('raid-breach-635.ts', 'HARMED_RECENTLY_CORE_635'), 's'),
        code('harmedRadius', 'Rayon où une machine blessée se bat d’abord', HARMED_FIGHT_RADIUS_635, sim('raid-breach-635.ts', 'HARMED_FIGHT_RADIUS_635'), 'cases'),
        code('maxRange', 'Portée la plus longue d’un tir de percée', BREACH_MAX_RANGE_614, sim('raid-breach-614.ts', 'BREACH_MAX_RANGE_614'), 'cases'),
        pinned('escortRanged', 'Rayon d’escorte d’un tireur', '15 à 19', sim('raid-breach-614.ts', 'assignBreachDuties614'), 'F(15+F(draw()*4))', 'cases'),
        pinned('escortMelee', 'Rayon d’escorte en mêlée', '23 à 26', sim('raid-breach-614.ts', 'assignBreachDuties614'), 'F(23+F(draw()*3))', 'cases'),
        pinned('wander', 'Errance autour du briseur', 8, sim('raid-breach-behavior-614.ts', 'wanderCell614'), 'ESCORT_WANDER_RADIUS_614=8', 'cases'),
        code('update', 'Révision du plan', BREACH_UPDATE_TICKS_614 / 6, sim('raid-breach-614.ts', 'BREACH_UPDATE_TICKS_614'), 's'),
        pinned('fight', 'Rayon où un briseur se bat d’abord', 12, sim('raid-breach-behavior-614.ts', 'processBreachRaider614'), 'BREACH_FIGHT_RADIUS_614=12', 'cases'),
        code('giveUp', 'Abandon au plus tôt', BREACH_GIVE_UP_MIN_614 / 250, sim('raid-breach-614.ts', 'BREACH_GIVE_UP_MIN_614'), 'heures'),
      ],
      sources: [sim('raid-breach-strategy-614.ts', 'humanBreachWeight614'), sim('raid-breach-strategy-614.ts', 'chooseMechStrategy614'), sim('raid-breach-614.ts', 'findBuildingToBreach614'), sim('raid-breach-behavior-614.ts', 'mechBreachStep614'), sim('raid-breach-635.ts', 'dangerousRoomCosts635')],
      fidelity: 'adaptation', fidelityNote: 'ImmediateAttackBreaching et ImmediateAttackBreachingSmart du jeu de base depuis le schéma 614 (BreachingUtility, LordToil_AssaultColonyBreaching, JobGiver_AIBreaching, BreachingGrid). Adaptations : pas de « même pièce » exacte (une ligne dégagée en tient lieu) ; la hache frappe la roche sans animation de mêlée. Le briseur tribal, les civilisations extérieures et leurs grenadiers, les armes à feu ordinaires et le rôle de tireur seul existent depuis le schéma 622 ; la roche naturelle, le coût du terrain, les pièces piégées et la mémoire des blessures des machines depuis le schéma 635 ; le tir des machines ordinaires sur le mur, par rafales et sans viser un camarade, depuis le schéma 638.',
      notes: ['docs/development/raids-percee-614-20261214.md', 'docs/development/raids-percee-fin-635-20261219.md', 'docs/development/raids-arrivee-638-20261219.md'], related: ['saccage', 'tourelles', 'mecanoides-lourds', 'conteur.raids', 'arrivee-sape'],
    }),
    rule(K, {
      id: 'siege', title: 'Raids de siège',
      text: 'Un raid de pirates ou d’une civilisation extérieure peut choisir le siège à partir de {threshold} points, avec un poids qui monte jusqu’à {weight} à {weightTop} points ; une tribu ne l’assiège jamais, et les groupes pirates de mêlée seule ou d’explosifs ne le tirent pas. Ses points sont multipliés par un facteur qui descend de {factorLow} à {factorHigh} à {factorTop} points, et aucun membre ne coûte plus du quart des points. Il arrive à pied ou en capsules au bord de la carte, et marche jusqu’à un camp choisi hors de portée de la colonie (au moins {campFar} cases de tout colon et de tout bâtiment de la colonie, ou moins s’il n’en trouve pas). Une fois tous ses membres à {arrived} cases du camp, ou après {travel} heures, il installe le camp : des lignes de sacs de sable (tissu) ou de barricades (acier ou bois), de {linesMin} à {linesMax}, et un ou deux mortiers (un par {artyCost} points de camp, ces points valant de {campMin} à {campMax} % de ceux du raid) ; des capsules lâchent près du camp, interdits au joueur, les matériaux de tout cela (multipliés par {matMin} à {matMax}), {shells} obus explosifs ou incendiaires par mortier et {mealMin} à {mealMax} rations de survie par membre. Après {delay} s, une part de {buildersMin} à {buildersMax} des membres (au moins un) construit : elle va chercher les matériaux, les apporte, bâtit de vrais bâtiments de sa faction, puis sert les mortiers, en les chargeant d’obus et de canons de rechange ; les autres défendent le camp. Un mortier servi tire une fois sur deux sur un bâtiment de la colonie au hasard, sinon sur le colon le plus proche hors d’un toit épais. Toutes les {supplies} s, s’il reste moins de {replenishShells} obus près du camp, {shellCount} obus arrivent en capsule ; moins de {replenishMeals} rations, {mealCount} rations ; un canon par mortier usé. Le groupe passe à l’assaut quand chaque blessure ou perte d’un membre tire sa chance de {harm} %, quand {lost} % des membres sont perdus, quand plus personne ne peut construire, quand le camp n’a plus ni mortier ni plan, ou après {assaultMin} à {assaultMax} jours : les plans et chantiers sont alors annulés (les matériaux restent au sol), les bâtiments du camp perdent leur faction et peuvent aussitôt être revendiqués.',
      values: [
        pinned('threshold', 'Points sous lesquels le siège n’est jamais tiré', 500, sim('raid-siege-644.ts', 'SIEGE_STRATEGY_644'), 'weight:[[500,0],[1000,1.6]]'),
        pinned('weight', 'Poids le plus haut de la stratégie', 1.6, sim('raid-siege-644.ts', 'SIEGE_STRATEGY_644'), 'weight:[[500,0],[1000,1.6]]'),
        pinned('weightTop', 'Points du poids le plus haut', 1000, sim('raid-siege-644.ts', 'SIEGE_STRATEGY_644'), 'weight:[[500,0],[1000,1.6]]'),
        pinned('factorLow', 'Facteur des points à 0 point', 0.8, sim('raid-siege-644.ts', 'SIEGE_STRATEGY_644'), 'pointsFactor:[[0,.8],[5000,.65]]'),
        pinned('factorHigh', 'Facteur des points le plus bas', 0.65, sim('raid-siege-644.ts', 'SIEGE_STRATEGY_644'), 'pointsFactor:[[0,.8],[5000,.65]]'),
        pinned('factorTop', 'Points du facteur le plus bas', 5000, sim('raid-siege-644.ts', 'SIEGE_STRATEGY_644'), 'pointsFactor:[[0,.8],[5000,.65]]'),
        pinned('campFar', 'Distance la plus grande cherchée d’abord pour le camp', 70, sim('raid-siege-644.ts', 'findSiegePosition644'), '[70,60,50,40,30,20,100,10]', 'cases'),
        code('arrived', 'Rayon d’arrivée au camp', SIEGE_CORE_644.travelArrivedRadius, sim('raid-siege-644.ts', 'SIEGE_CORE_644'), 'cases'),
        code('travel', 'Marche la plus longue vers le camp', SIEGE_CORE_644.travelGiveUpCore / 2500, sim('raid-siege-644.ts', 'SIEGE_CORE_644'), 'heures'),
        code('linesMin', 'Lignes de couverture, au moins', SIEGE_CORE_644.coverCount[0], sim('raid-siege-644.ts', 'SIEGE_CORE_644')),
        code('linesMax', 'Lignes de couverture, au plus', SIEGE_CORE_644.coverCount[1], sim('raid-siege-644.ts', 'SIEGE_CORE_644')),
        pinned('campMin', 'Points du camp, part la plus basse', 20, sim('raid-siege-644.ts', 'newSiegeLord644'), 'points*(.2+.1*next())', '%'),
        pinned('campMax', 'Points du camp, part la plus haute', 30, sim('raid-siege-644.ts', 'newSiegeLord644'), 'points*(.2+.1*next())', '%'),
        pinned('matMin', 'Multiplicateur des matériaux, au moins', 1, sim('raid-siege-644.ts', 'initSiegeToil644'), 'range(w,1,1.2)'),
        pinned('matMax', 'Multiplicateur des matériaux, au plus', 1.2, sim('raid-siege-644.ts', 'initSiegeToil644'), 'range(w,1,1.2)'),
        code('mealMin', 'Rations par membre, au moins', SIEGE_CORE_644.mealsPerRaider[0], sim('raid-siege-644.ts', 'SIEGE_CORE_644')),
        code('mealMax', 'Rations par membre, au plus', SIEGE_CORE_644.mealsPerRaider[1], sim('raid-siege-644.ts', 'SIEGE_CORE_644')),
        code('assaultMin', 'Assaut au plus tôt', SIEGE_CORE_644.assaultDays[0], sim('raid-siege-644.ts', 'SIEGE_CORE_644'), 'jours'),
        code('assaultMax', 'Assaut au plus tard', SIEGE_CORE_644.assaultDays[1], sim('raid-siege-644.ts', 'SIEGE_CORE_644'), 'jours'),
        code('artyCost', 'Points de camp par mortier', SIEGE_CORE_644.artyCost, sim('raid-siege-644.ts', 'SIEGE_CORE_644')),
        code('shells', 'Obus livrés par mortier', SIEGE_CORE_644.initialShellsPerCannon, sim('raid-siege-644.ts', 'SIEGE_CORE_644')),
        code('delay', 'Délai avant la construction', SIEGE_CORE_644.startBuildingDelayCore / 60, sim('raid-siege-644.ts', 'SIEGE_CORE_644'), 's'),
        code('buildersMin', 'Part des bâtisseurs, au moins', SIEGE_CORE_644.builderFraction[0], sim('raid-siege-644.ts', 'SIEGE_CORE_644')),
        code('buildersMax', 'Part des bâtisseurs, au plus', SIEGE_CORE_644.builderFraction[1], sim('raid-siege-644.ts', 'SIEGE_CORE_644')),
        code('supplies', 'Contrôle des provisions', SIEGE_CORE_644.suppliesEveryCore / 60, sim('raid-siege-644.ts', 'SIEGE_CORE_644'), 's'),
        code('replenishShells', 'Seuil des obus', SIEGE_CORE_644.replenishAtShells, sim('raid-siege-644.ts', 'SIEGE_CORE_644')),
        code('shellCount', 'Obus livrés', SIEGE_CORE_644.shellReplenishCount, sim('raid-siege-644.ts', 'SIEGE_CORE_644')),
        code('replenishMeals', 'Seuil des rations', SIEGE_CORE_644.replenishAtMeals, sim('raid-siege-644.ts', 'SIEGE_CORE_644')),
        code('mealCount', 'Rations livrées', SIEGE_CORE_644.mealReplenishCount, sim('raid-siege-644.ts', 'SIEGE_CORE_644')),
        code('harm', 'Chance d’assaut par blessure', SIEGE_CORE_644.harmChance * 100, sim('raid-siege-644.ts', 'SIEGE_CORE_644'), '%'),
        code('lost', 'Pertes qui déclenchent l’assaut', SIEGE_CORE_644.lostFraction * 100, sim('raid-siege-644.ts', 'SIEGE_CORE_644'), '%'),
      ],
      sources: [sim('raid-siege-644.ts', 'siegeSelectionWeight644'), sim('raid-siege-644.ts', 'placeSiegeBlueprints644'), sim('raid-siege-644.ts', 'advanceSiegeLord644'), sim('raid-siege-644.ts', 'processSiegeRaider644'), sim('raid-spawn.ts', 'createRaidGroup')],
      fidelity: 'adaptation', fidelityNote: 'Siege du jeu de base depuis le schéma 644 (RaidStrategyWorker_Siege, LordJob_Siege, LordToil_Siege, SiegeBlueprintPlacer, RCellFinder.FindSiegePositionFrom). Adaptations : les plans et chantiers du camp ne sont pas des objets de la carte (le joueur ne les voit ni ne les détruit avant qu’ils soient bâtis), les capsules de ravitaillement posent leur contenu sans chute visible, une perte de membre ne compte qu’au tic suivant, la défense du camp suit le contrôleur de combat des raids.',
      notes: ['docs/development/siege-644-20261219.md'], related: ['percee', 'arrivee-sape', 'conteur.raids'],
    }),
    rule(K, {
      id: 'regroupement', title: 'Raids qui se regroupent avant l’assaut',
      text: 'Un raid qui attend avant d’attaquer (humain ou mécanoïde) marche d’abord vers un point de regroupement cherché comme un camp de siège, à {far} cases au moins de tout colon et de tout bâtiment de la colonie, moins si la carte n’en offre pas. Il s’y tient dans un rayon de {radius} cases pendant {delayMin} à {delayMax} tics, puis attaque ; il attaque plus tôt s’il perd trop des siens. Les mécanoïdes arrivent à pied d’un seul côté, à pied de plusieurs côtés, en capsules près d’un bord ou en capsules près de plusieurs bords. Chaque groupe séparé a son propre point de regroupement, et une arrivée en groupes laisse {groups} fois les points. La façon d’arriver est tirée avant les membres, et ceux-ci sont achetés avec les points qui restent.',
      values: [
        pinned('far', 'Distance la plus grande cherchée d’abord', 70, sim('raid-siege-644.ts', 'findSiegePosition644'), '[70,60,50,40,30,20,100,10]', 'cases'),
        pinned('radius', 'Rayon tenu autour du point', 28, sim('mechanoid-ranged.ts', 'mechStagePoint657'), '>28**2', 'cases'),
        pinned('delayMin', 'Attente au moins', 5000, sim('mechanoid-raids.ts', 'delayCore'), '5000+Math.floor(raidRandom(draft)*10000)', 'tics'),
        pinned('delayMax', 'Attente au plus', 15000, sim('mechanoid-raids.ts', 'delayCore'), '5000+Math.floor(raidRandom(draft)*10000)', 'tics'),
        code('groups', 'Facteur des points d’une arrivée en groupes', RAID_ARRIVAL_333['edge-drop-groups'].factor![0]![1], sim('raid-arrival-333.ts', 'RAID_ARRIVAL_333')),
      ],
      sources: [sim('mech-arrival-657.ts', 'drawMechArrival657'), sim('mech-arrival-657.ts', 'raidStagePoints657'), sim('raid-siege-644.ts', 'findSiegePosition644'), sim('raid-spawn.ts', 'createRaidGroup')],
      fidelity: 'core', fidelityNote: 'RaidStrategyWorker_StageThenAttack, LordToil_Stage et DropPodUtility du jeu de base ; capsules et groupes des mécanoïdes depuis le schéma 657. Les capsules des mécanoïdes gardent la forme et le bruit de celles des humains.',
      notes: ['docs/development/arrivee-mecanoides-657-20261222.md', 'docs/gameplay/raid-staging-v330.md', 'docs/gameplay/raid-arrival-v333.md'], related: ['siege', 'percee', 'conteur.raids'],
    }),
    rule(K, {
      id: 'enlevement-vol', title: 'Raids qui enlèvent, volent ou repartent satisfaits',
      text: 'Un raid d’une faction humaine qui attaque la colonie (assaut direct, assaut intelligent, attente puis assaut, percée, sapeurs) repart satisfait dès que les dégâts subis par la colonie dépassent une part tirée entre {fracMin} et {fracMax} de sa santé au début du raid (points de vie des bâtiments de la colonie plus {perColonist} par colon libre en pleine santé), et jamais moins de {minDamage} points. Après {harm} tics de jeu sans blessure dans le groupe, il regarde tous les {check} tics s’il peut enlever un colon à terre à moins de {kidnapRadius} cases d’un membre : ses membres vont alors le prendre (jusqu’à {kidnapJob} cases) et l’emportent par le bord ; un colon emporté hors de la carte appartient désormais à la faction des pillards. Il se met aussi à voler quand la valeur des objets les plus chers à moins de {stealRadius} cases de ses membres (au moins {minValue} d’argent chacun) dépasse un seuil tiré à sa naissance, entre {factorMin} et {factorMax} fois la somme des puissances de combat de ses membres ({powerFloor} au moins chacune) ; chaque voleur prend la pile entière ou ce qu’il peut porter, à moins de {stealJob} cases, et s’en va par le bord. Pendant {cover} tics, seuls ceux qui ont une cible hors de combat dangereux s’en chargent ; ensuite tous. Un raid dont la faction cesse d’être hostile s’en va aussitôt. Les sièges, les raids du réacteur du vaisseau et le raid du tutoriel ne le font pas ; un raid de mécanoïdes n’enlève ni ne vole.',
      values: [
        code('fracMin', 'Part des dégâts, au moins', SATISFIED_FRACTION_647[0] * 100, sim('raid-assault-647.ts', 'SATISFIED_FRACTION_647'), '%'),
        code('fracMax', 'Part des dégâts, au plus', SATISFIED_FRACTION_647[1] * 100, sim('raid-assault-647.ts', 'SATISFIED_FRACTION_647'), '%'),
        code('minDamage', 'Dégâts les plus bas', SATISFIED_MIN_DAMAGE_647, sim('raid-assault-647.ts', 'SATISFIED_MIN_DAMAGE_647')),
        code('harm', 'Délai depuis la dernière blessure', STEAL_HARM_CORE_647, sim('raid-steal-647.ts', 'STEAL_HARM_CORE_647'), 'tics'),
        code('check', 'Intervalle des contrôles', STEAL_CHECK_CORE_647, sim('raid-steal-647.ts', 'STEAL_CHECK_CORE_647'), 'tics'),
        pinned('kidnapRadius', 'Rayon de la victime au déclenchement', 8, sim('caravan-kidnap-lord-261.ts', 'advanceKidnapLord261'), 'findKidnapVictim261(w,p,8)', 'cases'),
        pinned('kidnapJob', 'Rayon de recherche de l’enlèvement', 18, sim('caravan-kidnap-lord-261.ts', 'processKidnapDuty261'), 'findKidnapVictim261(w,p,18)', 'cases'),
        code('stealRadius', 'Rayon du déclenchement du vol', STEAL_RADIUS_INITIAL_647, sim('raid-steal-647.ts', 'STEAL_RADIUS_INITIAL_647'), 'cases'),
        code('stealJob', 'Rayon de recherche du voleur', STEAL_RADIUS_ONGOING_647, sim('raid-steal-647.ts', 'STEAL_RADIUS_ONGOING_647'), 'cases'),
        code('minValue', 'Valeur la plus basse volée', STEAL_MIN_VALUE_647, sim('raid-steal-647.ts', 'STEAL_MIN_VALUE_647')),
        pinned('powerFloor', 'Puissance de combat comptée au moins', 100, sim('raid-assault-647.ts', 'stealThreshold647'), 'Math.max(power,100)'),
        code('cover', 'Durée de la couverture', STEAL_COVER_CORE_647, sim('raid-steal-647.ts', 'STEAL_COVER_CORE_647'), 'tics'),
        pinned('perColonist', 'Santé comptée par colon en pleine santé', 100, sim('raid-assault-647.ts', 'colonyHealthTotal647'), '*100'),
        pinned('factorMin', 'Facteur du seuil de vol, au moins', 2, sim('raid-assault-647.ts', 'stealThreshold647'), 'rangeFloat(2,10)'),
        pinned('factorMax', 'Facteur du seuil de vol, au plus', 10, sim('raid-assault-647.ts', 'stealThreshold647'), 'rangeFloat(2,10)'),
      ],
      sources: [sim('raid-assault-647.ts', 'bornAssaultLord647'), sim('raid-assault-647.ts', 'colonySatisfied647'), sim('raid-steal-647.ts', 'stealTriggered647'), sim('raid-steal-647.ts', 'findStealTarget647'), sim('raid-steal-647.ts', 'processPhysicalSteal647'), sim('raids.ts', 'advanceHumanRaidGroup')],
      fidelity: 'adaptation', fidelityNote: 'LordJob_AssaultColony du jeu de base depuis le schéma 647 (Trigger_FractionColonyDamageTaken, Trigger_KidnapVictimPresent, Trigger_HighValueThingsAround, Trigger_BecameNonHostileToPlayer, LordJob_Kidnap, LordJob_Steal, StealAIUtility, KidnapAIUtility, KidnappedPawnsTracker). Adaptations : les tics sont comptés par pas de dix ; seuls les dégâts aux bâtiments de la colonie et aux colons (balles, explosions, mêlée) comptent, pas ceux des animaux ni du feu sur les colons ; les cadavres ne sont pas volés ; le butin des pillards (raidLootMaker) n’est pas encore porté.',
      notes: ['docs/development/raids-enlevement-647-20261219.md'], related: ['siege', 'percee', 'conteur.raids'],
    }),
    rule(K, {
      id: 'arrivee-sape', title: 'Arrivée des raids et sape',
      text: 'Un raid à pied entre par une case du bord de la carte libre, praticable, sans toit ni brouillard, et reliée à la colonie comme dans le jeu de base : un colon peut l’atteindre, ou elle touche un bâtiment de la colonie, ou elle appartient au plus grand district qui touche le bord (les portes se franchissent, pas les murs ni la roche). Une colonie creusée dans la montagne sans aucune issue reçoit donc ses raids. Quand aucun chemin ne mène aux colons, même en abattant murs et portes, un pillard ou une machine de l’assaut ordinaire sape : il cherche le chemin qui traverse tout ce qui se détruit, la roche comprise (un mur coûte {wallBase} plus {wallHp} par point de vie, une porte {doorBase} plus {doorHp}, la roche comme un mur plus {naturalExtra}, un pas droit {step}, un pas en biais {diagonal}, sans couper le coin d’un mur ou d’un rocher), puis creuse le premier rocher de ce chemin depuis la case qui le précède : un coup de pioche de {pick} points toutes les {pickTicks} ÷ vitesse de minage tics, la vitesse d’un pillard ou d’une machine valant au moins {minSpeed}. Ce qui en sort est interdit au joueur. Un seul creuse un même rocher, les autres attendent à côté ; qui ne sait pas miner frappe la roche au corps à corps. Il repense son devoir après {expMin} à {expMax} tics ou dès qu’il est blessé. Un mur ou une porte sur ce chemin reçoit une grenade de qui en porte, sinon des coups au corps à corps.',
      values: [
        code('wallBase', 'Coût de base d’un mur ou d’un rocher sur le chemin de sape', SAPPER_COSTS_638.wallBase, sim('raid-sapper-638.ts', 'SAPPER_COSTS_638')),
        code('wallHp', 'Coût par point de vie d’un mur ou d’un rocher', SAPPER_COSTS_638.wallPerHitPoint, sim('raid-sapper-638.ts', 'SAPPER_COSTS_638')),
        code('naturalExtra', 'Supplément d’un rocher', SAPPER_COSTS_638.naturalExtra, sim('raid-sapper-638.ts', 'SAPPER_COSTS_638')),
        code('doorBase', 'Coût de base d’une porte', SAPPER_COSTS_638.doorBase, sim('raid-sapper-638.ts', 'SAPPER_COSTS_638')),
        code('doorHp', 'Coût par point de vie d’une porte', SAPPER_COSTS_638.doorPerHitPoint, sim('raid-sapper-638.ts', 'SAPPER_COSTS_638')),
        pinned('step', 'Coût d’un pas droit sur le chemin de sape', 13, sim('raid-sapper-638.ts', 'sapperPath650'), 'STEP_COST_638=13'),
        pinned('diagonal', 'Coût d’un pas en biais', 18, sim('raid-sapper-638.ts', 'sapperPath650'), 'DIAGONAL_COST_650=18'),
        code('pick', 'Dégâts d’un coup de pioche à la roche naturelle', PICK_DAMAGE, sim('mining-rules.ts', 'PICK_DAMAGE')),
        code('pickTicks', 'Tics d’un coup de pioche à vitesse 1', PICK_TICKS * 10, sim('mining-rules.ts', 'PICK_TICKS'), 'tics'),
        code('minSpeed', 'Vitesse de minage minimale d’un pillard', NPC_MIN_MINING_SPEED_638, sim('raid-sapper-638.ts', 'NPC_MIN_MINING_SPEED_638')),
        code('expMin', 'Expiration la plus courte du travail de sape', SAP_EXPIRY_638[0], sim('raid-sapper-638.ts', 'SAP_EXPIRY_638'), 'tics'),
        code('expMax', 'Expiration la plus longue du travail de sape', SAP_EXPIRY_638[1], sim('raid-sapper-638.ts', 'SAP_EXPIRY_638'), 'tics'),
      ],
      sources: [sim('raid-colony-reach-638.ts', 'colonyReach638'), sim('raid-space.ts', 'raidEdgeCandidates'), sim('raid-space.ts', 'raidRoute'), sim('raid-sapper-638.ts', 'advanceSap638')],
      fidelity: 'adaptation', fidelityNote: 'Reachability.CanReachColony, RCellFinder.TryFindRandomPawnEntryCell, JobGiver_AISapper, DigUtility.PassBlockerJob et JobDriver_Mine du jeu de base, depuis le schéma 638 (le comportement vaut aussi pour les anciennes parties). Adaptations : la taille d’un district se compte en régions de 12 × 12 cases comme dans le jeu de base, mais le chemin de sape n’est cherché que quand aucun chemin à travers murs et portes n’existe ; les bêtes de la colonie ne comptent pas pour l’accès.',
      notes: ['docs/development/raids-arrivee-638-20261219.md'], related: ['percee', 'saccage', 'conteur.raids'],
    }),
    rule(K, {
      id: 'sapeurs', title: 'Raids de sapeurs',
      text: 'À partir de {weightFrom} points, les pirates, les tribus et les étrangers peuvent choisir de contourner les défenses : cette stratégie a un poids de {weightAt} à {weightTo} points et au-delà (l’assaut direct a un poids de {direct}). Le raid arrive par le bord, à pied ou en capsules, en un ou plusieurs groupes, et ses points sont réduits (facteur {factorMin} à zéro point, {factorMax} à {factorPoints}). Son premier membre est toujours d’un genre qui peut saper et sait miner (niveau {miner} au moins). Le groupe vise un endroit de la colonie, un lit d’abord, en évitant les tourelles qu’il connaît. Les bons sapeurs, qui savent miner et portent des grenades ou une hache de brèche, ouvrent le chemin ; s’il n’y en a pas, le meilleur mineur le fait. Ils creusent la roche, abattent à la pioche les murs et les portes ({wallHit} points de vie par coup) ou les font sauter à la grenade. Les autres les escortent, à {meleeMin} à {meleeMax} cases au corps à corps, {rangedMin} à {rangedMax} avec une arme à distance. Quand un sapeur tombe, les rôles sont tirés de nouveau ; sans aucun sapeur, tout le groupe attaque comme un raid ordinaire. Il renonce après {giveUpMin} à {giveUpMax} tics.',
      values: [
        code('weightFrom', 'Points à partir desquels la stratégie est possible', SAPPER_WEIGHT_650[0][0], sim('raid-sappers-650.ts', 'SAPPER_WEIGHT_650')),
        code('weightAt', 'Poids de la stratégie', SAPPER_WEIGHT_650[1][1], sim('raid-sappers-650.ts', 'SAPPER_WEIGHT_650')),
        pinned('direct', 'Poids de l’assaut direct', 1, sim('raid-spawn.ts', 'createRaidGroup'), '(2+smart+2*breach+siege+sapper)'),
        code('weightTo', 'Points où ce poids est atteint', SAPPER_WEIGHT_650[1][0], sim('raid-sappers-650.ts', 'SAPPER_WEIGHT_650')),
        code('factorMin', 'Facteur des points, petit raid', SAPPER_POINTS_FACTOR_650[0][1], sim('raid-sappers-650.ts', 'SAPPER_POINTS_FACTOR_650')),
        code('factorMax', 'Facteur des points, grand raid', SAPPER_POINTS_FACTOR_650[1][1], sim('raid-sappers-650.ts', 'SAPPER_POINTS_FACTOR_650')),
        code('factorPoints', 'Points du plus petit facteur', SAPPER_POINTS_FACTOR_650[1][0], sim('raid-sappers-650.ts', 'SAPPER_POINTS_FACTOR_650')),
        code('miner', 'Niveau de minage d’un sapeur', SAPPER_MINING_LEVEL_650, sim('raid-sappers-650.ts', 'SAPPER_MINING_LEVEL_650')),
        code('wallHit', 'Dégâts d’un coup de pioche à un mur', SAP_STRUCTURE_DAMAGE_650, sim('raid-sapper-638.ts', 'SAP_STRUCTURE_DAMAGE_650')),
        code('meleeMin', 'Escorte au corps à corps, au moins', SAPPER_ESCORT_MELEE_650[0], sim('raid-sappers-650.ts', 'SAPPER_ESCORT_MELEE_650'), 'cases'),
        code('meleeMax', 'Escorte au corps à corps, au plus', SAPPER_ESCORT_MELEE_650[1], sim('raid-sappers-650.ts', 'SAPPER_ESCORT_MELEE_650'), 'cases'),
        code('rangedMin', 'Escorte à distance, au moins', SAPPER_ESCORT_RANGED_650[0], sim('raid-sappers-650.ts', 'SAPPER_ESCORT_RANGED_650'), 'cases'),
        code('rangedMax', 'Escorte à distance, au plus', SAPPER_ESCORT_RANGED_650[1], sim('raid-sappers-650.ts', 'SAPPER_ESCORT_RANGED_650'), 'cases'),
        code('giveUpMin', 'Renoncement, au plus tôt', SAP_GIVE_UP_MIN_650 * 10, sim('raid-sappers-650.ts', 'SAP_GIVE_UP_MIN_650'), 'tics'),
        code('giveUpMax', 'Renoncement, au plus tard', (SAP_GIVE_UP_MIN_650 + SAP_GIVE_UP_SPAN_650 - 1) * 10, sim('raid-sappers-650.ts', 'SAP_GIVE_UP_SPAN_650'), 'tics'),
      ],
      sources: [sim('raid-sappers-650.ts', 'sapperSelectionWeight650'), sim('raid-sappers-650.ts', 'chooseSapperComposition650'), sim('raid-sappers-650.ts', 'updateSapperLord650'), sim('raid-sapper-behavior-650.ts', 'processSapperRaider650')],
      fidelity: 'adaptation', fidelityNote: 'ImmediateAttackSappers, RaidStrategyWorker_ImmediateAttackSappers, SappersUtility, LordToil_AssaultColonySappers et les devoirs Sapper et Escort du jeu de base depuis le schéma 650. Adaptations : les tics sont comptés par pas de dix ; un pillard refusé par la stratégie est tiré de nouveau par un flux privé.',
      notes: ['docs/development/sapeurs-butin-650-20261222.md'], related: ['arrivee-sape', 'percee', 'enlevement-vol', 'conteur.raids'],
    }),
    rule(K, {
      id: 'butin-pillards', title: 'Butin porté par les pillards',
      text: 'Les raids ennemis arrivent avec des biens répartis dans leurs inventaires. Leur valeur dépend des points de la menace (tableau), divisés par l’échelle des menaces de la difficulté (comptée entre {threatMin} et {threatMax}) puis multipliés par le réglage « Butin des raids » : un raid de même force rapporte moins dans une partie difficile. Un siège n’en apporte pas. Les biens sont tirés parmi ceux de la faction ; le pillard le plus fort est servi d’abord et chacun reçoit environ {mass} kilogrammes avant le suivant. Un pillard mort ou à terre lâche ce qu’il porte ; celui qui s’enfuit l’emporte. Une machine détruite laisse le sien à côté de sa carcasse.',
      values: [
        code('mass', 'Masse servie à chaque pillard', LOOT_MASS_PER_BODY_650, sim('raid-loot-650.ts', 'LOOT_MASS_PER_BODY_650'), 'kg'),
        pinned('threatMin', 'Échelle des menaces comptée au moins', 0.3, sim('raid-loot-650.ts', 'raidLootDifficulty650'), 'Math.min(Math.max(F(threat),F(.3)),10)'),
        pinned('threatMax', 'Échelle des menaces comptée au plus', 10, sim('raid-loot-650.ts', 'raidLootDifficulty650'), 'Math.min(Math.max(F(threat),F(.3)),10)'),
      ],
      tables: [
        table('valeur', 'Valeur du butin selon les points', ['Points', 'Faction humaine', 'Mécanoïdes'], raidLootCurve650('pirate').map(([points, value], i) => [points, value, raidLootCurve650('mechanoid')[i]![1]]), sim('raid-loot-650.ts', 'raidLootCurve650')),
        table('biens', 'Biens possibles', ['Faction', 'Biens'], ([['pirate', 'Pirates'], ['outlander', 'Étrangers'], ['tribe', 'Tribus'], ['mechanoid', 'Mécanoïdes']] as const).map(([family, label]) => [label, RAID_LOOT_MAKERS_650[family].map(item => ITEM_DEFINITIONS[item].label).join(', ')]), sim('raid-loot-650.ts', 'RAID_LOOT_MAKERS_650')),
      ],
      sources: [sim('raid-loot-650.ts', 'makeRaidLoot650'), sim('raid-loot-650.ts', 'distributeRaidLoot650'), sim('raid-loot-650.ts', 'raidLootDifficulty650'), sim('raid-loot-drop-650.ts', 'dropMechLoot650')],
      fidelity: 'adaptation', fidelityNote: 'IncidentWorker_RaidEnemy.GenerateRaidLoot, ThingSetMaker_MarketValue et RaidLootDistributor du jeu de base depuis le schéma 650. Adaptations : le butin est tiré par un flux privé du raid ; une machine n’a pas d’inventaire visible, son raid garde sa part jusqu’à sa destruction.',
      notes: ['docs/development/sapeurs-butin-650-20261222.md'], related: ['lacher', 'enlevement-vol', 'conteur.raids'],
    }),
    rule(K, {
      id: 'arme-ramassee-659', title: 'Ramasser une arme en plein assaut',
      text: 'Un assaillant sans arme à distance, ou un prisonnier qui s’évade, prend une meilleure arme posée à moins de {reach} cases : une arme à distance vaut mieux qu’une arme de mêlée, et une arme de mêlée ne compte qu’à partir de {dps} points de dégâts par seconde. Il ne prend ni une arme verrouillée pour un autre, ni une arme en flammes, ni une lame de bois ou de pierre. Un évadé ne prend qu’une arme de mêlée et la perd quand son évasion prend fin.',
      values: [
        code('reach', 'Distance', WEAPON_REACH_659, sim('pick-weapon-659.ts', 'WEAPON_REACH_659'), 'cases'),
        code('dps', 'Dégâts par seconde nécessaires', MELEE_WEAPON_DPS_659, sim('pick-weapon-659.ts', 'MELEE_WEAPON_DPS_659')),
      ],
      sources: [sim('pick-weapon-659.ts', 'pickUpWeapon659')],
      fidelity: 'core', fidelityNote: 'JobGiver_PickUpOpportunisticWeapon, schéma 659. Écarts : un évadé ne tire pas dans Elsewhere, donc il ignore les armes à distance ; ceintures et objets utilitaires ne sont pas ramassés.',
      notes: ['docs/development/avis-recits-sante-659-20261222.md'], related: ['lacher'],
    }),
    rule(K, {
      id: 'lacher', title: 'Ce que lâche une personne à terre ou morte',
      text: 'Une personne qui tombe à terre hors d’un lit, ou qui meurt, lâche autour d’elle ce qu’elle tient, son arme (interdite) et tout son inventaire : repas, médicaments, drogues de combat. Couchée dans un lit, une personne à terre garde ses affaires. Chaque objet tombé hors de la zone domestique est interdit ; dans la zone, il reste autorisé ; un objet sans place libre reste sur elle. Une personne portée par une autre ou en voyage ne lâche rien. À la mort, le corps reste sur sa case et devient un cadavre au sol, interdit lui aussi hors de la zone domestique, sauf une bête tuée par son chasseur, désignée pour la chasse ou à abattre. Un cadavre interdit n’est ni porté en terre, ni rangé, ni dépecé, ni mangé par les animaux de la colonie, jusqu’à ce que le joueur l’autorise ; l’ordre « Dépouiller » l’autorise.',
      sources: [sim('incapacitation-drop-577.ts', 'dropIncapacitatedInventory577'), sim('corpse-forbid-579.ts', 'forbidPlacedCorpse579'), sim('corpse-forbid-579.ts', 'animalCorpseStaysAllowed579')],
      fidelity: 'core', fidelityNote: 'Inventaire lâché depuis le schéma 577, cadavres interdits depuis le schéma 579.',
      notes: ['docs/development/lacher-inventaire-577-20261211.md', 'docs/development/cadavres-interdits-579-20261211.md'], related: ['construction.zone-domestique', 'sante.capacites'],
    }),
  ],
};

const W = 'climat';
export const CLIMATE_DOMAIN: RuleDomain = {
  id: W, label: 'Température, météo et feu', coverage: 'partial',
  missing: ['Échanges de chaleur entre pièces en détail', 'Neige et dégel', 'Éclipse, aurore et éruption solaire'],
  summary: 'Température extérieure et des pièces, météo, vagues de froid ou de chaleur, incendies.',
  rules: [
    rule(W, {
      id: 'temperature-exterieure', title: 'Température extérieure',
      text: 'La température suit la saison selon la latitude, plus une oscillation quotidienne de {daily} degrés autour de la moyenne. Une vague de chaleur ajoute jusqu’à {heat} degrés, une vague de froid {cold} (une au plus tous les {coldCooldown} jours), un hiver volcanique {volcanic}.',
      values: [
        pinned('daily', 'Amplitude quotidienne', 7, sim('site-climate.ts', 'seasonalOutdoorTemperature'), '+7*Math.cos(2*Math.PI*(civil%TICKS_PER_DAY/TICKS_PER_DAY+.32))'),
        pinned('heat', 'Vague de chaleur', 17, sim('heatwave.ts', 'heatwaveOffset'), '17*Math.max(0,Math.min(1,(tick-a.start)/1200'),
        code('cold', 'Vague de froid', COLD_SNAP_MAX_OFFSET, sim('cold-snap.ts', 'COLD_SNAP_MAX_OFFSET')),
        code('coldCooldown', 'Délai entre deux vagues de froid', days(COLD_SNAP_COOLDOWN), sim('cold-snap.ts', 'COLD_SNAP_COOLDOWN')),
        code('volcanic', 'Hiver volcanique', VOLCANIC_WINTER_TEMPERATURE310, sim('volcanic-winter-state-310.ts', 'VOLCANIC_WINTER_TEMPERATURE310')),
      ],
      tables: [table('climats', 'Climats de référence', ['Climat', 'Moyenne (°C)', 'Pluie (mm par an)', 'Latitude'],
        Object.entries(CLIMATE_DEFINITIONS).map(([id, c]) => [id, c.meanTemperature, c.rainfall, c.latitude]), sim('site-climate.ts', 'CLIMATE_DEFINITIONS'))],
      fidelity: 'core', notes: ['docs/development/temperature.md', 'docs/development/site-climate.md', 'docs/gameplay/climate-incidents-v265.md', 'docs/gameplay/volcanic-winter-v310.md'], related: ['pieces', 'temps.calendrier', 'plantes.croissance'],
    }),
    rule(W, {
      id: 'pieces', title: 'Température des pièces',
      text: 'Chaque pièce échange sa chaleur avec l’extérieur selon sa part sans toit et avec ses voisines à travers murs et portes. Sous la roche épaisse, le toit n’échange rien avec l’extérieur et rafraîchit la pièce vers {deepRoof} °C quand elle est plus chaude : une base creusée dans la montagne reste fraîche en été. Un radiateur chauffe moins à mesure que la pièce approche de {heaterMax} °C ; un climatiseur déplace la chaleur d’un côté vers l’autre.',
      values: [code('deepRoof', 'Température sous la roche épaisse (°C)', DEEP_ROOF_TEMPERATURE, sim('temperature.ts', 'DEEP_ROOF_TEMPERATURE')), pinned('heaterMax', 'Arrêt du radiateur', 120, sim('heater.ts', 'applyHeaterHeat'), '(120-room.temperature)/100')],
      sources: [sim('temperature.ts', 'advanceTemperature'), sim('cooler.ts', 'newCoolerState')],
      fidelity: 'adaptation', fidelityNote: 'La moyenne de tous les murs remplace l’échantillon aléatoire du jeu de base.', notes: ['docs/development/temperature.md', 'docs/gameplay/vent-v383.md'], related: ['temperature-exterieure', 'energie.consommation'],
    }),
    rule(W, {
      id: 'meteo', title: 'Météo',
      text: 'Le temps est tiré au poids, corrigé par les précipitations du lieu et filtré par la température ; il dure de quelques heures à plusieurs jours et se mêle au précédent pendant {blend} tics du jeu de base. Il ralentit la marche et gêne la visée à découvert.',
      values: [pinned('blend', 'Transition', 4000, sim('weather.ts', 'weatherTransition'), 'ageCore/4000')],
      tables: [table('meteo', 'Temps possibles', ['Temps', 'Poids', 'Facteur de marche', 'Facteur de visée', 'Orage'],
        Object.values(WEATHER).map(w => [w.label, w.weight, w.movement, w.accuracy, w.storm ? 'oui' : 'non']), sim('weather-definitions.ts', 'WEATHER'))],
      fidelity: 'core', notes: ['docs/development/weather-precipitation-v166.md'], related: ['combat.tir', 'deplacement.marche'],
    }),
    rule(W, {
      id: 'feu', title: 'Incendies',
      text: 'Un feu mesure entre {min} et {max}. Il est examiné tous les {pulse} tics du jeu de base : il brûle ce qui l’entoure, grossit selon le combustible et, au-delà de la taille un, se propage à une case voisine ou par une braise. L’intervalle de propagation va de cent cinquante tics du jeu de base à {fastest} pour un grand feu. La pluie et les pompiers l’éteignent.',
      values: [
        code('min', 'Taille minimale', FIRE_MIN_SIZE, sim('fire-rules.ts', 'FIRE_MIN_SIZE')),
        code('max', 'Taille maximale', FIRE_MAX_SIZE, sim('fire-rules.ts', 'FIRE_MAX_SIZE')),
        code('pulse', 'Intervalle d’examen', FIRE_COMPLEX_CORE, sim('fire-rules.ts', 'FIRE_COMPLEX_CORE')),
        code('fastest', 'Propagation la plus rapide', fireSpreadInterval(FIRE_MAX_SIZE), sim('fire-rules.ts', 'fireSpreadInterval')),
      ],
      fidelity: 'core', notes: ['docs/development/fires.md', 'docs/gameplay/firefoam-v469.md'], related: ['energie.court-circuit'],
    }),
    rule(W, {
      id: 'feu-ordre', title: 'Ordre d’éteindre les feux',
      text: 'Un colon à qui l’on désigne un feu l’éteint même hors de la zone domestique et sans priorité de lutte contre le feu. Quand ce feu est éteint, il passe au feu le plus proche (distance au carré) que personne d’autre n’est déjà en train de combattre, jusqu’à ce que {limit} tics du jeu de base de combat soient écoulés ; un feu qu’il ne peut pas atteindre met fin à l’ordre.',
      values: [code('limit', 'Durée maximale de l’ordre (tics du jeu de base)', FIREFIGHT_ORDER_LIMIT_CORE, sim('fire-rules.ts', 'FIREFIGHT_ORDER_LIMIT_CORE'))],
      sources: [sim('firefighting.ts', 'processFirefighting')],
      fidelity: 'adaptation', fidelityNote: 'Le jeu de base met en file tous les feux autour de la case cliquée ; ici le colon cherche le suivant le plus proche quand le feu en cours s’éteint.',
      notes: ['docs/development/travaux-audit-623-20261215.md'], related: ['feu'],
    }),
    rule(W, {
      id: 'feu-reactions-659', title: 'Fuir le feu et se jeter à l’eau',
      text: 'Une personne en flammes cherche d’abord de l’eau autour d’elle, au hasard, dans un carré de {start} cases qui s’élargit jusqu’à {max} cases au plus. Les animaux sauvages fuient quand au moins {fires} feux brûlent à moins de {radius} cases, dont un à moins de {near}. Un air plus chaud de {margin} degrés que ce qu’une personne supporte la brûle d’au moins {least} points.',
      values: [
        code('start', 'Premier rayon', WATER_START_RADIUS_659, sim('jump-in-water-659.ts', 'WATER_START_RADIUS_659'), 'cases'),
        code('max', 'Dernier rayon, au plus', WATER_MAX_RADIUS_659[1], sim('jump-in-water-659.ts', 'WATER_MAX_RADIUS_659'), 'cases'),
        code('fires', 'Feux qui font fuir', FLEE_FIRES_659, sim('animal-flee-659.ts', 'FLEE_FIRES_659')),
        code('radius', 'Rayon compté', FLEE_FIRE_RADIUS_659, sim('animal-flee-659.ts', 'FLEE_FIRE_RADIUS_659'), 'cases'),
        code('near', 'Feu le plus proche', FLEE_FIRE_NEAR_659, sim('animal-flee-659.ts', 'FLEE_FIRE_NEAR_659'), 'cases'),
        code('margin', 'Chaleur qui brûle', AIR_BURN_MARGIN_659, sim('air-burn-659.ts', 'AIR_BURN_MARGIN_659'), '°C'),
        code('least', 'Brûlure minimale', AIR_BURN_LEAST_659, sim('air-burn-659.ts', 'AIR_BURN_LEAST_659')),
      ],
      sources: [sim('jump-in-water-659.ts', 'waterGoal659'), sim('animal-flee-659.ts', 'animalsFleeFire659'), sim('air-burn-659.ts', 'airBurn659')],
      fidelity: 'core', fidelityNote: 'JobGiver_JumpInWater, FleeUtility et HediffGiver_Heat, schéma 659. Écart : les feux sont comptés à vol d’oiseau au lieu d’un parcours des régions.',
      notes: ['docs/development/avis-recits-sante-659-20261222.md'], related: ['feu'],
    }),
    rule(W, {
      id: 'debris-659', title: 'Débris d’un vaisseau ou d’une météorite',
      text: 'Un morceau de vaisseau qui s’écrase projette de {slagMin} à {slagMax} blocs de scories et de {rubbleMin} à {rubbleMax} gravats, surtout loin derrière lui. Une météorite en fait autant, cinq fois moins loin.',
      values: [
        code('slagMin', 'Scories, au moins', SHRAPNEL_COUNTS_659.metal[0], sim('skyfaller-shrapnel-659.ts', 'SHRAPNEL_COUNTS_659')),
        code('slagMax', 'Scories, au plus', SHRAPNEL_COUNTS_659.metal[1], sim('skyfaller-shrapnel-659.ts', 'SHRAPNEL_COUNTS_659')),
        code('rubbleMin', 'Gravats, au moins', SHRAPNEL_COUNTS_659.rubble[0], sim('skyfaller-shrapnel-659.ts', 'SHRAPNEL_COUNTS_659')),
        code('rubbleMax', 'Gravats, au plus', SHRAPNEL_COUNTS_659.rubble[1], sim('skyfaller-shrapnel-659.ts', 'SHRAPNEL_COUNTS_659')),
      ],
      sources: [sim('skyfaller-shrapnel-659.ts', 'throwShrapnel659')],
      fidelity: 'core', notes: ['docs/development/avis-recits-sante-659-20261222.md'],
    }),
    rule(W, {
      id: 'retombees', title: 'Retombées toxiques',
      text: 'Les retombées toxiques ne peuvent survenir qu’après le jour {first} et au plus une fois tous les {cooldown} jours ; elles empoisonnent les personnes et les plantes à découvert.',
      values: [
        code('first', 'Premier jour possible', TOXIC_FALLOUT_FIRST_DAY294, sim('toxic-fallout-state-294.ts', 'TOXIC_FALLOUT_FIRST_DAY294')),
        code('cooldown', 'Délai', TOXIC_FALLOUT_COOLDOWN_DAYS294, sim('toxic-fallout-state-294.ts', 'TOXIC_FALLOUT_COOLDOWN_DAYS294')),
      ],
      fidelity: 'core', notes: ['docs/gameplay/toxic-fallout-v481.md'], related: ['conteur.divers'],
    }),
  ],
};

const E = 'energie';
const consumers = Object.keys(STRUCTURE_DEFINITIONS).filter(kind => isPowerTrader(kind))
  .map(kind => [kind, powerDemand({ kind, heater: { high: true }, cooler: { high: true } } as unknown as Structure)] as [string, number])
  .filter(([, watts]) => watts > 0);
export const POWER_DOMAIN: RuleDomain = {
  id: E, label: 'Électricité', coverage: 'partial',
  missing: ['Délestage et redémarrage en détail', 'Éruption solaire'],
  summary: 'Générateurs, batteries, consommateurs, pannes et courts-circuits.',
  rules: [
    rule(E, {
      id: 'production', title: 'Production',
      text: 'Un générateur à bois ou à carburant donne {fuel} W, un panneau solaire jusqu’à {solar} W selon la lumière et les cases à découvert, une éolienne {wind} W au vent nominal, une centrale géothermique {geo} W. Un bâtiment se raccorde à un conducteur à {range} cases au plus.',
      values: [
        code('fuel', 'Générateur', POWER_OUTPUT, sim('power-rules.ts', 'POWER_OUTPUT'), 'W'),
        code('solar', 'Solaire', SOLAR_MAX_OUTPUT, sim('solar-rules.ts', 'SOLAR_MAX_OUTPUT'), 'W'),
        code('wind', 'Éolien', WIND_RATED_OUTPUT, sim('wind-rules.ts', 'WIND_RATED_OUTPUT'), 'W'),
        code('geo', 'Géothermie', GEOTHERMAL_POWER_WATTS_264, sim('geothermal-state-264.ts', 'GEOTHERMAL_POWER_WATTS_264'), 'W'),
        code('range', 'Portée de raccordement', CONNECTION_RANGE, sim('power-rules.ts', 'CONNECTION_RANGE')),
      ],
      fidelity: 'core', notes: ['docs/development/power.md', 'docs/development/wind-heater.md', 'docs/gameplay/geothermal-power-v440.md'], related: ['batteries', 'consommation'],
    }),
    rule(E, {
      id: 'consommation', title: 'Consommation',
      text: 'Chaque appareil branché consomme une puissance fixe tant qu’il est allumé.',
      tables: [table('consommateurs', 'Consommateurs', ['Appareil', 'Puissance (W)'], sorted(consumers, c => c[0]), sim('power-rules.ts', 'powerDemand'))],
      fidelity: 'core', notes: ['docs/development/power.md'], related: ['production'],
    }),
    rule(E, {
      id: 'batteries', title: 'Batteries',
      text: 'Une batterie stocke {capacity} watts-jours. Un surplus la charge avec un rendement de moitié ; chaque batterie perd {leak} W en continu.',
      values: [
        code('capacity', 'Capacité', BATTERY_CAPACITY / BATTERY_ENERGY_SCALE, sim('power-battery.ts', 'BATTERY_CAPACITY')),
        code('leak', 'Fuite', BATTERY_LEAK_PER_CORE_TICK * CORE_DAY / BATTERY_ENERGY_SCALE, sim('power-battery.ts', 'BATTERY_LEAK_PER_CORE_TICK'), 'W'),
      ],
      fidelity: 'core', notes: ['docs/development/power.md'], related: ['production', 'court-circuit'],
    }),
    rule(E, {
      id: 'pannes', title: 'Pannes',
      text: 'Un appareil sujet aux pannes tombe en panne en moyenne une fois tous les {mtb} jours ; un colon le répare avec un composant.',
      values: [code('mtb', 'Délai moyen', BREAKDOWN_MTB_CORE_TICKS / CORE_DAY, sim('breakdowns.ts', 'BREAKDOWN_MTB_CORE_TICKS'), 'jours')],
      fidelity: 'core', notes: ['docs/development/breakdown-v144.md'], related: ['consommation'],
    }),
    rule(E, {
      id: 'court-circuit', title: 'Court-circuit',
      text: 'Un court-circuit vide toutes les batteries du réseau en une explosion de flammes si l’une d’elles contient plus de {energy} watts-jours ; sinon il allume un petit feu près du conducteur. Il ne revient pas avant {cooldown} jours.',
      values: [
        pinned('energy', 'Énergie déclenchant l’explosion', 20, sim('short-circuit.ts', 'resolveSelectedShortCircuit'), 'batteryWattDays(s.battery!)>20'),
        code('cooldown', 'Délai', days(SHORT_CIRCUIT_COOLDOWN), sim('short-circuit.ts', 'SHORT_CIRCUIT_COOLDOWN')),
      ],
      fidelity: 'core', notes: ['docs/gameplay/short-circuit-v266.md'], related: ['batteries', 'climat.feu'],
    }),
    rule(E, {
      id: 'batiments-speciaux', title: 'Émetteur psychique, cellule vanométrique et chimioréacteur infini',
      text: 'Ces trois bâtiments ne se construisent pas : ils arrivent en paquet comme récompense de quête et s’installent. La cellule d’énergie vanométrique, longue de deux cases, donne {cell} W sans combustible et éclaire sur {glow} cases. L’émetteur psychique consomme {emanatorW} W ; alimenté, il donne +{mood} d’humeur, multiplié par la sensibilité psychique, à toute personne de la carte à {radius} cases ou moins, même à travers les murs. Le chimioréacteur infini, carré de deux cases de côté, consomme {reactorW} W ; alimenté, il pose {count} biocarburant sur une case libre à côté de lui tous les {days} jours, compte à rebours remis à zéro à chaque installation. L’émetteur et le réacteur tombent en panne et s’éteignent à la main ; la cellule jamais.',
      values: [
        code('cell', 'Production de la cellule', SPECIAL_BUILDINGS_641['vanometric-power-cell'].powerWatts, sim('special-buildings-data-641.ts', 'SPECIAL_BUILDINGS_641'), 'W'),
        code('glow', 'Rayon de lumière de la cellule', VANOMETRIC_GLOW_641.radius, sim('special-buildings-data-641.ts', 'VANOMETRIC_GLOW_641'), 'cases'),
        code('emanatorW', 'Consommation de l’émetteur', SPECIAL_BUILDINGS_641['psychic-emanator'].powerWatts, sim('special-buildings-data-641.ts', 'SPECIAL_BUILDINGS_641'), 'W'),
        code('mood', 'Humeur', PSYCHIC_EMANATOR_MOOD_641, sim('special-buildings-data-641.ts', 'PSYCHIC_EMANATOR_MOOD_641')),
        code('radius', 'Rayon de l’émetteur', PSYCHIC_EMANATOR_RADIUS_641, sim('special-buildings-data-641.ts', 'PSYCHIC_EMANATOR_RADIUS_641'), 'cases'),
        code('reactorW', 'Consommation du réacteur', SPECIAL_BUILDINGS_641['infinite-chemreactor'].powerWatts, sim('special-buildings-data-641.ts', 'SPECIAL_BUILDINGS_641'), 'W'),
        code('count', 'Biocarburant produit', CHEMREACTOR_SPAWN_641.count, sim('special-buildings-data-641.ts', 'CHEMREACTOR_SPAWN_641')),
        code('days', 'Intervalle', CHEMREACTOR_SPAWN_641.intervalCore / CORE_DAY, sim('special-buildings-data-641.ts', 'CHEMREACTOR_SPAWN_641'), 'jours'),
      ],
      sources: [sim('special-buildings-641.ts', 'psychicEmanatorThought641'), sim('special-buildings-641.ts', 'advanceChemreactors641'), sim('world-site-goods-263.ts', 'draftRewardItems263')],
      fidelity: 'core', fidelityNote: 'Buildings_Special.xml, ThoughtWorker_PsychicEmanatorSoothe, CompPowerPlant, CompGlower et CompSpawner du jeu de base, schéma 641. Écarts : le chimioréacteur n’explose pas quand il est presque détruit ; les marchands exotiques ne rachètent pas ces bâtiments ; seule la récompense du camp de bandits les propose.',
      notes: ['docs/development/batiments-speciaux-641-20261219.md'], related: ['production', 'pannes'],
    }),
  ],
};

