// Le face-à-face et le rodéo, vus de près : ce que prépare l'autre, ce que ton doigt peut répondre, et l'effet de chaque geste.
import * as Son from './son.js';
import { ENCRE } from './dessin.js';
import { PARADE, apercu, quiGagne } from './duel.js';
import { CHOSES } from './regions.js';
import { RANCUNES } from './social.js';
import { P2, PIECES2 } from './sim.js';

const { sin, max, min, abs, PI, round } = Math;
const SENS = { haut: [0, -1, 0], bas: [0, 1, PI], avant: [1, 0, PI / 2], arriere: [-1, 0, -PI / 2], droite: [1, 0, PI / 2], gauche: [-1, 0, -PI / 2] };
const OR = '#ffd257', ROSE = '#ff9fc0', ROUGE = '#ff6b5e', CREME = '#fff6e3', GRIS = '#d5d0ea', VERT = '#c9f7a0';

// Ce que l'on lit après chaque geste : texte, couleur, son
const REPONSES = {
  parfait: ['Parfait !', OR, 'parfait'], bien: ['Bien !', VERT, 'bien'], rate: ['Raté…', GRIS, 'rate'], lent: ['Trop tard…', GRIS, 'rate'], pardon: ['Tes plumes te sauvent !', ROSE, 'bien'],
  teteTenue: ['Tête haute !', OR, 'fier'], pasImpressionne: ['Même pas peur…', GRIS, 'rate'], mepris: ['Pfff…', GRIS, 'rate'], apaise: ['Tout doux…', ROSE, 'bien'], espace: ['Ouf, de l’air', ROSE, 'bien'], fige: ['Tu restes figé…', GRIS, 'rate'],
  impressionne: ['Impressionnant !', OR, 'fier'], danseParfaite: ['Quelle danse !', ROSE, 'parfait'], sursaut: ['Tu as bougé !', GRIS, 'rate'], immobile: ['En confiance', ROSE, 'bien'], defiGagne: ['Quelle force !', OR, 'fier'], defiPerdu: ['Trop costaud…', GRIS, 'rate'],
  fauche: ['Pas assez d’ADN', GRIS, 'rate'], vexe: ['Vexé !', GRIS, 'rate'], bouscule: ['Hé, doucement !', GRIS, 'rate'], retenu: ['Pas si vite !', GRIS, 'rate'],
};
const COUPS = { mou: ['Pouf…', GRIS], surprise: ['Surprise !', OR], contre: ['Contre !', OR], pare: ['Paré…', GRIS], bien: ['Paf !', CREME], enchaine: ['Paf ! Paf !', OR], traitre: ['Coup bas !', ROUGE] };
const ISSUES = { ami: ['Ami !', ROSE, 'ami'], soumis: ['À tes pieds !', OR, 'soumis'], aterre: ['À terre !', OR, 'aterre'], perdu: ['Aïe…', GRIS, 'mort'], paix: ['On fait la paix', ROSE, 'bien'], lasse: ['Trop vif pour lui !', VERT, 'bien'], ennui: ['Quel ennui…', GRIS, 'rate'], partir: ['À plus !', CREME, 'esquive'] };

