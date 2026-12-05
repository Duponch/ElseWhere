# Import 61 · Gelures, brûlures de l’air, révoltes et vaisseaux

Branche `codex-import61` depuis `1461b821d`, intégration des imports 58 à 60 au schéma 535. Référence Core 1.6.4871. Les migrations 535 → 536 → 537 → 538 changent le numéro seul après la validation du schéma d’origine. La suite de tests contrôle chaque étape intermédiaire. Les révoltes historiques déjà actives gardent leur mandat individuel.

## Règles livrées

**536 · Gelures animales.** À l’occasion clinique déjà prévue, `HediffGiver_Hypothermia` vérifie la présence d’une hypothermie préexistante, une sévérité supérieure à 0,37 et l’exposition sur carte sous 0 °C. Le tirage vaut 0,025 fois la sévérité. La sélection pondère les parties intactes par leur vulnérabilité et le coup vaut la moitié des PV de définition de la partie, arrondie au supérieur avant de tenir compte de son état clinique. La lésion rejoint les règles de cicatrice, d’infection et de mort du même animal. Les insectes gardent leur ralentissement propre. L’import conserve le siège, la sévérité, le soin et la cicatrice permanente d’une gelure lisible. Il déclare les risques en attente dont il ne reprend pas les compteurs.

**537 · Brûlures d’air.** `HediffGiver_Heat` traite d’abord le coup de chaleur, puis applique la brûlure à la septième occasion du hash individuel, au-dessus du maximum confortable plus 150 °C. Le coup emploie la courbe Core, l’arrondi aléatoire, la couverture extérieure, l’armure thermique et la préservation des extrémités. Il ne crée aucun feu. La ruche reçoit le signal après le coup si son membre survit. Une perte violente conserve le signal de perte. Un animal explosif mort émet l’onde à sa case physique, et un refus de réservation conserve le dossier et le tirage intacts.

**538 · Révoltes de prison.** Une nouvelle révolte réserve un identifiant de groupe, tire une sortie en 40 propositions au plus et conserve un point de rassemblement commun. Le groupe passe du rassemblement au départ à la cadence de 205 ticks Core, avec les rayons de 10 et 14 cases. La perte d’un membre interrompt aussitôt la phase de rassemblement. Après la sortie, le reçu du départ conserve l’identité et les objets du détenu. La fiche du prisonnier indique la phase. La sauvegarde et la publication contrôlent les liens dans les deux sens.

**Import des défenseurs de fragments.** Les groupes Core `LordJob_SleepThenMechanoidsDefend` et `LordJob_MechanoidsDefend` qui protègent une coque identifiée reprennent le mandat de vaisseau existant du schéma 462. Le lecteur garde les acteurs, le point de défense de rayon 28 et la phase lisible, en sommeil ou en défense. Le changement concerne la conversion et réutilise le format et la continuation déjà admis.

## Contrôles

- `raid-drifter-529` passe dans son intégralité, 5 cas en 84,85 s pour le fichier. Le seul cas qui recherche le vagabond sur 80 graines dispose de 90 s et conserve sa recherche et ses assertions.
- `animal-frostbite-536` et `insect-cold-534` passent, 14 cas. `animal-air-burn-537`, les deux fichiers de température animale et `shallow-water-v403` passent, 39 cas. Le cas V466 qui vérifiait les anciens effets de l’air les joue sous le schéma historique.
- La sélection de révolte passe, 42 cas sur six fichiers. Les premiers échecs venaient de l’usage des droits du détenu ordinaire dans la recherche préparatoire et d’un champ absent du registre des cartes. Les deux tests qui comptent les tirages de l’ancien départ exercent encore la branche historique. Le test d’admission courante vérifie l’unique allocation du groupe et ses deux membres.
- La sélection finale `rws-mechanoid-import`, `crashed-ship-parts-462`, `prison-break-lord-538`, `prison-break-save-v269` et `shallow-water-v403` passe, 36 cas. Vitest a utilisé un seul worker pour chaque groupe. Le fichier retiré `fauna-explosion-v256` est resté exclu par la configuration, et les détonations sont éprouvées dans les fichiers thermiques actifs.
- Le contrôle final des liens de révolte réutilise la lecture des colons déjà prévue lors de la publication. Le refus d’un participant sans Lord passe dans la sauvegarde et le checkpoint. Les trois fichiers rejoués après ce changement passent, 17 cas. TypeScript passe sur `src` et les tests touchés, ainsi que sur `shallow-water-v403`.

## Témoins Steam au schéma 538

Deux passages successifs avec le banc Node empaqueté par esbuild. Au dernier passage, chaque témoin a joué 600 ticks locaux. Les relectures sont identiques avant et après le jeu. Les quatre publications et l’anniversaire natif passent pour chacun. Les trois sources sont intactes et les empreintes des mondes importés coïncident entre passages.

| Témoin | Mode | Anniversaire | Lecture et import | Simulation |
| --- | --- | --- | ---: | ---: |
| Yes | Normal | Hors carte | 10,25 s | 36,01 ms/tick |
| Test | Normal | Hors carte | 7,59 s | 11,11 ms/tick |
| GeneratedSave | Test explicite | Sur carte | 7,45 s | 67,33 ms/tick |

Le premier passage donnait respectivement 50,44, 15,01 et 75,11 ms/tick. Ces temps mesurent la qualification sur la machine partagée. La comparaison A/B avec la base reste ouverte.

## Adaptations et suite

1. Les doses thermiques ordinaires restent à virgule fixe et les nouvelles lésions prennent leurs tirages dans le flux clinique d’Elsewhere. Le retour forcé à la vitesse normale et la répétition du message selon le temps réel de Core restent ouverts.
2. Les révoltes utilisent les pièces et la navigation d’Elsewhere pour la proximité et le rassemblement. Le découpage Core en régions, les groupes supplémentaires disjoints, les coûts d’évitement propres à ce Lord, les étapes de creusement, le ramassage d’armes ou de drogues et la reprise d’une révolte RWS active restent ouverts.
3. Les vaisseaux dont la coque a disparu du registre source, les groupes à plusieurs objectifs, les délais de réveil particuliers et les tâches ou trajets mécaniques individuels restent déclarés.
4. Le choix du couchage au sol doit encore considérer la case courante réservable, puis les recherches de rayon 4 et 12 de `JobGiver_GetRest`. Les réveils, les autres profils du premier raid et son flux Core restent également ouverts.
