# Import 55 · 5 décembre 2026

## Patronymes · 506

`PawnRelationWorker_Fiance.OnRelationCreated` tire une des trois décisions Core lorsque les deux personnes partagent l’idéologie neutre. Elsewhere conserve ce choix sur chacune, à l’acceptation d’une demande ou à la naissance d’un couple déjà fiancé. `SpouseRelationUtility.ChangeNameAfterMarriage` transmet le patronyme pendant les vœux. Pour deux personnes du même genre, l’ordre des identifiants désigne les deux rôles du tirage. Le patronyme de naissance reste attaché à l’identité. Le divorce a un tirage à 60 % pour chaque personne dont ce patronyme diffère. L’import lit le choix du dossier social et le patronyme de naissance enregistré dans l’histoire. Un nom unique n’a pas de patronyme à transférer. Le tirage social garde le flux utilisé par Elsewhere à cet endroit.

## Objets apportés au départ · 507

Les dix œufs fécondés naissent avec la progression de `CompHatcher` à zéro, sans parents et hors faction. La capsule suspend leur horloge avant le dépôt. La masse, le glaive, l’épée longue, le couteau et la lance tirent d’abord uniformément leur matière dans les possibilités Core, puis leur qualité. La matière reste dans le reçu et la pile déposée garde son identité. Le choix du groupe affiche les objets désormais disponibles.

Les livres restent à raccorder à la génération d’un auteur Drifter et de ses sujets par `Book.GenerateBook`. Le mobilier emballé exige encore un propriétaire de capsule pour l’enveloppe et le bâtiment intérieur. Les armes utilisent l’état artistique de leur catalogue existant.

## Vêtements apportés au départ · 512

Les 160 variantes des chapeaux de cowboy et melon, du masque, du cache-poussière, du blouson, de l’armure de plaques et de la robe peuvent rejoindre leurs piles de départ. Elles tirent leur matière parmi les possibilités Core, puis la couleur à la création et la qualité. Le pigment du tissu est conservé dans le reçu et dans le vêtement. La cape quitte la loterie et les possessions d’histoires au schéma 512. Sa définition demande Royalty ou Biotech. Les 71 définitions du tirage Core remplacent ainsi les 72 de la liste historique.

## Casques pare-balles · 508

La facture Core `Make_Apparel_AdvancedHelmet` choisit l’acier, le plastacier, l’argent, l’or ou l’uranium parmi les matières admises par le joueur. Les quotas de matière sont respectivement de 40, 40, 400, 400 et 40. Le plastacier fixe (10) et les composants (2) sont repris indépendamment du filtre des matériaux, comme dans `WorkGiver_DoBill`. Le travail va de 7 200 ticks Core pour l’or à 17 600 pour le plastacier. Les compteurs, réservations, annulations, produits et reprises utilisent la matière de l’ouvrage. L’import reprend le créateur, la progression et les piles originales, y compris une pile de 400 or.

## Valeur des vêtements · 509

Les coûts en matières et en travail suivent `StatWorker_MarketValue` avec les opérations float32. La qualité, le malus des vêtements portés par un mort, la recharge, l’usure et l’arrondi au multiple de cinq au-dessus de 200 s’appliquent dans l’ordre des `StatPart` Core. Le pantalon pare-balles et le casque en plastacier entrent dans la richesse et dans les transactions qui admettent leur catégorie. Une ceinture fumigène dont il manque une charge perd le prix de dix carburants, et un pack anti-incendie vide celui de trente. Les fractions d’usure utilisent les maxima persistés du catalogue existant.

## Tirage des renforts · 510

Le producteur continue de fournir son flux à la composition, l’arrivée, aux tenues, rations et armes. La branche 509 et antérieure conserve son générateur privé. Le constructeur des personnes et la disposition locale restent adaptés. La construction du groupe correspond ainsi au propriétaire du flux de l’incident Core, avec la représentation aléatoire du calendrier d’Elsewhere.

## Arrivée aquatique · 511

Les remous suivent le décalage −40 de `MapDeferredSpawner` sur le hachage de la carte. La file continue de réveiller ses échéances et ne repousse pas l’apparition réelle. Une file historique garde sa première échéance à la recharge, puis adopte la présentation après le prochain départ. Les effets de 40 et 60 ticks Core passent par les gouttes et la vapeur déjà résidentes. L’import ne rejoue pas le pré-effet déjà franchi. Le son dédié reste ouvert. Le catalogue audio livré ne dispose pas d’une éclaboussure adaptée à l’émergence.

## Oracle des pigments

Le lot 41 (`09cb412eb`) a ajouté la vache et le mouton. Le test exige les 48 fabriques et la présence des deux espèces. Il compare toujours leur union matérielle calculée à l’ensemble exact demandé par la résidence des pigments.

## Vérifications

Le typage passe. Les suites ciblées et les reprises du registre donnent 251 cas verts sur 36 fichiers, chaque exécution Vitest avec `--maxWorkers=1`. `shallow-water-v403` passe avec le schéma final. Les essais incluent la cérémonie au milieu des vœux, les départs géographiques, les recettes et reprises de casques, les échanges et la richesse, les remous et les deux effets d’émergence, ainsi que les ressources visuelles existantes.

Les reprises ont corrigé l’horloge médicale du témoin de mariage qui avance sa cérémonie à la main. Le contrôle de collecte des casques repasse après avoir calculé le quota dans les deux parcours du validateur. La fixture commerciale RWS vérifie les composants fixes séparément de son filtre. Le prix fumigène est comparé à sa valeur float32 exacte. La sonde de renforts exerce le tirage normal, l’absence de tenue permise par le nudisme, la chute entre 120 et 200 ticks et l’ouverture après 520 ticks révolus. Le typage de la naissance utilise la borne commune des schémas admis.

Le rejeu historique `flak-helmet-migration-v141` reçoit désormais la facture V141 avec ses trois entrées exactes. L’uranium d’une facture moderne déclenchait le refus du catalogue futur avant celui de la facture que le test cherchait à exercer. L’ancienne facture forgée reste refusée par le contrôle des factures. Le registre partagé passe de 788 à 775 entrées, après retrait des treize cas effectivement rejoués avec succès.

| Témoin au schéma 512 | Ticks locaux | Recharge avant et après | Publications adoptées | Anniversaire natif |
| --- | ---: | --- | ---: | --- |
| Yes | 600 | Identique | 4 | Hors carte |
| Test | 600 | Identique | 4 | Hors carte |
| GeneratedSave, test explicite | 600 | Identique | 4 | Sur la carte |

Les trois anniversaires franchissent leur seuil et survivent à la recharge. Les trois sources gardent leur empreinte. Les contrats d’import et les validations après simulation passent.
