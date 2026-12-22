# Carte des lacunes et priorités — 19 décembre 2026

Saf a demandé le 19 décembre de prioriser les plus grosses lacunes de gameplay et de contenu, les branches centrales de l’arbre, plutôt que les restes d’un même domaine. Cette carte vient d’un audit en lecture seule mené le même jour par sept agents, un par grand aspect du jeu. Chacun a comparé le code d’Elsewhere à Core 1.6.4871 (code décompilé et XML). Les détails bruts sont dans le rapport privé `tmp/carte-lacunes-20261219.json`.

Les pourcentages sont des estimations d’agents, pas des mesures. Ils sont plus optimistes que ceux du [13 décembre](avancement-20261213.md), parce que les lots 597 à 643 ont comblé beaucoup de manques et que les agents ont vérifié dans le code ce que le compte de noms ne voyait pas.

## Où en est chaque aspect

| Aspect | Estimation | Plus grosses lacunes |
|---|---|---|
| Gestion de la colonie | ~85 % | température des pièces sous la roche épaisse ; échec de construction limité au mur en bois |
| Combat et santé | ~85 % | personnes à terre qui ne rampent pas (1.6) ; mortier non « servi » ; siège ennemi absent |
| Animaux et nature | ~85 % | prédateurs qui ne chassent jamais les humains ; errance des animaux d’enclos absente |
| Colons | ~82 % | journal social et personnel pauvres ; adolescents de 14 à 17 ans jamais générés |
| Monde | ~70 % | diplomatie presque figée ; colonies étrangères attaquées toujours sur le même plan |
| Menaces et IA des groupes | ~65 % | siège et sapeurs absents ; ni enlèvement ni vol pendant un raid ; aucun butin porté |
| Interface | ~65 % | difficulté, conteur et mode Engagement verrouillés ; fiche d’information sans système de statistiques ; pas de désignations de chasse, d’apprivoisement ni d’abattage par rectangle |

## Ordre retenu

Les branches sont classées par ce qu’un joueur de RimWorld remarque vite et qui change sa partie.

1. **Création et réglages de partie** : six difficultés de Core et Personnalisé, Phoebe, mode Engagement, changer de conteur ou de difficulté en cours de partie (lot 646).
2. **Raids de siège** : camp, sacs de sable, mortiers bâtis avec les ressources larguées, assaut final (lot 644).
3. **Diplomatie** : bonne volonté gagnée en libérant un prisonnier ou en laissant partir un visiteur soigné, cadeaux, demande de caravane commerciale, retour vers la valeur naturelle, remplacement du chef (lot 645).
4. **Raids qui enlèvent et volent**, départ après 25 à 35 % de dégâts, butin des pillards, puis stratégie « sapeurs ».
5. **Prédateurs qui chassent les humains**, errance des animaux d’enclos.
6. **Personnes à terre qui rampent**, mortier servi par un colon.
7. **Fiche d’information avec statistiques** (`StatWorker`, explications), désignations par rectangle de chasse, d’apprivoisement, d’abattage et de revendication, catégories Sécurité et Divers de l’Architecte.
8. **Température sous la roche épaisse**, échec de construction pour tous les cadres.
9. **Colonies étrangères générées comme Core** (`BaseGen`, défenses selon le niveau technologique).
10. **Journal de combat et grammaire des interactions** ; adolescents.

Puis l’éditeur de scénario, les superpositions de carte, la reconstruction automatique, les tableaux Animaux et Assignations, et les autres lacunes moyennes de l’audit.

## Avancement

- 19 décembre : branches 1 à 3 livrées (lots 644 à 646), avec leurs restes dans les notes. Le changement de conteur en cours de partie reste à faire dans la branche 1.

- 22 décembre : branches 4 à 6 livrées (lots 647 à 649). Restent de la branche 4 le butin des pillards et la stratégie « sapeurs », de la branche 5 le rééquilibrage des enclos.
- 22 décembre : branche 8 terminée (température sous la roche épaisse, échec de construction pour tous les cadres). Branche 7 commencée : [ordres au rectangle pour les animaux et la revendication](ordres-rectangle-animaux-20261222.md) ; [catégories Sécurité et Divers, et ordre de Core dans l’Architecte](architecte-categories-20261222.md) ; la fiche d’information la termine (lot 652).
- 22 décembre : branche 1 terminée ([changer de conteur en cours de partie](changer-conteur-20261222.md)), branche 4 terminée (lot 650 : sapeurs et butin des pillards), branche 9 terminée (lot 651 : colonies étrangères générées comme Core). Restent de l’ordre retenu le rééquilibrage des enclos (branche 5) et la branche 10 (journal de combat, grammaire des interactions, adolescents).
- 22 décembre : [gestion de la colonie](gestion-colonie-656-20261222.md) livrée (lot 656 : reconstruction automatique, piles regroupées, réserve d’une facture, recherche tribale). En cours : journaux et interactions (653), meubles en voyage et comptoirs (654), éditeur de scénario (655), noms, superpositions et tableaux (657).
- 22 décembre, vagues 15 et 16 livrées : lots 653 à 660, plus les lots sans numéro du jour (nature et enclos, arrivée des mécanoïdes, maladies en caravane, clavier, rôles des pièces, inventaire personnel, réserves et fonte, alertes et repères de pose, soins par défaut). De l’ordre retenu il ne reste que les adolescents (branche 10). Ensuite : personnes du monde et des sites qui vivent vraiment, chef remplacé, drogues forcées en opérations, aide au chargement des caravanes ; puis les petites lacunes d’interface de la note des soins par défaut.

## Anomalies relevées par l’audit

Elles sont corrigées au fil des lots, ou par la session principale quand elles sont petites :
- soins médicaux par défaut ;
- libellé « Lieu de f?te » ;
- seuil d’hostilité de la page des règles ;
- phrases périmées du guide (neige, construction en argent, vaisseau, couchage double, lits d’animaux) ;
- commentaire périmé sur la percée ;
- statut d’enclos qui promet une errance absente ;
- dispersion et effondrement du toit du mortier ;
- tableau périmé de l’état d’implémentation.
