# Propositions de rework du Hero (avec maquettes interactives)

Trois pistes visuelles pour remplacer l'enchaînement actuel (Hero + bloc "EN CHIFFRES" + section "À propos" redondante), toutes fidèles aux faits de `index.md` et au thème Windows XP.

| Option | Principe | Atout principal | Point d'attention | Maquette | Captures |
| ------ | -------- | --------------- | ----------------- | -------- | -------- |
| **1. Carte d'identité XP (GroupBox)** | `fieldset` 2 colonnes : identité + badges AWS/Azure à gauche, 2 phrases + 3 pastilles + CTA à droite, barre IE discrète pour `/index.md` | Très lisible en 10 s, supprime la redondance Hero / À propos | Plus dense en haut de page sur grand écran | [`hero-v1-executive-card.html`](hero-v1-executive-card.html) | [`1370px`](previews/hero-v1-1370.png) / [`390px`](previews/hero-v1-390.png) |
| **2. Dossier à onglets XP** | En-tête compact + onglets Property Sheet (`Synthèse 30s`, `Missions`, `Où je me situe`, `Pour les agents`) | Zéro surcharge au premier regard, très natif Windows XP | Nécessite un clic pour lire Missions ou Fit check | [`hero-v2-tabbed-dossier.html`](hero-v2-tabbed-dossier.html) | [`1370px`](previews/hero-v2-1370.png) / [`390px`](previews/hero-v2-390.png) |
| **3. Éditorial + Encart En bref** | Colonne éditoriale naturelle à gauche + fiche XP "En bref" à droite (remplace le gros bloc "EN CHIFFRES") | Garde le ton personnel tout en donnant les repères clés | S'empile verticalement sous 680 px | [`hero-v3-split-editorial.html`](hero-v3-split-editorial.html) | [`1370px`](previews/hero-v3-1370.png) / [`390px`](previews/hero-v3-390.png) |

## Recommandation
- **Option 1** ou **Option 3** si tu veux garder le déroulé classique de la page en supprimant simplement la redondance entre Hero, "EN CHIFFRES" et "À propos".
- **Option 2** si tu veux transformer le haut de page en véritable fiche "Propriétés" interactive à onglets.
