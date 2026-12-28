// Bêtes de la terre ferme. Chaque bête est peinte une seule fois (pelage, ombres, motifs, pièces),
// puis son image est articulée et déformée en direct : marche, posture, regard, humeur.
import { melange, des, ovale, rond } from './dessin.js';
import { rgb } from './gl.js';

const TAU = Math.PI * 2, { sin, cos, max, min, abs, PI, sqrt, atan2, hypot, floor, round } = Math;
const borne = (v, a, b) => max(a, min(b, v)), lisse = (a, b, v) => { const k = borne((v - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); };
const vers = (v, but, k) => v + (but - v) * k;
const toile = (l, h) => Object.assign(document.createElement('canvas'), { width: Math.ceil(l), height: Math.ceil(h) });
const EP = 0.042; // épaisseur du trait, en unités de corps
const memo = new Map();
/** Change une couleur comme un peintre : k > 0 vers la lumière (plus chaude), k < 0 vers l'ombre (plus froide), sans la griser. */
export function ton(hex, k) {
  const cle = hex + k.toFixed(2); let v = memo.get(cle); if (v) return v;
  const [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255), M = max(r, g, b), m = min(r, g, b), d = M - m; let l = (M + m) / 2, s = d ? d / (1 - abs(2 * l - 1)) : 0, h = d ? (M === r ? ((g - b) / d + 6) % 6 : M === g ? (b - r) / d + 2 : (r - g) / d + 4) * 60 : k > 0 ? 50 : 250;
  const but = k > 0 ? 50 : 262, ec = ((but - h + 540) % 360) - 180, q = abs(k); h = (h + borne(ec, -60, 60) * 0.34 * q + 360) % 360; s = min(1, k > 0 ? s * (1 + 0.1 * q) : s * (1 + 0.12 * q) + 0.07 * q); l = k > 0 ? l + (1 - l) * 0.72 * q : l * (1 - 0.62 * q);
  const c = (1 - abs(2 * l - 1)) * s, x = c * (1 - abs((h / 60) % 2 - 1)), o = l - c / 2, [R, G, B] = h < 60 ? [c, x, 0] : h < 120 ? [x, c, 0] : h < 180 ? [0, c, x] : h < 240 ? [0, x, c] : h < 300 ? [x, 0, c] : [c, 0, x];
  v = '#' + [R, G, B].map(n => round(borne(n + o, 0, 1) * 255).toString(16).padStart(2, '0')).join(''); if (memo.size > 2000) memo.clear(); memo.set(cle, v); return v;
}
const clarte = h => parseInt(h.slice(1, 3), 16) * 0.3 + parseInt(h.slice(3, 5), 16) * 0.6 + parseInt(h.slice(5, 7), 16) * 0.1;
const encreDe = corps => corps.encre ?? melange(ton(melange(corps.c1, corps.c2, 0.6), -0.95), '#1a0f38', 0.55);

// ───────────── Le dos : 7 points [x, y, rayon], de la croupe (0) au museau (6) ─────────────
function dosA(dos, u) {
  const i = borne(floor(u), 0, 5), k = borne(u, 0, 6) - i, A = dos[max(0, i - 1)], B = dos[i], C = dos[i + 1], D = dos[min(6, i + 2)], r = [0, 0, 0, 0, 0];
  for (let q = 0; q < 3; q++) {
    const m1 = (C[q] - A[q]) / 2, m2 = (D[q] - B[q]) / 2, a = 2 * B[q] - 2 * C[q] + m1 + m2, b = 3 * C[q] - 3 * B[q] - 2 * m1 - m2;
    r[q] = ((a * k + b) * k + m1) * k + B[q]; if (q < 2) r[3 + q] = (3 * a * k + 2 * b) * k + m1;
  }
  const n = hypot(r[3], r[4]) || 1; r[3] /= n; r[4] /= n; r[2] = max(0.03, r[2]); return r;
}
/** Point du corps : u le long du dos, v en travers (-1 = dessus, 1 = dessous). Avant 0 et après 6, on dépasse des bouts. */
export function pointCorps(dos, u, v) {
  const [x, y, r, tx, ty] = dosA(dos, u), bout = u > 6 ? u - 6 : u < 0 ? u : 0, k = sqrt(max(0, 1 - bout * bout));
  return [x - ty * v * r * k * -1 * -1 + tx * r * bout, y + tx * v * r * k + ty * r * bout, atan2(ty, tx)];
}
export const aBec = corps => corps.pieces.some(p => p.id === 'bec');
/** Avec un bec ou une trompe, le museau rentre dans la tête. */
export const dosVrai = corps => (corps.pieces.some(p => p.id === 'crocs' || p.id === 'babines') || !corps.pieces.some(p => p.id === 'bec' || p.id === 'trompe') ? corps.dos
  : corps.dos.map((n, i) => (i < 6 ? n : [vers(n[0], corps.dos[5][0], 0.55), vers(n[1], corps.dos[5][1], 0.5), n[2] * 0.95])));

// ───────────── Peinture ─────────────
/** Remplit un tracé avec du volume : trait, base, ombre en bas, lumière en haut. */
function volume(c, trace, { c1, encre, clair = ton(c1, 0.6), sombre = ton(c1, -0.5), ep = EP, ouvert = false }) {
  c.lineJoin = c.lineCap = 'round'; c.strokeStyle = encre; c.lineWidth = ep * 2; if (!ouvert) c.stroke(trace);
  c.fillStyle = c1; c.fill(trace);
  c.save(); c.clip(trace);
  for (const [dx, dy, coul, a] of [[-0.02, -0.03, sombre, 0.34], [-0.04, -0.07, sombre, 0.3], [-0.06, -0.12, sombre, 0.24], [0.014, 0.028, clair, 0.6], [0.03, 0.06, clair, 0.3]]) {
    const p = new Path2D(); p.addPath(trace, new DOMMatrix([1, 0, 0, 1, dx, dy])); p.rect(-9, -9, 18, 18); c.globalAlpha = a; c.fillStyle = coul; c.fill(p, 'evenodd');
  }
  c.restore();
}
const chemin = f => { const p = new Path2D(); f(p); return p; };
const mecheP = (p, x, y, a, l, w, courbe = 0.3) => { // une mèche pointue : base en (x, y), direction a
  const dx = cos(a), dy = sin(a), nx = -dy, ny = dx, ex = x + dx * l + nx * courbe * l * 0.5, ey = y + dy * l + ny * courbe * l * 0.5;
  p.moveTo(x + nx * w, y + ny * w); p.quadraticCurveTo(x + dx * l * 0.55 + nx * w * 0.9, y + dy * l * 0.55 + ny * w * 0.9, ex, ey); p.quadraticCurveTo(x + dx * l * 0.45 - nx * w * 0.8, y + dy * l * 0.45 - ny * w * 0.8, x - nx * w, y - ny * w); p.closePath();
};

function peindreCorps(corps, dos, ppu) {
  const N = 110, S = Array.from({ length: N + 1 }, (_, i) => dosA(dos, i / N * 6)), { c1, c2 } = corps, peau = corps.peau ?? 'poil', encre = encreDe(corps);
  let x0 = 9, y0 = 9, x1 = -9, y1 = -9; for (const [x, y, r] of S) { x0 = min(x0, x - r); y0 = min(y0, y - r); x1 = max(x1, x + r); y1 = max(y1, y + r); }
  const marge = corps.laine ? 0.42 : 0.26; x0 -= marge; y0 -= marge; x1 += marge; y1 += marge;
  const l = (x1 - x0) * ppu, h = (y1 - y0) * ppu, A = toile(l, h), T = toile(l, h), c = A.getContext('2d'), q = T.getContext('2d');
  for (const k of [c, q]) k.setTransform(ppu, 0, 0, ppu, -x0 * ppu, -y0 * ppu);
  const g = i => des(i, corps.graine ?? 3, 5), lieu = (u, v) => pointCorps(dos, u, v);
  // Mèches qui cassent la silhouette : poitrail, joues, nuque, croupe
  const meches = [];
  const touffe = (u, v, dir, n, long, large) => { for (let i = 0; i < n; i++) { const du = (i - (n - 1) / 2) * 0.17, [x, y, a] = lieu(u + du, v * 0.9); meches.push([x, y, a + dir + du * 1.4, long * (0.75 + 0.5 * g(i + u * 9)), large]); } };
  if (peau === 'poil' && !corps.laine) { touffe(3.35, 1, 1.9, 4, 0.2, 0.075); touffe(5.0, 0.86, 2.3, 3, 0.17, 0.075); touffe(5.15, -1, -2.2, 3, 0.17, 0.06); touffe(0.2, -0.8, -2.7, 3, 0.17, 0.07); touffe(3.9, -1, -2.6, 3, 0.13, 0.06); for (const m of corps.touffes ?? []) touffe(...m); }
  if (peau === 'plume') { touffe(0.1, -0.2, PI, 3, 0.2, 0.09); touffe(3.2, 1, 2.0, 3, 0.12, 0.07); }
  const forme = (k, dr = 0, dx = 0, dy = 0) => {
    k.beginPath(); for (const [x, y, r] of S) { const R = max(0.01, r + dr); k.moveTo(x + dx + R, y + dy); k.arc(x + dx, y + dy, R, 0, TAU); } k.fill();
    for (const [x, y, a, lo, la] of meches) { const p = new Path2D(); mecheP(p, x + dx - cos(a) * dr, y + dy - sin(a) * dr, a, lo + dr * 2.4, la + dr); k.fill(p); }
  };
  const vider = () => { q.save(); q.setTransform(1, 0, 0, 1, 0, 0); q.clearRect(0, 0, T.width, T.height); q.restore(); };
  const poser = (alpha, mode = 'source-atop') => { c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = mode; c.globalAlpha = alpha; c.drawImage(T, 0, 0); c.restore(); };
  /** Croissant : tout le corps sauf sa copie décalée ; doux si plusieurs pas. */
  const croissant = (coul, alpha, dx, dy, pas) => { vider(); q.fillStyle = coul; forme(q); q.save(); q.globalCompositeOperation = 'destination-out'; for (let i = 1; i <= pas; i++) { q.globalAlpha = pas === 1 ? 1 : 1.6 / pas; q.fillStyle = '#000'; forme(q, -0.006 * i, dx * i / pas, dy * i / pas); } q.restore(); poser(alpha); };
  const dessus = f => { c.save(); c.globalCompositeOperation = 'source-atop'; f(c); c.restore(); };

  const gr = c.createLinearGradient(0, y0 + marge, 0, y1 - marge);
  gr.addColorStop(0, ton(c1, 0.22)); gr.addColorStop(0.38, c1); gr.addColorStop(1, ton(c1, -0.3));
  c.fillStyle = gr; forme(c);
  // Dos plus soutenu, puis ventre et museau clairs, à bord fondu
  dessus(() => { c.globalAlpha = 0.09; c.fillStyle = clarte(c2) < clarte(c1) ? c2 : ton(c1, -0.5); for (let i = 0; i < 5; i++) for (let u = 0.3; u < 5; u += 0.12) { const [x, y] = lieu(u, -1); rond(c, x, y, dosA(dos, u)[2] * (0.62 - i * 0.1)); c.fill(); } });
  if (corps.tete) { c.save(); c.globalCompositeOperation = 'source-atop'; c.fillStyle = corps.tete; for (let u = 4.1; u <= 6; u += 0.05) { const [x, y, r] = dosA(dos, u); rond(c, x, y, r * 1.02); c.fill(); } c.restore(); }
  const ventre = corps.ventre ?? ton(c1, 0.8);
  for (let i = 0; i < 6; i++) { vider(); q.fillStyle = ventre; q.beginPath(); for (let u = 0.7; u <= 4.3; u += 0.05) { const [x, y, r, tx, ty] = dosA(dos, u), R = r * (0.86 - i * 0.055), d = r * 0.42, X = x - ty * d, Y = y + tx * d; q.moveTo(X + R, Y); q.arc(X, Y, R, 0, TAU); } q.fill(); poser(i ? 0.2 : 0.32); }
  if (!corps.masqueNu) for (let i = 0; i < 5; i++) { vider(); q.fillStyle = ventre; q.beginPath(); for (let u = 4.75; u <= 6; u += 0.05) { const [x, y, r] = dosA(dos, u), R = r * (0.72 - i * 0.05); q.moveTo(x + R + r * 0.12, y + r * 0.36); q.arc(x + r * 0.12, y + r * 0.36, R, 0, TAU); } q.fill(); poser(0.22); }

  // Motif, étiré en suivant la rondeur du corps
  const plaque = (u, v, a, b, rot = 0) => { const [x, y, an] = lieu(u, sin(v * PI / 2)); ovale(c, x, y, a, b * max(0.35, cos(v * PI / 2)), an + rot); c.fill(); };
  dessus(() => {
    c.globalAlpha = corps.forceMotif ?? 0.82; c.fillStyle = c2; const m = corps.motif;
    if (m === 'pois') for (let i = 0; i < 26; i++) { const u = 0.25 + (i % 9) * 0.6 + (floor(i / 9) % 2) * 0.3, v = -0.78 + floor(i / 9) * 0.42 + (g(i) - 0.5) * 0.16, R = (0.062 + 0.06 * g(i + 40)) * (u > 4.6 ? 0.72 : 1); if (u > 5.15 && v > -0.55) continue; plaque(u, v, R, R); }
    if (m === 'taches') for (let i = 0; i < 9; i++) { const u = 0.3 + i * 0.55, v = -0.75 + g(i) * 0.85, R = 0.13 + 0.09 * g(i + 9); if (u > 4.9) continue; for (let k = 0; k < 4; k++) plaque(u + (g(i * 7 + k) - 0.5) * 0.36, v + (g(i * 5 + k) - 0.5) * 0.24, R * (0.6 + 0.5 * g(k + i)), R * (0.55 + 0.4 * g(k * 3 + i))); }
    if (m === 'rayures') for (let u = 0.35, i = 0; u < 5.3; u += 0.44, i++) { const b = u > 4.4 ? -0.25 : 0.12 + 0.3 * g(i), w = 0.16 * (u > 4.4 ? 0.8 : 1), P1 = lieu(u - w, -1.05), P2 = lieu(u + w, -1.05), M1 = lieu(u - w * 0.85 - 0.06, (b - 1) / 2), M2 = lieu(u + w * 0.6 - 0.06, (b - 1) / 2), B = lieu(u - 0.2, b); c.beginPath(); c.moveTo(P1[0], P1[1]); c.quadraticCurveTo(M1[0], M1[1], B[0], B[1]); c.quadraticCurveTo(M2[0], M2[1], P2[0], P2[1]); c.closePath(); c.fill(); }
    if (m === 'masque') { const [x, y, r] = dos[5]; c.beginPath(); c.ellipse(x + r * 0.42, y - r * 0.1, r * 0.74, r * 0.4, 0.05, 0, TAU); c.fill(); for (let u = 0.1; u < 4.4; u += 0.1) { const [px, py] = lieu(u, -1); rond(c, px, py, dosA(dos, u)[2] * 0.36); c.fill(); } }
    if (m === 'selle') for (let u = 1; u < 3.4; u += 0.08) { const [px, py] = lieu(u, -1); rond(c, px, py, dosA(dos, u)[2] * 0.78); c.fill(); }
    if (m === 'peinture') for (const [u, v1, v2, w] of [[1.1, -0.9, 0.2, 0.09], [1.55, -0.9, 0.35, 0.09], [2.9, -0.9, 0.3, 0.1]]) { c.strokeStyle = c2; c.lineWidth = w; c.lineCap = 'round'; c.beginPath(); for (let v = v1; v <= v2; v += 0.1) { const [px, py] = lieu(u + sin(v * 5) * 0.08, v); c.lineTo(px, py); } c.stroke(); }
  });
  // Ombres et lumières
  croissant(ton(c1, -0.72), 0.52, -0.1, -0.27, 6); croissant(ton(c1, -0.8), 0.32, -0.035, -0.085, 1);
  croissant(ton(c1, 0.7), 0.34, 0.06, 0.24, 5);
  { const [x, y, r] = dos[5], [bx, , br] = dos[3]; dessus(() => { c.fillStyle = ton(c1, -0.85); for (let i = 0; i < 5; i++) { c.globalAlpha = 0.09; ovale(c, vers(x, bx, 0.62), y + r * 0.95 + br * 0.1, r * (0.95 - i * 0.12), r * (0.4 - i * 0.05), 0.35); c.fill(); } }); }

  // Matière : poils, plumes, écailles ou peau lisse
  dessus(() => {
    c.lineCap = 'round';
    if (peau === 'poil') for (let i = 0; i < 46; i++) { // petites mèches par paquets de trois, comme au pinceau
      const u = 0.15 + ((i * 0.618) % 1) * 5.1, v = -0.92 + ((i * 0.377 + g(i) * 0.2) % 1) * 1.75, clair = v < 0.05, k = u > 4.6 ? 0.62 : 1; if (u > 4.9 && v > -0.55) continue;
      c.strokeStyle = ton(c1, clair ? 0.75 : -0.62); c.globalAlpha = clair ? 0.38 : 0.34;
      for (let j = 0; j < 3; j++) { const [x, y, a] = lieu(u + (j - 1) * 0.1 * k, sin(v * PI / 2) + abs(j - 1) * 0.03), lo = (j === 1 ? 0.13 : 0.085) * k, d = a + PI - 0.5 - v * 0.7; c.lineWidth = 0.021 * k; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + cos(d) * lo * 0.6, y + sin(d) * lo * 0.6, x + cos(d - 0.55) * lo, y + sin(d - 0.55) * lo); c.stroke(); }
    }
    if (peau === 'plume' || peau === 'ecaille') { const du = peau === 'plume' ? 0.3 : 0.2, dv = peau === 'plume' ? 0.24 : 0.17, R0 = peau === 'plume' ? 0.115 : 0.068; for (let v = 0.95, j = 0; v > -1; v -= dv, j++) for (let u = 0.1 + (j % 2) * du / 2; u < 4.9; u += du) { const [x, y, a] = lieu(u, sin(v * PI / 2) * 0.96), R = R0 * (0.85 + 0.3 * g(j * 31 + u * 7)) * max(0.45, cos(v * 1.2)); c.save(); c.translate(x, y); c.rotate(a + PI / 2 + 0.15); c.globalAlpha = 0.2; c.strokeStyle = ton(c1, -0.75); c.lineWidth = 0.016; c.beginPath(); c.arc(0, 0, R, 0.1, PI - 0.1); c.stroke(); c.globalAlpha = 0.13; c.fillStyle = ton(c1, v < 0.1 ? 0.8 : -0.4); c.beginPath(); c.arc(0, -R * 0.12, R * 0.82, 0, PI); c.fill(); c.restore(); } }
    if (peau === 'lisse') for (const [u, v, a, b, al] of [[2.1, -0.62, 0.34, 0.09, 0.4], [3.1, -0.7, 0.1, 0.05, 0.45], [4.75, -0.68, 0.24, 0.085, 0.5], [5.3, -0.72, 0.07, 0.045, 0.55]]) { c.globalAlpha = al; c.fillStyle = '#ffffff'; plaque(u, v, a, b); }
  });
  croissant('#fffbe6', 0.72, 0.012, 0.034, 1); // liseré de soleil
  // Joues roses, plis de la cuisse et du sourire
  { const [x, y, r] = dos[5], J = c.createRadialGradient(x + r * 0.2, y + r * 0.42, 0, x + r * 0.2, y + r * 0.42, r * 0.36); J.addColorStop(0, 'rgba(255,92,120,.55)'); J.addColorStop(1, 'rgba(255,92,120,0)'); dessus(() => { c.fillStyle = J; c.fillRect(x - r, y - r, r * 2, r * 2); }); }
  if (corps.laine) peindreLaine(c, corps, dos, lieu, encre, g);
  for (const p of corps.pieces) if (SUR_CORPS[p.id]) SUR_CORPS[p.id](c, { p, corps, dos, lieu, encre, g });
  // Museau : truffe et narine
  if (!corps.pieces.some(p => p.id === 'bec' || p.id === 'trompe')) { const [x, y, r] = dos[6], n = corps.truffe ?? 1, nx = x + r * 0.78, ny = y - r * 0.36; c.fillStyle = encre; ovale(c, nx, ny, 0.105 * n, 0.082 * n, 0.3); c.fill(); c.fillStyle = corps.nez ?? melange(encre, '#ff7f8f', 0.32); ovale(c, nx, ny, 0.078 * n, 0.056 * n, 0.3); c.fill(); c.fillStyle = 'rgba(255,255,255,.75)'; ovale(c, nx - 0.02 * n, ny - 0.026 * n, 0.032 * n, 0.015 * n, -0.2); c.fill(); }
  // Le trait extérieur passe dessous, un peu plus épais en bas
  c.save(); c.globalCompositeOperation = 'destination-over'; c.fillStyle = encre; forme(c, EP * 0.9, 0.004, 0.016); forme(c, EP); c.restore();
  return { toile: A, x0, y0, l: x1 - x0, h: y1 - y0 };
}

