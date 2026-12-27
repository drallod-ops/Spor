// Tout ce qui se voit : créatures, pièces, décor. Aucune image, tout est tracé par le code.
import { rayonForme, angleReel, cotes, estOeil } from './sim.js';

const TAU = Math.PI * 2;
const { sin, cos, max, min, abs, PI } = Math;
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

export const rond = (c, x, y, r) => { c.beginPath(); c.arc(x, y, max(0, r), 0, TAU); };
export const ovale = (c, x, y, a, b, rot = 0) => { c.beginPath(); c.ellipse(x, y, max(0, a), max(0, b), rot, 0, TAU); };

export function contour(c, forme, r, t, mou) {
  const N = 30, X = [], Y = [];
  for (let i = 0; i < N; i++) {
    const a = i / N * TAU, R = r * rayonForme(forme, a) * (1 + mou * (sin(a * 3 + t * 2.3) * 0.018 + sin(a * 2 - t * 3.1) * 0.02));
    X.push(cos(a) * R); Y.push(sin(a) * R);
  }
  c.beginPath();
  c.moveTo((X[N - 1] + X[0]) / 2, (Y[N - 1] + Y[0]) / 2);
  for (let i = 0; i < N; i++) { const k = (i + 1) % N; c.quadraticCurveTo(X[i], Y[i], (X[i] + X[k]) / 2, (Y[i] + Y[k]) / 2); }
  c.closePath();
}

// Trait cerné : une passe foncée large, une passe colorée dessus
export function cerne(c, couleur, l, bord, tracer) {
  c.lineCap = c.lineJoin = 'round';
  c.beginPath(); tracer();
  c.strokeStyle = bord; c.lineWidth = l * 1.0 + l * 0.55; c.stroke();
  c.strokeStyle = couleur; c.lineWidth = l; c.stroke();
}

