// Tout ce qui se voit : créatures, pièces, décor. Aucune image, tout est tracé par le code.
import { rayonForme, angleReel, cotes, estOeil } from './sim.js';

const TAU = Math.PI * 2;
const { sin, cos, max, min, abs, PI, round } = Math, borne = (v, a, b) => max(a, min(b, v));
export const ENCRE = '#1d2450';

const rvb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const memo = new Map();
export function melange(a, b, k) {
  const cle = a + b + k;
  let v = memo.get(cle);
  if (!v) {
    const A = rvb(a), B = rvb(b);
    v = '#' + A.map((x, i) => Math.round(x + (B[i] - x) * k).toString(16).padStart(2, '0')).join('');
    if (memo.size > 3000) memo.clear();
    memo.set(cle, v);
  }
  return v;
}

const tons = new Map();
/** Change une couleur comme un peintre : k > 0 vers la lumière (plus chaude), k < 0 vers l'ombre (plus froide), sans la griser. */
export function ton(hex, k) {
  const cle = hex + k.toFixed(2); let v = tons.get(cle); if (v) return v;
  const [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255), M = max(r, g, b), m = min(r, g, b), d = M - m; let l = (M + m) / 2, s = d ? d / (1 - abs(2 * l - 1)) : 0, h = d ? (M === r ? ((g - b) / d + 6) % 6 : M === g ? (b - r) / d + 2 : (r - g) / d + 4) * 60 : k > 0 ? 50 : 250;
  const but = k > 0 ? 50 : 262, ec = ((but - h + 540) % 360) - 180, q = abs(k); h = (h + borne(ec, -60, 60) * 0.34 * q + 360) % 360; s = min(1, k > 0 ? s * (1 + 0.1 * q) : s * (1 + 0.12 * q) + 0.07 * q); l = k > 0 ? l + (1 - l) * 0.72 * q : l * (1 - 0.62 * q);
  const c = (1 - abs(2 * l - 1)) * s, x = c * (1 - abs((h / 60) % 2 - 1)), o = l - c / 2, [R, G, B] = h < 60 ? [c, x, 0] : h < 120 ? [x, c, 0] : h < 180 ? [0, c, x] : h < 240 ? [0, x, c] : h < 300 ? [x, 0, c] : [c, 0, x];
  v = '#' + [R, G, B].map(n => round(borne(n + o, 0, 1) * 255).toString(16).padStart(2, '0')).join(''); if (tons.size > 2000) tons.clear(); tons.set(cle, v); return v;
}

export const encreDe = corps => corps.encre ?? melange(ton(melange(corps.c1, corps.c2, 0.6), -0.95), '#1a0f38', 0.55);

export const rond = (c, x, y, r) => { c.beginPath(); c.arc(x, y, max(0, r), 0, TAU); };
export const ovale = (c, x, y, a, b, rot = 0) => { c.beginPath(); c.ellipse(x, y, max(0, a), max(0, b), rot, 0, TAU); };
const chemin = f => { const p = new Path2D(); f(p); return p; };
/** Remplit une forme cernée : trait foncé, couleur ou dégradé, reflet facultatif. */
const plein = (c, p, encre, ep, fond) => { c.lineJoin = c.lineCap = 'round'; c.strokeStyle = encre; c.lineWidth = ep * 2; c.stroke(p); c.fillStyle = fond; c.fill(p); };
const travers = (c, h, ...tons) => { const g = c.createLinearGradient(0, -h, 0, h); tons.forEach((t, i) => g.addColorStop(i / (tons.length - 1), t)); return g; };
const boule = (c, x, y, r, coul, clair = 0.75, sombre = -0.6) => { const g = c.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.05, x, y, r * 1.05); g.addColorStop(0, ton(coul, clair)); g.addColorStop(0.45, coul); g.addColorStop(1, ton(coul, sombre)); return g; };

function contour(forme, r, t) {
  const N = 30, X = [], Y = [], p = new Path2D();
  for (let i = 0; i < N; i++) {
    const a = i / N * TAU, R = r * rayonForme(forme, a) * (1 + sin(a * 3 + t * 2.3) * 0.018 + sin(a * 2 - t * 3.1) * 0.02);
    X.push(cos(a) * R); Y.push(sin(a) * R);
  }
  p.moveTo((X[N - 1] + X[0]) / 2, (Y[N - 1] + Y[0]) / 2);
  for (let i = 0; i < N; i++) { const k = (i + 1) % N; p.quadraticCurveTo(X[i], Y[i], (X[i] + X[k]) / 2, (Y[i] + Y[k]) / 2); }
  p.closePath(); return p;
}

