// Dessins de la terre ferme : bêtes vues de profil et paysage. Aucune image, tout est tracé par le code.
import { rayonForme, estBouche, estOeil, estPatte } from './sim.js';
import { ENCRE, TRACE, TAILLE_OEIL, cerne, contour, des, halo, melange, motif, oeil, ovale, rond, dessinerCoquille } from './dessin.js';
import { TERRAIN, VILLAGE } from './terre.js';

const TAU = Math.PI * 2, { sin, cos, max, min, abs, PI } = Math;
export const K = 0.6; // le sol est vu en biais : la profondeur est écrasée

// ───────────── Pièces, x vers l'extérieur du corps ; sur le dos, +y est vers l'avant ─────────────
const PATTES = { petitespattes: { long: 0.55, gros: 0.26 }, longuespattes: { long: 1.1, gros: 0.2 }, grossespattes: { long: 0.62, gros: 0.42 }, ressorts: { long: 0.85, gros: 0.16 } };
const PAIRES = ['cornes', 'oreilles', 'bras'];
const forme2 = (c, o, coul, r, tracer, l = 0.07) => { c.beginPath(); tracer(); c.closePath(); c.fillStyle = coul; c.fill(); c.strokeStyle = o.bord; c.lineWidth = r * l; c.lineJoin = 'round'; c.stroke(); };
const PROFIL = {
  bec(c, r, t, o) {
    const q = o.ouvre * 0.35 + 0.03;
    for (const [s, coul] of [[1, '#e0913a'], [-1, '#ffc24a']]) {
      c.save(); c.rotate(s * q);
      forme2(c, { bord: '#8a4b1c' }, coul, r, () => { c.moveTo(-r * 0.14, 0); c.quadraticCurveTo(-r * 0.12, s * r * 0.27, r * 0.1, s * r * 0.24); c.quadraticCurveTo(r * 0.36, s * r * 0.16, r * 0.5, s * r * 0.02); });
      c.restore();
    }
  },
  crocs: TRACE.machoires, trompe: TRACE.trompe, poison: TRACE.poison, electrique: TRACE.electrique,
  carapace(c, r, t, o) { c.save(); c.scale(1.15, 1.5); TRACE.carapace(c, r, t, o); c.restore(); },
  queue(c, r, t, o) {
    const s = sin(t * 3.2) * 0.25;
    for (const [coul, plus] of [[o.bord, r * 0.12], [o.c2, 0]]) {
      c.strokeStyle = coul; c.lineCap = 'round';
      for (let i = 0; i < 8; i++) { const p = u => [r * (-0.15 + u * 0.95), r * (u * u * (0.75 + s) - u * 0.1)]; c.lineWidth = r * 0.34 * (1 - i / 8 * 0.6) + plus; c.beginPath(); c.moveTo(...p(i / 8)); c.lineTo(...p((i + 1) / 8)); c.stroke(); }
    }
  },
  plumes(c, r, t, o) {
    for (const [a, l, coul] of [[-0.5, 0.75, o.c2], [0.5, 0.75, o.c2], [0, 0.95, melange(o.c1, '#ffffff', 0.45)]]) {
      c.save(); c.rotate(a + sin(t * 2.4 + a) * 0.06); const L = r * l;
      forme2(c, o, coul, r, () => { c.moveTo(-r * 0.1, 0); c.quadraticCurveTo(L * 0.5, -r * 0.2, L, 0); c.quadraticCurveTo(L * 0.5, r * 0.2, -r * 0.1, 0); }, 0.055);
      c.beginPath(); c.moveTo(r * 0.05, 0); c.lineTo(L * 0.75, 0); c.lineWidth = r * 0.035; c.stroke(); c.restore();
    }
  },
  oreilles(c, r, t, o) {
    const s = sin(t * 1.7) * 0.08; c.save(); c.rotate(-0.35 + s);
    forme2(c, o, o.c1, r, () => { c.moveTo(-r * 0.12, -r * 0.2); c.quadraticCurveTo(r * 0.5, -r * 0.34, r * 0.85, 0); c.quadraticCurveTo(r * 0.45, r * 0.3, -r * 0.12, r * 0.2); });
    c.beginPath(); c.moveTo(r * 0.06, -r * 0.08); c.quadraticCurveTo(r * 0.42, -r * 0.17, r * 0.64, 0); c.quadraticCurveTo(r * 0.38, r * 0.15, r * 0.06, r * 0.1); c.fillStyle = 'rgba(255,120,150,.6)'; c.fill(); c.restore();
  },
  bras(c, r, t, o) {
    const b = o.geste ? sin(t * 9) * 0.5 - 0.8 : sin(t * 2.2) * 0.12;
    c.save(); c.rotate(b);
    cerne(c, o.c2, r * 0.17, o.bord, () => { c.moveTo(-r * 0.16, 0); c.quadraticCurveTo(r * 0.24, r * 0.16, r * 0.5, -r * 0.06); });
    for (const d of [-0.7, 0, 0.7]) { rond(c, r * 0.52 + cos(d) * r * 0.1, -r * 0.08 + sin(d) * r * 0.12, r * 0.085); c.fillStyle = o.c2; c.strokeStyle = o.bord; c.lineWidth = r * 0.05; c.stroke(); c.fill(); }
    c.restore();
  },
  cornes(c, r) {
    forme2(c, { bord: '#8a6a55' }, '#fff3d6', r, () => { c.moveTo(-r * 0.12, -r * 0.15); c.quadraticCurveTo(r * 0.36, r * 0.02, r * 0.66, -r * 0.3); c.quadraticCurveTo(r * 0.46, r * 0.22, -r * 0.12, r * 0.17); });
    c.strokeStyle = '#eec38f'; c.lineWidth = r * 0.05; for (const x of [0.1, 0.26]) { c.beginPath(); c.moveTo(x * r, -r * 0.11); c.lineTo((x + 0.03) * r, r * 0.12); c.stroke(); }
  },
};
function patte(c, id, r, o, pied, sol) { // dessinée depuis la hanche (0,0) jusqu'au pied
  const { gros } = PATTES[id], [px, leve] = pied, y = sol - leve;
  if (id === 'ressorts') {
    cerne(c, '#ffd257', r * 0.12, '#8a5a1c', () => { c.moveTo(0, 0); for (let i = 1; i <= 5; i++) c.lineTo(px * i / 6 + (i % 2 ? 1 : -1) * r * 0.17, y * i / 6); c.lineTo(px, y - r * 0.05); });
  } else cerne(c, o.c2, r * gros, o.bord, () => { c.moveTo(0, 0); c.quadraticCurveTo(px * 0.3 - (id === 'longuespattes' ? r * 0.28 : r * 0.05), y * 0.55, px, y - r * 0.08); });
  ovale(c, px + r * 0.09, y - r * 0.06, r * (0.16 + gros * 0.32), r * 0.13); c.fillStyle = o.bord; c.fill();
  ovale(c, px + r * 0.09, y - r * 0.08, r * (0.11 + gros * 0.32), r * 0.085); c.fillStyle = melange(o.c2, '#ffffff', 0.25); c.fill();
}

