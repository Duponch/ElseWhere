# Avancer sans perdre les performances

Consigne de Saf (7 décembre 2026) : les performances sont maintenant correctes, la suite du développement ne doit pas les dégrader, sans pour autant mesurer à chaque petite modification.

## 1. À chaque modification : des règles, sans mesure

- Pas de nouveau parcours de toute la carte, de toutes les piles ou de tous les bâtiments à chaque tick : passer par les index et les journaux existants.
- Un nouvel état n'est publié vers l'affichage que lorsqu'il change.
- Un nouveau contenu visible entre dans les lots graphiques existants : pas de nouveau maillage créé en cours de partie, pas de recherche métier à chaque image.
- Un changement de règle qui augmente la cadence d'un calcul est signalé dans le bilan du lot, avec la cadence de RimWorld qui le justifie.

## 2. Une fois par lot : le garde (≈ 6 minutes)

```powershell
node scripts/perf-guard.mjs
```

Le garde fait tourner le vrai Worker du jeu sous Node sur la sauvegarde Yes, à ×1 puis à ×6, en alternant la référence et le code courant (A B B A). Il compare le temps de calcul d'un macro-tick.

- La référence reste le commit `49a802332` (fin du chantier de performances) : des petites pertes successives ne peuvent pas s'additionner sans être vues.
- Perte retenue : plus de 7 % **et** tous les passages courants plus lents que tous les passages de référence. Bruit mesuré à code identique le 7 décembre : environ ±4 % à ×1 et ±1 % à ×6.
- En cas de perte : relancer avec `PERF_GUARD_PAIRS=4`, puis profiler (`PROFILE=` de `scripts/perf-worker-run.ts`) et corriger avant d'intégrer.
- Ne rien lancer de lourd en même temps.

## 3. Quand l'affichage est touché, et avant toute publication

Le garde ne voit pas le fil d'affichage ; son rapport liste les fichiers d'affichage modifiés (`displayFilesChanged`). Si un changement touche ce qui est fait à chaque image ou à chaque publication (horloge, adoption, application, couches de rendu), et avant toute mise en production : mesure dans le vrai client, ×1 d'abord, par paires alternées ([commandes](performance-radicale-20261205.md#5-refaire-les-mesures)). Un ajout de contenu qui réutilise les lots existants (un sol, une recette, un meuble) n'en a pas besoin.

## Tests fonctionnels, même principe

- Par modification : le typage et les tests des fichiers touchés.
- Par série de lots : les trois témoins RimWorld, puis les campagnes « Atterrissage » et « prison » si leurs systèmes sont touchés.
- La suite complète n'est lancée que pour une raison précise.