function peindreLaine(c, corps, dos, lieu, encre, g) { // toison en grosses boucles
  const L = []; for (let j = 0; j < 5; j++) for (let i = 0; i < 9; i++) { const u = 0.0 + i * 0.46 + (j % 2) * 0.23, v = -1 + j * 0.42; if (u > 3.9) continue; const [x, y] = lieu(u, sin(v * PI / 2) * 1.02), R = 0.2 + 0.07 * g(i * 7 + j); L.push([x, y, R, j]); }
  const coul = corps.laine; c.fillStyle = encre; for (const [x, y, R] of L) { rond(c, x, y, R + EP); c.fill(); }
  for (const [x, y, R, j] of L) { rond(c, x, y, R); c.fillStyle = ton(coul, -0.05 - 0.13 * j); c.fill(); }
  for (const [x, y, R, j] of L) { c.globalAlpha = 0.75; c.fillStyle = ton(coul, 0.62 - j * 0.14); ovale(c, x - R * 0.12, y - R * 0.3, R * 0.66, R * 0.46, -0.3); c.fill(); c.globalAlpha = 0.28; c.strokeStyle = ton(coul, -0.7); c.lineWidth = 0.024; c.lineCap = 'round'; c.beginPath(); c.arc(x, y, R * 0.62, 0.3, 2.3); c.stroke(); c.globalAlpha = 1; }
}

const ecorce = ['#d9a066', '#b87840', '#8a5a34'];
/** Pièces qui font corps avec la peau : peintes sur l'image du corps, elles se déforment avec lui. */
const SUR_CORPS = {
  carapace(c, { p, dos, lieu, g }) {
    for (let i = 4; i >= 0; i--) { const u = p.u - 0.95 + i * 0.44, [x, y, a] = lieu(u, -0.86), R = 0.31 - abs(i - 2) * 0.045; c.save(); c.translate(x, y); c.rotate(a);
      volume(c, chemin(q => { q.moveTo(-R, 0.13); q.quadraticCurveTo(-R * 1.05, -R * 0.62, 0, -R * 0.92); q.quadraticCurveTo(R * 1.05, -R * 0.62, R, 0.13); q.quadraticCurveTo(0, 0.24, -R, 0.13); }), { c1: ecorce[i % 2], encre: '#4a2a1c' });
      c.strokeStyle = 'rgba(74,42,28,.45)'; c.lineWidth = 0.02; for (const k of [-0.45, 0, 0.45]) { c.beginPath(); c.moveTo(k * R, 0.1); c.quadraticCurveTo(k * R * 0.8, -R * 0.3, k * R * 0.5, -R * 0.66); c.stroke(); } c.restore(); }
  },
  piquants(c, { lieu, corps, encre }) { for (let i = 0; i < 9; i++) { const u = 0.2 + i * 0.52, [x, y, a] = lieu(u, -0.93), k = 0.3 - abs(i - 4) * 0.022; const t = chemin(q => mecheP(q, x, y, a - PI / 2 - 0.42, k, 0.095, 0.2)); volume(c, t, { c1: corps.c2, encre }); } },
  chapeau(c, { dos, encre, corps, g }) { // chapeau de champignon, à pois
    const [x, y, r] = dos[5], X = x - r * 0.12, Y = y - r * 0.38, R = r * 1.34, C = corps.chapeau ?? '#f0566a';
    volume(c, chemin(q => { q.moveTo(X - R, Y + R * 0.1); q.bezierCurveTo(X - R * 1.02, Y - R * 1.02, X + R * 0.9, Y - R * 1.12, X + R, Y + R * 0.06); q.quadraticCurveTo(X, Y + R * 0.4, X - R, Y + R * 0.1); }), { c1: C, encre });
    c.fillStyle = '#fff6e6'; for (const [a, b, k] of [[-0.55, -0.24, 0.15], [0.02, -0.52, 0.2], [0.56, -0.26, 0.13], [-0.16, -0.08, 0.1], [0.3, -0.02, 0.09]]) { ovale(c, X + a * R, Y + b * R, k * R, k * R * 0.78, a * 0.5); c.fill(); }
  },
  mousse(c, { lieu, g }) { for (let i = 0; i < 70; i++) { const u = 0.5 + g(i) * 2.9, v = -1.02 + g(i + 30) * 0.42, [x, y] = lieu(u, v); c.globalAlpha = 0.9; c.fillStyle = ['#4f8a45', '#6fae55', '#8fcb62', '#3c6f40'][i % 4]; ovale(c, x, y, 0.05 + 0.06 * g(i + 7), 0.035 + 0.04 * g(i + 9), g(i) * 3); c.fill(); } c.globalAlpha = 1; for (const [u, k] of [[1.1, '#ffd257'], [2.2, '#ff9fc0'], [2.9, '#ffffff']]) { const [x, y] = lieu(u, -1.06); c.fillStyle = k; for (let i = 0; i < 5; i++) { rond(c, x + cos(i * 1.257) * 0.055, y + sin(i * 1.257) * 0.055, 0.045); c.fill(); } c.fillStyle = '#e8963a'; rond(c, x, y, 0.035); c.fill(); } },
  cailloux(c, { lieu, encre, g }) { for (let i = 0; i < 11; i++) { const u = 0.2 + i * 0.36, [x, y, a] = lieu(u, -0.82 + 0.25 * g(i)), R = 0.2 + 0.11 * g(i + 4); c.save(); c.translate(x, y); c.rotate(a + g(i) - 0.5); volume(c, chemin(q => { q.moveTo(-R, R * 0.4); q.lineTo(-R * 0.7, -R * 0.55); q.lineTo(R * 0.1, -R * 0.85); q.lineTo(R * 0.85, -R * 0.35); q.lineTo(R, R * 0.4); q.closePath(); }), { c1: ['#c4775a', '#a85f4c', '#d79070'][i % 3], encre }); c.restore(); } },
  nenuphar(c, { dos, encre }) { const [x, y, r] = dos[5], Y = y - r * 0.78; volume(c, chemin(q => { q.ellipse(x - r * 0.1, Y, r * 0.98, r * 0.3, -0.08, 0.25, TAU - 0.05); q.lineTo(x - r * 0.1, Y); q.closePath(); }), { c1: '#5fb86a', encre: '#1f4f3a' }); c.save(); c.translate(x - r * 0.35, Y - r * 0.12); for (let i = -2; i <= 2; i++) { c.save(); c.rotate(i * 0.42); volume(c, chemin(q => mecheP(q, 0, 0, -PI / 2, r * 0.52, r * 0.14, 0)), { c1: i % 2 ? '#ffb3d1' : '#ffd6e6', encre: '#8a3a66', ep: 0.02 }); c.restore(); } c.restore(); },
  bosses(c, { lieu, corps, encre }) { for (const [u, v, R] of [[0.8, -0.95, 0.12], [1.5, -0.98, 0.15], [2.3, -0.98, 0.15], [3.1, -0.95, 0.13], [1.2, -0.45, 0.09], [2.6, -0.4, 0.1]]) { const [x, y] = lieu(u, v); volume(c, chemin(q => q.arc(x, y, R, 0, TAU)), { c1: melange(corps.c1, corps.c2, 0.4), encre, ep: 0.02 }); } },
  collier(c, { lieu }) { for (let i = 0; i <= 8; i++) { const [x, y] = lieu(3.55 + 0.1 * sin(i / 8 * PI), -0.85 + i * 0.235); volume(c, chemin(q => q.arc(x, y, i === 7 ? 0.11 : 0.068, 0, TAU)), { c1: i === 7 ? '#ffd257' : ['#ff6f7d', '#fff1d6', '#58c6c0'][i % 3], encre: '#4a2338', ep: 0.022 }); } },
  sacoche(c, { lieu }) { const a = lieu(2.9, -1), b = lieu(1.6, 0.35); c.strokeStyle = '#5a3320'; c.lineWidth = 0.1; c.lineCap = 'round'; c.beginPath(); c.moveTo(a[0], a[1]); c.quadraticCurveTo(b[0] + 0.5, b[1] - 0.1, b[0], b[1]); c.stroke(); c.strokeStyle = '#b9743f'; c.lineWidth = 0.055; c.stroke(); volume(c, chemin(q => q.roundRect(b[0] - 0.3, b[1] - 0.18, 0.56, 0.42, 0.09)), { c1: '#c98248', encre: '#4a2a1c' }); volume(c, chemin(q => { q.moveTo(b[0] - 0.31, b[1] - 0.19); q.lineTo(b[0] + 0.27, b[1] - 0.19); q.quadraticCurveTo(b[0] + 0.25, b[1] + 0.1, b[0] - 0.02, b[1] + 0.1); q.quadraticCurveTo(b[0] - 0.29, b[1] + 0.1, b[0] - 0.31, b[1] - 0.19); }), { c1: '#e0a062', encre: '#4a2a1c', ep: 0.024 }); c.fillStyle = '#ffd257'; rond(c, b[0] - 0.02, b[1] + 0.08, 0.05); c.fill(); },
};

