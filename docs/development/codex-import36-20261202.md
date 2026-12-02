# Reprise Core 1.6.4871 · lot import 36

Le worktree `codex-import6` repart de `bb8ad93a` sur `codex-import36`. Les documents RimWorld proviennent des définitions Core installées et des classes 1.6.4871 correspondantes. Les trois sauvegardes Steam sont lues en place. Les versions 431 à 435 passent par le validateur de leur version d’origine puis changent de numéro. Les contenus de test rétrogradés utilisent `tests/scenarios/old-schema.ts`.

## Écarts du lot 35

- **Dépôts en cours de transport, 431.** `JobDriver_HaulToCell`, `Toils_Haul.PlaceHauledThingInCell` et `GenPlace.TryPlaceDirect` absorbent d’abord ce qui tient dans la pile visée. Le transport garde l’identité et les conditions du reliquat, puis cherche un autre dépôt selon la priorité, la portée et l’ordre des groupes. Dans Yes, les deux piles de 195 et 197 unités peuvent absorber 5 et 3 unités sur place. Les deux destinations et réservations d’origine sont conservées à la reprise.
- **Relations vivantes, 432.** `Pawn_RelationsTracker` et `LovePartnerRelationUtility` gardent les liens directs par paire. Plusieurs liens vivants coexistent, avec contrôle de la contradiction au sein de chaque paire. Les lits et l’humeur consultent les partenaires éligibles. Yes reprend une relation de plus. La formation de nouvelles liaisons chez une personne déjà en couple reste ouverte.
- **Production, 433.** `RecipeDef.AvailableNow` et `ITab_Bills` contrôlent l’ajout de nouvelles factures. `WorkGiver_DoBill` et `Bill_Production` reprennent les factures existantes selon le poste, le travailleur, les ingrédients et la suspension. GeneratedSave retrouve ses deux tâches et leurs six réservations. Les 110 factures dont le projet est incomplet conservent cet état de recherche. `SmeltOrDestroyThing` sélectionne armes et vêtements, dépense 400 unités pour détruire ou 1 600 pour fondre et produit les métaux effectivement récupérables suivant `Thing.SmeltProducts`. `Toils_Recipe` dépose les produits suivants à proximité et confie le premier au stockage ordinaire.
- **Éclairage, 434.** `Buildings_Furniture.xml` définit les lampes de base et le projecteur `FloodLight`. La recherche `ColoredLights` autorise les commandes de couleur de `CompGlower`, avec changement de teinte et de saturation à intensité constante, palette, sélection multiple et copie/collage. Le projecteur coûte 50 acier et 600 unités Core de travail, possède 120 PV et éclaire dans un rayon de 24 cases. Le facteur électrique de la recherche divise sa puissance de 100 W par deux. Les lampes usuelles passent de 30 à 15 W. Yes et GeneratedSave contiennent chacun un projecteur. Yes contient aussi onze valeurs `glowColorOverride` au format à quatre canaux de `ColorInt.ToString`. Les SVG du projecteur et des trois commandes sont originaux.

## Familles Core qui restent sous-couvertes par les témoins

Les nombres ci-dessous sont dans l’ordre **Yes / Test / GeneratedSave**. Le relevé confronte les définitions de `Data/Core/Defs`, les classes d’exécution et les mappages ou moteurs d’Elsewhere. Une occurrence enregistrée établit la présence d’un objet ou d’un état. Les tâches courantes et les désignations attestent une étape active au point de sauvegarde. Le relevé des étapes actives porte sur ces trois instantanés.

