(() => {
  /* Either surface may carry the API depending on the build: prefer the one
     that actually has registerTool, document first so a page-level context
     wins over the browser default. */
  const usable = c => (c && typeof c.registerTool === 'function') ? c : null;
  const context = usable(document.modelContext) ||
    (typeof navigator !== 'undefined' && usable(navigator.modelContext)) || null;
  if (!context) return;

  const clean = value => String(value == null ? '' : value).replace(/\s+/g, ' ').trim();
  const text = el => clean(el && el.textContent);
  const list = value => clean(value).split(',').map(part => part.trim()).filter(Boolean);
  const hostOf = href => {
    try { return new URL(href, location.href).hostname; } catch (e) { return ''; }
  };
  /* Les donnees vivent a la racine du site ; les pages sous /legacy/ et /pro/
     y accedent par '../' (at-agent-profile#152 : la page Pro est la racine /). */
  const sousDossier = () => location.pathname.indexOf('/legacy/') >= 0 || location.pathname.indexOf('/pro/') >= 0;
  const base = () => sousDossier() ? '../' : '';
  const donnees = nom => fetch(base() + 'data/' + nom, { cache: 'no-store' });
  /* Les outils sont synchrones. Sur la page Pro (racine / desormais, et /pro/),
     ils ne s'enregistrent qu'une fois le modele la : aucun appel ne peut tomber
     sur un profil vide. La page retro (/legacy/) garde l'enregistrement
     synchrone attendu par le harnais, ses faits venant du JSON-LD et du
     commentaire machine-signal. */
  let modele = null;
  const chargement = donnees('content-model.json')
    .then(rep => rep.ok ? rep.json() : null)
    .then(donnees => { modele = donnees; return donnees; })
    .catch(() => null);

  const langue = () => (document.documentElement.lang || 'en').slice(0, 2);
  const bi = v => {
    if (v == null) return '';
    if (typeof v !== 'object') return clean(v);
    if (Array.isArray(v)) return v.map(clean).join(' ');
    return clean(langue() === 'fr' ? v.fr : v.en) || clean(v.en) || clean(v.fr);
  };
  const faitsModele = () => {
    const m = modele;
    if (!m || !m.hero) return null;
    const titre = bi(m.hero.titre);
    const nuages = /\(([^)]+)\)/.exec(titre);
    const clouds = nuages ? nuages[1].split(',').map(x => x.trim()).filter(Boolean) : [];
    const endroits = bi(m.hero.localisation).split('/').map(x => x.trim()).filter(Boolean);
    return {
      name: bi(m.hero.nom),
      role: titre,
      basedIn: endroits[0] || '',
      locations: endroits,
      availability: bi(m.hero.disponibilite),
      availabilityNote: bi(m.disponibilite && m.disponibilite.texte),
      primaryCloud: clouds[0] || '',
      secondaryClouds: clouds.slice(1),
      languages: Array.isArray(m.meta && m.meta.langues) ? m.meta.langues.slice() : []
    };
  };

  /* The @graph the head already declares. */
  const graph = () => {
    const el = document.querySelector('script[type="application/ld+json"]');
    if (!el) return [];
    try {
      const data = JSON.parse(el.textContent);
      if (data && Array.isArray(data['@graph'])) return data['@graph'];
      return data ? [data] : [];
    } catch (e) {
      return [];
    }
  };
  const node = type => graph().filter(entry => entry && entry['@type'] === type)[0] || null;

  /* The machine-signal block, the same tokens /index.md carries. */
  const signal = () => {
    const found = {};
    const walker = document.createTreeWalker(document.documentElement, NodeFilter.SHOW_COMMENT);
    let current = walker.nextNode();
    while (current) {
      const body = String(current.data || '').trim();
      if (body.indexOf('machine-signal') === 0) {
        body.split('\n').forEach(line => {
          const pair = /^([a-z_]+)=(.*)$/.exec(line.trim());
          if (pair && !(pair[1] in found)) found[pair[1]] = pair[2].trim();
        });
        break;
      }
      current = walker.nextNode();
    }
    return found;
  };

  const sectionOf = id => {
    const heading = document.getElementById(id);
    return heading && heading.closest ? heading.closest('section') : null;
  };
  const paragraphsOf = block => (block ? [...block.querySelectorAll('p')].map(text).join(' ') : '');

  /* Profile facts: JSON-LD first, the machine-signal tokens for the few fields
     the graph does not model (cloud split, location scope, availability). */
  const getProfile = () => {
    const person = node('Person') || {};
    const tokens = signal();
    const address = person.address || {};
    const faits = faitsModele() || {};
    const out = {
      readOnly: true,
      name: clean(person.name) || faits.name || '',
      role: clean(person.jobTitle) || faits.role || '',
      basedIn: clean(address.addressLocality) || faits.basedIn || '',
      locations: list(tokens.location).length ? list(tokens.location) : (faits.locations || []),
      availability: clean(tokens.availability) || faits.availability || '',
      primaryCloud: clean(tokens.primary_cloud) || faits.primaryCloud || '',
      secondaryClouds: list(tokens.secondary_clouds).length ? list(tokens.secondary_clouds) : (faits.secondaryClouds || []),
      languages: Array.isArray(person.knowsLanguage) ? person.knowsLanguage.map(clean)
        : (list(tokens.languages).length ? list(tokens.languages) : (faits.languages || [])),
      realisations: realisations(),
      links: {}
    };
    if (person.url) out.links.home = person.url;
    const md = document.querySelector('a[href$="/index.md"][href^="http"]') ||
               document.querySelector('a[href$="/index.md"]');
    if (md) out.links.indexMd = md.href;
    const note = paragraphsOf(sectionOf('availability')) || faits.availabilityNote || '';
    if (note) out.availabilityNote = note;
    return out;
  };

  /* The eighteen projects, read from data/projects.json first so the tool stays
     in sync with the published inventory whatever the Projets window DOM looks
     like; the cards remain the fallback when the fetch cannot run (file://).
     Inventory fields the page leaves empty stay absent here, the same
     convention projects.md uses (unknown, not no). */
  const listProjects = async () => {
    try {
      const res = await donnees('projects.json');
      if (res.ok) {
        const data = await res.json();
        /* Bilingual fields are {en, fr} objects in the JSON: flatten them with
           the language the page is showing, and keep the French description
           alongside the English one the same way the cards do. */
        const lang = (document.documentElement.lang || 'en').slice(0, 2);
        const bi = v => {
          if (v == null) return '';
          if (typeof v === 'object') return clean(lang === 'fr' ? v.fr : v.en) || clean(v.en) || clean(v.fr);
          return clean(v);
        };
        const items = (data && Array.isArray(data.projects) ? data.projects : []).map(p => {
          const item = { name: clean(p.name), description: bi(p.description) };
          if (p.description && typeof p.description === 'object') {
            const fr = clean(p.description.fr);
            if (fr && fr !== item.description) item.descriptionFr = fr;
          }
          if (p.language) item.stack = bi(p.language);
          if (p.license) item.license = bi(p.license);
          if (p.github) item.github = p.github;
          if (p.marketplace) item.marketplace = p.marketplace;
          if (p.homepage) item.homepage = p.homepage;
          if (p.maintained) item.maintained = bi(p.maintained);
          if (p.lastUpdate) item.lastUpdated = clean(p.lastUpdate);
          return item;
        }).filter(item => item.name);
        if (items.length) return items;
      }
    } catch (e) { /* file:// or offline: fall through to the DOM cards. */ }
    return [...document.querySelectorAll('.proj-card')].map(card => {
    const item = { name: text(card.querySelector('.proj-name')) };
    const description = card.querySelector('.proj-desc .proj-l[data-lang="en"]');
    const descriptionFr = card.querySelector('.proj-desc .proj-l[data-lang="fr"]');
    if (description) item.description = text(description);
    if (descriptionFr) item.descriptionFr = text(descriptionFr);
    [...card.querySelectorAll('.proj-f')].forEach(field => {
      const label = field.querySelector('dt');
      const value = field.querySelector('dd');
      if (!label || !value || value.classList.contains('proj-empty')) return;
      const key = label.getAttribute('data-en');
      if (key === 'Language / stack') item.stack = text(value);
      else if (key === 'Maintained') item.maintained = text(value);
      else if (key === 'Last update') item.lastUpdated = text(value);
    });
    [...card.querySelectorAll('.proj-actions a[href]')].forEach(link => {
      const host = hostOf(link.href);
      if (host === 'github.com') item.github = link.href;
      else if (host.indexOf('hermes-agent.') === 0) item.marketplace = link.href;
    });
    return item;
  }).filter(item => item.name);
  };

  /* Repli synchrone, avant que le modele soit la : cartes deja peintes sur
     /pro/, ou les trois dossiers deja publies dans #selected-work a la racine.
     Ce sont des faits ecrits dans la page, rien n'est invente. */
  const IDS_CAS = {
    'case-lab': 'k3s-platform',
    'case-doit': 'doit-international',
    'case-cloudreach': 'cloudreach'
  };
  const depuisLaPage = () => {
    const cartes = [...document.querySelectorAll('.rl-card')].map(c => c._rlEntree).filter(Boolean);
    if (cartes.length) return cartes;
    const trouves = new Map();
    [...document.querySelectorAll('.retro-case')].forEach(article => {
      const brut = article.getAttribute('aria-labelledby') || '';
      const cle = brut.replace(/-fr$/, '');
      if (!(cle in IDS_CAS)) return;
      const preferre = (langue() === 'fr') === /-fr$/.test(brut);
      const deja = trouves.get(cle);
      if (deja && deja.preferre && !preferre) return;
      const meta = text(article.querySelector('.retro-meta'));
      const parts = meta.split(' - ');
      trouves.set(cle, {
        preferre: preferre,
        id: IDS_CAS[cle],
        titre: text(article.querySelector('h3')),
        organisation: clean(parts[0]),
        periode: clean(parts.slice(1).join(' - ')),
        role: text(article.querySelector('p')),
        impact: '', resultat: '', tags: []
      });
    });
    return [...trouves.values()];
  };
  /* Les realisations viennent de projetsPhares[] du modele, sur les deux
     pages : la racine n'a pas de #realisations mais lit le meme fichier que
     les cartes de /pro/. Les cartes deja peintes restent le repli hors ligne. */
  const realisations = () => {
    const block = document.getElementById('realisations');
    const model = block && block._rlModel;
    const lang = (document.documentElement.lang || 'en').slice(0, 2);
    const bi = v => {
      if (v == null) return '';
      if (typeof v !== 'object') return clean(v);
      if (Array.isArray(v)) return v.map(clean).join(' ');
      return clean(lang === 'fr' ? v.fr : v.en) || clean(v.en) || clean(v.fr);
    };
    const liste = v => {
      if (v == null) return [];
      if (typeof v === 'string') return [clean(v)];
      const courant = lang === 'fr' ? v.fr : v.en;
      const a = Array.isArray(courant) ? courant
        : (Array.isArray(v.en) ? v.en : (Array.isArray(v.fr) ? v.fr : []));
      return a.map(clean).filter(Boolean);
    };
    const sources = Array.isArray(modele && modele.projetsPhares) ? modele.projetsPhares
      : (Array.isArray(model) ? model : depuisLaPage());
    return sources.map(p => {
      const item = {
        id: clean(p.id),
        titre: bi(p.titre),
        organisation: bi(p.organisation),
        periode: bi(p.periode),
        impact: bi(p.impact),
        role: bi(p.role),
        resultat: bi(p.resultat),
        tags: liste(p.tags)
      };
      const contexte = liste(p.contexte);
      if (contexte.length) item.contexte = contexte;
      const detail = liste(p.detail);
      if (detail.length) item.detail = detail;
      const question = liste(p.askMeAbout);
      if (question.length) item.askMeAbout = question;
      if (typeof p.diagramme === 'string' && p.diagramme.trim()) item.diagramme = clean(p.diagramme);
      return item;
    }).filter(item => item.id || item.titre);
  };
  /* Contact links, classified by host and scheme rather than by label, so the
     tool matches whatever the Contact section publishes. Two paragraphs carry
     meaning and both are read by content rather than by position: `note` stays
     the closing paragraph of the section, the node the harness compares, and
     `rule` is the paragraph holding the reading-check token, which is the rule
     the page states about contact. Both travel verbatim and nothing here acts
     on them. */
  const getContact = () => {
    const out = { readOnly: true, requiresHumanAction: true };
    const block = sectionOf('contact');
    if (block) {
      [...block.querySelectorAll('a[href]')].forEach(link => {
        const href = String(link.getAttribute('href') || '');
        if (/^mailto:/i.test(href)) {
          if (!out.email) out.email = href.replace(/^mailto:/i, '');
          return;
        }
        const host = hostOf(href);
        if (/(^|\.)linkedin\.com$/.test(host)) { if (!out.linkedin) out.linkedin = link.href; }
        else if (/(^|\.)github\.com$/.test(host)) { if (!out.github) out.github = link.href; }
        else if (/(^|\.)hashnode\.com$/.test(host)) { if (!out.blog) out.blog = link.href; }
        else if (/\.pdf$/i.test(link.pathname || '')) { if (!out.cv) out.cv = link.href; }
      });
      const paragraphs = [...block.querySelectorAll('p')]
        .map(el => ({ el: el, body: text(el) }))
        .filter(entry => entry.body);
      const notes = paragraphs.map(entry => entry.body);
      if (notes.length) out.note = notes[notes.length - 1];
      /* `rule` is the note that tells a human how to write: since AT-COCO-1 it
         is the Coco paragraph of the Contact box, with the paragraph carrying
         the mailto link as the fallback. The Crisp box that closes the section
         holds a button, not a rule, so it is never picked here; `note` above
         keeps reading the last paragraph the harness compares. */
      const rule = paragraphs.filter(entry => entry.body.indexOf('Coco') >= 0)[0] ||
        paragraphs.filter(entry => [...entry.el.querySelectorAll('a[href]')]
          .some(link => /^mailto:/i.test(String(link.getAttribute('href') || ''))))[0];
      if (rule) out.rule = rule.body;
    }
    return out;
  };

  const tools = [{
    name: 'getProfile',
    description: 'Read only. Returns the profile facts the site publishes: name, role, base city, the locations he is open to, availability wording (never a rate, salary, start date or notice period), primary and secondary clouds, languages, the three selected work entries (from data/content-model.json when loaded, from the cases already published on the root page at first call), and the canonical links. On the Pro page (site root since at-agent-profile#152) the tools are registered only after the model arrives, so the first call already carries the real facts.',
    annotations: { readOnlyHint: true },
    inputSchema: { type: 'object', properties: {}, additionalProperties: false },
    execute: getProfile
  }, {
    name: 'listProjects',
    description: 'Read only. Returns the open source projects the page publishes, each with its description (English and French), its stack when the page has one, and its GitHub repository and Marketplace listing where they exist. Empty inventory fields are omitted rather than guessed.',
    annotations: { readOnlyHint: true },
    inputSchema: { type: 'object', properties: {}, additionalProperties: false },
    execute: listProjects
  }, {
    name: 'getContact',
    description: 'Read only. Returns the published contact links: email, LinkedIn, GitHub, blog and CV PDF, plus two paragraphs of the Contact section read verbatim: `rule`, the closing note that tells a human how to write to him (it asks the reader to say hello to Coco), and `note`, the last paragraph of the section. Nothing is sent and no form is filled: writing to Alexandre stays a human action.',
    annotations: { readOnlyHint: true },
    inputSchema: { type: 'object', properties: {}, additionalProperties: false },
    execute: getContact
  }];

  const enregistrer = () => {
    tools.forEach(tool => {
      try {
        const pending = context.registerTool(tool);
        if (pending && typeof pending.catch === 'function') pending.catch(() => {});
      } catch (e) {
        /* A build with a different signature must not break the page. */
      }
    });
  };
  if (location.pathname.indexOf('/legacy/') >= 0) {
    /* Page retro : enregistrement synchrone, comme la racine l'etait avant #152. */
    enregistrer();
  } else {
    chargement.then(modele => { if (modele) enregistrer(); });
  }
})();
