# Import 48 — soins, danger et biographies

Base `2542f3812`, branche `codex-import48`, référence locale RimWorld Core 1.6.4871. Schéma 487. Les étapes 484, 485 et 486 contrôlent les règles propres à leur schéma avant une migration par numéro seul.

## Deux échecs du témoin de départ

| Test | Cause | Contrôle conservé |
| --- | --- | --- |
| `veterinary-save-v277`, médicaments partagés | Oracle périmé depuis `b7d44a5a0`. Neuf chirurgies partielles sans chevet représentaient désormais neuf prises exclusives de piles de 25. Avec la dose du vétérinaire, le total de 226 était correct pour ces propriétaires. | De vrais mandats localisés réservent dix doses pour dix demandes. Onze demandes réservent douze doses et doivent toujours être refusées. |
| `shooting`, chute entre deux cycles | Oracle périmé depuis `c7c9840d2`. Le repos remonte au passage hashé de 150 ticks Core. L’impact de la balle réveillait aussi le tireur effondré à dix cases. | La cible de la fixture d’épuisement est à dix-huit cases. Le tir s’interrompt à la chute, le projectile émis subsiste et le repos monte au premier intervalle exact, avec un rejeu identique depuis la sauvegarde. |

La validation intermédiaire des migrations est activée par `tests/setup-migration-steps.ts`. Quelques listes de types qui dépendent seulement du numéro de schéma sont recréées pour chaque enregistrement de ressource ou de structure dans `validateSchema`. Les construire une fois par validation conserverait chaque contrôle et son ordre. Le gain sous charge reste à mesurer. La validation des étapes et leurs budgets restent ceux du dépôt.

## Préparations opératoires

`JobDriver_DoBill` rejoint une source au toil 4, porte la dose vers le patient au toil 7, choisit la case de dépôt au toil 8, pose et réserve par interaction physique aux toils 9 et 10, puis revient au patient au toil 12. Le patient, la position du médecin et le pas déjà payé doivent être prouvés avant admission. Les demandes humaines à dose unique d’anesthésie, d’euthanasie et de retrait de membre peuvent reprendre au retour avec leur dose encore au sol. Le chevet et la pile ont leurs propriétaires réels. La dose est consommée à la première administration au contact.

Une fusion touche deux comptes distincts. `GenPlace` rapporte la pile réceptrice dans `placedThings` et la quantité ajoutée. Si la fusion détruit la pile portée B, `Scribe_TargetInfo` omet B et toute référence physique détruite. Le schéma 485 conserve la quantité déposée et la présence ou l’absence de la réservation physique entière. Les portions fusionnées sont prises en compte par les trois lectures des réservations de piles. Une consommation n’emporte que la portion déposée.

Une collecte de plusieurs doses ou une collecte vétérinaire aux toils 4 ou 7 reste déclarée. Le pilote local exige déjà les cases de dépôt alors que Core les choisit au toil 8, après le trajet. Il faudrait conserver la file B, ses quantités et la cargaison dans une préparation dont les dépôts sont encore inconnus. Les toils 5, 6, 8 à 11 et 13 sont instantanés. La réservation physique qui devrait survivre après l’administration de l’unique dose de sa portion reste déclarée pour une opération longue. Un conflit de quantité sur le reste d’une pile sans réservation physique interrompt l’opération dans Elsewhere avant de léser un autre propriétaire.

## Danger des renforts

`Pawn_HealthTracker.PreApplyDamage` transmet la violence externe au `DangerWatcher` de la carte avant l’armure. Le schéma 486 garde le tick Core du dernier coup à un humain de la faction joueuse, y compris si un bouclier l’absorbe. Les producteurs de coups versent le reçu après leur transaction et le conteur lit un scalaire au moment du tirage. EMP humain, gelures et modifications directes des affections n’ajoutent aucun reçu. Core omet le `DangerWatcher` du RWS. L’import ne reconstruit donc pas un coup passé. Dans les sauvegardes d’Elsewhere, le reçu est conservé pour reprendre la même décision.

