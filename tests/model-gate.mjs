#!/usr/bin/env node
/* Model gate: data/content-model.json had no automatic net anywhere in the
   repository. Nothing read it, so the four paths of meta.sources[].chemin, the
   fr/en pairs, the counts announced in meta and the todoHumain table were only
   verified by hand-written checkers that lived outside the repository and were
   lost with the session. This file is that net, inside the repository, in one
   command:

       node tests/model-gate.mjs

   It prints one line per control, names the field at fault when the model
   lies, and exits 1. A model that holds exits 0. `node tests/model-gate.mjs
   <chemin>` applies the same rules to another file, which is how --mutants
   proves each control able to fail:

       node tests/model-gate.mjs --mutants

   --mutants builds real mutants of the model in a temporary directory, checks
   the corrupted value on disk before reading any result, runs the gate on it,
   and demands a red gate with the expected message. A gate that passes on a
   broken model is a decoration, so the mutation bench ships with the gate
   instead of living in a session log. It also runs the command-line cases
   below.

   The page of the tenth control is the one in the repository. Controls
   eleven to fifteen (pro_hero, pro_missions, pro_fitcheck, pro_contact,
   pro_dispo, tickets at-agent-profile#159 and #165) read that same page through the same
   lirePage() protocol: they compare the Pro blocks that the js/model-pro-*.js
   hydration modules rewrite, so the static fallback cannot drift from the
   model silently. The bench, and
   only the bench, hands it another page: it writes the mutant html in its
   temporary directory, reads those exact bytes back from disk, and pipes them
   on standard input with their sha256 in MODEL_GATE_BANC. The gate keeps the
   piped bytes only when the token carries their digest, and it names the origin
   and the digest of the page it read in every report. Anywhere else the page is
   index.html. No environment variable names a file any more:
   MODEL_GATE_PAGE pointed at whatever a launcher wanted, which turned the tenth
   control into a stamp, so naming a file that way is now refused outright.

   Exit codes: 0 the model holds, 1 the model does not, 2 the invocation is
   wrong, including an environment that tries to name a page. A relative path is
   resolved against the repository root, never against the current directory,
   and this file has to stay one level below the root because RACINE is deduced
   from its own location.

   The gate reads the model and never writes it: data/content-model.json is the
   input and the report is the output. tests.html and tests/suite-*.js are the
   browser gate of the pages and stay out of this file. When a CI exists one
   day, it runs the two commands above as they are: no network, no browser, no
   fixture, and an exit code that already means something. */

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ICI = fileURLToPath(import.meta.url);
const RACINE = path.resolve(path.dirname(ICI), '..');
const MODELE = path.join('data', 'content-model.json');

const LANGUES = ['fr', 'en'];

/* Root keys the model must carry. A missing one is a broken model; an
   unexpected one is a block no control below covers, so it fails here until it
   is added to this list and given its own check. */
const CLES_RACINE = [
  'meta', 'hero', 'preuves', 'missions', 'competences', 'projetsPhares',
  'projetsOpenSource', 'parcours', 'certifications', 'fitCheck', 'disponibilite',
  'contact', 'citation', 'todoHumain',
];

/* Every scalar of the model, by path and by admitted form. This replaces a
   list of key names, which a review defeated with thirteen silent
   substitutions: the model puts different things under the same name depending
   where it sits (imageEntete is an object here and null there, source is a list
   here and a path there), so a name said nothing about the shape expected.

   The rule is now: a scalar is admitted only at a declared path, and only in a
   declared form. A path is written like everywhere else in this file, `[]` for
   every element of an array, and it is resolved by the same reading as
   copieDepuis. The list was taken mechanically from the model, path, observed
   form and number of occurrences, and the bench prints its size so that no
   prose can claim a figure it does not have.

   The table reads in both directions, and that is what a third review found
   missing: it used to constrain what it saw and demand nothing, so a scalar
   could disappear, or turn into a pair, and the walk had nothing to complain
   about. Each line therefore carries the number of times the path must appear,
   and a path seen less often, or not at all, is a finding that names it. A new
   technical field is a deliberate line here, in the same commit as the model:
   the friction is wanted, it is what stops an object from passing where a
   string was expected, and a field from vanishing without a word. */
const SCALAIRES = [
  { chemin: "certifications[].id", formes: ["string"], occurrences: 6 },
  { chemin: "certifications[].verification", formes: ["string"], occurrences: 6 },
  { chemin: "citation.reference.url", formes: ["string"], occurrences: 1 },
  { chemin: "competences.domaines[].id", formes: ["string"], occurrences: 4 },
  { chemin: "competences.entrees[].domaine", formes: ["string"], occurrences: 14 },
  { chemin: "competences.entrees[].id", formes: ["string"], occurrences: 14 },
  { chemin: "competences.entrees[].tags[].cle", formes: ["string"], occurrences: 100 },
  { chemin: "competences.entrees[].tags[].competence", formes: ["string"], occurrences: 100 },
  { chemin: "competences.entrees[].tags[].tip", formes: ["null"], occurrences: 71 },
  { chemin: "competences.registre[].cle", formes: ["string"], occurrences: { compteur: "registre" } },
  /* at-agent-profile#166 : toutes les entrees du registre portent leur definition
     (paires fr/en). Une definition null reapparaitrait comme scalaire non declare
     et ferait rougir paires_fr_en ; meta.compteurs.registreSansDefinition reste lu
     par le controle 6. */
  { chemin: "contact.appels[].cle", formes: ["string"], occurrences: 2 },
  { chemin: "contact.email", formes: ["string"], occurrences: 1 },
  { chemin: "contact.liens[].cle", formes: ["string"], occurrences: 5 },
  { chemin: "contact.liens[].url", formes: ["string"], occurrences: 5 },
  { chemin: "fitCheck[].cle", formes: ["string"], occurrences: 3 },
  { chemin: "hero.handshake.agent", formes: ["string"], occurrences: 1 },
  { chemin: "hero.handshake.humain", formes: ["string"], occurrences: 1 },
  { chemin: "meta.compteurs.experiences", formes: ["number"], occurrences: 1 },
  { chemin: "meta.compteurs.formations", formes: ["number"], occurrences: 1 },
  { chemin: "meta.compteurs.liensContact", formes: ["number"], occurrences: 1 },
  { chemin: "meta.compteurs.registre", formes: ["number"], occurrences: 1 },
  { chemin: "meta.compteurs.registreSansDefinition", formes: ["number"], occurrences: 1 },
  { chemin: "meta.compteurs.preuves", formes: ["number"], occurrences: 1 },
  { chemin: "meta.dateGeneration", formes: ["string"], occurrences: 1 },
  { chemin: "meta.langueParDefaut", formes: ["string"], occurrences: 1 },
  { chemin: "meta.sentinelle", formes: ["string"], occurrences: 1 },
  { chemin: "meta.sources[].bloc", formes: ["string"], occurrences: 4 },
  { chemin: "meta.sources[].chemin", formes: ["string"], occurrences: 4 },
  { chemin: "meta.version", formes: ["string"], occurrences: 1 },
  { chemin: "missions[].id", formes: ["string"], occurrences: 6 },
  { chemin: "parcours.experiences[].id", formes: ["string"], occurrences: 8 },
  { chemin: "parcours.formation[].id", formes: ["string"], occurrences: 2 },
  { chemin: "preuves[].id", formes: ["string"], occurrences: 4 },
  { chemin: "projetsOpenSource.categories[].id", formes: ["string"], occurrences: 5 },
  { chemin: "projetsOpenSource.entrees[].categorie", formes: ["string"], occurrences: 19 },
  { chemin: "projetsOpenSource.entrees[].dernierChangement", formes: ["string"], occurrences: 19 },
  { chemin: "projetsOpenSource.entrees[].experimental", formes: ["boolean"], occurrences: 19 },
  { chemin: "projetsOpenSource.entrees[].icone", formes: ["string"], occurrences: 19 },
  { chemin: "projetsOpenSource.entrees[].id", formes: ["string"], occurrences: 19 },
  { chemin: "projetsOpenSource.entrees[].imageEntete", formes: ["null"], occurrences: 11 },
  { chemin: "projetsOpenSource.entrees[].imageEntete.hauteur", formes: ["number"], occurrences: 8 },
  { chemin: "projetsOpenSource.entrees[].imageEntete.largeur", formes: ["number"], occurrences: 8 },
  { chemin: "projetsOpenSource.entrees[].imageEntete.source", formes: ["string"], occurrences: 8 },
  { chemin: "projetsOpenSource.entrees[].imageEntete.src", formes: ["string"], occurrences: 8 },
  { chemin: "projetsOpenSource.entrees[].liens.github", formes: ["string"], occurrences: 19 },
  { chemin: "projetsOpenSource.entrees[].liens.marketplace", formes: ["null", "string"], occurrences: 19 },
  { chemin: "projetsOpenSource.entrees[].liens.site", formes: ["string"], occurrences: 1 },
  { chemin: "projetsOpenSource.source", formes: ["string"], occurrences: 1 },
  { chemin: "projetsOpenSource.total", formes: ["number"], occurrences: 1 },
  { chemin: "projetsOpenSource.updated", formes: ["string"], occurrences: 1 },
  { chemin: "projetsPhares[].askMeAbout", formes: ["null"], occurrences: 1 },
  { chemin: "projetsPhares[].contexte", formes: ["null"], occurrences: 1 },
  { chemin: "projetsPhares[].detail", formes: ["null"], occurrences: 2 },
  { chemin: "projetsPhares[].diagramme", formes: ["null", "string"], occurrences: 3 },
  { chemin: "projetsPhares[].id", formes: ["string"], occurrences: 3 },
  { chemin: "todoHumain[].champ", formes: ["string"], occurrences: 10 },
  { chemin: "todoHumain[].langueManquante", formes: ["null", "string"], occurrences: 10 },
];
const SCALAIRES_PAR_CHEMIN = new Map(SCALAIRES.map(ligne => [ligne.chemin, ligne]));

/* at-agent-profile#175 : ces huit cles restent dans le vivier du registre, mais
   ne sont plus affichees dans #parcours. Le bloc generique apache/nginx/
   tls/nfs/architecture-technique/standards-d-infrastructure/cadrage-et-chiffrage/
   coordination-technique a ete retire des trois postes principaux, ou il se
   repetait d'un poste a l'autre. Une entree du registre peut donc rester sans
   citation, a condition que sa cle soit nommee ici : toute autre cle jamais
   citee continue de faire rougir le controle 10. */
const SANS_CITATION = new Set([
  'apache', 'nginx', 'tls', 'nfs', 'architecture-technique',
  'standards-d-infrastructure', 'cadrage-et-chiffrage', 'coordination-technique'
]);

/* Floor of the number of pairs, block by block. One global figure told a human
   that a pair had disappeared somewhere in four hundred and sixty eight; the
   thirteen blocks of meta.correspondanceBlocs, plus meta which carries pairs of
   its own (statut, schema, notes, sources), tell which one. Same doctrine as
   the single floor it replaces: growth stays green, a silent disappearance does
   not, and the message names the block. A block that grows a pair keeps its
   floor; a block that loses one fails until the figure is lowered on purpose. */
const PAIRES_PAR_BLOC = {
  meta: 19, hero: 10, preuves: 16, missions: 13, competences: 161,
  projetsPhares: 29, projetsOpenSource: 120, parcours: 26, certifications: 30,
  fitCheck: 6, disponibilite: 5, contact: 13, citation: 3, todoHumain: 20,
};

/* The nine characters the content rule forbids, addressed by codepoint so that
   this file cannot be caught by its own sweep. */
const PONCTUATION = [
  { point: 0x2013, nom: 'U+2013 tiret demi-cadratin' },
  { point: 0x2014, nom: 'U+2014 tiret cadratin' },
  { point: 0x2026, nom: 'U+2026 points de suspension' },
  { point: 0x201c, nom: 'U+201C guillemet anglais ouvrant' },
  { point: 0x201d, nom: 'U+201D guillemet anglais fermant' },
  { point: 0x2018, nom: 'U+2018 apostrophe courbe ouvrante' },
  { point: 0x2019, nom: 'U+2019 apostrophe courbe fermante' },
  { point: 0x00ab, nom: 'U+00AB guillemet francais ouvrant' },
  { point: 0x00bb, nom: 'U+00BB guillemet francais fermant' },
];

/* The four counters this gate cannot deduce, and where the model writes them:
   meta.compteurs, a machine-readable block of four numbers. They used to sit
   here, in a table this file carried, so a legitimate addition to the model
   meant editing a test to change a content figure, which is the definition of a
   test that lies. The table below therefore holds no figure at all: it says
   which block a declared counter names, the figure is the model's, and a figure
   that disagrees with its block fails the control that reads it, naming the
   counter. The other counts stay where they are because the model states them
   in prose and in structure: the total of projetsOpenSource, the certification
   proof, and the sentences of meta.notes and meta.sources are compared to the
   content by `compteurs_annonces`. */
const COMPTEURS = [
  { cle: 'preuves', chemin: 'preuves' },
  { cle: 'experiences', chemin: 'parcours.experiences' },
  { cle: 'formations', chemin: 'parcours.formation' },
  { cle: 'liensContact', chemin: 'contact.liens' },
  { cle: 'registre', chemin: 'competences.registre' },
  /* La seule figure du modele qui ne soit pas la longueur d une liste : le
     nombre d entrees du registre sans definition. Elle se declare et se derive
     ici, jamais dans SCALAIRES, pour la meme raison que les quatre autres. */
  { cle: 'registreSansDefinition', lire: m => m.competences.registre.filter(entree => entree && entree.definition === null).length },
];

/* French and English number words the prose announcements use. A number the
   gate cannot read is a finding, not a pass: an unreadable announcement would
   otherwise move a check out of the way without anybody noticing. */
const NOMBRES = {
  fr: { trois: 3, quatre: 4, quatorze: 14, 'dix-sept': 17, 'dix-huit': 18, 'dix-neuf': 19, 'soixante et onze': 71, cent: 100 },
  en: { three: 3, four: 4, fourteen: 14, seventeen: 17, eighteen: 18, nineteen: 19, 'seventy-one': 71, hundred: 100 },
};

const estObjet = v => !!v && typeof v === 'object' && !Array.isArray(v);
const egalProfond = (a, b) => JSON.stringify(a) === JSON.stringify(b);

/* Position of a character in the raw text, for a message that can be found. */
function position(texte, index) {
  const avant = texte.slice(0, index);
  const ligne = avant.split('\n').length;
  const colonne = index - avant.lastIndexOf('\n');
  return ligne + ':' + colonne;
}

/* The punctuation detector, addressed by codepoint. It is the single function
   used both by the sweep over the model and by the positive witness that
   proves it still sees what it forbids. */
function trouverPonctuation(texte) {
  const interdits = new Map(PONCTUATION.map(p => [String.fromCodePoint(p.point), p]));
  const trouves = [];
  for (let i = 0; i < texte.length; i += 1) {
    const p = interdits.get(texte[i]);
    if (p) trouves.push({ point: p.point, nom: p.nom, index: i });
  }
  return trouves;
}

/* Resolve a dotted path where a `[]` suffix means "every element of that
   array". The result lists the nodes reached, or the segment that broke so the
   message can name it. */
function resoudre(racine, chemin) {
  let noeuds = [{ valeur: racine, ou: 'modele' }];
  for (const etape of String(chemin).split('.')) {
    const tableau = etape.endsWith('[]');
    const cle = etape.replace(/\[\]$/, '');
    const suivant = [];
    for (const noeud of noeuds) {
      const valeur = estObjet(noeud.valeur) || Array.isArray(noeud.valeur) ? noeud.valeur[cle] : undefined;
      if (valeur === undefined) continue;
      if (tableau) {
        if (!Array.isArray(valeur)) continue;
        valeur.forEach((element, i) => suivant.push({ valeur: element, ou: noeud.ou + '.' + cle + '[' + i + ']' }));
      } else {
        suivant.push({ valeur, ou: noeud.ou + '.' + cle });
      }
    }
    if (!suivant.length) return { noeuds: [], echec: etape };
    noeuds = suivant;
  }
  return { noeuds, echec: null };
}