| Famille | Trace dans les témoins | Règle Core et situation dans Elsewhere |
|---|---|---|
| Choix quotidien du repas selon le mangeur | `Ingest` humain 0/0/0. Ascète 0/0/1 et Cannibale 0/0/2. | `FoodUtility.ThoughtsFromIngesting` et `FoodOptimality` prédisent les pensées du consommateur. Le classement précédent utilisait des scores d’adulte neutre. Ce lot branche le mangeur, les ingrédients humains, la pâte, la nourriture portée, les repas donnés et l’inventaire réel en voyage. |
| Culture des fraises | Plantes et zones de fraisiers 0/0/0. | `Plants_Cultivated_Farm.xml`, `Plant_Strawberry`, donne des baies après 4,6 jours pondérés. Le fraisier était explicitement écarté par `map-plants.ts`. Ce lot reprend la culture au sol et en hydroponie au schéma 435. |
| Extension et annulation de filons | Désignations `MineVein` 0/0/0. | `Buildings_Natural.xml`, `Designator_MineVein` et `JobDriver_Mine` lient les cases de même minerai et poursuivent l’extension au dégagement. La désignation `Mine` et les gisements existent. `MineVein` figure parmi les ordres absents dans `import-designations.ts`. |
| Peinture des bâtiments et du sol | Ordres de peinture et retrait 0/0/0. Les réserves de teinture sont présentes. | `Designations.xml`, `Designator_PaintBuilding`, `Designator_PaintFloor` et les travaux associés. Elsewhere conserve les pigments et le matériau du vêtement. Les peintures de surface et leurs ordres restent déclarés absents dans `import-designations.ts`. |
| Ordres de dégagement et de service | `FillIn`, `EjectFuel` et ouverture générique 0/0/0. | `Designator_FillIn` et les commandes de réservoir ou d’ouverture de Core. Elsewhere dispose d’ordres spécialisés de caisson et de transport du carburant. Le comblement et les ordres génériques restent absents du mappage de désignations. |
| Sociabilité des prisonniers | Prisonniers humains sur carte 0/0/0. | Les interactions de romance Core utilisent l’éligibilité de la paire. Le filtre actuel de `social.ts` exclut les prisonniers du parcours d’interaction concerné. |
| Couchages des animaux | Nids 1/0/2, lits 0/0/3 et `LayDown` actif sur ces meubles 0/0/0. | `Buildings_Furniture.xml` distingue les tailles, le repos et les effets médicaux. Les deux meubles passent par des emplacements au sol dans `map-buildings.ts` et `animal-rest.ts`. |
| Fleurs cultivées | Roses 0/0/0. | `Plants_Cultivated_Decorative.xml`, `Plant_Rose`, définit sa propre beauté et durée de vie. Le pot d’Elsewhere gère l’hémérocalle, et `map-plants.ts` écarte la rose. |
| Loisirs audiovisuels | Téléviseurs géants 0/0/0. | `Buildings_Joy.xml`, `MegascreenTelevision`, spécifie un appareil et une aire de vision distincts. Le mappage actuel le convertit en téléviseur à tube. |
| Armes de mêlée individuelles | Haches communes, marteaux de guerre et épées larges 0/0/0, y compris les équipements non posés au sol. | Les définitions Core distinguent `MeleeWeapon_Axe`, `MeleeWeapon_Warhammer` et `MeleeWeapon_Breadsword`. `map-items.ts` les rapproche de familles présentes. La hache d’ouverture des murs est déjà un autre objet. |
| Scénarios de départ | Tutoriel et Atterrissage présents. Tribu, Explorateur et Brutalité nue 0/0/0. | `Scenarios_Classic.xml` et les `ScenPart` fixent les listes de départ, la faction et le nombre de candidats. L’entrée native `GeographicNewGameInput256` est limitée à Atterrissage et son tutoriel. Les règles personnalisables des scénarios demandent leur propre reprise. |
| Quêtes de récompense différée et de recrutement contre raid | Racines `DelayedRewardDropPods` et `ThreatReward_Raid_Joiner` 0/0/0. | `Script_DelayedRewardDropPods.xml` et `Scripts_JoinerThreatCore.xml` composent échéances, capsule ou raid et engagement. Les parcours existants de capsules, nouvelles recrues et menace ne composent pas ces racines dans `import-world-quests.ts`. |

Les repas ont été traités en premier parmi les familles nouvelles car ils se répètent dans toute colonie. L’horticulture vient ensuite avec un cycle de travail qui réutilise le semis, la lumière, la croissance en bassin et la récolte. Le lit royal constitue un écart distinct visible dans les témoins. GeneratedSave possède un `LayDown` actif qui vise ce meuble, adapté en lit double.

Le choix alimentaire calcule les pensées prises en compte par le mangeur à partir du type d’aliment et des ingrédients humains conservés. Le classement hérite de l’offset du repas et de la courbe Core, avec des scores de 56 pour un repas raffiné et 112 pour un repas gastronomique chez un adulte neutre, hors constante commune et distance. Ascète retire les pensées de goût. Cannibale retire la pensée de viande crue ordinaire pour la viande humaine et prend en compte son trait pour la viande ou l’ingrédient. L’estimation de voyage agrège encore les ingrédients par type d’objet. L’inventaire réel en voyage conserve l’origine de chaque pile.

Le fraisier exige Plantes 5, avec 170 unités Core de semis, 200 à la récolte et jusqu’à huit baies. Il garde ses 85 PV, son âge et sa croissance sous une fertilité minimale de 70 %. Le cycle est essayé au sol et en bassin avec relecture à mi-semis et à mi-récolte. Le coût de passage `pathCost=14` reste une limite générale de navigation dans les cultures. Le produit garde le pictogramme existant des baies. Le plant et le sélecteur partagent le nouveau `resource-strawberry.svg`.

## Coût mesuré

Le banc `scripts/perf-save-bench.ts` tourne dans Node 24.22.1, empaqueté avec esbuild sans `--keep-names`. Un seul processus lourd de ce lot tourne à la fois. Trois paires alternent `bb8ad93a` et le candidat. Le banc garde le propriétaire de lecture fermé du Worker et mesure 240 macro-ticks après 60 d’échauffement sur Yes, 160 après 45 sur Les Forges. Yes est importé par chaque révision. Les Forges part de la même sauvegarde de contrôle `public/test-saves/v432/les-forges-crash-test.json`. Les trois empreintes finales coïncident au sein de chaque version pour chacun des deux parcours.

