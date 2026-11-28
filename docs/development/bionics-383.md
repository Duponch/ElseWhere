# Schéma 383 — première famille bionique

Cette tranche étend le propriétaire des prothèses industrielles (schéma 273) à toute la famille des neuf pièces bioniques fabricables du jeu de base. Les trois vraies pièces de `Yes.rws` (jambe, œil, cœur) et les autres variantes ont chacune une identité de Thing et une identité de partie ajoutée distinctes. Aucun remplacement par une prothèse simple et aucun changement de la grille clinique des anciennes sauvegardes.

## Source et règles

Lecture locale de RimWorld Core 1.6.4871 : `Hediffs_BodyParts_Bionic.xml`, `Hediffs_BodyParts_Base.xml`, `ResearchProjects_4_MultiAnalyzer.xml` et calcul de valeur `StatWorker_MarketValue`. Les données mécaniques sont retranscrites ; les descriptions et géométries restent originales à ElseWhere.

| Pièce | Masse | Sites | Efficacité | Plastacier / composants avancés |
|---|---:|---|---:|---:|
| Jambe bionique | 8 kg | jambe droite ou gauche | 125 % | 15 / 4 |
| Œil bionique | 0,3 kg | œil droit ou gauche | 125 % | 15 / 4 |
| Cœur bionique | 1 kg | cœur | 125 % | 15 / 4 |
| Bras bionique | 5 kg | épaule droite ou gauche | 125 % | 15 / 4 |
| Colonne bionique | 2 kg | colonne | 100 % | 15 / 4 |
| Estomac bionique | 2 kg | estomac | 125 % | 10 / 3 |
| Oreille bionique | 1 kg | oreille droite ou gauche | 125 % | 10 / 3 |
| Langue bionique | 1 kg | langue | 100 % | 8 / 2 |
| Mâchoire bionique | 1,5 kg | mâchoire | 125 % | 10 / 3 |

Chaque pièce : 50 HP, inflammabilité 0,7, détérioration de 2 HP/jour avant modificateurs du milieu. Une fabrication sur l'établi alimenté consomme exactement les deux quotas propres à sa recette, exige Artisanat 8, 26 000 unités de travail Core, sans qualité d'objet. Valeur nominale calculée 1028,6 / 783,6 / 565,6 (matières + travail). Recherche Bionique : 2 000 points, Fabrication visible et Prothèses cachée, bureau avancé et multi-analyseur liés, coordonnées Core (17 ; 3,6). Le projet est réellement sélectionnable et verrouille les nouvelles fabrications ; l'usage d'une pièce récupérée ne nécessite pas de recherche.

Les travaux gardent le même ouvrage, son auteur et les quotas de ses matières au chargement. L'annulation restitue des matières réellement placées au sol via la transaction existante. La pose emploie une pièce et deux doses de médicament, 2 500 unités de travail Core et Médecine 5. La pièce et la dose finale restent réservées après anesthésie jusqu'au résultat aléatoire ; une réussite remplace la racine et retire les affections natives de cette partie/dépendances. Le remplacement restitue l'ancienne prothèse selon les invariants existants. La vraie absence anatomique des descendants est conservée. La colonne enlève le mal de dos chronique du propriétaire historique et les nouveaux givers ne peuvent pas le faire sur la racine artificielle ; l'estomac supprime les vers intestinaux, les interdit aux producteurs incidents et réduit à 0,5 les chances d'intoxication alimentaire au moment des prises (sur carte ou en caravane). Le bras dispose de son véritable outil de mêlée abstrait du jeu (puissance 12 et récupération 120 ticks Core), avec une identité dans le dossier d'attaque. Valeur, masse, détérioration, objet au sol, pictogrammes, inspection, stockage et commerce orbital sont raccordés. Le tirage orbital TechHediff conserve exactement le même nombre de tickets et l'ordre des définitions non représentées. Aucune nouvelle passe globale par tick ; la chirurgie et la production réutilisent les propriétaires de travail existants. Les implants autres que cette famille restent déclarés comme non représentés.

L'import utilise les Defs de Thing (piles indépendantes et condition réelle), Hediff_AddedPart et la date de pose. Il ne marque plus artificiellement un cœur vivant manquant avant d'admettre sa prothèse. Pour les dossiers terminaux, les implants antérieurs à la mort sont adoptés avant les pertes anatomiques létales ; leurs dates et marqueurs enfants restent aux dates réelles, pas à la date du décès. Les nouveaux champs/identités ne sont admis qu'à partir du schéma 383. Pas de création de connaissances ou de prothèse lors de la migration d'une ancienne partie.

## Qualification et limites

`tests/bionics-383.test.ts` : dix contrats verts. Ils couvrent les capacités, les valeurs et verrous de recherche/production, une véritable fabrication avec livraison et relecture déterministe en cours d'ouvrage, annulation, une chirurgie réelle avec anesthésie/consommation/résultat/relecture, l'import des neuf objets distincts (quantité, dégâts et propriétaire), puis des trois parties témoins installées avec leur vraie date, ainsi que les effets spécifiques, les tirages orbitaux, les modèles graphiques et le dossier terminal. `tests/native-research-tree-v479.test.ts` : les 12 cas verts et ancienne empreinte des chemins de recherche inchangée (hors nouveaux liens) ; 10/10 tests de commerce 338, 6/6 tests de l'import médical humain. Deux suites historiques supplémentaires de présentation et clinique des prothèses donnent douze cas verts et deux anciennes attentes périmées (rig humain à 3190 au lieu de 6048 sommets, et schéma 278 autrefois considéré futur).

La chirurgie, les capacités, la restitution, le travail et le calcul thermique conservent les adaptations historiques de la simulation humaine/production ; ils ne sont pas présentés comme une parité complète du moteur Core. La récupération d'un organe naturel propre (par exemple le cœur retiré lors de son remplacement) requiert le domaine des vrais organes naturels, encore absent ; les prothèses artificielles sont, elles, effectivement récupérées. Les modèles au sol sont originaux ; le modèle porté réutilise le budget graphique des prothèses déjà résidentes et les membres humains gardent l'apparence de la famille anatomique existante. Le vrai effet visuel de l'œil installé, les autres organes/implants (notamment Joywire, qui n'est pas une partie ajoutée remplaçant le cerveau), les variantes archotech, les quêtes/loot et les autres opérations restent ouverts. Aucun commit ou déploiement automatique.