// Chaque pièce se dessine à partir du bord du corps, x vers l'extérieur
export const TRACE = {
  flagelle(c, r, t, o) {
    const N = 11, L = r * 1.35, y = i => sin(t * 7 - i * 0.62) * r * 0.24 * (i / N);
    for (const [coul, plus] of [[o.bord, r * 0.09], [o.c2, 0]]) {
      c.strokeStyle = coul; c.lineCap = 'round';
      for (let i = 0; i < N; i++) {
        c.lineWidth = r * 0.27 * (1 - i / N * 0.72) + plus;
        c.beginPath(); c.moveTo(-r * 0.12 + i * L / N, y(i)); c.lineTo(-r * 0.12 + (i + 1) * L / N, y(i + 1)); c.stroke();
      }
    }
  },
  cils(c, r, t, o) {
    for (let i = -2; i <= 2; i++) {
      const b = sin(t * 9 + i * 0.8) * 0.4, y = i * r * 0.17, x = -abs(i) * r * 0.04 - r * 0.06;
      cerne(c, o.c2, r * 0.08, o.bord, () => { c.moveTo(x, y); c.quadraticCurveTo(x + r * 0.24, y, x + r * 0.4, y + b * r * 0.35); });
    }
  },
  propulseur(c, r, t, o) {
    const p = 1 + sin(t * 5) * 0.06;
    c.beginPath(); c.moveTo(-r * 0.2, -r * 0.17); c.quadraticCurveTo(r * 0.2, -r * 0.12, r * 0.42, -r * 0.26 * p);
    c.lineTo(r * 0.42, r * 0.26 * p); c.quadraticCurveTo(r * 0.2, r * 0.12, -r * 0.2, r * 0.17); c.closePath();
    c.fillStyle = o.c2; c.fill(); c.strokeStyle = o.bord; c.lineWidth = r * 0.07; c.lineJoin = 'round'; c.stroke();
    ovale(c, r * 0.42, 0, r * 0.09, r * 0.26 * p); c.fillStyle = o.bord; c.fill();
  },
  epine(c, r) {
    c.beginPath(); c.moveTo(-r * 0.12, -r * 0.17); c.quadraticCurveTo(r * 0.2, -r * 0.1, r * 0.5, 0); c.quadraticCurveTo(r * 0.2, r * 0.1, -r * 0.12, r * 0.17); c.closePath();
    c.fillStyle = '#fff3d6'; c.fill(); c.strokeStyle = '#8a6a55'; c.lineWidth = r * 0.06; c.lineJoin = 'round'; c.stroke();
    c.strokeStyle = '#eec38f'; c.lineWidth = r * 0.05; c.beginPath(); c.moveTo(r * 0.12, -r * 0.08); c.lineTo(r * 0.12, r * 0.08); c.stroke();
  },
  carapace(c, r, t, o) {
    const g = (k, coul) => {
      c.beginPath(); c.moveTo(-r * 0.32 * k, -r * 0.48 * k); c.quadraticCurveTo(r * 0.36 * k, -r * 0.42 * k, r * 0.34 * k, 0);
      c.quadraticCurveTo(r * 0.36 * k, r * 0.42 * k, -r * 0.32 * k, r * 0.48 * k); c.quadraticCurveTo(-r * 0.08 * k, 0, -r * 0.32 * k, -r * 0.48 * k); c.closePath();
      c.fillStyle = coul; c.fill();
    };
    g(1.0, '#6a4a3a'); g(0.88, '#e8b27c'); 
    c.strokeStyle = '#c0814f'; c.lineWidth = r * 0.05; c.lineCap = 'round';
    for (const y of [-0.2, 0, 0.2]) { c.beginPath(); c.moveTo(-r * 0.02, y * r * 0.9); c.lineTo(r * 0.2, y * r * 1.1); c.stroke(); }
  },
  poison(c, r, t, o) {
    const p = 1 + sin(t * 4) * 0.07;
    for (const [x, y, k] of [[0.1, -0.16, 0.17], [0.12, 0.16, 0.16], [0.28, 0, 0.21]]) {
      rond(c, x * r, y * r, k * r * p); c.fillStyle = '#b4e34d'; c.fill(); c.strokeStyle = '#4f7a1d'; c.lineWidth = r * 0.055; c.stroke();
      rond(c, (x - 0.05) * r, (y - 0.06) * r, k * r * 0.28); c.fillStyle = '#f1ffc4'; c.fill();
    }
  },
  electrique(c, r, t, o) {
    const y = sin(t * 3) * r * 0.06;
    cerne(c, '#ffe45c', r * 0.09, '#6b5312', () => { c.moveTo(-r * 0.1, 0); c.lineTo(r * 0.14, -r * 0.1); c.lineTo(r * 0.2, r * 0.08); c.lineTo(r * 0.44, y); });
    const k = 0.5 + 0.5 * sin(t * 6);
    rond(c, r * 0.5, y, r * (0.22 + 0.05 * k)); c.fillStyle = 'rgba(255,240,130,.35)'; c.fill();
    rond(c, r * 0.5, y, r * 0.13); c.fillStyle = '#fff6b0'; c.fill(); c.strokeStyle = '#6b5312'; c.lineWidth = r * 0.05; c.stroke();
  },
  ventouse(c, r, t, o) {
    const k = 1 + o.ouvre * 0.35 + sin(t * 3) * 0.03;
    ovale(c, r * 0.04, 0, r * 0.2, r * 0.3 * k); c.fillStyle = '#ff9db5'; c.fill(); c.strokeStyle = '#a83d63'; c.lineWidth = r * 0.06; c.stroke();
    ovale(c, r * 0.09, 0, r * 0.09, r * 0.17 * k); c.fillStyle = '#6b1f42'; c.fill();
    ovale(c, r * 0.0, -r * 0.17 * k, r * 0.05, r * 0.05); c.fillStyle = 'rgba(255,255,255,.7)'; c.fill();
  },
  machoires(c, r, t, o) {
    const a = 0.18 + o.ouvre * 0.6 + sin(t * 2.5) * 0.04;
    ovale(c, -r * 0.02, 0, r * 0.13, r * 0.26); c.fillStyle = '#7a2140'; c.fill();
    for (const s of [1, -1]) {
      c.save(); c.scale(1, s); c.translate(-r * 0.08, r * 0.14); c.rotate(a);
      c.fillStyle = '#fffdf2'; // dents
      for (const x of [0.14, 0.27]) { c.beginPath(); c.moveTo((x - 0.05) * r, 0); c.lineTo((x + 0.02) * r, -r * 0.15); c.lineTo((x + 0.08) * r, 0); c.fill(); }
      c.beginPath(); c.moveTo(-r * 0.05, r * 0.02); c.quadraticCurveTo(r * 0.24, -r * 0.02, r * 0.48, -r * 0.13);
      c.quadraticCurveTo(r * 0.36, r * 0.2, -r * 0.02, r * 0.2); c.closePath();
      c.fillStyle = o.c2; c.fill(); c.strokeStyle = o.bord; c.lineWidth = r * 0.06; c.lineJoin = 'round'; c.stroke();
      c.restore();
    }
  },
  trompe(c, r, t, o) {
    const y = sin(t * 2.6) * r * 0.1, L = r * (0.5 + o.ouvre * 0.15);
    cerne(c, '#ffb27a', r * 0.2, '#9a4a35', () => { c.moveTo(-r * 0.1, 0); c.quadraticCurveTo(L * 0.5, -y, L, y); });
    ovale(c, L, y, r * 0.08, r * 0.16); c.fillStyle = '#9a4a35'; c.fill();
    ovale(c, L + r * 0.02, y, r * 0.045, r * 0.1); c.fillStyle = '#4f1c22'; c.fill();
  },
};

