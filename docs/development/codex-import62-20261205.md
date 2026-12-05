# Import 62 · Premiers couchages, premier raid et révoltes de prison

Branche `codex-import62`, depuis `f73491843`, après l’intégration de l’import 61. Référence locale Core 1.6.4871. Les schémas de ce lot valident l’ancien monde avant de changer son seul numéro. Aucune migration ne recherche un couchage, ne lance un raid ou ne crée un groupe d’évasion.

## Règles livrées

**539 · Couchage au sol.** Le joueur voit le colon prendre sa case quand elle est déjà praticable et réservable. `JobGiver_GetRest` consulte ensuite les recherches locales de rayon 4 puis 12. Le passage par les régions reprend les pondérations et les essais de `RandomClosewalkCellNear`. Le couchage volontaire possède sa case jusqu’à la fin du service et l’endormissement attend la fin du déplacement. L’import reprend la réservation RWS ordinaire de `LayDown` quand sa cible, son service et sa quantité coïncident. Un effondrement garde sa règle et sa représentation historiques.

**540 · Réveils forcés.** Un impact peut terminer le couchage et déclencher ses dernières pensées si l’observation du lit a déjà eu lieu. Le bruit d’un blessé ne réveille que les dormeurs non joueurs de sa faction qui n’ont pas de faction hôte. Les délais de rendormissement et le repos acquis sont conservés. Le test de reprise vérifie maintenant le gain au prochain intervalle individuel de 150 ticks Core, avec la quantité attendue.

**541 · Dormeur éveillé.** `RestUtility` et `Toils_LayDown` permettent de rester allongé après un réveil naturel. La case ou la place dans le lit reste réservée. Le repos ordinaire se termine à l’examen de 211 ticks, avec les seuils et conditions de reprise du travail ou de recherche d’un vrai repas. Le trajet d’arrivée et le couchage médical gardent leurs propres phases. L’import sait reprendre ce `LayDown` ordinaire éveillé quand la posture, le lit ou la case et sa réservation sont lisibles.

**542 · Premier raid tribal.** Le raid de 40 points de `StorytellerComp_ClassicIntro` désigne un assaillant qui survit à la loterie de mise à terre. Les pirates et les tribus peuvent remplir ce budget. Une faction industrielle non pirate demande au moins 60 points. Le Pénitent tribal reçoit des vêtements et une arme de son `PawnKindDef`, avec les budgets 50–100 et 90–150, le tirage de qualité autour de Médiocre et l’état initial entre 0,2 et 1,1 du maximum de définition. Les états des objets sont réels et restent avec le porteur. Le premier raid avec registre de factions partage son flux local entre le tirage de faction, l’arrivée et l’équipement. Les tirages du délai et du seuil de pertes du Lord suivent la naissance. Les sauvegardes historiques utilisent l’ancienne génération.

**543 · Pièces et groupes de révolte.** `PrisonBreakUtility` visite les pièces par ordre radial, tire la participation et rapproche chaque pièce de départ des pièces rencontrées au cours des 18 premiers examens de régions ordinaires et dont le chemin compte moins de 24 nœuds. Les portes fermées sont traversables dans cette recherche de préparation. Une pièce sélectionnée et séparée peut avoir sa propre sortie et son propre point de rassemblement. Le même prisonnier ne reçoit qu’un ordre de groupe. La validation refuse l’état à plusieurs groupes d’un même départ sous les anciens schémas.

**544 · Évitement du Lord.** Les trois phases ordinaires du groupe ont accès à la grille des tourelles si la faction du captif est hostile au joueur. Une zone exposée par une tourelle ajoute 45 × 8 ticks au coût de recherche. Le calque reprend la géométrie des tourelles déjà utilisée pour les raids intelligents et reste une lecture indépendante du programme de coûts de navigation.

## Tests et qualification

