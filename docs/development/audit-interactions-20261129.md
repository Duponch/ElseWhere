# Audit des interactions : Elsewhere comparé à RimWorld 1.6 (Core) — 29 novembre 2026

Audit en lecture seule (aucun fichier de `src/` ni de `tests/` modifié). Core : `Assembly-CSharp.dll` 1.6.4871 rev590 décompilé avec l'outil du projet (`tmp/reference-tools-v491/ilspycmd-8.2`), plus `KeyBindings.xml`, `DrawStyleCategories.xml`, `DrawStyles.xml`. Elsewhere : `NativeStage.ts`, `native-*.ts`, `main.ts`, `ColonyRenderer.ts`, `PawnSelectionInput.ts`, `CameraRig.ts`, `SceneRenderCore.ts`, `main-tab-hotkeys.ts`, `map-interaction-shortcuts.ts`. Ce qui était déjà établi (`interactions-rimworld.md`, `fenetres-rimworld-*.md`, `rimworld-ui-reference.md`) n'est pas refait. Statut : **V** vérifié dans le code des deux côtés, **I** déduit côté Elsewhere.

Priorité = fréquence × écart. P1 : geste de tous les instants. P2 : geste courant ou écart moyen. P3 : rare ou cosmétique.

## P1

| # | Interaction | Core | Elsewhere | Correctif | Fichiers | Statut |
|---|---|---|---|---|---|---|
| 1 | Touches des commandes et raccourcis hors Core | `hotKey` Misc1…Misc12 (B H Y N J U M K I L O P) actif quand la commande est visible (`Command.GizmoOnGUIInt`) : attaque à distance B, mêlée H, tir à volonté U, porte maintenue ouverte Y, lit médical H / prisonnier Y, attribuer N, copier O, relâcher M, attaque des animaux K… | Seuls F/V/C/X/R agissent sur la sélection ; raccourcis propres B mur, M miner, L lit, R récolte, H aide, lus avant les commandes ; aucune commande n'affiche sa touche. | Retirer `GLOBAL_TOOL_HOTKEYS` et H ; `hotKey` par commande, affiché et distribué quand visible. | `main-tab-hotkeys.ts`, `guidance-card.ts`, `main.ts`, `native-contract.ts`, `native-inspector.ts`, `native-thing-pane.ts`, `native-special-inspection.ts` | V |
| 2 | Clic carte avec un onglet principal ouvert | `MainTabsRoot.HandleLowPriorityShortcuts` : ferme l'onglet et laisse passer le clic (sélection ou menu d'ordres). | Ferme et avale le clic ; le clic droit ne ferme pas. | Fermer puis laisser passer (gauche et droit), sauf modales. | `NativeStage.ts` | V |
| 3 | Clic droit sans sélection | Ouvre l'Architecte. | Rien. | Clic droit court sans sélection, outil `select` → Architecte. | `main.ts`, `ColonyRenderer.ts` | V/I |
| 4 | Clic droit ou Échap avec outil actif ; Échap par niveaux | `DesignatorManager.ProcessInputEvents` désarme seulement ; Échap retire un niveau (fenêtre, désignateur, sélection) puis ouvre le Menu. | Tout se ferme d'un coup ; jamais le Menu. | Désarmer seulement ; Échap par niveaux ; à vide `setPanel('menu')`. | `main.ts`, `NativeStage.keyDown` | V |
| 5 | Styles de tracé 1.6 (Q/E, panneau) | `Designator.DoExtraGuiControls` ; murs : ligne, ligne coudée, rectangle vide, ovale vide ; zones/ordres/sols : rectangle plein ou vide, ovale, ligne… mémorisé par catégorie. | Murs en ligne droite, zones en rectangle plein ; Q/E tournent seulement. | État « style » + panneau ; cases calculées côté client, décomposées en commandes existantes si possible. | `ColonyRenderer.ts`, `SceneRenderCore.ts`, `map-interaction-shortcuts.ts`, `native-panels.ts` | V |
| 6 | Mesures pendant un tracé | `DesignationDragger.DraggerOnGUI` : longueurs ≥ 5, cases si ≥ 3 × 3. | Calculées puis jetées. | Les afficher aux mêmes seuils, au changement de tracé seulement. | `main.ts`, `SceneRenderCore.ts`, `MapLabelBatch.ts` | V |
| 7 | Messages cliquables | `Verse.Message.Draw` : clic = sauter et sélectionner, clic droit = effacer, pile en haut à gauche. | Un avis centré sans cible ni clic. | Cible facultative, pile, clics. | `main.ts`, `NativeStage.showNotice` | V |
| 8 | Factures | `Bill.DoInterface` : ↑ ↓ × copier suspendre ; clic = `Dialog_BillConfig` ; application immédiate. | Ni supprimer ni réordonner (commandes `bill-remove`/`bill-move` existantes) ; « Appliquer » requis. | ↑ ↓ × suspendre ; application immédiate. | `native-inspector.ts` | V |
| 9 | Ctrl ×10, Maj ×100, les deux ×1000 | `GenUI.CurrentAdjustmentMultiplier`, `Widgets.IntEntry`, `TransferableUIUtility` (`<<` `>>`). | Maj seulement. | `ctrl` dans le geste, multiplicateur commun, `<<` `>>`. | `native-contract.ts`, `NativeStage.ts`, `native-inspector.ts`, `native-local-trade.ts`, `native-world-trade-draft.ts`, `native-world.ts` | V |
| 10 | Tab = Architecte | Toujours. | Navigation clavier dès qu'une page est ouverte. | Tab réservé aux modales, création et saisie. | `NativeStage.ts` | V |
| 11 | Barre des colons | Clic = sélection sans caméra, Maj ajoute, double-clic = caméra, glisser droit = réordonner (`displayOrder` sauvegardé), rectangle inclut les portraits. | Clic remplace et déplace la caméra ; ni Maj, ni double-clic, ni réordonnancement. | Comme Core ; ordre : champ sauvegardé ou préférence déclarée. | `native-hud.ts`, `native-colonist-bar-346.ts`, `main.ts`, `ColonyRenderer.selectInsideBox` | V/I |
| 12 | Tableaux : clic sur le nom | `PawnColumnWorker_Label.DoCell` : aller au colon, fermer l'onglet. | Nom inerte. | Action sur l'étiquette. | `native-contract.ts`, `native-panels.ts`, `native-pawn-table.ts`, `native-layout.ts` | V |

