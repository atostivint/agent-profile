/* AT-MODEL-159 (at-agent-profile#159) : la page Pro (/) hydrate son bloc
   contact depuis data/content-model.json, sur le meme pattern que
   js/model-content.js pour la page retro. Ce fichier concerne contact.email
   (les deux ancres mailto de la carte, recto et verso), contact.liens[].url
   (les deux listees d'icones), contact.appels[] (les deux colonnes d'appels)
   et contact.noteCoco (la phrase du pied de page).

   Ce que ce fichier fait, et rien d'autre :

   1. Il fetch data/content-model.json une fois, a son chargement. L'URL est
      derivee du src du script, comme js/model-content.js le fait.
   2. Il reecrit les deux couches de langue independamment : chaque span
      .l-fr recoit le francais du modele, chaque span .l-en l'anglais. Une
      langue manquante laisse le span statique.
   3. Il n'ecrit que du texte (textContent) et des href (setAttribute),
     comme js/model-content.js le fait pour ses liens : aucun innerHTML,
     aucun noeud remplace. La phrase Coco garde son lien inline
     (a.coco-lien), que pro/js/certs-coco.js a branche au chargement : le
     texte est reecrit autour du noeud, comme js/model-content.js le fait
     avec le bouton Coco de la page retro.

   Ce que ce fichier ne fait pas :

   - Les libelles des liens sont des aria-label et des infobulles de
     presentation (carte #149), que le modele ne porte pas sous cette forme :
     ils restent statiques. Seules les URLs sont hydratees.
   - contact.chatDirect n'est pas reecrit : le libelle du bouton du chat
     ("Contactez-moi", "Discuter en direct") est un libelle d'interface de
     la page (carte #143), pas le texte du modele. Le gate ne le compare
     pas non plus.
   - Un bloc dont la structure ne correspond plus (un compte de liens, de
     colonnes ou de puces qui a change) est saute entier. Si le fetch
     echoue, le HTML statique reste, et tests/model-gate.mjs (controle
     pro_contact) le compare au modele pour que le repli ne derive pas.
   - disponibilite n'a pas de contrepartie sur la page Pro : aucun element
     ne la porte, ce fichier ne l'ecrit nulle part (ecart documente dans
     pro/MODULES.md et dans le rapport de la carte #159).
   - Ce n'est pas un module de pro/MODULES.md : aucun slot, aucun
     pro:module-ready, aucune feuille.

   Rejouer ce fichier ne change rien : la garde sur <html> sort avant le
   fetch, et chaque ecriture est une affectation absolue. */
