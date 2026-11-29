# Assise et gestes de travail — 29 novembre 2026

- **Assise.** Le bassin partait du centre de la case. Il avance de 0,12 case après le choix de l’orientation. L’assise garde son appui vertical. À table et à l’établi, le colon regarde la surface. En lecture et pour les repas sans table, un siège à dossier fournit la direction. Le placement s’applique au tabouret, à la chaise, au fauteuil et aux deux places du canapé.
- **Pioche et hache.** L’ancien balancier faisait partir les deux outils du bas. La pioche remonte au-dessus de la tête. La hache traverse le tronc en oblique, dans un plan proche de l’horizontale, avec le tranchant du côté du coup. Le buste avance et le bras libre suit avec retard.
- **Autres contacts.** Le marteau prend de l’élan et le lissage reste court. Au sol, le buste descend vers la plante ou la terre. À l’établi, la cuisine, la boucherie, la forge et les gestes précis ont des amplitudes distinctes. En mêlée, le bras finit son extension au moment où la victime du coup humain recule.
- **Synchronisation.** Le rig, les gerbes de travail et le recul du tronc lisent la même phase. Quand la progression confirmée arrive après le coup visible, le tronc attend le prochain contact. Une interruption annule ce départ. Les impulsions de mêlée restent rattachées au coup confirmé.

Les séquences avant/après utilisent Chrome WebGPU et Les Éclaircies, avec des tâches préparées pour isoler chaque geste. Les captures et les plans restent dans `tmp/ui-polish/`. Le typage passe, ainsi que 76 tests ciblés. Ils contrôlent notamment les quatre orientations, la réutilisation des poses confirmées, la pause, les changements de phase et les confirmations tardives.

## Reprise de la qualification avant intégration

Quatre passages Chrome successifs, dans l’ordre témoin `0427da61`, lot `02603f52`, témoin, lot. Chaque passage joue 45 s par scénario sur la même carte de 250² (graine 42) et exécute 22 changements de vitesse en boucle ×6, ×1, ×3. Les assertions d’origine s’appliquent aux deux scénarios dans chaque passage, pour un total de 66 889 soumissions. Les rapports sont sous `tmp/test-runs/codex-anim-pairs/artifacts/`.

| Passage | Discontinuités minage | Retards minage > 100 ms | Discontinuités abattage | Retards abattage > 100 ms |
| --- | ---: | ---: | ---: | ---: |
| Témoin 1 | 20 | 1 | 0 | 1 |
| Lot 1 | 10 | 0 | 3 | 4 |
| Témoin 2 | 28 | 0 | 2 | 0 |
| Lot 2 | 17 | 3 | 0 | 0 |

La hausse initiale de 18 à 24 discontinuités au minage s’inverse dans les deux paires (28,5 contre 16,4 par 10 000 soumissions, cumul par version). Le minage reste en échec dans les deux versions. Les retards de vitesse varient entre passages. Le 15e changement à l’abattage est tardif chez le témoin 1 et le lot 1. En abattage, le passage avec quatre retards est suivi d’un passage qualifié, avec zéro retard et zéro discontinuité. Ces mesures ne reproduisent pas une hausse stable imputable au lot.

L’assise est calculée à la publication. La hache utilise les mêmes calculs de rotation que le bras dans le plan vertical, sur d’autres axes. Les gestes au sol et à l’établi partagent davantage de calculs entre membres. Le recul réemploie la même boucle, le même tampon et les mêmes plages d’écriture, avec un choix d’âge lorsque deux contacts se succèdent. Il évite un envoi du tampon à l’adoption d’un nouveau contact. Les gerbes changent de phase dans la table résidente.

### Coût du rendu

Deux paires alternées dans le même Chrome WebGPU. Pour chaque scène et chaque visite, 256 images couvrent quatre phases arrêtées. La caméra, la sauvegarde, le nombre d’appels, les triangles et les cinq passes GPU correspondent entre versions. Les médianes ci-dessous utilisent 7 110 des 7 168 images, en gardant la charge de dessin commune. Les mesures brutes restent dans `tmp/ui-polish/gpu-pairs/`.

| Scène | GPU p50 témoin 1 → lot 1 (ms) | GPU p50 témoin 2 → lot 2 (ms) |
| --- | ---: | ---: |
| Assise | 3,043 → 3,940 | 3,010 → 2,229 |
| Minage | 2,671 → 2,044 | 2,334 → 2,181 |
| Abattage | 1,784 → 2,122 | 2,303 → 2,162 |
| Marteau | 1,071 → 1,607 | 1,719 → 1,703 |
| Récolte | 1,720 → 1,957 | 2,873 → 2,069 |
| Cuisine | 1,920 → 1,839 | 2,744 → 2,223 |
| Mêlée | 1,829 → 1,961 | 2,400 → 2,204 |

La hausse initiale de la scène entière se retrouve dans cinq vues de la première paire et se renverse dans les sept vues de la seconde. La moyenne des sept médianes passe de 2,005 à 2,210 ms dans la première paire, et de 2,483 à 2,110 ms dans la seconde. À rendu identique, la médiane du témoin varie jusqu’à 1,153 ms entre visites.

Le contrôle cadencé répète les deux paires sur l’assise, l’abattage et le marteau. Il attend la fin de chaque soumission GPU avant la suivante. Il retient 1 502 des 1 536 images à charge de dessin égale, sur les mêmes caméras et phases. Les mesures brutes restent dans `tmp/ui-polish/gpu-pairs-serial/`.

| Scène | GPU p50 témoin 1 → lot 1 (ms) | GPU p50 témoin 2 → lot 2 (ms) |
| --- | ---: | ---: |
| Assise | 3,967 → 3,958 | 3,973 → 3,964 |
| Abattage | 3,946 → 3,953 | 3,951 → 3,950 |
| Marteau | 1,699 → 1,701 | 1,702 → 1,704 |

L’écart maximal des médianes cadencées est de 0,0093 ms en valeur absolue. La hausse maximale est de 0,0068 ms, dans la dispersion observée sur le témoin. Le coût de rendu supplémentaire n’est pas détectable sur ces scènes. Le commit de reprise consigne la qualification, qui ne motive pas de changement du code du lot.

Les bras gardent une articulation rigide et les points de contact restent approximatifs selon la morphologie et le mobilier. Une confirmation très espacée produit au plus un recul visible pour son intervalle. Le catalogue propose quatre familles d’assises. Le lot porte sur le rendu et la projection de ses entrées confirmées.
