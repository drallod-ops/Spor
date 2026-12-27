// Phase 2, la terre ferme : règles sans affichage, testables dans Node (voir test-terre.mjs).
import { P2, PIECES2, DE_BASE2, VERS_TERRE, MODES, PRIX_CHANT, corps, estBouche, estOeil, estPatte, styleDominant } from './sim.js';

const TAU = Math.PI * 2;
const borne = (v, a, b) => Math.max(a, Math.min(b, v));
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const ecart = (a, b) => dist(a, b) - (a.r ?? 0) - (b.r ?? 0);

export const TERRAIN = { L: 150, H: 84, mer: 10 };
export const VILLAGE = { x: 124, y: 42, r: 10 };
export const REGION = 'Grande Prairie', PEUPLE = 'Toupi';
export const NIVEAUX2 = ['Tout mouillé', 'Curieux', 'Débrouillard', 'Rusé', 'Génial'];
export const SEUILS2 = [110, 230, 340, 480, 650];
export const GESTES = ['chant', 'danse', 'pose'];
export const POUR_LE_CHEF = 3; // amis, ou vaincus, avant que le chef accepte de te voir
export const NIVEAU_PEUPLE = 3, NIVEAU_CHEF = 4; // en dessous, on ne te prend pas au sérieux
export const tailleBande = p => (p.social === 'bande' ? p.terre.niveau + 1 : 0);

/** anneau = temps pour réagir à ses coups ; coups = attaques par tour ; gestes = longueur de l'imitation. */
export const ESPECES2 = {
  gambadou: { nom: 'Gambadou', role: 'proie', r: 0.75, vit: 5.4, pv: 2, degats: 1, anneau: 0.95, coups: 1, gestes: 2, corps: corps('#ffd0a6', '#e0785a', 'taches', [1, 1, 0.92, 0.95, 1], P2('bec'), P2('grandsyeux'), P2('longuespattes', 1.2), P2('longuespattes', 2), P2('oreilles'), P2('queue')) },
  cornibou: { nom: 'Cornibou', role: 'proie', r: 1.15, vit: 4.4, pv: 5, degats: 1, anneau: 0.85, coups: 1, gestes: 3, corps: corps('#a9b7e8', '#5b5fa8', 'masque', [1.05, 1.05, 1, 1.05, 1.1], P2('bec'), P2('petitsyeux'), P2('cornes'), P2('petitespattes', 1.1), P2('petitespattes', 2.1), P2('queue')) },
  rodouille: { nom: 'Rôdouille', role: 'chasseur', r: 1.15, vit: 5.2, pv: 5, degats: 1, anneau: 0.78, coups: 1, gestes: 0, corps: corps('#ff8a5c', '#a63a3a', 'rayures', [1.2, 1, 0.85, 0.9, 1.1], P2('crocs'), P2('petitsyeux'), P2('longuespattes', 1.1), P2('longuespattes', 2.1), P2('oreilles'), P2('queue')) },
  grokroc: { nom: 'Grokroc', role: 'chasseur', r: 1.6, vit: 4.8, pv: 9, degats: 2, anneau: 0.72, coups: 2, gestes: 0, corps: corps('#8d6cf2', '#3a1f6b', 'pois', [1.25, 1.15, 1, 1, 1.1], P2('crocs'), P2('petitsyeux'), P2('grossespattes', 1.1), P2('grossespattes', 2.1), P2('cornes'), P2('queue')) },
  chipouille: { nom: 'Chipouille', role: 'voleur', r: 0.6, vit: 6, pv: 1, degats: 1, anneau: 0.9, coups: 1, gestes: 0, corps: corps('#ffe08a', '#6b5a78', 'masque', [1.1, 1, 0.95, 1, 1.05], P2('crocs'), P2('grandsyeux'), P2('petitespattes', 1.3), P2('oreilles'), P2('queue')) },
  ronchon: { nom: 'Ronchonours', role: 'garde', r: 1.7, vit: 4.6, pv: 8, degats: 1, anneau: 0.8, coups: 1, gestes: 4, corps: corps('#c79a6b', '#7a4a2f', 'uni', [1, 1.1, 1.15, 1.1, 1.05], P2('bec'), P2('petitsyeux'), P2('grossespattes', 1.1), P2('grossespattes', 2.1), P2('oreilles', -1.1)) },
  toupi: { nom: 'Toupi', role: 'peuple', r: 0.95, vit: 4.6, pv: 6, degats: 1, anneau: 0.78, coups: 1, gestes: 3, corps: corps('#7fd8d0', '#ff8f6b', 'pois', [1, 1, 1.05, 1, 0.95], P2('bec'), P2('grandsyeux'), P2('petitespattes'), P2('bras'), P2('plumes', -1.5)) },
  chef: { nom: 'Grand Toupi', role: 'chef', r: 1.5, vit: 4.2, pv: 14, degats: 1, anneau: 0.7, coups: 2, gestes: 4, corps: corps('#5fc4e0', '#ffd257', 'pois', [1, 1.05, 1.15, 1.05, 1], P2('bec'), P2('grandsyeux'), P2('grossespattes'), P2('bras'), P2('plumes', -1.9), P2('plumes', -1.2), P2('cornes', -0.8)) },
};

/** Sortie de l'eau : chaque pièce prend sa forme terrestre, à peu près au même endroit du corps. */
export function debarquer(p, alea = Math.random) {
  const heritage = styleDominant(p);
  const convertir = q => {
    const id = VERS_TERRE[q.id];
    const a = estBouche(id) || id === 'queue' || estPatte(id) ? PIECES2[id].a : estOeil(id) ? -borne(q.a * 0.75, 0.2, 1.2) : -borne(q.a, 0.6, 2.6);
    return { id, a, r: estOeil(id) ? borne(q.r, 0.45, 0.7) : 0.55 };
  };
  p.phase = 2;
  p.corps.pieces = p.corps.pieces.map(convertir);
  p.corps.pieces.push(P2('petitespattes'));
  p.debloque = Object.keys(PIECES2).filter(id => DE_BASE2.includes(id) || p.debloque.some(v => VERS_TERRE[v] === id));
  p.terre = { niveau: 1, croissance: 0, temps: 0, graine: 1 + Math.floor(alea() * 1e9), taniere: { x: 19, y: 42 }, x: 13, y: 42, petits: 0, amis: 0, vaincus: 0, issue: null, heritage };
  p.bande = p.social === 'bande' ? borne(p.bande, 1, 2) : 0;
  p.perdue = null; p.pret = p.fini = false;
}

export function stats(p) {
  const n = (id, max = 9) => Math.min(max, p.corps.pieces.filter(q => q.id === id).length), solo = p.social === 'solo';
  const bouche = n('crocs') ? 1.1 : n('trompe') ? 0.6 : 0, cornes = 0.9 * n('cornes', 2);
  return {
    plantes: n('bec') + n('trompe') > 0, viande: n('crocs') + n('trompe') > 0,
    force: (bouche + cornes) * (1 + 0.15 * n('grossespattes', 2)) * (solo ? 1.35 : 0.85),
    vitesse: (1 + 0.12 * n('longuespattes', 2)) * (1 - 0.06 * n('carapace', 2)) * (1 - 0.06 * n('grossespattes', 2)),
    pvMax: 5 + (solo ? 2 : -1) + n('carapace', 2) + n('grossespattes', 2),
    recharge: 1.6 * (1 - 0.28 * n('ressorts', 2)), bond: (1 + 0.25 * n('ressorts', 2)) * MODES[p.social].bond,
    vue: n('grandsyeux') ? 1.2 : n('tiges') ? 1.1 : n('petitsyeux') ? 1 : 0.8,
    esquive: 1 + 0.25 * n('queue', 1), charge: n('cornes') ? 1.5 : 1, bras: n('bras') > 0,
    plumes: n('plumes') > 0, oreilles: n('oreilles') > 0, alerte: n('tiges') > 0,
    carapace: n('carapace') > 0, poison: n('poison') > 0, electrique: n('electrique') > 0,
  };
}
export const arme = m => m.st.force > 0;

