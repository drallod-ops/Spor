// Règles du jeu, sans affichage : testables dans Node (voir test.mjs).
import { CHOSES, NATURE, NOMS_BANDE, ORDRE, REGIONS } from './regions.js';
import { validerActe, validerPeuples } from './social.js';

const TAU = Math.PI * 2;
const borne = (v, a, b) => Math.max(a, Math.min(b, v));
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
export const ecartAngle = a => Math.atan2(Math.sin(a), Math.cos(a));

export const PIECES = {
  ventouse:   { nom: 'Ventouse',    genre: 'Bouches',   cout: 20, a: 0,    txt: 'Mange les algues' },
  machoires:  { nom: 'Mâchoires',   genre: 'Bouches',   cout: 30, a: 0,    txt: 'Mange la viande et mord' },
  trompe:     { nom: 'Trompe',      genre: 'Bouches',   cout: 50, a: 0,    txt: 'Mange de tout, mord un peu' },
  petitsyeux: { nom: 'Petits yeux', genre: 'Yeux',      cout: 10,  a: 0.6,  txt: 'Voir normalement' },
  grandsyeux: { nom: 'Grands yeux', genre: 'Yeux',      cout: 30, a: 0.6,  txt: 'Voir plus loin' },
  tiges:      { nom: 'Yeux sur tige', genre: 'Yeux',    cout: 40, a: 0.6,  txt: 'Signale les chasseurs cachés' },
  flagelle:   { nom: 'Flagelle',    genre: 'Mouvement', cout: 30, a: Math.PI, txt: 'Nage plus vite' },
  cils:       { nom: 'Cils',        genre: 'Mouvement', cout: 20, a: 1.9,  txt: 'Tourne et démarre mieux' },
  propulseur: { nom: 'Propulseur',  genre: 'Mouvement', cout: 40, a: 2.6,  txt: 'Bond plus long et plus fréquent' },
  epine:      { nom: 'Épine',       genre: 'Défense',   cout: 30, a: 0.5, txt: 'Pique au contact, deux fois plus fort en bond' },
  carapace:   { nom: 'Carapace',    genre: 'Défense',   cout: 40, a: 1.57, txt: '+1 cœur, protège son côté, ralentit' },
  poison:     { nom: 'Pouêt-pouêt', genre: 'Défense',   cout: 50, a: 2.6,  txt: 'Nuage puant si on te poursuit' },
  electrique: { nom: 'Zapette',     genre: 'Défense',   cout: 60, a: 0.95, txt: 'Bouton Zap : assomme autour de toi' },
};
export const DE_BASE = ['ventouse', 'machoires', 'petitsyeux', 'flagelle'];

// Terre ferme : la bête est vue de profil. u = place le long du dos (0 croupe, 6 museau), v = en travers (-1 dessus, 1 dessous).
export const PIECES2 = {
  molaires:      { nom: 'Molaires',       genre: 'Bouches', cout: 20, u: 6, v: 0, txt: 'Herbivore, croque baies et fruits' },
  bec:           { nom: 'Bec',            genre: 'Bouches', cout: 20, u: 6, v: 0, txt: 'Herbivore façon oiseau, picore baies et fruits' },
  crocs:         { nom: 'Crocs',          genre: 'Bouches', cout: 30, u: 6, v: 0, txt: 'Carnivore, mange la viande et mord' },
  gourmande:     { nom: 'Grande gueule',  genre: 'Bouches', cout: 50, u: 6, v: 0, txt: 'Omnivore, mange de tout et mord un peu' },
  petitsyeux:    { nom: 'Petits yeux',    genre: 'Yeux',    cout: 10, u: 4.98, v: -0.16, txt: 'Voir normalement' },
  grandsyeux:    { nom: 'Grands yeux',    genre: 'Yeux',    cout: 30, u: 4.98, v: -0.16, txt: 'Voit plus loin et lit mieux les intentions' },
  tiges:         { nom: 'Yeux sur tige',  genre: 'Yeux',    cout: 40, u: 4.98, v: -0.5, txt: 'Signale les rôdeurs de loin' },
  petitespattes: { nom: 'Petites pattes', genre: 'Pattes',  cout: 0,  u: 1.9, v: 1, txt: 'Marcher, tout simplement' },
  longuespattes: { nom: 'Longues pattes', genre: 'Pattes',  cout: 40, u: 1.9, v: 1, txt: 'Court plus vite' },
  grossespattes: { nom: 'Grosses pattes', genre: 'Pattes',  cout: 40, u: 1.9, v: 1, txt: '+1 cœur, coups plus forts, en impose, mais plus lent' },
  ressorts:      { nom: 'Ressorts',       genre: 'Pattes',  cout: 40, u: 0.8, v: 1, txt: 'Bond plus long et plus fréquent' },
  queue:         { nom: 'Queue',          genre: 'Atouts',  cout: 30, u: 0.1, v: -0.25, txt: 'Équilibre : esquives parfaites plus faciles' },
  plumes:        { nom: 'Plumes',         genre: 'Atouts',  cout: 20, u: 4.9, v: -0.95, txt: 'Charme : on t’aime plus vite, une erreur pardonnée' },
  oreilles:      { nom: 'Oreilles',       genre: 'Atouts',  cout: 30, u: 4.75, v: -0.85, txt: 'Entend ce qui se cache dans les herbes' },
  bras:          { nom: 'Bras',           genre: 'Atouts',  cout: 30, u: 3.2, v: 0.3, txt: 'Mange plus vite, fait tomber plus de fruits' },
  cornes:        { nom: 'Cornes',         genre: 'Combat',  cout: 30, u: 5.1, v: -0.85, txt: 'Frappe et en impose' },
  carapace:      { nom: 'Carapace',       genre: 'Combat',  cout: 40, u: 1.8, v: -0.8, txt: '+1 cœur, bloque le premier coup reçu' },
  poison:        { nom: 'Pouêt-pouêt',    genre: 'Combat',  cout: 50, u: 0.2, v: -0.8, txt: 'Tes esquives parfaites font tousser' },
  electrique:    { nom: 'Zapette',        genre: 'Combat',  cout: 60, u: 5.1, v: -0.95, txt: 'Assomme un adversaire hostile dès le début' },
};
/** Allures au choix pour certaines pièces : c'est pour faire joli. */
export const STYLES = { queue: ['renard', 'lezard', 'raton', 'pinceau', 'pompon', 'eventail'], oreilles: ['pointues', 'rondes', 'longues', 'tombantes', 'feuilles'], cornes: ['courbes', 'belier', 'bois', 'defense'] };
export const DE_BASE2 = ['molaires', 'bec', 'crocs', 'gourmande', 'petitsyeux', 'petitespattes', 'longuespattes'];
/** Les silhouettes, au choix et gratuites. pattes = où naît chaque paire, de la croupe aux épaules : moins de pattes, c'est plus de place pour le reste. */
export const POSTURES = {
  quatre:  { nom: 'Quatre pattes', pattes: [0.8, 3], txt: 'Bien d’aplomb : esquive un peu mieux' },
  debout:  { nom: 'Debout', pattes: [0.9], txt: 'Dressée : en impose et charme un peu plus' },
  coureur: { nom: 'Coureur', pattes: [1.7], txt: 'Penchée en avant : court un peu plus vite' },
  six:     { nom: 'Six pattes', pattes: [0.7, 1.9, 3.1], txt: 'Increvable : +1 cœur, un peu plus lente' },
};
// En sortant de l'eau : ces pièces restent, les autres tombent et sont remboursées, mais leur cousine terrestre est connue
export const VERS_TERRE = { petitsyeux: 'petitsyeux', grandsyeux: 'grandsyeux', tiges: 'tiges', flagelle: 'queue', cils: 'plumes', propulseur: 'ressorts', epine: 'cornes', carapace: 'carapace', poison: 'poison', electrique: 'electrique' };
export const pieces = p => (p.phase === 2 ? PIECES2 : PIECES);
const genre = id => (PIECES[id] ?? PIECES2[id]).genre;
export const estBouche = id => genre(id) === 'Bouches';
export const estOeil = id => genre(id) === 'Yeux';
export const estPatte = id => genre(id) === 'Pattes';

export const NIVEAUX = ['Poussière', 'Virgule', 'Haricot', 'Patate', 'Gros morceau'];
export const SEUILS = [35, 90, 160, 230, 300];
export const MOTIFS = ['uni', 'pois', 'rayures', 'taches', 'masque'];
export const places = niveau => 3 + niveau;
export const capacite = p => (p.phase === 2 ? 9 + p.terre.niveau : places(p.niveau));
export const rayonPalier = n => 20 * 1.42 ** (n - 1);

// forme = 5 rayons (avant, avant-côté, côté, arrière-côté, arrière), en miroir gauche/droite
export function rayonForme(forme, angle) {
  const t = Math.abs(ecartAngle(angle)) / (Math.PI / 4), i = Math.min(3, Math.floor(t));
  const f = (1 - Math.cos((t - i) * Math.PI)) / 2;
  return forme[i] * (1 - f) + forme[i + 1] * f;
}
// Une pièce posée près de l'axe est unique ; ailleurs elle est doublée en miroir.
export const cotes = p => (p.a < 0.2 || p.a > Math.PI - 0.2 ? [1] : [1, -1]);
export const angleReel = p => (p.a < 0.2 ? 0 : p.a > Math.PI - 0.2 ? Math.PI : p.a);

// Vivre seul rend plus fort et discret ; vivre en bande rend plus faible, mais on est plusieurs.
export const MODES = { solo: { bond: 1.2, prix: 1, taille: 1.06 }, bande: { bond: 1, prix: 1.5, taille: 0.97 } };
// En mer, seul, on est une baleine : grosse, lourde, coriace, lente à guérir ; il faut s'y mettre à plusieurs pour l'avoir.
// En bande, on est un banc : des poissons vifs et minuscules que tout le monde veut croquer, mais il en renaît sans cesse.
const MER = {
  solo: { taille: 1.2, vitesse: 0.92, accel: 0.85, morsure: 1.5, partenaire: [68, 82], visite: 38 },
  bande: { taille: 0.8, vitesse: 1.05, accel: 1.3, morsure: 0.8, partenaire: [18, 24], visite: 21 },
};
const NEUTRE = { vitesse: 1, accel: 1, morsure: 1 };
const carnivore = corps => corps.pieces.some(q => q.id === 'machoires' || q.id === 'trompe');
/** Combien de compagnons au plus : un banc de brouteurs est bien plus nombreux qu'une meute. */
export const tailleBande = p => (p.social !== 'bande' ? 0 : carnivore(p.corps) ? 2 + p.niveau : 4 + 2 * p.niveau);
const vuDeLoin = p => (p.social === 'bande' ? 1 + 0.03 * p.bande : 0.7);
export const prix = (p, id) => pieces(p)[id].cout * MODES[p.social].prix;
/** Autant de paires de pattes que la silhouette en demande, chacune à sa place. Renvoie celles en trop, à rembourser. */
export function camper(corps) {
  const lieux = POSTURES[corps.posture].pattes, l = corps.pieces.filter(q => estPatte(q.id)).sort((a, b) => PIECES2[b.id].cout - PIECES2[a.id].cout), trop = l.splice(lieux.length);
  l.sort((a, b) => a.u - b.u); while (l.length < lieux.length) l.push(P2('petitespattes'));
  l.forEach((q, i) => { q.u = lieux[i]; q.v = 1; }); corps.pieces = [...corps.pieces.filter(q => !estPatte(q.id)), ...l]; return trop;
}
const rendre = (p, l) => { for (const q of l) p.adn += prix(p, q.id); };
/** Change de silhouette, si les pattes en plus tiennent. */
export function dresser(p, posture) {
  const n = POSTURES[posture].pattes.length - POSTURES[p.corps.posture].pattes.length; if (p.corps.pieces.length + n > capacite(p)) return false;
  p.corps.posture = posture; rendre(p, camper(p.corps)); return true;
}
/** Achète une pièce. Sur terre, une bouche ou une paire de pattes remplace l'ancienne, remboursée (i = la paire voulue). Renvoie { i } = sa place, ou { non } = pourquoi c'est impossible. */
export function acheter(p, neuve, i = -1) {
  const l = p.corps.pieces, meme = p.phase !== 2 ? null : estBouche(neuve.id) ? estBouche : estPatte(neuve.id) ? estPatte : null;
  if (meme) { if (!l[i] || !meme(l[i].id) || l[i].id === neuve.id) i = l.findIndex(q => meme(q.id) && q.id !== neuve.id); if (i < 0) return { non: 'deja' }; } else i = l.length;
  if (i >= capacite(p)) return { non: 'place' };
  const cout = prix(p, neuve.id) - (l[i] ? prix(p, l[i].id) : 0); if (p.adn < cout) return { non: 'adn', manque: cout - p.adn };
  p.adn -= cout; l[i] = meme && l[i] ? { ...neuve, u: l[i].u, v: l[i].v } : neuve; return { i };
}
/** Retire une pièce, remboursée. Sur terre, il reste toujours une bouche et de quoi marcher. */
export const retirable = (p, i) => p.phase !== 2 || !(estBouche(p.corps.pieces[i].id) || p.corps.pieces[i].id === 'petitespattes');
export function retirer(p, i) {
  const l = p.corps.pieces, q = l[i]; if (!retirable(p, i)) return false;
  rendre(p, [q]); if (p.phase === 2 && estPatte(q.id)) l[i] = { ...q, id: 'petitespattes' }; else l.splice(i, 1); return true;
}
export const PRIX_CHANT = p => 20 * MODES[p.social].prix;

