/* Module domains : donut equilibre et liste a survol. Carte #28, et elle seule.
   Slot : #slot-domains. Charge par pro/index.html en defer, apres pro.js.
   Coquille : le module ne fait rien tant que le ticket #28 n'a rien ecrit. Il ne
   lit et ne modifie que son slot, et sort sans bruit si le slot est absent.
   Les quatre chiffres du donut sont ceux de la section : aucun total invente. */
(function () {
  'use strict';
  var slot = document.getElementById('slot-domains');
  if (!slot) { return; }
})();
