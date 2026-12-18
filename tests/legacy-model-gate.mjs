#!/usr/bin/env node
/* Legacy model gate (at-agent-profile#153): the retro page /legacy/ reads its
   metier content from data/content-model.json at runtime (js/model-content.js),
   and its static markup is the no-JavaScript fallback of that hydration. This
   gate keeps the fallback honest: it reads the model and legacy/index.html,
   compares every hydrated block in both language layers, prints one line per
   block, and exits 1 when the static page has drifted from the model.

       node tests/legacy-model-gate.mjs

   Exit codes: 0 the fallback matches the model, 1 it has drifted (the line
   names the block and the field), 2 the invocation is wrong. No network, no
   browser, no fixture, nothing written: the model and the page are the inputs
   and the report is the output, like tests/model-gate.mjs, which keeps
   checking the Pro page (index.html) against the same model.

   What is compared, block by block, in the #lang-en layer and the #lang-fr
   layer: the header (hero.nom, hero.titre + hero.localisation, lede =
   hero.positionnement), the figures strip (preuves[], chiffre / libelle /
   periode), the missions table (missions[]), the three selected work cases
   (projetsPhares[], paragraph recomposed as role + resultat), the
   certifications grid (certifications[], name, verification URL, period
   composed as debut - fin, vendor edge, count in the section title), the
   career timeline and the education list (parcours), the skills list
   (competences, in the order the domaines[] block declares: category name,
   category infobulles, and per tag the label, data-skill and infobulles),
   the fit matrix (fitCheck[]), the availability note (disponibilite.texte)
   and the contact box (contact: email, liens, chatDirect, noteCoco around
   its button, appels columns).

   What is deliberately not compared: the chrome of the Windows XP skin
   (window titles, toolbars, menus, tabs, desktop shortcuts, trash, About
   box) is presentation, not content; the intro paragraph under the lede
   stays static because the model does not carry its full text (hero.intro
   stops earlier and hero.objectif has no French version, see todoHumain);
   the JSON-LD block and the meta tags of the head are search-engine
   metadata, derived from the same facts, and no runtime script rewrites
   them. The projects window is not compared here either: js/projects-explorer.js
   already renders it at runtime from data/projects.json, the source the
   model itself declares for that block (meta.sources). */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ICI = fileURLToPath(import.meta.url);
const RACINE = path.resolve(path.dirname(ICI), '..');

if (process.argv.length > 2) {
  console.error('usage: node tests/legacy-model-gate.mjs (no argument)');
  process.exit(2);
}

const modele = JSON.parse(fs.readFileSync(path.join(RACINE, 'data', 'content-model.json'), 'utf8'));
const page = fs.readFileSync(path.join(RACINE, 'legacy', 'index.html'), 'utf8');

const resultats = [];
const verifier = (nom, controle) => {
  let constats = [];
  try {
    constats = controle() || [];
  } catch (erreur) {
    constats = ['exception pendant le controle : ' + erreur.message];
  }
  resultats.push({ nom, constats });
};

/* ---------------------------------------------------------------- lecture */

