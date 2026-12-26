/* Harness for the homepage suite: DOM handles, helpers, the runner and the
   shared test registry. It is a classic script and loads before every suite
   file. Test bodies are evaluated in the suites own script scope, so the
   helpers they call are published on window at the end of this file, and
   everything the bodies never touch stays private here. The run itself is
   started by the last script in tests.html, once every suite has pushed its
   entries. */
(() => {
  const frame = document.getElementById('app');
  const tbody = document.getElementById('results');
  const summary = document.getElementById('summary');
  const errors = [];
  let passed = 0;
  let failed = 0;

  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const waitFor = async (predicate, timeout = 1000) => {
    const start = Date.now();
    while (Date.now() - start < timeout) {
      try { if (predicate()) return true; } catch (e) {}
      await sleep(40);
    }
    return false;
  };
  const w = () => frame.contentWindow;
  const d = () => frame.contentWindow.document;
  const q = sel => d().querySelector(sel);
  const qa = sel => [...d().querySelectorAll(sel)];
  /* AT-SCROLL-1: above 600px the main window scrolls its visible language
     panel, under 600px the page scrolls. AT-V2-PORTAL-POLISH-1: the retro
     sheet of that panel scrolls its own .retro-scroll, so the host under test
     is the panel when it overflows and the sheet panel inside it otherwise. */
  const mainPanel = () => d().querySelector('.win .lang:not([hidden])');
  const panelScroller = () => {
    const p = mainPanel();
    if (!p) return null;
    if (p.scrollHeight - p.clientHeight > 1) return p;
    const sheet = p.querySelector('.retro-page .retro-scroll');
    return sheet && sheet.scrollHeight - sheet.clientHeight > 1 ? sheet : null;
  };
  const spriteLoaded = async () => {
    const el = q('#minos');
    if (!el) return false;
    const url = w().getComputedStyle(el).backgroundImage.replace(/^url\(["']?/, '').replace(/["']?\)$/, '');
    if (!url || new URL(url).origin !== w().location.origin) return false;
    /* AT-TESTS-FLAKE-1: the bitmap is waited for, then decoded, then read.
       The three steps used to be one 2000 ms race: decode() against a
       naturalWidth poll. A sheet still on the wire after two seconds made that
       race say "no sprite" about a sprite the pet was painting, which is how
       xp_context_menu failed once in seven passes on a loaded machine. The
       wait is now the load itself, with the 4000 ms headroom the other
       recovery budgets of this harness take, and the assertion is unchanged:
       same origin, the real 576x936 sheet, and it has to decode. */
    const img = new (w().Image)();
    const settled = new Promise(resolve => {
      img.onload = () => resolve(true);
      img.onerror = () => resolve(false);
    });
    img.src = url;
    const loaded = img.complete && img.naturalWidth > 0 ? true : await Promise.race([
      settled,
      (async () => {
        const start = Date.now();
        while (Date.now() - start < 4000) {
          if (img.naturalWidth) return true;
          await sleep(40);
        }
        return false;
      })()
    ]);
    if (!loaded) return false;
    const decoded = await img.decode().then(() => true, () => false);
    return decoded && img.naturalWidth === 576 && img.naturalHeight === 936;
  };
  const visible = el => {
    if (!el) return false;
    const cs = w().getComputedStyle(el);
    return cs.display !== 'none' && cs.visibility !== 'hidden' && el.getClientRects().length > 0;
  };
  const hidden = el => !visible(el);
  const cssPseudo = (sel, pseudo, prop) => {
    const el = q(sel);
    return el ? w().getComputedStyle(el, pseudo).getPropertyValue(prop) : '';
  };
  /* AT-SPLIT-1: the stylesheets live in css/ files, so a test that asserts a
     rule is declared reads the served stylesheets and any inline block as one
     string. The raw file text is preferred over the CSSOM re-serialisation so
     the assertions keep seeing the source they were written against; a sheet
     the fetch could not read falls back to its rules. */
  const stylesText = async () => {
    const doc = d();
    const inline = [...doc.querySelectorAll('style')].map(el => el.textContent || '');
    const links = [...doc.querySelectorAll('link[rel~="stylesheet"][href]')].map(link => link.href);
    const served = await Promise.all(links.map(href =>
      fetch(href).then(res => (res.ok ? res.text() : '')).catch(() => '')));
    const sheets = served.some((body, i) => !body && links[i])
      ? [...doc.styleSheets].map(sheet => {
          try { return [...sheet.cssRules].map(rule => rule.cssText).join('\n'); } catch (e) { return ''; }
        }).join('\n')
      : '';
    return inline.concat(served.filter(Boolean), sheets ? [sheets] : []).join('\n');
  };
  const click = sel => { const el = q(sel); if (!el) throw new Error('missing ' + sel); el.click(); };
  /* The chosen language is persisted in localStorage, so a test that starts
     after a failure in a French block would inherit it. Each test that asserts
     English ids asks for English explicitly instead of assuming it. AT-LANG-1
     moved the control to one flag on the desktop strip, which advertises the
     other language, so asking for a language means clicking once and only
     when the page is not already on it. */
  const setLang = async lang => {
    if (w().document.documentElement.lang === lang) return true;
    click('#desk-lang');
    return waitFor(() => w().document.documentElement.lang === lang, 800);
  };
  const ensureEnglish = () => setLang('en');

  /* Machine-discoverability assertions, folded into chrome_and_removals so the
     harness keeps its ten named tests. Reads the iframe head, not the parent.
     Every JSON-LD claim is also checked against the page: a URL the graph
     asserts must be a link in the page, and the counts must match the content,
     so the markup cannot drift away from what is displayed. */
  const metadataChecks = async () => {
    const head = d().head;
    const meta = (attr, name) => {
      const el = head.querySelector('meta[' + attr + '="' + name + '"]');
      return el ? el.getAttribute('content') : null;
    };
    const description = meta('name', 'description');
    const title = (head.querySelector('title') || {}).textContent;
    const ldEl = head.querySelector('script[type="application/ld+json"]');
    let graph = null;
    try { graph = ldEl ? JSON.parse(ldEl.textContent) : null; } catch (e) { graph = null; }
    const nodes = graph && Array.isArray(graph['@graph']) ? graph['@graph'] : [];
    const types = nodes.map(node => node && node['@type']);
    const has = type => types.indexOf(type) >= 0;
    const person = nodes.filter(node => node && node['@type'] === 'Person')[0] || null;
    const faq = nodes.filter(node => node && node['@type'] === 'FAQPage')[0] || null;
    const ldOk = !!graph && graph['@context'] === 'https://schema.org' &&
                 has('Person') && has('ProfilePage') && has('WebSite') && has('FAQPage');
    const socialOk = meta('property', 'og:type') === 'profile' &&
                     meta('property', 'og:title') === title &&
                     meta('property', 'og:description') === description &&
                     meta('property', 'og:url') === 'https://alexandre.tostivint.bzh/legacy/' &&
                     meta('name', 'twitter:card') === 'summary_large_image' &&
                     meta('name', 'twitter:title') === title &&
                     meta('name', 'twitter:description') === description &&
                     !!description;
    const ogImageUrl = 'https://alexandre.tostivint.bzh/img/og-card.png';
    const ogImageAlt = meta('property', 'og:image:alt');
    const badPunct = /[\u2013\u2014\u2026\u2018\u2019\u201C\u201D\u00AB\u00BB]/;
    const ogImageMetaOk = meta('property', 'og:image') === ogImageUrl &&
                          meta('property', 'og:image:type') === 'image/png' &&
                          meta('property', 'og:image:width') === '1200' &&
                          meta('property', 'og:image:height') === '630' &&
                          !!ogImageAlt && !badPunct.test(ogImageAlt) &&
                          meta('name', 'twitter:image') === ogImageUrl &&
                          meta('name', 'twitter:image:alt') === ogImageAlt;
    const profileOk = meta('property', 'profile:first_name') === 'Alexandre' &&
                      meta('property', 'profile:last_name') === 'Tostivint' &&
                      meta('property', 'profile:username') === 'atostivint';
    const list = key => person && Array.isArray(person[key]) ? person[key] : [];
    const knows = list('knowsAbout');
    const credentials = list('hasCredential');
    const alumni = list('alumniOf');
    const owns = list('owns');
    const sameAs = list('sameAs');
    /* AT-TESTS-FLAKE-1: the URLs the graph claims as its own are not in the
       served markup: they appear once, in the ld+json, and
       js/projects-explorer.js creates the links from data/projects.json. That
       script is deferred, so its fetch does not hold the load event back: the
       links land around it, a few milliseconds before or after, and the 160 ms
       this harness waits after load covers them. Under contention the response
       comes back past that grace, which is how owns came back false with
       nothing else wrong in the same table. The wait below therefore waits for
       the links themselves, with the 4000 ms budget of the other recoveries,
       and a frame whose file never arrives still fails the owns row. The
       count is read from the graph, so a file that declares a tenth project
       waits for ten links instead of burning the budget on a ninth. */
    const ownsUrls = owns.map(o => o && o.url).filter(Boolean);
    await waitFor(() => {
      const now = new Set(qa('a[href]').map(a => a.getAttribute('href')));
      return ownsUrls.length === owns.length && ownsUrls.every(url => now.has(url));
    }, 4000);
    const hrefs = new Set(qa('a[href]').map(a => a.getAttribute('href')));
    const identity = ['https://www.linkedin.com/in/alexandretostivint/',
                      'https://x.com/atostivint',
                      'https://github.com/atostivint',
                      'https://hashnode.com/@atostivint',
                      'https://cv.alexandre.tostivint.bzh/resume.pdf'];
    /* The fourteen category labels of index.md stay in knowsAbout, and the
       concrete tokens the page states are not traded away against them.
       AT-V2-COHESION-1 renamed two of those labels in the page, and the
       structured data follows the page, not the other way round: the single
       "CI/CD" and "GitOps and AI agents" rows became "GitOps & CI/CD" and
       "AI & Agents", the split the ten user captures asked for. */
    const categories = ['AWS', 'Azure', 'GCP', 'Architecture', 'Security and governance',
                        'FinOps and advisory', 'Networking', 'IaC', 'Containers and Kubernetes',
                        'Serverless and eventing', 'Observability', 'GitOps & CI/CD', 'AI & Agents',
                        'Scripting and operations'];
    const tokens = ['Kubernetes', 'Terraform', 'FinOps', 'Well-Architected', 'MCP', 'RAG', 'LLMOps',
                    'AWS', 'IAM', 'Docker', 'GitHub Actions', 'Ansible'];
    const missing = categories.concat(tokens).filter(x => knows.indexOf(x) < 0);
    const knowsOk = !missing.length && new Set(knows).size === knows.length;
    const credentialsOk = credentials.length === 6 && credentials.every(c => !!c.url && hrefs.has(c.url));
    const alumniOk = alumni.length === 2 &&
                     alumni.every(a => /^https:\/\/www\.wikidata\.org\/wiki\/Q\d+$/.test(a.sameAs || ''));
    /* at-agent-profile#256: owns follows data/projects.json, nineteen
       published projects, the same count the window and listProjects
       rows below already assert. */
    const ownsOk = owns.length === 19 && owns.every(o =>
      o['@type'] === 'SoftwareSourceCode' && !!o.name && !!o.url && hrefs.has(o.url));
    /* AT-TESTS-FLAKE-1: the failing row is named. chrome_and_removals failed
       once in a contended run with owns=9/false and nothing else wrong, and a
       bare false cannot tell a missing link from a missing field. A failure of
       the count has no faulty node to name, so the count itself is printed
       with what the graph declares: a row can no longer come back empty. */
    const ownsNoLink = ownsUrls.filter(url => !hrefs.has(url)).map(url => url.split('/').pop());
    const ownsBadNode = owns.filter(o => !o || o['@type'] !== 'SoftwareSourceCode' ||
      !o.name || !o.url).map(o => (o && o.name) || '?');
    const ownsOff = [owns.length + ' declared',
                     ownsNoLink.length ? 'no link for ' + ownsNoLink.join('|') : '',
                     ownsBadNode.length ? 'bad node ' + ownsBadNode.join('|') : '']
      .filter(Boolean);
    const sameAsOk = sameAs.length === identity.length && identity.every(u => sameAs.indexOf(u) >= 0);
    /* The graph date is the one the footer prints in each language layer:
       same string, so the markup cannot claim a fresher page than the page. */
    const page = nodes.filter(node => node && node['@type'] === 'ProfilePage')[0] || null;
    const personImageUrl = 'https://alexandre.tostivint.bzh/img/profile.jpg';
    const personImageOk = !!person && person.image === personImageUrl;
    const pagePrimaryImageOk = !!page && !!page.primaryImageOfPage &&
                               page.primaryImageOfPage.url === ogImageUrl &&
                               page.primaryImageOfPage.width === 1200 &&
                               page.primaryImageOfPage.height === 630;
    const faqItems = faq && Array.isArray(faq.mainEntity) ? faq.mainEntity : [];
    const faqOk = faqItems.length === 4 && faqItems.every(q =>
      q['@type'] === 'Question' && !!q.name && !badPunct.test(q.name) &&
      q.acceptedAnswer && q.acceptedAnswer['@type'] === 'Answer' &&
      !!q.acceptedAnswer.text && !badPunct.test(q.acceptedAnswer.text));
    const dateModified = page && typeof page.dateModified === 'string' ? page.dateModified : '';
    const footers = qa('#lang-en footer.page, #lang-fr footer.page');
    const dateOk = /^\d{4}-\d{2}-\d{2}$/.test(dateModified) && footers.length === 2 &&
                   footers.every(f => f.textContent.indexOf(dateModified) >= 0);
    /* One label per language layer: check the one the visitor can actually see.
       AT-V2-PORTAL-1: the long page became one retro sheet per language, so the
       structure under test is that sheet: one .retro-page, its header, one
       tablist of four tabs and the four panels those tabs control, then the
       labelled sections and the three case articles the sheet still carries.
       Every tab is paired with its panel in the same layer, which is what the
       frame the visitor navigates rests on. */
    const layer = d().querySelector('#lang-' + w().document.documentElement.lang);
    const navTabs = layer ? [...layer.querySelectorAll('.retro-nav [role="tab"]')] : [];
    const tabPanels = layer ? [...layer.querySelectorAll('.retro-view[role="tabpanel"]')] : [];
    const pairsOk = !!layer && navTabs.length === 4 && tabPanels.length === 4 &&
      navTabs.every(tab => {
        const id = tab.getAttribute('aria-controls');
        const panel = id ? layer.querySelector('[id="' + id + '"]') : null;
        return !!panel && tabPanels.indexOf(panel) >= 0 &&
               panel.getAttribute('aria-labelledby') === tab.id &&
               panel.getAttribute('role') === 'tabpanel';
      });
    const semanticOk = !!layer &&
                       layer.querySelectorAll('.retro-page').length === 1 &&
                       layer.querySelectorAll('.retro-page > .retro-header').length === 1 &&
                       layer.querySelectorAll('.retro-page > .retro-nav[role="tablist"]').length === 1 &&
                       pairsOk &&
                       layer.querySelectorAll('section[aria-labelledby]').length === 7 &&
                       layer.querySelectorAll('article').length === 3;
    /* The sheet stays legible the way the profile did: no facts strip, the
       fourteen skill rows of the catalogue, and one panel open at a time. */
    const readabilityOk = !!layer &&
                          !layer.querySelector('.facts-strip') &&
                          layer.querySelectorAll('ul.skills-list > li').length === 14 &&
                          tabPanels.filter(panel => !panel.hasAttribute('hidden')).length === 1;
    /* AT-V2-PORTAL-POLISH-1: the portrait is the real bitmap of img/profile.jpg
       and it appears once, in the header of the sheet, where the "AT" monogram
       tile used to sit. The sheet of the visible language layer is the one
       under test, so the duplicate that .retro-intro used to carry is gone. */
    const heroPhoto = layer && layer.querySelector('.retro-header .retro-photo');
    const heroPhotoIntro = layer ? layer.querySelectorAll('.retro-intro .retro-photo').length : 0;
    const heroPhotoMono = layer ? layer.querySelectorAll('.retro-mono').length : 0;
    let heroPhotoOk = false;
    if (heroPhoto && visible(heroPhoto)) {
      const pu = new URL(heroPhoto.src, w().location.href);
      for (let i = 0; i < 10 && (!heroPhoto.complete || !heroPhoto.naturalWidth); i++) await sleep(50);
      heroPhotoOk = pu.origin === w().location.origin &&
                    pu.pathname.endsWith('/img/profile.jpg') &&
                    heroPhoto.naturalWidth === 256 && heroPhoto.naturalHeight === 256;
    }
    /* AT-HEADER-ROW-1: the header of the sheet is a single row on desktop.
       The portrait, the identity text and the action cluster used to leave
       the cluster on a second line at 1370px, which made the header two rows tall
       for an 88px photo and opened a dead band under it. Above 600px the row
       is asserted from the geometry, not from the declaration: the actions
       overlap the vertical band of the portrait, both flex containers are
       nowrap, and every button keeps its label on one line. Under 600px the
       header may fold (css/mobile.css), so only the absence of a sideways
       overflow of the header itself is asserted there.
       AT-HEADER-CV-1: the cluster carries three actions now, the primary
       "Me contacter" / "Get in touch", the secondary "Projets" / "Projects"
       and the secondary CV link that opens the public resume PDF. The row is
       only a row if the three of them stay inside it, so the desktop branch
       asserts the count, that each one paints a box inside the actions rect
       and inside the vertical band of the portrait, and that the CV anchor
       still points at the published PDF in a new tab. */
    const hdrHead = layer ? layer.querySelector('.retro-page > .retro-header') : null;
    const hdrActions = hdrHead ? hdrHead.querySelector('.retro-header-actions') : null;
    const hdrPhoto = hdrHead ? hdrHead.querySelector('.retro-photo') : null;
    const hdrBtn = hdrActions ? hdrActions.querySelector('.retro-btn-primary') : null;
    const hdrBtns = hdrActions
      ? [...hdrActions.querySelectorAll('.retro-btn-primary, .retro-btn-secondary')]
      : [];
    const hdrCv = hdrActions ? hdrActions.querySelector('a.retro-btn-secondary') : null;
    const hdrCvOk = !!hdrCv &&
                    hdrCv.getAttribute('href') === 'https://cv.alexandre.tostivint.bzh/resume.pdf' &&
                    hdrCv.getAttribute('target') === '_blank' &&
                    /\bnoopener\b/.test(hdrCv.getAttribute('rel') || '') &&
                    hdrCv.textContent.trim() === 'CV (PDF)';
    let headerRowOk = false;
    let headerRowDetail = 'no header';
    if (hdrHead && hdrActions && hdrPhoto && hdrBtn && visible(hdrHead)) {
      const hcs = w().getComputedStyle(hdrHead);
      const acs = w().getComputedStyle(hdrActions);
      const bcs = w().getComputedStyle(hdrBtn);
      const noOverflowX = hdrHead.scrollWidth <= hdrHead.clientWidth + 1;
      const actionsNowrap = acs.flexWrap === 'nowrap' && bcs.whiteSpace === 'nowrap';
      const headRect = hdrHead.getBoundingClientRect();
      if (headRect.width >= 600) {
        const pRect = hdrPhoto.getBoundingClientRect();
        const aRect = hdrActions.getBoundingClientRect();
        const oneRow = hcs.flexWrap === 'nowrap' && hcs.flexDirection === 'row' &&
                       aRect.top < pRect.bottom && aRect.bottom > pRect.top;
        /* the three actions of AT-HEADER-CV-1 sit inside the cluster rect and
           inside the band of the portrait: a button pushed to a second line
           would break one of the two */
        const btnsInRow = hdrBtns.length === 3 && hdrBtns.every(b => {
          const r = b.getBoundingClientRect();
          return r.width > 0 && r.height > 0 &&
                 r.left >= aRect.left - 1 && r.right <= aRect.right + 1 &&
                 r.top < pRect.bottom && r.bottom > pRect.top;
        });
        headerRowOk = oneRow && actionsNowrap && noOverflowX && btnsInRow && hdrCvOk;
        headerRowDetail = 'wide ' + hcs.flexWrap + '/' + Math.round(aRect.top - pRect.top) +
                          '/' + noOverflowX + '/' + actionsNowrap + '/' + hdrBtns.length +
                          '/' + btnsInRow + '/cv=' + hdrCvOk;
      } else {
        headerRowOk = noOverflowX && !!hdrCv;
        headerRowDetail = 'narrow ' + Math.round(headRect.width) + '/' + noOverflowX +
                          '/cv=' + !!hdrCv;
      }
    }
    const stats = qa('a[href="stats.html"]');
    const statsLink = layer && layer.querySelector('footer a[href="stats.html"]');
    /* AT-V2-COHESION-1: the closing line of the sheet used to print both
       languages at once ("Propriétés du système / System Properties"). It now
       carries data-en / data-fr, so js/lang.js writes the label of the layer on
       screen and only that one; the test reads it in the language the document
       declares. */
    const layerLang = w().document.documentElement.lang === 'fr' ? 'fr' : 'en';
    const statsOk = stats.length === 2 && !!statsLink && visible(statsLink) &&
                    statsLink.textContent.trim() ===
                      (layerLang === 'fr' ? 'Propriétés du système' : 'System Properties');
    /* Crawler files: the head advertises the local icon, and the two plain
       text files are fetched from the same origin as the page. fetch is used
       instead of XHR because the harness runs under http.server; a file://
       run has no origin to test and is not the documented way to run it. */
    const iconEl = head.querySelector('link[rel~="icon"]');
    const iconHref = iconEl ? iconEl.getAttribute('href') : null;
    const iconOk = !!iconEl && iconHref === '/favicon.ico' && iconEl.getAttribute('sizes') === 'any';
    let iconServed = false;
    let robotsOk = false;
    let llmsOk = false;
    let sitemapOk = false;
    let robotsDetail = 'not fetched';
    let llmsDetail = 'not fetched';
    let sitemapDetail = 'not fetched';
    try {
      const iconRes = await fetch(new URL('/favicon.ico', w().location.href), { cache: 'no-store' });
      iconServed = iconRes.status === 200;
    } catch (e) { iconServed = false; }
    try {
      const robotsRes = await fetch(new URL('/robots.txt', w().location.href), { cache: 'no-store' });
      const robotsText = robotsRes.status === 200 ? await robotsRes.text() : '';
      const hasSitemap = /^Sitemap:\s*https:\/\/alexandre\.tostivint\.bzh\/sitemap\.xml\s*$/m.test(robotsText);
      const hasAiBots = ['OAI-SearchBot', 'GPTBot', 'PerplexityBot', 'ClaudeBot']
        .every(bot => robotsText.indexOf('User-agent: ' + bot) >= 0);
      robotsOk = robotsRes.status === 200 && hasSitemap && hasAiBots;
      robotsDetail = robotsRes.status + '/' + hasSitemap + '/' + hasAiBots;
    } catch (e) { robotsDetail = 'error'; }
    try {
      const llmsRes = await fetch(new URL('/llms.txt', w().location.href), { cache: 'no-store' });
      const llmsText = llmsRes.status === 200 ? await llmsRes.text() : '';
      llmsOk = llmsRes.status === 200 &&
               llmsText.indexOf('https://alexandre.tostivint.bzh/index.md') >= 0 &&
               llmsText.indexOf('https://cv.alexandre.tostivint.bzh/resume.pdf') >= 0 &&
               !badPunct.test(llmsText);
      llmsDetail = llmsRes.status + '/' + llmsOk;
    } catch (e) { llmsDetail = 'error'; }
    try {
      const sitemapRes = await fetch(new URL('/sitemap.xml', w().location.href), { cache: 'no-store' });
      const sitemapText = sitemapRes.status === 200 ? await sitemapRes.text() : '';
      /* The sitemap is parsed as XML, not matched with regexes, and the
         lastmod dates are no longer pinned: the frozen list broke on every
         sitemap edit (#142 added /pro/ia.html and moved the homepage lastmod
         to 2026-12-17, which turned chrome_and_removals red on a valid
         file). The contract kept here is the set of advertised URLs, a well
         formed urlset in the sitemap namespace, and one well formed
         YYYY-MM-DD lastmod per entry; the dates themselves follow the pages
         and are deliberately not frozen. */
      /* #258: /legacy/* leaves the sitemap (noindex pages stay reachable). */
      const expected = ['https://alexandre.tostivint.bzh/',
                        'https://alexandre.tostivint.bzh/pro/ia.html',
                        'https://alexandre.tostivint.bzh/index.md',
                        'https://alexandre.tostivint.bzh/projects.md'];
      const xml = new DOMParser().parseFromString(sitemapText, 'application/xml');
      const root = xml.documentElement;
      const wellFormed = xml.getElementsByTagName('parsererror').length === 0 &&
                         !!root && root.nodeName === 'urlset' &&
                         root.namespaceURI === 'http://www.sitemaps.org/schemas/sitemap/0.9';
      const entries = wellFormed ? Array.from(root.getElementsByTagName('url')) : [];
      const locs = entries.map(u => {
        const loc = u.getElementsByTagName('loc')[0];
        return loc ? loc.textContent.trim() : '';
      });
      const lastmods = entries.map(u => {
        const lm = u.getElementsByTagName('lastmod')[0];
        return lm ? lm.textContent.trim() : '';
      });
      const datesOk = entries.length > 0 && lastmods.every(d =>
        /^\d{4}-\d{2}-\d{2}$/.test(d) &&
        !isNaN(Date.parse(d + 'T00:00:00Z')) &&
        new Date(d + 'T00:00:00Z').toISOString().slice(0, 10) === d);
      const urlsOk = locs.length === expected.length &&
                     new Set(locs).size === locs.length &&
                     expected.every(u => locs.indexOf(u) >= 0);
      sitemapOk = sitemapRes.status === 200 && wellFormed && urlsOk && datesOk;
      sitemapDetail = sitemapRes.status + '/' + locs.length + '/' + lastmods.join(',');
    } catch (e) { sitemapDetail = 'error'; }
    let ogImageServed = false;
    let ogImageDetail = 'not fetched';
    try {
      const ogSrc = new URL('/img/og-card.png', w().location.href);
      const ogRes = await fetch(ogSrc, { cache: 'no-store' });
      const ogType = ogRes.headers.get('content-type') || '';
      const ogImg = new (w().Image)();
      ogImg.src = ogSrc.href;
      const ogDecoded = await Promise.race([
        ogImg.decode().then(() => true, () => false),
        new Promise(resolve => {
          const start = Date.now();
          const poll = () => {
            if (ogImg.naturalWidth) resolve(true);
            else if (Date.now() - start > 2000) resolve(false);
            else setTimeout(poll, 40);
          };
          poll();
        })
      ]);
      ogImageServed = ogRes.status === 200 && ogType.indexOf('image/png') >= 0 &&
                      ogDecoded && ogImg.naturalWidth === 1200 && ogImg.naturalHeight === 630;
      ogImageDetail = ogRes.status + '/' + ogImg.naturalWidth + 'x' + ogImg.naturalHeight;
    } catch (e) { ogImageDetail = 'error'; }
    return { ok: ldOk && socialOk && ogImageMetaOk && ogImageServed &&
                 personImageOk && pagePrimaryImageOk && faqOk && semanticOk &&
                 readabilityOk && heroPhotoOk && heroPhotoIntro === 0 && heroPhotoMono === 0 &&
                 headerRowOk &&
                 profileOk && knowsOk && credentialsOk && alumniOk &&
                 ownsOk && sameAsOk && dateOk && statsOk &&
                 iconOk && iconServed && robotsOk && llmsOk && sitemapOk,
             detail: 'ld=' + ldOk + ' [' + types.join(',') + '], og/twitter=' + socialOk +
                     ', ogImage=' + ogImageMetaOk + '/' + ogImageServed + ' (' + ogImageDetail + ')' +
                     ', jsonImg=' + personImageOk + '/' + pagePrimaryImageOk +
                     ', faq=' + faqItems.length + '/' + faqOk + ', semantic=' + semanticOk +
                     ', read=' + readabilityOk + '/' + heroPhotoOk + '/' + heroPhotoIntro + heroPhotoMono +
                     ', headerRow=' + headerRowOk + ' (' + headerRowDetail + ')' +
                     ', profile=' + profileOk + ', knows=' + knows.length + '/' + knowsOk +
                     (missing.length ? ' missing:' + missing.join('|') : '') +
                     ', creds=' + credentials.length + '/' + credentialsOk +
                     ', alumni=' + alumni.length + '/' + alumniOk +
                     ', owns=' + owns.length + '/' + ownsOk +
                     (ownsOk ? '' : ' [' + ownsOff.join('|') + ']') +
                     ', sameAs=' + sameAs.length + '/' + sameAsOk +
                     ', date=' + dateModified + '/' + dateOk +
                     ', stats=' + statsOk + ' (' + stats.length + ')' +
                     ', icon=' + iconOk + '/' + iconServed + ' (' + iconHref + ')' +
                     ', robots=' + robotsOk + ' (' + robotsDetail + ')' +
                     ', llms=' + llmsOk + ' (' + llmsDetail + ')' +
                     ', sitemap=' + sitemapOk + ' (' + sitemapDetail + ')' };
  };

  /* AT-WEBMCP-1: the page publishes three read only WebMCP tools when the
     browser provides document.modelContext.registerTool, and stays inert
     everywhere else. The harness cannot install an API before the page's own
     script runs, so it re-runs that same script - found by the two identifiers
     it is the only one to use, inline or served from js/ - against a stand-in
     modelContext, then removes the stand-in. Nothing inside the page is
     stubbed, and every value the tools return is compared with the node it was
     read from, so a tool cannot drift away from what the page displays. */
  const webmcpChecks = async () => {
    const doc = d();
    /* AT-SPLIT-1: the block is a js/ module now, so an external script is
       fetched and matched by the same two identifiers as an inline one. */
    const marks = ['document.modelContext', 'context.registerTool'];
    const source = (await Promise.all([...doc.querySelectorAll('script')].map(el =>
      el.src ? fetch(el.src).then(res => (res.ok ? res.text() : '')).catch(() => '')
             : (el.textContent || ''))))
      .filter(src => marks.every(mark => src.indexOf(mark) >= 0))[0];
    if (!source) return { ok: false, detail: 'no modelContext script in the page' };
    const run = () => new (w().Function)(source)();
    const shadow = value => {
      try {
        w().Object.defineProperty(doc, 'modelContext', { value, configurable: true, writable: true });
        return true;
      } catch (e) { return false; }
    };
    const unshadow = () => { try { delete doc.modelContext; } catch (e) {} };
    const calls = [];
    const mock = { registerTool: tool => { calls.push(tool); return w().Promise.resolve(); } };
    const state = () => {
      const contact = doc.getElementById('contact');
      const projects = doc.getElementById('proj-detail');
      const contactLen = contact && contact.closest('section') ? contact.closest('section').innerHTML.length : 0;
      return contactLen + ':' + (projects ? projects.innerHTML.length : 0);
    };
    let names = [];
    let inert = false;
    let shape = false;
    let profileOk = false;
    let projectsOk = false;
    let contactOk = false;
    let readOnly = false;
    let detail = '';
    try {
      /* 1. No modelContext at all, then one without registerTool: the script
         has to register nothing and throw nothing. */
      const absent = shadow(undefined);
      run();
      const afterAbsent = calls.length;
      const partial = shadow({});
      run();
      inert = absent && partial && afterAbsent === 0 && calls.length === 0;

      /* 2. A modelContext that does have registerTool receives exactly three
         tools, each one read only, with no input. */
      shadow(mock);
      const before = state();
      run();
      names = calls.map(tool => tool && tool.name);
      const byName = {};
      calls.forEach(tool => { if (tool && tool.name) byName[tool.name] = tool; });
      const three = names.length === 3 && names.join(',') === 'getProfile,listProjects,getContact';
      shape = three && calls.every(tool => typeof tool.execute === 'function' &&
        tool.annotations && tool.annotations.readOnlyHint === true && tool.readOnlyHint === undefined &&
        tool.inputSchema && tool.inputSchema.type === 'object' &&
        !!tool.inputSchema.properties && Object.keys(tool.inputSchema.properties).length === 0 &&
        typeof tool.description === 'string' && tool.description.length > 40);

      const ld = doc.querySelector('script[type="application/ld+json"]');
      let person = null;
      try {
        const graph = JSON.parse(ld.textContent);
        person = (graph['@graph'] || []).filter(n => n && n['@type'] === 'Person')[0] || null;
      } catch (e) { person = null; }
      /* #contact is the heading; the links live in the section it titles. */
      const contactBlock = doc.getElementById('contact').closest('section');
      const contactLinks = [...contactBlock.querySelectorAll('a[href]')].map(a => a.getAttribute('href'));
      /* The note the tool carries is the closing paragraph of that section, so
         the harness reads the same paragraph and compares: the wording of the
         page is not frozen, the tool following it is. AT-V2-PORTAL-1 folded the
         agent section away, so the rule the page states about contact is now
         the closing note of the retro contact box, and the harness asserts that
         note rather than a sentence the refonte removed. */
      const contactNotes = [...contactBlock.querySelectorAll('p')]
        .map(p => String(p.textContent || '').replace(/\s+/g, ' ').trim()).filter(Boolean);
      const contactNote = contactNotes.length ? contactNotes[contactNotes.length - 1] : '';
      /* AT-COCO-1: the rule the page states about contact is no longer a token
         but the closing note, which asks the reader to say hello to Coco and
         opens her photo. The harness reads that note in the box it lives in, and
         asserts that the token `packet-capture` is nowhere in the contact text
         a person reads: it belongs to /index.md and AGENTS.md. */
      const cocoNote = contactBlock.querySelector('.retro-coco-note');
      const cocoButton = cocoNote ? cocoNote.querySelector('[data-coco-open]') : null;
      const contactRule = !!cocoNote && !!cocoButton &&
        /coco/i.test(cocoNote.textContent || '') &&
        cocoButton.getAttribute('aria-haspopup') === 'dialog' &&
        !/packet-capture/.test(contactBlock.textContent || '');
      /* The availability wording the tool publishes is the paragraph of the
         availability box, compared with the node it was read from. */
      const availabilityBlock = doc.getElementById('availability').closest('section');
      const availabilityNote = [...availabilityBlock.querySelectorAll('p')]
        .map(p => String(p.textContent || '').replace(/\s+/g, ' ').trim()).join(' ');

      const profile = three ? byName.getProfile.execute() : null;
      profileOk = !!profile && !!person && profile.readOnly === true &&
        profile.name === person.name && profile.role === person.jobTitle &&
        profile.basedIn === person.address.addressLocality &&
        profile.links.home === person.url &&
        /^https?:\/\/[^/]+\/index\.md$/.test(profile.links.indexMd || '') &&
        profile.locations.join(',') === 'Rennes,Paris,remote-EU' &&
        profile.primaryCloud === 'AWS' &&
        profile.secondaryClouds.join(',') === 'Azure,GCP' &&
        profile.languages.join(',') === 'fr,en' &&
        (person.knowsLanguage || []).join(',') === 'fr,en' &&
        profile.availability === 'on request' &&
        profile.availabilityNote === availabilityNote &&
        /on request/i.test(profile.availabilityNote || '') &&
        /never stated/i.test(profile.availabilityNote || '');

      /* listProjects is async since AT-WEBMCP-2 (it reads data/projects.json
         first), so the call is awaited here.
         AT-PROJ-5: the tool publishes the nineteen projects of projects.md,
         because data/projects.json is the agent-facing source.
         AT-PROJ-18: the Projets window renders those entries from the same
         file, so the tool is compared with the file and with what the two panes
         of the window actually show. None of the three holds a list of its own,
         and the comparison is made by project id because the list is grouped by
         category while the file is not. */
      const projects = three ? await byName.listProjects.execute() : null;
      let catalogue = [];
      try {
        const res = await fetch('data/projects.json', { cache: 'no-store' });
        const data = await res.json();
        catalogue = Array.isArray(data.projects) ? data.projects : [];
      } catch (e) { catalogue = []; }
      const variants = value => {
        if (value == null) return [];
        return typeof value === 'object' ? [value.en, value.fr].filter(Boolean) : [value];
      };
      const norm = value => String(value == null ? '' : value).replace(/\s+/g, ' ').trim();
      const jsonMarket = catalogue.filter(entry => !!entry.marketplace).map(entry => entry.marketplace);
      /* AT-PROJ-18: the two panes of the window are read back here. Every entry
         of the file has its row in the list and its card in the pane, and no
         row or card names a project the file does not publish. */
      const rendered = [...doc.querySelectorAll('#proj-detail .proj-card')].map(card => card.dataset.proj);
      const listed = [...doc.querySelectorAll('#proj-win .proj-item[data-proj]')].map(item => item.dataset.proj);
      const windowOk = catalogue.length === 19 &&
        rendered.length === catalogue.length && listed.length === catalogue.length &&
        catalogue.every(entry => rendered.indexOf(entry.id) >= 0 && listed.indexOf(entry.id) >= 0);
      projectsOk = Array.isArray(projects) && catalogue.length === 19 &&
        windowOk &&
        projects.length === catalogue.length &&
        projects.map(item => norm(item.name)).join('|') ===
          catalogue.map(entry => norm(entry.name)).join('|') &&
        projects.every(item => !!item.description && /^https:\/\/github\.com\/atostivint\//.test(item.github || '')) &&
        projects.filter(item => item.marketplace).length === jsonMarket.length &&
        jsonMarket.every(url => projects.some(item => item.marketplace === url)) &&
        projects.filter(item => item.marketplace)
          .every(item => /^https:\/\/hermes-agent\.nousresearch\.com\/marketplace\//.test(item.marketplace)) &&
        projects.every((item, i) => variants(catalogue[i].language).map(norm).indexOf(norm(item.stack)) >= 0 &&
                                    variants(catalogue[i].maintained).map(norm).indexOf(norm(item.maintained)) >= 0 &&
                                    norm(item.lastUpdated) === norm(catalogue[i].lastUpdate));

      const contact = three ? byName.getContact.execute() : null;
      contactOk = !!contact &&
        contact.email === 'alexandre@tostivint.bzh' &&
        contactLinks.indexOf('mailto:' + contact.email) >= 0 &&
        contact.linkedin === 'https://www.linkedin.com/in/alexandretostivint/' &&
        contact.github === 'https://github.com/atostivint' &&
        contact.blog === 'https://hashnode.com/@atostivint' &&
        contact.cv === 'https://cv.alexandre.tostivint.bzh/resume.pdf' &&
        contactLinks.indexOf(contact.linkedin) >= 0 && contactLinks.indexOf(contact.github) >= 0 &&
        contactLinks.indexOf(contact.blog) >= 0 && contactLinks.indexOf(contact.cv) >= 0 &&
        contact.readOnly === true && contact.requiresHumanAction === true &&
        contact.note === contactNote && contactRule;

      /* Read only means read only: a second call returns the same data and the
         Contact section and the Projets window are untouched. */
      const again = three ? JSON.stringify([await byName.listProjects.execute(), byName.getContact.execute()]) : '';
      const once = three ? JSON.stringify([projects, contact]) : 'x';
      readOnly = three && again === once && state() === before;

      detail = 'inert=' + inert + ', tools=' + names.join(',') + ', shape=' + shape +
               ', profile=' + profileOk + ', projects=' + projectsOk +
               ' (' + (Array.isArray(projects) ? projects.length : 0) + ' listProjects/' +
               catalogue.length + ' in data/projects.json, ' +
               rendered.length + ' rendered/' + listed.length + ' listed)' +
               ', contact=' + contactOk + ', readOnly=' + readOnly;
      return { ok: inert && shape && profileOk && projectsOk && contactOk && readOnly, detail };
    } finally {
      unshadow();
    }
  };

  /* AT-WATERMARK-1: the desktop carries a build watermark in its top right
     corner, the way a Windows preview release marks an evaluation build.
     Folded into chrome_and_removals, like the metadata checks, so the harness
     keeps its ten named tests. The box, the text of both languages and the
     build stamp are read back from the rendered page, not from the source: the
     stamp has to be a commit hash, the text has to follow the language toggle,
     and the corner the box takes has to be the bare band above the main
     window, so the window top stays below the bottom of the watermark in the
     three themes. The mobile rule removes it from 600 px down, where the page
     drops to one column. The frame is put back on the theme, the language and
     the width it was found on, so the rest of the test reads the state it
     expects. */
  const watermarkChecks = async () => {
    const root0 = d().documentElement;
    const theme0 = root0.getAttribute('data-theme') || 'xmas';
    const lang0 = root0.lang === 'fr' ? 'fr' : 'en';
    const probe = () => {
      const el = q('#desk-version');
      if (!el) return null;
      const cs = w().getComputedStyle(el);
      const r = el.getBoundingClientRect();
      return {
        el: el, cs: cs, r: r,
        gapRight: Math.round(d().documentElement.clientWidth - r.right),
        winTop: q('.win') ? q('.win').getBoundingClientRect().top : 0,
        noSelect: (cs.userSelect || 'none') === 'none'
      };
    };
    const spaced = el => el.textContent.replace(/\s+/g, ' ').trim();
    const first = probe();
    if (!first) return { ok: false, detail: 'no #desk-version in the page' };
    const build = ((q('#desk-version .dv-build') || {}).textContent || '').trim();
    const lines = qa('#desk-version .dv-line').length;
    const shapeOk = lines === 2 && first.el.getAttribute('role') === 'note' &&
                    first.cs.position === 'fixed' && first.cs.pointerEvents === 'none' &&
                    first.noSelect && first.cs.textAlign === 'right' &&
                    first.gapRight >= 0 && first.gapRight <= 24 &&
                    Math.round(first.r.top) <= 4 &&
                    Math.ceil(first.r.bottom) <= Math.round(first.winTop) &&
                    parseFloat(first.cs.opacity) >= 0.5 &&
                    /^[0-9a-f]{7,40}$/.test(build);
    /* legible on the wallpapers: white text over a dark halo, so the same rule
       reads on the Vortec space picture and on the lighter Mandriva gradient */
    const legibleOk = first.cs.color === 'rgb(255, 255, 255)' &&
                      first.cs.textShadow !== 'none' &&
                      first.cs.textShadow.indexOf('rgba(0, 0, 0') >= 0;
    await setLang('en');
    const enText = spaced(q('#desk-version'));
    const enOk = enText === 'agent-profile Insider Preview Evaluation copy. Build ' + build;
    await setLang('fr');
    const frText = spaced(q('#desk-version'));
    const frOk = frText === "agent-profile Insider Preview Version d'évaluation. Build " + build;
    const themes = [];
    for (const theme of ['xp', 'xp-dark', 'kde3']) {
      await setTheme(theme);
      /* the box is fixed to the viewport, the window is not: a scroll left
         behind by an earlier test would carry .win up under the watermark, so
         the comparison is made from the top of the page. */
      w().scrollTo(0, 0);
      const t = probe();
      themes.push(theme + ':' + (!!t && visible(t.el) && t.cs.color === 'rgb(255, 255, 255)' &&
        t.cs.textShadow !== 'none' && t.gapRight >= 0 && t.gapRight <= 24 &&
        Math.ceil(t.r.bottom) <= Math.round(t.winTop)));
    }
    /* the window keeps its 26 px top band down to 601 px, so the watermark
       holds its corner there; at 600 px the page drops to the one column
       mobile layout and the rule hides the box, like the status bar and the
       Recycle Bin. The frame draws a border around the page, so it is sized
       that much wider for the page itself to measure the width under test. */
    /* AT-TESTS-FLAKE-1: the sweep used to read the box 220 ms after the
       resize, and the one contention run that failed did it at 600 and 390
       with the frame still laid out at the width it had before: the box then
       read visible where the phone rule hides it. The wait is the frame's own
       viewport and the query that drops the page to one column, and the
       expected sequence below is unchanged. */
    const frameChrome = frame.offsetWidth - w().innerWidth;
    const widths = [];
    for (const width of [1370, 901, 900, 601, 600, 390]) {
      frame.style.width = (width + frameChrome) + 'px';
      await waitFor(() =>
        w().innerWidth === width &&
        w().matchMedia('(max-width: 600px)').matches === (width <= 600), 3000);
      const t = probe();
      const shown = !!t && visible(t.el);
      widths.push(width + ':' + shown);
    }
    frame.style.width = '';
    await sleep(150);
    await setTheme(theme0);
    await setLang(lang0);
    const widthsOk = widths.join(',') === '1370:true,901:true,900:true,601:true,600:false,390:false';
    const ok = shapeOk && legibleOk && enOk && frOk && first.noSelect &&
               widthsOk && themes.every(x => x.endsWith(':true'));
    return { ok: ok,
             detail: 'box=' + [shapeOk, legibleOk, 'r' + first.gapRight + 'px',
                       'top' + Math.round(first.r.top) + 'px',
                       'bottom' + Math.ceil(first.r.bottom) + '<=' + Math.round(first.winTop),
                       'lines' + lines, 'opacity' + first.cs.opacity].join('/') +
                     ', build=' + (build || 'none') + ', text=' + enOk + '/' + frOk +
                     ', themes=' + themes.join(',') + ', widths=' + widths.join(',') };
  };

  /* AT-CRISP-DEBUG-1: the widget script is swallowed where it is inserted,
     before the browser can fetch it. The harness used to let the tag in and
     pull it back out from a mutation observer; that is a race, because the
     script is already started when the observer runs, and on a warm connection
     the third party executed anyway, installed its runtime, and left the
     assertions reading a queue the widget had replaced. appendChild runs
     synchronously with the insertion, so the suite stays offline whatever the
     network does, and the paths it records are exactly the scripts the page
     tried to add. */
  const swallowCrisp = () => {
    const paths = [];
    const proto = w().Node.prototype;
    const append = proto.appendChild;
    proto.appendChild = function (node) {
      if (node && node.tagName === 'SCRIPT' && /client\.crisp\.chat/.test(node.src || '')) {
        paths.push(node.src);
        return node;
      }
      return append.call(this, node);
    };
    return {
      paths,
      stop() { proto.appendChild = append; }
    };
  };

  /* The Crisp support chat is a third party widget loaded on demand, so a cold
     load must request nothing from client.crisp.chat and must not even define
     the runtime. The click path is played against a MutationObserver that
     pulls the injected script back out before it can execute, so the harness
     never talks to the third party and stays offline: it checks the wiring,
     not the network. Folded into console_clean so the harness keeps its ten
     named tests. */
  const crispChecks = async () => {
    await ensureEnglish();
    await reloadFrame();
    const api = w().profileCrisp;
    if (!api) return { ok: false, detail: 'profileCrisp=missing' };
    const root = w().document.documentElement;
    const crispRequests = () => w().performance.getEntriesByType('resource')
      .map(entry => entry.name).filter(name => /client\.crisp\.chat/.test(name));
    const crispScripts = () => [...d().querySelectorAll('script[src]')]
      .map(script => script.src).filter(src => /client\.crisp\.chat/.test(src));

    /* Arrival: no script tag, no runtime, no network entry. */
    const requestsOnLoad = crispRequests().length;
    const idle = api.state === 'idle';
    const quiet = crispScripts().length === 0 && !w().$crisp && requestsOnLoad === 0;
    const wiring = api.websiteId === '-K4rlGkym4Yw7OXHl99n' &&
                   api.src === 'https://client.crisp.chat/l.js' &&
                   /#crisp-chatbox/.test(api.guard) &&
                   /display:\s*none\s*!important/.test(api.guard);

    /* Each theme reaches a contact call to action through the same selector:
       the desktop mail icon, the XP toolbar button, the KDE3 and macOS menu
       entries, and the two in page controls of the retro contact panel.
       AT-V2-PORTAL-1 replaced the old a[href="#contact"] anchors with a mailto
       link and the data-crisp-open chat button, so the harness reads those two
       rather than an anchor the tabbed page no longer carries. */
    const ctas = ['#desk-mail', '[data-tool="contact"]', '[data-nav="contact"]',
                  '[data-ma-nav="contact"]', 'a[href^="mailto:"]',
                  '[data-crisp-open]:not(html):not(body)'];
    const themeCounts = [];
    for (const theme of ['xp', 'xp-dark', 'kde3']) {
      root.dataset.theme = theme;
      await sleep(30);
      const reach = ctas.filter(sel => {
        const el = d().querySelector(sel);
        return !!el && el.matches(api.cta);
      });
      themeCounts.push(theme + ':' + reach.length + '/' + ctas.length);
    }
    const themesOk = themeCounts.every(entry => entry.endsWith(':' + ctas.length + '/' + ctas.length));

    /* One click on the XP toolbar Contact button: a single script, the site id
       set, the English locale pushed, the chat opened and the locale helper
       reading the page language. */
    root.dataset.theme = 'xp';
    const net = swallowCrisp();
    const injected = net.paths;
    const queue = () => (Array.isArray(w().$crisp) ? w().$crisp : []);
    d().querySelector('[data-tool="contact"]').click();
    await waitFor(() => injected.length > 0, 800);
    await sleep(60);
    const once = injected.length === 1 && injected[0] === 'https://client.crisp.chat/l.js';
    const siteId = w().CRISP_WEBSITE_ID === '-K4rlGkym4Yw7OXHl99n';
    const localeEn = queue().some(cmd => cmd[0] === 'config' && cmd[1] === 'locale' && cmd[2] && cmd[2][0] === 'en');
    const hooks = queue().some(cmd => cmd[0] === 'on' && cmd[1] === 'chat:opened') &&
                  queue().some(cmd => cmd[0] === 'on' && cmd[1] === 'chat:closed');
    const guardStyle = !!d().getElementById('crisp-bubble-guard');
    const opened = guardStyle && root.getAttribute('data-crisp-open') === 'true';

    /* The guard hides the default bubble while the chat is closed and only
       lifts while the chat is open, so #min-dock keeps the bottom right. */
    const probe = d().createElement('div');
    probe.id = 'crisp-chatbox';
    d().body.appendChild(probe);
    root.setAttribute('data-crisp-open', 'false');
    const bubbleHidden = w().getComputedStyle(probe).display === 'none';
    root.setAttribute('data-crisp-open', 'true');
    const bubbleShown = w().getComputedStyle(probe).display !== 'none';
    root.setAttribute('data-crisp-open', 'false');
    const bubbleBack = w().getComputedStyle(probe).display === 'none';
    probe.remove();

    /* The chat is now closed, so data-crisp-open is back to false. A second
       click on the same call to action must reopen it: the script is already
       injected, so the open command is replayed and no second tag appears. */
    const openCommands = () => queue().filter(cmd => cmd[0] === 'do' && cmd[1] === 'chat:open').length;
    const opensBefore = openCommands();
    d().querySelector('[data-tool="contact"]').click();
    /* AT-CLEANUP-1: a fixed 80ms sleep raced the click handler on a slow CI
       host and flapped the test. The wait is now on the condition the assertion
       reads, with a bounded timeout; reopenOk keeps asserting the same thing
       once the command has landed. */
    await waitFor(() => root.getAttribute('data-crisp-open') === 'true' &&
                        openCommands() === opensBefore + 1, 800);
    const reopenOk = root.getAttribute('data-crisp-open') === 'true' &&
                     openCommands() === opensBefore + 1 && injected.length === 1;
    const reopenSeen = root.getAttribute('data-crisp-open');
    const reopenCommands = openCommands();
    net.stop();

    /* Same wiring in French, after a real language switch: the locale helper
       and the pushed config follow the page. */
    await reloadFrame();
    await setLang('fr');
    const fr = w().profileCrisp;
    const netFr = swallowCrisp();
    const injectedFr = netFr.paths;
    d().querySelector('[data-ma-nav="contact"]').click();
    await waitFor(() => injectedFr.length > 0, 800);
    const localeFr = fr.locale() === 'fr' &&
      (Array.isArray(w().$crisp) ? w().$crisp : [])
        .some(cmd => cmd[0] === 'config' && cmd[1] === 'locale' && cmd[2] && cmd[2][0] === 'fr');
    const lazyFr = injectedFr.length === 1;
    netFr.stop();
    await reloadFrame();
    await ensureEnglish();

    /* AT-CRISP-DEBUG-1: the systray balloon js/crisp.js builds in script. It is
       one note whose body is a trigger and whose cross dismisses it, its label
       follows the page language, it stands aside while the chat is open, and a
       dismissal is remembered in one localStorage key. The cross also has to
       dismiss without opening the chat: the delegated listener runs in the
       capture phase, so the guard that reads it first is what the click below
       really checks. */
    const balloon = d().getElementById(api.callout);
    const balloonBody = balloon && balloon.querySelector('.crisp-callout-open');
    const balloonLabel = balloon && balloon.querySelector('.crisp-callout-text');
    const balloonCross = balloon && balloon.querySelector('.crisp-callout-x');
    const balloonDesk = w().innerWidth > 600;
    const balloonBuilt = !!balloon && balloon.getAttribute('role') === 'note' &&
                         !!balloonBody && balloonBody.matches(api.cta) && !!balloonCross;
    const balloonText = !!balloonLabel && balloonLabel.textContent === api.calloutText.en &&
                        api.calloutText.fr === 'Contactez-moi directement ici';
    const balloonShown = !balloonDesk || (!!balloon && w().getComputedStyle(balloon).display !== 'none');
    /* The two reloads above replaced the document, so the flag is written on
       the root that is current now: the old handle belongs to a document that
       is gone and the cascade would never see the attribute. */
    const live = d().documentElement;
    live.setAttribute('data-crisp-open', 'true');
    const balloonAside = !balloonDesk || w().getComputedStyle(balloon).display === 'none';
    live.setAttribute('data-crisp-open', 'false');
    const opensBeforeCross = queue().filter(cmd => cmd[0] === 'do' && cmd[1] === 'chat:open').length;
    if (balloonCross) balloonCross.click();
    await sleep(60);
    const balloonDismissed = !d().getElementById(api.callout) &&
                             w().localStorage.getItem(api.calloutKey) === 'off' &&
                             queue().filter(cmd => cmd[0] === 'do' && cmd[1] === 'chat:open').length === opensBeforeCross;
    w().localStorage.removeItem(api.calloutKey);
    const balloonOk = balloonBuilt && balloonText && balloonShown && balloonAside && balloonDismissed;

    const bubbleOk = bubbleHidden && bubbleShown && bubbleBack;
    return {
      ok: idle && quiet && wiring && themesOk && once && siteId && localeEn &&
          hooks && opened && bubbleOk && reopenOk && lazyFr && localeFr && balloonOk,
      detail: 'idle=' + idle + ', quiet=' + quiet + ', requests=' + requestsOnLoad +
              ', wiring=' + wiring + ', themes=' + themeCounts.join(' ') +
              ', click=' + [once, siteId, localeEn, hooks, opened].join('/') +
              ', bubble=' + [bubbleHidden, bubbleShown, bubbleBack].join('/') +
              ', reopen=' + [reopenSeen, reopenCommands, injected.length].join('/') +
              ', fr=' + [fr.locale(), localeFr].join('/') + ', lazyFr=' + lazyFr +
              ', balloon=' + [balloonBuilt, balloonText, balloonShown, balloonAside, balloonDismissed].join('/')
    };
  };

  function watch(win) {
    win.onerror = (msg) => errors.push(String(msg));
    if (win.console) win.console.error = (...args) => errors.push(args.map(String).join(' '));
  }

  function load(src) {
    return new Promise(resolve => {
      frame.onload = () => { watch(w()); setTimeout(resolve, 160); };
      frame.src = src || 'legacy/index.html';
    });
  }

  async function setTheme(theme) {
    await new Promise(resolve => {
      frame.onload = () => { watch(w()); setTimeout(resolve, 160); };
      w().localStorage.setItem('profile-theme', theme);
      w().location.reload();
    });
  }

  /* Same page, fresh document: load() rewrites the src attribute, which is a
     no-op when it already holds that value, so a real reload is used instead. */
  async function reloadFrame() {
    await new Promise(resolve => {
      frame.onload = () => { watch(w()); setTimeout(resolve, 160); };
      w().location.reload();
    });
  }

  /* First visit: nothing stored, so Christmas is the theme the page picks on
     its own (AT-XMAS-DEFAULT-1). */
  async function reloadWithoutTheme() {
    await new Promise(resolve => {
      frame.onload = () => { watch(w()); setTimeout(resolve, 160); };
      w().localStorage.removeItem('profile-theme');
      w().location.reload();
    });
  }

  /* Suites push [name, fn] here in document order, so the runner keeps the
     original execution order whichever file a test lives in. */
  window.__TESTS = [];
  const tests = window.__TESTS;

  function row(name, result) {
    const tr = document.createElement('tr');
    const tdName = document.createElement('td');
    const tdResult = document.createElement('td');
    const tdDetail = document.createElement('td');
    tdName.textContent = name;
    tdResult.textContent = result.ok ? 'PASS' : 'FAIL';
    tdResult.className = result.ok ? 'pass' : 'fail';
    tdDetail.textContent = result.detail;
    tr.append(tdName, tdResult, tdDetail);
    tbody.appendChild(tr);
  }

  async function run() {
    await load('legacy/index.html');
    for (const [name, fn] of tests) {
      let result;
      try { result = await fn(); }
      catch (e) { result = { ok: false, detail: String(e && e.message || e) }; }
      if (result.ok) passed += 1; else failed += 1;
      row(name, result);
      summary.textContent = passed + ' passed, ' + failed + ' failed';
      document.title = passed + ' passed, ' + failed + ' failed';
    }
  }

  /* Every helper a test body calls has to be a window property, because the
     bodies are evaluated in the suite scripts and resolve there first. The
     list is the exact set the ten bodies reference; watch, tbody, summary,
     passed and failed are harness only and stay private. */
  const published = {
    frame, errors, sleep, waitFor, w, d, q, qa, mainPanel, panelScroller,
    spriteLoaded, visible, hidden, cssPseudo, stylesText, click, setLang, ensureEnglish,
    metadataChecks, webmcpChecks, watermarkChecks, crispChecks, swallowCrisp,
    load, setTheme, reloadFrame, reloadWithoutTheme
  };
  for (const key of Object.keys(published)) window[key] = published[key];

  window.__runTests = run;
})();