// Chaque pièce se dessine à partir du bord du corps, x vers l'extérieur
export const TRACE = {
  flagelle(c, r, t, o) {
    const N = 14, L = r * 1.4, G = [], D = [], M = [];
    for (let i = 0; i <= N; i++) { const k = i / N, x = -r * 0.14 + k * L, y = sin(t * 7 - i * 0.5) * r * 0.25 * k, w = r * 0.155 * (1 - k * 0.86) * (1 + 0.12 * sin(k * 9)); G.push([x, y - w]); D.unshift([x, y + w]); M.push([x, y - w * 0.35]); }
    const p = chemin(q => { [...G, ...D].forEach(([x, y], i) => (i ? q.lineTo(x, y) : q.moveTo(x, y))); q.closePath(); }), g = c.createLinearGradient(0, 0, L, 0); g.addColorStop(0, ton(o.c2, -0.15)); g.addColorStop(1, ton(o.c2, 0.45));
    plein(c, p, o.bord, o.ep, g); c.strokeStyle = ton(o.c2, 0.8); c.globalAlpha *= 0.6; c.lineWidth = r * 0.045; c.beginPath(); M.slice(1, -2).forEach(([x, y]) => c.lineTo(x, y)); c.stroke();
  },
  cils(c, r, t, o) {
    for (const passe of [0, 1]) for (let i = -2; i <= 2; i++) {
      const y = i * r * 0.18, x = -abs(i) * r * 0.045 - r * 0.08, l = r * (0.5 - abs(i) * 0.05), X = x + l, Y = y + i * 0.06 * r, w = r * 0.062, p = chemin(q => { q.moveTo(x, y - w); q.quadraticCurveTo(x + l * 0.55, y - w * 1.3, X, Y); q.quadraticCurveTo(x + l * 0.55, y + w * 1.3, x, y + w); q.closePath(); });
      if (!passe) { c.strokeStyle = o.bord; c.lineWidth = o.ep * 2; c.lineJoin = 'round'; c.stroke(p); } else { const g = c.createLinearGradient(x, 0, X, 0); g.addColorStop(0, ton(o.c2, -0.1)); g.addColorStop(1, ton(o.c2, 0.75)); c.fillStyle = g; c.fill(p); }
    }
  },
  propulseur(c, r, t, o) {
    const e = 1 + sin(t * 5) * 0.06, h = r * 0.28 * e, p = chemin(q => { q.moveTo(-r * 0.2, -r * 0.17); q.quadraticCurveTo(r * 0.2, -r * 0.13, r * 0.44, -h); q.lineTo(r * 0.44, h); q.quadraticCurveTo(r * 0.2, r * 0.13, -r * 0.2, r * 0.17); q.closePath(); });
    plein(c, p, o.bord, o.ep, travers(c, h, ton(o.c2, 0.65), o.c2, ton(o.c2, -0.65)));
    c.strokeStyle = ton(o.c2, -0.6); c.globalAlpha *= 0.55; c.lineWidth = r * 0.035; for (const x of [0.02, 0.15, 0.28]) { c.beginPath(); c.ellipse(r * x, 0, r * 0.04, r * (0.14 + x * 0.3), 0, -PI / 2, PI / 2); c.stroke(); } c.globalAlpha /= 0.55;
    ovale(c, r * 0.44, 0, r * 0.1, h); c.fillStyle = ton(o.c2, 0.3); c.fill(); c.strokeStyle = o.bord; c.lineWidth = o.ep; c.stroke(); ovale(c, r * 0.45, 0, r * 0.065, h * 0.72); c.fillStyle = o.bord; c.fill();
  },
  epine(c, r, t, o) {
    ovale(c, -r * 0.04, 0, r * 0.12, r * 0.23); c.fillStyle = ton(o.c1, -0.35); c.fill(); c.strokeStyle = o.bord; c.lineWidth = o.ep; c.stroke();
    const p = chemin(q => { q.moveTo(-r * 0.08, -r * 0.16); q.quadraticCurveTo(r * 0.2, -r * 0.12, r * 0.55, 0); q.quadraticCurveTo(r * 0.2, r * 0.12, -r * 0.08, r * 0.16); q.closePath(); });
    plein(c, p, '#5b3a45', o.ep * 0.9, travers(c, r * 0.16, '#fffaf0', '#ffe9c4', '#c98f6c'));
    c.strokeStyle = '#d9a479'; c.lineWidth = r * 0.03; for (const [x, h] of [[0.06, 0.12], [0.17, 0.09], [0.28, 0.06]]) { c.beginPath(); c.moveTo(r * x, -r * h); c.quadraticCurveTo(r * (x + 0.05), 0, r * x, r * h); c.stroke(); }
  },
  carapace(c, r, t, o) {
    const forme = k => chemin(q => { q.moveTo(-r * 0.34 * k, -r * 0.5 * k); q.quadraticCurveTo(r * 0.38 * k, -r * 0.44 * k, r * 0.36 * k, 0); q.quadraticCurveTo(r * 0.38 * k, r * 0.44 * k, -r * 0.34 * k, r * 0.5 * k); q.quadraticCurveTo(-r * 0.1 * k, 0, -r * 0.34 * k, -r * 0.5 * k); q.closePath(); });
    const g = c.createRadialGradient(-r * 0.05, -r * 0.2, r * 0.04, 0, 0, r * 0.6); g.addColorStop(0, '#ffe7c2'); g.addColorStop(0.4, '#eeb27a'); g.addColorStop(1, '#a35a43');
    plein(c, forme(0.94), '#4b2838', o.ep, g); c.lineCap = 'round';
    for (const [k, coul, a, w] of [[0.76, '#8a4a3c', 0.55, 0.04], [0.73, '#ffe9c9', 0.5, 0.022], [0.55, '#8a4a3c', 0.5, 0.036], [0.52, '#ffe9c9', 0.45, 0.02], [0.33, '#8a4a3c', 0.45, 0.03]]) { c.save(); c.globalAlpha *= a; c.strokeStyle = coul; c.lineWidth = r * w; c.beginPath(); c.moveTo(-r * 0.2 * k, -r * 0.46 * k); c.quadraticCurveTo(r * 0.38 * k, -r * 0.42 * k, r * 0.36 * k, 0); c.quadraticCurveTo(r * 0.38 * k, r * 0.42 * k, -r * 0.2 * k, r * 0.46 * k); c.stroke(); c.restore(); }
    ovale(c, r * 0.1, -r * 0.22, r * 0.05, r * 0.11, 0.3); c.fillStyle = 'rgba(255,255,255,.65)'; c.fill();
  },
  poison(c, r, t, o) {
    const p = 1 + sin(t * 4) * 0.07;
    for (const [x, y, k] of [[0.08, -0.18, 0.17], [0.1, 0.18, 0.16], [0.28, 0, 0.22]]) {
      const R = k * r * p; rond(c, x * r, y * r, R + o.ep); c.fillStyle = '#2f4a1c'; c.fill(); rond(c, x * r, y * r, R); c.fillStyle = boule(c, x * r, y * r, R, '#b4e34d', 0.8, -0.7); c.fill();
      ovale(c, (x - 0.06) * r, (y - 0.07) * r, R * 0.3, R * 0.2, -0.6); c.fillStyle = 'rgba(255,255,255,.85)'; c.fill(); rond(c, (x + 0.05) * r, (y + 0.05) * r, R * 0.13); c.fillStyle = '#f3ffc9'; c.fill();
    }
  },
  electrique(c, r, t, o) {
    const y = sin(t * 3) * r * 0.06, k = 0.5 + 0.5 * sin(t * 6), trait = q => { q.moveTo(-r * 0.1, 0); q.lineTo(r * 0.14, -r * 0.1); q.lineTo(r * 0.2, r * 0.08); q.lineTo(r * 0.44, y); };
    c.lineCap = c.lineJoin = 'round'; for (const [coul, w] of [['#4a3216', r * 0.09 + o.ep * 2], ['#ffc93f', r * 0.09], ['#fff0a0', r * 0.035]]) { c.strokeStyle = coul; c.lineWidth = w; c.beginPath(); trait(c); c.stroke(); }
    halo(c, r * 0.52, y, r * (0.5 + 0.16 * k), 0.55 + 0.3 * k); rond(c, r * 0.52, y, r * 0.15 + o.ep); c.fillStyle = '#4a3216'; c.fill(); rond(c, r * 0.52, y, r * 0.15); c.fillStyle = boule(c, r * 0.52, y, r * 0.15, '#ffe25a', 0.95, -0.3); c.fill();
  },
  ventouse(c, r, t, o) {
    const k = 1 + o.ouvre * 0.4 + sin(t * 3) * 0.03, x = r * 0.05;
    ovale(c, x, 0, r * 0.2 + o.ep, r * 0.3 * k + o.ep); c.fillStyle = '#6b1f42'; c.fill(); ovale(c, x, 0, r * 0.2, r * 0.3 * k); c.fillStyle = boule(c, x, 0, r * 0.32 * k, '#ff86a6', 0.75, -0.45); c.fill();
    ovale(c, x + r * 0.045, 0, r * 0.095 * (1 + o.ouvre * 0.4), r * 0.175 * k); c.fillStyle = '#5a1236'; c.fill(); if (o.ouvre > 0.2) { ovale(c, x + r * 0.02, 0, r * 0.05, r * 0.1 * k); c.fillStyle = '#e8507a'; c.fill(); }
    c.fillStyle = 'rgba(255,255,255,.85)'; ovale(c, x - r * 0.07, -r * 0.16 * k, r * 0.032, r * 0.07, 0.35); c.fill(); ovale(c, x - r * 0.075, r * 0.02, r * 0.018, r * 0.028); c.fill();
  },
  machoire(c, r, t, o) { // la moitié du haut ; l'autre est son reflet
    for (const [x, l] of [[0.1, 0.15], [0.22, 0.17], [0.33, 0.13]]) { const d = chemin(q => { q.moveTo((x - 0.055) * r, r * 0.03); q.quadraticCurveTo((x + 0.0) * r, -r * l * 0.6, (x + 0.035) * r, -r * l); q.quadraticCurveTo((x + 0.07) * r, -r * l * 0.4, (x + 0.075) * r, r * 0.02); q.closePath(); }); plein(c, d, o.bord, o.ep * 0.55, '#fffaf0'); }
    const m = chemin(q => { q.moveTo(-r * 0.06, r * 0.01); q.quadraticCurveTo(r * 0.24, -r * 0.03, r * 0.52, -r * 0.15); q.quadraticCurveTo(r * 0.4, r * 0.22, -r * 0.02, r * 0.23); q.closePath(); }), g = c.createLinearGradient(0, -r * 0.06, 0, r * 0.24); g.addColorStop(0, ton(o.c2, 0.45)); g.addColorStop(0.5, o.c2); g.addColorStop(1, ton(o.c2, -0.55));
    plein(c, m, o.bord, o.ep, g); c.strokeStyle = ton(o.c2, 0.85); c.globalAlpha *= 0.6; c.lineWidth = r * 0.03; c.beginPath(); c.moveTo(r * 0.06, r * 0.06); c.quadraticCurveTo(r * 0.24, r * 0.04, r * 0.4, -r * 0.05); c.stroke();
  },
  machoires(c, r, t, o) {
    const a = 0.16 + o.ouvre * 0.62 + sin(t * 2.5) * 0.04;
    ovale(c, -r * 0.02, 0, r * 0.15, r * 0.28); c.fillStyle = '#4a1030'; c.fill(); if (o.ouvre > 0.15) { ovale(c, r * 0.02, 0, r * 0.12, r * 0.1); c.fillStyle = '#e8507a'; c.fill(); }
    for (const s of [1, -1]) { c.save(); c.scale(1, s); c.translate(-r * 0.08, r * 0.14); c.rotate(a); tracer(c, 'machoire', r, t, o); c.restore(); }
  },
  trompe(c, r, t, o) {
    const y = sin(t * 2.6) * r * 0.1, L = r * (0.54 + o.ouvre * 0.15), w = r * 0.12, p = chemin(q => { q.moveTo(-r * 0.12, -w * 1.25); q.quadraticCurveTo(L * 0.5, -y - w * 0.95, L, y - w * 0.85); q.lineTo(L, y + w * 0.85); q.quadraticCurveTo(L * 0.5, -y + w * 0.95, -r * 0.12, w * 1.25); q.closePath(); });
    plein(c, p, '#6b2a30', o.ep, travers(c, w * 1.3, '#ffd3a3', '#ff9f68', '#c4594a')); c.strokeStyle = '#a8433d'; c.lineWidth = r * 0.028; c.save(); c.globalAlpha *= 0.6; for (const k of [0.15, 0.38, 0.6, 0.8]) { const x = L * k, q = -y * 2 * k * (1 - k) + y * k * k; c.beginPath(); c.moveTo(x, q - w * 0.95); c.quadraticCurveTo(x + r * 0.04, q, x, q + w * 0.95); c.stroke(); } c.restore();
    ovale(c, L, y, r * 0.09 + o.ep, r * 0.17 + o.ep); c.fillStyle = '#6b2a30'; c.fill(); ovale(c, L, y, r * 0.09, r * 0.17); c.fillStyle = '#ffb27a'; c.fill(); ovale(c, L + r * 0.02, y, r * 0.05, r * 0.105); c.fillStyle = '#4f1c22'; c.fill();
  },
};

