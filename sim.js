// Règles du jeu, sans affichage : testables dans Node (voir test.mjs).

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
  epine:      { nom: 'Épine',       genre: 'Défense',   cout: 30, a: 0.95, txt: 'Pique ce qui la touche' },
  carapace:   { nom: 'Carapace',    genre: 'Défense',   cout: 40, a: 1.57, txt: '+1 cœur, protège son côté, ralentit' },
  poison:     { nom: 'Pouêt-pouêt', genre: 'Défense',   cout: 50, a: 2.6,  txt: 'Nuage puant si on te poursuit' },
  electrique: { nom: 'Zapette',     genre: 'Défense',   cout: 60, a: 0.95, txt: 'Bouton Zap : assomme autour de toi' },
};
export const DE_BASE = ['ventouse', 'machoires', 'petitsyeux', 'flagelle'];
const estBouche = id => PIECES[id].genre === 'Bouches';
export const estOeil = id => PIECES[id].genre === 'Yeux';

export const NIVEAUX = ['Poussière', 'Virgule', 'Haricot', 'Patate', 'Gros morceau'];
export const SEUILS = [35, 90, 160, 230, 300];
export const MOTIFS = ['uni', 'pois', 'rayures', 'taches', 'masque'];
export const places = niveau => 3 + niveau;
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

export function stats(corps) {
  const n = (id, max = 9) => Math.min(max, corps.pieces.filter(p => p.id === id).length);
  return {
    plantes: n('ventouse') + n('trompe') > 0,
    viande: n('machoires') + n('trompe') > 0,
    morsure: n('machoires') ? 1 : n('trompe') ? 0.6 : 0,
    vitesse: (1 + 0.14 * n('flagelle', 3) + 0.04 * n('cils', 3)) * (1 - 0.07 * n('carapace', 4)),
    accel: 1 + 0.5 * n('cils', 3),
    bond: 1 + 0.3 * n('propulseur', 2),
    recharge: 1.8 * (1 - 0.28 * n('propulseur', 2)),
    pvMax: 5 + n('carapace', 3),
    vue: n('grandsyeux') ? 1.28 : n('tiges') ? 1.12 : n('petitsyeux') ? 1 : 0.72,
    epines: n('epine'), poison: n('poison') > 0, electrique: n('electrique', 3), alerte: n('tiges') > 0,
  };
}

const P = (id, a = PIECES[id].a, r = 0.55) => ({ id, a, r });
const corps = (c1, c2, motif, forme, ...pieces) => ({ c1, c2, motif, forme, pieces });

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
  { nom: 'Dent-Douce', palier: 6, humeur: 'chasseur', vit: 3.7, pv: 7, corps: corps('#7c6cf2', '#ffb35c', 'pois', [1.3, 1.15, 0.95, 0.9, 1.2], P('machoires'), P('grandsyeux', 0.75), P('flagelle', 2.8), P('propulseur', 2.2)) },
  { nom: 'Placide', palier: 6, humeur: 'paisible', vit: 2.2, pv: 9, corps: corps('#9fd4ff', '#ffffff', 'taches', [1.15, 1.1, 1, 1, 1.2], P('ventouse'), P('petitsyeux', 0.8), P('flagelle', 2.8)) },
  { nom: 'Titanouille', palier: 7, humeur: 'chasseur', vit: 3.5, pv: 10, corps: corps('#e8505b', '#2b1a4f', 'rayures', [1.25, 1.25, 1.05, 0.95, 1.1], P('machoires'), P('petitsyeux', 0.7), P('grandsyeux', 1.2), P('flagelle', 2.7), P('epine', 1.7), P('epine', 2.2)) },
];

export function nouvellePartie(nom, regime) {
  return {
    v: 1, nom,
    corps: corps(regime === 'viande' ? '#ff8f6b' : '#6fd6a8', regime === 'viande' ? '#c43d5e' : '#2b8f8a', 'pois', [1.15, 1, 0.92, 0.95, 1.1],
      P(regime === 'viande' ? 'machoires' : 'ventouse'), P('petitsyeux'), P('flagelle')),
    adn: 0, niveau: 1, croissance: 0, debloque: [...DE_BASE],
    style: { chasseur: 0, paisible: 0, malin: 0 }, tues: {}, morts: 0, temps: 0,
    perdue: null, nid: { x: 0, y: 0 }, pret: false, fini: false, vus: [],
  };
}

