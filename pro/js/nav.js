/* Module nav : navigation rapide flottante. Carte #27, et elle seule.
   Slot : #slot-nav. Charge par pro/index.html en defer, apres pro.js, donc le
   document est deja pret et pro.js a fini d'habiller la page.
   Coquille : le module ne fait rien tant que le ticket #27 n'a rien ecrit. Il ne
   lit et ne modifie que son slot, et sort sans bruit si le slot est absent. */
(function () {
  'use strict';
  var slot = document.getElementById('slot-nav');
  if (!slot) { return; }
})();