| Mesure | Base 430 | Candidat 435 | Écart moyen et dispersion appariée |
|---|---:|---:|---:|
| Yes, ms par macro-tick | 24,371 / 24,944 / 24,037 | 23,785 / 23,939 / 23,067 | 24,45 → 23,60 (−3,5 %) · −1,01 à −0,59 ms |
| Les Forges, ms par macro-tick | 25,077 / 27,742 / 23,191 | 24,256 / 23,987 / 23,337 | 25,34 → 23,86 (−5,8 %) · −3,76 à +0,15 ms |
| Import de Yes, s | 11,707 / 11,308 / 11,151 | 11,739 / 11,392 / 11,427 | 11,39 → 11,52 (+1,1 %) · +0,03 à +0,28 s |

L’import chronomètre la lecture XML des données déjà lues sur disque et leur conversion. La validation et la sérialisation des checkpoints ont lieu après ce chronométrage. La règle des dépôts partiels travaille au contact effectif, le classement des repas à leurs décisions existantes. Le champ RGB n’est produit que pour le rendu de sources personnalisées actives.

## Relevé final au schéma 435

Chaque cellule compte les occurrences reprises, adaptées et perdues. Les pertes restantes correspondent aux huit causes de décès sur la carte de Yes et à une cause hors carte que Core n’a pas sérialisées.

| Famille | Yes | Test | GeneratedSave |
|---|---:|---:|---:|
| Monde | 364/29/1 | 178/19/0 | 240/39/0 |
| Factions | 0/0/0 | 0/0/0 | 0/0/0 |
| Date et saison | 3/0/0 | 2/0/0 | 3/0/0 |
| Météo | 56/0/0 | 2/0/0 | 3/0/0 |
| Terrain | 62500/0/0 | 62500/0/0 | 59428/3072/0 |
| Neige | 35/0/0 | 0/0/0 | 0/0/0 |
| État des gisements | 39/0/0 | 0/0/0 | 0/0/0 |
| Ressources profondes | 68/0/0 | 0/0/0 | 0/0/0 |
| Toits | 3377/0/0 | 1754/0/0 | 1356/0/0 |
| Plantes | 21828/0/0 | 27834/0/0 | 25/0/0 |
| État des plantes | 43631/0/0 | 57344/0/0 | 49/0/0 |
| Bâtiments | 2184/14/0 | 436/6/0 | 3315/26/0 |
| État des bâtiments | 46/0/0 | 6/0/0 | 15/1/0 |
| Objets et piles | 3458/14/0 | 3914/1/0 | 5398/44/0 |
| Vêtements | 321/4/0 | 11/0/0 | 146/3/0 |
| Armes | 33/1/0 | 3/0/0 | 65/7/0 |
| Personnes | 14/0/0 | 3/0/0 | 30/0/0 |
| État des personnes | 145/29/0 | 24/4/0 | 218/30/0 |
| Traits | 25/0/0 | 7/0/0 | 63/0/0 |
| Histoires | 15/9/0 | 6/0/0 | 49/9/0 |
| Compétences et travaux | 55/0/0 | 10/0/0 | 122/0/0 |
| Santé | 273/13/8 | 7/1/0 | 29/11/0 |
| Animaux | 689/26/0 | 159/3/0 | 3/0/0 |
| Zones et aires | 27/0/0 | 4/0/0 | 12/1/0 |
| Recherche | 55/0/0 | 8/0/0 | 7/0/0 |
| Production | 38/2/0 | 0/0/0 | 205/14/0 |
| Désignations | 0/0/0 | 0/0/0 | 0/0/0 |
| Tâches en cours | 0/12/0 | 0/3/0 | 0/29/0 |
| Réservations | 0/32/0 | 0/2/0 | 0/51/0 |
| Social | 432/5/0 | 17/0/0 | 122/9/0 |
| Politiques | 37/10/0 | 15/10/0 | 67/10/0 |
| Historique | 221/752/0 | 87/5/0 | 55/65/0 |

## Qualification

Yes, Test et GeneratedSave franchissent chacun 600 ticks locaux. Les relectures sont exactes à l’entrée et à la sortie, avec quatre publications adoptées et une sonde d’anniversaire native. Les sondes de Yes et Test utilisent une personne hors carte, celle de GeneratedSave une personne sur carte. GeneratedSave utilise le mode test explicite. Les trois sources sont intactes. Le contrat vérifie les 32, 2 et 51 réservations, les 12, 3 et 29 tâches, les deux dépôts partiels de Yes et les onze couleurs de ses lampes.

Le typage et le build Pages local passent. Vitest a été exécuté par petits groupes avec `--maxWorkers=1`. Les suites ciblées de production, de relation, d’éclairage, de sélection de nourriture et les neuf cas de fraisiers sont vertes. Les trois échecs voisins de `food-crops.test.ts` se reproduisent sur `bb8ad93a` et portent sur les registres de carte des fixtures de test. L’ancien échec du trajet de caravane se reproduit aussi sur la base. Sa fixture marque désormais la pile choisie dans l’aire de vie, avec les mêmes assertions de prévision. Le build Pages s’achève en 8,60 s.