// ───────────── Pièces articulées : une petite image chacune ─────────────
/** Membre vertical (0 en haut, 1 en bas) : le haut se fond dans le corps. */
const membre = (c1, bas, encre, h, b, { chaussette = 0.55, trait = true } = {}) => ({ l: 0.6, h: 1.06, px: 0.3, py: 0.03, f(c) {
  const t = chemin(p => { p.moveTo(-h, -0.02); p.bezierCurveTo(-h * 1.08, 0.34, -b * 1.02, 0.5, -b, 0.98); p.quadraticCurveTo(0, 1.06, b, 0.98); p.bezierCurveTo(b * 1.02, 0.5, h * 1.08, 0.34, h, -0.02); p.closePath(); });
  volume(c, t, { c1, encre, ouvert: !trait });
  c.save(); c.clip(t); const g = c.createLinearGradient(0, chaussette - 0.12, 0, chaussette + 0.14); g.addColorStop(0, bas + '00'); g.addColorStop(1, bas); c.fillStyle = g; c.fillRect(-1, chaussette - 0.12, 2, 1); c.globalAlpha = 0.3; c.fillStyle = '#ffffff'; c.fillRect(-h * 0.72, 0.1, h * 0.34, 0.8); c.restore();
  c.save(); c.globalCompositeOperation = 'destination-out'; const e = c.createLinearGradient(0, 0.0, 0, 0.42); e.addColorStop(0, '#000'); e.addColorStop(0.3, 'rgba(0,0,0,.75)'); e.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = e; c.fillRect(-1, -0.2, 2, 0.62); c.restore();
} });
const PIEDS = {
  patte: (c1, encre) => ({ l: 0.66, h: 0.42, px: 0.24, py: 0.26, f(c) { volume(c, chemin(p => { p.moveTo(-0.17, 0.1); p.bezierCurveTo(-0.2, -0.12, 0.0, -0.17, 0.12, -0.12); p.bezierCurveTo(0.3, -0.1, 0.36, 0.02, 0.33, 0.1); p.quadraticCurveTo(0.08, 0.14, -0.17, 0.1); }), { c1, encre }); c.strokeStyle = encre; c.lineWidth = 0.024; c.lineCap = 'round'; for (const x of [0.13, 0.23]) { c.beginPath(); c.moveTo(x, 0.095); c.lineTo(x + 0.015, 0.0); c.stroke(); } } }),
  griffe: (c1, encre) => ({ l: 0.78, h: 0.44, px: 0.26, py: 0.27, f(c) { for (const x of [0.16, 0.27, 0.36]) volume(c, chemin(p => mecheP(p, x, 0.045, 0.32, 0.17, 0.045, 0.3)), { c1: '#fff3d6', encre, ep: 0.022 }); PIEDS.patte(c1, encre).f(c); } }),
  sabot: (c1, encre) => ({ l: 0.52, h: 0.4, px: 0.24, py: 0.24, f(c) { volume(c, chemin(p => { p.moveTo(-0.12, -0.1); p.lineTo(0.12, -0.1); p.lineTo(0.22, 0.11); p.lineTo(-0.17, 0.11); p.closePath(); }), { c1: melange(c1, '#2b1a2e', 0.45), encre }); c.strokeStyle = encre; c.lineWidth = 0.022; c.beginPath(); c.moveTo(0.06, 0.1); c.lineTo(0.03, -0.02); c.stroke(); } }),
  serre: (c1, encre) => ({ l: 0.74, h: 0.36, px: 0.28, py: 0.22, f(c) { c.lineCap = 'round'; for (const [coul, w] of [[encre, 0.17], ['#ffab4a', 0.095]]) { c.strokeStyle = coul; c.lineWidth = w; for (const [x, y] of [[-0.18, 0.05], [0.33, 0.04], [0.3, -0.03], [0.24, 0.07]]) { c.beginPath(); c.moveTo(0, -0.02); c.lineTo(x, y); c.stroke(); } } } }),
  palme: (c1, encre) => ({ l: 0.86, h: 0.36, px: 0.28, py: 0.22, f(c) { volume(c, chemin(p => { p.moveTo(-0.14, 0.04); p.quadraticCurveTo(0, -0.16, 0.16, -0.08); p.lineTo(0.5, 0.06); p.quadraticCurveTo(0.4, 0.05, 0.36, 0.1); p.quadraticCurveTo(0.26, 0.06, 0.2, 0.11); p.quadraticCurveTo(0.08, 0.07, -0.14, 0.09); p.closePath(); }), { c1, encre }); } }),
};
const QUEUES = {
  lezard: (o) => ({ l: 0.7, h: 1.05, px: 0.35, py: 0.02, f(c) { volume(c, chemin(p => { p.moveTo(-0.24, 0); p.bezierCurveTo(-0.24, 0.42, -0.08, 0.72, 0, 1); p.bezierCurveTo(0.08, 0.72, 0.24, 0.42, 0.24, 0); p.closePath(); }), { c1: o.c1, encre: o.encre }); c.fillStyle = o.c2; c.globalAlpha = 0.8; for (const y of [0.24, 0.42, 0.58, 0.72]) { ovale(c, 0.02, y, 0.15 * (1 - y * 0.85), 0.045); c.fill(); } c.globalAlpha = 1; } }),
  renard: (o) => ({ l: 1.04, h: 1.08, px: 0.52, py: 0.02, f(c) { const t = chemin(p => { p.moveTo(-0.11, 0); p.bezierCurveTo(-0.2, 0.22, -0.46, 0.34, -0.38, 0.62); p.lineTo(-0.28, 0.6); p.lineTo(-0.27, 0.8); p.lineTo(-0.15, 0.76); p.quadraticCurveTo(-0.08, 0.95, 0, 1.03); p.quadraticCurveTo(0.1, 0.92, 0.17, 0.76); p.lineTo(0.28, 0.78); p.lineTo(0.28, 0.58); p.lineTo(0.38, 0.58); p.bezierCurveTo(0.44, 0.34, 0.2, 0.22, 0.11, 0); p.closePath(); }); volume(c, t, { c1: o.c1, encre: o.encre }); c.save(); c.clip(t); c.fillStyle = o.bout ?? melange(o.c1, '#fffaf0', 0.85); c.beginPath(); c.moveTo(-0.6, 0.72); for (let i = 0; i <= 6; i++) c.lineTo(-0.36 + i * 0.12, i % 2 ? 0.76 : 0.62); c.lineTo(0.6, 1.2); c.lineTo(-0.6, 1.2); c.fill(); c.globalAlpha = 0.35; c.strokeStyle = ton(o.c1, -0.65); c.lineWidth = 0.02; for (const [x, y] of [[-0.18, 0.32], [0.05, 0.28], [0.2, 0.42], [-0.06, 0.5], [-0.24, 0.5]]) { c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + 0.01, y + 0.09, x * 0.8, y + 0.17); c.stroke(); } c.restore(); } }),
  raton: (o) => ({ l: 0.8, h: 1.05, px: 0.4, py: 0.02, f(c) { const t = chemin(p => { p.moveTo(-0.13, 0); p.bezierCurveTo(-0.3, 0.3, -0.27, 0.8, -0.1, 0.97); p.quadraticCurveTo(0, 1.03, 0.1, 0.97); p.bezierCurveTo(0.27, 0.8, 0.3, 0.3, 0.13, 0); p.closePath(); }); volume(c, t, { c1: o.c1, encre: o.encre }); c.save(); c.clip(t); c.fillStyle = o.c2; for (const y of [0.17, 0.4, 0.63, 0.86]) { c.beginPath(); c.moveTo(-0.5, y); c.quadraticCurveTo(0, y + 0.09, 0.5, y); c.lineTo(0.5, y + 0.11); c.quadraticCurveTo(0, y + 0.2, -0.5, y + 0.11); c.fill(); } c.restore(); } }),
  pinceau: (o) => ({ l: 0.6, h: 1.06, px: 0.3, py: 0.02, f(c) { volume(c, chemin(p => { p.moveTo(-0.085, 0); p.quadraticCurveTo(-0.06, 0.4, -0.05, 0.75); p.lineTo(0.05, 0.75); p.quadraticCurveTo(0.06, 0.4, 0.085, 0); p.closePath(); }), { c1: o.c1, encre: o.encre }); volume(c, chemin(p => { p.moveTo(-0.07, 0.66); p.bezierCurveTo(-0.26, 0.76, -0.14, 0.95, 0, 1.02); p.bezierCurveTo(0.16, 0.95, 0.24, 0.76, 0.07, 0.66); p.closePath(); }), { c1: o.c2, encre: o.encre }); } }),
  pompon: (o) => ({ l: 1.1, h: 1.06, px: 0.55, py: 0.02, f(c) { c.fillStyle = o.encre; const B = [[0, 0.5, 0.36], [-0.2, 0.42, 0.25], [0.2, 0.42, 0.25], [-0.16, 0.7, 0.24], [0.16, 0.7, 0.24]]; for (const [x, y, r] of B) { rond(c, x, y, r + EP * 1.3); c.fill(); } for (const [x, y, r] of B) { c.fillStyle = o.bout ?? '#fff6ea'; rond(c, x, y, r); c.fill(); } c.fillStyle = 'rgba(120,90,150,.22)'; ovale(c, 0.1, 0.72, 0.3, 0.18); c.fill(); c.fillStyle = '#ffffff'; ovale(c, -0.12, 0.34, 0.18, 0.12, -0.4); c.fill(); } }),
  eventail: (o) => ({ l: 1.3, h: 1.06, px: 0.65, py: 0.02, f(c) { for (const a of [-0.62, 0.62, -0.32, 0.32, 0]) { c.save(); c.rotate(a); volume(c, chemin(p => { p.moveTo(-0.05, 0); p.bezierCurveTo(-0.2, 0.4, -0.18, 0.8, 0, 0.94); p.bezierCurveTo(0.18, 0.8, 0.2, 0.4, 0.05, 0); p.closePath(); }), { c1: a === 0 || abs(a) > 0.5 ? o.c2 : o.c1, encre: o.encre }); c.fillStyle = 'rgba(255,255,255,.55)'; ovale(c, 0, 0.76, 0.07, 0.09); c.fill(); c.restore(); } } }),
};
/** Efface en douceur la base d'une pièce pour qu'elle naisse du corps au lieu d'être collée dessus. */
const fondre = (c, y0, y1, l = 1) => { c.save(); c.globalCompositeOperation = 'destination-out'; const e = c.createLinearGradient(0, y0, 0, y1); e.addColorStop(0, 'rgba(0,0,0,0)'); e.addColorStop(1, '#000'); c.fillStyle = e; c.fillRect(-l, min(y0, y1) - (y1 < y0 ? 0.2 : 0), l * 2, abs(y1 - y0) + 0.2); c.restore(); };
const OREILLES = { // pointe vers le haut (-y), base en (0, 0)
  longues: (o) => ({ l: 0.52, h: 1.16, px: 0.26, py: 1.1, f(c) { volume(c, chemin(p => { p.moveTo(-0.1, 0.02); p.bezierCurveTo(-0.24, -0.4, -0.17, -0.95, 0.01, -1.02); p.bezierCurveTo(0.2, -0.92, 0.2, -0.38, 0.1, 0.02); p.closePath(); }), { c1: o.c1, encre: o.encre }); c.fillStyle = o.interieur ?? '#ff9fae'; c.globalAlpha = 0.85; ovale(c, 0.015, -0.52, 0.075, 0.34, 0.03); c.fill(); c.globalAlpha = 1; fondre(c, -0.13, 0.03); } }),
  rondes: (o) => ({ l: 0.62, h: 0.6, px: 0.31, py: 0.5, f(c) { volume(c, chemin(p => p.ellipse(0, -0.2, 0.24, 0.24, 0, 0, TAU)), { c1: o.c1, encre: o.encre }); c.fillStyle = o.interieur ?? melange(o.c2, '#ff9f9f', 0.35); ovale(c, 0.02, -0.17, 0.135, 0.14); c.fill(); fondre(c, -0.08, 0.05); } }),
  pointues: (o) => ({ l: 0.62, h: 0.76, px: 0.31, py: 0.7, f(c) { volume(c, chemin(p => { p.moveTo(-0.2, 0.03); p.quadraticCurveTo(-0.2, -0.36, -0.02, -0.63); p.quadraticCurveTo(0.21, -0.34, 0.2, 0.03); p.closePath(); }), { c1: o.c1, encre: o.encre }); c.fillStyle = o.interieur ?? '#ffab9f'; c.beginPath(); c.moveTo(-0.09, -0.04); c.quadraticCurveTo(-0.1, -0.3, 0.0, -0.46); c.quadraticCurveTo(0.12, -0.28, 0.11, -0.04); c.fill(); fondre(c, -0.1, 0.03); } }),
  tombantes: (o) => ({ l: 0.56, h: 0.98, px: 0.28, py: 0.92, f(c) { volume(c, chemin(p => { p.moveTo(-0.11, 0.02); p.bezierCurveTo(-0.26, -0.3, -0.24, -0.72, -0.02, -0.84); p.bezierCurveTo(0.23, -0.78, 0.24, -0.34, 0.11, 0.02); p.closePath(); }), { c1: melange(o.c1, o.c2, 0.45), encre: o.encre }); fondre(c, -0.1, 0.03); } }),
  feuilles: (o) => ({ l: 0.6, h: 0.86, px: 0.3, py: 0.8, f(c) { volume(c, chemin(p => { p.moveTo(-0.05, 0.02); p.bezierCurveTo(-0.32, -0.24, -0.2, -0.6, 0.02, -0.74); p.bezierCurveTo(0.24, -0.56, 0.28, -0.22, 0.05, 0.02); p.closePath(); }), { c1: '#7cc25f', encre: o.encre }); c.strokeStyle = 'rgba(30,80,50,.55)'; c.lineWidth = 0.024; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(0.01, -0.36, 0.02, -0.64); for (const y of [-0.2, -0.36, -0.5]) { c.moveTo(0.01, y); c.lineTo(-0.11, y - 0.1); c.moveTo(0.01, y); c.lineTo(0.12, y - 0.1); } c.stroke(); } }),
};
const os = { c1: '#f6e4bd', encre: '#5a3a35' };
const CORNES = {
  courbes: () => ({ l: 0.72, h: 0.8, px: 0.24, py: 0.7, f(c) { volume(c, chemin(p => { p.moveTo(-0.13, 0.03); p.bezierCurveTo(-0.17, -0.32, 0.02, -0.56, 0.38, -0.6); p.bezierCurveTo(0.2, -0.42, 0.13, -0.24, 0.13, 0.03); p.quadraticCurveTo(0, 0.15, -0.13, 0.03); p.closePath(); }), os); c.strokeStyle = 'rgba(150,100,70,.55)'; c.lineWidth = 0.026; for (const [a, b, d, e] of [[-0.13, -0.1, 0.13, -0.08], [-0.1, -0.22, 0.14, -0.18], [-0.03, -0.34, 0.17, -0.29]]) { c.beginPath(); c.moveTo(a, b); c.quadraticCurveTo((a + d) / 2, b + 0.045, d, e); c.stroke(); } } }),
  belier: () => ({ l: 0.86, h: 0.86, px: 0.5, py: 0.5, f(c) { c.lineCap = 'round'; const sp = k => { c.beginPath(); for (let i = 0; i <= 30; i++) { const a = -1.9 - i / 30 * 5.2, r = 0.33 * (1 - i / 30 * 0.72); c.lineTo(-0.06 + cos(a) * r, 0.02 + sin(a) * r * 0.96); } }; for (const [coul, w] of [[os.encre, 0.235], ['#d9b98a', 0.155], ['#f6e4bd', 0.09]]) { c.strokeStyle = coul; c.lineWidth = w; sp(); c.stroke(); } c.strokeStyle = 'rgba(120,80,60,.5)'; c.lineWidth = 0.02; for (let i = 2; i < 24; i += 3) { const a = -1.9 - i / 30 * 5.2, r = 0.33 * (1 - i / 30 * 0.72); c.beginPath(); c.moveTo(-0.06 + cos(a) * (r - 0.075), 0.02 + sin(a) * (r - 0.075)); c.lineTo(-0.06 + cos(a) * (r + 0.075), 0.02 + sin(a) * (r + 0.075)); c.stroke(); } } }),
  bois: () => ({ l: 1.1, h: 1.1, px: 0.4, py: 1.02, f(c) { c.lineCap = c.lineJoin = 'round'; const t = () => { c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(-0.1, -0.42, 0.12, -0.86); c.moveTo(-0.03, -0.32); c.quadraticCurveTo(0.2, -0.36, 0.3, -0.6); c.moveTo(0.02, -0.56); c.quadraticCurveTo(-0.16, -0.62, -0.22, -0.84); c.moveTo(0.09, -0.74); c.lineTo(0.32, -0.88); }; for (const [coul, w] of [['#4a2f22', 0.155], ['#b98a58', 0.08], ['#dcb27e', 0.035]]) { c.strokeStyle = coul; c.lineWidth = w; t(); c.stroke(); } c.fillStyle = '#7cc25f'; for (const [x, y, a] of [[0.32, -0.62, 0.4], [-0.24, -0.86, -0.5], [0.13, -0.9, 0], [0.34, -0.9, 0.8]]) { ovale(c, x, y, 0.06, 0.1, a); c.fill(); } } }),
  defense: () => ({ l: 0.5, h: 0.5, px: 0.14, py: 0.4, f(c) { volume(c, chemin(p => { p.moveTo(-0.08, 0.04); p.quadraticCurveTo(0.06, 0.02, 0.2, -0.3); p.quadraticCurveTo(0.24, 0.0, 0.06, 0.08); p.closePath(); }), os); } }),
};
const DIVERS = {
  plume: (o) => ({ l: 0.42, h: 1.06, px: 0.21, py: 1.0, f(c) { const t = chemin(p => { p.moveTo(-0.03, 0.02); p.bezierCurveTo(-0.17, -0.34, -0.17, -0.72, 0, -0.93); p.bezierCurveTo(0.17, -0.72, 0.17, -0.34, 0.03, 0.02); p.closePath(); }); volume(c, t, { c1: o.c1, encre: o.encre }); c.save(); c.clip(t); c.fillStyle = o.c2; c.beginPath(); c.ellipse(0, -0.8, 0.2, 0.24, 0, 0, TAU); c.fill(); c.fillStyle = 'rgba(255,255,255,.8)'; ovale(c, 0, -0.76, 0.055, 0.08); c.fill(); c.strokeStyle = 'rgba(40,20,60,.35)'; c.lineWidth = 0.018; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -0.82); for (let y = -0.2; y > -0.7; y -= 0.09) { c.moveTo(0, y); c.lineTo(-0.12, y - 0.08); c.moveTo(0, y); c.lineTo(0.12, y - 0.08); } c.stroke(); c.restore(); } }),
  main: (o) => ({ l: 0.5, h: 0.46, px: 0.2, py: 0.23, f(c) { volume(c, chemin(p => { p.moveTo(-0.1, -0.09); p.bezierCurveTo(-0.02, -0.17, 0.1, -0.16, 0.16, -0.11); p.bezierCurveTo(0.25, -0.12, 0.26, -0.03, 0.2, -0.02); p.bezierCurveTo(0.28, 0.0, 0.26, 0.08, 0.18, 0.07); p.bezierCurveTo(0.2, 0.15, 0.1, 0.17, 0.06, 0.13); p.bezierCurveTo(-0.02, 0.16, -0.12, 0.1, -0.1, -0.09); p.closePath(); }), { c1: o.jambes ?? melange(o.c1, o.c2, 0.45), encre: o.encre }); } }),
  pince: (o) => ({ l: 0.86, h: 0.66, px: 0.2, py: 0.33, f(c) { volume(c, chemin(p => { p.moveTo(-0.1, 0); p.bezierCurveTo(-0.06, -0.3, 0.3, -0.34, 0.54, -0.1); p.quadraticCurveTo(0.36, -0.12, 0.27, 0.01); p.quadraticCurveTo(0.4, 0.05, 0.52, 0.12); p.bezierCurveTo(0.3, 0.32, -0.04, 0.28, -0.1, 0); p.closePath(); }), { c1: o.c1, encre: o.encre }); c.fillStyle = 'rgba(255,255,255,.55)'; ovale(c, 0.12, -0.15, 0.1, 0.035, -0.15); c.fill(); } }),
  aile: (o) => ({ l: 1.1, h: 0.86, px: 0.16, py: 0.34, f(c) { for (const [i, k] of [[2, 1], [1, 0.86], [0, 0.72]]) volume(c, chemin(p => { p.moveTo(-0.06, -0.2); p.bezierCurveTo(0.3 * k, -0.3, 0.75 * k, -0.16, 0.84 * k, 0.12 + i * 0.1); p.bezierCurveTo(0.62 * k, 0.2 + i * 0.1, 0.44 * k, 0.24 + i * 0.09, 0.1, 0.2); p.closePath(); }), { c1: i === 2 ? o.c2 : i ? melange(o.c1, o.c2, 0.45) : o.c1, encre: o.encre }); } }),
  becHaut: (o) => ({ l: 0.3 + 0.56 * (o.bec ?? 1), h: 0.6, px: 0.16, py: 0.38, f(c) { const k = o.bec ?? 1; volume(c, chemin(p => { p.moveTo(-0.08, 0.06); p.bezierCurveTo(-0.1, -0.24, 0.1, -0.32, 0.24 * k, -0.24); p.quadraticCurveTo(0.46 * k, -0.14, 0.5 * k, 0.1); p.quadraticCurveTo(0.3 * k, 0.03, -0.08, 0.06); }), { c1: '#ffb84d', encre: '#7a3b1c', clair: '#fff0b8', sombre: '#d9682c' }); c.fillStyle = '#7a3b1c'; ovale(c, 0.13, -0.13, 0.035, 0.02, 0.3); c.fill(); } }),
  becBas: (o) => ({ l: 0.3 + 0.46 * (o.bec ?? 1), h: o.poche ? 0.66 : 0.4, px: 0.16, py: 0.12, f(c) { const k = o.bec ?? 1, b = o.poche ? 0.44 : 0.2; volume(c, chemin(p => { p.moveTo(-0.06, -0.02); p.quadraticCurveTo(0.2 * k, -0.03, 0.38 * k, 0.03); p.quadraticCurveTo(0.24 * k, b, 0.02, b * 0.85); p.quadraticCurveTo(-0.08, 0.1, -0.06, -0.02); }), { c1: o.poche ? '#ffb27a' : '#f0903a', encre: '#7a3b1c', sombre: '#b8501f' }); } }),
  trompe: (o) => ({ l: 0.6, h: 1.06, px: 0.3, py: 0.02, f(c) { volume(c, chemin(p => { p.moveTo(-0.21, 0); p.bezierCurveTo(-0.2, 0.4, -0.12, 0.7, -0.15, 0.96); p.quadraticCurveTo(0, 1.04, 0.15, 0.96); p.bezierCurveTo(0.12, 0.7, 0.2, 0.4, 0.21, 0); p.closePath(); }), { c1: o.c1, encre: o.encre }); c.strokeStyle = ton(o.c1, -0.65); c.globalAlpha = 0.5; c.lineWidth = 0.025; for (let y = 0.2; y < 0.9; y += 0.11) { c.beginPath(); c.moveTo(-0.14, y); c.quadraticCurveTo(0, y + 0.05, 0.14, y); c.stroke(); } c.globalAlpha = 1; c.fillStyle = melange(o.c2, '#ff9fae', 0.5); ovale(c, 0, 0.955, 0.12, 0.04); c.fill(); } }),
  tige: (o) => ({ l: 0.32, h: 1.02, px: 0.16, py: 0.01, f(c) { volume(c, chemin(p => { p.moveTo(-0.09, 0); p.lineTo(-0.065, 1); p.lineTo(0.065, 1); p.lineTo(0.09, 0); p.closePath(); }), { c1: o.c1, encre: o.encre }); fondre(c, 0.2, 0.0); } }),
  ampoule: (o) => ({ l: 0.5, h: 0.5, px: 0.25, py: 0.25, f(c) { volume(c, chemin(p => p.arc(0, 0, 0.17, 0, TAU)), { c1: o.lueur ?? '#ffe45c', encre: o.encre, clair: '#ffffff' }); c.fillStyle = 'rgba(255,255,255,.9)'; ovale(c, -0.05, -0.06, 0.06, 0.045, -0.5); c.fill(); } }),
  pouet: () => ({ l: 0.8, h: 0.6, px: 0.12, py: 0.3, f(c) { volume(c, chemin(p => { p.moveTo(0.26, -0.06); p.quadraticCurveTo(0.42, -0.08, 0.58, -0.21); p.quadraticCurveTo(0.64, 0, 0.58, 0.21); p.quadraticCurveTo(0.42, 0.08, 0.26, 0.06); p.closePath(); }), { c1: '#ffd257', encre: '#6b4416' }); volume(c, chemin(p => p.ellipse(0.1, 0, 0.2, 0.16, 0, 0, TAU)), { c1: '#9fd455', encre: '#2f4a1c' }); c.fillStyle = '#6b4416'; ovale(c, 0.585, 0, 0.035, 0.16); c.fill(); } }),
  ressort: () => ({ l: 0.6, h: 1.04, px: 0.3, py: 0.02, f(c) { c.lineCap = c.lineJoin = 'round'; for (const [coul, w] of [['#5a3a1c', 0.16], ['#ffcf4d', 0.09], ['#fff2b8', 0.03]]) { c.strokeStyle = coul; c.lineWidth = w; c.beginPath(); c.moveTo(0, 0.02); for (let i = 1; i < 8; i++) c.lineTo((i % 2 ? 1 : -1) * 0.17, 0.03 + i * 0.118); c.lineTo(0, 0.98); c.stroke(); } } }),
  lunettes: () => ({ l: 1.2, h: 0.7, px: 0.4, py: 0.35, f(c) { for (const [coul, w] of [['#3a1f4a', 0.1], ['#ffd257', 0.05]]) { c.strokeStyle = coul; c.lineWidth = w; rond(c, 0, 0, 0.25); c.stroke(); rond(c, 0.47, -0.01, 0.2); c.stroke(); c.beginPath(); c.moveTo(0.22, -0.04); c.quadraticCurveTo(0.27, -0.1, 0.3, -0.05); c.moveTo(-0.24, -0.05); c.lineTo(-0.38, -0.12); c.stroke(); } c.fillStyle = 'rgba(200,240,255,.18)'; rond(c, 0, 0, 0.22); c.fill(); } }),
  couronne: () => ({ l: 0.9, h: 0.6, px: 0.45, py: 0.5, f(c) { volume(c, chemin(p => { p.moveTo(-0.32, 0.03); p.lineTo(-0.38, -0.3); p.lineTo(-0.2, -0.14); p.lineTo(-0.02, -0.4); p.lineTo(0.17, -0.14); p.lineTo(0.36, -0.3); p.lineTo(0.31, 0.03); p.quadraticCurveTo(0, 0.1, -0.32, 0.03); }), { c1: '#ffd257', encre: '#7a4a16' }); for (const [x, y, k] of [[-0.2, -0.03, '#ff6f7d'], [0, -0.01, '#58c6c0'], [0.2, -0.03, '#c58bff']]) { c.fillStyle = k; rond(c, x, y, 0.045); c.fill(); } } }),
  chapeauPaille: () => ({ l: 1.5, h: 0.8, px: 0.75, py: 0.6, f(c) { volume(c, chemin(p => p.ellipse(0, 0.02, 0.66, 0.14, 0, 0, TAU)), { c1: '#e9c46a', encre: '#6b4416' }); volume(c, chemin(p => { p.moveTo(-0.3, 0); p.bezierCurveTo(-0.32, -0.48, 0.32, -0.48, 0.3, 0); p.quadraticCurveTo(0, 0.09, -0.3, 0); }), { c1: '#f2d58a', encre: '#6b4416' }); c.strokeStyle = '#ff7a6b'; c.lineWidth = 0.08; c.beginPath(); c.moveTo(-0.29, -0.06); c.quadraticCurveTo(0, 0.04, 0.29, -0.06); c.stroke(); } }),
  fleur: (o) => ({ l: 0.46, h: 0.46, px: 0.23, py: 0.23, f(c) { for (let i = 0; i < 5; i++) { const a = i * TAU / 5; volume(c, chemin(p => p.arc(cos(a) * 0.1, sin(a) * 0.1, 0.075, 0, TAU)), { c1: o.fleur ?? '#ff9fc0', encre: '#7a2a4a', ep: 0.02 }); } c.fillStyle = '#ffd257'; rond(c, 0, 0, 0.065); c.fill(); } }),
  voile: (o) => ({ l: 1.2, h: 0.9, px: 0.1, py: 0.8, f(c) { volume(c, chemin(p => { p.moveTo(0, 0); for (let i = 0; i <= 6; i++) { const a = -0.1 - i * 0.24, r = i % 2 ? 0.62 : 0.8; p.lineTo(cos(a) * r * 1.2, sin(a) * r); } p.quadraticCurveTo(-0.05, -0.3, 0, 0); }), { c1: o.c2, encre: o.encre }); } }),
};
export const LONGUEUR_PATTE = { petitespattes: 0.46, longuespattes: 0.98, grossespattes: 0.56, ressorts: 0.78 };
const GROS = { petitespattes: [0.17, 0.115], longuespattes: [0.16, 0.085], grossespattes: [0.25, 0.2], ressorts: [0.17, 0.1] };

