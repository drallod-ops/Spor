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
export const MODES = {
  solo: { pv: 2, morsure: 1.5, bond: 1.2, prix: 1, taille: 1.06, partenaire: [68, 82] },
  bande: { pv: -1, morsure: 0.8, bond: 1, prix: 1.5, taille: 0.97, partenaire: [18, 24] },
};
const NEUTRE = { pv: 0, morsure: 1, bond: 1 };
export const tailleBande = p => (p.social === 'bande' ? p.niveau + 1 : 0); // maximum ; on part avec un seul compagnon
const vuDeLoin = p => (p.social === 'bande' ? 0.95 + 0.07 * p.bande : 0.65);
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
  const mode = MODES[social] ?? NEUTRE;
  const n = (id, max = 9) => Math.min(max, corps.pieces.filter(p => p.id === id).length);
  return {
    plantes: n('ventouse') + n('trompe') > 0,
    viande: n('machoires') + n('trompe') > 0,
    morsure: (n('machoires') ? 1 : n('trompe') ? 0.6 : 0) * mode.morsure,
    vitesse: (1 + 0.14 * n('flagelle', 3) + 0.04 * n('cils', 3)) * (1 - 0.07 * n('carapace', 4)),
    accel: 1 + 0.5 * n('cils', 3),
    bond: (1 + 0.3 * n('propulseur', 2)) * mode.bond,
    recharge: 1.8 * (1 - 0.28 * n('propulseur', 2)),
    pvMax: 5 + mode.pv + n('carapace', 3),
    vue: n('grandsyeux') ? 1.28 : n('tiges') ? 1.12 : n('petitsyeux') ? 1 : 0.72,
    epines: n('epine'), poison: n('poison') > 0, electrique: n('electrique', 3), alerte: n('tiges') > 0,
  };
}

const P = (id, a = PIECES[id].a, r = 0.55) => ({ id, a, r });
export const P2 = (id, u = PIECES2[id].u, v = PIECES2[id].v) => ({ id, u, v, ...(STYLES[id] && { s: STYLES[id][0] }) });
export const corps = (c1, c2, motif, forme, ...pieces) => ({ c1, c2, motif, forme, pieces });

// palier = taille ; au niveau n on croise les paliers n-1 à n+2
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
];

