# Import 57 · Chantier du vaisseau et génération des personnes

Base `c05ef9a5c`, branche `codex-import57`. Référence locale Core 1.6.4871.

## Chantier du vaisseau

Au tick 24 200, la poutre 311 est en attente et Ada construit le moteur 312, payé et réservé. Le rejeu du monde exact reprend ce moteur jusqu’au tick 25 350. Ada réserve et travaille la poutre au tick 25 370 après sa livraison. La poutre aboutit au tick 26 050 et le troisième moteur au tick 31 707. Le premier moteur était terminé au tick 19 872. Les interruptions pour le repos et les repas et la reprise du cadre sont visibles dans le déroulé.

La fusion `c5b23bca3` a changé les cadences des besoins et les reprises de travail. La borne initiale d’observation s’arrêtait à 24 200 avant le contact avec la poutre. Elle passe de 12 000 à 16 000 ticks dans `ship-parts-engine-v452`. Le test conserve le vrai cadre payé, les réservations et contacts, les matériaux finis, la recharge, l’activation du réacteur et la coupure du pont physique. La simulation du chantier reste identique.

## Auteur des livres du départ · Schéma 518

`Book.GenerateBook` ouvre un flux par identifiant de livre. Après le tirage de la date, `TaleData_Pawn.GenerateRandom` demande un `Drifter` à la faction pirate. Elsewhere transmet les factions, l’ordre des personnes déjà nées, la permutation des noms, la saison sur le site et le vrai compteur d’identités. Le tirage du vagabond produit son nom, sa biographie, ses traits, ses compétences, son dossier clinique et ses affaires. L’auteur peut avoir une prothèse de fortune ou une dépendance. En l’absence de faction pirate, le choix de faction pour la biographie utilise l’énumération des factions humaines admissibles. La dépendance au luciférium, son effet et son stock initial sont possibles pour un auteur sans faction.

L’habillement suit les seuils de chaleur, le budget et la qualité du vagabond. L’inventaire contient les doses réellement tirées et éventuellement le remède végétal. Les massues et couteaux suivent leurs matières et leur budget Core. Le choix de l’habit remarquable précède les sujets. L’auteur et ses affaires consomment leurs vraies identités à la naissance. Le texte français et le résultat des tirages sont ensuite inscrits sur le livre. Les tests exercent un livre et un meuble réels dans la même capsule jusqu’à leur ouverture et à la recharge.

La branche de réutilisation d’une personne libre compatible et les effets d’une relation effectivement choisie dans le flux de l’auteur restent déclarés. Le graphe validé du départ exige un propriétaire durable pour chaque personne liée. Les intitulés et récits des livres emploient la grammaire d’Elsewhere. La parité du sujet pour toute identité de livre reste donc ouverte.

## Registre des candidats · Schéma 519

`PawnsFinder.AllMapsWorldAndTemporary_AliveOrDead` fournit aux naissances une séquence de découverte. Le brouillon reproduit l’ordre des personnes du monde, les cases de la liste de choix et les morts après les vivants. Les cases libérées du registre du monde sont réutilisées dans l’ordre inverse des suppressions. Un remplacement garde la case du candidat et un déplacement dans la liste change l’ordre des tirages suivants. `GameInitData.PrepForMapGen` promeut les réservistes dans l’ordre de la liste avant la naissance des livres.

La fiche de choix affiche les relations avec les autres candidats et les chefs déjà connus, à partir du vrai graphe. Les proches encore inconnus ne sont pas révélés. Le renommage et le déplacement conservent les mêmes personnes. La réponse de présentation est validée séparément de la demande d’atterrissage et ne peut pas se substituer à celle-ci. Cet affichage ne change aucun état de sauvegarde.

## Blessures et prothèses à la naissance · Schéma 520

`AgeInjuryUtility.GenerateRandomOldAgeInjuries` et `PawnTechHediffsGenerator.GenerateTechHediffsFor` transmettent une énumération filtrée à `TryRandomElementByWeight`. Chaque entrée après le premier poids positif consomme son propre tirage pondéré. Ce parcours remplace le tirage sur un poids cumulé pour les anciennes blessures et les prothèses abordables des candidats, de leurs parents générés et du vagabond. Les tests vérifient les bornes, le nombre des tirages, la partie anatomique et la prothèse effectivement retenues.

Les schémas 518 à 520 valident d’abord les anciennes sauvegardes. Ils migrent par le seul numéro. Les projections persistantes de durabilité de certains habits, les autres cas cliniques et les effets complets des liens de naissance restent des écarts. La naissance des chefs et le flux initial commun de la création de monde restent à rapprocher de Core pour obtenir la parité complète des candidats à graine égale.

L’équipement des candidats a été revu contre `PawnApparelGenerator`, `PawnInventoryGenerator`, `PawnKinds_Player.xml` et les filtres de matière de `Factions_Player.xml`. Les deux sortes de colons du départ gardent leurs vêtements à qualité normale. Le synthread du départ industriel et le tissu du départ tribal restent des filtres de faction. Le catalogue des combinaisons de matières des parents et du vagabond est partagé. Certains maxima de points de vie de Core restent projetés sur les valeurs du catalogue persistant d’Elsewhere.

## Vérification

Le typage et les 146 cas des 23 fichiers passent avec `--maxWorkers=1`. Les séries couvrent le chantier du vaisseau (23,9 s seul), les livres et meubles jusqu’à leur sortie de capsule, les quatre scénarios classiques, les relations d’origine, les dossiers cliniques, les inventaires, les vêtements, le choix des colons et `shallow-water-v403`. Les anciens livres passent les migrations 517, 518 et 519 vers le schéma 520 à contenu identique. Un premier rejeu a montré que le luciférium avait été ajouté au catalogue exposé des naissances avec faction. Le catalogue historique est conservé tel quel et celui de l’auteur sans faction a sa propre liste. Le contrôle initial n’a pas changé.

| Témoin au schéma 520 | Ticks locaux | Recharge avant et après | Publications adoptées | Anniversaire natif | Import | Simulation |
| --- | ---: | --- | ---: | --- | ---: | ---: |
| Yes | 600 | Identique | 4/4 | Hors carte | 9,06 s | 35,38 ms/tick |
| Test | 600 | Identique | 4/4 | Hors carte | 8,28 s | 10,77 ms/tick |
| GeneratedSave, test explicite | 600 | Identique | 4/4 | Sur la carte | 6,11 s | 54,53 ms/tick |

Les trois anniversaires franchissent leur seuil et survivent à la recharge. Les trois sources gardent leur empreinte. Les contrats d’import et les validations après simulation passent. Les durées sont celles du passage de qualification.
