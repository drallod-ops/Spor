// Face-à-face : on parle, on impressionne et on se bat avec le corps. Un doigt, cinq gestes. Sans affichage.
//   haut = tenir tête (il te craint) · bas = apaiser (il t'aime) · tap = chanter (il t'aime) · avant = frapper · arriere = s'en aller
import { NATURE } from './regions.js';

const borne = (v, a, b) => Math.max(a, Math.min(b, v));
const evt = (m, t, o = {}) => m.evts.push({ t, ...o });
export const PARADE = { haute: 'bas', basse: 'haut', charge: 'arriere' };
const POSES = { haut: [0, 1], bas: [0, -1], avant: [1, 0], arriere: [-1, 0], tap: [0, 0.25], neutre: [0, 0] };

/** Geste du doigt, avec un peu d'inertie pour ne pas trembler entre deux zones. */
export function zoneDe(g, avant = 'neutre') {
  if (!g) return 'neutre';
  const n = Math.hypot(g.x, g.y); if (n < (avant === 'neutre' ? 0.42 : 0.3)) return 'neutre';
  const v = Math.abs(g.y) * (avant === 'haut' || avant === 'bas' ? 1.25 : 1) >= Math.abs(g.x);
  return v ? (g.y > 0 ? 'haut' : 'bas') : g.x > 0 ? 'avant' : 'arriere';
}

/** Aplomb du joueur : taille, bande, cornes, réputation. */
export const prestance = (m, soutien = 0) => (0.78 + 0.11 * m.partie.terre.niveau) * (m.partie.social === 'solo' ? 1.22 : 0.88 + 0.1 * soutien) + m.st.panache + (m.partie.terre.heritage === 'chasseur' ? 0.12 : 0);

/** file = ceux qui attendent derrière lui pour prendre sa place ; rancune = 0 à 4, ce qu'il a contre toi ; relais = la bagarre continue avec un autre. */
export function ouvrir(m, b, { surprise = 0, epreuve = null, soutien = 0, file = [], agresseur = false, rancune = 0, relais = null } = {}) {
  const n = NATURE[b.espece], { joueur: j, st } = m, fauve = n.role === 'chasseur';
  // Le joueur est toujours à gauche : glisser vers la droite, c'est toujours avancer
  Object.assign(j, { vx: 0, vy: 0, tCharge: 0, sens: 1 }); Object.assign(b, { vx: 0, vy: 0, fuite: 0, sens: -1 });
  const hostile = fauve || epreuve === 'duel' || b.cible === j || surprise > 0 || !!relais;
  m.duel = {
    b, n, t: 0, centre: { x: (j.x + b.x) / 2, y: (j.y + b.y) / 2 }, zone: 'neutre', depuis: 0, entree: null, gx: 0, gy: 0, pose: [0, 0], epreuve, soutien, combat: hostile, fauve, file, agresseur, rancune, relais,
    coeur: epreuve ? (epreuve === 'ami' ? 12 : 0) : fauve || rancune || relais ? 0 : borne(14 + 0.36 * b.c + (b.ami ? 36 : 0) - (surprise ? 20 : 0), 0, 58),
    foudre: borne(0.5 * (b.k ?? 0) - (epreuve === 'duel' ? 10 : 0) + (relais ? 12 * relais.vaincus : 0), 0, 45), garde: relais ? relais.garde : st.carapace, tFrappe: 0, parades: 0, coups: 0, danses: 0, pris: 0, serie: 0,
    signe: null, dernier: null, suite: [], pause: relais ? 0.5 : 0.75, fin: null, tFin: 0, choix: null, secours: relais?.secours ?? false, pardon: st.plumes, bouscule: false, patience: rancune ? 2 : 3,
  };
  const d = m.duel;
  if (epreuve === 'ami') d.suite = ['appel', n.special === 'danse' ? 'appel' : n.special];
  evt(m, 'duel', { b, surprise, epreuve, rancune, relais: !!relais, reste: file.length });
  if (relais) d.suite = ['attaque'];
  else if (surprise) { d.zone = 'avant'; toucher(m, d, 1 + surprise, 'surprise'); d.suite = [d.coups && st.electrique ? 'ouverture' : 'attaque']; }
  else if (st.electrique && hostile) { evt(m, 'zap', { x: b.x, y: b.y }); d.suite = ['ouverture']; d.etourdi = true; }
  else if (hostile && !d.suite.length) d.suite = ['menace'];
}