/** Hauteur du centre du corps au-dessus du sol, en rayons. */
export function hauteur(corps) {
  return rayonForme(corps.forme, PI / 2) * 0.86 + max(0.3, ...corps.pieces.map(p => PATTES[p.id]?.long ?? 0));
}

/** (x, y) = point au sol. o : {sens, marche, humeur, regard, ouvre, cligne, flash, geste, saut, dort, efface} */
export function dessinerProfil(c, corps, x, y, r, t, o = {}) {
  const f = corps.forme, H = hauteur(corps) * r, bord = melange(corps.c2, ENCRE, 0.62), sens = o.sens ?? 1, m = o.marche ?? 0;
  const e = { c1: corps.c1, c2: corps.c2, bord, ouvre: o.geste === 'chant' ? 0.6 + 0.4 * sin(t * 12) : o.ouvre ?? 0, humeur: o.humeur, cligne: o.cligne || o.dort, geste: o.geste };
  const sombre = { ...e, c1: melange(corps.c1, ENCRE, 0.25), c2: melange(corps.c2, ENCRE, 0.28) };
  let saut = (o.saut ?? 0) * r, tourne = 0, sx = 1, sy = 1;
  if (o.geste === 'danse') { tourne = sin(t * 9) * 0.24; saut += abs(sin(t * 9)) * r * 0.35; }
  if (o.geste === 'pose') { sy = 1.12; sx = 0.95; tourne = -0.16; }
  if (o.geste === 'chant') tourne = -0.14;
  if (o.dort) { sy = 0.9 + sin(t * 2) * 0.03; sx = 1.06; }
  c.save(); c.translate(x, y - saut); c.scale(sens * sx, sy); c.rotate(tourne);
  c.translate(0, -H - m * abs(sin(t * 2)) * r * 0.1 + (o.dort ? r * 0.3 : 0));
  const sol = H + m * abs(sin(t * 2)) * r * 0.1 - (o.dort ? r * 0.3 : 0);
  let rangPatte = 0;
  const jambes = loin => corps.pieces.forEach((p, i) => {
    if (!estPatte(p.id)) return;
    const a = p.a, R = r * rayonForme(f, a), ph = t * 2 + (loin ? PI : 0) + rangPatte++ * 1.9;
    c.save(); c.translate(cos(a) * R * 0.82 + (loin ? r * 0.2 : -r * 0.06), sin(a) * R * 0.72);
    if (o.efface === i) c.globalAlpha = 0.3;
    patte(c, p.id, r, loin ? sombre : e, [sin(ph) * r * 0.42 * m, max(0, cos(ph)) * r * 0.26 * m], sol - sin(a) * R * 0.72 - (loin ? r * 0.08 : 0));
    c.restore();
  });
  const poser = (p, i, loin) => {
    const R = r * rayonForme(f, p.a);
    c.save(); c.translate(cos(p.a) * R + (loin ? r * 0.24 : 0), sin(p.a) * R - (loin ? r * 0.02 : 0)); c.rotate(p.a);
    if (o.efface === i) c.globalAlpha = 0.3;
    PROFIL[p.id](c, r, t * 0.8 + i * 0.7, loin ? sombre : e); c.restore();
  };
  const devant = p => estBouche(p.id) || PAIRES.includes(p.id) || p.id === 'carapace';
  jambes(true); rangPatte = 0;
  corps.pieces.forEach((p, i) => { if (PAIRES.includes(p.id)) poser(p, i, true); });
  corps.pieces.forEach((p, i) => { if (!estOeil(p.id) && !estPatte(p.id) && !devant(p)) poser(p, i); });

  contour(c, f, r, t * 0.6, 1);
  c.lineWidth = r * 0.13; c.strokeStyle = bord; c.lineJoin = 'round'; c.stroke();
  const lx = -0.6 * sens, g = c.createRadialGradient(lx * r * 0.45, -r * 0.4, r * 0.1, 0, 0, r * 1.3);
  g.addColorStop(0, melange(corps.c1, '#ffffff', 0.5)); g.addColorStop(0.45, corps.c1); g.addColorStop(1, melange(corps.c1, corps.c2, 0.55));
  c.fillStyle = g; c.fill();
  c.save(); c.clip();
  if (corps.motif !== 'uni') motif(c, corps, r);
  c.fillStyle = 'rgba(255,255,255,.22)'; ovale(c, r * 0.15, r * 0.95, r * 0.95, r * 0.5); c.fill(); // ventre clair
  c.restore();
  c.fillStyle = 'rgba(255,110,140,.4)'; ovale(c, r * rayonForme(f, 0.35) * 0.62, r * 0.2, r * 0.15, r * 0.1); c.fill();
  c.fillStyle = 'rgba(255,255,255,.5)'; ovale(c, lx * r * 0.55, -r * 0.62 * f[2], r * 0.2, r * 0.1, lx < 0 ? -0.5 : 0.5); c.fill();

  jambes(false);
  corps.pieces.forEach((p, i) => { if (devant(p)) poser(p, i); });
  corps.pieces.forEach((p, i) => {
    if (!estOeil(p.id)) return;
    if (o.efface === i) c.globalAlpha = 0.3;
    const R0 = r * rayonForme(f, p.a), k = TAILLE_OEIL[p.id] * r * 1.12, tige = p.id === 'tiges', q = tige ? 1.4 : p.r;
    const n = o.regard ? Math.hypot(o.regard.x, o.regard.y) || 1 : 1, gx = o.regard ? o.regard.x / n * sens : 0.6, gy = o.regard ? o.regard.y / n : 0;
    for (const loin of [true, false]) { // deux yeux, le second un peu en retrait
      const x = cos(p.a) * R0 * q + (loin ? k * 1.55 : 0), y = sin(p.a) * R0 * q - (loin ? k * 0.1 : 0), kk = k * (loin ? 0.86 : 1);
      if (tige) cerne(c, corps.c1, r * 0.12, bord, () => { c.moveTo(cos(p.a) * R0 * 0.8 + (loin ? k * 0.8 : 0), sin(p.a) * R0 * 0.8); c.lineTo(x, y); });
      c.save(); c.translate(x, y); c.rotate(-PI / 2); // l'œil est conçu « avant vers le haut »
      oeil(c, 0, -0.001, kk, { ...e, regard: { x: -gy, y: gx }, lum: { x: 0.8, y: lx } }); c.restore();
    }
    c.globalAlpha = 1;
  });
  if (o.flash) { contour(c, f, r, t * 0.6, 1); c.globalAlpha = o.flash * 0.7; c.fillStyle = '#fff'; c.fill(); }
  c.restore();
}

