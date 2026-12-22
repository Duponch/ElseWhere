# Fiche d’information et statistiques (schéma 652)

Lot du 22 décembre, confié à l’agent de l’interface. Branche n° 7 de la [carte des priorités](priorites-20261219.md).

Le schéma 652 était réservé pour ce lot : il reste un **passage neutre**. Les statistiques se calculent à la demande et ne sont écrites nulle part ; les bilans utilisent `history407.pawnRecords`, la liste de 67 compteurs par personne que les sauvegardes portent déjà depuis les schémas 407 et 408. Aucun nouveau champ.

## Ce qui change pour le joueur

- **Le bouton « i » ouvre une vraie fiche.** Les statistiques sont rangées par catégorie dans l’ordre de RimWorld (Général, Santé, Vêtement, Arme, Bâtiment, Combat, Social, Travail…), à gauche avec leur valeur ; à droite, la ligne choisie montre sa description puis le calcul : valeur de base, compétence, capacités du corps, lumière, traits, matière, qualité, état, valeur finale. Quand une part vient d’un effet que la fiche ne détaille pas, elle l’écrit (« Autres effets : ×… ») au lieu de le taire. La recherche surligne les lignes dont le nom correspond.
- **Ce que la fiche couvre** : colons et autres humains (déplacement, santé, combat, social, alimentation, températures, résistances, vitesse et qualité de chaque travail), animaux, mécanoïdes, armes à distance (dégâts, temps de visée et de recharge, portée, précision à quatre distances, pénétration), armes de mêlée (dégâts par seconde, pénétration), vêtements et armures (protections, isolation, parties couvertes, couche), ceinture bouclier, drogues, aliments, médicaments, matières, bâtiments (points de vie, beauté, confort, repos, travail de construction, couverture, électricité, tourelle…), plantes, sols.
- **Un travail qu’une personne ne fait jamais** garde sa ligne avec « — » et la raison, comme dans RimWorld. Un mort n’a plus de statistiques de vivant.
- **Où trouver le bouton** : panneau d’inspection (personne, animal, bâtiment, objet, plante, sol), page « stock » ouverte en cliquant une ressource à gauche, fenêtre d’échange avec un marchand sur la carte et dans le monde, réglages d’une facture (l’objet produit), éléments débloqués d’une recherche, bâtiment choisi dans l’Architecte (avec la matière choisie).
- **Nouvel onglet « Bilans »** sur la fiche d’une personne : 24 durées à gauche, 43 nombres à droite, dans l’ordre de RimWorld et zéros compris, avec leur explication au survol. Auparavant seules quelques durées étaient comptées, sans être affichées. Tout ce qui se fait à partir de maintenant compte ; rien n’est inventé pour le passé d’une ancienne partie.
- **Corrections de règles** trouvées en comparant la fiche et le jeu :
  - la recherche tient compte des traits, des drogues et des états mentaux qui changent la vitesse de travail (elle ne lisait que la compétence, le corps, la lumière et l’établi) ;
  - la boucherie est ralentie ou accélérée par la vitesse de travail générale, comme les autres tâches ;
  - traire et tondre dépendent de la lumière.

## Références de Core 1.6.4871

- `Dialog_InfoCard` (onglets Statistiques, Personnage, Santé, Bilans ; 950 × 760), `StatsReportUtility` (tri par `StatCategoryDef.displayOrder`, puis `displayPriorityInCategory` décroissante, puis nom ; recherche sur le nom ; ligne sans valeur quand `StatWorker.IsDisabledFor`), `StatDrawEntry`.
- `StatWorker.GetValueUnfinalized` et `GetExplanationUnfinalized` : base, compétences, capacités, traits, états de santé, équipement, matière, puis `StatPart` (qualité, lumière, points de vie, santé) et bornes ; l’explication suit cet ordre. Libellés, catégories, priorités et formats lus dans `Data/Core/Defs/Stats/*.xml`, textes réécrits en français.
- `StatWorker_MeleeAverageDPS` et `StatWorker_MeleeAverageArmorPenetration` : pour l’arme seule, chaque outil pèse le carré de ses dégâts (`VerbUtility`) ; pour une personne, un animal ou un mécanoïde, `StatWorker_MeleeDPS` multiplie par la chance de toucher.
- `GenStuff.DefaultStuffFor` : matière montrée quand aucune n’est choisie (acier puis plastacier en mêlée ; tissu, cuir ordinaire, acier pour un vêtement ; bois, acier, plastacier, granit ailleurs).
- Emplacements du bouton : `MainTabWindow_Inspect`, `TransferableUIUtility.DrawTransferableInfo`, `Dialog_BillConfig`, `MainTabWindow_Research`, `Designator_Build` et `ArchitectCategoryTab`.
- `RecordsCardUtility` (deux colonnes, durées puis autres), `Pawn_RecordsTracker.RecordsTickInterval` (80 tics), `RecordWorker_Time*` et les 67 `RecordDef` de `Records_Misc.xml` et `Records_Time.xml`. Les conditions des durées ont été reprises : « transport » seulement les mains pleines, « dressage » pour abattre, traire, tondre, apprivoiser et dresser, « soins et repas aux patients », « garde », « construction », « en feu », « invité de quête ».
- `ResearchManager` et `StatDefOf.ResearchSpeed`, `ButcheryFleshSpeed` (facteur `WorkSpeedGlobal`), `AnimalGatherSpeed` (`StatPart_Glow`).

