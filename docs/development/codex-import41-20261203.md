# Import 41 · premières années de la colonie

Branche `codex-import41`, basée sur `ad50aeab` (schéma 452, lot 40). Les règles viennent des définitions Steam et du code Core 1.6.4871 local. Les calculs et les textes sont réécrits dans Elsewhere. Les témoins sont ouverts en lecture seule et restent hors du dépôt.

## Travaux en cours

- `Mine` reprend le front et le compteur de prochain coup quand ils sont sérialisés. `ConstructFinishFrame` rattache l’ouvrier à la charpente qui possède déjà son travail et ses matériaux. La forme de charpente ordinaire conserve le travail lisible, tandis que le modèle particulier du mur en bois sait aussi conserver l’échéance Core.
- `Repair` retrouve le bâtiment réel réservé. Core ne sérialise pas son compteur de réparation. À la relecture, son compteur repart à zéro sur un travail déjà au contact. Le marqueur 453 transmet le premier point dû au premier sous-tick physique autorisé, puis laisse le moteur reprendre l’intervalle normal. Son annulation libère explicitement le marqueur.
- `HaulToContainer` rattache les piles et dépôts de chantier restants au transport natif, avec la quantité déjà portée comptée une seule fois. La séquence des cibles est reprise quand les propriétaires et capacités sont lisibles. Un transport funéraire peut reprendre la dépouille, la tombe et l’attente de dépôt. Les réceptacles dépourvus de tâche native correspondante sont déclarés dans le rapport.
- `TendPatient` préserve le patient, le médicament original, la quantité prouvée et le chevet. Le couchage du patient est admis avant le médecin, quel que soit l’ordre des objets dans le fichier. L’intervalle restant suffit à reprendre l’attente active. Le modèle garde le soin ordinaire et vétérinaire, avec le soin mobilisé et les étapes de transfert d’inventaire déclarés lorsqu’ils sortent de la reprise.
- `Hunt` reprend l’approche et la mise à mort en cours quand la cible et l’horloge sont exploitables. Le cadavre déjà produit peut reprendre son vrai portage au stockage. Les postures de tir sans équivalent reconstructible et les étapes instantanées sont déclarées.
- `SocialRelax`, `Play_Billiards` et `Play_Poker` reprennent les places et les horloges lisibles. Le billard distingue le temps total de la partie et celui du tir. Un déplacement déjà engagé peut reprendre son arête si elle mène au même contact admis. Le gain de loisir attend la fin de l’arrivée physique. La consommation intégrée d’une boisson reste signalée comme écart.

Le groupe des quatre fichiers de régression de ces travaux donne 67 réussites. Les échecs de qualification des jeux de table provenaient de meubles de test sans qualité. La fixture de chasse devait matérialiser le décès par les règles médicales et libérer la promenade qui lui avait succédé avant de présenter un nouvel ordre Core. Les assertions métier restent celles du produit.

## Élevage et fleurs

- Les vaches et moutons possèdent leurs propres identités, anatomie, besoins, alimentation, reproduction et valeur marchande. Les vaches produisent 14 laits par jour, les moutons 45 laines tous les 10 jours. Prélèvement et tonte réservent l’animal et produisent la pile physique à portée. Le commerce et les nouvelles arrivées utilisent les entrées Core correspondantes. Les anciens yaks et alpagas sont gardés tels qu’ils ont été sauvegardés.
- Le schéma 454 admet les nouvelles espèces, carcasses, viandes, laine et vêtements de laine. Il utilise les lots résidents existants en pastel et en gouache. Les 22 SVG couvrent les deux espèces, les produits et les vêtements. Les erreurs des premières fixtures portaient sur le stock dérivé après vidage des piles et sur les outils qui donnent chacun deux verbes de sabot. Le groupe final donne 94 réussites, dont le contrôle de construction du catalogue de rendu, le son et les pictogrammes.
- L’hémérocalle pousse en plein sol dans une zone décorative. Elle a 18 points de beauté, 85 points de vie, demande 540 ticks Core de travail nominal au semis, pousse en 1,5 jour pondéré et se flétrit après 4,5 jours. Elle nourrit les animaux qui la broutent et ne crée aucune récolte. L’import distingue le pot de la pleine terre. Le schéma 455 admet le stock décoratif nul et son propre compteur de perte. Le test de semis à compétence zéro utilise un délai compatible avec le travail effectif, soit 800 ticks après relecture pour un semis de 54 unités à vitesse 0,1. Les huit contrôles dédiés passent.

