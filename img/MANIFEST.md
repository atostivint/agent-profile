# MANIFEST - assets servis par le depot

## img/mandriva-wallpaper.png (theme "Mandriva KDE 3.5", data-theme="kde3")

- Fichier : `img/mandriva-wallpaper.png`, PNG 1920x1200, 1 001 447 octets.
- SHA-256 : `1d0bf23ac6ac5dc2278e1ac23e4bee8000089446b236647983271d732398ee01`
- Source exacte : extrait tel quel (aucun redimensionnement, aucune retouche) du RPM
  officiel Mandriva `mandriva-theme-1.1.5-1mdv2007.0.noarch.rpm`
  (SHA-256 du RPM : `4e63d36bb66e5bd84d26f97d9966beeb8ddf04f2dc50e481508406e55ddbe1e9`),
  chemin interne `/usr/share/mdk/backgrounds/Mandriva-1920x1200.png`.
- URL de telechargement du RPM (miroir officiel Mandriva, archive `official/2007.0`) :
  `http://ftp.twaren.net/Linux/Mandrake/official/2007.0/i586/media/main/release/mandriva-theme-1.1.5-1mdv2007.0.noarch.rpm`
- C'est le fond d'ecran bleu officiel Mandriva Linux (logo etoile + "Mandriva Linux"),
  identique a celui de la capture de reference KDE 3.5.0 fournie par l'utilisateur
  le 2026-12-05 ~22:10.
- Servi en HTTP 200 depuis ce depot (assertion `tests.html`).
- Aucun asset invente ou redessine : copie binaire exacte du fichier du RPM.

## img/xp/xp-shield.png (barre d'information IE XP, AT-NOTICE-1)

- Fichier : `img/xp/xp-shield.png`, PNG 16x16, 8 bits, RGBA (colortype 6), non entrelace,
  687 octets, 169 couleurs.
- SHA-256 : `cd8d6857ca5258f2eabbb19cca59b1411f05a5ba5a58d0e190c64e1a80929ce0`
- Source exacte : `xpsp2res.dll` de Windows XP Service Pack 3 (PE32 i386, 2 897 920 octets,
  FileVersion `5.1.2600.5512 (xpsp.080413-2113)`, InternalName `xpsp2res.dll`,
  SHA-256 `dea7c556ba9c91e056e6035e77a793a77e428d493518d1c6f796b003d4f07305`,
  SHA-1 `55401355585fac03b5d6991af85abf8db8fc9042`), ressource **RT_GROUP_ICON n 6105**
  (le bouclier Windows Security a quatre quartiers que la barre d'information et le
  Centre de securite de XP affichent), frame natif **16 px 32 bpp** extrait sans
  redimensionnement ni retouche (blob RT_ICON brut : nid 191, 1128 octets,
  SHA-256 `dfeb749c58f442fafd83b8ccc9340cbc96b41b5b33f7ef6b7a8d28580fe723ad`).
- Provenance du binaire : image ISO officielle Microsoft
  `en_windows_xp_professional_with_service_pack_3_x86_cd_x14-80428.iso`
  (617 756 672 octets), archive
  <https://archive.org/download/en_windows_xp_professional_with_service_pack_3_x86_cd_x14-80428_202006/en_windows_xp_professional_with_service_pack_3_x86_cd_x14-80428.iso>,
  fichier interne `/I386/XPSP2RES.DL_` (468 745 octets, SHA-256
  `4a1abe0a5d7f96fc571ad4e663a4e2b0358504b3c560cb725c12b7456371bf1b`), decompresse
  avec 7-Zip 24 (`7z e XPSP2RES.DL_ xpsp2res.dll`).
- Methode : lecture de l'ISO par requetes HTTP Range (script de staging
  `C:/Users/elekt/AppData/Local/Temp/xp-icons/_notice1-work/fetchdl.py`, pycdlib), puis
  extraction de la ressource par `pefile` (`xpshield.py` du meme staging). Aucun
  telechargement de DLL de tiers, aucun asset redessine.
- Role : icone de `#ie-infobar` dans `index.html` (barre d'information jaune pale
  `#ffffe1` sous la barre d'adresse). Servi en HTTP 200 depuis ce depot (assertion
  `barServed` du test `chrome_and_removals` dans `tests.html`, fetch direct sur
  `img/xp/xp-shield.png`, 16x16 verifie sur `naturalWidth`/`naturalHeight`).
- Licence : binaire Microsoft, meme traitement que les autres assets XP du depot
  (`img/xp/MANIFEST-additions.md`) : ressource d'epoque citee, jamais un dessin.

## img/kde3/ (icones Crystal SVG KDE 3.5, theme "Mandriva KDE 3.5", data-theme="kde3")

Tous les fichiers ci-dessous sont des copies binaires exactes (aucun redimensionnement,
aucune conversion, aucune retouche) extraites des archives sources officielles Debian.
`git ls-files` ne les versionne pas encore : ce sont des ajouts de la vague AT-KDE3-3.

### Archives sources

- `kdelibs_3.5.10.dfsg.1.orig.tar.gz`, 18 639 393 octets,
  SHA-256 `09119022c615547284beaa262ccc06fc9328f1dc66ebd030ab97d66819eb9f0d`,
  <http://archive.debian.org/debian/pool/main/k/kdelibs/kdelibs_3.5.10.dfsg.1.orig.tar.gz>
  (HTTP 200, `Content-Length: 18639393` verifie le 2026-12-06).
- `kdebase_3.5.9.dfsg.1.orig.tar.gz`, 27 978 023 octets,
  SHA-256 `4f62df13ac747a4e41ec34ef424611e388068b2b559b1a146308e58e5907d923`,
  <http://archive.debian.org/debian/pool/main/k/kdebase/kdebase_3.5.9.dfsg.1.orig.tar.gz>
  (HTTP 200, `Content-Length: 27978023` verifie le 2026-12-06).

### Icones d'action Crystal SVG (kdelibs, prefixe interne `kdelibs-3.5.10/pics/crystalsvg/`)