/** Range des images sur une page, en étagères : morceaux = {cle, m: {l, h, px, py, f}, k (finesse)} ou {cle, image}. */
export function ranger(morceaux, ppu, taille, haut = taille) {
  const A = toile(taille, haut), c = A.getContext('2d'), g = {}, M = 6, blocs = morceaux.map(q => ({ ...q, l: q.image ? q.image.width : q.m.l * ppu * q.k, h: q.image ? q.image.height : q.m.h * ppu * q.k })).sort((a, b) => b.h - a.h);
  let x = M, y = M, h = 0;
  for (const b of blocs) {
    if (x + b.l + M > taille) { x = M; y += h + M; h = 0; }
    if (y + b.h > haut) { console.warn('page trop petite', b.cle); break; }
    if (b.image) c.drawImage(b.image, x, y);
    else { c.save(); c.beginPath(); c.rect(x, y, b.l, b.h); c.clip(); c.setTransform(ppu * b.k, 0, 0, ppu * b.k, x + b.m.px * ppu * b.k, y + b.m.py * ppu * b.k); b.m.f(c); c.restore(); }
    g[b.cle] = { u0: x / taille, v0: y / haut, u1: (x + b.l) / taille, v1: (y + b.h) / haut, x0: b.m ? -b.m.px : b.x0, y0: b.m ? -b.m.py : b.y0, l: b.m ? b.m.l : b.lu, h: b.m ? b.m.h : b.hu };
    x += b.l + M; h = max(h, b.h);
  }
  return { toile: A, g, plein: (y + h) / haut };
}