/* Every id and every key the model declares under a node: todoHumain cites
   entries by their id and tags by their cle. */
function idsDe(noeud, trouves = new Set()) {
  if (Array.isArray(noeud)) {
    noeud.forEach(element => idsDe(element, trouves));
    return trouves;
  }
  if (!estObjet(noeud)) return trouves;
  for (const cle of Object.keys(noeud)) {
    if ((cle === 'id' || cle === 'cle') && typeof noeud[cle] === 'string') trouves.add(noeud[cle]);
    idsDe(noeud[cle], trouves);
  }
  return trouves;
}

/* Walk the model and report every pair that is not exactly two non-empty
   languages, and every scalar under a key no rule knows. A `[]` in the path
   marks an array level so the message stays short on the hundred tags.

   The first version of this walker only looked at objects that already looked
   like a pair, so the absence passed: a pair replaced by a string, a third
   language, or a pair deleted outright were all invisible. A second version
   admitted any scalar whose key name was known, so a wrong shape passed: an
   object where a string belonged, a number where a boolean belonged. Four
   rules close that, all of them by path: the keys of a pair are exactly the
   declared languages, a scalar is admitted only at a path and in a form of
   SCALAIRES, the count of pairs has a floor inside each block, and a block
   without a floor is a finding. */
function compteVide() {
  return { paires: 0, tableaux: 0, scalaires: 0, blocs: {}, vus: new Map() };
}

function visiterPaires(valeur, chemin, constats, compte) {
  if (Array.isArray(valeur)) {
    valeur.forEach((element, i) => visiterPaires(element, chemin + '[' + i + ']', constats, compte));
    return;
  }
  if (!estObjet(valeur)) return;
  const cles = Object.keys(valeur);
  for (const cle of cles) {
    const contenu = valeur[cle];
    if (contenu === null || ['string', 'number', 'boolean'].includes(typeof contenu)) {
      if (LANGUES.includes(cle)) continue;
      compte.scalaires += 1;
      const ou = chemin + '.' + cle;
      /* the table is written from the root of the model, the walk carries the
         modele prefix: drop it, then fold the indices away so that a path
         declared with [] matches every element of the array. */
      const cible = ou.replace(/^modele\./, '').replace(/\[\d+\]/g, '[]');
      const declare = SCALAIRES_PAR_CHEMIN.get(cible);
      compte.vus.set(cible, (compte.vus.get(cible) || 0) + 1);
      const forme = contenu === null ? 'null' : typeof contenu;
      if (!declare) {
        constats.push('chemin scalaire non declare : ' + ou + ' = ' + JSON.stringify(contenu) + ". Du contenu de profil demande une paire fr/en ; une citation technique demande son chemin et sa forme dans SCALAIRES");
      } else if (!declare.formes.includes(forme)) {
        constats.push('forme inattendue a ' + ou + ' : ' + forme + ' observe, ' + declare.formes.join(' ou ') + ' attendu par SCALAIRES');
      }
    }
  }
  if (LANGUES.some(langue => cles.includes(langue))) {
    compte.paires += 1;
    const segment = chemin.split('.')[1] || '';
    const bloc = segment.split('[')[0];
    compte.blocs[bloc] = (compte.blocs[bloc] || 0) + 1;
    const manquantes = LANGUES.filter(langue => !cles.includes(langue));
    const enTrop = cles.filter(cle => !LANGUES.includes(cle));
    if (manquantes.length || enTrop.length) {
      constats.push('paire incomplete ' + chemin + ' : cles ' + JSON.stringify(cles) + ' au lieu de exactement ' + JSON.stringify(LANGUES) +
        (manquantes.length ? ', ' + manquantes.join('+') + ' manque' : '') +
        (enTrop.length ? ', ' + enTrop.join('+') + ' en trop' : ''));
    }
    for (const langue of LANGUES) {
      if (!(langue in valeur)) continue;
      const cote = valeur[langue];
      const ou = chemin + '.' + langue;
      if (Array.isArray(cote)) {
        compte.tableaux += 1;
        if (!cote.length) constats.push('paire de tableaux vide ' + ou + ' : aucun element');
        cote.forEach((element, i) => {
          if (typeof element !== 'string') {
            constats.push('paire de tableaux ' + ou + '[' + i + '] : ' + (element === null ? 'null' : typeof element) + ' au lieu d une chaine');
          } else if (!element.trim()) {
            constats.push('paire de tableaux ' + ou + '[' + i + '] : chaine vide');
          }
        });
      } else if (typeof cote === 'string') {
        if (!cote.trim()) constats.push('texte vide ' + ou);
      } else {
        constats.push('valeur inattendue ' + ou + ' : ' + (cote === null ? 'null' : typeof cote) + ', chaine non vide ou tableau attendu');
      }
    }
  }
  for (const cle of cles) visiterPaires(valeur[cle], chemin + '.' + cle, constats, compte);
}

/* Read one prose announcement: the number word captured by `motif`, read
   through NOMBRES in the language of the text it comes from. */
function lireAnnonce(texte, motif, langue) {
  const trouve = String(texte).match(motif);
  if (!trouve) return { trouve: false };
  const mot = String(trouve[1]).toLowerCase();
  return { trouve: true, mot, valeur: NOMBRES[langue][mot] };
}

/* The two things every control reads, set by `inspecter` before the controls
   run: the raw text for the punctuation sweep, the parsed model for the rest. */
let texte = '';
let modele = null;

const resultats = [];

function verifier(nom, controle) {
  const constats = [];
  let resume = '';
  try {
    resume = controle(constats) || '';
  } catch (erreur) {
    constats.push("exception pendant le controle : " + erreur.message);
  }
  resultats.push({ nom, resume, constats });
}

/* Lecture de la page Pro, partagee par les controles qui comparent
   index.html au modele (registre_competences, et depuis at-agent-profile#159
   pro_hero, pro_missions, pro_fitcheck, pro_contact). Le texte compare est
   toujours depouille de ses balises et normalise des deux cotes : une
   difference d espaces n est pas une divergence de contenu. */
