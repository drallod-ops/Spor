// Les quatre régions de la terre ferme : habitants, coutumes et terrain. Sans affichage.

const borne = (v, a, b) => Math.max(a, Math.min(b, v));

export const REGIONS = {
  prairie: { nom: 'Grande Prairie', article: 'la Grande Prairie', clan: 'toupi', chef: 'grandtoupi', proies: ['gambadou', 'cornibou'], rodeur: 'rodouille', voleur: 'chipouille', garde: 'ronchonours', fruits: ['pomme', 'poire'], sol: ['fleurCadeau', 'fleurCadeau', 'noix'], devise: 'La plaine des cavalcades', coutume: 'Curieux et bavards. Refais leurs gestes : ils adorent ça.' },
  bois: { nom: 'Bois Murmure', article: 'le Bois Murmure', clan: 'lumignon', chef: 'merelanterne', proies: ['mousseron', 'fougerin'], rodeur: 'ombrechat', voleur: 'chapardeur', garde: 'vieuxchene', fruits: ['noix', 'prune'], sol: ['champignon', 'champignon', 'fleurCadeau'], devise: 'Reste près des lumières…', coutume: 'Très timides. Approche doucement et ne bouge plus quand ils te fixent.', cle: 'Reste immobile au milieu de trois Lumignons' },
  crocs: { nom: 'Crocs Rouges', article: 'les Crocs Rouges', clan: 'grognac', chef: 'grokhan', proies: ['bondille', 'trottelle'], rodeur: 'raptouille', voleur: 'vautrille', garde: 'rochebedaine', fruits: ['orange', 'prune'], sol: ['noix', 'viande', 'noix'], devise: 'Ne réveille pas les rochers !', coutume: 'Ils respectent la force. Un combat de face ne vexe personne ; un coup en traître, si.', cle: 'Gagne trois fois dans l’arène' },
  marais: { nom: 'Marais aux Échanges', article: 'le Marais aux Échanges', clan: 'troquin', chef: 'baronne', proies: ['flaquin', 'nenuphon'], rodeur: 'buchodile', voleur: 'pincemi', garde: 'tortillon', fruits: ['poire', 'orange'], sol: ['poisson', 'perle', 'poisson'], devise: 'De nénuphar en nénuphar', coutume: 'Marchands dans l’âme. Un cadeau reçu est un cadeau rendu.', cle: 'Offre une perle à la Baronne' },
};
export const ORDRE = Object.keys(REGIONS);
/** De quelle région on passe à quelle autre. */
export const PASSAGES = { prairie: ['bois', 'crocs', 'marais'], bois: ['prairie', 'crocs'], crocs: ['prairie', 'bois', 'marais'], marais: ['prairie', 'crocs'] };
export const NOMS_BANDE = ['Biscotte', 'Nouille', 'Patapouf', 'Zigzag', 'Mimolette', 'Plouf', 'Rikiki', 'Cachou', 'Moustique', 'Chaussette'];

export const CHOSES = {
  pomme: { nom: 'une pomme', veg: 3 }, poire: { nom: 'une poire', veg: 3 }, prune: { nom: 'une prune', veg: 3 }, orange: { nom: 'une orange', veg: 3 }, baies: { nom: 'des baies', veg: 3 }, noix: { nom: 'une noix', veg: 3 }, champignon: { nom: 'un champignon', veg: 3 },
  viande: { nom: 'un bout de viande', car: 4 }, gibier: { nom: 'du gibier', car: 9 }, poisson: { nom: 'un poisson', car: 5 },
  fleurCadeau: { nom: 'une fleur' }, perle: { nom: 'une perle' }, coquille: { nom: 'une coquille' },
};

/**
 * Nature de chaque espèce. prest = aplomb quand on se toise ; tempo = lenteur de ses gestes (plus grand = plus facile) ;
 * signes = ce qu'elle fait en face-à-face ; coups = attaques connues.
 */