La panique est encore ouverte. Core ajoute prioritairement des transitions de chaque phase vers `LordToil_PanicFlee` pour les factions autorisées à fuir sur une carte évacuable. Le seuil 0,4–0,7 est tiré à partir de l’identifiant du Lord et s’applique aux pertes violentes cumulées sur l’effectif historique. La fuite aléatoire sous état mental, sa grille et les compteurs d’origine demandent un propriétaire distinct du départ ordinaire.

Core génère les rations et l’équipement avant le départ des capsules. Le budget alimentaire est de 2,55, avec pemmican tribal, sauf pénitent, ou un choix de repas simple, raffiné ou de survie de poids 50, 25 et 25. La nourriture personnelle est proposée à moins de 12 % de faim seulement si la duty ne produit aucun travail, après combat et poursuite. Les capsules locales créent encore les corps à l’ouverture. Les rations et l’équipement complet par `PawnKindDef` restent ouverts avec le transfert des biens et le nouvel ordre de décision. La présence possible de mortiers dans la force de menace reste adaptée.

## Biographies solides

Le relevé des XML Core et des quatre `TextAsset` locaux trouve 308 biographies complètes et 616 références distinctes. Les faits gardent les gains, incapacités et prérequis, catégories, types de corps, traits et possessions Core. Les huit histoires adultes que Core déclare comme enfance gardent à la fois leur définition et leur rôle effectif. Les deux définitions solides hors de ce pool, `GameDeveloper95` et `Punk30`, restent hors du lot. Les textes français sont des textes originaux composés par thèmes de vie et d’apprentissage. Les 166 histoires mélangées gardent leur propre liste et leur ordre.

Le sélecteur de départ peut lire les biographies en mémoire depuis l’installation déjà choisie pour les noms. Il essaie la branche 0,25 avant les histoires mélangées, applique le filtre `Offworld` ou `Tribal`, le genre, les surnoms et les couples prénom/nom présents dans le sélecteur. Les vingt propositions avec remise sont filtrées au fil du tirage pondéré. Un résultat rare relance ce tirage avec une probabilité de 0,5. Les noms et les biographies de l’installation ne sont pas distribués avec Elsewhere. Seuls le nom de la personne créée et les identifiants de ses histoires entrent dans sa sauvegarde. La lecture de la banque installée a pris 114 ms avec le banc compilé. Sur quatre graines par scénario, elle a produit 8 biographies dans Atterrissage, 1 dans Tribu perdue, 9 dans Explorateur fortuné et 9 dans Brutalité nue.

Le registre complet de `Name.UsedThisGame` reste plus large que les noms des candidats disponibles au sélecteur. Les noms seuls de `PawnNameDatabaseSolid`, les noms préférés, les relations d’origine, les affections initiales et la tenue du premier jour demandent encore leurs branches Core. Le flux privé du sélecteur ne correspond pas au flux global de génération de la planète. Sans les assets d’installation reconnus, le sélecteur garde son parcours mélangé. Les possessions non représentées comme biens de départ restent ouvertes, dont les meubles minifiés et les œufs fécondés de cobra.

## Arrivée aquatique

Le pool d’effets existant possède brume, gouttelettes et écume. L’instant d’apparition et les émissions répétées demanderaient des reçus au tick Core avant que la file change. Un écart de snapshots confondrait une apparition avec un chargement ou un changement de carte. Il manque aussi une prise sonore Elsewhere correspondant à `EmergeFromWater`. La brume et le son restent ouverts.

## Témoins Steam sur le schéma 487

| Témoin | Ticks locaux | Recharge avant et après | Publications adoptées | Anniversaire natif | Histoires exactes | Tâches / réservations reprises | Analyse et conversion |
| --- | ---: | --- | ---: | --- | ---: | --- | ---: |
| Yes | 600 | Identique | 4 | Hors carte | 24 | 12/12 · 32/32 | 11,52 s |
| Test | 600 | Identique | 4 | Hors carte | 6 | 3/3 · 2/2 | 12,79 s |
| GeneratedSave, test explicite | 600 | Identique | 4 | Sur la carte | 58 | 29/29 · 60/60 | 9,14 s |

