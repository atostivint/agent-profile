/* Site wide suite: language persistence and the four tab retro page it now
   heads, the forbidden punctuation sweep over the published files, horizontal
   overflow at three widths, and the console being clean, which also covers the
   Crisp chat. */
window.__TESTS.push(
    ['language_switch', async () => {
      /* AT-LANG-1 fix: one flag on the desktop strip replaces the two rail
         buttons, and the flag is now a real .ico bitmap with no white frame.
         There is no pressed state left to read, since the control advertises
         the language one click away, so the test checks that destination, the
         label in the current language, the URL the click produces, and a
         reload of the bare URL to prove localStorage still drives the first
         paint. */
      await load('legacy/index.html?lang=fr');
      const stored = () => { try { return w().localStorage.getItem('profile-lang'); } catch (e) { return null; } };
      const snap = () => {
        const t = q('#desk-lang');
        const img = t && t.querySelector('img');
        const lbl = t && t.querySelector('.desk-lbl');
        const r = img ? img.getBoundingClientRect() : { width: 0, height: 0 };
        let path = '';
        try { path = img ? new URL(img.src).pathname : ''; } catch (e) {}
        const cs = img ? w().getComputedStyle(img) : null;
        return {
          target: t ? t.dataset.lang : '', label: lbl ? lbl.textContent.trim() : '',
          aria: t ? t.getAttribute('aria-label') : '', title: t ? t.getAttribute('title') : '',
          file: path.split('/').pop(), box: Math.round(r.width) + 'x' + Math.round(r.height),
          fit: cs ? cs.objectFit : '', loaded: !!img && img.naturalWidth > 0,
          ico: /\.ico$/.test(path),
          frame: cs ? cs.borderTopWidth + '/' + cs.borderTopStyle + '/' + cs.backgroundColor : ''
        };
      };
      /* AT-RAIL-REMOVE-1: the sidebar is gone, so its two language buttons and
         its section links cannot come back. The language the page is showing
         is read from the layer it actually displays: the h1 of the French
         block in French, the English one in English (AT-PAGE-REORG-2 merged
         the old About me section into the intro, so the h1 is the heading
         that identifies the visible layer). */
      const sidebarGone = !q('#site-rail') && !q('.rail') && !q('#rail-toggle') &&
                          qa('.rail button[data-lang], .rail .lang-switch').length === 0;
      /* AT-V2-PORTAL-1: the page is one retro sheet now, so the heading is read
         from whichever h1 the page actually displays - the site header of the
         visible language layer - instead of from a layer id that the refonte
         may rename. */
      const heading = () => {
        const shown = qa('#lang-fr h1, #lang-en h1, .retro-header h1, .win h1').filter(el => visible(el));
        return shown.length ? shown[0].textContent.trim() : '';
      };
      const headingFr = heading();
      const urlFr = new URL(w().location.href).searchParams.get('lang');
      for (let i = 0; i < 10 && !snap().loaded; i++) await sleep(80);
      const fr = snap();
      /* A French page points at English, and says so in French. The flag is
         the US .ico, with no border and no background behind it. */
      const frOk = fr.file === 'flag-us.ico' && fr.ico && fr.frame === '0px/none/rgba(0, 0, 0, 0)' &&
                   fr.target === 'en' && fr.label === 'English' &&
                   fr.aria === "Passer à l'anglais" && fr.title === fr.aria;
      const frSized = fr.loaded && fr.box === '32x32' && fr.fit === 'contain';
      /* AT-NOTICE-1: the information bar carries the same language as the
         page, so the machine-readable link reads correctly in both. */
      const barLabel = () => { const el = q('#ie-infobar-msg'); return el ? el.textContent.trim() : ''; };
      const frBarText = barLabel();
      click('#desk-lang');
      await sleep(120);
      const headingEn = heading();
      const urlEn = new URL(w().location.href).searchParams.get('lang');
      const storedEn = stored();
      const en = snap();
      /* Now an English page points at French, and says so in English. */
      const enOk = en.file === 'flag-fr.ico' && en.ico && en.frame === '0px/none/rgba(0, 0, 0, 0)' &&
                   en.target === 'fr' && en.label === 'Français' &&
                   en.aria === 'Switch to French' && en.title === en.aria;
      const enBarText = barLabel();
      click('#desk-lang');
      await sleep(120);
      const headingBackFr = heading();
      const urlBackFr = new URL(w().location.href).searchParams.get('lang');
      const backFr = snap();
      const roundTrip = headingBackFr === 'Alexandre Tostivint' && urlBackFr === 'fr' && backFr.file === 'flag-us.ico' &&
                        stored() === 'fr';
      /* Persistence: no ?lang in the URL, so localStorage alone has to decide. */
      await load('legacy/index.html');
      const keptLang = w().document.documentElement.lang;
      const keptHeading = heading();
      const kept = snap();
      const persisted = keptLang === 'fr' && keptHeading === 'Alexandre Tostivint' && kept.file === 'flag-us.ico' &&
                        kept.label === 'English';
      /* AT-V2-PORTAL-1: the information bar is the one place left that sends
         agents to /index.md, so it has to survive the refonte in both
         languages. Its wording may be tightened, so the test reads the
         language it follows and the link it carries, not a frozen sentence. */
      const barLink = q('#ie-infobar-link');
      const barHref = barLink ? barLink.getAttribute('href') : '';
      const barLangOk = barHref === '/index.md' &&
                        frBarText.length > 0 && enBarText.length > 0 &&
                        frBarText !== enBarText &&
                        /agent/i.test(frBarText) && /agent/i.test(enBarText);
      /* AT-V2-PORTAL-1: the long human page became one retro sheet with a
         header and four tabs - Accueil, Realisations & Parcours, Competences,
         Travailler ensemble - switched by click, by the URL hash and by the
         arrow keys, one tabpanel visible at a time. The sheet, its tabs, its
         per tab content and the agent noise that had to leave the page are
         folded into this entry, the way the metadata checks are folded into
         chrome_and_removals, so the harness keeps its ten named tests. Tabs are
         addressed by id and panels by role, never by a sentence: both
         languages have to pass, and only the French catalogue is frozen. */
      const portal = await (async () => {
        /* AT-V2-PORTAL-1: the page is bilingual as two complete layers, so
           every id exists twice: the English set is bare, the French set
           carries the -fr suffix and js/lang.js hides the layer that is not
           shown. The sheet is therefore read in the layer the visitor has on
           screen, never in a bare id that may sit in the hidden one: inLayer()
           scopes a selector to that layer and sfx() names a panel-local id. */
        const tabs = ['accueil', 'parcours', 'competences', 'contact'];
        const langNow = () => (w().document.documentElement.lang === 'fr' ? 'fr' : 'en');
        const sfx = () => (langNow() === 'fr' ? '-fr' : '');
        const layerEl = () => q('#lang-' + langNow());
        const inLayer = sel => { const el = layerEl(); return el ? el.querySelector(sel) : null; };
        const qaIn = sel => { const el = layerEl(); return el ? [...el.querySelectorAll(sel)] : []; };
        const tabOf = t => inLayer('#tab-' + t + sfx());
        const viewOf = t => inLayer('#view-' + t + sfx());
        const shownTabs = () => tabs.filter(t => { const v = viewOf(t); return !!v && !v.hasAttribute('hidden'); });
        const activeTab = () => tabs.filter(t => tabOf(t) && tabOf(t).getAttribute('aria-selected') === 'true')[0] || '';
        const flat = el => (el ? el.textContent : '').replace(/\s+/g, ' ');
        /* The shell: one sheet, one header, one tablist, four tabs and four
           panels, each panel labelled by its own tab and each tab announcing
           the panel it controls. Accueil is the tab a bare URL opens. */
        const nav = inLayer('.retro-nav');
        const shellOk = !!inLayer('.retro-page') && !!inLayer('.retro-page .retro-header') &&
          !!nav && nav.getAttribute('role') === 'tablist' &&
          tabs.every(t => {
            const b = tabOf(t);
            const v = viewOf(t);
            if (!b || !v) return false;
            const label = v.getAttribute('aria-labelledby');
            return b.getAttribute('role') === 'tab' &&
                   b.getAttribute('aria-controls') === 'view-' + t + sfx() &&
                   v.getAttribute('role') === 'tabpanel' &&
                   (label === null || label === 'tab-' + t + sfx()) &&
                   (b.getAttribute('aria-selected') === 'true') === (t === 'accueil') &&
                   (v.hasAttribute('hidden') === (t !== 'accueil')) &&
                   (t === 'accueil' ? b.classList.contains('retro-tab-active')
                                    : !b.classList.contains('retro-tab-active') &&
                                      b.classList.contains('retro-tab'));
          });
        /* A click on each tab shows its panel, hides the other three, keeps
           one selected tab and puts the tab name in the URL hash. */
        const clicks = [];
        for (const t of tabs) {
          const b = tabOf(t);
          if (!b) { clicks.push(t + ':missing'); continue; }
          b.click();
          const open = await waitFor(() => { const v = viewOf(t); return !!v && visible(v); }, 900);
          const restHidden = tabs.filter(o => o !== t).every(o => {
            const v = viewOf(o);
            return !!v && v.hasAttribute('hidden') && hidden(v) &&
                   tabOf(o).getAttribute('aria-selected') === 'false' &&
                   !tabOf(o).classList.contains('retro-tab-active');
          });
          const one = shownTabs().length === 1 && shownTabs()[0] === t && activeTab() === t;
          clicks.push(t + ':' + (open && restHidden && one && w().location.hash === '#' + t));
        }
        /* A shared link opens its tab, and the bare URL opens Accueil again. */
        await load('legacy/index.html?v2=1#competences');
        const deepLink = activeTab() === 'competences' && visible(viewOf('competences')) &&
                         viewOf('accueil') !== null && viewOf('accueil').hasAttribute('hidden') &&
                         shownTabs().length === 1 && w().location.hash === '#competences';
        await load('legacy/index.html');
        const homeLink = activeTab() === 'accueil' && shownTabs().length === 1 &&
                         w().location.hash === '';
        /* Arrow keys walk the tablist: the panel, the hash, aria-selected and
           the focus all follow the arrow. */
        const arrow = async (from, key, to) => {
          const start = tabOf(from);
          const target = tabOf(to);
          if (!start || !target) return false;
          start.focus();
          start.dispatchEvent(new (w().KeyboardEvent)('keydown', { key, bubbles: true, cancelable: true }));
          const open = await waitFor(() => visible(viewOf(to)), 900);
          return open && w().location.hash === '#' + to && d().activeElement === target &&
                 target.getAttribute('aria-selected') === 'true' && activeTab() === to;
        };
        const keyRight = await arrow('accueil', 'ArrowRight', 'parcours');
        const keyLeft = await arrow('parcours', 'ArrowLeft', 'accueil');
        /* Accueil: the portrait, the three figure strip that opens the tab, the
           six missions the page answers for, and the three buttons to the other
           tabs (AT-CTA-BUTTONS-1 turned the bare links into buttons; the
           shortcut count below reads the data-tab of either shape).
           AT-V2-COHESION-1 moved the strip above the lede (BLUF) and gave the
           AI and agent platforms their own mission row, so the table has six
           rows and the strip still carries 300+, 10+ and 6. */
        click('#tab-accueil');
        await sleep(140);
        const homeView = viewOf('accueil');
        /* AT-V2-PORTAL-POLISH-1: the portrait is the bitmap of the header, the
           one copy of it the sheet carries, so the accueil tab is checked
           against the face of its own layer rather than against a duplicate it
           used to repeat beside the lede. */
        const portrait = inLayer('.retro-header .retro-photo');
        let portraitOk = false;
        if (portrait) {
          const src = new URL(portrait.src, w().location.href);
          for (let i = 0; i < 12 && !portrait.naturalWidth; i++) { portrait.loading = 'eager'; await sleep(80); }
          portraitOk = src.origin === w().location.origin && visible(portrait) &&
                       portrait.naturalWidth === 256 && portrait.naturalHeight === 256;
        }
        const homeText = flat(homeView);
        /* AT-V2-PORTAL-1: the missions are a table whose first cell is the
           mission name, a th[scope="row"], and whose second is the sentence: a
           row is one mission when it carries that header, whatever the number
           of td cells it also holds. Six of them since AT-V2-COHESION-1. */
        const missions = homeView
          ? qaIn('#view-accueil' + sfx() + ' table tr')
              .filter(tr => !!tr.querySelector('th[scope="row"]') || tr.querySelectorAll('td').length >= 2).length
          : 0;
        const figures = /300\+/.test(homeText) && /10\+/.test(homeText) && /\b6\b/.test(homeText);
        const shortcuts = homeView ? qaIn('#view-accueil' + sfx() + ' [data-tab], #view-accueil' + sfx() + ' a[href^="#"]').filter(el => {
          const value = (el.getAttribute('data-tab') || el.getAttribute('href') || '').replace(/^#/, '');
          return tabs.some(t => t === value || 'view-' + t === value);
        }).length : 0;
        /* AT-AI-WORKFLOW-LINK-1: the AI row of the same table carries the one
           control of the sheet that opens the Project Properties window in
           place, so "I work with AI" can be checked where it is claimed. The
           control has to sit in that row, be visible in the layer on screen,
           carry the label of that language, announce the dialog it controls,
           stand at least 24px tall, and a real click has to open the sheet on
           the local stats.html and give the closed sheet back. */
        const aiwf = inLayer('#view-accueil' + sfx() + ' [data-open-props]');
        const aiwfRow = aiwf ? aiwf.closest('tr') : null;
        const aiwfHead = aiwfRow ? aiwfRow.querySelector('th[scope="row"]') : null;
        const aiwfLabel = langNow() === 'fr'
          ? 'Voir comment je travaille avec l\'IA (Propriétés du projet)'
          : 'See how I work with AI (Project Properties)';
        const aiwfText = aiwf ? aiwf.textContent.replace(/\s+/g, ' ').trim() : '';
        const aiwfBox = aiwf ? aiwf.getBoundingClientRect() : { width: 0, height: 0 };
        const aiwfShape = !!aiwf && aiwf.tagName === 'BUTTON' && visible(aiwf) &&
                          aiwfText === aiwfLabel &&
                          aiwf.getAttribute('aria-haspopup') === 'dialog' &&
                          aiwf.getAttribute('aria-controls') === 'props-panel' &&
                          aiwfBox.width > 0 && aiwfBox.height >= 24;
        const aiwfPlace = !!aiwfHead && /AI architecture|Architecture IA/.test(aiwfHead.textContent);
        let aiwfOpens = false;
        if (aiwf) {
          const propsPanel = q('#props-panel');
          const propsFrame = q('#props-frame');
          aiwf.click();
          const opened = await waitFor(() => !!propsPanel && visible(propsPanel) && !!propsFrame &&
            !!propsFrame.getAttribute('src') &&
            new URL(propsFrame.getAttribute('src'), w().location.href).pathname.endsWith('stats.html'), 2000);
          const propsClose = q('#props-close');
          if (propsClose) propsClose.click();
          aiwfOpens = opened && await waitFor(() => hidden(propsPanel), 1000);
        }
        const homeOk = portraitOk && missions === 6 && figures && shortcuts >= 2 &&
                       aiwfShape && aiwfPlace && aiwfOpens;
        /* Parcours: the three realisations, the six certifications with their
           verification links, and the compact career and education block. */
        click('#tab-parcours');
        await sleep(140);
        const trackText = flat(viewOf('parcours'));
        const certs = qaIn('#view-parcours' + sfx() + ' a[href]').filter(a =>
          /certmetrics\.com|learn\.microsoft\.com/i.test(a.getAttribute('href') || '')).length;
        const trackOk = /DoiT International/i.test(trackText) && /Cloudreach/i.test(trackText) &&
                        /(ind[eé]pendant|independent|lab actuel)/i.test(trackText) &&
                        /ENSSAT/.test(trackText) && /Saint-Malo/.test(trackText) && certs === 6;
        /* AT-CAREER-TIMELINE-1: the career column is a vertical timeline now,
           so the test reads the five nodes of the layer on screen instead of
           the text alone. Four things are measured, the four claims of the
           ticket: five entries in reverse chronological order; the newest one
           opening on the role the user supplied, in the wording of the layer;
           the independent period bounded at Nov 2026; and the geometry - every
           entry on the same left edge, an 8px round node per entry centred on
           the 2px spine of that same entry, and the segments meeting with no
           gap, which is what makes the line continuous rather than five
           fragments. The numbers are the ones of css/portfolio.css, so a rule
           that moves the indent or the rhythm and forgets the node fails here.
        */
        const tl = inLayer('#view-parcours' + sfx() + ' .retro-tl');
        const tlItems = tl ? [...tl.querySelectorAll('.retro-tl-item')] : [];
        const tlYears = tlItems.map(li => {
          const y = li.querySelector('.retro-tl-years');
          return y ? y.textContent.replace(/\s+/g, ' ').trim() : '';
        });
        const tlExpect = langNow() === 'fr'
          ? ['nov. 2026 à aujourd\'hui', 'mai 2025 - nov. 2026', 'nov. 2020 - mai 2025',
             'oct. 2017 - nov. 2020', '2014 - 2017']
          : ['Nov 2026 to Present', 'May 2025 - Nov 2026', 'Nov 2020 - May 2025',
             'Oct 2017 - Nov 2020', '2014 - 2017'];
        const tlOrder = tlItems.length === tlExpect.length &&
                        tlYears.every((y, i) => y === tlExpect[i]);
        const tlNow = tlItems.length ? flat(tlItems[0]).replace(/\s+/g, ' ') : '';
        const tlNowOk = langNow() === 'fr'
          ? /Architecte Cloud Souverain/.test(tlNow) &&
            /Mission confidentielle - secteur public/.test(tlNow) &&
            /réseau, stockage et automatisation/.test(tlNow)
          : /Sovereign Cloud Architect/.test(tlNow) &&
            /Confidential engagement - public sector/.test(tlNow) &&
            /networking, storage, and automation/.test(tlNow);
        const tlGeom = tlItems.map(li => {
          const seg = w().getComputedStyle(li, '::before');
          const nod = w().getComputedStyle(li, '::after');
          const box = li.getBoundingClientRect();
          return {
            left: box.left, top: box.top, bottom: box.bottom, height: box.height,
            segL: parseFloat(seg.left), segW: parseFloat(seg.width), segBg: seg.backgroundColor,
            nodL: parseFloat(nod.left), nodW: parseFloat(nod.width), nodH: parseFloat(nod.height),
            nodR: nod.borderRadius, nodBg: nod.backgroundColor
          };
        });
        const tlSameEdge = tlGeom.every(g => Math.abs(g.left - tlGeom[0].left) <= 1);
        const tlCentred = tlGeom.every(g =>
          Math.abs((g.segL + g.segW / 2) - (g.nodL + g.nodW / 2)) <= 0.51 &&
          g.segW === 2 && g.nodW === 8 && g.nodH === 8 &&
          /^(50%|4px)$/.test(g.nodR) &&
          g.segBg !== 'rgba(0, 0, 0, 0)' && g.nodBg !== 'rgba(0, 0, 0, 0)');
        const tlJoin = tlGeom.every((g, i) => i === 0 || Math.abs(g.top - tlGeom[i - 1].bottom) <= 1);
        const tlTall = tlItems.every(li => visible(li) && li.getBoundingClientRect().height >= 40);
        const tlOk = tlOrder && tlNowOk && tlSameEdge && tlCentred && tlJoin && tlTall;
        /* Competences: the finder answers as it is typed, a tag answers when it
           is clicked, and clearing the field leaves the whole list in place. */
        click('#tab-competences');
        await sleep(140);
        const field = inLayer('#skill-q' + sfx());
        const answer = inLayer('#skill-answer' + sfx());
        const skillList = inLayer('#skills-list' + sfx());
        const tagCount = () => (skillList ? skillList.querySelectorAll('button, .stag, li').length : 0);
        const tagsBefore = tagCount();
        const typeInto = value => {
          field.value = value;
          field.dispatchEvent(new (w().Event)('input', { bubbles: true }));
        };
        let found = false;
        let none = false;
        let cleared = false;
        let tagClick = false;
        if (field && answer && skillList) {
          typeInto('terraform');
          await sleep(160);
          const hitAnswer = flat(answer);
          found = /terraform/i.test(hitAnswer) && /terraform/i.test(flat(skillList));
          typeInto('zzzz');
          await sleep(160);
          const missAnswer = flat(answer);
          none = missAnswer.trim().length > 0 && missAnswer !== hitAnswer;
          typeInto('');
          await sleep(160);
          cleared = field.value === '' && tagCount() >= tagsBefore &&
                    /terraform/i.test(flat(skillList));
          /* AT-V2-PORTAL-1: a row of the list opens with its category label,
             then holds its tags, so the first child of the list is a heading
             and not a tag. The tag that answers on click is a real .stag of
             js/skills-filter.js, the one the visitor clicks. */
          const tag = skillList.querySelector('.stag') ||
                      skillList.querySelector('button, li');
          if (tag) {
            tag.click();
            await sleep(120);
            tagClick = flat(answer).trim().length > 0 &&
                       flat(answer).indexOf(flat(tag).trim()) >= 0;
          }
        }
        const skillsOk = !!field && field.tagName === 'INPUT' && !!answer && !!skillList &&
                         tagsBefore >= 10 && found && none && cleared && tagClick;
        /* Contact: the three stacked fit checks, the two framed answers, the
           direct address, the human token and the chat button that opens Crisp
           without loading it. */
        click('#tab-contact');
        await sleep(140);
        const contactView = viewOf('contact');
        const contactText = flat(contactView);
        const boxes = contactView ? qaIn('#view-contact' + sfx() + ' [class*="retro-box"]').length : 0;
        const mail = qaIn('#view-contact' + sfx() + ' a[href]').filter(a =>
          (a.getAttribute('href') || '') === 'mailto:alexandre@tostivint.bzh').length;
        const chat = qaIn('#view-contact' + sfx() + ' [data-crisp-open]').length;
        /* AT-V2-PORTAL-1: the fit check is three boxes whose heading the page
           writes in the language it is showing - Très bon match / À discuter /
           Hors scope in French, Strong fit / Worth discussing / Out of scope in
           English - so each heading is read as one of its two wordings. */
        const fitOk = /(tr[eè]s bon match|strong fit)/i.test(contactText) &&
                      /(à discuter|a discuter|worth discussing|weak fit)/i.test(contactText) &&
                      /(hors scope|out of scope|not a fit)/i.test(contactText) &&
                      /(vous recrutez|you are recruiting|you.hire)/i.test(contactText) &&
                      /(vous avez un projet|have a project)/i.test(contactText);
        /* AT-COCO-1: the box closes on the human note of the page, and the
           robotic reading check it used to carry is gone from the layer a
           person reads. The note asks the reader to say hello to Coco, the name
           is a button that announces the dialog it opens, and the token
           `packet-capture` stays in index.md and AGENTS.md for the agents, so
           the human page carries none of it. */
        const cocoNote = inLayer('#view-contact' + sfx() + ' .retro-coco-note');
        const cocoBtn = cocoNote ? cocoNote.querySelector('[data-coco-open]') : null;
        const cocoLine = flat(cocoNote);
        const cocoWording = langNow() === 'fr'
          ? /merci d'avoir lu jusqu'ici/i.test(cocoLine) &&
            /demandez-moi des nouvelles de Coco/i.test(cocoLine) &&
            /perruche/i.test(cocoLine) && /d[ée]cembre 2019/i.test(cocoLine)
          : /thanks for reading this far/i.test(cocoLine) &&
            /ask how Coco is doing/i.test(cocoLine) &&
            /budgie/i.test(cocoLine) && /december 2019/i.test(cocoLine);
        const cocoOk = !!cocoBtn && cocoWording &&
                       (cocoBtn.textContent || '').trim() === 'Coco' &&
                       cocoBtn.tagName === 'BUTTON' &&
                       cocoBtn.getAttribute('aria-haspopup') === 'dialog' &&
                       cocoBtn.getAttribute('aria-controls') === 'coco-win' &&
                       !/packet-capture/.test(contactText) &&
                       !/packet-capture/.test(d().body.innerText || '');
        /* The mini-window itself: one instance for the two layers, opened by
           the button of the layer on screen, closed by Escape and by its
           caption button, with the focus handed back to that button each time.
           The photo is lazy, so it is given the time to arrive before its
           natural width is read. */
        const cocoWinBefore = !!q('#coco-win') && q('#coco-win').hidden &&
                              hidden(q('#coco-win')) && qa('#coco-win').length === 1;
        /* AT-TESTS-FLAKE-1: every step of this mini-window used to be read
           140 ms after the click that starts it, which on a loaded machine is
           before the dialog has painted, before the focus has moved or before
           the drag has been applied: language_switch then failed on a window
           that was doing what the page asked. Each step now waits for the
           state it is about to assert, and the assertions keep their own
           figures. */
        const waitCoco = (predicate, budget) => waitFor(predicate, budget || 2000);
        cocoBtn.click();
        await waitCoco(() => {
          const win = q('#coco-win');
          return !!win && !win.hidden && visible(win) && d().activeElement === q('#coco-close');
        });
        const cocoWin = q('#coco-win');
        /* AT-TESTS-FLAKE-1: the photo is lazy, so its own load is what the
           test waits for instead of a fixed 1.6 s of polling. The dialog is on
           screen, so the browser fetches it on its own: language_switch failed
           here once with every other figure of the window right, on a photo
           that was still on the wire. The eager flip of the loop this
           replaces also wrote the loading attribute the assertion below reads
           as lazy, which could not end well. */
        const cocoPhotoEl = q('#coco-photo');
        await waitFor(() => !!cocoPhotoEl && cocoPhotoEl.naturalWidth > 0, 5000);
        const cocoOpenOk = !cocoWin.hidden && visible(cocoWin) &&
                           cocoWin.getAttribute('role') === 'dialog' &&
                           cocoWin.getAttribute('aria-labelledby') === 'coco-title' &&
                           (q('#coco-title').textContent || '').trim() === 'coco.jpg' &&
                           cocoBtn.getAttribute('aria-expanded') === 'true' &&
                           d().activeElement === q('#coco-close') &&
                           !!(q('#coco-close span')) && !q('#coco-win .proj-status') &&
                           qa('#coco-win').length === 1;
        const cocoImgOk = !!cocoPhotoEl &&
                          new URL(cocoPhotoEl.src, w().location.href).pathname === '/img/coco.jpg' &&
                          cocoPhotoEl.naturalWidth > 0 && cocoPhotoEl.getAttribute('loading') === 'lazy' &&
                          (cocoPhotoEl.alt || '').length > 20;
        /* Drag by the title bar, through the shared helper of
           js/window-drag.js, like every other window of the shell. */
        const pointerOn = (el, type, x, y) => el.dispatchEvent(new (w().PointerEvent)(type, {
          bubbles: true, cancelable: true, clientX: x, clientY: y, pointerId: 1, button: 0, isPrimary: true
        }));
        const cBefore = cocoWin.getBoundingClientRect();
        pointerOn(q('#coco-drag'), 'pointerdown', cBefore.left + 40, cBefore.top + 12);
        pointerOn(d().documentElement, 'pointermove', cBefore.left + 120, cBefore.top + 62);
        pointerOn(d().documentElement, 'pointerup', cBefore.left + 120, cBefore.top + 62);
        await waitCoco(() => cocoWin.classList.contains('is-moved'));
        const cAfter = cocoWin.getBoundingClientRect();
        const cocoDragOk = cocoWin.classList.contains('is-moved') &&
                           Math.abs(cAfter.left - (cBefore.left + 80)) <= 3 &&
                           Math.abs(cAfter.top - (cBefore.top + 50)) <= 3;
        d().dispatchEvent(new (w().KeyboardEvent)('keydown', { key: 'Escape', bubbles: true }));
        await waitCoco(() => q('#coco-win').hidden && d().activeElement === cocoBtn);
        const cocoEscOk = q('#coco-win').hidden && hidden(q('#coco-win')) &&
                          cocoBtn.getAttribute('aria-expanded') === 'false' &&
                          d().activeElement === cocoBtn;
        cocoBtn.click();
        await waitCoco(() => {
          const win = q('#coco-win');
          return !!win && !win.hidden &&
                 Math.abs(win.getBoundingClientRect().left -
                          (w().innerWidth - win.offsetWidth) / 2) <= 3;
        });
        const cocoRecentred = Math.abs(q('#coco-win').getBoundingClientRect().left -
                                       (w().innerWidth - q('#coco-win').offsetWidth) / 2) <= 3;
        click('#coco-close');
        await waitCoco(() => q('#coco-win').hidden && d().activeElement === cocoBtn);
        const cocoCloseOk = q('#coco-win').hidden && hidden(q('#coco-win')) &&
                            cocoBtn.getAttribute('aria-expanded') === 'false' &&
                            d().activeElement === cocoBtn;
        const cocoWindowOk = cocoWinBefore && cocoOpenOk && cocoImgOk && cocoDragOk &&
                             cocoEscOk && cocoRecentred && cocoCloseOk;
        const contactOk = fitOk && boxes >= 5 && mail >= 1 && chat >= 1 &&
                          /alexandre@tostivint\.bzh/.test(contactText) &&
                          cocoOk && cocoWindowOk;
        /* The page is the human layer again: no "Citing this page" block, no
           "do not send email" reminder, and no old anchor for them. The notice
           bar and its /index.md pointer are the only agent facing line left. */
        const sheetText = flat(qa('.retro-page').filter(el => visible(el))[0] || q('.retro-page'));
        const noiseGone = !/(citer cette page|citing this page)/i.test(sheetText) &&
                          !/(do not send email|n.envoyez pas d.e-mail|do not email)/i.test(sheetText) &&
                          !q('#citing-this-page') && !q('#citing-this-page-fr');
        click('#tab-accueil');
        await sleep(120);
        const ok = shellOk && clicks.every(x => x.endsWith(':true')) && deepLink && homeLink &&
                   keyRight && keyLeft && homeOk && trackOk && tlOk && skillsOk && contactOk && noiseGone;
        return {
          ok: ok,
          detail: 'shell=' + shellOk + ', clicks=' + clicks.join(', ') +
                  ', hash=' + [deepLink, homeLink, keyRight, keyLeft].join('/') +
                  ', home=' + [portraitOk, missions, shortcuts, figures].join('/') +
                  ', aiwf=' + [aiwfShape, aiwfPlace, aiwfOpens].join('/') +
                  ', track=' + [certs, trackOk].join('/') +
                  ', timeline=' + [tlItems.length, tlOrder, tlNowOk, tlSameEdge, tlCentred, tlJoin, tlTall].join('/') +
                  ', skills=' + [tagsBefore, found, none, cleared, tagClick].join('/') +
                  ', contact=' + [boxes, mail, chat, fitOk, contactOk].join('/') +
                  ', coco=' + [cocoOk, cocoWindowOk].join('/') +
                  ' [open=' + cocoOpenOk + ',img=' + cocoImgOk + ',drag=' + cocoDragOk +
                  ',esc=' + cocoEscOk + ',recentre=' + cocoRecentred + ',close=' + cocoCloseOk +
                  ',before=' + cocoWinBefore + ']' +
                  ', noise=' + noiseGone
        };
      })();
      const ok = sidebarGone && headingFr === 'Alexandre Tostivint' && urlFr === 'fr' && frOk && frSized &&
                 headingEn === 'Alexandre Tostivint' && urlEn === 'en' && storedEn === 'en' && enOk &&
                 roundTrip && persisted && barLangOk && portal.ok;
      return { ok, detail: 'sidebarGone=' + sidebarGone + ', headingFr=' + headingFr + '/' + urlFr +
                          ', barFr=' + frBarText + ', barEn=' + enBarText + ', barHref=' + barHref +
                          ', frFlag=' + fr.file + '/' + fr.label + '/' + fr.aria + '/' + fr.target + '/' + fr.frame +
                          ', frBox=' + fr.box + '/' + fr.fit + '/' + fr.loaded +
                          ', headingEn=' + headingEn + '/' + urlEn + '/stored:' + storedEn +
                          ', enFlag=' + en.file + '/' + en.label + '/' + en.aria + '/' + en.target + '/' + en.frame +
                          ', roundTrip=' + headingBackFr + '/' + urlBackFr + '/' + backFr.file +
                          ', persisted=' + keptLang + '/' + keptHeading + '/' + kept.file +
                          ', portal=[' + portal.detail + ']' };
    }],
    ['punctuation', async () => {
      await setTheme('xp');
      const bad = /[\u2013\u2014\u2026\u2018\u2019\u201C\u201D\u00AB\u00BB]/;
      /* AT-V2-PORTAL-1: the tabs are panels, so a hidden one is out of
         innerText. The sweep reads the rendered text of the whole page - the
         four panels included, hidden or not - plus the assistant bubble, in
         both languages. The panels of both layers are swept: the hidden layer
         is out of innerText, and a punctuation slip in the French panels has
         to fail the sweep just like one in the English panels. */
      const panelsText = async lang => {
        await setLang(lang);
        return qa('.retro-view').map(el => el.textContent).join(' ');
      };
      await setLang('fr');
      const matchFr = d().body.innerText.match(bad);
      const panelsFr = (await panelsText('fr')).match(bad);
      const assistantFr = q('#minos-assistant').textContent.match(bad);
      await setLang('en');
      const matchEn = d().body.innerText.match(bad);
      const panelsEn = (await panelsText('en')).match(bad);
      const assistantEn = q('#minos-assistant').textContent.match(bad);
      const found = matchFr || panelsFr || matchEn || panelsEn || assistantFr || assistantEn;
      /* the same nine characters are also forbidden in the published files
         themselves, not only in the rendered text. index.html is first because
         it carries the four tabs now, and AT-V2-PORTAL-1 adds the tab script
         next to the finder script whose answers are read from the page. */
      const files = ['legacy/index.html', 'legacy/stats.html', 'legacy/projects.html', 'index.html', 'tests.html', 'index.md', 'AGENTS.md', 'css/portfolio.css', 'js/skills-filter.js', 'js/v2-tabs.js'];
      const badFiles = [];
      const missingFiles = [];
      for (const f of files) {
        try {
          const res = await fetch(f, { cache: 'no-store' });
          const txt = await res.text();
          if (!res.ok) { missingFiles.push(f); continue; }
          const m = txt.match(bad);
          if (m) badFiles.push(f + ':U+' + m[0].charCodeAt(0).toString(16));
        } catch (e) { badFiles.push(f + ':fetch-failed'); }
      }
      return { ok: !found && badFiles.length === 0, detail: (found ? 'found U+' + found[0].charCodeAt(0).toString(16) :
               'page=none (fr, en, tabs, assistant)') + ', files=' + (badFiles.length ? badFiles.join(',') : (files.length - missingFiles.length) + ' clean') +
               (missingFiles.length ? ', not served=' + missingFiles.join('+') : '') };
    }],
    ['no_horizontal_overflow', async () => {
      /* Independent of the order: forget the once-per-session prompt flag and
         the cross-session dismissal, then reload so the page reads the tip as
         unseen, and put mode baguette back to off. xp_context_menu leaves it
         on, and clicking it while it is already on would turn the pet off
         instead of opening the assistant. */
      try { sessionStorage.removeItem('profile-minos-assistant'); } catch (e) {}
      try { w().localStorage.removeItem('profile-minos-assistant-dismissed'); } catch (e) {}
      await setTheme('xp');
      const baguetteOff = await (async () => {
        const b = q('#xp-baguette');
        if (b && b.getAttribute('aria-checked') === 'true') {
          click('#xp-baguette');
          await waitFor(() => b.getAttribute('aria-checked') === 'false' && hidden(q('#minos')), 800);
        }
        return !!b && b.getAttribute('aria-checked') === 'false' && hidden(q('#minos')) &&
               hidden(q('#minos-assistant'));
      })();
      q('#minos-assistant').dataset.delay = '60';
      d().body.dispatchEvent(new (w().MouseEvent)('contextmenu', { clientX: 150, clientY: 150, bubbles: true, cancelable: true }));
      await waitFor(() => visible(q('#xp-menu')));
      click('#xp-baguette');
      const assistantOpen = baguetteOff && await waitFor(() => visible(q('#minos-assistant')), 1200);
      const results = [];
      const bubbles = [];
      const widths = [];
      const opens = [];
      const trashStates = [];
      /* AT-TESTS-FLAKE-45: a width written on the frame is not a layout. The
         samples below used to be taken 120, 180, 220 and 250 ms after the
         write, which is how long a page that has followed takes, not a state:
         on a machine that applies the frame resize late, the read landed on the
         width before and this entry reported the Recycle Bin of 390 at 360, or a
         window of 1368 px at 390. The waits below are the state instead of a
         duration, and they stop at the mechanism: the viewport of the page under
         test, the breakpoint it has crossed and the resize event the page itself
         received. The measured outcome (scrollWidth, the width of .win, the
         bubble in view) is still read once, after the wait, and still decides:
         waiting on it would make the assertion unfalsifiable. The frame draws a
         border, so the viewport it leaves for the page is two pixels narrower
         than the width written on it: that viewport is what the wait asks for,
         so the samples keep the geometry they had and the breakpoint they cross
         is the one the page really sees. */
      const frameBorders = () => Math.max(0, frame.offsetWidth - frame.clientWidth);
      const pageViewport = width => w().innerWidth === width - frameBorders() &&
        w().matchMedia('(max-width: 600px)').matches === (width <= 600);
      /* The resize listeners of the page run in the same dispatch as this one,
         and js/window-resize.js registered first, so a count here says they have
         run. Only events dispatched after this call are counted, which is what
         tells the event of this write from one still in flight. */
      const armResize = () => {
        let seen = 0;
        const onResize = () => { seen += 1; };
        w().addEventListener('resize', onResize);
        return { seen: () => seen, stop: () => w().removeEventListener('resize', onResize) };
      };
      /* AT-FILET-53: the 3000 ms budget below used to be a print. `ok` was
         pushed into `ready`, `ready` only reached the detail, and no assertion
         read it, so a frame that never followed a width made this entry last 41
         seconds and then fail on something else: the samples of the loop were
         read at the width before, and the Recycle Bin, the resize and the
         column said so in place of the net. Measured with a Proxy over the
         style of the frame that delivers the width write 3400 ms after the
         call, past the budget: 35.8 s, FAIL, and the detail carried
         ready=360@998:false, 390@358:false, 756@388:false, with nothing naming
         the net. The budget is the assertion now: the first width that is not
         reached throws, and the message names the width asked for, the width
         the page really has, the time the budget took and the widths already
         reached, so the entry fails in about three seconds and says why. A
         frame that follows late stays green, because the waits are the state
         and not a duration (AT-TESTS-FLAKE-45): the 260 ms Proxy of the review
         of #45 leaves this entry green, 11782 ms before this change and 11833
         ms after, so it tells a late frame from a frame that never follows and
         is not the trigger of the hole. */
      const netMs = 3000;
      const ready = [];
      const reached = [];
      const net = (quoi, vu, ok, ms) => {
        ready.push(quoi + '@' + vu + ':' + ok + '/' + ms + 'ms');
        reached.push({ quoi: quoi, vu: vu, ok: ok });
        if (!ok) {
          const deja = reached.filter(x => x.ok).map(x => x.quoi + '@' + x.vu);
          throw new Error('le filet de ' + netMs + ' ms a expire : ' + quoi +
            ' non atteinte apres ' + ms + ' ms (la page a ' + vu + ' px de large, ' +
            'le cadre ' + frame.clientWidth + ', deja atteintes : ' +
            (deja.length ? deja.join(', ') : 'aucune') + ')');
        }
        return ok;
      };
      const widthTo = async width => {
        const before = w().innerWidth;
        const view = width - frameBorders();
        const arm = armResize();
        const depart = Date.now();
        try {
          frame.style.width = width + 'px';
          const ok = await waitFor(() => pageViewport(width) &&
            (before === view || arm.seen() > 0), netMs);
          return net('largeur ' + width, w().innerWidth, ok, Date.now() - depart);
        } finally { arm.stop(); }
      };
      /* Back to the width of the stylesheet: it is not a number this test names,
         so the wait is the resize event plus a viewport that matches the room
         the frame gives its document. */
      const naturalWidth = async () => {
        const was = frame.style.width;
        const arm = armResize();
        const depart = Date.now();
        try {
          frame.style.width = '';
          const ok = (was === '' || await waitFor(() => arm.seen() > 0, netMs)) &&
                     await waitFor(() => w().innerWidth === frame.clientWidth, netMs);
          return net('largeur naturelle', w().innerWidth, ok, Date.now() - depart);
        } finally { arm.stop(); }
      };
      for (const width of [360, 390, 756, 1370]) {
        await widthTo(width);
        const root = d().documentElement;
        const rect = q('#minos-assistant').getBoundingClientRect();
        const bubbleInside = rect.left >= -1 && rect.right <= root.clientWidth + 1;
        results.push(width + ':' + (root.scrollWidth === root.clientWidth));
        bubbles.push(width + ':' + bubbleInside);
        widths.push(width + ':' + Math.round(rect.width));
        opens.push(width + ':' + visible(q('#minos-assistant')));
        /* AT-TRASH-1: under 600px the fixed Recycle Bin is hidden cleanly,
           above it stays visible; either way no horizontal overflow. */
        const trashEl = q('#desk-trash');
        trashStates.push(width + ':' + (width <= 600 ? hidden(trashEl) : visible(trashEl)));
      }
      /* AT-RESIZE-1: a size dragged on the desktop is dropped under 601px, so
         the mobile layout keeps its full width window, hidden resize handles
         and no horizontal overflow. */
      await widthTo(1000);
      const rzEl = q('.win');
      const rzBefore = rzEl.getBoundingClientRect();
      const rzSend = (el, type, x, y) => el.dispatchEvent(new (w().PointerEvent)(type, {
        bubbles: true, cancelable: true, clientX: x, clientY: y, pointerId: 9,
        pointerType: 'mouse', button: 0, buttons: type === 'pointerup' ? 0 : 1, isPrimary: true
      }));
      rzSend(rzEl.querySelector('.rz-se'), 'pointerdown', rzBefore.right - 4, rzBefore.bottom - 4);
      rzSend(d().body, 'pointermove', rzBefore.right - 240, rzBefore.bottom - 240);
      rzSend(d().body, 'pointerup', rzBefore.right - 240, rzBefore.bottom - 240);
      /* The three pointer events are handled synchronously, so what is waited
         for is the state the gesture leaves: a size pinned on the window.
         Whether the drag really shrank it stays the assertion below. */
      const pinned = await waitFor(() => rzEl.classList.contains('is-sized') &&
                                        !!rzEl.style.width, 800);
      const rzSized = rzEl.classList.contains('is-sized') &&
                      rzEl.getBoundingClientRect().width < rzBefore.width - 20;
      await widthTo(390);
      /* AT-MOBILE-FILL-45: under 600 px css/mobile.css gives .win
         `margin: 8px 0 24px; max-width: none` inside `main { padding: 0 8px }`,
         so the window fills the column of main exactly: 372 px at this 390 px
         frame, 342 px at 360. That, not a bare number, is what "full width
         window" means, so the column is measured. The 350 floor of AT-MOBILE-*
         stays where it was and is not moved: it catches a window left at its
         320 px minimum, it leaves 22 px of margin at 390 px here, and the 7 px
         the review of #32 measured is that same window on a browser whose
         scrollbar takes 15 px of the viewport (372 - 15 = 357). The margin is
         printed in the detail, so a slide under it is seen instead of silent.
         AT-COLONNE-53: the sub criterion used to be one sided, `winW >= room
         - 1`, so it only saw a window too narrow. A window wider than the
         column passed it: the review of #45 read mobileFill=468/372/true on a
         pinned window, that is 96 px of overflow told as a fill, and the
         overflow was caught elsewhere or not at all. Both deviations are
         refused now, with the gap printed next to the two widths, so the
         detail of a refusal reads ecart+96 instead of true. The tolerance is
         one pixel, in both directions: `clientWidth` of main is an integer
         rounded down while `.win` is read from getBoundingClientRect, which
         keeps the fractional layout width, so a fill that is right can differ
         by a fraction of a pixel, and nothing else in the layout is expected
         to move a full pixel. */
      const columnFill = () => {
        const host = q('main');
        if (!host) return { ok: false, room: 0, win: 0, floor: 0, ecart: 0 };
        const cs = w().getComputedStyle(host);
        const room = host.clientWidth - (parseFloat(cs.paddingLeft) || 0) -
                     (parseFloat(cs.paddingRight) || 0);
        const winW = q('.win').getBoundingClientRect().width;
        return { ok: Math.abs(winW - room) <= 1, room: Math.round(room), win: Math.round(winW),
                 floor: Math.round(winW) - 350, ecart: Math.round(winW - room) };
      };
      const rzFill = columnFill();
      const rzMobile = rzSized && !rzEl.classList.contains('is-sized') && !rzEl.style.width &&
                       q('.win').getBoundingClientRect().width >= 350 && rzFill.ok &&
                       d().documentElement.scrollWidth === d().documentElement.clientWidth &&
                       qa('.win .rz').every(h => hidden(h));
      /* Mobile mode (<= 600 px): full-width window, 1-row XP toolbar, and no
         sidebar. AT-RAIL-REMOVE-1 took the sticky bar, its off-canvas drawer,
         its hamburger and its backdrop, so nothing is pinned over the top of
         the one column layout any more and the window keeps the full width.
         The shell is a single track here, not two. */
      await widthTo(390);
      const root = d().documentElement;
      const winFill = columnFill();
      const winFull = q('.win').getBoundingClientRect().width >= 350 && winFill.ok;
      const xpToolbarSingleRow = q('.xp-toolbar').getBoundingClientRect().height <= 76;
      const shellMobile = w().getComputedStyle(q('.shell')).gridTemplateColumns;
      const railGoneMobile = !q('#site-rail') && !q('.rail') && !q('#rail-toggle') &&
                             !q('#rail-drawer') && !q('#rail-backdrop') && !q('#rail-close') &&
                             shellMobile.split(' ').filter(Boolean).length === 1 &&
                             hidden(q('#xp-menu')) && root.scrollWidth === root.clientWidth;
      /* AT-SCROLL-1: under 600px the window keeps its natural height and the
         page scrolls again, so the internal gutter is gone and the page is
         taller than the viewport. */
      const mobilePanel = mainPanel();
      const mobileRoot = d().documentElement;
      const mobileScrolls = !!mobilePanel &&
                            w().getComputedStyle(mobilePanel).overflowY === 'visible' &&
                            mobileRoot.scrollHeight > w().innerHeight + 20 &&
                            mobileRoot.scrollWidth === mobileRoot.clientWidth;
      const mobileModeOk = winFull && xpToolbarSingleRow && railGoneMobile && mobileScrolls;
      const coarse = w().matchMedia('(pointer: coarse)').matches;
      /* AT-RAIL-REMOVE-1: the Menu fallback button sat in the sidebar and
         left with it, so the coarse pointer path is the 500 ms press and
         the click and keyboard paths below. Nothing advertises an
         aria-controls to a menu trigger any more, which is asserted with
         the removed sidebar fixtures further down. */
      const touchAt = (x, y) => new (w().Touch)({ identifier: 21, target: d().body, clientX: x, clientY: y, pageX: x, pageY: y });
      const fireTouch = (type, t, live) => d().body.dispatchEvent(new (w().TouchEvent)(type, {
        bubbles: true, cancelable: true,
        touches: live ? [t] : [], changedTouches: [t], targetTouches: live ? [t] : []
      }));
      /* A tap shorter than 500 ms stays a tap. */
      const quick = touchAt(150, 480);
      fireTouch('touchstart', quick, true);
      const pressClass = root.classList.contains('is-long-pressing');
      const pressNoSelect = w().getComputedStyle(root).getPropertyValue('user-select') === 'none' &&
                            w().getComputedStyle(d().body).getPropertyValue('user-select') === 'none';
      await sleep(120);
      fireTouch('touchend', quick, false);
      await sleep(520);
      const shortTapNoMenu = hidden(q('#xp-menu'));
      /* More than 10 px of travel cancels the candidate press. */
      const moving = touchAt(150, 480);
      fireTouch('touchstart', moving, true);
      await sleep(120);
      fireTouch('touchmove', touchAt(190, 480), true);
      await sleep(520);
      const movedNoMenu = hidden(q('#xp-menu')) && !root.classList.contains('is-long-pressing');
      fireTouch('touchend', moving, false);
      /* 500 ms without moving opens the existing menu, clamped on screen. */
      let menuFocusCount = 0;
      q('#xp-menu').addEventListener('focusin', () => { menuFocusCount += 1; });
      const held = touchAt(240, 520);
      fireTouch('touchstart', held, true);
      const longPressOpen = await waitFor(() => visible(q('#xp-menu')), 1400);
      const pressClassCleared = !root.classList.contains('is-long-pressing');
      const ariaOpen = q('#xp-menu').getAttribute('aria-hidden') === 'false';
      const focusAfterOpen = menuFocusCount;
      /* Android also fires contextmenu around 500 ms: it must not reopen the
         menu, move focus again or overwrite the ARIA state. */
      d().body.dispatchEvent(new (w().MouseEvent)('contextmenu', { clientX: 240, clientY: 520, bubbles: true, cancelable: true }));
      await sleep(80);
      const contextSuppressed = visible(q('#xp-menu')) && menuFocusCount === focusAfterOpen &&
                                q('#xp-menu').getAttribute('aria-hidden') === 'false';
      fireTouch('touchend', held, false);
      const menuRect = q('#xp-menu').getBoundingClientRect();
      /* place() clamps against innerWidth/innerHeight, the layout viewport;
         the scrollbar gutter is outside that box, so clientWidth is not the
         right bound here. Horizontal overflow is asserted separately. */
      const menuInView = menuRect.left >= 0 && menuRect.top >= 0 &&
                         menuRect.right <= w().innerWidth + 1 &&
                         menuRect.bottom <= w().innerHeight + 1;
      /* AT-MOBILE-CRISP-LAUNCHER-1: under 600 px the taskbar leaves, so its
         systray chat button goes with it. The row of this menu is then the
         only chat trigger left at that width besides the Contact panel, so it
         has to be on screen and tall enough for a finger; the desktop menu
         keeps its single entry, in the tray. */
      const crispRow = q('#xp-crisp');
      const crispMobile = visible(crispRow) &&
                          crispRow.getBoundingClientRect().height >= 24 &&
                          crispRow.querySelector('[data-en][data-fr]') !== null;
      /* Submenus open on a tap, not only on hover. */
      const tap = sel => {
        const el = q(sel);
        if (!el) return false;
        const t = new (w().Touch)({ identifier: 22, target: el, clientX: 0, clientY: 0 });
        el.dispatchEvent(new (w().TouchEvent)('touchstart', { bubbles: true, cancelable: true, touches: [t], changedTouches: [t] }));
        el.dispatchEvent(new (w().TouchEvent)('touchend', { bubbles: true, cancelable: true, touches: [], changedTouches: [t] }));
        el.click();
        return true;
      };
      /* place() clamps the menu under the finger, so the release click lands on
         an item: it is swallowed once, whatever its target. This click belongs
         to the release itself, so no new touchstart precedes it. */
      q('#xp-theme-parent').dispatchEvent(new (w().MouseEvent)('click', { bubbles: true, cancelable: true }));
      const releaseSwallowed = visible(q('#xp-menu')) && hidden(q('#xp-submenu'));
      /* The very next tap behaves normally. */
      tap('#xp-theme-parent');
      const secondTapWorks = await waitFor(() => visible(q('#xp-submenu')));
      const menuNoOverflow = root.scrollWidth === root.clientWidth;
      tap('#xp-openwith-parent');
      const openwithTap = await waitFor(() => visible(q('#xp-openwith-submenu')));
      d().body.dispatchEvent(new (w().MouseEvent)('click', { bubbles: true, cancelable: true }));
      const touchClosed = await waitFor(() => hidden(q('#xp-menu')) && hidden(q('#xp-submenu')) &&
                                             hidden(q('#xp-openwith-submenu')));
      /* A press held beyond the old 1.2 s window must still swallow its release:
         no item may fire after 1250 ms of contact. */
      const longHold = touchAt(200, 420);
      fireTouch('touchstart', longHold, true);
      const longHoldOpen = await waitFor(() => visible(q('#xp-menu')), 1400);
      await sleep(800);
      fireTouch('touchend', longHold, false);
      q('#xp-menu [data-action="properties"]').dispatchEvent(new (w().MouseEvent)('click', { bubbles: true, cancelable: true }));
      const heldSafe = longHoldOpen && visible(q('#xp-menu')) && hidden(q('#props-panel'));
      d().body.dispatchEvent(new (w().MouseEvent)('click', { bubbles: true, cancelable: true }));
      await waitFor(() => hidden(q('#xp-menu')), 600);
      /* Two mouse contextmenus 300 ms apart at different points: the Android
         guard must not block the second, so the menu is replaced and focused. */
      d().body.dispatchEvent(new (w().MouseEvent)('contextmenu', { clientX: 20, clientY: 120, bubbles: true, cancelable: true }));
      const firstCtx = await waitFor(() => visible(q('#xp-menu')));
      const ctxRect1 = q('#xp-menu').getBoundingClientRect();
      await sleep(300);
      d().body.dispatchEvent(new (w().MouseEvent)('contextmenu', { clientX: 300, clientY: 600, bubbles: true, cancelable: true }));
      await sleep(60);
      const ctxRect2 = q('#xp-menu').getBoundingClientRect();
      const mouseReposition = firstCtx && visible(q('#xp-menu')) &&
        (Math.round(ctxRect1.left) !== Math.round(ctxRect2.left) ||
         Math.round(ctxRect1.top) !== Math.round(ctxRect2.top)) &&
        q('#xp-menu').contains(d().activeElement);
      d().body.dispatchEvent(new (w().MouseEvent)('click', { bubbles: true, cancelable: true }));
      const ctxClosed = await waitFor(() => hidden(q('#xp-menu')), 600);
      const touchOk = pressClass && pressNoSelect && shortTapNoMenu && movedNoMenu &&
                      longPressOpen && ariaOpen && pressClassCleared && contextSuppressed &&
                      menuInView && crispMobile && releaseSwallowed && secondTapWorks &&
                      openwithTap && menuNoOverflow && touchClosed && heldSafe &&
                      mouseReposition && ctxClosed;
      frame.style.width = '';
      /* AT-MINOS-4: the pinned launcher is gone from the markup and mode
         baguette is the only trigger left, so nothing may advertise an
         aria-controls pointing at the bubble either. */
      const launcherAbsent = q('#minos-launcher') === null &&
                             !q('[aria-controls="minos-assistant"]');
      /* Escape closes the bubble and hands focus back to the pet. */
      q('#minos-assistant-close').focus();
      d().body.dispatchEvent(new (w().KeyboardEvent)('keydown', { key: 'Escape', bubbles: true }));
      const escapeClosed = await waitFor(() => hidden(q('#minos-assistant')), 600);
      const escapeFocus = d().activeElement === q('#minos');
      /* The dismiss box is remembered across sessions: checked once, the tip
         never comes back on its own, even with a fresh session flag. Without a
         launcher the bubble only comes back through mode baguette, so the test
         forgets the session flag, reloads, and turns the pet on again. */
      try { w().sessionStorage.removeItem('profile-minos-assistant'); } catch (e) {}
      await reloadFrame();
      q('#minos-assistant').dataset.delay = '60';
      const dismissReopen = await (async () => {
        d().body.dispatchEvent(new (w().MouseEvent)('contextmenu', { clientX: 150, clientY: 150, bubbles: true, cancelable: true }));
        await waitFor(() => visible(q('#xp-menu')));
        click('#xp-baguette');
        return await waitFor(() => visible(q('#minos-assistant')), 1200);
      })();
      const dismissOpen = launcherAbsent && dismissReopen;
      const dismiss = q('#minos-assistant input[type="checkbox"]');
      dismiss.checked = true;
      dismiss.dispatchEvent(new (w().Event)('change', { bubbles: true }));
      await sleep(60);
      const dismissStored = w().localStorage.getItem('profile-minos-assistant-dismissed') === '1';
      try { w().sessionStorage.removeItem('profile-minos-assistant'); } catch (e) {}
      await reloadFrame();
      const dismissFlagRead = q('#minos-assistant input[type="checkbox"]').checked && hidden(q('#minos-assistant'));
      q('#minos-assistant').dataset.delay = '60';
      d().body.dispatchEvent(new (w().MouseEvent)('contextmenu', { clientX: 150, clientY: 150, bubbles: true, cancelable: true }));
      await waitFor(() => visible(q('#xp-menu')));
      click('#xp-baguette');
      const petBack = await waitFor(() => visible(q('#minos')), 800);
      await sleep(700);
      const dismissHolds = petBack && hidden(q('#minos-assistant'));
      /* Leave no preference behind: the harness has to pass twice in a row. */
      w().localStorage.removeItem('profile-minos-assistant-dismissed');
      try { w().sessionStorage.removeItem('profile-minos-assistant'); } catch (e) {}
      await reloadFrame();
      const dismissCleared = !q('#minos-assistant input[type="checkbox"]').checked;
      const dismissOk = dismissStored && dismissFlagRead && dismissHolds && dismissCleared;
      /* AT-A11Y-READ-1 / AT-READMODE-1: the readability mode, the checkbox row
         the context menu carries next to the theme cascade. Turning it on must
         leave the sheet alone on screen: shortcut strip, Recycle Bin, build
         watermark, taskbar, caption bar, toolbar, address bar, information bar,
         status bar, window frame and wallpaper all leave, the sheet takes the
         width of the viewport and the prose keeps its measure. The way back is
         the button of the bar the mode builds, and the row of the menu still
         toggles both ways. The choice is kept in localStorage and survives a
         reload. It ends off and with no preference left, because the harness
         has to pass twice in a row. */
      await setTheme('xp');
      await widthTo(1370);
      try { w().localStorage.removeItem('profile-reading'); } catch (e) {}
      await reloadFrame();
      const read = () => d().documentElement.getAttribute('data-reading');
      /* AT-READMODE-1: the bar of the mode is built once and hidden by
         css/base.css outside it, so a stored mode is complete on the first
         frame of a reload. The desktop is the reference: the taskbar holds the
         bottom of the screen and the bar of the mode is not there. */
      const readingOff = read() === null && visible(q('.desk')) && visible(q('.win > .bar')) &&
                         visible(q('#desk-version')) && visible(q('.tb-bar')) &&
                         hidden(q('#readmode-bar')) &&
                         q('#xp-reading-toggle').getAttribute('aria-checked') === 'false' &&
                         !w().localStorage.getItem('profile-reading');
      /* The label follows the language of the page, like every other row. */
      await setLang('en');
      const readLabelEn = q('#xp-reading-toggle').textContent.trim();
      await setLang('fr');
      const readLabelFr = q('#xp-reading-toggle').textContent.trim();
      await setLang('en');
      const openCtx = () => d().body.dispatchEvent(new (w().MouseEvent)('contextmenu',
        { clientX: 120, clientY: 140, bubbles: true, cancelable: true }));
      openCtx();
      await waitFor(() => visible(q('#xp-menu')));
      click('#xp-reading-toggle');
      await sleep(160);
      /* The row is a checkbox: the menu stays open and announces the state,
         so a screen reader user is not dropped on the body with no feedback. */
      const menuStaysOpen = visible(q('#xp-menu')) &&
                            q('#xp-reading-toggle').getAttribute('aria-checked') === 'true';
      const prosePanel = mainPanel();
      /* AT-V2-PORTAL-1: the prose of the sheet is the paragraph of the panel
         on screen, read in the column the retro sheet gives it. The first p of
         the body is the subtitle of the header now, which is not prose, so the
         paragraph is taken from the open tabpanel and its measure is compared
         with that column: css/base.css keeps the 68ch rule for the profile
         sheet, and css/portfolio.css restates max-width: none inside
         .retro-page, so the column itself is the measure the reader gets. */
      const proseColumn = prosePanel ? prosePanel.querySelector('.retro-scroll') : null;
      const proseView = proseColumn ? proseColumn.querySelector('.retro-view:not([hidden])') : null;
      const proseP = proseView
        ? proseView.querySelector('p:not(.retro-meta):not(.retro-sub):not(.retro-fit-head)')
        : null;
      const proseCs = proseP ? w().getComputedStyle(proseP) : null;
      const proseMax = proseCs ? parseFloat(proseCs.maxWidth) : 0;
      const proseW = proseP ? proseP.getBoundingClientRect().width : 0;
      const proseColW = proseColumn ? proseColumn.clientWidth : 0;
      const css = await stylesText();
      /* AT-READMODE-1: the mode leaves one sheet on screen and one control to
         leave it. The frame is the viewport, the bar is the top row of it, the
         bar carries one button with a real target, and the sheet under it is
         the only thing painted: the desktop furniture and the whole browser
         chrome of the window are gone, taskbar included. */
      const frameW = d().documentElement.clientWidth;
      const pageOn = qa('.retro-page').find(el => visible(el)) || null;
      const winOn = q('.win').getBoundingClientRect();
      const barOn = q('#readmode-bar') ? q('#readmode-bar').getBoundingClientRect() : null;
      const exitOn = q('#readmode-exit') ? q('#readmode-exit').getBoundingClientRect() : null;
      const exitLabelEn = q('#readmode-exit') ? q('#readmode-exit').textContent.trim() : '';
      const readingOn = read() === 'pure' && menuStaysOpen &&
        hidden(q('.desk')) && hidden(q('#desk-trash')) && hidden(q('#desk-version')) &&
        hidden(q('.tb-bar')) && hidden(q('.tb-menu')) &&
        hidden(q('.win > .bar')) && hidden(q('.xp-toolbar')) && hidden(q('.xp-statusbar')) &&
        w().getComputedStyle(d().body).backgroundImage === 'none' &&
        w().getComputedStyle(q('.win')).borderTopWidth === '0px' &&
        w().getComputedStyle(q('.win')).boxShadow === 'none' &&
        /max-width:\s*68ch/.test(css) && !!proseP && !!proseCs &&
        proseCs.fontSize === '13px' &&
        (isNaN(proseMax) ? proseW <= proseColW + 1 : proseW <= proseMax + 1) &&
        proseW >= 400 && proseW <= 800 && proseColW >= frameW - 40 &&
        !!pageOn && visible(pageOn) &&
        winOn.width >= frameW - 1 && Math.abs(winOn.left) <= 1 &&
        !!barOn && barOn.width >= frameW - 1 && barOn.height >= 36 && barOn.top <= 1 &&
        !!exitOn && exitOn.width >= 80 && exitOn.height >= 30 &&
        exitOn.top >= barOn.top && exitOn.bottom <= barOn.bottom + 1 &&
        exitLabelEn === 'Exit readability mode' &&
        w().localStorage.getItem('profile-reading') === 'pure';
      d().body.dispatchEvent(new (w().MouseEvent)('click', { bubbles: true, cancelable: true }));
      await waitFor(() => hidden(q('#xp-menu')), 600);
      const readingNoOverflow = d().documentElement.scrollWidth === d().documentElement.clientWidth &&
                                q('.win').getBoundingClientRect().width >= 600 &&
                                q('.win').getBoundingClientRect().width >= frameW - 1;
      await reloadFrame();
      const readingKept = read() === 'pure' && hidden(q('.win > .bar')) && hidden(q('.desk')) &&
                          hidden(q('.tb-bar')) && visible(q('#readmode-bar')) &&
                          visible(q('#readmode-exit')) &&
                          q('#xp-reading-toggle').getAttribute('aria-checked') === 'true';
      /* 390 px: the one column sheet keeps its window and never overflows, and
         the bar and its button stay inside the viewport. */
      await widthTo(390);
      const exitMobile = q('#readmode-exit') ? q('#readmode-exit').getBoundingClientRect() : null;
      /* The probe keeps the halves of the next assertion readable in the
         report: the state, the document, the sheet, the bar, the button. */
      const mobileProbe = [read(), d().documentElement.scrollWidth === d().documentElement.clientWidth,
        Math.round(q('.win').getBoundingClientRect().width), visible(q('#readmode-bar')),
        !!exitMobile, exitMobile ? Math.round(exitMobile.width) : -1,
        exitMobile ? Math.round(exitMobile.right) : -1].join(':');
      const readingMobile = read() === 'pure' &&
                            d().documentElement.scrollWidth === d().documentElement.clientWidth &&
                            q('.win').getBoundingClientRect().width >= 350 &&
                            visible(q('#readmode-bar')) && !!exitMobile &&
                            exitMobile.width >= 80 && exitMobile.right <= 390;
      /* Under 600 px the mobile layout of css/mobile.css hides the taskbar on
         its own, so what proves the desktop is back is that the bar of the
         mode left and the taskbar is in the state the layout gives it: on
         screen on a desktop width, gone on a phone. */
      const taskbarBack = () => d().documentElement.clientWidth < 600
        ? hidden(q('.tb-bar')) : visible(q('.tb-bar'));
      /* The way out of the mode is the button of the bar: one click and the
         desktop is back, taskbar and window frame included, with nothing of
         the preference left behind. */
      click('#readmode-exit');
      await sleep(220);
      const readingRestored = read() === null && visible(q('.desk')) && visible(q('.win > .bar')) &&
                              taskbarBack() && hidden(q('#readmode-bar')) &&
                              q('#xp-reading-toggle').getAttribute('aria-checked') === 'false' &&
                              !w().localStorage.getItem('profile-reading') &&
                              d().documentElement.scrollWidth === d().documentElement.clientWidth;
      /* The row of the menu still toggles the mode both ways: the button of the
         bar is a second way out, never a replacement for the first. */
      openCtx();
      await waitFor(() => visible(q('#xp-menu')));
      click('#xp-reading-toggle');
      await sleep(140);
      const toggleBackOn = read() === 'pure' && visible(q('#readmode-bar')) &&
                           hidden(q('.tb-bar'));
      openCtx();
      await waitFor(() => visible(q('#xp-menu')));
      click('#xp-reading-toggle');
      await sleep(140);
      const offProbe = [read(), visible(q('#readmode-bar')),
        w().getComputedStyle(q('.tb-bar')).display,
        String(w().localStorage.getItem('profile-reading'))].join(':');
      const toggleBackOff = read() === null && hidden(q('#readmode-bar')) &&
                            taskbarBack() && !w().localStorage.getItem('profile-reading');
      d().body.dispatchEvent(new (w().MouseEvent)('click', { bubbles: true, cancelable: true }));
      await waitFor(() => hidden(q('#xp-menu')), 600);
      await naturalWidth();
      const readingOk = readingOff && readLabelEn === 'Readability mode' &&
                        readLabelFr === 'Affichage épuré' && readingOn && readingNoOverflow &&
                        readingKept && readingMobile && readingRestored &&
                        toggleBackOn && toggleBackOff;
      /* AT-V2-PORTAL-1: the competences finder is the third panel of the retro
         sheet now (#skill-q, #skill-answer, #skills-list), one instance for
         both languages, so the per layer AT-SKILLS-2 finder this entry used to
         drive is gone with the layers; the finder itself is exercised in
         language_switch, where the tabs are. What is left for this entry is
         the width rule the four tabs inherit: at 390px the tab strip may
         scroll inside itself, the document may not, and every panel opens on
         that width without widening the page. */
      await widthTo(390);
      const tabsAt390 = [];
      /* The ids exist twice, so the strip of the layer on screen is the one
         driven here: a bare id would drive the hidden English layer. */
      const sfx390 = w().document.documentElement.lang === 'fr' ? '-fr' : '';
      for (const t of ['accueil', 'parcours', 'competences', 'contact']) {
        const b = q('#tab-' + t + sfx390);
        const v = q('#view-' + t + sfx390);
        if (!b || !v) { tabsAt390.push(t + ':missing'); continue; }
        b.click();
        await sleep(200);
        const root390 = d().documentElement;
        const strip = b.closest('.retro-nav');
        tabsAt390.push(t + ':' + (root390.scrollWidth === root390.clientWidth) +
                       '/' + (!v.hasAttribute('hidden') && visible(v)) +
                       '/' + (!!strip && strip.getBoundingClientRect().width <= root390.clientWidth + 1));
      }
      const tabsOk = tabsAt390.every(x => x.endsWith(':true/true/true'));
      await naturalWidth();
      click('#tab-accueil' + sfx390);
      await waitFor(() => {
        const v = q('#view-accueil' + sfx390);
        return !!v && !v.hasAttribute('hidden') && visible(v);
      }, 800);
      return { ok: baguetteOff && assistantOpen && opens.every(x => x.endsWith(':true')) &&
                   results.every(x => x.endsWith('true')) && bubbles.every(x => x.endsWith('true')) &&
                   trashStates.every(x => x.endsWith(':true')) &&
                   widths.every(x => x.endsWith(':220')) &&
                   escapeClosed && escapeFocus && dismissOk && mobileModeOk && rzMobile && touchOk &&
                   readingOk && tabsOk,
               detail: 'baguetteOff=' + baguetteOff + ', assistantOpen=' + assistantOpen +
                       ', launcherAbsent=' + launcherAbsent +
                       ', tabs390=' + tabsAt390.join(', ') +
                       ', reading=' + [readingOff, readLabelEn, readLabelFr, readingOn,
                         readingNoOverflow, readingKept, readingMobile, readingRestored,
                         toggleBackOn, toggleBackOff].join('/') +
                       ', readingMobile=' + mobileProbe +
                       ', readingOff2=' + offProbe +
                       ', openAt=' + opens.join(', ') + ', noOverflow=' + results.join(', ') +
                       ', bubble=' + bubbles.join(', ') + ', bubbleWidth=' + widths.join(', ') +
                       ', trash=' + trashStates.join(', ') +
                       ', escape=' + escapeClosed + '/' + escapeFocus +
                       ', dismiss=' + [dismissOpen, dismissStored, dismissFlagRead, petBack, dismissHolds, dismissCleared].join('/') +
                       ', mobile=' + [winFull, xpToolbarSingleRow, railGoneMobile, shellMobile,
                         mobileScrolls].join('/') +
                       ', resizeMobile=' + rzMobile +
                       ', resizeDrag=' + pinned + '/' + rzSized + ', mobileFill=' +
                         [winFill.win, winFill.room, 'marge+' + winFill.floor,
                          'ecart' + winFill.ecart, winFill.ok].join('/') +
                       ', rzFill=' + [rzFill.win, rzFill.room, 'marge+' + rzFill.floor,
                         'ecart' + rzFill.ecart, rzFill.ok].join('/') + ', ready=' + ready.join(', ') +
                       ', coarse=' + coarse +
                       ', touch=' + [pressClass, pressNoSelect, shortTapNoMenu, movedNoMenu,
                         longPressOpen, ariaOpen, pressClassCleared, contextSuppressed, menuInView,
                         crispMobile,
                         releaseSwallowed, secondTapWorks, openwithTap, menuNoOverflow, touchClosed,
                         heldSafe, mouseReposition, ctxClosed].join('/') };
    }],
    ['console_clean', async () => {
      const crisp = await crispChecks();
      await sleep(50);
      const clean = errors.length === 0;
      return {
        ok: clean && crisp.ok,
        detail: (errors.length ? errors.slice(0, 3).join(' | ') : 'none') + ' ; ' + crisp.detail
      };
    }]
);
