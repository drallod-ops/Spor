// Terre ferme à l'écran : la caméra, les bêtes qui prennent vie, les doigts et les compteurs. « o » apporte les outils communs de main.js.
import * as T from './terre.js';
import * as Son from './son.js';
import { CORPS, corpsJoueur } from './especes.js';
import { L as LT, H as HT, NATURE, ORDRE, REGIONS } from './regions.js';
import { HUMEUR_CLAN, SEUIL_AMI, SEUIL_CRAINTE, attitude, rancune } from './social.js';
import { acteur, animer, imagePiece, imageSilhouette } from './betes.js';
import { zoneDe } from './duel.js';
import { creerScene } from './scene.js';
import { des, dessinerBete, ENCRE, vignette as vignetteMer } from './dessin.js';
import { camper } from './sim.js';
import { surFace } from './face.js';
import { reactions } from './reactions.js';
import { panneaux } from './panneaux.js';

const { sin, cos, max, min, abs, hypot, PI, round, random, sqrt } = Math;
const borne = (v, a, b) => max(a, min(b, v)), dist = (a, b) => hypot(a.x - b.x, a.y - b.y);
const POLICE = 'ui-rounded, "SF Pro Rounded", system-ui, sans-serif';
const VIDE = { cri: false, action: null, choix: null, tap: false, fuir: false, vise: null, ordre: null };
export const VISAGE = { allie: 'content', ami: 'content', cordial: 'content', neutre: 'normal', mefiant: 'mefiant', hostile: 'colere', terrifie: 'peur', soumis: 'peur', disparu: 'normal' };