/** Où se trouve chaque pièce à l'écran ; (x, y) = centre du corps, tourné vers la droite. */
export function reperes(corps, x, y, r) {
  return corps.pieces.map((p, i) => {
    const R = r * rayonForme(corps.forme, p.a), k = p.id === 'tiges' ? 1.4 : estOeil(p.id) ? p.r : estPatte(p.id) ? 0.95 + PATTES[p.id].long * 0.45 : 1.25;
    return { i, x: x + cos(p.a) * R * k, y: y + sin(p.a) * R * k };
  });
}
const LOUPE = { bec: 2.2, crocs: 2.2, trompe: 1.7, petitsyeux: 1.5, tiges: 1.4, petitespattes: 1.25, ressorts: 1.2, queue: 1.15, plumes: 1.4, oreilles: 1.5, bras: 1.6, cornes: 1.7, poison: 1.9, electrique: 1.8 }; // pour remplir la case
export function vignette(c, id, x, y, r, c1 = '#6fd6a8', c2 = '#2b8f8a', t = 0.4) {
  const e = { c1, c2, bord: melange(c2, ENCRE, 0.62), ouvre: 0.3, regard: { x: 0, y: 0.2 }, lum: { x: 0.8, y: -0.6 } };
  c.save(); c.translate(x, y); r *= LOUPE[id] ?? 1.1;
  if (estPatte(id)) { const l = PATTES[id].long; for (const s of [-0.45, 0.45]) { c.save(); c.translate(s * r, -r * 0.75); patte(c, id, r * 1.15, e, [0, 0], r * (0.75 + l * 0.75)); c.restore(); } }
  else if (estOeil(id)) for (const s of [-1, 1]) { const k = TAILLE_OEIL[id] * r * 1.5; if (id === 'tiges') cerne(c, c1, r * 0.13, e.bord, () => { c.moveTo(s * r * 0.3, r * 0.6); c.lineTo(s * r * 0.4, 0); }); c.save(); c.translate(s * r * 0.42, -r * 0.05); c.rotate(-PI / 2); oeil(c, 0, 0, k, e); c.restore(); }
  else { const debout = !estBouche(id) && id !== 'queue' && id !== 'bras'; if (debout) { c.rotate(-PI / 2); c.translate(-r * 0.45, 0); } else c.translate(-r * 0.4, id === 'queue' ? -r * 0.3 : 0); PROFIL[id](c, r * 1.25, t, e); }
  c.restore();
}