Chaque anniversaire franchi est relu à l’identique. Les contrats et les empreintes des trois sources passent.

## Banc alterné contre `2542f3812`

Le moteur et l’importeur sont compilés avec esbuild sans `--keep-names`. Les deux bras partagent un processus Node. La boucle et le lecteur de terrain journalisé sont ceux de `scripts/perf-save-bench.ts`. Sur chaque carte, chaque bras reçoit le même checkpoint, issu de l’import de Yes par la base ou de la sauvegarde publique des Forges V432. Chaque bras joue 80 ticks d’échauffement puis huit blocs de 70 ticks mesurés. Les contrôles A/A jouent quatre paires. Pour la conversion, les deux importeurs lisent le même texte en mémoire et jouent quatre paires.

| Charge | Paires | Base, médiane [min à max] | Import 48, médiane [min à max] | Delta apparié, médiane [min à max] |
| --- | ---: | ---: | ---: | ---: |
| Yes, simulation (ms/tick local) | 8 | 29,701 [25,360 à 41,164] | 26,188 [23,772 à 36,306] | −3,954 [−7,344 à +1,604] |
| Yes, simulation A/A (ms/tick local) | 4 | 29,549 [27,392 à 37,700] | 29,738 [24,910 à 33,093] | −1,593 [−5,190 à +1,665] |
| Les Forges, simulation (ms/tick local) | 8 | 38,292 [36,423 à 47,878] | 38,328 [31,839 à 47,057] | −1,676 [−10,226 à +8,916] |
| Les Forges, simulation A/A (ms/tick local) | 4 | 35,234 [31,375 à 40,749] | 32,587 [28,962 à 39,345] | −4,141 [−8,798 à +7,970] |
| Yes, analyse et conversion (s) | 4 | 13,585 [13,498 à 13,724] | 13,476 [13,081 à 14,203] | −0,222 [−0,416 à +0,705] |

Les deux simulations retrouvent le même état final sérialisé hors numéro de schéma. Les deltas CPU appariés donnent −4,021 ms [−7,586 à +1,786] sur Yes et −1,564 ms [−10,057 à +9,400] aux Forges. Les écarts appariés sont du même ordre que le bruit A/A. Ces mesures concernent le calcul du moteur et la conversion.

## Rejeu du registre

Onze fichiers ordinaires ont été rejoués avec `scripts/test-regression.mjs`, par groupes de quatre et avec un seul worker. Les 134 assertions passent après correction d’un oracle supplémentaire de `rws-import.test.ts`. Il attendait encore un remplacement et une distance positive pour `AccursedChild88` et `StarKnight5`. Il vérifie désormais la reprise des deux identifiants à distance nulle et conserve le contrôle du meilleur remplacement au schéma 486. Le typage final passe.

Les quatre cas de `migration-v101.test.ts` passent. La migration de la colonie publique V90 prend 115,6 s sur son budget de 120 s. La prison inactive a atteint son délai de 30 s après 31,4 s dans la suite complète et 30,4 s en test isolé. Le test réutilise maintenant le texte envoyé à la relecture et économise une validation complète du schéma courant. Il passe en 28,5 s en test isolé. La suite captive complète atteint encore le délai sur ce cas à 30,8 s et ses sept autres cas passent. L’aller-retour exact, chaque validation intermédiaire et la limite de 30 s sont conservés.

Le registre externe passe de 898 à 860 entrées. Les 38 retraits correspondent aux contrôles rejoués, dont le contrôle du schéma futur de la prison renommé dans `9f7a536d0`. L’expiration de la prison inactive reste recensée. Le dernier résultat des treize fichiers du registre donne 145 assertions vertes sur 146.