| fichier local | taille | SHA-256 | chemin interne |
| --- | --- | --- | --- |
| `cr22-action-back.png` | 1 348 | `89b377b003528688060d7896a2ee508dfb678af37be1d58e8d99fbe4973732ea` | `cr22-action-back.png` |
| `cr22-action-forward.png` | 1 311 | `b597594d50c820d04f645b8ce337eb6b051bc127567d7bb8a4d2b01df8ff7f20` | `cr22-action-forward.png` |
| `cr22-action-reload.png` | 1 420 | `82bd99f203f07cab9078f21f5d989a90eb77ed095edd5d24591d7a9120248fb8` | `cr22-action-reload.png` |
| `cr22-action-stop.png` | 1 330 | `fc02e8ba1bd7f696605306a787c5944210fa2101eb4cfe367786158dfee77ff5` | `cr22-action-stop.png` |
| `cr22-action-gohome.png` | 1 340 | `c0ff3ad80798d565810b08a3745244974fc0afe624a8773da20b8aebcbe0a7ec` | `cr22-action-gohome.png` |
| `cr22-action-goto.png` | 896 | `44f175592fd7240c46e17cb8d341faf392f95da0e8169bcbca9d2ead02636a44` | `cr22-action-goto.png` |
| `cr22-action-up.png` | 1 320 | `da6d9ce9fbe0ae5bf31168a4579964470c5cdeb706635ef377943a92dd5622d3` | `cr22-action-up.png` |
| `cr22-action-history.png` | 1 515 | `f5bc726453581404318e03a4944261a6bf3fc509fdaa960c8d13b0765920d2e4` | `cr22-action-history.png` |
| `cr22-action-bookmark.png` | 996 | `bb8f68f67b952c863c193c7e61ae56976aae0230898daac0545f7825e628a3a2` | `cr22-action-bookmark.png` |
| `cr22-action-find.png` | 1 278 | `a89b6981860234bc3bd71ff9e2d996b9ea1590b62249f99e9a853c47e4efd47b` | `cr22-action-find.png` |
| `cr22-action-fileprint.png` | 1 003 | `998caaf3654dd90e370e9a96d3faf2fad786f33ef82e3bb36ac2f011555cc292` | `cr22-action-fileprint.png` |
| `cr22-action-view_detailed.png` | 697 | `91b2a5b94e399c28807a42648beeaee405f76e0f0039aeb68927bf1988ffe0b5` | `cr22-action-view_detailed.png` |
| `cr16-action-editclear.png` | 277 | `4933a558f18d94b5a1a19ca32e8a10f34f0797bfbd0122ae0bb098bc85a9a09b` | `cr16-action-editclear.png` |
| `cr16-action-info.png` | 936 | `80190fd580ba2d15686065dededfefad0abb4888c5bea72969c7deb9877535b4` | `cr16-action-info.png` |
| `cr32-action-mail_generic.png` | 1 012 | `b49ce7b8e13197955efd8ed74fd9ef78855e8d9e437606d3ba172e53f51c1703` | `cr32-action-mail_generic.png` |

Note : `cr22-action-history.png` existe aussi dans `kdelibs-3.5.10/kdeprint/pics/`, avec
la meme somme SHA-256. Le fichier local provient de `pics/crystalsvg/` (chemin du theme
Crystal), les deux copies etant binairement identiques.

### Icone d'information Crystal SVG (AT-KDE3-NOTICE-1)

- Fichier : `img/kde3/cr16-action-info.png`, PNG 16x16, RGBA (colortype 6),
  936 octets, non entrelace, commentaire interne `Created with The GIMP`.
- SHA-256 : `80190fd580ba2d15686065dededfefad0abb4888c5bea72969c7deb9877535b4`
- Source exacte : `kdelibs_3.5.10.dfsg.1.orig.tar.gz`, archive officielle Debian
  <http://archive.debian.org/debian/pool/main/k/kdelibs/kdelibs_3.5.10.dfsg.1.orig.tar.gz>
  (SHA-256 de l'archive ci-dessus : `09119022c615547284beaa262ccc06fc9328f1dc66ebd030ab97d66819eb9f0d`),
  chemin interne `kdelibs-3.5.10/pics/crystalsvg/cr16-action-info.png`.
- Copie binaire exacte : aucun redimensionnement, aucune conversion, aucune retouche.
  La variante 32x32 `cr32-action-messagebox_info.png` de la meme archive (2 362 octets,
  SHA-256 `bb26008426310e35d5901002788d00f6ebc7fad3c67d32cd7e6ab3b9dd622333`)
  n'est pas retenue : reduite a 16 px elle delave le globe et laisse un halo clair,
  alors que la version 16 px native est nette a la taille exacte du slot.
- Role : icone de `#ie-infobar` en theme `data-theme="kde3"` uniquement, a la place
  du bouclier Windows de `img/xp/xp-shield.png` (globe Crystal bleu et `i` blanc,
  l'icone d'information de Konqueror 3.5). Servi en HTTP 200 depuis ce depot
  (assertion `barKdeIcoOk` du test `chrome_and_removals` dans `tests.html`).
- Licence : `img/kde3/LICENSE.crystalsvg`, comme les autres icones Crystal ci-dessus.

### Dossiers Crystal SVG (kdelibs, prefixe interne `kdelibs-3.5.10/pics/crystalsvg/`)

| fichier local | taille | SHA-256 | chemin interne |
| --- | --- | --- | --- |
| `cr16-filesys-folder.png` | 594 | `c5e248aa26d1e5476726e870de0707600d467db378d4942a00a3485dbc29ccbd` | `cr16-filesys-folder.png` |
| `cr22-filesys-folder.png` | 1 380 | `6f48eaee54341d219c2fed1064edd8214118109a49386c7b9859e912ec8be944` | `cr22-filesys-folder.png` |
| `cr32-filesys-folder.png` | 2 403 | `07ff10dd28d9183a5fa7dfa5b6bbe5128f7808039d12dbdbec9aa75301f291a5` | `cr32-filesys-folder.png` |

### Icones d'application Konqueror / kfm (kdebase, prefixe interne `kdebase-3.5.9.dfsg.1/konqueror/pics/`)

| fichier local | taille | SHA-256 | chemin interne |
| --- | --- | --- | --- |
| `hi16-app-konqueror.png` | 959 | `c6fc5587ad3172165d34168233d02eaa532a5de80d02fa104609fa634461f727` | `hi16-app-konqueror.png` |
| `hi32-app-konqueror.png` | 2 680 | `2503bb9e245ae2a68d41f376e24019a22bccf426fed02077b3eb4dbf69cf77ed` | `hi32-app-konqueror.png` |
| `hi16-app-kfm.png` | 995 | `4a06266894df96fcf97200de19222d5ba31bf9e3314636d8d39f0b8708177340` | `hi16-app-kfm.png` |

- Role : theme `data-theme="kde3"` uniquement. `cr22-action-*` remplace les icones de
  barre d'outils Konqueror (precedent, suivant, recharger, arreter, maison, aller a,
  remonter, historique, signets, rechercher, imprimer), `cr22-action-view_detailed` la
  vue detaillee du gestionnaire de fichiers, `cr16-action-editclear` le bouton d'effacement
  de la barre d'adresse, `cr16-action-info` l'icone d'information de la barre `#ie-infobar`,
  les `filesys-folder` les dossiers de la fenetre Projets /
  Explorateur, `hi16/hi32-app-konqueror` le titre de fenetre et l'entree du panneau, et
  `hi16-app-kfm` la fenetre de gestion de fichiers. Les deux themes XP restent inchanges.