/** Les trois gestes de l'imitation : note, tourbillon, étoile. */
export const COUL_GESTES = ['#ff9fc9', '#8fd8ff', '#ffd257'];
export function symbole(c, g, x, y, r) {
  c.save(); c.translate(x, y); c.strokeStyle = c.fillStyle = ENCRE; c.lineCap = c.lineJoin = 'round'; c.lineWidth = r * 0.2;
  if (g === 0) { ovale(c, -r * 0.3, r * 0.5, r * 0.32, r * 0.24, -0.3); c.fill(); c.beginPath(); c.moveTo(-r * 0.02, r * 0.45); c.lineTo(-r * 0.02, -r * 0.65); c.quadraticCurveTo(r * 0.2, -r * 0.3, r * 0.5, -r * 0.2); c.stroke(); }
  if (g === 1) { c.beginPath(); for (let i = 0; i <= 26; i++) { const a = i / 26 * TAU * 1.6 - 1, R = r * (0.12 + i / 26 * 0.62); c.lineTo(cos(a) * R, sin(a) * R); } c.stroke(); }
  if (g === 2) { c.beginPath(); for (let i = 0; i < 10; i++) { const a = -PI / 2 + i * PI / 5, R = r * (i % 2 ? 0.34 : 0.8); c.lineTo(cos(a) * R, sin(a) * R); } c.closePath(); c.fill(); }
  c.restore();
}

// ───────────── Paysage (repère : x, profondeur × K) ─────────────
const bordMer = (y, t = 0) => TERRAIN.mer - 1.5 + sin(y * 0.35) * 0.9 + sin(y * 0.13 + 2) * 1.1 + sin(t * 1.1 + y * 0.2) * 0.25;