const VERT = ['pomme', 'poire', 'prune', 'orange', 'baies', 'noix'], CARNE = ['viande', 'gibier', 'poisson'];
export const NATURE = {
  toupi: { nom: 'Toupi', pl: 'Toupis', region: 'prairie', role: 'clan', r: 0.86, vit: 4.7, pv: 10, dg: 1, prest: 0.9, tempo: 1, coups: ['haute', 'basse'], special: 'danse', aime: [...VERT, 'fleurCadeau'], deteste: ['viande', 'gibier'], noms: ['Plumette', 'Bécassin', 'Tutu', 'Picorette', 'Plumeau', 'Cocotte', 'Babille', 'Titi', 'Pipelette', 'Froufrou'] },
  grandtoupi: { nom: 'Grand Toupi', region: 'prairie', role: 'chef', r: 1.25, vit: 4.2, pv: 30, dg: 2, prest: 1.3, tempo: 0.95, coups: ['haute', 'basse', 'charge'], special: 'danse', aime: [...VERT, 'fleurCadeau'], deteste: ['viande', 'gibier'] },
  gambadou: { nom: 'Gambadou', pl: 'Gambadous', region: 'prairie', role: 'proie', r: 0.9, vit: 5.6, pv: 2, dg: 1, prest: 0.5, tempo: 1.1, coups: ['basse'], gibier: 5, aime: VERT },
  cornibou: { nom: 'Cornibou', pl: 'Cornibous', region: 'prairie', role: 'proie', cornu: true, r: 1.3, vit: 4.5, pv: 7, dg: 1, prest: 1, tempo: 1, coups: ['charge'], gibier: 9, aime: VERT },
  rodouille: { nom: 'Rôdouille', pl: 'Rôdouilles', f: true, region: 'prairie', role: 'chasseur', r: 1.02, vit: 5.2, pv: 10, dg: 2, prest: 0.95, tempo: 1.05, coups: ['haute', 'basse'], aime: CARNE },
  chipouille: { nom: 'Chipouille', pl: 'Chipouilles', f: true, region: 'prairie', role: 'voleur', r: 0.72, vit: 6, pv: 1, dg: 1, prest: 0.4, tempo: 1, coups: ['basse'] },
  ronchonours: { nom: 'Ronchonours', pl: 'Ronchonours', region: 'prairie', role: 'garde', r: 1.65, vit: 4.6, pv: 13, dg: 2, prest: 1.35, tempo: 1.05, coups: ['haute', 'charge'], aime: ['baies', 'poisson', 'pomme', 'noix'] },

  lumignon: { nom: 'Lumignon', pl: 'Lumignons', region: 'bois', role: 'clan', timide: true, r: 0.82, vit: 5, pv: 9, dg: 1, prest: 0.65, tempo: 1.15, coups: ['basse'], special: 'regard', aime: ['champignon', 'noix', 'fleurCadeau', 'baies', 'prune'], deteste: ['viande', 'gibier'], noms: ['Luciole', 'Veilleuse', 'Mèche', 'Chandelle', 'Lampion', 'Quinquet', 'Loupiote', 'Brindille', 'Étincelle', 'Chut'] },
  merelanterne: { nom: 'Mère-Lanterne', f: true, region: 'bois', role: 'chef', timide: true, r: 1.3, vit: 4, pv: 28, dg: 2, prest: 1.2, tempo: 1.1, coups: ['haute', 'basse'], special: 'regard', aime: ['champignon', 'noix', 'fleurCadeau', 'baies', 'prune'], deteste: ['viande', 'gibier'] },
  mousseron: { nom: 'Mousseron', pl: 'Mousserons', region: 'bois', role: 'proie', r: 0.72, vit: 5.2, pv: 2, dg: 1, prest: 0.45, tempo: 1.1, coups: ['basse'], gibier: 4, aime: VERT },
  fougerin: { nom: 'Fougerin', pl: 'Fougerins', region: 'bois', role: 'proie', cornu: true, r: 1.2, vit: 5.2, pv: 7, dg: 1, prest: 1, tempo: 1, coups: ['charge', 'haute'], gibier: 8, aime: VERT },
  ombrechat: { nom: 'Ombrechat', pl: 'Ombrechats', region: 'bois', role: 'chasseur', furtif: true, r: 1.05, vit: 5.4, pv: 10, dg: 2, prest: 1.05, tempo: 0.95, coups: ['haute', 'basse', 'charge'], aime: CARNE },
  chapardeur: { nom: 'Chapardeur', pl: 'Chapardeurs', region: 'bois', role: 'voleur', r: 0.72, vit: 6, pv: 1, dg: 1, prest: 0.4, tempo: 1, coups: ['haute'] },
  vieuxchene: { nom: 'Vieux-Chêne', pl: 'Vieux-Chênes', region: 'bois', role: 'garde', r: 1.75, vit: 4.4, pv: 15, dg: 2, prest: 1.5, tempo: 1.1, coups: ['haute', 'charge'], aime: ['noix', 'champignon', 'baies', 'fleurCadeau'] },

  grognac: { nom: 'Grognac', pl: 'Grognacs', region: 'crocs', role: 'clan', fier: true, r: 1.05, vit: 4.8, pv: 14, dg: 1, prest: 1.15, tempo: 0.9, coups: ['haute', 'basse', 'charge'], special: 'defi', aime: ['gibier', 'viande', 'poisson', 'noix'], deteste: ['fleurCadeau'], noms: ['Castagne', 'Gros-Groin', 'Patatras', 'Ronfle', 'Broussaille', 'Baston', 'Marmite', 'Cogne-Dur', 'Tornade', 'Bourrasque'] },
  grokhan: { nom: 'Grokhan', region: 'crocs', role: 'chef', fier: true, r: 1.5, vit: 4.6, pv: 38, dg: 3, prest: 1.65, tempo: 0.88, coups: ['haute', 'basse', 'charge'], special: 'defi', aime: ['gibier', 'viande', 'poisson', 'noix'], deteste: ['fleurCadeau'] },
  bondille: { nom: 'Bondille', pl: 'Bondilles', f: true, region: 'crocs', role: 'proie', r: 0.88, vit: 5.8, pv: 2, dg: 1, prest: 0.5, tempo: 1.05, coups: ['basse'], gibier: 5, aime: VERT },
  trottelle: { nom: 'Trottelle', pl: 'Trottelles', f: true, region: 'crocs', role: 'proie', cornu: true, r: 1.15, vit: 5, pv: 8, dg: 2, prest: 1.1, tempo: 0.95, coups: ['charge', 'basse'], gibier: 10, aime: VERT },
  raptouille: { nom: 'Raptouille', pl: 'Raptouilles', f: true, region: 'crocs', role: 'chasseur', r: 1.1, vit: 5.6, pv: 11, dg: 2, prest: 1.2, tempo: 0.88, coups: ['haute', 'basse', 'charge'], aime: CARNE },
  vautrille: { nom: 'Vautrille', pl: 'Vautrilles', f: true, region: 'crocs', role: 'voleur', r: 0.8, vit: 6, pv: 1, dg: 1, prest: 0.4, tempo: 1, coups: ['haute'] },
  rochebedaine: { nom: 'Rochebedaine', pl: 'Rochebedaines', f: true, region: 'crocs', role: 'garde', r: 1.8, vit: 4.2, pv: 17, dg: 3, prest: 1.6, tempo: 1.05, coups: ['charge', 'haute'], aime: ['orange', 'noix', 'prune'] },

  troquin: { nom: 'Troquin', pl: 'Troquins', region: 'marais', role: 'clan', marchand: true, r: 0.9, vit: 4.6, pv: 11, dg: 1, prest: 0.95, tempo: 1, coups: ['basse', 'charge'], special: 'offre', aime: ['perle', 'coquille', 'poisson', 'orange', 'poire', 'gibier', 'noix', 'pomme', 'fleurCadeau'], deteste: [], noms: ['Ristourne', 'Pépite', 'Tirelire', 'Rabais', 'Combien', 'Pourboire', 'Piécette', 'Négoce', 'Bric-à-Brac', 'Remise'] },
  baronne: { nom: 'Baronne Troc', f: true, region: 'marais', role: 'chef', marchand: true, r: 1.35, vit: 4, pv: 32, dg: 2, prest: 1.35, tempo: 0.95, coups: ['haute', 'basse', 'charge'], special: 'offre', aime: ['perle', 'coquille', 'poisson', 'gibier'], deteste: [] },
  flaquin: { nom: 'Flaquin', pl: 'Flaquins', region: 'marais', role: 'proie', r: 0.85, vit: 5.2, pv: 2, dg: 1, prest: 0.5, tempo: 1.1, coups: ['basse'], gibier: 5, aime: VERT },
  nenuphon: { nom: 'Nénuphon', pl: 'Nénuphons', region: 'marais', role: 'proie', cornu: true, r: 1.45, vit: 3.9, pv: 10, dg: 2, prest: 1.15, tempo: 1.1, coups: ['charge'], gibier: 11, aime: VERT },
  buchodile: { nom: 'Bûchodile', pl: 'Bûchodiles', region: 'marais', role: 'chasseur', furtif: true, r: 1.3, vit: 5, pv: 12, dg: 3, prest: 1.25, tempo: 1, coups: ['basse', 'charge'], aime: CARNE },
  pincemi: { nom: 'Pincemi', pl: 'Pincemis', region: 'marais', role: 'voleur', r: 0.7, vit: 6, pv: 1, dg: 1, prest: 0.4, tempo: 1, coups: ['basse'] },
  tortillon: { nom: 'Tortillon', pl: 'Tortillons', region: 'marais', role: 'garde', r: 1.75, vit: 4, pv: 17, dg: 2, prest: 1.5, tempo: 1.15, coups: ['charge', 'basse'], aime: ['orange', 'poire', 'poisson'] },

  commere: { nom: 'La Commère', f: true, role: 'commere', r: 0.98, vit: 5, pv: 9, dg: 1, prest: 9, tempo: 1, coups: ['haute'], aime: ['poisson', 'perle', 'coquille', 'fleurCadeau', 'noix'] },
};
export const un = e => `${NATURE[e].f ? 'une' : 'un'} ${NATURE[e].nom}`;
export const clanDe = e => { const n = NATURE[e]; return n?.role === 'chef' ? REGIONS[n.region].clan : e; };

