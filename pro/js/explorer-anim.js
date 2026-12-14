/* Module explorer-anim : visuels et animations cas par cas dans l'explorateur.
   Carte #34, et elle seule. Slot : #slot-explorer-anim.
   Charge par pro/index.html en defer, apres pro.js, donc la selection de depart
   de l'explorateur est deja posee quand le module demarre.
   Coquille : le module ne fait rien tant que le ticket #34 n'a rien ecrit. Il ne
   lit et ne modifie que son slot, et sort sans bruit si le slot est absent. */
(function () {
  'use strict';
  var slot = document.getElementById('slot-explorer-anim');
  if (!slot) { return; }
})();
