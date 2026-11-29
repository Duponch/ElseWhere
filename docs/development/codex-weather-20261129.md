# Météo du diorama — 29 novembre 2026

La pluie et la neige partaient d'une tranche fixe de 24 cases. Le volume se termine désormais à la crête des arches, à 241,4 cases du sol sur une carte de 250 × 250. Les vitesses de chute gardent leur échelle et la phase boucle quelle que soit la hauteur du volume. Les vues d'ensemble utilisent jusqu'à 448 particules sur la même géométrie instanciée. En perspective, le lot compact est recalculé quand la vue ou son effectif change.

Les nuages des parois étaient intégrés au décor fixe. Chaque paroi dispose désormais de six silhouettes de gouache. Le GPU les fait glisser avec le vent et les résorbe en bout de piste. La paroi nord garde un passage dégagé pour les deux astres. Les arches passent de six à douze places en coton à géométrie allégée. Les fils et les nuages partagent le même point d'attache et la même déformation.

La palette et la couverture suivent les huit météos Core et leur transition de 4 000 ticks Core. Le papier et le coton prennent la teinte de l'heure civile. La dernière foudre météo confirmée déclenche un bref reflet sur le carton. La dérive se fige en pause et recommence sur une autre carte ou après un retour en arrière. Le brouillard prend la forme d'un lavis sur le décor. Le reflet couvre les éclairs de la météo locale, dont la publication contient l'heure du dernier impact.

Les sommets des nuages restent résidents. Le CPU publie des paramètres communs de taille constante. Sur Les Éclaircies, les quatre lots supérieurs de papier passent de 4 248 à 3 640 triangles et le coton de 6 048 à 4 080, fils compris. Le coton rejoint la passe principale pour garder le fond flou en cache. Cela ajoute un dessin lorsque le coton est cadré et que le fond est réutilisé. À grand angle sous la pluie, le dessin de précipitations ajoute au plus 896 triangles. À zoom de jeu, le plafond de particules reste à 12 813 sur 250 × 250. Le chemin perspective réutilise ses emplacements tant que leur sélection est stable. Les nuages libres de la vue sans salon reçoivent la palette à densité, trajectoires et géométrie identiques.

Les captures Chrome WebGPU sur Les Éclaircies montrent le ciel clair, l'orage, la neige, le brouillard, la mi-transition, la nuit et le reflet de foudre. L'orage a aussi été vérifié en perspective. Le pilote fixe la météo et l'heure côté rendu pour reprendre le même cadrage au même tick. L'indicateur météo conserve donc les données de la sauvegarde. Après un passage à ×3, la dérive mesurée reste à 1,05 case de son origine en pause et les deux relevés en pause sont identiques.

Deux passages de référence et trois du candidat sur AMD RDNA 1, en pause à 1 440 × 1 000, avec le banc de soumission existant et les horodatages WebGPU. Derniers relevés avant → après, en millisecondes.

| Vue | Soumission CPU p50 | Passes GPU p50 | Passes GPU p95 |
| --- | ---: | ---: | ---: |
| Table, ciel clair | 3,10 → 2,30 | 1,393 → 1,389 | 1,902 → 1,597 |
| Table, orage | 3,40 → 2,40 | 1,391 → 1,398 | 1,874 → 1,580 |
| Zoom de jeu, orage | 3,50 → 2,60 | 2,277 → 2,275 | 2,913 → 3,844 |

L'écart médian GPU de cette paire reste sous 0,008 ms. Les pointes varient entre passages. Le p95 au zoom de jeu atteint 2,711 et 2,830 ms lors des deux autres passages du candidat. La première fenêtre de référence par ciel clair donne une médiane plus basse (0,838 ms). Les mesures couvrent le rendu natif sur ce matériel et ces cadrages fixes.

103 tests ciblés passent, par groupes de deux ou trois fichiers avec `--maxWorkers=1`. Les doublures historiques du décor ont été remises au contrat du moteur actuel. La version finale passe le typage complet `npx tsc --noEmit -p tsconfig.json`, le build Vite et les captures avec et sans salon.
