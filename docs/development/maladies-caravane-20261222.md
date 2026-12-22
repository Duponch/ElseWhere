# Maladies en caravane comme Core

Lot du 22 décembre 2026 (session principale), sans changement de format de sauvegarde. Référence : RimWorld 1.6.4871.

## Ce qui change en jeu

- Une caravane en route sur la planète peut tomber malade (`StorytellerComp_Disease` sur une cible `Caravan`). Avant, seules les cartes avaient des maladies.
- Le délai moyen est celui du biome où se trouve la caravane, multiplié par quatre (`CaravanDiseaseMTBFactor`) et par le réglage de difficulté.
- Humains : grippe, peste, paludisme, maladie du sommeil, parasites, mécanites, dégénérescence d'un organe, selon la table du biome. 20 à 50 % des colons et prisonniers, au moins un.
- Animaux : grippe ou peste animale, un tirage à part, 30 à 70 % d'une même espèce.
- Rien avant le premier jour des maladies du conteur, dans le tutoriel, ou quand la difficulté les coupe. Une caravane arrêtée sur une carte de site suit les règles de cette carte.
- Une lettre nomme les malades. Le médecin de la caravane les soigne avec ses règles habituelles.

## Fichiers

`caravan-diseases-657.ts` (nouveau) ; `flu-incidents.ts` : les mêmes fonctions frappent une carte ou une caravane ; `caravan-incidents-261.ts`.

Chaque contrôle a son flux de hasard, calculé à partir de la graine de la campagne, de l'heure et de la caravane : rien n'est enregistré et aucun autre tirage n'est décalé.

## Limites

- La lettre n'ouvre pas la caravane sur la planète : aucune lettre du jeu ne vise encore un convoi.
- Pas vu à l'écran.

## Contrôles

- `tests/caravan-diseases-657.test.ts` (cinq cas) : fréquence comparée au calcul, premier jour, lettre et dossier médical, maladies des animaux, cas sans maladie, flux indépendants.
- Onze fichiers de tests des maladies sur la carte (99 cas) : tous passent.