export function dessinerSol(c, m, vue, t) {
  const { x0, x1, y0, y1 } = vue; // rectangle visible, y déjà écrasé
  const g = c.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, '#a4dc7d'); g.addColorStop(1, '#7fc76a');
  c.fillStyle = g; c.fillRect(x0, y0, x1 - x0, y1 - y0);
  const grille = (pas, f) => { for (let u = Math.floor(x0 / pas) - 1; u <= x1 / pas + 1; u++) for (let v = Math.floor(y0 / K / pas) - 1; v <= y1 / K / pas + 1; v++) f((u + des(u, v, 1)) * pas, (v + des(u, v, 2)) * pas, des(u, v, 3), des(u, v, 4)); };
  grille(11, (x, y, q, w) => { c.globalAlpha = 0.16; c.fillStyle = w > 0.5 ? '#c9ee8f' : '#4fa85a'; ovale(c, x, y * K, 3 + q * 5, (2 + q * 4) * K); c.fill(); });
  c.globalAlpha = 1;
  // Plage et mer
  const rive = (dx, coul, t2 = 0) => { if (x0 > TERRAIN.mer + dx + 4) return; c.fillStyle = coul; c.beginPath(); c.moveTo(x0 - 1, y0); for (let y = y0; y <= y1 + 1; y += 0.8) c.lineTo(bordMer(y / K, t2) + dx + (dx > 3 ? sin(y * 0.9) * 0.7 : 0), y); c.lineTo(x0 - 1, y1 + 1); c.fill(); };
  rive(9.5, '#e9d893'); rive(8.6, '#f7e6ae'); rive(0.8, '#eed79a'); rive(0.35, '#ffffff', t); rive(0, '#4fc3d4', t); rive(-3.4, '#2ba3bd', t * 0.7);
  // Terre battue du village
  for (const [k, coul] of [[1.12, '#c9b273'], [1.05, '#e3cd8f']]) { c.fillStyle = coul; ovale(c, VILLAGE.x, VILLAGE.y * K, VILLAGE.r * k, VILLAGE.r * k * K); c.fill(); }
  // Brins, fleurs, cailloux
  grille(2.6, (x, y, q, w) => {
    const sable = x < TERRAIN.mer + 8, Y = y * K;
    if (x < TERRAIN.mer + 0.5 || Math.hypot(x - VILLAGE.x, y - VILLAGE.y) < VILLAGE.r * 1.1) return;
    if (sable) { if (q < 0.35) { c.fillStyle = w > 0.5 ? '#d8bf7d' : '#fff3cf'; ovale(c, x, Y, 0.12 + w * 0.12, 0.08 + w * 0.06); c.fill(); } return; }
    if (q < 0.5) { c.strokeStyle = w > 0.5 ? '#5cb05c' : '#b9e889'; c.lineWidth = 0.09; c.lineCap = 'round'; c.beginPath(); for (const s of [-1, 0, 1]) { c.moveTo(x + s * 0.13, Y); c.lineTo(x + s * 0.3, Y - 0.42 - (s ? 0 : 0.14)); } c.stroke(); }
    else if (q < 0.62) { const s = sin(t * 1.4 + x) * 0.05; c.strokeStyle = '#4c9d55'; c.lineWidth = 0.08; c.beginPath(); c.moveTo(x, Y); c.lineTo(x + s, Y - 0.5); c.stroke(); c.fillStyle = ['#ffffff', '#ffb3d1', '#ffd257', '#c9a7ff'][w * 4 | 0]; for (let i = 0; i < 5; i++) { rond(c, x + s + cos(i * TAU / 5) * 0.14, Y - 0.5 + sin(i * TAU / 5) * 0.14, 0.11); c.fill(); } c.fillStyle = '#f0a93a'; rond(c, x + s, Y - 0.5, 0.09); c.fill(); }
    else if (q > 0.965) { ovale(c, x, Y, 0.45, 0.3); c.fillStyle = '#8f9bb0'; c.fill(); ovale(c, x - 0.08, Y - 0.08, 0.3, 0.17); c.fillStyle = '#c3ccd9'; c.fill(); }
  });
}
export const ombre = (c, x, y, r) => { c.fillStyle = 'rgba(29,60,50,.22)'; ovale(c, x, y * K, r, r * 0.42); c.fill(); };