export function oeil(c, x, y, R, o) {
  // o.regard : direction du regard en local ; l'avant est +x
  const h = o.humeur;
  rond(c, x, y, R * 1.12); c.fillStyle = o.bord; c.fill();
  if (h === 'mal') {
    rond(c, x, y, R); c.fillStyle = o.c1; c.fill();
    c.strokeStyle = o.bord; c.lineWidth = R * 0.32; c.lineCap = 'round';
    c.beginPath(); c.moveTo(x - R * 0.5, y - R * 0.45); c.lineTo(x + R * 0.4, y); c.lineTo(x - R * 0.5, y + R * 0.45); c.stroke();
    return;
  }
  if (o.cligne) {
    rond(c, x, y, R); c.fillStyle = melange(o.c1, '#ffffff', 0.15); c.fill();
    c.strokeStyle = o.bord; c.lineWidth = R * 0.26; c.lineCap = 'round'; c.beginPath(); c.arc(x - R * 0.35, y, R * 0.62, -1, 1); c.stroke();
    return;
  }
  rond(c, x, y, R); c.fillStyle = '#ffffff'; c.fill();
  const pup = R * (h === 'peur' ? 0.34 : h === 'content' ? 0.72 : 0.6), k = R - pup - R * 0.08;
  const px = x + o.regard.x * k, py = y + o.regard.y * k;
  rond(c, px, py, pup); c.fillStyle = '#231b3d'; c.fill();
  c.fillStyle = '#fff';
  rond(c, px + o.lum.x * pup * 0.42, py + o.lum.y * pup * 0.42, pup * 0.36); c.fill();
  rond(c, px - o.lum.x * pup * 0.4, py - o.lum.y * pup * 0.4, pup * 0.16); c.fill();
  if (h === 'colere') { // paupière inclinée vers l'avant
    c.save(); rond(c, x, y, R * 1.02); c.clip();
    const s = y >= 0 ? 1 : -1;
    c.beginPath(); c.moveTo(x + R * 1.3, y - s * R * 1.3); c.lineTo(x + R * 1.3, y + s * R * 1.3); c.lineTo(x + R * 0.75, y + s * R * 1.3); c.lineTo(x - R * 0.05, y - s * R * 1.3); c.closePath();
    c.fillStyle = melange(o.c1, '#1d2450', 0.18); c.fill(); c.strokeStyle = o.bord; c.lineWidth = R * 0.18; c.stroke();
    c.restore();
  }
}

export const TAILLE_OEIL = { petitsyeux: 0.21, grandsyeux: 0.32, tiges: 0.2 };