// ───────────── Le monde ─────────────

const evt = (m, t, o = {}) => m.evts.push({ t, ...o });
export const gerer = m => m.evts.splice(0);

export function creerMonde(partie, alea = Math.random) {
  const T = partie.terre;
  const m = { partie, alea, t: 0, U: 1, evts: [], betes: [], carcasses: [], fruits: [], traces: [], capsule: null, tCapsule: 20, mort: false, partenaire: null, danse: 0, dodo: 0, tChant: 0, tCri: 0, duel: null, imite: null, ordre: null, tVoleur: 0 };
  m.joueur = { joueur: true, x: T.x, y: T.y, vx: 0, vy: 0, r: 1, sens: 1, ph: 0, pv: 1, pvMax: 1, bouche: 0, protege: 4, faim: 0, tMal: 0, tCharge: 0, tRechargeBond: 0, elan: 0, cachee: false, chasseurs: 0 };
  // Le décor vient de la graine : on retrouve la même région à chaque partie
  let g = T.graine;
  const hasard = () => ((g = (g * 48271) % 2147483647) / 2147483647), entre = (a, b) => a + hasard() * (b - a);
  const libre = (x, y, d) => dist({ x, y }, VILLAGE) > VILLAGE.r + d && dist({ x, y }, { x: 19, y: 42 }) > 5;
  m.herbes = [{ x: 27, y: 38, r: 3.4 }, { x: 109, y: 34, r: 3.6 }, { x: 111, y: 52, r: 3.2 }];
  m.arbres = [];
  for (const [x, y] of [[54, 16], [76, 68], [100, 13]]) {
    const a = { x: x + entre(-4, 4), y: y + entre(-3, 3), geant: true, n: 10, max: 10, t: 0 };
    m.arbres.push(a); m.herbes.push({ x: a.x - 6, y: a.y + 3, r: 3 });
  }
  const poser = (l, nb, d, faire) => { for (let essais = 0; nb && essais < 900; essais++) { const o = faire(entre(TERRAIN.mer + 5, TERRAIN.L - 5), entre(5, TERRAIN.H - 5)); if (libre(o.x, o.y, 3) && [...m.arbres, ...m.herbes, ...l].every(q => dist(q, o) > d + (q.geant ? 4 : 0))) { l.push(o); nb--; } } };
  poser(m.herbes, 20, 9, (x, y) => ({ x, y, r: entre(2.4, 3.8) }));
  poser(m.arbres, 16, 7, (x, y) => ({ x, y, geant: false, n: 4, max: 4, t: 0 }));
  m.buissons = [];
  poser(m.buissons, 46, 5, (x, y) => ({ x, y, r: 0.9, n: 6, max: 6, t: 0 }));
  m.troupeaux = [['gambadou', 7, 44, 48], ['cornibou', 5, 74, 40], ['gambadou', 6, 96, 64], ['cornibou', 5, 60, 22]].map(([espece, nb, x, y], i) => ({ espece, nb, x, y, bx: x, by: y, i, tBut: 0, tNaitre: 25, fuite: 0, tTrace: 0 }));
  for (const tr of m.troupeaux) for (let i = 0; i < tr.nb; i++) ajouterProie(m, tr);
  m.arbres.filter(a => a.geant).forEach(a => { const b = creerBete(m, 'ronchon', a.x + 2.5, a.y + 2); b.arbre = a; });
  for (let i = 0; i < 6; i++) {
    const a = i * TAU / 6, b = creerBete(m, 'toupi', VILLAGE.x + Math.cos(a) * 7, VILLAGE.y + Math.sin(a) * 6);
    b.poste = { x: b.x, y: b.y }; b.ami = i < T.amis; b.soumis = !b.ami && i < T.amis + T.vaincus;
  }
  m.chef = creerBete(m, 'chef', VILLAGE.x, VILLAGE.y - 1); m.chef.poste = { x: m.chef.x, y: m.chef.y };
  m.chef.ami = T.issue === 'allie'; m.chef.soumis = T.issue === 'domine';
  if (T.issue) for (const b of m.betes) if (b.role === 'peuple') { b.ami = T.issue === 'allie'; b.soumis = !b.ami; }
  majCorps(m); rassembler(m);
  m.joueur.pv = m.joueur.pvMax;
  peupler(m);
  return m;
}

export function majCorps(m) {
  const { partie: p, joueur: j } = m, avant = j.pvMax;
  m.st = stats(p);
  j.pvMax = m.st.pvMax; j.pv = borne(j.pv + Math.max(0, j.pvMax - avant), 0, j.pvMax);
  j.r = (0.92 + 0.07 * p.terre.niveau) * MODES[p.social].taille;
}

function creerBete(m, espece, x, y) {
  const e = ESPECES2[espece];
  const b = { espece, esp: e, role: e.role, corps: e.corps, x, y, vx: 0, vy: 0, r: e.r * (0.94 + m.alea() * 0.12), sens: m.alea() < 0.5 ? 1 : -1, ph: m.alea() * 9, pv: e.pv, pvMax: e.pv, mode: 'balade', cible: null, repos: 0, fuite: 0, tPense: m.alea() * 0.3, tImite: 0, tMal: 0, tFrappe: 0, bouche: 0, chasse: 0, cap: m.alea() * TAU };
  m.betes.push(b);
  return b;
}
function ajouterProie(m, tr) {
  const a = m.alea() * TAU, d = 1.5 + m.alea() * 3, b = creerBete(m, tr.espece, tr.x + Math.cos(a) * d, tr.y + Math.sin(a) * d * 0.8);
  Object.assign(b, { tr, ox: Math.cos(a) * d, oy: Math.sin(a) * d * 0.8, mou: m.betes.filter(o => o.tr === tr).length % 3 === 0 }); // un sur trois traîne la patte
}

/** Complète la bande et les petits d'après la partie. */
function rassembler(m) {
  const { joueur: j, partie: p } = m;
  const ajouter = (petit, i) => {
    const b = { role: petit ? 'petit' : 'membre', allie: true, esp: { nom: p.nom }, corps: p.corps, x: j.x - 2 - m.alea() * 2, y: j.y + (m.alea() - 0.5) * 4, vx: 0, vy: 0, gabarit: petit ? 0.42 : 0.66 + m.alea() * 0.1, sens: 1, ph: m.alea() * 9, pv: petit ? 2 : 3, pvMax: petit ? 2 : 3, tMal: 0, tFrappe: 0, bouche: 0, age: 0, rang: i };
    b.r = j.r * b.gabarit; m.betes.push(b);
  };
  for (const [role, nb] of [['membre', p.bande], ['petit', p.terre.petits]]) for (let n = m.betes.filter(b => b.role === role).length; n < nb; n++) ajouter(role === 'petit', n);
  for (const role of ['membre', 'petit']) m.betes.filter(b => b.role === role).forEach((b, i) => { b.rang = i; b.r = j.r * b.gabarit; });
}
const membres = m => m.betes.filter(b => b.role === 'membre' && !b.fini);

