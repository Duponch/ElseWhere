# Noms, superpositions de carte et tableaux de gestion (schéma 657)

Lot du 22 décembre 2026, écrit par la session principale. Référence : RimWorld Core 1.6.4871.

## Ce qui change pour le jeu

- **Baptême de la colonie** (`Dialog_NamePlayerFactionAndSettlement`). Après 4,3 jours, dès que la colonie compte deux colons et qu’aucun ennemi n’est sur la carte, un colon propose de nommer la faction et la colonie. La fenêtre met le jeu en pause, propose deux noms et en tire d’autres au hasard. Elle ne se ferme que par OK.
- **Renommer** une zone de stockage, une zone de culture (bouton de la zone), une facture (fenêtre de la facture), un animal (fiche), la colonie et la faction (onglet Monde).
- Le nom apparaît partout où la chose est citée : zone survolée ou sélectionnée, livraison d’une facture, sélecteur de cartes.
- **Trois superpositions** dans la colonne de vue : fertilité, solidité du sol, température. Couleurs et opacité de Core.
- **Onglet Animaux** dans l’ordre des colonnes de RimWorld : gestation, familiarité, obéissance, combat, sauvetage, transport, suivi mobilisé, suivi au travail, maître, lien, stérilisation, abattage, soins, remise en liberté, zone. Majuscule et clic sur un titre coche toute la colonne.
- **Choisir le maître d’un animal**, dans l’onglet et dans sa fiche. Le maître était jusqu’ici celui du départ de partie et ne pouvait pas changer.
- **Onglet Affectation** : colonne Soins, juste après l’attitude face au danger.

## Règles reprises de Core

- Maître (`TrainableUtility.CanBeMaster`) : un colon lié à l’animal peut toujours l’être ; un autre doit avoir la compétence Animaux que demande l’espèce. L’animal doit avoir appris l’obéissance.
- Les deux réglages de suivi ne dépendent plus d’un maître : ils se gardent quand il change ou part (`Pawn_PlayerSettings`).
- Colonne Lien : lié à son maître, ou séparé ; un clic sur « Séparé » rend l’animal au colon auquel il est lié, si c’est permis.
- Les deux colonnes de suivi n’apparaissent que si un animal de la colonie a appris l’obéissance.
- Tri d’une colonne de dressage : acquis, demandé, non demandé, impossible.
- Une zone : 27 caractères au plus, nom unique. Une colonie ou une faction : 64 caractères.
- Superposition de la fertilité : rien jusqu’à 69 %, puis trois couleurs (jusqu’à 95 %, jusqu’à 110 %, au-delà). Solidité : le sol lourd reste sans couleur.

## Sauvegarde

- Schéma 657 : `names657` sur la campagne (faction nommée par le joueur, noms de colonies par carte, noms de zones et de factures par identifiant). Refusé avant 657, retiré par `asOldSchema`. Le nom d’une chose disparue est oublié au prochain renommage.
- Le maître et les suivis utilisent les champs existants : ils s’appliquent à toutes les parties.
- Une colonie de plus de dix jours sans nom n’est pas interrompue par la question : les anciennes parties, les démonstrations et les sauvegardes de mesure se renomment depuis l’onglet Monde.
- Une partie RimWorld importée garde les noms donnés par le joueur : zones, factures, faction, colonie. Les noms automatiques ne sont pas repris comme des choix.

## Écarts voulus

- Core ne permet plus de renommer la faction ni la colonie une fois nommées ; Elsewhere le permet depuis l’onglet Monde.
- Les noms proposés viennent de listes originales en français.

## Contrôles

- `tests/names-657.test.ts` (6) et `tests/map-data-overlay-657.test.ts` (4).
- 40 fichiers des domaines touchés, dont l’import et les fenêtres natives, et la revalidation de chaque étape de migration.

## Limites

- Rien n’a été vu à l’écran : superpositions, fenêtre de baptême, onglet Animaux élargi (il défile à l’horizontale quand il dépasse l’écran).
- Le nom de la faction n’est pas encore proposé comme nom de sauvegarde, ce que fait Core.
- Le plan (`Plan`) de l’Architecte ne se renomme pas encore.