- Licence : `img/kde3/LICENSE.crystalsvg` (1982 octets, SHA-256
  `2aea376ec71aa933b37e208aac2bb06d6bbcfc42367e95657aa2f67d2c6636cc`), extrait tel quel
  de `kdelibs-3.5.10/pics/LICENSE.crystalsvg`. Auteurs KDE, LGPL 2.1 avec l'add-on
  explicite couvrant l'artwork. Servis en HTTP 200 depuis ce depot.

### Icones Crystal SVG du bureau, de la zone de notification et de la page stats (AT-THEME-ICONS-AUDIT-1)

Neuf fichiers ajoutes par l'audit des icones des quatre themes. L'audit a rendu les
trois pages dans chaque theme et releve les images reellement peintes : en
`data-theme="kde3"` quinze emplacements affichaient encore un bitmap Windows ou un
`.ico` du dossier XP, soit les six vignettes du bureau qui n'etaient pas encore
traitees (Proprietes, agent-profile, CV, LinkedIn, Blog, Corbeille), les sept fleches
de raccourci du bureau, le bouton de zone de notification et la rangee disque de
`stats.html`. La corbeille Luna de `#desk-trash` et la surcouche de raccourci
shell32 en faisaient partie. Chacun est remplace par le fichier Crystal SVG KDE 3.5
de meme taille, copie binaire exacte (aucun redimensionnement, aucune conversion,
aucun dessin).

Archive source commune (archive officielle Debian, HTTP 200 verifie le 2026-12-07) :
`kdelibs_3.5.10.dfsg.1.orig.tar.gz`, 18 639 393 octets, SHA-256
`09119022c615547284beaa262ccc06fc9328f1dc66ebd030ab97d66819eb9f0d`,
<http://archive.debian.org/debian/pool/main/k/kdelibs/kdelibs_3.5.10.dfsg.1.orig.tar.gz>.
Prefixe interne de tous les fichiers : `kdelibs-3.5.10/pics/crystalsvg/`.

| fichier local | taille | SHA-256 | chemin interne | role affiche |
| --- | --- | --- | --- | --- |
| `cr32-filesys-trashcan_empty.png` | 1 715 | `3f6ce28e5567999524199bff0808a48d0a0b63d37915ff1c900f31a21a969f94` | `cr32-filesys-trashcan_empty.png` | corbeille `#desk-trash` (remplace la corbeille Windows `img/xp/xp-trash.png`) |
| `cr32-action-configure.png` | 1 839 | `cb32d8a1812d58b2768ef3c163bdff287f2e895ccef225e438da6402bffc92b1` | `cr32-action-configure.png` | raccourci `#desk-props` (remplace `img/xp/xp-properties.png`) |
| `cr32-filesys-www.png` | 2 230 | `bb7481eb32e1dd9513f9a954bf09306bcb686c80e062bdede259fecf0ee287f3` | `cr32-filesys-www.png` | raccourci `#desk-repo` (remplace `img/xp/xp-vscode.png`) |
| `cr32-mime-pdf.png` | 1 943 | `6a6ed16932043ed437f7cf8e2e1a3d9d62f8a5e01f39541635cbd7fccb2c6603` | `cr32-mime-pdf.png` | raccourci `#desk-cv` (remplace `img/xp/xp-file-pdf.png`) |
| `cr32-action-identity.png` | 2 510 | `566d5b70275912585268dfdad62e8ba57994850dedac3ce3d17cbdc8a5dddba7` | `cr32-action-identity.png` | raccourci `#desk-linkedin` (remplace `img/icons/xp/linkedin.ico`) |
| `cr32-mime-html.png` | 2 444 | `b71d48ca4382c67f1fff5d1426d139027faf64945a05103540047e2f4ea3efde` | `cr32-mime-html.png` | raccourci `#desk-blog` (remplace `img/icons/xp/blog.ico`) |
| `cr32-filesys-link_overlay.png` | 370 | `20bcd70a7c3d7394bacf66cd7d48a83a3e3debf2a03ff388f8f3420647899b96` | `cr32-filesys-link_overlay.png` | fleche de raccourci `.desk-arrow` des sept vignettes (remplace la surcouche shell32 `img/xp/xp-shortcut-arrow.png`) |
| `cr16-action-mail_generic.png` | 552 | `f99bc26e62db08d25902ee96e31b2b5121a3a29a12f07487ffeb6f3ba1d4ed80` | `cr16-action-mail_generic.png` | bouton de zone de notification `#tb-crisp` (remplace `img/xp/xp-tool-contact.png`) |
| `cr32-filesys-network.png` | 2 350 | `6e9607a0a95ce6b233c3f684826b344db8e7ae9d11cbf6a51cc4e4e223506be2` | `cr32-filesys-network.png` | rangee disque de `stats.html`, `.disk-ico` (remplace `img/xp/xp-network-drive.png`) |

- Role : `css/theme-kde3.css`, bloc `AT-THEME-ICONS-AUDIT-1`. Chaque remplacement est
  une regle `content: url("../img/kde3/...")` sur l'element existant, la technique deja
  utilisee par le theme : l'attribut `src`, la boite de 32 px, la surcouche de raccourci,
  le glisser-deposer et le DOM restent ceux que la suite `tests.html` mesure, seuls les
  pixels affiches changent. Les deux themes XP gardent leurs bitmaps Luna, et le theme
  Noel ses huit Twemoji.
- Pourquoi deux icones web differentes : `cr32-filesys-www` (page web) pour le depot
  GitHub, `cr32-mime-html` (document HTML) pour l'article de blog, afin que les deux
  raccourcis restent distincts a 32 px.
