# Régression du lot 39

Le registre de `scripts/test-regression.mjs` comporte 2 184 fichiers avec les cinq ajouts du lot. Les campagnes longues et les fichiers retirés restent dans leurs sélections habituelles. Les groupes tournent avec `--maxWorkers=1`.

Les six premiers groupes ont terminé 168 fichiers et exécuté 1 262 tests, dont 19 échecs. Les intitulés ci-dessous sont ceux du premier passage Vitest. Les trois contrôles graphiques demandés ont été rejoués séparément. Leurs six échecs initiaux et leurs corrections figurent dans [le bilan du lot](codex-import39-20261202.md#régressions-graphiques-déjà-reproduites-sur-la-base).

Les 19 cas ont repassé leurs contrôles ciblés. Ils relèvent des fixtures et des oracles. Les gardes du produit continuent à valider le schéma historique avant chaque migration et à refuser des objets ou des champs hors de leur domaine.

## Fixtures et catalogues historiques de vêtements

Les 37 articles de la référence retrouvent leurs cinq familles et sept matières, plus les deux tuques. La couverture du catalogue actuel dérive de la définition des vêtements et garde le calcul de valeur historique à 5 673,78. Les témoins anciens projettent les seuls défauts de préparation modernes, en conservant les vraies possessions, les réglages de réserve et l’ancien reçu. La comparaison par numéro couvre toujours les cartes, le mobilier minifié et la caravane.

- `apparel-market-v456` · the immutable catalogue contains exactly the37 existing ordinary products and no armor or invented material
- `apparel-market-v456` · all37 finished ordinary garments are known once at their market value, independent of sale permission
- `apparel-reserves-save-v455` · 278 extends every supported closed family while old capabilities and future279 stay distinct
- `apparel-reserves-save-v455` · strict277 migrates every original map and minified/caravan bill by number alone without offering reserve filters
- `apparel-reserves-save-v455` · historical sparse and retained namespaces reject own false/undefined and inherited/accessor markers without reading terrain or getters
- `apparel-reserves-save-v455` · 277 checkpoint and same-tick installed delta reject the future field atomically
- `apparel-reserves-save-v455` · 277 checkpoint and same-tick minified delta reject the future field atomically
- `apparel-trade-save-v456` · all37 ordinary garments admit only279 inventory, preserving quantity, material, forced and existing body/ground rules
- `apparel-trade-save-v456` · valid278 migrates by number alone with reserve settings, sampled wealth and a declared factual old receipt unchanged
- `apparel-trade-save-v456` · partial historical owners, sparse upserts and new trade receipts are fenced without rejecting old garments on the ground
- `apparel-trade-save-v456` · 278 RAW/checkpoint/same-tick delta reject ordinary inventory before migration and leave retained versions unchanged

## Édition de tenues et recettes

Le bois est admis pour le masque de guerre. Le refus reste testé avec une matière inconnue. Les deux tests de politique utilisent la vraie carte secondaire de l’archive historique rechargée et son registre courant. Les contrôles conservent le delta au même tick, les deux propriétaires et le registre partagé. La liste ordonnée des recettes de couture est vérifiée avec ses nouvelles entrées.

- `apparel-policy-copy-v404` · second-site commands share one campaign registry and same-tick full/delta confirms copy and rename with literal owners on both maps
- `apparel-policy-edit-v392` · invalid ids, shape, sparse/duplicate/unknown filters and reversed quality or HP refuse without changing any world field
- `apparel-policy-edit-v392` · editing from the secondary view updates the single campaign registry and same-tick delta while both maps and users stay literal
- `apparel-renewal` · five garment families have cloth and light-leather identities, stats and bounded recipes

## Dépouilles et dressage

La dépouille courante garde l’identité, le dossier et le reçu de réanimation. La projection historique doit être valide avant l’injection d’un faux refuge. La préparation du dressage antérieur maintient le vrai Labrador et ses possessions, retire la réservation du couchage apparu plus tard et vérifie le prochain numéro de schéma inconnu.

- `animal-thermal-owners-v466` · a real thermal death keeps the same medical record and same-ID body through full serialization
- `animal-refuge-owners-v467` · terminal real blood loss removes refuge before the same dossier becomes the actual same-ID body
- `animal-training-save-v459` · strict281 migration changes only the number, without offering a tracker, intent, food or training
- `animal-training-save-v459` · future283 cannot enter a RAW world or either fresh public reader