export function motif(c, corps, r) {
  c.fillStyle = corps.c2; c.strokeStyle = corps.c2;
  const f = corps.forme;
  if (corps.motif === 'pois') {
    c.globalAlpha = 0.55;
    for (const [x, y, k] of [[-0.25, 0.42, 0.13], [-0.25, -0.42, 0.13], [-0.55, 0, 0.17], [-0.8, 0.33, 0.1], [-0.8, -0.33, 0.1], [0.02, 0.72, 0.09], [0.02, -0.72, 0.09], [-0.1, 0, 0.1]]) { rond(c, x * r, y * r, k * r); c.fill(); }
  } else if (corps.motif === 'rayures') {
    c.globalAlpha = 0.55; c.lineWidth = r * 0.17; c.lineCap = 'round';
    for (const x of [-0.05, -0.42, -0.79]) { c.beginPath(); c.moveTo((x - 0.18) * r, -r * 1.3); c.quadraticCurveTo((x + 0.2) * r, 0, (x - 0.18) * r, r * 1.3); c.stroke(); }
  } else if (corps.motif === 'taches') {
    c.globalAlpha = 0.5;
    for (const [x, y, a, b, q] of [[-0.6, 0.5, 0.36, 0.24, 0.5], [-0.35, -0.62, 0.32, 0.22, -0.3], [0.32, 0.8, 0.26, 0.2, 0], [-0.95, -0.22, 0.24, 0.3, 0]]) { ovale(c, x * r, y * r, a * r, b * r, q); c.fill(); }
  } else if (corps.motif === 'masque') {
    c.globalAlpha = 0.6;
    ovale(c, -r * f[4] * 0.95, 0, r * 0.85, r * 1.15); c.fill();
  }
  c.globalAlpha = 1;
}

