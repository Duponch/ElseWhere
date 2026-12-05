# Import 56 · Objets du départ et premières règles de naissance

## Livres · Schéma 513

Les romans, manuels et schémas annoncés dans **Possessions** arrivent comme livres individuels. Lorsque la colonie reçoit des capsules, elles les détiennent jusqu’à l’ouverture. Le départ tribal les dépose au sol. Leur qualité a sept résultats équiprobables. Le reçu conserve la qualité, l’auteur, le titre et les sujets afin de reprendre une capsule sans nouveau tirage.

La lecture locale de Core 1.6.4871 couvre `StartingPawnUtility.GenerateStartingPossession`, `Book.GenerateBook`, `TaleData_Pawn.GenerateRandom` et les deux producteurs de sujets. Le tirage du livre est isolé par son identité et commence par l’âge de l’ouvrage. Il fait naître un auteur Drifter, puis sélectionne les sujets du manuel ou du schéma et calcule les gains. Le schéma consulte les recherches effectivement disponibles au départ. Les textes français sont propres à Elsewhere. Le Drifter réutilise les règles disponibles de biographie, d’âge, de traits, de compétences et de style. Le générateur général de PNJ, les relations, l’équipement du Drifter et les allocations temporaires Core restent partiels. Les sujets dépendent donc encore de cette naissance adaptée.

## Mobilier · Schéma 514

L’urne, le pot de fleurs, la lampe solaire, le plateau du jeu d’Ur et le télescope voyagent dans leur emballage. L’enveloppe et le bâtiment intérieur ont deux identifiants. Le tirage de matière garde sa place entre les autres possessions. `GenStuff.RandomStuffFor` utilise le catalogue permis par les catégories de chaque définition. `MakeMinified` précède la demande de qualité et son enveloppe n’a pas de `CompQuality`. Le pot et le plateau gardent leur qualité normale.

À l’ouverture, chaque meuble conserve son contenu et rejoint le mobilier emballé ordinaire. Il peut être autorisé à l’inspection ou par les commandes collectives, puis réinstallé. L’interdiction initiale suit `DropPodUtility.DropThingGroupsNear`. Les capsules historiques conservent leur manifeste. Les urnes peuvent garder les métaux sélectionnés par Core. Les meubles déjà emballés par l’ancien moteur restent lisibles avec leur seule identité intérieure.

## Arrivée aquatique

`PawnsArrivalModeWorker_EmergeFromWater` référence le son ponctuel `EmergeFromWater` au moment de l’apparition. Le catalogue livré contient une boucle de pluie et un souffle de geyser. Aucun ne rend une éclaboussure brève. L’événement conserve donc ses effets visuels et reste silencieux.

## Candidats

Au schéma 515, la création distingue prénom, surnom et nom de famille. Elle conserve l’absence de surnom explicite des noms solides et utilise les trois champs lors d’un renommage. Ce changement suit `PawnBioAndNameGenerator`, `NameTriple` et `CharacterCardUtility`. Il conserve le compteur de tirages. Le repli sans installation utilise toujours les prénoms d’Elsewhere.

Le schéma 516 reprend la profondeur de la langue dans `Bodies_Humanlike.xml` pour la loterie des blessures anciennes, qui porte sur les parties externes dans `AgeInjuryUtility`. Il conserve l’ordre et le nombre des tirages de la loterie.

Le schéma 517 tient compte d’un partenaire décédé tant que la relation directe est présente. `LovePartnerRelationUtility.HasAnyLovePartner` inclut ces partenaires dans les pondérations des nouveaux couples et lors de la création des parents. Les relations passées gardent leur tirage propre.

La génération globale à graine égale reste ouverte, dont le registre de personnes à la frontière du monde, les effets de toutes les naissances de proches et les cas cliniques et d’équipement adaptés. Les changements de naissance s’appliquent aux nouveaux tirages. Les migrations valident les versions historiques et changent uniquement le numéro.

## Vérification

Le typage passe. Les deux séries Vitest ont réuni 181 cas sur 25 fichiers avec `--maxWorkers=1`. Elles couvrent les producteurs du départ, les quatre demandes de candidats, les trois nouveaux modes de départ, les réinstallations, les caravanes, les migrations neutres, les pictogrammes, les livres, l’import d’objets et `shallow-water-v403`. Un essai avec départ géographique conserve le livre et le meuble lors des deux recharges et de l’ouverture. Une urne d’or reste identifiable pendant son transport et après son installation.

Les premiers essais d’intégration ont trouvé un comparateur qui n’admettait aucun tableau dans le contenu d’une capsule et la validation trop étroite des métaux de l’urne. Le contrôle de publication a ensuite reproduit une erreur déjà présente sur la base du lot. Le reçu d’ouverture exigeait trois capsules après le départ à une seule capsule. Le contrôle exige désormais le nombre réellement admis. Les deux oracles historiques exercent toujours l’omission des livres avant le schéma 513 et les prérequis effectivement satisfaits des schémas de recherche. Le test du renommage utilise une banque à noms solides pour exercer les collisions de noms complets.

| Témoin au schéma 517 | Ticks locaux | Recharge avant et après | Publications adoptées | Anniversaire natif |
| --- | ---: | --- | ---: | --- |
| Yes | 600 | Identique | 4 | Hors carte |
| Test | 600 | Identique | 4 | Hors carte |
| GeneratedSave, test explicite | 600 | Identique | 4 | Sur la carte |

Les contrats et validations des trois témoins passent. Chaque sonde franchit le seuil de l’anniversaire et survit à la recharge. Les trois sources gardent leur empreinte. Le passage unique de qualification donne 9,01 s et 34,84 ms par tick pour Yes, 7,58 s et 10,05 ms pour Test, 5,79 s et 51,64 ms pour GeneratedSave.

`check-docs.py` échoue toujours hors du périmètre de ce lot. Six en-têtes indiquaient déjà le schéma 379 sur la base 512. La vérification signale aussi des liens historiques vers des captures et relevés locaux absents.

Les possessions liées aux traits et les livres sont documentés par Ludeon dans l’annonce de la mise à jour 1.5. Le détail de cette tranche a été vérifié sur les définitions installées et le code 1.6.4871. [Annonce de Ludeon](https://ludeon.com/blog/page/5/)
