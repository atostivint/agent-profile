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