/** Peint une bête entière dans une seule page et prépare son squelette. */
export function peindre(corps, ppu = 150, taille = 1024) {
  const dos = dosVrai(corps), encre = encreDe(corps), o = { ...corps, encre }, B = peindreCorps(corps, dos, ppu), morceaux = [], a = id => corps.pieces.some(p => p.id === id), P = id => corps.pieces.filter(p => p.id === id);
  const ajoute = (cle, m, k = 1) => { if (!morceaux.some(q => q.cle === cle)) morceaux.push({ cle, m, k }); };
  for (const p of corps.pieces) {
    const L = LONGUEUR_PATTE[p.id];
    if (L) { const pied = p.pied ?? (p.id === 'grossespattes' ? 'griffe' : 'patte'), [h, b] = GROS[p.id], fin = corps.chaussettes ?? melange(corps.c1, corps.c2, 0.55); ajoute(p.id, p.id === 'ressorts' ? DIVERS.ressort() : membre(p.pied === 'serre' ? '#ffab4a' : corps.jambes ?? corps.c1, p.pied === 'serre' ? '#ff9a3a' : fin, encre, h * (p.pied === 'serre' ? 0.5 : 1), b * (p.pied === 'serre' ? 0.62 : 1)), p.id === 'longuespattes' ? 1 : 0.85); ajoute(`pied-${pied}`, PIEDS[pied](fin, encre)); }
    if (p.id === 'queue') ajoute('queue', QUEUES[p.s ?? 'lezard'](o));
    if (p.id === 'oreilles') ajoute('oreille', OREILLES[p.s ?? 'pointues'](o));
    if (p.id === 'cornes') ajoute(`corne-${p.s ?? 'courbes'}`, CORNES[p.s ?? 'courbes']());
    if (p.id === 'plumes') ajoute('plume', DIVERS.plume({ c1: corps.plume1 ?? corps.c1, c2: corps.plume2 ?? corps.c2, encre }));
    if (p.id === 'bras') { ajoute('bras', membre(corps.c1, corps.c2, encre, 0.13, 0.09)); ajoute('main', DIVERS[p.s ?? 'main'](o)); }
    if (p.id === 'aile') ajoute('aile', DIVERS.aile(o));
    if (p.id === 'bec') { for (const n of ['becHaut', 'becBas']) ajoute(n, DIVERS[n]({ bec: p.k ?? 1, poche: p.s === 'poche' })); }
    if (p.id === 'trompe') ajoute('trompe', DIVERS.trompe(o));
    if (p.id === 'tiges') ajoute('tige', DIVERS.tige(o));
    if (p.id === 'electrique' || p.id === 'lanterne') { ajoute('tige', DIVERS.tige(o)); ajoute('ampoule', DIVERS.ampoule(o)); }
    if (p.id === 'poison') ajoute('pouet', DIVERS.pouet());
    if (['lunettes', 'couronne', 'chapeauPaille', 'fleur', 'voile'].includes(p.id)) ajoute(p.id, DIVERS[p.id](o));
  }
  const { toile: A, g } = ranger([{ cle: 'corps', image: B.toile, x0: B.x0, y0: B.y0, lu: B.l, hu: B.h }, ...morceaux], ppu, taille);
  return { toile: A, g, corps, ...squelette(corps, dos, g.corps) };
}