export function ecranTerre(o) {
  const { $, c } = o;
  let S = null, L = 1, H = 1, bas = 21, peint = '', secousse = 0, ralenti = 0, gel = null, tSaut = 0, tChante = 0, tFente = 0, tNuit = 0, hudVu = {}, bruitVu = 0;
  const cam = { x: 0, y: 0, s: 38, hz: 78, h: 4.7, d: 14 }, voulu = { ...VIDE }, mots = [], secoues = [];
  let acteurs = new WeakMap();
  const tactile = matchMedia('(pointer: coarse)').matches, calme = matchMedia('(prefers-reduced-motion: reduce)');
  const cle = b => (b.joueur || b.espece === 'joueur' ? 'joueur' : b.espece);

  // ───────────── Entrer dans une région ─────────────

  const attendre = ms => new Promise(f => setTimeout(f, ms));
  /** Rideau de nuit : il cache le temps de peindre la région. */
  async function rideau(titre, sous) { $('nuit-titre').textContent = titre; $('nuit-sous').textContent = sous; $('nuit').classList.add('la'); await attendre(420); }
  const lever = () => { $('nuit').classList.remove('la'); };

  function peindre(m) {
    const p = o.partie, R = m.R, qui = m.final ? [...ORDRE.map(r => REGIONS[r].chef), 'toupi', 'commere'] : [R.clan, R.chef, ...R.proies, R.rodeur, R.garde, 'commere', R.voleur, ...(m.visiteur ? [m.visiteur] : [])], signature = `${m.region}|${p.terre.graine}|${qui}`;
    for (const r of ORDRE) S.portraits(REGIONS[r].clan, CORPS[REGIONS[r].clan], r, r === m.region ? ['normal', 'content', 'mefiant', 'colere', 'peur'] : [VISAGE[attitude(T.peuple(m, REGIONS[r].clan))]]);
    S.portraits(R.chef, CORPS[R.chef], m.region, ['normal', 'content', 'peur']); S.portraits('commere', CORPS.commere, 'prairie', ['content', 'rire']);
    if (peint === signature) habiller(); else S.preparer(m.region, m.terrain, Object.fromEntries([['joueur', corpsJoueur(p.corps)], ...qui.map(e => [e, CORPS[e]])])); peint = signature; // rien n'a bougé : seul le joueur est repeint
  }
  /** Ouvre la région où se trouve le joueur. nouvelles = ce que raconte le matin, s'il vient de dormir ; cellule = { corps de nageur, pièces qui vont tomber }, s'il sort tout juste de l'eau ; marche = il arrive à pied de la région d'à côté. */
  async function entrer(nouvelles = null, cellule = null, marche = false) {
    const p = o.partie, R = REGIONS[p.terre.region];
    if (!S) { S = creerScene($('scene')); if (!S) return o.impossible(); }
    o.aller('nuit'); o.taire(true); $('nuit').classList.toggle('aube', !!cellule); await rideau(cellule ? 'La terre ferme' : p.terre.rassemblement && p.terre.region === 'prairie' ? 'Le Grand Rassemblement' : R.nom, cellule ? 'Respire un grand coup…' : marche ? R.devise : `Jour ${p.terre.jour}`);
    if (o.partie !== p) { lever(); return; } // on a quitté entre-temps
    if (p.perdue && !Number.isFinite(p.perdue.x)) p.perdue = null;
    o.monde = T.creerMonde(p); acteurs = new WeakMap(); taille(L, H); peindre(o.monde); remise(); camera(o.monde, 0);
    Son.ambiance(p.terre.niveau, p.terre.region); o.sauver(); lever();
    if (cellule) { envol = { t: 0, k: 0, ...cellule }; o.aller('cinema'); camera(o.monde, 0); if (calme.matches) atterrir(o.monde); } else if (nouvelles) P.matin(nouvelles); else if (!p.terre.atelier) o.ouvrirEditeur(); else o.aller('jeu');
  }
  /** Le joueur a changé de corps : il faut le repeindre. brouillon = vite fait, pendant qu'on modèle ; sauf = pièce tenue hors du corps. */
  function habiller(brouillon = false, sauf = -1) { const k = corpsJoueur(o.partie.corps); S.habiller('joueur', { ...k, fin: !brouillon, pieces: k.pieces.filter((_, i) => i !== sauf) }); }
  /** Une pièce a glissé le long du corps : on la déplace sans tout repeindre. */
  function glisser(i) { const M = S.squelette('joueur'), q = o.partie.corps.pieces[i], p = M.corps.pieces[i]; if (!p) return; if (q.u !== undefined && p.u !== undefined) { p.u = q.u; p.v = q.v; } S.reposer('joueur'); }
  /** De retour à la tanière après une mort. */
  function reprendre() { remise(); habiller(); camera(o.monde, 0); }
  function remise() { hudVu = {}; mots.length = secoues.length = 0; Object.assign(voulu, VIDE); gel = null; lacherTout(); ralenti = secousse = 0; $('contexte').replaceChildren(); $('choix').hidden = true; delete document.body.dataset.duel; }

  function taille(l, h) {
    L = l; H = h; S?.taille(l, h, min(2.5, max(1.5, devicePixelRatio || 1)) * o.nettete);
    bas = parseFloat(getComputedStyle($('actions')).bottom) || 12;
  }

  // ───────────── Caméra ─────────────

  function camera(m, dt) {
    const j = m.joueur, d = m.duel, k = v => (dt ? 1 - Math.exp(-v * dt) : 1), face = d?.b ?? (m.choix?.type === 'aterre' ? m.choix.b : null); let b;
    if (face) { const x = d ? d.centre : { x: (j.x + face.x) / 2, y: (j.y + face.y) / 2 }, haute = max(...[face, j].map(q => (S.squelette(cle(q))?.haut ?? 0) * q.r)), gros = max(1, (face.r + j.r * 1.05) / 2.3, haute * 0.4); /* la tête du plus grand reste sous les messages */ b = { x: x.x, y: x.y, s: H * 0.212 / gros, hz: H * 0.19, d: 9 }; b.h = H * 0.485 / b.s; }
    else {
      const pres = m.prise || m.danse || m.choix, s = pres ? H * 0.15 : max(H * 0.0975, L * 0.04) / m.st.vue;
      b = { x: j.x + j.vx * (m.prise ? 0.32 : 0.24) + (m.prise ? 0 : j.sens * 0.7), y: j.y + j.vy * 0.12, s, hz: H * 0.2, d: pres ? 11 : 14, h: H * 0.47 / s };
      if (m.final && !m.danse) { b.y -= 0.6; }
      if (envol) { b.s = H * 0.112; b.h = H * 0.47 / b.s; b.x = j.x + (envol.fini ? L * 0.23 / b.s : envol.pose ? 0 : 5 * (envol.k - 1)); }
      const l = L / 2 / s - 3; b.x = borne(b.x, l, LT - l); b.y = min(b.y, HT - 2.5);
    }
    cam.x += (b.x - cam.x) * k(face ? 6 : 5); cam.y += (b.y - cam.y) * k(5); for (const q of ['s', 'hz', 'h', 'd']) cam[q] += (b[q] - cam[q]) * k(face ? 5 : 3.6);
  }

  // ───────────── L'arrivée : elle jaillit de la mer et touche terre pour la première fois ─────────────

  let envol = null;
  const DEPART = 8.4, ELAN = 0.85, VOL = 1.5; // distance du saut, attente avant le jaillissement, durée du vol
  function atterrir(m) { // fin du vol : la voilà sur ses pattes
    const j = m.joueur; envol.pose = envol.t || 0.01; Son.jouer('aterre'); secousse = 1; S.particule({ type: 'lueur', x: j.x, y: j.y, z: 0.7, r: 4.5, vie: 0.5, coul: '#fffbe0' }); outils.onde({ x: j.x, y: j.y }, 4, '#fff3cf');
    for (let i = 0; i < 16; i++) S.particule({ type: 'poudre', x: j.x + (random() - 0.5), y: j.y + 0.1, z: 0.1, vx: (random() - 0.5) * 7, vz: 0.6 + random(), vie: 0.8, r: 0.9, coul: '#ffe9b8', alpha: 0.75, frein: 2 });
  }
  function jaillir(m, dt) {
    if (envol.fini) return; const j = m.joueur, e = envol, avant = e.t, x0 = j.x - DEPART; e.t += dt;
    const passe = t => avant < t && e.t >= t, eau = (n, v) => { for (let i = 0; i < n; i++) S.particule({ type: i % 3 ? 'etincelle' : 'poudre', x: x0 + (random() - 0.5) * 1.4, y: j.y + random() * 0.4, z: 0.1, vx: (random() - 0.35) * v * 0.7, vz: v * (0.5 + random() * 0.7), g: 9, vie: 0.9 + random() * 0.5, r: i % 3 ? 0.3 + random() * 0.3 : 0.8, coul: i % 2 ? '#e8fbff' : '#8fe0f2', va: 5 }); };
    if (!e.pose) {
      if (random() < dt * 14) S.particule({ type: 'onde', x: x0 + (random() - 0.5) * 0.6, y: j.y, r: 1.2 + random(), coul: '#ffffff', vie: 0.7 });
      if (passe(ELAN)) { Son.jouer('bond'); Son.jouer('secoue'); eau(34, 7); outils.onde({ x: x0, y: j.y }, 5, '#ffffff'); secousse = 0.6; }
      const u = borne((e.t - ELAN) / VOL, 0, 1); e.k = u + 0.09 * sin(u * 2 * PI); if (u > 0 && u < 0.5 && random() < dt * 30) S.particule({ type: 'etincelle', x: x0 + DEPART * e.k, y: j.y, z: sin(e.k * PI) * 4.3, vz: 0, g: 8, vie: 0.7, r: 0.3, coul: '#bff0ff' }); // il ralentit tout en haut
      if (u >= 1) atterrir(m);
    } else {
      const s = e.t - e.pose; if (passe(e.pose + 0.75)) { Son.jouer('niveau'); for (let i = 0; i < 26; i++) S.particule({ type: i % 4 ? 'etincelle' : 'coeur', x: j.x + (random() - 0.5) * 3, y: j.y + 0.2, z: 1.5 + random() * 1.5, vx: (random() - 0.5) * 3, vz: 1.5 + random() * 2.5, g: 3, vie: 1.4, r: 0.35, coul: ['#ffd257', '#ff8fb5', '#8fe0f2', '#a5ec9c'][i % 4], va: 4 }); }
      if (s > (calme.matches ? 0.5 : 2.4)) { e.fini = true; o.arriver(); }
    }
  }
  function dessinerVol(m) {
    const e = envol, j = m.joueur; if (e.t < ELAN) return;
    const z = k => sin(k * PI) * 4.3, [X, Y, s] = S.vue(j.x - DEPART * (1 - e.k), j.y, z(e.k) + 0.4), [X2, Y2] = S.vue(j.x - DEPART * (1 - e.k - 0.01), j.y, z(e.k + 0.01) + 0.4);
    dessinerBete(c, e.corps, X, Y, j.r * s * 0.62, o.t * 1.6, { dir: Math.atan2(Y2 - Y, X2 - X), humeur: 'content', regard: { x: 1, y: 0.2 }, ouvre: 1, etire: 0.1 });
  }

  /** Ce qui ne servait qu'à nager se détache et retombe sur le sable. */
  function dessinerMue(m) {
    const j = m.joueur, { c1, c2 } = envol.corps;
    envol.tombe.forEach((id, i) => {
      const s = envol.t - envol.pose - 0.2 - i * 0.13; if (s < 0) return; const v = 4.4 - i % 3 * 0.5, fin = (v + sqrt(v * v + 18)) / 9, q = min(s, fin), cote = i % 2 ? 1 : -1;
      const [X, Y, k] = S.vue(j.x + cote * (1.5 + i * 0.42) * q / fin, j.y + 0.35 + i % 3 * 0.4, 1 + v * q - 4.5 * q * q); c.save(); c.translate(X, Y - k * 0.16); c.rotate(cote * q * 4.2); vignetteMer(c, id, 0, 0, k * 0.42, c1, c2, o.t * (s < fin ? 6 : 0)); c.restore();
      if (s >= fin && !(envol.bruits ??= new Set()).has(i)) { envol.bruits.add(i); Son.jouer('pose'); S.particule({ type: 'poudre', x: j.x + cote * (1.5 + i * 0.42), y: j.y + 0.4, z: 0.1, vz: 0.5, vie: 0.5, r: 0.5, coul: '#ffe9b8', alpha: 0.6 }); }
    });
  }

  // ───────────── Donner vie aux bêtes ─────────────

  /** Ce que montre une bête : visage, posture, gestes. */
  function posture(m, b) {
    const j = m.joueur, d = m.duel, moi = b === j, e = { vx: b.vx, vy: b.vy, sens: b.sens, r: b.r, humeur: 'normal', regard: { x: b.sens, y: 0 }, px: 0, py: 0, saut: 0, geste: b.geste, bouche: b.bouche ?? 0, dx: 0 };
    const vers = q => { e.regard = { x: q.x - b.x, y: (q.y - b.y) * 0.4 }; };
    if (moi) {
      if (envol) { const s = envol.pose ? envol.t - envol.pose : 0; e.saut = max(0, 0.5 - s * 3); e.humeur = s < 0.75 ? 'surpris' : 'content'; e.regard = s < 0.75 ? { x: 0.5, y: 1 } : { x: 1, y: -0.2 }; if (s > 0.8) e.geste = 'danse'; return e; }
      if (m.mort) { e.ko = true; e.vx = e.vy = 0; return e; }
      if (d) return moiEnFace(m, d, b, e);
      if (m.prise) { const q = m.prise, M = S.squelette(cle(q.b)), z = { haut: [0, 1], bas: [0, -1], gauche: [-0.9, 0], droite: [0.9, 0] }; e.saut = (M?.haut ?? 1) * 0.62 * q.b.r / b.r + abs(sin(o.t * 11)) * 0.08; const g = geste(); e.px = (g?.x ?? 0) * b.sens; e.py = g?.y ?? 0; e.humeur = 'surpris'; e.vx = e.vy = 0; if (q.pause > 0 && z[q.avant]) e.humeur = 'content'; return e; }
      if (j.tCharge) { const k = 1 - j.tCharge / 0.34; e.saut = sin(k * PI) * 0.85; e.elan = 0.4; }
      if (j.dresse) { e.py = 1; e.bouche = 1; } if (j.tapi) e.py = -1; if (j.incline > 0) { j.incline -= 1 / 60; e.py = -1; e.humeur = 'triste'; }
      const v = hypot(j.vx, j.vy); if (v > 0.5) e.regard = { x: j.vx, y: j.vy * 0.5 }; else if (m.vise) vers(m.vise);
      const danger = m.betes.find(q => q.cible === j); if (danger && v < 0.5) vers(danger);
      e.humeur = j.tMal > 0 ? 'mal' : o.expression() ?? (j.dresse ? 'colere' : m.danse ? 'amour' : danger ? 'peur' : j.tCharge && m.st.viande ? 'colere' : j.tapi ? 'mefiant' : 'normal');
      if (m.dodo) e.dort = true; return e;
    }
    if (d?.b === b || (m.choix?.type === 'aterre' && m.choix.b === b)) return autreEnFace(m, d, b, e);
    const P = m.partie.terre.peuples[b.espece], cible = b.cible ?? (b.fuite ? b.menace : m.duel ? m.duel.b : dist(b, j) < 7 ? j : null); if (cible) vers(cible);
    const at = b.role === 'clan' && P ? attitude(P) : null, equipe = b.role === 'membre' && !b.invite ? m.partie.terre.equipe.find(q => q.nom === b.nom) : null;
    e.humeur = b.tMal > 0 ? 'mal' : b.emo?.h ?? (b.partenaire ? 'amour' : b.fuite ? 'peur' : b.mode === 'chasse' || (b.allie && m.ordre) ? 'colere' : b.mode === 'pleure' ? 'triste' : b.allie ? (equipe && equipe.loy < 42 ? 'mefiant' : 'content') : b.ami || b.invite ? 'content' : b.plie ? 'triste' : b.role === 'chasseur' ? 'mefiant' : at && dist(b, j) < 9 ? VISAGE[at] : 'normal');
    if (b.mode === 'dort') e.dort = true; if (b.ko > 0) { e.ko = true; e.vx = e.vy = 0; return e; }
    if (b.ligue || b.galop) { e.humeur = b.ligue ? 'colere' : 'peur'; e.bouche = 0.5; }
    if (b.role === 'chasseur' && b.cible) { e.px = 0.5; e.py = -0.35; e.bouche = 0.4; }
    if (m.duel && (b.role === 'clan' || b.allie) && dist(b, m.duel.b) < 9) { const h = m.duel.fin; if (h && !b.geste) e.saut = abs(sin(o.t * 9 + b.r * 30)) * 0.25; }
    if (b.incline) e.py = -1;
    return e;
  }
  const HUM = { haut: 'fier', bas: 'content', avant: 'colere', arriere: 'surpris', neutre: 'normal' };
  function moiEnFace(m, d, b, e) {
    const z = d.zone, s = d.signe; e.vx = e.vy = 0; e.px = d.gx; e.py = d.gy; e.regard = { x: 1, y: -0.1 }; e.vif = 20;
    e.humeur = b.tMal > 0 ? 'mal' : z === 'haut' && d.combat ? 'colere' : z === 'bas' && d.combat ? 'triste' : d.combat && z === 'neutre' ? 'mefiant' : HUM[z];
    if (z === 'haut') e.bouche = d.combat ? 0.8 : 0.3; if (z === 'arriere') e.dx = -0.45 * min(1, abs(d.gx));
    if (tFente > 0) { e.dx = sin((1 - tFente / 0.26) * PI) * 1.05; e.bouche = 1; e.humeur = 'colere'; e.px = 1; }
    if (tSaut > 0) e.saut = sin((1 - tSaut / 0.42) * PI) * 0.95; if (tChante > 0) e.geste = 'chant';
    if (s && (z === 'haut' || z === 'bas') && (s.type === 'menace' || s.type === 'ouverture')) e.aura = z === 'haut' ? '#ffd257' : '#ff9fd0';
    if (s?.type === 'defi') { e.dx = 0.35 + s.pos * 0.5; e.px = 0.9; e.humeur = 'colere'; }
    if (d.fin) { if (d.fin === 'ami') e.geste = 'danse'; if (d.fin === 'soumis' || d.fin === 'aterre') { e.py = 1; e.humeur = 'fier'; } if (d.fin === 'perdu') e.ko = true; if (d.fin === 'fuir') { e.sens = -1; e.vx = -7; } if (d.fin === 'paix') e.humeur = 'content'; }
    return e;
  }
  function autreEnFace(m, d, b, e) {
    e.vx = e.vy = 0; e.regard = { x: -1, y: 0 }; if (!d) { e.ko = m.choix.type === 'aterre' && b.role !== 'commere'; e.humeur = 'mal'; return e; }
    const s = d.signe, q = tenue(b); e.px = d.pose[0]; e.py = d.pose[1]; e.vif = 13;
    e.humeur = b.tMal > 0 ? 'mal' : d.combat ? (d.foudre >= 70 ? 'peur' : 'colere') : d.coeur >= 45 ? 'content' : 'mefiant';
    if (d.combat && d.foudre >= 70 && !s) e.geste = 'tremble';
    if (q.fente > 0) { q.fente -= 1 / 60; e.dx = -sin((1 - q.fente / 0.32) * PI) * 1.25; e.px = 1; e.py = q.coup === 'basse' ? -0.6 : 0.3; e.bouche = 1; }
    if (q.recul > 0) { q.recul -= 1 / 60; e.dx = 0.35 * sin((1 - q.recul / 0.4) * PI); e.px = -0.7; }
    if (s) {
      if (s.type === 'attaque') { const k = s.t / s.duree; e.bouche = 0.3 + 0.5 * k; e.dx += 0.22 * k + (k > 0.6 ? sin(o.t * 60) * 0.03 : 0); e.humeur = 'colere'; }
      if (s.type === 'appel') { e.humeur = d.combat ? 'mefiant' : 'content'; if (s.geste === 'tap') { e.geste = 'chant'; e.py = 0; } }
      if (s.type === 'menace') { e.humeur = d.n.timide && !d.combat ? 'mefiant' : 'colere'; e.bouche = 0.35; }
      if (s.type === 'ouverture') { if (s.etourdi) { e.humeur = 'mal'; e.px = sin(o.t * 5) * 0.4; e.py = -0.2 + 0.1 * sin(o.t * 7); } else e.humeur = d.combat ? 'surpris' : d.coeur >= 45 ? 'content' : 'normal'; }
      if (s.type === 'regard') { e.humeur = 'surpris'; e.regard = { x: -1, y: 0.05 }; }
      if (s.type === 'defi') { e.dx = -0.35 + s.pos * 0.5; e.humeur = 'colere'; }
      if (s.type === 'offre') e.humeur = s.patience < 1 ? 'mefiant' : 'content';
      if (s.type === 'danse') { e.humeur = 'content'; if (q.chante > 0) { q.chante -= 1 / 60; e.geste = 'chant'; } }
    }
    if (d.fin) { const f = d.fin; if (f === 'ami') { e.geste = 'danse'; e.humeur = 'amour'; } if (f === 'soumis') { e.py = -1; e.geste = 'tremble'; e.humeur = 'peur'; } if (f === 'aterre') e.ko = true; if (f === 'perdu' || f === 'fuir') e.geste = 'rire'; if (f === 'ennui' || f === 'lasse') { e.humeur = 'degout'; e.sens = 1; } if (f === 'paix') e.humeur = 'content'; }
    return e;
  }
  /** Ce qui suit une bête d'une image à l'autre : son acteur et ses petits élans. */
  function tenue(b) { let q = acteurs.get(b); if (!q) { q = { p: cle(b), a: acteur(b.sens), x: b.x, y: b.y, r: b.r, fente: 0, recul: 0, chante: 0 }; q.a.acc = b.acc; acteurs.set(b, q); } return q; }
  function vivant(m, b, dt) {
    const q = tenue(b), M = S.squelette(q.p); if (!M) return null;
    const e = posture(m, b); q.x = b.x + e.dx; q.y = b.y + (b === m.joueur && m.prise ? 0.05 : 0); q.r = b.r; q.aura = e.aura; q.force = (b.tMal ?? 0) > 0.18 ? 0.75 : 0; q.eclair = '#ffffff'; q.alpha = 1;
    const nage = b.eau && !m.duel && !(b.tCharge > 0) ? 1 : 0; q.eau = abs(nage - (q.eau ?? nage)) < 0.02 ? nage : q.eau + (nage - q.eau) * min(1, dt * 6);
    if (b === m.joueur) { q.alpha = b.cachee && !m.duel ? 0.62 : b.protege && !m.duel && !m.choix && !m.final && sin(o.t * 16) > 0.3 ? 0.72 : 1; q.lampe = 1; }
    else if (b.role === 'chasseur' && !b.cible && !b.emo && m.terrain.sol(b.x, b.y) === 'haute' && m.duel?.b !== b) q.alpha = m.st.oreilles ? 0.85 : 0.3; // tapi dans l'herbe : il faut de bonnes oreilles
    q.voile = (q.voile ?? 0) + (+!!(m.duel && b !== m.joueur && b !== m.duel.b && b.y > m.duel.centre.y - 0.25) - (q.voile ?? 0)) * min(1, dt * 9); q.alpha *= 1 - q.voile; // en face-à-face, personne ne passe devant
    animer(q.a, M, e, dt); return q;
  }

  // ───────────── La scène ─────────────

  function composer(m, dt) {
    const j = m.joueur, p = m.partie, T0 = p.terre.taniere, betes = [], objets = [], icones = []; let curieux = 0; const visible = (q, r = 3) => abs(q.x - cam.x) < (L / 2 / cam.s + r) * max(1, (cam.d + cam.y - q.y) / cam.d) && q.y > cam.y - 44 && q.y < cam.y + cam.d;
    for (const b of m.betes) {
      if (b.fini || !visible(b, 4)) continue; const q = vivant(m, b, dt); if (!q) continue; betes.push(q); const haut = (S.squelette(q.p).haut * b.r + q.a.saut * b.r) + 0.42;
      if (m.duel?.b === b) { const s = m.duel.signe; if (s?.type === 'appel') icones.push({ bulle: [s.geste === 'tap' ? 'note' : { g: 'fleche', a: s.geste === 'bas' ? PI : 0 }], x: q.x + 0.35, y: b.y, z: haut * 0.96, k: 0.62 }); if (s?.type === 'offre') icones.push({ bulle: [s.objet.id ? 'coquille' : s.objet.g], x: q.x + 0.35, y: b.y, z: haut * 0.96, k: 0.62 }); continue; }
      const l = m.duel ? null : b.emo?.bulle ?? (b.nouvelle?.mauvais ? ['exclam', 'oeil'] : b.veut && b.donne ? [b.veut, { g: 'fleche', a: PI / 2 }, b.donne] : b.veut ? [b.veut] : b === m.chef && T.chefPret(m) ? ['couronne2'] : b.mode === 'pleure' ? ['larme'] : null);
      if (l?.[0] === 'question' && ++curieux > 2) continue; // deux curieux à la fois suffisent
      if (l) icones.push({ bulle: l, x: b.x, y: b.y, z: haut, k: 0.5, fond: b.nouvelle?.mauvais ? '#ffb0a0' : undefined });
      else if (!m.duel && b.cible === j) icones.push({ g: 'exclam', x: b.x, y: b.y, z: haut + 0.2 + 0.06 * sin(o.t * 12), k: 0.5, teinte: '#ff8f7a' });
      else if (b.partenaire) icones.push({ g: 'coeur', x: b.x, y: b.y, z: haut + 0.25 + 0.08 * sin(o.t * 5), k: 0.55 });
      else if (b.mode === 'dort') icones.push({ g: 'zzz', x: b.x + 0.5 * b.sens, y: b.y, z: haut + 0.1 + 0.12 * sin(o.t * 2), k: 0.4 });
      else if (!m.duel && b.role === 'clan' && !b.enfant && !b.fuite && !(b.ko > 0) && dist(b, j) < 9) { const g = b.ligue || rancune(T.peuple(m, b.espece), b.nom) ? 'rogne' : b.ami ? 'coeur' : b.plie ? 'griffe' : b.sentinelle ? 'bouclier' : null; if (g) icones.push({ g, x: b.x, y: b.y, z: haut + 0.1, k: g === 'rogne' || g === 'bouclier' ? 0.32 : 0.26, alpha: 0.9 }); }
    }
    const moi = vivant(m, j, dt); betes.push(moi); if (envol && !envol.pose) { moi.alpha = 0; objets.push({ g: 'coquille', alpha: 0, x: j.x - DEPART * (1 - envol.k), y: j.y, l: 2.4 }); } // l'ombre de la nageuse court sur le sol
    if (j.porte && !m.duel && !m.mort) { const M = S.squelette('joueur'), [bx, by] = M.dos[6]; objets.push({ g: j.porte.g, x: j.x + (bx + 0.1) * j.r * moi.a.sens, y: j.y + 0.08, z: max(0, (M.sol - by + moi.a.py * 0.25 + moi.a.saut) * j.r - 0.42), k: 0.5, devant: 0.1 }); }
    if (visible(T0, 5) && !m.final) objets.push({ g: 'taniere', x: T0.x, y: T0.y - 1, k: 0.82, l: 3.4 });
    for (const f of m.objets) if (visible(f) && !(m.duel && f.y > m.duel.centre.y + 0.3)) objets.push({ g: f.g, x: f.x, y: f.y, z: f.h, k: f.g === 'gibier' ? 0.6 : 0.56, lueur: f.vole || f.g === 'perle' || f.g === 'coquille' ? '#ffe07a' : undefined });
    for (const k of m.carcasses) if (visible(k)) objets.push({ g: 'gibier', x: k.x, y: k.y, k: 0.55 + 0.5 * k.r * (0.45 + 0.55 * k.reste / k.max), l: 1.6 });
    if (m.capsule && visible(m.capsule)) objets.push({ g: 'coquille', x: m.capsule.x, y: m.capsule.y, z: 0.1 + 0.08 * sin(o.t * 2), k: 0.85, lueur: '#ffe07a' });
    if (p.perdue?.r === m.region && visible(p.perdue)) objets.push({ g: 'coquille', x: p.perdue.x, y: p.perdue.y, z: 0.1, alpha: 0, lueur: '#ff8fc0' });
    for (let i = secoues.length - 1; i >= 0; i--) { const a = secoues[i]; a.choc = max(0, a.choc - dt * 1.5); if (!a.choc) secoues.splice(i, 1); }
    // Les dangers se lisent au sol : la bande d'une cavalcade, l'ombre d'une pierre qui tombe, le rond d'une lumière qui protège
    const sol = [], C = m.cavalcade; if (C) sol.push({ type: 'bande', x: j.x, y: C.y, large: C.large, sens: C.sens, coul: '#ff4a3a', alpha: C.t > 0 ? 0.2 + 0.1 * sin(o.t * 9) : 0.12 });
    for (const q of m.chutes) if (visible(q)) { const k = borne(1 - q.t / 1.3, 0.1, 1); sol.push({ type: 'ombre', x: q.x, y: q.y, r: q.r * (0.7 + 1.1 * k), coul: '#2a0f22', alpha: 0.3 + 0.6 * k }, { type: 'halo', x: q.x, y: q.y, r: q.r * 1.12, coul: '#ff5a3a', alpha: 0.9 }); if (q.t < 0.55) objets.push({ g: 'roc', decor: true, x: q.x, y: q.y, z: q.t * 20, a: q.t * 7, k: 0.95, l: 0 }); }
    if (m.terrain.lumieres) for (const q of m.terrain.lumieres) if (visible(q, 6)) { const dedans = dist(q, j) < q.r; sol.push({ type: 'halo', x: q.x, y: q.y, r: q.r * 1.04, coul: dedans ? '#ffe9a0' : '#b8c8ff', alpha: dedans ? 0.75 : 0.4 }); }
    const f = calme.matches ? 0 : secousse; return { cam: { ...cam, x: cam.x + sin(o.t * 71) * f * 0.1, hz: cam.hz + cos(o.t * 83) * f * 6 }, betes, objets, icones, sol: m.duel ? [] : sol, heros: j, moi, dt, fermer: m.duel ? 1 : 0, fruits: m.R.fruits, baies: m.st.plantes && ['baies'] };
  }

  // ───────────── Par-dessus la scène ─────────────

  /** Texte cerné, lisible sur n'importe quel fond. */
  function ecrire(txt, x, y, px, coul = '#fff', { cote = 'center', alpha = 1, sur = c } = {}) { sur.globalAlpha = alpha; sur.font = `900 ${px}px ${POLICE}`; sur.textAlign = cote; sur.lineJoin = 'round'; sur.lineWidth = px * 0.26; sur.strokeStyle = ENCRE; sur.strokeText(txt, x, y); sur.fillStyle = coul; sur.fillText(txt, x, y); sur.globalAlpha = 1; }
  const mesurer = (txt, px) => { c.font = `900 ${px}px ${POLICE}`; return c.measureText(txt).width; };
  const picto = (g, x, y, k, a = 0, sur = c) => S.picto(sur, g, x, y, k, a);
  /** Petit mot qui s'envole. ou = { x, y, z } dans le monde, ou { X, Y } à l'écran. */
  function mot(txt, ou, coul = '#fff', px = 20, g = null, t = 1) { mots.push({ txt, coul, px, g, t: 0, vie: t, ...ou }); if (mots.length > 14) mots.shift(); }
  function envoler(dt) {
    const pris = [], carte = o.monde.duel ? L - o.marges.x - 232 : L; // on n'écrit ni sur un autre mot, ni sous la carte du face-à-face
    for (let i = 0; i < mots.length; i++) {
      const q = mots[i]; q.t += dt; if (q.t > q.vie) { mots.splice(i--, 1); continue; } let X = q.X, Y = q.Y; if (X === undefined) { const v = S.vue(q.x, q.y, q.z ?? 1.6); if (v[3] < 2) continue; [X, Y] = v; }
      const k = min(1, q.t * 7), e = k < 1 ? 1.35 - 0.35 * k : 1, a = min(1, (q.vie - q.t) * 4), px = q.px * e, w = mesurer(q.txt, q.px) / 2 + (q.g ? q.px : 0) + 6;
      let y = max(q.px + 6, Y - 34 * (1 - (1 - q.t / q.vie) ** 2)); for (const [x2, y2, w2, h2] of pris) if (abs(X - x2) < w + w2 && y > y2 - h2 && y - q.px < y2) y = y2 + q.px * 1.05; pris.push([X, y, w, q.px]);
      X = borne(X, w, (y < 116 ? carte : L) - w); ecrire(q.txt, X, y, px, q.coul, { alpha: a }); if (q.g) { c.globalAlpha = a; picto(q.g, X + w - q.px * 0.5, y - px * 0.34, px * 0.95); c.globalAlpha = 1; }
    }
  }
  /** Flèche au bord de l'écran vers ce qui est hors champ, ou repère sautillant s'il est visible. */
  function fleche(m, q, coul, icone, { fort = false } = {}) {
    if (!q) return; const j = m.joueur, [X, Y, s, d] = S.vue(q.x, q.y, 1), dedans = d > 3 && X > 40 && X < L - 40 && Y > 30 && Y < H - 24;
    if (dedans) { if (fort && dist(q, j) > 3.4) { const h = (S.squelette(cle(q))?.haut ?? 1.2) * (q.r > 3 ? 1.6 : q.r ?? 1), y = max(96, S.vue(q.x, q.y, h + 1.1)[1] - 12) + sin(o.t * 5) * 4; c.globalAlpha = 0.95; c.fillStyle = coul; c.strokeStyle = ENCRE; c.lineWidth = 3; c.lineJoin = 'round'; c.beginPath(); c.moveTo(X - 10, y - 12); c.lineTo(X + 10, y - 12); c.lineTo(X, y + 2); c.closePath(); c.stroke(); c.fill(); c.globalAlpha = 1; } return; }
    const a = Math.atan2((q.y - j.y) * 0.62, q.x - j.x), rx = L / 2 - o.marges.x - 34, haut = 66, by = H - 40, cy = (haut + by) / 2, k = min(rx / abs(cos(a) || 1e-6), (by - haut) / 2 / abs(sin(a) || 1e-6)); let x = L / 2 + cos(a) * k, y = cy + sin(a) * k;
    const bouton = $('b-chant').hidden ? 150 : 210; if (y > H - bouton - 10 && x > L - 270) { y = H - bouton - 10; x = min(x, L - o.marges.x - 34); } // jamais sous les boutons
    if (x < L * 0.4 && y > H - 90) y = H - 90;
    const sens = y > 170 ? -1 : 1; for (const [X2, Y2] of reperes) if (abs(X2 - x) < 40 && abs(Y2 - y) < (fort ? 56 : 40)) y = Y2 + sens * (fort ? 58 : 42); reperes.push([x, y]); // jamais deux flèches l'une sur l'autre
    c.save(); c.translate(x, y); c.rotate(a); c.fillStyle = coul; c.strokeStyle = ENCRE; c.lineWidth = 3; c.lineJoin = 'round'; c.beginPath(); c.arc(0, 0, 18, 0.55, PI * 2 - 0.55); c.lineTo(28, 0); c.closePath(); c.stroke(); c.fill(); c.restore();
    if (typeof icone === 'string') picto(icone, x, y + (PIEDS_AU_SOL.has(icone) ? 9 : 0), 22); else icone(x, y);
    if (fort) ecrire(`${round(dist(q, j))} m`, x, y + 34, 12);
  }
  let reperes = [];
  const PIEDS_AU_SOL = new Set(['pomme', 'poire', 'prune', 'orange', 'baies', 'viande', 'gibier', 'coquille', 'fleurCadeau', 'poisson', 'noix', 'perle', 'champignon', 'taniere']);

  function surcouche(m, dt) {
    const j = m.joueur, p = m.partie, d = m.duel, libre = !d && !m.prise && !m.danse && !m.dodo && !m.mort && !m.choix;
    if (libre) {
      // Cercle de bruit du carnivore : au-delà, ses proies ne l'entendent pas
      const guette = m.st.viande && m.betes.some(b => b.role === 'proie' && !b.suit && dist(b, j) < 11); bruitVu += ((guette ? j.r + T.bruit(m) : 0) - bruitVu) * min(1, dt * 7);
      if (bruitVu > j.r) { const [X, Y, s, D] = S.vue(j.x, j.y); c.globalAlpha = 0.55; c.strokeStyle = '#fff'; c.lineWidth = 2.5; c.setLineDash([7, 9]); c.lineDashOffset = -o.t * 9; c.beginPath(); c.ellipse(X, Y, bruitVu * s, bruitVu * s * cam.h / D, 0, 0, 7); c.stroke(); c.setLineDash([]); c.globalAlpha = 1; }
      const A = T.actions(m), q = A.find(a => a.b)?.b;
      if (q) { const [X, Y, s, D] = S.vue(q.x, q.y), r = q.r * s * 1.05; c.strokeStyle = '#fff'; c.lineWidth = 3; c.globalAlpha = 0.85; c.setLineDash([r * 0.5, r * 0.28]); c.lineDashOffset = -o.t * 16; c.beginPath(); c.ellipse(X, Y, r, r * cam.h / D, 0, 0, 7); c.stroke(); c.setLineDash([]); c.globalAlpha = 1; }
      const [XJ, YJ, SJ] = S.vue(j.x, j.y), devant = (X, Y) => abs(X - XJ) < 30 + SJ * j.r && Y < YJ - 4 && Y > YJ - SJ * j.r * 2.3; // pas de prénom en travers du héros
      const ecrits = []; for (const b of [...m.betes].sort((a, z) => (z === q) - (a === q) || dist(a, j) - dist(z, j))) { // un prénom, ça change tout ; jamais l'un sur l'autre, le plus proche d'abord
        const n = b === q ? nomCourt(b) : b.nom && (b.role === 'clan' || b.role === 'membre' || b.enfant) && dist(b, j) < 5 ? b.nom : null; if (!n) continue;
        const [X, Y, , D] = S.vue(b.x, b.y), w = n.length * 3.5 + 4; if (D < 3 || devant(X, Y + 17) || ecrits.some(e => abs(e[0] - X) < e[2] + w && abs(e[1] - Y) < 15)) continue; ecrits.push([X, Y, w]); ecrire(n, X, Y + 17, b === q ? 14 : 12, b === q ? '#fff6e3' : '#ffffffd0');
      }
      for (const b of m.betes) if (b.pv < b.pvMax && !b.allie && !b.ami && !b.plie && !b.suit && (b.role === 'proie' || b.role === 'chasseur' || b.role === 'garde')) { const [X, Y, , D] = S.vue(b.x, b.y, (S.squelette(cle(b))?.haut ?? 1) * b.r + 0.25), w = 34; if (D < 3 || abs(X - L / 2) > L / 2) continue; c.fillStyle = 'rgba(20,20,60,.6)'; c.fillRect(X - w / 2 - 1, Y - 4, w + 2, 7); c.fillStyle = '#ff7a6b'; c.fillRect(X - w / 2, Y - 3, w * max(0, b.pv / b.pvMax), 5); }
      // Le cercle des Lumignons : rester immobile, entouré
      if (m.region === 'bois' && m.lumieres >= 2 && m.cercle > 0.15) { const [X, Y, s, D] = S.vue(j.x, j.y), R = j.r * s * 1.7, k = min(1, m.cercle / 2.6); c.lineWidth = 5; c.strokeStyle = 'rgba(20,20,60,.5)'; c.beginPath(); c.ellipse(X, Y, R, R * cam.h / D, 0, 0, 7); c.stroke(); c.strokeStyle = m.lumieres >= 3 ? '#a8ffd8' : '#cfd6ff'; c.beginPath(); c.ellipse(X, Y, R, R * cam.h / D, 0, -PI / 2, -PI / 2 + PI * 2 * (m.lumieres >= 3 ? k : 0.02)); c.stroke(); ecrire(m.lumieres >= 3 ? 'Ne bouge plus…' : `${m.lumieres} Lumignons sur 3`, X, Y + 34, 15, '#d8fff0'); }
      // Le nom du pays voisin, sur l'écriteau au bout du chemin
      for (const q of m.terrain.passages) { const d = dist(q, j); if (d > 19) continue; const [X, Y, , D] = S.vue(q.px, q.py, 2.45); if (D > 3) ecrire(REGIONS[q.vers].nom, X, Y, 15, '#ffe9a8', { alpha: min(1, (19 - d) / 4) }); }
      fleches(m, p, j);
      if (p.perdue?.r === m.region) { const [X, Y, , D] = S.vue(p.perdue.x, p.perdue.y, 0.9 + 0.1 * sin(o.t * 2)); if (D > 3 && abs(X - L / 2) < L / 2) { const im = vignette(p.perdue.piece); c.drawImage(im, X - 24, Y - 24, 48, 48); } }
    }
    face.dessiner(m, dt); envoler(dt);
    if (m.dodo) { tNuit = min(1, tNuit + dt * 0.8); c.globalAlpha = tNuit * 0.85; c.fillStyle = '#1b1a4a'; c.fillRect(0, 0, L, H); c.globalAlpha = 1; } else tNuit = 0;
  }
  const vignettes = {}, vignette = q => vignettes[`${q.id}${q.s}${o.partie.corps.c1}${o.partie.corps.c2}`] ??= imagePiece(corpsJoueur(o.partie.corps), q, 128);
  const nomCourt = b => (b.nom && b.role !== 'chef' ? b.nom + (b.car ? ` le ${b.car}` : '') : b.n.nom);

  function fleches(m, p, j) {
    reperes = [];
    const but = T.objectif(m), Tn = p.terre.taniere, alerte = m.betes.filter(b => b.role === 'chasseur' && (b.cible?.joueur || b.cible?.allie));
    for (const b of alerte) if (b.cible.role === 'petit') fleche(m, b, '#ff8f6b', 'larme'); else if (b.cible === j || m.st.alerte) fleche(m, b, '#ff6b5e', 'exclam');
    if (m.st.alerte) for (const b of m.betes) if (b.role === 'chasseur' && !b.cible && dist(b, j) < 26) fleche(m, b, '#ffb0a0', 'oeil');
    fleche(m, m.betes.filter(b => b.ligue && !b.fini && !b.part).sort((a, b) => dist(a, j) - dist(b, j))[0], '#ff6b5e', 'griffe');
    if (p.perdue?.r === m.region) fleche(m, p.perdue, '#ff9fc0', (x, y) => c.drawImage(vignette(p.perdue.piece), x - 14, y - 14, 28, 28));
    if (m.capsule && (p.terre.heritage === 'malin' || dist(m.capsule, j) < 24)) fleche(m, m.capsule, '#ffe9a8', 'coquille');
    if (j.pv <= 2 && !m.final) fleche(m, Tn, '#e9c79a', 'taniere');
    // Sans rien en vue, un carnivore flaire le troupeau le plus proche
    if (m.st.viande && !but.urgent && !m.carcasses.length && !m.betes.some(b => b.role === 'proie' && !b.suit && dist(b, j) < 12)) fleche(m, m.betes.filter(b => b.role === 'proie' && !b.suit).sort((a, b) => dist(a, j) - dist(b, j))[0], '#e9c79a', 'viande');
    if (but.cible) fleche(m, but.cible, but.urgent ? '#ffd257' : but.dur ? '#ffcf8a' : '#ffd0e4', but.g, { fort: true });
  }

  // ───────────── Compteurs et boutons ─────────────

  /** Ne touche à la page que si la valeur a changé. */
  const change = (k, v) => hudVu[k] !== v && (hudVu[k] = v, true);
  const bouton = (a, i) => {
    const b = document.createElement('button'), k = Object.assign(document.createElement('canvas'), { width: 72, height: 72 }), agir = () => { Son.reveiller(); if (a.id === 'fuir') voulu.fuir = true; else voulu.action = a.id; };
    S.picto(k.getContext('2d'), a.g, 36, PIEDS_AU_SOL.has(a.g) ? 62 : a.g === 'bulle' ? 62 : 36, a.g === 'bulle' ? 27 : a.g === 'taniere' ? 17 : 52, a.id === 'fuir' ? -PI / 2 : 0);
    b.className = a.id; b.append(k, a.txt.replace(' !', '\u00a0!')); b.addEventListener('pointerdown', agir); b.onclick = e => { if (!e.detail) agir(); }; if (i < 3) b.dataset.touche = i + 1; return b;
  };
  function hud() {
    const m = o.monde, p = o.partie, q = p.terre, j = m.joueur, d = m.duel, k = min(1, q.croissance / T.SEUILS2[q.niveau - 1]);
    if (change('pv', `${Math.ceil(j.pv)}/${j.pvMax}`)) o.coeurs(j.pv, j.pvMax);
    if (change('adn', p.adn)) $('adn-n').textContent = p.adn;
    if (change('bande', [p.bande, q.petits, q.niveau, p.corps.c1].join())) { $('bande').hidden = p.social !== 'bande'; $('bande').innerHTML = Array.from({ length: T.tailleBande(p) }, (_, i) => `<i style="${i < p.bande ? `background:${p.corps.c1}` : i < p.bande + q.petits ? `background:${p.corps.c1};scale:.6` : ''}"></i>`).join(''); $('bande').setAttribute('aria-label', `${p.bande} compagnon${p.bande > 1 ? 's' : ''}, ${q.petits} petit${q.petits > 1 ? 's' : ''}`); }
    if (change('jauge', `${q.niveau}|${k.toFixed(3)}`)) { $('jauge').innerHTML = T.SEUILS2.map((_, i) => `<i style="--k:${i + 1 < q.niveau ? 1 : i + 1 === q.niveau ? k : 0}"></i>`).join(''); $('jauge').setAttribute('aria-label', `${T.NIVEAUX2[q.niveau - 1]}, niveau ${q.niveau} sur 5`); }
    if (change('porte', j.porte?.g ?? '')) { const e = $('porte'); e.hidden = !j.porte; if (j.porte) { const g = e.getContext('2d'); g.clearRect(0, 0, 72, 72); S.picto(g, j.porte.g, 36, 58, 52); } }
    const but = d || m.prise || m.choix ? null : m.alarme ? { txt: 'Alarme ! Éloigne-toi du village', g: 'exclam', urgent: true, reste: m.alarme / 45 } : T.objectif(m); $('b-objectif').hidden = !but;
    if (but) { if (change('but', but.txt + but.g)) { $('objectif-txt').textContent = but.txt; const g = $('objectif-g').getContext('2d'); g.clearRect(0, 0, 56, 56); S.picto(g, but.g, 28, PIEDS_AU_SOL.has(but.g) ? 47 : 28, 42); $('b-objectif').classList.toggle('urgent', !!but.urgent); } if (but.reste !== undefined || hudVu.reste) { hudVu.reste = but.reste !== undefined; $('b-objectif').style.setProperty('--k', but.reste ?? 0); } }
    clan(m); const l = d ? (d.fin || d.epreuve ? [] : [{ id: 'fuir', txt: 'Filer', g: 'fleche' }]) : T.actions(m); m.boutons = l.map(a => a.id);
    if (change('boutons', l.map(a => a.id + a.txt + a.g).join())) $('contexte').replaceChildren(...l.map(bouton));
    const mode = d ? 'duel' : m.prise ? 'prise' : m.choix ? 'choix' : m.dodo || m.danse ? 'pause' : '';
    if (change('mode', mode)) { if (mode) document.body.dataset.duel = mode; else delete document.body.dataset.duel; if (mode) { o.sansJoy(); lacherTout(); } o.taire(); }
    Son.tension(!!(d?.combat && !d.fin));
    $('b-bond').style.setProperty('--k', 1 - j.tRechargeBond / m.st.recharge); $('b-bond').classList.toggle('tapi', !!j.tapi); $('b-bond').style.setProperty('--cri', 1 - m.tCri / 7);
    face.hud(m, change); P.choix(m, change);
  }
  /** Le visage du clan : à gauche leur confiance, à droite leur crainte. */
  function clan(m) {
    const P1 = T.peuple(m), at = P1.pop <= 0 ? 'disparu' : attitude(P1), e = $('b-clan'); e.hidden = !!m.final; if (m.final || !change('clan', [at, round(P1.c), round(P1.k), T.chefPret(m)].join())) return;
    if (hudVu.c0 !== undefined) { const dc = P1.c - hudVu.c0, dk = P1.k - hudVu.k0; if (abs(dc) >= 2 || abs(dk) >= 2) { e.classList.remove('bouge'); void e.offsetWidth; e.classList.add('bouge'); } } hudVu.c0 = P1.c; hudVu.k0 = P1.k;
    dessinerClan($('clan-g').getContext('2d'), 66, 66, m.R.clan, P1); $('clan-txt').textContent = HUMEUR_CLAN[at]; e.setAttribute('aria-label', `Carnet. ${NATURE[m.R.clan].pl} : ${HUMEUR_CLAN[at]}, confiance ${round(P1.c)}, crainte ${round(P1.k)}`);
  }
  function dessinerClan(g, x, y, espece, P1) {
    const at = P1.pop <= 0 ? 'disparu' : attitude(P1), R = 58, img = visage(espece, VISAGE[at]);
    g.clearRect(x - 66, y - 66, 132, 132); g.save(); g.beginPath(); g.arc(x, y, 47, 0, 7); g.clip(); g.fillStyle = '#cfeae6'; g.fillRect(x - 50, y - 50, 100, 100); if (img) g.drawImage(img, x - 50, y - 50, 100, 100); if (at === 'disparu') { g.fillStyle = 'rgba(30,30,70,.75)'; g.fillRect(x - 50, y - 50, 100, 100); } g.restore();
    g.lineCap = 'round'; const arc = (a, b, coul, w, sens) => { g.strokeStyle = coul; g.lineWidth = w; g.beginPath(); g.arc(x, y, R - 3, a, b, sens); g.stroke(); }, cote = (v, coul, s, seuil) => { const a0 = PI / 2 + s * 0.28, a1 = -PI / 2 + (s > 0 ? PI * 2 : 0) - s * 0.28, k = a => a0 + (a1 - a0) * a; arc(k(0), k(1), 'rgba(24,22,66,.72)', 13, s < 0); if (v > 0.02) arc(k(0), k(min(1, v)), coul, 8, s < 0); const q = k(seuil); g.strokeStyle = '#fff'; g.lineWidth = 3; g.beginPath(); g.moveTo(x + cos(q) * (R - 10), y + sin(q) * (R - 10)); g.lineTo(x + cos(q) * (R + 4), y + sin(q) * (R + 4)); g.stroke(); };
    cote(abs(P1.c) / 100, P1.c < 0 ? '#8f86d5' : '#ff6f8f', 1, SEUIL_AMI / 100); cote(P1.k / 100, '#ffcf3f', -1, SEUIL_CRAINTE / 100);
  }

  // ───────────── Doigts et clavier ─────────────

  // doigt = face-à-face et rodéo, sur tout l'écran ; pouce = moitié droite en balade ; appel = toucher bref à gauche ; touches = clavier
  const doigt = { id: null, muet: null, tape: false, x0: 0, y0: 0, t0: 0, x: 0, y: 0, loin: 0 }, pouce = { id: null, x0: 0, y0: 0, t0: 0, dy: 0, fait: null }, appel = { id: null, x0: 0, y0: 0, t0: 0 }, touches = { x: 0, y: 0, tapi: false }, PORTEE = 66;
  const occupe = () => { const m = o.monde; return !!(m && (m.duel || m.prise || m.choix || m.danse || m.dodo)); };
  const lacherTout = () => { doigt.id = pouce.id = appel.id = null; doigt.x = doigt.y = touches.x = touches.y = 0; pouce.fait = null; touches.tapi = false; };
  function geste() { const x = doigt.id !== null ? doigt.x : touches.x, y = doigt.id !== null ? -doigt.y : -touches.y; return x || y ? { x: borne(x, -1, 1), y: borne(y, -1, 1) } : null; }
  const saisir = (e, tape) => Object.assign(doigt, { id: e.pointerId, tape, x0: e.clientX, y0: e.clientY, t0: o.t, x: 0, y: 0, loin: 0 });
  /** Un doigt se pose. Renvoie vrai si la terre ferme s'en occupe. */
  function appui(e, surBond = false) {
    const m = o.monde; if (gel?.muet && o.t - gel.t > gel.apres + 0.35) { gel.touche = true; doigt.muet = e.pointerId; return true; }
    if (m.duel || m.prise) { saisir(e, true); return true; } // le dernier doigt posé prend la main
    if (m.choix || m.danse || m.dodo) return true;
    if (!surBond && e.clientX < L * 0.5) { Object.assign(appel, { id: e.pointerId, x0: e.clientX, y0: e.clientY, t0: o.t }); return false; }
    if (!surBond && toucher(m, e.clientX, e.clientY)) return true;
    Object.assign(pouce, { id: e.pointerId, x0: e.clientX, y0: e.clientY, t0: o.t, dy: 0, fait: null }); return true; // ici aussi, le dernier doigt posé prend la main
  }
  /** Un doigt glisse. Renvoie vrai s'il est déjà pris par la terre ferme. */
  function bouge(e) {
    const m = o.monde; if (!m) return true;
    if (m.duel || m.prise) {
      if (doigt.id === null && e.pointerType === 'touch' && e.target === o.toile && e.pointerId !== doigt.muet) saisir(e, false); if (doigt.id !== e.pointerId) return true;
      const dx = e.clientX - doigt.x0, dy = e.clientY - doigt.y0, n = hypot(dx, dy); doigt.loin = max(doigt.loin, n); if (n > PORTEE) { doigt.x0 += dx * (1 - PORTEE / n); doigt.y0 += dy * (1 - PORTEE / n); } doigt.x = dx / max(PORTEE, n); doigt.y = dy / max(PORTEE, n); return true;
    }
    if (pouce.id !== e.pointerId) return occupe();
    const dy = pouce.dy = e.clientY - pouce.y0; if (!pouce.fait && dy < -28) { pouce.fait = 'cri'; voulu.cri = true; } else if (dy > 24 && pouce.fait !== 'cri') pouce.fait = 'tapi'; else if (pouce.fait === 'tapi' && dy < 10) pouce.fait = 'debout'; return true;
  }
  function lache(e, annule) {
    if (doigt.muet === e.pointerId) doigt.muet = null;
    if (doigt.id === e.pointerId) { if (!annule && doigt.tape && doigt.loin < 15 && o.t - doigt.t0 < 0.32) voulu.tap = true; doigt.id = null; doigt.x = doigt.y = 0; }
    if (pouce.id === e.pointerId) { if (!pouce.fait && !annule) o.bondir(); pouce.id = null; pouce.fait = null; }
    if (appel.id === e.pointerId) { appel.id = null; if (!annule && !occupe() && o.t - appel.t0 < 0.25 && hypot(e.clientX - appel.x0, e.clientY - appel.y0) < 12) toucher(o.monde, e.clientX, e.clientY); }
  }
  /** Toucher une bête, c'est s'adresser à elle ; ou y envoyer sa bande. */
  function toucher(m, X, Y) {
    let q = null, best = 34; for (const b of m.betes) { if (b.allie || b.fini) continue; const [x, y, s, d] = S.vue(b.x, b.y, b.r * 0.75); if (d < 3) continue; const e = hypot(x - X, y - Y) - b.r * s * 0.6; if (e < best) { best = e; q = b; } }
    if (!q) return false; const a = T.actions(m).find(a => a.b === q); if (a) { voulu.action = a.id; if (m.vise !== q) voulu.vise = q; return true; }
    if (m.partie.bande && T.arme(m) && ['proie', 'chasseur', 'garde', 'voleur'].includes(q.role) && !q.ami && dist(q, m.joueur) < 16) { voulu.ordre = q; return true; }
    if (['clan', 'chef', 'commere'].includes(q.role) && dist(q, m.joueur) < 6) { voulu.vise = q; return true; } return false;
  }
  function touche(e, bas_, dir) {
    const m = o.monde, { code } = e; if (gel?.muet && bas_ && !e.repeat && o.t - gel.t > gel.apres + 0.35) { gel.touche = true; return true; }
    if (dir) { if (bas_) { if (dir[0]) touches.x = dir[0]; if (dir[1]) touches.y = dir[1]; } else { if (dir[0] === touches.x) touches.x = 0; if (dir[1] === touches.y) touches.y = 0; } return m.duel || m.prise; }
    if (code === 'ShiftLeft' || code === 'KeyC') { touches.tapi = bas_; return true; } if (!bas_) return false;
    if (code === 'Space' && m.duel) { if (!e.repeat) voulu.tap = true; return true; } if (code === 'KeyR') { voulu.cri = true; return true; }
    if (/^Digit[123]$/.test(code)) { if (m.choix) voulu.choix = m.choix.options[+code[5] - 1] ?? null; else voulu.action = T.actions(m)[+code[5] - 1]?.id ?? null; return true; }
    if (code === 'Escape' && m.duel && !m.duel.epreuve) { voulu.fuir = true; return true; } if (['KeyJ', 'KeyM'].includes(code) && !occupe()) { P[code === 'KeyJ' ? 'carnet' : 'carte'](); return true; } return false;
  }
  function entree(e) {
    if (pouce.id !== null && !pouce.fait && o.t - pouce.t0 > (abs(pouce.dy) > 9 ? 0.35 : 0.17)) { pouce.fait = 'bond'; o.bondir(); }
    const r = { ...e, ...voulu, geste: geste(), tapi: pouce.fait === 'tapi' || touches.tapi }; Object.assign(voulu, VIDE); return r;
  }

  // ───────────── Le temps ─────────────

  /** Première fois : tout s'arrête le temps de lire, jusqu'à ce que le doigt réponde. attendu = seuls gestes acceptés ; muet = n'importe quel toucher suffit, et il ne compte pas. */
  const sujet = () => o.monde.duel?.signe ?? o.monde.prise?.dir;
  function geler(txt, apres = 0.5, attendu = null, muet = false) { gel = { t: o.t, apres, attendu, muet, z: null, touche: false, de: sujet() }; o.annoncer(txt, { urgent: true, tenir: true }); }
  function degeler() { if (!gel) return; if (gel.muet) { lacherTout(); voulu.tap = false; } gel = null; o.taire(); }
  /** Le temps des règles : figé pendant une explication, ralenti sur les beaux coups. */
  function rythme(dt) {
    if (gel && sujet() !== gel.de) degeler(); // déjà répondu : l'explication n'a plus d'objet
    const q = gel ? o.t - gel.t - gel.apres : -1;
    if (q >= 0) { const z = zoneDe(geste()); if (z === 'neutre') gel.z = z; gel.z ??= z; if (q < 0.35) voulu.tap = false; const bon = g => !gel.attendu || gel.attendu.includes(g); if (voulu.fuir || (q > 0.35 && (gel.muet ? gel.touche : (voulu.tap && bon('tap')) || (z !== 'neutre' && z !== gel.z && bon(z))))) degeler(); else { voulu.tap = false; return 0; } }
    if (ralenti > 0) { ralenti -= dt; return dt * 0.18; } return dt;
  }
  /** Portrait d'un chef ou d'un clan, déjà peint au chargement. */
  function visage(e, h = 'content') { const l = S.portraits(e, null, null, []); return l[h] ?? Object.values(l)[0] ?? null; }

  const outils = { o, c, cam, doigt, tenue, mot, ecrire, mesurer, picto, geler, degeler, visage, VISAGE, vignette, dessinerClan, nomCourt, entrer, cle, voulu, tactile,
    get S() { return S; }, get L() { return L; }, get H() { return H; }, get bas() { return bas; },
    silhouette(posture) { const k = structuredClone(o.partie.corps); k.posture = posture; camper(k); return imageSilhouette(corpsJoueur(k), 150); },
    habiller, secouer: n => { secousse = max(secousse, n); }, ralentir: t => { ralenti = t; }, sauter: () => { tSaut = 0.42; }, chanter: () => { tChante = 0.4; }, fendre: () => { tFente = 0.26; },
    secouerArbre: a => { const e = S.arbres.find(e => e.x === a.e.x && e.y === a.e.y); if (e) { S.secouer(e); if (!secoues.includes(e)) secoues.push(e); } },
    eclats(b, coul, n = 10, v = 3, type = 'etincelle', r = 0.3) { for (let i = 0; i < n; i++) { const a = random() * 7, k = (0.35 + random()) * v; S.particule({ type, x: b.x, y: b.y + 0.1, z: b.z ?? 0.9 * (b.r ?? 1), vx: cos(a) * k, vy: sin(a) * k * 0.4, vz: (0.3 + random()) * v * 0.8, g: 7, vie: 0.5 + random() * 0.4, r: r * (0.6 + random() * 0.7), coul, va: (random() - 0.5) * 9 }); } },
    onde: (b, r, coul) => S.particule({ type: 'onde', x: b.x, y: b.y, r, coul, vie: 0.8 }),
    pluie(b, type, n = 7, coul = '#ffffff') { for (let i = 0; i < n; i++) S.particule({ type, x: b.x + (random() - 0.5) * 1.8 * (b.r ?? 1), y: b.y + 0.2, z: 0.8 + random() * (b.r ?? 1), vz: 1 + random() * 1.2, vx: (random() - 0.5) * 0.8, vie: 1.1 + random() * 0.6, r: 0.26 + random() * 0.18, coul, a: (random() - 0.5) * 0.5 }); } };
  const P = panneaux(outils), face = surFace(outils), R = Object.assign(reactions(outils, P), face.R);

  /** Une image complète. dt = temps écoulé ; actif = le jeu tourne. */
  function dessiner(dt, actif = true) {
    const m = o.monde; if (!m || !S || !peint) return; tSaut = max(0, tSaut - dt); tChante = max(0, tChante - dt); tFente = max(0, tFente - dt); secousse = max(0, secousse - dt * 4);
    const lent = ralenti > 0 ? dt * 0.3 : dt; if (actif) envol = null; if (envol) jaillir(m, dt); camera(m, dt); S.rendre(composer(m, lent)); c.clearRect(0, 0, L, H); if (envol) (envol.pose ? dessinerMue : dessinerVol)(m); if (actif || m.mort) surcouche(m, dt);
  }

  // L'éditeur : la bête seule, de profil, au milieu de la zone libre
  let modele = null;
  /** Une image de l'éditeur. Renvoie où sont ses pièces à l'écran. */
  function editer(dt, zone, regard) {
    const j = o.monde.joueur, s = H * 0.205 / j.r, hz = H * 0.2, y = zone.top + zone.height * 0.8, reperes = {}; modele ??= acteur(1);
    animer(modele, S.squelette('joueur'), { vx: 0, vy: 0, sens: 1, r: j.r, humeur: regard ? 'surpris' : o.expression() ?? 'normal', regard: regard ?? { x: 1, y: sin(o.t * 0.7) * 0.4 }, px: 0, py: 0, saut: 0 }, dt);
    const b = { p: 'joueur', a: modele, x: j.x, y: j.y, r: j.r, reperes }; c.clearRect(0, 0, L, H);
    S.rendre({ cam: { x: j.x - (zone.left + zone.width / 2 - L / 2) / s, y: j.y, s, hz, h: (y - hz) / s, d: 10 }, betes: [b], heros: j, moi: b, dt, fermer: 1 }); return reperes;
  }

  return { R, P, entrer, reprendre, taille, dessiner, editer, glisser, habiller, hud, entree, appui, bouge, lache, touche, lacherTout, rythme, occupe, outils, conseils: () => R.conseils(), get scene() { return S; }, get cam() { return cam; } };
}
