#!/usr/bin/env node
/* Porte du skin Pro : une commande, huit regles du contrat de pro/MODULES.md.
   Le depot n'avait aucune porte qui charge le skin Pro : tests.html ouvre
   /legacy/index.html, la page retro, et aucun fichier du skin Pro. Un "10
   passed, 0 failed" y prouve la non-regression de l'autre page, jamais le
   comportement d'un module. Chaque carte a donc du porter ses propres mesures,
   et rien ne les rejouait.

       node tests/pro-gate.mjs

   La porte sert index.html (la page Pro, racine du site depuis #152) en local,
   dans plusieurs etats, et mesure. Elle
   sort 0 si le contrat tient, 1 s'il est viole (elle nomme alors le controle et
   le defaut), 2 si la porte elle-meme est inutilisable (ligne de commande
   fausse, Chromium absent, git absent). Rien n'est ecrit dans le depot.

       node tests/pro-gate.mjs --racine <dossier>   autre arbre, pour le banc
       node tests/pro-gate.mjs --commit <sha>       le commit que cet arbre
                                                    represente, pour resoudre la
                                                    reference (HEAD par defaut)
       node tests/pro-gate.mjs --mutants            casse chaque regle et exige
                                                    une porte rouge qui la nomme

   Les neuf controles, dans l'ordre du ticket #42 (la regle 4 en compte deux) :

     1 slots            tous les #slot-* de la page existent, portent data-slot,
                        restent en display: contents, ne creent aucune boite, et
                        chaque slot recoit exactement les enfants declares pour
                        lui (un enfant masque volontairement est exempte de la
                        regle de peinture, pas de la declaration)
     2 module_ready     un pro:module-ready par module qui peint, zero pour les
                        coquilles, detail coherent avec la table de MODULES.md
     3 idempotence      rejouer chaque pro/js/<nom>.js ne change ni les racines,
                        ni les compteurs, ni le nombre d'evenements, et ne leve
                        aucune exception
     4 langue_feuilles  aucune feuille de module ne style .l-fr, .l-en,
                        .fr-only, .en-only, lu dans le CSSOM et non au grep
     5 langue_ecritures ce qu'un module ecrit suit la bascule FR vers EN (le
                        contenu des <style>/<script> n'est pas du texte ecrit)
     6 empilement       chaque z-index reste dans l'echelle du contrat
     7 ponctuation      aucune des neuf codepoints interdites dans pro/**
     8 sans_javascript  sans execution, aucun module ne laisse de trace et l ancienne
                        presentation est la : ces invariants se mesurent sur toutes
                        les cartes. L egalite geometrique a la reference sans
                        execution (la base de la branche, lue par git merge-base)
                        ne s applique qu a une carte qui ne change pas la page ;
                        sinon la porte le dit et nomme le fichier, au lieu de
                        refuser une carte de contenu par construction
     9 pixels           un module ne deplace rien hors de ses slots : comparaison
                        au pixel, a hauteur egale, entre la page et la meme page
                        modules bloques

   Pourquoi ces etats et pas d'autres. "modules bloques" est la reference du
   controle 9 : tous les pro/js/<nom>.js et pro/css/<nom>.css des modules refuses par
   le reseau, pro.js compris actif. La seule difference avec la page mesuree est
   l'absence des modules, code et feuilles, donc tout pixel qui bouge hors d'un
   slot peint est un module qui deborde. Les feuilles sont bloquees aussi, et
   c'est le banc de mutants qui l'a impose : avec le seul JavaScript bloque, une
   regle de module qui deborde hors de son slot rendait les deux etats identiques,
   donc la porte verte sur une faute. Une reference "sans JavaScript" ne
   conviendrait pas : pro.js change legitimement la page (libelle du mode,
   fenetre de l'explorateur), et la comparaison serait rouge sur du travail
   autorise. Le controle 8 garde, lui, la reference "sans execution", structurelle.

   Pourquoi le controle 8 ne compare plus toujours la geometrie. Une carte dont le
   livrable est du texte ajoute des lignes a une section sans qu aucun module n ait
   bouge : #46 a pose du texte dans #missions, et la porte l a refusee sur
   "section#missions 676x1718 contre 676x836", alors que le controle 9 rendait 0
   pixel. L egalite geometrique n a donc de sens que pour une carte qui ne touche
   pas la page : la porte lit ce que la branche a change dans la page et, quand
   elle est du lot, elle remplace l egalite par une ligne qui nomme le fichier et
   rappelle que le controle 9 reste la preuve que l ajout est statique. Les
   invariants structurels, eux, se mesurent sur toutes les cartes : aucune trace
   de module, slots intacts, ul.certs visible, compteur de Reperes a sa valeur
   finale.

   Ce que ce choix laisse passer, et qu'il faut dire. Un commit qui touche la page
   n'est plus compare a la reference du tout : casser le rendu statique en y
   touchant, par exemple masquer un titre, rend la porte verte sur ce point. Le
   controle 9 ne le rattrape pas, il ne compare que la page a elle-meme modules
   bloques, donc il ne voit que ce qu'un module deplace hors de ses slots. Une
   casse statique dans un commit qui touche la page (index.html) se lit dans une
   prise (pro/tools/captures-manifest.json), dans une passe visuelle, ou dans une revue,
   pas ici.

   Pourquoi la comparaison est faite bloc par bloc. Deux arbres de hauteurs
   differentes ne se comparent pas au pixel : le radial-gradient du body s'ancre
   en pourcentage de la hauteur du document, donc une page plus haute decale le
   fond et rend une bande entiere a un cran sur 255, sans qu'un texte ait bouge.
   Les cartes #27, #33 et #38 ont mesure 79 899, 55 255 et 9 821 pixels a ce
   titre, pour des hauteurs qui differaient de 78, 178 et 52 px. La porte
   neutralise donc le fond (html et body, background-image: none) et compare
   chaque bloc a sa propre hauteur, apres l'avoir amene au coin haut gauche du
   viewport avec un decalage entier : meme phase de trame, meme contenu derriere,
   meme rasterisation du texte. Un demi-pixel de phase suffit a changer presque
   tous les pixels d'un texte antialiase ; c'est mesure, et c'est pourquoi la
   phase est fixee. Un bloc plus haut que le viewport est compare par tranches,
   chacune ramenee de la meme facon. Les couches fixes des modules sont masquees
   pendant la prise : elles peignent au-dessus du flux et sont couvertes par le
   controle de l'empilement, pas par celui du pixel.

   Ce que la porte ne couvre pas est ecrit dans pro/MODULES.md, section Porte. */