function peupler(m) {
  const { joueur: j, partie: p } = m, T = p.terre;
  const ici = m.betes.filter(b => b.role === 'chasseur' && !b.poste).length, loinDe = o => dist(o, j) > 24 && dist(o, T.taniere) > 13 && dist(o, VILLAGE) > 17;
  for (let n = ici, e = 0; n < 2 + Math.min(3, T.niveau) && e < 30; e++) {
    const o = { x: 34 + m.alea() * (TERRAIN.L - 40), y: 5 + m.alea() * (TERRAIN.H - 10) };
    if (loinDe(o)) { creerBete(m, chasseurAuHasard(m), o.x, o.y); n++; }
  }
}
const chasseurAuHasard = m => (m.partie.terre.niveau >= 3 && m.alea() < 0.4 ? 'grokroc' : 'rodouille');

// ───────────── Déplacements ─────────────

function avancer(b, dx, dy, v, accel, dt) {
  const f = 1 - Math.exp(-accel * dt);
  b.vx += (dx * v - b.vx) * f; b.vy += (dy * v - b.vy) * f;
  if (Math.abs(b.vx) > 0.4) b.sens = b.vx > 0 ? 1 : -1;
}
const vers = (b, o, v, accel, dt) => { const d = dist(o, b) || 1; avancer(b, (o.x - b.x) / d, (o.y - b.y) / d, v, accel, dt); return d; };
const fuir = (b, o, v, dt) => { const d = dist(o, b) || 1; avancer(b, (b.x - o.x) / d, (b.y - o.y) / d, v, 4, dt); };

const abri = (m, o) => m.herbes.find(h => dist(h, o) < h.r);
/** 0 = invisible. Seule on est discrète, en bande on se remarque. */
const visible = m => (m.joueur.cachee ? 0 : m.partie.social === 'solo' ? 0.7 : 0.95 + 0.05 * m.partie.bande) * (m.st.viande ? 0.92 : 1.1);
/** Distance à laquelle les proies entendent venir un carnivore. */
export const bruit = m => (!m.st.viande || m.mort ? 0 : m.joueur.cachee ? 0.4 : (0.8 + 4.6 * borne(Math.hypot(m.joueur.vx, m.joueur.vy) / 5, 0, 1)) * (m.partie.social === 'solo' ? 0.8 : 1 + 0.05 * m.partie.bande));
/** Une bande armée de trois adultes tient les rôdeurs à distance, sauf des petits. */
const intimide = (m, b) => m.partie.bande >= 3 && arme(m) && b.r < 1.5;

export function pas(m, dt, e) {
  const { partie: p, joueur: j, st } = m;
  m.t += dt;
  if (!m.mort) { p.temps += dt; p.terre.temps += dt; }
  j.bouche = Math.max(0, j.bouche - dt * 3);
  if (m.duel) { pasDuel(m, dt, e); return; }
  if (m.imite) { pasImite(m, dt, e); return; }
  if (m.danse) { danser(m, dt); return; }
  if (m.dodo) { dormir(m, dt); return; }
  for (const k of ['tChant', 'tCri', 'tVoleur']) m[k] = Math.max(0, m[k] - dt);
  if (!m.mort) {
    p.terre.x = j.x; p.terre.y = j.y;
    for (const k of ['tMal', 'tCharge', 'tRechargeBond', 'protege', 'elan']) j[k] = Math.max(0, j[k] - dt);
    const n = Math.hypot(e.x, e.y), k = n > 1 ? 1 / n : 1, h = abri(m, j), v = Math.hypot(j.vx, j.vy);
    j.cachee = !!h && v < 2.8 && !j.tCharge;
    if (j.cachee) j.elan = 1;
    if (e.bond && !j.tRechargeBond) {
      const a = n > 0.2 ? Math.atan2(e.y, e.x) : j.sens > 0 ? 0 : Math.PI;
      Object.assign(j, { tCharge: 0.32, tRechargeBond: st.recharge, vx: Math.cos(a) * 13 * st.bond, vy: Math.sin(a) * 13 * st.bond, surprise: j.elan > 0 });
      if (Math.abs(j.vx) > 0.4) j.sens = j.vx > 0 ? 1 : -1;
      evt(m, 'bond', { x: j.x, y: j.y });
    }
    if (!j.tCharge) avancer(j, e.x * k, e.y * k, 5 * st.vitesse * (h ? 0.85 : 1), 7, dt);
    if (e.chant && peutChanter(m)) chanter(m);
    if (e.zap && p.terre.heritage === 'chasseur' && !m.tCri) crier(m);
    if (e.action) agir(m, e.action);
    if (m.duel || m.imite || m.dodo) return;
  }
  for (const tr of m.troupeaux) vivreTroupeau(m, tr, dt);
  for (const b of m.betes) vivre(m, b, dt);
  const tous = m.mort ? m.betes : [j, ...m.betes];
  for (const b of tous) {
    b.x = borne(b.x + b.vx * dt, TERRAIN.mer + b.r, TERRAIN.L - 2 - b.r); b.y = borne(b.y + b.vy * dt, 2 + b.r, TERRAIN.H - 2 - b.r);
    b.ph += dt * Math.hypot(b.vx, b.vy) * 1.5;
    for (const a of m.arbres) { const d = dist(a, b), R = b.r * 0.6 + (a.geant ? 1.3 : 0.7); if (d < R && d > 0) { b.x += (b.x - a.x) / d * (R - d); b.y += (b.y - a.y) / d * (R - d); } }
  }
  contacts(m);
  m.betes = m.betes.filter(b => !b.fini);
  if (m.ordre?.fini) m.ordre = null;
  if (m.mort || m.duel) return;
  manger(m, dt); objets(m, dt);
  if ((m.tPeuple = (m.tPeuple ?? 3) - dt) <= 0) { m.tPeuple = 3; peupler(m); }
}

// ───────────── Manger et grandir ─────────────

function manger(m, dt) {
  const { joueur: j, st, partie: p } = m, vite = st.bras ? 0.65 : 1;
  const croquer = (o, type, n) => { j.bouche = 1; evt(m, 'miam', { x: o.x, y: o.y, type, n }); gagner(m, n); };
  for (const b of m.buissons) {
    if (b.n < b.max && (b.t += dt) > 12) { b.t = 0; b.n++; }
    if (!st.plantes || !b.n || dist(b, j) > j.r + b.r + 0.5) continue;
    if ((b.tM = (b.tM ?? 0) - dt) <= 0) { b.tM = 0.42 * vite; b.n--; b.t = 0; croquer(b, 'baie', 1); }
  }
  for (const f of m.fruits) {
    f.t -= dt; f.h = Math.max(0, f.h - dt * 5);
    if (st.plantes && !f.h && dist(f, j) < j.r + 0.7) { f.t = 0; croquer(f, 'fruit', 3); }
  }
  m.fruits = m.fruits.filter(f => f.t > 0);
  for (const a of m.arbres) if (a.n < a.max && (a.t += dt) > (a.geant ? 14 : 22)) { a.t = 0; a.n++; }
  for (const c of m.carcasses) {
    c.t -= dt;
    if (st.viande && dist(c, j) < j.r + 1.1 && (c.tM = (c.tM ?? 0.3) - dt) <= 0) { c.tM = 0.4 * vite; c.reste--; croquer(c, 'viande', 3); }
    if (p.bande && st.viande && membres(m).some(b => dist(b, c) < b.r + 1.2) && (c.tB = (c.tB ?? 0.5) - dt) <= 0) { c.tB = 0.8; c.reste--; evt(m, 'miam', { x: c.x, y: c.y, type: 'viande', n: 3, allie: true }); gagner(m, 3); }
  }
  m.carcasses = m.carcasses.filter(c => c.reste > 0 && c.t > 0);
  // Une prise attire les voleurs, un par un
  const c = m.carcasses.find(c => c.reste > 2);
  if (c && !m.tVoleur && m.betes.filter(b => b.role === 'voleur').length < 2) {
    m.tVoleur = 6; const a = m.alea() * TAU, v = creerBete(m, 'chipouille', c.x + Math.cos(a) * 15, c.y + Math.sin(a) * 15);
    v.butin = c; evt(m, 'voleur', { b: v });
  }
}