/** o : {dir, humeur, regard (direction dans le monde), ouvre, cligne, flash, fantome, choisie} */
export function dessinerBete(c, corps, x, y, r, t, o = {}) {
  const dir = o.dir ?? 0, bord = melange(corps.c2, ENCRE, 0.62), f = corps.forme;
  const local = (vx, vy) => ({ x: vx * cos(dir) + vy * sin(dir), y: -vx * sin(dir) + vy * cos(dir) });
  const n = o.regard ? Math.hypot(o.regard.x, o.regard.y) || 1 : 1;
  const e = {
    c1: corps.c1, c2: corps.c2, bord, ouvre: o.ouvre ?? 0, humeur: o.humeur, cligne: o.cligne,
    regard: o.regard ? local(o.regard.x / n * min(1, n), o.regard.y / n * min(1, n)) : { x: 0.5, y: 0 },
    lum: local(-0.6, -0.8),
  };
  c.save();
  c.translate(x, y); c.rotate(dir);
  if (o.etire) c.scale(1 + o.etire, 1 - o.etire * 0.6);

  const poser = (p, i) => {
    for (const s of cotes(p)) {
      const a = angleReel(p), R = r * rayonForme(f, a);
      c.save(); c.scale(1, s); c.translate(cos(a) * R, sin(a) * R); c.rotate(a);
      if (o.efface === i) c.globalAlpha = 0.3;
      TRACE[p.id](c, r, t + i * 0.7, e);
      c.restore();
    }
  };
  const dessus = p => p.id === 'carapace' || p.id === 'ventouse';
  corps.pieces.forEach((p, i) => { if (!estOeil(p.id) && !dessus(p)) poser(p, i); });

  // Corps
  contour(c, f, r, t, 1);
  c.lineWidth = r * 0.13; c.strokeStyle = bord; c.lineJoin = 'round'; c.stroke();
  const g = c.createRadialGradient(e.lum.x * r * 0.45, e.lum.y * r * 0.45, r * 0.1, 0, 0, r * 1.3);
  g.addColorStop(0, melange(corps.c1, '#ffffff', 0.5)); g.addColorStop(0.45, corps.c1); g.addColorStop(1, melange(corps.c1, corps.c2, 0.55));
  c.fillStyle = g; c.fill();
  if (corps.motif !== 'uni') { c.save(); c.clip(); motif(c, corps, r); c.restore(); }
  // Joues
  c.fillStyle = 'rgba(255,110,140,.38)';
  for (const s of [1, -1]) { const a = 0.62, R = r * rayonForme(f, a) * 0.8; ovale(c, cos(a) * R + r * 0.1, s * sin(a) * R * 0.62, r * 0.09, r * 0.13); c.fill(); }
  // Reflet
  c.fillStyle = 'rgba(255,255,255,.5)';
  ovale(c, e.lum.x * r * 0.6 * f[2], e.lum.y * r * 0.6 * f[2], r * 0.2, r * 0.11, Math.atan2(e.lum.y, e.lum.x) + PI / 2); c.fill();

  corps.pieces.forEach((p, i) => { if (dessus(p)) poser(p, i); });
  corps.pieces.forEach((p, i) => {
    if (!estOeil(p.id)) return;
    if (o.efface === i) c.globalAlpha = 0.3;
    for (const s of cotes(p)) {
      const a = angleReel(p) * s, R0 = r * rayonForme(f, a), k = TAILLE_OEIL[p.id] * r;
      let R = R0 * p.r;
      if (p.id === 'tiges') {
        const b = a + sin(t * 2 + s) * 0.06; R = R0 * 1.32;
        cerne(c, corps.c1, r * 0.12, bord, () => { c.moveTo(cos(a) * R0 * 0.8, sin(a) * R0 * 0.8); c.lineTo(cos(b) * R, sin(b) * R); });
        oeil(c, cos(b) * R, sin(b) * R, k, e);
      } else oeil(c, cos(a) * R, sin(a) * R, k, e);
    }
    c.globalAlpha = 1;
  });
  if (o.flash) { contour(c, f, r, t, 1); c.globalAlpha = o.flash * 0.7; c.fillStyle = '#fff'; c.fill(); c.globalAlpha = 1; }
  c.restore();
}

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
  const e = { c1, c2, bord: melange(c2, ENCRE, 0.62), ouvre: 0.3, regard: { x: 0.2, y: 0 }, lum: { x: -0.6, y: -0.8 } };
  if (estOeil(id)) {
    const k = r * TAILLE_OEIL[id] * 1.5;
    if (id === 'tiges') cerne(c, c1, r * 0.13, e.bord, () => { c.moveTo(-r * 0.35, r * 0.6); c.lineTo(-r * 0.32, -r * 0.1); c.moveTo(r * 0.35, r * 0.6); c.lineTo(r * 0.32, -r * 0.1); });
    oeil(c, -r * 0.42, -r * 0.05, k, e); oeil(c, r * 0.42, -r * 0.05, k, e);
  } else { c.rotate(-PI / 2); c.translate(-r * (id === 'flagelle' ? 0.6 : 0.12), 0); TRACE[id](c, r * (id === 'flagelle' ? 0.95 : 1.35), t, e); }
  c.restore();
}

// ───────────── Décor ─────────────

export const EAUX = [['#3b3486', '#231f5c'], ['#2f4fa3', '#1f2f74'], ['#2a78b8', '#1d4a8c'], ['#2ba3bd', '#1d6f9e'], ['#5fd0c5', '#2b93b0']];

const lutin = (n, peindre) => { const k = document.createElement('canvas'); k.width = k.height = n; peindre(k.getContext('2d'), n); return k; };
const flou = lutin(128, (c, n) => {
  const g = c.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.45, 'rgba(255,255,255,.45)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  c.fillStyle = g; c.fillRect(0, 0, n, n);
});
export const halo = (c, x, y, r, alpha) => { c.globalAlpha = alpha; c.drawImage(flou, x - r, y - r, r * 2, r * 2); c.globalAlpha = 1; };

export const des = (i, j, k) => { const v = sin(i * 127.1 + j * 311.7 + k * 74.7) * 43758.5453; return v - Math.floor(v); };

