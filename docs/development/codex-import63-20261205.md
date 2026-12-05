# Import 63 · Pas, premier raid et révolte RWS

> **Lot interrompu le 5 décembre vers 17 h 40** : Codex a perdu l'accès à son modèle et Saf a cessé de l'utiliser. Claude a intégré les huit commits déjà faits (schémas 545 à 548) après rebasage, typage et tests ciblés ; le reste du programme de l'import 63 n'est pas fait.

Branche `codex-import63`, base `fa28a2649` après intégration de l’import 62 et de perf60. Référence locale Core 1.6.4871. Les migrations valident la version source puis changent seulement le numéro.

## Échecs d’intégration

- `raids-v105` attendait encore un couteau de plastec neuf. Depuis `855ee7837`, le Vagabond tire dans le catalogue Core des gourdins et couteaux, avec un budget de 60–200 et de 20 à 60 % des PV. Le test du groupe vérifie ce catalogue et ces bornes. Le budget minimal garde un résultat précis, gourdin de bois normal à 31 PV.
- `raid-arrival-333` projetait en 476 des couteaux métalliques qui demandent le schéma 502. La fixture fait naître le Lord sous le vrai schéma 477. Elle garde le budget de 665 points, le changement d’effectif, la relecture exacte, le refus en 476 et la migration après retrait de cette seule autorité.
- `raid-colony` appliquait le planning du joueur à un assaillant nerveux. Dans `Pawn_TimetableTracker.CurrentAssignment`, ce personnage libre étranger reçoit `Anything`. L’oracle porte sur les quatre colons, qui conservent leurs loisirs à 20 h. La campagne utilise `camp-raids-v1`, hors génération du Vagabond 529. Son rejeu passe en 208,23 s avec les assertions de soins, démobilisation et reprise du travail.
- Les deux fichiers de raid courts passent, 18 cas. Le premier essai du nouveau test de pas arrondissait la fin d’une arête au tick le plus proche. La preuve attend maintenant le premier tick Core qui acquitte tout le déplacement.

## Règles et frontières

**545 · Bruit des pas.** `Pawn_PathFollower` fait entendre la première entrée physique, puis une entrée sur douze. `GenClamor` propage sur les régions franchissables, à 7 cases modulées par l’audition, avec 15 examens de régions ordinaires. Le colon endormi peut recevoir « Sommeil perturbé » après 300 ticks Core, sans changement de posture. Le souvenir garde sa valeur de −1, sa durée d’un jour et ses trois places. Le partenaire et le marcheur lié à un animal de la carte sont écartés. Le compteur et la dernière date Core sont sérialisés. L’import reprend `cellsUntilClamor` et `lastSleepDisturbedTick` quand ils sont présents et lisibles.

**546 · Tactiques du premier raid.** `ResolveRaidStrategy` met en concurrence l’assaut immédiat, l’assaut intelligent et le rassemblement. Le choix de faction utilise la liste pondérée et les choix de stratégie et d’arrivée prennent les tirages de l’énumération pondérée. Ces tirages rejoignent le flux de jeu du monde. Les groupes conservent la personne disponible au budget de 40 points et le Lord de rassemblement utilise son propre tirage seedé. Le générateur des personnes et la sélection locale du bord restent adaptés. Le flux mondial d’Elsewhere ne représente pas l’état interne du `Verse.Rand` de Core, qui n’est pas sérialisé par le jeu source.

**547 · Révoltes à l’import.** Les trois témoins ne contiennent aucun `LordJob_PrisonBreak`. Les trois statuts de détenu relevés dans Yes appartiennent à des personnes mortes hors carte. Le contrôle de reprise utilise une fixture RWS dédiée. L’admission reprend la cohorte, son ordre, la phase, les dates de départ et de phase lisibles, le rassemblement et la sortie. Au bord de la carte, `Pawn.ExitMap` transmet les mêmes personnes et leurs biens à `WorldPawns`, avec le dossier de détention. Core ne conserve ni la date de capture ni la résistance initiale. La sauvegarde et l’inspection les indiquent comme inconnues. Les groupes armés, chargés, incomplets ou en phase de creusement restent déclarés. Les trajets individuels représentables repartent de la position enregistrée. Les quatre cas de reprise géographique passent, y compris les trois phases avec relecture et sortie effective, et le refus intégral d’un groupe incomplet.

## Suite de la phase 2

Le sondage des humains hors carte donne 43 pour Yes, 13 pour Test et 14 pour GeneratedSave. Tous les types de relations humaines directes rencontrés figurent dans le catalogue local. Les trois schémas de GeneratedSave enseignent les portes automatiques, la soie du diable et les repas de survie, déjà représentés. Les causes terminales absentes des sources demeurent indéterminables.

L’écart choisi est la perception du besoin de beauté, présent chez 12, 3 et 29 humains des cartes. Les niveaux sont importés. La simulation échantillonnait aussi le décor pour les personnes inconscientes ou aveugles. `Need_Beauty`, `Need.IsFrozen` et `PawnUtility.IsBiologicallyBlind` déterminent quels personnages lisent la carte et lesquels visent le niveau neutre.

**548 · Perception de la beauté.** Le besoin est évalué pour les colons et détenus éveillés. Une personne inconsciente ou suspendue garde sa valeur. Une personne aveugle ou portée vise 50 sans lecture du décor. Les lecteurs qui voient partagent la capture existante. Le passage au hash individuel de 150 ticks et la neutralité des personnes hors carte restent ouverts. Le modèle garde pour ce lot sa cadence groupée de 200 ticks Core, qui évite de refaire une grande capture spatiale à chaque décision individuelle.

## Contrôles

- Les trois phases RWS et le refus intégral du groupe incomplet passent sur une vraie campagne géographique. La première fixture essayait d’enregistrer un registre de factions sans sa planète et a été refusée. La fixture finale utilise le vrai détenteur de carte, conserve les originaux dans le registre mondial, et compare la continuation après relecture.
- Le groupe `beauty-perception-548`, `beauty-need` et `shallow-water-v403` passe, 11 cas. Le contrôle complémentaire `beauty-map-perceived-cells`, qui traverse les migrations publiques des Forges V432, a été interrompu pendant cette préparation sous pression mémoire. Aucune conclusion de réussite sur ce contrôle.