(() => {
  'use strict';

  const section = document.getElementById('contact');
  const phraseCoco = document.querySelector('footer.pied p.coco');
  if (!section && !phraseCoco) {
    return;
  }
  if (document.documentElement.dataset.modelProContact) {
    return;
  }
  document.documentElement.dataset.modelProContact = 'chargement';

  const script = document.currentScript;
  const url = script && script.src
    ? new URL('../data/content-model.json', script.src).href
    : 'data/content-model.json';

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
    return Array.isArray(v) ? v : null;
  };

  const net = valeur => String(valeur == null ? '' : valeur).replace(/\s+/g, ' ').trim();

  const poserPaire = (el, paire) => {
    const fr = el.querySelector('.l-fr');
    const en = el.querySelector('.l-en');
    const vfr = texte(paire, 'fr');
    const ven = texte(paire, 'en');
    if (fr && vfr) { fr.textContent = vfr; }
    if (en && ven) { en.textContent = ven; }
  };

  const hydrater = modele => {
    const c = modele.contact;
    if (!c) { return; }

    /* L'email : les deux ancres mailto de la carte, recto et verso. */
    try {
      if (section && typeof c.email === 'string' && c.email) {
        const ancres = [...section.querySelectorAll('p.ccard-mail a[href^="mailto:"], p.ccard-xp-mail a[href^="mailto:"]')];
        ancres.forEach(a => {
          a.setAttribute('href', 'mailto:' + c.email);
          a.textContent = c.email;
        });
      }
    } catch (e) { /* le repli statique reste pour ce bloc */ }

    /* Les URLs des liens : les deux listees d'icones, dans l'ordre du
       modele. Les libelles (aria-label, infobulles) restent statiques. */
    try {
      const liens = Array.isArray(c.liens) ? c.liens : [];
      if (section && liens.length) {
        ['ccard-links', 'ccard-xp-links'].forEach(classe => {
          const ul = section.querySelector('ul.' + classe);
          if (!ul) { return; }
          const ancres = [...ul.querySelectorAll('a[href]')];
          if (ancres.length !== liens.length) { return; }
          ancres.forEach((a, i) => {
            if (typeof liens[i].url === 'string' && liens[i].url) {
              a.setAttribute('href', liens[i].url);
            }
          });
        });
      }
    } catch (e) { /* le repli statique reste pour ce bloc */ }

    /* Les deux colonnes d'appels, dans l'ordre du modele : titre, puis
       introduction et points numérotés (recruteur) ou paragraphe (projet). */
    try {
      const appels = Array.isArray(c.appels) ? c.appels : [];
      const colonnes = section ? [...section.querySelectorAll('.contact-calls > .call')] : [];
      if (appels.length && colonnes.length === appels.length) {
        colonnes.forEach((col, i) => {
          const a = appels[i];
          const h3 = col.querySelector('h3');
          if (h3) { poserPaire(h3, a.titre); }
          const pointsFr = listeDe(a.points, 'fr');
          const pointsEn = listeDe(a.points, 'en');
          if (pointsFr || pointsEn) {
            const intro = col.querySelector('p');
            if (intro && a.intro) { poserPaire(intro, a.intro); }
            const items = [...col.querySelectorAll('ol > li')];
            [['fr', pointsFr], ['en', pointsEn]].forEach(([lang, points]) => {
              if (!points || items.length !== points.length) { return; }
              items.forEach((li, j) => {
                const span = li.querySelector('.l-' + lang);
                const valeur = texte(points[j], lang) || String(points[j]);
                if (span && valeur) { span.textContent = valeur; }
              });
            });
          } else if (a.texte) {
            const p = col.querySelector('p');
            if (p) { poserPaire(p, a.texte); }
          }
        });
      }
    } catch (e) { /* le repli statique reste pour ce bloc */ }

    /* La phrase Coco du pied de page : le texte est reecrit autour du lien
       inline, que certs-coco.js a branche au chargement. */
    try {
      if (phraseCoco && c.noteCoco) {
        ['fr', 'en'].forEach(lang => {
          const span = phraseCoco.querySelector('.l-' + lang);
          const lien = span ? span.querySelector('a.coco-lien') : null;
          const phrase = texte(c.noteCoco, lang);
          if (!span || !lien || !phrase) { return; }
          const mot = net(lien.textContent);
          const at = mot ? phrase.indexOf(mot) : -1;
          if (at < 0) { return; }
          [...span.childNodes].forEach(n => {
            if (n.nodeType === 3) { span.removeChild(n); }
          });
          span.insertBefore(document.createTextNode(phrase.slice(0, at)), lien);
          lien.parentNode.insertBefore(
            document.createTextNode(phrase.slice(at + mot.length)),
            lien.nextSibling
          );
        });
      }
    } catch (e) { /* le repli statique reste pour ce bloc */ }
  };

  try {
    fetch(url, { cache: 'no-store' })
      .then(reponse => (reponse.ok ? reponse.json() : null))
      .then(donnees => {
        if (!donnees) {
          document.documentElement.dataset.modelProContact = 'repli';
          return;
        }
        hydrater(donnees);
        document.documentElement.dataset.modelProContact = 'pret';
      })
      .catch(() => {
        document.documentElement.dataset.modelProContact = 'repli';
      });
  } catch (e) {
    document.documentElement.dataset.modelProContact = 'repli';
  }
})();
