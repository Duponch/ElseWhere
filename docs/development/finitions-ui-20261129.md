# Finitions de l'interface — 29 novembre 2026

Demande de Saf : les fenêtres reprennent la structure de RimWorld, mais les finitions ne sont pas bonnes (espacements, marges internes, tailles, textes écrasés, champs de saisie qui bougent, portraits déformés, jauges des Besoins au style de RimWorld au lieu du style d'Elsewhere). Ce lot traite les causes communes plutôt que fenêtre par fenêtre. Aucun changement de simulation ni de schéma (384).

## Changements

- **Textes jamais écrasés** (`src/ui3d/native-readable-text.ts`, installé sur chaque canevas de pièce en carton) : `fillText(texte, x, y, largeur)` comprimait les lettres sans limite. Désormais : léger resserrement jusqu'à 88 %, réduction uniforme d'un court libellé jusqu'à 72 %, sinon coupure avec « … ». Même règle pour le texte coloré par mots (`semanticText`). Exemples corrigés : colonne Activité des Assignations, valeurs de jauges.
- **Jauges au style d'Elsewhere** (`paintHandGauge` dans `native-tab-card.ts`) : piste de papier tracée à la main et remplissage pastel, partagés par les Besoins (structure Core conservée : seuils, flèches, repère instantané), les compétences de la fiche Bio (piste complète, l'échelle des 20 niveaux reste lisible) et les jauges de la fiche d'inspection.
- **Champs de saisie stables** : ils ne s'inclinent plus et ne s'enfoncent plus au survol ou au clic ; marge intérieure unique de 8 points au repos et en édition (le texte ne saute plus quand le curseur apparaît) ; texte indicatif en encre atténuée ; champ libre de 28 de haut, plafonné à 360 de large (`NATIVE_INPUT`).
- **Portraits en photo scotchée** (`native-photo.ts`) : le portrait carré n'est plus étiré dans les cadres non carrés (Matériel 92 × 128) ; tirage sur papier photo, bord fin, marge du bas façon photo instantanée, légère inclinaison stable, bande de ruban adhésif à cheval sur le bord du haut (pièce transparente distincte). La barre des colons en haut de l'écran n'est pas concernée.
- **Marge des fenêtres d'onglet** : les onglets dessinés comme une carte fixe (Besoins, Santé, Social, Journal, Matériel, Dressage) gardent leurs dimensions Core mais reçoivent au moins 10 points de papier autour (`NATIVE_TAB_CARD_PAD`) ; la fenêtre grandit d'autant.
- **Journal** : chaque case à cocher suit son libellé au lieu du bout du large rectangle Core.
- **Travail et Planning** : plus de titres « Copier / Coller » au-dessus de la colonne du presse-papiers (absents dans Core, ils chevauchaient le premier titre de travail).
- **Boutons qui passent à la ligne** : un groupe qui ne tient pas sur une ligne prend une largeur commune (pile ou grille alignée au lieu d'un escalier).
- **Recherche** : progression affichée sans décimale (« 123 / 600 », comme Core), dans la fenêtre, les bulles et l'ancien panneau.

## Vérification

- Captures du vrai client (Chrome sans fenêtre, WebGPU, Les Éclaircies) avant et après : onglets du colon, Travail, Planning, Assignations, Animaux, Faune, Recherche, Quêtes, Historique, Menu, Options, Architecte, renommage. Pilote et compilation de capture privés sous `tmp/ui-polish/`.
- Tests : nouveau `tests/native-ui-polish-20261129.test.ts` ; attentes mises à jour pour la marge des onglets et les cases du Journal (`native-tab-cards`, `native-thing-panes`). Passe élargie de 52 fichiers d'interface : 348 verts ; les 11 échecs sont tous antérieurs (9 dans `tmp/perf/known-failures.json`, et 2 rejoués échouant déjà sans ce lot : `native-adaptive-bottom-panels` « grows each roster… » et `windows-architect-menus-w6` « keeps long and Tiny menus… »). Typage complet vert.
- Coût : aucun travail par image ; le contrôle de largeur ne s'exécute qu'au dessin d'une pièce, avec un cache.

## Reste à affiner

Onglet actif des fenêtres Quêtes/Historique légèrement surélevé ; largeurs des boutons d'action isolés du panneau gauche de la Recherche ; densité des grandes zones vides (Quêtes, Architecte) ; vérification visuelle humaine de l'ensemble.
