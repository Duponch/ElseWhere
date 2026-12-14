# Schéma 601 — rancunes : « m’a blessé », « a raté mon opération », « me retient prisonnier », « défiguré » (13 décembre 2026)

Quatre pensées d’opinion de Core manquaient. Les deux premières sont des souvenirs sociaux, les deux dernières des pensées de situation calculées à la lecture de l’opinion.

## Ce que fait Core (1.6.4871)

Classes et données lues : `Pawn_HealthTracker.PreApplyDamage`, `GenHostility.HostileTo`, `DamageDef.externalViolence` (`DamageDefs/*.xml`), `SurgeryOutcome_Failure` et `SurgeryOutcomeEffectDefs.xml`, `MemoryThoughtHandler.TryGainMemory`, `Thought_MemorySocial`, `ThoughtWorker_Disfigured`, `RelationsUtility.IsDisfigured` et `PawnsKnowEachOther`, `Pawn_StoryTracker.CaresAboutOthersAppearance`, `ThoughtWorker_ImprisonedByFaction`, `BodyPartDef.beautyRelated` (`BodyParts_General.xml`), `Thoughts_Memory_Social.xml`, `Thoughts_Situation_Social.xml`.

- **M’a blessé** (`HarmedMe`, −15, 10 jours, un seul souvenir par personne, 300 au plus). Avant l’armure, quand un coup de violence extérieure (balle, flèche, coup de mêlée, explosion) n’est pas absorbé par un bouclier, une personne frappée par un humain se souvient de lui si l’auteur n’est pas son ennemi, ou s’il appartient à sa faction et traverse un état mental (fureur, bagarre, colère meurtrière). Le feu, les toits et les pièges n’ont pas d’auteur humain. Un nouveau coup du même auteur remplace le souvenir.
- **A raté mon opération** (`BotchedMySurgery`, −20, 90 jours, cinq par chirurgien avec cumul × 0,9, 300 au plus). Après un échec mineur, catastrophique ou ridicule, le patient humain qui survit se souvient du chirurgien ; la mort opératoire n’en laisse pas.
- **Me retient prisonnier** (`HoldingMePrisoner`, −25). Un prisonnier envers chaque membre de la faction qui le détient.
- **Défiguré** (`Disfigured`, −15). Envers une personne qui porte une blessure, fraîche ou cicatrisée, sur un œil, une oreille, le nez, la mâchoire ou la langue, ou qui a perdu une de ces parties sans pièce artificielle pour la remplacer ; pas pour un observateur aveugle, bienveillant ou ascète ; entre personnes qui se connaissent.
- Les souvenirs décroissent pendant les derniers 30 % de leur durée, comme les autres souvenirs sociaux de Core.

## Ce qui change pour le joueur

- Un tir ami, un coup de grenade mal placé, une bagarre ou la fureur d’un colon laissent une rancune de dix jours dans l’onglet social de la victime ; un raid ennemi, non.
- Un chirurgien maladroit perd l’estime de son patient pour trois mois, en plus de la blessure.
- Les prisonniers n’aiment pas leurs geôliers, et un visage balafré coûte quinze points d’opinion auprès de ceux qui le voient.
- Une sauvegarde de RimWorld importée garde ses souvenirs « m’a blessé » et « a raté mon opération » avec leur âge exact.

## Fichiers

- `src/sim/grudge-rules.ts` (nouveau) : règles des deux souvenirs ; `src/sim/grudges.ts` (nouveau) : ajout du souvenir, `notifyHarmedMe` et `notifyBotchedSurgery`.
- `src/sim/bullet-damage.ts`, `src/sim/bomb-medical.ts`, `src/sim/living-melee.ts` : la victime d’un coup s’en souvient.
- `src/sim/surgery.ts`, `src/sim/prosthetic-surgery.ts` : le patient d’une opération ratée s’en souvient.
- `src/sim/social-state.ts`, `src/sim/social-save.ts` : opinion, cumul, durée, validation stricte.
- `src/sim/trait-opinions-361.ts`, `src/sim/core-thought-indices-382.ts` : les deux pensées de situation (positions 221 et 226 de la base des pensées, pour l’oubli dû à la maladie d’Alzheimer).
- `src/import/rimworld/import-human-social.ts` : import de `HarmedMe` et `BotchedMySurgery`.

## Sauvegarde

- Deux nouvelles sortes de souvenir social, `harmed-me` et `botched-my-surgery`, toujours datées à la manière de Core, à valeur fixe, refusées sous le schéma 601. Une partie plus ancienne migre par le seul numéro, sans rancune rétroactive.
- Les deux pensées de situation ne sont pas enregistrées ; elles ne valent qu’à partir du schéma 601.

## Écarts restants

- Une personne qui sait qu’une autre la connaît (souvenir de l’autre envers elle) n’est pas comptée comme connaissance pour « défiguré » ; Elsewhere ne regarde que ses propres souvenirs et liens, comme pour les autres pensées de traits.
- Un coup qui tue n’en laisse pas le souvenir au mort (Core l’ajoute juste avant la mort ; sans effet en jeu).
- Les pensées d’idéologie (cicatrices exigées, cécité approuvée) n’existent pas sans Ideology.

## Vérification

- `tests/grudges.test.ts` : coups de mêlée, balle et grenade d’un colon, d’un ennemi et d’un colon en fureur ; un seul souvenir par auteur ; décroissance et expiration ; opération ratée jouée de bout en bout sur un prisonnier, avec sauvegarde exacte ; « défiguré » et « me retient prisonnier » ; ancien schéma refusé.
- Tests existants rejoués : opinions et souvenirs sociaux, bagarres, deuils, « a tué mon… », chirurgie, import des personnes, dommages.
- Oracle adapté sans retirer d’assertion : `tests/prisoner-rules.test.ts` attendait une réduction de résistance sans « me retient prisonnier » ; comme dans Core, l’opinion du prisonnier envers son geôlier perd 25 points, le facteur d’opinion passe à 0,875 (et 1,375 avec l’entente maximale).
- `npm run test:smoke` ; `tests/migration-final-validation.test.ts` seul.

Publié le 14 décembre 2026 avec les lots 598 à 610 : commit `606618086`, déploiement Cloudflare `400ec8f5`, 78 contrôles d’octets bons sur 78, par `node scripts/publish-pages.mjs`. Garde de performance avant publication, sur ce commit : ×1 +1,5 %, ×6 +0,7 %, verdict « ok » aux deux vitesses avec deux paires.