function oeil(c, x, y, R, o) {
  // o.regard : direction du regard en local ; l'avant est +x, les paupières tombent de l'arrière
  const h = o.humeur, peau = melange(o.c1, o.c2, 0.12);
  rond(c, x, y, R * 1.1 + o.ep * 0.3); c.fillStyle = o.bord; c.fill();
  if (h === 'mal' || o.cligne) {
    rond(c, x, y, R); c.fillStyle = boule(c, x, y, R, peau, 0.4, -0.3); c.fill(); c.strokeStyle = o.bord; c.lineCap = c.lineJoin = 'round'; c.beginPath();
    if (h === 'mal') { c.lineWidth = R * 0.3; c.moveTo(x - R * 0.48, y - R * 0.45); c.lineTo(x + R * 0.36, y); c.lineTo(x - R * 0.48, y + R * 0.45); } else { c.lineWidth = R * 0.24; c.arc(x - R * 0.38, y, R * 0.66, -1.05, 1.05); }
    c.stroke(); return;
  }
  const i = o.iris, ir = R * (h === 'peur' ? 0.52 : h === 'content' ? 0.8 : 0.72), pup = ir * (h === 'peur' ? 0.5 : h === 'content' ? 0.74 : 0.64), k = R - ir * 0.98, px = x + o.regard.x * k, py = y + o.regard.y * k, lx = o.lum.x * ir, ly = o.lum.y * ir;
  poserImage(c, image('blanc', q => { const g = q.createRadialGradient(0, 0, 0.3, 0, 0, 1.02); g.addColorStop(0, '#ffffff'); g.addColorStop(0.6, '#f6f7ff'); g.addColorStop(1, '#aab4e4'); q.fillStyle = g; rond(q, 0, 0, 1); q.fill(); }, 96), x, y, R);
  poserImage(c, image(`iris${i}`, q => { rond(q, 0, 0, 1); q.fillStyle = ton(i, -0.85); q.fill(); const g = q.createRadialGradient(0, 0, 0.35, 0, 0, 0.94); g.addColorStop(0, ton(i, 0.5)); g.addColorStop(0.55, i); g.addColorStop(1, ton(i, -0.6)); rond(q, 0, 0, 0.93); q.fillStyle = g; q.fill(); q.strokeStyle = ton(i, 0.7); q.globalAlpha = 0.4; q.lineWidth = 0.04; for (let n = 0; n < 16; n++) { const a = n / 16 * TAU; q.beginPath(); q.moveTo(cos(a) * 0.6, sin(a) * 0.6); q.lineTo(cos(a) * 0.86, sin(a) * 0.86); q.stroke(); } }, 96), px, py, ir);
  rond(c, px, py, pup); c.fillStyle = '#140d2c'; c.fill(); c.fillStyle = '#fff'; rond(c, px + lx * 0.4, py + ly * 0.4, ir * 0.32); c.fill(); rond(c, px - lx * 0.42, py - ly * 0.42, ir * 0.14); c.fill();
  const s = y >= 0 ? 1 : -1, but = h === 'colere' ? 1.45 : h === 'peur' ? 0 : 0.62, penche = h === 'colere' ? s * 0.42 : 0; // paupière : un quartier du rond, penché quand il est fâché
  if (but) { c.beginPath(); c.arc(x, y, R * 1.03, PI - but + penche, PI + but + penche); c.closePath(); c.fillStyle = ton(peau, -0.12); c.fill(); c.strokeStyle = o.bord; c.lineWidth = R * 0.14; c.lineJoin = 'round'; c.stroke(); }
}

