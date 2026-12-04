# Import 54 · 4 décembre 2026

## Péremption des repas

Le défaut reproduit au schéma 498 était dans l’oracle V155. Le repas végétarien contaminé franchissait son seuil d’âge puis attendait son tick rare, selon `CompRottable.CompTickRare` et le changement `8890df594`. Le test vérifie la même pile et la même contamination jusqu’au tick précédent, puis la disparition et le bilan de deux portions avariées à l’échéance. Le refus de la quantité excessive reste exercé. La suite V155 passe avec huit cas.

## Liens directs · schéma 499

Le brouillon et l’import gardent les différents types de liens directs d’une même paire, y compris un ancien lien amoureux qui coexiste avec le lien actuel. Les rares couples entre proches tirés par Core gardent leur parenté. Les contrôles d’identité humaine, d’horloge, d’ordre, de doublon et d’ascendance continuent de s’appliquer. Les anciens schémas gardent leurs propres refus. Dans les nouveaux états, une rupture retire le mariage en priorité, ou ensemble le lien amoureux et les fiançailles. Une proposition qui met fin au couple retire uniquement le lien amoureux. La cérémonie et la proposition conservent la date d’un lien identique déjà présent. Le patronyme de cérémonie demeure une adaptation.

## Affaires des proches · schéma 500

Un proche généré par la fratrie garde le PawnKind de l’enfant, avec la faction NonPlayer réelle et ses propres matières possibles. Sa tenue suit les affections initiales. L’inventaire suit la tenue et relit les addictions de la naissance acceptée. Chaque pièce est créée dans le brouillon, puis transférée au vrai propriétaire hors carte avec son horloge de suspension. Les maxima historiques d’usure de certains vêtements restent ceux du catalogue local.

## Possessions déposées · schéma 501

La passe de possessions suit l’équipement et les modifications du scénario. Une nouvelle entrée du groupe consomme les deux passes Core. Un renouvellement individuel en consomme une. La réfection du groupe qui manque de compétences libère ses personnes avant les nouvelles naissances. La passe de départ nu reste vide. Les 72 candidats aléatoires comprennent les 71 définitions installées et la viande humaine ajoutée par Core. Les quantités variables des histoires, les possessions de traits et l’ordre des addictions figurent dans le reçu.

La naissance produit des reçus et la carte crée les objets des candidats sélectionnés après les réserves et les animaux. Les capsules gardent ce manifeste et son ordre physique jusqu’à l’ouverture. Le départ tribal dépose les objets directement au sol. Les livres, les œufs fécondés, le mobilier emballé et les variantes qui nécessitent un tirage de matière restent dans la loterie. Leur matérialisation reste déclarée comme indisponible. Le tirage en amont conserve ainsi leur probabilité. La passe de carte diverge sur ces objets et sur leurs tirages de fabrication.

## Surcoût du lot 52 sur Les Forges

Le banc utilise `d18b9568d` et `d8718c698` empaquetés avec esbuild sans `--keep-names`. Les deux bras chargent le même point de reprise public. Après 100 ticks d’échauffement par bras, chaque paire joue 54 ticks par bras dans le même processus, en alternant l’ordre. Le second A/B commence par l’autre bras. La mémoire libre a été mesurée après chargement et à chaque tick. Quatorze paires sous 0,7 Gio ont été reprises. Un bloc A/A a expiré avant sa première paire, puis un second a rempli les huit paires. Le minimum des paires retenues est de 0,725 Gio. Les empreintes avant et après les trois blocs complets sont identiques hors numéro de schéma.

| Bloc, ms par tick local | CPU A, médiane [min à max] | CPU B, médiane [min à max] | Delta CPU apparié [min à max] | Delta écoulé apparié [min à max] |
| --- | ---: | ---: | ---: | ---: |
| A/B, 8 paires | 62,648 [53,519 à 87,963] | 66,111 [48,611 à 74,963] | +0,593 [−13,000 à +12,148] | −8,801 [−28,375 à +40,382] |
| A/A, 8 paires | 61,917 [52,074 à 86,833] | 64,241 [48,907 à 72,056] | −3,907 [−17,685 à +10,130] | −5,243 [−47,601 à +17,918] |
| A/B inversé, 8 paires | 68,583 [44,278 à 95,500] | 66,843 [44,278 à 78,685] | −0,704 [−19,685 à +4,056] | −15,939 [−80,755 à +64,930] |

Les deux médianes A/B restent proches de zéro et changent de signe. La dispersion du contrôle couvre l’écart de +5,8 ms du lot précédent. Les nouvelles mesures n’établissent aucun surcoût reproductible du lot 52 et ne permettent pas d’en désigner une cause.

## Métaux et renforts · schémas 502 à 505

Les couteaux en acier, uranium, argent et or gardent leur matière à l’import, ainsi que l’usure et la qualité. Ils reprennent les outils de mêlée et les valeurs de leur matériau. Le tirage du villageois et du pénitent considère les cinq métaux Core avant le filtre du budget. Le villageois peut obtenir un couteau d’acier ou d’uranium. Le budget du pénitent ne permet que l’acier parmi les couteaux et garde les massues possibles. Le couteau en jade reste une pièce du scénario historique. Une massue ne consomme aucun tirage de qualité.

