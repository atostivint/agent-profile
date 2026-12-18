/* Carte de visite de #contact : retournement 3D et vCard 3.0, tout cote client.
   Aucune donnee privee, aucun numero de telephone : seulement le nom, le titre,
   l email public deja publie sur le site et son URL. Aucun evenement
   pro:module-ready : cette carte n est pas un module de la table MODULES.md,
   elle vit dans le HTML statique de #contact et ne cree aucun slot.
   Depuis #126, le retournement ne se fait plus par un clic sur la scene (qui
   bloquait les liens du recto) mais par deux boutons dedies : le bouton
   Retourner du recto (#contact-flip) et la croix rouge du verso
   (#contact-flip-back). Depuis
   #140, le recto est compact et le verso porte la meme carte en design XP
   Luna ; les deux faces ont leur bouton vCard (.vcf), tous deux branches ici.
   Depuis #149, le bouton Retourner du recto porte un libelle court visible
   (Retourner / Flip) : son aria-label reprend ce verbe, pour que le nom
   accessible contienne le libelle visible (label in name).
   La face cachee est inerte : hors arbre d accessibilite, hors ordre de
   tabulation, sans clic. */

(() => {
  'use strict';

  const scene = document.getElementById('contact-card');
  const bouton = document.getElementById('contact-vcf');
  const boutonsVcf = scene ? scene.querySelectorAll('.ccard-vcf') : [];
  const recto = scene ? scene.querySelector('.ccard-fui') : null;
  const verso = scene ? scene.querySelector('.ccard-xp') : null;
  const versVerso = document.getElementById('contact-flip');
  const versRecto = document.getElementById('contact-flip-back');
  if (!scene || !bouton || !boutonsVcf.length || !recto || !verso || !versVerso || !versRecto) return;

  /* Garde d idempotence : un second chargement du fichier ne pose pas une
     deuxieme paire d ecouteurs et ne rechange pas l etat de la carte. */
  if (scene.dataset.ccardReady === '1') return;
  scene.dataset.ccardReady = '1';

  const LIBELLES = {
    fr: {
      verso: 'Retourner la carte : afficher le verso Windows XP',
      recto: 'Revenir au recto FUI de la carte de visite',
    },
    en: {
      verso: 'Flip the card: show the Windows XP back',
      recto: 'Return to the FUI front of the business card',
    },
  };

  let langue = document.documentElement.lang === 'en' ? 'en' : 'fr';
  let retourne = false;

  function annonce() {
    versVerso.setAttribute('aria-label', LIBELLES[langue].verso);
    versRecto.setAttribute('aria-label', LIBELLES[langue].recto);
  }

  /* La face cachee devient inerte et la face visible redevient interactive.
     Le focus suit la carte : le bouton qui vient d etre active est emporte
     par sa face dans l inertie, il serait perdu au body sinon ; on le pose
     sur le bouton correspondant de la face qui arrive. */
  function retourner(sens) {
    retourne = sens;
    scene.classList.toggle('is-flipped', retourne);
    recto.inert = retourne;
    verso.inert = !retourne;
    const actif = document.activeElement;
    if (actif && (retourne ? recto : verso).contains(actif)) {
      (retourne ? versRecto : versVerso).focus();
    }
  }

  versVerso.addEventListener('click', () => retourner(true));
  versRecto.addEventListener('click', () => retourner(false));

  /* Le dispatch de pro.js est idempotent : il tombe aussi a l initialisation.
     On compare donc la langue courante avant d agir, pour ne pas annoncer une
     bascule qui n a pas eu lieu. */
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

  /* Depuis #140, les deux faces portent la meme action vCard compacte :
     le bouton du recto FUI et celui du verso XP Luna la declenchent tous
     les deux, avec le meme contenu. */
  boutonsVcf.forEach(boutonVcf => {
    boutonVcf.addEventListener('click', () => {
      const url = URL.createObjectURL(new Blob([vcard()], { type: 'text/vcard;charset=utf-8' }));
      const lien = document.createElement('a');
      lien.href = url;
      lien.download = 'alexandre-tostivint.vcf';
      document.body.appendChild(lien);
      lien.click();
      lien.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    });
  });

  /* Au repos, le verso est cache : inerte des l initialisation. */
  verso.inert = true;
  annonce();
})();
