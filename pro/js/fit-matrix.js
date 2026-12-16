/* Controleur du filtre rapide de la section 08.
   Idempotent : un second passage ne pose aucun ecouteur de plus.
   Aucun evenement pro:module-ready, aucun slot, aucune ecriture de texte :
   les deux langues sont deja dans la page et la feuille de garde les masque. */
(function () {
  'use strict';
  var racine = document.getElementById('fit-matrix');
  if (!racine || racine.getAttribute('data-fit-ready') === '1') return;
  var boutons = Array.prototype.slice.call(racine.querySelectorAll('.fit-filter'));
  var lignes = Array.prototype.slice.call(racine.querySelectorAll('.fit-row'));
  if (!boutons.length || !lignes.length) return;

  function appliquer(filtre) {
    var i;
    for (i = 0; i < lignes.length; i += 1) {
      lignes[i].hidden = filtre !== 'all' && lignes[i].getAttribute('data-sig') !== filtre;
    }
    for (i = 0; i < boutons.length; i += 1) {
      boutons[i].setAttribute('aria-pressed', String(boutons[i].getAttribute('data-filter') === filtre));
    }
  }

  function auClic(evenement) {
    appliquer(evenement.currentTarget.getAttribute('data-filter'));
  }

  for (var i = 0; i < boutons.length; i += 1) {
    boutons[i].addEventListener('click', auClic);
  }
  racine.setAttribute('data-fit-ready', '1');
})();