- `cr32-filesys-trashcan_full.png`, la corbeille pleine, existe dans la meme archive
  (1 865 octets, SHA-256
  `4f2a4fca6be3aac2c23cb12e0dc2a20d876634a55ce46180bc0b2ec893b7cfb8`) et n'est pas
  ajoutee : l'icone du bureau ne change jamais d'etat dans la page, la fenetre Corbeille
  listant quatre fichiers sans que `#desk-trash` passe en version pleine. L'asset serait
  telecharge et jamais servi ; il entrera le jour ou l'icone suivra l'etat de la
  corbeille, avec la regle CSS correspondante.
- Le drapeau de `#desk-lang` reste hors de cette liste : les deux `.ico` de
  `img/icons/xp/` sont des drapeaux Wikimedia rasterises (voir
  `img/icons/xp/MANIFEST-additions.md`), pas des ressources Windows. En KDE 3.5 la
  regle `content` sert directement les SVG Wikimedia du depot (`img/flags/us.svg`,
  `img/flags/fr.svg`), choisis sur le `src` que le script de langue ecrit, donc aucun
  fichier nouveau n'est necessaire.
- Licence : `img/kde3/LICENSE.crystalsvg`, comme les autres icones Crystal du dossier.
- Verification : les neuf fichiers sont servis en HTTP 200 depuis ce depot (serveur
  local, `curl -o /dev/null -w '%{http_code}'` sur chaque chemin, 2026-12-07), et
  l'audit rejoue apres la bascule CSS ne releve plus aucune reference `img/xp/` ni
  `img/icons/xp/` dans le rendu `data-theme="kde3"` des trois pages.

## img/xp/xp-mail.png, img/xp/xp-folder.png, img/xp/xp-vscode.png (AT-DESK-ICONS-1, bureau XP)

Trois PNG 32x32, 8 bits, RGBA (colortype 6), non entrelaces, servis en HTTP 200
depuis ce depot et branches tels quels dans `index.html` (aucun redimensionnement,
aucune retouche, aucun dessin).

