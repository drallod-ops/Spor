# Petit Bond

Un jeu d'évolution dans le navigateur : pars d'une cellule minuscule et fais grandir ta drôle d'espèce.

**Jouer : https://drallod-ops.github.io/Spor/**

Sur iPhone : ouvrir le lien dans Safari, bouton Partager, puis « Sur l'écran d'accueil ».

D'abord, la mer et sa chaîne alimentaire. Quatre façons d'y vivre :
- **Algues** : brouter, se cacher dans les grosses algues, conquérir des jardins gardés. **Viande** : traquer des proies qui entendent venir, puis défendre sa prise contre les charognards.
- **Seule** : énorme et coriace. Un chasseur de même taille n'ose pas venir seul, et un bond le repousse. **En bande** : petits et fragiles, mais nombreux. La vie se compte en poissons, et le banc éclate pour semer un chasseur.

Les chasseurs ont faim, se fatiguent, digèrent, guettent dans les algues et attaquent à plusieurs plus gros qu'eux. En grandissant, les géants d'hier font ta taille. Pour évoluer, il faut chanter, trouver un partenaire et pondre.

Ensuite, la terre ferme. On façonne son corps (quatre pattes, debout, coureur ou six pattes), puis on explore quatre régions reliées par des chemins. Chacune a son paysage, son danger et un peuple à charmer ou à dominer, jusqu'au Grand Rassemblement.

- **Face-à-face** : l'autre annonce son geste, on répond du pouce. Vers le haut, on tient tête ; vers le bas, on apaise ; vers l'avant, on frappe ; vers l'arrière, on esquive ou on s'en va ; toucher en rythme, c'est chanter.
- **Rapports sociaux** : chaque habitant a un prénom, un caractère, une confiance et une crainte. Il se souvient de ce qu'il a vu et le raconte aux autres ; on peut rattraper une rumeur avant qu'elle n'arrive au village. Il garde rancune aussi : le pardon se mérite.
- **Villages** : ils se défendent. La sentinelle sonne l'alarme, les habitants se relaient, le chef est bien gardé, et des peuples amis entre eux peuvent se liguer.
- **Conséquences** : alliés, vassaux, ennemis ou disparus, les espèces croisées ne seront pas les mêmes dans la suite de l'aventure.

## Où en est le jeu
- [x] 1. Cellule
- [x] 2. Créature : Grande Prairie, Bois Murmure, Crocs Rouges, Marais aux Échanges, Grand Rassemblement
- [ ] 3. Tribu
- [ ] 4. Civilisation, puis nouvelle planète

## Fichiers
Règles, sans affichage :
- `sim.js` : la cellule, les pièces des deux phases, la sauvegarde
- `terre.js` : la terre ferme ; `social.js` : confiance, crainte, rumeurs ; `duel.js` : face-à-face ; `regions.js` : les quatre cartes ; `especes.js` : les habitants

Écrans et commandes :
- `main.js` : écrans, cellule, éditeur ; `manette.js` : quel doigt dirige ; `main-terre.js` : terre ferme ; `face.js` : face-à-face
- `reactions.js` : ce que le jeu montre quand il se passe quelque chose ; `panneaux.js` : carnet, carte, conversations ; `son.js` : bruitages, voix et musique

Dessin :
- `gl.js` : pinceau et lumières ; `scene.js` : le monde vu en profondeur ; `decor.js` : paysages et objets ; `betes.js` : les bêtes et leurs mouvements
- `mer.js` : l'eau ; `dessin.js` : les bêtes et aliments de la cellule

Vérifications : `node test.mjs` (cellule), `node test-terre.mjs` (terre ferme, avec `robot.mjs` qui joue toute la partie).

Aucune bibliothèque ni étape de fabrication : les fichiers sont servis tels quels par GitHub Pages.
