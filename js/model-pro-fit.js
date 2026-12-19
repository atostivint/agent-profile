/* AT-MODEL-159 (at-agent-profile#159) : la page Pro (/) hydrate les details
   de sa matrice d'adequation (#fit) depuis data/content-model.json, sur le
   meme pattern que js/model-content.js pour la page retro. Ce fichier ne
   concerne que fitCheck[].points : le texte de chaque .fit-detail.

   La matrice Pro presente les points du modele en lignes filtrable : chaque
   entree fitCheck[] devient un groupe de lignes .fit-row porte par un
   data-sig. La correspondance entre la cle du modele et le data-sig de la
   page est de la presentation Pro, elle est declaree ici et dans
   tests/model-gate.mjs (controle pro_fitcheck) qui verifie la meme table :
   une cle que la table ne connait pas reste statique ici et rougit le gate.

   Ce que ce fichier fait, et rien d'autre :

   1. Il fetch data/content-model.json une fois, a son chargement. L'URL est
      derivee du src du script, comme js/model-content.js le fait.
   2. Il reecrit les deux couches de langue independamment dans les spans
      .l-fr / .l-en de chaque .fit-detail. Une langue manquante laisse le
      span statique.
   3. Il n'ecrit que du texte (textContent) : aucun innerHTML.

   Ce que ce fichier ne fait pas :

   - Les libelles d'axe (.fit-axis), les pastilles de signal (.fit-sig) et
     les boutons de filtre sont de la presentation Pro que le modele ne
     porte pas : ils restent statiques, et le gate ne les compare pas.
   - Un groupe dont le compte de lignes ne correspond plus au compte de
     points du modele est saute entier : un modele casse ne peint pas une
     moitie de matrice. Si le fetch echoue, le HTML statique reste, et
     tests/model-gate.mjs (controle pro_fitcheck) le compare au modele.
   - Ce n'est pas un module de pro/MODULES.md : aucun slot, aucun
     pro:module-ready, aucune feuille. le filtre rapide de #fit continue
     de vivre dans pro/js/fit-matrix.js, qui ne lit pas le modele.

   Rejouer ce fichier ne change rien : la garde sur <html> sort avant le
   fetch, et chaque ecriture est une affectation absolue. */
(() => {
  'use strict';

  const matrice = document.getElementById('fit-matrix');
  if (!matrice) {
    return;
  }
  if (document.documentElement.dataset.modelProFit) {
    return;
  }
  document.documentElement.dataset.modelProFit = 'chargement';

  /* cle du modele -> data-sig de la page. Declare aussi dans
     tests/model-gate.mjs : les deux tables doivent rester identiques. */
  const SIG_PAR_CLE = { fort: 'strong', discutable: 'talk', horsScope: 'no' };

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

  /* La liste que porte une paire dans une langue, ou null quand le modele ne
     la publie pas dans cette langue. */
  const listeDe = (paire, lang) => {
    if (!paire || typeof paire !== 'object' || Array.isArray(paire)) { return null; }
    const v = paire[lang];
    return Array.isArray(v) ? v : null;
  };

  const hydrater = modele => {
    const fits = Array.isArray(modele.fitCheck) ? modele.fitCheck : [];
    if (!fits.length) { return; }
    try {
      fits.forEach(f => {
        const sig = f && SIG_PAR_CLE[f.cle];
        if (!sig) { return; }
        const lignes = [...matrice.querySelectorAll('.fit-row[data-sig="' + sig + '"]')];
        ['fr', 'en'].forEach(lang => {
          const points = listeDe(f.points, lang);
          if (!points) { return; }
          /* Echec ferme : un compte qui ne correspond plus saute le groupe. */
          if (lignes.length !== points.length) { return; }
          lignes.forEach((ligne, j) => {
            const detail = ligne.querySelector('.fit-detail');
            const span = detail ? detail.querySelector('.l-' + lang) : null;
            const valeur = texte(points[j], lang) || String(points[j]);
            if (span && valeur) { span.textContent = valeur; }
          });
        });
      });
    } catch (e) { /* le repli statique reste pour ce bloc */ }
  };

  try {
    fetch(url, { cache: 'no-store' })
      .then(reponse => (reponse.ok ? reponse.json() : null))
      .then(donnees => {
        if (!donnees) {
          document.documentElement.dataset.modelProFit = 'repli';
          return;
        }
        hydrater(donnees);
        document.documentElement.dataset.modelProFit = 'pret';
      })
      .catch(() => {
        document.documentElement.dataset.modelProFit = 'repli';
      });
  } catch (e) {
    document.documentElement.dataset.modelProFit = 'repli';
  }
})();