## Code

- `src/ui/stats/` : `stat-model.ts` (catégories, formats, explication, tri), `person-stats.ts` (table `PERSON_STATS`), `item-stats.ts`, `structure-stats.ts`, `creature-stats.ts` (animaux, mécanoïdes), `nature-stats.ts` (plantes, sols), `melee-averages.ts`, `info-facts.ts` (faits de la fiche qui ne sont pas des statistiques), `record-view.ts` (bilans). Chaque valeur vient de la fonction que la simulation applique ; quelques fonctions privées ont été exportées pour cela (`researchSpeed`, `animalGatherSpeed`, `animalGatherYield`, `turretProfile`, `spikeTrapMeleeDamage`, `weaponMeleeTools`, `pawnHuntingStealth348`).
- `src/ui3d/native-stat-card.ts` : fiche d’un objet, d’un bâtiment ou du produit d’une recette, ouverte par `infoControl` ; `native-inspector.ts` et `native-info-card.ts` : fiche de la sélection et onglet Bilans.
- `src/sim/pawn-records-652.ts` : `record652(world, personne, bilan, quantité)`, appelé d’une ligne à l’endroit où l’action se termine ; les durées restent dans `native-history-408.ts`.
- Coût : aucune statistique n’est calculée tant que la fiche est fermée. Un compteur est une recherche dans un index par personne puis une addition ; les durées gardent leur passage toutes les 80 tics de RimWorld.
- Page des règles : `competences.fiche-statistiques` et `competences.bilans`.

## Écarts restants

- **Statistiques de Core absentes de la fiche parce que le jeu ne les applique pas** : saleté laissée par une personne ou un animal (`FilthRate`), amélioration du prix de vente des drogues, exactitude propre à une tourelle. Le bonus de lecture d’une pièce est appliqué mais pas encore montré sur la fiche d’une bibliothèque. Celles que Core cache à leur valeur ordinaire et que rien ne change sans extension (vitesse de nettoyage, espérance de vie, baisse du sommeil et du loisir, lien avec un animal, rendement d’un établi…) sont absentes aussi. Les statistiques des extensions (capacités psychiques, piratage, vol…) sont hors périmètre.
- Un multiplicateur que Core détaille sur l’objet lui-même (isolation et protection de chaque matière, dégâts tranchants ou contondants) est compris dans la valeur de l’objet fabriqué, sans ligne propre sur la fiche de la matière.
- Bouton « i » absent : sols de l’Architecte, plantes débloquées par une recherche, meubles, animaux et personnes d’une fenêtre d’échange, chaque ligne de la liste des factures (il est dans les réglages de la facture), onglets de gestion (Assignations, Animaux…).
- Pas de lien cliquable d’une fiche à l’autre dans l’explication (`Dialog_InfoCard.Hyperlink`), pas de choix de matière dans la fiche d’un objet type.
- Bilans : ceux des animaux et des mécanoïdes ne sont pas tenus ; ne sont pas comptés les dégâts d’un effondrement de toit naturel, les soins donnés en caravane et une crise de manque déclenchée en voyage.

## Vérification à l’écran

Vue dans l’application le 22 décembre, sur une petite carte de contrôle (serveur séparé, sons coupés) : fiche d’un colon ouverte depuis l’inspection (liste par catégorie, explication à droite, recherche en bas), onglet Bilans en deux colonnes, bouton « i » du bâtiment choisi dans l’Architecte et fiche d’une porte en acier (51 argent, 160 points de vie, inflammabilité 40 %, 15 de travail, les valeurs de RimWorld). **Pas vus à l’écran** : fenêtres d’échange, facture, recherche, page des stocks, fiches d’animal, d’arme et de vêtement (couverts par les tests seulement).

## Tests

- `tests/info-statistics-652.test.ts` (nouveau, 7 tests) : pour chaque famille (personne saine puis blessée, armes, vêtements, objets, bâtiments, animaux, plantes, sols), la valeur affichée est celle de la fonction de simulation ; un vrai banc de recherche avance à la vitesse affichée, traits compris ; travail jamais fait sans valeur ; catalogue entier sans valeur absurde ; ouverture, recherche et fermeture de la fiche ; bilans en deux colonnes.
- `tests/pawn-records-652.test.ts` (nouveau, 5 tests) : une vraie chasse (tirs, dégâts, animal tué) identique après un rechargement au milieu et au rejeu, cases minées et objets construits ou démontés à la fin réelle du travail, blessures données et reçues au corps à corps, soins, arrondis, rien avant le schéma 408, ordre des deux colonnes.
- Tests existants adaptés : `native-info-card`, `native-thing-panes`, `ui-item-information-v199` (masse d’un repas simple, 0,44 kg depuis le lot 631), et le nom du bouton de difficulté dans `lore-text-ui` et `guidance-native-1` (restes du lot 646). `asOldSchema` retire les nombres comptés avant de déclarer ancienne une sauvegarde neuve.
- Environ 130 fichiers de tests relancés par groupes (interface, combat, santé, travaux, animaux, recherche, production, sauvegardes), puis `tests/migration-final-validation.test.ts` seul : 9 sur 9.