/** Petites empreintes des troupeaux ; elles s'effacent avec le temps. */
export function dessinerTrace(c, q, vif) {
  c.save(); c.translate(q.x, q.y * K); c.globalAlpha = min(1, q.t / 25) * (vif ? 0.75 : 0.4); c.fillStyle = vif ? '#8a5a2c' : '#5d8a4a';
  for (const s of [-0.22, 0.22]) { const x = cos(q.a) * s * 1.6 - sin(q.a) * s, y = (sin(q.a) * s * 1.6 + cos(q.a) * s) * K; ovale(c, x, y, 0.17, 0.12); c.fill(); for (const d of [-0.5, 0, 0.5]) { rond(c, x + cos(q.a + d) * 0.24, y + sin(q.a + d) * 0.24 * K, 0.055); c.fill(); } }
  c.restore();
}

export const brins = h => (h.brins ??= Array.from({ length: Math.round(h.r * h.r * 2.1) }, (_, i) => { const a = i * 2.4, R = h.r * Math.sqrt((i + 0.5) / (h.r * h.r * 2.1)); return { x: h.x + cos(a) * R, y: h.y + sin(a) * R, k: des(i, h.x, 3) }; }));
export function dessinerTouffe(c, q, t, ecarte) {
  const s = sin(t * 1.6 + q.x * 0.7) * 0.14 + (ecarte ?? 0);
  c.save(); c.translate(q.x, q.y * K); c.lineCap = 'round';
  for (let i = 0; i < 5; i++) {
    const x = (i - 2) * 0.24, h = 1.55 + des(i, q.k * 50, 1) * 0.75, p = (i - 2) * 0.16 + s;
    c.beginPath(); c.moveTo(x - 0.13, 0); c.quadraticCurveTo(x + p * 0.3 - 0.08, -h * 0.6, x + p, -h); c.quadraticCurveTo(x + p * 0.3 + 0.12, -h * 0.55, x + 0.13, 0); c.closePath();
    c.fillStyle = ['#3f9455', '#57b05c', '#6fc468'][(i + (q.k * 9 | 0)) % 3]; c.fill(); c.strokeStyle = '#25683f'; c.lineWidth = 0.05; c.stroke();
  }
  c.restore();
}

export function dessinerArbre(c, a, t, alpha) {
  const k = a.geant ? 1.75 : 1, s = sin(t * 0.9 + a.x) * 0.05 + (a.secoue > 0 ? sin(t * 45) * 0.12 : 0);
  c.save(); c.translate(a.x, a.y * K); c.scale(k, k);
  forme2(c, { bord: '#4a2f22' }, '#a06a42', 1, () => { c.moveTo(-0.42, 0.08); c.quadraticCurveTo(-0.2, -0.9, -0.3, -2.3); c.lineTo(0.3, -2.3); c.quadraticCurveTo(0.2, -0.9, 0.46, 0.08); }, 0.1);
  c.globalAlpha = alpha; c.translate(s, -3); c.rotate(s * 0.4);
  const B = [[-1.05, 0.35, 0.85], [1.05, 0.35, 0.85], [-0.55, -0.55, 0.95], [0.6, -0.5, 0.95], [0, 0.2, 1.1]], [fonce, moyen, clair] = a.geant ? ['#7a3f6b', '#e07fae', '#ffb3cf'] : ['#24633f', '#4fae5c', '#86d070'];
  c.fillStyle = fonce; for (const [x, y, r] of B) { rond(c, x, y, r + 0.1); c.fill(); }
  c.fillStyle = moyen; for (const [x, y, r] of B) { rond(c, x, y, r); c.fill(); }
  c.fillStyle = clair; c.globalAlpha = alpha * 0.7; for (const [x, y, r] of B) { ovale(c, x - r * 0.25, y - r * 0.35, r * 0.45, r * 0.3, -0.4); c.fill(); }
  c.globalAlpha = alpha;
  for (let i = 0; i < a.n; i++) { const q = i * 2.4 + 0.5, R = 0.35 + 0.95 * Math.sqrt((i + 0.5) / a.max); fruit(c, cos(q) * R * 1.2, sin(q) * R * 0.75 + 0.1, a.geant ? 0.17 : 0.2); }
  c.restore();
}
export function fruit(c, x, y, r) { rond(c, x, y, r * 1.2); c.fillStyle = '#7a2f1c'; c.fill(); rond(c, x, y, r); c.fillStyle = '#ff9a3d'; c.fill(); rond(c, x - r * 0.3, y - r * 0.35, r * 0.28); c.fillStyle = '#ffe3b0'; c.fill(); }

