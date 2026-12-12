# MANIFEST-additions - AT-DESKTOP-2 (branche vibe/at-desktop-2)

Ajouts d'assets pour la tâche AT-DESKTOP-2. **Aucun asset inventé ou redessiné** :
les deux nouveaux fichiers sont des extraits natifs de `shell32.dll` de Windows XP,
les autres icônes utilisées sont des fichiers déjà présents dans le dépôt.
Tous sont servis en HTTP 200 depuis ce dépôt (test `tests.html`, boucle `deskServed`).

## Nouveaux fichiers ajoutés par AT-DESKTOP-2

| fichier | SHA-256 | dimensions | source exacte |
|---|---|---|---|
| `img/xp/xp-network-drive.png` | `7f571cb15db3b44719b5f4c778139bebe062991cc67cff6e84893664f167a171` | PNG 32x32, 8 bits, RGBA (colortype 6), non entrelacé, 1552 octets | `shell32.dll` Windows XP (PE32 " 4.10 ", 8 461 312 octets, SHA-256 `7c201e812138e2b9cbc2aa94e41d5573775d893b8104833a997acc79486d9a3a`), ressource **RT_GROUP_ICON n° 10** (" lecteur réseau " / montage réseau), frame natif **32 px 32 bpp** extrait sans redimensionnement |
| `img/xp/xp-shortcut-arrow.png` | `30b5da19ea04b97c44be3324b8383df8064d1211b49180f93a0178bbc19e193e` | PNG 32x32, 8 bits, RGBA (colortype 6), non entrelacé, 164 octets | idem, ressource **RT_GROUP_ICON n° 30** (flèche de raccourci, overlay), frame natif **32 px 32 bpp** ; le graphique occupe le coin bas-gauche du bitmap 32x32, comme le overlay XP |

Source A (dépôt) : `bartekl1/windows-ui-assets`, fichier
<https://raw.githubusercontent.com/bartekl1/windows-ui-assets/main/Icons/Windows%20XP/dll/shell32.dll>
(SHA-256 du DLL vérifié localement : `7c201e812138e2b9cbc2aa94e41d5573775d893b8104833a997acc79486d9a3a`,
copie de travail `C:/Users/elekt/AppData/Local/Temp/shell32_xp.dll`).
Extraction : script `pefile` (worktree de l'ancien worker, staging
`C:/Users/elekt/AppData/Local/Temp/xp-icons/_desktop2-work/extract.py`) ; ICO
intermédiaires reconstruits conservés dans
`C:/Users/elekt/AppData/Local/Temp/xp-icons/_desktop2-work/source/` :
`shell32_xp_icon10.ico` SHA-256 `b11583d69b93da1071964345c9399402558419f70ede6f6ee9465266384efa66`,
`shell32_xp_icon30.ico` SHA-256 `c2b9da2954942d515f2b01f2889ae9cdf84c48ce90ca832033e4800637230402`.
Récupération (salvage) depuis le worktree de l'ancien worker `08c1ef35` (mort sur
API 520) : `C:/Users/elekt/.vibe/worktrees/agent-profile-4f1d6eacbb27/tu-es-le-worker-d-imple/img/xp/`,
fichiers non commités copiés tels quels (SHA-256 identiques après copie).
Licence : binaire Microsoft, dépôt " unofficial collection " (pas de licence
explicite) ; même traitement que les 10 icônes du staging `xp-authentic/`
(voir `MANIFEST.md` de ce staging).

## Fichiers déjà dans le dépôt, utilisés par les nouvelles icônes bureau

| fichier | SHA-256 | rôle |
|---|---|---|
| `img/xp/xp-open-folder.png` | `7a7502886fbbb5eee09309c4d6fbfefd12c443c35ce316126d9f2dd6fd4df873` | dossier " Projets " (existant, staging xp-authentic, shell32.dll ressource 5) |
| `img/xp/xp-properties.png` | `3fb24eac378148067f7f1dcede0bec65bb76a5eb589c4278220d13f3c31bad15` | " Propriétés du projet " (existant, staging xp-authentic) |
| `img/xp/xp-file-pdf.png` | `3e437b9c0a06aaa412fba8018c8dfb3a53d797bd4ab0b106038772ae9269025e` | " Alexandre.Tostivint.pdf " (existant) |
| `img/icons/xp/linkedin.ico` | `19b079c09197fba68d021fa3ba394ec91703909ffd237efa3eb9a2bca13148ec` | icône bureau LinkedIn (ICO multi-frames, frame 32x32 32 bpp présent) |
| `img/icons/xp/mail.ico` | `65edad016e3ffd1689b18e9454748ac0cf0ac301cd9df8de9f82b489b60ee5c4` | icône bureau E-mail |
| `img/icons/xp/blog.ico` | `77be29cb4f5ecd04a3be2a97a8a2b1c5fe18c8314ff514af0f8173a09647c3e4` | icône bureau Blog |

