/* Module certs-coco : reperes animes, cartes de certifications, fenetre Coco.
   Carte #33, et elle seule. Slots : #slot-reperes, #slot-certs, #slot-coco.
   Charge par pro/index.html en defer, apres pro.js.
   Coquille : le module ne fait rien tant que le ticket #33 n'a rien ecrit. Il ne
   lit et ne modifie que ses trois slots, et sort sans bruit des que l'un manque :
   un corps qui ecrirait dans #slot-certs ne doit pas tourner avec un slot nul.
   Les chiffres et les dates viennent du document : rien n'est invente ici. */
(function () {
  'use strict';
  var reperes = document.getElementById('slot-reperes');
  var certs = document.getElementById('slot-certs');
  var coco = document.getElementById('slot-coco');
  if (!reperes || !certs || !coco) { return; }
})();