import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import zlib from 'node:zlib';
import { spawn, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ICI = fileURLToPath(import.meta.url);
const DEPOT = path.resolve(path.dirname(ICI), '..');
const PAGE = 'index.html';
/* Ou la page Pro vit dans l arbre de reference (merge-base avec main) : la
   navigation de reference la vise sous le prefixe /ref/ du serveur local, qui mappe
   /ref/* vers cet arbre et / vers l arbre mesure. PAGE_REF est le chemin de la page
   Pro DANS l arbre de reference, PAGE dans l arbre mesure.
   #158 : PAGE_REF valait 'pro/index.html', qui est depuis #152 la page de repli dont
   le meta refresh url=/ (URL absolue) quitte le prefixe /ref/ et retombe sur la page
   MESUREE : le controle 8 comparait la page a elle-meme, vert et vacu sur toute
   branche divergente de main migre, sans jamais pouvoir rougir sur un ecart de
   reference. La page Pro etant desormais a la racine dans les deux arbres, la
   reference vise la meme racine que la page mesuree ; tous les chemins d assets de
   la page sont relatifs, donc charges depuis /ref/ ils restent dans l arbre de
   reference. Limite assumee et dite : sur une branche dont le merge-base est
   anterieur a #152, la racine de l arbre de reference n est plus la page Pro (c
   etait l ancienne page statique du site) et le controle 8 rougit bruyamment au
   lieu de comparer la page a elle-meme ; ces branches sont fusionnees ou a rebaser.
   */
const PAGE_REF = 'index.html';
const CONTRAT = 'pro/MODULES.md';

/* Les arguments sont lus avant la reference, parce que la reference en depend :
   --commit dit quel commit l'arbre mesure represente. main() les relit pour
   refuser un argument inconnu, ce pre-lecture ne decide rien d'autre. */
const DEMANDES = process.argv.slice(2);
function valeurDArgument(nom) {
  const index = DEMANDES.indexOf(nom);
  return index >= 0 ? (DEMANDES[index + 1] || '').trim() : '';
}
const COMMIT_DEMANDE = valeurDArgument('--commit');

/* L'arbre de reference du controle 8 est la base de la branche, pas le commit
   parent. La difference n'est pas cosmetique : sur une branche de deux commits
   dont le premier touche la page, HEAD^ est le deuxieme commit, qui ne la touche
   pas, et la porte compare alors une page cassee a elle-meme et rend VERT. Le
   cycle revue puis correctif produit exactement ce cas.

   La base se lit dans git, une fois : "git merge-base <base> <cible>", ou la
   cible est le commit mesure (HEAD, ou --commit pour un arbre extrait) et la base
   la premiere branche d'integration lisible, main puis origin/main. Le
   resultat ne depend donc pas du nombre de commits de la branche. main est
   surchargeable par PRO_GATE_BASE pour une integration qui ne s'appelle pas
   main.

   Deux cas degeneres sont nommes au lieu d'etre tus. Si le merge-base est la
   cible elle-meme, la branche n'a plus de divergence avec sa base : il n'y a
   pas d'etat avant, la reference ne compare rien, et le controle 8 le dit. Si
   aucune branche d'integration n'est lisible, le repli est le commit parent, et
   l'entete dit que c'est un repli. */
function resoudreCommit(demande) {
  const cible = demande || 'HEAD';
  const vu = spawnSync('git', ['rev-parse', '--verify', '--quiet', cible + '^{commit}'], { cwd: DEPOT, encoding: 'utf8' });
  if (vu.status !== 0) return null;
  const sha = String(vu.stdout || '').trim();
  return /^[0-9a-f]{7,40}$/.test(sha) ? sha : null;
}

function brancheIntegration() {
  const imposee = (process.env.PRO_GATE_BASE || '').trim();
  if (imposee) return { nom: imposee, origine: 'PRO_GATE_BASE' };
  for (const candidat of ['main', 'origin/main', 'master', 'origin/master']) {
    const vu = spawnSync('git', ['rev-parse', '--verify', '--quiet', candidat + '^{commit}'], { cwd: DEPOT, encoding: 'utf8' });
    if (vu.status === 0) return { nom: candidat, origine: 'branche d integration' };
  }
  return { nom: null, origine: 'aucune branche d integration lisible' };
}

function resoudreReference(cible) {
  const imposee = (process.env.PRO_GATE_REF || '').trim();
  if (imposee) return { ref: imposee, origine: 'PRO_GATE_REF, imposee', soi: false, cible };
  if (!cible) return { ref: null, origine: 'introuvable, aucun commit mesurable', soi: false, cible };
  const base = brancheIntegration();
  if (base.nom) {
    const fusion = spawnSync('git', ['merge-base', base.nom, cible], { cwd: DEPOT, encoding: 'utf8' });
    const sha = String(fusion.stdout || '').trim();
    if (fusion.status === 0 && /^[0-9a-f]{7,40}$/.test(sha)) {
      const nomme = 'merge-base de ' + base.nom + ' et ' + cible.slice(0, 12);
      if (sha === cible) {
        return { ref: sha, origine: nomme + ', egal au commit mesure : la branche n a plus de divergence avec ' + base.nom + ', donc la reference ne compare rien', soi: true, cible };
      }
      return { ref: sha, origine: nomme, soi: false, cible };
    }
  }
  const parent = spawnSync('git', ['rev-parse', '--verify', '--quiet', cible + '^'], { cwd: DEPOT, encoding: 'utf8' });
  const sha = String(parent.stdout || '').trim();
  if (parent.status === 0 && /^[0-9a-f]{7,40}$/.test(sha)) {
    return { ref: sha, origine: 'repli sur le commit parent de ' + cible.slice(0, 12) + ' : ' + base.origine, soi: false, cible };
  }
  return { ref: null, origine: 'introuvable (' + base.origine + ')', soi: false, cible };
}
const CIBLE = resoudreCommit(COMMIT_DEMANDE);
const REFERENCE = resoudreReference(CIBLE);
const REF = REFERENCE.ref;

/* Le controle 8 porte deux assertions, et la carte #54 les separe. Les
   invariants structurels se mesurent toujours, contre la page elle-meme : aucune
   trace de module, slots sans enfant, ul.certs visible et non vide, compteur de
   Reperes a sa valeur finale. L egalite geometrique a la reference, elle, ne vaut
   que pour une carte qui ne change pas la page : une carte dont le livrable EST
   du texte deplace ou allonge des blocs par construction, et la refuser la rend
   impossible a livrer.

   Le signal principal est donc ce que la branche a change dans la page, lu dans
   git : "git diff --name-only <reference> <commit mesure>". Il porte sur toute la
   branche, pas sur le dernier commit. Quand la porte mesure un arbre que ce
   commit ne decrit pas ("--racine" d'une copie, banc de mutants), le signal
   devient la page elle-meme, comparee a celle de l'arbre mesure (DEPOT), fins
   de ligne mises a part. La comparaison vise l'arbre de travail et non le blob
   REF:PAGE : une copie --racine derive de l'arbre de travail, et la comparer a la
   base dirait "differente" des que la branche a touche la page, ce qui dispenserait
   l'egalite geometrique precisement sur les mutants qui la cassent par une feuille.
   Depuis #158 PAGE_REF vaut PAGE : la page de la reference et la page mesuree
   portent le meme chemin dans leurs arbres respectifs.

   Ce que la porte ne pretend pas : rendre PRO_GATE_REF inoffensive. Poser
   PRO_GATE_REF=<le commit mesure> fait comparer la page a elle-meme. Ce cas est
   detecte et nomme, l'egalite y est declaree non concluante au lieu d'etre
   verte, mais un lanceur qui pointe la reference sur un arbre different a
   toujours le dernier mot : c'est pourquoi l'origine de la reference est
   imprimee a chaque execution, et pourquoi pro/MODULES.md demande de la lire. */
function changementDePage(racine) {
  /* Le seul levier qui va dans l'autre sens : forcer l'egalite. Il ne peut que
     durcir le verdict, jamais blanchir un defaut, donc il n'y a rien a y gagner
     en le posant. Il existe pour la revue d'une branche qui touche la page, qui
     veut malgre tout mesurer l'ecart geometrique a la base. */
  if ((process.env.PRO_GATE_EGALITE || '').trim() === '1') {
    return { egale: true, cause: 'egalite forcee par PRO_GATE_EGALITE=1, un levier qui ne peut que durcir' };
  }
  if (REFERENCE.soi) {
    return { egale: false, cause: 'la reference ' + REF + ' est le commit mesure lui-meme, aucune divergence avec la base, donc l egalite geometrique ne compare rien' };
  }
  if (racine === DEPOT && REF && CIBLE) {
    const diff = spawnSync('git', ['diff', '--name-only', REF, CIBLE], { cwd: DEPOT, encoding: 'utf8' });
    if (diff.status === 0) {
      const fichiers = String(diff.stdout || '').split('\n').map(ligne => ligne.trim()).filter(Boolean);
      const nomme = 'git diff --name-only ' + REF.slice(0, 12) + ' ' + CIBLE.slice(0, 12);
      return fichiers.includes(PAGE)
        ? { egale: false, cause: nomme + ' nomme ' + PAGE }
        : { egale: true, cause: nomme + ' ne nomme pas ' + PAGE };
    }
  }
  let pageReference = null;
  try { pageReference = fs.readFileSync(path.join(DEPOT, PAGE)); } catch (erreur) { pageReference = null; }
  let pageMesuree = null;
  try { pageMesuree = fs.readFileSync(path.join(racine, PAGE)); } catch (erreur) { pageMesuree = null; }
  if (!pageReference || !pageMesuree) {
    return { egale: false, cause: 'page mesuree ou page de l arbre mesure (' + PAGE + ') illisible' };
  }
  /* Ce depot est en core.autocrlf : le blob sort en LF et l'arbre de travail en
     CRLF, donc une comparaison octet pour octet declarerait la page differente a
     chaque fois, et l'egalite ne serait plus exigee nulle part. Mesure sur cette
     carte : le banc de mutants aurait perdu le mutant qui casse la geometrie par
     une feuille. Les retours chariot sont donc retires des deux cotes, et une
     page qui n'en differe que par ses fins de ligne est la meme page. */
  const sansRetour = tampon => {
    const sortie = Buffer.allocUnsafe(tampon.length);
    let n = 0;
    for (const octet of tampon) if (octet !== 13) sortie[n++] = octet;
    return sortie.subarray(0, n);
  };
  if (sansRetour(pageMesuree).equals(sansRetour(pageReference))) {
    return { egale: true, cause: 'page mesuree identique a celle de l arbre mesure (' + PAGE + '), a ses fins de ligne pres' };
  }
  return { egale: false, cause: 'page mesuree differente de celle de l arbre mesure (' + PAGE + '), fins de ligne mises a part' };
}

const LARGEUR = 1440;
const HAUTEUR = 1400;

/* La plage de ports de cette carte : 9220 a 9229, et rien d'autre pendant la
   session qui l'a produite. La porte y prend deux ports, un pour le serveur
   local et un pour le debogage de Chromium, et retombe sur un port ephemere
   (0, choisi par le systeme) si les dix sont pris, en le disant dans son
   entete : sur une machine de CI, refuser de mesurer pour un port serait pire
   que mesurer hors plage. */
const PLAGE = { debut: 9220, fin: 9229 };

/* Les neuf codepoints que la maison interdit, adresses par codepoint pour que
   ce fichier n'en porte aucun. */
const PONCTUATION = [0x2013, 0x2014, 0x2026, 0x201c, 0x201d, 0x2018, 0x2019, 0x00ab, 0x00bb];

/* L'echelle d'empilement du contrat, et les couches qui la nomment. */
const ECHELLE = [10, 20, 25, 30, 40, 60];
const COUCHES = [
  { sel: 'a.skip', classe: 'skip', valeur: 10, role: "lien d'evitement" },
  { sel: '.nav-dock', classe: 'nav-dock', valeur: 20, role: 'barre de #slot-nav' },
  { sel: '.cc-veil', classe: 'cc-veil', valeur: 25, role: 'voile de module' },
  { sel: '.uac-overlay', classe: 'uac-overlay', valeur: 40, role: 'modale du mode' },
  { sel: '.boot-veil', classe: 'boot-veil', valeur: 60, role: 'voile de demarrage' },
];

/* La forme attendue de chaque slot, mesuree sur l'arbre de reference et non
   deduite du contrat : #slot-nav porte deux enfants (le talon et la barre),
   #slot-retro-boot en porte trois (#6 : le bouton de lancement visible, puis
   l'ecran et l'annonce, tous deux masques jusqu'au geste), les deux slots de
   #39 portent une racine chacun. Un enfant nouveau est une ligne a ajouter dans
   le meme commit que le module qui le pose ; un slot non declare est une faute,
   parce que la porte ne peut pas dire ce qu'elle n'a pas mesure. */
const RACINES = {
  /* #73 : le slot des Reperes n'est plus vide. La carte #33 l'avait laisse vide
     pour animer la liste du document sur place ; la #73 y pose la vue des
     quatre chiffres, donc un enfant, et cette ligne le declare. Une seule vue
     est peinte : la feuille du module masque ul.facts sous la classe d'etat
     .cc-rep-on, et sans JavaScript la classe n'existe pas. */
  'slot-reperes': ['div.cc-root.cc-root-rep'],
  'slot-domains': ['div.dm-root'],
  'slot-explorer-anim': ['div.ea-root'],
  'slot-skills-projets': ['div.sr-root'],
  'slot-timeline': ['div.fr-frise'],
  'slot-skills-parcours': ['div.sr-root'],
  'slot-certs': ['div.cc-root.cc-root-certs'],
  'slot-coco': ['div.cc-root.cc-root-coco'],
  'slot-nav': ['div.nav-gap', 'nav.nav-dock'],
  'slot-retro-boot': ['p.rb-lance', 'div.rb-ecran', 'div.rb-annonce'],
};

/* Les blocs compares par le controle 9 : ce que la page porte en propre. Les
   blocs qui contiennent un slot peint sont ecartes automatiquement, et la porte
   dit lesquels, pour que l'ecart ne puisse pas cacher un bloc par megarde. */
const BLOCS = 'header.hero, main > section, footer.pied';

/* Les marqueurs du controle 8 : ce qu'un module ajoute ou retire a la page. La
   porte ne suppose pas lesquels sont legitimes, elle compare chacun a l'arbre de
   reference sans execution. Un marqueur que la reference porte deja est du HTML
   statique et ne prouve rien ; un marqueur absent de la reference et present
   sans JavaScript est une trace de module, ou un oubli du contrat. #38 a pose
   #copy-profile dans le HTML statique : la liste ecrite a la main refusait donc
   la page pour une raison qui n'a rien a voir avec les modules.

   Un marqueur ne vaut que par la classe que le module peint : nommer une classe
   que personne ne pose rend le controle muet, puisqu'il compte zero des deux
   cotes et l'annonce "absent des deux cotes", ce qui se lit comme une mesure
   faite. #84 a trouve ce trou sur ce slot : le marqueur citait .cc-card, la
   carte de la presentation d'avant, que #72 remplace par un nid d'hexagones.

   #slot-certs porte donc deux marqueurs, un par rang, parce qu'une fuite peut
   prendre l'un ou l'autre et qu'un seul des deux rangs ne suffit pas :

   - .cc-root-certs, la racine du module, mesuree dans le DOM de l'arbre livre :
     #slot-certs > div.cc-root.cc-root-certs, un element. C'est le seul rang
     stable, il survit au remplacement de #72 : la racine est aussi le garde
     d'idempotence du module et l'enfant declare de la porte dans RACINES, donc
     une racine renommee rougit au controle 1, bruyamment. Une feuille renommee
     ne rougit nulle part ;
   - .cc-hex, la feuille du nid d'hexagones de #72, mesuree dans le meme DOM :
     six elements. Sur l'arbre d'avant #72, le module peignait six li.cc-card et
     aucun .cc-hex, et un marqueur qui ne nomme pas la feuille de l'arbre mesure
     laisse passer la fuite la plus probable, celle d'une carte ecrite a la main
     dans le HTML. Les deux rangs sont donc dans la table, et pas un seul.

   Ce que le controle 8 compte, lui, est la page sans execution : ces deux
   classes y valent zero des deux cotes, et un marqueur ne s'y allume que si une
   fuite les ecrit dans le HTML statique. C'est un canari de fuite, pas un
   temoin de peinture : la peinture est mesuree par les controles 1 et 3, qui
   nomment les deux memes classes. */
const MARQUEURS = [
  '#copy-profile', '.cc-root-certs', '.cc-hex', '.cc-root', '.cc-slots', '.cc-veil', '.nav-dock', '.nav-gap',
  '.dm-root', '.fr-frise', '.sr-root', '.rb-lance', '.rb-ecran', '.rb-annonce', 'ul.bars',
];

const CHROMES = [
  process.env.CHROME,
  'C:/Users/elekt/AppData/Local/ms-playwright/chromium-1228/chrome-win64/chrome.exe',
  process.env.LOCALAPPDATA ? path.join(process.env.LOCALAPPDATA, 'ms-playwright', 'chromium-1228', 'chrome-win64', 'chrome.exe') : null,
  '/usr/bin/chromium',
  '/usr/bin/chromium-browser',
  '/usr/bin/google-chrome',
  '/Applications/Chromium.app/Contents/MacOS/Chromium',
].filter(Boolean);

/* ------------------------------------------------------------------ outils */

const dormir = ms => new Promise(resolve => setTimeout(resolve, ms));
const decimal = nombre => String(nombre).replace('.', ',');

/* --------------------------------------------------------- serveur local */
/* Un seul serveur, deux racines : l'arbre mesure a la racine, et l'arbre de
   reference sous /ref/. La reference est lue dans git a la demande, donc rien
   n'est extrait sur le disque et le depot n'est pas touche. */

const TYPES = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.txt': 'text/plain; charset=utf-8',
  '.md': 'text/markdown; charset=utf-8', '.woff2': 'font/woff2', '.png': 'image/png',
  '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon', '.webp': 'image/webp', '.pdf': 'application/pdf',
  '.xml': 'application/xml; charset=utf-8',
};

function ouvrirServeur(racine, portImpose) {
  const cache = new Map();
  const depuisGit = relatif => {
    if (cache.has(relatif)) return cache.get(relatif);
    const enfant = spawnSync('git', ['show', REF + ':' + relatif], { cwd: DEPOT, maxBuffer: 64 * 1024 * 1024 });
    const valeur = enfant.status === 0 ? enfant.stdout : null;
    cache.set(relatif, valeur);
    return valeur;
  };
  const serveur = http.createServer((requete, reponse) => {
    let chemin = decodeURIComponent((requete.url || '/').split('?')[0]);
    const versReference = chemin === '/ref' || chemin.startsWith('/ref/');
    if (versReference) chemin = chemin.slice(4) || '/';
    chemin = chemin.replace(/^[/]+/, '');
    if (chemin === '') chemin = PAGE;
    let corps = null;
    if (versReference) {
      corps = depuisGit(chemin);
    } else {
      const absolu = path.resolve(racine, chemin);
      if (path.relative(racine, absolu).startsWith('..')) { reponse.writeHead(403).end('403'); return; }
      try { corps = fs.readFileSync(absolu); } catch (erreur) { corps = null; }
    }
    if (!corps) {
      reponse.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' }).end('absent');
      return;
    }
    reponse.writeHead(200, {
      'content-type': TYPES[path.extname(chemin).toLowerCase()] || 'application/octet-stream',
      'cache-control': 'no-store',
    });
    reponse.end(corps);
  });
  return new Promise(resolve => {
    serveur.listen(portImpose, '127.0.0.1', () => resolve({ serveur, port: serveur.address().port }));
  });
}

/* Un seul PID ecoute : le seul temoin portable est de reprendre le meme port et
   d'exiger un refus. Une porte qui ne le verifie pas peut mesurer la reponse
   d'un autre serveur, et cette machine en a connu. */
function ecouteurUnique(port) {
  return new Promise(resolve => {
    const essai = http.createServer(() => {});
    essai.once('error', erreur => resolve(erreur.code === 'EADDRINUSE'));
    essai.listen(port, '127.0.0.1', () => essai.close(() => resolve(false)));
  });
}

/* Les ports libres de la plage, dans l ordre, puis des ports ephemeres si la
   plage est saturee. */
async function choisirPorts(nombre) {
  const libres = [];
  for (let port = PLAGE.debut; port <= PLAGE.fin && libres.length < nombre; port += 1) {
    if (await portLibre(port)) libres.push(port);
  }
  while (libres.length < nombre) libres.push(0);
  return libres;
}

function portLibre(port) {
  return new Promise(resolve => {
    const essai = http.createServer(() => {});
    essai.once('error', () => resolve(false));
    essai.listen(port, '127.0.0.1', () => essai.close(() => resolve(true)));
  });
}

/* ---------------------------------------------------- CDP, sans dependance */
/* Node 22 porte un client WebSocket natif : la porte n'ajoute aucune dependance.
   Chromium est lance avec un port de debogage ephemere, comme les captures de
   pro/tools/captures.mjs, et le port est lu dans DevToolsActivePort. */

function lancerChromium(exe, port) {
  const profil = fs.mkdtempSync(path.join(os.tmpdir(), 'pro-gate-chrome-'));
  const arguments_ = [
    '--headless=new', '--remote-debugging-port=' + port, '--user-data-dir=' + profil,
    '--no-first-run', '--no-default-browser-check', '--disable-gpu',
    '--disable-dev-shm-usage', '--hide-scrollbars', '--force-color-profile=srgb',
    '--disable-lcd-text', '--font-render-hinting=none', '--no-sandbox',
    '--disable-extensions', '--disable-background-networking', '--disable-sync',
    '--disable-component-update', '--no-pings', '--metrics-recording-only',
    '--disable-domain-reliability', '--disable-breakpad', 'about:blank',
  ];
  const enfant = spawn(exe, arguments_, { stdio: ['ignore', 'pipe', 'pipe'] });
  const journal = [];
  enfant.stdout.on('data', morceau => journal.push(String(morceau)));
  enfant.stderr.on('data', morceau => journal.push(String(morceau)));
  /* La sortie complete du processus, attendue avant tout retrait du profil.
     #161 : sous Windows, kill() rend la main avant que le processus ne soit
     fini et que ses verrous ne soient relaches, et le rmSync qui suivait
     immediatement echouait en silence, d'ou les repertoires pro-gate-chrome-*
     qui s'accumulaient dans %TEMP%. */
  const sortie = new Promise(resolve => {
    enfant.once('exit', () => resolve(true));
    enfant.once('error', () => resolve(true));
  });
  return { enfant, profil, journal, sortie };
}

async function attendreDevtools(lance) {
  const fichier = path.join(lance.profil, 'DevToolsActivePort');
  const debut = Date.now();
  while (!fs.existsSync(fichier)) {
    if (Date.now() - debut > 25000) {
      throw new Error('Chromium ne repond pas ; journal : ' + lance.journal.join('').slice(-600));
    }
    await dormir(100);
  }
  await dormir(60);
  const lignes = fs.readFileSync(fichier, 'utf8').split('\n');
  return { port: Number(lignes[0]), chemin: (lignes[1] || '').trim() };
}

/* Retrait d'un profil temporaire, avec retries espacees : un processus enfant
   de Chromium peut tenir encore un verrou quelques instants apres la sortie du
   parent, et sous Windows un verrou tenu fait echouer rmSync. Douze essais a
   250 ms, puis abandon silencieux : un profil qui resiste ne doit pas faire
   echouer la porte (#161), il restera a retirer a la main. */
async function retirerProfil(profil) {
  for (let essai = 0; essai < 12; essai += 1) {
    try {
      fs.rmSync(profil, { recursive: true, force: true });
      return true;
    } catch (erreur) {
      await dormir(250);
    }
  }
  return false;
}

