# Coupe automatique de l’éolienne comme RimWorld — schéma 562 (9 décembre 2026)

Défaut trouvé en vérifiant l’import de la partie de référence Yes. Dans RimWorld 1.6, l’éolienne porte un composant `CompAutoCutWindTurbine` (dérivé de `CompAutoCut`) dont **l’interrupteur `autoCut` est enregistré à part de son filtre** (`autoCutFilter`), et vaut « faux » quand la balise est absente. L’éolienne de Yes a sa coupe automatique désactivée, mais l’import l’activait dès que son filtre contenait un arbre : en jeu, Elsewhere aurait fait abattre des arbres que RimWorld laisse debout.

## Ce qui change pour le jeu

- **Import** : l’interrupteur est lu sur `autoCut`, le filtre est repris tel quel (définitions Core). L’éolienne de Yes est désormais importée coupe désactivée, avec son filtre exact (champignon arborescent, chêne, peuplier) ; le rapport d’import perd son adaptation « Coupe automatique éolienne » (178 lignes au lieu de 179, toutes déjà connues).
- **Règle** (`CompAutoCut.CanDesignatePlant`, toutes les 2 000 ticks Core, soit 200 ticks Elsewhere, sur les cases du couloir du vent) : la coupe ne vise plus « tout arbre du couloir » mais seulement :
  - les plantes que le filtre autorise ; par défaut, celles qui bloquent le vent (`blockWind` : les 15 arbres de Core, saguaro et champignon arborescent compris) ;
  - jamais une plante semée par un colon (`DeliberatelyCultivated`, lu comme pour les enclos au schéma 407) ;
  - jamais une plante que Core interdit à la coupe automatique (`allowAutoCut` faux : ambroisie, racine de soin, tinctoria) ;
  - jamais une plante qui porte déjà un ordre (le refus de `canDesignate`).
  Un filtre importé de RimWorld qui autorise un buisson le fait couper (ordre « couper ») ; un arbre ancien sans espèce enregistrée bloque le vent et reste abattu par le filtre par défaut.
- **Enclos** : la même correspondance espèce → définition Core sert maintenant aux deux composants (`plant-core-def-562.ts`). Les souches (calcinée, coupée, brisée), que le filtre par défaut des enclos autorisait déjà, sont donc réellement coupées à partir du schéma 562.

## Sauvegarde

Schéma 562 : l’éolienne peut porter `allowed562`, son filtre quand il diffère du défaut (au plus 64 définitions connues, sans doublon). Une sauvegarde 561 est validée strictement (le champ y est refusé) puis migrée par son seul numéro : aucune coupe n’est accordée ni retirée rétroactivement, et la règle d’avant 562 reste celle des parties plus anciennes.

## Adaptations et limites

Les deux limites de ce lot sont levées au [schéma 564](repos-animal-coupe-automatique-564-20261209.md) : le filtre proposé est celui des plantes sauvages de la carte, et il se règle en jeu, avec « Couper maintenant ». Le même lot corrige deux écarts de ce schéma-ci : « plante cultivée » y était lue comme « semée un jour par un colon » (Core regarde la zone de culture ou le bac où se trouve la plante), et l’ordre posé sur un arbre était « abattre », qui laisse les jeunes pousses (Core pose « couper »).

- L’arbre à cacao bloque le vent mais n’est sauvage dans aucun biome de Core : il n’est donc jamais coupé, comme dans RimWorld.

## Contrôles

- `tests/wind-auto-cut-562.test.ts` : filtre par défaut (chêne sauvage et arbre sans espèce abattus ; chêne semé, buisson et souche laissés), filtre importé (buisson coupé, chêne épargné), refus des filtres invalides, sauvegarde rechargée à l’identique et continuation égale, migration 561 par le seul numéro et refus du champ futur.
- `tests/rws-building-state-import.test.ts` : son oracle encodait le défaut (filtre seul ⇒ coupe active) ; il vérifie désormais l’interrupteur et le filtre séparément.
- Voisins : environnement, enclos 407, aperçu de l’éolienne, œuvres 561, ouvrages de laine (27 cas verts).
- Yes convertie : 0 erreur de validation, rechargement identique.
- Garde de performances (Yes, Worker réel, A B B A, machine chargée par un rejeu de Yes) : ×1 48,46 → 45,50 ms par macro-tick (−6,1 %), ×6 27,19 → 27,31 ms (+0,4 %), verdict « ok ».