// Qui aime qui : 1 = les siens, positif = ils se rendent visite et se défendent, négatif = « bien fait ! »
const LIENS = { 'grognac|toupi': -0.6, 'lumignon|troquin': -0.6, 'toupi|troquin': 0.5, 'lumignon|toupi': 0.35, 'grognac|troquin': 0.2, 'grognac|lumignon': 0.1 };
export function affinite(a, b) {
  a = clanDe(a); b = clanDe(b);
  if (a === b) return 1;
  const A = NATURE[a], B = NATURE[b]; if (!A || !B) return 0;
  if (A.role === 'clan' && B.role === 'clan') return LIENS[[a, b].sort().join('|')] ?? 0;
  if (B.role === 'chasseur') return -0.7;
  if (B.role === 'voleur') return -0.4;
  if (A.role === 'chasseur' || A.role === 'voleur') return 0;
  if (B.role === 'proie') return A.region !== B.region ? 0 : { toupi: 0.22, lumignon: 0.35, grognac: 0, troquin: 0.1 }[a] ?? 0.45; // les bergers tiennent à leurs voisins
  return B.role === 'garde' ? 0.2 : 0.1;
}

// ───────────── Terrain ─────────────

export const L = 130, H = 80;
const PLANS = {
  prairie: {
    village: { x: 98, y: 38, r: 9 }, carrefour: { x: 70, y: 45 }, taniere: { x: 21, y: 43 }, arrivee: { x: 15, y: 43 },
    eaux: [{ x: -14, y: 40, a: 26, b: 74 }, { x: 60, y: 27, a: 10, b: 4.6 }, { x: 34, y: 67, a: 8, b: 3.8 }, { x: 104, y: 64, a: 9, b: 4 }],
    chemins: [{ pts: [[15, 44], [30, 48], [50, 46], [70, 45], [84, 42], [98, 39], [112, 41], [130, 41]], w: 2 }, { pts: [[70, 45], [75, 58], [86, 68], [104, 73], [130, 71]], w: 1.6 }, { pts: [[70, 45], [74, 34], [84, 20], [100, 12], [114, 9], [130, 9]], w: 1.6 }],
    passages: [{ vers: 'bois', x: 126.5, y: 9 }, { vers: 'crocs', x: 126.5, y: 41 }, { vers: 'marais', x: 126.5, y: 71 }],
    hautes: [[28, 37, 3.8], [41, 55, 4.4], [56, 38, 3.6], [84, 31, 3.8], [110, 50, 4.2], [48, 24, 3.6], [68, 60, 4], [92, 55, 3.4]],
    geants: [[46, 14], [58, 68], [114, 23]], geant: 'geant', kGeant: 1, troupeaux: [['gambadou', 42, 40], ['cornibou', 64, 55], ['gambadou', 90, 62], ['cornibou', 78, 15]],
    boises: ['arbre1', 'arbre1', 'arbre2', 'arbre3'], petits: ['rocher1', 'rocher2', 'souche', 'buisson1'], fruitiers: ['arbre1', 'arbre3'], buissons: ['buisson1', 'buisson2'], nb: 84, part: 0.46,
    reliefs: [['butte', 36, 28, 1], ['butte', 57, 12, 1.15], ['butte', 83, 50, 0.9], ['butte', 51, 60, 1], ['butte', 93, 68, 0.95], ['butte', 98, 24.5, 1.1], ['butte', 27, 13, 1.1], ['butte', 116, 56, 1]],
    maisons: [['maison1', -4.6, -5.4, 1], ['maison1', 4.4, -5.8, 1], ['maison2', -8, -2.2, 1], ['maison2', 8, -2.8, 1], ['totem', 0, -4.2, 1.1]],
  },
  bois: {
    village: { x: 94, y: 34, r: 9 }, carrefour: { x: 24, y: 42 }, taniere: { x: 33, y: 50 }, arrivee: { x: 20, y: 44 },
    eaux: [{ x: 52, y: 24, a: 9, b: 4.2 }, { x: 96, y: 62, a: 10, b: 4.6 }, { x: 22, y: 64, a: 7, b: 3.6 }, { x: 118, y: 18, a: 6, b: 3.2 }],
    chemins: [{ pts: [[0, 40], [8, 40], [24, 42], [42, 45], [60, 42], [76, 37], [94, 35]], w: 1.8 }, { pts: [[60, 42], [66, 56], [80, 69], [82, 71], [82, 80]], w: 1.4 }, { pts: [[42, 45], [38, 30], [46, 12]], w: 1.4 }],
    passages: [{ vers: 'prairie', x: 3.5, y: 40 }, { vers: 'crocs', x: 82, y: 76.5 }],
    hautes: [[36, 38, 3.8], [50, 55, 4.2], [70, 30, 4], [82, 48, 3.8], [108, 44, 3.8], [30, 22, 3.6], [64, 68, 4], [112, 30, 3.4]],
    geants: [[46, 66], [70, 12], [118, 54]], geant: 'champi1', kGeant: 2.1, troupeaux: [['mousseron', 44, 36], ['fougerin', 60, 58], ['mousseron', 82, 60], ['fougerin', 34, 14]],
    boises: ['arbre1', 'arbre1', 'arbre2', 'arbre3', 'champi1', 'champi2'], petits: ['rocher1', 'rocher2', 'souche', 'champi2', 'buisson1', 'champi3'], fruitiers: ['arbre2', 'arbre3'], buissons: ['champi3', 'champi3', 'buisson2'], nb: 235, part: 0.6,
    reliefs: [['racine', 38.6, 31.5, 1.15], ['racine', 44, 16, 1.1], ['racine', 66.4, 56.5, 1.15], ['racine', 82, 72.5, 1.2]],
    maisons: [['maison1', -4.8, -5.4, 1], ['maison1', 4.6, -5.8, 0.95], ['maison2', -8.2, -2, 1], ['maison2', 8.2, -2.6, 1], ['maison2', 0.2, -7.2, 0.9], ['totem', -1.6, -3.8, 1], ['totem', 10, 2, 1]],
  },
  crocs: {
    village: { x: 92, y: 42, r: 10 }, carrefour: { x: 22, y: 50 }, taniere: { x: 31, y: 59 }, arrivee: { x: 18, y: 51 }, arene: { x: 111, y: 47, r: 5.5 },
    eaux: [{ x: 66, y: 66, a: 10, b: 3.8 }, { x: 112, y: 18, a: 7, b: 3 }, { x: 36, y: 16, a: 6, b: 2.8 }],
    chemins: [{ pts: [[0, 50], [8, 50], [22, 50], [44, 48], [64, 46], [78, 44], [92, 43], [111, 47]], w: 2.2 }, { pts: [[44, 48], [50, 32], [66, 18], [84, 12], [86, 9], [86, 0]], w: 1.6 }, { pts: [[64, 46], [72, 58], [88, 69], [89.6, 71], [89.6, 80]], w: 1.6 }],
    passages: [{ vers: 'prairie', x: 3.5, y: 50 }, { vers: 'bois', x: 86, y: 3.5 }, { vers: 'marais', x: 89.6, y: 76.5 }],
    hautes: [[36, 40, 3.6], [54, 57, 4], [72, 34, 3.8], [84, 60, 3.6], [102, 30, 3.6], [24, 30, 3.4], [48, 24, 3.4]],
    geants: [[56, 20], [44, 68], [116, 68]], geant: 'arbre3', kGeant: 1.9, troupeaux: [['bondille', 42, 36], ['trottelle', 62, 56], ['bondille', 86, 22], ['trottelle', 30, 34]],
    boises: ['arbre1', 'arbre2', 'arbre2', 'arbre3', 'arbre3'], petits: ['rocher1', 'rocher2', 'rocher2', 'buisson2', 'buisson1', 'souche'], fruitiers: ['arbre3'], buissons: ['buisson1'], nb: 96, part: 0.4,
    reliefs: [['falaise', 10, 42.5, 1], ['falaise', 18.4, 41.6, 1.1], ['falaise', 57, 37, 1], ['falaise', 65, 38, 1.05], ['falaise', 84, 28.5, 1.05], ['falaise', 93, 27, 1.15], ['falaise', 107.6, 38, 1], ['falaise', 116.4, 38.6, 1.1], ['falaise', 35, 25.5, 1], ['falaise', 74, 23.5, 0.95], ['falaise', 98.6, 57, 0.95], ['falaise', 107.4, 58.4, 1.05], ['falaise', 27, 71, 1], ['falaise', 57.5, 74, 1.05], ['falaise', 72.6, 73, 0.95], ['falaise', 104, 73.5, 1.1], ['falaise', 121.6, 25.6, 1.1], ['falaise', 5.6, 24, 1.1], ['falaise', 12.6, 9.6, 1.1], ['falaise', 24.6, 7.4, 1], ['falaise', 47, 6.4, 1.1], ['falaise', 61, 6.8, 1], ['falaise', 70, 6, 1.1], ['falaise', 100, 7, 1.1], ['falaise', 110, 6.4, 1], ['falaise', 121, 9.4, 1.1]],
    maisons: [['maison1', -5, -6, 1], ['maison1', 5, -6.4, 1], ['maison1', 0.4, -8.4, 0.95], ['maison2', -9, -1.6, 1], ['totem', 9.4, -3.4, 1.1], ['feu', -0.4, -2.6, 1.1]], arches: [[57, 45.5], [79, 27]],
  },
  marais: {
    village: { x: 96, y: 40, r: 9.5 }, carrefour: { x: 22, y: 44 }, taniere: { x: 30, y: 34 }, arrivee: { x: 18, y: 45 },
    eaux: [{ x: 42, y: 24, a: 11, b: 5 }, { x: 62, y: 60, a: 13, b: 5.4 }, { x: 28, y: 66, a: 9, b: 4.4 }, { x: 80, y: 18, a: 10, b: 4.4 }, { x: 108, y: 64, a: 11, b: 5 }, { x: 120, y: 26, a: 6, b: 4 }, { x: 60, y: 36, a: 5, b: 2.4 },
      { x: 51, y: 28, a: 9, b: 4.2 }, { x: 76, y: 63, a: 9, b: 4.2 }, { x: 12, y: 25, a: 8, b: 5 }, { x: 10, y: 61, a: 8, b: 5.4 }, { x: 62, y: 74.5, a: 13, b: 3.8 }, { x: 101, y: 74, a: 12, b: 4 }, { x: 60, y: 6, a: 15, b: 3.6 }, { x: 118, y: 12, a: 7.5, b: 5 }, { x: 121, y: 58, a: 7, b: 6 }, { x: 70, y: 21, a: 7, b: 4 }],
    chemins: [{ pts: [[0, 44], [8, 44], [22, 44], [42, 46], [62, 47], [80, 43], [96, 41]], w: 1.9 }, { pts: [[42, 46], [44, 58], [40, 74]], w: 1.4 }, { pts: [[80, 43], [92, 26], [104, 12], [105, 9], [105, 0]], w: 1.4 }],
    passages: [{ vers: 'prairie', x: 3.5, y: 44 }, { vers: 'crocs', x: 105, y: 3.5 }],
    hautes: [[34, 40, 3.8], [52, 50, 3.8], [72, 32, 4], [84, 56, 4], [108, 48, 3.6], [24, 24, 3.6], [44, 68, 3.6], [60, 14, 3.8]],
    geants: [[26, 14], [84, 70], [118, 46]], geant: 'arbre2', kGeant: 1.75, troupeaux: [['flaquin', 46, 38], ['nenuphon', 74, 50], ['flaquin', 92, 58], ['nenuphon', 56, 22]],
    boises: ['arbre1', 'arbre2', 'arbre3', 'arbre2'], petits: ['rocher1', 'rocher2', 'souche', 'buisson1', 'buisson2', 'roseaux'], fruitiers: ['arbre1', 'arbre2', 'arbre3'], buissons: ['buisson1', 'buisson2'], nb: 120, part: 0.5,
    maisons: [['maison1', -5.6, -5.6, 1], ['maison1', 0, -6.6, 1], ['maison1', 5.6, -5.6, 1], ['maison2', -9, -1.6, 1], ['maison2', 9, -1.8, 1], ['totem', -2.8, -3.6, 1]],
  },
};
const SOLIDE = { geant: 1.2, arbre1: 0.55, arbre2: 0.55, arbre3: 0.5, maison1: 1.7, maison2: 1.2, totem: 0.4, rocher1: 1.1, rocher2: 0.7, souche: 0.6, champi1: 0.45, champi2: 0.4 };
const LARGES = { butte: [-2.9, -1, 1, 2.9], falaise: [-2.3, 0, 2.3], racine: [-1.7, 1.7] }; // ce qui barre la route sur toute sa largeur, ou seulement par ses deux pieds
const SOLIDE_CROCS = { arbre1: 1.6, arbre2: 1.3, arbre3: 0.5, maison1: 1.6, maison2: 0.9, totem: 0.5, rocher1: 1.15, rocher2: 0.7, souche: 0.9, buisson1: 0.45, feu: 0.7 };