const decoder = texte => String(texte)
  .replace(/&#(\d+);/g, (m, n) => String.fromCodePoint(Number(n)))
  .replace(/&#x([0-9a-fA-F]+);/g, (m, n) => String.fromCodePoint(parseInt(n, 16)))
  .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"')
  .replace(/&#39;/g, "'").replace(/&apos;/g, "'").replace(/&amp;/g, '&');

const depouiller = texte => decoder(String(texte).replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim();

const iEn = page.indexOf('<div class="lang" lang="en" id="lang-en">');
const iFr = page.indexOf('<div class="lang" lang="fr" id="lang-fr"');
if (iEn < 0 || iFr < 0 || iFr <= iEn) {
  console.error('legacy/index.html : les deux couches de langue #lang-en et #lang-fr sont introuvables');
  process.exit(1);
}
const COUCHES = [
  { lang: 'en', html: page.slice(iEn, iFr) },
  { lang: 'fr', html: page.slice(iFr) },
];

/* The text a model pair carries in one language; a missing language is a
   finding waiting to happen, so the caller compares against '' and fails. */
const texte = (paire, lang) => {
  if (paire == null) { return ''; }
  if (typeof paire === 'string' || typeof paire === 'number') { return String(paire); }
  if (Array.isArray(paire) || typeof paire !== 'object') { return ''; }
  const v = paire[lang];
  if (v == null || v === '') { return ''; }
  return Array.isArray(v) ? v.join(' ') : String(v);
};

const listeDe = (paire, lang) => {
  if (!paire || typeof paire !== 'object' || Array.isArray(paire)) { return null; }
  const v = paire[lang];
  return Array.isArray(v) ? v.map(String) : null;
};

const egal = (a, b) => depouiller(a) === depouiller(b);

const extraire = (html, motif, drapeaux = 'g') => [...html.matchAll(new RegExp(motif, drapeaux))];

/* Attribut d'une balise : data-tip-fr="..." dans le fragment d attributs. */
const attr = (fragment, nom) => {
  const m = fragment.match(new RegExp(nom + '="([^"]*)"'));
  return m ? decoder(m[1]) : null;
};

/* ------------------------------------------------------------- controles */

verifier('hero (nom, titre + localisation, chapeau)', () => {
  const constats = [];
  const h = modele.hero;
  for (const { lang, html } of COUCHES) {
    const h1 = html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/);
    const sub = html.match(/<p class="retro-sub">([\s\S]*?)<\/p>/);
    const lede = html.match(/<p class="retro-lede">([\s\S]*?)<\/p>/);
    if (!h1 || depouiller(h1[1]) !== depouiller(texte(h.nom, lang))) {
      constats.push(lang + ' : le h1 ne porte pas hero.nom');
    }
    const attenduSub = texte(h.titre, lang) + ' - ' + texte(h.localisation, lang);
    if (!sub || !egal(sub[1], attenduSub)) {
      constats.push(lang + ' : .retro-sub devrait etre "' + attenduSub + '", lu "' + (sub ? depouiller(sub[1]) : '(absent)') + '"');
    }
    if (!lede || !egal(lede[1], texte(h.positionnement, lang))) {
      constats.push(lang + ' : .retro-lede ne porte pas hero.positionnement');
    }
  }
  return constats;
});

verifier('preuves (bandeau de chiffres)', () => {
  const constats = [];
  const preuves = Array.isArray(modele.preuves) ? modele.preuves : [];
  for (const { lang, html } of COUCHES) {
    const ul = html.match(/<ul class="retro-box retro-facts">([\s\S]*?)<\/ul>/);
    if (!ul) { constats.push(lang + ' : ul.retro-facts introuvable'); continue; }
    const items = extraire(ul[1], /<li class="retro-fact">([\s\S]*?)<\/li>/g);
    if (items.length !== preuves.length) {
      constats.push(lang + ' : ' + items.length + ' chiffres en page pour ' + preuves.length + ' preuves dans le modele');
      continue;
    }
    items.forEach((m, i) => {
      const p = preuves[i];
      const corps = m[1];
      const kpi = corps.match(/<strong class="retro-kpi">([\s\S]*?)<\/strong>/);
      const cap = corps.match(/<span class="retro-kpi-cap">([\s\S]*?)<\/span>/);
      const per = corps.match(/<span class="retro-kpi-per">([\s\S]*?)<\/span>/);
      if (!kpi || !egal(kpi[1], texte(p.chiffre, lang))) {
        constats.push(lang + ' preuves[' + i + '] (' + p.id + ') : chiffre "' + (kpi ? depouiller(kpi[1]) : '(absent)') + '" != "' + texte(p.chiffre, lang) + '"');
      }
      if (!cap || !egal(cap[1], texte(p.libelle, lang))) {
        constats.push(lang + ' preuves[' + i + '] (' + p.id + ') : libelle divergent');
      }
      const periode = texte(p.periode, lang);
      if (periode && (!per || !egal(per[1], periode))) {
        constats.push(lang + ' preuves[' + i + '] (' + p.id + ') : periode "' + (per ? depouiller(per[1]) : '(absente)') + '" != "' + periode + '"');
      }
    });
  }
  return constats;
});

verifier('missions (table des six missions)', () => {
  const constats = [];
  const missions = Array.isArray(modele.missions) ? modele.missions : [];
  for (const { lang, html } of COUCHES) {
    const table = html.match(/<table class="retro-table">([\s\S]*?)<\/table>/);
    if (!table) { constats.push(lang + ' : table.retro-table introuvable'); continue; }
    const rows = extraire(table[1], /<tr>\s*<th scope="row">([\s\S]*?)<\/th>\s*<td>([\s\S]*?)<\/td>/g);
    if (rows.length !== missions.length) {
      constats.push(lang + ' : ' + rows.length + ' lignes pour ' + missions.length + ' missions dans le modele');
      continue;
    }
    rows.forEach((m, i) => {
      const mission = missions[i];
      if (!egal(m[1], texte(mission.titre, lang))) {
        constats.push(lang + ' missions[' + i + '] (' + mission.id + ') : titre divergent');
      }
      /* The description cell may carry the AI-workflow button: compare the
         text with the button span removed. */
      const td = m[2].replace(/<span class="retro-aiwf">[\s\S]*?<\/span>/g, ' ');
      if (!egal(td, texte(mission.description, lang))) {
        constats.push(lang + ' missions[' + i + '] (' + mission.id + ') : description divergente');
      }
    });
  }
  return constats;
});

verifier('projetsPhares (les trois realisations)', () => {
  const constats = [];
  const projets = Array.isArray(modele.projetsPhares) ? modele.projetsPhares : [];
  for (const { lang, html } of COUCHES) {
    const articles = extraire(html, /<article class="retro-box retro-case"[\s\S]*?>([\s\S]*?)<\/article>/g);
    if (articles.length !== projets.length) {
      constats.push(lang + ' : ' + articles.length + ' articles pour ' + projets.length + ' projetsPhares dans le modele');
      continue;
    }
    articles.forEach((m, i) => {
      const p = projets[i];
      const corps = m[1];
      const h3 = corps.match(/<h3[^>]*>([\s\S]*?)<\/h3>/);
      const meta = corps.match(/<span class="retro-meta">([\s\S]*?)<\/span>/);
      const para = corps.match(/<p>([\s\S]*?)<\/p>/);
      if (!h3 || !egal(h3[1], texte(p.titre, lang))) {
        constats.push(lang + ' projetsPhares[' + i + '] (' + p.id + ') : titre divergent');
      }
      const attenduMeta = texte(p.organisation, lang) + ' - ' + texte(p.periode, lang);
      if (!meta || !egal(meta[1], attenduMeta)) {
        constats.push(lang + ' projetsPhares[' + i + '] (' + p.id + ') : meta "' + (meta ? depouiller(meta[1]) : '(absente)') + '" != "' + attenduMeta + '"');
      }
      const attenduPara = texte(p.role, lang) + ' ' + texte(p.resultat, lang);
      if (!para || !egal(para[1], attenduPara)) {
        constats.push(lang + ' projetsPhares[' + i + '] (' + p.id + ') : paragraphe != role + resultat du modele');
      }
    });
  }
  return constats;
});

verifier('certifications (grille, URLs, periodes, compteur)', () => {
  const constats = [];
  const certs = Array.isArray(modele.certifications) ? modele.certifications : [];
  const vendorDe = emetteur => {
    const v = texte(emetteur, 'en');
    return v === 'AWS' ? 'aws' : v === 'Microsoft' ? 'azure' : null;
  };
  for (const { lang, html } of COUCHES) {
    const grille = html.match(/<ul class="retro-cert-grid">([\s\S]*?)<\/ul>/);
    if (!grille) { constats.push(lang + ' : ul.retro-cert-grid introuvable'); continue; }
    const items = extraire(grille[1], /<li class="retro-box retro-cert" data-vendor="([^"]*)">([\s\S]*?)<\/li>/g);
    if (items.length !== certs.length) {
      constats.push(lang + ' : ' + items.length + ' certifications pour ' + certs.length + ' dans le modele');
      continue;
    }
    items.forEach((m, i) => {
      const c = certs[i];
      const corps = m[2];
      const a = corps.match(/<a href="([^"]+)">([\s\S]*?)<\/a>/);
      const date = corps.match(/<span class="retro-cert-date">([\s\S]*?)<\/span>/);
      if (!a || !egal(a[2], texte(c.nom, lang))) {
        constats.push(lang + ' certifications[' + i + '] (' + c.id + ') : nom divergent');
      }
      if (!a || a[1] !== c.verification) {
        constats.push(lang + ' certifications[' + i + '] (' + c.id + ') : URL de verification divergente');
      }
      const attenduDate = texte(c.periode.debut, lang) + ' - ' + texte(c.periode.fin, lang);
      if (!date || !egal(date[1], attenduDate)) {
        constats.push(lang + ' certifications[' + i + '] (' + c.id + ') : periode "' + (date ? depouiller(date[1]) : '(absente)') + '" != "' + attenduDate + '"');
      }
      const attenduVendor = vendorDe(c.emetteur);
      if (attenduVendor && m[1] !== attenduVendor) {
        constats.push(lang + ' certifications[' + i + '] (' + c.id + ') : data-vendor "' + m[1] + '" != "' + attenduVendor + '"');
      }
    });
    const h2 = html.match(/<h2 class="retro-section-title" id="certifications[^"]*">([\s\S]*?)<\/h2>/);
    if (!h2 || !new RegExp('\\(' + certs.length + '\\)\\s*$').test(depouiller(h2[1]))) {
      constats.push(lang + ' : le titre de section n annonce pas (' + certs.length + ')');
    }
  }
  return constats;
});

verifier('parcours (frise et formation)', () => {
  const constats = [];
  const p = modele.parcours || {};
  const experiences = Array.isArray(p.experiences) ? p.experiences : [];
  const formation = Array.isArray(p.formation) ? p.formation : [];
  for (const { lang, html } of COUCHES) {
    const tl = html.match(/<ol class="retro-tl">([\s\S]*?)<\/ol>/);
    const items = tl ? extraire(tl[1], /<li class="retro-tl-item[^"]*">([\s\S]*?)<\/li>/g) : [];
    if (items.length !== experiences.length) {
      constats.push(lang + ' : ' + items.length + ' etapes de frise pour ' + experiences.length + ' experiences');
    } else {
      items.forEach((m, i) => {
        const e = experiences[i];
        const champs = [
          ['retro-tl-years', texte(e.periode, lang), 'periode'],
          ['retro-tl-role', texte(e.poste, lang), 'poste'],
          ['retro-tl-org', texte(e.organisation, lang), 'organisation'],
          ['retro-tl-scope', texte(e.perimetre, lang), 'perimetre'],
        ];
        for (const [classe, attendu, nom] of champs) {
          const el = m[1].match(new RegExp('<span class="' + classe + '">([\\s\\S]*?)</span>'));
          if (!el || !egal(el[1], attendu)) {
            constats.push(lang + ' parcours.experiences[' + i + '] (' + e.id + ') : ' + nom + ' divergent');
          }
        }
      });
    }
    const cv = html.match(/<ul class="retro-cv-list">([\s\S]*?)<\/ul>/);
    const rows = cv ? extraire(cv[1], /<li class="retro-cv-row">([\s\S]*?)<\/li>/g) : [];
    if (rows.length !== formation.length) {
      constats.push(lang + ' : ' + rows.length + ' lignes de formation pour ' + formation.length + ' dans le modele');
    } else {
      rows.forEach((m, i) => {
        const e = formation[i];
        const champs = [
          ['retro-cv-years', texte(e.periode, lang), 'periode'],
          ['retro-cv-role', texte(e.diplome, lang), 'diplome'],
          ['retro-cv-org', texte(e.etablissement, lang), 'etablissement'],
        ];
        for (const [classe, attendu, nom] of champs) {
          const el = m[1].match(new RegExp('<span class="' + classe + '">([\\s\\S]*?)</span>'));
          if (!el || !egal(el[1], attendu)) {
            constats.push(lang + ' parcours.formation[' + i + '] (' + e.id + ') : ' + nom + ' divergent');
          }
        }
      });
    }
  }
  return constats;
});

verifier('competences (14 categories, 100 etiquettes, infobulles)', () => {
  const constats = [];
  const c = modele.competences || {};
  const entrees = Array.isArray(c.entrees) ? c.entrees : [];
  const parId = new Map(entrees.map(e => [e.id, e]));
  const ordre = [];
  (Array.isArray(c.domaines) ? c.domaines : []).forEach(d => {
    (Array.isArray(d.entrees) ? d.entrees : []).forEach(id => ordre.push(id));
  });
  const canon = ordre.length ? ordre.map(id => parId.get(id)) : entrees;
  if (canon.length !== entrees.length || canon.some(e => !e)) {
    return ['le modele : les domaines[] ne couvrent pas exactement les entrees[]'];
  }
  for (const { lang, html } of COUCHES) {
    const liste = html.match(/<ul class="skills-list" id="skills-list[^"]*">([\s\S]*?)<\/ul>/);
    if (!liste) { constats.push(lang + ' : ul.skills-list introuvable'); continue; }
    const rows = extraire(liste[1], /<li><strong class="skill-cat"([^>]*)>([\s\S]*?)<\/strong><span class="skill-tags">([\s\S]*?)<\/span><\/li>/g);
    if (rows.length !== canon.length) {
      constats.push(lang + ' : ' + rows.length + ' categories pour ' + canon.length + ' entrees dans le modele');
      continue;
    }
    rows.forEach((m, i) => {
      const e = canon[i];
      const attrs = m[1];
      const nomPage = depouiller(m[2]);
      const nomModele = depouiller(texte(e.nom, lang));
      if (nomPage !== nomModele) {
        constats.push(lang + ' competences[' + i + '] (' + e.id + ') : categorie "' + nomPage + '" != "' + nomModele + '" (ordre des domaines[] ?)');
      }
      const niveauFr = attr(attrs, 'data-tip-fr');
      const niveauEn = attr(attrs, 'data-tip-en');
      if ((niveauFr || '') !== (texte(e.niveau, 'fr') || '') || (niveauEn || '') !== (texte(e.niveau, 'en') || '')) {
        constats.push(lang + ' competences[' + i + '] (' + e.id + ') : infobulle de categorie divergente du niveau du modele');
      }
      const tags = extraire(m[3], /<span class="stag"([^>]*)>([\s\S]*?)<\/span>/g);
      const tagsModele = Array.isArray(e.tags) ? e.tags : [];
      if (tags.length !== tagsModele.length) {
        constats.push(lang + ' competences[' + i + '] (' + e.id + ') : ' + tags.length + ' etiquettes pour ' + tagsModele.length + ' dans le modele');
        return;
      }
      tags.forEach((t, j) => {
        const tm = tagsModele[j];
        const labelPage = depouiller(t[2]);
        const labelModele = depouiller(texte(tm.label, lang));
        if (labelPage !== labelModele) {
          constats.push(lang + ' ' + e.id + '.tags[' + j + '] : etiquette "' + labelPage + '" != "' + labelModele + '"');
        }
        const clePage = attr(t[1], 'data-skill');
        if (clePage !== tm.competence) {
          constats.push(lang + ' ' + e.id + '.tags[' + j + '] (' + tm.cle + ') : data-skill "' + clePage + '" != "' + tm.competence + '"');
        }
        const tipFr = attr(t[1], 'data-tip-fr');
        const tipEn = attr(t[1], 'data-tip-en');
        const attenduFr = tm.tip ? texte(tm.tip, 'fr') : '';
        const attenduEn = tm.tip ? texte(tm.tip, 'en') : '';
        if ((tipFr || '') !== attenduFr || (tipEn || '') !== attenduEn) {
          constats.push(lang + ' ' + e.id + '.tags[' + j + '] (' + tm.cle + ') : infobulle divergente du tip du modele');
        }
      });
    });
  }
  return constats;
});

verifier('fitCheck (matrice d adequation)', () => {
  const constats = [];
  const fits = Array.isArray(modele.fitCheck) ? modele.fitCheck : [];
  const MARQUEUR = '<div class="retro-box retro-fit retro-fit-';
  for (const { lang, html } of COUCHES) {
    /* One slice per verdict, from its marker to the next marker or to the
       end of the fit stack: the boxes do not nest, so the slices cannot
       bleed into each other. */
    const tranches = [];
    let reste = html;
    for (;;) {
      const i = reste.indexOf(MARQUEUR);
      if (i < 0) { break; }
      const j = reste.indexOf(MARQUEUR, i + MARQUEUR.length);
      const k = reste.indexOf('<div class="retro-cols">', i + MARQUEUR.length);
      let fin = j >= 0 ? j : reste.length;
      if (k >= 0 && k < fin) { fin = k; }
      tranches.push(reste.slice(i, fin));
      reste = reste.slice(fin);
    }
    if (tranches.length !== fits.length) {
      constats.push(lang + ' : ' + tranches.length + ' verdicts pour ' + fits.length + ' entrees fitCheck');
      continue;
    }
    tranches.forEach((tranche, i) => {
      const f = fits[i];
      const label = tranche.match(/<span class="retro-fit-label">([\s\S]*?)<\/span>/);
      if (!label || !egal(label[1], texte(f.libelle, lang))) {
        constats.push(lang + ' fitCheck[' + i + '] (' + f.cle + ') : libelle divergent');
      }
      const points = listeDe(f.points, lang) || [];
      const ul = tranche.match(/<ul class="retro-fit-list">([\s\S]*?)<\/ul>/);
      const lis = ul ? extraire(ul[1], /<li>([\s\S]*?)<\/li>/g) : [];
      if (lis.length !== points.length) {
        constats.push(lang + ' fitCheck[' + i + '] (' + f.cle + ') : ' + lis.length + ' points pour ' + points.length + ' dans le modele');
        return;
      }
      lis.forEach((li, j) => {
        if (!egal(li[1], points[j])) {
          constats.push(lang + ' fitCheck[' + i + '] (' + f.cle + ') point ' + (j + 1) + ' divergent');
        }
      });
    });
  }
  return constats;
});

verifier('disponibilite (note de l onglet contact)', () => {
  const constats = [];
  const d = modele.disponibilite || {};
  for (const { lang, html } of COUCHES) {
    const section = html.match(/<section class="retro-box retro-avail"[\s\S]*?>([\s\S]*?)<\/section>/);
    const p = section ? section[1].match(/<p>([\s\S]*?)<\/p>/) : null;
    if (!p || !egal(p[1], texte(d.texte, lang))) {
      constats.push(lang + ' : le paragraphe .retro-avail ne porte pas disponibilite.texte');
    }
  }
  return constats;
});

verifier('contact (email, liens, Crisp, note Coco, colonnes)', () => {
  const constats = [];
  const c = modele.contact || {};
  for (const { lang, html } of COUCHES) {
    const box = html.match(/<section class="retro-box retro-contact"[\s\S]*?>([\s\S]*?)<\/section>/);
    if (!box) { constats.push(lang + ' : section .retro-contact introuvable'); continue; }
    const corps = box[1];
    const mail = corps.match(/<a href="mailto:([^"]+)">([\s\S]*?)<\/a>/);
    if (!mail || mail[1] !== c.email || depouiller(mail[2]) !== c.email) {
      constats.push(lang + ' : le lien email ne porte pas contact.email');
    }
    const liens = Array.isArray(c.liens) ? c.liens : [];
    const listeLiens = corps.match(/<ul class="retro-links">([\s\S]*?)<\/ul>/);
    const ancres = listeLiens ? extraire(listeLiens[1], /<li><a href="([^"]+)">([\s\S]*?)<\/a><\/li>/g) : [];
    if (ancres.length !== liens.length) {
      constats.push(lang + ' : ' + ancres.length + ' liens de contact pour ' + liens.length + ' dans le modele');
    } else {
      ancres.forEach((m, i) => {
        const l = liens[i];
        if (m[1] !== l.url) {
          constats.push(lang + ' contact.liens[' + i + '] (' + l.cle + ') : URL divergente');
        }
        if (!egal(m[2], texte(l.libelle, lang))) {
          constats.push(lang + ' contact.liens[' + i + '] (' + l.cle + ') : libelle divergent');
        }
      });
    }
    const crisp = corps.match(/<button type="button" class="retro-btn-primary" data-crisp-open>([\s\S]*?)<\/button>/);
    if (!crisp || !egal(crisp[1], texte(c.chatDirect, lang))) {
      constats.push(lang + ' : le bouton Crisp ne porte pas contact.chatDirect');
    }
    /* The Coco note: the model sentence, with the button word inline. The
       button element is replaced by a placeholder on both sides before
       comparing, so the wording around it is what gets compared. */
    const note = corps.match(/<p class="retro-coco-note">([\s\S]*?)<\/p>/);
    const phrase = texte(c.noteCoco, lang);
    const bouton = note ? note[1].match(/<button[^>]*data-coco-open[^>]*>([\s\S]*?)<\/button>/) : null;
    if (!note || !phrase || !bouton) {
      constats.push(lang + ' : note Coco absente en page ou dans le modele');
    } else {
      const mot = depouiller(bouton[1]);
      const at = phrase.indexOf(mot);
      if (!mot || at < 0) {
        constats.push(lang + ' : le mot du bouton Coco n apparait pas dans contact.noteCoco');
      } else {
        const attendu = depouiller(phrase.slice(0, at) + '\u0001' + phrase.slice(at + mot.length));
        const lu = depouiller(note[1].replace(/<button[^>]*>[\s\S]*?<\/button>/g, '\u0001'));
        if (lu !== attendu) {
          constats.push(lang + ' : la note Coco ne recompose pas contact.noteCoco autour de son bouton');
        }
      }
    }
    /* The two call columns, in the model order. The contact .retro-cols is
       the one without the retro-cv class (the CV columns live in the
       parcours view), sliced up to the availability section. */
    const debutCols = html.indexOf('<div class="retro-cols">');
    const finCols = html.indexOf('<section class="retro-box retro-avail"', debutCols < 0 ? 0 : debutCols);
    const trancheCols = debutCols >= 0 && finCols > debutCols ? html.slice(debutCols, finCols) : '';
    const appels = Array.isArray(c.appels) ? c.appels : [];
    const MARQUEUR_COL = '<div class="retro-box retro-col">';
    const colonnes = [];
    let resteCols = trancheCols;
    for (;;) {
      const i = resteCols.indexOf(MARQUEUR_COL);
      if (i < 0) { break; }
      const j = resteCols.indexOf(MARQUEUR_COL, i + MARQUEUR_COL.length);
      const fin = j >= 0 ? j : resteCols.length;
      colonnes.push(resteCols.slice(i, fin));
      resteCols = resteCols.slice(fin);
    }
    if (colonnes.length !== appels.length) {
      constats.push(lang + ' : ' + colonnes.length + ' colonnes d appel pour ' + appels.length + ' dans le modele');
    } else {
      colonnes.forEach((corps2, i) => {
        const a = appels[i];
        const h3 = corps2.match(/<h3>([\s\S]*?)<\/h3>/);
        if (!h3 || !egal(h3[1], texte(a.titre, lang))) {
          constats.push(lang + ' contact.appels[' + i + '] (' + a.cle + ') : titre divergent');
        }
        const points = listeDe(a.points, lang);
        if (points) {
          const intro = corps2.match(/<p class="retro-note">([\s\S]*?)<\/p>/);
          if (!intro || !egal(intro[1], texte(a.intro, lang))) {
            constats.push(lang + ' contact.appels[' + i + '] (' + a.cle + ') : introduction divergente');
          }
          const ol = corps2.match(/<ol>([\s\S]*?)<\/ol>/);
          const lis = ol ? extraire(ol[1], /<li>([\s\S]*?)<\/li>/g) : [];
          if (lis.length !== points.length) {
            constats.push(lang + ' contact.appels[' + i + '] (' + a.cle + ') : ' + lis.length + ' points pour ' + points.length);
          } else {
            lis.forEach((li, j) => {
              if (!egal(li[1], points[j])) {
                constats.push(lang + ' contact.appels[' + i + '] (' + a.cle + ') point ' + (j + 1) + ' divergent');
              }
            });
          }
        } else {
          const p = corps2.match(/<p>([\s\S]*?)<\/p>/);
          if (!p || !egal(p[1], texte(a.texte, lang))) {
            constats.push(lang + ' contact.appels[' + i + '] (' + a.cle + ') : texte divergent');
          }
        }
      });
    }
  }
  return constats;
});

/* ---------------------------------------------------------------- rapport */

let rouges = 0;
for (const r of resultats) {
  if (r.constats.length) {
    rouges += 1;
    console.log('ko  ' + r.nom);
    r.constats.forEach(c => console.log('      - ' + c));
  } else {
    console.log('ok  ' + r.nom);
  }
}
console.log((resultats.length - rouges) + ' ok, ' + rouges + ' ko sur ' + resultats.length + ' controles');
process.exit(rouges > 0 ? 1 : 0);