/** Petite image d'une pièce, pour les cartes de l'éditeur et les trouvailles : une toile carrée de n points de côté. */
export function imagePiece(corps, p, n) {
  const A = toile(n, n), c = A.getContext('2d'), t = n * 0.84;
  const encre = encreDe(corps), o = { ...corps, encre, iris: undefined }, fin = melange(corps.c1, corps.c2, 0.55), L = LONGUEUR_PATTE[p.id], l = [], met = (m, x = 0, y = 0, a = 0, kx = 1, ky = kx) => l.push({ m, x, y, a, kx, ky });
  if (L) { const [h, b] = GROS[p.id], k = p.id === 'grossespattes' ? 1.2 : 1; met(p.id === 'ressorts' ? DIVERS.ressort() : membre(corps.c1, fin, encre, h, b), 0, 0, 0, 1, L); met(PIEDS[p.id === 'grossespattes' ? 'griffe' : 'patte'](fin, encre), 0, L - 0.04, 0, k); }
  if (p.id === 'queue') met(QUEUES[p.s ?? 'renard'](o), 0, 0, -2.5);
  if (p.id === 'oreilles') { met(OREILLES[p.s ?? 'pointues'](o), 0.26, 0, 0.3); met(OREILLES[p.s ?? 'pointues'](o), -0.2, 0, -0.2); }
  if (p.id === 'cornes') { met(CORNES[p.s ?? 'courbes'](), 0.3, 0, 0.2); met(CORNES[p.s ?? 'courbes'](), -0.2, 0, -0.1); }
  if (p.id === 'plumes') for (const a of [-0.5, 0.5, 0]) met(DIVERS.plume({ c1: corps.c1, c2: corps.c2, encre }), a * 0.2, 0, a);
  if (p.id === 'bras') { met(membre(corps.c1, corps.c2, encre, 0.13, 0.09), 0, 0, -0.7, 1, 0.55); met(DIVERS.main(o), 0.37, 0.42, 0.5); }
  if (p.id === 'trompe') met(DIVERS.trompe(o), 0, 0, -0.8);
  if (p.id === 'poison') met(DIVERS.pouet(), 0, 0, -0.5);
  if (p.id === 'electrique') { met(DIVERS.tige(o), 0, 0, PI + 0.3, 0.8); met(DIVERS.ampoule(o), 0.24, -0.76, 0, 1.3); }
  if (p.id === 'bec') { met(DIVERS.becBas({}), 0, 0.03, 0.3); met(DIVERS.becHaut({}), 0, 0, -0.12); }
  c.translate(n / 2, n / 2); c.lineJoin = c.lineCap = 'round';
  if (l.length) {
    let X0 = 9, Y0 = 9, X1 = -9, Y1 = -9;
    for (const q of l) for (const [u, v] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { const a = (u * q.m.l - q.m.px) * q.kx, b = (v * q.m.h - q.m.py) * q.ky, X = q.x + a * cos(q.a) - b * sin(q.a), Y = q.y + a * sin(q.a) + b * cos(q.a); X0 = min(X0, X); X1 = max(X1, X); Y0 = min(Y0, Y); Y1 = max(Y1, Y); }
    const k = t / max(X1 - X0, Y1 - Y0); c.scale(k, k); c.translate(-(X0 + X1) / 2, -(Y0 + Y1) / 2);
    for (const q of l) { c.save(); c.translate(q.x, q.y); c.rotate(q.a); c.scale(q.kx, q.ky); q.m.f(c); c.restore(); }
  } else if (p.id === 'carapace') { c.scale(t * 0.56, t * 0.56); SUR_CORPS.carapace(c, { p: { u: 1.8 }, lieu: u => [(u - 1.73) * 0.62, abs(u - 1.73) * 0.24 + 0.12, (u - 1.73) * 0.5] }); }
  else if (p.id === 'crocs') {
    c.scale(t * 0.5, t * 0.5); volume(c, chemin(q => { q.moveTo(-0.9, -0.6); q.bezierCurveTo(0.2, -1, 1, -0.5, 0.92, 0.05); q.bezierCurveTo(0.9, 0.7, 0.1, 0.85, -0.9, 0.72); q.closePath(); }), { c1: corps.c1, encre });
    c.fillStyle = '#7a1f33'; c.strokeStyle = encre; c.lineWidth = 0.08; const g = chemin(q => { q.moveTo(-0.62, 0.02); q.quadraticCurveTo(0.15, 0.2, 0.78, -0.02); q.quadraticCurveTo(0.5, 0.66, -0.1, 0.58); q.quadraticCurveTo(-0.5, 0.5, -0.62, 0.02); }); c.fill(g); c.stroke(g);
    c.fillStyle = '#fffdf2'; c.lineWidth = 0.05; for (const [a, b, h] of [[-0.42, 0.08, 0.26], [-0.12, 0.13, 0.2], [0.18, 0.12, 0.2], [0.5, 0.07, 0.3]]) { const d = chemin(q => { q.moveTo(a - 0.12, b); q.lineTo(a + 0.12, b - 0.01); q.lineTo(a + 0.01, b + h); q.closePath(); }); c.fill(d); c.stroke(d); }
    c.fillStyle = encre; ovale(c, 0.74, -0.36, 0.13, 0.09); c.fill();
  } else { // les yeux
    const R = { petitsyeux: 0.17, grandsyeux: 0.27, tiges: 0.19 }[p.id] * t, bas = p.id === 'tiges' ? -t * 0.2 : 0;
    for (const s of [-1, 1]) {
      const X = s * R * 1.02, w = R * 0.16; if (bas) { c.lineWidth = R * 0.75; c.strokeStyle = encre; c.beginPath(); c.moveTo(X, bas); c.lineTo(X * 0.8, t * 0.44); c.stroke(); c.lineWidth = R * 0.45; c.strokeStyle = corps.c1; c.stroke(); }
      c.lineWidth = w; c.strokeStyle = encre; c.fillStyle = '#fff'; c.beginPath(); c.arc(X, bas, R, 0, TAU); c.fill(); c.stroke();
      const g = c.createLinearGradient(0, bas - R * 0.6, 0, bas + R * 0.7); g.addColorStop(0, '#4a2470'); g.addColorStop(1, '#b06ae0'); c.fillStyle = g; c.beginPath(); c.arc(X + R * 0.14, bas + R * 0.04, R * 0.66, 0, TAU); c.fill();
      c.fillStyle = '#150a26'; c.beginPath(); c.arc(X + R * 0.16, bas + R * 0.04, R * 0.38, 0, TAU); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(X - R * 0.08, bas - R * 0.24, R * 0.2, 0, TAU); c.fill();
    }
  }
  return A;
}

// ───────────── Squelette ─────────────
const NX = 14, NY = 12, OSX = 4; // croupe, tronc, cou, tête
const poids = u => { const t = lisse(4.15, 4.95, u), n = lisse(3.0, 4.1, u) * (1 - t), q = 1 - lisse(0.1, 1.3, u); return [q * 0.8, 1 - t - n - q * 0.8, n, t]; };
function squelette(corps, dos, B) {
  const pts = new Float32Array((NX + 1) * (NY + 1) * 2), W = new Float32Array((NX + 1) * (NY + 1) * OSX), S = Array.from({ length: 49 }, (_, i) => dosA(dos, i / 8));
  const proche = (x, y) => { let best = 9, u = 0; S.forEach(([a, b, r], i) => { const d = hypot(a - x, b - y) - r; if (d < best) { best = d; u = i / 8; } }); return u; };
  for (let j = 0, k = 0; j <= NY; j++) for (let i = 0; i <= NX; i++, k++) { const x = B.x0 + B.l * i / NX, y = B.y0 + B.h * j / NY; pts[k * 2] = x; pts[k * 2 + 1] = y; W.set(poids(proche(x, y)), k * OSX); }
  const pattes = corps.pieces.filter(p => LONGUEUR_PATTE[p.id]), L = max(0.3, ...pattes.map(p => LONGUEUR_PATTE[p.id] * (p.k ?? 1)));
  const hanches = pattes.map(p => { const [x, y, r] = dosA(dos, p.u); return { p, x, y: y + r * 0.42, L: LONGUEUR_PATTE[p.id] * (p.k ?? 1), bas: y + r * 0.42 }; });
  const sol = hanches.length ? hanches.reduce((s, h) => s + h.y + h.L * 0.97, 0) / hanches.length : max(...dos.map(n => n[1] + n[2]));
  let haut = 9, ventre = -9; for (const [, y, r] of S) { haut = min(haut, y - r); ventre = max(ventre, y + r); }
  return { dos, pts, W, L, hanches, sol, garde: max(0.04, sol - ventre), nuque: borne((sol - dos[6][1] - dos[6][2]) / 0.95, 0.12, 1), raide: corps.raide ?? 1, haut: sol - haut, long: S.reduce((m, [x, , r]) => max(m, abs(x) + r), 0), anc: (u, v) => { const [x, y, a] = pointCorps(dos, u, v); return { x, y, a, w: poids(borne(u, 0, 6)) }; } };
}

/** Une patte a glissé le long du corps : seul le squelette change, pas la peinture. */
export const reposer = M => Object.assign(M, squelette(M.corps, M.dos, M.g.corps));

// ───────────── Humeurs : paupières, pupilles, bouche, oreilles, sourcils ─────────────
//            paup.h  paup.b  inclin. pupille sourire ouverte oreilles sourcil(h, incl.)
export const HUMEURS = {
  normal: [0.14, 0.0, 0.0, 0.0, 0.55, 0.0, 0.0, 0, 0], content: [0.06, 0.52, 0.0, 0.35, 1.0, 0.18, 0.12, 0.3, 0], colere: [0.36, 0.16, 0.62, -0.45, -0.65, 0.2, -0.75, -0.5, 0.7],
  peur: [-0.14, 0.0, -0.3, -0.95, -0.75, 0.42, -1.0, 0.6, -0.55], triste: [0.4, 0.0, -0.55, 0.45, -0.95, 0.0, -0.8, 0.2, -0.8], surpris: [-0.18, 0.0, 0.0, -0.5, 0.0, 0.62, 0.5, 0.8, 0],
  fier: [0.46, 0.2, 0.08, 0.0, 0.85, 0.0, 0.25, 0.3, 0.1], mefiant: [0.46, 0.32, 0.3, -0.2, -0.25, 0.0, -0.3, -0.25, 0.35], amour: [0.0, 0.4, 0.0, 1.0, 1.0, 0.24, 0.2, 0.4, 0],
  mal: [0.62, 0.85, 0.35, -0.5, -0.8, 0.55, -0.8, -0.3, 0.5], dort: [1.0, 0.0, 0.0, 0.0, 0.45, 0.0, -0.35, 0, 0], rire: [0.1, 0.95, 0.0, 0.3, 1.0, 0.75, 0.2, 0.5, 0], ko: [0, 0, 0, 0, -0.5, 0.35, -0.6, 0, 0], degout: [0.5, 0.45, -0.25, -0.3, -0.9, 0.15, -0.4, -0.2, 0.3],
};
export const acteur = (sens = 1) => ({ sens, ph: Math.random() * 9, v: 0, dx: 1, dy: 0, px: 0, py: 0, by: 0, tang: 0, cou: 0, tete: 0, h: [...HUMEURS.normal], rx: 0.4, ry: 0, q: [0, 0, 0, 0, 0], qv: [0, 0, 0, 0, 0], or: 0, orv: 0, crete: 0.3, tCligne: 1 + Math.random() * 3, saut: 0, ecrase: 0, ecv: 0, bouche: 0, t: Math.random() * 20, roul: 0, elan: 0 });

/** Fait vivre une bête. e : {vx, vy, sens, humeur, regard:{x,y}, px, py (posture -1..1), saut, geste, parle, mange, dort, ko, elan} */
export function animer(a, M, e, dt) {
  const k = n => 1 - Math.exp(-n * dt), r = e.r ?? 1, v = hypot(e.vx, e.vy); a.t += dt;
  a.v = vers(a.v, v, k(12)); if (v > 0.15) { a.dx = vers(a.dx, e.vx / v, k(14)); a.dy = vers(a.dy, e.vy / v, k(14)); }
  a.sens = vers(a.sens, e.sens, k(17)); if (abs(a.sens - e.sens) < 0.02) a.sens = e.sens;
  const foulee = borne(0.75 + a.v * 0.3, 0.75, 2.3) * M.L * 1.35 * r + 0.25 * r; a.foulee = foulee; a.ph += a.v * dt / foulee;
  let px = e.px ?? 0, py = e.py ?? 0, tete = 0, humeur = e.dort ? 'dort' : e.ko ? 'ko' : e.humeur ?? 'normal', parle = 0, roul = 0, saut = e.saut ?? 0;
  const t = a.t, g = e.geste;
  if (g === 'chant') { py += 0.35; tete = -0.34; parle = 0.55 + 0.45 * sin(t * 13); humeur = 'content'; }
  if (g === 'danse') { const s = sin(t * 8.4); px += s * 0.75; py += 0.25 + 0.3 * abs(s); saut += abs(s) * 0.34; tete = s * 0.3; humeur = 'content'; }
  if (g === 'rire') { py += 0.2 + 0.15 * sin(t * 21); tete = -0.3; parle = 0.5 + 0.4 * sin(t * 21); humeur = 'rire'; }
  if (g === 'psst') { px += 0.55; py -= 0.1; tete = 0.08 * sin(t * 12); parle = max(0, sin(t * 17)) * 0.5; }
  if (g === 'mange') { py -= 0.75; tete = 0.35 + 0.12 * sin(t * 15); parle = max(0, sin(t * 15)) * 0.45; }
  if (g === 'tremble') px += sin(t * 46) * 0.12;
  if (e.parle) parle = max(parle, max(0, sin(t * 19)) * e.parle);
  if (e.dort) { py = -1.1; tete = 0.3; } if (e.ko) { roul = PI * 0.94; py = 0; }
  a.px = vers(a.px, px, k(e.vif ?? 15)); a.py = vers(a.py, py, k(e.vif ?? 15)); a.roul = vers(a.roul, roul, k(9)); a.saut = saut; a.elan = e.elan ?? 0;
  const pas = a.ph * TAU, allure = borne(a.v / (2.2 * r), 0, 1.4), course = borne((a.v / r - 4) / 3, 0, 1);
  a.by = -abs(sin(pas)) * 0.055 * allure * (1 + course) + a.py * -0.02; a.bal = sin(pas * 2) * 0.035 * allure;
  a.tang = -a.py * (a.py > 0 ? 0.42 : 0.2) + a.px * 0.12 + a.bal + course * sin(pas) * 0.09; a.cou = (a.py > 0 ? -a.py * 0.16 : -a.py * 0.42 * M.nuque) - a.px * 0.16; a.tete = vers(a.tete, (tete > 0 ? tete * vers(1, M.nuque, 0.8) : tete) + (a.py > 0 ? a.py * 0.42 : a.py * 0.12) + a.px * 0.08 - a.bal * 1.4, k(16)); if (a.tete > 0) a.tete *= vers(1, M.nuque, 0.35);
  // Écrasement à l'atterrissage : un ressort
  a.ecv += (-a.ecrase * 260 - a.ecv * 16) * dt; a.ecrase += a.ecv * dt; if (a.sautAvant > 0.05 && saut <= 0.05) a.ecv -= 2.6; a.sautAvant = saut;
  const H = HUMEURS[humeur] ?? HUMEURS.normal; for (let i = 0; i < 9; i++) a.h[i] = vers(a.h[i], H[i], k(i < 4 ? 16 : 13)); a.ko = e.ko;
  a.bouche = vers(a.bouche, max(parle, e.bouche ?? 0), k(28));
  const R = e.regard ?? { x: e.sens, y: 0 }, n = hypot(R.x, R.y) || 1; a.rx = vers(a.rx, borne(R.x / n * e.sens, -0.75, 1) * 0.9, k(9)); a.ry = vers(a.ry, borne(R.y / n, -1, 1) * 0.8, k(9));
  a.tCligne -= dt; if (a.tCligne < -0.13) a.tCligne = 1.4 + des(floor(t * 7), 3, 1) * 3.6;
  // Queue et oreilles : elles suivent avec du retard
  const remue = humeur === 'content' || humeur === 'amour' || humeur === 'rire' ? sin(t * 13) * 0.5 : humeur === 'colere' ? 0.25 + sin(t * 5) * 0.12 : humeur === 'peur' ? -0.7 : sin(t * 2.3 + a.px) * 0.16;
  for (let i = 0; i < 5; i++) { const but = (i ? a.q[i - 1] * 0.92 : remue - a.v / r * 0.03 * (humeur === 'peur' ? 0 : 1)) + sin(pas * 2 - i * 0.8) * 0.1 * allure; a.qv[i] += ((but - a.q[i]) * 130 - a.qv[i] * 13) * dt; a.q[i] += a.qv[i] * dt; }
  const bo = a.h[6] * 0.8 - a.v / r * 0.07 + (saut ? 0.4 : 0); a.orv += ((bo - a.or) * 150 - a.orv * 11) * dt; a.or += a.orv * dt;
  a.crete = vers(a.crete, borne(0.28 + max(0, a.py) * 0.95 + a.h[6] * 0.25, 0.05, 1.25), k(11));
}

// ───────────── Dessin d'une bête posée au sol ─────────────
const O = new Float32Array(OSX * 6), OA = new Float32Array(OSX), XY = new Float32Array((NX + 1) * (NY + 1) * 2), IS = new Uint32Array((NX + 1) * (NY + 1)), RB = new Float32Array(24);
let A_ = 1, B_ = 0, C_ = 0, D_ = 1, E_ = 0, F_ = 0; // repère de la bête vers l'écran
const ex = (x, y) => A_ * x + C_ * y + E_, ey = (x, y) => B_ * x + D_ * y + F_;
const ox = (w, x, y) => { let s = 0; for (let k = 0; k < OSX; k++) if (w[k]) s += w[k] * (O[k * 6] * x + O[k * 6 + 2] * y + O[k * 6 + 4]); return s; };
const oy = (w, x, y) => { let s = 0; for (let k = 0; k < OSX; k++) if (w[k]) s += w[k] * (O[k * 6 + 1] * x + O[k * 6 + 3] * y + O[k * 6 + 5]); return s; };
const oa = w => { let s = 0; for (let k = 0; k < OSX; k++) s += w[k] * OA[k]; return s; };
/** Os k : rotation a autour de (cx, cy), échelle, déplacement ; enchaîné après l'os parent p. */
function osser(k, p, a, cx, cy, tx, ty, sx = 1, sy = 1) {
  const c = cos(a), s = sin(a), m0 = c * sx, m1 = s * sx, m2 = -s * sy, m3 = c * sy, m4 = cx - (m0 * cx + m2 * cy) + tx, m5 = cy - (m1 * cx + m3 * cy) + ty, i = k * 6;
  if (p < 0) { O[i] = m0; O[i + 1] = m1; O[i + 2] = m2; O[i + 3] = m3; O[i + 4] = m4; O[i + 5] = m5; OA[k] = a; return; }
  const q = p * 6, a0 = O[q], a1 = O[q + 1], a2 = O[q + 2], a3 = O[q + 3], a4 = O[q + 4], a5 = O[q + 5];
  O[i] = a0 * m0 + a2 * m1; O[i + 1] = a1 * m0 + a3 * m1; O[i + 2] = a0 * m2 + a2 * m3; O[i + 3] = a1 * m2 + a3 * m3; O[i + 4] = a0 * m4 + a2 * m5 + a4; O[i + 5] = a1 * m4 + a3 * m5 + a5; OA[k] = OA[p] + a;
}
/** Image rigide : pivot en (x, y) du corps, tournée de a, agrandie de k ; miroir possible. */
function tampon(P, g, x, y, a, k = 1, kx = k) {
  const c = cos(a), s = sin(a), f = (u, v) => [x + (c * u * kx - s * v * k), y + (s * u * kx + c * v * k)], [ax, ay] = f(g.x0, g.y0), [bx, by] = f(g.x0 + g.l, g.y0), [cx, cy] = f(g.x0 + g.l, g.y0 + g.h), [dx, dy] = f(g.x0, g.y0 + g.h);
  P.quad(ex(ax, ay), ey(ax, ay), ex(bx, by), ey(bx, by), ex(cx, cy), ey(cx, cy), ex(dx, dy), ey(dx, dy), g.u0, g.v0, g.u1, g.v1);
}
/** Bande souple à travers 2 à 7 points du corps ; g.l donne la largeur. */
function lien(P, g, pts, n, k = 1) { const w = g.l / 2 * k * hypot(A_, B_); for (let i = 0; i < n; i++) { const x = pts[i * 2], y = pts[i * 2 + 1]; RB[i * 3] = ex(x, y); RB[i * 3 + 1] = ey(x, y); RB[i * 3 + 2] = w; } P.ruban(RB, n, g, A_ < 0); }
const LP = new Float32Array(16);
const LOIN = 0xc9a8b4; // la patte du fond est plus sombre et plus froide

/** T : {x, y (sol, à l'écran), s (échelle), pente, ombre:{x, y}|null, teinte, alpha, brume, eclair, force, lumiere} */
export function dessiner(P, page, M, a, T) {
  const S = T.s, f = abs(a.sens) < 0.12 ? 0.12 * (a.sens < 0 ? -1 : 1) : a.sens, { g, hanches } = M, tr = M.dos[2], co = M.dos[3], te = M.dos[4], cp = M.dos[1], resp = 1 + sin(a.t * 2.1) * 0.012, ec = a.ecrase;
  const ombre = !!T.ombre, H = M.sol; // le sol du dessin est à y = H
  if (ombre) { A_ = S * f; B_ = 0; C_ = -T.ombre.x * S; D_ = -T.ombre.y * T.pente * S; } else { A_ = S * f; B_ = 0; C_ = 0; D_ = S; }
  E_ = T.x + (ombre ? T.ombre.x * S * a.saut : 0); F_ = T.y - (ombre ? -T.ombre.y * T.pente * S * a.saut : S * a.saut);
  if (a.roul) { const c = cos(a.roul), s = sin(a.roul), X0 = 0, Y0 = -M.haut * 0.42, A = A_, B = B_, C = C_, D = D_; A_ = A * c + C * s; B_ = B * c + D * s; C_ = -A * s + C * c; D_ = -B * s + D * c; const lx = X0 - (c * X0 - s * Y0), ly = Y0 - (s * X0 + c * Y0) + M.haut * 0.14 * c; E_ += A * lx + C * ly; F_ += B * lx + D * ly; }
  const baisse = max(0, -a.py) * min(0.42 * M.L, M.garde * 0.95 + 0.03), leve = max(0, a.py) * 0.1, bx = a.px * 0.2 + a.elan * 0.4, by = -H + a.by + baisse - leve;
  // Au repos le dessin est en coordonnées du corps ; l'os 1 le pose à hauteur des pattes
  osser(1, -1, a.tang * M.raide, vers(tr[0], cp[0], a.py > 0 ? 0.8 : 0.3), tr[1] + 0.2, bx, by, 1 - ec * 0.4, (1 + ec * 0.6) * resp);
  osser(0, 1, -a.tang * 0.3 + a.bal * 0.6, cp[0], cp[1], 0, 0); osser(2, 1, a.cou - a.tang * 0.35, co[0], co[1], 0, 0); osser(3, 2, a.tete - a.tang * 0.4, te[0], te[1], a.px * 0.06, max(0, -a.py) * 0.02);
  if (T.reperes) { // pour l'éditeur : où est chaque pièce à l'écran, et à quel endroit du corps correspond un point de l'écran
    const ou = e => { const x = ox(e.w, e.x, e.y), y = oy(e.w, e.x, e.y); return [ex(x, y), ey(x, y)]; }, bas = [0, 1, 0, 0];
    T.reperes.pieces = M.corps.pieces.map((p, i) => { const h = hanches.find(h => h.p === p), [x, y] = ou(h ? { x: h.x, y: h.y + h.L * 0.55, w: bas } : M.anc(p.u ?? 6, p.v ?? 0)); return { i, x, y }; });
    T.reperes.dos = M.dos.map(([x, y, r], u) => { const [X, Y] = ou({ x, y, w: poids(u) }); return { x: X, y: Y, r: r * S }; });
    T.reperes.place = (X, Y) => { let q = null, b = 1e9; for (let u = -0.4; u <= 6.4; u += 0.1) for (let v = -1.1; v <= 1.1; v += 0.1) { const [x, y] = ou(M.anc(u, v)), d = hypot(x - X, y - Y); if (d < b) { b = d; q = { u, v, d }; } } return q; };
  }
  P.mode = 0; P.page = page; P.alpha = T.alpha ?? 1; P.brume = T.brume ?? 0; P.eclair = T.eclair ?? 0; P.forceEclair = T.force ?? 0; P.add = 0;
  const T1 = T.teinte ?? 0xffffff, T2 = mulTeinte(T1, LOIN), pas = a.ph, st = 0.6 - 0.16 * borne(a.v / (6 * (T.r ?? 1)), 0, 1), amp = a.foulee ? a.foulee * st / 2 / (T.r ?? 1) * borne(a.v * 1.4, 0, 1) : 0, plat = T.pente ?? 0.4;
  const teinter = t => { P.teinte = t; P.fixer(); };
  const jambe = (h, i, loin) => {
    const id = h.p.id, G = g[id]; if (!G) return;
    const dec = (loin ? 0.5 : 0) + (i % 2 ? 0.5 : 0), p = ((pas + dec) % 1 + 1) % 1, w = [0, 1, 0, 0], hx0 = h.x + (loin ? 0.13 : -0.03), hx = ox(w, hx0, h.y), hy = oy(w, hx0, h.y);
    let q, l = 0; if (p < st) q = 1 - 2 * p / st; else { const k = (p - st) / (1 - st); q = -cos(k * PI); l = sin(k * PI) * borne(a.v, 0, 1); }
    const cab = max(0, a.py - 0.45) * (hanches.length > 1 && h.p.u > 2.4 ? 1.5 : 0), rap = a.roul ? 1 : 0; // les pattes avant décollent quand on se dresse
    let fx = hx0 + bx * 0.35 + (a.dx * f >= 0 ? 1 : -1) * abs(a.dx) * amp * q + cab * 0.3, fy = -l * 0.24 * (0.6 + h.L * 0.5) + a.dy * amp * q * plat + (loin ? -0.075 : 0.035) - cab * 0.9 - max(0, a.saut - 0.1) * 0.12;
    if (rap) { fx = hx + (loin ? 0.12 : -0.05) + sin(a.t * 9 + i * 2 + (loin ? 1 : 0)) * 0.08; fy = hy + h.L * 0.92; }
    if (a.saut > 0.12) { fx += (h.p.u > 2.4 ? 0.25 : -0.22) * min(1, a.saut) * 0.8; }
    const dx = fx - hx, dy = fy - 0.13 - hy, d = hypot(dx, dy) || 0.01, D = h.L * 1.04, plie = min(sqrt(max(0, D * D - d * d)) * 0.5, D * 0.2), sg = h.p.u > 2.4 ? -1 : 1, mx = hx + dx * 0.5 + dy / d * plie * sg, my = hy + dy * 0.5 - dx / d * plie * sg;
    for (let n = 0; n <= 5; n++) { const k = n / 5, m = 1 - k; LP[n * 2] = m * m * hx + 2 * m * k * mx + k * k * (hx + dx); LP[n * 2 + 1] = m * m * hy + 2 * m * k * my + k * k * (hy + dy); }
    lien(P, G, LP, 6, h.p.k ?? 1); const pd = g[`pied-${h.p.pied ?? (id === 'grossespattes' ? 'griffe' : 'patte')}`];
    if (pd) tampon(P, pd, hx + dx, hy + dy + 0.02, l * 0.55 - (p >= st ? 0 : 0) + (rap ? -0.5 : 0) + cab * 0.5, max(0.74, h.p.k ?? 1) * (id === 'grossespattes' ? 1.22 : id === 'longuespattes' ? 0.86 : 1));
  };
  const bras = (p, loin) => {
    const e = M.anc(p.u ?? 3.2, p.v ?? 0.3), x0 = e.x + (loin ? 0.16 : 0), X = ox(e.w, x0, e.y), Y = oy(e.w, x0, e.y), haut = borne(a.py, -0.4, 1), agite = a.v > 0.5 ? sin(pas * TAU + (loin ? PI : 0)) * 0.32 : sin(a.t * 2 + (loin ? 1.4 : 0)) * 0.07, an = 1.05 + (p.a ?? 0) + (haut < 0 ? haut * 0.9 : p.s === 'pince' ? -haut * 0.5 : loin ? -haut * 1.45 : haut * 2.45) + agite + a.px * -0.35 + (loin ? -0.12 : 0), L = 0.52 * (p.k ?? 1), mx = X + cos(an + 0.45) * L * 0.55, my = Y + sin(an + 0.45) * L * 0.55, hx = mx + cos(an - 0.55) * L * 0.55, hy = my + sin(an - 0.55) * L * 0.55;
    if (g.aile) { const k = (p.k ?? 1) * 0.8, bat = a.saut > 0.1 || a.v > 3.5 ? sin(a.t * 26) * 0.5 : agite * 0.3, o = max(0, haut); if (loin && o > 0.25) tampon(P, g.aile, X, Y, 0.35 - o * 1.15 - bat, k); else tampon(P, g.aile, X, Y, PI - 0.62 + o * 1.35 + bat + a.px * 0.1, -k * (0.8 + o * 0.25), k * (0.86 + o * 0.2)); return; }
    LP.set([X, Y, (X + mx) / 2, (Y + my) / 2 + 0.02, mx, my, hx, hy]); lien(P, g.bras, LP, 4, p.k ?? 1); tampon(P, g.main, hx, hy, an - 0.6, p.k ?? 1);
  };
  const queue = p => {
    const e = M.anc(p.s === 'lezard' || !p.s ? 0.55 : p.u ?? 0.1, p.v ?? -0.25), X = ox(e.w, e.x, e.y), Y = oy(e.w, e.x, e.y), L = (p.k ?? 1) * (p.s === 'pompom' || p.s === 'pompon' ? 0.42 : 1.02); let an = PI + 0.42 + oa(e.w) + (p.a ?? 0), x = X, y = Y; LP[0] = X; LP[1] = Y;
    for (let i = 0; i < 5; i++) { an += a.q[i] * 0.42 + (p.c ?? 0.2) * 0.5; x += cos(an) * L / 5; y += sin(an) * L / 5; LP[i * 2 + 2] = x; LP[i * 2 + 3] = y; } lien(P, g.queue, LP, 6, (p.k ?? 1) * (p.s === 'pompon' ? 0.62 : 0.95));
  };
  const oreille = (p, loin) => { const e = M.anc(p.u ?? 4.75, p.v ?? -0.85), x0 = e.x + (loin ? 0.24 : 0) * (p.e ?? 1), y0 = e.y - (loin ? 0.03 : 0), X = ox(e.w, x0, y0), Y = oy(e.w, x0, y0), an = oa(e.w) + (p.a ?? -0.28) + (loin ? 0.22 : 0) + a.or * (loin ? 0.7 : 0.85) * -1 * -1 - (a.h[6] < 0 ? 0 : 0); tampon(P, g.oreille, X, Y, an + a.or * 0.35, p.k ?? 1); };
  const corne = (p, loin) => { const e = M.anc(p.u ?? 5.1, p.v ?? -0.85), x0 = e.x + (loin ? 0.2 : 0) * (p.e ?? 1), y0 = e.y - (loin ? 0.03 : 0), G = g[`corne-${p.s ?? 'courbes'}`]; tampon(P, G, ox(e.w, x0, y0), oy(e.w, x0, y0), oa(e.w) + (p.a ?? -0.1) + (loin ? 0.1 : 0), p.k ?? 1); };
  const pieces = M.corps.pieces, tous = (id, fn) => { for (const p of pieces) if (p.id === id && (!p.opt || a.acc === id)) fn(p); };

  teinter(T1); if (g.queue) tous('queue', queue); if (g['voile']) tous('voile', p => { const e = M.anc(p.u ?? 2, p.v ?? -0.8); tampon(P, g.voile, ox(e.w, e.x, e.y), oy(e.w, e.x, e.y), oa(e.w) - 0.7 - a.crete * 0.5, (p.k ?? 1) * (0.75 + a.crete * 0.3)); });
  if (g.pouet) tous('poison', p => { const e = M.anc(p.u ?? 0.2, p.v ?? -0.8); tampon(P, g.pouet, ox(e.w, e.x, e.y), oy(e.w, e.x, e.y), oa(e.w) + PI + 0.7 + sin(a.t * 3) * 0.06, p.k ?? 1); });
  teinter(T2); hanches.forEach((h, i) => jambe(h, i, true)); tous('bras', p => bras(p, true)); if (g.aile) tous('aile', p => bras(p, true)); if (g.oreille) tous('oreilles', p => oreille(p, true)); tous('cornes', p => corne(p, true));
  teinter(T1); if (g.plume) tous('plumes', p => { const e = M.anc(p.u ?? 4.9, p.v ?? -0.95), n = p.n ?? 3, X = ox(e.w, e.x, e.y), Y = oy(e.w, e.x, e.y), b = oa(e.w) + (p.a ?? -0.55); for (let i = 0; i < n; i++) { const k = i - (n - 1) / 2; tampon(P, g.plume, X + k * 0.045, Y, b + k * (0.2 + 0.36 * a.crete) + a.or * 0.18 + sin(a.t * 2.6 + i) * 0.03, (p.k ?? 1) * (0.62 - abs(k) * 0.07 + a.crete * 0.1)); } });
  // Corps : quadrillage déformé par les quatre os
  { const G = g.corps, { pts, W } = M; teinter(T1);
    if (P.place(IS.length)) {
      for (let k = 0; k < IS.length; k++) { const x = pts[k * 2], y = pts[k * 2 + 1]; let X = 0, Y = 0; for (let o = 0; o < OSX; o++) { const w = W[k * OSX + o]; if (w > 0.001) { const i = o * 6; X += w * (O[i] * x + O[i + 2] * y + O[i + 4]); Y += w * (O[i + 1] * x + O[i + 3] * y + O[i + 5]); } }
        const i = k % (NX + 1), j = floor(k / (NX + 1)); IS[k] = P.s(ex(X, Y), ey(X, Y), G.u0 + (G.u1 - G.u0) * i / NX, G.v0 + (G.v1 - G.v0) * j / NY); }
      for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) { const k = j * (NX + 1) + i; P.tri(IS[k], IS[k + 1], IS[k + NX + 2]); P.tri(IS[k], IS[k + NX + 2], IS[k + NX + 1]); }
    } }
  hanches.forEach((h, i) => jambe(h, i, false));
  if (!ombre) visage(P, page, M, a, T1, S * abs(f));
  else if (g.becHaut) tous('bec', p => { const e = M.anc(6, 0); tampon(P, g.becHaut, ox(e.w, e.x, e.y), oy(e.w, e.x, e.y), oa(e.w), 1); });
  P.mode = 0; P.page = page; teinter(T1);
  if (g.oreille) tous('oreilles', p => oreille(p, false)); tous('cornes', p => corne(p, false));
  for (const id of ['couronne', 'chapeauPaille', 'fleur']) if (g[id]) tous(id, p => { const e = M.anc(p.u ?? 5, p.v ?? -0.95); tampon(P, g[id], ox(e.w, e.x, e.y), oy(e.w, e.x, e.y), oa(e.w) + (p.a ?? 0), p.k ?? 1); });
  tous('bras', p => bras(p, false)); if (g.aile) tous('aile', p => bras(p, false));
  if (!ombre && g.ampoule) for (const id of ['electrique', 'lanterne']) tous(id, p => lampe(P, page, M, a, p, T1));
  P.raz();
}
function mulTeinte(a, b) { return (((a & 255) * (b & 255) / 255) | 0) | (((a >> 8 & 255) * (b >> 8 & 255) / 255) | 0) << 8 | (((a >> 16 & 255) * (b >> 16 & 255) / 255) | 0) << 16; }
export const LAMPES = []; // positions des lumières portées par les bêtes, relues par le décor chaque image
function lampe(P, page, M, a, p, T1) {
  const e = M.anc(p.u ?? 5.1, p.v ?? -0.95), X = ox(e.w, e.x, e.y), Y = oy(e.w, e.x, e.y), L = 0.62 * (p.k ?? 1); let an = -PI / 2 + oa(e.w) + (p.a ?? 0.2), x = X, y = Y; LP[0] = x; LP[1] = y;
  for (let i = 0; i < 4; i++) { an += 0.22 + a.or * 0.25 + a.q[i] * 0.1; x += cos(an) * L / 4; y += sin(an) * L / 4; LP[i * 2 + 2] = x; LP[i * 2 + 3] = y; }
  P.page = page; P.mode = 0; P.teinte = T1; P.fixer(); lien(P, M.g.tige, LP, 5, 0.62); tampon(P, M.g.ampoule, x, y, 0, 0.8 * (p.k ?? 1) * (1 + sin(a.t * 3) * 0.05)); LAMPES.push([ex(x, y), ey(x, y), hypot(A_, B_), M.corps.lueur ?? '#ffe45c']);
}

