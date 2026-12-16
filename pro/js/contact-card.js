/* Carte de visite de #contact : retournement 3D et vCard 3.0, tout cote client.
   Aucune donnee privee, aucun numero de telephone : seulement le nom, le titre,
   l email public deja publie sur le site et son URL. Aucun evenement
   pro:module-ready : cette carte n est pas un module de la table MODULES.md,
   elle vit dans le HTML statique de #contact et ne cree aucun slot. */

(() => {
  'use strict';

  const scene = document.getElementById('contact-card');
  const bouton = document.getElementById('contact-vcf');
  if (!scene || !bouton) return;

  /* Garde d'idempotence : un second chargement du fichier ne pose pas une
     deuxieme paire d'ecouteurs et ne rechange pas l'etat de la carte. */
  if (scene.dataset.ccardReady === '1') return;
  scene.dataset.ccardReady = '1';

  const LIBELLES = {
    fr: {
      recto: 'Carte de visite Alexandre Tostivint, Architecte Cloud Senior, recto FUI. Appuyez sur Entrée ou Espace pour afficher le verso Windows XP.',
      verso: 'Carte de visite Alexandre Tostivint, verso Windows XP. Appuyez sur Entrée ou Espace pour revenir au recto FUI.',
    },
    en: {
      recto: 'Business card Alexandre Tostivint, Senior Cloud Architect, FUI front. Press Enter or Space to show the Windows XP back.',
      verso: 'Business card Alexandre Tostivint, Windows XP back. Press Enter or Space to return to the FUI front.',
    },
  };

  let langue = document.documentElement.lang === 'en' ? 'en' : 'fr';
  let retourne = false;

  function annonce() {
    scene.setAttribute('aria-label', LIBELLES[langue][retourne ? 'verso' : 'recto']);
  }

  function retourner(sens) {
    retourne = sens;
    scene.classList.toggle('is-flipped', retourne);
    scene.setAttribute('aria-pressed', retourne ? 'true' : 'false');
    annonce();
  }

  scene.addEventListener('click', () => retourner(!retourne));
  scene.addEventListener('keydown', evenement => {
    if (evenement.key === 'Enter' || evenement.key === ' ' || evenement.key === 'Spacebar') {
      evenement.preventDefault();
      retourner(!retourne);
    }
  });

  /* Le dispatch de pro.js est idempotent : il tombe aussi a l'initialisation.
     On compare donc la langue courante avant d'agir, pour ne pas annoncer une
     bascule qui n'a pas eu lieu. */
  document.addEventListener('profile-langchange', evenement => {
    const recue = evenement && evenement.detail && evenement.detail.lang === 'en' ? 'en' : 'fr';
    if (recue === langue) return;
    langue = recue;
    annonce();
  });

  function vcard() {
    const titre = langue === 'en' ? 'Senior Cloud Architect' : 'Architecte Cloud Senior';
    return [
      'BEGIN:VCARD',
      'VERSION:3.0',
      'N:Tostivint;Alexandre;;;',
      'FN:Alexandre Tostivint',
      'TITLE:' + titre,
      'EMAIL;TYPE=INTERNET:alexandre@tostivint.bzh',
      'URL:https://alexandre.tostivint.bzh/',
      'END:VCARD',
    ].join('\r\n') + '\r\n';
  }

  bouton.addEventListener('click', () => {
    const url = URL.createObjectURL(new Blob([vcard()], { type: 'text/vcard;charset=utf-8' }));
    const lien = document.createElement('a');
    lien.href = url;
    lien.download = 'alexandre-tostivint.vcf';
    document.body.appendChild(lien);
    lien.click();
    lien.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  });

  annonce();
})();
