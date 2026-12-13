# Avancement par rapport à RimWorld Core — 13 décembre 2026

Saf a demandé où en est le projet, trois mois après le premier commit (13 septembre 2026, schéma 0 ; schéma 596 aujourd’hui), par rapport au but : avoir exactement RimWorld vanilla. Cette note est une estimation, à refaire de temps en temps avec le même outil.

## Méthode

`python scripts/core-coverage.py` compte, pour chaque type de définition de Core 1.6, trois choses :
- les définitions non abstraites ;
- celles que l’import de sauvegarde sait convertir (`src/import/rimworld/map-*.ts`) ;
- celles dont le nom apparaît dans `src/`.

Un nom cité n’est pas une mécanique jouée comme dans Core : ces nombres sont des plafonds. Certaines définitions existent aussi sous un identifiant français ou interne et ne sont pas comptées. C’est sans doute le cas des pensées de besoin. Les pourcentages ci-dessous corrigent ces comptes avec ce que disent les notes de lots. Ce sont des estimations, pas des mesures.

## Par aspect

| Aspect | Estimation | Comptes de Core 1.6 |
|---|---|---|
| Plantes, animaux, sols, objets | ~80 % | plantes 52 sur 52 ; objets 217 sur 257 importés ; races 56 sur 69 (animaux, mécanoïdes) ; sols 36 sur 46 |
| Bâtiments | ~60 % | 159 sur 254 importés, dont une partie sont des variantes et des ruines anciennes |
| Production, travail, recherche, construction, stockage | ~80 % | recherches 77 sur 77 ; types de travail 20 sur 20 ; recettes 74 sur 80 citées |
| Santé, médecine, chirurgie | ~80 % | maladies et blessures 106 sur 127 citées |
| Humeur, pensées, crises, relations | ~50 % | pensées 120 sur 281 ; états mentaux 15 sur 29 ; crises 10 sur 21 ; relations 12 sur 26 ; traits et histoires complets |
| Menaces, raids, comportement des groupes | ~55 % | incidents 34 sur 57 ; consignes de groupe 20 sur 54 |
| Monde, caravanes, factions, commerce, quêtes | ~50 % | scénarios de quête 9 sur 23 ; marchands 11 sur 16 ; biomes 15 sur 15 |
| Fin de partie (vaisseau) | ~85 % | chaîne complète depuis le schéma 298, jouée depuis Yes (lots 565 à 569) |
| Import de Yes jouable | ~70 % | chargement et jeu jusqu’au siège ; régions du monde absentes |
| Interface identique à RimWorld | ~50 % | pas de compte possible : estimation la plus fragile |

**Global : environ 60 %** de RimWorld vanilla tel que le vit un joueur.
- Le critère plus strict, mêmes résultats que le code de Ludeon à graine égale, donnerait moins, peut-être 40 à 50 % : beaucoup de systèmes suivent les règles de Core sans encore reprendre ses tirages exacts.
- Le rendu 3D, le son et la cinématique ne comptent pas : ils sont propres à Elsewhere.

## Ce qui reste

Le reste est le plus difficile : quêtes, comportement des groupes (consignes de raid, de visite et de siège), pensées et crises, interface.

Depuis le 13 décembre, la méthode rapide d’AGENTS.md choisit les lots d’après ces comptes :
- les grands systèmes absents passent d’abord ;
- les corrections fines trouvées par le rejeu de Yes viennent ensuite.

Le même jour, un agent a commencé les incidents absents (`python scripts/core-coverage.py --missing IncidentDef,GameConditionDef`) et un autre les pensées et les crises (`--missing ThoughtDef,MentalBreakDef,MentalStateDef`).

## Rythme observé

| Période | Schémas | Par jour |
|---|---|---|
| 13 au 30 septembre | 0 à 166 | ~9 |
| Octobre | 166 à 300 | ~4 |
| Novembre | 300 à 392 | ~3 |
| 1er au 8 décembre | 392 à 554 (petits lots d’import, Codex jusqu’au 5) | ~23 |
| 8 au 13 décembre | 554 à 596 (lots plus gros) | ~8 |

Un numéro de schéma ne mesure pas la taille d’un lot. Depuis la méthode rapide, un simple changement de comportement ne prend plus de numéro, donc ce compte cessera de suivre le rythme. Il faudra suivre plutôt les lots livrés par jour et l’évolution des comptes de `core-coverage.py`.
