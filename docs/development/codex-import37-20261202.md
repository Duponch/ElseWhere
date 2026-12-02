# Import 37 · familles Core de la colonie

Branche `codex-import37`, base `722d0df5` (schéma 435). Le relevé du lot 36 fournit le point de départ. [Relevé de couverture et témoins du lot 36](codex-import36-20261202.md).

## Règles vérifiées dans Core 1.6.4871

| Famille | Sources et décision |
|---|---|
| Départs classiques | `Scenarios/Scenarios_Classic.xml`, `FactionDefs/Factions_Player.xml`, `ResearchUtility`, `ScenPart_PlayerPawnsArriveMethod` et `DropPodUtility`. La Tribu perdue ouvre le parcours à cinq membres sur huit, avec les recherches tribales, la faim initiale et le tirage de malnutrition. Ses groupes sont déposés immédiatement. Les deux départs solitaires ont un original sur huit et une capsule. Les tourelles du Riche explorateur sont accordées par le scénario. La provenance de cet octroi reste nécessaire si la carte d’origine disparaît. |
| Veines | `Designator_MineVein`, `JobDriver_Mine`, `DesignationManager`. Le prolongement part du minerai révélé et l’annulation retire la composante de désignations cardinales. [Détails et cas de test](mine-vein-437-20261202.md). |
| Peinture | `JobDriver_PaintBuilding`, `JobDriver_PaintFloor`, `JobDriver_RemovePaint`, `WorkGiver_Paint` et les `ColorDef` de type Structure. Les teintures sont prises sur des piles réelles. [Règles et état sauvegardé](surface-paint-438.md). |
| Ouverture, combustible et rebouchage | `Designator_Open`, `JobDriver_Open`, `CompRefuelable`, `JobDriver_EjectFuel`, `Designator_FillIn` et `JobDriver_FillIn`. Le rebouchage vise les bâtiments Crater de `Buildings_Misc.xml`. Les charges à antigrains créent un cratère moyen selon `DamageDefs.xml`. |
| Couchages animaux | `Buildings_Furniture.xml`, `RestUtility` et `JobDriver_Rescue`. Les couchages ont chacun leur capacité de taille, efficacité de repos et effets de lit médical. [Constantes, réservation et transport](animal-beds-440-20261202.md). |
| Roses et fraisiers | `Plants_Cultivated_Decorative.xml` pour `Plant_Rose` et `Plants_Cultivated_Farm.xml` pour `Plant_Strawberry`. Le rosier est décoratif et vit 7,5 jours Core. Le fraisier coûte 14 ticks Core à chaque entrée, y compris d’un fraisier au suivant. |
| Méga-écran | `Buildings_Joy.xml`, `JoyGiver_WatchBuilding` et `Jobs_Joy.xml`. L’appareil de 3 × 1 cases est un objet acquis et réinstallable. Sa définition Core ne propose pas de désignation de construction ni de recherche préalable. Il consomme 450 W et peut accueillir huit spectateurs dans un rectangle de 7 cases de large, à une distance de 2 à 7 cases. |
| Armes de mêlée | Les fichiers `ThingDefs_Misc/Weapons/MeleeNeolithic.xml`, `MeleeMedieval.xml` et `Breach.xml` définissent la massue, le couteau, l’ikwa, la lance, la masse, le glaive, l’épée longue et la hache de brèche. Les trois noms adaptés dans la table d’import, `MeleeWeapon_Axe`, `MeleeWeapon_Warhammer` et `MeleeWeapon_Breadsword`, n’ont pas de ThingDef dans les XML Core installés. `Traits_Singular.xml` référence explicitement `MeleeWeapon_Axe` sous `MayRequire="Ludeon.RimWorld.Royalty"`. Le départ tribal exige néanmoins un vrai couteau en jade, variante de `MeleeWeapon_Knife`. |
| Sociabilité des détenus | `Pawn_InteractionsTracker.TryInteractRandomly` tire ses partenaires parmi les personnes de la même faction. Les définitions de romance, rupture et demande en mariage ne filtrent pas l’état de prisonnier. `CheckSocialFightStart` refuse un adversaire libre à un détenu. |
| Quêtes | `Scripts_JoinerThreatCore.xml` choisit l’entrée, la faction ennemie permanente et la force du raid avant d’annoncer la demande d’asile. La variante existante dans `quests.ts` envoie toujours un seul poursuivant. `Script_DelayedRewardDropPods.xml` définit une racine masquée de poids nul, qui attend un délai et des récompenses fournis par un appelant. La référence installée à `QuestPart_DelayedRewardDropPods` est `QuestNode_Root_ReliquaryPilgrims`, un scénario d’Idéologie. Une partie Core ordinaire ne doit donc pas tirer cette racine de son propre chef. |