export const TAILLE_OEIL = { petitsyeux: 0.21, grandsyeux: 0.32, tiges: 0.2 };

function motif(c, corps, r) {
  const f = corps.forme, { c2 } = corps, sombre = ton(c2, -0.25), clair = ton(c2, 0.35);
  if (corps.motif === 'pois') {
    for (const [x, y, k] of [[-0.25, 0.42, 0.13], [-0.25, -0.42, 0.13], [-0.55, 0, 0.17], [-0.8, 0.33, 0.1], [-0.8, -0.33, 0.1], [0.02, 0.72, 0.09], [0.02, -0.72, 0.09], [-0.1, 0, 0.1], [-0.52, 0.62, 0.07], [-0.52, -0.62, 0.07]]) { c.globalAlpha = 0.5; c.fillStyle = sombre; ovale(c, x * r, y * r, k * r, k * r * 1.12); c.fill(); c.globalAlpha = 0.42; c.fillStyle = clair; ovale(c, (x - 0.012) * r, (y - 0.02) * r, k * r * 0.72, k * r * 0.8); c.fill(); }
  } else if (corps.motif === 'rayures') {
    c.lineCap = 'round'; for (const x of [-0.05, -0.42, -0.79]) for (const [d, w, coul, a] of [[0, 0.19, sombre, 0.5], [-0.015, 0.11, clair, 0.38]]) { c.globalAlpha = a; c.strokeStyle = coul; c.lineWidth = r * w; c.beginPath(); c.moveTo((x - 0.18 + d) * r, -r * 1.3); c.quadraticCurveTo((x + 0.2 + d) * r, 0, (x - 0.18 + d) * r, r * 1.3); c.stroke(); }
  } else if (corps.motif === 'taches') {
    for (const [x, y, a, b, q] of [[-0.6, 0.5, 0.36, 0.24, 0.5], [-0.35, -0.62, 0.32, 0.22, -0.3], [0.32, 0.8, 0.26, 0.2, 0], [-0.95, -0.22, 0.24, 0.3, 0]]) { c.globalAlpha = 0.42; c.fillStyle = sombre; ovale(c, x * r, y * r, a * r, b * r, q); c.fill(); c.globalAlpha = 0.36; c.fillStyle = clair; ovale(c, x * r - r * 0.02, y * r - r * 0.02, a * r * 0.74, b * r * 0.72, q); c.fill(); }
  } else if (corps.motif === 'masque') {
    c.globalAlpha = 0.62; const g = c.createRadialGradient(-r * f[4] * 0.95, 0, r * 0.2, -r * f[4] * 0.95, 0, r * 1.05); g.addColorStop(0, sombre); g.addColorStop(0.86, c2); g.addColorStop(0.9, clair); g.addColorStop(1, melange(corps.c1, c2, 0.2)); c.fillStyle = g; ovale(c, -r * f[4] * 0.95, 0, r * 0.85, r * 1.15); c.fill();
  }
  c.globalAlpha = 1;
}

/** Corps vu de haut : membrane translucide, noyau qui flotte, motif, bord plus sombre. */
function peindreCorps(c, corps, r, t) {
  const { c1, c2, forme: f } = corps, base = c.globalAlpha, P = contour(f, r, t), g = c.createRadialGradient(0, 0, r * 0.08, 0, 0, r * 1.28);
  g.addColorStop(0, ton(c1, 0.42)); g.addColorStop(0.42, ton(c1, 0.12)); g.addColorStop(0.74, c1); g.addColorStop(1, ton(melange(c1, c2, 0.35), -0.3));
  plein(c, P, encreDe(corps), r * 0.045, g); c.save(); c.clip(P);
  const bat = sin(t * 2.2) * 0.02, nx = r * (-0.34 + bat), ny = r * 0.05 * sin(t * 1.3);
  c.globalAlpha = base * 0.5; rond(c, nx, ny, r * 0.27); c.fillStyle = boule(c, nx, ny, r * 0.27, melange(c1, c2, 0.75), 0.5, -0.3); c.fill();
  c.fillStyle = '#ffffff'; c.strokeStyle = ton(c2, -0.2); c.lineWidth = r * 0.02; for (const [u, v, k] of [[-0.68, 0.26, 0.075], [-0.12, -0.38, 0.06], [-0.6, -0.36, 0.05], [0.0, 0.42, 0.05]]) { rond(c, (u + bat) * r, (v - bat) * r, k * r); c.globalAlpha = base * 0.3; c.fill(); c.globalAlpha = base * 0.35; c.stroke(); }
  c.globalAlpha = base; if (corps.motif !== 'uni') motif(c, corps, r);
  c.strokeStyle = ton(melange(c1, c2, 0.4), -0.6); for (const [l, a] of [[0.13, 0.26], [0.27, 0.16], [0.44, 0.11], [0.62, 0.07]]) { c.globalAlpha = base * a; c.lineWidth = r * l; c.stroke(P); }
  c.globalAlpha = base * 0.42; c.strokeStyle = ton(c1, 0.85); c.lineWidth = r * 0.055; const q = new Path2D(); q.addPath(P, new DOMMatrix([0.925, 0, 0, 0.925, 0, 0])); c.stroke(q); // liseré de la membrane
  c.restore(); c.globalAlpha = base;
}

// En jeu, corps et pièces sont peints une fois puis réutilisés : vingt bêtes à l'écran ne coûtent presque rien.
const REF = 110, corpsPeints = new WeakMap(), pieces = new Map(), RAIDES = new Set(['cils', 'propulseur', 'epine', 'carapace', 'poison', 'machoire']);
function imageCorps(corps) {
  const { c1, c2, motif: m, forme } = corps; let f = corpsPeints.get(corps);
  if (!f || f.c1 !== c1 || f.c2 !== c2 || f.m !== m || forme.some((v, i) => v !== f.forme[i])) { const b = max(...forme) * 1.07 + 0.06; corpsPeints.set(corps, f = { c1, c2, m, b, forme: [...forme], k: lutin(REF * 2 * b, q => { q.translate(REF * b, REF * b); peindreCorps(q, corps, REF, 1); }) }); }
  return f;
}
function tracer(c, id, r, t, o) {
  if (o.fin || !RAIDES.has(id)) return TRACE[id](c, r, t, o);
  const cle = id + o.c1 + o.c2; let k = pieces.get(cle);
  if (!k) { if (pieces.size > 140) pieces.clear(); pieces.set(cle, k = lutin(REF * 1.6, q => { q.translate(REF * 0.6, REF * 0.8); TRACE[id](q, REF, 1, { ...o, ep: REF * 0.045, ouvre: 0 }); })); }
  c.save(); if (id === 'cils') c.transform(1, sin(t * 9) * 0.22, 0, 1, 0, 0); else if (id === 'poison' || id === 'propulseur') { const e = 1 + sin(t * 4) * 0.05; c.scale(e, e); }
  c.drawImage(k, -r * 0.6, -r * 0.8, r * 1.6, r * 1.6); c.restore();
}

