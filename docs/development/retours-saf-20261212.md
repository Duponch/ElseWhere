# Retours de Saf du 12 décembre 2026 : onze points de jeu

Lot mené par une session secondaire, à côté du lot 583. Ces retours viennent d'une partie de Saf. Toutes les corrections portent sur la présentation, l'interface ou les commandes : aucun changement de schéma, aucun nouveau champ persistant, aucune règle de simulation modifiée.

Pour chaque point, la comparaison avec RimWorld 1.6 distingue :

- **vérifié** : lu dans le code décompilé ou dans les Defs de Core ;
- **adaptation** : choix d'Elsewhere ou préférence de Saf ;
- **inconnu** : non vérifié.

Tests du lot : `tests/retours-saf-20261212.test.ts`.

## 1. Feuilles de palmier et de bambou qui flottent au-dessus du tronc

- **RimWorld** : sans objet. Core dessine les arbres en sprites 2D ; il s'agit d'un défaut de nos modèles 3D.
- **Correction, anciens modèles** (`src/render/flora-presentation.ts`) :
  - le tronc monte désormais jusque dans la masse de feuillage la plus basse, quelle que soit la forme de la couronne ;
  - palmier et bambou : 86 % de la hauteur, avec un fût plus fin et un bambou vert ;
  - drago : 72 % ;
  - autres essences : 55 %.
- **Correction, nouveaux modèles** (`src/render/new-assets/flora-models.ts`) : les parts de tronc par défaut et pour le bouleau, l'érable et le teck rejoignent la première masse.
- **Ailleurs** : toutes les essences ont été passées en revue, dans les deux jeux de modèles et les deux variantes (feuillus, coniques).
- **Test** : aucune canopée ne commence plus de 2 cm au-dessus du sommet de son tronc, pour chaque essence × jeu × variante.

## 2. La fiche « i » gelait la partie et ne se fermait plus

- **RimWorld** : la fiche se ferme toujours. Le blocage était un bogue d'Elsewhere.
- **Cause** : en ouvrant la fiche, l'inspecteur la poussait dans la pile des fenêtres, puis `main.ts` la reconstruisait comme page de base de l'inspecteur (`nativeBaseInspector`). Les rappels de la fiche (croix, Retour, clic extérieur, recherche, onglets) exigeaient que sa page la plus récente soit « courante ». Or `isCurrentPage` ne lisait que la pile. La fiche restait donc ouverte, en pause forcée, sans aucun moyen de la fermer.
- **Correction** : dans `main.ts`, `isCurrentPage` accepte aussi la page de base de l'inspecteur. Une fiche remplacée par une autre fenêtre rejette toujours ses anciens rappels (contrat de `tests/native-info-card.test.ts` conservé).
- **Ailleurs** : la même voie sert à toutes les fiches ouvertes depuis l'inspecteur (personne, animal, objet, plante, bâtiment, objet porté).
- **Test** : un banc qui reproduit le câblage de `main.ts` (pile et page de base) : la croix, Retour et la recherche agissent.
- **Navigateur** : vérifié sur une colone en jeu. La fiche se ferme par la croix, Retour, Échap et un clic extérieur, et la vitesse ×1 revient. Avant le déplacement de la correction dans `main.ts`, la même vérification avait été faite sur un arbre.

## 3. Le canapé ne peut pas être posé en plan sans ressources

- **RimWorld, vérifié** (`Designator_Build`) : un bâtiment fait d'une matière n'a pas de plan possible quand aucune matière autorisée n'est disponible sur la carte (« NoStuffsToBuildWith »). Le canapé demande du tissu ou du cuir ; sans l'un ni l'autre, Core refuse aussi.
- **Correction** : aucune. C'est le comportement de RimWorld.

## 4. La table de billard ne tourne pas avant d'être posée

- **RimWorld, vérifié** : `ThingDef.rotatable` vaut `true` par défaut. La table de billard, les bibliothèques, le tabouret, le plateau du jeu d'Ur, le lanceur de capsules et le point d'emballage des caravanes sont orientables dans Core.
- **Correction** :
  - la liste des outils orientables est sortie de `main.ts` vers `src/ui/placement-rotation.ts` et alignée sur un audit de chaque ThingDef de Core proposée par l'Architecte ;
  - ajoutés : `billiards-table`, `bookcase`, `small-bookcase`, `stool`, `game-of-ur-board`, `pod-launcher`, `caravan-packing-spot` ;
  - retirée : la table carrée, non orientable dans Core ;
  - le fantôme ne tourne plus pour un outil fixe, et Q/E ne change plus l'orientation pour lui ;
  - le mortier reste fixé au nord par la commande. Il est orientable dans Core, mais sa base 1×1 porte une tourelle qui vise seule : c'est une adaptation documentée.
- **Test** : appartenance des outils représentatifs.
- **Reste** : la ligne « Orientation » du panneau de l'Architecte (`src/ui3d/native-panels.ts`, fichier du lot 583) affiche encore les boutons ↶ ↷ pour un outil fixe. Ils n'ont plus d'effet. Il faudra y lire `ROTATABLE_TOOLS` une fois le lot 583 commité.