| fichier local | taille | SHA-256 | role dans index.html |
| --- | --- | --- | --- |
| `img/xp/xp-mail.png` | 2 016 | `034a4c2df83f0b0a2759f261b10e35585e2ff558b375fcfd384257d95f9fe303` | raccourci Email `#desk-mail` (vraie enveloppe, remplace l'ancien mail.ico) |
| `img/xp/xp-folder.png` | 1 287 | `8db84adcd8a14f0a0280ef95d4d27c0c0c700c7fa7ca97c8f1c9c5cbc039e5b4` | raccourci Projets `#desk-projets` (vrai dossier, remplace github-mark.png : ca ouvre Explorer / Konqueror, pas GitHub) |
| `img/xp/xp-vscode.png` | 1 078 | `31e7623c20edbcc5e3e2fd03f51a7d57ab2be94dbfa520e2d9711351e9963e3b` | raccourci agent-profile `#desk-repo` (icone Visual Studio Code, remplace le disque reseau) |

- Sources exactes :
  - `xp-mail.png` et `xp-folder.png` : icones 32 px extraites de
    <https://raw.githubusercontent.com/bartekl1/windows-ui-assets/main/Icons/Windows%20XP/dll/shell32.dll>
    (ressources de shell32.dll, Windows XP).
  - `xp-vscode.png` : <https://code.visualstudio.com/favicon.ico>, l'icone
    officielle Visual Studio Code, ramenee en 32x32 RGBA.
- `img/kde3/cr32-action-mail_generic.png` (1 012 octets, SHA-256
  `b49ce7b8e13197955efd8ed74fd9ef78855e8d9e437606d3ba172e53f51c1703`) est la quatrieme
  image de cette vague : copie binaire exacte de
  `kdelibs-3.5.10/pics/crystalsvg/cr32-action-mail_generic.png`, archive
  <https://archive.debian.org/debian/pool/main/k/kdelibs/kdelibs_3.5.10.dfsg.1.orig.tar.gz>
  (SHA-256 de l'archive voir section img/kde3/ ci-dessus). Role : raccourci Email
  en theme `data-theme="kde3"`, echange par CSS dans css/theme-kde3.css.
- Declinaisons KDE 3.5 (css/theme-kde3.css) : le raccourci Projets garde
  `cr32-filesys-folder.png` (regle existante) et le raccourci Email recoit
  `cr32-action-mail_generic.png`. Les themes XP et XP dark gardent les trois PNG
  ci-dessus. Assertions `tests.html` (`layout_and_window`, `chrome_and_removals`,
  `projects_cards`) : src, HTTP 200 et swap CSS verifies.

## img/xmas/ (icones de Noel, theme "Noel", data-theme="xmas", AT-THEME-XMAS-2)

Huit SVG Twemoji 14.0.2, copies binaires exactes (aucune retouche, aucun
redimensionnement, aucune conversion, aucun dessin) des graphiques publics du
projet Twemoji, version epinglee `v14.0.2` pour que l'URL et le SHA-256 restent
reproductibles. Ils remplacent, en theme Noel uniquement, les bitmaps XP des
raccourcis du bureau, par la meme technique `content` que les icones Crystal du
theme Mandriva KDE 3.5 (voir `css/theme-kde3.css`). Le libelle de chaque
raccourci ne change pas : le bureau dit toujours ce que l'icone ouvre.

URL de base des huit fichiers :
<https://raw.githubusercontent.com/twitter/twemoji/v14.0.2/assets/svg/>

| fichier local | octets | SHA-256 | code source Twemoji | raccourci |
| --- | --- | --- | --- | --- |
| `twemoji-1f384-tree.svg` | 2 576 | `70f3677bc5e73d869cd121b1acfd958ea3e77de5b3c62fc0d31fe3a99c8ddeff` | `1f384.svg` sapin de Noel | `#desk-projets` (Projets) |
| `twemoji-2b50-star.svg` | 554 | `2bf5907894a70b877089c24817fcc65db655cfed28840aa16c8f3810cd412620` | `2b50.svg` etoile | `#desk-props` (Proprietes du projet) |
| `twemoji-1f381-gift.svg` | 656 | `05a6562177e8e5f89852e08f7bbd6b62597b35d70c92238fcab4d6674ec76048` | `1f381.svg` cadeau emballe | `#desk-repo` (agent-profile) |
| `twemoji-1f385-santa.svg` | 1 433 | `ed180bd3bcb03bf405e15037f26b31b114dd5e50f48bc756c2b270cb851a1788` | `1f385.svg` pere Noel | `#desk-cv` (CV PDF) |
| `twemoji-1f98c-reindeer.svg` | 2 220 | `eddcd2e43a46c652103e0df0fcb57a9be561e7c8cc5c7468ff643fe0ad397f75` | `1f98c.svg` renne | `#desk-linkedin` (LinkedIn) |
| `twemoji-1f514-bell.svg` | 314 | `5f70fb8150f0a1f184b40f86d012db040d229056b9b0d8c681f08987cb124e5f` | `1f514.svg` cloche | `#desk-mail` (Email) |
| `twemoji-1f56f-candle.svg` | 935 | `64ee251227c0023a7b0ebcbc9b12378f2953648a17139b8dd0286f2d7753f31b` | `1f56f.svg` bougie | `#desk-blog` (Blog) |
| `twemoji-26c4-snowman.svg` | 1 833 | `e23687915ffe9e0717049ee1c492faaf48d043f38c804edb5593e094dddea16b` | `26c4.svg` bonhomme de neige | `#desk-trash` (Corbeille) |

- Role : `css/desktop-icons.css`, bloc `html[data-theme="xmas"]`, une regle
  `content: url("../img/xmas/...")` par raccourci. Les deux themes XP et KDE 3.5
  ne changent pas, et la bascule de langue non plus : le drapeau de `#desk-lang`
  garde son bitmap de langue, puisque l'icone annonce la langue vers laquelle le
  clic mene.
- Les huit fichiers sont servis en HTTP 200 depuis ce depot (fetch direct sur les
  huit chemins releve le 2026-12-06). La suite `tests.html` de cette vague ne
  couvre pas encore ces fichiers : elle verifie le src des bitmaps XP, que le
  basculement CSS ne change pas, et la geometrie 32 px de l'image, que la regle
  `content` conserve.
- Verification des sources : les huit URL `.../v14.0.2/assets/svg/<code>.svg`
  repondent HTTP 200 (releve du 2026-12-06), et les SHA-256 ci-dessus sont ceux
  des fichiers du depot, calcules sur les octets servis.
- Licence : `img/xmas/LICENSE-twemoji-graphics.txt` (18 524 octets, SHA-256
  `8ae9438818c26e4873b91d8c6ad620526c011e27e125677f13031eda903f007c`), copie
  exacte de <https://raw.githubusercontent.com/twitter/twemoji/v14.0.2/LICENSE-GRAPHICS>.
  Comme `img/kde3/LICENSE.crystalsvg`, ce SHA-256 est celui du contenu versionne
  (fins de ligne LF dans l'index ; un checkout Windows avec core.autocrlf=true
  les rend CRLF dans l'arbre de travail, ce qui change le SHA du fichier sur
  disque sans changer celui du blob).
  Graphiques Twemoji sous CC BY 4.0 (attribution : Twitter, Inc et autres
  contributeurs, <https://github.com/twitter/twemoji>), code sous MIT.
- Le reste du theme Noel ne depend d'aucune image : fond, neige et cadres sont
  des gradients de `css/theme-xmas.css`.
## img/kde3/cr32-app-kmenu.png (icone du bouton K, AT-STARTMENU-1)

- Fichier : `img/kde3/cr32-app-kmenu.png`, PNG 32x32, RGBA (colortype 6), 3 044 octets,
  non entrelace, copie binaire exacte (aucun redimensionnement, aucune conversion,
  aucune retouche).
- SHA-256 : `88a4ce1506c07711e1981e9d772a04634c2135e5e194ae5207f2c3d5471f1d65`
- Source exacte : `kdelibs_3.5.10.dfsg.1.orig.tar.gz`, archive officielle Debian
  <http://archive.debian.org/debian/pool/main/k/kdelibs/kdelibs_3.5.10.dfsg.1.orig.tar.gz>
  (HTTP 200, `Content-Length: 18639393` verifie le 2026-12-06, SHA-256 de l'archive
  `09119022c615547284beaa262ccc06fc9328f1dc66ebd030ab97d66819eb9f0d`),
  chemin interne `kdelibs-3.5.10/pics/crystalsvg/cr32-app-kmenu.png`.
- Role : icone du bouton K de la barre Kicker en theme `data-theme="kde3"`
  (`#tb-k` dans index.html, dessinee par css/startmenu.css) et du bandeau du menu K
  (`#tb-kmenu`). C'est l'icone `kmenu` du theme Crystal SVG de KDE 3.5, celle que
  Kicker affiche sur son bouton de menu. Servie en HTTP 200 depuis ce depot
  (garde `geometry_guards` de tests/suite-geo.js sur la barre et son menu).
- Licence : `img/kde3/LICENSE.crystalsvg`, comme les autres icones Crystal de ce
  dossier (auteurs KDE, LGPL 2.1 avec l'add-on explicite couvrant l'artwork).

## img/xp/windows-xp-logo.svg (drapeau Windows XP, AT-STARTMENU-2)

- Fichier : `img/xp/windows-xp-logo.svg`, SVG 100x60 (le drapeau a quatre
  quartiers, sans wordmark), 12 417 octets, copie binaire exacte.
- SHA-256 : `eb9e2a465249ed48baf5d791d795d3948ed27b531f5468ca465b63368ef1ac3f`
- Source exacte : Wikimedia Commons, `File:Unofficial fan made Windows XP logo variant.svg`
  <https://commons.wikimedia.org/wiki/File:Windows_XP_logo.svg>,
  <https://upload.wikimedia.org/wikipedia/commons/6/6a/Unofficial_fan_made_Windows_XP_logo_variant.svg>
  (HTTP 200, telecharge le 2026-12-07, SHA-256 identique au blob commite, 12 417 octets).
- Role : logo du panneau Proprietes de stats.html (`html[data-theme="xp"]
  .brand-logo`, 52x52) et logo de la boite A propos d'index.html
  (`#about-win .about-logo`, 72x48, ou le wordmark complet est voulu). Servi en
  HTTP 200 depuis ce depot.
- Il ne sert plus dans la barre de titre de stats.html : `.tb-ico` prend
  desormais `img/xp/windows-xp-flag.svg` (AT-STARTMENU-3-STATS), et il ne reste
  donc dans stats.html que le `.brand-logo` du panneau Proprietes.
- AT-STARTMENU-2 l'avait aussi pose comme drapeau du bouton Demarrer
  (`#tb-start .tb-start-flag`), ce qui y ecrasait le wordmark dans 27x16 px.
  AT-STARTMENU-3 a retire cet usage : le bouton Demarrer prend desormais
  `img/xp/windows-xp-flag.svg` (section suivante), ce fichier garde le
  wordmark pour la boite A propos et le `.brand-logo` de stats.html.
- Licence : fichier "unofficial fan made" de Commons, marque Microsoft citee
  telle quelle, meme traitement que les autres actifs XP du depot.

## img/xp/windows-xp-flag.svg (drapeau du bouton Demarrer, AT-STARTMENU-3)

- Fichier : `img/xp/windows-xp-flag.svg`, SVG sans dimensions intrinseques
  (viewBox `38.72 1.14 45.68 40.31`, ratio 1.1333), 1 973 octets en LF dans
  l'index, 2 004 octets sur disque avec les fins de ligne CRLF de ce checkout
  Windows, 31 lignes. Aucune police, aucun texte, aucun attribut `width` ni
  `height`.
- SHA-256 du contenu versionne (LF) :
  `9da8dbd96278ad0c64b7af684aa0fa3ceeb0a4d13b9a1d61aa07a971973ac125`
- SHA-256 du fichier dans l'arbre de travail (CRLF, 2 004 octets) :
  `e010d477666f41901be3c0e9f75969a97ba561b0fda02741616d08c2ab2b8de7`
  Meme convention que les actifs Twemoji plus haut : le SHA de l'index est
  celui a citer, le CRLF ne change que le fichier sur disque.
- Provenance des octets : les quatre `path` de `img/xp/windows-xp-logo.svg`
  (id `path2` vert `#91c300`, `path4` bleu `#00b4f1`, `path6` orange `#f8682c`,
  `path8` jaune `#ffc300`), recopies a l'identique, meme `d`, meme `fill`,
  memes id. Le fichier source est le SVG de Wikimedia Commons documente dans la
  section precedente :
  <https://commons.wikimedia.org/wiki/File:Windows_XP_logo.svg> et
  <https://upload.wikimedia.org/wikipedia/commons/6/6a/Unofficial_fan_made_Windows_XP_logo_variant.svg>
  (HTTP 200, telecharge le 2026-12-07, SHA-256 du blob LF
  `eb9e2a465249ed48baf5d791d795d3948ed27b531f5468ca465b63368ef1ac3f`).
  Seuls le bloc de metadonnees et le groupe `g2906` ont ete retires : `g2906`
  porte les letterforms "microsoft windows xp", c'est lui qui s'affichait
  ecrase dans le bouton. Aucune forme n'est redessinee ni ajoutee.
- viewBox : enveloppe exacte des quatre quartiers dans le repere du fichier
  source, mesuree sur les courbes des cubiques (echantillonnage au pas de
  0.0002), soit x 38.731 a 84.393 et y 1.149 a 41.439 apres le
  `translate(0,-992.3622)` du calque. Marge restante : 0.011 a gauche, 0.007 a
  droite, 0.009 en haut, 0.011 en bas, donc le drapeau remplit sa boite sans
  etre rogne.
- Role : drapeau du bouton Demarrer (`#tb-start .tb-start-flag` dans index.html,
  dessine par css/startmenu.css a 17 px de haut, largeur laissee au ratio de
  l'actif). Le wordmark complet reste dans la boite A propos
  (`#about-win .about-logo`, 72x48) et dans le panneau Proprietes de stats.html
  (`.brand-logo`).
- Garde : l'entree `geometry_guards` de tests/suite-geo.js verifie que l'image
  du bouton pointe sur ce fichier, mesure 16 a 18 px de haut et 17 a 21 px de
  large, et que sa boite garde le ratio de l'actif.
- Licence : meme traitement que `img/xp/windows-xp-logo.svg`, dont ce fichier
  derive : fichier "unofficial fan made" de Commons, marque Microsoft citee
  telle quelle.
- Provenance a relire : ce fichier n'a pas ete retelecharge par AT-STARTMENU-3.
  Il derive du SVG Commons deja versionne dans le depot, dont l'URL et le
  SHA-256 sont ci-dessus.

## img/icons/brand/ (icones des boutons GitHub et Marketplace, AT-PROJ-5)

Trois fichiers, aucun redessine : deux copies binaires exactes et la licence de
la source du glyphe. Ils habillent les boutons `GitHub` et `Marketplace` en bas
du volet Details de la fenetre Projets : `js/projects-explorer.js` pose l'icone
dans le lien d'apres sa cible, `css/projects-explorer.css` la peint en masque,
donc elle prend la couleur du texte du bouton dans chaque theme.

| Fichier | SHA-256 | Detail |
| --- | --- | --- |
| `img/icons/brand/github-mark.png` | `74cf90ac2fe6624ab1056cacea11cf7ed4f8bef54bbb0e869638013bba45bc08` | PNG 32x32, 8 bits, RGBA, non entrelace, 958 octets |
| `img/icons/brand/bootstrap-shop.svg` | `657ce97e1e971d1902d3c9cddd1517401454c124c8b17ce1970965366902fce0` | SVG 16x16, `viewBox="0 0 16 16"`, 877 octets |
| `img/icons/brand/LICENSE-bootstrap-icons.txt` | `0fb3e11bd57e896c5a512afd64864d28a37de45d19835016c87ca1ad19ead969` | licence MIT de Bootstrap Icons, 1 093 octets |

- `github-mark.png` : GitHub Mark officiel (invertocat), servi tel quel par le
  CDN officiel de GitHub, <https://github.githubassets.com/favicons/favicon.png>
  (HTTP 200, `Content-Type: image/png`, 958 octets, releve du 2026-12-07). C'est
  le meme SHA-256 que `img/xp/github-mark.png` (img/xp/MANIFEST-additions.md),
  copie dans un dossier neutre parce que le bouton existe dans tous les themes et
  pas seulement en XP. Aucune transformation : ni redimensionnement ni retouche,
  la taille d'affichage est posee en CSS. Marque GitHub servie publiquement par
  son CDN (charte sur <https://github.com/logos>).
- `bootstrap-shop.svg` : glyphe `shop` de Bootstrap Icons v1.11.3,
  <https://raw.githubusercontent.com/twbs/icons/v1.11.3/icons/shop.svg>
  (HTTP 200, `image/svg+xml`, 877 octets, releve du 2026-12-07), version epinglee
  comme les Twemoji du theme Noel. C'est le seul fichier de ce dossier qui n'est
  pas specifique a une marque, et le choix est argumente : le bouton
  `Marketplace` mene a la page Hermes Agent du plugin, dont l'icone de site
  (<https://hermes-agent.nousresearch.com/favicon.ico>, PNG 48x48, 4 100 octets,
  HTTP 200) est un portrait en pixel art qui devient illisible a 13 px. Le
  pictogramme de boutique garde le sens de la destination et reste lisible a
  cette taille. Licence MIT, texte integral dans
  `img/icons/brand/LICENSE-bootstrap-icons.txt` (copie exacte de
  <https://raw.githubusercontent.com/twbs/icons/v1.11.3/LICENSE>), copyright
  2019-2024 The Bootstrap Authors.
- Servis en HTTP 200 depuis ce depot : assertion `pbtn=` du test `projects_cards`
  de `tests.html`, qui lit le chemin dans le masque calcule des deux boutons et
  fait un `fetch` direct sur les deux fichiers.
- Les deux fichiers texte (`bootstrap-shop.svg` et
  `LICENSE-bootstrap-icons.txt`) sont en LF dans l'index, comme le reste du
  depot : les SHA-256 ci-dessus sont ceux des octets versionnes, et un checkout
  Windows avec `core.autocrlf=true` les rend CRLF dans l'arbre de travail, ce qui
  change le SHA du fichier sur disque sans changer celui du blob (meme remarque
  que pour les licences Twemoji et Crystal SVG plus haut). `github-mark.png`
  n'est pas concerne, c'est un binaire.

## img/projects/ (icones et images header de la fenetre Projets, AT-PROJ-3 et AT-PROJ-5)

- Fichiers : dix-neuf icones de 64x64 affichees en 32x32 (quatorze SVG et cinq PNG)
  et huit images header en WebP, sous `img/projects/` et `img/projects/headers/`.
- Source exacte : huit images header et quatre icones viennent des depots
  `atostivint/*` eux-memes, a l'URL `raw.githubusercontent.com` indiquee dans
  `img/projects/MANIFEST.md` pour les headers et les quatre icones ramenees a
  64x64 (HTTP 200 verifie les 2026-12-06 et 2026-12-07 ; `cheminee` : `preview.png`
  du clone local le 2026-12-26, ramene a 640 px et reencode en WebP comme les
  autres), et `docs/icon.png` de
  `atostivint/hermes-whoami` pour une cinquieme, servie telle quelle depuis AT-PROJ-3 ; l'icone de `cheminee` est extraite du
  favicon inline (data URI SVG) de `web/index.html` du depot `atostivint/cheminee`.
  Les treize autres icones sont dessinees pour la page, comme les huit SVG deja
  servis avant AT-PROJ-5 : les depots correspondants ne publient aucune image, ou
  seulement des bitmaps d'appareil de 8x8 et 11x11.
- SHA-256 : les vingt-sept fichiers servis sont listes avec le SHA-256 de leur blob
  git, et les originaux avec le leur, dans `img/projects/MANIFEST.md`. Ce depot etant
  en `core.autocrlf=true`, les SHA des fichiers texte sont ceux du blob en LF et non
  ceux de la copie CRLF de l'arbre de travail.
- Voie A appliquee : `hermes-plugin-lanes` et `opencode-a2a` publient leur
  `assets/icon.png` (commits `1aa9e5e` et `a718a5c`, pousses en fast-forward sur leur
  branche par defaut le 2026-12-07) ; la copie servie par raw.githubusercontent.com a
  ete telechargee, son SHA-256 verifie, et les deux SVG dessines remplaces par des PNG
  64x64. Le detail est dans `img/projects/MANIFEST.md`.
- Role : icone de chaque entree de la liste et image header du volet droit, dans la
  fenetre Projets de index.html (`#proj-win`) et dans projects.html.
- Verification : `projects_cards` de tests/suite-projects.js verifie src, HTTP 200 et
  32x32 pour les icones, et recompte les images header servies.

## img/coco.jpg (photo de Coco, note de fermeture de l'onglet Contact, AT-COCO-1)

- Fichier : `img/coco.jpg`, JPEG 720x702, 70 270 octets.
- SHA-256 : `5db9832c6f237f97878ca9a7f8f93812a2e38932c75c53b45ffe91ea46638298`
- Provenance : provided directly by Alexandre Tostivint. Copie locale d'origine :
  `C:\Users\elekt\.gemini\antigravity\brain\2d3dc150-1320-4d1c-93ff-636627bffed1\.user_uploaded\media_1796685765730_b65ed4f8.jpg`,
  JPEG 1024x999 de 421 900 octets.
- Retouche : une seule, pour le Web. L'original est reduit a 720 px de large
  (facteur 0,703, reechantillonnage Lanczos) puis reencode en JPEG progressif
  qualite 82 avec `optimize`, ce qui ramene le fichier de 421 900 a 70 270 octets.
  Aucun recadrage, aucune retouche de couleur, aucun autre traitement.
- Sujet : Coco, la perruche ondulee de la maison, la tete en bas dans sa cage. La
  photo est reelle et fournie par Alexandre ; aucun visuel n'est genere.
- Role : seule image de la mini-fenetre Coco (`#coco-win`) de index.html, ouverte
  par le bouton `Coco` de la note de fermeture de l'onglet Contact, dans les deux
  couches `#lang-fr` et `#lang-en`.
- Verification : HTTP 200 depuis le depot, `naturalWidth > 0` dans
  `language_switch` de tests/suite-site.js, et SHA-256 ci-dessus compare au blob.

## Inventaire des icones XP servies par le depot (AT-THEME-ICONS-AUDIT-1)

L'audit des quatre themes a releve, theme par theme, les images reellement peintes
(voir la section `img/kde3/` plus haut pour les remplacements KDE 3.5). En `xp` et
`xp-dark`, les icones etaient deja authentiques, mais une partie d'entre elles
n'etaient pas consignees dans ce MANIFEST : leur provenance ne vivait que dans un
message de commit ou dans `.orchestrator/decisions.md`. Le tableau ci-dessous ferme
ce trou pour les fichiers reellement servis, avec la taille et le SHA-256 de chaque
fichier tel qu'il est versionne. Aucun fichier n'a ete modifie, seule la trace
manquait.

| fichier | taille | SHA-256 | provenance enregistree dans le depot |
| --- | --- | --- | --- |
| `img/xp/xp-tool-home.png` | 2 145 | `891ef160046a195a7b0736bf253c27f27705da9cbe33e325c7c62d89a579cdef` | extrait de `shell32.dll` Windows XP, frames natifs 32 px, commit `85a67cf` (AT-TOOLBAR-1) |
| `img/xp/xp-tool-missions.png` | 1 964 | `1366982be016843031b84e38370f1d2ad34dbb2b04bd1c3eb9f2529a7f3bc040` | idem, commit `85a67cf` |
| `img/xp/xp-tool-projects.png` | 1 245 | `dfadff047ac1e45d4334eac750311c21cba882e0878eadacb035331cd6b8e9e1` | idem, commit `85a67cf` |
| `img/xp/xp-tool-skills.png` | 362 | `f5b7dbcae0288fa89846fedb76280fa4f4000b5fec8e048486afa012c5e90195` | idem, commit `85a67cf` |
| `img/xp/xp-tool-contact.png` | 2 130 | `2b682f8c20db0b25477443d366d29aa4d1ac6b794a8697d76b80095fa11a304b` | idem, commit `85a67cf` ; sert aussi le bouton de zone de notification `#tb-crisp` |
| `img/xp/xp-tool-search.png` | 1 503 | `ce2a96c1917266154246f69ba1b6b90c534caab3c046cad6abb4fb9eff281848` | idem, commit `85a67cf` ; binaire identique a `img/xp/xp-quick-look.png` |
| `img/xp/xp-shortcut-arrow.png` | 164 | `30b5da19ea04b97c44be3324b8383df8064d1211b49180f93a0178bbc19e193e` | surcouche de raccourci de `shell32.dll`, extraite sans retouche, commit `e9cd286` (AT-DESKTOP-2) |
| `img/xp/xp-theme.png` | 2 897 | `21400023c0b073de161ef2f0cda3c966c4bb4633563aea1d631c826af032dcac` | PNG 20 px du menu contextuel XP, commit `3093b8b`, URL publique non consignee au depot |
| `img/xp/xp-copy.png` | 1 637 | `6e54c0c19b76694a2eb760dcebd11f5c1e7c492187daf0e8573af818c3ca1578` | idem, URL publique non consignee au depot, commit `3093b8b` |
| `img/xp/xp-refresh.png` | 2 057 | `1a432ace69c48a74294959968a6c9efdc4d8acefdb1d1de595d0acc094c154f6` | idem, URL publique non consignee au depot, commit `3093b8b` |
| `img/xp/xp-open-with.png` | 196 | `4ac353554dd80b569faa075da03cee615f6e7539497b71a750c95d87218664f7` | idem, URL publique non consignee au depot, commit `3093b8b` |
| `img/xp/xp-quick-look.png` | 1 503 | `ce2a96c1917266154246f69ba1b6b90c534caab3c046cad6abb4fb9eff281848` | idem, URL publique non consignee au depot, commit `3093b8b` |
| `img/xp/xp-adobe-acrobat-reader.png` | 199 | `2040d1d9a03174fc282c09121dc440dbb577bbe97be1489d406d904b8e3e829a` | idem, URL publique non consignee au depot, commit `3093b8b` |
| `img/xp/xp-baguette.png` | 2 424 | `fcf7ee8401f685968d3ebe4d9b58f8a5798852eb60cf6d02864d10fa6334ab00` | icone du mode baguette de Minos, URL publique non consignee au depot, commit `3093b8b` |
| `img/xp/xp-github-copilot.png` | 2 866 | `94aaec7528ba89d6aabd3eb5da6359f2a7113e5499cac53970d3f4d2495a780f` | idem, URL publique non consignee au depot, commit `3093b8b` |
| `img/xp/ie-logo.svg` | 2 909 | `4d517bb8cf2ea469dbcd5b368863c770a959760b002d5fcfa8003e44c383ca0a` | logo Internet Explorer pose par le commit `48993d3`, avant la vague MANIFEST ; taille et SHA-256 du blob git (LF) |
| `img/xp/folder.svg` | 204 | `21668349c76e0474c2508d35a2c253554ef7cfe3bef415e3a95715801c357118` | icone de dossier XP, commit `48993d3` ; taille et SHA-256 du blob git (LF) |
| `img/xp/vortec-space.jpg` | 63 871 | `7b4fd2a52b5caabd629df5c1424493d4a9189b008c09162b37bcaf3269dde147` | fichier fourni par Alexandre le 2026-12-03 (`C:\Users\elekt\Downloads\Vortec_space.jpg`, 800x600), copie sans retouche, voir `.orchestrator/decisions.md` |

- Ces fichiers ne sont pas nouveaux : ils sont servis depuis les vagues AT-TOOLBAR-1,
  AT-DESKTOP-2 et AT-CONTEXT-1, et l'audit du 2026-12-07 les a tous retrouves en
  HTTP 200 depuis le depot, aux dimensions attendues par le CSS.
- Quand la source publique exacte n'est pas consignee dans le depot, la ligne le dit
  explicitement, avec la mention "URL publique non consignee au depot", au lieu
  d'inventer une URL : c'est le cas des huit PNG du menu contextuel listes ci-dessus,
  tous poses par le commit `3093b8b`. Les deux autres PNG du meme commit,
  `img/xp/xp-open-folder.png` et `img/xp/xp-properties.png`, ne figurent pas dans ce
  tableau et n'ont pas non plus d'URL publique consignee. Le binaire est d'epoque et
  son SHA-256 est fige ici : il suffit de le comparer pour verifier qu'aucune retouche
  n'est intervenue depuis.
- Le dossier `img/icons/macos/` (quatre PNG : `blog.png`, `linkedin.png`, `mail.png`,
  `pdf.png`) et `img/icons/xp/pdf.ico` / `img/icons/xp/mail.ico` n'etaient references
  par aucune page, aucune feuille de style, aucun script ni aucun test : ils datent des
  premiers essais d'icones et restaient dans le depot sans etre servis. L'audit ne les
  affichait dans aucun des quatre themes, donc ils ne comptaient pas comme fuite
  cross-OS. Ils ont ete supprimes du depot par AT-DOC-DATA-1 (2026-12-08), apres un
  grep qui a confirme zero reference.