/* Arret de Chromium puis retrait de son profil, dans cet ordre (#161). L'arret
   propre passe par Browser.close tant que le socket de debogage est ouvert :
   Chromium ferme alors lui-meme ses processus enfants et relache ses verrous,
   ce qu'un kill ne garantit pas. Vient ensuite l'attente de la sortie complete
   du processus, l'evenement exit et non l'appel a kill(), bornee par un delai
   avec kill en repli, puis le retrait du profil qui reessaie si un verrou
   persiste. Rien de tout cela ne fait echouer la porte : un profil qui
   resiste est laisse la, sans bruit. */
async function arreterChromium(lance, bureau) {
  if (bureau) {
    try {
      /* Borne : un socket deja mort peut laisser la promesse sans reponse. */
      await Promise.race([bureau.envoyer('Browser.close'), dormir(5000).then(() => 'delai')]);
    } catch (erreur) { /* deja mort */ }
  } else {
    try { lance.enfant.kill(); } catch (erreur) { /* deja mort */ }
  }
  const sorti = await Promise.race([lance.sortie, dormir(8000).then(() => false)]);
  if (!sorti) {
    try { lance.enfant.kill(); } catch (erreur) { /* deja mort */ }
    await Promise.race([lance.sortie, dormir(8000).then(() => false)]);
  }
  await retirerProfil(lance.profil);
}

const entrees = new Map();

class Bureau {
  constructor(ws) {
    this.ws = ws; this.id = 0; this.attente = new Map(); this.ecouteurs = [];
  }
  static async ouvrir(port, chemin) {
    const ws = new WebSocket('ws://127.0.0.1:' + port + chemin);
    const bureau = new Bureau(ws);
    ws.onmessage = evenement => {
      const message = JSON.parse(evenement.data);
      if (message.id && bureau.attente.has(message.id)) {
        const { resolve, reject } = bureau.attente.get(message.id);
        bureau.attente.delete(message.id);
        if (message.error) reject(new Error(entrees.get(message.id) + ' : ' + (message.error.message || JSON.stringify(message.error)) + ' ' + (message.error.data || '')));
        else resolve(message.result);
      } else if (message.method) {
        for (const ecouteur of bureau.ecouteurs.slice()) ecouteur(message);
      }
    };
    await new Promise((resolve, reject) => {
      ws.onopen = resolve;
      ws.onerror = () => reject(new Error('WebSocket de debogage refuse'));
    });
    return bureau;
  }
  envoyer(methode, params = {}, session) {
    const id = (this.id += 1);
    const charge = { id, method: methode, params };
    if (session) charge.sessionId = session;
    entrees.set(id, methode);
    return new Promise((resolve, reject) => {
      this.attente.set(id, { resolve, reject });
      this.ws.send(JSON.stringify(charge));
    });
  }
  attendre(predicat, timeout = 30000) {
    return new Promise((resolve, reject) => {
      const minuteur = setTimeout(() => reject(new Error('evenement absent apres ' + timeout + ' ms')), timeout);
      const ecouteur = message => {
        if (!predicat(message)) return;
        clearTimeout(minuteur);
        this.ecouteurs = this.ecouteurs.filter(x => x !== ecouteur);
        resolve(message);
      };
      this.ecouteurs.push(ecouteur);
    });
  }
  fermer() { try { this.ws.close(); } catch (erreur) { /* deja ferme */ } }
}

/* --------------------------------------------------------- PNG, a la main */
/* Comparer des pixels demande de decoder les captures. zlib de Node suffit : pas
   de dependance pour lire un PNG non entrelace a huit bits, ce que Chromium
   produit. Les quatre filtres de ligne sont implementes, et un format inattendu
   est une erreur nommee, jamais une comparaison silencieusement fausse. */
function decoderPng(tampon) {
  if (tampon.readUInt32BE(0) !== 0x89504e47) throw new Error('la capture n est pas un PNG');
  let position = 8;
  let entete = null;
  const donnees = [];
  while (position < tampon.length) {
    const longueur = tampon.readUInt32BE(position);
    const type = tampon.toString('latin1', position + 4, position + 8);
    const corps = tampon.subarray(position + 8, position + 8 + longueur);
    if (type === 'IHDR') {
      entete = {
        largeur: corps.readUInt32BE(0), hauteur: corps.readUInt32BE(4),
        bits: corps[8], couleur: corps[9], entrelacement: corps[12],
      };
    } else if (type === 'IDAT') donnees.push(corps);
    else if (type === 'IEND') break;
    position += 12 + longueur;
  }
  if (!entete) throw new Error('IHDR absent de la capture');
  if (entete.bits !== 8 || entete.entrelacement !== 0) {
    throw new Error('PNG non gere : ' + entete.bits + ' bits, entrelacement ' + entete.entrelacement);
  }
  const canaux = { 0: 1, 2: 3, 4: 2, 6: 4 }[entete.couleur];
  if (!canaux) throw new Error('type de couleur PNG non gere : ' + entete.couleur);
  const brut = zlib.inflateSync(Buffer.concat(donnees));
  const pas = entete.largeur * canaux;
  const lignes = Buffer.alloc(entete.hauteur * pas);
  let source = 0;
  for (let y = 0; y < entete.hauteur; y += 1) {
    const filtre = brut[source];
    source += 1;
    const ligne = brut.subarray(source, source + pas);
    source += pas;
    const precedente = y ? lignes.subarray((y - 1) * pas, y * pas) : null;
    const courante = lignes.subarray(y * pas, (y + 1) * pas);
    for (let x = 0; x < pas; x += 1) {
      const a = x >= canaux ? courante[x - canaux] : 0;
      const b = precedente ? precedente[x] : 0;
      const c = precedente && x >= canaux ? precedente[x - canaux] : 0;
      let valeur = ligne[x];
      if (filtre === 1) valeur += a;
      else if (filtre === 2) valeur += b;
      else if (filtre === 3) valeur += (a + b) >> 1;
      else if (filtre === 4) {
        const p = a + b - c;
        const pa = Math.abs(p - a);
        const pb = Math.abs(p - b);
        const pc = Math.abs(p - c);
        valeur += pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
      } else if (filtre !== 0) throw new Error('filtre PNG inconnu : ' + filtre);
      courante[x] = valeur & 0xff;
    }
  }
  const rgb = Buffer.alloc(entete.largeur * entete.hauteur * 3);
  for (let i = 0; i < entete.largeur * entete.hauteur; i += 1) {
    if (canaux >= 3) {
      rgb[i * 3] = lignes[i * canaux];
      rgb[i * 3 + 1] = lignes[i * canaux + 1];
      rgb[i * 3 + 2] = lignes[i * canaux + 2];
    } else {
      rgb[i * 3] = lignes[i * canaux];
      rgb[i * 3 + 1] = lignes[i * canaux];
      rgb[i * 3 + 2] = lignes[i * canaux];
    }
  }
  return { largeur: entete.largeur, hauteur: entete.hauteur, rgb };
}

/* Le compte des pixels differents par palier, le delta maximal et la boite des
   differences. Un delta de 1 ou 2 est le bruit d'un fond degrade ; un texte qui
   bouge donne des deltas de plusieurs dizaines, donc le seuil de la porte est 3. */
function comparerImages(a, b) {
  if (a.largeur !== b.largeur || a.hauteur !== b.hauteur) {
    return { tailles: [a.largeur, a.hauteur, b.largeur, b.hauteur] };
  }
  let differents = 0; let deltaUn = 0; let deltaTrois = 0; let deltaMax = 0;
  let x0 = Infinity; let y0 = Infinity; let x1 = -1; let y1 = -1;
  for (let i = 0; i < a.largeur * a.hauteur; i += 1) {
    const d = Math.max(
      Math.abs(a.rgb[i * 3] - b.rgb[i * 3]),
      Math.abs(a.rgb[i * 3 + 1] - b.rgb[i * 3 + 1]),
      Math.abs(a.rgb[i * 3 + 2] - b.rgb[i * 3 + 2]),
    );
    if (d === 0) continue;
    differents += 1;
    if (d <= 1) deltaUn += 1;
    if (d >= 3) {
      deltaTrois += 1;
      const x = i % a.largeur;
      const y = Math.floor(i / a.largeur);
      if (x < x0) x0 = x;
      if (y < y0) y0 = y;
      if (x > x1) x1 = x;
      if (y > y1) y1 = y;
    }
    if (d > deltaMax) deltaMax = d;
  }
  return { differents, deltaUn, deltaTrois, deltaMax, boite: x1 < 0 ? null : [x0, y0, x1, y1] };
}

/* Rogne une image : le bloc est pose au coin haut gauche du viewport, donc les
   coordonnees du cadre sont aussi celles de la prise. Une demande qui depasse
   l'image est ramenee dans ses bornes, jamais silencieusement acceptee. */
function rogner(image, x, y, largeur, hauteur) {
  const l = Math.min(largeur, image.largeur - x);
  const h = Math.min(hauteur, image.hauteur - y);
  if (l <= 0 || h <= 0) throw new Error('rognage hors de la capture : ' + [x, y, largeur, hauteur].join(','));
  const rgb = Buffer.alloc(l * h * 3);
  for (let ligne = 0; ligne < h; ligne += 1) {
    const source = ((y + ligne) * image.largeur + x) * 3;
    image.rgb.copy(rgb, ligne * l * 3, source, source + l * 3);
  }
  return { largeur: l, hauteur: h, rgb };
}

/* ------------------------------------------------------- lecture du contrat */
/* La table de pro/MODULES.md est la source des modules et de leurs slots. Une
   ligne illisible est un constat, pas un silence : la porte ne devine pas. */