/** Fond infini : quelques plans qui défilent à des vitesses différentes. */
export function dessinerFond(c, L, H, camX, camY, zoom, niveau, t) {
  const i = max(0, min(3.999, niveau - 1)), a = Math.floor(i), k = Math.round((i - a) * 20) / 20;
  const g = c.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, melange(EAUX[a][0], EAUX[a + 1][0], k)); g.addColorStop(1, melange(EAUX[a][1], EAUX[a + 1][1], k));
  c.fillStyle = g; c.fillRect(0, 0, L, H);
  const plan = (parallaxe, pas, tracer) => {
    const ox = camX * zoom * parallaxe, oy = camY * zoom * parallaxe;
    for (let u = Math.floor((ox - L / 2) / pas) - 1; u <= (ox + L / 2) / pas + 1; u++) for (let v = Math.floor((oy - H / 2) / pas) - 1; v <= (oy + H / 2) / pas + 1; v++)
      tracer((u + des(u, v, 1)) * pas - ox + L / 2, (v + des(u, v, 2)) * pas - oy + H / 2, des(u, v, 3), des(u, v, 4));
  };
  plan(0.15, 420, (x, y, q, w) => halo(c, x, y, 160 + q * 200, 0.05 + w * 0.06));
  // Herbes et coraux lointains
  plan(0.35, 330, (x, y, q, w) => {
    if (q > 0.6) return;
    c.save(); c.translate(x, y); c.rotate(w * 0.8 - 0.4); c.globalAlpha = 0.13; c.strokeStyle = c.fillStyle = w > 0.5 ? '#0d1440' : '#bff5ff'; c.lineCap = 'round';
    for (let n = -2; n <= 2; n++) {
      const h = 50 + des(n, q * 99, w) * 60, s = sin(t * 0.7 + n + q * 9) * 12;
      c.lineWidth = 13; c.beginPath(); c.moveTo(n * 13, 40); c.quadraticCurveTo(n * 18, 0, n * 24 + s, 40 - h); c.stroke();
    }
    c.restore();
  });
  plan(0.7, 170, (x, y, q, w) => { c.globalAlpha = 0.16 + w * 0.16; c.strokeStyle = '#fff'; c.lineWidth = 1.5; rond(c, x, y + sin(t + q * 9) * 5, 2 + q * 5); c.stroke(); c.globalAlpha = 1; });
  // Rayons de lumière, de plus en plus forts en approchant de la surface
  c.save(); c.globalAlpha = 0.02 + 0.022 * i; c.fillStyle = '#fff';
  for (let n = 0; n < 5; n++) { const x = L * (n * 0.24 - 0.02) + sin(t * 0.2 + n * 2) * 40, l = 50 + n % 3 * 40; c.beginPath(); c.moveTo(x, -10); c.lineTo(x + l, -10); c.lineTo(x + l * 2 - 120, H); c.lineTo(x - 180, H); c.fill(); }
  c.restore();
}

export function dessinerAlgue(c, f, t) {
  c.save(); c.translate(f.x, f.y); c.rotate(sin(t * 1.3 + f.ph) * 0.35 + f.ph);
  const r = f.r;
  for (const [k, coul] of [[1.22, '#1f6b4d'], [1, '#7fe07a']]) {
    c.fillStyle = coul;
    for (let n = 0; n < 3; n++) { const a = n * TAU / 3; ovale(c, cos(a) * r * 0.62, sin(a) * r * 0.62, r * 0.62 + (k - 1) * r, r * 0.44 + (k - 1) * r, a); c.fill(); }
  }
  c.fillStyle = '#e4ffb0'; rond(c, 0, 0, r * 0.3); c.fill();
  c.restore();
}

/** Grosse algue : elle se dégarnit à mesure qu'on la broute. */
export function dessinerGrosse(c, g, t, alpha = 1) {
  c.save(); c.translate(g.x, g.y); c.globalAlpha = alpha;
  const r = g.r, k = g.reste / g.max;
  for (const [rang, n, long, clair] of [[0, 9, 1.05, '#3f9e58'], [1, 7, 0.8, '#5fc46a'], [2, 5, 0.52, '#93e07c']]) {
    for (let i = 0; i < n; i++) {
      if (des(i, rang, 5) > 0.25 + k * 0.8) continue; // feuille déjà mangée
      const a = i / n * TAU + rang * 0.5 + g.ph + sin(t * 1.1 + i + rang) * 0.07, L = r * long * (0.9 + 0.15 * sin(t * 1.4 + i * 2));
      c.save(); c.rotate(a);
      c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(L * 0.45, -r * 0.3, L, 0); c.quadraticCurveTo(L * 0.45, r * 0.3, 0, 0); c.closePath();
      c.fillStyle = clair; c.fill(); c.strokeStyle = '#1b5a44'; c.lineWidth = r * 0.045; c.lineJoin = 'round'; c.stroke();
      c.beginPath(); c.moveTo(L * 0.15, 0); c.lineTo(L * 0.75, 0); c.lineWidth = r * 0.025; c.stroke();
      c.restore();
    }
  }
  rond(c, 0, 0, r * 0.13); c.fillStyle = '#e4ffb0'; c.fill(); c.strokeStyle = '#1b5a44'; c.lineWidth = r * 0.04; c.stroke();
  c.restore();
}