## Vérifications effectuées

- Magic PNG `89 50 4E 47 0D 0A 1A 0A`, IHDR 32x32, bit depth 8, color type 6 (RGBA),
  pour les deux nouveaux fichiers (lecture d'en-tête + décodage complet des pixels).
- SHA-256 recalculés après copie dans ce worktree (valeurs ci-dessus).
- HTTP 200 pour chaque fichier served depuis la racine du dépôt
  (serveur de branche `python3 -m http.server 8766`, port dédié, 8765 reste sur main).

## Ajout amendement AT-PROJ-1 (branche vibe/at-proj-1-xp, 2026-12-05)

| fichier | SHA-256 | dimensions | source exacte |
|---|---|---|---|
| `img/xp/github-mark.png` | `74cf90ac2fe6624ab1056cacea11cf7ed4f8bef54bbb0e869638013bba45bc08` | PNG 32x32, 8 bits, RGBA (colortype 6), non entrelacé, 958 octets | GitHub Mark officiel (invertocat), servi tel quel par le CDN officiel de GitHub : <https://github.githubassets.com/favicons/favicon.png> (le SVG jumeau <https://github.githubassets.com/favicons/favicon.svg>, viewBox 32x32, confirme la marque). Téléchargé le 2026-12-05 sans redimensionnement ni retouche ; SHA-256 identique après copie dans ce worktree. |

Rôle : icône bureau " Projets " (`#desk-projets`) et icône de la barre de titre de la fenêtre Explorateur `#proj-win` dans `index.html`. Aucun asset inventé ni dessiné : le fichier est l'actif officiel de github.githubassets.com, copié octet pour octet. Servi en HTTP 200 depuis la racine de ce dépôt (assertion `markOk` du test `projects_cards` dans `tests.html`, fetch direct sur `img/xp/github-mark.png`). Licence : marque GitHub servie publiquement par son CDN (charte sur <https://github.com/logos>).

## Ajout AT-TRASH-1 (branche vibe/at-trash-1, 2026-12-06)

| fichier | SHA-256 | dimensions | source exacte |
|---|---|---|---|
| `img/xp/xp-trash.png` | `66dd6674b93735e59f125ef997b3cdffb2f6ca6dfe1345d416788c62a8c84c8c` | PNG 32x32, 8 bits, RGBA (colortype 6), non entrelacé, 1801 octets | `shell32.dll` Windows XP (PE32, 8 461 312 octets, SHA-256 `7c201e812138e2b9cbc2aa94e41d5573775d893b8104833a997acc79486d9a3a`), ressource **RT_GROUP_ICON n° 32** (Corbeille vide / Recycle Bin empty ; la n° 33 est la corbeille pleine, non utilisée), frame natif **32 px 32 bpp** = **RT_ICON n° 265** (4264 octets bruts, SHA-256 `9fb9498cdbfb5d23138324c9c4aa60b970a92788038ff3ac403696f82ef53e8d`), extrait sans redimensionnement |

Source A (dépôt) : `bartekl1/windows-ui-assets`, fichier
<https://raw.githubusercontent.com/bartekl1/windows-ui-assets/main/Icons/Windows%20XP/dll/shell32.dll>
(SHA-256 du DLL vérifié localement : `7c201e812138e2b9cbc2aa94e41d5573775d893b8104833a997acc79486d9a3a`,
copie de travail `C:/Users/elekt/AppData/Local/Temp/shell32_xp.dll`).
Extraction : script `pefile` (staging
`C:/Users/elekt/AppData/Local/Temp/xp-icons/_trash1-work/extract_trash.py`) ; ICO
intermédiaire reconstruit conservé dans
`C:/Users/elekt/AppData/Local/Temp/xp-icons/_trash1-work/source/shell32_xp_icon32.ico`
SHA-256 `2638f1d446008945bf53a9583ecf94118e70482993b7c3c5eeb7d9e1a6df7c19`.
Identification de la ressource : planche de contact des RT_GROUP_ICON 25 à 45
(`_trash1-work/sheet-25-45.png`) plus rendu x8 des frames 32 px des n° 31/32/33
(`_trash1-work/verify-31-33.png`) : n° 31 sans frame 32 bpp, n° 32 = corbeille
vide (icône de bureau XP par défaut), n° 33 = corbeille pleine.

Rôle : icône fixe en bas à droite du bureau (`#desk-trash`, hors de la grille
`#desk`, position `fixed`), visible dans tous les thèmes, libellé
" Corbeille " / " Recycle Bin " ; masquée proprement sous 600 px. Servi en
HTTP 200 depuis la racine du dépôt (assertions du test `chrome_and_removals`
dans `tests.html`, fetch direct sur `img/xp/xp-trash.png`). Licence : binaire
Microsoft, même traitement que les extraits shell32.dll ci-dessus.

## Ajout XP-ICONS-1 (branche vibe/add-xp-icons-menu, 2026-12-12)

Trois PNG 32x32 pour les trois rangées du menu contextuel qui portaient encore
un `.xp-ico` vide : Affichage épuré, Aide et À propos. Un seul est un extrait
binaire, les deux autres sont dessinés et signalés comme tels.

| fichier | SHA-256 | dimensions | source exacte |
|---|---|---|---|
| `img/xp/xp-about.png` | `af252ddec10b9951f313299d2842ec7622844846c64826aabaaf720dcf147686` | PNG 32x32, 8 bits, RGBA (colortype 6), non entrelacé, 2449 octets | `shell32.dll` Windows XP (PE32, 8 461 312 octets, SHA-256 `7c201e812138e2b9cbc2aa94e41d5573775d893b8104833a997acc79486d9a3a`), ressource **RT_GROUP_ICON n° 24** (badge d'information du shell : disque bleu, i blanc), frame natif **32 px 32 bpp** = **RT_ICON n° 207** (4264 octets bruts, SHA-256 `589fc89db0292b9b`), extrait sans redimensionnement |
| `img/xp/xp-help.png` | `972226bb1daeea70c0a18daf6a387a4164f56cdbe45f960a6b2e8f60db7dc515` | PNG 32x32, 8 bits, RGBA (colortype 6), non entrelacé, 2911 octets | dessiné, aucun source binaire : pastille Luna (liseré blanc, dégradé bleu radial, reflet bas, liseré haut) et point d'interrogation blanc en `tahomabd.ttf` 21 px avec ombre bleue, rendu sur un canevas 256 px (facteur 8) puis réduit en 32 px en LANCZOS |
| `img/xp/xp-reading.png` | `b6f41954340a79420c76cda18af47a2b292a4b85faec2c5e47e9422274d823c2` | PNG 32x32, 8 bits, RGBA (colortype 6), non entrelacé, 1771 octets | dessiné, aucun source binaire : livre ouvert, couverture bleu Luna (32,62,122), pages crème, pli central, quatre lignes de texte par page, ruban doré, même canevas 256 px réduit en 32 px en LANCZOS |

Provenance `xp-about.png`, source A (dépôt) : `bartekl1/windows-ui-assets`,
<https://raw.githubusercontent.com/bartekl1/windows-ui-assets/main/Icons/Windows%20XP/dll/shell32.dll>,
même DLL que `xp-open-folder.png` et `xp-properties.png` (copie de travail
`C:/Users/elekt/AppData/Local/Temp/shell32_xp.dll`, SHA-256 `7c201e81...`
revérifié le 2026-12-12). Extraction : `pefile`, script
`C:/Users/elekt/AppData/Local/Temp/xpicons-work/extract_all.py`, qui parcourt
les `RT_GROUP_ICON` du DLL, garde le frame 32 x 32 32 bpp de chacun et écrit un
PNG par identifiant de groupe (`frames/%05d.png`) : **150 groupes** du DLL ont
un frame 32 px 32 bpp, donc 150 fichiers. `frames/00024.png` est celui du
groupe 24, identique pixel pour pixel à `frames/00263.png` (le groupe 263
réutilise la même image, son frame est `RT_ICON 968`) ; le fichier commité est
ce frame, réencodé en PNG (2449 octets contre 2468 pour `frames/00024.png`) mais
identique pixel pour pixel.

Provenance `xp-help.png` et `xp-reading.png` : aucun asset correspondant n'a été
trouvé dans le DLL. Aucun des 150 frames 32 px extraits ne montre de point
d'interrogation ni de livre ouvert (planches de contrôle `sheet00.png` à
`sheet03.png` et `candidates.png` du même staging), donc les deux fichiers sont
dessinés par
`C:/Users/elekt/AppData/Local/Temp/xpicons-work/make_icons.py` (Pillow, suréchantillonnage
x8 puis LANCZOS), dans la palette Luna ; `out32/xp-help.png` et
`out32/xp-reading.png` sont identiques pixel pour pixel aux fichiers commités.
Le même script sait aussi dessiner une pastille À propos
(`out32/xp-about.png`) : elle n'est pas utilisée, l'extrait du DLL a la
priorité sur le dessin quand une ressource réelle existe.

Vérifications : magic PNG et IHDR 32x32 8 bits colortype 6 sur les trois
fichiers, SHA-256 recalculés ici (valeurs du tableau), comparaison pixel à pixel
avec `frames/00024.png` et avec `out32/`, HTTP 200 pour chaque fichier servi
depuis la racine du dépôt (garde `icoPainted` et `icoMap` de `tests.html`).
Licence : binaire Microsoft pour `xp-about.png`, même traitement que les
extraits shell32.dll ci-dessus ; `xp-help.png` et `xp-reading.png` sont des
dessins originaux de ce dépôt.