export function stats(corps, social) {
  const mode = MER[social] ?? NEUTRE, bond = MODES[social]?.bond ?? 1, banc = social === 'bande';
  const n = (id, max = 9) => Math.min(max, corps.pieces.filter(p => p.id === id).length);
  return {
    plantes: n('ventouse') + n('trompe') > 0,
    viande: n('machoires') + n('trompe') > 0,
    morsure: (n('machoires') ? 1 : n('trompe') ? 0.6 : 0) * mode.morsure,
    vitesse: (1 + 0.14 * n('flagelle', 3) + 0.04 * n('cils', 3)) * (1 - 0.07 * n('carapace', 4)) * mode.vitesse,
    accel: (1 + 0.5 * n('cils', 3)) * mode.accel,
    bond: (1 + 0.3 * n('propulseur', 2)) * bond,
    recharge: 1.8 * (1 - 0.28 * n('propulseur', 2)),
    pvMax: banc ? (carnivore(corps) ? 2 : 1) + n('carapace', 2) : 7 + n('carapace', 3), // dans un banc, une morsure suffit : la vie, c'est le nombre
    vue: n('grandsyeux') ? 1.28 : n('tiges') ? 1.12 : n('petitsyeux') ? 1 : 0.72,
    epines: n('epine'), poison: n('poison') > 0, electrique: n('electrique', 3), alerte: n('tiges') > 0,
  };
}

const P = (id, a = PIECES[id].a, r = 0.55) => ({ id, a, r });
export const P2 = (id, u = PIECES2[id].u, v = PIECES2[id].v) => ({ id, u, v, ...(STYLES[id] && { s: STYLES[id][0] }) });
export const corps = (c1, c2, motif, forme, ...pieces) => ({ c1, c2, motif, forme, pieces });

// palier = taille ; au niveau n on croise les paliers n-3 (le fretin) à n+2 (les géants, qui seront à notre taille deux niveaux plus tard)
export const ESPECES = [
  { nom: 'Pépin', palier: 0, humeur: 'paisible', vit: 3, pv: 1, corps: corps('#ffe08a', '#ff9f5a', 'uni', [1, 1, 0.95, 1, 1.1], P('ventouse'), P('petitsyeux'), P('flagelle')) },
  { nom: 'Bulleau', palier: 0, humeur: 'peureux', vit: 3.4, pv: 1, corps: corps('#b9f0ff', '#5fb8ff', 'masque', [1.1, 1, 0.9, 0.9, 0.9], P('ventouse'), P('grandsyeux'), P('cils')) },
  { nom: 'Gloupy', palier: 1, humeur: 'paisible', vit: 3, pv: 2, corps: corps('#8be28b', '#3f9d6a', 'pois', [1, 1.05, 1.05, 1, 1], P('ventouse'), P('petitsyeux'), P('cils', 1.4), P('flagelle')) },
  { nom: 'Zigouigoui', palier: 1, humeur: 'peureux', vit: 4, pv: 2, corps: corps('#ff9fc9', '#d9468f', 'rayures', [1.3, 0.95, 0.75, 0.8, 1.3], P('ventouse'), P('petitsyeux', 0.45), P('flagelle')) },
  { nom: 'Croquignol', palier: 2, humeur: 'chasseur', vit: 3.7, pv: 3, corps: corps('#ff8a5c', '#a63a3a', 'taches', [1.15, 1.1, 0.95, 0.9, 1.1], P('machoires'), P('petitsyeux', 0.7), P('flagelle')) },
  { nom: 'Piquou', palier: 2, humeur: 'paisible', vit: 2.6, pv: 3, corps: corps('#c9a7ff', '#6c4bd1', 'uni', [1, 1, 1, 1, 1], P('ventouse'), P('petitsyeux'), P('epine', 1.2), P('epine', 1.9), P('epine', 2.6)) },
  { nom: 'Chipeur', palier: 3, humeur: 'chasseur', vit: 4.1, pv: 3, corps: corps('#5ad1c8', '#14586b', 'rayures', [1.35, 0.95, 0.8, 0.85, 1.25], P('machoires'), P('grandsyeux', 0.7), P('flagelle', 2.8), P('cils', 1.7)) },
  { nom: 'Mamouille', palier: 3, humeur: 'paisible', vit: 2.4, pv: 5, corps: corps('#ffd0a6', '#e0785a', 'taches', [0.95, 1.1, 1.2, 1.1, 0.95], P('ventouse'), P('petitsyeux'), P('cils', 1.2), P('cils', 1.9), P('cils', 2.5)) },
  { nom: 'Bougonneau', palier: 4, humeur: 'grognon', vit: 3.1, pv: 5, corps: corps('#93a6c9', '#40527d', 'uni', [1.1, 1.05, 1.05, 1.05, 1], P('machoires'), P('petitsyeux', 0.5), P('carapace', 1.2), P('carapace', 2.2), P('flagelle')) },
  { nom: 'Gobe-tout', palier: 4, humeur: 'chasseur', vit: 3.7, pv: 5, corps: corps('#f0637a', '#7a1f4f', 'masque', [1.25, 1.2, 0.95, 0.85, 1], P('machoires'), P('petitsyeux', 0.8), P('flagelle', 2.9), P('epine', 2)) },
  { nom: 'Prouti', palier: 4, humeur: 'peureux', vit: 3.6, pv: 3, corps: corps('#d8e86a', '#7d9a2b', 'pois', [1, 1, 1, 1.1, 1.15], P('ventouse'), P('grandsyeux'), P('poison', 2.6), P('cils', 1.6)) },
  { nom: 'Zappy', palier: 5, humeur: 'grognon', vit: 3, pv: 5, corps: corps('#ffe45c', '#3d5bd9', 'rayures', [1, 1.05, 1, 1.05, 1.2], P('trompe'), P('tiges', 0.7), P('electrique', 1.5), P('flagelle')) },
  { nom: 'Tournicoti', palier: 5, humeur: 'paisible', vit: 2.8, pv: 6, corps: corps('#a8f0c6', '#ff8fb0', 'masque', [1, 1, 1.15, 1, 1], P('ventouse'), P('tiges', 0.5), P('cils', 1.1), P('cils', 1.7), P('cils', 2.3)) },
  // Gardiens de jardin : jamais au hasard, leur taille suit celle du joueur
  { nom: 'Cornichon', palier: 0, humeur: 'gardien', vit: 3.4, pv: 3, corps: corps('#b7d957', '#5f8f2f', 'rayures', [1.05, 1.1, 1.05, 1, 1.05], P('ventouse'), P('petitsyeux', 0.7), P('epine', 0.42), P('flagelle')) },
  { nom: 'Bélimousse', palier: 0, humeur: 'gardien', vit: 3.2, pv: 5, corps: corps('#f2c7e0', '#8a4f9e', 'taches', [1, 1.1, 1.15, 1.1, 1], P('ventouse'), P('petitsyeux', 0.75), P('epine', 0.38), P('carapace', 1.57), P('cils', 2.4)) },
  { nom: 'Dent-Douce', palier: 6, humeur: 'chasseur', vit: 3.7, pv: 7, corps: corps('#7c6cf2', '#ffb35c', 'pois', [1.3, 1.15, 0.95, 0.9, 1.2], P('machoires'), P('grandsyeux', 0.75), P('flagelle', 2.8), P('propulseur', 2.2)) },
  { nom: 'Placide', palier: 6, humeur: 'paisible', vit: 2.2, pv: 9, corps: corps('#9fd4ff', '#ffffff', 'taches', [1.15, 1.1, 1, 1, 1.2], P('ventouse'), P('petitsyeux', 0.8), P('flagelle', 2.8)) },
  { nom: 'Titanouille', palier: 7, humeur: 'chasseur', vit: 3.5, pv: 10, corps: corps('#e8505b', '#2b1a4f', 'rayures', [1.25, 1.25, 1.05, 0.95, 1.1], P('machoires'), P('petitsyeux', 0.7), P('grandsyeux', 1.2), P('flagelle', 2.7), P('epine', 1.7), P('epine', 2.2)) },
  // Pour qu'il y ait un chasseur à chaque taille
  { nom: 'Mordillon', palier: 1, humeur: 'chasseur', vit: 3.9, pv: 2, corps: corps('#ffb347', '#c2452d', 'masque', [1.25, 1.1, 0.85, 0.85, 1.1], P('machoires'), P('petitsyeux', 0.65), P('flagelle')) },
  { nom: 'Requinquin', palier: 5, humeur: 'chasseur', vit: 3.8, pv: 6, corps: corps('#8fb7e8', '#2f4f86', 'taches', [1.4, 1.1, 0.88, 0.85, 1.25], P('machoires'), P('petitsyeux', 0.6), P('flagelle', 2.8), P('propulseur', 1.9)) },
];
const CHASSEURS = ESPECES.filter(e => e.humeur === 'chasseur').sort((a, b) => a.palier - b.palier);

export function nouvellePartie(nom, regime, social = 'solo') {
  return {
    v: 1, phase: 1, mer: 2, terre: null, nom, social, bande: social === 'bande' ? 3 : 0, generation: 1,
    corps: corps(regime === 'viande' ? '#ff8f6b' : '#6fd6a8', regime === 'viande' ? '#c43d5e' : '#2b8f8a', 'pois', [1.15, 1, 0.92, 0.95, 1.1],
      P(regime === 'viande' ? 'machoires' : 'ventouse'), P('petitsyeux'), P('flagelle')),
    adn: 0, niveau: 1, croissance: 0, debloque: [...DE_BASE],
    style: { chasseur: 0, paisible: 0, malin: 0 }, tues: {}, morts: 0, temps: 0,
    perdue: null, ponte: { x: 0, y: 0 }, pret: false, fini: false, vus: [],
  };
}