## Cuisine et santé

- Les souvenirs Core de viande d’insecte séparent le morceau cru (−6) de la viande passée en cuisine (−3). Ils durent un jour et se déclenchent à l’ingestion. L’étiquette du schéma 456 suit l’ingrédient lu dans un RWS, la préparation, le partage, la pile et le repas servi. Le premier essai a trouvé un défaut produit. La viande d’insecte, classée dans les produits de grotte, ne pouvait pas entrer dans les recettes de viande. Core l’exclut de leurs filtres par défaut. Le joueur peut l’autoriser et l’apporter à un distributeur. Les quatre fichiers cuisine et dépeçage donnent 18 réussites. La représentation ne garde pas la liste Core complète des ingrédients d’un empilement composite.
- Le conteur et le trait maladif peuvent déclencher `OrganDecay`. Le schéma 457 reprend l’organe réel et la vitesse individuelle, les effets progressifs, la disparition de l’organe et sa conséquence vitale, sur carte ou pour un humain hors carte. Le calcul du front de la maladie ne s’exécute que pour un dossier atteint. Le dossier natif reprend la perte de l’organe. Core conserve en plus une mention de lésion sur le cadavre que le dossier actuel ne représente pas. Les 29 tests OrganDecay et Scaria passent. L’échec initial du test d’incident venait du maintien d’un âge synthétique de deux ans dans un monde que la validation d’Elsewhere ne peut pas conserver. Le test vérifie ce seuil Core, puis rétablit l’âge valide avant le contrôle de sauvegarde.
- Le schéma 458 propose l’anesthésie et l’euthanasie au chevet. Les deux utilisent une dose autorisée et réelle. L’anesthésie s’applique sans travail supplémentaire. L’euthanasie demande 500 ticks Core de travail nominal et applique les conséquences Core de l’incision, des souvenirs et de la violation diplomatique. Les quatre fichiers cliniques du groupe donnent 40 réussites.
- Le schéma 459 étend le retrait aux parties admissibles dans `Recipe_RemoveBodyPart`. Il prend en compte l’affection qui touche directement un site, la langue, les organes naturels sains prélevables et les parties artificielles. Le travail de 2 000 ticks Core est effectué au chevet avec un médicament et le facteur opératoire 1,2. Les tissus, prothèses, pertes et effets sociaux proviennent de la partie réellement retirée. Les 23 essais du groupe passent. Deux oracles supposaient l’ordre anatomique natif sur un corps historique. La fixture vérifie désormais cet ordre ancien et un autre cas vérifie séparément l’ordre Human de Steam, où les deux poumons précèdent les deux reins.
- L’import opératoire vérifie l’identité de la facture et du patient, les restrictions conservables et le chevet. Les demandes en attente ne touchent ni au stock, ni à la santé, ni au tirage. Le travail déjà au chevet reprend quand l’anesthésie, la dose, la progression et les piles préparées sont lisibles. Core sérialise `workLeft` en Single. La comparaison de la fixture porte donc sur la valeur relue, tandis que le temps de travail s’exprime par groupes de dix ticks dans le pilote natif. Une anesthésie instantanée déjà commencée, l’amont du travail avec des réservations partielles et les files de plusieurs factures restent signalés.

- Le schéma 460 permet l’exérèse du premier carcinome visible de la partie choisie. Le chirurgien a au moins 10 en médecine, réserve quatre doses industrielles ou avancées et effectue 4 500 ticks Core de travail nominal. Une dose sert à l’anesthésie et les trois autres restent sur leurs cases. Le calcul de réussite combine la puissance des quatre doses réellement utilisées. Le succès retire le carcinome en conservant l’organe. Un quart des échecs entraînent un décès opératoire sans blessure fictive. Le reçu clinique rend ce décès vérifiable à la relecture. Le travail RWS reprend avec sa vraie dose anesthésiante et les trois doses préparées.

