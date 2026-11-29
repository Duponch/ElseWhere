# Thème sombre et fenêtres natives — 29 novembre 2026

- **Palette.** Les anciens fonds de fiche clairs et les couleurs brutes des boutons rendaient les textes ternes sur le carton sombre. Le préréglage Sombre a sa propre palette de papier, de creux ardoise, de tranches, de textes et d’accents pastel. Les états des boutons, la sélection, les séparateurs, les jauges, la recherche et les volets flottants reprennent ces rôles. Les couleurs des palettes Papier et Clair sont conservées. Le préréglage déjà enregistré reste valable.
- **Panneaux.** Le cadre, le texte, la saisie et les boutons d’une fiche partagent le même rectangle intérieur de 8 points. La hauteur dépend des lignes et des commandes. Les dispositions spécialisées gardent leurs pistes de défilement et leurs zones cliquables.
- **Menu.** Le code Core 1.6 installé place les commandes de partie dans une colonne via `MainTabWindow_Menu` et `MainMenuDrawer`. Elsewhere y rassemble Reprendre, Sauvegarder, Charger, Options, Aide, Nouvelle colonie et Accueil. Les copies et l’export sont dans le dossier des sauvegardes à droite. Le menu passe sur une seule colonne défilante sur petit écran. Les identifiants et actions existants sont conservés.

## Coût

La palette est appliquée au changement de préférence. Les couleurs, les textes et les marges sont calculés à la composition ou à la peinture des éléments existants. Le changement de teinte au survol réutilise le matériau de la face au mouvement du pointeur. Aucun travail ajouté à la boucle d’image. Les fonds de rangée sont peints sur la texture de leur fenêtre. Les petits cartons sombres utilisent une face non éclairée et gardent leur tranche, avec un appel de dessin et une couche translucide économisés par ombre retirée.

Le Menu peint ses boutons sur le carton de la fenêtre et conserve leurs cibles invisibles. La texture principale passe de 702 000 à 685 440 pixels malgré la surface plus grande à l’écran. Les textures, faces et ombres individuelles des boutons disparaissent, ainsi que l’ombre plein format du Menu. La capture passe de 11 commandes cartonnées à une, la fermeture. Le coût GPU est estimé à partir des surfaces, matériaux et appels de dessin.

## Vérification

Captures avant/après dans Chrome WebGPU pour Papier, Clair et Sombre, les onglets du colon et du prisonnier, les tableaux principaux, Recherche, Quêtes, Historique, Factions, Monde, Architecte, Options, la carte d’informations, le chargement, le stockage et sa liste déroulante, le commerce, les info-bulles et le menu contextuel. Le Monde affiche une rangée d’établissement de plus sur le témoin. Témoins publics Les Éclaircies, Prison-12 et Commerce-100. Plans et captures dans `tmp/ui-polish/`. Les longues passes ont été découpées après des pertes de périphérique WebGPU.

Les tests ciblés vérifient le contraste des encres, la marge commune des cibles et la présence complète d’Exporter. L’oracle du Menu adopte les nouvelles dimensions et vérifie l’ordre des commandes et leur accès aux deux largeurs. À la reprise, trois groupes Vitest ont donné 43 réussites et un test sauté. Le défaut de navigation par Tab dans le menu contextuel, constaté au premier passage et reproduit sur `071a718e`, reste ouvert. `npx tsc --noEmit -p tsconfig.json` et le build Vite du pilote ont réussi.