// Une sauvegarde peut venir d'un fichier importé : on ne garde que ce qui est connu et borné.
export function valider(d) {
  if (!d || typeof d !== 'object' || d.v !== 1 || !d.corps || !Array.isArray(d.corps.pieces)) return null;
  const nb = (v, a, b, defaut = a) => (Number.isFinite(v) ? borne(v, a, b) : defaut);
  const coul = (c, defaut) => (/^#[0-9a-f]{6}$/i.test(c) ? c : defaut);
  const piece = p => (p && typeof p.id === 'string' && Object.hasOwn(PIECES, p.id)
    ? { id: p.id, a: nb(p.a, 0, Math.PI), r: nb(p.r, 0.2, 0.85, 0.55) } : null);
  const niveau = Math.round(nb(d.niveau, 1, 5));
  const pieces = d.corps.pieces.map(piece).filter(Boolean).slice(0, places(niveau));
  if (!pieces.some(p => estBouche(p.id))) pieces.splice(0, pieces.length >= places(niveau) ? 1 : 0, P('ventouse'));
  const perdue = d.perdue && piece(d.perdue.piece);
  const point = o => ({ x: nb(o?.x, -1e7, 1e7, 0), y: nb(o?.y, -1e7, 1e7, 0) });
  const forme = Array.isArray(d.corps.forme) ? d.corps.forme : [];
  return {
    v: 1, nom: (typeof d.nom === 'string' && d.nom.trim().slice(0, 14)) || 'Blobi',
    corps: {
      c1: coul(d.corps.c1, '#6fd6a8'), c2: coul(d.corps.c2, '#2b8f8a'),
      motif: MOTIFS.includes(d.corps.motif) ? d.corps.motif : 'uni',
      forme: [0, 1, 2, 3, 4].map(i => nb(forme[i], 0.7, 1.4, 1)), pieces,
    },
    adn: Math.round(nb(d.adn, 0, 9999)), niveau, croissance: nb(d.croissance, 0, SEUILS[niveau - 1]),
    debloque: Object.keys(PIECES).filter(id => DE_BASE.includes(id) || (Array.isArray(d.debloque) && d.debloque.includes(id))),
    style: { chasseur: nb(d.style?.chasseur, 0, 1e6), paisible: nb(d.style?.paisible, 0, 1e6), malin: nb(d.style?.malin, 0, 1e6) },
    tues: Object.fromEntries(ESPECES.map(e => [e.nom, nb(d.tues?.[e.nom], 0, 1e6)]).filter(([, n]) => n)),
    morts: nb(d.morts, 0, 1e6), temps: nb(d.temps, 0, 1e9),
    perdue: perdue ? { piece: perdue, ...point(d.perdue) } : null, nid: point(d.nid),
    pret: d.pret === true && niveau === 5, fini: d.fini === true && niveau === 5,
    vus: Array.isArray(d.vus) ? d.vus.filter(v => typeof v === 'string').slice(0, 40) : [],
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
  corps: c, x, y, vx: 0, vy: 0, dir: -Math.PI / 2, r, pv: 1, pvMax: 1,
  ph: 0, tMord: 0, tPique: 0, tMal: 0, tCharge: 0, tRechargeBond: 0, sonne: 0, bouche: 0,
});

export function creerMonde(partie, alea = Math.random) {
  const m = { partie, alea, t: 0, betes: [], miettes: [], nuages: [], capsule: null, tCapsule: 25, evts: [], mort: false, surface: null };
  m.joueur = { ...etre(partie.corps, partie.nid.x, partie.nid.y, 1), joueur: true, faim: 0, protege: 4, tZap: 0, tPoison: 0, chasseurs: 0 };
  majCorps(m);
  if (partie.pret && !partie.fini) m.surface = { y: m.joueur.y - 45 * m.U };
  peupler(m, true);
  return m;
}

export function majCorps(m) {
  m.st = stats(m.partie.corps);
  m.U = rayonPalier(m.partie.niveau);
  const j = m.joueur;
  j.corps = m.partie.corps;
  j.pvMax = m.st.pvMax;
  j.pv = j.pvMax;
  majTaille(m);
}
const majTaille = m => { m.joueur.r = m.U * (1 + 0.2 * m.partie.croissance / SEUILS[m.partie.niveau - 1]); };

function autour(m, min, max) {
  const a = m.alea() * TAU, d = (min + m.alea() * (max - min)) * m.U;
  return { x: m.joueur.x + Math.cos(a) * d, y: m.joueur.y + Math.sin(a) * d };
}

function creerBete(m, esp, x, y) {
  const b = etre(esp.corps, x, y, rayonPalier(esp.palier) * (0.92 + m.alea() * 0.16));
  Object.assign(b, { esp, st: stats(esp.corps), pv: esp.pv, pvMax: esp.pv, mode: 'balade', cible: null, tPense: 0, cap: m.alea() * TAU,
    repos: 0, chasse: 0, arme: 0, fuite: 0, tCharger: 1, ph: m.alea() * 9 });
  b.dir = b.cap;
  return b;
}

function peupler(m, partout) {
  const { niveau } = m.partie, U = m.U, j = m.joueur, loin = o => dist(o, j) > 30 * U;
  m.betes = m.betes.filter(b => !loin(b) && b.r > U * 0.3);
  m.miettes = m.miettes.filter(f => !loin(f) && f.r > U * 0.05);
  const min = partout ? 4 : 19;
  let algues = m.miettes.filter(f => f.type === 'algue').length, viandes = m.miettes.length - algues;
  while (algues < (m.st.plantes ? 68 : 40)) {
    const c = autour(m, min, 27), n = 4 + Math.floor(m.alea() * 5);
    for (let i = 0; i < n; i++, algues++) miette(m, 'algue', c.x + (m.alea() - 0.5) * 5 * U, c.y + (m.alea() - 0.5) * 5 * U);
  }
  while (viandes < (m.st.viande ? 26 : 5)) { const c = autour(m, min, 27); miette(m, 'viande', c.x, c.y); viandes++; }
  const debut = m.partie.temps < 45;
  while (m.betes.length < 24) {
    const choix = ESPECES.map(e => {
      const d = e.palier - niveau;
      if (d < -1 || d > 2 || (debut && e.humeur === 'chasseur')) return 0;
      return { '-1': 5, 0: 3, 1: 1.7, 2: 1 }[d] * (e.humeur !== 'chasseur' ? 1 : niveau === 1 ? 0.7 : 1.7);
    });
    let tir = m.alea() * choix.reduce((a, b) => a + b, 0);
    const esp = ESPECES[choix.findIndex(p => (tir -= p) < 0)] ?? ESPECES[0];
    const c = autour(m, partout ? 9 : 19, 27);
    m.betes.push(creerBete(m, esp, c.x, c.y));
  }
}

function miette(m, type, x, y, v = 0) {
  const a = m.alea() * TAU;
  m.miettes.push({ type, x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: m.U * (0.2 + m.alea() * 0.08), ph: m.alea() * 9 });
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

export function pas(m, dt, entree) {
  const { partie: p, joueur: j, st } = m, U = m.U;
  m.t += dt;
  if (!m.mort) {
    p.temps += dt;
    for (const k of ['tMord', 'tPique', 'tMal', 'tCharge', 'tRechargeBond', 'tZap', 'protege', 'tPoison', 'sonne']) j[k] = Math.max(0, j[k] - dt);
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
    if (entree.zap && st.electrique && !j.tZap) { j.tZap = 9 - 2 * st.electrique; decharge(m, j); }
    if (dist(j, p.nid) < 3.5 * U) {
      j.tSoin = (j.tSoin ?? 1) - dt;
      if (j.tSoin <= 0 && j.pv < j.pvMax) { j.pv = Math.min(j.pvMax, j.pv + 1); j.tSoin = 0.8; evt(m, 'soin'); }
    }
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
  const vivantes = m.betes.filter(b => !b.fini);
  m.betes = vivantes;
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
        evt(m, 'miam', { x: f.x, y: f.y, type: f.type, n: 1 });
        gagner(m, 1);
        break;
      }
      if (d < 1.5 * j.r) { j.bouche = Math.max(j.bouche, 0.6); f.x += (b.x - f.x) / d * 5 * U * dt; f.y += (b.y - f.y) / d * 5 * U * dt; }
    }
  }
  m.miettes = m.miettes.filter(f => !f.fini);
}