export function gagner(m, n) {
  const { partie: p, joueur: j } = m, T = p.terre;
  p.adn += n;
  if ((j.faim += n) >= 12) { j.faim = 0; if (j.pv < j.pvMax) { j.pv = Math.min(j.pvMax, j.pv + 1); evt(m, 'soin'); } }
  T.croissance += n;
  while (T.niveau < 5 && T.croissance >= SEUILS2[T.niveau - 1]) { T.croissance -= SEUILS2[T.niveau - 1]; T.niveau++; majCorps(m); rassembler(m); evt(m, 'niveau', { n: T.niveau }); }
  if (T.niveau === 5) T.croissance = Math.min(T.croissance, SEUILS2[4]);
}

// ───────────── Les autres ─────────────

function vivreTroupeau(m, tr, dt) {
  const j = m.joueur, siens = m.betes.filter(b => b.tr === tr);
  tr.fuite = Math.max(0, tr.fuite - dt);
  if (siens.length < tr.nb && (tr.tNaitre -= dt) <= 0 && dist(tr, j) > 22) { tr.tNaitre = 22; ajouterProie(m, tr); }
  if ((tr.tBut -= dt) <= 0) {
    tr.tBut = 12 + m.alea() * 8;
    for (let i = 0; i < 9; i++) { tr.bx = borne(tr.x + (m.alea() - 0.5) * 44, 28, TERRAIN.L - 12); tr.by = borne(tr.y + (m.alea() - 0.5) * 36, 9, TERRAIN.H - 9); if (dist({ x: tr.bx, y: tr.by }, VILLAGE) > 16) break; }
  }
  const B = { x: tr.bx, y: tr.by }, d = dist(tr, B) || 1, v = tr.fuite ? 5.2 : d > 1 ? 1.5 : 0, a = tr.fuite ? tr.cap : Math.atan2(B.y - tr.y, B.x - tr.x);
  tr.x = borne(tr.x + Math.cos(a) * v * dt, 20, TERRAIN.L - 10); tr.y = borne(tr.y + Math.sin(a) * v * dt, 8, TERRAIN.H - 8);
  if (v && siens.length && (tr.tTrace -= dt * v) <= 0) { tr.tTrace = 2.2; m.traces.push({ x: tr.x + (m.alea() - 0.5) * 2, y: tr.y + (m.alea() - 0.5) * 2, a, t: 50 }); }
  for (const t of m.traces) t.t -= dt / m.troupeaux.length;
  if (m.traces[0]?.t <= 0) m.traces.shift();
}

function vivre(m, b, dt) {
  const j = m.joueur, T = m.partie.terre;
  for (const k of ['repos', 'fuite', 'tImite', 'tMal', 'tFrappe']) b[k] = Math.max(0, (b[k] ?? 0) - dt);
  b.bouche = Math.max(0, b.bouche - dt * 3);
  if (b.allie) { vivreAllie(m, b, dt); return; }
  const v = b.esp.vit, dj = m.mort ? 99 : ecart(b, j);
  if (b.fuite && b.menace) { fuir(b, b.menace, v * (b.tr ? (b.mou ? 0.74 : 1) : 1.1), dt); return; }

  if (b.role === 'proie') {
    // Le troupeau détale dès que l'un des siens entend venir le danger ; les traînards se retrouvent seuls
    if (!b.ami && dj < bruit(m) && !j.protege) { b.menace = j; b.fuite = 2.6; if (!b.tr.fuite) { b.tr.fuite = 2.6; b.tr.cap = Math.atan2(b.y - j.y, b.x - j.x); for (const o of m.betes) if (o.tr === b.tr && dist(o, b) < 7) { o.menace = j; o.fuite = 2.2 + m.alea(); } } return; }
    if (b.ami) { if (dj > 2.5) vers(b, j, v * borne(dj / 5, 0.2, 1), 4, dt); else avancer(b, 0, 0, 0, 4, dt); return; }
    const o = { x: b.tr.x + b.ox, y: b.tr.y + b.oy }, d = dist(o, b);
    if (d > 1) vers(b, o, Math.min(v * 0.8, d * 0.7), 3, dt); else avancer(b, 0, 0, 0, 4, dt);
    return;
  }
  if (b.role === 'voleur') {
    if (b.butin && b.butin.reste > 0) {
      if (vers(b, b.butin, v, 5, dt) < 1.3) { avancer(b, 0, 0, 0, 9, dt); if ((b.tVole = (b.tVole ?? 0.8) - dt) <= 0) { b.tVole = 0.9; b.butin.reste--; b.bouche = 1; if (++b.vols === 3) { b.butin = null; } } b.vols ??= 0; }
    } else { fuir(b, j, v, dt); if (dj > 26) b.fini = true; }
    return;
  }
  if (b.role === 'peuple' || b.role === 'chef') {
    const colere = !b.ami && !b.soumis && b.role === 'peuple' && T.vaincus > T.amis && !T.issue && dj < 7 && visible(m) > 0 && !j.protege && b.repos <= 0 && dist(j, VILLAGE) < VILLAGE.r + 4;
    if (colere) { b.mode = 'chasse'; vers(b, j, v, 3, dt); return; }
    b.mode = 'balade';
    if (dj < 5 && !m.mort) { b.sens = j.x > b.x ? 1 : -1; avancer(b, 0, 0, 0, 5, dt); return; }
    if ((b.tPense -= dt) <= 0) { b.tPense = 2 + m.alea() * 4; b.but = { x: b.poste.x + (m.alea() - 0.5) * 5, y: b.poste.y + (m.alea() - 0.5) * 4 }; }
    if (b.but && dist(b, b.but) > 0.5) vers(b, b.but, 1.4, 3, dt); else avancer(b, 0, 0, 0, 4, dt);
    return;
  }
  // Rôdeurs et gardiens : ils repèrent, poursuivent, puis se lassent
  const garde = b.role === 'garde';
  if (garde && b.ami) { avancer(b, 0, 0, 0, 4, dt); return; }
  if ((b.tPense -= dt) <= 0) {
    b.tPense = 0.25;
    const vue = (garde ? 6 : 8.5) * visible(m), peur = !garde && intimide(m, b);
    let cible = null, best = b.cible ? 13 : 1e9;
    if (b.repos <= 0) for (const o of m.mort ? m.betes : [j, ...m.betes]) {
      if (!(o.joueur || o.allie) || o.role === 'partenaire' || (o.joueur && j.protege) || (peur && o.role !== 'petit')) continue;
      const d = ecart(b, o) * (o.role === 'petit' ? 0.75 : 1);
      if (d < (b.cible ? Math.max(vue, visible(m) ? 12 : 0) : vue) && d < best && (!garde || dist(o, b.arbre) < 9)) { best = d; cible = o; }
    }
    if (cible && !b.cible) { b.chasse = 0; evt(m, 'repere', { b, cible }); }
    if (!cible && b.cible === j) { evt(m, 'seme', { x: b.x, y: b.y }); b.repos = 5; b.cap = Math.atan2(b.y - j.y, b.x - j.x); }
    b.cible = cible;
  }
  if (b.cible) {
    b.mode = 'chasse'; b.chasse += dt;
    vers(b, b.cible, v * (b.chasse > 5 ? 0.85 : 1), 3, dt);
    if (b.chasse > 9) { b.cible = null; b.repos = 7; evt(m, 'seme', { x: b.x, y: b.y }); }
    return;
  }
  b.mode = 'balade';
  if (garde) { const o = { x: b.arbre.x + 2.6, y: b.arbre.y + 1.8 }; if (dist(o, b) > 0.8) vers(b, o, 2, 3, dt); else { b.mode = 'dort'; avancer(b, 0, 0, 0, 4, dt); } return; }
  if (m.alea() < dt * 0.4) b.cap += (m.alea() - 0.5) * 2;
  if (b.x < 30 || b.x > TERRAIN.L - 6 || b.y < 6 || b.y > TERRAIN.H - 6 || dist(b, VILLAGE) < 15 || dist(b, T.taniere) < 11) b.cap = Math.atan2(45 - b.y, (dist(b, VILLAGE) < 20 ? 60 : 80) - b.x) + (m.alea() - 0.5);
  avancer(b, Math.cos(b.cap), Math.sin(b.cap), 2, 2, dt);
}