## P2

| # | Interaction | Core | Elsewhere | Correctif | Fichiers | Statut |
|---|---|---|---|---|---|---|
| 13 | Tri par en-tête | `PawnColumnWorker.HeaderClicked` (gauche/droit, icône). | Travail seulement ; listes « Trier » ailleurs. | En-têtes cliquables partout. | `native-panels.ts`, `native-pawn-table.ts` | V |
| 14 | Peindre en glissant | Planning case par case d'un colon à l'autre ; pastilles de zones ; listes et cases `paintable` ; filtres de stockage. | Une rangée, appliquée au relâchement ; zone en liste déroulante. | Peinture par colonne ; pastilles de zones ; listes et cases peignables. | `NativeStage.ts`, `native-contract.ts`, `native-panels.ts`, `native-storage-editor.ts` | V |
| 15 | Curseurs | `HorizontalSlider`, `FloatRange`, `QualityRange`. | − / + et saisie. | Contrôles `slider` et `range`. | `native-contract.ts`, `NativeStage.ts`, `native-layout.ts`, `native-front.ts`, `native-inspector.ts`, `native-storage-editor.ts` | V |
| 16 | Entrée = valider | `Page.DoBottomButtons`, `OnAcceptKeyPressed`, `Dialog_Rename`. | Seulement sur un contrôle focalisé. | `onAccept` par page. | `native-contract.ts`, `NativeStage.keyDown`, `native-front.ts`, `native-panels.ts`, `native-pawn-identity-378.ts` | V |
| 17 | Matériau au clic sur une construction | `Designator_Build.ProcessInput` : menu flottant des matières présentes. | Liste « Matériau » du détail. | Menu flottant puis outil armé. | `native-panels.ts` | V |
| 18 | Recherche de l'Architecte | Champ, Entrée active l'unique résultat ; second clic referme la catégorie. | Absent. | Champ et second clic. | `native-panels.ts`, `native-layout.ts` | V |
| 19 | Clic droit sur un outil des Ordres | « Tout interdire/autoriser (N) », « Retirer toutes les désignations (N) ». | Rien. | Menu flottant avec comptes. | `native-panels.ts`, `main.ts` | V |
| 20 | Clic sur commande grisée | Message « Commande désactivée : raison » et son de refus. | Inerte. | `notify(raison)` et son. | `NativeStage.ts` | V |
| 21 | Monde : ordres et caméra | Clic droit = route/menu ; glisser gauche = rectangle ; glisser milieu, clavier, molette. | Destination par numéro de case ; glisser gauche tourne le globe. | Clic droit sur le globe ; clavier et glisser milieu. | `NativeStage.ts`, `NativeGlobe.ts`, `native-world.ts` | V |
| 22 | Clic hors d'une modale | Ne fait rien. | Ferme la page. | Avaler sans fermer. | `NativeStage.pointerDown` | V |
| 23 | Pause des dialogues | `forcePause` (factures, politiques, zones, fiche, message, renommage, caravane, commerce, Menu). | Menu et commerce seulement. | `NativePage.forcePause`. | `native-contract.ts`, `main.ts` | V |
| 24 | Pile de fenêtres | `WindowStack`, Échap ferme celle du dessus. | Une page à la fois. | Pile de pages, lot à cadrer. | `NativeStage.ts`, `native-page-refresh.ts`, `main.ts` | V |
| 25 | Caméra | Défilement par les bords, Maj ×2,4, zoom vers la souris (option). | Absents. | Les trois, avec réglages. | `SceneRenderCore.ts`, `CameraRig.ts`, `native-front.ts` | V |
| 26 | Mobilisés alignés par glissé droit | `Selector.HandleMultiselectGoto`. | Même case pour tous ; glissé droit = rotation caméra. | Ligne de destinations. | `ColonyRenderer.ts`, `native-orders.ts` | V/I |

