# Interactions 2 — 29 novembre 2026

Lot d’interface depuis `d8abadb4`, d’après l’[audit Core 1.6](audit-interactions-20261129.md) et les [interactions déjà livrées](interactions-map-20261129.md). Les commandes utilisent les chemins du Worker existants. Les nouveaux gestes sont traités aux événements d’entrée et les panneaux se repeignent aux changements concernés.

| Point | État | Résultat |
| --- | --- | --- |
| 2 | Fait | Un clic gauche ou droit sur la carte ferme l’onglet principal dès la pression, puis la carte reçoit le geste. |
| 5 | Différé | Styles de tracé et panneau de choix à traiter ensemble. |
| 7 | Fait | Les messages s’empilent en haut à gauche. Le clic gauche rejoint la cible connue et la sélectionne si elle représente une entité. Le clic droit retire le message sous la souris. |
| 10 | Fait | Tab ouvre ou ferme Architecte en partie. Les modales, la création et les champs gardent leur navigation clavier. |
| 11 | Fait | Clic pour sélectionner, Maj pour ajouter ou retirer, double-clic pour centrer, glissé droit pour réordonner. Le rectangle inclut les portraits qu’il recoupe. |
| 12 | Fait | Les noms de Travail, Planning, Assignations, Animaux et Faune sélectionnent et centrent l’entité, puis ferment le tableau. |
| 13 | Fait | Les en-têtes de données trient avec une flèche. Le clic droit parcourt en sens inverse les trois états Core, dont le retour à l’ordre initial. Animaux et Faune gardent le filtre et la recherche. L’âge dans Faune a maintenant son propre en-tête. |
| 14 | Fait | Peinture du Planning dans plusieurs lignes et colonnes, pastilles de zones, cases des tableaux et filtres de stockage. Le geste reprend la valeur de départ. |
| 15 | Fait | Pistes et poignées pour les Options, la création, les plages de qualité et de PV du stockage et les réglages des factures. L’aperçu suit la poignée et l’écriture se fait au relâchement. Les quantités gardent leurs modificateurs Core. |
| 16 | Fait | Entrée emprunte l’action principale explicite (`onAccept`). Dans un champ, elle valide d’abord la saisie. |
| 17 | Fait | Les constructions à matériau ouvrent le menu des quantités connues sur la carte avant d’armer l’outil. Le jeu affiche un refus lorsque la liste est vide. |
| 18 | Fait | Recherche insensible à la casse et aux accents, Entrée sur un résultat unique et second clic pour replier la catégorie. |
| 19 | Fait | Menus des permissions et de retrait par type, avec comptes relus à l’exécution. Annuler couvre les intentions explicites, y compris le transport de blocs, la chasse et le dépouillement. Les repères de planification utilisent leurs outils dédiés. |
| 20 | Fait | Clic gauche sur une commande grisée avec motif et son de refus disponible dans le catalogue. |
| 21 | Différé | Ordres et gestes de la carte du monde. |
| 22 | Fait | Les clics extérieurs sont absorbés pendant une modale. |
| 23 | Fait | `forcePause` couvre les dialogues de facture, politiques, zones, information, confirmation, renommage, formation, commerce et Menu. La dernière fermeture rend la vitesse précédente si la partie est encore la même et qu’aucune pause urgente ne la retient. |
| 24 | Différé | Une pile complète demande un propriétaire commun pour les pages, leurs régions de défilement, le focus, les brouillons, l’arrière-plan et les rafraîchissements par publication. La couche flottante et les retours explicites existants restent utilisables. |
| 27 | Fait | Dans le graphe de recherche, la molette verticale défile horizontalement. |
| 30 | Fait | Suivant et Entrée demandent directement le ticket de la case de départ, puis ouvrent les personnages. |
| 31 | Fait | « Modifier… » accompagne le régime, la tenue et la politique de drogues dans la cellule. La liste de gestion et la création sont accessibles depuis l’éditeur. |
| 32 | Fait | Les cinq pictogrammes de soins sont directement cliquables dans les fiches et dans le tableau des animaux. |

Core sauvegarde l’ordre des portraits dans chaque pawn (`displayOrder`). Elsewhere le conserve dans la préférence d’interface `elsewhere.colonist-bar.order.v1`, indexée par l’identité de la colonie et de la carte, avec les identifiants des pawns. Les copies de la même colonie partagent l’ordre sur ce navigateur. Une partie indépendante qui réutilise exactement la même identité de carte et les mêmes identifiants peut partager cette préférence.

La configuration des factures tient dans un dialogue par facture. Monter, descendre, suspendre, copier et supprimer restent disponibles dans la liste. Les réglages continuent de s’appliquer immédiatement et les éditions successives repartent de la version confirmée. La peinture du stockage suit la même règle pour éviter qu’un filtre écrase le précédent.

## Validation

Les oracles ont été adaptés lorsqu’ils exigeaient une liste de tri, un bouton global de politiques, un brouillon de facture, un champ numérique remplacé par une piste ou la confirmation du lieu retirée. Les vérifications des commandes, des bornes, des protections de contexte et de la conservation des réglages restent couvertes.

Le typage complet `npx tsc --noEmit -p tsconfig.json` passe. Les 24 suites ciblées totalisent 186 tests réussis et un cas conditionnel ignoré. Elles ont tourné par groupes de trois fichiers avec `--maxWorkers=1` et `LISIERE_TEST_SCOPE_TMP=1`. Le compilateur natif a fini avec deux threads et une limite mémoire de 2 800 Mio pour le ramasse-miettes Go.

Les captures avant et après utilisent la même sauvegarde publique Les Éclaircies, sous Chrome WebGPU avec Direct3D 11, à 1 600 × 900 et audio coupé. Le pilote ferme Chrome après chaque passage. L’onglet Factures montre désormais la liste et ses commandes au premier écran, puis une boîte de réglages avec piste et défilement. Assignations remplace les boutons de pied de page par les éditeurs de cellule. Le panneau Architecte gagne un champ de recherche, et Santé garde ses deux colonnes avec la rangée de pictogrammes.

Le parcours a vérifié la sélection et le rectangle des portraits, le réordonnancement relu après chargement, la fermeture d’un onglet et la transmission des clics à la carte, le menu des matériaux, la recherche et les comptes d’Ordres, les tris et le Planning sur deux lignes, les messages, la molette de recherche et un vrai glissé de curseur. La pause à ×3 et la reprise ont été constatées pour une politique et une facture. Un complément a vérifié à la fois un ordre direct et l’ouverture du menu d’ordres avec le clic droit, ainsi que l’écriture de la politique de soins. Le son de refus passe par le catalogue audio et la capture montre le motif écrit.

Captures dans le worktree sous `tmp/ui-polish/interactions-2-reference/`, `interactions-2-final/` et `interactions-2-complements-menu/`. Les deux assertions restées en échec dans le parcours général ont été validées dans le complément avec une case de carte exposée et les identifiants réels des icônes.