## 5. La fenêtre Recherche ne dit pas ce qu'un projet débloque

- **RimWorld, vérifié** (`MainTabWindow_Research`) : sous le projet choisi, Core liste « Débloque » puis des groupes « Débloqué avec … » pour ce qui demande aussi d'autres projets non terminés (`UnlockedDefsGroupedByPrerequisites`).
- **Correction** : `src/ui3d/native-research-unlocks.ts` déduit ces listes des règles d'Elsewhere elles-mêmes, sans liste parallèle à entretenir.
  - **Méthode** : comparer une colonie où tous les projets sont terminés avec la même colonie privée du projet choisi.
  - **Contenu** : bâtiments de l'Architecte, recettes et plantes semées.
  - **Coût** : résultat mis en cache par schéma, faction et projet, environ 3 ms par projet au premier calcul.
- **Écart trouvé et signalé** : dans Core, la table de taille de pierre demande la recherche « Taille de pierre » (`TableStonecutter`, `researchPrerequisites`). Dans Elsewhere, elle ne la demande pas : c'est pourquoi la liste de « Taille de pierre » ne montre que les dallages. Corriger demande une règle gardée par le schéma ; c'est donc laissé à la session principale. Crash-landed accorde cette recherche au départ, comme Core (`ClassicStart`).
- **Test** : canapé et billard sous « Mobilier complexe », forge électrique « avec Forge » sous « Électricité », recettes de forge, essences semées, cache, lignes de la fenêtre.

## 6. Les pictogrammes au-dessus des objets se voient mal à travers les fantômes

- **RimWorld** : les désignations se dessinent au-dessus des plans. C'est la couche d'altitude `MetaOverlays`, au-dessus de `Blueprint` ; ordre connu, non relu aujourd'hui.
- **Correction** : un ordre de rendu commun (`GROUND_OVERLAY_RENDER_ORDER`) place, de bas en haut :
  - les fantômes (8) ;
  - les cadres (9) ;
  - les pictogrammes (10) ;
  - les jauges (11).
- **Navigateur** : les pictogrammes d'abattage restent nets au-dessus des fantômes de mur posés sur des arbres.

## 7. Pas de jauge pendant la construction d'une étagère, pas de % dans le panneau du colon

- **RimWorld, vérifié** (`Frame`) : un cadre montre son avancement par des tuiles qui se remplissent, sans barre de progression. Elsewhere dessine aussi ces tuiles (`JobLayer`, `frameMarks`).
- **Adaptation à la demande de Saf** :
  - toute construction reçoit aussi la jauge commune ; seules la réparation et l'interrupteur restent sans jauge, comme avant ;
  - le panneau du colon affiche le pourcentage de tout travail mesuré par une commande : construction, abattage, minage, semis, coupe, défrichage…, par exemple « Au travail · construction de l'étagère (42 %) ».
- **Test** : jauge d'un mur et d'un lit en cadre, avec un total égal à la vraie durée du travail.

## 8. Abattage sans %, défrichage avec % mais arbre immobile sous les coups

