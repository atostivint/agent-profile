/* AT-MODEL-153 (at-agent-profile#153): the retro page (/legacy/, Windows XP
   skin) reads its content from data/content-model.json, the same central
   source the Pro page (/) reads through its pro/js modules. Before this
   file the retro page carried every fact twice, hardcoded in its two
   language layers, and the model was derived from that markup: the two
   could drift, and they had (the case paragraphs, the KPI captions, the
   recruiting list and the Crisp label of the contact box all disagreed with
   the model, which follows the Pro page).

   What this file does, and nothing else:

   1. It fetches data/content-model.json once, at load. The URL is derived
      from the script own src, like js/watermark.js does for
      data/build-info.json, so the page keeps working wherever it is served
      from (/legacy/ or a local file).
   2. It rewrites the metier blocks of both language layers (#lang-en and
      #lang-fr) from the model: the header (hero.nom, hero.titre,
      hero.localisation, hero.positionnement), the figures strip
      (preuves[]), the missions table (missions[]), the three selected work
      cases (projetsPhares[], paragraph recomposed as role + resultat like
      the model prescribes), the certifications grid (certifications[]), the
      career timeline and education list (parcours), the skills list
      (competences, in the order the domaines[] block declares, plus the
      Domaines block of #254: ring legend and four panels, names and counts
      derived from domaines[] and entrees[]), the fit
      matrix (fitCheck[]), the availability note (disponibilite.texte) and
      the contact box (contact: email, liens, chatDirect, noteCoco, appels).
   3. It never replaces an element another script has wired: text and
      attributes are written in place, and the Coco button of the contact
      note keeps its node (js/coco.js bound it at load). Only the figures
      strip is rebuilt, so its item count always follows the model, with
      the newline text nodes the static markup carries between the items
      (a textContent read must keep its word boundaries).

   What this file does not do:

   - No fact is written here. Every string comes from the model; a field
    that lacks the layer language is left static rather than copied from
    the other language (the model marks those holes itself, copieDepuis and
    todoHumain), and a block whose structure no longer matches the markup
    (a count that changed) is skipped whole, so a broken model can never
    paint half a page.
   - Without JavaScript, or when the fetch fails (a local file, a blocked
      network), nothing runs and the static markup stays: that markup is
      the no-JavaScript fallback, and tests/legacy-model-gate.mjs keeps it
      identical to the model so the fallback cannot drift again.
   - The chrome of the Windows XP skin (window titles, toolbars, menus,
      tabs, desktop shortcuts, trash, About box) is presentation, not
      content: it stays static on purpose. The last intro paragraph under
      the lede also stays static: the model does not carry its text
      (hero.objectif has no French version, see todoHumain), so rewriting
      it would either lose sentences or put English in the French layer.
      The middle one is hero.intro, rewritten like the lede
      (at-agent-profile#256).

   Replaying this file changes nothing: the guard on <html> returns before
   the fetch, and every write is an absolute assignment. */