export function dessinerBuisson(c, b, t) {
  c.save(); c.translate(b.x, b.y * K); c.rotate(sin(t * 1.3 + b.x) * 0.02);
  const B = [[-0.55, -0.35, 0.5], [0.55, -0.35, 0.5], [0, -0.65, 0.62]];
  for (const [coul, plus] of [['#1f5f45', 0.08], ['#3f9f68', 0]]) { c.fillStyle = coul; for (const [x, y, r] of B) { rond(c, x, y, r + plus); c.fill(); } }
  c.fillStyle = 'rgba(180,240,170,.4)'; ovale(c, -0.2, -0.95, 0.3, 0.14, -0.3); c.fill();
  for (let i = 0; i < b.n; i++) { const x = [-0.7, 0.05, 0.65, -0.3, 0.4, -0.05][i], y = [-0.4, -0.3, -0.45, -0.75, -0.85, -1.05][i]; rond(c, x, y, 0.17); c.fillStyle = '#5c1a4a'; c.fill(); rond(c, x, y, 0.13); c.fillStyle = '#ff5d8f'; c.fill(); rond(c, x - 0.04, y - 0.05, 0.04); c.fillStyle = '#fff'; c.fill(); }
  c.restore();
}

export function dessinerCarcasse(c, q) { // un gigot façon dessin animé, qui rapetisse
  const k = q.r * (0.65 + 0.5 * q.reste / q.max);
  c.save(); c.translate(q.x, q.y * K - k * 0.35); c.rotate(-0.25);
  cerne(c, '#fff6e3', k * 0.26, '#7a4a3a', () => { c.moveTo(k * 0.5, 0); c.lineTo(k * 1.35, 0); });
  for (const y of [-0.14, 0.14]) { rond(c, k * 1.42, y * k, k * 0.2); c.fillStyle = '#7a4a3a'; c.fill(); rond(c, k * 1.42, y * k, k * 0.14); c.fillStyle = '#fff6e3'; c.fill(); }
  ovale(c, 0, 0, k * 1.02, k * 0.76); c.fillStyle = '#7a2a33'; c.fill(); ovale(c, 0, 0, k * 0.92, k * 0.66); c.fillStyle = '#e5705f'; c.fill();
  ovale(c, -k * 0.25, -k * 0.2, k * 0.4, k * 0.2, -0.3); c.fillStyle = '#ffb39c'; c.fill();
  c.restore();
}

export function dessinerTaniere(c, T, bande, corps, t) {
  c.save(); c.translate(T.x, T.y * K);
  if (bande) { // un nid de brindilles et son œuf décoratif
    for (let i = 0; i < 22; i++) { const a = i * TAU / 22; cerne(c, i % 2 ? '#c79a5b' : '#a87a42', 0.16, '#5f3f22', () => { c.moveTo(cos(a) * 1.7, sin(a) * 1.7 * K); c.lineTo(cos(a + 0.55) * 2.1, sin(a + 0.55) * 2.1 * K - 0.15); }); }
    ovale(c, 0, 0, 1.45, 1.45 * K); c.fillStyle = '#8a6234'; c.fill();
    for (const x of [-0.45, 0.4]) { ovale(c, x, -0.3, 0.42, 0.55); c.fillStyle = melange(corps.c1, '#ffffff', 0.6); c.fill(); c.strokeStyle = melange(corps.c1, ENCRE, 0.5); c.lineWidth = 0.09; c.stroke(); rond(c, x + 0.1, -0.4, 0.11); c.fillStyle = corps.c1; c.fill(); }
  } else { // un terrier sous une butte
    forme2(c, { bord: '#4a3322' }, '#a9824f', 1, () => { c.moveTo(-1.9, 0.35); c.quadraticCurveTo(-1.6, -1.7, 0, -1.75); c.quadraticCurveTo(1.6, -1.7, 1.9, 0.35); c.quadraticCurveTo(0, 0.75, -1.9, 0.35); }, 0.1);
    ovale(c, 0, -0.2, 0.95, 0.75); c.fillStyle = '#33211c'; c.fill();
    c.fillStyle = '#6fc468'; for (let i = -3; i <= 3; i++) { ovale(c, i * 0.45, -1.6 + abs(i) * 0.14, 0.36, 0.22, i * 0.2); c.fill(); }
  }
  c.restore();
}