- **RimWorld** : abattage et défrichage avant construction sont le même travail de plante, avec la même barre de progression (connu, non relu aujourd'hui).
- **Correction** :
  - l'arbre défriché pour un chantier encaisse maintenant chaque coup comme un arbre abattu (`ResourceLayer`). Seul l'arbre visé bouge, et il revient en place ;
  - la jauge d'abattage mesure l'arbre réellement abattu : faute de trouver la case, elle retombait sur la durée générique ;
  - le panneau donne le % de l'abattage simple (point 7) ;
  - le libellé « abattage de arbre » devient « abattage d'arbre ».
- **Ailleurs** : coupe, récolte, semis, extraction et replantation partagent déjà la jauge et le % par la même voie.
- **Test** : recul de l'arbre défriché, voisin immobile, retour en place ; total de la jauge d'abattage.
- **Navigateur** : jauges au-dessus des couronnes pendant le défrichage, « Dégagement · abattage d'arbre (23 %) » dans le panneau.

## 9. Le coup de hache doit aller de haut en bas

- **RimWorld** : sans objet. Les personnages de Core sont des sprites sans bras.
- **Adaptation à la demande de Saf** : la hache se lève au-dessus de la tête puis frappe devant, plus bas, comme la pioche. Toutes les poses de travail pivotent désormais l'avant-bras de la même façon (`turnPawnJoint`) ; le balancement latéral propre à la hache a disparu.
- **Ailleurs** : minage, construction, lissage, artisanat et travail au sol ont tous leur contact en position basse : leurs coups vont déjà de haut en bas.
- **Test** : `tests/origami-equipment-pose.test.ts` (élan haut, contact plus bas d'au moins 0,6) ; défrichage et abattage prennent la pose de hache.
- **Navigateur** : vérifié sur la page des animations.

## 10. Les jauges au-dessus de l'objet, plus en dessous

- **RimWorld, vérifié** : `MoteProgressBar` se place 0,5 case plus bas sur l'axe Z de la carte, donc sous la cible à l'écran.
- **Adaptation à la demande de Saf** : chaque jauge flotte 0,3 m au-dessus du modèle mesuré. Le sommet vient de la même géométrie que la sélection par clic :
  - arbre : hauteur réelle ;
  - roche : hauteur de mur ;
  - meuble ou plan : sommet du modèle ;
  - tas au sol, animal, patient.

  Une jauge partagée avec le travailleur (coupe, semis, nettoyage) passe au-dessus de sa tête. Le décalage de Core pour une cible de qualité disparaît : au-dessus du modèle, l'étiquette de qualité ne gêne plus.
- **Test** : `tests/action-progress-targets-20261124.test.ts` (hauteurs de toutes les cibles et attribut du shader) et hauteurs d'un arbre, d'un mur en cadre, d'un lit en plan et d'une roche minée.

## 11. Herbe « caméléon » sous un plan de sol

- **RimWorld** : sans objet. L'herbe de Core est une texture plate.
- **Correction** : les fantômes de sol et de pont posés teignent maintenant les brins comme le fantôme du curseur, le sang ou les zones.
  - `ConstructionPreviewLayer.presentPlaced` produit leurs surfaces quand l'ensemble des plans change.
  - `SceneRenderCore.refreshGroundOverlays` les ajoute, sans téléversement si rien n'a changé.
- **Ailleurs** : zones, plans d'aménagement, cadres, sang, vomi et saleté passaient déjà par cette teinte.
- **Reste** : les cases teintées par les ordres (abattage, coupe, minage) ne teignent pas encore les brins.
- **Test** : un plan de dallage donne sa surface, un mur aucune, et les trois planches d'un parquet pavent la case.
- **Navigateur** : plan de dallage sur l'herbe, sans brins verts au travers.

## Vérifications

- **Typage complet** (`tsc --noEmit`) : vert.
- **Suites ciblées** : vertes. Elles comptent 23 fichiers voisins (arbres des deux jeux, jauges, recul, fantômes, surfaces au sol, poses, fiche d'information, recherche, inspecteur, pictogrammes) et les tests du libellé d'activité.
- **Tests mis à jour sans détendre de règle métier** :
  - l'ancrage des jauges : `offsetZ` devient `height` ;
  - la pose de hache : pivot au lieu du balancement ;
  - le pont des surfaces au sol, qui reçoit le nouveau producteur ;
  - le libellé du mur, qui reçoit maintenant sa jauge.
- **`npm run test:presentation`**, sur mon serveur 5440 :
  - **outil réparé** : depuis le lot 559, l'outil s'arrêtait au chargement, avant toute mesure. `src/sim/ai-core-reward-559.ts` portait une valeur par défaut `'research'in root` que le retrait des types de Node refuse. Elle est maintenant entre parenthèses, sans effet sur le comportement.
  - **abattage seul** (mêmes paramètres que le contrôle) : qualifié, sans échec.
  - **minage** : échec reproductible sur 4 critères « acteur discontinu ». Trois personnages sautent d'environ une case au même instant à ×6. Il n'y a ni erreur ni blocage de contact, et le délai des vitesses passe quand la machine est calme. Mes changements ne touchent ni les trajets, ni l'horloge, ni le pont. Ce sont probablement les sauts résiduels mis en pause par Saf (chantier 3), mais la comparaison avec HEAD n'a pas pu être faite (serveur de référence refusé) : **non prouvé**.
- **Navigateur** : partie de contrôle 64×64 chargée par le menu, avec abattage, murs sur arbres, plan de dallage et étagère. Jauges, pourcentages, pictogrammes et herbe vérifiés comme indiqué plus haut.
- **Non lancés** : la garde de performance (demandée à la session principale), la suite complète, les campagnes longues.
- **Kits d'assets** : régénérés depuis le commit du lot.

## Performance

Garde de performance lancée par la session principale après le commit du lot 583 (`404f69648`), qui contient ce lot ; détail dans [la note du lot 583](tue-mon-pourparlers-583-20261212.md#performance). Contre le lot 582 : ×1 +5,5 % et ×6 −12,8 %, verdict « ok », sur une machine chargée. Le Worker mesuré ne voit de ce lot que les constantes de pose de `work-presentation.ts` et la parenthèse de `ai-core-reward-559.ts` ; le coût du fil d’affichage (jauges, pictogrammes, teinte de l’herbe) n’est pas mesuré par la garde.

## Publication

Publié avec le lot 583, depuis le commit `404f69648` : déploiement Cloudflare Pages `3722d86a` à la place de `cd8b06b1`, 80 vérifications des octets servis, 0 écart.

## Restes

- Ligne « Orientation » de l'Architecte pour un outil fixe (point 4).
- Table de taille de pierre sans recherche (point 5), à corriger avec une règle gardée par le schéma.
- Cases teintées par les ordres sans teinte des brins (point 11).
- Coupe d'un arbre (récolte de bois sur pied) : la pose reste celle du travail au sol et l'arbre ne recule pas. `pawnWorkPose` ne lit pas les ressources dans son chemin chaud.
- Discontinuité du contrôle de présentation au minage, à comparer avec HEAD sur une machine calme.
