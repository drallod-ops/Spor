# Petit Bond

Un jeu d'évolution dans le navigateur : pars d'une cellule minuscule et fais grandir ta drôle d'espèce.

**Jouer : https://drallod-ops.github.io/Spor/**

Sur iPhone : ouvrir le lien dans Safari, bouton Partager, puis « Sur l'écran d'accueil ».

Quatre façons de jouer : algues ou viande, seule ou en bande. Un carnivore traque des proies qui l'entendent venir ; un herbivore se cache, broute et conquiert des jardins gardés. Pour évoluer, il faut chanter, trouver un partenaire et pondre.

Ensuite, la terre ferme : une bête à pattes, vue de profil. Les combats se jouent au bon moment (toucher quand les deux cercles se rejoignent), l'amitié en imitant les gestes de l'autre. Chaque région est tenue par une espèce à charmer ou à dominer.

## Où en est le jeu
- [x] 1. Cellule
- [ ] 2. Créature (en cours : première région sur quatre, la Grande Prairie)
- [ ] 3. Tribu
- [ ] 4. Civilisation, puis nouvelle planète

## Fichiers
- `sim.js` : règles de la cellule, pièces des deux phases, sauvegarde
- `terre.js` : règles de la terre ferme
- `dessin.js`, `dessin-terre.js` : tous les dessins
- `main.js` : écrans, commandes, éditeur
- `main-terre.js` : affichage et boutons de la terre ferme
- `son.js` : bruitages et musique
- `test.mjs`, `test-terre.mjs` : vérifications automatiques (`node test.mjs`, `node test-terre.mjs`)

Aucune bibliothèque ni étape de fabrication : les fichiers sont servis tels quels par GitHub Pages.