## P3

| # | Interaction | Core | Elsewhere | Correctif | Statut |
|---|---|---|---|---|---|
| 27 | Molette de l'arbre de recherche | horizontale | verticale | horizontale dans cette région | V |
| 28 | Clic milieu bref = rotation | `Designator_Place.HandleRotationShortcuts` | absent | rotation pendant un placement | V |
| 29 | F11 / F10 | mode capture, capture | absents | masquer l'interface, image | V |
| 30 | Confirmation du lieu de départ | aucune | « Confirmer la case… ? » | la retirer | V |
| 31 | « Modifier… » des politiques | par cellule | boutons globaux | bouton par cellule | V |
| 32 | Soins | cinq icônes | liste déroulante | rangée d'icônes | V |
| 33 | Échap avec Architecte et outil | 1re ferme l'Architecte, 2e désarme | tout d'un coup | identité stricte | V |
| 34 | AZERTY | `KeyCode` physiques | Z ouvre la recherche, donc pas de Z de ZQSD pour la caméra | lire `event.code` | I |
| 35 | Colons de départ | `ReorderableWidget` | boutons ↑ ↓ | en cours (lot avant-jeu) | V |

## Déjà conforme

Sélection (cycle de la case, Maj+clic, double-clic, rectangle, « Divers ×N », `*`, virgule, point) ; menu d'ordres flottant ; info-bulles ; alertes et lettres ; F1–F9, Espace, 1/2/3, Origine/Fin, Page précédente/suivante, Z, G/T, Alt, F/V/C/X/R, Q/E, Ctrl ; tableau Travail ; second clic sur un onglet d'inspecteur ; glisser milieu = panoramique (la rotation au glissé droit est une adaptation 3D).

## Mise en œuvre

Contrats natifs à étendre une fois : `NativeGesture.ctrl`, `slider`/`range`, peinture par colonne et pour les listes, `reorder` générique (seuil de 5 px), `onAccept`, `forcePause`, `hotKey` par commande. Seuls 5 et 11 peuvent toucher `src/sim` ou le schéma. Rien par image. Ordre conseillé : 2, 4, 3, 1, 8, 6, 5, puis 9, 10, 11, 12, puis P2.