Les casques pare-balles d’argent, d’or et d’uranium ont respectivement 84, 72 et 300 points de vie. L’import conserve leur matière, leur état et leur qualité. La refonte rend les métaux correspondants et les politiques savent filtrer chaque variante. Leur fabrication à la table d’usinage reste à raccorder au choix de matière. Les sept pièces ont des pictogrammes et réutilisent leurs modèles résidents, avec la couleur du matériau. Le kit du designer doit être régénéré après intégration.

Les manifestes des renforts préparent également la tenue du garde, du conseiller et du mercenaire, puis celles des huit kinds tribaux. Les pièces obligatoires sont tirées avant le reste de chaque tentative, y compris pour un nudiste. Le conseiller reçoit son melon. Les chefs tribaux tirent leur coiffe, puis leur armure de plaques. Les protections jetables gardent leur tirage privé. Les températures proviennent des deux douzièmes de la carte lorsqu’ils sont disponibles. La quantité d’objets est vérifiée sur le manifeste effectivement préparé avant de l’admettre.

Le tirage utilise le flux local des renforts. Les maxima historiques de certaines pièces restent adaptés par proportion. Le masque en bois compte pour 0,2 d’isolant chaud pendant les essais de tenue Core. L’isolant de l’article porté reste celui du catalogue, à zéro. Les cartes anciennes sans climat géographique gardent leur traitement sans saison.

## Vérifications ciblées

Le typage passe. Les groupes à un seul worker ont validé 44 cas de naissance et de liens directs, 25 cas de catalogue et de pictogrammes, et 32 cas de sélection des renforts. Trois essais de création sur carte vérifient les arrivées du schéma 501. Deux sondes au schéma 505 ont suivi un conseiller avec son melon puis un chef tribal avec sa coiffe et ses plaques, de la capsule à la carte. Les pièces gardent leurs identités et la recharge donne la même partie après ouverture.

Le premier essai de rupture avait une opinion plafonnée à 100. Le témoin inclut désormais le véritable souvenir d’une rupture antérieure. La fixture du couteau importé utilisait une case occupée par une pile d’acier. Le test vérifie la même position et l’état exact sur une case libre. Les SVG sur disque ont été régénérés depuis les dessins consommés par la page des pictogrammes. Le contrôle statique du kit le signale en retard.

## Témoins Steam au schéma 505

| Témoin | Ticks locaux | Recharge avant et après | Publications adoptées | Anniversaire natif | Lecture et conversion du passage fonctionnel |
| --- | ---: | --- | ---: | --- | ---: |
| Yes | 600 | Identique | 4 | Hors carte | 14,78 s |
| Test | 600 | Identique | 4 | Hors carte | 14,21 s |
| GeneratedSave, test explicite | 600 | Identique | 4 | Sur la carte | 9,26 s |

Les trois anniversaires franchissent le seuil, puis se rechargent exactement. Les trois sources gardent leur empreinte et les contrats de contenu passent. Les durées de ce tableau proviennent du passage fonctionnel sous charge.

## Coût du lot 54

Les mesures de simulation comparent `ca17b076b` et `a825199b6` dans le même processus, via les modules empaquetés avec esbuild sans `--keep-names`. Chaque bras joue 100 ticks d’échauffement puis 50 ticks par paire. Les ordres A/B et B/A alternent. Le minimum de mémoire libre est relevé après chargement et à chaque tick. Les empreintes de simulation ignorent uniquement le numéro de schéma.

| Partie | Paires | CPU A, médiane [min à max], ms/tick | CPU B, médiane [min à max], ms/tick | Delta CPU apparié [min à max], ms/tick | Delta écoulé apparié [min à max], ms/tick | Libre min. |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Yes | 6 | 30,620 [25,640 à 38,760] | 29,240 [25,600 à 38,760] | −0,760 [−4,400 à +4,400] | −0,546 [−4,411 à +4,861] | 1,166 Gio |
| Les Forges | 6 | 43,130 [37,800 à 56,540] | 43,130 [39,700 à 56,560] | +0,610 [−8,720 à +9,380] | +2,219 [−19,100 à +11,423] | 1,722 Gio |

Sur les deux parties, les empreintes des deux bras sont identiques après échauffement et après les six paires.

Sur Yes, quatre paires de lecture XML et de conversion ont été retenues, avec au moins 0,718 Gio libre. Cinq paires sous le seuil ont été écartées. Le texte de la source est lu sur disque une fois avant le chronomètre. La médiane écoulée vaut 13,918 s côté A et 13,665 s côté B. Le delta apparié est de +0,009 s [−1,131 à +0,958]. Le CPU donne 12,375 et 12,766 s, soit un delta apparié de +0,391 s [+0,219 à +0,672].

## Rejeu historique

Les suites `apparel-policy-copy-v404`, `apparel-policy-edit-v392`, `apparel-trade-save-v456`, `smithing-apparel-presentation-v443`, `starting-arrival-save` et `traits` passent leurs 67 cas avec un seul worker. Douze entrées correspondantes ont été retirées de `tmp/perf/known-failures.json`, dont trois renommées dans les lots précédents. Le registre conserve 788 entrées à rejouer. La brume et le son de l’arrivée aquatique restent ouverts.