function vivreAllie(m, b, dt) {
  const { joueur: j, partie: p } = m, v = 5.6 * m.st.vitesse;
  if (b.role === 'partenaire') { const d = dist(b, j); if (d < 9) vers(b, j, v * 0.7, 4, dt); else avancer(b, 0, 0, 0, 4, dt); return; }
  b.pv = Math.min(b.pvMax, b.pv + dt / 6);
  if (dist(b, j) > 26) { b.x = j.x - 6; b.y = j.y; return; }
  if (b.role === 'petit' && (b.age += dt) > 45 && p.bande < tailleBande(p)) { b.fini = true; p.terre.petits--; p.bande++; evt(m, 'grandit', { x: b.x, y: b.y }); m.renfort = true; return; }
  if (b.role === 'membre' && m.ordre && !m.mort) {
    const o = m.ordre;
    if (dist(o, j) > 20) { m.ordre = null; return; }
    vers(b, o, v * 1.2, 5, dt);
    if (ecart(b, o) < 0.5 && !b.tFrappe) { b.tFrappe = 0.7; b.bouche = 1; toucher(m, o, 0.45 * m.st.force, b); }
    return;
  }
  const c = b.role === 'membre' && m.st.viande && m.carcasses.find(c => dist(c, j) < 9);
  if (c) { if (dist(c, b) > b.r + 0.9) vers(b, c, v * 0.8, 5, dt); else avancer(b, 0, 0, 0, 6, dt); return; }
  const a = Math.PI + (b.rang - 1) * 0.7 + (b.role === 'petit' ? 0.4 : 0), R = b.role === 'petit' ? 1.8 : 3, o = { x: j.x + Math.cos(a) * R * j.sens, y: j.y + Math.sin(a) * R }, d = dist(o, b);
  if (d > 0.6) vers(b, o, Math.min(v * 1.25, d * 2.2), 6, dt); else avancer(b, 0, 0, 0, 6, dt);
}

/** Coup porté par la bande, hors duel. */
function toucher(m, o, n, par) {
  o.pv -= n; o.tMal = 0.25;
  evt(m, 'touche', { x: o.x, y: o.y, c: o.corps.c1 });
  if (o.pv <= 0) { abattre(m, o, true); m.ordre = null; return; }
  if (o.role === 'proie') { if (o.esp.nom === 'Gambadou') { o.menace = par; o.fuite = 2; } }
  else { o.cible = par; o.repos = 0; }
}
/** Un allié prend un coup hors duel. */
function mordreAllie(m, b, o) {
  b.tFrappe = 1.3; b.bouche = 1; o.pv--; o.tMal = 0.3;
  evt(m, 'touche', { x: o.x, y: o.y, c: o.corps.c1 });
  if (o.pv > 0) return;
  o.fini = true;
  if (o.role === 'petit') m.partie.terre.petits--; else m.partie.bande--;
  b.cible = null; b.repos = 6;
  evt(m, 'compagnon', { x: o.x, y: o.y, c: o.corps.c1, petit: o.role === 'petit', reste: m.partie.bande });
}

function contacts(m) {
  const { joueur: j } = m;
  if (m.renfort) { m.renfort = false; rassembler(m); }
  for (const b of m.betes) {
    if (b.fini || b.allie) continue;
    if (b.cible?.allie && ecart(b, b.cible) < 0.4 && !b.tFrappe) mordreAllie(m, b, b.cible);
    if (m.mort || m.duel) continue;
    const pres = ecart(b, j) < 0.35;
    if (!pres) continue;
    if (j.tCharge && b.role === 'voleur') { b.butin = null; b.menace = j; b.fuite = 3; evt(m, 'chasse', { x: b.x, y: b.y }); continue; } // un bond suffit à le faire déguerpir
    if (j.tCharge && arme(m) && attaquable(b)) { engager(m, b, true); continue; }
    if (b.mode === 'chasse' && !j.protege && (b.cible === j || b.role === 'peuple')) engager(m, b, false);
  }
}
const attaquable = b => ['proie', 'chasseur', 'garde'].includes(b.role) && !b.ami && !b.soumis;

/** Fin d'un adversaire : proie mangée, rôdeur chassé, gardien vexé. */
function abattre(m, b, parBande = false) {
  const { st, partie: p } = m;
  const gain = { proie: 3, chasseur: 10, garde: 15, voleur: 2 }[b.role] ?? 0;
  if (b.role === 'peuple' || b.role === 'chef') return;
  b.fini = true;
  evt(m, 'gagne', { x: b.x, y: b.y, c: b.corps.c1, r: b.r, nom: b.esp.nom, role: b.role, n: gain, allie: parBande });
  gagner(m, gain);
  if (st.viande && b.role !== 'garde') m.carcasses.push({ x: b.x, y: b.y, r: 0.6 + b.r * 0.4, reste: Math.round(4 + b.r * 5), max: Math.round(4 + b.r * 5), t: 60 });
  if (st.viande) m.tVoleur = p.social === 'solo' ? 3.5 : 2.5;
  butin(m, b);
}
function butin(m, b) {
  const id = b.corps.pieces.map(q => q.id).find(id => !m.partie.debloque.includes(id));
  if (id && !m.capsule && m.alea() < 0.35) m.capsule = { x: b.x, y: b.y, id };
}

// ───────────── Duels : appuyer quand l'anneau se referme ─────────────

export const FENETRE = { bien: 0.17, parfait: 0.07 };

export function engager(m, b, surprise) {
  const { joueur: j, partie: p, st } = m, seul = b.role !== 'proie' || !m.betes.some(o => o !== b && o.tr === b.tr && dist(o, b) < 5.5);
  const moi = surprise || (b.mode !== 'chasse');
  j.vx = j.vy = 0; j.tCharge = 0; b.vx = b.vy = 0; b.fuite = 0;
  j.sens = b.x > j.x ? 1 : -1; b.sens = -j.sens;
  // Une embuscade depuis les hautes herbes vaut double, triple pour une solitaire
  const bonus = !surprise ? 1 : (j.surprise ? (p.social === 'solo' ? 3 : 2) : 1) * st.charge;
  m.duel = { b, tour: null, n: 0, t: 0, duree: 1, pause: 0.7, bonus, parades: 0, garde: st.carapace, soutien: membres(m).filter(o => dist(o, j) < 9).length, renfort: !seul, suivant: moi && arme(m) ? 'moi' : 'lui' };
  if (st.electrique) { m.duel.suivant = arme(m) ? 'moi' : 'lui'; m.duel.zap = true; m.duel.bonus = Math.max(m.duel.bonus, 2); }
  evt(m, 'duel', { b, surprise: bonus >= 2, zap: st.electrique, renfort: !seul });
}

