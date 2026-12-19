/* AT-MODEL-159 (at-agent-profile#159) : la page Pro (/) hydrate son hero
   depuis data/content-model.json, sur le meme pattern que js/model-content.js
   pour la page retro. Ce fichier ne concerne que le hero : hero.nom dans le
   h1, hero.titre dans la paire l-fr / l-en de .hero-role.

   Ce que ce fichier fait, et rien d'autre :

   1. Il fetch data/content-model.json une fois, a son chargement. L'URL est
      derivee du src du script, comme js/model-content.js et js/watermark.js
      le font, donc la page marche partout ou elle est servie.
   2. Il reecrit les deux couches de langue independamment : le span .l-fr
      recoit le francais du modele, le span .l-en l'anglais. Un champ qui
      n'a pas la langue de la couche est laisse statique plutot que copie
      depuis l'autre langue.
   3. Il n'ecrit que du texte (textContent) : aucun innerHTML, aucun noeud
      remplace. Le h1 ne porte qu'un texte unique, donc hero.nom n'y est
      ecrit que si le modele le donne a l'identique dans les deux langues.

   Ce que ce fichier ne fait pas :

   - Aucune chaine n'est ecrite ici : tout vient du modele. Si le fetch
     echoue (fichier local, reseau bloque), ou si la structure de la page ne
     correspond plus (un span a disparu), le bloc reste statique : le HTML
     statique est le repli sans JavaScript, et tests/model-gate.mjs (controle
     pro_hero) le compare au modele pour que le repli ne derive pas.
   - Ce n'est pas un module de pro/MODULES.md : aucun slot, aucun
     pro:module-ready, aucune feuille. Il est charge par index.html comme
     js/webmcp.js et js/crisp.js.

   Rejouer ce fichier ne change rien : la garde sur <html> sort avant le
   fetch, et chaque ecriture est une affectation absolue. */
(() => {
  'use strict';

  const role = document.querySelector('header.hero p.hero-role');
  const h1 = document.querySelector('header.hero h1');
  if (!role && !h1) {
    return;
  }
  if (document.documentElement.dataset.modelProHero) {
    return;
  }
  /* Marqueur d'etat pour les gates et le harnais : 'chargement' pendant le
     fetch, 'pret' une fois le bloc hydrate, 'repli' quand le fetch a echoue
     et que le statique reste. */
  document.documentElement.dataset.modelProHero = 'chargement';

  const script = document.currentScript;
  const url = script && script.src
    ? new URL('../data/content-model.json', script.src).href
    : 'data/content-model.json';

  /* Une paire {fr, en} lue dans une langue. Une langue manquante repond une
     chaine vide : l'appelant laisse alors le texte statique en place, parce
     que copier l'autre langue mettrait de l'anglais dans la couche francaise. */
  const texte = (paire, lang) => {
    if (paire == null) { return ''; }
    if (typeof paire === 'string' || typeof paire === 'number') { return String(paire); }
    if (Array.isArray(paire) || typeof paire !== 'object') { return ''; }
    const v = paire[lang];
    if (v == null || v === '') { return ''; }
    return Array.isArray(v) ? v.join(' ') : String(v);
  };

  /* Ecrit la paire dans les deux spans de langue d'un element, chacun de son
     cote : une langue absente du modele laisse le span statique. */
  const poserPaire = (el, paire) => {
    const fr = el.querySelector('.l-fr');
    const en = el.querySelector('.l-en');
    const vfr = texte(paire, 'fr');
    const ven = texte(paire, 'en');
    if (fr && vfr) { fr.textContent = vfr; }
    if (en && ven) { en.textContent = ven; }
  };

  const hydrater = modele => {
    const h = modele.hero;
    if (!h) { return; }
    try {
      if (h1) {
        const nomFr = texte(h.nom, 'fr');
        const nomEn = texte(h.nom, 'en');
        /* Le h1 n'a pas de paire de langue : il ne recoit le nom que si le
           modele le donne a l'identique dans les deux langues. */
        if (nomFr && nomFr === nomEn) { h1.textContent = nomFr; }
      }
      if (role) { poserPaire(role, h.titre); }
    } catch (e) { /* le repli statique reste pour ce bloc */ }
  };

  try {
    fetch(url, { cache: 'no-store' })
      .then(reponse => (reponse.ok ? reponse.json() : null))
      .then(donnees => {
        if (!donnees) {
          document.documentElement.dataset.modelProHero = 'repli';
          return;
        }
        hydrater(donnees);
        document.documentElement.dataset.modelProHero = 'pret';
      })
      .catch(() => {
        /* le repli statique reste */
        document.documentElement.dataset.modelProHero = 'repli';
      });
  } catch (e) {
    /* Un navigateur sans fetch garde le repli statique. */
    document.documentElement.dataset.modelProHero = 'repli';
  }
})();