/** Le tour du jardin : un parterre et des fleurs-coraux, dorées une fois conquis. */
export function dessinerJardin(c, J, t) {
  c.save(); c.translate(J.x, J.y);
  c.globalAlpha = 0.16; c.fillStyle = J.conquis ? '#ffe9a0' : '#7fe0a0'; rond(c, 0, 0, J.r * 1.15); c.fill(); c.globalAlpha = 1;
  for (let i = 0; i < 18; i++) {
    const a = i / 18 * TAU, k = J.r * (0.03 + 0.012 * (i % 3)), x = cos(a) * J.r * 1.15, y = sin(a) * J.r * 1.15 + sin(t * 1.5 + i) * J.r * 0.006;
    c.fillStyle = '#7a2f55'; for (let n = 0; n < 5; n++) { rond(c, x + cos(n * TAU / 5 + i) * k, y + sin(n * TAU / 5 + i) * k, k * 0.95); c.fill(); }
    c.fillStyle = J.conquis ? '#ffd257' : i % 2 ? '#ff8fb0' : '#ffb35c'; for (let n = 0; n < 5; n++) { rond(c, x + cos(n * TAU / 5 + i) * k, y + sin(n * TAU / 5 + i) * k, k * 0.7); c.fill(); }
    c.fillStyle = '#fff3c4'; rond(c, x, y, k * 0.6); c.fill();
  }
  c.restore();
}

export function dessinerViande(c, f, t) {
  c.save(); c.translate(f.x, f.y + sin(t * 2 + f.ph) * f.r * 0.15); c.rotate(f.ph + sin(t + f.ph) * 0.3);
  const r = f.r * 1.05;
  ovale(c, 0, 0, r * 1.2, r); c.fillStyle = '#a13a4f'; c.fill();
  ovale(c, 0, 0, r * 1.0, r * 0.8); c.fillStyle = '#ff9a8a'; c.fill();
  ovale(c, r * 0.1, r * 0.05, r * 0.5, r * 0.38); c.fillStyle = '#ffd0bd'; c.fill();
  c.restore();
}

export function dessinerCoquille(c, x, y, r, t) {
  halo(c, x, y, r * (3.2 + sin(t * 3) * 0.4), 0.55);
  c.save(); c.translate(x, y); c.rotate(sin(t * 1.5) * 0.2);
  c.beginPath(); c.moveTo(-r * 0.3, r * 0.75);
  for (let n = 0; n <= 5; n++) { const a = PI + n * PI / 5, b = a + PI / 10; c.quadraticCurveTo(cos(b - PI / 5) * r * 1.2, sin(b - PI / 5) * r * 1.15, cos(a) * r, sin(a) * r * 0.95); }
  c.lineTo(r * 0.3, r * 0.75); c.closePath();
  c.fillStyle = '#ffd257'; c.fill(); c.strokeStyle = '#a1631b'; c.lineWidth = r * 0.13; c.lineJoin = 'round'; c.stroke();
  c.lineWidth = r * 0.07; c.lineCap = 'round';
  for (let n = 1; n < 5; n++) { const a = PI + n * PI / 5; c.beginPath(); c.moveTo(cos(a) * r * 0.2, r * 0.5); c.lineTo(cos(a) * r * 0.75, sin(a) * r * 0.7); c.stroke(); }
  c.restore();
}