- `prisoner-surgery-save-v457` passe, 8 cas. Le cas de l’implant sur la carte inactive dure 36 s et conserve ses deux parcours de migration stricts. Son délai explicite est de 60 s.
- `ground-rest-539`, `human-sleeping-spot`, `sleep-frontier-anchor297`, `rws-active-jobs` et `shallow-water-v403` passent, 60 cas lors de l’admission de la réservation. Après le changement de posture éveillée, les 35 cas de sommeil, de soins et d’eau peu profonde passent, avec quatre cas d’import ciblés supplémentaires.
- Le scénario de raid historique génère une vraie colonie puis charge une sauvegarde projetée au schéma 528. Il dispose de 90 s après avoir dépassé le délai de 30 s. La première fixture du Pénitent pouvait tirer un budget sans tenue abordable. Le test exige encore une tenue réelle et sélectionne un tirage qui peut l’acheter, en plus de garder ses assertions d’équipement et de validation historique.
- Les sept fichiers de révolte et d’eau peu profonde passent, 42 cas. La première fixture du calque tentait de sauvegarder une tourelle allumée sans raccord électrique. Une tourelle éteinte est légalement isolée et reste dans la grille d’évitement de Core. Le test vérifie les 360 ticks de surcoût, la faction du captif et la relecture exacte.
- Le dernier contrôle des Lords, du calque, du programme de coûts de navigation et de `shallow-water-v403` passe, 13 cas. Les deux groupes séparés sortent réellement, avec les mêmes reçus avant et après relecture. Le typage de `src` et des tests modifiés passe. Les fixtures annotent les objets enrichis comme `Structure`.
- Le rejeu final du premier raid, des trois règles de couchage et de `disturbance` passe, 24 cas sur cinq fichiers.
- Le rejeu final des emplois actifs RWS et des migrations chirurgicales passe, 34 cas sur deux fichiers. Les trois derniers groupes cumulent 71 cas sur onze fichiers, avec `--maxWorkers=1`.

## Témoins Steam au schéma 544

Chaque témoin a joué 600 ticks locaux avec le banc Node empaqueté par esbuild. Les relectures sont identiques avant et après le jeu. Les quatre publications et l’anniversaire natif passent pour chacun. Les trois sources sont intactes.

| Témoin | Mode | Anniversaire | Lecture et import | Simulation |
| --- | --- | --- | ---: | ---: |
| Yes | Normal | Hors carte | 12,45 s | 50,44 ms/tick |
| Test | Normal | Hors carte | 10,43 s | 14,08 ms/tick |
| GeneratedSave | Test explicite | Sur carte | 7,00 s | 81,31 ms/tick |

Ces durées proviennent d’un passage sur la machine partagée. La comparaison A/B avec la base reste ouverte.

## Adaptations et suite

1. La marche qui dérange le sommeil conserve le déclenchement et le filtrage par pièce d’Elsewhere. Core compte les entrées physiques du `Pawn_PathFollower`, puis propage le bruit dans les régions franchissables. La portée du signal avant armure et les réveils particuliers restent à comparer.
2. Le premier raid réutilise le générateur local de la personne et le flux d’incident d’Elsewhere. `PawnGenerator` et le `Verse.Rand` global de Core, le choix du bord, les tirages internes du groupe, les cas cliniques du Pénitent et les autres variantes tactiques restent ouverts.
3. La proximité des pièces s’appuie sur les représentants de la topologie locale, les régions de 12 × 12 et le chemin d’Elsewhere. La reprise RWS des prisonniers et de leur Lord actif, la fouille d’objets et le creusement restent ouverts. Le lecteur RWS écarte encore les prisonniers avant l’admission de leurs ordres.
4. Les brûlures par l’air doivent encore envoyer le signal temporaire à vitesse normale et employer l’antirépétition à 60 secondes réelles, avec une clé partagée pour l’événement. Le `TimeSlower` de Core borne la vitesse pendant 800 ticks après le signal d’un animal de la colonie. `TickManager` conserve la pause et la vitesse demandée pendant cette borne.
5. Pour les vaisseaux méchanoïdes, les coques absentes du registre, les Lords à plusieurs objectifs et les délais de réveil particuliers restent déclarés. `LordJob_MechanoidsDefend.ExposeData` retire les références détruites au chargement. Son graphe peut continuer à défendre une position valide sans coque. Le mandat actuel d’Elsewhere réclame encore une structure réelle.
