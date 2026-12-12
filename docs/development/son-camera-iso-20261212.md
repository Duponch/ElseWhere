# Sons en caméra isométrique, 12 décembre

Retour de Saf : en vue iso, les sons restent trop forts quand on s'éloigne ; ils doivent ne bien s'entendre que de près et près du centre de l'écran, et baisser dès qu'on s'en écarte. Sans schéma. La caméra en perspective ne change pas.

**Sons placés sur la carte** (travail, armes, animaux, portes, feux, machines, téléviseurs…). L'oreille virtuelle est au-dessus du centre de l'écran et monte avec le dézoom : zoom et écart au centre forment une seule distance. L'affaiblissement par la distance (`rolloffFactor`) passe de 1,6 à 2,6 en iso, soit environ 60 % de décibels perdus en plus partout. Niveaux calculés, 0 dB étant le plein volume :

| Hauteur visible | Au centre | À mi-chemin du bord haut | Au bord haut |
| --- | --- | --- | --- |
| 16 cases | 0 (0) | −2 (−1) | −10 (−6) |
| 34 cases (vue de départ) | −11 (−7) | −17 (−11) | −26 (−16) |
| 64 cases | −24 (−15) | −30 (−19) | −40 (−25) |

Entre parenthèses, l'ancien niveau.

**Ambiances sans position.** Elles n'ont pas de centre, seul le zoom compte. Les grillons suivent désormais la courbe d'altitude de Core (`Ambient_NightInsects_Standard`) : 95 % à 16 cases visibles, 53 % à 34, 10 % à 64, plus rien à partir de 76 (ils gardaient 63 % à cette hauteur). Le vent et le bruissement des feuilles s'éteignent entre 73 et 110 cases visibles, comme les vents de Core. La pluie ne change pas : Core la baisse à peine en altitude. Le niveau des ambiances est aussi recalculé plus souvent pendant un zoom rapproché, pour éviter des paliers.

**Écart voulu avec RimWorld.** Core baisse les sons placés plus doucement : plein volume jusqu'à 25 cases de la caméra, puis en ligne droite jusqu'au silence à 70. La baisse plus rapide est la demande de Saf.

Typage, 188 tests audio et page des sons, et les deux mesures du rendu Web Audio (`audio-spatial-v164`, `audio-spatial-v165`) verts. Le contrôle `audio-pain-v196` est adapté mais n'a pas été rejoué. Saf juge à l'oreille.

**Publication.** Commit `4213e4907`, poussé sur `origin/main`, publié le 12 décembre au soir : déploiement `9217167a`, à la place de `e5edca31`. Contrôle des octets servis : 80 contrôles sans écart.