(() => {
  'use strict';

  const coucheEn = document.getElementById('lang-en');
  const coucheFr = document.getElementById('lang-fr');
  if (!coucheEn || !coucheFr || !document.querySelector('.retro-page')) {
    return;
  }
  if (document.documentElement.dataset.modelContent) {
    return;
  }
  /* State marker for the gates and the harness: 'chargement' while the model
     is on the wire, 'pret' once every block has been hydrated, 'repli' when
     the fetch failed and the static fallback stays. */
  document.documentElement.dataset.modelContent = 'chargement';

  const script = document.currentScript;
  const url = script && script.src
    ? new URL('../data/content-model.json', script.src).href
    : '../data/content-model.json';

  /* A pair {fr, en} read in one language. A missing language answers an
     empty string: the caller then leaves the static text in place, because
     copying the other language would put English in the French layer. */
  const texte = (paire, lang) => {
    if (paire == null) { return ''; }
    if (typeof paire === 'string' || typeof paire === 'number') { return String(paire); }
    if (Array.isArray(paire) || typeof paire !== 'object') { return ''; }
    const v = paire[lang];
    if (v == null || v === '') { return ''; }
    return Array.isArray(v) ? v.join(' ') : String(v);
  };

  /* The list a pair carries in one language, or null when the model does
     not publish it in that language. */
  const listeDe = (paire, lang) => {
    if (!paire || typeof paire !== 'object' || Array.isArray(paire)) { return null; }
    const v = paire[lang];
    return Array.isArray(v) ? v : null;
  };

  const net = valeur => String(valeur == null ? '' : valeur).replace(/\s+/g, ' ').trim();

  const COUCHES = [['fr', coucheFr], ['en', coucheEn]];
  const parCouche = fn => COUCHES.forEach(([lang, couche]) => fn(couche, lang));

  /* data-tip-fr / data-tip-en from a {fr, en} pair; a null pair removes
     both attributes, so a tag the model no longer documents loses its
     infobulle instead of keeping a stale one. */
  const poserPaire = (el, prefixe, paire) => {
    ['fr', 'en'].forEach(l => {
      const v = paire && typeof paire === 'object' && !Array.isArray(paire) ? paire[l] : null;
      if (v == null || v === '') { el.removeAttribute(prefixe + '-' + l); }
      else { el.setAttribute(prefixe + '-' + l, String(v)); }
    });
  };

  /* Replace the text of an element that also carries element children (the
     AI-workflow button of the last missions row): the elements stay, the
     text nodes and comments go, the model text is prepended. */
  const texteEnGardantElements = (el, valeur) => {
    const elements = [...el.children];
    [...el.childNodes].forEach(n => {
      if (n.nodeType !== 1) { el.removeChild(n); }
    });
    el.insertBefore(document.createTextNode(valeur + (elements.length ? ' ' : '')), el.firstChild);
  };

  /* Each block is independent: one that throws or finds a structure that
     no longer matches leaves its static markup untouched and the others
     still hydrate. */
  const bloc = (nom, fn) => {
    try { fn(); } catch (e) { /* the static fallback stays for this block */ }
  };

  const hydrater = modele => {
    bloc('hero', () => {
      const h = modele.hero;
      if (!h) { return; }
      parCouche((couche, lang) => {
        const h1 = couche.querySelector('.retro-id-text h1');
        const sub = couche.querySelector('.retro-sub');
        const lede = couche.querySelector('.retro-lede');
        const nom = texte(h.nom, lang);
        const titre = texte(h.titre, lang);
        const loc = texte(h.localisation, lang);
        const positionnement = texte(h.positionnement, lang);
        if (h1 && nom) { h1.textContent = nom; }
        if (sub && titre && loc) { sub.textContent = titre + ' - ' + loc; }
        if (lede && positionnement) { lede.textContent = positionnement; }
        /* #256: the middle intro paragraph is hero.intro, plain text
           since the 3-paragraph split; the last paragraph stays static,
           its text is not in the model (see the header note). */
        const suite = couche.querySelectorAll('.retro-intro-copy p');
        const intro = texte(h.intro, lang);
        if (suite.length === 3 && intro) { suite[1].textContent = intro; }
      });
    });

    bloc('preuves', () => {
      const preuves = Array.isArray(modele.preuves) ? modele.preuves : [];
      if (!preuves.length) { return; }
      parCouche((couche, lang) => {
        const ul = couche.querySelector('ul.retro-facts');
        if (!ul || ul.dataset.modelPret === '1') { return; }
        const items = preuves.map(p => {
          const chiffre = texte(p.chiffre, lang);
          const libelle = texte(p.libelle, lang);
          const periode = texte(p.periode, lang);
          if (!chiffre || !libelle) { return null; }
          const li = document.createElement('li');
          li.className = 'retro-fact';
          const k = document.createElement('strong');
          k.className = 'retro-kpi';
          k.textContent = chiffre;
          const cap = document.createElement('span');
          cap.className = 'retro-kpi-cap';
          cap.textContent = libelle;
          /* Newline text nodes between the elements, like the static markup
             carries: a textContent read must keep the word boundaries, or
             "6" would fuse with the caption that follows it. */
          li.appendChild(k);
          li.appendChild(document.createTextNode('\n'));
          li.appendChild(cap);
          if (periode) {
            const per = document.createElement('span');
            per.className = 'retro-kpi-per';
            per.textContent = periode;
            li.appendChild(document.createTextNode('\n'));
            li.appendChild(per);
          }
          return li;
        });
        if (items.some(item => !item)) { return; }
        ul.textContent = '';
        items.forEach((li, i) => {
          /* A newline between the items, like the static markup carries:
             without it a textContent read fuses the period of one figure
             with the number of the next ("2025" + "6" would read "20256"). */
          if (i) { ul.appendChild(document.createTextNode('\n')); }
          ul.appendChild(li);
        });
        ul.dataset.modelPret = '1';
      });
    });

    bloc('missions', () => {
      const missions = Array.isArray(modele.missions) ? modele.missions : [];
      if (!missions.length) { return; }
      parCouche((couche, lang) => {
        const table = couche.querySelector('table.retro-table');
        if (!table) { return; }
        const rows = [...table.querySelectorAll('tbody tr')];
        if (rows.length !== missions.length) { return; }
        rows.forEach((tr, i) => {
          const th = tr.querySelector('th');
          const td = tr.querySelector('td');
          const titre = texte(missions[i].titre, lang);
          const description = texte(missions[i].description, lang);
          if (th && titre) { th.textContent = titre; }
          if (td && description) { texteEnGardantElements(td, description); }
        });
      });
    });

    bloc('projetsPhares', () => {
      const projets = Array.isArray(modele.projetsPhares) ? modele.projetsPhares : [];
      if (!projets.length) { return; }
      parCouche((couche, lang) => {
        const articles = [...couche.querySelectorAll('article.retro-case')];
        if (articles.length !== projets.length) { return; }
        articles.forEach((article, i) => {
          const e = projets[i];
          const h3 = article.querySelector('h3');
          const meta = article.querySelector('.retro-meta');
          const p = article.querySelector('p');
          const titre = texte(e.titre, lang);
          const org = texte(e.organisation, lang);
          const periode = texte(e.periode, lang);
          const role = texte(e.role, lang);
          const resultat = texte(e.resultat, lang);
          if (h3 && titre) { h3.textContent = titre; }
          if (meta && org && periode) { meta.textContent = org + ' - ' + periode; }
          /* The model prescribes the recomposition: the published paragraph
             is role followed by resultat, so there is not two truths. */
          if (p && role && resultat) { p.textContent = role + ' ' + resultat; }
        });
      });
    });

    bloc('certifications', () => {
      const certs = Array.isArray(modele.certifications) ? modele.certifications : [];
      if (!certs.length) { return; }
      const vendor = emetteur => {
        const v = net(texte(emetteur, 'en'));
        return v === 'AWS' ? 'aws' : v === 'Microsoft' ? 'azure' : null;
      };
      parCouche((couche, lang) => {
        const items = [...couche.querySelectorAll('ul.retro-cert-grid > li.retro-cert')];
        if (items.length !== certs.length) { return; }
        items.forEach((li, i) => {
          const c = certs[i];
          const a = li.querySelector('a[href]');
          const date = li.querySelector('.retro-cert-date');
          const nom = texte(c.nom, lang);
          const debut = c.periode ? texte(c.periode.debut, lang) : '';
          const fin = c.periode ? texte(c.periode.fin, lang) : '';
          if (a && nom) {
            a.textContent = nom;
            if (typeof c.verification === 'string' && c.verification) {
              a.setAttribute('href', c.verification);
            }
          }
          if (date && debut && fin) { date.textContent = debut + ' - ' + fin; }
          const v = vendor(c.emetteur);
          if (v) { li.setAttribute('data-vendor', v); }
        });
        /* The count the section title announces is the model count. */
        const h2 = couche.querySelector('h2.retro-section-title[id^="certifications"]');
        if (h2) {
          const t = net(h2.textContent).replace(/\s*\(\d+\)\s*$/, '');
          if (t) { h2.textContent = t + ' (' + certs.length + ')'; }
        }
      });
    });

    bloc('parcours', () => {
      const p = modele.parcours;
      if (!p) { return; }
      const experiences = Array.isArray(p.experiences) ? p.experiences : [];
      const formation = Array.isArray(p.formation) ? p.formation : [];
      /* at-agent-profile#255: the signature chips of a step are its
         parcours.experiences[].competences keys (the Pro #175 set, 3 to 5
         per major step), painted with the registre labels, exactly as
         pro/js/skills-registry.js paints them on the Pro page. */
      const registre = new Map(
        ((modele.competences && modele.competences.registre) || [])
          .filter(entree => entree && entree.cle && entree.libelle)
          .map(entree => [entree.cle, entree.libelle])
      );
      parCouche((couche, lang) => {
        /* Descendant, not child: at-agent-profile#255 nests the folded
           2013-2014 steps in the <details> list, majors first, folded
           after, in document order. */
        const etapes = [...couche.querySelectorAll('ol.retro-tl li.retro-tl-item')];
        if (experiences.length && etapes.length === experiences.length) {
          etapes.forEach((li, i) => {
            const e = experiences[i];
            const poser = (sel, valeur) => {
              const el = li.querySelector(sel);
              if (el && valeur) { el.textContent = valeur; }
            };
            poser('.retro-tl-years', texte(e.periode, lang));
            poser('.retro-tl-role', texte(e.poste, lang));
            poser('.retro-tl-org', texte(e.organisation, lang));
            poser('.retro-tl-scope', texte(e.perimetre, lang));
            /* The chips are written in place, like every other text here:
               the <li> keeps its node, its folded state and its place on
               the timeline, so hydrating the folded 2013-2014 steps never
               unfolds them and never duplicates a chip. A step whose chip
               count no longer matches its competences keys is left static,
               the same closed failure as the other blocks. */
            const cles = Array.isArray(e.competences) ? e.competences : [];
            const puces = [...li.querySelectorAll('.retro-chip')];
            if (puces.length === cles.length && cles.every(cle => registre.has(cle))) {
              puces.forEach((puce, j) => {
                const libelle = texte(registre.get(cles[j]), lang);
                if (libelle) { puce.textContent = libelle; }
                puce.setAttribute('data-skill', cles[j]);
              });
            }
          });
        }
        const diplomes = [...couche.querySelectorAll('ul.retro-cv-list > li.retro-cv-row')];
        if (formation.length && diplomes.length === formation.length) {
          diplomes.forEach((li, i) => {
            const e = formation[i];
            const poser = (sel, valeur) => {
              const el = li.querySelector(sel);
              if (el && valeur) { el.textContent = valeur; }
            };
            poser('.retro-cv-years', texte(e.periode, lang));
            poser('.retro-cv-role', texte(e.diplome, lang));
            poser('.retro-cv-org', texte(e.etablissement, lang));
          });
        }
      });
    });

    bloc('competences', () => {
      const c = modele.competences;
      if (!c) { return; }
      const entrees = Array.isArray(c.entrees) ? c.entrees : [];
      if (!entrees.length) { return; }
      /* The order the page follows is the one the domaines[] block
         declares, not the order of the entrees[] array: the model groups
         the fourteen categories under its four domains, and the Pro page
         and this page list them in that grouped order. */
      const parId = new Map(entrees.map(e => [e.id, e]));
      const ordre = [];
      (Array.isArray(c.domaines) ? c.domaines : []).forEach(d => {
        (Array.isArray(d.entrees) ? d.entrees : []).forEach(id => ordre.push(id));
      });
      const canon = ordre.length ? ordre.map(id => parId.get(id)) : entrees;
      if (canon.length !== entrees.length || canon.some(e => !e)) { return; }
      parCouche((couche, lang) => {
        const rows = [...couche.querySelectorAll('ul.skills-list > li')];
        if (rows.length !== canon.length) { return; }
        rows.forEach((row, i) => {
          const e = canon[i];
          const cat = row.querySelector('.skill-cat');
          const nom = texte(e.nom, lang);
          if (cat && nom) {
            /* #254: the cloud rows carry an official-logo mask before the
               label (.skill-cat-text). Writing textContent on the <strong>
               would delete the mask, so the name goes to the text span when
               the row has one; the other rows keep the plain write. */
            const cibleNom = cat.querySelector('.skill-cat-text') || cat;
            cibleNom.textContent = nom;
            poserPaire(cat, 'data-tip', e.niveau);
          }
          const tags = [...row.querySelectorAll('.stag')];
          const tagsModele = Array.isArray(e.tags) ? e.tags : [];
          if (tags.length !== tagsModele.length) { return; }
          tags.forEach((tag, j) => {
            const t = tagsModele[j];
            const label = texte(t.label, lang);
            if (label) { tag.textContent = label; }
            if (typeof t.competence === 'string' && t.competence) {
              tag.setAttribute('data-skill', t.competence);
            }
            poserPaire(tag, 'data-tip', t.tip);
          });
        });
        /* #254: the Domaines block of the same tab. Four panels in the
           domaines[] order, each with its name, its category and skill
           counts and its category names, plus the ring legend (names and
           skill counts) and the ring total. Only numbers and names from
           the model are written: the words around the counts stay static,
           so its bilingual wording is not duplicated here. A panel whose
           data-domain no longer matches the model order is skipped, and
           the whole sub-block is skipped when panel or legend counts no
           longer match, like the other blocks. */
        const domainesModele = Array.isArray(c.domaines) ? c.domaines : [];
        const panneaux = [...couche.querySelectorAll('.retro-domains .retro-domain-panel')];
        if (panneaux.length && domainesModele.length === panneaux.length) {
          let totalTags = 0;
          const comptes = domainesModele.map(d => {
            const cats = (Array.isArray(d.entrees) ? d.entrees : []).map(id => parId.get(id)).filter(Boolean);
            const nbTags = cats.reduce((somme, e) => somme + (Array.isArray(e.tags) ? e.tags.length : 0), 0);
            totalTags += nbTags;
            return { cats, nbTags };
          });
          domainesModele.forEach((d, i) => {
            const panneau = panneaux[i];
            if (panneau.dataset.domain && d.id && panneau.dataset.domain !== d.id) { return; }
            const nomDomaine = texte(d.libelle, lang);
            const elNom = panneau.querySelector('.retro-domain-name');
            if (elNom && nomDomaine) { elNom.textContent = nomDomaine; }
            const elCats = panneau.querySelector('.retro-domain-ncats');
            if (elCats) { elCats.textContent = String(comptes[i].cats.length); }
            const elTags = panneau.querySelector('.retro-domain-ntags');
            if (elTags) { elTags.textContent = String(comptes[i].nbTags); }
            const lis = [...panneau.querySelectorAll('.retro-domain-cats > li')];
            if (lis.length === comptes[i].cats.length) {
              comptes[i].cats.forEach((e, j) => {
                const nomCat = texte(e.nom, lang);
                if (nomCat) { lis[j].textContent = nomCat; }
              });
            }
          });
          const legende = [...couche.querySelectorAll('.retro-domain-legend > li')];
          if (legende.length === domainesModele.length) {
            legende.forEach((li, i) => {
              const elNom = li.querySelector('.retro-domain-legend-name');
              const nomDomaine = texte(domainesModele[i].libelle, lang);
              if (elNom && nomDomaine) { elNom.textContent = nomDomaine; }
              const elTags = li.querySelector('.retro-domain-ntags');
              if (elTags) { elTags.textContent = String(comptes[i].nbTags); }
            });
          }
          const elTotal = couche.querySelector('.retro-domain-total');
          if (elTotal) { elTotal.textContent = String(totalTags); }
        }
      });
    });

    bloc('fitCheck', () => {
      const fits = Array.isArray(modele.fitCheck) ? modele.fitCheck : [];
      if (!fits.length) { return; }
      parCouche((couche, lang) => {
        const boxes = [...couche.querySelectorAll('.retro-fit')];
        if (boxes.length !== fits.length) { return; }
        boxes.forEach((box, i) => {
          const f = fits[i];
          const label = box.querySelector('.retro-fit-label');
          const libelle = texte(f.libelle, lang);
          if (label && libelle) { label.textContent = libelle; }
          const points = listeDe(f.points, lang);
          const items = [...box.querySelectorAll('.retro-fit-list > li')];
          if (points && items.length === points.length) {
            items.forEach((li, j) => { li.textContent = String(points[j]); });
          }
        });
      });
    });

    bloc('disponibilite', () => {
      const d = modele.disponibilite;
      if (!d) { return; }
      parCouche((couche, lang) => {
        const p = couche.querySelector('.retro-avail p');
        const valeur = texte(d.texte, lang);
        if (p && valeur) { p.textContent = valeur; }
      });
    });

    bloc('contact', () => {
      const c = modele.contact;
      if (!c) { return; }
      parCouche((couche, lang) => {
        const box = couche.querySelector('.retro-contact');
        if (!box) { return; }
        const mail = box.querySelector('a[href^="mailto:"]');
        if (mail && c.email) {
          mail.setAttribute('href', 'mailto:' + c.email);
          mail.textContent = c.email;
        }
        const liens = Array.isArray(c.liens) ? c.liens : [];
        const ancres = [...box.querySelectorAll('.retro-links > li > a')];
        if (liens.length && ancres.length === liens.length) {
          ancres.forEach((a, i) => {
            const l = liens[i];
            const libelle = texte(l.libelle, lang);
            if (typeof l.url === 'string' && l.url) { a.setAttribute('href', l.url); }
            /* #256: the label lives in .retro-link-label, after a local
               icon (img or the Phosphor X cartouche): writing textContent
               on the anchor would delete the icon, so the write goes to
               the label span when the row has one, the same closed write
               as .skill-cat-text for the cloud rows (#254). */
            if (libelle) {
              const cible = a.querySelector('.retro-link-label');
              (cible || a).textContent = libelle;
            }
          });
        }
        const crisp = box.querySelector('[data-crisp-open]');
        const chat = texte(c.chatDirect, lang);
        if (crisp && chat) { crisp.textContent = chat; }

        /* The Coco note keeps its button node: js/coco.js bound it at
           load, and the sentence is rewritten around it. */
        const note = box.querySelector('.retro-coco-note');
        const phrase = texte(c.noteCoco, lang);
        const bouton = note ? note.querySelector('[data-coco-open]') : null;
        if (note && phrase && bouton) {
          const mot = net(bouton.textContent) || 'Coco';
          const at = phrase.indexOf(mot);
          if (at >= 0) {
            [...note.childNodes].forEach(n => {
              if (n.nodeType === 3) { note.removeChild(n); }
            });
            note.insertBefore(document.createTextNode(phrase.slice(0, at)), bouton);
            bouton.parentNode.insertBefore(
              document.createTextNode(phrase.slice(at + mot.length)),
              bouton.nextSibling
            );
            bouton.textContent = mot;
          }
        }

        /* The two call columns: recruiting (a numbered list) and project
           (a paragraph), in the order the model declares them. */
        const cols = [...couche.querySelectorAll('.retro-cols:not(.retro-cv) > .retro-col')];
        const appels = Array.isArray(c.appels) ? c.appels : [];
        if (appels.length && cols.length === appels.length) {
          cols.forEach((col, i) => {
            const a = appels[i];
            const h3 = col.querySelector('h3');
            const titre = texte(a.titre, lang);
            if (h3 && titre) { h3.textContent = titre; }
            const points = listeDe(a.points, lang);
            if (points) {
              const intro = col.querySelector('.retro-note');
              const phraseIntro = texte(a.intro, lang);
              if (intro && phraseIntro) { intro.textContent = phraseIntro; }
              const items = [...col.querySelectorAll('ol > li')];
              if (items.length === points.length) {
                items.forEach((li, j) => { li.textContent = String(points[j]); });
              }
            } else {
              const p = col.querySelector('p');
              const valeur = texte(a.texte, lang);
              if (p && valeur) { p.textContent = valeur; }
            }
          });
        }
      });
    });
  };

  try {
    fetch(url, { cache: 'no-store' })
      .then(reponse => (reponse.ok ? reponse.json() : null))
      .then(donnees => {
        if (!donnees) {
          document.documentElement.dataset.modelContent = 'repli';
          return;
        }
        hydrater(donnees);
        document.documentElement.dataset.modelContent = 'pret';
      })
      .catch(() => {
        /* the static fallback stays */
        document.documentElement.dataset.modelContent = 'repli';
      });
  } catch (e) {
    /* A browser without fetch keeps the static fallback. */
    document.documentElement.dataset.modelContent = 'repli';
  }
})();