export const humeur = d => (d.combat ? (d.foudre >= 70 ? 'tremble' : 'hostile') : d.coeur >= 45 ? 'amical' : d.foudre > 24 && d.foudre > d.coeur + 12 ? 'impressionne' : 'mefiant');
const finir = (m, d, issue, t = 1.1) => { if (d.fin) return; d.fin = issue; d.tFin = t; d.signe = null; evt(m, 'issue', { issue, b: d.b, rancune: d.rancune, reste: d.file.length }); };

// ───────────── Ce que font tes gestes ─────────────

const tendresse = (m, d, n) => { const { st, partie: p } = m; return n > 0 ? n * (d.fauve ? 0.4 : 1) * (p.terre.heritage === 'paisible' ? 1.18 : 1) * (st.plumes ? 1.12 : 1) * (d.combat ? 0.55 : 1) * (d.rancune ? 0.7 : 1) * (d.b.car === 'farceur' ? 1.1 : 1) * (d.n.deteste?.includes('viande') && !st.plantes ? 0.88 : 1) : n; };
const frayeur = (d, n) => (n > 0 ? n * (d.b.car === 'timide' ? 1.3 : d.b.car === 'brave' ? 0.75 : 1) * (d.epreuve ? 0.8 : 1) : n);
/** Ce que chaque attitude changerait, là, maintenant : [amitié, crainte] avant caractère. */
function effets(m, d) {
  const s = d.signe, n = d.n, r = rapport(m, d), menace = s.type === 'menace';
  return {
    haut: menace ? (r >= 0.8 ? [n.fier ? 11 : n.timide ? -8 : 0, (d.combat ? 15 : 21) * r] : [0, 5]) : [n.fier ? 8 : d.combat ? 0 : n.timide ? -10 : -4, (s.etourdi ? 20 : d.combat ? 12 : 16) * r],
    bas: [n.fier ? -5 : n.timide ? 14 : 10, n.fier ? -9 : -4],
    tap: [([8, 6, 4][s.chants ?? 0] ?? 0) + (d.soutien ? 1.5 : 0), 0],
  };
}
const blessure = (d, premier) => (d.n.fier ? -4 : premier ? -22 : -9); // ce qu'un coup coûte en amitié
/** Le même calcul, arrondi, pour l'afficher avant même que le joueur choisisse : { geste: [amitié, crainte] }. */
export function apercu(m) { const d = m.duel, e = { ...effets(m, d), avant: [blessure(d, !d.combat), 6] }; return Object.fromEntries(Object.entries(e).map(([z, [c, k]]) => [z, [Math.round(tendresse(m, d, c)), Math.round(frayeur(d, k))]])); }
function prendre(m, d, z) { const [c, k] = effets(m, d)[z]; if (c) aimer(m, d, c); if (k && !d.fin) craindre(m, d, k); }

function aimer(m, d, n) {
  n = tendresse(m, d, n);
  d.coeur = borne(d.coeur + n, 0, 100);
  if (n > 0 && d.coeur >= 45 && d.combat && !d.fauve && d.epreuve !== 'duel') { d.combat = false; evt(m, 'calme', { b: d.b }); }
  evt(m, 'coeur', { n: Math.round(n) });
  if (d.coeur >= 100) finir(m, d, 'ami');
}
function craindre(m, d, n) {
  n = frayeur(d, n); d.foudre = borne(d.foudre + n, 0, 100); evt(m, 'foudre', { n: Math.round(n) });
  if (d.foudre >= 100) finir(m, d, 'soumis');
}
const rapport = (m, d) => borne(prestance(m, d.soutien) / (d.n.prest * (1 + 0.16 * d.file.length)), 0.4, 1.7); // bien entouré, on a moins peur
export const quiGagne = m => rapport(m, m.duel);
/** Ceux qui attendent leur tour ne restent pas les bras croisés : ils serrent les rangs et mordent dès qu'ils peuvent. */
const renforts = d => Math.min(3, d.file.length);