// Une sauvegarde peut venir d'un fichier importé : on ne garde que ce qui est connu et borné.
const ANCIENNES = { bec: 'molaires', trompe: 'gourmande' }; // les bouches de poisson n'existent plus sur la terre ferme
export function valider(d) {
  if (!d || typeof d !== 'object' || d.v !== 1 || !d.corps || !Array.isArray(d.corps.pieces)) return null;
  const nb = (v, a, b, defaut = a) => (Number.isFinite(v) ? borne(v, a, b) : defaut);
  const coul = (c, defaut) => (/^#[0-9a-f]{6}$/i.test(c) ? c : defaut);
  const terre = d.phase === 2 && d.terre && typeof d.terre === 'object' ? d.terre : null, table = terre ? PIECES2 : PIECES, ancienne = terre && terre.v !== 3; // sauvegarde d'avant les silhouettes
  let pattes = 0;
  const piece = p => {
    if (ancienne && p && ANCIENNES[p.id]) p = { ...p, id: ANCIENNES[p.id] };
    if (!p || typeof p.id !== 'string' || !Object.hasOwn(table, p.id)) return null;
    if (!terre) return { id: p.id, a: nb(p.a, 0, Math.PI), r: nb(p.r, 0.2, 0.85, 0.55) };
    const o = P2(p.id); if (estPatte(p.id) && !Number.isFinite(p.u)) o.u = [0.8, 3][pattes++] ?? 1.9; // sauvegarde d'avant les quatre régions
    o.u = nb(p.u, -0.4, 6.4, o.u); o.v = nb(p.v, -1.1, 1.1, o.v); if (STYLES[p.id]?.includes(p.s)) o.s = p.s; return o;
  };
  const niveau = Math.round(nb(d.niveau, 1, 5)), social = d.social === 'bande' ? 'bande' : 'solo';
  const niveauTerre = Math.round(nb(terre?.niveau, 1, 5)), max = capacite({ phase: terre ? 2 : 1, niveau, terre: { niveau: niveauTerre } });
  let pieces = d.corps.pieces.map(piece).filter(Boolean).slice(0, max), perdue = d.perdue && piece(d.perdue.piece), posture = null, adn = nb(d.adn, 0, 9999);
  if (terre) {
    const b = pieces.filter(q => estBouche(q.id)), n = pieces.filter(q => estPatte(q.id)).length, rendu = l => { for (const q of l) adn += PIECES2[q.id].cout * MODES[social].prix; };
    if (b.length > 1) { rendu(b); b.splice(0, 9, P2(b.some(q => q.id === 'crocs') && b.some(q => q.id !== 'crocs') ? 'gourmande' : b[0].id)); adn = Math.max(0, adn - PIECES2[b[0].id].cout * MODES[social].prix); } // une seule bouche à la fois
    posture = Object.hasOwn(POSTURES, String(d.corps.posture)) ? d.corps.posture : n > 2 ? 'six' : 'quatre';
    const c = { posture, pieces: [b[0] ?? P2('molaires'), ...pieces.filter(q => !estBouche(q.id))] }; rendu(camper(c)); pieces = c.pieces;
    while (pieces.length > max) rendu(pieces.splice(pieces.findLastIndex(q => !estBouche(q.id) && !estPatte(q.id)), 1));
    if (perdue && (estBouche(perdue.id) || estPatte(perdue.id))) { rendu([perdue]); perdue = null; }
  } else if (!pieces.some(p => estBouche(p.id))) pieces.splice(0, pieces.length >= max ? 1 : 0, P('ventouse'));
  const point = o => ({ x: nb(o?.x, -1e7, 1e7, 0), y: nb(o?.y, -1e7, 1e7, 0) });
  const forme = Array.isArray(d.corps.forme) ? d.corps.forme : [];
  const plein = tailleBande({ social, niveau, corps: { pieces } }), banc = Math.round(nb(d.bande, 0, plein));
  return {
    v: 1, phase: terre ? 2 : 1, mer: 2,
    terre: terre && validerTerre(terre, d, social, niveauTerre),
    nom: (typeof d.nom === 'string' && d.nom.trim().slice(0, 14)) || 'Blobi',
    social, bande: terre ? equipe(terre, d, social).length : d.mer === 2 ? banc : Math.max(banc, Math.ceil(plein / 2)), generation: Math.round(nb(d.generation, 1, 1e6)),
    corps: {
      c1: coul(d.corps.c1, '#6fd6a8'), c2: coul(d.corps.c2, '#2b8f8a'),
      motif: MOTIFS.includes(d.corps.motif) ? d.corps.motif : 'uni',
      forme: (terre ? [0, 1, 2, 3, 4, 5] : [0, 1, 2, 3, 4]).map(i => nb(forme[i], 0.7, 1.4, 1)), pieces, ...(terre && { posture }),
    },
    adn: Math.round(borne(adn, 0, 9999)), niveau, croissance: nb(d.croissance, 0, SEUILS[niveau - 1]),
    debloque: Object.keys(table).filter(id => (terre ? DE_BASE2 : DE_BASE).includes(id) || (Array.isArray(d.debloque) && d.debloque.includes(id))),
    style: { chasseur: nb(d.style?.chasseur, 0, 1e6), paisible: nb(d.style?.paisible, 0, 1e6), malin: nb(d.style?.malin, 0, 1e6) },
    tues: Object.fromEntries(ESPECES.map(e => [e.nom, nb(d.tues?.[e.nom], 0, 1e6)]).filter(([, n]) => n)),
    morts: nb(d.morts, 0, 1e6), temps: nb(d.temps, 0, 1e9),
    perdue: perdue ? { piece: perdue, ...point(d.perdue), ...(terre && { r: ORDRE.includes(d.perdue.r) ? d.perdue.r : terre.region }) } : null, ponte: point(d.ponte),
    pret: d.pret === true && niveau === 5, fini: d.fini === true && niveau === 5,
    vus: Array.isArray(d.vus) ? d.vus.filter(v => typeof v === 'string').slice(0, 160) : [],
  };
}

const nbre = (v, a, b, defaut = a) => (Number.isFinite(v) ? borne(v, a, b) : defaut), texte = (t, n = 20) => (typeof t === 'string' ? t.slice(0, n) : null), liste = l => (Array.isArray(l) ? l : []);
function equipe(t, d, social) {
  if (social !== 'bande') return [];
  if (!Array.isArray(t.equipe)) return NOMS_BANDE.slice(0, Math.round(nbre(d.bande, 0, 5))).map(nom => ({ nom, loy: 65 }));
  return t.equipe.filter(q => NOMS_BANDE.includes(q?.nom)).slice(0, 5).map(q => ({ nom: q.nom, loy: nbre(q.loy, 0, 100, 60) }));
}
function validerTerre(t, d, social, niveau) {
  const neuve = t.v >= 2, region = ORDRE.includes(t.region) ? t.region : 'prairie', peuples = validerPeuples(t.peuples), P = peuples.toupi;
  if (!neuve) { // première version de la terre ferme : une seule région
    const amis = Math.round(nbre(t.amis, 0, 3)), vaincus = Math.round(nbre(t.vaincus, 0, 3)), noms = NATURE.toupi.noms;
    P.amis = noms.slice(0, amis); P.plies = noms.slice(amis, amis + vaincus); P.c = 5 + 13 * amis; P.k = 17 * vaincus;
    if (t.issue === 'allie') { P.issue = 'allie'; P.c = 75; } if (t.issue === 'domine') { P.issue = 'domine'; P.k = 80; }
  }
  const lieu = o => (neuve && o && typeof o === 'object' ? { x: nbre(o.x, 2, 128, 20), y: nbre(o.y, 2, 78, 43) } : null), qui = q => q && Object.hasOwn(NATURE, String(q.e)) && texte(q.n);
  return {
    v: 3, atelier: t.v === 3 && t.atelier === true, niveau, croissance: neuve ? nbre(t.croissance, 0, 1e4) : 0, temps: nbre(t.temps, 0, 1e9), jour: Math.round(nbre(t.jour, 1, 1e6)), region, graine: Math.round(nbre(t.graine, 1, 2 ** 31 - 1)),
    taniere: lieu(t.taniere), tanieres: Object.fromEntries(ORDRE.map(r => [r, lieu(t.tanieres?.[r])]).filter(([, o]) => o)), ...(lieu(t) ?? { x: 15, y: 43 }), pv: Number.isFinite(t.pv) ? borne(Math.round(t.pv), 1, 20) : null, petits: Math.round(nbre(t.petits, 0, 3)), equipe: equipe(t, d, social), heritage: Object.hasOwn(HERITAGE, String(t.heritage)) ? t.heritage : 'paisible', peuples,
    echos: liste(t.echos).map(q => { const o = validerActe(q); return o && { a: o.a, e: o.e, n: o.n, su: liste(q.su).filter(c => typeof c === 'string').slice(0, 4) }; }).filter(Boolean).slice(0, 6),
    dettes: liste(t.dettes).filter(qui).slice(0, 5).map(q => ({ n: texte(q.n), e: q.e })), vengeurs: liste(t.vengeurs).filter(q => qui(q) && ORDRE.includes(q.r)).slice(0, 2).map(q => ({ n: texte(q.n), e: q.e, pour: texte(q.pour) ?? '', r: q.r })),
    invites: liste(t.invites).filter(q => qui(q) && NATURE[q.e].role === 'clan').slice(0, 2).map(q => ({ n: texte(q.n), e: q.e })), ligue: liste(t.ligue).filter(e => ORDRE.some(r => REGIONS[r].clan === e)).slice(0, 4), poursuite: Math.round(nbre(t.poursuite, 0, 1e6)),
    vues: ORDRE.filter(r => r === region || liste(t.vues).includes(r)), gardes: liste(t.gardes).filter(g => typeof g === 'string').map(g => g.slice(0, 12)).slice(0, 12), porte: Object.hasOwn(CHOSES, String(t.porte?.g)) && !t.porte.vole ? { g: t.porte.g } : null, don: Math.round(nbre(t.don, 0, 999)), amadouee: t.amadouee === true, rassemblement: t.rassemblement === true, final: ['paix', 'empire', 'mosaique', 'silence'].includes(t.final) ? t.final : null,
  };
}

export function styleDominant(p) {
  const s = p.style, poids = { chasseur: s.chasseur * 4, paisible: s.paisible, malin: s.malin * 7 };
  return Object.keys(poids).reduce((a, b) => (poids[b] > poids[a] ? b : a));
}
export const HERITAGE = {
  chasseur: { titre: 'Chasseur', pouvoir: 'Cri terrible', txt: 'Les plus faibles s’enfuiront quand tu rugiras.' },
  paisible: { titre: 'Paisible', pouvoir: 'Chant doux', txt: 'Les autres espèces deviendront plus vite tes amies.' },
  malin: { titre: 'Malin', pouvoir: 'Flair', txt: 'Tu sentiras les trésors cachés autour de toi.' },
};

// ───────────── Le monde ─────────────
// Une chaîne alimentaire : les doux broutent et se cachent, les chasseurs ont faim, se fatiguent, digèrent, et une carcasse attire du monde.

const etre = (c, x, y, r) => ({
  corps: c, x, y, vx: 0, vy: 0, dir: -Math.PI / 2, cap: -Math.PI / 2, r, pv: 1, pvMax: 1, fuite: 0,
  ph: 0, tMord: 0, tPique: 0, tMal: 0, tCharge: 0, tRechargeBond: 0, sonne: 0, bouche: 0,
});

export function creerMonde(partie, alea = Math.random) {
  const m = { partie, alea, t: 0, betes: [], miettes: [], nuages: [], grosses: [], carcasses: [], assauts: [], abri: null, capsule: null, tCapsule: 25, evts: [], mort: false, surface: null, partenaire: null, danse: 0, tChant: 0, visee: null, tVisee: 0, jardin: null, tJardin: 40, tVisite: partie.temps ? 25 : 10, tAssaut: 0 };
  m.joueur = { ...etre(partie.corps, partie.ponte.x, partie.ponte.y, 1), joueur: true, faim: 0, protege: 4, tZap: 0, tPoison: 0, tMache: 0, tEmbuscade: 0, cachee: false, chasseurs: 0 };
  majCorps(m);
  if (partie.pret && !partie.fini) m.surface = { y: m.joueur.y - 45 * m.U };
  peupler(m, true);
  rassembler(m);
  return m;
}

export function majCorps(m) {
  m.st = stats(m.partie.corps, m.partie.social);
  m.U = rayonPalier(m.partie.niveau);
  const j = m.joueur;
  j.corps = m.partie.corps;
  j.pvMax = m.st.pvMax;
  j.pv = j.pvMax;
  majTaille(m);
}
function majTaille(m) {
  const { partie: p, joueur: j, st } = m;
  j.r = m.U * (1 + 0.2 * p.croissance / SEUILS[p.niveau - 1]) * MER[p.social].taille;
  for (const b of m.betes) if (b.membre) { b.r = j.r * b.gabarit; b.st = st; b.pvMax = st.pvMax; }
}

const nous = o => !!(o.joueur || o.allie), memeCamp = (a, b) => nous(a) && nous(b);
/** La loi du nombre, la même pour tous : contre plus gros que soi, il faut des complices. */
const force = l => l.reduce((s, o) => s + o.r * o.r, 0);
const suffit = (f, o) => f >= 0.8 * o.r * o.r;
const nosForces = m => force([m.joueur, ...m.betes.filter(b => b.membre)]);
const complices = (m, b) => m.betes.filter(o => o === b || (o.esp === b.esp && !o.fini && !o.affut && !(o.fuite > 0) && !(o.repos > 0) && dist(o, b) < 10 * m.U));

// ───────────── Le banc et le partenaire ─────────────
// Les alliés vivent dans m.betes comme les autres, avec « allie » à vrai.

function creerAllie(m, quoi, corps, x, y, r) {
  const a = etre(corps, x, y, r);
  Object.assign(a, { esp: { nom: m.partie.nom, humeur: quoi, vit: 4.6 }, st: m.st, allie: true, [quoi]: true, mode: 'suivre', cible: null, algue: null, cachee: false, tPense: 0, ph: m.alea() * 9 });
  m.betes.push(a);
  return a;
}
/** Complète le banc : autant de compagnons dans le monde que la partie en compte. */
function rassembler(m) {
  const { joueur: j, partie: p, alea } = m, la = m.betes.filter(b => b.membre);
  while (la.length < p.bande) {
    const a = alea() * TAU;
    la.push(Object.assign(creerAllie(m, 'membre', p.corps, j.x + Math.cos(a) * 1.6 * m.U, j.y + Math.sin(a) * 1.6 * m.U, j.r), { gabarit: 0.58 + alea() * 0.14, reflexe: 0.05 + alea() * 0.26, eclat: 0, fuir: 0, tBroute: alea() * 2, pv: m.st.pvMax }));
  }
  la.forEach((b, i) => { b.rang = i; });
  majTaille(m);
}

export const peutChanter = m => !m.mort && !m.partenaire && !m.danse && !m.tChant && m.partie.adn >= PRIX_CHANT(m.partie);

function chanter(m) {
  const { partie: p, joueur: j, alea } = m, c = autour(m, ...MER[p.social].partenaire);
  m.tChant = 5;
  m.partenaire = creerAllie(m, 'partenaire', { ...p.corps, motif: p.corps.motif === 'pois' ? 'rayures' : 'pois' }, c.x, c.y, j.r);
  evt(m, 'chant', { x: j.x, y: j.y });
  attirer(m, p.niveau > 1);
  // Seul, le partenaire est très loin et la route est surveillée
  if (p.social === 'solo') for (const f of p.niveau > 2 ? [0.4, 0.75] : [0.6]) for (const b of troupe(m, { x: j.x + (c.x - j.x) * f + (alea() - 0.5) * 9 * m.U, y: j.y + (c.y - j.y) * f + (alea() - 0.5) * 9 * m.U })) b.poste = true;
}

/** Des chasseurs de taille à nous inquiéter : de tous les gabarits pour un banc ; pour un costaud, une meute, ou un bien plus gros que lui. */
function troupe(m, c) {
  const { joueur: j, partie: p } = m, solo = p.social === 'solo', tir = m.alea(), d = solo ? (tir < 0.6 ? 0 : tir < 0.92 ? 1 : 2) : tir < 0.3 ? -1 : tir < 0.7 ? 0 : tir < 0.94 ? 1 : 2;
  const esp = CHASSEURS.reduce((a, e) => (Math.abs(e.palier - p.niveau - d) < Math.abs(a.palier - p.niveau - d) ? e : a)), r = rayonPalier(esp.palier);
  return groupe(m, esp, c, solo ? Math.ceil(0.8 * (j.r / r) ** 2 + 0.15) + (d < 1 && p.niveau > 3 ? 1 : 0) : 1);
}
/** Des chasseurs affamés remontent notre piste ; s'il n'y en a pas dans le coin, il en arrive de loin. */
function attirer(m, creer = true) {
  const { joueur: j, U } = m, V = Math.max(1, m.st.vue);
  const chef = m.betes.filter(b => b.esp.humeur === 'chasseur' && !b.chef && !b.affut && !b.poste && !(b.fuite > 0) && b.repos < 6 && dist(b, j) < 24 * U && suffit(force(complices(m, b)), m.partie.bande ? { r: j.r * 0.65 } : j)).sort((a, b) => dist(a, j) - dist(b, j))[0];
  const l = chef ? complices(m, chef) : creer ? troupe(m, autour(m, 17 * V, 20 * V)) : [];
  for (const b of l) { b.repos = 0; b.attire = 14; }
  return l.length;
}

/** Appelée quand l'éditeur se ferme : la génération suivante prend la mer. */
export function naitre(m) {
  const p = m.partie;
  p.generation++; p.bande = Math.max(p.bande, Math.min(tailleBande(p), p.bande + Math.ceil(tailleBande(p) / 4)));
  majCorps(m); rassembler(m);
  m.joueur.protege = 3;
}

/** Place du i-ème d'un groupe : en rond quand il flâne, étiré derrière son meneur quand il file. */
function place(chef, cap, i, pas, k, t) {
  const a = i * 2.4 + Math.sin(t * 0.4 + i) * 0.35, d = pas * Math.sqrt(1.7 + 0.62 * i), x = Math.cos(a) * d * (1 + 0.5 * k) - 1.6 * pas * k, y = Math.sin(a) * d * (1 - 0.35 * k), c = Math.cos(cap), s = Math.sin(cap);
  return { x: chef.x + x * c - y * s, y: chef.y + x * s + y * c };
}

function vivreAllie(m, b, dt) {
  const { joueur: j, U, st } = m, v = 5.2 * U * st.vitesse, dj = dist(b, j);
  const vers = (o, k = 1, vif = 5) => { const d = dist(o, b) || 1; avancer(b, (o.x - b.x) / d, (o.y - b.y) / d, v * k, vif, dt); };
  if (b.partenaire) {
    if (dj < 9 * U) vers(j, 0.7, 4);
    else { b.dir += dt * 0.8; avancer(b, Math.cos(b.dir), Math.sin(b.dir), v * 0.15, 2, dt); }
    return;
  }
  b.cible = null; b.cachee = !!m.abri && dist(b, m.abri) < m.abri.r;
  b.pv = Math.min(b.pvMax, b.pv + dt / 6);
  if (dj > 26 * U) { b.x = j.x - Math.cos(j.dir) * 14 * U; b.y = j.y - Math.sin(j.dir) * 14 * U; return; } // semé : il revient par un autre chemin
  if (b.eclat > 0) { b.eclat -= dt; avancer(b, Math.cos(b.fuir), Math.sin(b.fuir), v * 2, 14, dt); return; }
  // Un chasseur fonce : chacun s'écarte de sa route, avec ses propres réflexes
  const h = m.assauts.find(h => h.tCharge && 0.4 - h.tCharge > b.reflexe && dist(h, b) < h.r + 2 * U);
  if (h) { const c = Math.sign((b.y - h.y) * h.vx - (b.x - h.x) * h.vy) || 1, n = Math.hypot(h.vx, h.vy) || 1; avancer(b, -h.vy / n * c, h.vx / n * c, v * 1.5, 11, dt); return; }
  const q = !m.mort && m.visee;
  if (q) { // on l'encercle, puis on mord
    b.cible = q; const a = b.rang * 2.4 + m.t * 0.3, R = q.r + 0.6 * U;
    vers(dist(b, q) < q.r + b.r + 0.9 * U ? q : { x: q.x + Math.cos(a) * R, y: q.y + Math.sin(a) * R }, 1.2); return;
  }
  if (b.algue?.fini) b.algue = null;
  if ((b.tPense -= dt) <= 0) {
    b.tPense = 0.4; b.algue = null;
    let best = 2.4 * U;
    if (dj < 5 * U && !j.cachee) for (const f of m.miettes) if (f.type === 'algue' ? st.plantes : st.viande) { const d = dist(f, b); if (d < best) { best = d; b.algue = f; } }
  }
  if (b.algue) {
    vers(b.algue, 0.9);
    if (dist(b, b.algue) < b.r + b.algue.r) {
      b.algue.fini = true; b.bouche = 1;
      evt(m, 'miam', { x: b.x, y: b.y, type: b.algue.type, n: b.algue.n, allie: true });
      gagner(m, b.algue.n); // ce que mange le banc compte autant que ce que tu manges
      b.algue = null;
    }
    return;
  }
  const k = Math.min(1, Math.hypot(j.vx, j.vy) / v), o = place(j, j.cap, b.rang, U * (j.cachee ? 0.62 : 0.95), k, m.t), x = (o.x - b.x) * 3 + j.vx, y = (o.y - b.y) * 3 + j.vy, n = Math.hypot(x, y);
  if (n > 0.8 * U) avancer(b, x / n, y / n, Math.min(n, v * 1.22), 6, dt); else { avancer(b, 0, 0, 0, 3, dt); b.dir += ecartAngle(j.dir + Math.sin(m.t + b.ph) * 0.5 - b.dir) * dt; }
}

/** Sans mâchoires, trompe ni épines, on ne peut pas attaquer. */
export const arme = m => m.st.morsure > 0 || m.st.epines > 0;

/** La meute s'en prend à ce qu'elle peut abattre à plusieurs : qui nous attaque, ta victime, puis une proie. Un banc de brouteurs n'attaque que ce que tu piques. */
function viser(m, dt) {
  const { joueur: j, U, st } = m;
  m.tVisee = Math.max(0, m.tVisee - dt);
  if (m.visee && (!arme(m) || m.visee.fini || dist(m.visee, j) > 8 * U || (!m.tVisee && !st.viande))) m.visee = null;
  if (!st.viande || m.tVisee || (m.tViser = (m.tViser ?? 0) - dt) > 0) return;
  m.tViser = 0.3;
  const f = nosForces(m), table = m.carcasses.some(k => k.reste > 0 && dist(k, j) < k.r + 3 * U);
  const pres = m.betes.filter(b => !b.allie && !b.fini && !b.cachee && !b.affut && b.mode !== 'suit' && suffit(f, b) && dist(b, j) < 5.5 * U + b.r).sort((a, b) => dist(a, j) - dist(b, j));
  m.visee = pres.find(b => b.cible && nous(b.cible)) ?? (table ? null : pres.find(b => b.esp.humeur === 'paisible' || b.esp.humeur === 'peureux')) ?? null;
}

/** Le banc éclate : les chasseurs en plein élan ne savent plus qui viser. */
function eclater(m) {
  const { joueur: j, U } = m; let n = 0;
  for (const h of m.assauts) if (dist(h, j) < 6.5 * U + h.r) { h.arme = h.tCharge = 0; h.sonne = 1.1; h.souffle -= 0.45; h.cible = null; h.mode = 'balade'; n++; }
  for (const b of m.betes) if (b.membre && dist(b, j) < 8 * U) {
    const h = m.assauts.reduce((a, h) => (!a || dist(h, b) < dist(a, b) ? h : a), null), o = h && dist(h, b) < 4 * U + h.r ? h : j;
    b.eclat = 0.42; b.fuir = Math.atan2(b.y - o.y, b.x - o.x) + (m.alea() - 0.5) * 0.9;
  }
  if (n) { m.partie.style.malin++; evt(m, 'eclat', { x: j.x, y: j.y }); }
}
/** Seul, on pèse lourd : un bond dans un agresseur le repousse, même sans arme. Assez secoué, il renonce, et sa meute se décourage. */
function bousculer(m, b) {
  if (b.tChoc > 0) return;
  const { joueur: j, U } = m, k = borne((j.r / b.r) ** 2, 0.4, 1.5), d = dist(b, j) || 1, l = m.betes.filter(o => o !== b && o.esp === b.esp && o.cible === j);
  Object.assign(b, { tChoc: 0.6, vx: (b.x - j.x) / d * 9 * U * k, vy: (b.y - j.y) / d * 9 * U * k, sonne: 0.8 * k, arme: 0, tCharge: 0, tCharger: 1.6 });
  evt(m, 'choc', { x: b.x - (b.x - j.x) * b.r / d, y: b.y - (b.y - j.y) * b.r / d });
  if (b.jardin) return; // un gardien ne quitte pas son jardin
  b.moral -= 1; for (const o of l) o.moral -= 0.5;
  for (const o of [b, ...l]) if (o.moral <= 0) deguerpir(m, o, j);
}
function deguerpir(m, b, de) {
  if (b.cible && nous(b.cible)) { m.partie.style.malin++; evt(m, 'esquive', { x: b.x, y: b.y }); }
  Object.assign(b, { fuite: 3.5, menace: de, repos: 24, cible: null, curee: null, attire: 0, abri: null, arme: 0, tPense: 0 });
}

function autour(m, min, max) {
  const a = m.alea() * TAU, d = (min + m.alea() * (max - min)) * m.U;
  return { x: m.joueur.x + Math.cos(a) * d, y: m.joueur.y + Math.sin(a) * d };
}

function creerBete(m, esp, x, y, palier = esp.palier) {
  const b = etre(esp.corps, x, y, rayonPalier(palier) * (0.92 + m.alea() * 0.16));
  Object.assign(b, { esp, st: stats(esp.corps), pv: esp.pv, pvMax: esp.pv, mode: 'balade', cible: null, chef: null, rang: 0, affut: null, abri: null, curee: null, pre: null, cachee: false, tPense: 0, cap: m.alea() * TAU,
    repos: 0, repu: 0, attire: 0, ventre: 0, souffle: 1, moral: 1, arme: 0, fuite: 0, frais: 2.2, tCharger: 1, tChoc: 0, tPre: 0, ph: m.alea() * 9 });
  b.dir = b.cap;
  return b;
}
/** Plusieurs bêtes de la même espèce, qui suivent la première. */
function groupe(m, esp, c, nb) {
  const l = [], R = rayonPalier(esp.palier) * 2.2;
  for (let i = 0; i < nb; i++) { const b = creerBete(m, esp, c.x + (i && (m.alea() - 0.5) * R * 2), c.y + (i && (m.alea() - 0.5) * R * 2)); if (i) { b.chef = l[0]; b.rang = i - 1; } l.push(b); }
  m.betes.push(...l);
  return l;
}
const DOUX = ['paisible', 'peureux'], HOSTILES = ['chasseur', 'grognon', 'gardien'];

function peupler(m, partout) {
  const { niveau: n, temps } = m.partie, { U, joueur: j, alea, st } = m, V = Math.max(1, st.vue), loin = o => dist(o, j) > 29 * V * U;
  const fixe = b => b.allie || (b.jardin && b.jardin === m.jardin) || (b.poste && m.partenaire), bord = () => autour(m, partout ? 8 : 17 * V, 24 * V);
  m.betes = m.betes.filter(b => fixe(b) || (!loin(b) && b.r > U * 0.27));
  m.grosses = m.grosses.filter(g => g.reste > 0 && g.r > U * 0.6 && ((g.jardin && g.jardin === m.jardin) || !loin(g)));
  m.carcasses = m.carcasses.filter(k => k.reste > 0 && k.age < 45 && !loin(k));
  m.miettes = m.miettes.filter(f => !loin(f) && f.r > U * 0.05);
  let algues = m.miettes.filter(f => f.type === 'algue').length, viandes = m.miettes.length - algues;
  while (algues < (st.plantes ? 26 : 18)) {
    const c = autour(m, partout ? 4 : 17 * V, 24 * V), k = 4 + Math.floor(alea() * 4);
    for (let i = 0; i < k; i++, algues++) miette(m, 'algue', c.x + (alea() - 0.5) * 5 * U, c.y + (alea() - 0.5) * 5 * U);
  }
  while (viandes < (st.viande ? 3 : 1)) { const c = bord(); miette(m, 'viande', c.x, c.y); viandes++; }
  const debut = temps < 45, sauvages = m.betes.filter(b => !fixe(b));
  for (let k = m.grosses.filter(g => !g.jardin).length; k < 5; k++) {
    let c = bord(); for (let i = 0; i < 6 && m.grosses.some(g => dist(g, c) < 7 * U); i++) c = bord();
    const g = grosse(m, c.x, c.y, 11 + Math.floor(alea() * 9));
    // Parfois, quelqu'un s'y tient à l'affût
    if (n > 1 && !partout && !debut && alea() < 0.22 && !m.betes.some(b => b.affut)) { const b = creerBete(m, CHASSEURS.find(e => e.palier === n + (m.partie.social === 'solo' ? 1 : 0)), c.x, c.y); b.affut = g; m.betes.push(b); }
  }
  const tirer = poids => { const l = ESPECES.map(e => poids(e, e.palier - n)); let tir = alea() * l.reduce((a, b) => a + b, 0); return ESPECES[l.findIndex(p => (tir -= p) < 0)] ?? ESPECES[0]; };
  for (let nb = sauvages.filter(b => DOUX.includes(b.esp.humeur)).length; nb < 12;) {
    const esp = tirer((e, d) => (DOUX.includes(e.humeur) ? { '-3': 1.2, '-2': 2, '-1': 4, 0: 2.5, 1: 1.1, 2: 0.6 }[d] ?? 0 : 0)), d = esp.palier - n, k = d > 0 ? 1 : esp.humeur === 'peureux' ? [3, 5, 6, 7][-d] : [2, 3, 4, 5][-d];
    groupe(m, esp, bord(), k); nb += k;
  }
  if (!debut && sauvages.filter(b => b.esp.humeur === 'chasseur' && !b.affut).length < 3) { const esp = tirer((e, d) => (e.humeur === 'chasseur' ? { '-1': 1.2, 0: 1.6, 1: 1.2, 2: 0.6 }[d] ?? 0 : 0)); for (const b of groupe(m, esp, bord(), [2, 3][n - esp.palier] ?? 1)) b.repos = alea() * 8; }
  if (n > 2 && !debut && !sauvages.some(b => b.esp.humeur === 'grognon')) groupe(m, tirer((e, d) => (e.humeur === 'grognon' && d > -2 && d < 2 ? 1 : 0)), bord(), 1);
}

/** Grosse algue : beaucoup à manger, mais il faut rester sur place. On peut aussi s'y cacher. */
function grosse(m, x, y, reste, jardin = null) {
  const g = { x, y, r: m.U * (1.75 + reste * 0.045), reste, max: reste, t: 0, ph: m.alea() * 9, jardin };
  m.grosses.push(g); return g;
}
/** Ce qui reste d'une bête : de quoi manger à plusieurs. */
function carcasse(m, v) {
  const nb = borne(Math.round(2 + 8 * v.r / m.U), 4, 18), k = { x: v.x, y: v.y, vx: v.vx * 0.4, vy: v.vy * 0.4, r: v.r * 0.9, reste: nb, max: nb, t: 0, age: 0, ph: m.alea() * 9, c: v.corps.c1 };
  m.carcasses.push(k); return k;
}
/** Une carcasse se sent de loin : charognards et rivaux accourent. */
function odeur(m, k) {
  let n = 0; for (const b of m.betes) if (b.esp.humeur === 'chasseur' && !b.affut && !(b.fuite > 0) && b.repos < 5 && dist(b, k) < 20 * m.U) { b.repos = 0; b.curee = k; n++; }
  if (!n && m.alea() < 0.2 + 0.1 * m.partie.niveau) for (const b of troupe(m, autour(m, 17, 20))) { b.curee = k; n++; }
  if (n) evt(m, 'charognard');
}

/** Une bête prend peur : elle file se cacher dans une grosse algue si elle peut, sinon droit devant. */
function fuir(m, b, q) {
  if (b.mode !== 'fuite' || b.menace !== q) b.abri = b.r > 0.95 * m.U ? null : m.grosses.filter(g => g.reste > 2 && dist(g, b) < 8 * m.U && dist(g, q) > q.r + 1.5 * m.U && dist(g, b) < dist(g, q) * 1.2).sort((x, y) => dist(x, b) - dist(y, b))[0] ?? null;
  if (b.abri && dist(q, b) < q.r + b.r + 0.7 * m.U) b.abri = null; // délogée
  b.mode = 'fuite'; b.menace = q; b.fuite = Math.max(b.fuite, 0.8); b.cible = b.curee = null;
}
/** Qui lui fait peur ? Un carnivore de taille à la manger qu'elle entend venir, ou un chasseur affamé plus gros qu'elle. */
function quiFaitPeur(m, b, dj) {
  const { joueur: j, U, st } = m, h = b.esp.humeur, connu = craint(m, b.esp);
  if (st.viande && !m.mort && (DOUX.includes(h) || connu || (b.repos <= 0 && j.r > b.r * 1.35)) && suffit(nosForces(m), b) && dj < bruit(m) * (h === 'peureux' ? 1.3 : 1) * (connu ? 1.4 : 1) * U && !(h === 'chasseur' && b.cible && nous(b.cible))) return j;
  return m.betes.find(o => o.esp.humeur === 'chasseur' && !o.affut && !(o.repos > 0) && !(o.fuite > 0) && !(o.sonne > 0) && b.r < o.r * 0.85 && (o.cible === b ? dist(o, b) < 8 * U : dist(o, b) < o.r + b.r + 2.6 * U));
}

function penser(m, b) {
  const { joueur: j, U, partie: p, st, alea } = m, h = b.esp.humeur, dj = dist(b, j) - b.r - j.r, cache = m.mort || j.protege > 0 || (j.cachee && dj > 0.3 * U);
  b.tPense = 0.2 + alea() * 0.2;
  // 1. Fuir
  if (b.menace?.fini) b.fuite = 0;
  if (h !== 'gardien') {
    const q = b.fuite > 0 && b.repos > 12 ? null : quiFaitPeur(m, b, dj) ?? (DOUX.includes(h) && b.chef?.fuite > 0 && !b.chef.fini ? b.chef.menace : null); // le groupe suit son meneur
    if (q) { fuir(m, b, q); return; }
    if (b.fuite > 0) { b.mode = 'fuite'; return; }
  } else { // il charge tout intrus dans son jardin, puis retourne à son poste
    if (b.fuite > 0) { b.mode = 'fuite'; return; }
    const J = b.jardin, dedans = o => dist(o, J) < J.r + 2.5 * U, la = dist(b, J) < J.r + 7 * U && b.repos <= 0;
    const intrus = la ? [...(cache ? [] : [j]), ...m.betes.filter(o => o.membre && !o.cachee)].filter(dedans).sort((a, c) => dist(a, b) - dist(c, b))[0] : null;
    if (intrus && intrus !== b.cible) { b.souffle = 1; if (intrus === j) evt(m, 'gardien', { b }); }
    b.cible = intrus ?? null; b.mode = intrus ? 'chasse' : 'garde';
    return;
  }
  b.cachee = false; b.abri = null;
  // 2. Attaquer, si on a faim et si on est de taille
  if ((h === 'chasseur' || h === 'grognon') && b.repos <= 0) {
    const l = h === 'chasseur' ? complices(m, b) : [b], f = force(l), traque = b.attire > 0, guette = b.affut && b.affut.reste > 2;
    const intimide = st.viande && p.bande >= 3 && f < 0.5 * nosForces(m); // une meute nombreuse fait réfléchir
    let proie = null, best = (guette ? 2.6 : traque ? 24 : h === 'chasseur' ? 8.5 : 2.6) * U;
    const voir = (o, k) => { const d = (dist(o, b) - b.r - o.r) * k; if (d < best) { best = d; proie = o; } }, k = traque || guette ? 1 : 1 / vuDeLoin(p);
    if (!cache && !intimide && suffit(f, j)) voir(j, k);
    for (const o of m.betes) {
      if (o.fini || o.esp === b.esp || o.partenaire || o.cachee || !suffit(f, o)) continue;
      if (o.membre) { if (!m.mort && !j.protege && !intimide) voir(o, k); } else if (h === 'chasseur' && !traque && !(b.curee && !m.mort) && o.r < b.r * 0.85) voir(o, 1.3);
    }
    if (proie) {
      if (nous(proie) && !(b.cible && nous(b.cible))) { b.souffle = 1; b.moral = borne(Math.round(1.7 * b.r / j.r), 1, 3); if (!l.some(o => o !== b && o.cible && nous(o.cible))) evt(m, 'repere', { b, n: l.length, affut: !!guette }); }
      if (guette) b.arme = 0.45;
      b.affut = null; b.mode = 'chasse'; b.cible = proie; b.nb = l.length; b.slot = l.indexOf(b) / l.length;
      return;
    }
    if (guette) { b.mode = 'affut'; return; }
    if (h === 'chasseur' && !b.curee) b.curee = m.carcasses.find(k => k.reste > 1 && dist(k, b) < 9 * U) ?? null;
    if (b.curee?.reste > 0) { b.mode = 'curee'; b.cible = null; b.slot = b.rang + b.ph; return; }
    if (b.cible && nous(b.cible) && !m.mort) { p.style.malin++; evt(m, 'esquive', { x: b.x, y: b.y }); b.repos = 6; b.attire = 0; b.cap = Math.atan2(b.y - j.y, b.x - j.x); } // semé, il repart ailleurs
    else if (traque && dj > 3.5 * U && !m.mort) { b.mode = 'piste'; b.cible = null; return; } // il cherche où l'on s'est caché
    b.attire = 0;
  }
  b.affut = b.curee = b.cible = null;
  // 3. Les paisibles suivent un joueur doux
  if (h === 'paisible' && p.style.paisible > 40 && styleDominant(p) === 'paisible' && !p.tues[b.esp.nom] && b.r < j.r * 1.1 && dj < 7 * U && !m.mort) {
    if (b.mode !== 'suit') evt(m, 'ami', { b });
    b.mode = 'suit'; return;
  }
  // 4. Brouter, patrouiller ou flâner
  b.mode = 'balade'; b.algue = null;
  if (b.chef?.fini) b.chef = m.betes.find(o => o !== b && o.esp === b.esp && !o.chef && !o.fini && dist(o, b) < 8 * U) ?? null;
  if (b.st.plantes) { let near = 2.6 * U; for (const f of m.miettes) if (f.type === 'algue') { const d = dist(f, b); if (d < near) { near = d; b.algue = f; } } }
  if (b.jardin) { if (dist(b, b.jardin) > b.jardin.r) { b.algue = null; b.cap = Math.atan2(b.jardin.y - b.y, b.jardin.x - b.x); } else if (alea() < 0.15) b.cap += (alea() - 0.5) * 2; return; }
  if (b.chef) return;
  if (b.st.plantes) { if ((b.tPre -= 0.3) <= 0 || !(b.pre?.reste > 0) || dist(b.pre, b) > 18 * U) { const l = m.grosses.filter(g => !g.jardin && dist(g, b) < 16 * U); b.pre = l[Math.floor(alea() * l.length)] ?? null; b.tPre = 9 + alea() * 14; } if (b.pre) b.cap = Math.atan2(b.pre.y - b.y, b.pre.x - b.x); }
  if (!b.pre && alea() < 0.15) { // un chasseur va de pâture en pâture
    const g = h === 'chasseur' && alea() < 0.5 && m.grosses.filter(g => dist(g, b) < 16 * U && dist(g, b) > 4 * U)[0]; b.cap = g ? Math.atan2(g.y - b.y, g.x - b.x) : b.cap + (alea() - 0.5) * 2;
  }
  // Il contourne les grosses algues, sinon il buterait sur qui s'y cache
  const g = h === 'chasseur' && m.grosses.find(g => dist(g, b) < g.r + b.r + 1.2 * U);
  if (g) b.cap = Math.atan2(b.y - g.y, b.x - g.x) + (alea() - 0.5);
}

function vivre(m, b, dt) {
  const { U, joueur: j } = m;
  for (const k of ['tMord', 'tPique', 'tMal', 'repos', 'repu', 'fuite', 'tCharger', 'tCharge', 'attire', 'tChoc']) b[k] = Math.max(0, (b[k] ?? 0) - dt);
  if (b.sonne > 0) { b.sonne -= dt; b.arme = 0; avancer(b, 0, 0, 0, 3, dt); return; }
  if (b.allie) { vivreAllie(m, b, dt); return; }
  if ((b.tPense -= dt) <= 0) penser(m, b);
  const v = b.esp.vit * U * (b.r / U) ** 0.35, vers = (x, y, k, vif) => { const d = Math.hypot(x - b.x, y - b.y) || 1; avancer(b, (x - b.x) / d, (y - b.y) / d, v * k, vif, dt); return d; };
  if (b.mode !== 'fuite') b.frais = Math.min(2.2, b.frais + dt * 0.4);
  if (b.tCharge) return; // en pleine charge : trajectoire tenue
  if (b.mode === 'fuite') {
    const q = b.menace, d = dist(b, q) || 1, g = b.abri;
    if (g?.reste > 0) { // tapie dans l'algue tant que le danger rôde
      if (dist(b, g) > g.r * 0.45) { b.cachee = false; vers(g.x, g.y, 1.35, 4); } else { b.cachee = true; avancer(b, 0, 0, 0, 4, dt); if (d < 9 * U && !(q.repos > 0)) b.fuite = 1; }
      return;
    }
    b.cachee = false;
    // Pointe de vitesse, puis essoufflement
    const k = q !== j ? 1.2 : (b.frais -= dt) > 0 ? 1.9 : 0.9;
    avancer(b, (b.x - q.x) / d, (b.y - q.y) / d, v * k, 4, dt);
    if (b.st.poison && (b.tPoison = (b.tPoison ?? 0) - dt) <= 0) { b.tPoison = 2.5; pouet(m, b); }
  } else if (b.mode === 'chasse') chasser(m, b, v, vers, dt);
  else if (b.mode === 'piste') vers(j.x, j.y, 0.8, 2);
  else if (b.mode === 'curee') festoyer(m, b, vers, dt);
  else if (b.mode === 'affut') vers(b.affut.x, b.affut.y, Math.min(0.5, dist(b, b.affut) / U), 2);
  else if (b.mode === 'garde') {
    const J = b.jardin, a = m.t * 0.3 + b.rang * 2.1, x = J.x + Math.cos(a) * J.r * 0.8, y = J.y + Math.sin(a) * J.r * 0.8;
    vers(x, y, Math.min(0.7, Math.hypot(x - b.x, y - b.y) / U), 2);
  } else if (b.mode === 'suit') {
    const d = dist(b, j) || 1, k = d > j.r + b.r + 1.6 * U ? 1 : 0;
    avancer(b, k * (j.x - b.x) / d, k * (j.y - b.y) / d, v * 1.35, 2.5, dt);
  } else if (b.chef) { // il tient sa place dans le groupe
    const c = b.chef, o = place(c, c.dir, b.rang, c.r * 1.75, Math.min(1, Math.hypot(c.vx, c.vy) / v), m.t), d = dist(o, b);
    if (d > c.r * 0.5) vers(o.x, o.y, Math.min(1.1, d / (1.6 * U)), 3); else { avancer(b, 0, 0, 0, 2, dt); b.dir += ecartAngle(c.dir + Math.sin(m.t * 0.7 + b.ph) * 0.8 - b.dir) * dt; }
  } else if (b.algue && !b.algue.fini) {
    if (vers(b.algue.x, b.algue.y, 0.55, 2) < b.r + b.algue.r) { b.algue.fini = true; b.algue = null; b.bouche = 1; }
  } else if (b.pre && dist(b, b.pre) < b.pre.r * 0.8 + b.r) { // il broute, mollement
    b.dir += Math.sin(m.t * 0.5 + b.ph) * 0.5 * dt; avancer(b, 0, 0, 0, 2, dt); if (Math.sin(m.t * 5 + b.ph) > 0.4) b.bouche = Math.max(b.bouche, 0.45);
  } else avancer(b, Math.cos(b.cap), Math.sin(b.cap), v * (b.repu ? 0.35 : 0.55), 1.5, dt);
}

/** La chasse : on approche, on sprinte tant qu'on a du souffle, on prend son élan, on fonce. Une meute encercle un gros morceau et attaque chacun son tour. */
function chasser(m, b, v, vers, dt) {
  const { U, joueur: j } = m, c = b.cible;
  if (!c || c.fini || c.cachee || (c === j && m.mort)) { if (!(c?.cachee && nous(c))) b.cible = null; b.mode = 'balade'; b.tPense = 0; return; }
  const d = dist(b, c) || 1, dx = (c.x - b.x) / d, dy = (c.y - b.y) / d, ecart = d - b.r - c.r, meute = b.nb > 1 && c === j;
  if (b.arme > 0) { // il prend son élan : le joueur a le temps de réagir
    avancer(b, dx * 0.05, dy * 0.05, v, 6, dt);
    if ((b.arme -= dt) <= 0) {
      if (b.st.electrique) decharge(m, b);
      else { b.tCharge = 0.4; b.vx = dx * 8.5 * U; b.vy = dy * 8.5 * U; b.dir = Math.atan2(dy, dx); }
      b.tCharger = 1.3 + (meute ? 0.5 * b.nb : 0);
    }
    return;
  }
  if (ecart < 2.5 * U && !b.tCharger && !(nous(c) && m.tAssaut > 0)) {
    b.arme = b.st.electrique ? 0.8 : 0.5; if (nous(c)) m.tAssaut = 1.75 - 0.15 * m.partie.niveau;
    evt(m, 'arme', { x: b.x, y: b.y, contre: c === j }); return;
  }
  if (b.jardin) { if (dist(c, b.jardin) > b.jardin.r + 5 * U) { b.cible = null; b.repos = 1.5; b.mode = 'garde'; return; } vers(c.x, c.y, 1, 2.6); return; }
  const fonce = ecart < 5.5 * U; if (fonce) b.souffle -= dt / (meute ? 9 : 3.3);
  if (b.souffle <= 0) { // à bout de souffle, il abandonne
    if (nous(c)) { m.partie.style.malin++; evt(m, 'esquive', { x: b.x, y: b.y }); }
    Object.assign(b, { repos: 7 + m.alea() * 4, souffle: 1, attire: 0, cible: null, mode: 'balade', cap: Math.atan2(-dy, -dx) + (m.alea() - 0.5) }); return;
  }
  if (meute && ecart < 6 * U) { const a = m.t * 0.6 + b.slot * TAU, R = c.r + b.r + 1.7 * U; vers(c.x + Math.cos(a) * R, c.y + Math.sin(a) * R, 1.35, 3); }
  else avancer(b, dx, dy, v * (fonce ? 1.5 : b.attire ? 1.15 : 0.9), 2.6, dt);
}

/** Autour d'une carcasse, chacun mange ; si elle est gardée par plus fort que soi, on tourne autour en attendant son heure. */
function festoyer(m, b, vers, dt) {
  const { U, joueur: j } = m, k = b.curee, d = dist(b, k), garde = m.st.viande && !m.mort && dist(j, k) < k.r + 3.2 * U;
  if (garde && d < 6 * U) { const a = m.t * 0.5 + b.slot, R = k.r + b.r + 3.4 * U; vers(k.x + Math.cos(a) * R, k.y + Math.sin(a) * R, 0.9, 3); }
  else if (d > k.r + b.r * 0.5) vers(k.x, k.y, 1.1, 3);
  else { avancer(b, 0, 0, 0, 3, dt); b.bouche = Math.max(b.bouche, 0.7); if ((b.tMange = (b.tMange ?? 0.5) - dt) <= 0) { b.tMange = 0.7; k.reste--; repas(m, b, 0.09); } }
}
/** Un chasseur a mangé : une fois le ventre plein, il digère et ne fait plus peur à personne. */
function repas(m, a, part) {
  if (a.esp?.humeur === 'grognon') { a.repos = 9; a.cible = null; a.mode = 'balade'; } // il a fait place nette
  if (a.esp?.humeur !== 'chasseur') return;
  a.arme = 0; a.tCharger = Math.max(a.tCharger, 0.9);
  if ((a.ventre += part) < 0.48) return;
  Object.assign(a, { ventre: 0, souffle: 1, repos: 18 + m.alea() * 8, cible: null, curee: null, attire: 0, mode: 'balade', cap: a.cap + Math.PI * (0.6 + 0.8 * m.alea()) }); a.repu = a.repos;
}

/** Jardin : un garde-manger et souvent une coquille, défendus par des herbivores à cornes. */
function creerJardin(m) {
  const { U, partie: p, alea } = m, n = p.niveau, c = autour(m, 28, 36);
  const J = m.jardin = { x: c.x, y: c.y, r: 6 * U, gardes: 0, conquis: false };
  for (let i = 0; i < 4; i++) { const a = i * TAU / 4 + 0.4; grosse(m, c.x + Math.cos(a) * 3.4 * U, c.y + Math.sin(a) * 3.4 * U, 14, J); }
  for (const nom of [['Cornichon'], ['Cornichon', 'Cornichon'], ['Bélimousse', 'Cornichon'], ['Bélimousse', 'Cornichon', 'Cornichon'], ['Bélimousse', 'Bélimousse', 'Cornichon']][n - 1]) {
    const a = J.gardes * 2.1, b = creerBete(m, ESPECES.find(e => e.nom === nom), c.x + Math.cos(a) * 5 * U, c.y + Math.sin(a) * 5 * U, n + 0.75);
    b.jardin = J; b.rang = J.gardes++; m.betes.push(b);
  }
  const doux = ESPECES.filter(e => e.humeur === 'paisible' && Math.abs(e.palier - n + 0.5) < 1);
  for (let i = 0; i < 3; i++) { const b = creerBete(m, doux[Math.floor(alea() * doux.length)], c.x + (alea() - 0.5) * 6 * U, c.y + (alea() - 0.5) * 6 * U); b.jardin = J; m.betes.push(b); }
  const id = !m.capsule && pieceInconnue(m);
  if (id) m.capsule = { x: c.x, y: c.y, id };
  evt(m, 'jardin');
}

/** Prochaine pièce à trouver ; un herbivore découvre d'abord de quoi se battre. */
function pieceInconnue(m) {
  const reste = Object.keys(PIECES).filter(id => !m.partie.debloque.includes(id));
  if (!m.st.morsure && reste.includes('epine')) return 'epine';
  const facile = ['epine', 'cils', 'propulseur', 'grandsyeux'].filter(id => reste.includes(id)), l = facile.length > 1 ? facile : reste;
  return l[Math.floor(m.alea() * l.length)];
}

function miette(m, type, x, y, v = 0, n = 1) {
  const a = m.alea() * TAU;
  m.miettes.push({ type, n, x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: m.U * (0.2 + m.alea() * 0.08), ph: m.alea() * 9 });
}

const evt = (m, t, o = {}) => m.evts.push({ t, ...o });
export const gerer = m => m.evts.splice(0);

// Point du monde situé sur le contour d'un être, au niveau d'une pièce
function pointPiece(b, p, cote, k = 1) {
  const a = angleReel(p) * cote, R = b.r * rayonForme(b.corps.forme, a) * k;
  return { x: b.x + Math.cos(b.dir + a) * R, y: b.y + Math.sin(b.dir + a) * R };
}
const pointsDe = (b, test, k) => b.corps.pieces.filter(p => test(p.id)).flatMap(p => cotes(p).map(c => pointPiece(b, p, c, k)));

function avancer(b, dx, dy, vitesse, accel, dt) {
  const f = 1 - Math.exp(-accel * dt);
  b.vx += (dx * vitesse - b.vx) * f;
  b.vy += (dy * vitesse - b.vy) * f;
  if (dx || dy) b.dir += ecartAngle(Math.atan2(dy, dx) - b.dir) * (1 - Math.exp(-accel * 2 * dt));
}

function danser(m, dt) {
  const { joueur: j, partenaire: q, U } = m, c = m.centre;
  m.danse = Math.max(0, m.danse - dt);
  for (const [b, s] of [[j, 0], [q, Math.PI]]) {
    const a = m.angleDanse + s + (2.4 - m.danse) * 3.4, R = 1.35 * U;
    b.x += (c.x + Math.cos(a) * R - b.x) * Math.min(1, 9 * dt); b.y += (c.y + Math.sin(a) * R - b.y) * Math.min(1, 9 * dt);
    b.dir = a + Math.PI; b.vx = b.vy = 0; b.ph += dt * 2;
  }
  if (m.danse) return;
  q.fini = true; m.betes = m.betes.filter(b => b !== q); m.partenaire = null;
  m.partie.ponte = { ...c };
  evt(m, 'ponte');
}

export function pas(m, dt, entree) {
  const { partie: p, joueur: j, st } = m, U = m.U;
  m.t += dt;
  m.tChant = Math.max(0, m.tChant - dt); m.tAssaut = Math.max(0, m.tAssaut - dt);
  if (m.danse) { danser(m, dt); return; }
  m.assauts = m.betes.filter(b => !b.allie && b.cible && nous(b.cible) && (b.arme > 0 || b.tCharge > 0));
  if (!m.mort) {
    p.temps += dt;
    for (const k of ['tMord', 'tPique', 'tMal', 'tCharge', 'tRechargeBond', 'tZap', 'protege', 'tPoison', 'sonne', 'tMache', 'tEmbuscade']) j[k] = Math.max(0, j[k] - dt);
    const n = Math.hypot(entree.x, entree.y), k = n > 1 ? 1 / n : 1;
    if (entree.bond && !j.tRechargeBond) {
      if (n > 0.2) j.dir = Math.atan2(entree.y, entree.x);
      // Un peu d'aide à la visée contre celui qui attaque
      const q = p.social === 'solo' && m.assauts.filter(h => dist(h, j) < h.r + j.r + 3.6 * U).sort((a, b) => dist(a, j) - dist(b, j))[0], a = q && ecartAngle(Math.atan2(q.y - j.y, q.x - j.x) - j.dir);
      if (q && Math.abs(a) < 0.8) j.dir += a;
      j.tCharge = 0.3; j.tRechargeBond = st.recharge;
      evt(m, 'bond', { x: j.x, y: j.y });
      if (p.bande) eclater(m);
    }
    if (j.tCharge) {
      const v = 14 * U * st.bond;
      j.vx = Math.cos(j.dir) * v; j.vy = Math.sin(j.dir) * v;
    } else avancer(j, entree.x * k, entree.y * k, 5.2 * U * st.vitesse * (j.sonne ? 0.4 : 1), 3.5 * st.accel, dt);
    // Immobile dans une grosse algue, on disparaît ; un solitaire en surgit plus fort
    const vj = Math.hypot(j.vx, j.vy), abri = m.grosses.find(g => dist(g, j) < g.r);
    if (vj > U) j.cap += ecartAngle(Math.atan2(j.vy, j.vx) - j.cap) * (1 - Math.exp(-2.6 * dt));
    j.cachee = !!abri && vj < 1.4 * U && !j.tMache; m.abri = j.cachee ? abri : null;
    if (j.cachee) j.tEmbuscade = 0.9;
    if (entree.zap && st.electrique && !j.tZap) { j.tZap = 9 - 2 * st.electrique; decharge(m, j); }
    if (entree.chant && peutChanter(m)) chanter(m);
    if (p.social === 'bande') { if (j.pv > 0) j.pv = Math.min(j.pvMax, j.pv + dt / 6); if (p.bande) viser(m, dt); }
  }
  for (const b of m.betes) vivre(m, b, dt);
  const tous = m.mort ? m.betes : [j, ...m.betes];
  for (const b of tous) {
    b.x += b.vx * dt; b.y += b.vy * dt;
    b.ph += dt * (1 + Math.hypot(b.vx, b.vy) / U * 0.35);
    b.bouche = Math.max(0, b.bouche - dt * 3);
  }
  if (!m.mort) manger(m, dt);
  contacts(m, tous);
  nuages(m, dt, tous);
  m.betes = m.betes.filter(b => !b.fini);
  if (m.renfort) { m.renfort = false; rassembler(m); }
  if (m.mort) return;
  objectifs(m, dt);
  if ((m.tPeuple = (m.tPeuple ?? 0) - dt) <= 0) { m.tPeuple = 0.7; peupler(m, false); }
}

function manger(m, dt) {
  const { joueur: j, st, U, partie: p, alea } = m, bouches = pointsDe(j, estBouche);
  for (const f of m.miettes) {
    f.x += f.vx * dt; f.y += f.vy * dt; f.vx *= 1 - 2 * dt; f.vy *= 1 - 2 * dt;
    if (f.type === 'algue' ? !st.plantes : !st.viande) continue;
    for (const b of bouches) {
      const d = dist(f, b);
      if (d < 0.45 * j.r + f.r) {
        f.fini = true; j.bouche = 1;
        if (f.type === 'algue') p.style.paisible++;
        evt(m, 'miam', { x: f.x, y: f.y, type: f.type, n: f.n });
        gagner(m, f.n);
        break;
      }
      if (d < 1.5 * j.r) { j.bouche = Math.max(j.bouche, 0.6); f.x += (b.x - f.x) / d * 5 * U * dt; f.y += (b.y - f.y) / d * 5 * U * dt; }
    }
  }
  m.miettes = m.miettes.filter(f => !f.fini);
  // On broute une grosse algue ou on dévore une carcasse sur place ; mais si un chasseur rôde et qu'on ne bouge plus, on retient son souffle
  const alerte = m.betes.some(b => b.esp.humeur === 'chasseur' && !b.affut && !(b.fuite > 0) && (b.cible ? nous(b.cible) && dist(b, j) < 14 * U : b.repos <= 0 && dist(b, j) < 9 * U + b.r)), souffle = alerte && Math.hypot(j.vx, j.vy) < 1.4 * U, membres = m.betes.filter(b => b.membre);
  for (const [l, type, mange] of [[m.grosses, 'algue', st.plantes && !souffle], [m.carcasses, 'viande', st.viande]]) if (mange) for (const g of l) {
    const bouchee = (x, y, allie) => { g.reste--; if (type === 'algue') p.style.paisible++; evt(m, 'miam', { x, y, type, n: 1, allie }); gagner(m, 1); };
    if (g.reste > 0 && (dist(j, g) < g.r || bouches.some(b => dist(b, g) < g.r + 0.2 * j.r))) { // dedans, on mange quel que soit le sens
      j.bouche = Math.max(j.bouche, 0.7); j.tMache = 0.3;
      if ((g.t -= dt) <= 0) { g.t = p.social === 'bande' && type === 'algue' ? 0.65 : 0.4; // petit poisson, petite bouche
        bouchee(g.x + (alea() - 0.5) * g.r, g.y + (alea() - 0.5) * g.r); }
    }
    for (const b of membres) if (g.reste > 0 && !(b.eclat > 0) && dist(b, g) < g.r + b.r && (b.tBroute -= dt) <= 0) { b.tBroute = type === 'algue' ? 8 : 1.6; b.bouche = 1; bouchee(b.x, b.y, true); }
  }
}

function gagner(m, n) {
  const { partie: p, joueur: j } = m;
  p.adn += n; j.faim += n;
  // Un solitaire guérit lentement ; un banc bien nourri se repeuple tout seul
  if (p.social === 'solo') { if (j.faim >= 18) { j.faim = 0; if (j.pv < j.pvMax) { j.pv = Math.min(j.pvMax, j.pv + 1); evt(m, 'soin'); } } }
  else if (p.bande < tailleBande(p) && j.faim >= (m.st.viande ? 20 : 11)) {
    j.faim = 0; p.bande++;
    evt(m, 'renfort', { x: j.x, y: j.y });
    m.renfort = true; // ajouté en fin de pas : on est peut-être en train de parcourir les bêtes
  }
  if (p.pret) return;
  p.croissance += n;
  if (p.croissance >= SEUILS[p.niveau - 1]) {
    if (p.niveau < 5) {
      p.niveau++; p.croissance = 0;
      majCorps(m);
      j.protege = 3;
      evt(m, 'niveau', { n: p.niveau, geant: CHASSEURS.find(e => e.palier === p.niveau) });
    } else {
      p.croissance = SEUILS[4]; p.pret = true;
      m.surface = { y: j.y - 45 * m.U };
      evt(m, 'pret');
    }
  }
  majTaille(m);
}

export const craint = (m, esp) => (m.partie.tues[esp.nom] ?? 0) >= 4;

/** Distance à laquelle les proies entendent venir un carnivore, en tailles de joueur. */
export function bruit(m) {
  const j = m.joueur;
  return !m.st.viande || m.mort ? 0 : j.cachee ? 0.3 : (0.7 + 3.4 * Math.min(1, Math.hypot(j.vx, j.vy) / (5 * m.U))) * vuDeLoin(m.partie);
}

/** Un bond double les dégâts, une embuscade de solitaire les triple. */
const elan = ({ joueur: j, partie: p }) => (!j.tCharge ? 1 : p.social === 'solo' && j.tEmbuscade ? 3 : 2);

function contacts(m, tous) {
  const { joueur: j, partie: p } = m, solo = p.social === 'solo';
  for (const a of tous) {
    if (a.fini || a.sonne > 0) continue;
    const mord = a.joueur ? m.st.morsure : a.membre ? a.cible && a.st.morsure && Math.max(0.5, a.st.morsure * 0.75) : a.cible && a.st.morsure;
    const bouches = !mord ? [] : a.membre ? [{ x: a.x + Math.cos(a.dir) * a.r, y: a.y + Math.sin(a.dir) * a.r }] : pointsDe(a, id => id === 'machoires' || id === 'trompe');
    const pointes = (a.joueur ? m.st : a.st).epines ? pointsDe(a, id => id === 'epine', 1.4) : [];
    for (const b of tous) {
      if (a === b || b.fini || a.fini || memeCamp(a, b)) continue;
      const d = dist(a, b);
      if (d > (a.r + b.r) * 1.6) continue;
      if (solo && a.joueur && a.tCharge && (HOSTILES.includes(b.esp.humeur) || b.cible === j) && d < (a.r + b.r) * 1.12) bousculer(m, b);
      // Contre nous, on ne mord qu'en pleine charge, donc jamais sans prévenir ; mais dans un banc, on croque ce qui passe à portée de gueule
      if (bouches.length && (a.joueur || (nous(b) ? a.tCharge && a.cible && nous(a.cible) : a.cible === b)) && bouches.some(q => dist(q, b) < b.r * 0.95 + a.r * 0.15)) {
        a.bouche = 1;
        if (!b.joueur && b.r < a.r * 0.78 && !(b.membre && b.pv > 1) && (a.joueur || !a.tMord)) { a.tMord = 0.45; avaler(m, a, b); }
        else if (!a.tMord) {
          a.tMord = 0.45;
          if (a.joueur) { m.visee = b; m.tVisee = 3; }
          const n = nous(b) ? (a.r > j.r * 1.55 ? 2 : 1) : mord * borne(a.r / b.r, 0.5, 2) * (a.joueur ? elan(m) : 1);
          blesser(m, b, n, a);
        }
      }
      if (a.fini || b.fini) continue;
      if (pointes.length && !a.tPique && ((a.joueur && (a.tCharge || m.st.viande || HOSTILES.includes(b.esp.humeur))) || a.cible === b || (b.cible && memeCamp(a, b.cible)) || (!a.allie && nous(b) && (HOSTILES.includes(a.esp.humeur) || m.st.viande)) || b.cible === a) && pointes.some(q => dist(q, b) < b.r * 0.95 + a.r * 0.22)) {
        if (a.joueur) { m.visee = b; m.tVisee = 3; }
        if (blesser(m, b, a.membre ? 0.5 : a.joueur ? elan(m) : 1, a)) a.tPique = 0.4;
      }
    }
  }
  // Les corps se repoussent doucement
  for (let i = 0; i < tous.length; i++) for (let k = i + 1; k < tous.length; k++) {
    const a = tous[i], b = tous[k], d = dist(a, b) || 1, trop = (a.r + b.r) * 0.95 - d;
    if (a.fini || b.fini || trop <= 0) continue;
    const pa = b.r * b.r / (a.r * a.r + b.r * b.r), nx = (a.x - b.x) / d, ny = (a.y - b.y) / d;
    a.x += nx * trop * pa; a.y += ny * trop * pa;
    b.x -= nx * trop * (1 - pa); b.y -= ny * trop * (1 - pa);
  }
  if (j.pv <= 0 && !m.mort) relever(m) || mourir(m);
}

function victoire(m, b) {
  const p = m.partie, n = (p.tues[b.esp.nom] = (p.tues[b.esp.nom] ?? 0) + 1);
  p.style.chasseur++;
  if (!m.st.viande) { evt(m, 'miam', { x: b.x, y: b.y, type: 'algue', n: 3 }); gagner(m, 3); }
  if (n === 4) evt(m, 'craint', { nom: b.esp.nom });
  const butin = b.corps.pieces.map(q => q.id).find(id => !p.debloque.includes(id));
  if (butin && !m.capsule && m.alea() < 0.35) m.capsule = { x: b.x, y: b.y, id: butin };
}

const tombe = b => { b.fini = true; if (b.esp.humeur === 'gardien') b.jardin.gardes--; };
/** Un poisson du banc y passe. S'il était piquant, le chasseur le regrette. */
function perdre(m, b, src) {
  b.fini = true; m.partie.bande--; m.renfort = true; // les rangs se resserrent
  evt(m, 'compagnon', { x: b.x, y: b.y, reste: m.partie.bande, par: src.esp?.nom });
  if (m.st.epines && src.pv && !src.fini) blesser(m, src, m.st.epines, b);
}

function avaler(m, a, b) {
  evt(m, 'gobe', { x: b.x, y: b.y, c: b.corps.c1, joueur: !!a.joueur });
  if (b.membre) { perdre(m, b, a); repas(m, a, b.r / a.r); return; }
  tombe(b);
  if (nous(a)) { victoire(m, b); evt(m, 'miam', { x: b.x, y: b.y, type: 'gobe', n: 4 }); gagner(m, 4); }
  else { repas(m, a, b.r / a.r); miette(m, 'viande', b.x, b.y, 2 * m.U); }
}

function blesser(m, v, n, src) {
  if (v.tMal > 0 || v.partenaire || v.fini || (v.joueur && (v.tCharge || v.protege || m.mort))) return false;
  const d = dist(v, src) || 1, cote = Math.abs(ecartAngle(Math.atan2(src.y - v.y, src.x - v.x) - v.dir));
  if (src.corps && v.corps.pieces.some(p => p.id === 'carapace' && Math.abs(p.a - cote) < 0.6)) n -= 1;
  v.tMal = v.joueur ? 0.9 : 0.25;
  if (n <= 0) { evt(m, 'bloque', { x: v.x, y: v.y }); return true; }
  v.pv -= n;
  v.vx += (v.x - src.x) / d * 7 * m.U; v.vy += (v.y - src.y) / d * 7 * m.U;
  evt(m, 'mal', { x: v.x, y: v.y, joueur: !!v.joueur, c: v.corps.c1 });
  if (v.joueur) { m.coupable = src.esp?.nom; if (v.pv <= 0 && src.pv) repas(m, src, v.r / src.r); return true; }
  if (v.pv <= 0 && v.membre) { perdre(m, v, src); if (src.pv) repas(m, src, v.r / src.r); }
  else if (v.pv <= 0) {
    tombe(v);
    evt(m, 'pop', { x: v.x, y: v.y, c: v.corps.c1, r: v.r });
    const k = carcasse(m, v);
    if (src.joueur || src.allie) { victoire(m, v); if (m.st.viande) odeur(m, k); }
    else if (src.esp?.humeur === 'chasseur') { src.curee = k; src.cible = null; }
  } else if (HOSTILES.includes(v.esp.humeur)) {
    if (v.pv < v.pvMax * 0.35 && v.esp.humeur !== 'gardien') deguerpir(m, v, src);
    else { v.repos = 0; v.affut = null; v.cible = src; v.mode = 'chasse'; v.nb ??= 1; v.slot ??= 0; }
  } else { v.fuite = 3; v.menace = src; v.abri = null; v.tPense = 0; v.mode = 'fuite'; }
  return true;
}

function decharge(m, src) {
  const R = 4 * m.U + src.r;
  evt(m, 'zap', { x: src.x, y: src.y, r: R });
  let banc = 0;
  for (const b of (m.mort ? m.betes : [m.joueur, ...m.betes]).sort((a, b) => dist(a, src) - dist(b, src))) {
    if (b === src || b.fini || memeCamp(b, src) || dist(b, src) > R + b.r * 0.5) continue;
    if (nous(b) && ++banc > 2) { b.sonne = 0.9; continue; } // les plus proches encaissent, les autres ne sont que sonnés
    if (blesser(m, b, 1, { x: src.x, y: src.y, esp: src.esp, joueur: src.joueur }) && !b.fini) { b.sonne = b.joueur ? 0.9 : 2; b.tCharge = 0; }
  }
}

function pouet(m, src) {
  m.nuages.push({ x: src.x - Math.cos(src.dir) * src.r, y: src.y - Math.sin(src.dir) * src.r, r: 1.7 * m.U, t: 3.5, src });
  evt(m, 'pouet', { x: src.x, y: src.y });
}

function nuages(m, dt, tous) {
  const { joueur: j } = m;
  if (!m.mort && m.st.poison && !j.tPoison && m.betes.some(b => !b.allie && b.cible && nous(b.cible) && dist(b, j) < 5 * m.U + b.r)) { j.tPoison = 1.6; pouet(m, j); }
  for (const n of m.nuages) { // un doux n’empeste que ceux qui le mangent
    n.t -= dt;
    for (const b of tous) if (b !== n.src && !memeCamp(b, n.src) && (m.st.viande || !nous(b)) && !b.fini && dist(b, n) < n.r + b.r * 0.4 && !((n.touche ??= new Map()).get(b) > m.t)) {
      n.touche.set(b, m.t + 1);
      blesser(m, b, 1, { x: n.x, y: n.y, esp: n.src.esp, joueur: n.src.joueur });
    }
  }
  m.nuages = m.nuages.filter(n => n.t > 0);
}

function objectifs(m, dt) {
  const { partie: p, joueur: j, U, alea } = m, contre = m.betes.filter(b => !b.allie && b.cible && nous(b.cible));
  j.chasseurs = contre.length;
  for (const k of m.carcasses) { k.age += dt; k.x += k.vx * dt; k.y += k.vy * dt; k.vx *= 1 - 1.5 * dt; k.vy *= 1 - 1.5 * dt; }
  // La mer ne dort jamais : quand tout est calme depuis un moment, des affamés remontent notre piste
  if (p.temps > 45 && !contre.length && !m.partenaire && (m.tVisite -= dt) <= 0) { m.tVisite = MER[p.social].visite * (1.08 - 0.04 * p.niveau) * (0.75 + 0.5 * alea()) * (m.st.viande ? 1.25 : 1); attirer(m); }
  const geant = !m.geant && m.betes.find(b => b.esp.humeur === 'chasseur' && b.r > 1.7 * U && dist(b, j) < 9 * U);
  if (geant) { m.geant = true; evt(m, 'geant', { b: geant }); }
  // Coquilles dorées : elles contiennent une pièce inconnue
  if (!m.capsule) {
    if ((m.tCapsule -= dt) <= 0) {
      m.tCapsule = 55;
      const id = pieceInconnue(m);
      if (id) { m.capsule = { ...autour(m, 20, 28), id }; evt(m, 'coquille'); }
    }
  } else if (dist(m.capsule, j) < j.r + U * 0.9) {
    p.debloque.push(m.capsule.id); p.style.malin += 2;
    evt(m, 'trouve', { ...m.capsule });
    m.capsule = null; m.tCapsule = 55;
  } else if (dist(m.capsule, j) > 80 * U) m.capsule = null;
  // Jardins
  const J = m.jardin;
  if (!J) { if ((m.tJardin -= dt) <= 0 && !p.pret) creerJardin(m); }
  else if (!J.conquis && J.gardes <= 0) {
    J.conquis = true;
    evt(m, 'conquis', { x: J.x, y: J.y, n: 5 + 5 * p.niveau });
    gagner(m, 5 + 5 * p.niveau);
  } else if (dist(J, j) > 75 * U || J.r < 2.5 * U || (J.conquis && !m.grosses.some(g => g.jardin === J))) { m.jardin = null; m.tJardin = 35; }
  // La pièce laissée à la dernière mort
  if (p.perdue && dist(p.perdue, j) < j.r + U * 0.9) {
    const { piece } = p.perdue, remise = p.corps.pieces.length < places(p.niveau);
    if (remise) { const pv = j.pv; p.corps.pieces.push(piece); majCorps(m); j.pv = Math.min(pv, j.pvMax); }
    else p.adn += prix(p, piece.id);
    evt(m, 'recupere', { x: j.x, y: j.y, id: piece.id, remise });
    p.perdue = null;
  }
  const q = m.partenaire;
  if (q && dist(q, j) < q.r + j.r + 0.7 * U) {
    m.danse = 2.4; m.centre = { x: (q.x + j.x) / 2, y: (q.y + j.y) / 2 }; m.angleDanse = Math.atan2(j.y - q.y, j.x - q.x);
    j.pv = j.pvMax; j.protege = 3; j.tCharge = 0;
    for (const b of contre) { b.cible = null; b.mode = 'balade'; b.repos = 5; b.attire = 0; }
    evt(m, 'danse', { x: q.x, y: q.y });
  } else if (q && dist(q, j) > 130 * U) { q.fini = true; m.partenaire = null; evt(m, 'parti'); }
  if (m.surface && !p.fini && j.y < m.surface.y + j.r) { p.fini = true; evt(m, 'fin'); }
}

/** On vit tant qu'il reste un poisson dans le banc : on continue dans la peau du plus proche. */
function relever(m) {
  const { joueur: j, partie: p } = m;
  const b = m.betes.filter(b => b.membre && !b.fini).sort((a, b) => dist(a, j) - dist(b, j))[0];
  if (!b) return false;
  b.fini = true; p.bande--;
  evt(m, 'releve', { x: j.x, y: j.y, c: j.corps.c1, reste: p.bande });
  Object.assign(j, { x: b.x, y: b.y, vx: b.vx, vy: b.vy, dir: b.dir, pv: j.pvMax, protege: 1.2, tMal: 0, tCharge: 0, sonne: 0 });
  for (const o of m.betes) if (o.cible === j || o.cible === b) { o.cible = null; o.mode = 'balade'; o.tPense = 1; }
  m.renfort = true;
  return true;
}

function mourir(m) {
  const { partie: p, joueur: j } = m, adn = p.adn;
  m.mort = true; p.morts++; p.adn = 0;
  const oubliee = p.perdue?.piece.id ?? null; // celle de la mort d'avant est perdue pour de bon
  p.perdue = null;
  // La dernière pièce posée reste sur place, mais jamais la dernière bouche
  const bouches = p.corps.pieces.filter(q => estBouche(q.id)).length;
  const i = p.corps.pieces.findLastIndex(q => !estBouche(q.id) || bouches > 1);
  if (i >= 0) p.perdue = { piece: p.corps.pieces.splice(i, 1)[0], x: j.x, y: j.y };
  for (const b of m.betes) if (b.cible === j) { b.cible = null; b.mode = 'balade'; }
  m.betes = m.betes.filter(b => !b.partenaire); m.partenaire = null;
  evt(m, 'mort', { x: j.x, y: j.y, c: p.corps.c1, par: m.coupable, adn, laissee: p.perdue?.piece.id ?? null, oubliee });
}

/** On repart dans la peau d'un cousin, près de la dernière ponte (rapprochée si elle est très loin). */
export function renaitre(m) {
  const { joueur: j, partie: p } = m, d = dist(p.ponte, j), k = d > 40 * m.U ? 30 * m.U / d : 1;
  m.mort = false;
  p.bande = p.social === 'bande' ? Math.ceil(tailleBande(p) / 2) : 0;
  p.ponte = { x: j.x + (p.ponte.x - j.x) * k, y: j.y + (p.ponte.y - j.y) * k };
  Object.assign(j, { ...p.ponte, vx: 0, vy: 0, dir: -Math.PI / 2, sonne: 0, tCharge: 0, tMal: 0, faim: 0, protege: 4 });
  majCorps(m);
  m.nuages = []; m.visee = null; m.tVisite = MER[p.social].visite;
  m.betes = m.betes.filter(b => !b.membre && (b.esp.humeur === 'gardien' || dist(b, j) > (b.esp.humeur === 'chasseur' ? 14 : 6) * m.U));
  peupler(m, true); rassembler(m);
}