/** Les deux adversaires se placent l'un en face de l'autre, à bonne distance. */
function faceAFace(j, b, dt) {
  const k = 1 - Math.exp(-7 * dt), dx = ((j.r + b.r) * 1.35 + 0.6 - Math.abs(b.x - j.x)) / 2 * k, dy = (b.y - j.y) / 2 * k;
  j.x = borne(j.x - j.sens * dx, TERRAIN.mer, TERRAIN.L - 1); b.x = borne(b.x + j.sens * dx, TERRAIN.mer, TERRAIN.L - 1); j.y += dy; b.y -= dy;
}
function anneau(m) {
  const d = m.duel, b = d.b;
  if (d.n <= 0) { d.tour = d.suivant; d.n = d.tour === 'moi' ? 1 : b.esp.coups + (d.renfort ? 1 : 0); d.suivant = d.tour === 'moi' || !arme(m) ? 'lui' : 'moi'; }
  d.n--; d.t = 0; d.pause = 0;
  d.duree = (d.tour === 'moi' ? 0.95 : b.esp.anneau) * (0.9 + m.alea() * 0.2);
  evt(m, 'anneau', { tour: d.tour });
}

function pasDuel(m, dt, e) {
  const d = m.duel, { joueur: j, st } = m;
  faceAFace(j, d.b, dt);
  d.b.bouche = Math.max(0, d.b.bouche - dt * 3); d.b.tMal = Math.max(0, d.b.tMal - dt); j.tMal = Math.max(0, j.tMal - dt);
  if (e.fuir) { finDuel(m); d.b.repos = 3; d.b.cible = null; d.b.mode = 'balade'; j.protege = 1.5; evt(m, 'abandon'); return; }
  if (d.pause > 0) { if ((d.pause -= dt) <= 0) { if (d.fin) d.fin(); else anneau(m); } return; }
  d.t += dt;
  const err = Math.abs(d.t - d.duree), large = d.tour === 'lui' ? st.esquive : 1;
  let res = null;
  if (e.tap && d.t > d.duree * 0.35) res = err < FENETRE.parfait * large ? 'parfait' : err < FENETRE.bien * large ? 'bien' : 'rate'; // un appui trop précoce est ignoré
  else if (d.t > d.duree + FENETRE.bien * large) res = 'rate';
  if (res) coup(m, res);
}

function coup(m, res) {
  const d = m.duel, { joueur: j, st, partie: p } = m, b = d.b;
  d.pause = 0.45; d.res = res;
  const blesser = n => { b.pv -= n; b.tMal = 0.35; };
  if (d.tour === 'moi') {
    j.bouche = 1;
    if (res !== 'rate') blesser((st.force * (res === 'parfait' ? 2 : 1) + 0.3 * st.force * d.soutien) * d.bonus);
    d.bonus = 1;
    evt(m, 'coup', { res, x: b.x, y: b.y, c: b.corps.c1 });
  } else {
    b.bouche = 1;
    if (res === 'rate') {
      if (b.role === 'proie' && !d.renfort) { d.fin = () => { finDuel(m); b.menace = j; b.fuite = 4; b.tr.fuite = 2; b.tr.cap = Math.atan2(b.y - j.y, b.x - j.x); }; evt(m, 'echappe', { nom: b.esp.nom }); return; }
      if (d.garde) { d.garde = false; evt(m, 'bloque', { x: j.x, y: j.y }); }
      else { j.pv -= b.esp.degats; j.tMal = 0.5; m.coupable = b.esp.nom; evt(m, 'mal', { x: j.x, y: j.y, joueur: true, c: p.corps.c1 }); }
    } else {
      d.parades++;
      evt(m, 'esquive', { res, x: j.x, y: j.y });
      if (res === 'parfait') { const n = (arme(m) ? 0.5 * st.force : 0) + (st.poison ? 1 : 0); if (n) { blesser(n); evt(m, 'riposte', { x: b.x, y: b.y, poison: st.poison, c: b.corps.c1 }); } }
    }
  }
  if (j.pv <= 0) {
    d.fin = () => { finDuel(m); b.cible = null; b.repos = 6; b.mode = 'balade'; relever(m) || mourir(m); };
  } else if (b.pv <= 0) d.fin = () => { finDuel(m); vaincre(m, b); };
  // Sans arme, on ne peut que tenir : au bout de trois esquives, l'autre se lasse
  else if (!arme(m) && d.parades >= 3) d.fin = () => { finDuel(m); b.cible = null; b.repos = 12; b.mode = 'balade'; b.menace = j; b.fuite = 2; evt(m, 'lasse', { nom: b.esp.nom }); gagner(m, 5); };
}
function finDuel(m) { m.duel = null; m.joueur.protege = Math.max(m.joueur.protege, 1.2); m.joueur.tRechargeBond = 0.4; }

function vaincre(m, b) {
  const T = m.partie.terre;
  if (b.role === 'peuple') {
    b.soumis = true; b.pv = b.pvMax; b.mode = 'balade'; T.vaincus = Math.min(POUR_LE_CHEF, T.vaincus + 1);
    evt(m, 'soumis', { x: b.x, y: b.y, n: T.vaincus }); gagner(m, 15); butin(m, b);
  } else if (b.role === 'chef') { b.soumis = true; b.pv = b.pvMax; regler(m, 'domine'); } else abattre(m, b);
}
function regler(m, issue) {
  m.partie.terre.issue = issue;
  for (const b of m.betes) if (b.role === 'peuple' || b.role === 'chef') { b.ami = issue === 'allie'; b.soumis = !b.ami; b.mode = 'balade'; }
  for (const b of m.betes) if (b.role === 'chasseur') { b.cible = null; b.repos = 12; }
  m.joueur.protege = 5;
  gagner(m, 60);
  evt(m, 'region', { issue });
}

// ───────────── Imitation : refaire les gestes de l'autre ─────────────

export const longueur = (m, b) => borne(b.esp.gestes + (m.st.viande && !m.st.plantes ? 1 : 0) + (b.role !== 'proie' && m.partie.terre.vaincus > m.partie.terre.amis ? 1 : 0) - (m.partie.terre.heritage === 'paisible' ? 1 : 0), 2, 6);