La génération des candidats réutilise le constructeur humain livré dans Elsewhere. La naissance native complète, l’habillement et les possessions générées par `PawnGenerator`, ainsi que les noms des animaux, gardent leurs adaptations antérieures. Le tirage des modificateurs tribaux opère sur le flux déterministe de ce constructeur.

## Reprise des travaux et quêtes

- Les services réservent leur cible physique. L’import reprend aussi l’attente d’ouverture ou d’éjection et le travail de rebouchage déjà commencé lorsque le conducteur et son étape sont lisibles. Les trajets initiaux et les étapes instantanées restent déclarés séparément. [Contrats et cas 439](service-orders-439-20261202.md).
- Le méga-écran a sa géométrie, sa consommation électrique et ses places réservées. Les équipements existants conservent leurs propres réglages. [Contrats et cas 442](megascreen-442.md).
- Dans une nouvelle colonie géographique, le plan de la demande d’asile fixe une case de bordure, une faction ennemie permanente, un niveau de défi et une composition de raid avant la lettre. Les acteurs créés au moment de la poursuite reçoivent cette faction. Une demande existante garde son annonce et sa composition. Le calendrier Elsewhere de la demande d’asile reste la source de l’occasion, et le tirage global des racines de quêtes Core ainsi que la génération complète du réfugié restent partiels.
- Une récompense différée active n’est reprise que si l’import peut relier le délai, le signal des capsules, la clôture et les objets d’origine. La file restitue les objets effectivement contenus. Les animaux, personnes, œufs liés, meubles emballés et options de capsules hors de cette forme sont signalés. La sélection du point de chute réutilise les règles locales d’Elsewhere. [Contrats et cas 445](delayed-rewards-445-20261202.md).

## Qualification

Chaque ajout persistant a sa validation historique et sa migration par le seul numéro. Les tests de renumérotation utilisent `tests/scenarios/old-schema.ts`. Les SVG proviennent du catalogue de tracés d’Elsewhere. Les outils de l’Architecte ont des essais de création et les équipements acquis suivent le parcours d’installation.

Le typage et 100 tests ciblés répartis en trois groupes passent sur `eed9bc71`, dont `picto-artwork`, les scénarios d’origine, les réservations des nouveaux travaux, les couchages, la télévision, la vie sociale et les quêtes. Vitest utilise un seul worker par groupe.

Le premier passage global au schéma 443 a importé les trois témoins, validé 600 ticks locaux pour chacun et adopté quatre publications par témoin. Les relectures avant et après étaient strictement égales, les anniversaires natifs ont franchi leur borne et l’empreinte des trois fichiers source a été conservée. GeneratedSave a suivi le mode développeur explicite.

Le premier banc fermé avec le schéma 445 donnait 25,111 → 25,079 ms sur Yes et 23,630 → 25,477 ms sur Les Forges en médiane. Après 45 ticks d’échauffement et 180 mesurés, l’état complet des Forges était identique hors numéro de schéma. Les profils donnaient une hausse répartie sur les anciens chemins. Les lecteurs des fraisiers ignorent désormais les tables vides en navigation et réutilisent le journal dans la portée synchrone. Les parcours ordinaires vers les couchages reprennent leur recherche habituelle et le planificateur évite de préparer les activités de peinture ou d’entretien sans ordre.

| Témoin au schéma 445 | Import | Ticks | Relectures identiques | Anniversaire natif | Publications adoptées | Pertes déclarées |
|---|---:|---:|---|---|---:|---:|
| Yes | 11,523 s | 600 | Avant et après | Franchi | 4 | 0 |
| Test | 13,752 s | 600 | Avant et après | Franchi | 4 | 0 |
| GeneratedSave, mode développeur | 11,589 s | 600 | Avant et après | Franchi | 4 | 3 |

Les empreintes des trois sources sont identiques avant et après. Les trois pertes de GeneratedSave portent sur la tâche et le trajet actifs du lancier mécanique, le groupe `LordJob_SleepThenAssaultColony` et la tâche `SleepForever` de son membre. Les causes terminales de décès que Core n’a jamais enregistrées restent indéterminables dans Yes. La reprise du trajet initial des nouveaux services et celle de la télévision depuis le lit restent ouvertes en dehors de ces témoins.

Le test hors périmètre `furniture-flower-signature` garde un écart d’ordre des lectures avec sa référence v233. Le code de la base `722d0df5` lit déjà `kind`, `prisoner` et `lightColor` à des positions absentes de cette référence. Le lot conserve l’assertion et la référence.

## Coût mesuré