- Le pilote d’exérèse a révélé un défaut produit pendant le portage. La sauvegarde connaissait les ingrédients préparés de prothèse et de scaria mais refusait le vrai portage de cette nouvelle opération. La validation admet désormais uniquement la pile que désigne le registre de l’exérèse, avec sa vraie réservation. Les six tests de pilote passent, dont la perte d’une pile au dernier tick sans consommation finale ni gain de travail. Les fixtures d’opération préparent au préalable les soins des carcinomes. Dans une partie, ces soins passent devant l’opération et peuvent utiliser des doses avant sa réservation. Le test de puissance se place hors du plafond de réussite de 0,98.

## Présentation native

Chrome/WebGPU a joué 45 secondes de minage et 45 secondes d’abattage avec changement de vitesse ×6, ×1 et ×3. Les commandes et le volume du son et de la musique étaient à zéro. La vérification des soumissions est positive pour les deux phases. Elle confirme trois départs après contact au minage et un à l’abattage, 23 suppressions de roche et 11 suppressions d’arbre, sans traversée de roche ni blocage au contact. Les p95 sont de 5,5 et 4,9 ms sur 10 603 et 10 612 images. Le premier lancement avait atteint la limite globale du lanceur à 180 secondes. La reprise directe a gardé les mêmes assertions et a synchronisé le schéma du paquet et celui de la fixture.

## Témoins Steam au schéma 460

Lecture seule, empreintes source intactes. Chaque témoin a joué 600 ticks locaux avec relecture exacte avant et après. Les quatre publications ont été adoptées et la sonde d’anniversaire native a franchi son seuil puis a été relue exactement. Les rapports du contrat ne déclarent aucune perte. Les causes de décès de Yes que Core n’avait pas enregistrées restent indéterminables.

| Témoin | Chargement de qualification | Tâches admises | Réservations admises | Factures admises | Anniversaire |
| --- | ---: | ---: | ---: | ---: | --- |
| Yes | 11,361 s | 12 / 12 | 32 / 32 | 40 / 40 | Hors carte, 44 → 45 ans |
| Test | 11,874 s | 3 / 3 | 2 / 2 | — | Hors carte, 70 → 71 ans |
| GeneratedSave, mode développeur | 7,712 s | 29 / 29 | 51 / 51 | 219 / 219 | Sur carte, 29 → 30 ans |

Les nouveaux pilotes couvrent aussi des étapes et des objets hors de ces trois témoins. Les fragments synthétiques utilisent les définitions de tâches Core, de vrais propriétaires et de vraies transitions vers le travail. Les étapes illisibles sont déclarées avec leur motif.

## Coût face à la base du lot

A est `ad50aeab` (schéma 452), B est `e532f366` (schéma 460). Le banc emploie les moteurs empaquetés par esbuild sans `--keep-names`, dans le même processus Node. Les deux moteurs lisent le même état initial, chauffent chacun sur 120 ticks locaux, puis jouent douze paires de 50 ticks. L’ordre s’inverse à chaque paire. Les plages donnent les extrêmes observés et le delta est la médiane des différences appariées B − A. Un lot de performance travaillait en parallèle.

| Sauvegarde, métrique | A, médiane [extrêmes] | B, médiane [extrêmes] | Delta apparié [extrêmes] | Paires plus rapides en B |
| --- | ---: | ---: | ---: | ---: |
| Yes, temps mural | 26,371 [20,420–41,588] ms | 25,964 [21,611–41,573] ms | +0,198 [−7,076 à +12,678] ms | 5/12 |
| Yes, CPU du fil | 25,940 [20,640–39,680] ms | 25,630 [21,240–39,380] ms | +0,310 [−5,940 à +10,620] ms | 5/12 |
| Les Forges, temps mural | 47,742 [26,869–61,047] ms | 47,293 [32,994–66,373] ms | +4,645 [−15,331 à +16,306] ms | 5/12 |
| Les Forges, CPU du fil | 46,410 [26,260–57,520] ms | 44,060 [32,480–55,000] ms | +1,900 [−15,960 à +13,400] ms | 6/12 |

Deux sessions ont été nécessaires. La première a révélé un défaut produit dès la relecture des Forges. La migration historique des politiques de vêtements ajoutait des entrées en laine de mouton à partir du catalogue courant. Le commit `e532f366` préserve les choix historiques et laisse la laine de mouton disponible dans les nouvelles politiques. La comparaison de l’état ne relève plus aucun champ différent aux Forges à 0, 1, 10, 40, 120, 240, 480 et 720 ticks. Dans la série du tableau, les deux empreintes finales coïncident bit à bit hors numéro de schéma sur les deux cartes après 720 ticks locaux.

