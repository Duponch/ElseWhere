# Pile de fenêtres et lettres à choix

## Fenêtres

L’interface conservait une seule page affichée. Les dialogues devaient mémoriser leur parent et reconstruire sa présentation au retour. Les pages natives disposent désormais de leur propre surface, de leurs régions de défilement et de leur focus. L’inspecteur, l’onglet principal et les dialogues se superposent dans cet ordre. Un clic remonte une fenêtre accessible dans sa couche. Une fiche d’information peut se fermer au clic extérieur. Échap traite une seule fenêtre et un dialogue absorbant protège celles derrière lui. La pause est calculée sur toute la pile. Les menus flottants gardent leur couche distincte.

Les règles ont été reprises depuis RimWorld Core 1.6.4871 rev590, notamment `WindowStack`, `Window`, `MainTabsRoot`, `Dialog_InfoCard`, `Dialog_Options` et `Dialog_Trade`. Les feuilles, commandes et proportions restent celles d’Elsewhere.

## Lettres

L’accueil historique et l’offre d’asile ont des boutons Accepter, Refuser et Décider plus tard. La réponse emprunte la commande existante de l’offre et vérifie son identité, sa carte et son échéance à l’envoi. Une acceptation, un refus, l’expiration ou le retrait de la carte retire l’enveloppe et conserve le résultat dans l’Historique. Le clic droit ne peut pas retirer une décision en attente. Les demandes commerciales et les pourparlers ouvrent le dossier correspondant dans Quêtes, comme les lettres liées à une quête dans Core. Le schéma 387 conserve ce lien. La migration valide le schéma 386 avant de changer uniquement son numéro. Les étapes 385 et 386 sont reprises de la branche principale.

Les choix se ferment par les boutons de la lettre, comme dans le dialogue Core. Le délai suit les calendriers d’offres existants. L’ouverture automatique au dernier tick reste à raccorder. Elle exige un arrêt du Worker à l’échéance et une transmission à l’interface avant la reprise. Une ouverture à la publication suivante pourrait arriver après l’expiration. La lettre présente sa date limite et la commande refuse toute réponse tardive. La rançon est hors périmètre, son incident étant inactif dans Elsewhere.

## Vérification et coût

Avant, Options occupait seule l’écran. Après, la capture de Les Éclaircies montre Options au-dessus du Menu et de l’inspecteur. Trois pressions sur Échap les ferment dans cet ordre. Les deux offres d’asile préparées à partir du même témoin ont suivi le producteur et les commandes du jeu. Maël a été accepté et Yanis refusé. Les deux issues ont été relues dans l’état adopté et les archives.

Les captures sont dans `tmp/ui-polish/before/` et `tmp/ui-polish/proof/`. Le typage complet, le build privé Vite et les 165 tests ciblés ont réussi. Les tests ont tourné par groupes de deux ou trois avec `--maxWorkers=1`. Le banc de vaisseau qui exige le schéma 298 est un échec déjà recensé. Deux assertions de décor hors lot ont également échoué lors du passage exploratoire.

La pile se compose sur mutation de l’interface ou sur publication. À l’arrêt, l’image GPU du HUD est réutilisée par le composite existant. Une capture devenue sale avec plusieurs fenêtres visibles comporte davantage de surfaces que celle d’une fenêtre seule. Les lettres ajoutent du travail au producteur et aux transitions de décision et d’expiration, sans parcours supplémentaire au macro-tick courant.

Sur Les Éclaircies à l’arrêt avec trois fenêtres, Chrome WebGPU a enregistré 594 compositions et trois recaptures du cache, avec deux appels de dessin par composition. La vérification d’une décision ou du retrait d’une carte consulte l’archive bornée au moment de la transition.

## Intégration sur 04612a79

Les étapes 384→385 pour les sols importés et 385→386 pour la file d’ordres ont été conservées à l’identique. Le sélecteur de la pile native transmet aussi Maj aux ordres du lot 386, au clic et à la confirmation clavier. Le test 386→387 compare toute la sauvegarde après migration et vérifie le rejet des champs de choix anticipés dans une sauvegarde 386.

Les groupes de migration, file d’ordres et fenêtres ont réussi 53 tests. Les suites d’import ont réussi 20 tests, dont le chargement des deux couches de sol, et en ont ignoré un. Deux assertions sur le rapport d’import attendent encore que le thrumbo soit une espèce absente.