function toucher(m, d, k, res) {
  const { st, joueur: j } = m, b = d.b; d.tFrappe = 0.26; j.bouche = 1;
  if (!st.force) { craindre(m, d, 2); evt(m, 'coup', { res: 'mou', x: b.x, y: b.y, b }); return; }
  const premier = !d.combat, n = st.force * k * (1 + 0.28 * d.soutien);
  if (premier) { d.combat = true; d.traitre = d.coeur >= 45 || d.epreuve === 'ami'; if (!d.epreuve && !d.agresseur) { d.agresseur = true; m.alarmer?.(d); } }
  b.pv -= n; b.tMal = 0.35; d.coups++;
  aimer(m, d, blessure(d, premier)); craindre(m, d, 3 + 3.2 * k);
  evt(m, 'coup', { res, n, x: b.x, y: b.y, b, premier });
  if (b.pv <= 0) { b.pv = 0; d.fin = null; finir(m, d, 'aterre', 0.9); }
}

/** Trois maladresses et il se lasse : une conversation, ça se mérite. */
function lasser(m, d) { if (d.combat || d.fin) return; d.patience--; evt(m, 'patience', { reste: d.patience, b: d.b }); if (d.patience <= 0) finir(m, d, 'ennui', 0.9); }

/** Avancer = frapper. Bien placé, ça fait mal ; à contretemps, l'autre pare et réplique. */
function frapper(m, d) {
  const s = d.signe, type = s?.type;
  if (type === 'defi') { s.pos += 0.2; return; }
  if (type === 'attaque') {
    const reste = s.duree - s.t;
    if (reste < 0.24 && m.st.force) { toucher(m, d, 1.6, 'contre'); evt(m, 'contre', { x: d.b.x, y: d.b.y }); ouverture(m, d, true); } else { toucher(m, d, 0.35, 'pare'); }
    return;
  }
  if (type === 'ouverture') { s.n++; s.fait = 'avant'; s.t = Math.min(s.t, s.duree - 0.75); const max = (s.etourdi ? 3 : 2) - +(d.file.length > 0); toucher(m, d, s.n === 3 ? 1.35 : 1, s.n === max ? 'enchaine' : 'bien'); if (s.n >= max || !m.st.force) clore(m, d, 0.5, d.file.length ? 'attaque' : null); return; }
  if (type === 'menace') { toucher(m, d, 1.15, 'bien'); clore(m, d, 0.55, 'attaque'); return; }
  if (d.combat) { toucher(m, d, 0.3, 'pare'); if (!d.fin && !d.suite.includes('attaque')) d.suite.unshift('attaque'); return; }
  // Un premier geste brusque pendant une politesse n'est qu'une maladresse ; le second est un coup bas
  if (!d.bouscule) { d.bouscule = true; aimer(m, d, -8); craindre(m, d, 3); repondre(m, d, 'bouscule'); clore(m, d, 0.6); lasser(m, d); return; }
  toucher(m, d, 1.4, 'traitre'); clore(m, d, 0.7, 'menace');
}

/** S'en aller : on quitte poliment une conversation ; une bagarre, il faut l'avoir vue venir, puis rompre deux fois. */
function partir(m, d) {
  if (!d.combat) { finir(m, d, 'partir', 0.7); return; }
  if (d.epreuve === 'duel' || !d.parades) { craindre(m, d, -6); repondre(m, d, 'retenu'); clore(m, d, 0.45, 'attaque'); return; }
  if (++d.serie >= 2) { finir(m, d, 'paix'); return; }
  repondre(m, d, 'espace'); clore(m, d, 0.45);
}
function clore(m, d, pause = 0.5, suite = null) { if (d.fin) return; d.dernier = d.signe?.type ?? d.dernier; d.signe = null; d.pause = pause; d.pose = [0, 0]; if (suite) d.suite = [suite]; }
const repondre = (m, d, res, txt) => evt(m, 'reponse', { res, txt, b: d.b });

// ───────────── Ce que fait l'autre ─────────────

const tirer = (m, poids) => { let r = m.alea() * Object.values(poids).reduce((a, b) => a + b, 0); for (const [k, v] of Object.entries(poids)) if ((r -= v) < 0) return k; return Object.keys(poids)[0]; };