function imiter(m, b) {
  const { joueur: j } = m;
  j.vx = j.vy = b.vx = b.vy = 0; j.sens = b.x > j.x ? 1 : -1; b.sens = -j.sens; b.fuite = 0;
  m.imite = { b, tours: b.role === 'chef' ? 2 : 1, pardon: m.st.plumes, suite: [] };
  nouvelleSuite(m);
}
function nouvelleSuite(m) {
  const q = m.imite;
  q.suite = Array.from({ length: longueur(m, q.b) }, () => Math.floor(m.alea() * 3));
  Object.assign(q, { phase: 'montre', i: -1, t: 0.8, geste: null });
}
function pasImite(m, dt, e) {
  const q = m.imite, { b } = q, j = m.joueur;
  faceAFace(j, b, dt);
  q.t -= dt;
  if (e.fuir) { m.imite = null; b.tImite = 3; return; }
  if (q.phase === 'montre') {
    if (q.t > 0) { if (q.t < 0.18) b.geste = null; return; }
    q.i++;
    if (q.i >= q.suite.length) { Object.assign(q, { phase: 'joue', i: 0, t: 6 }); b.geste = null; evt(m, 'aToi'); return; }
    q.t = 0.8; b.geste = GESTES[q.suite[q.i]]; evt(m, 'geste', { g: q.suite[q.i], x: b.x, y: b.y });
  } else if (q.phase === 'joue') {
    if (q.t <= 5.4) j.geste = null;
    if (e.geste == null && q.t > 0) return;
    if (e.geste === q.suite[q.i]) {
      j.geste = GESTES[e.geste]; evt(m, 'geste', { g: e.geste, x: j.x, y: j.y, moi: true }); q.i++; q.t = 6;
      if (q.i === q.suite.length) Object.assign(q, { phase: 'fin', ok: true, t: 0.8 });
    } else if (q.pardon) { q.pardon = false; q.t = 6; evt(m, 'pardon', { x: b.x, y: b.y }); }
    else { Object.assign(q, { phase: 'fin', ok: false, t: 0.8 }); evt(m, 'faux', { x: b.x, y: b.y }); }
  } else if (q.t <= 0) {
    j.geste = b.geste = null;
    if (q.ok && --q.tours > 0) { evt(m, 'encore'); nouvelleSuite(m); return; }
    m.imite = null; j.protege = Math.max(j.protege, 1.2);
    if (q.ok) sympathiser(m, b); else { b.tImite = 5; if (b.role === 'garde') { b.cible = j; b.chasse = 0; j.protege = 1; } }
  }
}
function sympathiser(m, b) {
  const T = m.partie.terre;
  b.ami = true; b.mode = 'balade'; b.cible = null;
  if (b.role === 'chef') { regler(m, 'allie'); return; }
  const n = { proie: 10, garde: 20, peuple: 18 }[b.role];
  if (b.role === 'peuple') T.amis = Math.min(POUR_LE_CHEF, T.amis + 1);
  if (b.role === 'proie') { b.tr.nb--; b.tr = null; const la = m.betes.filter(o => o.role === 'proie' && o.ami); if (la.length > 2) { la[0].fini = true; m.betes = m.betes.filter(o => !o.fini); } }
  evt(m, 'ami', { x: b.x, y: b.y, nom: b.esp.nom, role: b.role, n, amis: T.amis });
  gagner(m, n);
}

// ───────────── Actions au choix ─────────────

/** Les Toupis ne s'intéressent qu'aux bêtes assez dégourdies. */
export const ecoute = (m, b) => m.partie.terre.niveau >= ({ peuple: NIVEAU_PEUPLE, chef: NIVEAU_CHEF }[b.role] ?? 0);

/** Ce que le joueur peut faire là où il est. */
export function actions(m) {
  const { joueur: j, st, partie: p } = m, T = p.terre, l = [];
  if (m.mort || m.duel || m.imite || m.danse || m.dodo) return l;
  const pretChef = b => +(b.role === 'chef' && ecoute(m, b) && (T.amis >= POUR_LE_CHEF || T.vaincus >= POUR_LE_CHEF));
  const b = m.betes.filter(b => !b.allie && !b.ami && !b.soumis && !b.fuite && ecart(b, j) < 2.6 && b.role !== 'voleur').sort((a, c) => pretChef(c) - pretChef(a) || ecart(a, j) - ecart(c, j))[0]; // le chef passe avant ses villageois
  if (b && ecoute(m, b)) {
    const chef = b.role === 'chef';
    if (b.role !== 'chasseur' && b.mode !== 'chasse' && !b.tImite && (!chef || T.amis >= POUR_LE_CHEF)) l.push({ id: 'imiter', txt: 'Imiter', b });
    if (arme(m) && (!chef || T.vaincus >= POUR_LE_CHEF)) l.push({ id: 'attaquer', txt: chef || b.role === 'peuple' ? 'Défier' : 'Attaquer', b });
  }
  const a = st.plantes && m.arbres.find(a => a.n > 0 && dist(a, j) < j.r + 2.2);
  if (a) l.push({ id: 'secouer', txt: 'Secouer', a });
  if (dist(T.taniere, j) < 2.6 && !m.betes.some(o => o.cible === j)) l.push({ id: 'dormir', txt: 'Dormir' });
  else if (p.social === 'solo' && abri(m, j) && dist(T.taniere, j) > 14 && !m.betes.some(o => o.role === 'chasseur' && dist(o, j) < 12)) l.push({ id: 'nicher', txt: 'Se nicher' });
  if (p.bande && arme(m)) {
    if (m.ordre) l.push({ id: 'suivre', txt: 'Suis-moi !' });
    else { const o = proie(m); if (o) l.push({ id: 'ordre', txt: 'Attaque !', b: o }); }
  }
  return l.slice(0, 3);
}
/** Cible d'un ordre : d'abord ce qui menace la bande, puis la proie la plus proche (en bande carnivore). */
function proie(m) {
  const j = m.joueur, l = m.betes.filter(b => attaquable(b) && dist(b, j) < 12).sort((a, b) => dist(a, j) - dist(b, j));
  return l.find(b => b.cible) ?? (m.st.viande ? l.find(b => b.role === 'proie') : null) ?? null;
}

function agir(m, id) {
  const { joueur: j, partie: p, st } = m, a = actions(m).find(a => a.id === id);
  if (!a) return;
  if (id === 'imiter') imiter(m, a.b);
  if (id === 'attaquer') { j.surprise = j.elan > 0; engager(m, a.b, j.surprise); }
  if (id === 'ordre') { m.ordre = a.b; evt(m, 'ordre', { x: a.b.x, y: a.b.y, b: a.b }); }
  if (id === 'suivre') { m.ordre = null; evt(m, 'suivre'); }
  if (id === 'dormir') { m.dodo = 2.4; j.vx = j.vy = 0; evt(m, 'dodo'); }
  if (id === 'nicher') { p.terre.taniere = { x: j.x, y: j.y }; evt(m, 'nid', { x: j.x, y: j.y }); }
  if (id === 'secouer') {
    for (let n = Math.min(a.a.n, st.bras ? 4 : 2); n > 0; n--) { a.a.n--; const q = m.alea() * TAU, R = a.a.geant ? 2.6 : 1.8; m.fruits.push({ x: a.a.x + Math.cos(q) * R, y: a.a.y + 0.6 + Math.abs(Math.sin(q)) * R, h: 2 + m.alea(), t: 40, ph: m.alea() * 9 }); }
    evt(m, 'secoue', { x: a.a.x, y: a.a.y, a: a.a });
    // Le bruit réveille le gardien, sauf si l'on agit caché
    const g = a.a.geant && !j.cachee && m.betes.find(b => b.arbre === a.a && !b.ami);
    if (g && !g.cible && !j.protege) { g.cible = j; g.chasse = 0; g.repos = 0; evt(m, 'repere', { b: g, cible: j }); }
  }
}

function dormir(m, dt) {
  m.dodo = Math.max(0, m.dodo - dt);
  if (m.dodo) return;
  const j = m.joueur;
  j.pv = j.pvMax; j.protege = 2;
  for (const b of m.betes) { if (b.allie) { b.pv = b.pvMax; if (b.role === 'petit') b.age += 15; } b.cible = null; }
  evt(m, 'reveil');
}

function crier(m) {
  const j = m.joueur;
  m.tCri = 18; evt(m, 'cri', { x: j.x, y: j.y });
  for (const b of m.betes) if (!b.allie && !b.ami && !b.soumis && ecart(b, j) < 9 && b.role !== 'peuple' && b.role !== 'chef' && b.r < j.r * 1.45) { b.menace = j; b.fuite = 3; b.cible = null; b.butin = null; b.repos = 5; }
}

