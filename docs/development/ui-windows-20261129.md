# Fenêtres et cartes en jeu, seconde passe du 29 novembre 2026

Le lot reprend la [première passe](finitions-ui-20261129.md). Les marges, les écarts entre sections et commandes et les épaisseurs des jauges sont partagés dans `native-ui-scale.ts`. Les pistes de défilement utilisent un profil arrondi de 8 points dans une cible de 16. Les panneaux réservent du papier autour des pistes et les cartes intégrées utilisent le même dessin. La géométrie est recalculée à la composition de l’interface ou au défilement.

## Par fenêtre

- **Inspection et onglets**. Besoins, Santé, Matériel, Social, Bio, Journal et Prisonnier profitent de 16 points autour des cartes fixes. Les jauges des Besoins, de la Bio et du volet d’inspection partagent `paintHandGauge`. Les seuils, flèches et repères de besoins restent visibles. Le portrait Matériel est un tirage carré centré, avec quatre bordures de même épaisseur, son ruban et son inclinaison.
- **Travail, Planning, Assignations, Animaux et Faune**. Les contrôles sont centrés dans leurs colonnes et espacés quand leur libellé le permet. Les cases Travail gardent leur format de 25 points et les listes à noms épinglés gardent une piste verticale commune.
- **Recherche**. Le dossier, le projet actif, les installations et les chercheurs ont des sections distinctes. Les boutons de la colonne ont une largeur commune. La progression du projet sélectionné apparaît une fois, même lorsque c’est le projet actif. Les nœuds utilisent la même jauge et le graphe réserve deux couloirs de défilement.
- **Quêtes et Historique**. Les onglets actifs restent sur la même ligne, les entrées des listes sont séparées et 24 points dégagent les dossiers. Le graphique de l’Historique reprend la jauge commune.
- **Monde et Factions**. Le Monde espace onglets, emplacement du globe et dossier. Le globe dispose de papier autour de son emplacement. Factions bénéficie de boutons de tri alignés et des pistes communes.
- **Architecte**. Les catégories gardent leur trame et sont espacées de quelques points. La colonne d’information et la grille de construction sont séparées par un couloir de défilement.
- **Menu, Options et renommage**. Les groupes de boutons sont alignés. Les catégories d’Options sont séparées et les commandes des réglages alignées dans un couloir de largeur commune.
- **Informations et stockage**. Les listes, la recherche et les réglages disposent de marges de défilement. Les réglages, le filtre et l’arbre du stockage sont séparés. Le même agencement sert à l’éditeur autonome et à l’onglet.
- **Menu contextuel, listes déroulantes et info-bulles**. Les options sont espacées à l’intérieur du carton. Le menu contextuel garde ses commandes à pleine hauteur et son défilement utilise la même géométrie au dessin et au glissement. Les info-bulles ont 10 points de marge et une piste réservée quand elles défilent.
- **Conseils et barre des colons**. La carte sépare les notions, les premiers gestes et les préparatifs. Le rail brun au-dessus des portraits est retiré et la jauge d’humeur des portraits reprend la piste tracée et le remplissage pastel.

## Vérification

- 27 vues comparées avant et après sur Chrome WebGPU à 1600 × 900, son coupé, avec Les Éclaircies et le témoin public Prison-12. Le clic droit sur un casque ouvre le menu du colon mobilisé avec ses deux options et laisse l’inspecteur ouvert. Glissements réels dans Faune, Recherche et Stockage, puis ouverture de la liste de priorité. Captures, plans et journaux dans `tmp/ui-windows/`.
- Typage TypeScript et compilation de capture Vite réussis. Sur 45 fichiers Vitest, 277 tests passent, 1 est ignoré et les 15 échecs correspondent aux mêmes cas rejoués sur `2e71f11d`. Les attentes d’espacement ont été actualisées en gardant les contrôles d’accès, de défilement et de lisibilité. Le contrôle du menu contextuel vérifie l’ordre existant, avec les options indisponibles après les choix disponibles.
- Le contrôle des pixels de la barre des colons passe dans les deux modes Canvas 2D avec le Chrome installé. La copie locale du test utilise ce navigateur car le Chromium embarqué attendu par Playwright est absent.

## Limites

Les captures couvrent les configurations chargées par ces deux témoins. Les cas denses et les petits formats ont aussi été exercés par les tests de géométrie. La suite complète du dépôt et les mesures de débit n’ont pas été rejouées.
