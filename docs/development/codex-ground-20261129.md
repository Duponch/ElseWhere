# Sols, brins, massifs et salissures — 29 novembre 2026

- **Sols.** Le lot décor fusionnait la géométrie du tapis, du béton et de l’asphalte pour conserver une seule bordure. Les planches, dalles, nattes et ponts gardaient leurs joints, mais réutilisaient aussi le masque papier à l’échelle de chaque pièce. Le pigment et le masque échantillonnent désormais le même plan continu pour tous les sols. L’encre garde les joints et les bords physiques. Les faces prises entre planches ou dalles jointives sont retirées. Le terrain naturel avait déjà des UV monde, mais sa palette changeait à chaque case et le grand lavis par blocs. La palette est stable par terrain et matière, le lavis est continu et le canal de mousse des berges est identique.
- **Brins.** Le matériau spéculaire, la couleur de terre sous la neige et la double superposition des aplats sur le pied distinguaient les brins du sol. Ils partagent le matériau diffus du sol, sa palette et sa texture résidente, et reprennent la teinte des zones à leur racine. Les aplats de gestion et les cases d’aperçu suivent la hauteur locale. Le masque d’herbe code la neige mince dans l’octet de couverture. La neige plus profonde, les sols construits et les ponts couvrent les racines. Les sols humides reprennent le pigment de leur terrain. La pluie agit via l’éclairage commun.
- **Massifs.** Les deux styles utilisaient le même lavis pierre très large. Le Pastel affine son grain et partage sa texture avec les sols. Le Gouache reprend le pigment générique déjà lié par le tracé, y compris sur les faces dégagées par le minage. Le calcul direct, les faces simples et la préparation d’atlas partagent la même projection et le même pigment. L’interrupteur de peinture conserve les aplats. Chaque style effectue une seule lecture du corps peint.
- **Salissures.** Les poudres peu opaques disparaissaient sur les fonds proches de leur teinte. Les lobes gagnent 13 % de rayon, une ombre de suie et un bord de craie dans les mêmes quads. Les onze types gardent leurs variantes et leur superposition par épaisseur. Le sang réutilise la silhouette de l’atlas pour les brins qui traversent la tache.

Les publications réemploient les textures, les instances et les lots existants. Les recalculs de terrain et d’herbe restent liés aux changements de surface. L’atlas de salissures est préparé à l’initialisation, avec les mêmes dimensions, échantillons GPU et quads. Le sol retire 16 octets d’attributs par sommet. Le second lavis pierre 256² disparaît, soit 256 Kio de pixels CPU et environ 341 Kio avec mipmaps GPU.

Comparatifs réalisés dans Chrome WebGPU à 1 440 × 900 sur Les Éclaircies en pause, tick 1730, son coupé. La planche de contrôle assemble des surfaces, des aplats de zone, de la neige, des salissures et un massif sur une copie en mémoire de la carte affichée. Les gros plans couvrent aussi un pont sur haut-fond, la terre sur tapis rouge et le réglage sans peinture. Comparatif local dans `tmp/ui-polish/ground-avant-apres.png`.

**Coût mesuré.** Horodatages de toutes les passes du cadrage sur AMD RDNA 1, 40 échantillons par fenêtre après chauffe. La première paire donne, référence → candidat, en médiane GPU.

| Cadrage | Pastel | Gouache, relief et usure à zéro |
| --- | ---: | ---: |
| Sols | 1,625 → 1,566 ms | 1,824 → 1,727 ms |
| Brins et neige | 1,892 → 1,618 ms | 2,024 → 1,730 ms |
| Massif rapproché | 1,500 → 1,417 ms | 1,693 → 1,610 ms |

Le massif rapproché garde 79 dessins et passe de 806 754 à 804 618 triangles sur le cadrage entier. En ordre inverse, sa médiane passe de 1,511 à 1,424 ms en Pastel et de 1,696 à 1,613 ms en Gouache. À distance, la médiane Gouache reste à 2,065 → 2,066 ms avec 93 dessins et une soumission CPU médiane à 5,8 ms. Les p95 fluctuent entre passages. Sur les sols en Gouache, le témoin varie de 0,961 à 1,824 ms pour deux passages comparables, contre 1,727 à 1,738 ms pour le candidat. Le coût GPU isolé des sols reste indéterminé sur ces fenêtres. Leur lot garde ses 78 dessins, retire 2 136 triangles sur la scène de contrôle et simplifie le masque.

Le lot ajoute zéro traitement CPU par image. Les cases d’aperçu lisent leur support pendant la préparation du geste. Un changement de niveau de neige peut republier la texture de couverture existante, soit 244 Kio pour 250 × 250.

83 tests ciblés dans 19 fichiers, typage TypeScript et build Vite réussis. Les contrôles couvrent les coordonnées monde et les joints, l’identité des retouches terrain et de la mousse, les masques d’herbe et de zone, l’atlas de salissures et le partage de la liaison de pigment des massifs. Le lot porte sur le rendu. Les durées GPU mesurent les scènes complètes et la voie de rendu directe des massifs.