/** Là où l'espèce s'est reproduite la dernière fois. */
export function dessinerOeufs(c, x, y, U, c1, t) {
  c.save(); c.translate(x, y);
  halo(c, 0, 0, U * 2.6, 0.22);
  for (const [ex, ey] of [[-0.5, 0.2], [0.5, 0.25], [0, -0.4]]) {
    const q = sin(t * 2 + ex * 9) * 0.04;
    ovale(c, ex * U, ey * U, U * (0.42 + q), U * (0.5 - q)); c.fillStyle = melange(c1, '#ffffff', 0.6); c.fill(); c.strokeStyle = melange(c1, ENCRE, 0.5); c.lineWidth = U * 0.08; c.stroke();
    c.fillStyle = c1; rond(c, ex * U + U * 0.1, ey * U + U * 0.1, U * 0.12); c.fill(); rond(c, ex * U - U * 0.14, ey * U - U * 0.05, U * 0.08); c.fill();
  }
  c.restore();
}

export function dessinerNuage(c, n, t) {
  const k = min(1, n.t);
  c.globalAlpha = 0.4 * k; c.fillStyle = '#c4ee5a';
  for (let i = 0; i < 6; i++) { const a = i * TAU / 6 + t * 0.4; rond(c, n.x + cos(a) * n.r * 0.55, n.y + sin(a) * n.r * 0.55, n.r * (0.5 + 0.08 * sin(t * 3 + i))); c.fill(); }
  c.globalAlpha = 1;
}

/** Fin de la phase : le petit bond hors de l'eau. k va de 0 à 1. */
export function dessinerBond(c, L, H, corps, k, t) {
  const g = c.createLinearGradient(0, 0, 0, H * 0.75);
  g.addColorStop(0, '#7fd0ff'); g.addColorStop(1, '#ffe9c2'); c.fillStyle = g; c.fillRect(0, 0, L, H);
  halo(c, L * 0.75, H * 0.2, H * 0.5, 0.9); c.fillStyle = '#fff3b8'; rond(c, L * 0.75, H * 0.2, H * 0.1); c.fill();
  c.fillStyle = '#8ed49a'; ovale(c, L * 0.95, H * 0.72, L * 0.32, H * 0.24); c.fill(); c.fillStyle = '#6cbf8a'; ovale(c, L * 0.72, H * 0.76, L * 0.2, H * 0.13); c.fill();
  c.fillStyle = '#ffdf9e'; c.beginPath(); c.moveTo(L * 0.42, H); c.quadraticCurveTo(L * 0.55, H * 0.7, L, H * 0.68); c.lineTo(L, H); c.fill();
  const r = H * 0.1, q = min(1, max(0, (k - 0.15) / 0.55)), x = L * (0.2 + 0.5 * q), sol = H * (0.86 - 0.17 * q), y = sol - sin(q * PI) * H * 0.5;
  const dir = q > 0 && q < 1 ? Math.atan2(-cos(q * PI), 0.9) * 0.9 : -0.1;
  dessinerBete(c, corps, x, y, r, t * 1.5, { dir, humeur: q >= 1 ? 'content' : 'normal', regard: { x: 1, y: q >= 1 ? 0 : -0.4 }, ouvre: q > 0 && q < 1 ? 0.8 : 0, etire: q >= 1 ? max(0, 0.25 - (k - 0.7) * 2) * -1 : 0.08 });
  for (const [dy, coul] of [[0, '#4fc3d4'], [0.05, '#2b93b0']]) {
    c.fillStyle = coul; c.beginPath(); c.moveTo(0, H);
    for (let i = 0; i <= 20; i++) c.lineTo(i / 20 * L * 0.58, H * (0.8 + dy + 0.2 * (i / 20) ** 4) + sin(i * 0.9 + t * 2.5 + dy * 40) * H * 0.012);
    c.lineTo(L * 0.58, H); c.fill();
  }
  if (q > 0 && q < 0.7) { c.fillStyle = '#dffaff'; for (let i = 0; i < 12; i++) { const a = -PI * (0.15 + 0.7 * i / 11), d = q * H * 0.7; rond(c, L * 0.2 + cos(a) * d, H * 0.82 + sin(a) * d + q * q * H * 0.7, H * 0.014 * (1 + i % 3 * 0.4)); c.fill(); } }
}