function visage(P, page, M, a, T1, S) {
  const { dos, g, corps } = M, t = dos[5], R = t[2], w = [0, 0, 0, 1], an = oa(w), peau = mulTeinte(rgb(corps.paupiere ?? ton(corps.motif === 'masque' ? corps.c2 : corps.c1, -0.12)), T1), encre = rgb(encreDe(corps)), iris = rgb(corps.iris ?? '#5b3f9a'), H = a.h, pieces = corps.pieces;
  const cl = a.tCligne < 0 ? 1 : 0, ph = max(H[0], cl), al = P.alpha, br = P.brume, ec = P.eclair, fe = P.forceEclair;
  const local = (x, y, r, kx, q0, q1) => { const c = cos(an), s = sin(an), f = (u, v) => [x + (c * u * kx - s * v) * r, y + (s * u * kx + c * v) * r], A = f(-1, -1), B = f(1, -1), C = f(1, 1), D = f(-1, 1); P.quad(ex(...A), ey(...A), ex(...B), ey(...B), ex(...C), ey(...C), ex(...D), ey(...D), q0 ?? -1, q1 ?? -1, 1, 1); };
  // Bouche (sous le bec ou sur le museau)
  const bec = pieces.find(p => p.id === 'bec'), trompe = pieces.find(p => p.id === 'trompe'), dents = pieces.find(p => p.id === 'crocs'), m = dos[6];
  if (bec) { const e = M.anc(6, 0), X = ox(e.w, e.x - 0.02, e.y + 0.02), Y = oy(e.w, e.x - 0.02, e.y + 0.02), o = max(a.bouche, H[5] * 0.8), k = R / (bec.s === 'poche' ? 0.42 : 0.6); P.mode = 0; P.page = page; P.teinte = T1; P.fixer(); tampon(P, g.becBas, X, Y + 0.03, an + 0.08 + o * 0.55, k); tampon(P, g.becHaut, X, Y, an - o * 0.24, k); }
  else if (!trompe || dents) { const x = m[0] - m[2] * (dents ? 0.02 : -0.08), y = m[1] + m[2] * (dents ? 0.36 : 0.4), X = ox(w, x, y), Y = oy(w, x, y); P.mode = 5; P.teinte = encre; P.eclair = 0; P.forceEclair = 0; P.params(max(a.bouche, H[5] * 0.75), borne(H[4], -1, 1), dents ? 1 : 0, 0.5); P.fixer(); local(X, Y, m[2] * (dents ? 0.92 : 0.66) * (corps.gueule ?? 1), 1); }
  if (trompe) { const e = M.anc(6, 0.1), X = ox(e.w, e.x - 0.05, e.y), Y = oy(e.w, e.x - 0.05, e.y); let q = an + 0.95 - max(0, a.py) * 1.2, x = X, y = Y; LP[0] = X; LP[1] = Y; for (let i = 0; i < 5; i++) { q += 0.12 - a.bouche * 0.5 - max(0, a.py) * 0.24 + sin(a.t * 2 - i) * 0.05; x += cos(q) * 0.15; y += sin(q) * 0.15; LP[i * 2 + 2] = x; LP[i * 2 + 3] = y; } P.mode = 0; P.page = page; P.teinte = T1; P.fixer(); lien(P, g.trompe, LP, 6, 0.74); }
  // Yeux : celui du fond d'abord
  for (const p of pieces) {
    const ty = p.id === 'petitsyeux' ? 0.36 : p.id === 'grandsyeux' ? 0.5 : p.id === 'tiges' ? 0.34 : 0; if (!ty) continue;
    const e = M.anc(p.u ?? 4.98, p.v ?? -0.16), r = ty * R * (p.k ?? 1);
    for (const loin of [true, false]) {
      let x = e.x + (loin ? r * 1.55 + R * 0.04 : 0), y = e.y - (loin ? r * 0.06 : 0);
      if (p.id === 'tiges') { const X = ox(w, x - 0.1, y - 0.1), Y = oy(w, x - 0.1, y - 0.1), L = 0.34 * (p.k ?? 1), q = an - PI / 2 + (loin ? 0.28 : -0.16) + a.or * 0.2 + sin(a.t * 2 + (loin ? 1 : 0)) * 0.05, X2 = X + cos(q) * L, Y2 = Y + sin(q) * L; LP.set([X, Y, (X + X2) / 2, (Y + Y2) / 2, X2, Y2]); P.mode = 0; P.page = page; P.teinte = T1; P.eclair = ec; P.forceEclair = fe; P.fixer(); lien(P, g.tige, LP, 3, 0.7); oeil(P, X2, Y2, r, loin); continue; }
      oeil(P, ox(w, x, y), oy(w, x, y), r, loin);
    }
  }
  function oeil(P, X, Y, r, loin) {
    P.mode = 1; P.teinte = peau; P.eclair = iris; P.forceEclair = 1; P.params(a.rx * 0.85, a.ry, ph * 2 - 1, H[1] * 2 - 1, H[2] * (loin ? 0.8 : 1), H[3], a.ko ? 1 : 0); P.fixer(); local(X, Y, r * (loin ? 0.9 : 1), loin ? 0.86 : 1);
    if (corps.sourcils && !a.ko) { const h = Y - r * (1.16 + H[7] * 0.3), q = an + H[8] * 0.55; P.mode = 3; P.teinte = encre; P.forceEclair = 0; P.fixer(); const c = cos(q), s = sin(q), f = (u, v) => [X + (c * u - s * v) * r, h + (s * u + c * v) * r], A = f(-0.72, -0.17), B = f(0.72, -0.17), C = f(0.72, 0.17), D = f(-0.72, 0.17); P.quad(ex(...A), ey(...A), ex(...B), ey(...B), ex(...C), ey(...C), ex(...D), ey(...D), -1, -1, 1, 1); }
  }
  if (g.lunettes) { const p = pieces.find(q => q.id === 'lunettes'), y = pieces.find(q => /yeux/.test(q.id)), e = M.anc(y?.u ?? 4.98, y?.v ?? -0.16); P.mode = 0; P.page = page; P.teinte = T1; P.forceEclair = 0; P.fixer(); tampon(P, g.lunettes, ox(w, e.x, e.y), oy(w, e.x, e.y), an, (p.k ?? 1) * R / 0.55); }
  P.alpha = al; P.brume = br; P.eclair = ec; P.forceEclair = fe;
}
