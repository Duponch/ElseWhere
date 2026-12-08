# Sol rocheux dégrossi — schéma 557 (8 décembre 2026)

Manque relevé en reprenant l’import : dans RimWorld, miner une roche naturelle laisse un sol **dégrossi** (`<Pierre>_RoughHewn`), distinct de la roche brute naturelle (`<Pierre>_Rough`). Elsewhere laissait la roche brute, et l’import convertissait le sol dégrossi des parties RimWorld en roche brute (adaptation déclarée). Référence : RimWorld Core 1.6.4871, `TerrainDefGenerator_Stone` et `Building.DeSpawn` relus dans l’assembly du jeu installé.

## La règle de Core

`TerrainDefGenerator_Stone` crée trois sols par pierre (granit, calcaire, marbre, grès, ardoise) :

| | brut (`_Rough`) | dégrossi (`_RoughHewn`) | lissé (`_Smooth`) |
|---|---|---|---|
| coût de passage | 2 | 1 | 0 |
| saletés acceptées | du terrain et « non naturelles » | toutes | toutes |
| fertilité | 0 | 0 | 0 |
| se lisse en | lissé | lissé | — |

Le sol dégrossi est le `leaveTerrain` des roches naturelles de pierre : `Building.DeSpawn` le pose quand la roche disparaît en cours de partie (minée, ou écrasée par l’effondrement d’un toit). Les roches de ressources (acier, composants, or, argent, uranium, plastacier, jade) n’en ont pas : leur sol d’origine reste. Une paroi lissée (`SmoothedGranite`…) n’est pas une roche naturelle pour le générateur (`isNaturalRock` faux) : minée, elle laisse elle aussi son sol d’origine, la roche brute. À la génération de la carte, aucun sol dégrossi n’est posé.

## Dans Elsewhere

- Nouveau terrain `rough-hewn-stone`, toujours porteur de sa pierre (`src/sim/rough-hewn-stone-557.ts`) : coût de passage Core 1, saletés de toute origine, neige, beauté −1, fondations légères à lourdes, lissable.
- Le minage (`minedFloor`, `mining.ts`) et l’écrasement d’une roche par un toit effondré (`roof-mineable-damage-256.ts`) laissent le sol dégrossi de la pierre de la case, à partir du schéma 557 ; une case sans pierre connue garde la roche brute (aucune pierre n’est inventée), une veine de minerai ou une paroi lissée son sol d’origine.
- Lissage : le sol dégrossi se lisse comme la roche brute, en sol lissé de la même pierre.
- Affichage : teinte propre, fiche « Granit dégrossi », « Ardoise dégrossie »… ; plantes posées dessus (substrat `_RoughHewn`).
- Import : `Granite_RoughHewn` et les quatre autres deviennent exactement le sol dégrossi de leur pierre.

## Migration

556 → 557 par le seul numéro : aucune case minée auparavant ne change, une sauvegarde 556 qui contiendrait un sol dégrossi est refusée.

## Vérifications

- `tests/rough-hewn-557.test.ts` (2 cas) : granit miné en sol dégrossi, veine d’acier qui garde la roche brute, lissage du sol dégrossi en granit lissé à travers les rechargements, migration 556 par le seul numéro ; faits du terrain (coût 1, saletés de toute origine), paroi lissée minée sans sol dégrossi, import exact des cinq `*_RoughHewn`, sauvegarde 556 portant un sol dégrossi refusée, sol dégrossi sans pierre refusé.
- Oracles adaptés au nouveau sol (le comportement attendu change, aucune règle détendue) : minage, lissage des sols (boucle et sauvegarde), toits, exploration, équilibre de la pierre, joueur de colonie, couleurs exactes du terrain (nouvelle teinte 0x939a8d, les autres inchangées). Les joueurs scriptés (minage, composants, résumé de colonie) et les bancs de mesure comptaient les cases minées par la seule roche brute : le joueur de colonie n’atteignait plus ses quatre cases ouvertes, ne cherchait plus d’acier et ne construisait ni générateur, ni lampe, ni tailleur de pierre ; ils comptent maintenant aussi le sol dégrossi.
- Passe des voisins : 318 fichiers ; les échecs causés par le lot sont corrigés (dont les parois lissées, qui ont révélé la règle ci-dessus) ; restent les échecs antérieurs déjà rouges sur le lot 556 (`animal-leading-core-377`, `elephant-tusk-412`, `tutorial-lessons-349`, `rws-medical-placed-482`, un cas de `couple-cold-transactions-v463`, `cryptosleep-mapremoved-v447` au minuteur, `rws-import-world-people`).
- Garde de performances (`scripts/perf-guard.mjs`, Yes) : ×1 +3,7 % (54,94 et 53,64 ms par macro-tick contre 54,16 et 50,52 ms, écart inférieur à celui des deux mesures de référence), ×6 −0,4 %, rythme tenu ; verdict « ok ».
- Témoins (600 ticks, Yes, Test, GeneratedSave en mode test) : sur GeneratedSave, les 182 cases de sol dégrossi auparavant adaptées en roche brute sont reprises exactement (terrain 62 500 exactes sur 62 500) ; Yes et Test ne changent que par le numéro de schéma et l’empreinte de conversion ; temps par tick 29,2 → 29,0 ms (Yes), 9,3 → 8,7 ms (Test), 48,4 → 49,0 ms (GeneratedSave).
