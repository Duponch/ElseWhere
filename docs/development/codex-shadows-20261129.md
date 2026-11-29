# Ombres de la carte — 29 novembre 2026

La racine de guérison cultivée empruntait le lot des plantes sauvages, qui projette une ombre. Les autres cultures étaient dans des lots dédiés sans ombre. Dans **Options → Ombres**, les cultures partagent désormais un réglage, désactivé par défaut. En l’activant, on retrouve l’ombre de la racine et on ajoute celle des cultures à feuillage, épis ou chapeaux volumineux. Les brins de riz et de foin restent sans ombre portée. La racine sauvage suit le réglage des plantes sauvages. L’herbe au sol garde son traitement léger.

Les dix familles se règlent indépendamment. Elles sont attribuées à la construction des lots. Les caméras d’ombre utilisent le filtre natif de Three et écartent les familles décochées avant le dessin. Les lots statiques compatibles restent regroupés tant qu’ils partagent le même réglage. Le changement d’une famille de végétation ou de roche peut reconstruire les pages statiques concernées une fois. La boucle d’image n’ajoute ni tri ni test par instance. Les réglages restent dans le navigateur.

## Mesures

Chrome WebGPU sur AMD RDNA 1, 1 600 × 900, deux colonies publiques en pause au même tick avant et après. Atlas 2 048, même cadrage de jeu, 48 passes d’ombre forcées par profil, horodatées sur le GPU. Les références de sommets et les instances proviennent des vrais dessins directs et indirects. Une page de géométrie statique compte comme une instance. Les résultats portent sur une mise à jour de l’ombre, dont la carte est réutilisée entre les passes.

| Réglage | Les Éclaircies p50 / p95 (ms) | Réf. sommets / instances | Les Forges p50 / p95 (ms) | Réf. sommets / instances |
| --- | ---: | ---: | ---: | ---: |
| Référence `0427da61` | 0,395 / 0,397 | 1 081 632 / 4 406 | 0,714 / 0,719 | 1 924 344 / 17 645 |
| Nouveau réglage par défaut | 0,395 / 0,399 | 1 081 632 / 4 406 | 0,670 / 0,673 | 1 798 644 / 17 645 |
| Fragments coupés | 0,311 / 0,315 | 833 736 / 1 214 | 0,624 / 0,628 | 1 668 420 / 15 967 |
| Arbres coupés | 0,274 / 0,277 | 740 532 / 4 408 | 0,626 / 0,631 | 1 684 944 / 17 647 |
| Plantes sauvages, piles et fragments coupés | 0,207 / 0,212 | 544 224 / 823 | 0,419 / 0,422 | 1 073 364 / 11 092 |
| Cultures activées | 0,396 / 0,400 | 1 083 336 / 4 425 | 0,763 / 0,767 | 2 065 752 / 19 332 |

Les deux réglages par défaut gardent 49 et 62 dessins d’ombre. La somme médiane des passes GPU reste à 2,58 ms sur Les Éclaircies et passe de 3,84 à 3,80–3,81 ms sur Les Forges. Les médianes de soumission CPU par relevé passent de 2,90–3,20 à 2,70–2,90 ms sur Les Éclaircies et de 3,20–3,30 à 3,10–3,30 ms sur Les Forges. Le profil combiné y donne 3,60 ms de soumission CPU sur un relevé, avec 3,54 ms de passes GPU. Ces mesures en pause ne donnent pas le débit d’une colonie en mouvement.

**Choix conseillé pour gagner du temps GPU.** Couper d’abord les fragments, puis les objets et les plantes sauvages si besoin. Activer les cultures coûte environ 0,09 ms par passe sur Les Forges. Un seuil de 0,35 puis de 0,60 case a aussi été essayé sur les lots de piles et de fragments. Le shader écartait les petites formes après soumission, avec les mêmes références de sommets et instances. À ces deux seuils, la passe reste à 0,395 ms sur Les Éclaircies et à 0,669–0,670 ms sur Les Forges. Aucun seuil n’a été retenu. Une liste de dessin dédiée, préparée avec les dimensions des modèles, demanderait une mesure séparée de son coût de construction et de sa mémoire.

## Vérification

Captures avant/après de la vraie carte sur les deux colonies, état par défaut et champ des Forges avec les cultures activées. Le rendu par défaut est visuellement très proche. Dans les Options, le défilement atteint le bas des dix familles. Des clics réels ont activé les cultures et désactivé les fragments avec enregistrement des préférences. Les mesures et les captures locales sont sous `tmp/ui-polish/`.

Build du pilote et `npx tsc --noEmit -p tsconfig.json` réussis. Les tests ciblés couvrent la persistance, les masques, le regroupement, la projection, le cache et les deux racines de guérison. Les deux échecs historiques de la suite de présentation de la racine figurent dans l’inventaire du projet. Les quatre échecs de la suite de reprise de vitesse des Options se reproduisent avec le code de départ.