export function nouvellePartie(nom, regime, social = 'solo') {
  return {
    v: 1, phase: 1, terre: null, nom, social, bande: social === 'bande' ? 1 : 0, generation: 1,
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
  return {
    v: 1, phase: terre ? 2 : 1,
    terre: terre && validerTerre(terre, d, social, niveauTerre),
    nom: (typeof d.nom === 'string' && d.nom.trim().slice(0, 14)) || 'Blobi',
    social, bande: terre && Array.isArray(terre.equipe) ? equipe(terre, d, social).length : Math.round(nb(d.bande, 0, tailleBande({ social, niveau }))), generation: Math.round(nb(d.generation, 1, 1e6)),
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

const etre = (c, x, y, r) => ({
  corps: c, x, y, vx: 0, vy: 0, dir: -Math.PI / 2, r, pv: 1, pvMax: 1, fuite: 0,
  ph: 0, tMord: 0, tPique: 0, tMal: 0, tCharge: 0, tRechargeBond: 0, sonne: 0, bouche: 0,
});

export function creerMonde(partie, alea = Math.random) {
  const m = { partie, alea, t: 0, betes: [], miettes: [], nuages: [], capsule: null, tCapsule: 25, evts: [], mort: false, surface: null, partenaire: null, danse: 0, tChant: 0, visee: null, tVisee: 0, grosses: [], jardin: null, tJardin: 40 };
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
  const { partie: p, joueur: j } = m;
  j.r = m.U * (1 + 0.2 * p.croissance / SEUILS[p.niveau - 1]) * MODES[p.social].taille;
  for (const b of m.betes) if (b.membre) { b.r = j.r * b.gabarit; b.st = m.st; }
}

// ───────────── La bande et le partenaire ─────────────
// Les alliés vivent dans m.betes comme les autres, avec « allie » à vrai.
const memeCamp = (a, b) => !!(a.joueur || a.allie) && !!(b.joueur || b.allie);

function creerAllie(m, quoi, corps, x, y, r) {
  const a = etre(corps, x, y, r);
  Object.assign(a, { esp: { nom: m.partie.nom, humeur: quoi, vit: 4.6 }, st: m.st, allie: true, [quoi]: true, mode: 'suivre', cible: null, algue: null, frais: 0, tPense: 0, ph: m.alea() * 9 });
  m.betes.push(a);
  return a;
}
/** Complète la bande : autant de compagnons dans le monde que la partie en compte. */
function rassembler(m) {
  const { joueur: j, partie: p } = m, la = m.betes.filter(b => b.membre);
  while (la.length < p.bande) {
    const a = la.length * 2.1 + 1, gabarit = 0.58 + m.alea() * 0.12;
    const b = creerAllie(m, 'membre', p.corps, j.x + Math.cos(a) * 2.2 * m.U, j.y + Math.sin(a) * 2.2 * m.U, j.r * gabarit);
    la.push(Object.assign(b, { pv: 3, pvMax: 3, gabarit }));
  }
  la.forEach((b, i) => { b.rang = i; });
}

export const peutChanter = m => !m.mort && !m.partenaire && !m.danse && !m.tChant && m.partie.adn >= PRIX_CHANT(m.partie);

function chanter(m) {
  const { partie: p, joueur: j, U } = m, c = autour(m, ...MODES[p.social].partenaire);
  m.tChant = 5;
  m.partenaire = creerAllie(m, 'partenaire', { ...p.corps, motif: p.corps.motif === 'pois' ? 'rayures' : 'pois' }, c.x, c.y, j.r);
  evt(m, 'chant', { x: j.x, y: j.y });
  attirer(m, 2, p.niveau > 1);
  // Seul, le partenaire est très loin et la route est surveillée
  if (p.social === 'solo') for (const f of [0.35, 0.6, 0.85].slice(0, 1 + Math.ceil(p.niveau / 2))) {
    const b = creerBete(m, chasseurAuHasard(m), j.x + (c.x - j.x) * f + (m.alea() - 0.5) * 9 * U, j.y + (c.y - j.y) * f + (m.alea() - 0.5) * 9 * U);
    b.poste = true; m.betes.push(b);
  }
}

function chasseurAuHasard(m) {
  const n = m.partie.niveau, l = ESPECES.filter(e => e.humeur === 'chasseur' && e.palier >= n && e.palier <= n + 1);
  return l[Math.floor(m.alea() * l.length)];
}
/** Les chasseurs les plus proches rappliquent ; au besoin, il en arrive un de loin. */
function attirer(m, combien, creer) {
  const { joueur: j, U } = m;
  const l = m.betes.filter(b => b.esp.humeur === 'chasseur' && !b.fini && j.r < b.r * 1.15 && dist(b, j) < 22 * U).sort((a, b) => dist(a, j) - dist(b, j)).slice(0, combien);
  if (!l.length && creer) { const c = autour(m, 17, 20), b = creerBete(m, chasseurAuHasard(m), c.x, c.y); m.betes.push(b); l.push(b); }
  for (const b of l) { b.repos = 0; b.attire = 7; }
  return l.length;
}

/** Appelée quand l'éditeur se ferme : la génération suivante prend la mer. */
export function naitre(m) {
  const p = m.partie;
  p.generation++; p.bande = Math.min(tailleBande(p), p.bande + 1);
  majCorps(m); rassembler(m);
  m.joueur.protege = 3;
}

function vivreAllie(m, b, dt) {
  const { joueur: j, U } = m, v = 5.2 * U * m.st.vitesse;
  const vers = (o, k = 1) => { const d = dist(o, b) || 1; avancer(b, (o.x - b.x) / d, (o.y - b.y) / d, v * k, 4, dt); };
  if (b.partenaire) {
    if (dist(b, j) < 9 * U) vers(j, 0.7);
    else { b.dir += dt * 0.8; avancer(b, Math.cos(b.dir), Math.sin(b.dir), v * 0.15, 2, dt); }
    return;
  }
  b.cible = null;
  b.pv = Math.min(b.pvMax, b.pv + dt / 5); // ils récupèrent vite
  const dj = dist(b, j);
  if (dj > 26 * U) { b.x = j.x - Math.cos(j.dir) * 14 * U; b.y = j.y - Math.sin(j.dir) * 14 * U; return; }
  if (b.fuite > 0 && b.menace) { const d = dist(b, b.menace) || 1; avancer(b, (b.x - b.menace.x) / d, (b.y - b.menace.y) / d, v, 4, dt); return; }
  if (m.visee && !m.mort) { b.cible = m.visee; vers(m.visee, 1.15); return; }
  if (b.algue?.fini) b.algue = null;
  if ((b.tPense -= dt) <= 0) {
    b.tPense = 0.4; b.algue = null;
    let best = 2.8 * U;
    if (dj < 5 * U) for (const f of m.miettes) if (f.type === 'algue' ? m.st.plantes : m.st.viande) { const d = dist(f, b); if (d < best) { best = d; b.algue = f; } }
  }
  if (b.algue) {
    vers(b.algue, 0.8);
    if (dist(b, b.algue) < b.r + b.algue.r) {
      b.algue.fini = true; b.bouche = 1;
      evt(m, 'miam', { x: b.x, y: b.y, type: b.algue.type, n: b.algue.n, allie: true });
      gagner(m, b.algue.n); // ce que mange la bande compte autant que ce que tu manges
      b.algue = null;
    }
    return;
  }
  const a = j.dir + Math.PI + (b.rang - (m.partie.bande - 1) / 2) * 0.75, place = { x: j.x + Math.cos(a) * 2.5 * U, y: j.y + Math.sin(a) * 2.5 * U }, d = dist(place, b);
  if (d > 0.5 * U) vers(place, Math.min(1.3, d / (1.5 * U))); else avancer(b, 0, 0, 0, 3, dt);
}

/** Sans mâchoires, trompe ni épines, on ne peut pas attaquer. */
export const arme = m => m.st.morsure > 0 || m.st.epines > 0;

/** La bande choisit une cible commune : qui nous attaque, puis ta victime, puis une petite proie. */
function viser(m, dt) {
  const { joueur: j, U } = m;
  if (!arme(m)) { m.visee = null; return; }
  m.tVisee = Math.max(0, m.tVisee - dt);
  if (m.visee && (m.visee.fini || dist(m.visee, j) > 7 * U)) m.visee = null;
  if ((m.tViser = (m.tViser ?? 0) - dt) > 0) return;
  m.tViser = 0.3;
  const pres = m.betes.filter(b => !b.allie && !b.fini && dist(b, j) < 6 * U + b.r).sort((a, b) => dist(a, j) - dist(b, j));
  const agresseur = pres.find(b => b.cible && memeCamp(b.cible, j) && b.r < j.r * 1.75); // face aux géants, on ne joue pas les héros
  if (agresseur) m.visee = agresseur;
  else if (!m.tVisee) m.visee = (m.st.viande && pres.find(b => b.r < j.r * 1.1 && b.mode !== 'suit' && dist(b, j) < 5 * U)) || null;
}

function autour(m, min, max) {
  const a = m.alea() * TAU, d = (min + m.alea() * (max - min)) * m.U;
  return { x: m.joueur.x + Math.cos(a) * d, y: m.joueur.y + Math.sin(a) * d };
}

function creerBete(m, esp, x, y, palier = esp.palier) {
  const b = etre(esp.corps, x, y, rayonPalier(palier) * (0.92 + m.alea() * 0.16));
  Object.assign(b, { esp, st: stats(esp.corps), pv: esp.pv, pvMax: esp.pv, mode: 'balade', cible: null, tPense: 0, cap: m.alea() * TAU,
    repos: 0, chasse: 0, arme: 0, fuite: 0, frais: 2.2, tCharger: 1, ph: m.alea() * 9 });
  b.dir = b.cap;
  return b;
}

function peupler(m, partout) {
  const { niveau } = m.partie, U = m.U, j = m.joueur, loin = o => dist(o, j) > 30 * U;
  const fixe = b => b.allie || (b.jardin && b.jardin === m.jardin) || (b.poste && m.partenaire);
  m.betes = m.betes.filter(b => fixe(b) || (!loin(b) && b.r > U * 0.3));
  m.grosses = m.grosses.filter(g => g.reste > 0 && g.r > U * 0.5 && ((g.jardin && g.jardin === m.jardin) || !loin(g)));
  m.miettes = m.miettes.filter(f => !loin(f) && f.r > U * 0.05);
  const min = partout ? 4 : 19;
  let algues = m.miettes.filter(f => f.type === 'algue').length, viandes = m.miettes.length - algues;
  while (algues < (m.st.plantes ? 36 : 26)) {
    const c = autour(m, min, 27), n = 4 + Math.floor(m.alea() * 5);
    for (let i = 0; i < n; i++, algues++) miette(m, 'algue', c.x + (m.alea() - 0.5) * 5 * U, c.y + (m.alea() - 0.5) * 5 * U);
  }
  while (viandes < (m.st.viande ? 5 : 2)) { const c = autour(m, min, 27); miette(m, 'viande', c.x, c.y); viandes++; }
  for (let n = m.grosses.filter(g => !g.jardin).length; n < 3; n++) { const c = autour(m, partout ? 7 : 19, 27); grosse(m, c.x, c.y, 7 + Math.floor(m.alea() * 6)); }
  const debut = m.partie.temps < 45;
  for (let nb = m.betes.filter(b => !fixe(b)).length; nb < 24; nb++) {
    const choix = ESPECES.map(e => {
      const d = e.palier - niveau;
      if (d < -1 || d > 2 || e.humeur === 'gardien' || (debut && e.humeur === 'chasseur')) return 0;
      return { '-1': 5, 0: 3, 1: 1.7, 2: 1 }[d] * (e.humeur !== 'chasseur' ? 1 : niveau === 1 ? 0.7 : 1.7);
    });
    let tir = m.alea() * choix.reduce((a, b) => a + b, 0);
    const esp = ESPECES[choix.findIndex(p => (tir -= p) < 0)] ?? ESPECES[0];
    const c = autour(m, partout ? 9 : 19, 27);
    m.betes.push(creerBete(m, esp, c.x, c.y));
  }
}

/** Grosse algue : beaucoup à manger, mais il faut rester sur place. On peut aussi s'y cacher. */
function grosse(m, x, y, reste, jardin = null) {
  m.grosses.push({ x, y, r: m.U * (1.5 + reste * 0.03), reste, max: reste, t: 0, ph: m.alea() * 9, jardin });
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
  m.tChant = Math.max(0, m.tChant - dt);
  if (m.danse) { danser(m, dt); return; }
  if (!m.mort) {
    p.temps += dt;
    for (const k of ['tMord', 'tPique', 'tMal', 'tCharge', 'tRechargeBond', 'tZap', 'protege', 'tPoison', 'sonne', 'tMache', 'tEmbuscade']) j[k] = Math.max(0, j[k] - dt);
    const n = Math.hypot(entree.x, entree.y), k = n > 1 ? 1 / n : 1;
    if (entree.bond && !j.tRechargeBond) {
      if (n > 0.2) j.dir = Math.atan2(entree.y, entree.x);
      j.tCharge = 0.3; j.tRechargeBond = st.recharge;
      evt(m, 'bond', { x: j.x, y: j.y });
    }
    if (j.tCharge) {
      const v = 14 * U * st.bond;
      j.vx = Math.cos(j.dir) * v; j.vy = Math.sin(j.dir) * v;
    } else avancer(j, entree.x * k, entree.y * k, 5.2 * U * st.vitesse * (j.sonne ? 0.4 : 1), 3.5 * st.accel, dt);
    // Immobile dans une grosse algue, on disparaît ; un solitaire en surgit plus fort
    const vj = Math.hypot(j.vx, j.vy), abri = m.grosses.find(g => dist(g, j) < g.r);
    j.cachee = !!abri && vj < 1.4 * U && !j.tMache;
    if (j.cachee) j.tEmbuscade = 0.9;
    if (entree.zap && st.electrique && !j.tZap) { j.tZap = 9 - 2 * st.electrique; decharge(m, j); }
    if (entree.chant && peutChanter(m)) chanter(m);
    if (p.bande) viser(m, dt);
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
  const { joueur: j, st, U } = m, bouches = pointsDe(j, estBouche);
  for (const f of m.miettes) {
    f.x += f.vx * dt; f.y += f.vy * dt; f.vx *= 1 - 2 * dt; f.vy *= 1 - 2 * dt;
    if (f.type === 'algue' ? !st.plantes : !st.viande) continue;
    for (const b of bouches) {
      const d = dist(f, b);
      if (d < 0.45 * j.r + f.r) {
        f.fini = true; j.bouche = 1;
        if (f.type === 'algue') m.partie.style.paisible++;
        evt(m, 'miam', { x: f.x, y: f.y, type: f.type, n: f.n });
        gagner(m, f.n);
        break;
      }
      if (d < 1.5 * j.r) { j.bouche = Math.max(j.bouche, 0.6); f.x += (b.x - f.x) / d * 5 * U * dt; f.y += (b.y - f.y) / d * 5 * U * dt; }
    }
  }
  m.miettes = m.miettes.filter(f => !f.fini);
  if (!st.plantes) return;
  // On broute une grosse algue sur place, sauf si un chasseur rôde et qu'on retient son souffle
  const alerte = m.betes.some(b => b.esp.humeur === 'chasseur' && b.r > j.r * 0.87
    && (b.cible ? memeCamp(b.cible, j) && dist(b, j) < 14 * U : b.repos <= 0 && dist(b, j) < (1 + 9 * vuDeLoin(m.partie)) * U + b.r + j.r)), immobile = Math.hypot(j.vx, j.vy) < 1.4 * U;
  for (const g of m.grosses) {
    if (g.reste <= 0 || (alerte && immobile) || !(dist(j, g) < g.r || bouches.some(b => dist(b, g) < g.r + 0.2 * j.r))) continue; // dedans, on mange quel que soit le sens
    j.bouche = Math.max(j.bouche, 0.7); j.tMache = 0.3;
    if ((g.t -= dt) > 0) continue;
    g.t = 0.4; g.reste--; m.partie.style.paisible++;
    evt(m, 'miam', { x: g.x + (m.alea() - 0.5) * g.r, y: g.y + (m.alea() - 0.5) * g.r, type: 'algue', n: 1 });
    gagner(m, 1);
  }
}

function gagner(m, n) {
  const { partie: p, joueur: j } = m;
  p.adn += n;
  if ((j.faim += n) >= 6) { j.faim = 0; if (j.pv < j.pvMax) { j.pv = Math.min(j.pvMax, j.pv + 1); evt(m, 'soin'); } }
  // Une bande bien nourrie se repeuple toute seule
  if (p.bande < tailleBande(p) && (m.portee = (m.portee ?? 0) + n) >= 30) {
    m.portee = 0; p.bande++;
    evt(m, 'renfort');
    m.renfort = true; // ajouté en fin de pas : on est peut-être en train de parcourir les bêtes
  }
  if (p.pret) return;
  p.croissance += n;
  if (p.croissance >= SEUILS[p.niveau - 1]) {
    if (p.niveau < 5) {
      p.niveau++; p.croissance = 0;
      majCorps(m);
      j.protege = 3;
      evt(m, 'niveau', { n: p.niveau });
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

function penser(m, b) {
  const { joueur: j, U, partie: p } = m, h = b.esp.humeur, dj = dist(b, j) - b.r - j.r;
  const cache = m.mort || j.protege || (j.cachee && dj > 0.3 * U), flair = b.attire > 0 ? 24 : 8;
  b.tPense = 0.2 + m.alea() * 0.2;
  // 1. Fuir : blessé, espèce qui craint le joueur, ou plus gros chasseur en approche
  if (b.fuite > 0 && b.menace && !b.menace.fini) { b.mode = 'fuite'; return; }
  let menace = null;
  // Un carnivore s'entend de loin quand il fonce, à peine quand il glisse doucement ; un herbivore n'effraie personne
  const entendu = bruit(m) * (h === 'peureux' ? 1.3 : 1) * (craint(m, b.esp) ? 1.4 : 1);
  if ((h === 'paisible' || h === 'peureux' || craint(m, b.esp)) && h !== 'gardien' && b.r < j.r * 1.3 && dj < entendu * U) menace = j;
  if (!menace && h !== 'chasseur' && h !== 'gardien') menace = m.betes.find(o => o.esp.humeur === 'chasseur' && o.cible === b && dist(o, b) < 7 * U);
  if (menace) { b.mode = 'fuite'; b.menace = menace; b.fuite = 0.8; b.cible = null; return; }
  if (h === 'gardien') { // il charge tout intrus dans son jardin, puis retourne à son poste
    const J = b.jardin, dedans = o => dist(o, J) < J.r + 2.5 * U, la = dist(b, J) < J.r + 7 * U && b.repos <= 0;
    const intrus = la ? [...(cache ? [] : [j]), ...m.betes.filter(o => o.membre)].filter(dedans).sort((a, c) => dist(a, b) - dist(c, b))[0] : null;
    if (intrus && intrus !== b.cible) { b.chasse = 0; if (intrus === j) evt(m, 'gardien', { b }); }
    b.cible = intrus ?? null; b.mode = intrus ? 'chasse' : 'garde';
    return;
  }
  // 2. Attaquer
  if ((h === 'chasseur' || h === 'grognon') && b.repos <= 0) {
    let proie = null, best = h === 'chasseur' ? flair * U : 2.6 * U + b.r;
    // Un troupeau armé fait réfléchir ; un herbivore se repère de plus loin qu'un carnivore
    const intimide = p.bande >= 3 && arme(m) && b.r < j.r * 1.45 && !b.attire, regime = m.st.viande ? (m.st.plantes ? 1 : 0.8) : 1.25;
    if (!cache && !intimide && dj < best * (b.attire > 0 ? 1 : vuDeLoin(p) * regime) && j.r < b.r * (h === 'chasseur' ? 1.15 : 1.5)) { proie = j; best = dj; }
    if (h === 'chasseur') for (const o of m.betes) {
      if (o.esp === b.esp || o.partenaire || (o.membre && (intimide || j.cachee)) || o.r > b.r * 0.85) continue;
      const d = (dist(o, b) - b.r - o.r) * (o.membre ? 1.1 : 1.3);
      if (d < best) { best = d; proie = o; }
    }
    if (proie) {
      if (proie === j && b.cible !== j) evt(m, 'repere', { b });
      if (proie !== b.cible) b.chasse = 0;
      b.mode = 'chasse'; b.cible = proie;
      return;
    }
  }
  if (b.cible === j && b.chasse > 2 && !m.mort) { p.style.malin++; evt(m, 'esquive', { x: b.x, y: b.y }); }
  if (b.cible === j && j.cachee) { b.repos = 6; b.cap = Math.atan2(b.y - j.y, b.x - j.x); } // semé, il repart ailleurs
  b.cible = null; b.chasse = 0;
  // 3. Les paisibles suivent un joueur doux
  if (h === 'paisible' && p.style.paisible > 40 && styleDominant(p) === 'paisible' && !p.tues[b.esp.nom] && b.r < j.r * 1.1 && dj < 7 * U && !m.mort) {
    if (b.mode !== 'suit') evt(m, 'ami', { b });
    b.mode = 'suit'; return;
  }
  // 4. Brouter ou flâner
  b.mode = 'balade';
  if (b.st.plantes) {
    let best = 5 * U;
    b.algue = null;
    for (const f of m.miettes) if (f.type === 'algue') { const d = dist(f, b); if (d < best) { best = d; b.algue = f; } }
  }
  if (b.jardin && dist(b, b.jardin) > b.jardin.r) { b.algue = null; b.cap = Math.atan2(b.jardin.y - b.y, b.jardin.x - b.x); }
  else if (m.alea() < 0.15) b.cap += (m.alea() - 0.5) * 2;
  // Un chasseur contourne les grosses algues, sinon il buterait sur qui s'y cache
  const g = h === 'chasseur' && m.grosses.find(g => dist(g, b) < g.r + b.r + 1.5 * U);
  if (g) b.cap = Math.atan2(b.y - g.y, b.x - g.x) + (m.alea() - 0.5);
}

function vivre(m, b, dt) {
  const { U, joueur: j } = m;
  for (const k of ['tMord', 'tPique', 'tMal', 'repos', 'fuite', 'tCharger', 'tCharge', 'attire']) b[k] = Math.max(0, (b[k] ?? 0) - dt);
  if (b.sonne > 0) { b.sonne -= dt; b.arme = 0; avancer(b, 0, 0, 0, 3, dt); return; }
  if (b.allie) { vivreAllie(m, b, dt); return; }
  if ((b.tPense -= dt) <= 0) penser(m, b);
  const v = b.esp.vit * U * (b.r / U) ** 0.35;
  if (b.mode !== 'fuite') b.frais = Math.min(2.2, b.frais + dt * 0.4);
  if (b.tCharge) return; // en pleine charge : trajectoire tenue
  if (b.mode === 'fuite') {
    const d = dist(b, b.menace) || 1;
    // Pointe de vitesse, puis essoufflement
    const k = b.menace !== j ? 1.2 : (b.frais -= dt) > 0 ? 1.9 : 0.9;
    avancer(b, (b.x - b.menace.x) / d, (b.y - b.menace.y) / d, v * k, 4, dt);
    if (b.st.poison && (b.tPoison = (b.tPoison ?? 0) - dt) <= 0) { b.tPoison = 2.5; pouet(m, b); }
  } else if (b.mode === 'chasse') {
    const c = b.cible;
    if (c.fini || (c === j && m.mort)) { b.cible = null; b.mode = 'balade'; return; }
    const d = dist(b, c) || 1, dx = (c.x - b.x) / d, dy = (c.y - b.y) / d;
    b.chasse += dt;
    if (b.chasse > 7) { // il se lasse
      if (c === j) { m.partie.style.malin++; evt(m, 'esquive', { x: b.x, y: b.y }); }
      b.repos = b.jardin ? 1.5 : 6; b.mode = 'balade'; b.cible = null; b.chasse = 0; b.cap = b.dir + Math.PI / 2;
    } else if (b.arme > 0) { // il prend son élan : le joueur a le temps d'esquiver
      avancer(b, dx * 0.05, dy * 0.05, v, 6, dt);
      if ((b.arme -= dt) <= 0) {
        if (b.st.electrique) decharge(m, b);
        else { b.tCharge = 0.4; b.vx = dx * 8.5 * U; b.vy = dy * 8.5 * U; b.dir = Math.atan2(dy, dx); }
        b.tCharger = 3.2;
      }
    } else if (!b.tCharger && d - b.r - c.r < 2.6 * U) { b.arme = b.st.electrique ? 0.8 : 0.5; evt(m, 'arme', { x: b.x, y: b.y, contre: c === j }); }
    else avancer(b, dx, dy, v, 2.6, dt);
  } else if (b.mode === 'garde') {
    const J = b.jardin, a = m.t * 0.3 + b.rang * 2.1, x = J.x + Math.cos(a) * J.r * 0.8 - b.x, y = J.y + Math.sin(a) * J.r * 0.8 - b.y, d = Math.hypot(x, y) || 1;
    avancer(b, x / d, y / d, v * Math.min(0.7, d / U), 2, dt);
  } else if (b.mode === 'suit') {
    const d = dist(b, j) || 1, k = d > j.r + b.r + 1.6 * U ? 1 : 0;
    avancer(b, k * (j.x - b.x) / d, k * (j.y - b.y) / d, v * 1.35, 2.5, dt);
  } else if (b.algue && !b.algue.fini) {
    const d = dist(b, b.algue) || 1;
    avancer(b, (b.algue.x - b.x) / d, (b.algue.y - b.y) / d, v * 0.55, 2, dt);
    if (d < b.r + b.algue.r) { b.algue.fini = true; b.algue = null; b.bouche = 1; }
  } else avancer(b, Math.cos(b.cap), Math.sin(b.cap), v * 0.5, 1.5, dt);
}

const HOSTILES = ['chasseur', 'grognon', 'gardien'];
/** Un bond double les dégâts, une embuscade de solitaire les triple. */
const elan = ({ joueur: j, partie: p }) => (!j.tCharge ? 1 : p.social === 'solo' && j.tEmbuscade ? 3 : 2);

function contacts(m, tous) {
  const { joueur: j } = m;
  for (const a of tous) {
    if (a.fini || a.sonne > 0) continue;
    const mord = a.joueur ? m.st.morsure : a.membre ? a.cible && a.st.morsure && Math.max(0.5, a.st.morsure * 0.75) : a.cible && a.st.morsure;
    const bouches = !mord ? [] : a.membre ? [{ x: a.x + Math.cos(a.dir) * a.r, y: a.y + Math.sin(a.dir) * a.r }] : pointsDe(a, id => id === 'machoires' || id === 'trompe');
    const pointes = (a.joueur ? m.st : a.st).epines ? pointsDe(a, id => id === 'epine', 1.4) : [];
    for (const b of tous) {
      if (a === b || b.fini || a.fini || memeCamp(a, b)) continue;
      const d = dist(a, b);
      if (d > (a.r + b.r) * 1.6) continue;
      if (bouches.length && (a.joueur || a.cible === b) && bouches.some(p => dist(p, b) < b.r * 0.95 + a.r * 0.15)) {
        a.bouche = 1;
        if (!b.joueur && !b.allie && b.r < a.r * 0.78) avaler(m, a, b);
        else if (!a.tMord) {
          a.tMord = 0.45;
          if (a.joueur && !b.fini) { m.visee = b; m.tVisee = 3; }
          const n = b.joueur || b.allie ? (a.r > j.r * 1.7 ? 2 : 1) : mord * borne(a.r / b.r, 0.5, 2) * (a.joueur ? elan(m) : 1);
          blesser(m, b, n, a);
        }
      }
      if (pointes.length && !a.tPique && ((a.joueur && (a.tCharge || m.st.viande || HOSTILES.includes(b.esp.humeur))) || a.cible === b || (b.cible && memeCamp(a, b.cible)) || (!a.allie && (b.joueur || b.allie)) || b.cible === a) && pointes.some(p => dist(p, b) < b.r * 0.95 + a.r * 0.22)) {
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
  // Une prise attire les charognards : il faut manger vite
  else if (m.alea() < 0.3 && attirer(m, 1, p.niveau > 1 && m.alea() < 0.4)) evt(m, 'charognard');
  if (n === 4) evt(m, 'craint', { nom: b.esp.nom });
  const butin = b.corps.pieces.map(q => q.id).find(id => !p.debloque.includes(id));
  if (butin && !m.capsule && m.alea() < 0.35) m.capsule = { x: b.x, y: b.y, id: butin };
}

const tombe = b => { b.fini = true; if (b.esp.humeur === 'gardien') b.jardin.gardes--; };

function avaler(m, a, b) {
  tombe(b);
  evt(m, 'gobe', { x: b.x, y: b.y, c: b.corps.c1, joueur: !!a.joueur });
  if (a.membre || a.joueur) { victoire(m, b); evt(m, 'miam', { x: b.x, y: b.y, type: 'gobe', n: 4 }); gagner(m, 4); }
  else { a.repos = 7; a.cible = null; a.mode = 'balade'; miette(m, 'viande', b.x, b.y, 2 * m.U); }
}

function blesser(m, v, n, src) {
  if (v.tMal > 0 || v.partenaire || (v.joueur && (v.tCharge || v.protege || m.mort))) return false;
  const d = dist(v, src) || 1, cote = Math.abs(ecartAngle(Math.atan2(src.y - v.y, src.x - v.x) - v.dir));
  if (src.corps && v.corps.pieces.some(p => p.id === 'carapace' && Math.abs(p.a - cote) < 0.6)) n -= 1;
  v.tMal = v.joueur ? 0.9 : 0.25;
  if (n <= 0) { evt(m, 'bloque', { x: v.x, y: v.y }); return true; }
  v.pv -= n;
  v.vx += (v.x - src.x) / d * 7 * m.U; v.vy += (v.y - src.y) / d * 7 * m.U;
  evt(m, 'mal', { x: v.x, y: v.y, joueur: !!v.joueur, c: v.corps.c1 });
  if (v.joueur) { m.coupable = src.esp?.nom; return true; }
  if (v.pv <= 0 && v.membre) {
    v.fini = true; m.partie.bande--;
    evt(m, 'pop', { x: v.x, y: v.y, c: v.corps.c1, r: v.r });
    evt(m, 'compagnon', { reste: m.partie.bande });
  } else if (v.pv <= 0) {
    tombe(v);
    evt(m, 'pop', { x: v.x, y: v.y, c: v.corps.c1, r: v.r });
    const nb = borne(Math.round(3 + v.r / m.U * 2), 3, 8);
    for (let i = 0; i < nb; i++) miette(m, 'viande', v.x, v.y, 3 * m.U, 2);
    if (src.joueur || src.allie) victoire(m, v);
    if (src.membre && m.st.viande) { evt(m, 'miam', { x: v.x, y: v.y, type: 'gobe', n: 3, allie: true }); gagner(m, 3); }
  } else if (HOSTILES.includes(v.esp.humeur)) {
    if (v.pv < v.pvMax * 0.35 && v.esp.humeur !== 'gardien') { v.fuite = 3; v.menace = src; v.tPense = 0; }
    else { v.repos = 0; v.cible = src; v.mode = 'chasse'; v.chasse = 0; }
  } else { v.fuite = 3; v.menace = src; v.tPense = 0; }
  return true;
}

function decharge(m, src) {
  const R = 4 * m.U + src.r;
  evt(m, 'zap', { x: src.x, y: src.y, r: R });
  for (const b of m.mort ? m.betes : [m.joueur, ...m.betes]) {
    if (b === src || b.fini || memeCamp(b, src) || dist(b, src) > R + b.r * 0.5) continue;
    if (blesser(m, b, 1, { x: src.x, y: src.y, esp: src.esp, joueur: src.joueur }) && !b.fini) { b.sonne = b.joueur ? 0.9 : 2; b.tCharge = 0; }
  }
}

function pouet(m, src) {
  m.nuages.push({ x: src.x - Math.cos(src.dir) * src.r, y: src.y - Math.sin(src.dir) * src.r, r: 1.7 * m.U, t: 3.5, src });
  evt(m, 'pouet', { x: src.x, y: src.y });
}

function nuages(m, dt, tous) {
  const { joueur: j } = m;
  if (!m.mort && m.st.poison && !j.tPoison && m.betes.some(b => b.cible === j && dist(b, j) < 5 * m.U + b.r)) { j.tPoison = 1.6; pouet(m, j); }
  for (const n of m.nuages) {
    n.t -= dt;
    for (const b of tous) if (b !== n.src && !memeCamp(b, n.src) && !b.fini && dist(b, n) < n.r + b.r * 0.4 && !((n.touche ??= new Map()).get(b) > m.t)) {
      n.touche.set(b, m.t + 1);
      blesser(m, b, 1, { x: n.x, y: n.y, esp: n.src.esp, joueur: n.src.joueur });
    }
  }
  m.nuages = m.nuages.filter(n => n.t > 0);
}

function objectifs(m, dt) {
  const { partie: p, joueur: j, U, alea } = m;
  j.chasseurs = m.betes.filter(b => b.cible === j).length;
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
    for (const b of m.betes) if (!b.allie && b.cible) { b.cible = null; b.mode = 'balade'; b.repos = 5; }
    evt(m, 'danse', { x: q.x, y: q.y });
  } else if (q && dist(q, j) > 130 * U) { q.fini = true; m.partenaire = null; evt(m, 'parti'); }
  if (m.surface && !p.fini && j.y < m.surface.y + j.r) { p.fini = true; evt(m, 'fin'); }
}

/** En bande, un compagnon prend la relève tant qu'il en reste un. */
function relever(m) {
  const { joueur: j, partie: p } = m;
  const b = m.betes.filter(b => b.membre && !b.fini).sort((a, b) => dist(a, j) - dist(b, j))[0];
  if (!b) return false;
  evt(m, 'releve', { x: j.x, y: j.y, c: j.corps.c1, reste: p.bande - 1 });
  b.fini = true; p.bande--;
  Object.assign(j, { x: b.x, y: b.y, vx: 0, vy: 0, dir: b.dir, pv: j.pvMax, protege: 2.5, tMal: 0, tCharge: 0, sonne: 0 });
  for (const o of m.betes) if (o.cible === j || o.cible === b) { o.cible = null; o.mode = 'balade'; o.repos = 2; }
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
  p.bande = p.social === 'bande' ? 1 : 0;
  p.ponte = { x: j.x + (p.ponte.x - j.x) * k, y: j.y + (p.ponte.y - j.y) * k };
  Object.assign(j, { ...p.ponte, vx: 0, vy: 0, dir: -Math.PI / 2, sonne: 0, tCharge: 0, tMal: 0, faim: 0, protege: 4 });
  majCorps(m);
  m.nuages = []; m.visee = null;
  m.betes = m.betes.filter(b => b.esp.humeur === 'gardien' || dist(b, j) > (b.esp.humeur === 'chasseur' ? 14 : 6) * m.U);
  m.betes = m.betes.filter(b => !b.membre);
  peupler(m, true); rassembler(m);
}