export function surFace(u) {
  const { o, c, mot, ecrire, picto, tenue, doigt } = u, { $ } = o, rates = {}, flash = { t: 0, coul: '' };
  let aide = false, sonne = null;
  const haut = b => (u.S.squelette(u.cle(b))?.haut ?? 1.6) * b.r, tete = (b, dx = 0, dz = 0.3) => ({ x: b.x + dx, y: b.y, z: haut(b) + dz });
  /** Vrai les n premières fois. */
  const encore = (cle, n) => { const v = o.partie.vus; for (let i = 1; i <= n; i++) if (!v.includes(cle + i)) { v.push(cle + i); return true; } return false; };
  const il = b => (b.n.f ? 'Elle' : 'Il');

  // ───────────── Première fois : le temps s'arrête et on explique ─────────────

  function expliquer(m, { type, geste, coup, b }) {
    const s = m.duel.signe, dire = (cle, txt, apres, attendu, muet) => { if (encore(`g-${cle}`, 1)) u.geler(txt, apres, attendu, muet); };
    if (type === 'appel') dire(`appel${geste}`, { haut: `${il(b)} se dresse pour te saluer. Fais pareil : glisse ton doigt vers le haut !`, bas: `${il(b)} s’incline pour te saluer. Fais pareil : glisse ton doigt vers le bas !`, tap: `${il(b)} chante pour te saluer. Réponds : touche l’écran !` }[geste], 0.6, [geste]);
    if (type === 'menace') dire('menace', `${il(b)} te toise ! Doigt vers le haut : tu lui tiens tête, ${b.n.f ? 'elle' : 'il'} te craint. Doigt vers le bas : tu l’apaises, ${b.n.f ? 'elle' : 'il'} t’aime.`, 0.5);
    if (type === 'ouverture') dire('ouverture', `À toi ! Remplis le cœur : c’est ${b.n.f ? 'une amie' : 'un ami'}. Remplis l’éclair : ${b.n.f ? 'elle' : 'il'} se soumet.`, 0.35);
    if (type === 'attaque' && !s?.feinte) dire(coup, { haute: `${il(b)} vise ta tête ! Glisse vers le bas pour te baisser.`, basse: `${il(b)} vise tes pattes ! Glisse vers le haut pour sauter.`, charge: `${il(b)} charge ! Glisse en arrière pour l’éviter.` }[coup], max(0.3, (s?.duree ?? 1.1) - 0.27), [PARADE[coup]]);
    if (type === 'danse') dire('danse', 'Une danse ! Regarde bien, puis refais-la en rythme.', 0.15, null, true);
    if (type === 'regard') dire('regard', `${il(b)} te fixe… Lève le doigt et ne bouge plus du tout.`, 0.1, null, true);
    if (type === 'defi') dire('defi', 'Épreuve de force ! Tape l’écran le plus vite possible.', 0.2, ['tap']);
    if (type === 'offre') dire('offre', `${il(b)} te propose un marché. En bas pour accepter, en arrière pour marchander.`, 0.4);
  }

  // ───────────── Ce qui se passe ─────────────

  const R = {
    duel({ b, surprise, epreuve, rancune, relais }) {
      Son.jouer('duel'); u.secouer(0.5); sonne = null; if (relais) return; if (rancune) { Son.voix(b.espece, 'menace'); o.annoncer(`${b.nom} est encore ${RANCUNES[rancune]}. Gagne son cœur pour te faire pardonner un peu.`, { urgent: true }); return; }
      if (epreuve) o.annoncer(epreuve === 'ami' ? `${b.n.nom} t’écoute. Gagne son cœur !` : `${b.n.nom} relève le défi !`, { urgent: true }); else if (!surprise) Son.voix(b.espece, 'question');
    },
    zap({ x, y }) { Son.jouer('zap'); flash.t = 0.25; flash.coul = '255,240,150'; u.eclats({ x, y, z: 1.2 }, '#fff3a0', 16, 5); mot('Zap !', { x, y, z: 2.4 }, OR, 30); },
    signe(e) {
      const cle = e.type + (e.coup ?? ''); u.degeler(); Son.voix(e.b.espece, e.type); const q = tenue(e.b); if (e.geste === 'tap') q.chante = 0.5;
      aide = encore(`f-${cle}`, e.type === 'attaque' ? 3 : 2) || (rates[cle] ?? 0) >= 2; if (e.feinte) mot('Feinte !', tete(e.b, -0.4), ROUGE, 22); expliquer(o.monde, e);
    },
    coeur({ n }) { const b = o.monde.duel.b; if (abs(n) < 2) return; if (n > 0) { u.pluie(b, 'coeur', min(8, 1 + n / 4), '#ffffff'); Son.jouer('coeur'); } mot(`${n > 0 ? '+' : '−'}${abs(n)}`, tete(b, -0.55, 0.1), n > 0 ? ROSE : GRIS, 24, n > 0 ? 'coeur' : 'brise', 1.15); },
    foudre({ n }) { const b = o.monde.duel.b; if (abs(n) < 3) return; mot(`${n > 0 ? '+' : '−'}${abs(n)}`, tete(b, 0.6, 0.35), n > 0 ? OR : GRIS, 22, 'eclair', 1.1); if (n > 7) { u.eclats({ x: b.x, y: b.y, z: haut(b) * 0.8 }, OR, 7, 3.4); u.onde(o.monde.joueur, 3.4, OR); } },
    coup({ res, b, premier }) {
      const [txt, coul] = COUPS[res], fort = res === 'contre' || res === 'enchaine' || res === 'surprise'; u.fendre(); Son.jouer(res === 'mou' || res === 'pare' ? 'bloque' : fort ? 'grosCoup' : 'coup'); mot(txt, tete(b, -0.2, 0.75), coul, fort ? 32 : 25);
      if (res === 'mou' || res === 'pare') return; tenue(b).recul = 0.4; u.secouer(fort ? 1 : 0.55); u.eclats({ x: b.x - b.r * 0.6, y: b.y, z: haut(b) * 0.55 }, premier ? '#ffd0c0' : '#fff3c0', fort ? 18 : 10, fort ? 5.5 : 4);
    },
    contre({ x, y }) { u.ralentir(0.5); flash.t = 0.2; flash.coul = '255,255,255'; u.onde({ x, y }, 4, '#ffffff'); },
    reponse({ res, b }) {
      const r = REPONSES[res], s = o.monde.duel.dernier; Son.jouer(r[2]); mot(r[0], tete(b, -0.2, 0.8), r[1], r[2] === 'parfait' ? 32 : 24, null, 1.2);
      if (r[2] === 'rate') rates[s] = (rates[s] ?? 0) + 1; if (r[2] === 'parfait') { u.ralentir(0.28); u.eclats({ x: b.x, y: b.y, z: haut(b) }, r[1], 14, 4); }
    },
    etourdi({ b }) { sonne = b; mot(b.n.f ? 'Sonnée !' : 'Sonné !', tete(b, 0.3, 0.2), OR, 24); Son.jouer('sonne'); },
    calme({ b }) { u.pluie(b, 'coeur', 6); mot(`${il(b)} se calme`, tete(b, 0, 1), ROSE, 26, null, 1.4); Son.jouer('bien'); },
    patience({ reste, b }) { if (reste === 1) mot('Dernière chance…', tete(b, 0, 1.15), ROUGE, 20, null, 1.4); },
    impact({ coup, ok, b }) { const q = tenue(b); q.fente = 0.32; q.coup = coup; Son.jouer('fouette'); if (ok && coup === 'basse') u.sauter(); rates[`attaque${coup}`] = ok ? 0 : (rates[`attaque${coup}`] ?? 0) + 1; },
    esquive({ res, x, y }) { const top = res === 'parfait'; mot(top ? 'Parfait !' : 'Esquivé !', { x: x - 0.3, y, z: haut(o.monde.joueur) + 0.5 }, top ? OR : VERT, top ? 34 : 24); Son.jouer(top ? 'parfait' : 'esquive'); if (top) { u.ralentir(0.4); u.eclats({ x, y, z: 1 }, OR, 14, 4.5); } },
    bloque({ x, y }) { Son.jouer('bloque'); mot('Toc !', { x, y, z: 2 }, '#bfe6ff', 28); u.eclats({ x: x + 0.5, y, z: 1 }, '#dff2ff', 10, 4); u.secouer(0.5); },
    mal({ x, y }) { Son.jouer('mal'); navigator.vibrate?.(40); u.secouer(1.2); flash.t = 0.35; flash.coul = '255,60,60'; u.eclats({ x, y, z: 0.9 }, '#ff6f7d', 14, 4.5); mot('Aïe !', { x: x - 0.4, y, z: haut(o.monde.joueur) + 0.3 }, ROUGE, 28); },
    pouet({ x, y }) { Son.jouer('pouet'); for (let i = 0; i < 6; i++) u.S.particule({ type: 'poudre', x: x + (Math.random() - 0.5), y: y + 0.1, z: 0.5 + Math.random(), vx: (Math.random() - 0.5) * 2, vz: 0.6, vie: 0.9, r: 1.1, coul: '#b7f06a', alpha: 0.7 }); mot('Pouêt !', { x, y, z: 2.2 }, '#c9f76a', 24); },
    temps({ g, b }) { tenue(b).chante = g === 'tap' ? 0.4 : 0; Son.jouer(`geste-${g}`); },
    note({ g, juste, net }) { if (juste) { Son.jouer(`geste-${g}`); if (g === 'tap') u.chanter(); if (net) Son.jouer('coeur'); } else Son.jouer('rate'); },
    battement() { Son.jouer('tic'); },
    pousse({ x, y }) { Son.jouer('tic'); u.S.particule({ type: 'poudre', x: x - 0.4, y: y + 0.1, z: 0.1, vx: -1.6, vz: 0.6, vie: 0.5, r: 0.7, coul: '#ffffff', alpha: 0.6 }); u.secouer(0.18); },
    marche({ objet, prix }) { Son.jouer('argent'); mot(`Marché conclu ! −${prix} ADN`, { X: u.L / 2, Y: u.H * 0.44 }, OR, 24, null, 1.4); if (!objet.id) o.annoncer(`Tu as ${CHOSES[objet.g].nom} !`); },
    rabais({ prix, b }) { Son.voix(b.espece, 'question'); Son.jouer('argent'); mot(`Bon… ${prix} ADN ?`, tete(b, -0.3, 0.9), CREME, 24, null, 1.3); },
    chante({ x, y }) { u.chanter(); Son.jouer('chante'); for (let i = 0; i < 2; i++) u.S.particule({ type: 'note', x: x + 0.7, y: y + 0.1, z: 1.4, vx: 1.6 + Math.random(), vz: 1, vie: 0.9, r: 0.34, coul: '#ffffff', a: 0.2 }); },
    issue({ issue, b }) { const r = ISSUES[issue]; u.degeler(); if (!r) return; Son.jouer(r[2]); mot(issue === 'lasse' && b.n.f ? 'Trop vif pour elle !' : r[0], { X: u.L / 2, Y: u.H * 0.42 }, r[1], 44, null, 1.5); if (issue === 'ami') { u.pluie(b, 'coeur', 14); u.pluie(o.monde.joueur, 'coeur', 8); } if (issue === 'soumis' || issue === 'aterre') { u.ralentir(0.45); u.secouer(0.9); u.onde(b, 4.5, OR); } },

    // Rodéo
    prise({ b }) { Son.jouer('frappe'); u.secouer(0.6); mot('Sur son dos !', { x: b.x, y: b.y, z: haut(b) + 1.6 }, OR, 28); },
    ruade({ dir }) { Son.jouer('ruade'); u.secouer(0.35); if (encore('g-ruade', 1)) u.geler('Tiens bon ! Glisse dans le sens de la flèche avant que l’anneau se vide.', 0.12); },
    tient({ reste, x, y }) { Son.jouer('parfait'); u.eclats({ x, y, z: 1.6 }, OR, 9, 3.5); if (reste) mot(reste === 1 ? 'Encore un !' : 'Oui !', { x, y, z: 3 }, OR, 26); else { mot('Maîtrisé !', { x, y, z: 3 }, OR, 34); u.ralentir(0.35); } },
    ejecte({ x, y, mal }) { Son.jouer(mal ? 'mal' : 'rate'); u.secouer(mal ? 1 : 0.6); mot(mal ? 'Aïe, les cornes !' : 'Éjecté !', { x, y, z: 2 }, mal ? ROUGE : CREME, 28); },
  };

  // ───────────── Compteurs du haut ─────────────

  function hud(m, change) {
    const d = m.duel; if (change('duel', !!d)) $('duel').hidden = !d; if (!d) return; const b = d.b;
    if (change('qui', b)) { $('duel-nom').textContent = u.nomCourt(b); for (const k of ['coeur', 'foudre']) { const g = $(`duel-${k}-g`).getContext('2d'); g.clearRect(0, 0, 64, 64); u.S.picto(g, k === 'coeur' ? 'coeur' : 'eclair', 32, 32, 50); } }
    // Le doigt tient une direction : la jauge montre déjà ce qu'elle gagnerait
    const [pc, pk] = (libre(d) && apercu(m)[d.zone]) || [0, 0];
    if (change('dc', `${round(d.coeur)}|${pc}`)) { $('duel-coeur').style.setProperty('--p', min(1, (d.coeur + max(0, pc)) / 100)); $('duel-coeur').style.setProperty('--k', d.coeur / 100); $('duel-coeur').setAttribute('aria-label', `Amitié ${round(d.coeur)} sur 100`); }
    if (change('df', `${round(d.foudre)}|${pk}`)) { $('duel-foudre').style.setProperty('--p', min(1, (d.foudre + max(0, pk)) / 100)); $('duel-foudre').style.setProperty('--k', d.foudre / 100); $('duel-foudre').setAttribute('aria-label', `Crainte ${round(d.foudre)} sur 100`); }
    const blesse = d.combat || b.pv < b.pvMax; if (change('etat', blesse ? `v${b.pv.toFixed(1)}` : `p${d.patience}`)) $('duel-etat').innerHTML = blesse ? `<u role="img" aria-label="Santé" style="--k:${max(0, b.pv / b.pvMax)}"></u>` : Array.from({ length: 3 }, (_, i) => `<i class="${i < d.patience ? 'p' : ''}"></i>`).join('');
    const q = quiGagne(m), n = d.file.length, e = b.n.f ? 'e' : ''; if (change('note', `${q >= 1.15 ? 2 : +(q >= 0.8)}${n}`)) $('duel-note').textContent = `${q >= 1.15 ? 'Tu l’impressionnes' : q >= 0.8 ? 'De ta taille' : `Plus imposant${e} que toi`}${n ? `, et ${n} autre${n > 1 ? 's' : ''} derrière` : ''}`;
  }

  /** C'est au joueur de choisir son attitude. */
  const libre = d => !d.fin && ['menace', 'ouverture'].includes(d.signe?.type);

  // ───────────── Dessin ─────────────

  const cercle = (x, y, r) => { c.beginPath(); c.arc(x, y, max(0, r), 0, 7); };
  const disque = (x, y, r, coul) => { cercle(x, y, r); c.fillStyle = coul; c.fill(); c.lineWidth = 3; c.strokeStyle = ENCRE; c.stroke(); };
  function anneau(x, y, r, k, coul, w = 6) { c.lineCap = 'round'; cercle(x, y, r); c.strokeStyle = 'rgba(29,36,80,.6)'; c.lineWidth = w + 4; c.stroke(); if (k <= 0.01) return; c.beginPath(); c.arc(x, y, r, -PI / 2, -PI / 2 + PI * 2 * min(1, k)); c.strokeStyle = coul; c.lineWidth = w; c.stroke(); }
  const milieu = () => [u.L / 2, u.H - u.bas - 66]; // là où se lit ce que le doigt peut faire

  /** Un grand geste à faire : la flèche, et un doigt qui la suit. */
  function montrer(z, reste) {
    const [x, y] = milieu(), q = (o.t * 1.2) % 1; anneau(x, y, 54, reste, reste > 0.35 ? CREME : ROUGE);
    c.globalAlpha = 0.9; cercle(x, y, 49); c.fillStyle = 'rgba(29,36,80,.62)'; c.fill(); c.globalAlpha = 1;
    if (z === 'tap') { const k = 1 - abs(sin(o.t * 5)); picto('note', x, y - 8, 46 + 6 * k); disque(x + 20, y + 24, 12 - 3 * k, '#ffffff'); return; }
    const [dx, dy, a] = SENS[z], g = min(1, q * 1.7); picto('fleche', x, y, 72, a); c.globalAlpha = q < 0.6 ? 1 : (1 - q) / 0.4; disque(x + dx * (g - 0.5) * 62, y + dy * (g - 0.5) * 62, 13, OR); c.globalAlpha = 1;
  }
  /** Un nom de geste, suivi de ce qu'il change : +10 cœur, −22 cœur brisé, +17 éclair. */
  function etiquette(txt, [coeur, foudre] = [0, 0], x, y, px, cote) {
    const l = [[coeur, coeur > 0 ? 'coeur' : 'brise', coeur > 0 ? ROSE : GRIS], [abs(foudre) < 5 ? 0 : foudre, 'eclair', foudre > 0 ? OR : GRIS]].filter(q => q[0]), p = px * 0.95, w0 = u.mesurer(txt, px), n = v => `${v > 0 ? '+' : '−'}${abs(v)}`, w = l.reduce((a, q) => a + 7 + u.mesurer(n(q[0]), p) + p * 1.15, w0); let X = cote === 'left' ? x : cote === 'right' ? x - w : x - w / 2;
    ecrire(txt, X, y, px, '#fff', { cote: 'left' }); X += w0; for (const [v, g, coul] of l) { X += 7; ecrire(n(v), X, y, p, coul, { cote: 'left' }); X += u.mesurer(n(v), p) + p * 0.55; picto(g, X, y - p * 0.34, p * 1.1); X += p * 0.6; }
  }
  /** Tout ce que l'on peut tenter : une pastille par direction. l = { zone: [image, texte, couleur, maintien, effet] } */
  function rosace(d, l, reste) {
    const [x, y0] = milieu(), y = y0 - (l.tap ? 14 : 0), nx = 62, ny = l.tap ? 58 : 44; anneau(x, y, 25, reste, reste > 0.3 ? CREME : ROUGE, 4);
    for (const [z, q] of Object.entries(l)) {
      if (!q) continue; const [g, txt, coul, tenu = 0, effet] = q, [dx, dy] = SENS[z] ?? [0, 0], X = x + dx * nx, Y = y + dy * ny, la = z !== 'tap' && d.zone === z, r = (z === 'tap' ? 18 : 21) + (la ? 5 : 0);
      disque(X, Y, r, la ? '#ffffff' : coul); picto(g, X, Y, r * 1.45, g === 'fleche' ? SENS[z][2] : 0); if (la && tenu > 0) anneau(X, Y, r + 5, tenu, coul, 6);
      const px = la ? 16 : 14; if (z === 'haut') etiquette(txt, effet, X, Y - r - 8, px); else if (z === 'tap') etiquette(txt, effet, X, Y + r + 14, 13); else etiquette(txt, effet, X + dx * (r + 7) + (z === 'bas' ? r + 7 : 0), Y + 5, px, z === 'arriere' ? 'right' : 'left');
    }
  }
  /** Ce qui va te tomber dessus : l'endroit visé, et un cercle qui se referme jusqu'au coup. */
  function danger(m, d, s) {
    const j = m.joueur, b = d.b, [X, Y, k] = u.S.vue(j.x, j.y), h = haut(j) * k, r = j.r * k, q = s.t / s.duree, reste = s.duree - s.t, pare = d.zone === PARADE[s.coup], net = reste <= 0.3 * m.st.esquive, a = 0.2 + 0.5 * q * q;
    c.fillStyle = pare ? `rgba(160,240,140,${a})` : `rgba(255,80,60,${a})`; c.strokeStyle = pare ? '#d6ffc0' : '#fff'; c.lineWidth = 2 + 2 * q; c.lineJoin = 'round'; c.beginPath();
    if (s.coup === 'haute') { c.arc(X + r * 0.1, Y - h * 0.5, h * 0.72, -PI * 0.96, -PI * 0.04); c.quadraticCurveTo(X + r * 0.1, Y - h * 0.98, X + r * 0.1 - h * 0.72 * 0.99, Y - h * 0.59); }
    else if (s.coup === 'basse') c.ellipse(X + r * 0.1, Y - r * 0.12, r * 1.6, r * 0.42, 0, 0, 7);
    else { const [Xb] = u.S.vue(b.x - b.r * 1.1, b.y), w = r * 0.24, p = X + r * 0.5; c.moveTo(Xb, Y - w); c.lineTo(p, Y - w); c.lineTo(p, Y - w * 2.3); c.lineTo(X - r * 0.9, Y); c.lineTo(p, Y + w * 2.3); c.lineTo(p, Y + w); c.lineTo(Xb, Y + w); }
    c.closePath(); c.fill(); c.stroke();
    const R0 = h * 0.6; c.lineCap = 'round'; cercle(X, Y - h * 0.48, R0 + (1 - q) * h * 0.75); c.strokeStyle = 'rgba(29,36,80,.55)'; c.lineWidth = 8; c.stroke(); c.strokeStyle = net ? OR : '#fff'; c.lineWidth = net ? 6 : 4; c.stroke();
    if (reste < 0.24 && m.st.force) { const [xb, yb, kb] = u.S.vue(b.x, b.y, haut(b) * 0.55); picto('etincelle', xb - b.r * kb * 0.9, yb, 90); } // la fenêtre du contre
    if (aide) montrer(PARADE[s.coup], 1 - q);
  }
  function danse(s) {
    const N = s.suite.length, e = min(60, 330 / N), x0 = u.L / 2 - (N - 1) * e / 2, y = u.H - u.bas - 46, t0 = s.pas * (N + 2);
    ecrire(s.moi ? 'À toi, en rythme !' : 'Regarde…', u.L / 2, y - 44, 17, s.moi ? OR : CREME);
    for (let q = 0; q < N; q++) {
      const X = x0 + q * e, vu = s.moi || q <= s.i, v = s.notes[q], la = !s.moi && q === s.i, k = la ? 1.22 : 1, dt = t0 + q * s.pas - s.t; disque(X, y, 21 * k, v === 0 ? '#8f88b0' : v === 2 ? OR : v ? VERT : la ? ROSE : vu ? CREME : 'rgba(255,246,227,.3)');
      if (vu) { c.globalAlpha = v === 0 ? 0.4 : 1; if (s.suite[q] === 'tap') picto('note', X, y, 27 * k); else picto('fleche', X, y, 29 * k, SENS[s.suite[q]][2]); c.globalAlpha = 1; }
      if (s.moi && v === null && dt < s.pas * 1.7) { cercle(X, y, 23 + max(0, dt / s.pas) * 30); c.strokeStyle = 'rgba(29,36,80,.6)'; c.lineWidth = 7; c.stroke(); c.strokeStyle = abs(dt) < 0.13 ? OR : '#fff'; c.lineWidth = 4; c.stroke(); }
    }
  }
  function regard(s) { const [x, y] = milieu(), k = s.t / s.duree; anneau(x, y, 48, k, '#a8ffd8', 8); cercle(x, y, 42); c.fillStyle = 'rgba(29,36,80,.62)'; c.fill(); picto('oeil', x, y, 74 + 3 * sin(o.t * 4)); ecrire('Ne bouge plus…', x, y - 62, 18, '#d8fff0'); }
  function defi(s) {
    const [x, y] = milieu(), l = 132; c.fillStyle = ENCRE; c.beginPath(); c.roundRect(x - l - 5, y - 1, l * 2 + 10, 32, 16); c.fill(); c.fillStyle = '#5b5490'; c.beginPath(); c.roundRect(x - l, y + 4, l * 2, 22, 11); c.fill();
    const X = x + s.pos * (l - 12); c.fillStyle = s.pos >= 0 ? OR : ROUGE; c.beginPath(); c.roundRect(min(x, X), y + 4, max(2, abs(X - x)), 22, 6); c.fill(); disque(X, y + 15, 17, CREME); picto('griffe', X, y + 15, 24);
    const k = 1 + 0.12 * abs(sin(o.t * 12)); ecrire('Tape vite !', x, y - 14, 24 * k, OR); anneau(x + l + 34, y + 15, 14, 1 - s.t / s.duree, CREME, 5);
  }
  function offre(m, d, s) {
    const [x, y] = milieu(), riche = o.partie.adn >= s.prix, nom = s.objet.id ? PIECES2[s.objet.id].nom : CHOSES[s.objet.g].nom.replace('une ', '').replace(/^./, l => l.toUpperCase());
    ecrire(nom, x, y - 78, 19, CREME); ecrire(`${s.prix} ADN`, x, y - 58, 17, riche ? OR : ROUGE); if (s.objet.id) c.drawImage(u.vignette(P2(s.objet.id)), x - 38, y - 56, 76, 76); else picto(s.objet.g, x, y + 8, 60);
    rosace(d, { bas: ['main', riche ? 'D’accord' : 'Trop cher…', riche ? ROSE : '#b9b3cc'], arriere: ['sac', s.patience > 0 ? 'Marchander' : 'Encore ? Risqué…', s.patience > 0 ? OR : ROUGE] }, 0);
  }

  /** Dessine tout ce qui aide à lire un face-à-face ou un rodéo. */
  function dessiner(m, dt) {
    const d = m.duel, s = d?.signe, q = m.prise; flash.t = max(0, flash.t - dt);
    if (flash.t > 0) { const g = c.createRadialGradient(u.L / 2, u.H / 2, u.H * 0.3, u.L / 2, u.H / 2, u.L * 0.6), a = min(1, flash.t * 4); g.addColorStop(0, `rgba(${flash.coul},${a * 0.12})`); g.addColorStop(1, `rgba(${flash.coul},${a * 0.6})`); c.fillStyle = g; c.fillRect(0, 0, u.L, u.H); }
    if (d && sonne === d.b && s?.etourdi) { const [X, Y, k] = u.S.vue(d.b.x - d.b.r * 0.5, d.b.y, haut(d.b)); for (let i = 0; i < 4; i++) { const a = o.t * 4.5 + i * PI / 2; picto('etoile', X + Math.cos(a) * 0.5 * k * d.b.r, Y - 4 + sin(a) * 9, 20); } } else if (!s?.etourdi) sonne = null;
    if (s && !d.fin) {
      const reste = 1 - s.t / s.duree, t = z => (s.tenu?.[z] ?? 0) / (s.type === 'menace' ? 0.75 : 0.42);
      if (s.type === 'attaque') danger(m, d, s);
      else if (s.type === 'appel') { if (aide) montrer(s.geste, reste); else { const [X, Y] = u.S.vue(d.b.x + 0.35, d.b.y, haut(d.b) * 0.96); anneau(X, Y - 46, 37, reste, reste > 0.35 ? CREME : ROUGE, 4); } }
      else if (libre(d)) { // les mêmes gestes, les mêmes mots, partout ; et ce que chacun changerait
        const e = apercu(m), sortie = !d.combat ? 'S’en aller' : d.epreuve === 'duel' ? null : d.parades ? `S’en aller ${d.serie + 1}/2` : 'Esquive d’abord';
        rosace(d, { haut: ['eclair', 'Tenir tête', OR, t('haut'), e.haut], bas: ['coeur', 'Apaiser', ROSE, t('bas'), e.bas], arriere: sortie && ['fleche', sortie, d.combat && !d.parades ? '#b9b3cc' : '#bfe6ff', t('arriere')], avant: m.st.force > 0 && ['griffe', 'Frapper', ROUGE, 0, e.avant], tap: s.type === 'ouverture' && ['note', 'Chanter', CREME, 0, e.tap] }, reste);
      }
      else ({ danse, regard, defi, offre: s => offre(m, d, s) })[s.type]?.(s);
    }
    if (q) {
      const [X, y] = milieu(); for (let i = 0; i < q.total; i++) disque(X + (i - (q.total - 1) / 2) * 26, y - 70, 9, i < q.total - q.reste ? OR : 'rgba(255,246,227,.4)');
      if (q.dir) { const r = 1 - q.t / q.delai; anneau(X, y, 47, r, r > 0.4 ? CREME : ROUGE, 8); cercle(X, y, 41); c.fillStyle = 'rgba(29,36,80,.62)'; c.fill(); picto('fleche', X, y, 66 + 6 * sin(o.t * 14), SENS[q.dir][2]); }
    }
    if ((d || q) && doigt.id !== null) { const r = 66; c.globalAlpha = 0.25; cercle(doigt.x0, doigt.y0, 40); c.fillStyle = '#fff'; c.fill(); c.globalAlpha = 0.75; cercle(doigt.x0 + doigt.x * r, doigt.y0 + doigt.y * r, 19); c.fill(); c.globalAlpha = 1; }
  }

  return { R, hud, dessiner };
}