/** o : {dir, humeur, regard (direction dans le monde), ouvre, cligne, flash, efface, fin (sans images toutes prêtes : pour l'éditeur)} */
export function dessinerBete(c, corps, x, y, r, t, o = {}) {
  const dir = o.dir ?? 0, bord = encreDe(corps), f = corps.forme, { c1, c2 } = corps, base = c.globalAlpha;
  const local = (vx, vy) => ({ x: vx * cos(dir) + vy * sin(dir), y: -vx * sin(dir) + vy * cos(dir) });
  const n = o.regard ? Math.hypot(o.regard.x, o.regard.y) || 1 : 1;
  const e = {
    c1, c2, bord, ep: r * 0.045, ouvre: o.ouvre ?? 0, humeur: o.humeur, cligne: o.cligne, iris: irisDe(corps), fin: o.fin,
    regard: o.regard ? local(o.regard.x / n * min(1, n), o.regard.y / n * min(1, n)) : { x: 0.5, y: 0 },
    lum: local(-0.6, -0.8),
  }, lum = e.lum;
  c.save();
  c.translate(x, y); tacheClaire(c, noir, r * 0.2, r * 0.34, r * 1.45, 0.42); // l'ombre détache la bête du fond
  c.rotate(dir);
  if (o.etire) c.scale(1 + o.etire, 1 - o.etire * 0.6);

  const poser = (p, i) => {
    for (const s of cotes(p)) {
      const a = angleReel(p), R = r * rayonForme(f, a);
      c.save(); c.scale(1, s); c.translate(cos(a) * R, sin(a) * R); c.rotate(a);
      if (o.efface === i) c.globalAlpha = 0.3;
      tracer(c, p.id, r, t + i * 0.7, e);
      c.restore();
    }
  };
  const dessus = p => p.id === 'carapace' || p.id === 'ventouse';
  corps.pieces.forEach((p, i) => { if (!estOeil(p.id) && !dessus(p)) poser(p, i); });
  if (o.fin) peindreCorps(c, corps, r, t); else { const w = 1 + sin(t * 3.1) * 0.018, { k, b } = imageCorps(corps); c.save(); c.scale(w, 2 - w); c.drawImage(k, -r * b, -r * b, r * b * 2, r * b * 2); c.restore(); }
  // Volume : la lumière vient toujours du haut à gauche, même quand la bête tourne
  tacheClaire(c, noir, -lum.x * r * 0.42, -lum.y * r * 0.42 * f[2], r * 0.62, 0.3); halo(c, lum.x * r * 0.36, lum.y * r * 0.36 * f[2], r * 0.66, 0.42);
  for (const s of [1, -1]) { const a = 0.62, R = r * rayonForme(f, a) * 0.8, u = cos(a) * R + r * 0.1, v = s * sin(a) * R * 0.62; c.globalAlpha = base * 0.75; c.drawImage(rose, u - r * 0.17, v - r * 0.2, r * 0.34, r * 0.4); } // joues
  const u = lum.x * r * 0.62 * f[2], v = lum.y * r * 0.62 * f[2], a = Math.atan2(lum.y, lum.x) + PI / 2; c.fillStyle = '#fff'; c.globalAlpha = base * 0.72; ovale(c, u, v, r * 0.21, r * 0.09, a); c.fill(); ovale(c, u + cos(a) * r * 0.32 - lum.x * r * 0.03, v + sin(a) * r * 0.32 - lum.y * r * 0.03, r * 0.05, r * 0.045, a); c.fill(); c.globalAlpha = base;

  corps.pieces.forEach((p, i) => { if (dessus(p)) poser(p, i); });
  corps.pieces.forEach((p, i) => {
    if (!estOeil(p.id)) return;
    if (o.efface === i) c.globalAlpha = 0.3;
    for (const s of cotes(p)) {
      const a = angleReel(p) * s, R0 = r * rayonForme(f, a), k = TAILLE_OEIL[p.id] * r;
      let R = R0 * p.r;
      if (p.id === 'tiges') {
        const b = a + sin(t * 2 + s) * 0.06; R = R0 * 1.32; c.lineCap = 'round';
        for (const [coul, w] of [[bord, r * 0.13 + e.ep * 2], [c1, r * 0.13], [ton(c1, 0.6), r * 0.04]]) { c.strokeStyle = coul; c.lineWidth = w; c.beginPath(); c.moveTo(cos(a) * R0 * 0.8, sin(a) * R0 * 0.8); c.lineTo(cos(b) * R, sin(b) * R); c.stroke(); }
        oeil(c, cos(b) * R, sin(b) * R, k, e);
      } else oeil(c, cos(a) * R, sin(a) * R, k, e);
    }
    c.globalAlpha = base;
  });
  if (o.flash) { c.globalAlpha = o.flash * 0.7; c.fillStyle = '#fff'; c.fill(contour(f, r, t)); }
  c.restore();
}
/** Couleur des yeux : celle du corps, assez vive pour se voir sur le blanc. */
const irisDe = ({ c2 }) => { const [r, v, b] = [1, 3, 5].map(i => parseInt(c2.slice(i, i + 2), 16)); return max(r, v, b) - min(r, v, b) < 40 ? '#4f86e0' : ton(c2, (r * 0.3 + v * 0.6 + b * 0.1) / 255 < 0.35 ? 0.35 : -0.05); };

/** Où se trouve chaque pièce, dans le repère de l'écran (pour l'éditeur). */
export function reperes(corps, x, y, r, dir) {
  return corps.pieces.flatMap((p, i) => cotes(p).map(s => {
    const a = angleReel(p) * s, k = p.id === 'tiges' ? 1.32 : estOeil(p.id) ? p.r : p.id === 'flagelle' ? 1.5 : 1.15;
    const R = r * rayonForme(corps.forme, a) * k;
    return { i, x: x + cos(dir + a) * R, y: y + sin(dir + a) * R };
  }));
}