const versSegment = (x, y, pts) => { let m = 99; for (let i = 1; i < pts.length; i++) { const [a, b] = pts[i - 1], [p, q] = pts[i], k = borne(((x - a) * (p - a) + (y - b) * (q - b)) / ((p - a) ** 2 + (q - b) ** 2), 0, 1); m = Math.min(m, Math.hypot(x - a - k * (p - a), y - b - k * (q - b))); } return m; };

/** Le terrain vient de la graine : on retrouve la même région à chaque visite. */
export function creerTerrain(region, graine) {
  const C = PLANS[region]; let g = (graine % 2147480000) + 1 + ORDRE.indexOf(region) * 977;
  const hasard = () => ((g = (g * 48271) % 2147483647) / 2147483647), entre = (a, b) => a + hasard() * (b - a), choix = l => l[Math.floor(hasard() * l.length)];
  const T = { region, L, H, village: C.village, carrefour: { ...C.carrefour, r: 3.4 }, taniere: C.taniere, arrivee: C.arrivee, arene: C.arene ?? null, chemins: C.chemins, eaux: C.eaux, hautes: C.hautes.map(([x, y, r]) => ({ x, y, r })), troupeaux: C.troupeaux, passages: C.passages.map(p => { const dx = p.x < 9 ? 1 : p.x > L - 9 ? -1 : 0, dy = dx ? 0 : p.y < 9 ? 1 : -1; return { ...p, dx, dy, ax: p.x + dx * 4.5, ay: p.y + dy * 4.5 }; }), decor: [], arbres: [], buissons: [], solides: [] };
  T.places = [{ x: C.village.x, y: C.village.y, r: C.village.r * 0.86 }, { x: C.carrefour.x, y: C.carrefour.y, r: 3.2 }, ...(C.arene ? [C.arene] : [])];
  T.sol = (x, y) => {
    let e = 9; for (const o of T.eaux) e = Math.min(e, Math.hypot((x - o.x) / o.a, (y - o.y) / o.b));
    if (e < 1) return 'eau'; if (e < 1.16) return 'rive';
    if (T.places.some(p => Math.hypot(x - p.x, (y - p.y) / 0.72) < p.r) || T.chemins.some(c => versSegment(x, y, c.pts) < c.w / 2 + 0.3)) return 'chemin';
    return T.hautes.some(z => Math.hypot(x - z.x, (y - z.y) / 0.8) < z.r) ? 'haute' : 'herbe';
  };
  const pose = (t, x, y, k = 1, plus = {}) => { const e = { t, x, y, k, m: hasard() < 0.5 ? -1 : 1, ...plus }; T.decor.push(e); return e; };
  const loinDe = (x, y, d) => T.decor.every(q => Math.abs(q.x - x) > d + (q.gros ?? 0) || Math.hypot(q.x - x, q.y - y) > d + (q.gros ?? 0));
  // Vu d'ici, un grand arbre au sud d'un chemin cacherait ceux qui y marchent
  const masque = (x, y) => T.chemins.some(c => versSegment(x, y - 3.6, c.pts) < 2.9);
  const lieux = [C.village, C.carrefour, C.taniere, C.arrivee, C.arene, ...T.passages, ...T.passages.map(p => ({ x: p.ax, y: p.ay }))].filter(Boolean), calme = (x, y, d) => lieux.every(p => Math.hypot(x - p.x, y - p.y) > (p.r ?? 2.5) + d);
  const cache = (x, y) => lieux.some(p => Math.abs(x - p.x) < (p.r ?? 2.5) + 1.5 && y > p.y && y - p.y < (p.r ?? 2.5) + 5); // un arbre ici boucherait la vue

  for (const [t, dx, dy, k] of C.maisons) pose(t, C.village.x + dx, C.village.y + dy, k, { m: 1 });
  for (const [x, y] of C.arches ?? []) { pose('arche', x, y, 1, { m: 1, gros: 3 }); T.solides.push({ x: x - 2.7, y, r: 1 }, { x: x + 2.7, y, r: 1 }); }
  for (const [t, x, y, k] of C.reliefs ?? []) { pose(t, x, y, k, { m: t === 'racine' || hasard() < 0.5 ? 1 : -1, gros: t === 'racine' ? 1 : 3.6 }); for (const dx of LARGES[t]) T.solides.push({ x: x + dx * k, y: y - (t === 'racine' ? 0.1 : 0.9 * k), r: { butte: 1.15, falaise: 1.45, racine: 0.4 }[t] * k }); }
  // Au bout de chaque chemin : un écriteau, et déjà un peu du pays d'à côté
  for (const q of T.passages) { const [ux, uy] = q.dx ? [0, 1] : [1, 0]; q.px = q.ax + ux * 2.6 - q.dx * 0.6; q.py = q.ay - uy * 2.4 - q.dy * 0.6; pose('ecriteau', q.px, q.py, 1, { m: q.dx > 0 ? -1 : 1 }); for (const [s, k] of [[-1, 1], [1, 0.72]]) pose(`seuil-${q.vers}`, q.x + ux * 4.6 * s, q.y + uy * 4.4 * s, k); }
  for (const [x, y] of C.geants) { const X = x + entre(-3, 3), Y = y + entre(-2, 2); T.arbres.push({ x: X, y: Y, geant: true, n: 8, max: 8, t: 0, r: 1.5, e: pose(C.geant, X, Y, C.kGeant, { gros: 4 }) }); T.hautes.push({ x: X - 6.5, y: Y + 2.5, r: 3 }); }
  // Bosquets, puis petites choses éparses
  for (let i = 0, n = 0; i < 160 && n < C.nb * C.part; i++) {
    const cx = entre(4, L - 4), cy = entre(3, H - 3);
    for (let j = 0; j < 6; j++) { const x = borne(cx + entre(-6, 6), 2, L - 2), y = borne(cy + entre(-4, 4), 1.5, H - 1.5); if (T.sol(x, y) === 'herbe' && calme(x, y, 1.6) && !cache(x, y) && !masque(x, y) && loinDe(x, y, 2.7)) { const t = choix(C.boises), e = pose(t, x, y, 0.82 + hasard() * 0.42); n++; if (C.fruitiers.includes(t) && hasard() < (region === 'bois' ? 0.45 : 0.75)) T.arbres.push({ x, y, geant: false, n: 3, max: 3, t: 0, r: 0.8, e }); } }
  }
  for (let i = 0, n = 0; i < 900 && n < C.nb * (1 - C.part); i++) { const x = entre(3, L - 3), y = entre(2, H - 2); if (T.sol(x, y) === 'herbe' && calme(x, y, 0.6) && loinDe(x, y, 1.9)) { pose(choix(C.petits), x, y, 0.8 + hasard() * 0.4); n++; } }
  for (let i = 0, n = 0; i < 700 && n < 34; i++) { const x = entre(14, L - 5), y = entre(4, H - 4); if (T.sol(x, y) === 'herbe' && calme(x, y, 1) && loinDe(x, y, 2.2) && T.buissons.every(b => Math.hypot(b.x - x, b.y - y) > 6.5)) { T.buissons.push({ x, y, r: 0.9, n: 5, max: 5, t: 0, e: pose(choix(C.buissons), x, y, 1.05) }); n++; } }
  if (region === 'marais') for (const e of T.eaux) for (let i = 0; i < Math.max(7, e.a * e.b * 0.23); i++) { const a = hasard() * 6.283, q = Math.sqrt(hasard()) * 0.82, x = e.x + Math.cos(a) * e.a * q, y = e.y + Math.sin(a) * e.b * q; if (x > 2 && x < L - 2 && y > 2 && y < H - 2 && T.decor.every(o => !o.plat || Math.hypot(o.x - x, (o.y - y) * 1.6) > 2)) pose(`nenu${1 + Math.floor(hasard() * 3)}`, x, y, 1 + hasard() * 0.45, { plat: true }); }
  if (region === 'marais') for (const [x, y] of [[54, 55.6], [101, 60]]) pose('racine', x, y, 1.1, { m: 1 });
  const S = region === 'crocs' ? SOLIDE_CROCS : SOLIDE;
  for (const a of [...T.arbres, ...T.buissons]) a.e.a = a; // le dessin sait combien de fruits il reste
  for (const e of T.decor) { const r = (e.gros === 4 ? 1.1 : (S[e.t] ?? 0) * (e.k ** 0.7)); if (r) T.solides.push({ x: e.x, y: e.y, r }); }
  // Ce qui fait la règle de chaque région : lumières du bois, falaises des Crocs, eau et nénuphars du marais
  const R = { champi1: 3.2, champi2: 2.4, maison1: 4.5, maison2: 3.8, totem: 4.4 };
  T.lumieres = region === 'bois' ? T.decor.filter(e => R[e.t]).map(e => ({ x: e.x, y: e.y + 0.4, r: R[e.t] * e.k })) : [];
  T.falaises = region === 'crocs' ? T.decor.filter(e => ['arche', 'falaise'].includes(e.t)).map(e => ({ x: e.x, y: e.y, r: 3 * e.k })) : null;
  T.nage = region === 'marais'; T.feuilles = T.nage ? T.decor.filter(e => e.t.startsWith('nenu')).map(e => ({ x: e.x, y: e.y, r: 0.95 * e.k })) : null; // un nénuphar porte une bête
  T.decor.sort((a, b) => a.y - b.y);
  return T;
}
