# File d’ordres par Maj — 30 novembre 2026

## Cause et correction

La file personnelle du schéma 378 existait déjà. Le déplacement de groupe mêlé à un travail validait une formation, puis enregistrait le même clic brut pour chaque colon. Plusieurs commandes d’inspection et de tableau perdaient aussi Maj avant l’envoi. La carte dessinait le trajet courant, sans les cibles des ordres suivants.

Core 1.6.4871 rev590 a été relu localement dans `Pawn_JobTracker`, `JobQueue`, les fournisseurs de menu, `Designator`, `Command` et `Pawn_DraftController`. Les gestes envoient maintenant le modificateur du choix, y compris pour les listes d’inspection, la Faune et le ciblage explicite de mêlée sur le décor. Le Worker admet le groupe en bloc et conserve les destinations distinctes. Un colon mobilisé déjà arrivé accepte immédiatement le prochain déplacement. Les préfixes physiques gardent leurs réservations, la suite attend les tâches en cours et chaque ordre reprend son fournisseur à l’activation. Une interruption libère les réservations et retire les cibles correspondantes. L’inspection présente les ordres dans leur séquence d’exécution.

Après rebase sur `ef3fc42d`, le schéma 386 contrôle la sauvegarde 385 avant de changer son numéro. Il conserve les deux couches de terrain admises au [schéma 385](codex-import-20261130.md) et les files des versions précédentes. Une sauvegarde sans file reste sans ordre ajouté. L’étape 384 → 385 de l’import reste identique. La commande passe par le Worker et reçoit l’acquittement habituel.

## Vérification

Lors du lot initial, sur Les Éclaircies avec Chrome WebGPU et les sons et la musique coupés, Gaël a reçu « Consommer », puis deux déplacements par Maj derrière un déplacement déjà actif. Les mêmes clics ont rempli la même file avant et après. Le tracé relie les trois cibles en partant de la destination du déplacement actif. Les captures avant et après sont dans `tmp/ui-polish/queue-before/queue.png` et `tmp/ui-polish/queue-after/queue.png`.

Après rebase, les 22 contrôles de file et de migration et les sept tests du tracé confirmé passent, ainsi que le typage et le build privé. Le cas d’import des deux couches passe. La suite élargie d’import compte 20 réussites, un cas optionnel sauté et deux échecs de texte du rapport reproduits sur `ef3fc42d`. Les régressions historiques des ordres et des soins avaient été comparées à `d8d1ab14` dans le lot initial.

Le contrôle de présentation du build 386 qualifie le minage et l’abattage sur deux exécutions. Chaque scénario joue 45 secondes sur 250 × 250 et vérifie 22 changements de vitesse dans Chrome WebGPU. Le lanceur `npm run test:presentation` a dépassé son délai de 180 secondes après le minage. Un autre essai a épuisé la mémoire D3D12 au rechargement. Le relevé du minage a passé les assertions d’origine, puis l’abattage a passé le même banc seul avec ses paramètres d’origine. Les deux relevés comptent zéro erreur navigateur et zéro occupation de roche. Les résultats se trouvent dans `tmp/test-runs/codex-queue-386-presentation-retry/` et `tmp/test-runs/codex-queue-386-presentation-chop/`.

## Coût

La prévisualisation de groupe partage la grille et l’allocateur et évite la seconde recherche individuelle. Vider une file sans travail numérique évite de parcourir les chantiers. À la sélection et à la réception d’un instantané complet, un parcours des colons repère les files sélectionnées. Seules ces files déclenchent la résolution de leurs cibles. Aucun nouveau passage par image. Le tracé réutilise le ruban GPU résident. Dans la capture, trois segments remplacent les six segments du trajet courant, dans le même appel de dessin. Une file visible quand le colon est à l’arrêt peut activer cet appel à elle seule.

## Limites

Les réservations immédiates et la navigation restent celles des fournisseurs Elsewhere. Une intention réserve ses cibles exclusives connues et revalide ses accès, quantités et places secondaires au démarrage. Un chemin devenu impraticable peut faire abandonner l’ordre concerné. Le tracé montre les cibles confirmées et utilise les ancrages de la scène 3D. Les désignations globales et les réglages restent des gestes immédiats.
