/* Module timeline : frise Parcours verticale. Carte #32, et elle seule.
   Slot : #slot-timeline. Charge par pro/index.html en defer, apres pro.js.
   Coquille : le module ne fait rien tant que le ticket #32 n'a rien ecrit. Il ne
   lit et ne modifie que son slot, et sort sans bruit si le slot est absent.
   Les entrees, leurs dates et leurs libelles viennent du <ol class="timeline">
   de la section : aucun texte n'est invente ici. */
(function () {
  'use strict';
  var slot = document.getElementById('slot-timeline');
  if (!slot) { return; }
})();
