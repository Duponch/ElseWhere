# Import Core des personnes, livres et œuvres — 30 novembre 2026

Le schéma 391 relit et valide le 390 avant de changer le seul numéro. Les sauvegardes anciennes ne reçoivent ni personne ni propriété rétroactive.

- **Personnes et relations.** Le registre reprend les humains de Core lorsque leur carte d’origine ou leur date d’entrée est absente. Il conserve les cohortes actives et dormantes, les personnes détruites, les décès observés, les références de captivité et les possessions représentables des chefs. La résolution sociale utilise les propriétaires adoptés, y compris les morts et les personnes hors carte. Un décès observé peut porter une cause et une date inconnues.
- **Corps.** Le corps, son pion et son contenant sont adoptés ensemble. La pourriture conserve jusqu’à 250 ticks Core d’avance dus au pas rare de `CompRottable`. La croissance gelée d’un cadavre animal utilise la même frontière que son dossier clinique. Le corps enterré reste dans son vrai contenant funéraire.
- **Livres.** `Novel`, `TextBook` et `Schematic` ont leur état individuel, leur rangement et leur qualité. Le titre et la signature lisible sont repris quand ils sont stockés. Les manuels transmettent les compétences enregistrées et les schémas conservent leurs sujets Core, avec progression pour ceux qu’Elsewhere modélise. Les stocks orbitaux natifs de vrac et d’objets rares produisent des manuels et des schémas que la colonie peut acheter et lire.
- **Œuvres.** Les notices de `CompArt` conservent le titre, la signature et la référence de récit avec sa graine. Leur relecture fonctionne sur les bâtiments posés et emballés. L’onglet Art affiche le titre et la signature. Le nom textuel reste indépendant d’une identité de pion ou d’une date de fabrication.

## Témoins

Chaque triplet signifie **repris / adapté / perdu**. Les humains comptent les chefs et les survivants laissés derrière. Un mort dont le corps est adopté est compté dans la famille des corps. Les liens réciproques valides sont dédupliqués.

| Témoin | Humains hors carte 390 → 391 | Corps 390 → 391 | Relations 390 → 391 | Livres 390 → 391 |
|---|---|---|---|---|
| Yes | 0/11/26 → 24/3/0 | 6/1/12 → 10/9/0 | 6/3/12 → 21/3/3 | 0/0/2 → 1/1/0 |
| Test | 5/6/2 → 9/4/0 | 0/0/0 → 0/0/0 | 3/0/4 → 8/0/0 | 0/0/0 → 0/0/0 |
| GeneratedSave | 5/6/3 → 11/3/0 | 0/0/0 → 0/0/0 | 1/7/2 → 1/9/0 | 3/0/6 → 5/4/0 |

Les notices d’art ont leur propre comptage en 391. Yes en conserve 20/0/0, dont 14 sculptures et six meubles. En 390, 13 titres de sculpture étaient explicitement signalés comme perdus et une sculpture était refusée faute d’auteur local.

Les trois témoins sont passés par le mode normal avec `qualify-rws-witnesses.ts --contract --ticks 600 --transport --details`. Pour chacun, deux relectures strictement identiques, un checkpoint et trois deltas adoptés, contrôle d’anniversaire réussi et empreinte source intacte. Les rapports privés restent dans le dossier temporaire du lot.

Le typage passe. Les cinq fichiers Vitest ciblés totalisent 44 tests distincts, dont la migration 390, la captivité, le crédit de pourriture, les possessions funéraires, l’œuvre emballée et l’achat suivi de la lecture d’un manuel natif. Le pilote Chrome/WebGPU compare le même fragment synthétique en 390 et en 391, puis ouvre Art, les informations du manuel et l’onglet Livres d’une bibliothèque qui contient ce manuel, sans erreur navigateur. Le sélecteur d’onglets admet désormais les onglets de l’objet inspecté.

## Coût et limites

La conversion fait un travail ponctuel par propriétaire adopté et par ouvrage. Les notices remplacent la recherche d’un auteur par comparaison de noms sur toute la population. La simulation des humains dormants suit la cadence existante de 15 000 ticks Core. Les effets des livres s’évaluent pendant la lecture effective, leur génération lors de l’arrivée d’un vaisseau. L’inspection compose le texte pour l’objet sélectionné. Le rendu réutilise les lots existants et ajoute les instances des objets effectivement récupérés. Aucun balayage de simulation par image, aucun passage GPU supplémentaire. Ces estimations ne sont pas une mesure de FPS.

Les fiançailles et les unions simultanées restent à modéliser. Trois liens de Yes sont perdus à ces frontières. Le cas d’un chef dont le pion est déjà présent sur la carte demande un renvoi du registre de chefs vers ce propriétaire physique. Un schéma peut conserver le nom d’un projet Core absent du moteur. La génération native utilise une sélection de sujets implémentés et les politiques de lecture par genre restent à importer. Le texte d’un récit d’art demande encore son générateur Core. Les portions inconnues d’un dossier clinique, les objets hors catalogue et les propriétaires secondaires non composés restent signalés au rapport.