/** Petite image d'une pièce pour les cartes et les flèches. */
export function vignette(c, id, x, y, r, c1 = '#6fd6a8', c2 = '#2b8f8a', t = 0.4) {
  c.save(); c.translate(x, y);
  const e = { c1, c2, fin: true, bord: encreDe({ c1, c2 }), ep: r * 0.05, iris: irisDe({ c2 }), ouvre: 0.3, regard: { x: 0.2, y: 0 }, lum: { x: -0.6, y: -0.8 } };
  if (estOeil(id)) {
    const k = r * TAILLE_OEIL[id] * 1.5; c.lineCap = 'round';
    if (id === 'tiges') for (const [coul, w] of [[e.bord, r * 0.22], [c1, r * 0.13]]) { c.strokeStyle = coul; c.lineWidth = w; c.beginPath(); c.moveTo(-r * 0.35, r * 0.6); c.lineTo(-r * 0.32, -r * 0.1); c.moveTo(r * 0.35, r * 0.6); c.lineTo(r * 0.32, -r * 0.1); c.stroke(); }
    c.rotate(-PI / 2); e.lum = { x: 0.8, y: -0.6 }; oeil(c, r * 0.05, -r * 0.42, k, e); oeil(c, r * 0.05, r * 0.42, k, e);
  } else { c.rotate(-PI / 2); c.translate(-r * (id === 'flagelle' ? 0.6 : 0.12), 0); TRACE[id](c, r * (id === 'flagelle' ? 0.95 : 1.35), t, e); }
  c.restore();
}

// ───────────── Aliments, œufs, jardin ─────────────

const lutin = (n, peindre) => { const k = document.createElement('canvas'); k.width = k.height = n; peindre(k.getContext('2d'), n); return k; };
const tacheDouce = (rvb, milieu = 0.45) => lutin(128, (c, n) => { const g = c.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2); g.addColorStop(0, `rgba(${rvb},1)`); g.addColorStop(0.45, `rgba(${rvb},${milieu})`); g.addColorStop(1, `rgba(${rvb},0)`); c.fillStyle = g; c.fillRect(0, 0, n, n); });
const flou = tacheDouce('255,255,255'), noir = tacheDouce('10,6,40', 0.62), rose = tacheDouce('255,96,130'), vert = tacheDouce('190,240,90', 0.55), dore = tacheDouce('255,214,110');
const tacheClaire = (c, k, x, y, r, alpha) => { const a = c.globalAlpha; c.globalAlpha = a * alpha; c.drawImage(k, x - r, y - r, r * 2, r * 2); c.globalAlpha = a; };
export const halo = (c, x, y, r, alpha) => tacheClaire(c, flou, x, y, r, alpha);

// Images peintes une seule fois, à la première utilisation. Rayon 1 au centre d'une toile de 2,6 de côté.
const images = {};
const image = (cle, peindre, n = 200) => images[cle] ??= lutin(n, c => { c.translate(n / 2, n / 2); c.scale(n / 2.6, n / 2.6); c.lineJoin = c.lineCap = 'round'; peindre(c); });
const poserImage = (c, k, x, y, r, a = 0, alpha = 1) => { const m = c.globalAlpha; c.save(); c.translate(x, y); if (a) c.rotate(a); c.globalAlpha = m * alpha; c.drawImage(k, -r * 1.3, -r * 1.3, r * 2.6, r * 2.6); c.restore(); };

export const des = (i, j, k) => { const v = sin(i * 127.1 + j * 311.7 + k * 74.7) * 43758.5453; return v - Math.floor(v); };

/** Une feuille peinte : de l'origine vers +x, longueur l, largeur w. */
function feuillePeinte(c, l, w, coul, encre, ep = 0.05, dents = 0) {
  const p = chemin(q => { q.moveTo(0, 0); for (const s of [-1, 1]) { const N = 14; for (let i = 0; i <= N; i++) { const k = s < 0 ? i / N : 1 - i / N; q.lineTo(l * k, s * w * sin(PI * k ** 0.8) * (1 + (dents ? dents * abs(sin(k * 19)) : 0))); } } q.closePath(); });
  const g = c.createLinearGradient(0, -w, l * 0.25, w); g.addColorStop(0, ton(coul, 0.55)); g.addColorStop(0.5, coul); g.addColorStop(1, ton(coul, -0.6)); plein(c, p, encre, ep, g);
  c.save(); c.clip(p); c.strokeStyle = ton(coul, 0.75); c.globalAlpha = 0.7; c.lineWidth = w * 0.13; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(l * 0.5, -w * 0.12, l * 0.94, 0); c.stroke(); c.globalAlpha = 0.4; c.lineWidth = w * 0.07; for (let k = 0.2; k < 0.85; k += 0.14) for (const s of [-1, 1]) { c.beginPath(); c.moveTo(l * k, -w * 0.06); c.lineTo(l * (k + 0.13), s * w * 0.75); c.stroke(); } c.restore();
}
const ALGUES = [
  c => { for (let i = 0; i < 3; i++) { c.save(); c.rotate(i * TAU / 3 - 0.5); c.translate(0.06, 0); feuillePeinte(c, 1.02, 0.46, '#7fdc6a', '#1c5a46', 0.075); c.restore(); } },
  c => { for (const [a, l, w] of [[-2.5, 0.8, 0.26], [2.5, 0.8, 0.26], [-1.4, 0.92, 0.28], [1.4, 0.92, 0.28], [0, 1.12, 0.3]]) { c.save(); c.translate(-0.15, 0); c.rotate(a); feuillePeinte(c, l, w, '#95e06b', '#1f5f45', 0.07); c.restore(); } },
  c => { for (const [a, l, w] of [[-0.75, 1.1, 0.5], [0.75, 1.1, 0.5]]) { c.save(); c.translate(-0.5, 0); c.rotate(a); feuillePeinte(c, l, w, '#62d08a', '#17574f', 0.075); c.restore(); } },
];
const bourgeon = (c, r) => { rond(c, 0, 0, r + 0.05); c.fillStyle = '#1c5a46'; c.fill(); rond(c, 0, 0, r); c.fillStyle = boule(c, 0, 0, r, '#e6ff8f', 0.9, -0.35); c.fill(); c.fillStyle = 'rgba(255,255,255,.9)'; ovale(c, -r * 0.3, -r * 0.38, r * 0.26, r * 0.17, -0.5); c.fill(); };
export function dessinerAlgue(c, f, t) {
  const i = Math.floor(f.ph * 7.3) % 3, k = image(`algue${i}`, g => { ALGUES[i](g); bourgeon(g, 0.17); }, 128);
  tacheClaire(c, vert, f.x, f.y, f.r * 2.3, 0.34); poserImage(c, k, f.x, f.y, f.r * 1.12, sin(t * 1.3 + f.ph) * 0.35 + f.ph);
}

/** Grosse algue : elle se dégarnit à mesure qu'on la broute. */
const RANGS = [[9, 1.12, 0.25, '#2f9360'], [7, 0.86, 0.23, '#4fb968'], [5, 0.58, 0.19, '#93dd6a']];
export function dessinerGrosse(c, g, t, alpha = 1) {
  const r = g.r, k = g.reste / g.max, base = c.globalAlpha; c.save(); c.translate(g.x, g.y); c.globalAlpha = base * alpha;
  if (alpha === 1) c.drawImage(noir, -r * 1.25, -r * 1.1, r * 2.8, r * 2.8);
  RANGS.forEach(([n, l, w, coul], rang) => {
    const img = image(`feuille${rang}`, q => feuillePeinte(q, l, w, coul, '#144a41', 0.028, 0.14), 256);
    for (let i = 0; i < n; i++) {
      if (des(i, rang, 5) > 0.25 + k * 0.8) continue; // feuille déjà mangée
      poserImage(c, img, 0, 0, r * (0.94 + 0.08 * sin(t * 1.4 + i * 2)), i / n * TAU + rang * 0.5 + g.ph + sin(t * 1.1 + i + rang) * 0.07);
    }
  });
  tacheClaire(c, vert, 0, 0, r * 0.5, 0.5); poserImage(c, image('bourgeon', q => bourgeon(q, 0.8), 96), 0, 0, r * 0.19);
  c.restore();
}

