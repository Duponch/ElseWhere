# Configuration du clavier comme Core

Lot du 22 décembre 2026 (session principale), sans changement de sauvegarde : le choix des touches appartient au navigateur, pas à la partie. Référence : RimWorld 1.6.4871 (`KeyBindings.xml`, `KeyBindingCategories.xml`, `KeyPrefsData`, `Dialog_KeyBindings`, `Dialog_DefineBinding`).

## Ce qui change en jeu

- **Options → Commandes → Configuration du clavier** : une fenêtre liste 52 commandes en six groupes, avec deux touches par commande. Un clic attend la prochaine touche ; Échap garde l'ancienne. Un clic droit propose la touche d'origine ou de n'en garder aucune. « Réinitialiser » remet tout, « Annuler » oublie les changements, « OK » les garde.
- **Conflits** : une touche déjà prise par une commande du même groupe, ou d'un groupe que Core vérifie avec lui, lui est retirée, et la fenêtre le dit.
- **Tout suit la touche choisie** : caméra (carte et planète), vitesses, pause, onglets, palettes Ordres et Zones, commandes de la sélection, rotation, formes de tracé, recherche, détail d'une case, captures d'écran. La touche affichée sur les outils et les commandes, l'aide, les astuces et l'assistant d'apprentissage changent avec elle.
- La section Commandes des Options réunit aussi le défilement par les bords et le zoom vers la souris, comme dans Core.

## Écarts corrigés en chemin

- Les astuces de chargement et l'assistant donnaient des touches qui n'existent plus : « H ouvre le carnet », « M, B, L et S choisissent Miner, Mur, Lit et Réserve », « sans sélection, R choisit Récolter », « Miner (touche M) ».
- Les fiches de construction disaient « Q / E pour tourner » même sur un clavier français, où ces touches s'appellent A et E ; la touche affichée est maintenant celle du clavier du joueur, quand le navigateur la donne.
- La lettre des outils des palettes était écrite en dur ; elle vient maintenant de la commande.

## Fichiers

`src/ui/key-bindings.ts` (commandes, groupes, conflits, enregistrement), `src/ui3d/native-key-bindings.ts` (fenêtres) ; `physical-keys.ts`, `main-tab-hotkeys.ts`, `native-gizmo-hotkeys.ts`, `NativeStage.ts` (la page qui attend une touche la reçoit seule), `ColonyRenderer.ts`, `SceneRenderCore.ts`, `main.ts`, `native-front.ts`, `native-help.ts`, `native-tips.ts`, `learning-concepts.ts`, `learning-runtime.ts`.

## Limites

- Ne se changent pas encore : Entrée et Échap, et les touches tenues pendant un clic (Maj pour ajouter à la file, Ctrl pour la pipette, le carré et les pas de 10, Maj pour les pas de 100).
- Les touches des outils de développement de Core ne sont pas proposées.
- Pas vu à l'écran.

## Contrôles

`tests/key-bindings.test.ts` compare la table aux fichiers de Core, puis vérifie les conflits, l'enregistrement, la lecture par le jeu et les deux fenêtres.
