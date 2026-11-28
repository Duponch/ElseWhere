# Textiles Core et matière des sacs de sable / fauteuils (schéma 383)

## Identités et règles livrées

Dans Core, ces trois matières sont distinctes (`Items_Resource_Stuff.xml`, `Items_Resource_Stuff_Leather.xml`, héritage `LeatherBase`). Leur import n'assigne plus `Synthread` à Cloth, `Hyperweave` à DevilstrandCloth ni `Leather_Thrumbo` à Leather_Heavy.

| Matière | Catégorie | PV de la matière | Valeur | Masse unitaire | Armure tranchant / contondant / chaleur | Isolation froid / chaud | PV Stuff | Inflammabilité | Beauté Stuff |
| --- | --- | ---: | ---: | ---: | --- | --- | ---: | ---: | ---: |
| Tissu synthétique | Fabric | 150 | 4 | 25 g | 0,94 / 0,26 / 0,90 | 22 / 22 | 1,3 | 0,7 | 2,3 |
| Hypertissu | Fabric | 200 | 9 | 38 g | 2,00 / 0,54 / 2,88 | 26 / 26 | 2,4 | 0,4 | 5,5 |
| Fourrure de thrumbo | Leathery | 60 | 14 | 30 g | 2,08 / 0,36 / 1,50 | 34 / 22 | 2 | 1 | 8 |

Les trois matières forment 29 nouveaux vêtements distincts dans neuf familles plus les deux tuques (Fabric uniquement). Les vraies recettes existantes les utilisent et la production conserve la matière dans l'ouvrage en cours ; le consommé ne réapparaît pas en pile de cloth. Les valeurs de protection, d'isolation, de prix et de masse utilisent les mêmes règles réelles que les familles existantes. MaxHitPoints applique l'arrondi Core au multiple de cinq au-dessus de 200 sur les nouveaux vêtements (par exemple parka synthétique 235 et blouson hypertissu 385). Détérioration des matières 3/1/2 PV par jour en exposition de référence et 2 pour le vêtement de ces nouvelles matières. La fourrure brute est déjà produite par la boucherie du thrumbo depuis 382.

Les nouvelles tenues/ordres de couture incluent les matières autorisées. Une ancienne tenue ou facture conserve sa liste explicite, sans accorder rétroactivement des matières qu'elle ne connaissait pas ; l'utilisateur peut les autoriser. Les versions antérieures refusent ces vêtements et choix, ainsi que les deux piles de tissu synthétique/hypertissu (fourrure brute déjà valide en 382). Aucun objet et aucun vêtement inventés par la migration.

Production native : les tirages de vêtements des visiteurs, caravanes et orbitales conservent les vrais poids Stuff (0,15 / 0,10 / 0,0025) déjà présents sous des entrées non représentées. Les vaisseaux de gros utilisent le générateur Core Textiles (1 à 2 Defs distinctes, prix 2 200 à 4 000 par Def), les marchands exotiques le tag ExoticMisc et sa quantité Hyperweave spécifique (orbital 50–200, caravane outlander 40–120). Les caravanes de gros reprennent aussi la permission commerciale Textiles dont le générateur n'a pas de quantité de stock. Les candidats encore absents (laine de mouton, cuir rapiécé, etc.) ne sont pas relabellés. Aucune recette de tissage du tissu synthétique ou de l'hypertissu n'a été inventée. Les suites de tirages de Core, et les autres générateurs de butin de site/quête, ne sont pas démontrés identiques ; on raccorde ces vraies distributions au propriétaire commercial d'ElseWhere et à ses flux aléatoires.

## Bâtiments et affichage

Les trois matières sont utilisables pour les sacs de couchage (simple et double), canapés, fauteuils et sacs de sable. Les derniers deux bâtiments admettent maintenant les autres matières Fabric/Leathery déjà existantes au lieu de substituer cloth : pour le témoin Yes, 17 sacs de sable et un fauteuil étaient en WoolBison. Le sac de sable coûte toujours cinq textiles de la matière choisie, 180 ticks Core, 300 PV de base multipliés par le vrai facteur Stuff, ininflammable. Les vieux schémas restent stricts. Les restitutions et pertes du démontage portent le textile réel. Dans l'interface et les piles au sol les couleurs de matière sont distinctes ; l'objet porté partage la géométrie de son modèle textile existant pour ne pas agrandir les banques GPU résidentes. Une couleur de vêtement enregistrée est un autre propriétaire (traité dans le lot couleur 383, pas une nouvelle matière).

Limite conservée : l'équipement initial généré de certains scénarios n'effectue pas encore l'intégralité de `PawnApparelGenerator` de Core ; ne pas annoncer la génération des vêtements de départ 100 % identique. Le catalogue manque encore d'autres vêtements (masque, ceinture bouclier, etc.) et matières non représentées. Les systèmes de vieillissement et de couture préexistants gardent leur cadence adaptée, sans nouvelle boucle globale. Toutes les nouvelles tables sont statiques ou utilisées lors d'une nouvelle acquisition/d'une inspection explicite, et les gardes de transport historique ne parcourent que les anciens schémas.

## Contrôles

`tests/special-textiles-383.test.ts` : six tests verts. Catalogue/HP/insulation/prix, garde des anciennes tenues et factures, toutes formes résidentes portées et pliées, génération commerciale, vraie couture d'un pantalon en hypertissu avec sauvegarde exacte pendant l'ouvrage, conversion XML contrôlée du vrai Def et de sa matière (parka thrumbo, chemise synthétique, pile d'hypertissu endommagée, sac de sable WoolBison), construction puis démontage de sacs de sable en fourrure de thrumbo. Les anciennes assertions de catalogue sur les 23 matières ou les tuques conservent les mêmes sous-ensembles historiques et prennent en compte les nouveaux Defs lorsque le schéma courant est testé.
