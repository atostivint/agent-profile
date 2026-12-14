/* Module retro-boot : pop-up et demarrage Windows XP. Carte #6, et elle seule.
   Slot : #slot-retro-boot. Charge par pro/index.html en defer, apres pro.js.
   Coquille : le module ne fait rien tant que le ticket #6 n'a rien ecrit. Il ne
   lit et ne modifie que son slot, et sort sans bruit si le slot est absent.
   Le pop-up ne s'ouvre jamais tout seul au chargement : la page doit rester
   lisible sans lui, et sans JavaScript elle n'affiche rien de ce module. */
(function () {
  'use strict';
  var slot = document.getElementById('slot-retro-boot');
  if (!slot) { return; }
})();