function signer(m, d) {
  const h = humeur(d), n = d.n, sp = n.special && n.special !== 'danse' ? n.special : null; let t = d.suite.shift();
  if (!t && !d.combat && d.coeur >= 45 && (!d.danses || (d.dernier !== 'danse' && m.alea() < 0.5))) t = 'danse';
  if (!t) {
    const P = { hostile: { attaque: 6, menace: d.fauve ? 1 : 2, ouverture: 0.8 }, tremble: { attaque: 1.6, menace: 1, ouverture: 3 }, mefiant: { menace: 2.2, appel: 3, ouverture: 1.6 }, impressionne: { menace: 2.4, appel: 0.8, ouverture: 3 }, amical: { appel: 3, ouverture: 1.2 } }[h];
    if (sp && !d.combat && h !== 'impressionne') P[sp] = sp === 'offre' ? 2.4 : 2.8; if (sp === 'defi' && d.combat && !d.fauve) P.defi = 1.2;
    if (d.dernier !== 'attaque') delete P[d.dernier]; t = tirer(m, P);
  }
  const T = n.tempo * (1 - 0.02 * m.partie.terre.niveau) * m.st.lecture, s = d.signe = { type: t, t: 0, duree: 1.9 * T, n: 0, tenu: {} };
  if (t === 'appel') { s.geste = tirer(m, { haut: 1, bas: 1, tap: 1 }); s.duree = 2.1 * T; if (d.b.car === 'farceur' && m.alea() < 0.35) s.feinte = tirer(m, { haut: 1, bas: 1, tap: 1 }); d.pose = POSES[s.geste]; }
  if (t === 'menace') { s.duree = 2.1 * T; d.pose = [0.25, 1]; }
  if (t === 'attaque') preparer(m, d, s, 1.18 * T);
  if (t === 'ouverture') ouverture(m, d, d.etourdi);
  if (t === 'danse') { d.danses++; const N = borne(2 + d.danses + (n.role === 'chef' ? 1 : 0) - (m.partie.terre.heritage === 'paisible' ? 1 : 0), 3, 6), pas = n.role === 'chef' || n.fier ? 0.56 : n.timide ? 0.72 : 0.62; Object.assign(s, { pas, suite: Array.from({ length: N }, () => tirer(m, { haut: 1, bas: 1, tap: 1 })), i: -1, notes: Array(N).fill(null), duree: pas * (2 * N + 2.2) }); d.pose = [0, 0]; }
  if (t === 'regard') { s.duree = 1.9 + m.alea() * 0.9; d.pose = [0.3, 0.1]; }
  if (t === 'defi') { s.duree = 3.4; s.pos = 0; d.pose = [0.7, 0]; }
  if (t === 'offre') { const o = m.marchandise?.(d) ?? { g: 'coquille', prix: 12 }; Object.assign(s, { objet: o, prix: o.prix, patience: 2, duree: 6 }); d.pose = [0.15, 0.2]; }
  evt(m, 'signe', { type: s.type, geste: s.geste, coup: s.coup, b: d.b });
}
function preparer(m, d, s, duree) {
  const l = d.n.coups; s.coup = l[Math.floor(m.alea() * l.length)]; s.duree = duree; s.t = 0;
  s.suivants ??= d.n.role === 'chef' ? 1 + +(m.alea() < 0.45) : d.fauve ? +(m.alea() < 0.7) + +(m.alea() < 0.2 + 0.05 * m.partie.terre.niveau) : d.n.fier || d.b.vengeur ? +(m.alea() < 0.5) : 0;
  if (!s.compte) { s.compte = true; s.suivants += renforts(d); } s.duree *= 1 - 0.05 * renforts(d); // à plusieurs, les coups s'enchaînent
  s.feinte = l.length > 1 && (d.n.role === 'chef' || d.n.fier || d.n.furtif) && m.alea() < 0.22 ? l[(l.indexOf(s.coup) + 1) % l.length] : null;
  d.pose = { haute: [-0.35, 1], basse: [-0.2, -1], charge: [-1, 0] }[s.coup];
}
function ouverture(m, d, etourdi) { d.etourdi = false; d.signe = { type: 'ouverture', t: 0, duree: etourdi ? 1.9 : 2.1, n: 0, tenu: {}, etourdi: !!etourdi, chants: 0 }; d.pose = etourdi ? [-0.3, -0.15] : [-0.15, 0]; if (etourdi) evt(m, 'etourdi', { b: d.b }); }