function gagner(m, n) {
  const { partie: p, joueur: j } = m;
  p.adn += n;
  if ((j.faim += n) >= 8) { j.faim = 0; if (j.pv < j.pvMax) { j.pv = Math.min(j.pvMax, j.pv + 1); evt(m, 'soin'); } }
  if (p.pret) return;
  p.croissance += n;
  if (p.croissance >= SEUILS[p.niveau - 1]) {
    if (p.niveau < 5) {
      p.niveau++; p.croissance = 0;
      majCorps(m);
      const c = autour(m, 9, 12);
      p.nid = { x: c.x, y: c.y };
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

function penser(m, b) {
  const { joueur: j, U, partie: p } = m, h = b.esp.humeur, dj = dist(b, j) - b.r - j.r;
  const cache = m.mort || j.protege || dist(j, p.nid) < 4.5 * U;
  b.tPense = 0.2 + m.alea() * 0.2;
  // 1. Fuir : blessé, espèce qui craint le joueur, ou plus gros chasseur en approche
  if (b.fuite > 0 && b.menace && !b.menace.fini) { b.mode = 'fuite'; return; }
  let menace = null;
  if (!m.mort && m.st.viande && craint(m, b.esp) && b.r < j.r * 1.6 && dj < 4.5 * U) menace = j;
  else if (h === 'peureux' && !m.mort && dj < 2.6 * U && b.r < j.r * 1.2) menace = j;
  if (!menace && h !== 'chasseur') menace = m.betes.find(o => o.esp.humeur === 'chasseur' && o.cible === b && dist(o, b) < 7 * U);
  if (menace) { b.mode = 'fuite'; b.menace = menace; b.fuite = 0.8; b.cible = null; return; }
  // 2. Attaquer
  if ((h === 'chasseur' || h === 'grognon') && b.repos <= 0) {
    const portee = h === 'chasseur' ? 8 * U : 2.6 * U + b.r;
    let proie = null, best = portee;
    if (!cache && dj < best && j.r < b.r * (h === 'chasseur' ? 1.15 : 1.5)) { proie = j; best = dj; }
    if (h === 'chasseur') for (const o of m.betes) {
      if (o.esp === b.esp || o.r > b.r * 0.85) continue;
      const d = (dist(o, b) - b.r - o.r) * 1.3;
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
  if (m.alea() < 0.15) b.cap += (m.alea() - 0.5) * 2;
}

function vivre(m, b, dt) {
  const { U, joueur: j } = m;
  for (const k of ['tMord', 'tPique', 'tMal', 'repos', 'fuite', 'tCharger', 'tCharge']) b[k] = Math.max(0, b[k] - dt);
  if (b.sonne > 0) { b.sonne -= dt; b.arme = 0; avancer(b, 0, 0, 0, 3, dt); return; }
  if ((b.tPense -= dt) <= 0) penser(m, b);
  const v = b.esp.vit * U * (b.r / U) ** 0.35;
  if (b.tCharge) return; // en pleine charge : trajectoire tenue
  if (b.mode === 'fuite') {
    const d = dist(b, b.menace) || 1;
    avancer(b, (b.x - b.menace.x) / d, (b.y - b.menace.y) / d, v * 1.2, 3, dt);
    if (b.st.poison && (b.tPoison = (b.tPoison ?? 0) - dt) <= 0) { b.tPoison = 2.5; pouet(m, b); }
  } else if (b.mode === 'chasse') {
    const c = b.cible;
    if (c.fini || (c === j && m.mort)) { b.cible = null; b.mode = 'balade'; return; }
    const d = dist(b, c) || 1, dx = (c.x - b.x) / d, dy = (c.y - b.y) / d;
    b.chasse += dt;
    if (b.chasse > 7) { // il se lasse
      if (c === j) { m.partie.style.malin++; evt(m, 'esquive', { x: b.x, y: b.y }); }
      b.repos = 6; b.mode = 'balade'; b.cible = null; b.chasse = 0; b.cap = b.dir + Math.PI / 2;
    } else if (b.arme > 0) { // il prend son élan : le joueur a le temps d'esquiver
      avancer(b, dx * 0.05, dy * 0.05, v, 6, dt);
      if ((b.arme -= dt) <= 0) {
        if (b.st.electrique) decharge(m, b);
        else { b.tCharge = 0.4; b.vx = dx * 8.5 * U; b.vy = dy * 8.5 * U; b.dir = Math.atan2(dy, dx); }
        b.tCharger = 3.2;
      }
    } else if (!b.tCharger && d - b.r - c.r < 2.6 * U) { b.arme = b.st.electrique ? 0.8 : 0.5; evt(m, 'arme', { x: b.x, y: b.y, contre: c === j }); }
    else avancer(b, dx, dy, v, 2.6, dt);
  } else if (b.mode === 'suit') {
    const d = dist(b, j) || 1, k = d > j.r + b.r + 1.6 * U ? 1 : 0;
    avancer(b, k * (j.x - b.x) / d, k * (j.y - b.y) / d, v * 1.35, 2.5, dt);
  } else if (b.algue && !b.algue.fini) {
    const d = dist(b, b.algue) || 1;
    avancer(b, (b.algue.x - b.x) / d, (b.algue.y - b.y) / d, v * 0.55, 2, dt);
    if (d < b.r + b.algue.r) { b.algue.fini = true; b.algue = null; b.bouche = 1; }
  } else avancer(b, Math.cos(b.cap), Math.sin(b.cap), v * 0.5, 1.5, dt);
  // Le nid du joueur repousse les agressifs
  const dn = dist(b, m.partie.nid);
  if (dn < 5 * U + b.r && (b.esp.humeur === 'chasseur' || b.esp.humeur === 'grognon')) {
    b.vx += (b.x - m.partie.nid.x) / (dn || 1) * 14 * U * dt; b.vy += (b.y - m.partie.nid.y) / (dn || 1) * 14 * U * dt;
  }
}

function contacts(m, tous) {
  const { joueur: j } = m;
  for (const a of tous) {
    if (a.fini || a.sonne > 0) continue;
    const mord = a.joueur ? m.st.morsure : a.cible && a.st.morsure;
    const bouches = mord ? pointsDe(a, id => id === 'machoires' || id === 'trompe') : [];
    const pointes = (a.joueur ? m.st : a.st).epines ? pointsDe(a, id => id === 'epine', 1.4) : [];
    for (const b of tous) {
      if (a === b || b.fini || a.fini) continue;
      const d = dist(a, b);
      if (d > (a.r + b.r) * 1.6) continue;
      if (bouches.length && (a.joueur || a.cible === b) && bouches.some(p => dist(p, b) < b.r * 0.95 + a.r * 0.15)) {
        a.bouche = 1;
        if (!b.joueur && b.r < a.r * 0.78) avaler(m, a, b);
        else if (!a.tMord) {
          a.tMord = 0.45;
          const n = b.joueur ? (a.r > b.r * 1.7 ? 2 : 1) : mord * borne(a.r / b.r, 0.5, 2) * (a.joueur && a.tCharge ? 2 : 1);
          blesser(m, b, n, a);
        }
      }
      if (pointes.length && !a.tPique && (a.joueur || b.joueur || b.cible === a) && pointes.some(p => dist(p, b) < b.r * 0.95)) {
        if (blesser(m, b, 1, a)) a.tPique = 0.4;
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
  if (j.pv <= 0 && !m.mort) mourir(m);
}

function victoire(m, b) {
  const p = m.partie, n = (p.tues[b.esp.nom] = (p.tues[b.esp.nom] ?? 0) + 1);
  p.style.chasseur++;
  if (n === 4) evt(m, 'craint', { nom: b.esp.nom });
  const butin = b.corps.pieces.map(q => q.id).find(id => !p.debloque.includes(id));
  if (butin && !m.capsule && m.alea() < 0.35) m.capsule = { x: b.x, y: b.y, id: butin };
}

function avaler(m, a, b) {
  b.fini = true;
  evt(m, 'gobe', { x: b.x, y: b.y, c: b.corps.c1, joueur: !!a.joueur });
  if (a.joueur) { victoire(m, b); evt(m, 'miam', { x: b.x, y: b.y, type: 'gobe', n: 3 }); gagner(m, 3); }
  else { a.repos = 7; a.cible = null; a.mode = 'balade'; miette(m, 'viande', b.x, b.y, 2 * m.U); }
}

function blesser(m, v, n, src) {
  if (v.tMal > 0 || (v.joueur && (v.tCharge || v.protege || m.mort))) return false;
  const d = dist(v, src) || 1, cote = Math.abs(ecartAngle(Math.atan2(src.y - v.y, src.x - v.x) - v.dir));
  if (src.corps && v.corps.pieces.some(p => p.id === 'carapace' && Math.abs(p.a - cote) < 0.6)) n -= 1;
  v.tMal = v.joueur ? 0.9 : 0.25;
  if (n <= 0) { evt(m, 'bloque', { x: v.x, y: v.y }); return true; }
  v.pv -= n;
  v.vx += (v.x - src.x) / d * 7 * m.U; v.vy += (v.y - src.y) / d * 7 * m.U;
  evt(m, 'mal', { x: v.x, y: v.y, joueur: !!v.joueur, c: v.corps.c1 });
  if (v.joueur) { m.coupable = src.esp?.nom; return true; }
  if (v.pv <= 0) {
    v.fini = true;
    evt(m, 'pop', { x: v.x, y: v.y, c: v.corps.c1, r: v.r });
    const nb = borne(Math.round(3 + v.r / m.U * 2), 3, 8);
    for (let i = 0; i < nb; i++) miette(m, 'viande', v.x, v.y, 3 * m.U);
    if (src.joueur) victoire(m, v);
  } else if (v.esp.humeur === 'chasseur' || v.esp.humeur === 'grognon') {
    if (v.pv < v.pvMax * 0.35) { v.fuite = 3; v.menace = src; v.tPense = 0; }
    else { v.repos = 0; v.cible = src; v.mode = 'chasse'; v.chasse = 0; }
  } else { v.fuite = 3; v.menace = src; v.tPense = 0; }
  return true;
}

function decharge(m, src) {
  const R = 4 * m.U + src.r;
  evt(m, 'zap', { x: src.x, y: src.y, r: R });
  for (const b of m.mort ? m.betes : [m.joueur, ...m.betes]) {
    if (b === src || b.fini || dist(b, src) > R + b.r * 0.5) continue;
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
    for (const b of tous) if (b !== n.src && !b.fini && dist(b, n) < n.r + b.r * 0.4 && !((n.touche ??= new Map()).get(b) > m.t)) {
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
    const reste = Object.keys(PIECES).filter(id => !p.debloque.includes(id));
    if (reste.length && (m.tCapsule -= dt) <= 0) {
      m.tCapsule = 40;
      const facile = ['epine', 'cils', 'propulseur', 'grandsyeux'].filter(id => reste.includes(id));
      const liste = facile.length > 1 ? facile : reste;
      m.capsule = { ...autour(m, 20, 28), id: liste[Math.floor(alea() * liste.length)] };
      evt(m, 'coquille');
    }
  } else if (dist(m.capsule, j) < j.r + U * 0.9) {
    p.debloque.push(m.capsule.id); p.style.malin += 2;
    evt(m, 'trouve', { ...m.capsule });
    m.capsule = null; m.tCapsule = 40;
  } else if (dist(m.capsule, j) > 60 * U) m.capsule = null;
  // La pièce laissée à la dernière mort
  if (p.perdue && dist(p.perdue, j) < j.r + U * 0.9) {
    const { piece } = p.perdue, remise = p.corps.pieces.length < places(p.niveau);
    if (remise) { const pv = j.pv; p.corps.pieces.push(piece); majCorps(m); j.pv = Math.min(pv, j.pvMax); }
    else p.adn += PIECES[piece.id].cout;
    evt(m, 'recupere', { x: j.x, y: j.y, id: piece.id, remise });
    p.perdue = null;
  }
  if (dist(p.nid, j) > 70 * U) p.nid = autour(m, 22, 26);
  if (m.surface && !p.fini && j.y < m.surface.y + j.r) { p.fini = true; evt(m, 'fin'); }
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
  evt(m, 'mort', { x: j.x, y: j.y, c: p.corps.c1, par: m.coupable, adn, laissee: p.perdue?.piece.id ?? null, oubliee });
}

export function renaitre(m) {
  const { joueur: j, partie: p } = m;
  m.mort = false;
  Object.assign(j, { x: p.nid.x, y: p.nid.y, vx: 0, vy: 0, dir: -Math.PI / 2, sonne: 0, tCharge: 0, tMal: 0, faim: 0, protege: 4 });
  majCorps(m);
  m.nuages = [];
  m.betes = m.betes.filter(b => dist(b, j) > 6 * m.U);
  peupler(m, true);
}