/** Le tour du jardin : une couronne de coraux, dorés une fois conquis. */
const corail = (c, coul) => {
  for (const [dx, dy, coul2, plus] of [[0.03, 0.04, '#3a1540', 0.09], [0, 0, ton(coul, -0.2), 0], [-0.015, -0.02, ton(coul, 0.35), -0.07]]) { c.strokeStyle = coul2; for (let i = 0; i < 9; i++) { const a = i / 9 * TAU, l = 0.72 + 0.2 * des(i, 3, 1); c.lineWidth = 0.17 + plus; c.beginPath(); c.moveTo(dx, dy); c.lineTo(cos(a) * l + dx, sin(a) * l + dy); for (const s of [-1, 1]) { c.moveTo(cos(a) * l * 0.55 + dx, sin(a) * l * 0.55 + dy); c.lineTo(cos(a + s * 0.36) * l * 0.95 + dx, sin(a + s * 0.36) * l * 0.95 + dy); } c.stroke(); } }
  c.fillStyle = ton(coul, 0.85); for (let i = 0; i < 27; i++) { const a = i / 27 * TAU, l = i % 3 ? 0.84 : 0.8; rond(c, cos(a) * l, sin(a) * l, 0.045); c.fill(); }
};
export function dessinerJardin(c, J, t) {
  c.save(); c.translate(J.x, J.y);
  tacheClaire(c, J.conquis ? dore : vert, 0, 0, J.r * 1.7, 0.4);
  for (let i = 0; i < 20; i++) { const a = i / 20 * TAU, k = J.r * (0.085 + 0.022 * (i * 7 % 3)), coul = J.conquis ? '#ffc545' : ['#ff7fa6', '#ff9d5c', '#c77dff'][i % 3]; poserImage(c, image(`corail${coul}`, q => corail(q, coul), 128), cos(a) * J.r * (1.13 + 0.05 * sin(i * 5)), sin(a) * J.r * (1.13 + 0.05 * sin(i * 5)) + sin(t * 1.5 + i) * J.r * 0.006, k * 1.25, i + sin(t + i) * 0.05); }
  c.restore();
}

export function dessinerViande(c, f, t) {
  const i = Math.floor(f.ph * 7.3) % 2, k = image(`viande${i}`, g => {
    const p = i ? chemin(q => { q.moveTo(-0.95, 0.05); q.bezierCurveTo(-1, -0.72, -0.2, -0.86, 0.3, -0.68); q.bezierCurveTo(1.02, -0.5, 1.1, 0.2, 0.7, 0.55); q.bezierCurveTo(0.25, 0.86, -0.85, 0.85, -0.95, 0.05); q.closePath(); }) : chemin(q => { q.moveTo(-0.8, -0.35); q.bezierCurveTo(-0.45, -0.95, 0.5, -0.8, 0.85, -0.3); q.bezierCurveTo(1.15, 0.2, 0.5, 0.85, -0.05, 0.72); q.bezierCurveTo(-0.7, 0.62, -1.15, 0.2, -0.8, -0.35); q.closePath(); });
    plein(g, p, '#6b1533', 0.085, '#ffe1cf'); g.save(); g.clip(p); g.save(); g.scale(0.84, 0.82); g.fillStyle = boule(g, 0, 0, 1.05, '#ff6f73', 0.45, -0.45); g.fill(p); g.restore();
    g.strokeStyle = '#ffd2c4'; g.globalAlpha = 0.85; g.lineWidth = 0.075; for (const [a, b, u, v] of [[-0.5, -0.1, 0.1, -0.35], [-0.35, 0.35, 0.3, 0.1], [0.2, 0.4, 0.6, 0.0]]) { g.beginPath(); g.moveTo(a, b); g.quadraticCurveTo((a + u) / 2 + 0.05, (b + v) / 2 - 0.18, u, v); g.stroke(); } g.restore();
    g.fillStyle = 'rgba(255,255,255,.75)'; ovale(g, -0.32, -0.42, 0.24, 0.1, -0.35); g.fill();
  }, 128);
  tacheClaire(c, rose, f.x, f.y, f.r * 2.2, 0.3); poserImage(c, k, f.x, f.y + sin(t * 2 + f.ph) * f.r * 0.15, f.r * 1.15, f.ph + sin(t + f.ph) * 0.3);
}

/** Carcasse : la viande s'en va morceau par morceau, les côtes restent. */
export function dessinerCarcasse(c, k, t) {
  const plein1 = k.reste / k.max, a = k.ph + sin(t * 0.5 + k.ph) * 0.12, r = k.r * 1.1;
  const chair = image('chair', q => { const p = chemin(z => { for (let i = 0; i <= 40; i++) { const b = i / 40 * TAU, R = 0.92 + 0.09 * sin(b * 3 + 1) + 0.05 * sin(b * 7); z.lineTo(cos(b) * R, sin(b) * R * 0.72); } z.closePath(); }); plein(q, p, '#6b1533', 0.06, boule(q, 0, 0, 1.05, '#f2606a', 0.45, -0.5)); q.save(); q.clip(p); q.strokeStyle = '#ffc9bd'; q.globalAlpha = 0.6; q.lineWidth = 0.05; for (let i = 0; i < 6; i++) { const x = -0.7 + i * 0.27; q.beginPath(); q.moveTo(x, -0.6); q.quadraticCurveTo(x + 0.22, 0, x - 0.04, 0.6); q.stroke(); } q.restore(); q.fillStyle = 'rgba(255,255,255,.5)'; ovale(q, -0.35, -0.4, 0.26, 0.08, -0.3); q.fill(); });
  const os = image('cotes', q => { for (const [coul, w] of [['#5a3a4c', 0.17], ['#fff3dd', 0.1]]) { q.strokeStyle = coul; q.lineWidth = w; q.beginPath(); q.moveTo(-0.95, 0.02); q.quadraticCurveTo(0, -0.1, 0.85, 0.02); for (let i = 0; i < 5; i++) { const x = -0.62 + i * 0.3, h = 0.5 - abs(i - 1.6) * 0.07; for (const s of [-1, 1]) { q.moveTo(x, -0.03); q.quadraticCurveTo(x + 0.2, s * h * 0.6, x + 0.02, s * h); } } q.stroke(); } rond(q, 1, 0.02, 0.17); q.fillStyle = '#5a3a4c'; q.fill(); rond(q, 1, 0.02, 0.125); q.fillStyle = '#fff3dd'; q.fill(); });
  c.drawImage(noir, k.x - r * 1.2, k.y - r, r * 2.6, r * 2.4); tacheClaire(c, rose, k.x, k.y, r * 2, 0.35 * plein1);
  poserImage(c, chair, k.x, k.y, r * (0.35 + 0.65 * plein1), a); poserImage(c, os, k.x, k.y, r * 0.86, a, 0.35 + 0.65 * (1 - plein1));
}