function decoderPage(texte) {
  return texte
    .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'").replace(/&amp;/g, '&');
}
function depouiller(texte) {
  return decoderPage(String(texte).replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim();
}
function netTexte(valeur) {
  return String(valeur == null ? '' : valeur).replace(/\s+/g, ' ').trim();
}
function paireDe(bloc) {
  const trouve = bloc.match(/<span class="l-fr" lang="fr">([\s\S]*?)<\/span>\s*<span class="l-en" lang="en">([\s\S]*?)<\/span>/);
  if (trouve) return { fr: depouiller(trouve[1]), en: depouiller(trouve[2]), paire: true };
  const texte = depouiller(bloc);
  return { fr: texte, en: texte, paire: false };
}
/* Une paire {fr, en} du modele lue dans une langue, comme js/model-content.js
   et les modules js/model-pro-*.js le font cote navigateur : une langue
   manquante repond une chaine vide, et l'appelant laisse le statique. */
function texteDe(paire, lang) {
  if (paire == null) return '';
  if (typeof paire === 'string' || typeof paire === 'number') return String(paire);
  if (Array.isArray(paire) || typeof paire !== 'object') return '';
  const v = paire[lang];
  if (v == null || v === '') return '';
  return Array.isArray(v) ? v.join(' ') : String(v);
}
/* La page lue par un controle qui compare index.html au modele, avec le meme
   protocole que le dixieme : lirePage() dit d ou viennent les octets, et un
   refus de l entree standard tombe dans les constats du controle. */
function pagePro(constats) {
  const lue = lirePage();
  for (const refus of lue.refus) constats.push(refus);
  if (!lue.tampon) {
    constats.push('index.html introuvable : la page et le modele ne peuvent plus etre compares');
    return null;
  }
  return { html: lue.tampon.toString('utf8'), origine: lue.origine, empreinte: lue.empreinte };
}
/* La correspondance entre les cles de fitCheck[] et les data-sig de la
   matrice Pro (#fit). C est de la presentation Pro, pas du contenu : elle
   est declaree ici et dans js/model-pro-fit.js, et les deux tables doivent
   rester identiques. Une cle du modele absente d ici rougit pro_fitcheck au
   lieu de rester statique en silence. */
const FIT_SIG = { fort: 'strong', discutable: 'talk', horsScope: 'no' };

/* The controls, in the order the ticket lists them. */
function executerControles() {
  resultats.length = 0;

  /* 1. Valid JSON, and every root key the model promises. */
  verifier('json_et_cles_racine', constats => {
    const absentes = CLES_RACINE.filter(cle => !(cle in modele));
    const enPlus = Object.keys(modele).filter(cle => !CLES_RACINE.includes(cle));
    for (const cle of absentes) constats.push('cle racine absente : ' + cle);
    for (const cle of enPlus) {
      constats.push('cle racine inattendue : ' + cle + ", aucun controle ne la couvre ; l'ajouter a CLES_RACINE et a son controle");
    }
    if (constats.length) return '';
    return CLES_RACINE.length + ' cles racine presentes';
  });

  /* 2. Every pair carries two non-empty languages, arrays included, and the
     walker itself is proved alive on a fixture before it is trusted. */
  verifier('paires_fr_en', constats => {
    const temoin = [
      { fr: 'bonjour', en: '' },
      { fr: ['une phrase'], en: [] },
      { fr: 'seul' },
      { fr: 'deux langues', en: 'two languages' },
    ];
    const constatsTemoin = [];
    const compteTemoin = compteVide();
    temoin.forEach((entree, i) => visiterPaires(entree, 'temoin[' + i + ']', constatsTemoin, compteTemoin));
    if (constatsTemoin.length !== 3) {
      constats.push('temoin des paires mort : 3 defauts attendus sur la piece de test, ' + constatsTemoin.length + ' vus. Le parcours ne prouve rien tant qu il ne les voit pas');
    }
    if (compteTemoin.paires !== 4) {
      constats.push('temoin des paires mort : 4 paires attendues sur la piece de test, ' + compteTemoin.paires + ' comptees');
    }
    const declarees = modele.meta && modele.meta.langues;
    if (!Array.isArray(declarees) || declarees.length !== LANGUES.length || LANGUES.some((langue, i) => declarees[i] !== langue)) {
      constats.push('meta.langues = ' + JSON.stringify(declarees) + ' au lieu de ' + JSON.stringify(LANGUES) + ' : le modele et le gate ne parlent plus des memes langues');
    }
    const compte = compteVide();
    const constatsModele = [];
    visiterPaires(modele, 'modele', constatsModele, compte);
    for (const constat of constatsModele) constats.push(constat);
    /* The floors, block by block: the walker cannot miss a pair that is not
       there, so the count has to, and naming the block saves the human the git
       diff over four hundred pairs. A block the model carries without a floor
       is a hole too, so the reading goes both ways. */
    for (const [bloc, plancher] of Object.entries(PAIRES_PAR_BLOC)) {
      const vu = compte.blocs[bloc] || 0;
      if (vu < plancher) {
        constats.push('plancher du bloc ' + bloc + ' : ' + vu + ' paires visitees, plancher a ' + plancher + '. Une paire a disparu de ce bloc : la remettre, ou baisser son plancher dans PAIRES_PAR_BLOC, du nombre exact de paires retirees, dans le meme commit que la suppression');
      }
    }
    for (const [bloc, vu] of Object.entries(compte.blocs)) {
      if (!(bloc in PAIRES_PAR_BLOC)) {
        constats.push('bloc ' + bloc + ' porte ' + vu + ' paires et aucun plancher dans PAIRES_PAR_BLOC : ajouter le plancher de ce bloc');
      }
    }
    /* The other direction of SCALAIRES. Until here the table only judged what
       it met, so a field that had been deleted, emptied into a [], or replaced
       by a pair left nothing to judge: the address, the handshake token and the
       model version could go without a word while every pair stayed valid. A
       declared path is now owed its occurrences. */
    /* The expected figure of a path is either the number written here, for a
       shape the model never counts, or a figure the model declares in
       meta.compteurs, for a block whose size is content. A path whose counter
       the model does not declare is a finding, not a silent zero. */
    const figureAttendue = ligne => {
      if (typeof ligne.occurrences === 'number') return { valeur: ligne.occurrences };
      const declares = (modele.meta && modele.meta.compteurs) || {};
      const nom = ligne.occurrences && ligne.occurrences.compteur;
      const valeur = declares[nom];
      if (typeof valeur !== 'number') return { erreur: nom };
      return { valeur };
    };
    for (const ligne of SCALAIRES) {
      const vu = compte.vus.get(ligne.chemin) || 0;
      const figure = figureAttendue(ligne);
      if (figure.erreur) {
        constats.push('chemin ' + ligne.chemin + ' : sa figure attendue vient de meta.compteurs.' + figure.erreur + ', absent du modele ou pas un nombre. Une figure de contenu se declare dans le modele, jamais dans ce fichier');
        continue;
      }
      if (!vu) {
        constats.push('chemin declare muet : ' + ligne.chemin + ' est declare dans SCALAIRES et n apparait nulle part : le champ a disparu, ou il porte une paire la ou un scalaire est declare');
      } else if (vu < figure.valeur) {
        constats.push('chemin declare incomplet : ' + ligne.chemin + ' vu ' + vu + ' fois, ' + figure.valeur + ' attendues');
      }
    }
    if (constats.length) return '';
    return compte.paires + ' paires (dont ' + compte.tableaux + ' paires de tableaux) sur ' + Object.keys(compte.blocs).length + ' blocs, ' + compte.scalaires + ' scalaires admis par leur chemin, deux langues non vides partout';
  });

  /* 3. Zero occurrence of the nine forbidden characters in the whole file,
     with a positive witness: the detector is handed a string that carries all
     nine and must return all nine. Without that witness a broken detector
     would report a clean file forever. */
  verifier('ponctuation_interdite', constats => {
    const temoin = PONCTUATION.map(p => String.fromCodePoint(p.point)).join('');
    const vus = trouverPonctuation(temoin);
    const points = new Set(vus.map(v => v.point));
    if (vus.length !== 9 || points.size !== 9) {
      constats.push('temoin positif mort : le detecteur a vu ' + vus.length + ' caractere(s) et ' + points.size + ' codepoint(s) sur 9 dans une chaine qui les contient tous. Le balayage du modele ne prouverait rien');
    }
    const propre = 'texte ascii propre, sans tiret cadratin ni guillemet typographique';
    if (trouverPonctuation(propre).length !== 0) {
      constats.push('temoin negatif faux : le detecteur signale une chaine ascii propre');
    }
    const trouves = trouverPonctuation(texte);
    for (const trouve of trouves) {
      const extrait = texte.slice(Math.max(0, trouve.index - 24), trouve.index + 24).replace(/\n/g, ' ');
      constats.push('ponctuation interdite ligne ' + position(texte, trouve.index) + ' : ' + trouve.nom + ' dans "' + extrait + '"');
    }
    if (constats.length) return '';
    return 'zero occurrence des neuf caracteres sur ' + texte.length + ' caracteres lus';
  });

  /* 4. The source paths the model cites exist in the repository. */
  verifier('sources_existent', constats => {
    const sources = modele.meta && modele.meta.sources;
    if (!Array.isArray(sources) || !sources.length) {
      constats.push('meta.sources absent, vide ou pas un tableau : le modele ne cite plus aucune source');
      return '';
    }
    sources.forEach((source, i) => {
      const chemin = source && source.chemin;
      if (typeof chemin !== 'string' || !chemin.trim()) {
        constats.push('meta.sources[' + i + '].chemin absent ou vide');
        return;
      }
      const absolu = path.resolve(RACINE, chemin);
      if (absolu !== RACINE && !absolu.startsWith(RACINE + path.sep)) {
        constats.push('meta.sources[' + i + '].chemin = ' + chemin + ' sort du depot');
        return;
      }
      if (!fs.existsSync(absolu)) {
        constats.push('meta.sources[' + i + '].chemin = ' + chemin + ' : fichier absent du depot (' + absolu + ')');
        return;
      }
      if (!fs.statSync(absolu).isFile()) constats.push('meta.sources[' + i + '].chemin = ' + chemin + ' : pas un fichier');
      const usage = source.usage;
      if (!estObjet(usage) || typeof usage.fr !== 'string' || !usage.fr.trim() || typeof usage.en !== 'string' || !usage.en.trim()) {
        constats.push('meta.sources[' + i + '].usage.fr et .usage.en doivent dire a quoi sert la source : l un des deux manque ou est vide');
      }
    });
    if (constats.length) return '';
    return sources.length + ' chemins de source presents dans le depot';
  });

  /* 5. The counts the model announces about itself match the content it
     carries. The prose of meta.notes and meta.sources is read, not rewritten:
     when a sentence goes away the check fails and says which announcement it
     lost, because a silent disappearance is the same failure as a false
     figure. */
  verifier('compteurs_annonces', constats => {
    const notesFr = (modele.meta.notes || []).map(note => note.fr).join('\n');
    const notesEn = (modele.meta.notes || []).map(note => note.en).join('\n');
    const usagesFr = (modele.meta.sources || []).map(source => (source.usage || {}).fr).join('\n');
    /* Every tag is read as an object below, so a tag that is null, a string or
       a number is named here rather than surfacing as an exception two lines
       later, which used to say nothing about the field at fault. */
    const etiquettes = [];
    modele.competences.entrees.forEach((entree, i) => {
      const tags = entree && entree.tags;
      if (!Array.isArray(tags)) {
        constats.push('competences.entrees[' + i + '].tags : ' + (tags === undefined ? 'absent' : tags === null ? 'null' : typeof tags) + ' au lieu d une liste d etiquettes');
        return;
      }
      tags.forEach((tag, j) => {
        if (!estObjet(tag)) {
          constats.push('competences.entrees[' + i + '].tags[' + j + '] : ' + (tag === null ? 'null' : typeof tag) + ' au lieu d une etiquette');
          return;
        }
        etiquettes.push(tag);
      });
    });
    const projetsOs = modele.projetsOpenSource.entrees;
    const copies = projetsOs.filter(entree => (entree.copieDepuis || []).includes('langages')).length;
    const annonces = [
      { quoi: 'domaines de competences', ou: 'meta.notes (fr)', texte: notesFr, motif: /(\S+) domaines/, langue: 'fr', reel: () => modele.competences.domaines.length },
      { quoi: 'domaines de competences', ou: 'meta.notes (en)', texte: notesEn, motif: /The (\S+) skill domains/, langue: 'en', reel: () => modele.competences.domaines.length },
      { quoi: 'competences', ou: 'meta.notes (fr)', texte: notesFr, motif: /Les (\S+) catégories/, langue: 'fr', reel: () => modele.competences.entrees.length },
      { quoi: 'competences', ou: 'meta.notes (en)', texte: notesEn, motif: /The (\S+) categories/, langue: 'en', reel: () => modele.competences.entrees.length },
      { quoi: 'etiquettes', ou: 'meta.notes (fr)', texte: notesFr, motif: /(cent) étiquettes/, langue: 'fr', reel: () => etiquettes.length },
      { quoi: 'etiquettes', ou: 'meta.notes (en)', texte: notesEn, motif: /the (hundred) tags/, langue: 'en', reel: () => etiquettes.length },
      { quoi: 'etiquettes sans infobulle', ou: 'meta.notes (fr)', texte: notesFr, motif: /([a-z-]+(?: et onze)?) des cent étiquettes/, langue: 'fr', reel: () => etiquettes.filter(e => e.tip === null).length },
      { quoi: 'etiquettes sans infobulle', ou: 'meta.notes (en)', texte: notesEn, motif: /(seventy-one) of the hundred tags/, langue: 'en', reel: () => etiquettes.filter(e => e.tip === null).length },
      { quoi: 'projets open source', ou: 'meta.notes (fr)', texte: notesFr, motif: /liste (dix-neuf)/, langue: 'fr', reel: () => projetsOs.length },
      { quoi: 'projets open source', ou: 'meta.notes (en)', texte: notesEn, motif: /lists (nineteen)/, langue: 'en', reel: () => projetsOs.length },
      { quoi: 'projets open source', ou: 'meta.sources (fr)', texte: usagesFr, motif: /les (\S+) projets open source/, langue: 'fr', reel: () => projetsOs.length },
      { quoi: 'realisations cles', ou: 'meta.notes (fr)', texte: notesFr, motif: /Les (trois) réalisations/, langue: 'fr', reel: () => modele.projetsPhares.length },
      { quoi: 'realisations cles', ou: 'meta.notes (en)', texte: notesEn, motif: /The (three) published case studies/, langue: 'en', reel: () => modele.projetsPhares.length },
      { quoi: 'projets recopies faute de source francaise', ou: 'meta.notes (fr)', texte: notesFr, motif: /(dix-huit) des dix-neuf projets/, langue: 'fr', reel: () => copies },
      { quoi: 'projets recopies faute de source francaise', ou: 'meta.notes (en)', texte: notesEn, motif: /(eighteen) of the nineteen projects/, langue: 'en', reel: () => copies },
    ];
    for (const annonce of annonces) {
      const lue = lireAnnonce(annonce.texte, annonce.motif, annonce.langue);
      if (!lue.trouve) {
        constats.push("annonce introuvable : " + annonce.ou + " n'annonce plus le nombre de " + annonce.quoi + " (" + annonce.motif + "). Le gate refuse de perdre la trace d'un compteur : remettre l'annonce ou ajuster le motif");
        continue;
      }
      if (lue.valeur === undefined) {
        constats.push("nombre illisible dans " + annonce.ou + " : " + lue.mot + " pour les " + annonce.quoi + ", absent de la table NOMBRES");
        continue;
      }
      const reel = annonce.reel();
      if (lue.valeur !== reel) {
        constats.push(annonce.quoi + " : annonce " + lue.mot + " = " + lue.valeur + " dans " + annonce.ou + ", le modele en contient " + reel);
      }
    }
    const total = modele.projetsOpenSource.total;
    if (typeof total !== 'number') {
      constats.push('projetsOpenSource.total absent ou pas un nombre');
    } else if (total !== projetsOs.length) {
      constats.push(projetsOs.length + " projets open source dans le modele, projetsOpenSource.total annonce " + total);
    }
    const preuveCertifs = (modele.preuves || []).find(preuve => preuve.id === 'certifications');
    if (!preuveCertifs) {
      constats.push("preuve certifications absente : le chiffre des certifications n'est plus annonce");
    } else {
      for (const langue of LANGUES) {
        const chiffre = (preuveCertifs.chiffre || {})[langue];
        if (chiffre !== String(modele.certifications.length)) {
          constats.push('preuves[certifications].chiffre.' + langue + ' annonce "' + chiffre + '", le modele contient ' + modele.certifications.length + ' certifications');
        }
      }
    }
    if (constats.length) return '';
    return annonces.length + ' annonces de prose et 3 compteurs de structure concordent avec le contenu';
  });

  /* 6. The four counters the model declares about itself, read where the model
     writes them: meta.compteurs. The gate no longer holds a second source of
     truth for these figures, it holds the comparison. Every counter is read in
     both directions: a figure that disagrees with its block fails and names the
     counter, a counter the model declares without a block known here fails, and
     a counter known here without a figure in the model fails too, so neither
     side can drop a line without a word. */
  verifier('compteurs_declares', constats => {
    const declares = modele.meta && modele.meta.compteurs;
    if (!estObjet(declares)) {
      constats.push('meta.compteurs absent ou pas un objet : le modele ne declare plus les quatre compteurs que ce gate ne sait pas deduire (preuves, experiences, formations, liensContact). Le bloc et sa forme sont decrits dans meta.schema');
      return '';
    }
    for (const ligne of COMPTEURS) {
      const annonce = declares[ligne.cle];
      if (!(ligne.cle in declares)) {
        constats.push('compteur ' + ligne.cle + ' absent de meta.compteurs : le bloc ' + ligne.chemin + ' n a plus de figure declaree a laquelle se comparer');
        continue;
      }
      if (typeof annonce !== 'number' || !Number.isInteger(annonce) || annonce < 0) {
        constats.push('compteur meta.compteurs.' + ligne.cle + ' = ' + JSON.stringify(annonce) + ' au lieu d un entier positif : un compteur se declare en nombre, jamais en prose ni en paire fr/en');
        continue;
      }
      let reel;
      if (typeof ligne.lire === 'function') {
        reel = ligne.lire(modele);
      } else {
        const resolu = resoudre(modele, ligne.chemin);
        const noeud = resolu.echec ? null : resolu.noeuds[0];
        if (!noeud || !Array.isArray(noeud.valeur)) {
          constats.push('compteur meta.compteurs.' + ligne.cle + ' incomparable : ' + ligne.chemin + (resolu.echec ? ' ne resout pas, segment "' + resolu.echec + '" introuvable' : ' n est pas une liste'));
          continue;
        }
        reel = noeud.valeur.length;
      }
      if (annonce !== reel) {
        constats.push('compteur meta.compteurs.' + ligne.cle + ' annonce ' + annonce + ((typeof ligne.lire === 'function') ? ', la lecture derivee de ce gate en trouve ' : ', ' + ligne.chemin + ' en contient ') + reel + '. La figure du modele ne dit plus la verite : corriger meta.compteurs, ou corriger le bloc, jamais ce gate');
      }
    }
    for (const cle of Object.keys(declares)) {
      if (!COMPTEURS.some(ligne => ligne.cle === cle)) {
        constats.push('compteur ' + cle + ' dans meta.compteurs : aucun bloc de ce nom n est connu du gate, donc aucune figure n est comparee. Ajouter la ligne a COMPTEURS dans ce fichier');
      }
    }
    if (constats.length) return '';
    return COMPTEURS.map(ligne => ligne.cle + ' ' + declares[ligne.cle]).join(', ') + ' declares dans meta.compteurs, chacun concordant avec son bloc';
  });

  /* 7. The block to source map resolves: every block has an entry, every entry
     names a block that exists, and every source it cites is a file of the
     repository. */
  verifier('correspondance_blocs', constats => {
    const correspondance = modele.meta && modele.meta.correspondanceBlocs;
    if (!estObjet(correspondance)) {
      constats.push('meta.correspondanceBlocs absent ou pas un objet');
      return '';
    }
    const blocs = CLES_RACINE.filter(cle => cle !== 'meta');
    for (const bloc of blocs) {
      if (!(bloc in correspondance)) constats.push('bloc ' + bloc + ' sans entree dans meta.correspondanceBlocs');
    }
    for (const [bloc, sources] of Object.entries(correspondance)) {
      if (!CLES_RACINE.includes(bloc) || bloc === 'meta') {
        constats.push('meta.correspondanceBlocs cite le bloc inconnu ' + bloc);
      }
      if (!Array.isArray(sources) || !sources.length) {
        constats.push('meta.correspondanceBlocs.' + bloc + ' : liste de sources vide');
        continue;
      }
      for (const source of sources) {
        if (typeof source !== 'string' || !source.trim()) {
          constats.push('meta.correspondanceBlocs.' + bloc + ' : source vide ou pas une chaine');
          continue;
        }
        const fichier = source.split(/[[#]/)[0].trim();
        if (!fichier) {
          constats.push('meta.correspondanceBlocs.' + bloc + ' : source "' + source + '" sans nom de fichier');
          continue;
        }
        if (!fs.existsSync(path.resolve(RACINE, fichier))) {
          constats.push('meta.correspondanceBlocs.' + bloc + ' : source "' + source + '" renvoie au fichier absent ' + fichier);
        }
      }
    }
    if (constats.length) return '';
    return blocs.length + ' blocs cartographies vers des fichiers du depot';
  });

  /* 8. todoHumain declares one field and its ids per row, and both resolve: the
     field path exists in the model, each id is an entry of the block the field
     lives in or a declared language. This is what keeps the table from rotting
     into a list of ids nobody can find. */
  verifier('todoHumain_renvois', constats => {
    const lignes = modele.todoHumain;
    if (!Array.isArray(lignes) || !lignes.length) {
      constats.push('todoHumain absent, vide ou pas un tableau');
      return '';
    }
    const vus = new Set();
    lignes.forEach((ligne, i) => {
      const ou = 'todoHumain[' + i + ']';
      if (!estObjet(ligne)) {
        constats.push(ou + ' : pas un objet');
        return;
      }
      const champ = ligne.champ;
      if (typeof champ !== 'string' || !champ.trim()) {
        constats.push(ou + ' : champ absent ou vide');
        return;
      }
      if (vus.has(champ)) constats.push(ou + ' : champ ' + champ + ' deja decrit par une autre ligne');
      vus.add(champ);
      if (!Array.isArray(ligne.ids) || !ligne.ids.length) {
        constats.push(ou + ' (' + champ + ') : ids absents ou vides, la ligne ne dit pas quelle entree est concernee');
      }
      if (!estObjet(ligne.raison) || !estObjet(ligne.questionAlexandre)) {
        constats.push(ou + ' (' + champ + ') : raison ou questionAlexandre absente, la ligne ne dit plus quoi demander');
      }
      if (ligne.langueManquante !== null && ligne.langueManquante !== undefined && !LANGUES.includes(ligne.langueManquante)) {
        constats.push(ou + ' (' + champ + ') : langueManquante "' + ligne.langueManquante + '" n est pas une langue declaree (' + LANGUES.join(', ') + ')');
      }
      const resolu = resoudre(modele, champ);
      if (resolu.echec) {
        constats.push(ou + ' : champ ' + champ + ' ne resout pas dans le modele, segment "' + resolu.echec + '" introuvable');
      }
      const bloc = champ.split('.')[0].replace(/\[\]$/, '');
      const declares = new Set([...LANGUES, ...idsDe(modele[bloc])]);
      const doubles = new Set();
      const cites = Array.isArray(ligne.ids) ? ligne.ids : [];
      for (const id of cites) {
        if (typeof id !== 'string' || !id.trim()) {
          constats.push(ou + ' (' + champ + ') : id vide ou pas une chaine');
          continue;
        }
        if (doubles.has(id)) constats.push(ou + ' (' + champ + ') : id ' + id + ' cite deux fois');
        doubles.add(id);
        if (!declares.has(id)) {
          constats.push(ou + ' (' + champ + ') : id "' + id + '" ne correspond a rien, ni une entree de ' + bloc + ', ni une langue de meta.langues');
        }
      }
    });
    if (constats.length) return '';
    const tous = lignes.reduce((n, ligne) => n + (Array.isArray(ligne.ids) ? ligne.ids.length : 0), 0);
    return lignes.length + ' lignes, ' + tous + ' ids, tous resolus dans le modele';
  });

  /* 9. The hole marker of meta.schema holds in both directions: every field a
     copieDepuis names is a real pair whose two languages are identical, and
     every one of them has its todoHumain row. A row without a copieDepuis has
     to be the TODO-humain sentinel everywhere it appears, or it is a hole the
     table describes but the model filled without saying so. */
  verifier('copieDepuis_todoHumain', constats => {
    const champs = new Set();
    const parcourir = (valeur, segs, arrs) => {
      if (Array.isArray(valeur)) {
        for (const element of valeur) parcourir(element, segs, arrs.map((marque, i) => marque || i === arrs.length - 1));
        return;
      }
      if (!estObjet(valeur)) return;
      if (Array.isArray(valeur.copieDepuis)) {
        for (const champ of valeur.copieDepuis) {
          const chemin = segs.concat(champ).map((seg, i) => seg + (arrs[i] ? '[]' : '')).join('.');
          champs.add(chemin);
          const cote = valeur[champ];
          if (cote === undefined) {
            constats.push(chemin + " : copieDepuis annonce ce champ, absent de l'objet");
          } else if (!estObjet(cote) || !('fr' in cote) || !('en' in cote)) {
            constats.push(chemin + " : copieDepuis annonce ce champ, qui n'est pas une paire fr/en");
          } else if (!egalProfond(cote.fr, cote.en)) {
            constats.push(chemin + " : copieDepuis annonce une copie de l'anglais, mais fr differe de en");
          }
        }
      }
      for (const cle of Object.keys(valeur)) parcourir(valeur[cle], segs.concat(cle), arrs.concat(false));
    };
    parcourir(modele, [], []);
    const lignes = Array.isArray(modele.todoHumain) ? modele.todoHumain : [];
    const champsTable = new Set(lignes.map(ligne => ligne && ligne.champ));
    for (const champ of champs) {
      if (!champsTable.has(champ)) constats.push(champ + " : copieDepuis sans ligne dans todoHumain, le trou n'est pas declare");
    }
    const sentinelle = modele.meta && modele.meta.sentinelle;
    for (const ligne of lignes) {
      if (!ligne || champs.has(ligne.champ)) continue;
      const resolu = resoudre(modele, ligne.champ || '');
      if (resolu.echec || !resolu.noeuds.length) continue;
      for (const noeud of resolu.noeuds) {
        const cote = noeud.valeur;
        if (!estObjet(cote) || cote.fr !== sentinelle || cote.en !== sentinelle) {
          constats.push(ligne.champ + ' : ligne sans copieDepuis, mais ' + noeud.ou + ' ne porte pas la sentinelle ' + sentinelle + ' dans les deux langues');
        }
      }
    }
    if (constats.length) return '';
    return champs.size + ' champs copieDepuis, tous declares dans todoHumain et identiques dans les deux langues';
  });
  /* 10. Le registre de competences (carte #39) : une definition par competence et
     une seule, des cles stables et uniques, des references qui resolvent, et une
     page qui ne dit pas autre chose que le registre. C'est ce dernier point qui
     remplace le retrait des vingt-neuf infobulles : le module #28 les lit a
     l'initialisation de la page, donc elles restent dans index.html, et ce
     controle interdit qu'elles divergent du registre. Une definition qui ne
     s'affiche pas, ou qui s'affiche autrement dans une section, est une faute,
     pas un detail de rendu. */
  verifier('registre_competences', constats => {
    const registre = modele.competences && modele.competences.registre;
    if (!Array.isArray(registre) || !registre.length) {
      constats.push("competences.registre absent, vide ou pas un tableau : plus aucune competence n a de definition partagee");
      return '';
    }
    const parCle = new Map();
    const empreintes = new Map();
    for (const [i, entree] of registre.entries()) {
      const ou = 'competences.registre[' + i + ']';
      if (!estObjet(entree)) {
        constats.push(ou + ' : ' + (entree === null ? 'null' : typeof entree) + ' au lieu d un objet');
        continue;
      }
      const cle = entree.cle;
      if (typeof cle !== 'string' || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(cle)) {
        constats.push(ou + '.cle = ' + JSON.stringify(cle) + ' : une cle stable ne porte que minuscules, chiffres et tirets');
        continue;
      }
      if (parCle.has(cle)) {
        constats.push(ou + '.cle = ' + cle + ' : cle deja prise plus haut dans le registre, deux entrees pour une competence');
        continue;
      }
      parCle.set(cle, entree);
      const definition = entree.definition;
      if (definition === null) continue;
      if (!estObjet(definition) || typeof definition.fr !== 'string' || typeof definition.en !== 'string') {
        continue; /* la forme de la paire est jugee par paires_fr_en */
      }
      const empreinte = definition.fr + '@@' + definition.en;
      if (empreintes.has(empreinte)) {
        constats.push('definition en double : ' + cle + ' dit mot pour mot ce que dit ' + empreintes.get(empreinte) +
          '. Une competence, une definition : la deuxieme cite la premiere, elle ne la recopie pas');
      } else {
        empreintes.set(empreinte, cle);
      }
    }

    /* Les references : Domaines par tags[].competence, Parcours et Projets par une
       liste de cles. Une cle citee deux fois dans la meme liste, une cle inconnue
       et une competence jamais citee sont trois fautes distinctes. */
    const citees = new Map();
    const citer = (cle, ou) => {
      if (!citees.has(cle)) citees.set(cle, []);
      citees.get(cle).push(ou);
    };
    const lireListe = (liste, ou) => {
      if (liste === undefined) {
        constats.push(ou + ' : absent, alors que la section cite des competences');
        return;
      }
      if (!Array.isArray(liste)) {
        constats.push(ou + ' : ' + (liste === null ? 'null' : typeof liste) + ' au lieu d une liste de cles');
        return;
      }
      const vues = new Set();
      for (const cle of liste) {
        if (typeof cle !== 'string' || !cle.trim()) {
          constats.push(ou + ' : cle vide ou pas une chaine');
          continue;
        }
        if (vues.has(cle)) {
          constats.push(ou + ' : cle ' + cle + ' citee deux fois dans la meme liste');
          continue;
        }
        vues.add(cle);
        if (!parCle.has(cle)) {
          constats.push(ou + ' : cle ' + cle + ' absente du registre, elle ne renvoie a aucune definition');
          continue;
        }
        citer(cle, ou);
      }
    };

    (modele.competences.entrees || []).forEach((entree, i) => {
      if (!estObjet(entree)) return;
      (entree.tags || []).forEach((tag, j) => {
        if (!estObjet(tag)) return;
        const ou = 'competences.entrees[' + i + '].tags[' + j + ']';
        if (typeof tag.competence !== 'string') {
          constats.push(ou + '.competence absent : chaque etiquette de #domaines nomme sa competence');
          return;
        }
        const fiche = parCle.get(tag.competence);
        if (!fiche) {
          constats.push(ou + '.competence = ' + tag.competence + ' : cette cle n existe pas dans le registre');
          return;
        }
        if (estObjet(tag.label) && estObjet(fiche.libelle) && !egalProfond(tag.label, fiche.libelle)) {
          constats.push(ou + '.label ' + JSON.stringify(tag.label) + ' ne dit pas ce que dit le registre pour ' +
            tag.competence + ' : ' + JSON.stringify(fiche.libelle) + ', donc deux libelles pour une competence');
        }
        citer(tag.competence, ou);
      });
    });
    ((modele.parcours || {}).experiences || []).forEach((entree, i) => {
      if (estObjet(entree)) lireListe(entree.competences, 'parcours.experiences[' + i + '].competences');
    });
    ((modele.parcours || {}).formation || []).forEach((entree, i) => {
      if (estObjet(entree)) lireListe(entree.competences, 'parcours.formation[' + i + '].competences');
    });
    ((modele.projetsOpenSource || {}).entrees || []).forEach((entree, i) => {
      if (estObjet(entree)) lireListe(entree.competences, 'projetsOpenSource.entrees[' + i + '].competences');
    });
    for (const cle of parCle.keys()) {
      if (citees.has(cle) || SANS_CITATION.has(cle)) {
        continue;
      }
      constats.push('competence jamais citee : ' + cle + ' est dans le registre et aucune section ne l affiche, donc sa definition ne peut pas etre vue');
    }

    /* La page, et pas seulement les puces qui se presentent bien. Ce controle
       compare huit choses : le nombre de puces, data-skill sur chacune, un
       data-skill que le registre ne connait pas, le libelle du corps de la
       puce, le texte de l infobulle, une infobulle sur une puce sans
       definition, une cle definie sans infobulle, et le nombre d elements
       .tag-tip-text de la section. Deux regles de composition s y ajoutent,
       apprises en revue : une puce ne porte qu une infobulle, et le compte des
       puces par cle est celui des etiquettes du modele, occurrence par
       occurrence. Sans elles, trois casses passaient au vert : une deuxieme
       infobulle dans une puce deja servie, une puce retiree compensee par une
       autre doublee, et une infobulle deplacee sur la puce soeur d une cle
       citee deux fois. */
    /* La page vient du depot, ou de l entree standard quand le banc de mutants
       y passe ses octets avec leur empreinte : lirePage() dit laquelle des deux
       et pourquoi l autre a ete refusee. Le controle ne peut donc plus etre
       pointe sur une page quelconque par l environnement. */
    const lue = lirePage();
    for (const refus of lue.refus) constats.push(refus);
    if (!lue.tampon) {
      constats.push('index.html introuvable : la page et le registre ne peuvent plus etre compares');
      return '';
    }
    const html = lue.tampon.toString('utf8');
    const debutSection = html.indexOf('<section id="domaines"');
    const finSection = html.indexOf('<section id="missions"');
    if (debutSection < 0 || finSection <= debutSection) {
      constats.push('index.html : la section #domaines est introuvable, donc la comparaison entre la page et le registre ne peut pas avoir lieu');
      return '';
    }
    const section = html.slice(debutSection, finSection);
    const puces = [...section.matchAll(/<li class="([^"]*)"([^>]*)>/g)].map(trouve => {
      const debut = trouve.index + trouve[0].length;
      const fin = section.indexOf('</li>', debut);
      return { classes: trouve[1], attributs: trouve[2], corps: section.slice(debut, fin < 0 ? section.length : fin) };
    });
    /* Le corps d une puce se coupe a la fermeture de son infobulle, comptee par
       profondeur : l infobulle porte deux paires de langue, donc deux </span>,
       et s arreter au premier laisserait la moitie du texte dans le libelle. */
    const couperBulle = corps => {
      const debut = corps.indexOf('<span class="tag-tip-text">');
      const bulles = (corps.match(/class="tag-tip-text"/g) || []).length;
      if (debut < 0) return { avant: corps, bulle: '', apres: '', bulles };
      let profondeur = 0;
      const motif = /<span\b|<\/span>/g;
      motif.lastIndex = debut;
      let trouve;
      while ((trouve = motif.exec(corps))) {
        if (trouve[0] === '<span') {
          profondeur += 1;
        } else {
          profondeur -= 1;
          if (profondeur <= 0) {
            const fin = trouve.index + '</span>'.length;
            return { avant: corps.slice(0, debut), bulle: corps.slice(debut, fin), apres: corps.slice(fin), bulles };
          }
        }
      }
      return { avant: corps.slice(0, debut), bulle: corps.slice(debut), apres: '', bulles };
    };
    const releve = puces.map((puce, rang) => {
      const coupe = couperBulle(puce.corps);
      return {
        rang,
        classes: puce.classes,
        cle: (puce.attributs.match(/data-skill="([^"]+)"/) || [])[1] || null,
        corpsSansBulle: coupe.avant + coupe.apres,
        bulle: coupe.bulle,
        bulles: coupe.bulles,
        texte: depouiller(puce.corps).slice(0, 48),
      };
    });
    const tagsModele = (modele.competences.entrees || [])
      .reduce((n, entree) => n + ((estObjet(entree) && Array.isArray(entree.tags)) ? entree.tags.length : 0), 0);
    const clesTagDefinies = new Set();
    const etiquettesParCle = new Map();
    (modele.competences.entrees || []).forEach(entree => {
      if (!estObjet(entree)) return;
      (entree.tags || []).forEach(tag => {
        if (!estObjet(tag) || typeof tag.competence !== 'string') return;
        etiquettesParCle.set(tag.competence, (etiquettesParCle.get(tag.competence) || 0) + 1);
        const fiche = parCle.get(tag.competence);
        if (fiche && fiche.definition !== null) clesTagDefinies.add(tag.competence);
      });
    });
    if (releve.length !== tagsModele) {
      constats.push('index.html : ' + releve.length + ' puces de #domaines pour ' + tagsModele +
        ' etiquettes dans le modele. Une puce a disparu, ou une etiquette a ete ajoutee sans sa puce');
    }
    let bullesVues = 0;
    let sansBulle = 0;
    const clesAvecBulle = new Set();
    const porteurs = new Map();
    const premiers = new Map();
    for (const puce of releve) {
      if (!puce.cle) {
        constats.push('index.html : une puce de #domaines ne porte pas data-skill, donc elle ne nomme aucune competence, et la place ' +
          (puce.rang + 1) + ' n est plus rattachee a rien. Classes "' + puce.classes + '", texte "' + puce.texte + '"');
        continue;
      }
      if (!premiers.has(puce.cle)) premiers.set(puce.cle, puce.rang);
      const fiche = parCle.get(puce.cle);
      if (!fiche) {
        constats.push('index.html : data-skill="' + puce.cle + '" ne correspond a aucune cle du registre');
        continue;
      }
      if (puce.bulles > 1) {
        constats.push('index.html : la puce ' + puce.cle + ' (place ' + (puce.rang + 1) + ') porte ' +
          puce.bulles + ' infobulles. Une puce, une infobulle : la phrase en trop n a pas de source dans le registre et elle est rendue quand meme');
      }
      const nom = paireDe(puce.corpsSansBulle);
      if (nom.fr !== fiche.libelle.fr.trim() || nom.en !== fiche.libelle.en.trim()) {
        constats.push('index.html : le libelle de la puce ' + puce.cle + ' ne suit pas le registre. Page : ' +
          JSON.stringify([nom.fr, nom.en]) + ' / Registre : ' + JSON.stringify([fiche.libelle.fr, fiche.libelle.en]) +
          '. Un libelle, une source : corriger la page ou le registre, pas les deux. Le texte compare est le corps entier de la puce, infobulle retiree');
      }
      if (!puce.bulle) {
        if (fiche.definition !== null) sansBulle += 1;
        continue;
      }
      bullesVues += 1;
      clesAvecBulle.add(puce.cle);
      if (!porteurs.has(puce.cle)) porteurs.set(puce.cle, []);
      porteurs.get(puce.cle).push(puce.rang);
      const bulle = paireDe(puce.bulle);
      if (fiche.definition === null) {
        constats.push('index.html : la puce ' + puce.cle + ' porte une infobulle que le registre ne connait pas (definition: null)');
        continue;
      }
      if (bulle.fr !== fiche.definition.fr.trim() || bulle.en !== fiche.definition.en.trim()) {
        constats.push('index.html : l infobulle de ' + puce.cle + ' ne dit pas ce que dit le registre. Page : ' +
          JSON.stringify(bulle.fr.slice(0, 60)) + ' / Registre : ' + JSON.stringify(fiche.definition.fr.slice(0, 60)) +
          '. Une competence, une definition : corriger l un des deux');
      }
    }

    /* Le compte des puces n est pas la composition. Une puce retiree et une
       autre doublee laissent le meme total, les memes infobulles et les memes
       boutons : le compte par cle, occurrence par occurrence, est le seul qui
       voie qu une competence du modele n est plus affichee nulle part pendant
       qu une autre l est deux fois. */
    const pucesParCle = new Map();
    for (const puce of releve) {
      if (!puce.cle) continue;
      pucesParCle.set(puce.cle, (pucesParCle.get(puce.cle) || 0) + 1);
    }
    for (const [cle, attendu] of etiquettesParCle) {
      const vu = pucesParCle.get(cle) || 0;
      if (vu !== attendu) {
        constats.push('index.html : la cle ' + cle + ' est citee ' + attendu +
          ' fois dans competences.entrees[].tags et ' + vu + ' fois dans #domaines. Chaque etiquette a sa puce, une pour une, et le compte total ne le dit pas');
      }
    }
    for (const [cle, vu] of pucesParCle) {
      if (!etiquettesParCle.has(cle)) {
        constats.push('index.html : la puce ' + cle + ' ne correspond a aucune etiquette du modele, et ' + vu + ' puce(s) la portent');
      }
    }

    /* L infobulle orpheline. Une cle citee deux fois n a qu une premiere puce :
       c est elle que #28 transforme en bouton et qui porte la fiche. Deplacer
       l infobulle sur la puce soeur laisse tous les comptes identiques et rend
       pourtant la fiche a la deuxieme puce seulement, donc la phrase du contrat
       qui nomme les puces sans infobulle propre devient fausse en silence. */
    for (const cle of clesTagDefinies) {
      const rangs = porteurs.get(cle) || [];
      if (!rangs.length) continue;
      if (rangs.length > 1) {
        constats.push('index.html : la cle ' + cle + ' porte ' + rangs.length + ' infobulles, aux places ' +
          rangs.map(rang => rang + 1).join(' et ') + '. Une definition s ecrit une fois en page');
        continue;
      }
      if (rangs[0] !== premiers.get(cle)) {
        constats.push('index.html : l infobulle de ' + cle + ' est sur la puce de la place ' + (rangs[0] + 1) +
          ' alors que la premiere puce de cette cle est la place ' + (premiers.get(cle) + 1) +
          '. C est la premiere puce qui fait le bouton de #28, donc cette infobulle retire la fiche a la puce que le lecteur voit d abord');
      }
    }
    for (const cle of clesTagDefinies) {
      if (!clesAvecBulle.has(cle)) {
        constats.push('index.html : la competence ' + cle + ' a une definition dans le registre et aucune infobulle en page. La fiche de #domaines ne peut plus la dire');
      }
    }
    /* Le total, compte sur les elements .tag-tip-text eux-memes et non sur les
       puces qui en portent un : deux infobulles dans une seule puce font une
       phrase rendue de plus, et un compte des puces ne la voit pas. */
    const bullesEnPage = (section.match(/class="tag-tip-text"/g) || []).length;
    if (bullesEnPage !== clesTagDefinies.size) {
      constats.push('index.html : ' + bullesEnPage + ' elements .tag-tip-text dans #domaines pour ' + clesTagDefinies.size +
        ' competences qui portent une definition. Le nombre attendu est celui des cles definies, pas un chiffre ecrit ici');
    }
    if (constats.length) return '';
    return parCle.size + ' competences, ' + empreintes.size + ' definitions uniques, ' +
      puces.length + ' puces de #domaines dont ' + bullesVues + ' portent une infobulle identique au registre' +
      (sansBulle ? ', ' + sansBulle + ' puces qui partagent une definition sans infobulle propre' : '') +
      ', ' + clesTagDefinies.size + ' cles definies toutes presentes en page, ' + SANS_CITATION.size +
      ' cles du vivier non affichees (#175), toutes les autres references resolvent' +
      ', page lue : ' + lue.origine + ' (sha256 ' + lue.empreinte + ')';
  });

  /* 11. hero (at-agent-profile#159) : la page Pro porte hero.nom dans son h1
     et hero.titre dans la paire l-fr / l-en de .hero-role. Ce statique est le
     repli sans JavaScript et ce que js/model-pro-hero.js reecrit au
     chargement : les deux doivent dire la meme chose que le modele, sinon la
     divergence est silencieuse. Le h1 ne porte qu'un texte unique, il est
     compare aux deux langues du modele. */
  verifier('pro_hero', constats => {
    const lue = pagePro(constats);
    if (!lue) return '';
    const html = lue.html;
    const hero = modele.hero;
    if (!estObjet(hero)) {
      constats.push('hero absent du modele : le h1 et le .hero-role de la page ne peuvent plus etre compares');
      return '';
    }
    const debutHeader = html.indexOf('<header class="hero"');
    const h1 = debutHeader < 0 ? null : html.slice(debutHeader).match(/<h1>([\s\S]*?)<\/h1>/);
    if (!h1) {
      constats.push('index.html : le h1 du hero est introuvable, hero.nom ne peut plus etre compare');
    } else {
      const nom = depouiller(h1[1]);
      for (const lang of LANGUES) {
        const attendu = netTexte(texteDe(hero.nom, lang));
        if (attendu && nom !== attendu) {
          constats.push('index.html : le h1 du hero ("' + nom + '") ne suit pas hero.nom.' + lang + ' du modele ("' + attendu + '")');
        }
      }
    }
    const role = html.match(/<p class="hero-role">([\s\S]*?)<\/p>/);
    if (!role) {
      constats.push('index.html : le .hero-role est introuvable, hero.titre ne peut plus etre compare');
    } else {
      const paire = paireDe(role[1]);
      for (const lang of LANGUES) {
        const attendu = netTexte(texteDe(hero.titre, lang));
        if (attendu && netTexte(paire[lang]) !== attendu) {
          constats.push('index.html : le .hero-role ne suit pas hero.titre.' + lang + ' du modele. Page : ' +
            JSON.stringify(paire[lang]) + ' / Modele : ' + JSON.stringify(attendu));
        }
      }
    }
    if (constats.length) return '';
    return 'h1 et .hero-role identiques a hero.nom et hero.titre dans les deux langues, page lue : ' + lue.origine + ' (sha256 ' + lue.empreinte + ')';
  });

  /* 12. missions (at-agent-profile#159) : les blocs de #missions portent
     missions[].titre dans le h3 et missions[].description dans le p, chacun
     en paire l-fr / l-en. Meme doctrine que le registre : le compte ne
     suffit pas, chaque bloc est compare un a un, et un compte qui ne
     correspond plus rougit au lieu de decaler les textes d'un bloc a
     l'autre. missions[].cta n'est pas rendu par la page Pro : il n'est pas
     compare. */
  verifier('pro_missions', constats => {
    const lue = pagePro(constats);
    if (!lue) return '';
    const html = lue.html;
    const missions = Array.isArray(modele.missions) ? modele.missions : [];
    if (!missions.length) {
      constats.push('missions absent ou vide dans le modele : la section #missions ne peut plus etre comparee');
      return '';
    }
    const debut = html.indexOf('<section id="missions"');
    const fin = html.indexOf('<section id="realisations"');
    if (debut < 0 || fin <= debut) {
      constats.push('index.html : la section #missions est introuvable, la comparaison avec missions[] ne peut pas avoir lieu');
      return '';
    }
    const section = html.slice(debut, fin);
    const items = [...section.matchAll(/<li>([\s\S]*?)<\/li>/g)];
    if (items.length !== missions.length) {
      constats.push('index.html : ' + items.length + ' blocs <li> dans #missions pour ' + missions.length +
        ' missions dans le modele. Un bloc a disparu, ou une mission a ete ajoutee sans son bloc');
    }
    items.forEach((trouve, i) => {
      const mission = missions[i];
      if (!mission) return;
      const ou = 'missions[' + i + ']' + (typeof mission.id === 'string' ? ' (' + mission.id + ')' : '');
      const corps = trouve[1];
      const h3 = corps.match(/<h3>([\s\S]*?)<\/h3>/);
      const p = corps.match(/<p>([\s\S]*?)<\/p>/);
      if (!h3 || !p) {
        constats.push('index.html : le bloc ' + (i + 1) + ' de #missions n a plus son h3 ou son p, ' + ou + ' ne peut plus etre compare');
        return;
      }
      const titre = paireDe(h3[1]);
      const description = paireDe(p[1]);
      for (const lang of LANGUES) {
        const titreAttendu = netTexte(texteDe(mission.titre, lang));
        if (titreAttendu && netTexte(titre[lang]) !== titreAttendu) {
          constats.push('index.html : le titre du bloc ' + (i + 1) + ' de #missions ne suit pas ' + ou + '.titre.' + lang +
            '. Page : ' + JSON.stringify(titre[lang]) + ' / Modele : ' + JSON.stringify(titreAttendu));
        }
        const descAttendue = netTexte(texteDe(mission.description, lang));
        if (descAttendue && netTexte(description[lang]) !== descAttendue) {
          constats.push('index.html : la description du bloc ' + (i + 1) + ' de #missions ne suit pas ' + ou + '.description.' + lang +
            '. Page : ' + JSON.stringify(description[lang]) + ' / Modele : ' + JSON.stringify(descAttendue));
        }
      }
    });
    if (constats.length) return '';
    return missions.length + ' missions comparees une a une (titre et description, deux langues) a #missions, page lue : ' + lue.origine + ' (sha256 ' + lue.empreinte + ')';
  });

  /* 13. fitCheck (at-agent-profile#159) : la matrice Pro presente chaque
     point de fitCheck[].points en une ligne .fit-row, groupee par data-sig.
     La correspondance cle -> data-sig est de la presentation Pro : elle est
     declaree dans FIT_SIG, ici et dans js/model-pro-fit.js, et une cle que la
     table ne connait pas rougit ici plutot que de rester statique en
     silence. Les libelles d'axe (.fit-axis) et les pastilles de signal
     (.fit-sig) ne sont pas dans le modele : ils ne sont pas compares. */
  verifier('pro_fitcheck', constats => {
    const lue = pagePro(constats);
    if (!lue) return '';
    const html = lue.html;
    const fits = Array.isArray(modele.fitCheck) ? modele.fitCheck : [];
    if (!fits.length) {
      constats.push('fitCheck absent ou vide dans le modele : la matrice #fit ne peut plus etre comparee');
      return '';
    }
    const debut = html.indexOf('<section id="fit"');
    const fin = html.indexOf('<section id="contact"');
    if (debut < 0 || fin <= debut) {
      constats.push('index.html : la section #fit est introuvable, la comparaison avec fitCheck[] ne peut pas avoir lieu');
      return '';
    }
    const section = html.slice(debut, fin);
    const lignes = [...section.matchAll(/<div class="fit-row" data-sig="([^"]+)">([\s\S]*?)<\/div>/g)];
    const sigsConnues = Object.values(FIT_SIG);
    for (const f of fits) {
      if (!estObjet(f) || typeof f.cle !== 'string' || !FIT_SIG[f.cle]) {
        constats.push('fitCheck cle ' + JSON.stringify(f && f.cle) + ' : aucune correspondance data-sig dans FIT_SIG, ce gate ne saura pas la comparer. Ajouter la ligne a FIT_SIG dans ce fichier et dans js/model-pro-fit.js');
      }
    }
    for (const ligne of lignes) {
      if (!sigsConnues.includes(ligne[1])) {
        constats.push('index.html : data-sig="' + ligne[1] + '" ne correspond a aucune cle de FIT_SIG, cette ligne n est comparee a rien');
      }
    }
    for (const f of fits) {
      const sig = estObjet(f) ? FIT_SIG[f.cle] : null;
      if (!sig) continue;
      const groupe = lignes.filter(ligne => ligne[1] === sig);
      for (const lang of LANGUES) {
        const points = estObjet(f.points) && Array.isArray(f.points[lang]) ? f.points[lang] : null;
        if (!points) {
          constats.push('fitCheck[' + f.cle + '].points.' + lang + ' absent ou pas une liste : les lignes data-sig="' + sig + '" ne peuvent pas etre comparees');
          continue;
        }
        if (groupe.length !== points.length) {
          constats.push('index.html : ' + groupe.length + ' lignes data-sig="' + sig + '" pour ' + points.length +
            ' points dans fitCheck[' + f.cle + '].points.' + lang + '. Un point a disparu, ou une ligne a ete ajoutee sans lui');
          continue;
        }
        groupe.forEach((ligne, j) => {
          const detail = ligne[2].match(/<p class="fit-detail">([\s\S]*?)<\/p>/);
          if (!detail) {
            constats.push('index.html : la ligne ' + (j + 1) + ' de data-sig="' + sig + '" n a plus son .fit-detail, fitCheck[' + f.cle + '].points.' + lang + '[' + j + '] ne peut plus etre compare');
            return;
          }
          const paire = paireDe(detail[1]);
          const attendu = netTexte(texteDe(points[j], lang));
          if (attendu && netTexte(paire[lang]) !== attendu) {
            constats.push('index.html : le detail de la ligne ' + (j + 1) + ' de data-sig="' + sig + '" ne suit pas fitCheck[' + f.cle + '].points.' + lang + '[' + j + ']' +
              '. Page : ' + JSON.stringify(paire[lang]) + ' / Modele : ' + JSON.stringify(attendu));
          }
        });
      }
    }
    if (constats.length) return '';
    return fits.length + ' groupes fitCheck compares point par point (' + lignes.length + ' lignes, deux langues) a #fit, page lue : ' + lue.origine + ' (sha256 ' + lue.empreinte + ')';
  });

  /* 14. contact (at-agent-profile#159) : la page Pro porte contact.email dans
     les deux ancres mailto de la carte (recto et verso), contact.liens[].url
     dans les deux listees d'icones, contact.appels[] dans les colonnes
     .call, et contact.noteCoco dans la phrase du pied de page. Les libelles
     des liens (aria-label et infobulles, carte #149) et le libelle du bouton
     de chat (contact.chatDirect, carte #143) sont de la presentation que le
     modele ne porte pas sous cette forme : ils ne sont pas compares.
     La disponibilite a desormais sa contrepartie sur la page Pro (#165),
     comparee par le controle 15 ci-dessous. */
  verifier('pro_contact', constats => {
    const lue = pagePro(constats);
    if (!lue) return '';
    const html = lue.html;
    const c = modele.contact;
    if (!estObjet(c)) {
      constats.push('contact absent du modele : la section #contact ne peut plus etre comparee');
      return '';
    }
    const debut = html.indexOf('<section id="contact"');
    const fin = html.indexOf('</main>');
    if (debut < 0 || fin <= debut) {
      constats.push('index.html : la section #contact est introuvable, la comparaison avec contact ne peut pas avoir lieu');
      return '';
    }
    const section = html.slice(debut, fin);

    /* L'email, sur les deux faces de la carte. */
    if (typeof c.email === 'string' && c.email) {
      const mails = [...section.matchAll(/<p class="ccard-(?:xp-)?mail"><a href="([^"]+)">([\s\S]*?)<\/a><\/p>/g)];
      if (mails.length !== 2) {
        constats.push('index.html : ' + mails.length + ' ancres mailto dans #contact au lieu de 2 (recto et verso de la carte), contact.email ne peut plus etre compare partout');
      }
      for (const mail of mails) {
        if (mail[1] !== 'mailto:' + c.email) {
          constats.push('index.html : le href mailto "' + mail[1] + '" ne suit pas contact.email ("' + c.email + '")');
        }
        if (netTexte(depouiller(mail[2])) !== netTexte(c.email)) {
          constats.push('index.html : le texte du lien mail ("' + depouiller(mail[2]) + '") ne suit pas contact.email ("' + c.email + '")');
        }
      }
    }

    /* Les URLs des liens, dans l'ordre du modele, sur les deux faces. */
    const liens = Array.isArray(c.liens) ? c.liens : [];
    const listees = [...section.matchAll(/<ul class="ccard-(?:xp-)?links">([\s\S]*?)<\/ul>/g)];
    if (liens.length) {
      if (listees.length !== 2) {
        constats.push('index.html : ' + listees.length + ' listees de liens dans #contact au lieu de 2 (recto et verso), contact.liens ne peut plus etre compare partout');
      }
      for (const listee of listees) {
        const ancres = [...listee[1].matchAll(/<a href="([^"]+)"/g)];
        if (ancres.length !== liens.length) {
          constats.push('index.html : ' + ancres.length + ' liens dans une listee de #contact pour ' + liens.length + ' entrees dans contact.liens');
          continue;
        }
        ancres.forEach((ancre, i) => {
          const url = liens[i] && liens[i].url;
          if (typeof url === 'string' && url && ancre[1] !== url) {
            constats.push('index.html : le lien ' + (i + 1) + ' de #contact ("' + ancre[1] + '") ne suit pas contact.liens[' + i + '].url ("' + url + '")');
          }
        });
      }
    }

    /* Les colonnes d'appels, dans l'ordre du modele. */
    const appels = Array.isArray(c.appels) ? c.appels : [];
    const debutAppels = section.indexOf('<div class="contact-calls">');
    if (appels.length && debutAppels < 0) {
      constats.push('index.html : le bloc .contact-calls est introuvable, contact.appels ne peut plus etre compare');
    } else if (appels.length) {
      const colonnes = [...section.slice(debutAppels).matchAll(/<div class="call">([\s\S]*?)<\/div>/g)];
      if (colonnes.length !== appels.length) {
        constats.push('index.html : ' + colonnes.length + ' colonnes .call pour ' + appels.length + ' entrees dans contact.appels');
      }
      colonnes.forEach((colonne, i) => {
        const a = appels[i];
        if (!a) return;
        const ou = 'contact.appels[' + i + ']' + (typeof a.cle === 'string' ? ' (' + a.cle + ')' : '');
        const corps = colonne[1];
        const h3 = corps.match(/<h3>([\s\S]*?)<\/h3>/);
        if (!h3) {
          constats.push('index.html : la colonne ' + (i + 1) + ' de #contact n a plus son h3, ' + ou + '.titre ne peut plus etre compare');
        } else {
          const titre = paireDe(h3[1]);
          for (const lang of LANGUES) {
            const attendu = netTexte(texteDe(a.titre, lang));
            if (attendu && netTexte(titre[lang]) !== attendu) {
              constats.push('index.html : le titre de la colonne ' + (i + 1) + ' ne suit pas ' + ou + '.titre.' + lang +
                '. Page : ' + JSON.stringify(titre[lang]) + ' / Modele : ' + JSON.stringify(attendu));
            }
          }
        }
        const pointsFr = estObjet(a.points) && Array.isArray(a.points.fr) ? a.points.fr : null;
        const pointsEn = estObjet(a.points) && Array.isArray(a.points.en) ? a.points.en : null;
        if (pointsFr || pointsEn) {
          const p = corps.match(/<p>([\s\S]*?)<\/p>/);
          if (p && estObjet(a.intro)) {
            const intro = paireDe(p[1]);
            for (const lang of LANGUES) {
              const attendu = netTexte(texteDe(a.intro, lang));
              if (attendu && netTexte(intro[lang]) !== attendu) {
                constats.push('index.html : l introduction de la colonne ' + (i + 1) + ' ne suit pas ' + ou + '.intro.' + lang +
                  '. Page : ' + JSON.stringify(intro[lang]) + ' / Modele : ' + JSON.stringify(attendu));
              }
            }
          }
          const ol = corps.match(/<ol>([\s\S]*?)<\/ol>/);
          const items = ol ? [...ol[1].matchAll(/<li>([\s\S]*?)<\/li>/g)] : [];
          for (const [lang, points] of [['fr', pointsFr], ['en', pointsEn]]) {
            if (!points) continue;
            if (items.length !== points.length) {
              constats.push('index.html : ' + items.length + ' puces dans la colonne ' + (i + 1) + ' pour ' + points.length + ' points dans ' + ou + '.points.' + lang);
              continue;
            }
            items.forEach((item, j) => {
              const paire = paireDe(item[1]);
              const attendu = netTexte(texteDe(points[j], lang));
              if (attendu && netTexte(paire[lang]) !== attendu) {
                constats.push('index.html : la puce ' + (j + 1) + ' de la colonne ' + (i + 1) + ' ne suit pas ' + ou + '.points.' + lang + '[' + j + ']' +
                  '. Page : ' + JSON.stringify(paire[lang]) + ' / Modele : ' + JSON.stringify(attendu));
              }
            });
          }
        } else if (estObjet(a.texte)) {
          const p = corps.match(/<p>([\s\S]*?)<\/p>/);
          if (!p) {
            constats.push('index.html : la colonne ' + (i + 1) + ' n a plus son paragraphe, ' + ou + '.texte ne peut plus etre compare');
          } else {
            const texteColonne = paireDe(p[1]);
            for (const lang of LANGUES) {
              const attendu = netTexte(texteDe(a.texte, lang));
              if (attendu && netTexte(texteColonne[lang]) !== attendu) {
                constats.push('index.html : le paragraphe de la colonne ' + (i + 1) + ' ne suit pas ' + ou + '.texte.' + lang +
                  '. Page : ' + JSON.stringify(texteColonne[lang]) + ' / Modele : ' + JSON.stringify(attendu));
              }
            }
          }
        }
      });
    }

    /* La phrase Coco du pied de page, hors de la section #contact. Le lien
       inline qui porte le mot Coco est depouille comme les autres balises :
       c est le texte de la phrase qui est compare. */
    if (estObjet(c.noteCoco)) {
      const coco = html.match(/<p class="coco">([\s\S]*?)<\/p>/);
      if (!coco) {
        constats.push('index.html : la phrase Coco du pied de page est introuvable, contact.noteCoco ne peut plus etre compare');
      } else {
        const paire = paireDe(coco[1]);
        for (const lang of LANGUES) {
          const attendu = netTexte(texteDe(c.noteCoco, lang));
          if (attendu && netTexte(paire[lang]) !== attendu) {
            constats.push('index.html : la phrase Coco ne suit pas contact.noteCoco.' + lang +
              '. Page : ' + JSON.stringify(paire[lang]) + ' / Modele : ' + JSON.stringify(attendu));
          }
        }
      }
    }
    if (constats.length) return '';
    return 'email (2 ancres), ' + liens.length + ' URLs de liens (2 listees), ' + appels.length +
      ' colonnes d appels et noteCoco identiques au modele dans les deux langues, page lue : ' + lue.origine + ' (sha256 ' + lue.empreinte + ')';
  });

  /* 15. disponibilite (at-agent-profile#165) : la decision Sidetone a ajoute
     un bloc #disponibilite dans #contact et aligne la puce .status-dispo du
     hero sur disponibilite.statut. Les deux sont rendus en paire l-fr / l-en,
     hydrates par js/model-pro-dispo.js et figes en HTML statique comme repli.
     Sans ce controle, une divergence du repli passerait inapercue des que le
     fetch echoue. Rien n'est compare de plus : situation, preavis et date de
     demarrage ne sont pas des champs du modele, ils restent sur demande. */
  verifier('pro_dispo', constats => {
    const lue = pagePro(constats);
    if (!lue) return '';
    const html = lue.html;
    const d = modele.disponibilite;
    if (!estObjet(d)) {
      constats.push('disponibilite absent du modele : la puce et le bloc de la page ne peuvent plus etre compares');
      return '';
    }
    const statut = html.match(/<span class="status-dispo">([\s\S]*?)<\/p>/);
    if (!statut) {
      constats.push('index.html : la puce .status-dispo du hero est introuvable, disponibilite.statut ne peut plus etre compare');
    } else {
      const paire = paireDe(statut[1]);
      for (const lang of LANGUES) {
        const attendu = netTexte(texteDe(d.statut, lang));
        if (attendu && netTexte(paire[lang]) !== attendu) {
          constats.push('index.html : la puce .status-dispo ne suit pas disponibilite.statut.' + lang +
            ' du modele. Page : ' + JSON.stringify(paire[lang]) + ' / Modele : ' + JSON.stringify(attendu));
        }
      }
    }
    const bloc = html.match(/<div class="contact-dispo" id="disponibilite">([\s\S]*?)<\/div>/);
    if (!bloc) {
      constats.push('index.html : le bloc #disponibilite est introuvable, disponibilite.texte ne peut plus etre compare');
    } else {
      const paire = paireDe(bloc[1]);
      for (const lang of LANGUES) {
        const attendu = netTexte(texteDe(d.texte, lang));
        if (attendu && netTexte(paire[lang]) !== attendu) {
          constats.push('index.html : le bloc #disponibilite ne suit pas disponibilite.texte.' + lang +
            ' du modele. Page : ' + JSON.stringify(paire[lang]) + ' / Modele : ' + JSON.stringify(attendu));
        }
      }
    }
    if (constats.length) return '';
    return 'puce .status-dispo et bloc #disponibilite identiques a disponibilite.statut et disponibilite.texte dans les deux langues, page lue : ' + lue.origine + ' (sha256 ' + lue.empreinte + ')';
  });}

/* La page que le dixieme controle compare au registre, et d ou elle vient.

   Elle est celle du depot, sauf quand le banc de mutants la lui fait entrer par
   l entree standard. Le banc est alors la seule source possible, et il ne dit
   pas un chemin : il passe les octets qu il vient d ecrire, avec leur empreinte
   sha256 dans MODEL_GATE_BANC. Le gate ne garde ces octets que si le jeton
   porte bien leur empreinte, donc un jeton ne peut pas nommer une page qu il ne
   decrit pas.

   Ce qui a change, et pourquoi. MODEL_GATE_PAGE portait un chemin, et le
   dixieme controle le suivait : n importe quel lanceur pouvait lui faire
   comparer une page trafiquee, et la ligne de succes la nommait sans que rien
   ne l interdise. Le controle devenait un tampon. Desormais aucune variable
   d environnement ne nomme de fichier : main() refuse MODEL_GATE_PAGE avec le
   code 2, et l en-tete du rapport nomme l origine et l empreinte de la page
   lue a chaque execution. Une page hors depot se lit donc dans la sortie, elle
   ne peut plus y passer inapercue. Un processus local qui rejoue le protocole
   du banc, jeton compris, reste possible : c est la limite de tout controle qui
   tourne sur la meme machine que celui qui l appelle, et l empreinte imprimee
   dit alors exactement quelle page a ete lue. */
const PAGE_DEPOT = 'index.html';
let pageLue = null;

function empreinteDe(tampon) {
  return createHash('sha256').update(tampon).digest('hex');
}

function lirePage() {
  if (pageLue) return pageLue;
  const jeton = process.env.MODEL_GATE_BANC || '';
  const refus = [];
  let tampon = null;
  let origine = 'depot';
  if (jeton) {
    /* Lire l entree standard devant un terminal attendrait la fin de la saisie,
       donc on refuse avant de lire. Les deux refus tombent dans les constats du
       dixieme controle : un jeton sans octets ne fabrique pas une page. */
    if (process.stdin.isTTY) {
      refus.push('MODEL_GATE_BANC est posee devant un terminal : aucune page n entre par l entree standard, donc le dixieme controle lit ' + PAGE_DEPOT);
    } else {
      const entree = fs.readFileSync(0);
      const empreinteEntree = empreinteDe(entree);
      if (!entree.length) {
        refus.push('MODEL_GATE_BANC est posee et l entree standard est vide : aucune page n a ete passee, donc le dixieme controle lit ' + PAGE_DEPOT);
      } else if (empreinteEntree !== jeton.toLowerCase()) {
        refus.push('MODEL_GATE_BANC (' + jeton + ') ne porte pas l empreinte sha256 des octets entres par l entree standard (' + empreinteEntree + ') : ces octets sont refuses, donc le dixieme controle lit ' + PAGE_DEPOT);
      } else {
        tampon = entree;
        origine = 'entree standard';
      }
    }
  }
  if (!tampon) {
    const chemin = path.resolve(RACINE, PAGE_DEPOT);
    tampon = fs.existsSync(chemin) ? fs.readFileSync(chemin) : null;
  }
  pageLue = { tampon, origine, empreinte: tampon ? empreinteDe(tampon) : null, refus };
  return pageLue;
}

/* Report: one line per control, its findings indented underneath, then the
   verdict. The exit code is the contract, the text is for the human. */
function inspecter(cheminModele) {
  const absolu = path.resolve(RACINE, cheminModele);
  console.log('model-gate : ' + absolu);
  /* L empreinte de la page lue est imprimee dans tous les rapports, verts comme
     rouges : un lecteur qui a la page du depot sous la main recompte l empreinte
     et sait si le dixieme controle a compare la bonne. C est ce qui rend une
     page hors depot visible au lieu de silencieuse. */
  const lue = lirePage();
  console.log('page : ' + lue.origine + (lue.empreinte ? ', sha256 ' + lue.empreinte : ', illisible'));
  for (const refus of lue.refus) console.error('model-gate : ' + refus);
  console.log('='.repeat(78));
  if (!fs.existsSync(absolu)) {
    console.log('KO   0  lecture : fichier introuvable ' + absolu);
    console.log('gate : ROUGE');
    return 1;
  }
  /* The read is inside the same try as the parse: a directory or an
     unreadable file used to escape as a stack trace with no report and no
     verdict, which is the opposite of a gate. */
  try {
    texte = fs.readFileSync(absolu, 'utf8');
    modele = JSON.parse(texte);
  } catch (erreur) {
    console.log('KO   1  lecture_du_modele : ' + erreur.message);
    console.log('gate : ROUGE');
    return 1;
  }
  /* A parsed value that is not an object is not a content model, whatever the
     JSON parser had to say: say it once instead of letting nine controls throw
     their own version of the same sentence. */
  if (!estObjet(modele)) {
    const nature = Array.isArray(modele) ? 'tableau' : modele === null ? 'null' : typeof modele;
    console.log('KO   1  lecture_du_modele : la racine du fichier est un ' + nature + ', un objet de modele est attendu');
    console.log('gate : ROUGE');
    return 1;
  }
  executerControles();
  let rouges = 0;
  for (const [i, resultat] of resultats.entries()) {
    const numero = String(i + 1).padStart(2, ' ');
    if (resultat.constats.length) {
      rouges += 1;
      console.log('KO  ' + numero + '  ' + resultat.nom);
      for (const constat of resultat.constats) console.log('      - ' + constat);
    } else {
      console.log('ok  ' + numero + '  ' + resultat.nom + ' : ' + resultat.resume);
    }
  }
  console.log('-'.repeat(78));
  console.log((resultats.length - rouges) + ' ok, ' + rouges + ' ko sur ' + resultats.length + ' controles');
  console.log('gate : ' + (rouges ? 'ROUGE, le modele est faux, voir les constats ci-dessus' : 'VERT, le modele tient'));
  return rouges ? 1 : 0;
}

/* Mutants: five real corruptions of the model, each one proved applied and
   read back from disk before any result is read, each one demanding a red gate
   with the message that names the fault. This is the part that keeps the gate
   honest: two mutation benches on this repository already failed silently, one
   because an exception was swallowed and nothing was mutated, the other
   because the file written was not the file read. */
const MUTANTS = [
  /* Les quatre mutants du registre de competences (#39) : le controle qui
     remplace le retrait des vingt-neuf infobulles doit savoir rougir, sinon il
     ne prouve rien sur les trois sections. */
  {
    nom: 'definition dupliquee dans le registre',
    appliquer: m => { m.competences.registre[2].definition = m.competences.registre[0].definition; },
    constat: m => 'registre[2] et registre[0] portent la meme definition : ' +
      (JSON.stringify(m.competences.registre[2].definition) === JSON.stringify(m.competences.registre[0].definition)),
    controle: 'registre_competences',
    marqueur: 'definition en double',
  },
  {
    nom: 'reference a une competence que le registre ne connait pas',
    appliquer: m => { m.projetsOpenSource.entrees[0].competences.push('cle-fantome'); },
    constat: m => 'projetsOpenSource.entrees[0].competences = ' + JSON.stringify(m.projetsOpenSource.entrees[0].competences),
    controle: 'registre_competences',
    marqueur: 'cle-fantome',
  },
  {
    nom: 'definition du registre qui ne suit plus l infobulle de la page',
    appliquer: m => { m.competences.registre[0].definition.fr = m.competences.registre[0].definition.fr + ' (variante)'; },
    constat: m => 'registre[0].definition.fr finit par : ' + JSON.stringify(m.competences.registre[0].definition.fr.slice(-12)),
    controle: 'registre_competences',
    marqueur: 'ne dit pas ce que dit le registre',
  },
  {
    nom: 'libelle d une etiquette qui ne suit plus le registre',
    appliquer: m => { m.competences.entrees[0].tags[0].label.fr = 'AWS ' + m.competences.entrees[0].tags[0].label.fr; },
    constat: m => 'tags[0].label.fr = ' + JSON.stringify(m.competences.entrees[0].tags[0].label.fr),
    controle: 'registre_competences',
    marqueur: 'deux libelles pour une competence',
  },
  {
    nom: 'competence du registre que personne n affiche',
    appliquer: m => { m.competences.registre.push({ cle: 'competence-orpheline', libelle: { fr: 'orpheline', en: 'orphan' }, definition: null }); },
    constat: m => 'registre = ' + m.competences.registre.length + ' entrees, la derniere : ' +
      m.competences.registre[m.competences.registre.length - 1].cle,
    controle: 'registre_competences',
    marqueur: 'competence jamais citee : competence-orpheline',
  },
  {
    nom: "paire fr/en vide d'un cote",
    appliquer: m => { m.hero.titre.en = ''; },
    constat: m => 'hero.titre.en = ' + JSON.stringify(m.hero.titre.en),
    controle: 'paires_fr_en',
    marqueur: 'hero.titre.en',
  },
  {
    nom: 'ponctuation interdite glissee dans un texte',
    appliquer: m => { m.hero.intro.fr = m.hero.intro.fr + ' ' + String.fromCodePoint(0x2013) + ' suite du texte'; },
    constat: m => 'hero.intro.fr porte U+2013 : ' + m.hero.intro.fr.includes(String.fromCodePoint(0x2013)),
    controle: 'ponctuation_interdite',
    marqueur: 'U+2013',
  },
  {
    nom: 'chemin de meta.sources[].chemin inexistant',
    appliquer: m => { m.meta.sources[0].chemin = 'docs/index-introuvable.md'; },
    constat: m => 'meta.sources[0].chemin = ' + JSON.stringify(m.meta.sources[0].chemin),
    controle: 'sources_existent',
    marqueur: 'docs/index-introuvable.md',
  },
  {
    nom: 'compteur annonce faux',
    appliquer: m => { m.projetsOpenSource.total = 20; },
    constat: m => 'projetsOpenSource.total = ' + JSON.stringify(m.projetsOpenSource.total),
    controle: 'compteurs_annonces',
    marqueur: 'projetsOpenSource.total annonce 20',
  },
  {
    nom: 'id cite par todoHumain inexistant',
    appliquer: m => { m.todoHumain[0].ids = ['fantome-inexistant']; },
    constat: m => 'todoHumain[0].ids = ' + JSON.stringify(m.todoHumain[0].ids),
    controle: 'todoHumain_renvois',
    marqueur: 'fantome-inexistant',
  },
  /* The four below are not on the ticket list. They are here because a control
     nobody has seen fail is a control nobody should trust: the remaining four
     checks get their mutant too. */
  {
    nom: 'cle racine absente',
    appliquer: m => { delete m.citation; },
    constat: m => 'citation presente : ' + ('citation' in m),
    controle: 'json_et_cles_racine',
    marqueur: 'cle racine absente : citation',
  },
  /* One mutant per counter the model declares in meta.compteurs, in the
     direction the card names: an entry added for the proofs and the
     experiences, an entry removed for the trainings and the contact links. The
     expected message is built from the reference model when the bench runs,
     never typed here: a figure written in this file would be the second source
     of truth these counters were moved out of, and it would pass on the day
     somebody edits the model to match it. */
  {
    nom: 'compteur des preuves, une preuve de plus dans le modele',
    appliquer: m => {
      const copie = structuredClone(m.preuves[0]);
      copie.id = 'preuve-ajoutee-par-le-mutant';
      m.preuves.push(copie);
    },
    constat: m => 'preuves = ' + m.preuves.length,
    controle: 'compteurs_declares',
    marqueur: m => 'compteur meta.compteurs.preuves annonce ' + m.meta.compteurs.preuves + ', preuves en contient ' + (m.preuves.length + 1),
  },
  {
    nom: 'correspondanceBlocs vers un fichier absent',
    appliquer: m => { m.meta.correspondanceBlocs.hero.push('index-absent.html[.retro-header]'); },
    constat: m => 'meta.correspondanceBlocs.hero = ' + JSON.stringify(m.meta.correspondanceBlocs.hero),
    controle: 'correspondance_blocs',
    marqueur: 'index-absent.html',
  },
  {
    nom: 'copieDepuis menteur, la copie francaise diverge',
    appliquer: m => { m.contact.readingCheck.en = m.contact.readingCheck.en + ' (variante)'; },
    constat: m => 'contact.readingCheck.en ne copie plus fr : ' + (m.contact.readingCheck.en !== m.contact.readingCheck.fr),
    controle: 'copieDepuis_todoHumain',
    marqueur: 'contact.readingCheck',
  },
  /* The ten below close the holes an independent review found by walking
     around the controls instead of through them: every one of them is an
     absence that used to pass, which the five original mutants could not
     reveal because they were chosen to fall on a control that reads them. */
  {
    nom: 'meta.sources vide, le modele ne cite plus aucune source',
    appliquer: m => { m.meta.sources = []; },
    constat: m => 'meta.sources = ' + JSON.stringify(m.meta.sources),
    controle: 'sources_existent',
    marqueur: 'ne cite plus aucune source',
  },
  {
    nom: 'source sans usage, elle ne dit plus a quoi elle sert',
    appliquer: m => { delete m.meta.sources[0].usage; },
    constat: m => 'meta.sources[0] porte un usage : ' + ('usage' in m.meta.sources[0]),
    controle: 'sources_existent',
    marqueur: '.usage.fr et .usage.en',
  },
  {
    nom: 'paire remplacee par une chaine',
    appliquer: m => { m.hero.titre = 'Architecte cloud senior'; },
    constat: m => 'hero.titre = ' + JSON.stringify(m.hero.titre),
    controle: 'paires_fr_en',
    marqueur: 'chemin scalaire non declare : modele.hero.titre',
  },
  {
    nom: 'langue en trop dans une paire',
    appliquer: m => { m.hero.titre.de = 'Senior Cloud Architekt'; },
    constat: m => 'hero.titre = ' + JSON.stringify(m.hero.titre),
    controle: 'paires_fr_en',
    marqueur: 'paire incomplete modele.hero.titre',
  },
  {
    nom: 'meta.langues avec une langue de trop',
    appliquer: m => { m.meta.langues.push('de'); },
    constat: m => 'meta.langues = ' + JSON.stringify(m.meta.langues),
    controle: 'paires_fr_en',
    marqueur: 'meta.langues = ["fr","en","de"]',
  },
  {
    nom: 'paire supprimee entierement',
    appliquer: m => { delete m.hero.titre; },
    constat: m => 'hero porte une cle titre : ' + ('titre' in m.hero),
    controle: 'paires_fr_en',
    marqueur: 'plancher du bloc hero',
  },
  {
    nom: 'etiquette remplacee par null, la lecture nomme le champ',
    appliquer: m => { m.competences.entrees[0].tags[0] = null; },
    constat: m => 'competences.entrees[0].tags[0] = ' + JSON.stringify(m.competences.entrees[0].tags[0]),
    controle: 'compteurs_annonces',
    marqueur: 'tags[0] : null au lieu d une etiquette',
  },
  /* One mutant per family of wrong shape, because the previous version of this
     check admitted a scalar on its key name alone: an object where a string
     belonged, a number where a boolean belonged, a pair where a scalar
     belonged. Each one must be named by its path, not merely counted by a
     floor. */
  {
    nom: 'objet vers chaine (imageEntete)',
    appliquer: m => { m.projetsOpenSource.entrees[3].imageEntete = 'img/projects/bc250-gateway.svg'; },
    constat: m => 'imageEntete de l entree 3 = ' + JSON.stringify(m.projetsOpenSource.entrees[3].imageEntete).slice(0, 60),
    controle: 'paires_fr_en',
    marqueur: 'forme inattendue a modele.projetsOpenSource.entrees[3].imageEntete',
  },
  {
    nom: 'tableau vers chaine (source)',
    appliquer: m => { m.hero.langues[0].source = 'index.md#About me'; },
    constat: m => 'hero.langues[0].source = ' + JSON.stringify(m.hero.langues[0].source),
    controle: 'paires_fr_en',
    marqueur: 'chemin scalaire non declare : modele.hero.langues[0].source',
  },
  {
    nom: 'nombre vers chaine (hauteur)',
    appliquer: m => { m.projetsOpenSource.entrees[3].imageEntete.hauteur = 'onze'; },
    constat: m => 'imageEntete.hauteur = ' + JSON.stringify(m.projetsOpenSource.entrees[3].imageEntete.hauteur),
    controle: 'paires_fr_en',
    marqueur: 'imageEntete.hauteur : string observe, number attendu',
  },
  {
    nom: 'paire vers chaine (tip), le chemin est nomme et pas le plancher',
    appliquer: m => { m.competences.entrees[0].tags[0].tip = 'IAM dans les landing zones'; },
    constat: m => 'tags[0].tip = ' + JSON.stringify(m.competences.entrees[0].tags[0].tip),
    controle: 'paires_fr_en',
    marqueur: 'tags[0].tip : string observe, null attendu',
  },
  {
    nom: 'paire vers chaine (sources[0].version), le chemin est nomme',
    appliquer: m => { m.meta.sources[0].version = '2026-12-12'; },
    constat: m => 'meta.sources[0].version = ' + JSON.stringify(m.meta.sources[0].version),
    controle: 'paires_fr_en',
    marqueur: 'chemin scalaire non declare : modele.meta.sources[0].version',
  },
  {
    nom: 'nombre sur une paire connue (hero.titre = 42)',
    appliquer: m => { m.hero.titre = 42; },
    constat: m => 'hero.titre = ' + JSON.stringify(m.hero.titre),
    controle: 'paires_fr_en',
    marqueur: 'chemin scalaire non declare : modele.hero.titre = 42',
  },
  /* The four below are the other direction of SCALAIRES: a field deleted, an
     object emptied, and a pair laid on a path where a scalar is declared. Each
     must name the path, and the third one needs the occurrence count, not just
     the presence. */
  {
    nom: 'scalaire supprime (contact.email)',
    appliquer: m => { delete m.contact.email; },
    constat: m => 'contact.email present : ' + ('email' in m.contact),
    controle: 'paires_fr_en',
    marqueur: 'chemin declare muet : contact.email',
  },
  {
    nom: 'paire posee sur un chemin declare scalaire (meta.sources[0].chemin)',
    appliquer: m => { m.meta.sources[0].chemin = { fr: 'index.md', en: 'index.md' }; },
    constat: m => 'meta.sources[0].chemin = ' + JSON.stringify(m.meta.sources[0].chemin),
    controle: 'paires_fr_en',
    marqueur: 'chemin declare incomplet : meta.sources[].chemin vu 3 fois, 4 attendues',
  },
  {
    nom: 'paire posee sur meta.version',
    appliquer: m => { m.meta.version = { fr: '1.1.0', en: '1.1.0' }; },
    constat: m => 'meta.version = ' + JSON.stringify(m.meta.version),
    controle: 'paires_fr_en',
    marqueur: 'chemin declare muet : meta.version',
  },
  {
    nom: 'un seul liens retire sur dix-neuf entrees (occurrences)',
    appliquer: m => { delete m.projetsOpenSource.entrees[0].liens; },
    constat: m => 'entree 0 porte des liens : ' + ('liens' in m.projetsOpenSource.entrees[0]),
    controle: 'paires_fr_en',
    marqueur: 'chemin declare incomplet : projetsOpenSource.entrees[].liens.github vu 18 fois, 19 attendues',
  },
  {
    nom: 'objet vide en tableau (hero.handshake)',
    appliquer: m => { m.hero.handshake = []; },
    constat: m => 'hero.handshake = ' + JSON.stringify(m.hero.handshake),
    controle: 'paires_fr_en',
    marqueur: 'chemin declare muet : hero.handshake.agent',
  },
  {
    nom: 'compteur des experiences, une experience de plus dans le modele',
    appliquer: m => {
      const copie = structuredClone(m.parcours.experiences[0]);
      copie.id = 'experience-ajoutee-par-le-mutant';
      m.parcours.experiences.push(copie);
    },
    constat: m => 'parcours.experiences = ' + m.parcours.experiences.length,
    controle: 'compteurs_declares',
    marqueur: m => 'compteur meta.compteurs.experiences annonce ' + m.meta.compteurs.experiences + ', parcours.experiences en contient ' + (m.parcours.experiences.length + 1),
  },
  {
    nom: 'compteur des formations, une formation en moins',
    appliquer: m => { m.parcours.formation.pop(); },
    constat: m => 'parcours.formation = ' + m.parcours.formation.length,
    controle: 'compteurs_declares',
    marqueur: m => 'compteur meta.compteurs.formations annonce ' + m.meta.compteurs.formations + ', parcours.formation en contient ' + (m.parcours.formation.length - 1),
  },
  {
    nom: 'compteur des liens de contact, un lien en moins',
    appliquer: m => { m.contact.liens.pop(); },
    constat: m => 'contact.liens = ' + m.contact.liens.length,
    controle: 'compteurs_declares',
    marqueur: m => 'compteur meta.compteurs.liensContact annonce ' + m.meta.compteurs.liensContact + ', contact.liens en contient ' + (m.contact.liens.length - 1),
  },
  /* Les deux figures que la carte #39 ajoute a meta.compteurs, une par forme :
     la longueur d une liste, et la seule figure derivee du bloc. */
  {
    nom: 'compteur du registre, une competence de plus',
    appliquer: m => {
      m.competences.registre.push({
        cle: 'competence-ajoutee-par-le-mutant',
        libelle: { fr: 'Competence ajoutee par le mutant', en: 'Skill added by the mutant' },
        definition: null,
      });
    },
    constat: m => 'competences.registre = ' + m.competences.registre.length,
    controle: 'compteurs_declares',
    marqueur: m => 'compteur meta.compteurs.registre annonce ' + m.meta.compteurs.registre + ', competences.registre en contient ' + (m.competences.registre.length + 1),
  },
  {
    nom: 'compteur du registre sans definition, une definition retiree',
    /* at-agent-profile#166 : toutes les definitions sont publiees (compteur a 0).
       Le mutant retire une definition sans toucher au compteur : le controle 6
       doit voir l ecart entre le 0 annonce et la lecture derivee. */
    appliquer: m => {
      m.competences.registre[0].definition = null;
    },
    constat: m => 'competences.registre sans definition = ' + m.competences.registre.filter(e => e.definition === null).length,
    controle: 'compteurs_declares',
    marqueur: m => 'compteur meta.compteurs.registreSansDefinition annonce ' + m.meta.compteurs.registreSansDefinition + ', la lecture derivee de ce gate en trouve ' + (m.competences.registre.filter(e => e.definition === null).length + 1),
  },
  {
    nom: 'une deuxieme infobulle dans une puce qui en porte deja une',
    page: html => html.replace(
      '<li class="tag tag-tip" data-skill="lambda"><span class="tag-name">Lambda</span><span class="tag-tip-text">',
      '<li class="tag tag-tip" data-skill="lambda"><span class="tag-name">Lambda</span><span class="tag-tip-text"><span class="l-fr" lang="fr">Lambda : une phrase inventee par le mutant.</span><span class="l-en" lang="en">Lambda: a sentence invented by the mutant.</span></span><span class="tag-tip-text">'),
    constatPage: html => (html.match(/class="tag-tip-text"/g) || []).length + ' elements .tag-tip-text',
    controle: 'registre_competences',
    marqueur: 'porte 2 infobulles',
  },
  {
    nom: 'une puce retiree et une autre doublee, le meme total',
    /* at-agent-profile#166 : les puces ec2 et nat portent desormais leur infobulle
       (class tag tag-tip, tag-name, tag-tip-text). Le scenario vise la puce entiere
       pour garder son intention : retirer une puce et en doubler une autre a effectif
       constant, ce que le seul compte total ne peut pas voir. */
    page: html => {
      const ec2 = html.match(/<li class="tag tag-tip" data-skill="ec2">[\s\S]*?<\/li>/);
      const nat = html.match(/<li class="tag tag-tip" data-skill="nat">[\s\S]*?<\/li>/);
      if (!ec2 || !nat) { return html; }
      return html.replace(ec2[0], '').replace(nat[0], nat[0] + nat[0]);
    },
    constatPage: html => (html.match(/data-skill="nat"/g) || []).length + ' puces nat, ' +
      (html.match(/data-skill="ec2"/g) || []).length + ' puces ec2, ' +
      (html.match(/data-skill="/g) || []).length + ' puces nommees',
    controle: 'registre_competences',
    marqueur: 'la cle nat est citee 1 fois dans competences.entrees[].tags et 2 fois dans #domaines',
  },
  {
    nom: 'l infobulle d une cle citee deux fois deplacee sur la puce soeur',
    page: html => {
      const debut = html.indexOf('<li class="tag tag-tip" data-skill="iam">');
      const fin = html.indexOf('</li>', debut);
      const premier = html.slice(debut, fin);
      const debutBulle = premier.indexOf('<span class="tag-tip-text">');
      const bulle = premier.slice(debutBulle);
      return html
        .replace(premier, premier.slice(0, debutBulle))
        .replace('<li class="tag" data-skill="iam">IAM</li>',
          '<li class="tag" data-skill="iam">IAM' + bulle + '</li>');
    },
    /* Le constat lit le contenu de la premiere puce iam, pas sa classe : la
       mutation laisse la classe tag-tip en place, elle ne retire que le
       texte de l infobulle, et seule une lecture du contenu voit la
       difference. */
    constatPage: html => {
      const debut = html.indexOf('<li class="tag tag-tip" data-skill="iam">');
      const fin = html.indexOf('</li>', debut);
      return 'infobulle dans la premiere puce iam : ' + html.slice(debut, fin).includes('tag-tip-text');
    },
    controle: 'registre_competences',
    marqueur: 'l infobulle de iam est sur la puce de la place',
  },
  /* Les mutants des controles Pro d'hydratation (at-agent-profile#159) : les
     controles qui comparent index.html au modele doivent savoir rougir, sinon
     ils ne prouvent rien sur hero, missions, fitCheck et contact. */
  {
    nom: 'hero.titre du modele modifie',
    appliquer: m => { m.hero.titre.fr = 'Titre mute par le mutant'; },
    constat: m => 'hero.titre.fr = ' + JSON.stringify(m.hero.titre.fr),
    controle: 'pro_hero',
    marqueur: 'hero.titre.fr',
  },
  {
    nom: 'une description de mission changee dans la page',
    page: html => html.replace(
      'Plus de 10 revues en EMEA, avec des constats de sécurité',
      'Plus de 10 revues en EMEA, des constats mutés par le mutant'),
    constatPage: html => 'description mutee presente : ' + html.includes('constats mutés par le mutant'),
    controle: 'pro_missions',
    marqueur: 'missions[0]',
  },
  {
    nom: 'un point fitCheck du modele modifie',
    appliquer: m => { m.fitCheck[0].points.fr[0] = 'Point mute par le mutant.'; },
    constat: m => 'fitCheck[0].points.fr[0] = ' + JSON.stringify(m.fitCheck[0].points.fr[0]),
    controle: 'pro_fitcheck',
    marqueur: 'fitCheck[fort].points.fr[0]',
  },
  {
    nom: 'contact.email du modele modifie',
    appliquer: m => { m.contact.email = 'mutant@example.invalid'; },
    constat: m => 'contact.email = ' + JSON.stringify(m.contact.email),
    controle: 'pro_contact',
    marqueur: 'contact.email',
  },
  {
    nom: 'disponibilite.statut.fr du modele modifie',
    appliquer: m => { m.disponibilite.statut.fr = 'mutant sur demande'; },
    constat: m => 'disponibilite.statut.fr = ' + JSON.stringify(m.disponibilite.statut.fr),
    controle: 'pro_dispo',
    marqueur: 'disponibilite.statut.fr',
  },
  {
    nom: 'disponibilite.texte.en du modele modifie',
    appliquer: m => { m.disponibilite.texte.en = 'A sentence invented by the mutant.'; },
    constat: m => 'disponibilite.texte.en = ' + JSON.stringify(m.disponibilite.texte.en),
    controle: 'pro_dispo',
    marqueur: 'disponibilite.texte.en',
  },];

/* The command line is a control too: a flag nobody knows must not silently
   mean "check the healthy model", and a directory must give a report rather
   than a stack trace. These three cases are run by --mutants, so the bench
   proves the command line as well as the controls. */
const ARGUMENTS = [
  { nom: 'argument inconnu refuse', args: ['--inexistant'], code: 2, marqueur: 'argument inconnu --inexistant' },
  { nom: 'deux chemins refuses', args: ['data/content-model.json', 'data/content-model.json'], code: 2, marqueur: 'un seul chemin a la fois' },
  { nom: 'dossier en argument, rapport au lieu d une trace', args: ['.'], code: 1, marqueur: 'lecture_du_modele' },
  { nom: 'mutants avec un chemin refuses', args: ['--mutants', 'data/content-model.json'], code: 2, marqueur: 'ne prend pas de chemin' },
  /* Le trou que cette carte ferme, eprouve comme les autres garde-fous : une
     variable d environnement qui designe une page ne peut plus faire lire autre
     chose que la page du depot, pas meme la page du depot elle-meme. */
  { nom: 'variable d environnement qui designe une page, refusee', args: [], env: { MODEL_GATE_PAGE: 'index.html' }, code: 2, marqueur: 'MODEL_GATE_PAGE ne designe plus de page' },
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

/* L environnement des enfants du banc. MODEL_GATE_PAGE en est retiree : le banc
   ne s en sert plus, et une valeur qui trainerait dans le shell du lanceur
   ferait repondre code 2 a tous les enfants, donc tuerait les mutants sur un
   motif qui ne les concerne pas et ferait passer un banc casse pour un banc
   vert. */
function envSansPage(base) {
  const env = Object.assign({}, base);
  delete env.MODEL_GATE_PAGE;
  delete env.MODEL_GATE_BANC;
  return env;
}

function lancerArguments() {
  return ARGUMENTS.map(cas => {
    const env = Object.assign(envSansPage(process.env), cas.env || {});
    const enfant = spawnSync(process.execPath, [ICI, ...cas.args], { encoding: 'utf8', cwd: RACINE, env });
    const sortie = (enfant.stdout || '') + (enfant.stderr || '');
    const ok = enfant.status === cas.code && sortie.includes(cas.marqueur);
    return { nom: cas.nom, attendu: cas.code, code: enfant.status, marqueur: cas.marqueur, ok };
  });
}

function lancerMutants() {
  const base = JSON.parse(fs.readFileSync(path.resolve(RACINE, MODELE), 'utf8'));
  const dossier = fs.mkdtempSync(path.join(os.tmpdir(), 'model-gate-mutants-'));
  const bilan = [];
  try {
    MUTANTS.forEach((mutant, i) => {
      const copie = structuredClone(base);
      const constats = [];
      /* A marqueur is a string, or a function of the reference model: the
         mutants of the four declared counters expect a message that carries the
         figures of the model, and typing those figures here would put back the
         second source of truth the counters left the gate to escape. */
      const marqueur = typeof mutant.marqueur === 'function' ? mutant.marqueur(base) : mutant.marqueur;
      /* A mutant whose mutation cannot even be applied is a survivor, not a
         crash: the bench exists to report, and a stack trace would hide the
         nineteen other answers. The repository already lost a mutation bench
         to an exception that was swallowed; this one reports it. */
      /* Deux familles de mutants : ceux qui cassent le modele, et ceux qui
         cassent la page que le dixieme controle lui compare. Un mutant de page
         ecrit son html dans le dossier temporaire, le relit depuis le disque, et
         passe ces octets la sur l entree standard avec leur empreinte sha256
         dans MODEL_GATE_BANC. La page du depot n est donc jamais touchee, et le
         gate n a plus de chemin a suivre : il garde les octets entres parce que
         le jeton porte leur empreinte, ou il lit la page du depot. */
      const surLaPage = typeof mutant.page === 'function';
      const fichierPage = surLaPage ? path.join(dossier, 'mutant-' + (i + 1) + '.html') : null;
      let tamponPage = null;
      let avant = '';
      let apres = '';
      try {
        if (surLaPage) {
          const html = fs.readFileSync(path.resolve(RACINE, 'index.html'), 'utf8');
          avant = mutant.constatPage(html);
          fs.writeFileSync(fichierPage, mutant.page(html), 'utf8');
          tamponPage = fs.readFileSync(fichierPage);
          apres = mutant.constatPage(tamponPage.toString('utf8'));
        } else {
          mutant.appliquer(copie);
          avant = mutant.constat(base);
          apres = mutant.constat(copie);
        }
      } catch (erreur) {
        apres = avant;
        constats.push('mutation impossible : ' + erreur.message);
      }
      if (!constats.length && avant === apres) {
        constats.push("mutation sans effet : la valeur avant et apres est identique (" + avant + ")");
      }
      const fichier = path.join(dossier, 'mutant-' + (i + 1) + '.json');
      fs.writeFileSync(fichier, JSON.stringify(copie, null, 2) + String.fromCharCode(10), 'utf8');
      /* The proof, and the trap the repository already fell into: the file on
         disk is read back, so a gate run on this path cannot be reading the
         healthy model, or the healthy page, by accident. */
      const relu = JSON.parse(fs.readFileSync(fichier, 'utf8'));
      const preuve = surLaPage ? mutant.constatPage(fs.readFileSync(fichierPage, 'utf8')) : mutant.constat(relu);
      if (preuve !== apres) {
        constats.push('mutation non relue : le fichier ecrit ne porte pas la mutation, relu = ' + preuve);
      }
      const jeton = tamponPage ? empreinteDe(tamponPage) : '';
      const env = envSansPage(process.env);
      if (jeton) env.MODEL_GATE_BANC = jeton;
      const enfant = spawnSync(process.execPath, [ICI, fichier], {
        encoding: 'utf8', env, input: tamponPage || undefined,
      });
      const sortie = (enfant.stdout || '') + (enfant.stderr || '');
      /* Le banc verifie ce que le gate dit avoir lu. Sans cette ligne, une
         entree standard qui ne partirait pas laisserait l enfant comparer la
         page du depot : le mutant serait declare survivant, ou tue par un autre
         controle, sans que personne ne voie que la page n a jamais voyage. */
      const empreinteLue = (sortie.match(/sha256 ([0-9a-f]{64})/) || [])[1] || null;
      if (jeton && empreinteLue !== jeton) {
        constats.push('le gate n a pas lu la page du banc : empreinte ' + empreinteLue + ' au lieu de ' + jeton);
      }
      const bloc = blocKo(sortie, mutant.controle);
      if (enfant.status !== 1) {
        constats.push('gate vert sur un modele casse : code de sortie ' + enfant.status + ' au lieu de 1');
      }
      if (!bloc) {
        constats.push('le gate ne signale pas le controle ' + mutant.controle + ' en echec');
      } else if (!bloc.includes(marqueur)) {
        constats.push('le gate signale ' + mutant.controle + " mais sans nommer le defaut attendu " + marqueur);
      }
      bilan.push({ nom: mutant.nom, preuve, bloc, constats, fichier });
    });
  } finally {
    fs.rmSync(dossier, { recursive: true, force: true });
  }

  console.log('Banc de mutants : ' + path.resolve(RACINE, MODELE) + ', ' + MUTANTS.length + ' mutants');
  /* The two figures a reader would trust are printed from the tables
     themselves, never from a comment that could drift from them. */
  console.log('Tables : SCALAIRES ' + SCALAIRES.length + ' chemins, PAIRES_PAR_BLOC ' + Object.keys(PAIRES_PAR_BLOC).length + ' blocs, MUTANTS ' + MUTANTS.length);
  console.log('='.repeat(78));
  const argumentsRatees = lancerArguments().filter(cas => !cas.ok);
  const argumentsBilan = ARGUMENTS.length - argumentsRatees.length;
  console.log('');
  console.log('[arguments] ' + argumentsBilan + '/' + ARGUMENTS.length + ' garde-fous de ligne de commande tiennent');
  for (const cas of argumentsRatees) {
    console.log('    - ' + cas.nom + ' : code ' + cas.code + ' au lieu de ' + cas.attendu + ', marqueur ' + cas.marqueur + ' absent');
  }
  let tues = 0;
  for (const [i, resultat] of bilan.entries()) {
    const code = resultat.constats.length ? 'MUTANT SURVIVANT' : 'mutant tue';
    console.log('');
    console.log('[' + (i + 1) + '/' + MUTANTS.length + '] ' + resultat.nom + ' : ' + code);
    console.log('    mutation appliquee : ' + resultat.preuve);
    console.log('    fichier mute       : ' + resultat.fichier + ', relu depuis le disque');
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
  console.log(argumentsBilan + '/' + ARGUMENTS.length + ' garde-fous d arguments, ' + tues + ' mutants tues sur ' + MUTANTS.length + ', ' + survivants + ' survivant(s)');
  console.log('banc : ' + (survivants || argumentsRatees.length ? "ROUGE, le gate ne prouve pas ce qu'il annonce" : 'VERT, chaque controle sait echouer'));
  return survivants || argumentsRatees.length ? 1 : 0;
}

/* The command line is part of the contract. An unknown flag used to be read as
   "check the healthy model", so a mis-spelled command in a CI would have been
   green without proving anything: it is refused with exit 2. A relative path is
   resolved against the repository root, never against the current directory. */
function main() {
  /* Aucune variable d environnement ne designe de page. MODEL_GATE_PAGE le
     faisait, et le dixieme controle suivait ce chemin : un lanceur pouvait lui
     faire comparer une page trafiquee sans que rien ne l interdise. Le refus est
     un code 2, celui de l invocation fautive, et il nomme la variable : un gate
     rouge sur un modele sain serait ambigu, une invocation refusee ne l est pas. */
  if (process.env.MODEL_GATE_PAGE) {
    console.error('model-gate : MODEL_GATE_PAGE ne designe plus de page (' + process.env.MODEL_GATE_PAGE + '), elle est ignoree');
    console.error('model-gate : la page lue est ' + PAGE_DEPOT + ', sauf les octets que --mutants passe par l entree standard avec leur empreinte sha256');
    console.error('usage : node tests/model-gate.mjs [chemin, depuis la racine du depot] | --mutants');
    return 2;
  }
  const demandes = process.argv.slice(2);
  const inconnus = demandes.filter(argument => argument.startsWith('--') && argument !== '--mutants');
  const chemins = demandes.filter(argument => !argument.startsWith('--'));
  const mutants = demandes.includes('--mutants');
  if (inconnus.length || chemins.length > 1 || (mutants && chemins.length)) {
    if (inconnus.length) console.error('model-gate : argument inconnu ' + inconnus.join(', '));
    if (chemins.length > 1) console.error('model-gate : un seul chemin a la fois, ' + chemins.length + ' recus (' + chemins.join(', ') + ')');
    if (mutants && chemins.length) console.error('model-gate : --mutants ne prend pas de chemin, il attaque le modele du depot');
    console.error('usage : node tests/model-gate.mjs [chemin, depuis la racine du depot] | --mutants');
    return 2;
  }
  if (mutants) return lancerMutants();
  return inspecter(chemins[0] || MODELE);
}

process.exitCode = main();