const SIGNES = {
  appel(m, d, s, dt, tap) {
    if (s.feinte && s.t > 0.55) { s.geste = s.feinte; s.feinte = null; s.t = 0.1; d.pose = POSES[s.geste]; evt(m, 'signe', { type: 'appel', geste: s.geste, b: d.b, feinte: true }); return; }
    const fait = tap ? 'tap' : d.entree && d.entree !== 'neutre' ? d.entree : null;
    if (fait && s.t > 0.15) {
      if (fait === s.geste) { const vite = s.t < 0.95; aimer(m, d, (vite ? 14 : 11) * (d.n.role === 'clan' && d.n.region === 'prairie' ? 1.2 : 1)); repondre(m, d, vite ? 'parfait' : 'bien'); clore(m, d, 0.55); }
      else if (fait === 'haut' && rapport(m, d) >= 0.8) { aimer(m, d, -6); craindre(m, d, 9 * rapport(m, d)); repondre(m, d, 'impressionne'); clore(m, d, 0.5); } // refuser de jouer et se dresser : ça aussi, ça impressionne
      else if (d.pardon) { d.pardon = false; repondre(m, d, 'pardon'); } else { aimer(m, d, -4); repondre(m, d, 'rate'); clore(m, d, 0.6); lasser(m, d); }
    } else if (s.t > s.duree) { aimer(m, d, -3); repondre(m, d, 'lent'); clore(m, d, 0.4); lasser(m, d); }
  },
  menace(m, d, s, dt) {
    if (d.zone !== 'neutre' && d.zone !== 'avant' && s.t > 0.2) {
      const z = d.zone, q = s.tenu[z] = (s.tenu[z] ?? 0) + dt; if (q < 0.75) return;
      if (z === 'arriere') { partir(m, d); return; }
      const ok = rapport(m, d) >= 0.8; prendre(m, d, z);
      if (z === 'haut') { repondre(m, d, ok ? 'teteTenue' : 'pasImpressionne'); clore(m, d, 0.5, ok ? (d.combat || d.n.fier ? 'ouverture' : null) : d.combat ? 'attaque' : null); }
      else if (d.n.fier) { repondre(m, d, 'mepris'); clore(m, d, 0.5, d.combat ? 'attaque' : null); lasser(m, d); } else { repondre(m, d, 'apaise'); clore(m, d, 0.5, d.combat && !d.fauve ? 'ouverture' : null); }
      return;
    }
    if (s.t > s.duree) { craindre(m, d, -6); repondre(m, d, 'fige'); clore(m, d, 0.35, d.combat ? 'attaque' : null); }
  },
  attaque(m, d, s) {
    const j = m.joueur, b = d.b;
    if (s.feinte && s.t > s.duree * 0.5) { s.coup = s.feinte; s.feinte = null; s.t = 0; s.duree = Math.max(0.72, s.duree * 0.72); d.pose = { haute: [-0.35, 1], basse: [-0.2, -1], charge: [-1, 0] }[s.coup]; evt(m, 'signe', { type: 'attaque', coup: s.coup, b, feinte: true }); return; }
    if (s.t < s.duree) return;
    b.bouche = 1; const bonne = PARADE[s.coup], ok = d.zone === bonne || (d.avant === bonne && d.depuis < 0.12), parfait = ok && d.zone === bonne && d.depuis <= 0.3 * m.st.esquive;
    evt(m, 'impact', { coup: s.coup, ok, b });
    if (!ok) {
      if (d.garde) { d.garde = false; evt(m, 'bloque', { x: j.x, y: j.y }); }
      else { j.pv = Math.max(0, j.pv - d.n.dg - +(d.file.length > 0)); j.tMal = 0.5; d.pris++; m.coupable = b.espece; craindre(m, d, -7); evt(m, 'mal', { x: j.x, y: j.y, joueur: true }); if (j.pv <= 0) { if (!m.secourir?.(d)) finir(m, d, 'perdu', 0.9); else ouverture(m, d, true); return; } if (j.pv <= 1 && m.secourir?.(d)) { ouverture(m, d, true); return; } }
    } else {
      d.parades++; evt(m, 'esquive', { res: parfait ? 'parfait' : 'bien', x: j.x, y: j.y });
      if (d.n.fier) aimer(m, d, 4);
      if (parfait) { if (m.st.poison) { b.pv -= 1; evt(m, 'pouet', { x: b.x, y: b.y }); if (b.pv <= 0) { b.pv = 0; finir(m, d, 'aterre', 0.9); return; } } ouverture(m, d, true); return; }
    }
    if (d.fauve && !m.st.force && d.parades >= 4) { finir(m, d, 'lasse'); return; }
    if (s.suivants > 0) { s.suivants--; preparer(m, d, s, Math.max(0.78, s.duree * 0.82)); evt(m, 'signe', { type: 'attaque', coup: s.coup, b }); return; }
    const seul = !d.file.length; d.dernier = 'attaque'; if (seul ? ok || m.alea() < 0.5 : ok && m.alea() < 0.6) ouverture(m, d, false); else clore(m, d, seul ? 0.45 : 0.3, seul ? null : 'attaque');
  },
  ouverture(m, d, s, dt, tap) {
    if (tap && !s.fait) s.fait = 'tap';
    if (tap && s.fait === 'tap') { prendre(m, d, 'tap'); s.chants++; evt(m, 'chante', { x: m.joueur.x, y: m.joueur.y }); s.t = Math.min(s.t, s.duree - 0.55); if (s.chants >= 3) clore(m, d, 0.4); return; }
    const z = d.zone;
    if (!s.fait && ['haut', 'bas', 'arriere'].includes(z)) {
      if ((s.tenu[z] = (s.tenu[z] ?? 0) + dt) < 0.42) return;
      if (z === 'arriere') { partir(m, d); return; }
      prendre(m, d, z); repondre(m, d, z === 'haut' ? 'impressionne' : d.n.fier ? 'mepris' : 'apaise'); clore(m, d, 0.45); return;
    }
    if (s.t > s.duree) clore(m, d, 0.25);
  },
  danse(m, d, s, dt, tap) {
    const N = s.suite.length, i = Math.floor(s.t / s.pas) - 1; // un temps de silence, il montre, un temps, à toi
    if (i !== s.i && i < N) { s.i = i; d.pose = POSES[s.suite[i]]; evt(m, 'temps', { g: s.suite[i], i, b: d.b }); }
    if (i >= N && !s.moi) { s.moi = true; d.pose = [0, 0]; evt(m, 'aToi'); }
    if (s.moi) {
      const t0 = s.pas * (N + 2), geste = tap ? 'tap' : d.entree && d.entree !== 'neutre' ? d.entree : null, large = 0.3 * s.pas / 0.62 + 0.06;
      if (geste) { let k = -1, e = 9; for (let q = 0; q < N; q++) if (s.notes[q] === null) { const x = Math.abs(s.t - t0 - q * s.pas); if (x < e) { e = x; k = q; } } if (k >= 0 && e < large) { const juste = s.suite[k] === geste; s.notes[k] = juste ? (e < 0.13 ? 2 : 1) : 0; evt(m, 'note', { g: geste, i: k, juste, net: e < 0.13 }); if (juste) aimer(m, d, (s.notes[k] === 2 ? 42 : 35) / N); } }
      for (let q = 0; q < N; q++) { const x = t0 + q * s.pas; if (s.notes[q] === null && s.t > x + large) { s.notes[q] = 0; evt(m, 'note', { i: q, juste: false }); } if (s.t >= x && s.t - dt < x) evt(m, 'battement', { i: q }); }
      if (s.notes.every(v => v !== null)) { const ok = s.notes.filter(Boolean).length; repondre(m, d, ok === N ? 'danseParfaite' : ok >= N - 1 ? 'bien' : 'rate'); if (ok === N) aimer(m, d, 10); else if (ok < N / 2) aimer(m, d, -5); clore(m, d, 0.7); if (ok < N / 2) lasser(m, d); }
    }
  },
  regard(m, d, s, dt, tap) {
    if (s.t < 0.5) { d.fige = d.zone; return; }
    if (tap || d.zone !== d.fige) { aimer(m, d, -7); craindre(m, d, 7); repondre(m, d, 'sursaut'); clore(m, d, 0.7); lasser(m, d); return; }
    if (s.t > s.duree) { aimer(m, d, 15); repondre(m, d, 'immobile'); clore(m, d, 0.45); }
  },
  defi(m, d, s, dt, tap) {
    const r = Math.sqrt(rapport(m, d)); if (tap) { s.pos += 0.125 * r; evt(m, 'pousse', { x: m.joueur.x, y: m.joueur.y }); }
    s.pos = borne(s.pos - (0.45 / r) * dt, -1, 1); d.pose = [0.7 - s.pos * 0.5, 0.05 * Math.sin(s.t * 20)];
    if (Math.abs(s.pos) < 1 && s.t < s.duree) return;
    if (s.pos > 0) { craindre(m, d, 21); aimer(m, d, 15); repondre(m, d, 'defiGagne'); clore(m, d, 0.7, 'ouverture'); } else { aimer(m, d, 6); craindre(m, d, -7); repondre(m, d, 'defiPerdu'); clore(m, d, 0.7); }
  },
  offre(m, d, s) {
    if (d.entree === 'bas') {
      if (m.partie.adn < s.prix) { aimer(m, d, -3); repondre(m, d, 'fauche'); clore(m, d, 0.6); return; }
      m.conclure?.(s); aimer(m, d, 16 + 5 * (2 - s.patience)); evt(m, 'marche', { objet: s.objet, prix: s.prix }); clore(m, d, 0.8); return;
    }
    if (d.entree === 'arriere') {
      if (--s.patience < 0) { aimer(m, d, -11); repondre(m, d, 'vexe'); clore(m, d, 0.7); lasser(m, d); return; }
      s.prix = Math.max(1, Math.round(s.prix * 0.68)); s.t = 0; evt(m, 'rabais', { prix: s.prix, patience: s.patience, b: d.b }); return;
    }
    if (s.t > s.duree) { aimer(m, d, -2); repondre(m, d, 'lent'); clore(m, d, 0.4); }
  },
};

