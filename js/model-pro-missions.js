/* AT-MODEL-159 (at-agent-profile#159) : la page Pro (/) hydrate sa section
   #missions depuis data/content-model.json, sur le meme pattern que
   js/model-content.js pour la page retro. Ce fichier ne concerne que les
   six blocs de missions : le titre dans la paire l-fr / l-en du h3, la
   description dans celle du p.

   Ce que ce fichier fait, et rien d'autre :

   1. Il fetch data/content-model.json une fois, a son chargement. L'URL est
      derivee du src du script, comme js/model-content.js le fait.
   2. Il reecrit les deux couches de langue independamment : le span .l-fr
      recoit le francais du modele, le span .l-en l'anglais. Une langue
      manquante laisse le span statique.
   3. Il n'ecrit que du texte (textContent) dans les spans existants : les
      icones SVG du h3 ne sont pas touchees, aucun innerHTML, aucun noeud
      remplace.

   Ce que ce fichier ne fait pas :

   - Aucun fait n'est ecrit ici : tout vient du modele. Le bloc est saute
     entier si le compte des <li> ne correspond plus au compte des missions
     du modele, ou si un h3 / p / span a disparu : un modele casse ne peut
     pas peindre une moitie de section. Si le fetch echoue, le HTML statique
     reste, et tests/model-gate.mjs (controle pro_missions) le compare au
     modele pour que le repli ne derive pas.
   - missions[].cta n'est pas rendu par la page Pro (le renvoi vers ia.html
     vit dans le hero) : ce fichier ne l'ecrit nulle part.
   - Ce n'est pas un module de pro/MODULES.md : aucun slot, aucun
     pro:module-ready, aucune feuille.

   Rejouer ce fichier ne change rien : la garde sur <html> sort avant le
   fetch, et chaque ecriture est une affectation absolue. */
(() => {
  'use strict';

  const liste = document.querySelector('#missions ul.missions');
  if (!liste) {
    return;
  }
  if (document.documentElement.dataset.modelProMissions) {
    return;
  }
  document.documentElement.dataset.modelProMissions = 'chargement';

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

  const poserPaire = (el, paire) => {
    const fr = el.querySelector('.l-fr');
    const en = el.querySelector('.l-en');
    const vfr = texte(paire, 'fr');
    const ven = texte(paire, 'en');
    if (fr && vfr) { fr.textContent = vfr; }
    if (en && ven) { en.textContent = ven; }
  };

  const hydrater = modele => {
    const missions = Array.isArray(modele.missions) ? modele.missions : [];
    if (!missions.length) { return; }
    try {
      const items = [...liste.querySelectorAll(':scope > li')];
      /* Echec ferme : un compte qui ne correspond plus saute le bloc entier,
         plutot que de decaler les textes d'une mission a l'autre. */
      if (items.length !== missions.length) { return; }
      items.forEach((li, i) => {
        const h3 = li.querySelector('h3');
        const p = li.querySelector('p');
        if (!h3 || !p) { return; }
        poserPaire(h3, missions[i].titre);
        poserPaire(p, missions[i].description);
      });
    } catch (e) { /* le repli statique reste pour ce bloc */ }
  };

  try {
    fetch(url, { cache: 'no-store' })
      .then(reponse => (reponse.ok ? reponse.json() : null))
      .then(donnees => {
        if (!donnees) {
          document.documentElement.dataset.modelProMissions = 'repli';
          return;
        }
        hydrater(donnees);
        document.documentElement.dataset.modelProMissions = 'pret';
      })
      .catch(() => {
        document.documentElement.dataset.modelProMissions = 'repli';
      });
  } catch (e) {
    document.documentElement.dataset.modelProMissions = 'repli';
  }
})();
