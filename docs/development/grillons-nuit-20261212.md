# Grillons de nuit du 12 décembre

Demande de Saf : remplacer tous les sons d'insectes de la nuit par son seul fichier `crickets.wav`, sans que le début ni la fin de la boucle se remarquent. Sans schéma.

**Dans le jeu.** La nuit ne joue plus qu'une boucle de 17,5 s tirée de `crickets.wav`. Le fond généré le 29 novembre et ses huit cris dispersés n'existent plus, ni les prises plus anciennes gardées en archive. Les heures, les biomes, l'effet de la température et celui de la hauteur de caméra ne changent pas. Chaque nuit entre dans la boucle à un endroit différent.

**La boucle.** Mis bout à bout, le fichier d'origine laissait un trou de 0,54 s entre le dernier et le premier cri, au lieu de 0,15 s environ.

- Les trois premiers cris coïncident avec les trois derniers quand la période vaut 17,519 s ; c'est elle qui est retenue.
- Le fond et les autres insectes passent de la fin au début par un fondu à puissance constante de 1,2 s.
- La bande des cris (3,9 à 5,8 kHz) est raccordée à part, en 50 ms, dans un silence entre deux cris : aucun cri n'est coupé ni doublé.
- Le bord du fichier tombe au milieu d'une pause naturelle de l'enregistrement, où seul reste le souffle.

**Mesures sur le MP3 décodé, joué deux fois de suite.** Autour du raccord, les cris se suivent à 0,36, 0,41 et 0,33 s (médiane de la boucle 0,38 s ; 5 à 95 % entre 0,30 et 0,50 s). Sur la fenêtre du fondu, le niveau global et les six bandes de fréquences restent dans l'étendue du reste de la boucle. Au bord du fichier, le niveau vaut −66,5 dB avant et −65,9 dB après, sans saut. Ce sont des calculs, pas une écoute : Saf juge le son.

**Niveau.** MP3 stéréo 128 kb/s, 281 ko, gain 0,15 : même sonie calculée que l'ancien fond sans ses cris (environ −39 LUFS avant le volume des effets). Réglable dans `/sounds-review.html`, en cherchant `ambient.night-insects`. Le bouton « Écouter l'ambiance nocturne » de cette page est retiré : il ne servait qu'à mélanger le fond et les cris.

**À savoir.** L'enregistrement contient trois claquements d'insecte plus forts que les autres (environ 10 dB). Ils sont conservés tels quels et reviennent toutes les 17,5 s.

Le calibrage est dans `scripts/audio/pcm-balance-1212.json`. Le fichier d'origine de Saf et le script de fabrication sont dans `tmp/audio-crickets-1212/` (hors du dépôt, à côté des originaux du 27 novembre dans `tmp/audio-insects-g1127/`) : à ne pas supprimer. Le journal des générations garde la trace des anciennes prises, dont les fichiers sont retirés. Typage et 186 tests audio et page des sons verts.

**Publication.** Commit `88d2bfa2b`, poussé sur `origin/main`, publié le 12 décembre au soir : déploiement `1af2a520`, à la place de `3484fa6f`. Contrôle des octets servis : 80 contrôles sans écart, et la boucle identique sur l'adresse principale et sur celle du déploiement.