Les deux versions ont été empaquetées avec esbuild sans `--keep-names`, à partir de `scripts/perf-save-bench.ts`. Les passages fermés ont alterné `B A A B A B B A` dans une même session, avec 60 + 240 macro-ticks sur Yes et 45 + 180 sur Les Forges. Les passages longs sur Les Forges ont suivi `A B B A` avec 120 + 600 macro-ticks. A désigne la base `722d0df5`, B le schéma 445. Les fourchettes donnent le minimum et le maximum des moyennes des passages, en ms par macro-tick. Le lot de performance tournait en parallèle.

| Sauvegarde | Base, médiane (fourchette) | Lot, médiane (fourchette) | Écart |
|---|---:|---:|---:|
| Yes, 4 paires avant la correction des réservations | 24,231 (23,531–25,080) | 23,806 (23,524–24,628) | −1,75 % |
| Les Forges, 4 paires avant la correction des réservations | 25,976 (24,731–29,881) | 26,315 (25,535–27,571) | +1,30 % |
| Les Forges, 2 paires longues avant la correction des réservations | 27,560 (26,710–28,409) | 28,498 (26,556–30,439) | +3,40 % |
| Yes, 4 paires sur `eed9bc71` | 23,878 (23,242–24,672) | 23,187 (22,695–24,690) | −2,89 % |
| Les Forges, 4 paires sur `eed9bc71` | 24,106 (23,214–24,869) | 23,754 (23,487–24,570) | −1,46 % |
| Les Forges, 2 paires longues sur `eed9bc71` | 25,997 (25,262–26,732) | 27,648 (27,168–28,127) | +6,35 % |

Sur `eed9bc71`, les deux fenêtres longues des Forges présentaient encore un surcoût, de 1,40 à 1,91 ms par macro-tick. Le contrôle à 225 macro-ticks confirme l’égalité de l’état complet hors numéro de schéma. Les fenêtres courtes étaient favorables en médiane sur les deux cartes.

Le relevé Yes d’import à deux paires donnait 11,534 → 11,597 s (+0,54 %), avec des fourchettes de 11,357–11,712 s et 11,359–11,834 s. Cette série précède l’optimisation de simulation et le dernier passage de qualification importe Yes en 11,523 s. Les temps de simulation ne comprennent ni la publication du Worker ni le navigateur.

Une mesure supplémentaire sur Les Forges a alterné les deux versions dans un processus, en 20 fenêtres de 30 macro-ticks par version après 120 de chauffe. La médiane de 25,742 → 29,778 ms a motivé une seconde passe sur les réservations. Les états complets à 720 macro-ticks étaient identiques hors numéro de schéma. Les réservations de peinture et de service évitent désormais de parcourir les colons en l’absence de désignation. Les tâches n’ajoutent aucun groupe au tri du travail tant que leurs ordres sont absents.

La passe `fd887dab` choisit la fonction de coût à l’ouverture du trajet. Seules les cartes avec des fraisiers consultent leurs cellules pendant la navigation. Les 16 cas sur les roses, le passage, les couchages et le sauvetage ont été rejoués après ce changement.

| Dernière passe sur `fd887dab` | Base, médiane (fourchette) | Lot, médiane (fourchette) | Écart |
|---|---:|---:|---:|
| Yes, 4 paires | 27,514 (22,670–28,993) | 27,789 (25,678–29,783) | +1,00 % |
| Les Forges, 2 paires longues | 29,993 (29,368–30,618) | 30,218 (29,042–31,394) | +0,75 % |

La charge de la machine était plus élevée pendant cette série. Les écarts appariés sur Yes sont de −3,315, −2,385, +3,315 et +6,732 ms. Ceux des Forges sont de +2,026 et −1,576 ms. L’objectif de non-régression reste à établir sur la version finale.

Le contrôle complémentaire avec les deux moteurs dans un même processus alterne aussi leur échauffement, puis leurs 20 fenêtres de 30 macro-ticks. Sur Les Forges, l’état complet reste strictement égal au 720ᵉ macro-tick après retrait du seul numéro de schéma. Les médianes de coût sont 33,087 et 34,684 ms. L’écart apparié médian est de +1,544 ms, de −12,949 à +13,304 ms selon la fenêtre.

L’essai complémentaire à 720 macro-ticks sur Yes s’arrête à la sauvegarde de la base (`Invalid or future cremation station, filter or original owner`). Le contrôle complémentaire à 60 + 240 macro-ticks compare les imports propres à chaque version. Il donne 28,813 et 29,909 ms en médiane, avec un écart apparié médian de +1,562 ms et une fourchette de −10,443 à +7,604 ms. Les états des deux versions diffèrent à cette borne. Sur le schéma 445, les deux relectures strictes du contrat des 600 ticks passent.