/** Fait avancer le face-à-face. Renvoie l'issue quand tout est dit : ami, soumis, aterre, perdu, fuir, partir, paix, lasse, ennui. */
export function pasDuel(m, dt, e) {
  const d = m.duel, { joueur: j } = m, b = d.b, k = 1 - Math.exp(-7 * dt), ecart = j.r + b.r * 2.1;
  j.x += (d.centre.x - ecart / 2 - j.x) * k; b.x += (d.centre.x + ecart / 2 - b.x) * k; j.y += (d.centre.y - j.y) * k; b.y += (d.centre.y - b.y) * k;
  d.t += dt; d.tFrappe = Math.max(0, d.tFrappe - dt); for (const o of [j, b]) { o.tMal = Math.max(0, (o.tMal ?? 0) - dt); o.bouche = Math.max(0, (o.bouche ?? 0) - dt * 3); }
  d.gx = e.geste?.x ?? 0; d.gy = e.geste?.y ?? 0;
  const z = zoneDe(e.geste, d.zone); d.entree = null; if (z !== d.zone) { d.avant = d.zone; d.zone = z; d.depuis = 0; d.entree = z; } else d.depuis += dt;
  if (d.fin) { if ((d.tFin -= dt) <= 0) return d.fin; return null; }
  if (e.fuir) { finir(m, d, 'fuir', 0.15); return null; }
  if (d.t > 75) { finir(m, d, 'lasse'); return null; }
  if (d.entree === 'avant' && !d.tFrappe && d.signe?.type !== 'appel' && d.signe?.type !== 'danse' && d.signe?.type !== 'offre' && d.signe?.type !== 'regard') { frapper(m, d); if (d.fin) return null; }
  else if (d.entree === 'avant' && !d.tFrappe) { if (d.signe.type === 'regard' && d.signe.t < 0.5) return null; frapper(m, d); return null; } // frapper pendant une politesse : coup bas
  if (d.pause > 0) { if ((d.pause -= dt) <= 0) signer(m, d); return null; }
  const s = d.signe; if (!s) { signer(m, d); return null; }
  s.t += dt; SIGNES[s.type](m, d, s, dt, !!e.tap);
  return null;
}