Le contrôle de variabilité utilise deux copies indépendantes de la base et un candidat. Après 120 ticks d’échauffement par moteur, les 24 séquences de 30 ticks répètent quatre fois les six ordres possibles. Les trois états coïncident après 840 ticks sur les deux cartes. L’écart compare B à la moyenne des deux copies de A. La dernière colonne mesure la différence absolue entre ces copies.

| Sauvegarde, métrique | Delta médian [extrêmes] | Écart A/A médian [extrêmes] | Séquences plus rapides en B |
| --- | ---: | ---: | ---: |
| Yes, temps mural | −1,155 [−11,715 à +12,020] ms | 2,505 [0,277–17,365] ms | 15/24 |
| Yes, CPU du fil | −0,533 [−10,700 à +14,317] ms | 2,350 [0–17,200] ms | 15/24 |
| Les Forges, temps mural | +0,021 [−21,273 à +25,623] ms | 20,536 [0,408–44,849] ms | 12/24 |
| Les Forges, CPU du fil | +0,017 [−20,317 à +22,133] ms | 19,283 [0,567–40,133] ms | 12/24 |

Les deux types de série donnent des deltas de signe opposé sur Yes. L’écart des Forges s’annule à la précision utile du contrôle A/A. La dispersion observée ne permet pas de retenir un ralentissement reproductible sur ces deux cartes.

Trois paires à froid AB, BA, AB lisent et convertissent Yes dans des processus séparés, sans inclure l’écriture de l’export dans le chronomètre. A prend 12,834 s [12,806–13,457] et B 12,915 s [12,184–13,963]. Le delta apparié est de −0,543 s [−0,622 à +1,129], avec deux paires favorables. La première série avait donné −0,355 s [−0,445 à −0,253], avec trois paires favorables.

Le Worker de production joue Yes pendant vingt secondes après cinq secondes d’échauffement. Deux paires AB, puis BA, mesurent le front confirmé, phases comprises.

| Vitesse | A, ticks locaux confirmés/s | B, ticks locaux confirmés/s | Deltas appariés B − A |
| --- | ---: | ---: | ---: |
| ×3 | 17,902 et 17,526 | 17,373 et 17,898 | −0,529 et +0,372 |
| ×6 | 25,889 et 22,778 | 22,445 et 26,535 | −3,444 et +3,757 |

Le Worker tient 96,52–99,46 % du rythme demandé à ×3 dans ces passages et 62,35–73,71 % à ×6. Les signes s’inversent entre les deux paires. Le banc de simulation et le contrôle A/A complètent ce débit de bout en bout.

Le dernier groupe de l’élevage, des anciennes politiques de vêtements, de la chirurgie et de la reprise opératoire RWS donne 31 réussites. Le contrôle TypeScript final passe. La qualification Steam s’applique aux imports directs 460. La dernière correction de migration intervient seulement lors de l’extension historique des politiques au passage 307 → 308.

## Incidents encore ouverts

- `Infestation`, `DefoliatorShipPartCrash` et `PsychicEmanatorShipPartCrash` existent comme possibilités du conteur. Leurs effets complets restent à brancher. Core crée un vrai tunnel puis une ruche pour l’infestation. Les deux épaves ont 400 points de menace au minimum et un délai de retentative de 15 jours. Elles posent un fragment attaquable qui doit produire son effet propre jusqu’à sa destruction.
- `WandererJoin` passe par la quête cachée `WandererJoins`, producteur Core de l’offre de rejoindre la colonie. La quête s’accepte automatiquement, puis la lettre laisse au joueur 60 000 ticks Core pour décider de l’accueil. L’identité et les biens existent déjà hors carte au moment de ce choix. Le tirage du conteur d’Elsewhere attend encore ce producteur.
- `MeteoriteImpact` demande une chute réelle, son explosion et 8 à 20 blocs minables d’un seul type, avec annonce à l’impact. Le type est tiré entre roche ordinaire (40 %), minerai courant (35 %) et minerai précieux (25 %).
- La migration d’animaux et l’arrivée de l’homme sauvage restent ouvertes. Les opérations ajoutées emploient aujourd’hui le pilote clinique des humains. Le raccord des opérations vétérinaires, du site anatomique conceptuel et des étapes de préparation opératoire RWS sans équivalent reste à faire.
