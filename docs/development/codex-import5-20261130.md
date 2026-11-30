# Import Core des besoins et souvenirs — 30 novembre 2026

Premier lot de `codex-import5`, schéma 392. La migration valide le 391 avant d’incrémenter le seul numéro. Les sauvegardes anciennes gardent leurs souvenirs d’origine et les besoins sans valeur enregistrée partent de leur niveau initial en simulation.

- **Besoin chimique.** `DrugDesire` disparaissait à l’import. C’est le désir général des personnes attirées ou fascinées par les drogues. Il est distinct des besoins dus aux dépendances. Le niveau, les seuils d’humeur par trait et la baisse à l’intervalle de 150 ticks Core sont actifs en partie. L’initialisation des courbes a été vérifiée dans l’IL de Core 1.6.4871, où deux abscisses valent zéro avant l’initialisation des seuils. Une prise effective de bière ou d’ambroisie ajoute 20 points, sur carte comme en caravane. Le sommeil et la suspension gèlent la baisse. La jauge est visible pour les porteurs du trait. Pour la bière, la prise contre le manque reconnaît aussi le trait. Le loisir peut utiliser un stock personnel ou le trait avant d’examiner les piles au sol.
- **Optimisme et espoir.** L’âge Core de `NewColonyOptimism` et `NewColonyHope` est repris, même lorsqu’il dépasse l’âge de la carte. Le souvenir gagne 150 ticks à l’intervalle d’humeur. Au premier intervalle au-delà de huit jours, l’optimisme (+10) devient espoir (+5), qui expire au même terme. L’atterrissage et la reprise après perte du dernier foyer créent ce même souvenir dans les parties natives neuves. Les souvenirs historiques conservent leur représentation précédente.
- **Niveaux omis.** Core omet `curLevel` quand le niveau vaut zéro. L’import lit ce zéro pour les besoins présents, y compris dans le dossier de dépendance, et garde le traitement des besoins absents.

## Témoins

Chaque triplet indique **repris / adapté / perdu**. Les rapports comptent des lignes par famille, y compris les traits d’apparence dans l’état individuel et les relations dans la famille sociale.

| Témoin | État individuel 391 → 392 | Relations et souvenirs 391 → 392 |
| --- | --- | --- |
| Yes | 121/41/10 → 133/41/0 | 432/3/3 → 432/3/3 |
| Test | 18/7/3 → 21/7/0 | 14/0/3 → 17/0/0 |
| GeneratedSave | 140/59/49 → 169/59/20 | 119/9/3 → 122/9/0 |

Les familles Santé et Politiques gardent leurs totaux. Les trois témoins sont passés en mode normal avec `qualify-rws-witnesses.ts --contract --ticks 600 --transport --details`. Chacun a deux relectures identiques, un checkpoint et trois deltas adoptés. Les empreintes des sources sont intactes. Les résultats détaillés restent dans le dossier temporaire du lot.

TypeScript passe. Le pilote Chrome/WebGPU montre la même fiche des Éclaircies enrichie d’un trait chimique dans une fixture synthétique. La jauge apparaît entre Confort et Plein air avec les cinq repères du trait. Les deux captures sont dans `tmp/ui-polish/import5-before/` et `tmp/ui-polish/import5-after/`. Les deux parcours passent sans erreur navigateur.

Les deux groupes finaux de trois fichiers Vitest donnent 36 réussites et deux échecs recensés dans le profil de jeu, sur les fenêtres Cassandra et la migration historique V81. Les contrôles du lot couvrent la migration 391, le zéro omis, les prises physiques, les intervalles du souvenir, les nouveaux départs natifs et les publications.

## Coût et suite

La conversion ajoute une lecture scalaire par besoin et par souvenir concerné. La simulation réutilise les intervalles des besoins et l’index des piles. Elle fait au plus deux recherches dans le petit tableau de traits par calcul du besoin ou de la pensée, quelques opérations flottantes pour le besoin actif et une écriture scalaire pour le souvenir présent. Le loisir de bière peut examiner l’index des piles déjà présentes lorsque le colon est disponible et à court de loisirs. Une dose ajoute un gain borné au moment de l’ingestion. Les publications valident et transmettent deux champs facultatifs par personne. La jauge réutilise la composition et le rendu de l’onglet Besoins. Aucun nouveau travail CPU par image ni passage GPU. Le coût de simulation est estimé à partir des chemins modifiés.

Restent les loisirs de télescope, culture et gourmandise, les adaptations du besoin d’espace, le tirage pondéré de `JoyGiver_TakeDrug`, les drogues hors catalogue et leurs politiques. Le souvenir de nouvelle colonie accepte une seule occurrence standard par personne. La commande active de deux bras bioniques contient une armure assistée et son casque, absents du catalogue actuel. Les quêtes de commande, les reçus et les autres couchages, meubles, équipements, recherches et bâtiments restent à reprendre. Les anciennes commandes terminées de ce témoin ont gardé l’issue et l’acceptation. Leurs blocs de transaction sont absents du fichier.