export const DECOR_VILLAGE = [...[3.25, 3.95, 5.45, 6.2].map(a => ({ x: VILLAGE.x + cos(a) * 9, y: VILLAGE.y + sin(a) * 8, quoi: 'hutte' })), { x: VILLAGE.x + 1, y: VILLAGE.y - 5, quoi: 'totem' }];
export function dessinerVillage(c, q, issue, t) {
  c.save(); c.translate(q.x, q.y * K);
  if (q.quoi === 'hutte') {
    forme2(c, { bord: '#5a3a24' }, '#d8a45c', 1, () => { c.moveTo(-1.7, 0.2); c.quadraticCurveTo(-1.7, -2.4, 0, -2.7); c.quadraticCurveTo(1.7, -2.4, 1.7, 0.2); c.quadraticCurveTo(0, 0.6, -1.7, 0.2); }, 0.11);
    c.strokeStyle = '#b07f3f'; c.lineWidth = 0.09; for (const [y, l] of [[-0.5, 1.5], [-1.2, 1.28], [-1.9, 0.86]]) { c.beginPath(); c.moveTo(-l, y); c.quadraticCurveTo(0, y + 0.45, l, y); c.stroke(); }
    ovale(c, 0, -0.35, 0.62, 0.85); c.fillStyle = '#4a2b22'; c.fill(); c.fillStyle = '#7fd8d0'; for (let i = -2; i <= 2; i++) { ovale(c, i * 0.32, -2.55 + abs(i) * 0.16, 0.24, 0.42, i * 0.35); c.fill(); }
  } else {
    [['#8fa3b8', 0.95], ['#b7c4d3', 0.8], ['#8fa3b8', 0.66]].forEach(([coul, r], i) => {
      const y = -0.7 - i * 1.3; ovale(c, 0, y, r + 0.08, 0.78); c.fillStyle = '#3c4a63'; c.fill(); ovale(c, 0, y, r, 0.7); c.fillStyle = coul; c.fill();
      c.fillStyle = '#2b3550'; for (const s of [-1, 1]) { rond(c, s * r * 0.4, y - 0.1, 0.12); c.fill(); } c.beginPath(); c.arc(0, y + 0.1, 0.26, 0.2, PI - 0.2); c.strokeStyle = '#2b3550'; c.lineWidth = 0.09; c.stroke();
    });
    const s = sin(t * 2) * 0.2; c.strokeStyle = '#5a3a24'; c.lineWidth = 0.14; c.beginPath(); c.moveTo(0, -4); c.lineTo(0, -6.2); c.stroke();
    forme2(c, { bord: ENCRE }, issue === 'allie' ? '#ff8fb0' : issue ? '#ffd257' : '#7fd8d0', 1, () => { c.moveTo(0, -6.2); c.quadraticCurveTo(0.9, -6.4 + s, 1.8, -5.9 + s); c.quadraticCurveTo(0.9, -5.6 + s, 0, -5.1); }, 0.08);
  }
  c.restore();
}

/** Lisière : gros buissons serrés tout autour de la région. */
export function* lisiere(x0, x1, y0, y1) {
  const { L, H } = TERRAIN;
  for (let x = Math.max(12, Math.floor(x0 / 2.6) * 2.6); x < min(x1, L + 9); x += 2.6) for (const [y, n] of [[0.4, 1], [-1.8, 2], [-4, 3], [H + 0.6, 4], [H + 2.8, 5], [H + 5, 6]]) if (y > y0 && y < y1 + 5) yield { x: x + des(x, n, 1) * 1.4, y: y + des(x, n, 2), k: des(x, n, 3) };
  if (x1 > L - 2) for (let y = Math.max(-4, Math.floor(y0 / 2.4) * 2.4); y < min(y1 + 5, H + 6); y += 2.4) for (let n = 0; n < 4; n++) yield { x: L + 0.6 + n * 2.2 + des(y, n, 4), y: y + des(y, n, 5), k: des(y, n, 6) };
}
export function dessinerLisiere(c, q) {
  c.save(); c.translate(q.x, q.y * K); const r = 1.5 + q.k * 0.7;
  c.fillStyle = '#1f5a45'; rond(c, 0, -r * 0.8, r + 0.12); c.fill(); c.fillStyle = q.k > 0.5 ? '#2f7f5a' : '#378a55'; rond(c, 0, -r * 0.8, r); c.fill();
  c.fillStyle = 'rgba(170,230,150,.28)'; ovale(c, -r * 0.3, -r * 1.25, r * 0.45, r * 0.24, -0.4); c.fill(); c.restore();
}
export { dessinerCoquille, halo };
