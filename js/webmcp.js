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
    const out = {
      readOnly: true,
      name: clean(person.name),
      role: clean(person.jobTitle),
      basedIn: clean(address.addressLocality),
      locations: list(tokens.location),
      availability: clean(tokens.availability),
      primaryCloud: clean(tokens.primary_cloud),
      secondaryClouds: list(tokens.secondary_clouds),
      languages: Array.isArray(person.knowsLanguage) ? person.knowsLanguage.map(clean) : list(tokens.languages),
      links: {}
    };
    if (person.url) out.links.home = person.url;
    const md = document.querySelector('a[href$="/index.md"][href^="http"]') ||
               document.querySelector('a[href$="/index.md"]');
    if (md) out.links.indexMd = md.href;
    const note = paragraphsOf(sectionOf('availability'));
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
      const res = await fetch('data/projects.json');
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
    description: 'Read only. Returns the profile facts this page publishes: name, role, base city, the locations he is open to, availability wording (never a rate, salary, start date or notice period), primary and secondary clouds, languages, and the canonical links to the page and to its /index.md twin.',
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

  tools.forEach(tool => {
    try {
      const pending = context.registerTool(tool);
      if (pending && typeof pending.catch === 'function') pending.catch(() => {});
    } catch (e) {
      /* A build with a different signature must not break the page. */
    }
  });
})();
