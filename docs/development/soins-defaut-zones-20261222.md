# Soins par défaut et zone inversée comme Core (schéma 660)

Lot du 22 décembre 2026. Référence : RimWorld Core 1.6.4871.

## Ce qui change pour le jeu

- **« Soins par défaut… »** dans l’onglet Affectation : une ligne par groupe (colons, prisonniers, animaux apprivoisés, factions alliées, neutres et hostiles, personnes sans faction), avec les cinq niveaux de soins. Le réglage vaut pour les nouveaux venus ; les personnes et les animaux déjà présents gardent leurs soins.
- **Les colons de départ ont les meilleurs soins**, comme dans RimWorld. Ils étaient limités aux médicaments industriels : un médicament scintillant n’était jamais utilisé sur eux sans réglage manuel.
- **Un changement de statut remet les soins au défaut du nouveau groupe.** Avant, une personne capturée ou recrutée gardait le niveau de son ancien statut. Un captif reçoit donc d’abord les herbes médicinales ou moins : pour un médicament industriel, il faut le demander sur sa fiche.
- **« Inverser »** dans la fenêtre des zones autorisées : les cases de la zone en sortent, toutes les autres y entrent.
- **Le bouton « i » d’une stèle ou d’un sarcophage** dans l’arbre de recherche plantait depuis l’ajout de ces bâtiments à l’Architecte ; la fiche montre maintenant leur matière par défaut.

## Références de Core

- `Dialog_MedicalDefaults` et `PlaySettings.defaultCareFor*` : `Best` pour les colons, `HerbalOrWorse` pour les autres groupes.
- `Pawn_PlayerSettings.ResetMedicalCare`, appelé par `Notify_FactionChanged` et lors du passage au statut de prisonnier.
- `Dialog_ManageAreas` et `Area.Invert`.
- `GenStuff.DefaultStuffFor` pour la fiche d’un bâtiment sans matière choisie.

## Code et sauvegarde

- `src/sim/medical-defaults-660.ts` : groupes, valeurs, commande `medical-defaults-660`, contrôle de sauvegarde.
- `medicalDefaults660` est rangé à la racine de la campagne et ne contient que les groupes qui s’écartent de Core ; il est refusé avant 660 et retiré par `asOldSchema`. Une valeur absente sur une personne veut dire « le défaut de Core pour son groupe ».
- Quand un défaut change, les personnes déjà rencontrées qui le suivaient reçoivent leur niveau actuel par écrit.
- Import : `playSettings/defaultCareFor*` d’une partie RimWorld est lu.
- `allowed-area-invert` dans `src/sim/allowed-areas.ts` passe par le même chemin que le pinceau.
- Coût : rien tant qu’aucun défaut n’est modifié ; sinon un parcours des personnes de la carte à chaque pas. Non mesuré.

## Tests

`tests/medical-defaults-660.test.ts` (5) : valeurs de Core, personnes déjà présentes, capture et recrutement, colons de départ, reprise, refus avant 660, double inversion. Contrats adaptés dans `prisoners`, `sold-prisoner-group-631`, `visitor-care-save-v360`, `thoughts-634`, `info-statistics-652` et `human-sleeping-spot`.

## Ce qui reste partiel ou absent

- Le groupe « faune » de Core n’est pas proposé : personne ne soigne un animal sauvage dans Elsewhere.
- Un colon d’une partie déjà commencée garde le niveau industriel écrit dans sa sauvegarde.
- Rien n’a été vu à l’écran.
- Du même relevé restent à faire : masquer une zone, colonnes de l’onglet Faune (stade de vie, prédateur, état mental, fiche), renommer et copier un plan, masquer la barre des colons et choisir la liste de ressources simple ou par catégories.
