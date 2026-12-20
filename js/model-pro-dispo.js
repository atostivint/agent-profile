/* AT-MODEL-165 (at-agent-profile#165) : la page Pro (/) hydrate sa
   disponibilite depuis data/content-model.json, sur le meme pattern que
   js/model-content.js pour la page retro et js/model-pro-contact.js pour le
   contact. Ce fichier concerne disponibilite.statut (la puce .status-dispo du
   hero) et disponibilite.texte (le bloc #disponibilite de #contact).

   Ce que ce fichier fait, et rien d'autre :

   1. Il fetch data/content-model.json une fois, a son chargement. L'URL est
      derivee du src du script, comme js/model-content.js le fait.
   2. Il reecrit les deux couches de langue independamment : chaque span
      .l-fr recoit le francais du modele, chaque span .l-en l'anglais. Une
      langue manquante laisse le span statique, au lieu de copier l'autre
      langue dans la mauvaise couche.
   3. Il n'ecrit que du texte (textContent) : aucun innerHTML, aucun noeud
      remplace. Le HTML statique est le repli sans JavaScript et si le fetch
      echoue ; tests/model-gate.mjs (controle pro_dispo) le compare au modele
      pour que ce repli ne derive pas en silence.

   Ce que ce fichier ne fait pas :

   - Aucune valeur n'est ecrite ici : situation, preavis et date de demarrage
     ne sont pas des champs du modele, ils restent "sur demande" dans le
     texte du bloc. Aucun tarif, salaire ni telephone ne sont inventes.
   - Il ne touche ni la carte de contact, ni les appels "Si vous recrutez" et
     "Si vous avez un projet" : js/model-pro-contact.js les hydrate deja.
   - Ce n'est pas un module de pro/MODULES.md : aucun slot, aucun
     pro:module-ready, aucune feuille. Il est charge par index.html apres
     js/model-pro-contact.js et avant js/webmcp.js.

   Rejouer ce fichier ne change rien : la garde sur <html> sort avant le
   fetch, et chaque ecriture est une affectation absolue. */
(() => {
  'use strict';

  const badge = document.querySelector('header.hero .status-dispo');
  const bloc = document.getElementById('disponibilite');
  if (!badge && !bloc) {
    return;
  }
  if (document.documentElement.dataset.modelProDispo) {
    return;
  }
  /* Etats pour les gates et le harnais : 'chargement' pendant le fetch,
     'pret' une fois le bloc hydrate, 'repli' quand le fetch a echoue. */
  document.documentElement.dataset.modelProDispo = 'chargement';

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
    const d = modele.disponibilite;
    if (!d) { return; }
    try {
      if (badge) { poserPaire(badge, d.statut); }
    } catch (e) { /* le repli statique reste pour la puce */ }
    try {
      if (bloc) { poserPaire(bloc, d.texte); }
    } catch (e) { /* le repli statique reste pour le bloc */ }
  };

  try {
    fetch(url, { cache: 'no-store' })
      .then(reponse => (reponse.ok ? reponse.json() : null))
      .then(donnees => {
        if (!donnees) {
          document.documentElement.dataset.modelProDispo = 'repli';
          return;
        }
        hydrater(donnees);
        document.documentElement.dataset.modelProDispo = 'pret';
      })
      .catch(() => {
        /* le repli statique reste */
        document.documentElement.dataset.modelProDispo = 'repli';
      });
  } catch (e) {
    /* Un navigateur sans fetch garde le repli statique. */
    document.documentElement.dataset.modelProDispo = 'repli';
  }
})();