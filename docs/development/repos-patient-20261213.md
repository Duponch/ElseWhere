# Réexamen d’un patient éveillé comme Core (13 décembre 2026, sans schéma)

## Ce qui change pour le joueur

Un colon alité, pour recevoir des soins ou pour récupérer, n’est plus cloué au lit jusqu’à la fin de son repos. Éveillé, il relit ses travaux à intervalle régulier, comme dans RimWorld. Si un travail mieux classé l’attend, il se lève pour le faire. Exemple : un médecin en simple repos se lève pour soigner un autre blessé, ou un colon se lève pour éteindre un feu.

Il reste couché :
- s’il dort ;
- si son repos reste le meilleur choix ;
- si c’est un prisonnier ou un invité.

Quand il garde son lit, rien ne change, et le message « s’allonge pour… » n’est pas répété.

## Règle de Core (1.6.4871)

- `Toils_LayDown.LayDown` appelle `Pawn_JobTracker.CheckForJobOverride` toutes les 211 ticks, au rythme de l’intervalle haché de la personne.
- Endormie, la personne reste couchée : `ThinkNode_ConditionalMustKeepLyingDown` la garde au lit. Éveillée, l’arbre de pensée principal est relu.
- Chez un colon, le repos de patient vient de `JobGiver_Work`. Deux donneurs de travail le proposent :
  - `WorkGiver_PatientGoToBedTreatment`, type de travail Patient, priorité naturelle 1350 ;
  - `WorkGiver_PatientGoToBedRecuperate`, type Repos au lit, priorité naturelle 1200.
- Un donneur mieux classé le remplace : priorité de travail plus haute, ou même priorité avec une priorité naturelle plus haute. Le Docteur (1300) passe ainsi devant le Repos au lit, et la Lutte contre le feu (1400) devant les deux.
- Retrouver le même lit est une simple continuation (`ShouldStartJobFromThinkTree`) : `RestUtility.FindPatientBedFor` rend le lit actuel s’il est encore valable.
- `JobGiver_GetJoy` ne donne rien à une personne au lit qui doit garder le repos médical. Seuls les loisirs au lit (`JobGiver_GetJoyInBed`, la télévision) restent permis.
- Prisonniers et invités ont `JobGiver_PatientGoToBed` avant tout besoin et tout travail : ils restent couchés.

## Dans Elsewhere

Nouveau fichier `src/sim/patient-rest-review.ts`. `patientRestReviewDue` vaut vrai quand toutes ces conditions sont réunies :
- c’est un colon, pas prisonnier, pas invité, pas visiteur ;
- il est couché pour un repos médical, éveillé ;
- il n’est ni en crise ni mobilisé ;
- l’intervalle de 211 ticks de Core tombe (`layDownReviewDue541`, même hachage que le repos au lit éveillé du lot 541).

Le reste de la mécanique :
- `processPatientRest` demande alors le réexamen par `NeedContext.reviewPatient`. Le moteur relance `planWork` en mode réexamen, avec le lit actuel.
- Dans ce mode, le planificateur classe les candidats comme `JobGiver_Work` (schémas 301 et suivants).
  - Si le meilleur candidat est le repos de patient dans le même lit, ou s’il n’y a aucun candidat, rien ne change.
  - Sinon, le repos est libéré (`releaseWork`), puis le meilleur candidat démarre par la chaîne ordinaire. L’enterrement est compris : il passe s’il est mieux classé.
- La faim reste revue d’abord par son propre fournisseur (schéma 565). La télévision au lit reste offerte (lot 447).

## Sauvegarde

Aucun champ nouveau. Le changement s’applique aussi aux anciennes parties, sans garde de schéma (méthode rapide du 13 décembre).

## Ce qui reste différent

- Le réexamen ne couvre que le travail. Core relit aussi, au même moment, les nœuds des vêtements et de l’inventaire de l’arbre principal. Elsewhere ne les y fait pas encore passer.
- Les sauvegardes d’avant le schéma 301 n’ont pas le classement de `JobGiver_Work`. Elles migrent vers le schéma courant au chargement.

## Vérification

`tests/patient-rest-review.test.ts`, colonie d’essai préparée de 32 cases : deux colons couchés, l’un en repos au lit avec une ecchymose soignée, l’autre en attente de soins pour une coupure. Ensuite, le vrai moteur.

- Le colon en repos au lit, médecin à priorité égale, se lève pour soigner l’autre. La relève tombe sur une échéance du réexamen.
- Le même colon reste couché sans message répété dans deux cas : médecin à priorité plus basse, ou endormi.

Autres contrôles : typage, page des règles, test rapide, et un par un les dix fichiers du repos de patient (soins, services au chevet, repas des patients, repos au lit simple, télévision, lit d’hôpital, infections, lit double, écran plat, zones autorisées), tous verts.

Publié le 14 décembre 2026 avec les lots 598 à 610 : commit `606618086`, déploiement Cloudflare `400ec8f5`, 78 contrôles d’octets bons sur 78, par `node scripts/publish-pages.mjs`. Garde de performance avant publication, sur ce commit : ×1 +1,5 %, ×6 +0,7 %, verdict « ok » aux deux vitesses avec deux paires.