export function dessinerCoquille(c, x, y, r, t) {
  c.save(); c.translate(x, y); tacheClaire(c, dore, 0, 0, r * (3.4 + sin(t * 3) * 0.4), 0.75);
  c.save(); c.rotate(t * 0.35); c.fillStyle = '#fff2b8'; for (let i = 0; i < 8; i++) { c.rotate(TAU / 8); c.globalAlpha = 0.2 + 0.08 * (i % 2); c.beginPath(); c.moveTo(0, 0); c.lineTo(r * (2.3 + 0.5 * (i % 2)), -r * 0.24); c.lineTo(r * (2.3 + 0.5 * (i % 2)), r * 0.24); c.fill(); } c.restore();
  poserImage(c, image('coquille', q => {
    const p = chemin(z => { z.moveTo(-0.3, 0.78); for (let n = 0; n <= 6; n++) { const a = PI + n * PI / 6, b = a - PI / 12; if (n) z.quadraticCurveTo(cos(b) * 1.24, sin(b) * 1.2 + 0.1, cos(a) * 1.0, sin(a) * 0.98 + 0.1); else z.quadraticCurveTo(-0.95, 0.6, -1, 0.1); } z.quadraticCurveTo(0.95, 0.6, 0.3, 0.78); z.closePath(); });
    const g = q.createRadialGradient(0, 0.8, 0.1, 0, 0.5, 1.6); g.addColorStop(0, '#ff9f6b'); g.addColorStop(0.45, '#ffcf5a'); g.addColorStop(0.8, '#fff0b0'); g.addColorStop(1, '#ffb347'); plein(q, p, '#7a3d1c', 0.08, g); q.save(); q.clip(p);
    for (let n = 0; n <= 6; n++) { const a = PI + (n + 0) * PI / 6; for (const [d, coul, w, al] of [[0.02, '#c26a2a', 0.07, 0.6], [-0.03, '#fffbe0', 0.04, 0.75]]) { q.globalAlpha = al; q.strokeStyle = coul; q.lineWidth = w; q.beginPath(); q.moveTo(cos(a) * 0.14 + d, 0.72); q.quadraticCurveTo(cos(a) * 0.6 + d, 0.2 + sin(a) * 0.35, cos(a) * 1.02 + d, sin(a) * 1.0 + 0.1); q.stroke(); } } q.restore();
    q.globalAlpha = 1; rond(q, 0, 0.62, 0.23); q.fillStyle = '#7a3d1c'; q.fill(); rond(q, 0, 0.62, 0.18); q.fillStyle = boule(q, 0, 0.62, 0.18, '#f6f0ff', 1, -0.3); q.fill();
  }, 200), 0, 0, r, sin(t * 1.5) * 0.2);
  c.restore();
}

/** Là où l'espèce s'est reproduite la dernière fois. */
export function dessinerOeufs(c, x, y, U, c1, t) {
  c.save(); c.translate(x, y); halo(c, 0, 0, U * 2.6, 0.24);
  for (const [ex, ey] of [[0, -0.42], [-0.52, 0.2], [0.52, 0.25]]) {
    c.save(); c.translate(ex * U, ey * U); const q = 1 + sin(t * 2 + ex * 9) * 0.05; c.scale(U * 0.44 * q, U * 0.54 / q); const p = chemin(z => { z.moveTo(0, -1); z.bezierCurveTo(0.62, -1, 1, -0.05, 1, 0.3); z.bezierCurveTo(1, 0.78, 0.55, 1, 0, 1); z.bezierCurveTo(-0.55, 1, -1, 0.78, -1, 0.3); z.bezierCurveTo(-1, -0.05, -0.62, -1, 0, -1); z.closePath(); });
    plein(c, p, melange(c1, ENCRE, 0.7), 0.1, boule(c, 0, 0.1, 1.05, melange(c1, '#ffffff', 0.6), 0.9, -0.4)); c.fillStyle = c1; c.globalAlpha = 0.8; for (const [u, v, k] of [[0.3, 0.2, 0.22], [-0.36, -0.12, 0.16], [-0.1, 0.62, 0.15], [0.12, -0.5, 0.11]]) { rond(c, u, v, k); c.fill(); } c.globalAlpha = 0.85; c.fillStyle = '#fff'; ovale(c, -0.38, -0.5, 0.2, 0.13, -0.7); c.fill(); c.restore();
  }
  c.restore();
}

export function dessinerNuage(c, n, t) {
  const k = min(1, n.t); for (let i = 0; i < 7; i++) { const a = i * TAU / 6 + t * 0.4, d = i === 6 ? 0 : 0.5; tacheClaire(c, vert, n.x + cos(a) * n.r * d, n.y + sin(a) * n.r * d, n.r * (0.78 + 0.1 * sin(t * 3 + i)), 0.62 * k); }
}

/** Bulle ou goutte brillante. */
export function dessinerGoutte(c, x, y, r, coul) { rond(c, x, y, r); c.fillStyle = coul; c.fill(); if (r > 2) { const a = c.globalAlpha; c.globalAlpha = a * 0.75; c.fillStyle = '#fff'; ovale(c, x - r * 0.32, y - r * 0.36, r * 0.26, r * 0.18, -0.6); c.fill(); c.globalAlpha = a; } }

/** Silhouettes géantes et floues : les prochains voisins de palier passent au-dessous. */
export function dessinerGeants(c, L, H, especes, cam, t) {
  especes.forEach((corps, i) => {
    const k = images[`geant${corps.c1}${corps.motif}`] ??= lutin(96, q => { dessinerBete(q, corps, 48, 48, 25, i, { regard: { x: 1, y: 0 } }); q.globalCompositeOperation = 'source-atop'; q.globalAlpha = 0.72; q.fillStyle = '#1a2a7a'; q.fillRect(0, 0, 96, 96); });
    const T = L + H * 1.6, v = i % 2 ? -1 : 1, x = ((i * 0.41 * T + t * (13 + i * 4) * v - cam.x * 0.5) % T + T) % T - H * 0.8, h = H * 1.7, y = ((des(i, 4, 4) * h + sin(t * 0.13 + i * 2) * H * 0.2 - cam.y * 0.5) % h + h) % h - H * 0.35, s = H * (0.85 + 0.35 * des(i, 2, 7));
    c.save(); c.translate(x, y); c.rotate(sin(t * 0.21 + i) * 0.22 + (v < 0 ? PI : 0)); c.globalAlpha = 0.3; c.drawImage(k, -s / 2, -s / 2, s, s); c.restore();
  });
}