function lireContrat(racine) {
  const chemin = path.join(racine, CONTRAT);
  if (!fs.existsSync(chemin)) return { erreur: CONTRAT + ' introuvable', modules: [], illisibles: [] };
  const lignes = fs.readFileSync(chemin, 'utf8').split('\n');
  const modules = [];
  const illisibles = [];
  let dansTable = false;
  for (const brute of lignes) {
    const ligne = brute.replace(/\r$/, '');
    if (/^##\s+Table/.test(ligne)) { dansTable = true; continue; }
    if (dansTable && /^##\s/.test(ligne)) break;
    if (!dansTable || !ligne.startsWith('|')) continue;
    if (/^\|\s*-/.test(ligne) || /\|\s*Carte\s*\|/.test(ligne)) continue;
    const cellules = ligne.split('|').slice(1, -1).map(cellule => cellule.trim());
    if (cellules.length < 4) { illisibles.push(ligne); continue; }
    const fichiers = cellules[2].match(/`css\/([a-z0-9-]+)\.css`[^`]*`js\/([a-z0-9-]+)\.js`/);
    const slots = [...cellules[3].matchAll(/`(#[a-z0-9-]+)`/g)].map(m => m[1]);
    if (!fichiers || !slots.length) { illisibles.push(ligne); continue; }
    modules.push({
      carte: cellules[0].replace(/[`|]/g, '').trim(),
      nom: fichiers[2],
      css: 'pro/css/' + fichiers[1] + '.css',
      js: 'pro/js/' + fichiers[2] + '.js',
      slots,
    });
  }
  if (!modules.length) illisibles.push('aucune ligne de module lisible dans la table');
  return { modules, illisibles };
}
/* --------------------------------------------------------------- la porte */

const resultats = new Map();
function noter(numero, nom, constats, resume) {
  resultats.set(numero, { numero, nom, constats, resume });
}

/* Les etats ouverts, pour que le rapport puisse sortir meme si un controle
   jette : une porte qui meurt sur une exception ne mesure rien et ne le dit pas. */
const ouverts = [];

async function mesurer(racine, contrat, contexte) {
  const duree = { debut: Date.now() };
  /* Ce que la porte n a pas mesure, ou n a pas exige, et qui ne doit pas
     disparaitre quand le controle qui le porte echoue pour une autre raison :
     ces lignes sortent en entete du rapport, avant les neuf controles. */
  const mentions = [];
  const modules = contrat.modules || [];

  /* ---------------------------------------------------- 7. ponctuation */
  {
    const constats = [];
    const compte = new Map(PONCTUATION.map(point => [point, 0]));
    /* Le temoin : une chaine qui porte les neuf codepoints, construite par
       codepoint pour que ce fichier reste propre, et que le detecteur doit voir
       exactement une fois chacun. Une porte qui ne sait pas voir un interdit ne
       prouve rien. */
    const temoin = PONCTUATION.map(point => 'a' + String.fromCodePoint(point) + 'b').join(' ');
    const vus = new Map(PONCTUATION.map(point => [point, 0]));
    for (const caractere of temoin) {
      const point = caractere.codePointAt(0);
      if (vus.has(point)) vus.set(point, vus.get(point) + 1);
    }
    const manquants = [...vus.entries()].filter(([, nombre]) => nombre !== 1)
      .map(([point]) => 'U+' + point.toString(16).toUpperCase().padStart(4, '0'));
    if (manquants.length) {
      constats.push('temoin : ' + manquants.join(', ') + ' non vu(s) exactement une fois, le detecteur est faux et ne prouve rien');
    }
    const fichiers = [];
    const marcher = dossier => {
      for (const entree of fs.readdirSync(dossier, { withFileTypes: true })) {
        const complet = path.join(dossier, entree.name);
        if (entree.isDirectory()) marcher(complet);
        else fichiers.push(complet);
      }
    };
    const dossierPro = path.join(racine, 'pro');
    if (fs.existsSync(dossierPro)) marcher(dossierPro);
    /* Depuis #152 la page Pro est servie a la racine : elle n est plus dans
       pro/ et le scan l ajoute explicitement, comme la porte elle-meme. */
    const pageRacine = path.join(racine, PAGE);
    if (fs.existsSync(pageRacine)) fichiers.push(pageRacine);
    /* Ce que la carte livre est scanne aussi : la porte ne s'exempte pas. */
    fichiers.push(ICI);
    let occurrences = 0;
    for (const fichier of fichiers) {
      const texte = fs.readFileSync(fichier).toString('utf8');
      if (!texte.length) continue;
      let ligne = 1;
      let colonne = 0;
      for (const caractere of texte) {
        if (caractere === '\n') { ligne += 1; colonne = 0; continue; }
        colonne += 1;
        const point = caractere.codePointAt(0);
        if (!compte.has(point)) continue;
        compte.set(point, compte.get(point) + 1);
        occurrences += 1;
        if (occurrences <= 12) {
          const relatif = path.relative(racine, fichier) || path.basename(fichier);
          constats.push(relatif + ':' + ligne + ':' + colonne + ' porte U+'
            + point.toString(16).toUpperCase().padStart(4, '0'));
        }
      }
    }
    if (occurrences > 12) constats.push(occurrences + ' occurrences en tout, les douze premieres sont ci-dessus');
    noter(7, 'ponctuation', constats, fichiers.length + ' fichiers scannes, 9 codepoints surveilles, '
      + 'temoin vu 9 sur 9, ' + occurrences + ' occurrence(s) interdite(s)');
  }

  /* ------------------------------------- etat mesure : la page et ses modules */
  const C = await contexte.page({ nom: 'mesuree' });
  ouverts.push(C);

  /* Le compteur de Reperes s'anime au chargement : on le laisse finir avant de
     le lire, sinon la comparaison sans JavaScript mesure un etat transitoire et
     accuserait la page sans execution d'etre fausse. Trois lectures identiques
     d'affilee valent valeur finale, et la duree est bornee. */
  await C.evaluer(`(() => {
    const el = document.getElementById('reperes');
    if (el) el.scrollIntoView({ block: 'center', behavior: 'instant' });
    window.scrollTo({ top: 0, behavior: 'instant' });
    return true;
  })()`);
  const lireCompteurs = () => C.evaluer("[...document.querySelectorAll('#reperes .fact-num')].map(e => e.textContent.trim()).join('|')");
  let compteursPrecedents = null;
  for (let essai = 0, stables = 0; essai < 40 && stables < 3; essai += 1) {
    const valeur = await lireCompteurs();
    if (valeur === compteursPrecedents) stables += 1;
    else stables = 0;
    compteursPrecedents = valeur;
    if (stables < 3) await dormir(120);
  }

  const etatC = await C.evaluer(`(() => {
    const nom = el => el.tagName.toLowerCase() + (el.id ? '#' + el.id : '')
      + (typeof el.className === 'string' && el.className.trim() ? '.' + el.className.trim().split(/\\s+/).join('.') : '');
    const rect = el => { const b = el.getBoundingClientRect(); return [Math.round(b.width), Math.round(b.height)]; };
    /* Qui declare le display du slot, et dans quelle feuille. Le contrat
       autorise un module a donner une boite a son propre slot, dans son
       propre CSS ; il ne l'autorise pas a en donner une au slot d'un autre,
       ni a faire peindre un slot resté vide. La porte lit donc la feuille qui
       gagne, pas seulement la valeur calculee : la valeur seule ne dit pas
       qui l'a posee. L'attribution retient la derniere regle du CSSOM dont le
       selecteur correspond et dont la valeur declaree est celle qu'on
       observe, ce qui suffit tant qu'aucune feuille ne declare la meme chose
       avec une specificite superieure plus tot dans la cascade. */
    const declarantDe = sel => {
      let trouve = null;
      const vise = getComputedStyle(sel).display;
      const marcher = regles => {
        for (const regle of regles) {
          if (regle.selectorText && regle.style && regle.style.display) {
            let correspond = false;
            try { correspond = sel.matches(regle.selectorText); } catch (erreur) { correspond = false; }
            if (correspond && regle.style.display === vise) {
              trouve = { selecteur: regle.selectorText.slice(0, 120), valeur: regle.style.display, feuille: null };
            }
          }
          if (regle.cssRules && regle.cssRules.length) marcher(regle.cssRules);
        }
      };
      for (const feuille of document.styleSheets) {
        let regles = null;
        try { regles = feuille.cssRules; } catch (erreur) { continue; }
        const avant = trouve;
        marcher(regles);
        if (trouve !== avant) {
          trouve.feuille = feuille.href ? feuille.href.replace(/^https?:[\/]+[^/]+/, '') : 'feuille en ligne';
        }
      }
      return trouve;
    };
    return {
      langue: document.documentElement.lang,
      hauteur: document.documentElement.scrollHeight,
      slots: [...document.querySelectorAll('[id^="slot-"]')].map(s => ({
        id: s.id, data: s.getAttribute('data-slot'), display: getComputedStyle(s).display,
        rects: s.getClientRects().length, boite: rect(s),
        declarant: (() => { try { return declarantDe(s); } catch (erreur) { return null; } })(),
        enfants: [...s.children].map(e => ({
          sel: nom(e), boite: rect(e),
          /* Un enfant masque volontairement ne peint rien et c'est voulu :
             l'attribut hidden ou un display: none le disent. La porte le note
             pour l'exempter de la regle de peinture, sans l'exempter de la
             declaration dans RACINES. */
          masque: e.hidden === true || getComputedStyle(e).display === 'none',
        })),
      })),
      evenements: window.__signaux ? window.__signaux.slice() : null,
      erreurs: window.__erreurs ? window.__erreurs.slice() : [],
      compteurs: [...document.querySelectorAll('#reperes .fact-num')].map(e => e.textContent.trim()),
      ulCerts: (() => {
        const u = document.querySelector('ul.certs');
        return u ? { display: getComputedStyle(u).display, h: Math.round(u.getBoundingClientRect().height) } : null;
      })(),
      zIndex: (() => {
        const out = [];
        for (const el of document.querySelectorAll('*')) {
          const st = getComputedStyle(el);
          if (st.zIndex === 'auto') continue;
          out.push({
            sel: nom(el), valeur: Number(st.zIndex), position: st.position,
            slot: (el.closest('.pro-slot') || {}).id || null,
          });
        }
        return out;
      })(),
    };
  })()`);

  /* Une exception au chargement est un fait a dire, pas un detail a taire, et
     elle est rattachee au controle des slots parce que c est le premier. */
  const erreursChargement = (etatC.erreurs || []).slice(0, 4);

  /* ------------------------------------------------------------- 1. slots */
  {
    const constats = [];
    const masques = [];
    const boites = [];
    let vides = 0;
    for (const erreur of erreursChargement) constats.push('exception au chargement : ' + erreur);
    const parId = new Map(etatC.slots.map(slot => [slot.id, slot]));
    const attendus = Object.keys(RACINES);
    for (const id of attendus) if (!parId.has(id)) constats.push('slot absent : #' + id);
    for (const slot of etatC.slots) {
      if (!attendus.includes(slot.id)) constats.push('slot non declare a la porte : #' + slot.id + ' (ajouter sa ligne dans RACINES)');
    }
    const moduleDuSlot = new Map();
    for (const module of modules) for (const slot of module.slots) moduleDuSlot.set(slot.slice(1), module.nom);
    for (const slot of etatC.slots) {
      if (!attendus.includes(slot.id)) continue;
      if (!slot.data) constats.push('#' + slot.id + ' ne porte pas data-slot');
      else if (moduleDuSlot.size && moduleDuSlot.get(slot.id) !== slot.data) {
        constats.push('#' + slot.id + ' porte data-slot="' + slot.data + '" alors que ' + CONTRAT
          + ' l attribue a ' + (moduleDuSlot.get(slot.id) || 'personne'));
      }
      /* Le contrat dit deux choses distinctes, et la porte les separe. Vide, un
         slot ne cree aucune boite : display: contents, zero rectangle. Rempli,
         ses enfants suivent le flux du parent, et un module qui veut une boite
         la declare dans son propre CSS : la porte lit donc la feuille qui pose
         le display, et refuse une boite posee par une autre feuille que celle du
         module nomme par data-slot. La premiere version de ce controle refusait
         toute boite, y compris celle qu'un module pose sur son propre slot ; le
         contrat l'autorise, la porte le mesure au lieu de le supposer. */
      if (!slot.enfants.length) {
        vides += 1;
        if (slot.display !== 'contents') {
          constats.push('#' + slot.id + ' est vide et vaut display: ' + slot.display
            + ' au lieu de contents : un slot vide ne cree aucune boite');
        }
        if (slot.rects !== 0 || slot.boite[0] !== 0 || slot.boite[1] !== 0) {
          constats.push('#' + slot.id + ' est vide et cree une boite (' + slot.boite[0] + 'x' + slot.boite[1]
            + ', ' + slot.rects + ' rectangle(s)) : un slot vide ne peint rien');
        }
      } else if (slot.display !== 'contents') {
        const declarant = slot.declarant;
        const feuille = declarant && declarant.feuille ? declarant.feuille : null;
        const attendue = '/css/' + (slot.data || '?') + '.css';
        if (!feuille || !feuille.endsWith(attendue)) {
          constats.push('#' + slot.id + ' vaut display: ' + slot.display + ', declare par '
            + (feuille || 'aucune feuille identifiee') + ' ['
            + (declarant && declarant.selecteur ? declarant.selecteur : 'aucun selecteur')
            + '] : seul le module du slot peut lui donner une boite, pro/css/' + (slot.data || '?') + '.css');
        } else {
          boites.push('#' + slot.id + ' en ' + slot.display + ' par ' + feuille);
        }
      }
      const attendu = RACINES[slot.id];
      const vus = slot.enfants.map(enfant => enfant.sel);
      if (vus.length !== attendu.length) {
        constats.push('#' + slot.id + ' porte ' + vus.length + ' enfant(s) [' + vus.join(', ') + '] au lieu de '
          + attendu.length + ' [' + attendu.join(', ') + ']');
      } else {
        for (const [i, sel] of attendu.entries()) {
          if (slot.enfants[i].sel !== sel) {
            constats.push('#' + slot.id + ' enfant ' + i + ' : ' + slot.enfants[i].sel + ' au lieu de ' + sel
              + ' (un module remplit le slot d un autre ?)');
          }
        }
      }
      for (const enfant of slot.enfants) {
        /* Un enfant masque volontairement (attribut hidden, ou display: none
           calcule) ne peint rien par construction : #6 tient son ecran masque
           jusqu au geste. Ce n'est pas une faute. Un enfant visible qui ne peint
           rien le reste, et un enfant masque doit tout de meme figurer dans
           RACINES : la declaration, elle, n'a pas d'exemption. */
        if (enfant.masque) { masques.push('#' + slot.id + ' ' + enfant.sel); continue; }
        if (enfant.boite[0] === 0 || enfant.boite[1] === 0) {
          constats.push('#' + slot.id + ' : ' + enfant.sel + ' ne peint rien (' + enfant.boite[0] + 'x' + enfant.boite[1] + ')');
        }
      }
    }
    const peints = etatC.slots.filter(slot => slot.enfants.length > 0).length;
    noter(1, 'slots', constats, etatC.slots.length + ' slots, ' + peints + ' remplis, ' + vides + ' vides, '
      + 'les vides en display: contents et sans boite, '
      + (boites.length ? boites.length + ' boite(s) posee(s) par la feuille du module lui-meme ['
        + boites.join(', ') + ']' : 'aucun slot rempli ne porte de boite')
      + ', ' + masques.length + ' enfant(s) masque(s) volontairement et exempte(s) de la peinture ['
      + masques.join(', ') + ']');
  }

  /* ------------------------------------------------------ 2. module_ready */
  {
    const constats = [];
    const liste = etatC.evenements;
    if (liste === null) constats.push('le collecteur pose avant chargement n a pas tourne : aucun evenement lisible');
    const evenements = liste || [];
    const peint = new Map();
    for (const module of modules) {
      peint.set(module.nom, module.slots.some(slot => {
        const etat = etatC.slots.find(candidat => '#' + candidat.id === slot);
        return etat ? etat.enfants.length > 0 : false;
      }));
    }
    const parModule = new Map();
    for (const detail of evenements) {
      const nom = detail && detail.module;
      const module = modules.find(candidat => candidat.nom === nom);
      if (!module) {
        constats.push('evenement pour un module hors table : ' + JSON.stringify(detail));
        continue;
      }
      const cles = Object.keys(detail).sort().join(',');
      if (cles !== 'module,slot') constats.push('pro:module-ready de ' + nom + ' porte detail = {' + cles + '} au lieu de {module, slot}');
      if (!module.slots.includes(detail.slot)) {
        constats.push('pro:module-ready de ' + nom + ' annonce slot ' + JSON.stringify(detail.slot)
          + ', hors de ses slots [' + module.slots.join(', ') + ']');
      }
      parModule.set(nom, (parModule.get(nom) || 0) + 1);
    }
    for (const module of modules) {
      const nombre = parModule.get(module.nom) || 0;
      if (peint.get(module.nom) && nombre !== 1) {
        constats.push(module.nom + ' peint mais annonce ' + nombre + ' pro:module-ready au lieu de 1');
      }
      if (!peint.get(module.nom) && nombre !== 0) {
        constats.push(module.nom + ' ne peint rien mais annonce ' + nombre + ' pro:module-ready (une coquille sort sans bruit)');
      }
    }
    noter(2, 'module_ready', constats, evenements.length + ' evenements pour '
      + [...peint.values()].filter(Boolean).length + ' modules qui peignent, ' + modules.length + ' modules dans la table');
  }

  /* --------------------------------------------------------- 6. empilement */
  {
    const constats = [];
    const mesurees = etatC.zIndex;
    let couchesVues = 0;
    for (const couche of COUCHES) {
      const trouvees = mesurees.filter(mesuree => mesuree.sel.split('.').includes(couche.classe));
      if (!trouvees.length) continue;
      couchesVues += 1;
      for (const trouvee of trouvees) {
        if (trouvee.valeur !== couche.valeur) {
          constats.push(couche.role + ' (' + trouvee.sel + ') monte a ' + trouvee.valeur
            + ' au lieu de ' + couche.valeur + ' sur l echelle');
        }
      }
    }
    for (const mesuree of mesurees) {
      if (!ECHELLE.includes(mesuree.valeur)) {
        constats.push(mesuree.sel + ' porte z-index ' + mesuree.valeur + ', hors de l echelle [' + ECHELLE.join(', ') + ']');
        continue;
      }
      if (!mesuree.slot) continue;
      /* Dans un slot, la place est fixee par le contrat : 20 pour la barre de
         navigation, 30 pour le pop-up de demarrage, 25 pour le voile d un
         module. Une autre valeur est hors echelle, meme si elle figure dans la
         liste, et la porte dit laquelle. */
      const attendu = mesuree.slot === 'slot-nav' ? 20 : mesuree.slot === 'slot-retro-boot' ? 30 : 25;
      if (mesuree.valeur !== attendu) {
        constats.push(mesuree.sel + ' est dans #' + mesuree.slot + ' avec z-index ' + mesuree.valeur
          + ' au lieu de ' + attendu);
      }
    }
    noter(6, 'empilement', constats, mesurees.length + ' elements avec z-index, ' + couchesVues
      + ' couches du contrat vues sur ' + COUCHES.length + ', echelle [' + ECHELLE.join(', ') + ']');
  }

  /* ------------------------------------------------------ 4. langue_feuilles */
  {
    const constats = [];
    const scan = await C.evaluer(`(() => {
      const classesDe = selecteur => String(selecteur || '').split('.').slice(1)
        .map(morceau => (morceau.match(/^[A-Za-z0-9_-]+/) || [''])[0]).filter(Boolean);
      const surveillees = ['l-fr', 'l-en', 'fr-only', 'en-only'];
      /* Depuis CSS Nesting, une CSSStyleRule porte elle aussi cssRules (souvent
         vide). Tester cssRules pour decider de recurser sautait donc toutes les
         regles ordinaires et rendait la lecture muette ; c'est la longueur qui
         decide, et le selecteur est lu avant de descendre. */
      const marcher = (regles, trouves) => {
        for (const regle of regles) {
          if (regle.selectorText) {
            const classes = classesDe(regle.selectorText);
            for (const nom of surveillees) {
              if (classes.includes(nom)) trouves.push([nom, regle.selectorText.slice(0, 160)]);
            }
          }
          if (regle.cssRules && regle.cssRules.length) marcher(regle.cssRules, trouves);
        }
      };
      const feuilles = []; const enLigne = []; const illisibles = [];
      for (const feuille of document.styleSheets) {
        let regles = null;
        try { regles = feuille.cssRules; } catch (erreur) { illisibles.push((feuille.href || 'feuille en ligne') + ' : ' + erreur.name); continue; }
        const trouves = [];
        marcher(regles, trouves);
        if (feuille.href && /\\/pro\\/css\\/[^/]+\\.css$/.test(feuille.href)) {
          feuilles.push({ href: feuille.href.replace(/^https?:\\/\\/[^/]+/, ''), trouves });
        } else if (!feuille.href) {
          enLigne.push({ trouves });
        }
      }
      return { feuilles, enLigne, illisibles };
    })()`);
    for (const ligne of scan.illisibles) constats.push('feuille illisible : ' + ligne);
    for (const attendue of modules.map(module => module.css.replace(/^pro/, '')).sort()) {
      if (!scan.feuilles.some(feuille => feuille.href.endsWith(attendue))) {
        constats.push('feuille de module absente du CSSOM : ' + attendue);
      }
    }
    for (const feuille of scan.feuilles) {
      for (const [classe, selecteur] of feuille.trouves) {
        constats.push(feuille.href + ' style .' + classe + ' : ' + selecteur);
      }
    }
    /* Le temoin : la feuille inline de la page porte les quatre classes. Si le
       meme lecteur ne les voit pas la, il ne prouve rien sur les modules. */
    const temoin = new Set();
    for (const feuille of scan.enLigne) for (const [classe] of feuille.trouves) temoin.add(classe);
    const manquants = ['l-fr', 'l-en', 'fr-only', 'en-only'].filter(classe => !temoin.has(classe));
    if (manquants.length) {
      constats.push('temoin : le garde-fou inline ne montre pas .' + manquants.join(', .')
        + ' au meme lecteur, la lecture du CSSOM est muette');
    }
    noter(4, 'langue_feuilles', constats, scan.feuilles.length + ' feuilles de module lues dans le CSSOM, '
      + 'temoin inline ' + temoin.size + '/4 classes vues, '
      + scan.feuilles.reduce((nombre, feuille) => nombre + feuille.trouves.length, 0) + ' selecteur(s) de langue dans les modules');
  }

  /* ---------------------------------------------------- 5. langue_ecritures */
  {
    const constats = [];
    let resume = 'bascule impossible, rien a comparer';
    const bascule = await C.evaluer(`(() => {
      const net = texte => String(texte || '').replace(/\\s+/g, ' ').trim();
      /* Un texte rendu invisible par un ancetre (les paires .fr-fr/.fr-en de
         timeline sont masquees sur leur parent, pas sur chaque segment) suit
         la bascule exactement comme un texte rendu invisible sur l'element
         lui-meme : getComputedStyle ne tient pas compte du parent, il faut
         donc remonter la chaine. Sans cela un .fr-seg "juil." reste lu dans
         les deux langues et devient un faux marqueur. */
      const cache = el => {
        for (let n = el; n; n = n.parentElement) {
          const st = getComputedStyle(n);
          if (st.display === 'none' || st.visibility === 'hidden') return true;
        }
        return false;
      };
      const lire = () => {
        const out = {};
        for (const slot of document.querySelectorAll('.pro-slot')) {
          let i = 0;
          for (const el of slot.querySelectorAll('*')) {
            /* Une feuille <style> (y compris SVG, ou tagName est "style" en
               minuscules) et un <script> ne portent pas de texte ecrit : leur
               contenu est du CSS ou du JS. Le lire comme une chaine traduite
               faisait un marqueur des "font-family"/"font-size"/"font-weight"
               injectes par explorer-anim dans #slot-explorer-anim. Sauter
               l'element avant de compter i garde la cle identique en FR et EN. */
            const balise = el.tagName.toLowerCase();
            if (balise === 'style' || balise === 'script') continue;
            i += 1;
            const cle = slot.id + '#' + i + ':' + balise;
            const visible = !cache(el);
            let propre = '';
            for (const noeud of el.childNodes) if (noeud.nodeType === 3) propre += noeud.textContent;
            out[cle + ' texte'] = visible ? net(propre) : '';
            out[cle + ' aria-label'] = net(el.getAttribute('aria-label'));
            out[cle + ' title'] = net(el.getAttribute('title'));
            out[cle + ' alt'] = net(el.getAttribute('alt'));
          }
        }
        return out;
      };
      const fr = lire();
      const bouton = document.querySelector('[data-lang-set="en"]');
      if (!bouton) return { erreur: 'aucun bouton [data-lang-set="en"] dans la page' };
      bouton.click();
      const en = lire();
      const paires = [];
      for (const el of document.querySelectorAll('.l-fr')) {
        const boite = el.parentElement;
        const jumelle = boite ? boite.querySelector('.l-en') : null;
        if (jumelle) paires.push([net(el.textContent), net(jumelle.textContent)]);
      }
      for (const el of document.querySelectorAll('*')) {
        for (const attribut of el.attributes) {
          if (!/^data-.*-fr$/.test(attribut.name)) continue;
          const jumelle = el.getAttribute(attribut.name.replace(/-fr$/, '-en'));
          if (jumelle) paires.push([net(attribut.value), net(jumelle)]);
        }
      }
      return { fr, en, paires, langue: document.documentElement.lang };
    })()`);
    if (bascule.erreur) {
      constats.push(bascule.erreur);
    } else if (bascule.langue !== 'en') {
      constats.push('la bascule n a pas eu lieu : documentElement.lang vaut ' + JSON.stringify(bascule.langue));
    } else {
      const mots = texte => String(texte).toLowerCase().match(/[a-z\u00e0-\u00f6\u00f8-\u00ff]{4,}/g) || [];
      /* Un marqueur est un mot francais que la page elle-meme traduit : present
         dans le cote francais d une paire, absent du cote anglais. Une chaine
         identique dans les deux langues qui porte un marqueur n a pas suivi la
         bascule ; "Docker" ou "Terraform" n en sont pas, et c est la difference
         entre un nom propre et un oubli. */
      const marqueurs = new Set();
      for (const [fr, en] of bascule.paires) {
        const dansEn = new Set(mots(en));
        for (const mot of mots(fr)) if (!dansEn.has(mot)) marqueurs.add(mot);
      }
      const cles = Object.keys(bascule.fr);
      const clesEn = new Set(Object.keys(bascule.en));
      const disparue = cles.find(cle => !clesEn.has(cle));
      if (disparue) {
        constats.push('la bascule change le nombre d elements ecrits dans les slots (' + disparue + ' disparait en anglais)');
      }
      let changees = 0;
      const immobiles = [];
      for (const cle of cles) {
        const avant = bascule.fr[cle];
        const apres = bascule.en[cle];
        if (avant !== apres) { changees += 1; continue; }
        if (!/[A-Za-z]/.test(avant)) continue;
        const fautifs = mots(avant).filter(mot => marqueurs.has(mot));
        if (fautifs.length) immobiles.push([cle, avant, fautifs]);
      }
      for (const [cle, valeur, fautifs] of immobiles.slice(0, 8)) {
        constats.push(cle + ' garde ' + JSON.stringify(valeur) + ' dans les deux langues (mots que la page traduit : '
          + fautifs.slice(0, 4).join(', ') + ')');
      }
      if (immobiles.length > 8) constats.push(immobiles.length + ' chaines inchangees en tout, les huit premieres sont ci-dessus');
      if (!changees) constats.push('aucune chaine ecrite par un module ne change quand la langue change : la bascule n est pas suivie');
      resume = cles.length + ' chaines ecrites lues dans les slots, ' + changees + ' suivent la bascule, '
        + immobiles.length + ' immobile(s) fautive(s), ' + marqueurs.size + ' marqueurs tires des '
        + bascule.paires.length + ' paires de la page';
    }
    noter(5, 'langue_ecritures', constats, resume);
  }

  /* -------------------------------------------------------- 3. idempotence */
  {
    const constats = [];
    /* Les boites comptees ici suivent la meme regle que les marqueurs du
       controle 8 : elles nomment une classe qu'un module peint aujourd'hui. Une
       classe morte y compte zero avant comme apres le rejeu, donc l egalite est
       vraie sans rien mesurer. #84 a remplace .cc-card, la carte de l arbre
       d avant #72, par .cc-hex, la feuille du nid d hexagones. */
    const signature = `(() => {
      const nom = el => el.tagName.toLowerCase() + (el.id ? '#' + el.id : '')
        + (typeof el.className === 'string' && el.className.trim() ? '.' + el.className.trim().split(/\\s+/).join('.') : '');
      const boites = {};
      for (const sel of ['.nav-dock', '.nav-gap', '.dm-root', '.fr-frise', '.cc-root', '.cc-hex', '.cc-veil']) {
        boites[sel] = document.querySelectorAll(sel).length;
      }
      return {
        slots: [...document.querySelectorAll('.pro-slot')].map(s => [s.id, [...s.children].map(nom)]),
        boites,
        hauteur: document.documentElement.scrollHeight,
        evenements: (window.__signaux || []).length,
        erreurs: (window.__erreurs || []).slice(),
      };
    })()`;
    const avant = await C.evaluer(signature);
    /* Une classe comptee qui vaut zero avant le rejeu est une egalite vraie qui
       ne mesure rien : 0 reste 0, et le rejeu passe. C'est le defaut que #84 a
       trouve sur .cc-card, et la seule facon de le refuser est d'exiger que le
       compteur regarde quelque chose. Le temoin du renommage de .cc-hex, feuille
       et feuille de style, ne rougit que par ce constat-ci. */
    for (const [sel, nombre] of Object.entries(avant.boites)) {
      if (!nombre) {
        constats.push(sel + ' compte zero boite avant le rejeu : l egalite au rejeu porte sur une classe que'
          + ' le module ne peint plus, donc elle ne mesure rien');
      }
    }
    /* La liste des fichiers rejoues se deduit de la table du contrat, pas d'une
       liste ecrite ici : une carte ajoute sa ligne a pro/MODULES.md et son
       fichier est rejoue sans que la porte soit touchee. */
    const fichiersRejoues = modules.length
      ? modules.map(module => module.nom)
      : fs.readdirSync(path.join(racine, 'pro', 'js')).filter(f => f.endsWith('.js')).map(f => f.slice(0, -3));
    const rejeu = await C.evaluer(`(async () => {
      const bilans = [];
      for (const nom of ${JSON.stringify(fichiersRejoues)}) {
        const etat = await new Promise(resolve => {
          const script = document.createElement('script');
          script.src = 'pro/js/' + nom + '.js';
          script.onload = () => resolve('charge');
          script.onerror = () => resolve('absent');
          document.head.appendChild(script);
        });
        bilans.push([nom, etat]);
      }
      await new Promise(resolve => setTimeout(resolve, 400));
      return bilans;
    })()`);
    for (const [nom, etat] of rejeu) if (etat !== 'charge') constats.push('pro/js/' + nom + '.js n a pas pu etre rejoue');
    const apres = await C.evaluer(signature);
    for (const [id, enfants] of avant.slots) {
      const apresSlot = apres.slots.find(([autre]) => autre === id);
      const ceux = apresSlot ? apresSlot[1] : [];
      if (ceux.length !== enfants.length) {
        constats.push('#' + id + ' passe de ' + enfants.length + ' a ' + ceux.length + ' enfant(s) au rejeu ['
          + ceux.join(', ') + ']');
      }
    }
    for (const [sel, nombre] of Object.entries(avant.boites)) {
      if (apres.boites[sel] !== nombre) constats.push(sel + ' passe de ' + nombre + ' a ' + apres.boites[sel] + ' au rejeu');
    }
    if (apres.hauteur !== avant.hauteur) constats.push('la page passe de ' + avant.hauteur + ' a ' + apres.hauteur + ' px au rejeu');
    if (apres.evenements !== avant.evenements) {
      constats.push((apres.evenements - avant.evenements) + ' pro:module-ready de plus au rejeu');
    }
    for (const erreur of apres.erreurs.slice(avant.erreurs.length).slice(0, 4)) {
      constats.push('exception au rejeu : ' + erreur);
    }
    noter(3, 'idempotence', constats, 'les ' + fichiersRejoues.length + ' pro/js/<nom>.js de la table rejoues ('
      + fichiersRejoues.join(', ') + ') : memes racines, memes boites, meme hauteur ('
      + avant.hauteur + ' px), memes ' + avant.evenements + ' evenements, aucune exception');
  }

  /* ------------------------------------- etat de reference : modules bloques */
  const R = await contexte.page({ nom: 'modules bloques', bloques: true });
  ouverts.push(R);

  /* -------------------------------------------------------------- 9. pixels */
  {
    const constats = [];
    const blocs = await C.evaluer(`(() => {
      const nom = el => el.tagName.toLowerCase() + (el.id ? '#' + el.id : '');
      return [...document.querySelectorAll(${JSON.stringify(BLOCS)})].map(el => ({
        sel: nom(el),
        hote: [...el.querySelectorAll('.pro-slot')].some(slot => slot.children.length > 0),
      }));
    })()`);
    const gardes = blocs.filter(bloc => !bloc.hote);
    const ecartes = blocs.filter(bloc => bloc.hote);
    /* Le temoin du piege : la meme page, fond laisse tel quel, en haut du
       document. Il ne fait pas echouer la porte, il chiffre pourquoi elle
       neutralise le fond et compare bloc par bloc. */
    const ancrage = gardes.length ? await contexte.ancrage(C, R) : null;
    let pixels = 0;
    let tranches = 0;
    for (const bloc of gardes) {
      const comparaison = await contexte.comparer(C, R, bloc.sel);
      if (comparaison.constats.length) { for (const constat of comparaison.constats) constats.push(constat); continue; }
      tranches += comparaison.tranches;
      for (const diff of comparaison.diffs) {
        pixels += diff.differents;
        if (diff.deltaTrois) {
          constats.push(bloc.sel + ' : ' + diff.deltaTrois + ' pixels a delta ' + diff.deltaMax + ' dans '
            + diff.taille + (diff.boite ? ' (boite ' + diff.boite.join(',') + ')' : '')
            + (comparaison.diffs.length > 1 ? ' tranche ' + (comparaison.diffs.indexOf(diff) + 1) : ''));
        }
      }
    }
    noter(9, 'pixels', constats, gardes.length + ' blocs hors slots compares sur ' + tranches + ' tranche(s) ('
      + gardes.map(bloc => bloc.sel).join(', ') + '), ' + ecartes.length + ' ecarte(s) car leur slot peint, '
      + pixels + ' pixels differents en tout, fond neutralise, couches fixes masquees'
      + (ancrage ? ' ; temoin sans neutralisation en haut du document : ' + ancrage.deltaUn
        + ' pixels a delta 1 et ' + ancrage.differents + ' differents, c est l ancrage du degrade, pas un deplacement' : ''));
  }

  /* Deux etats ouverts a la fois au maximum : au-dela, Chromium cesse de
     peindre les cibles en arriere-plan et Page.captureScreenshot rend
     "Internal error". Mesure sur cette carte avec quatre etats ouverts. */
  await R.fermer();
  await C.fermer();

  /* ------------------------------------------------ 8. sans JavaScript */
  const N = await contexte.page({ nom: 'sans JavaScript', sansJs: true });
  ouverts.push(N);
  const F = await contexte.page({ nom: 'reference sans JavaScript', sansJs: true, reference: true });
  ouverts.push(F);
  {
    const constats = [];
    const etatN = await N.evaluer(`(() => {
      const compter = sel => document.querySelectorAll(sel).length;
      const ul = document.querySelector('ul.certs');
      return {
        marqueurs: ${JSON.stringify(MARQUEURS)}.map(sel => [sel, compter(sel)]),
        slotEnfants: [...document.querySelectorAll('.pro-slot')].reduce((nombre, slot) => nombre + slot.children.length, 0),
        ulCerts: ul ? {
          display: getComputedStyle(ul).display,
          h: Math.round(ul.getBoundingClientRect().height),
          lis: ul.children.length,
        } : null,
        compteurs: [...document.querySelectorAll('#reperes .fact-num')].map(e => e.textContent.trim()),
        hauteur: document.documentElement.scrollHeight,
      };
    })()`);
    /* Chaque marqueur est compare a ce que la reference porte sans execution :
       la legitimite se mesure, elle ne se declare pas dans une liste. */
    const marqueursF = new Map(await F.evaluer(
      `(${JSON.stringify(MARQUEURS)}).map(sel => [sel, document.querySelectorAll(sel).length])`));
    const legitimes = [];
    const absents = [];
    for (const [sel, nombre] of etatN.marqueurs) {
      const reference = marqueursF.get(sel) || 0;
      if (reference === nombre) { (reference ? legitimes : absents).push(sel); continue; }
      if (!reference) {
        constats.push('sans execution, la page porte ' + nombre + ' ' + sel
          + ' alors que la reference n en porte aucun : une trace de module a ete ecrite dans le HTML');
      } else {
        constats.push('sans execution, ' + sel + ' passe de ' + reference + ' (reference) a ' + nombre
          + ' : le HTML statique a change sans que le contrat le dise');
      }
    }
    if (etatN.slotEnfants) constats.push('sans execution, les slots portent ' + etatN.slotEnfants + ' enfant(s)');
    if (!etatN.ulCerts) constats.push('sans execution, ul.certs a disparu du document');
    else {
      if (etatN.ulCerts.display === 'none') constats.push('sans execution, ul.certs est masquee (display: none) : l ancienne liste doit rester');
      if (!etatN.ulCerts.h) constats.push('sans execution, ul.certs ne peint rien (hauteur 0)');
      if (!etatN.ulCerts.lis) constats.push('sans execution, ul.certs est vide');
    }
    if (etatN.compteurs.join('|') !== etatC.compteurs.join('|')) {
      constats.push('compteur de Reperes sans execution ' + JSON.stringify(etatN.compteurs) + ' au lieu de '
        + JSON.stringify(etatC.compteurs) + ' (valeur finale attendue)');
    }
    /* L egalite geometrique n est exigee que d une carte qui ne change pas la
       page : voir changementDePage. Quand elle ne s applique pas, la porte le dit
       dans sa ligne, et ailleurs que dans cette ligne si le controle echoue pour
       une autre raison : une porte qui se tait sur ce qu elle n a pas mesure
       laisse croire qu elle a tout mesure. */
    const changement = changementDePage(racine);
    if (!changement.egale) {
      mentions.push('controle 8 : egalite geometrique a la reference non exigee ('
        + changement.cause + '), les invariants structurels restent mesures ; le controle 9 '
        + '(modules bloques, 0 pixel) reste la preuve que l ajout de cette carte est statique');
    }
    /* La page sans execution doit egaler celle de l arbre REF, sans execution
       elle aussi : tout ecart est un changement de rendu sans JavaScript, que le
       contrat interdit a un module. La comparaison porte donc sur les cartes qui
       ne changent pas la page ; une carte de contenu, elle, allonge un bloc sans
       qu aucun module n ait bouge, et le controle 9 dit deja que rien n a quitte
       les slots. */
    const etatF = await F.evaluer('(() => ({ hauteur: document.documentElement.scrollHeight }))()');
    const blocs = await N.evaluer(`[...document.querySelectorAll(${JSON.stringify(BLOCS)})]
      .map(el => el.tagName.toLowerCase() + (el.id ? '#' + el.id : ''))`);
    let compares = 0;
    if (changement.egale) {
      for (const sel of blocs) {
        const comparaison = await contexte.comparer(N, F, sel);
        if (comparaison.constats.length) { for (const constat of comparaison.constats) constats.push(constat); continue; }
        compares += 1;
        for (const diff of comparaison.diffs) {
          if (diff.deltaTrois) {
            constats.push(sel + ' : ' + diff.deltaTrois + ' pixels a delta ' + diff.deltaMax
              + ' contre l arbre ' + REF + ' sans execution (tranche ' + (comparaison.diffs.indexOf(diff) + 1) + ')');
          }
        }
      }
    }
    const egalite = changement.egale
      ? compares + ' blocs egaux a la reference ' + REF + ' sans execution (hauteurs '
        + etatN.hauteur + ' et ' + etatF.hauteur + ' px), egalite exigee car ' + changement.cause
      : 'egalite geometrique non exigee car ' + changement.cause + ' : le controle 9 (modules bloques, '
        + '0 pixel) reste la preuve que l ajout de cette carte est statique, ' + blocs.length
        + ' blocs non compares ici';
    noter(8, 'sans_javascript', constats, 'sans execution, ' + (legitimes.length + absents.length)
      + ' marqueurs mesures contre la reference : ' + legitimes.length + ' deja dans son HTML statique ['
      + legitimes.join(', ') + '], ' + absents.length + ' absents des deux cotes, aucune trace de module, '
      + 'ul.certs affichee ('
      + (etatN.ulCerts ? etatN.ulCerts.lis + ' entrees, ' + etatN.ulCerts.h + ' px' : 'absente')
      + '), compteur de Reperes a sa valeur finale ' + JSON.stringify(etatN.compteurs) + ', '
      + egalite);
  }

  duree.fin = Date.now();
  return { duree, mentions };
}
/* --------------------------------------------------------------- rapport */

function rapporter(racine, contrat, duree, infos) {
  console.log('pro-gate : ' + path.resolve(racine) + ' / ' + PAGE);
  console.log('reference : ' + REF + ' (' + REFERENCE.origine + ') pour le controle sans JavaScript, modules bloques pour le controle des pixels');
  console.log('='.repeat(78));
  for (const ligne of infos) console.log(ligne);
  if (contrat.erreur) {
    console.log('KO   0  contrat : ' + contrat.erreur);
    console.log('gate : ROUGE');
    return 1;
  }
  for (const ligne of contrat.illisibles || []) console.log('KO   0  contrat : ligne de table illisible : ' + ligne);
  let rouges = 0;
  const numeros = [...resultats.keys()].sort((a, b) => a - b);
  for (const numero of numeros) {
    const resultat = resultats.get(numero);
    const etiquette = (' ' + numero).slice(-2);
    if (resultat.constats.length) {
      rouges += 1;
      console.log('KO  ' + etiquette + '  ' + resultat.nom);
      for (const constat of resultat.constats) console.log('      - ' + constat);
    } else {
      console.log('ok  ' + etiquette + '  ' + resultat.nom + ' : ' + resultat.resume);
    }
  }
  console.log('-'.repeat(78));
  console.log((numeros.length - rouges) + ' ok, ' + rouges + ' ko sur ' + numeros.length + ' controles');
  const contratCasse = (contrat.illisibles || []).length;
  console.log('gate : ' + (rouges || contratCasse ? 'ROUGE, le contrat de ' + CONTRAT + ' est viole, voir les constats ci-dessus' : 'VERT, le skin Pro tient ses huit regles'));
  console.log('duree : ' + decimal(((duree.fin - duree.debut) / 1000).toFixed(1)) + ' s');
  return rouges || contratCasse ? 1 : 0;
}

/* --------------------------------------------------------- banc de mutants */
/* Chaque mutant casse une regle dans une copie temporaire de l'arbre, hors du
   depot, relit la mutation depuis le disque, puis exige une porte rouge qui
   nomme le controle et le defaut. Une porte qui ne sait pas echouer ne vaut
   rien : c'est exactement le reproche fait a tests.html sur ce perimetre. */

const MUTANTS = [
  {
    nom: 'slot retire de la page',
    controle: 'slots',
    marqueur: 'slot absent : #slot-timeline',
    appliquer: racine => {
      const fichier = path.join(racine, 'index.html');
      const avant = fs.readFileSync(fichier, 'utf8');
      const apres = avant.replace('<div id="slot-timeline" class="pro-slot" data-slot="timeline"></div>', '');
      if (apres === avant) throw new Error('la ligne du slot timeline est introuvable, mutant non applique');
      fs.writeFileSync(fichier, apres);
      return () => !fs.readFileSync(fichier, 'utf8').includes('id="slot-timeline"');
    },
  },
  {
    nom: 'slot rempli qui recoit une boite de la feuille de la page',
    controle: 'slots',
    marqueur: 'seul le module du slot peut lui donner une boite',
    appliquer: racine => {
      const fichier = path.join(racine, 'pro/pro.css');
      fs.appendFileSync(fichier, '\n#slot-domains { display: block; }\n');
      return () => /#slot-domains\s*\{\s*display:\s*block/.test(fs.readFileSync(fichier, 'utf8'));
    },
  },
  {
    nom: 'slot vide qui se met a peindre une boite',
    controle: 'slots',
    marqueur: 'est vide et cree une boite',
    appliquer: racine => {
      /* Depuis #73, certs-coco.js remplit #slot-reperes a l'execution : les
         dix slots sont remplis et la feuille de la page seule ne peut plus
         laisser un slot vide. Le scenario annonce rejoue donc les deux
         moities du risque : la source des Reperes disparait, le module
         laisse son slot vide comme si sa donnee manquait, et la feuille de
         la page pose une boite sur ce slot vide. Ce que le contrat interdit,
         c'est la boite pose par la feuille de la page sur un slot vide, pas
         le defaut de donnee du module, que d'autres controles nomment. */
      const feuille = path.join(racine, 'pro/pro.css');
      fs.appendFileSync(feuille, '\n#slot-reperes { display: block; }\n');
      const script = path.join(racine, 'pro/js/certs-coco.js');
      const avant = fs.readFileSync(script, 'utf8');
      const apres = avant.replace("var CIBLE_REPERES = '#reperes .facts';", "var CIBLE_REPERES = '#reperes .facts-absent';");
      if (apres === avant) throw new Error('la cible des Reperes est introuvable, mutant non applique');
      fs.writeFileSync(script, apres);
      return () => /#slot-reperes\s*\{\s*display:\s*block/.test(fs.readFileSync(feuille, 'utf8'))
        && fs.readFileSync(script, 'utf8').includes('.facts-absent');
    },
  },
  {
    nom: 'module qui annonce deux fois',
    controle: 'module_ready',
    marqueur: 'annonce 2 pro:module-ready',
    appliquer: racine => {
      const fichier = path.join(racine, 'pro/js/nav.js');
      fs.appendFileSync(fichier, "\ndocument.dispatchEvent(new CustomEvent('pro:module-ready', { detail: { module: 'nav', slot: '#slot-nav' } }));\n");
      return () => (fs.readFileSync(fichier, 'utf8').match(/pro:module-ready/g) || []).length >= 2;
    },
  },
  {
    nom: 'module qui annonce le slot d un autre',
    controle: 'module_ready',
    marqueur: 'hors de ses slots',
    appliquer: racine => {
      const fichier = path.join(racine, 'pro/js/nav.js');
      const avant = fs.readFileSync(fichier, 'utf8');
      const apres = avant.replace("detail: { module: 'nav', slot: '#slot-nav' }", "detail: { module: 'nav', slot: '#slot-domains' }");
      if (apres === avant) throw new Error('le dispatch de nav est introuvable, mutant non applique');
      fs.writeFileSync(fichier, apres);
      return () => fs.readFileSync(fichier, 'utf8').includes("slot: '#slot-domains'");
    },
  },
  {
    nom: 'classe comptee par l idempotence qui ne peint plus rien',
    controle: 'idempotence',
    marqueur: 'compte zero boite avant le rejeu',
    appliquer: racine => {
      /* Le geste de #72, rejoue : on renomme la feuille dans la feuille de style
         et dans le script, donc le rendu ne bouge pas d un pixel et le compte
         des boites tombe a zero des deux cotes du rejeu. Sans le constat du
         zero, cette casse passait pour une stabilite. */
      const fichiers = [path.join(racine, 'pro/css/certs-coco.css'), path.join(racine, 'pro/js/certs-coco.js')];
      let renommees = 0;
      for (const fichier of fichiers) {
        const avant = fs.readFileSync(fichier, 'utf8');
        const apres = avant.replace(/cc-hex(?![-\w])/g, 'cc-hexq');
        renommees += (avant.match(/cc-hex(?![-\w])/g) || []).length;
        fs.writeFileSync(fichier, apres);
      }
      if (!renommees) throw new Error('aucune classe cc-hex a renommer, mutant non applique');
      return () => fichiers.every(fichier => !/cc-hex(?![-\w])/.test(fs.readFileSync(fichier, 'utf8')));
    },
  },
  {
    nom: 'garde d idempotence retiree',
    controle: 'idempotence',
    marqueur: 'au rejeu',
    appliquer: racine => {
      const fichier = path.join(racine, 'pro/js/timeline.js');
      const avant = fs.readFileSync(fichier, 'utf8');
      const garde = / {2}if \(slot\.querySelector\('\.fr-frise'\)\) \{\r?\n {4}return;\r?\n {2}\}\r?\n/;
      const apres = avant.replace(garde, '');
      if (apres === avant) throw new Error('la garde de timeline est introuvable, mutant non applique');
      fs.writeFileSync(fichier, apres);
      return () => !fs.readFileSync(fichier, 'utf8').includes("slot.querySelector('.fr-frise')");
    },
  },
  {
    nom: 'feuille de module qui style la langue',
    controle: 'langue_feuilles',
    marqueur: 'style .l-en',
    appliquer: racine => {
      const fichier = path.join(racine, 'pro/css/nav.css');
      fs.appendFileSync(fichier, '\n#slot-nav .l-en { display: inline; }\n');
      return () => fs.readFileSync(fichier, 'utf8').includes('#slot-nav .l-en { display: inline; }');
    },
  },
  {
    nom: 'nom accessible fige dans la langue du chargement',
    controle: 'langue_ecritures',
    marqueur: 'dans les deux langues',
    appliquer: racine => {
      const fichier = path.join(racine, 'pro/js/nav.js');
      const avant = fs.readFileSync(fichier, 'utf8');
      const motif = /dock\.setAttribute\('aria-label', nom\);/;
      if (!motif.test(avant)) throw new Error('l aria-label de nav est introuvable, mutant non applique');
      fs.writeFileSync(fichier, avant.replace(motif, "dock.setAttribute('aria-label', 'Navigation rapide par sections');"));
      return () => fs.readFileSync(fichier, 'utf8').includes("setAttribute('aria-label', 'Navigation rapide par sections')");
    },
  },
  {
    nom: 'voile de module hors echelle',
    controle: 'empilement',
    marqueur: 'au lieu de 25',
    appliquer: racine => {
      const fichier = path.join(racine, 'pro/css/certs-coco.css');
      const avant = fs.readFileSync(fichier, 'utf8');
      /* La feuille porte deux z-index: 25; : celui de l'infobox .cc-puce-tip
         de #slot-certs et celui du voile .cc-veil de #slot-coco, qui est la
         couche du contrat surveillee par le controle d'empilement. Un replace
         sur la premiere occurrence muterait l'infobox et laisserait le voile
         intact : le mutant vise le bloc du voile, selecteur compris. */
      const motif = /(#slot-coco \.cc-veil\s*\{[^}]*?)z-index: 25;/;
      if (!motif.test(avant)) throw new Error('le z-index du voile est introuvable, mutant non applique');
      const apres = avant.replace(motif, '$1z-index: 26;');
      fs.writeFileSync(fichier, apres);
      return () => /#slot-coco \.cc-veil\s*\{[^}]*?z-index: 26;/.test(fs.readFileSync(fichier, 'utf8'));
    },
  },
  {
    nom: 'ponctuation interdite dans un fichier du skin',
    controle: 'ponctuation',
    marqueur: 'U+2014',
    appliquer: racine => {
      const fichier = path.join(racine, 'pro/MODULES.md');
      fs.appendFileSync(fichier, '\nLigne ajoutee ' + String.fromCodePoint(0x2014) + ' avec un tiret cadratin.\n');
      return () => fs.readFileSync(fichier, 'utf8').includes(String.fromCodePoint(0x2014));
    },
  },
  {
    nom: 'trace de module dans le HTML',
    controle: 'sans_javascript',
    marqueur: 'alors que la reference n en porte aucun',
    appliquer: racine => {
      const fichier = path.join(racine, 'index.html');
      const avant = fs.readFileSync(fichier, 'utf8');
      /* La classe ecrite ici est celle du marqueur de feuille de #slot-certs,
         .cc-hex, et pas une ancienne : un mutant qui fuiterait une classe que le
         controle ne compte pas prouverait que la porte ne surveille pas ce que
         le module peint. */
      const apres = avant.replace('<div id="slot-certs" class="pro-slot" data-slot="certs-coco"></div>',
        '<div id="slot-certs" class="pro-slot" data-slot="certs-coco"><div class="cc-hex"></div></div>');
      if (apres === avant) throw new Error('le slot certs est introuvable, mutant non applique');
      fs.writeFileSync(fichier, apres);
      return () => fs.readFileSync(fichier, 'utf8').includes('class="cc-hex"');
    },
  },
  {
    nom: 'rendu sans JavaScript change par une feuille',
    controle: 'sans_javascript',
    marqueur: 'la geometrie du bloc change',
    appliquer: racine => {
      const fichier = path.join(racine, 'pro/pro.css');
      fs.appendFileSync(fichier, '\n#missions { padding-top: 3px; }\n');
      return () => fs.readFileSync(fichier, 'utf8').includes('#missions { padding-top: 3px; }');
    },
  },
  {
    nom: 'regle de module qui deborde sur un bloc sans slot',
    controle: 'pixels',
    marqueur: 'pixels a delta',
    appliquer: racine => {
      const fichier = path.join(racine, 'pro/css/certs-coco.css');
      fs.appendFileSync(fichier, '\n#missions h2 { letter-spacing: .02em; }\n');
      return () => fs.readFileSync(fichier, 'utf8').includes('#missions h2 { letter-spacing');
    },
  },
  {
    nom: 'bloc deplace par une feuille de module',
    controle: 'pixels',
    marqueur: 'la geometrie du bloc change',
    appliquer: racine => {
      const fichier = path.join(racine, 'pro/css/explorer-anim.css');
      fs.appendFileSync(fichier, '\n#contact { padding-top: 4px; }\n');
      return () => fs.readFileSync(fichier, 'utf8').includes('#contact { padding-top: 4px; }');
    },
  },
  {
    nom: 'les deux defauts de #39 rejoues : une emission par slot peint',
    controle: 'module_ready',
    marqueur: 'skills-registry peint mais annonce 2 pro:module-ready',
    appliquer: racine => {
      const fichier = path.join(racine, 'pro/js/skills-registry.js');
      const avant = fs.readFileSync(fichier, 'utf8');
      const motif = /document\.dispatchEvent\(new CustomEvent\('pro:module-ready', \{\s*detail: \{ module: 'skills-registry', slot: '#' \+ premier\.id \}\s*\}\)\);\s*/;
      if (!motif.test(avant)) throw new Error('l emission unique de skills-registry est introuvable, mutant non applique');
      const apres = avant.replace(motif, [
        '    peints.forEach(function (noeud) {',
        "      document.dispatchEvent(new CustomEvent('pro:module-ready', {",
        "        detail: { module: 'skills-registry', slot: '#' + noeud.id }",
        '      }));',
        '    });',
        '',
      ].join('\n'));
      fs.writeFileSync(fichier, apres);
      return () => (fs.readFileSync(fichier, 'utf8').match(/pro:module-ready/g) || []).length >= 2;
    },
  },
  {
    nom: 'les deux defauts de #39 rejoues : title inerte fige au chargement',
    controle: 'langue_ecritures',
    marqueur: 'title garde',
    appliquer: racine => {
      const fichier = path.join(racine, 'pro/js/skills-registry.js');
      const avant = fs.readFileSync(fichier, 'utf8');
      const motif = /racineModule\.querySelectorAll\('\.sr-chip-static'\)\.forEach\(function \(puce\) \{\s*puce\.title = mot\('sansDefinition'\);\s*\}\);\s*/;
      if (!motif.test(avant)) throw new Error('la reecriture des title est introuvable, mutant non applique');
      fs.writeFileSync(fichier, avant.replace(motif, ''));
      return () => !/\.sr-chip-static'\)\.forEach/.test(fs.readFileSync(fichier, 'utf8'));
    },
  },
  {
    nom: 'enfant de slot non declare, masque et donc sans peinture',
    controle: 'slots',
    marqueur: 'p.pg-fantome',
    appliquer: racine => {
      const fichier = path.join(racine, 'index.html');
      const avant = fs.readFileSync(fichier, 'utf8');
      /* L'enfant est masque : il ne peint rien, et c'est exactement ce que
         l'exemption de la regle de peinture laisse passer, a raison, pour un
         enfant declare. Ce qui reste interdit, c'est de poser un enfant que
         RACINES ne connait pas : la porte doit le dire par la declaration, sans
         se rabattre sur la peinture, sinon l'exemption efface le controle. */
      const apres = avant.replace('<div id="slot-reperes" class="pro-slot" data-slot="certs-coco"></div>',
        '<div id="slot-reperes" class="pro-slot" data-slot="certs-coco"><p class="pg-fantome" hidden></p></div>');
      if (apres === avant) throw new Error('le slot reperes est introuvable, mutant non applique');
      fs.writeFileSync(fichier, apres);
      return () => fs.readFileSync(fichier, 'utf8').includes('class="pg-fantome" hidden');
    },
  },
];

function blocKo(sortie, controle) {
  const lignes = sortie.split('\n');
  const motif = new RegExp('^KO\\s+\\d+\\s+' + controle + '\\b');
  const debut = lignes.findIndex(ligne => motif.test(ligne));
  if (debut < 0) return null;
  const bloc = [lignes[debut]];
  for (let i = debut + 1; i < lignes.length && /^\s{2,}\S/.test(lignes[i]); i += 1) bloc.push(lignes[i]);
  return bloc.join('\n');
}

/* Ce que la page charge : pro/, et les fichiers qu'elle reference hors de pro/.
   Copier le depot entier, .git compris, ne servirait a rien et couterait cher. */
function copierArbre(racine, destination) {
  for (const morceau of ['pro', 'img', 'data']) {
    const source = path.join(racine, morceau);
    if (fs.existsSync(source)) fs.cpSync(source, path.join(destination, morceau), { recursive: true });
  }
  for (const fichier of ['favicon.ico', 'humans.txt', 'index.html', 'index.md', 'llms.txt']) {
    const source = path.join(racine, fichier);
    if (fs.existsSync(source)) fs.copyFileSync(source, path.join(destination, fichier));
  }
}

function lancerMutants(racine) {
  const dossier = fs.mkdtempSync(path.join(os.tmpdir(), 'pro-gate-mutants-'));
  const bilan = [];
  const debut = Date.now();
  try {
    for (const [index, mutant] of MUTANTS.entries()) {
      const copie = path.join(dossier, 'mutant-' + (index + 1));
      fs.mkdirSync(copie, { recursive: true });
      copierArbre(racine, copie);
      const constats = [];
      let preuve = null;
      try {
        const relire = mutant.appliquer(copie);
        /* La mutation est relue sur le disque avant tout resultat : un banc qui
           n'a pas mute le fichier lu est un banc qui ne prouve rien. */
        preuve = relire();
        if (!preuve) constats.push('mutation non relue : le fichier ecrit ne porte pas la mutation');
      } catch (erreur) {
        constats.push('mutation impossible : ' + erreur.message);
      }
      let bloc = null;
      if (!constats.length) {
        /* Un fils qui ne rend pas la main ne doit pas figer le banc : il est
           tue au bout de quatre minutes et compte comme un mutant survivant,
           parce qu une porte qui n a pas repondu n a rien prouve. */
        const enfant = spawnSync(process.execPath, [ICI, '--racine', copie],
          { encoding: 'utf8', cwd: DEPOT, timeout: 240000, killSignal: 'SIGKILL' });
        const sortie = (enfant.stdout || '') + (enfant.stderr || '');
        if (enfant.signal) constats.push('porte sans reponse apres 240 s : tuee (' + enfant.signal + ')');
        bloc = blocKo(sortie, mutant.controle);
        if (enfant.status !== 1) constats.push('porte non rouge sur un arbre casse : code ' + enfant.status + ' au lieu de 1');
        if (!bloc) constats.push('la porte ne signale pas le controle ' + mutant.controle);
        else if (!bloc.includes(mutant.marqueur)) {
          constats.push('controle ' + mutant.controle + ' en echec mais sans nommer ' + JSON.stringify(mutant.marqueur)
            + ' : ' + (bloc.split('\n')[1] || '').trim());
        }
      }
      bilan.push({ nom: mutant.nom, controle: mutant.controle, preuve, bloc, constats });
      fs.rmSync(copie, { recursive: true, force: true });
    }
  } finally {
    fs.rmSync(dossier, { recursive: true, force: true });
  }

  let tues = 0;
  console.log('Banc de mutants : ' + path.resolve(racine) + ', ' + MUTANTS.length + ' mutants, une facon de violer le contrat par controle nomme');
  console.log('Tables : RACINES ' + Object.keys(RACINES).length + ' slots, COUCHES ' + COUCHES.length
    + ' couches, ECHELLE ' + ECHELLE.length + ' valeurs, MUTANTS ' + MUTANTS.length);
  console.log('='.repeat(78));
  for (const [index, resultat] of bilan.entries()) {
    const etat = resultat.constats.length ? 'MUTANT SURVIVANT' : 'mutant tue';
    console.log('');
    console.log('[' + (index + 1) + '/' + MUTANTS.length + '] ' + resultat.nom + ' : ' + etat);
    console.log('    controle vise : ' + resultat.controle);
    console.log('    mutation relue sur le disque : ' + (resultat.preuve ? 'oui' : 'non'));
    if (resultat.constats.length) {
      for (const constat of resultat.constats) console.log('    - ' + constat);
    } else {
      tues += 1;
      for (const ligne of resultat.bloc.split('\n')) console.log('    ' + ligne);
    }
  }
  const survivants = MUTANTS.length - tues;
  console.log('');
  console.log('-'.repeat(78));
  console.log(tues + ' mutants tues sur ' + MUTANTS.length + ', ' + survivants + ' survivant(s)');
  console.log('banc : ' + (survivants ? 'ROUGE, la porte ne prouve pas ce qu elle annonce' : 'VERT, chaque regle sait echouer et se nommer'));
  console.log('duree : ' + decimal(((Date.now() - debut) / 1000).toFixed(1)) + ' s');
  return survivants ? 1 : 0;
}

/* ---------------------------------------------------------- ligne de commande */

function verifierOutils(racine) {
  const manques = [];
  const chrome = CHROMES.find(candidat => fs.existsSync(candidat));
  if (!chrome) manques.push('Chromium : aucun des chemins testes n existe (' + CHROMES.join(', ') + ') ; poser CHROME=/chemin/vers/chrome');
  const git = spawnSync('git', ['--version'], { encoding: 'utf8' });
  if (!REF) manques.push('git : aucune reference lisible (' + REFERENCE.origine + ') ; poser PRO_GATE_REF=<commit> ou PRO_GATE_BASE=<branche>');
  else if (git.status !== 0) manques.push('git : introuvable, l arbre de reference ' + REF + ' ne peut pas etre lu');
  else if (spawnSync('git', ['cat-file', '-t', REF], { encoding: 'utf8', cwd: DEPOT }).status !== 0) {
    manques.push('git : le commit de reference ' + REF + ' est absent du depot');
  }
  if (COMMIT_DEMANDE && !CIBLE) manques.push('git : --commit ' + COMMIT_DEMANDE + ' ne designe aucun commit de ce depot');
  if (!fs.existsSync(path.join(racine, PAGE))) manques.push('page : ' + path.join(racine, PAGE) + ' introuvable');
  return { manques, chrome };
}

async function main() {
  const demandes = DEMANDES;
  let racine = DEPOT;
  let mutants = false;
  const inconnus = [];
  for (let i = 0; i < demandes.length; i += 1) {
    const argument = demandes[i];
    if (argument === '--mutants') mutants = true;
    else if (argument === '--racine') { i += 1; racine = path.resolve(demandes[i] || ''); }
    else if (argument === '--commit') { i += 1; }
    else inconnus.push(argument);
  }
  if (inconnus.length) {
    console.error('pro-gate : argument inconnu ' + inconnus.join(' '));
    console.error('usage : node tests/pro-gate.mjs [--racine <dossier>] [--commit <sha>] | [--mutants]');
    return 2;
  }
  if (!fs.existsSync(racine)) {
    console.error('pro-gate : dossier introuvable ' + racine);
    return 2;
  }
  const outils = verifierOutils(racine);
  if (outils.manques.length) {
    for (const manque of outils.manques) console.error('pro-gate : ' + manque);
    if (mutants) return 2;
    console.error('pro-gate : porte inutilisable, rien n a ete mesure');
    return 2;
  }
  if (mutants) return lancerMutants(racine);

  const contrat = lireContrat(racine);
  let serveur = null;
  let chromium = null;
  let bureau = null;
  const infos = [];
  try {
    const choisis = await choisirPorts(2);
    const ouverture = await ouvrirServeur(racine, choisis[0]);
    serveur = ouverture.serveur;
    const port = ouverture.port;
    const unique = await ecouteurUnique(port);
    if (!unique) {
      console.log('KO   0  serveur : le port ' + port + ' accepte un second ecouteur, la mesure porterait sur un autre serveur');
      console.log('gate : ROUGE');
      return 1;
    }
    infos.push('ports : ' + port + ' pour le serveur et ' + choisis[1] + ' pour Chromium, plage '
      + PLAGE.debut + ' a ' + PLAGE.fin + (choisis.includes(0) ? ' (plage saturee, port ephemere)' : '')
      + ', un seul ecouteur par port, 1440x' + HAUTEUR + ' par etat');
    /* Chromium prend le second port de la plage. Si la prise echoue, le port
       suivant est essaye : un port de debogage ephemere sortirait de la plage. */
    let devtools = null;
    for (const candidat of [choisis[1], 0]) {
      chromium = lancerChromium(outils.chrome, candidat);
      try {
        devtools = await attendreDevtools(chromium);
        break;
      } catch (erreur) {
        await arreterChromium(chromium, null);
        chromium = null;
      }
    }
    if (!devtools) throw new Error('Chromium ne repond sur aucun port de la plage ' + PLAGE.debut + ' a ' + PLAGE.fin);
    bureau = await Bureau.ouvrir(devtools.port, devtools.chemin);

    const page = async ({ nom, bloques = false, sansJs = false, reference = false }) => {
      const cible = await bureau.envoyer('Target.createTarget', { url: 'about:blank' });
      const attache = await bureau.envoyer('Target.attachToTarget', { targetId: cible.targetId, flatten: true });
      const session = attache.sessionId;
      const ev = (methode, params) => bureau.envoyer(methode, params, session);
      await ev('Page.enable');
      await ev('Runtime.enable');
      await ev('Emulation.setDeviceMetricsOverride', { width: LARGEUR, height: HAUTEUR, deviceScaleFactor: 1, mobile: false });
      if (sansJs) await ev('Emulation.setScriptExecutionDisabled', { value: true });
      if (bloques) {
        await ev('Network.enable');
        /* La reference est la page sans les modules : ni leur JavaScript, ni
           leurs feuilles. Bloquer le seul JavaScript laissait passer une regle
           de module qui deborde hors de son slot, et le banc de mutants l a
           montre : #missions h2 { letter-spacing } dans certs-coco.css rendait
           les deux etats identiques, donc la porte verte sur une faute. Les URL
           viennent de la table du contrat, pas d une liste ecrite ici. */
        const urls = [];
        for (const module of contrat.modules || []) {
          urls.push('*/' + module.js, '*/' + module.css);
        }
        await ev('Network.setBlockedURLs', { urls });
      }
      if (!sansJs) {
        await ev('Page.addScriptToEvaluateOnNewDocument', {
          source: [
            'window.__signaux = [];',
            'window.__erreurs = [];',
            "document.addEventListener('pro:module-ready', function (e) { window.__signaux.push(e.detail); });",
            "window.addEventListener('error', function (e) { window.__erreurs.push(String(e.message)); });",
            "window.addEventListener('unhandledrejection', function (e) { window.__erreurs.push('rejet : ' + String(e.reason)); });",
          ].join('\n'),
        });
      }
      const chargee = bureau.attendre(message => message.method === 'Page.loadEventFired' && message.sessionId === session, 45000);
      await ev('Page.navigate', { url: 'http://127.0.0.1:' + port + (reference ? '/ref/' + PAGE_REF : '/' + PAGE) });
      await chargee;
      await dormir(350);
      /* Space Grotesk et OpenMono ne sont pas des fontes systeme : une capture
         prise avant elles montre un repli et ferait conclure a une difference
         qui n existe pas. */
      const debut = Date.now();
      let pret = false;
      while (Date.now() - debut < 15000) {
        const etat = await ev('Runtime.evaluate', { returnByValue: true, expression: 'document.fonts.status' });
        if (etat.result && etat.result.value === 'loaded') { pret = true; break; }
        await dormir(100);
      }
      if (!pret) throw new Error('les polices de l etat ' + nom + ' ne sont jamais chargees');
      /* Les images aussi : une capture prise avant la fin d'un decodage montre
         un portrait incomplet, et la comparaison accuserait un module. */
      const debutImages = Date.now();
      while (Date.now() - debutImages < 15000) {
        const pretes = await ev('Runtime.evaluate', {
          returnByValue: true,
          expression: '[...document.images].every(image => image.complete && image.naturalWidth > 0)',
        });
        if (pretes.result && pretes.result.value === true) break;
        await dormir(100);
      }
      /* Une image progressive se peint par passes, et deux etats peuvent etre
         photographies a deux passes differentes : mesure sur cette carte, le
         portrait du header rendait 211 pixels differents entre deux etats du
         meme arbre. On attend donc que la prise ne bouge plus avant de mesurer
         quoi que ce soit, et un etat qui ne se stabilise pas est un constat. */
      let precedente = null;
      let stable = false;
      for (let essai = 0; essai < 8 && !stable; essai += 1) {
        await dormir(180);
        const prise = decoderPng(Buffer.from((await ev('Page.captureScreenshot', { format: 'png' })).data, 'base64'));
        if (precedente && comparerImages(precedente, prise).differents === 0) stable = true;
        precedente = prise;
      }
      await dormir(120);
      return {
        nom,
        session,
        stable,
        evaluer: async expression => {
          const reponse = await ev('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
          if (reponse.exceptionDetails) {
            const details = reponse.exceptionDetails;
            throw new Error('evaluation en echec dans l etat ' + nom + ' : '
              + (details.exception && details.exception.description ? details.exception.description.split('\n')[0] : details.text));
          }
          return reponse.result.value;
        },
        fermer: async () => { try { await bureau.envoyer('Target.closeTarget', { targetId: cible.targetId }); } catch (erreur) { /* deja ferme */ } },
      };
    };

    /* Les couches fixes des modules sont masquees pendant la prise : elles
       peignent au-dessus du flux et sont couvertes par le controle de
       l'empilement, pas par celui du pixel. Le fond est neutralise : son
       radial-gradient s'ancre en pourcentage de la hauteur du document, donc
       deux hauteurs differentes suffisent a colorer une bande entiere. */
    const preparer = etat => etat.evaluer(`(() => {
      void 0;
      if (!document.getElementById('pro-gate-masque')) {
        const style = document.createElement('style');
        style.id = 'pro-gate-masque';
        /* Les couches fixes sont ecartees : elles peignent au-dessus du flux et
           relevent du controle de l'empilement. Les images sont masquees en
           visibilite, pas en place : img/profile.jpg est un JPEG progressif, et
           deux cibles du meme arbre s'arretent sur des passes de decodage
           differentes (mesure : 211 pixels a delta 79 sur le portrait). Leur
           position et leur taille, elles, restent comparees, juste apres. */
        style.textContent = '.skip, .nav-dock, .uac-overlay, .boot-veil, .cc-veil { display: none !important; }'
          + ' img { visibility: hidden !important; }';
        (document.head || document.documentElement).appendChild(style);
      }
      document.documentElement.style.backgroundImage = 'none';
      document.documentElement.style.backgroundColor = '#ffffff';
      document.body.style.backgroundImage = 'none';
      document.body.style.backgroundColor = '#ffffff';
      /* pro.css porte scroll-behavior: smooth. Un defilement doux n'est pas
         fini quand la prise part, et chaque etat s'arrete a un endroit
         different : la comparaison lirait deux contenus decales. Le temps de la
         mesure, le defilement est direct. */
      document.documentElement.style.scrollBehavior = 'auto';
      return true;
    })()`);

    /* Le bloc compare est ramene a la meme position de document dans les deux
       etats, en sortant du flux tout ce qui le precede. C'est la seule facon
       d'obtenir la meme phase de rasterisation : la position absolue d'un bloc
       garde une fraction propre a chaque arbre (3838,15625 px contre
       3620,046875 px pour #missions), le defilement est quantifie au 1/64 de
       pixel et ne peut pas la retirer, et un demi-pixel de phase change presque
       tous les pixels d'un texte antialiase. Mesure : sans ce recadrage,
       #missions rendait 3 312 pixels differents a delta 67 pour un contenu
       identique ; avec, zero. Une tranche au-dela de la fenetre se lit en
       defilant d'un nombre entier de pixels, ce qui garde la phase. */
    const cadrer = async (etat, sel, tranche) => {
      /* Un etat en arriere-plan ne se laisse pas photographier : sans ce
         rappel, Page.captureScreenshot rend "Internal error" sur le second
         etat, et la porte tomberait au lieu de comparer. */
      try { await bureau.envoyer('Page.bringToFront', {}, etat.session); } catch (erreur) { /* sans effet */ }
      await preparer(etat);
      const cadre = await etat.evaluer(`(() => {
        const el = document.querySelector(${JSON.stringify(sel)});
        if (!el) return null;
        let noeud = el;
        while (noeud && noeud !== document.body) {
          let frere = noeud.previousElementSibling;
          while (frere) { frere.style.display = 'none'; frere = frere.previousElementSibling; }
          noeud = noeud.parentElement;
        }
        const pose = el.getBoundingClientRect().top;
        window.scrollTo({ top: ${JSON.stringify(tranche)}, behavior: 'instant' });
        const b = el.getBoundingClientRect();
        return { x: Math.round(b.x), y: Math.round(pose), w: Math.round(b.width), h: Math.round(b.height) };
      })()`);
      /* Le defilement est pose, mais le compositeur peut ne pas avoir peint la
         nouvelle position : photographier tout de suite rend un "Internal
         error" que la porte doit eviter, pas subir. */
      await dormir(70);
      return cadre;
    };

    /* La fenetre entiere est photographiee, puis rognee ici. Un clip donne a
       Page.captureScreenshot rend parfois "Internal error" selon l'etat de la
       cible ; une prise pleine fenetre ne le fait pas, et le rognage dans Node
       ne coute rien. Le bloc etant pose au coin haut gauche a une position
       entiere, le rognage ne deplace aucune phase. */
    const capture = async (etat, cadre, hauteur) => {
      let image = null;
      let derniere = null;
      for (let essai = 0; essai < 3 && !image; essai += 1) {
        try {
          /* C'est la cible photographiee qui doit etre au premier plan, pas
             celle qui vient d'etre cadree : sans ce rappel, la seconde prise
             d'un couple rend "Internal error". */
          try { await bureau.envoyer('Page.bringToFront', {}, etat.session); } catch (autre) { /* sans effet */ }
          const reponse = await bureau.envoyer('Page.captureScreenshot', { format: 'png' }, etat.session);
          image = decoderPng(Buffer.from(reponse.data, 'base64'));
        } catch (erreur) {
          derniere = erreur;
          await dormir(200);
          try { await bureau.envoyer('Page.bringToFront', {}, etat.session); } catch (autre) { /* sans effet */ }
        }
      }
      if (!image) throw new Error('capture dans l etat ' + etat.nom + ' : ' + derniere.message);
      return rogner(image, Math.max(0, cadre.x), Math.max(0, cadre.y), cadre.w, hauteur);
    };

    /* Le temoin du piege d'ancrage : la meme page, en haut du document, fond
       laisse tel quel. Il ne fait pas echouer la porte, il chiffre pourquoi elle
       neutralise le fond et compare bloc par bloc. */
    const ancrage = async (etatA, etatB) => {
      const mesure = async etat => {
        try { await bureau.envoyer('Page.bringToFront', {}, etat.session); } catch (erreur) { /* sans effet */ }
        await preparer(etat);
        await etat.evaluer(`(() => {
          document.documentElement.style.backgroundImage = '';
          document.body.style.backgroundImage = '';
          window.scrollTo({ top: 0, behavior: 'instant' });
          return true;
        })()`);
        return { x: 0, y: 0, w: LARGEUR, h: HAUTEUR };
      };
      const cadreA = await mesure(etatA);
      const cadreB = await mesure(etatB);
      const imageA = await capture(etatA, cadreA, HAUTEUR);
      const imageB = await capture(etatB, cadreB, HAUTEUR);
      const diff = comparerImages(imageA, imageB);
      return { deltaUn: diff.deltaUn || 0, differents: diff.differents || 0, deltaMax: diff.deltaMax || 0 };
    };

    const comparer = async (etatA, etatB, sel) => {
      const constats = [];
      const premier = await cadrer(etatA, sel, 0);
      const second = await cadrer(etatB, sel, 0);
      if (!premier || !second) return { constats: [sel + ' absent d un des deux etats'], diffs: [], tranches: 0 };
      if (premier.w !== second.w || premier.h !== second.h) {
        return {
          constats: [sel + ' : ' + premier.w + 'x' + premier.h + ' avec ' + etatA.nom + ', '
            + second.w + 'x' + second.h + ' avec ' + etatB.nom + ', la geometrie du bloc change'],
          diffs: [], tranches: 0,
        };
      }
      /* Les images sont masquees de la prise, donc leur deplacement se lit ici,
         en boites : meme position, meme taille dans les deux etats. */
      const images = async etat => etat.evaluer(`[...document.querySelectorAll(${JSON.stringify(sel)} + ' img')]
        .map(image => { const b = image.getBoundingClientRect();
          return [Math.round(b.x), Math.round(b.y), Math.round(b.width), Math.round(b.height)].join('x'); })`);
      const imagesA = await images(etatA);
      const imagesB = await images(etatB);
      if (JSON.stringify(imagesA) !== JSON.stringify(imagesB)) {
        constats.push(sel + ' : images placees differemment, ' + JSON.stringify(imagesA) + ' contre ' + JSON.stringify(imagesB));
      }
      const tranches = Math.max(1, Math.ceil(premier.h / HAUTEUR));
      const diffs = [];
      for (let index = 0; index < tranches; index += 1) {
        const tranche = index * HAUTEUR;
        const cadreA = index === 0 ? premier : await cadrer(etatA, sel, tranche);
        const cadreB = index === 0 ? second : await cadrer(etatB, sel, tranche);
        const hauteur = Math.min(HAUTEUR - Math.max(cadreA.y, cadreB.y), premier.h - tranche);
        if (hauteur <= 0) { constats.push(sel + ' : tranche ' + (index + 1) + ' vide'); continue; }
        const imageA = await capture(etatA, cadreA, hauteur);
        const imageB = await capture(etatB, cadreB, hauteur);
        const diff = comparerImages(imageA, imageB);
        if (diff.tailles) {
          constats.push(sel + ' : captures de tailles differentes ' + diff.tailles.join('/'));
          continue;
        }
        diffs.push({ ...diff, taille: cadreA.w + 'x' + hauteur });
      }
      return { constats, diffs, tranches };
    };

    const contexte = { page, cadrer, capture, comparer, ancrage };
    const bilan = await mesurer(racine, contrat, contexte);
    for (const mention of bilan.mentions || []) infos.push(mention);
    return rapporter(racine, contrat, bilan.duree, infos);
  } finally {
    for (const etat of ouverts) {
      if (etat && etat.fermer) await etat.fermer();
    }
    /* Chromium est arrete tant que le socket de debogage est ouvert : l'arret
       propre par Browser.close passe par ce socket (#161). */
    if (chromium) await arreterChromium(chromium, bureau);
    if (bureau) bureau.fermer();
    if (serveur) {
      const port = serveur.address() ? serveur.address().port : null;
      await new Promise(resolve => serveur.close(resolve));
      if (port) {
        const libre = await portLibre(port);
        console.log('port ' + port + ' rendu' + (libre ? ', libre a nouveau' : ', ENCORE OCCUPE'));
      }
    }
  }
}

process.exitCode = await main();
