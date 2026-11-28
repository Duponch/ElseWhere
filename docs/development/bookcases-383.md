# Bibliothèques distinctes Core — schéma 383

## Références et règle

Référence locale 1.6.4871 : `ThingDefs_Buildings/Buildings_Furniture.xml`, `Books/BookDefs.xml`, `Rooms/RoomStats.xml`, `Stats/Stats_Basics_General.xml`, `Stats/Stats_Building_Special.xml` et code de `Building_Bookcase`, `RoomStatWorker_ReadingBonus`, `JobDriver_Reading`. `Bookcase` et `BookcaseSmall` ne sont plus des bâtiments absents ni des étagères renommées.

| | Bibliothèque | Petite bibliothèque |
|---|---:|---:|
| Identifiant natif | `bookcase` | `small-bookcase` |
| Emprise rotative | 2 × 1 | 1 × 1 |
| Livres | 10 | 5 |
| Unités de matière | 20 | 10 |
| Travail de base Core | 500 | 250 |
| PV de base | 100 | 50 |
| Masse (kg) | 8 | 4 |

Mobilier complexe requis, sans qualité de meuble. Les douze matières métalliques/boisées/pierre du jeu de base sont admises par leurs vrais coûts, facteurs de travail/PV/inflammabilité et beauté, sans débloquer ces nouvelles matières pour les autres meubles. PV Float32 à l'entier le plus proche avec milieu au pair : un petit meuble en bois à 32 PV, comme le témoin, n'est pas endommagé au chargement (et non 33 PV). Passage seulement (50 ticks Core de coût), empilements physiques limités à cinq exemplaires par cellule, interdiction des objets étrangers au type Livre, priorité Importante. Réglages, copie, plan de stockage, liaison des bibliothèques entre elles (jamais avec une étagère), transport, désinstallation/déconstruction conservent les identités propriétaires et libèrent les biens réels ; le stockage ne crée pas de livre.

Le bonus de recherche et de lecture utilise les seuls livres réellement présents dans les bibliothèques de la même pièce. Fraction de cellules remplies : +4 % pour la première, +2 % pour la suivante, +1 % puis +0,5 % chacune au-delà, plafond +20 %. Pas de bonus de pièce sans statistiques. Pas d'augmentation fixe du fait de construire un meuble vide. La beauté des livres est ajoutée à l'ancre du meuble ; les étagères ordinaire continuent à cacher la beauté du contenu. Le renouvellement n'effectue pas de nouveau parcours global à chaque tick : ressources de pièce utiles au moment de la recherche/lecture, famille de bâtiments et index de pile réutilisés dans le Worker fermé ; les deux lecteurs de beauté utilisent la même projection des contenus.

Le meuble a ses véritables formes et pictos, distincts du rayonnage à trois niveaux. Le rendu partagé positionne les exemplaires présents dans la rangée de livres (5 positions séparées), sans objet ni lot par image. L'inspection donne le compte et l'accès au livre réel et au réglage de stockage.

## Import et limites

Dans `Yes`, deux `BookcaseSmall` et un `Bookcase` sont sur la carte. L'original Core détient ses livres dans `innerContainer/innerList`, et non parmi les objets de la carte. ElseWhere réutilise les propriétaires de stockage par cellule : lecture des contenus internes dans l'ordre de la source, exemplaires/importations réellement admis par les cellules dédiées, pas de remplissage inventé. Le rapport classe donc le bâtiment comme adaptation du modèle de conteneur ; sa Def, emprise, matière, PV, règle de capacité et effet de pièce sont distincts. Les objets absents/overflow ne sont pas relocalisés arbitrairement. La petite bibliothèque remplie de `Yes` contient un `Schematic` et un `TextBook` : ces deux familles de livres restent des fonctionnalités manquantes, explicitement comptées comme telles. Les romans existants sont réellement importés (titre, qualité, description, état physique). Le véritable `ThingOwner<Book>` interne et ses détails de sélection/stockage (dont un dépôt au sol de roman admis ici par la cellule dédiée), les livres d'apprentissage et plans de recherche, la logique d'issue de lecture et les groupes de stockage Core non encore composés restent des différences ; nous n'annonçons pas une parité de bibliothèque absolue.

Le panier d'animal `AnimalSleepingBox` n'est **pas** encore ajouté : vrai meuble non rotatif, 1 × 1, 25 matière métallique/boisée/pierre, 180 travail, 75 PV, qualité, masse 3 kg, non standable ordinaire mais PassThroughOnly (14 ticks), circule sans usage hors couchage ; il admet un animal de taille corporelle actuelle au plus 0,55 (taille à l'âge), lit apte au soin, repos 0,93 avant matière/qualité, confort 0,60, immunité ×1,05, chirurgie 1, guérison de lit +4/jour. La suite demande une destination de repos particulière admise malgré PassThroughOnly (et même destination pour secours), les propriétaires d'affectation réelle à l'import/en route/au couchage, croissance qui invalide un panier devenu trop petit, récupération clinique et validation de transport. Il ne suffit pas de relabeler l'emplacement au sol ni de rendre le panier standable pour tous. Ce chantier est reporté volontairement à un lot distinct.

Tests contractuels : `tests/bookcases-383.test.ts`, construction réelle, filtre fixe/capacité, rendu, relecture, matières, bonus de pièce et import imbriqué synthétique ; contrôle des pictos et tests existants d'import/aperçu. Les validations sur trois sauvegardes Steam privées sont centrales dans le rapport global de phase 2, aucune sauvegarde n'est copiée dans le dépôt.