// ───────────── Coquilles, partenaire, vie et mort ─────────────

function pieceInconnue(m) {
  const reste = Object.keys(PIECES2).filter(id => !m.partie.debloque.includes(id) && !estBouche(id));
  if (!arme(m) && reste.includes('cornes')) return 'cornes';
  const facile = ['cornes', 'longuespattes', 'oreilles', 'bras', 'plumes', 'queue'].filter(id => reste.includes(id)), l = facile.length > 1 ? facile : reste;
  return l[Math.floor(m.alea() * l.length)];
}

function objets(m, dt) {
  const { partie: p, joueur: j } = m;
  j.chasseurs = m.betes.filter(b => b.cible === j).length;
  if (!m.capsule) {
    if ((m.tCapsule -= dt) <= 0) {
      m.tCapsule = 50;
      // Les coquilles se cachent dans les herbes, à portée de marche
      const id = pieceInconnue(m), h = m.herbes.filter(h => dist(h, j) > 12 && dist(h, j) < 42), o = h[Math.floor(m.alea() * h.length)];
      if (id && o) { m.capsule = { x: o.x, y: o.y, id }; evt(m, 'coquille'); }
    }
  } else if (dist(m.capsule, j) < j.r + 0.9) {
    p.debloque.push(m.capsule.id); evt(m, 'trouve', { ...m.capsule }); m.capsule = null; m.tCapsule = 50;
  }
  if (p.perdue && dist(p.perdue, j) < j.r + 0.9) {
    const { piece } = p.perdue, remise = p.corps.pieces.length < 8 + p.terre.niveau;
    if (remise) { p.corps.pieces.push(piece); majCorps(m); } else p.adn += PIECES2[piece.id].cout * MODES[p.social].prix;
    evt(m, 'recupere', { x: j.x, y: j.y, id: piece.id, remise }); p.perdue = null;
  }
  const q = m.partenaire;
  if (q && dist(q, j) < q.r + j.r + 0.7) {
    m.danse = 2.4; m.centre = { x: (q.x + j.x) / 2, y: (q.y + j.y) / 2 };
    j.pv = j.pvMax; j.protege = 3; j.vx = j.vy = 0;
    for (const b of m.betes) if (!b.allie && b.cible) { b.cible = null; b.mode = 'balade'; b.repos = 6; }
    evt(m, 'danse', { x: q.x, y: q.y });
  }
}

export const peutChanter = m => !m.mort && !m.partenaire && !m.danse && !m.tChant && !m.duel && !m.imite && !m.dodo && m.partie.adn >= PRIX_CHANT(m.partie);

function chanter(m) {
  const { joueur: j, partie: p } = m, solo = p.social === 'solo', [min, max] = solo ? [38, 54] : [17, 24];
  let o = null;
  for (let i = 0; i < 60 && !o; i++) {
    const a = m.alea() * TAU, d = min + m.alea() * (max - min), c = { x: j.x + Math.cos(a) * d, y: j.y + Math.sin(a) * d };
    if (c.x > TERRAIN.mer + 4 && c.x < TERRAIN.L - 5 && c.y > 5 && c.y < TERRAIN.H - 5 && dist(c, VILLAGE) > VILLAGE.r + 3) o = c;
  }
  o ??= { x: borne(j.x + (j.x < 75 ? 40 : -40), 16, TERRAIN.L - 6), y: 42 };
  m.tChant = 6;
  m.partenaire = { role: 'partenaire', allie: true, esp: { nom: p.nom }, corps: { ...p.corps, c1: p.corps.c2, c2: p.corps.c1 }, ...o, vx: 0, vy: 0, r: j.r * 0.95, sens: 1, ph: 0, pv: 9, pvMax: 9, tMal: 0, bouche: 0 };
  m.betes.push(m.partenaire);
  // Les rôdeurs entendent aussi ; seule, la route est surveillée
  if (solo) for (const f of [0.45, 0.8].slice(0, p.terre.niveau > 1 ? 2 : 1)) creerBete(m, chasseurAuHasard(m), j.x + (o.x - j.x) * f + (m.alea() - 0.5) * 8, j.y + (o.y - j.y) * f + (m.alea() - 0.5) * 8);
  evt(m, 'chant', { x: j.x, y: j.y });
}

function danser(m, dt) {
  const { joueur: j, partenaire: q, centre: c } = m;
  m.danse = Math.max(0, m.danse - dt);
  for (const [b, s] of [[j, -1], [q, 1]]) { b.x += (c.x + s * 1.5 - b.x) * Math.min(1, 8 * dt); b.y += (c.y - b.y) * Math.min(1, 8 * dt); b.sens = -s; b.geste = 'danse'; b.vx = b.vy = 0; }
  if (m.danse) return;
  j.geste = null;
  m.betes = m.betes.filter(b => b !== q); m.partenaire = null;
  evt(m, 'ponte');
}

/** À la fermeture de l'éditeur : nouvelle génération. En bande, un petit naît. */
export function naitre(m) {
  const p = m.partie;
  p.generation++;
  if (p.social === 'bande' && p.bande + p.terre.petits < tailleBande(p)) { p.terre.petits++; evt(m, 'petit'); }
  majCorps(m); rassembler(m);
  m.joueur.protege = 3; m.joueur.pv = m.joueur.pvMax;
}

function relever(m) {
  const { joueur: j, partie: p } = m, b = membres(m).sort((a, b) => dist(a, j) - dist(b, j))[0];
  if (!b) return false;
  b.fini = true; p.bande--;
  evt(m, 'releve', { x: j.x, y: j.y, c: p.corps.c1, reste: p.bande });
  Object.assign(j, { x: b.x, y: b.y, vx: 0, vy: 0, pv: j.pvMax, protege: 3, tMal: 0 });
  m.betes = m.betes.filter(o => o !== b);
  return true;
}
function mourir(m) {
  const { partie: p, joueur: j } = m, adn = p.adn;
  m.mort = true; p.morts++; p.adn = 0;
  const oubliee = p.perdue?.piece.id ?? null, seule = (q, test) => test(q.id) && p.corps.pieces.filter(o => test(o.id)).length === 1;
  p.perdue = null;
  const i = p.corps.pieces.findLastIndex(q => !seule(q, estBouche) && !seule(q, estPatte)); // jamais la dernière bouche ni les dernières pattes
  if (i >= 0) p.perdue = { piece: p.corps.pieces.splice(i, 1)[0], x: j.x, y: j.y };
  m.betes = m.betes.filter(b => b.role !== 'partenaire'); m.partenaire = null; m.ordre = null;
  for (const b of m.betes) if (b.cible === j) { b.cible = null; b.mode = 'balade'; }
  evt(m, 'mort', { x: j.x, y: j.y, c: p.corps.c1, par: m.coupable, adn, laissee: p.perdue?.piece.id ?? null, oubliee });
}

/** On repart de la tanière. */
export function renaitre(m) {
  const { joueur: j, partie: p } = m;
  m.mort = false;
  p.bande = p.social === 'bande' ? 1 : 0; p.terre.petits = 0;
  Object.assign(j, { ...p.terre.taniere, vx: 0, vy: 0, tMal: 0, tCharge: 0, faim: 0, protege: 4, geste: null });
  m.betes = m.betes.filter(b => !b.allie && (b.role !== 'chasseur' || dist(b, j) > 14));
  majCorps(m); j.pv = j.pvMax; rassembler(m);
}
