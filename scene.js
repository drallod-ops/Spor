// La scène de la terre ferme : pose décor, herbes, bêtes et particules du fond vers l'avant.
import { pinceau, projeter, rgb, BLANC } from './gl.js';
import { AMBIANCES, peindreCarte, peindreDecor, peindreGrain, peindreLointains, peindreObjets, peindrePlan } from './decor.js';
import { acteur, animer, dessiner, peindre, reposer, LAMPES } from './betes.js';
import { des } from './dessin.js';

const { sin, cos, max, min, abs, PI, floor, exp, hypot, random } = Math, TAU = PI * 2;
const borne = (v, a, b) => max(a, min(b, v));
const DECOR = 0, LOIN = 1, OBJETS = 2, BETES = 3, SEULES = 8; // pages de textures ; au-delà de huit bêtes, les suivantes se partagent la dernière
const LUEURS = { champi1: ['#5ff0dc', 3.4, 1.7], champi2: ['#e08cff', 2.6, 1.0], champi3: ['#ffd98a', 1.7, 0.5], arbre1: ['#7df0d8', 1.5, 2.3], maison1: ['#ffd98a', 3.2, 1.3], maison2: ['#ffe9a0', 2.4, 0.9], totem: ['#ffe9a0', 3.4, 2.2], feu: ['#ff9a4a', 3.6, 0.7] };

export function creerScene(toile) {
  let P = null, region = null, terrain = null, amb = null, D = null, bandes = null, G = null, pages = {}, rangs = [], arbres = [], corpsDe = {}, ambiants = [], planche = null, LE = 1, HE = 1, t = 0, repeindre = null, plan = null;
  P = pinceau(toile);
  if (!P) return null;
  P.reprises.push(() => repeindre?.());
  const portraits = {}, O = [], particules = [], cam = { x: 0, y: 0, s: 38, hz: 78, h: 4.7, d: 14 };
  const fixe = () => { P.envoyer(14, peindreGrain(), { repete: true, brut: true }); const o = peindreObjets(); P.envoyer(OBJETS, o.toile); G = o.g; planche = o.toile; };
  fixe();

  /** Peint une région et ses habitants. betes = { clé: corps }. */
  function preparer(id, ter, betes) {
    corpsDe = betes; region = id; terrain = ter; amb = { ...AMBIANCES[id], monde: [ter.L, ter.H] };
    repeindre = () => { fixe(); preparer(id, ter, betes); };
    const d = peindreDecor(id); P.envoyer(DECOR, d.toile); D = d.g; plan = peindrePlan(ter, id, d); d.toile.width = 0;
    const l = peindreLointains(id); P.envoyer(LOIN, l.toile); bandes = l.bandes; l.toile.width = 0;
    P.envoyer(13, peindreCarte(ter), { brut: true });
    pages = {}; const q = Object.entries(betes); q.slice(0, SEULES).forEach(([cle, corps], i) => habiller(cle, corps, i)); partager(q.slice(SEULES));
    semer(); ambiants = [];
  }
  /** (Re)peint une bête, par exemple après un passage dans l'éditeur. */
  function habiller(cle, corps, i = pages[cle].i) { corpsDe[cle] = corps; const fin = corps.fin ? 205 : 150, m = peindre(corps, fin, 1024); P.envoyer(BETES + i, m.toile); m.toile.width = 0; m.toile = null; pages[cle] = { i, m }; }

  /** Une seule page pour les deux dernières bêtes, chacune sur sa moitié. */
  function partager(l) {
    const t = Object.assign(document.createElement('canvas'), { width: 1024, height: 1024 }), c = t.getContext('2d');
    l.forEach(([cle, corps], n) => { const m = peindre(corps, 150, 1024, 512); c.drawImage(m.toile, 0, n * 512); m.toile.width = 0; m.toile = null; for (const g of Object.values(m.g)) { g.v0 = (g.v0 + n) / 2; g.v1 = (g.v1 + n) / 2; } pages[cle] = { i: SEULES, m }; });
    P.envoyer(BETES + SEULES, t); t.width = 0;
  }

  // Touffes d'herbe et petites fleurs, rangées par ligne de profondeur
  function semer() {
    rangs = Array.from({ length: terrain.H + 1 }, () => []);
    const pas = 1.05;
    for (let j = 0; j < terrain.H / pas; j++) for (let i = 0; i < terrain.L / pas; i++) {
      const x = (i + des(i, j, 1)) * pas, y = (j + des(i, j, 2)) * pas, s = terrain.sol(x, y), q = des(i, j, 3); if (s === 'eau' || y >= terrain.H) continue;
      if (s === 'haute') { rangs[floor(y)].push({ x, y, g: q < 0.5 ? 'haute1' : 'haute2', k: 0.85 + 0.4 * des(i, j, 4), p: q * 9, c: 1 }); if (q < 0.7) rangs[floor(y)].push({ x: x + 0.45, y: min(terrain.H - 0.1, y + 0.3), g: q < 0.35 ? 'haute2' : 'haute1', k: 0.8 + 0.4 * q, p: q * 7, c: 1 }); continue; }
      if (s === 'chemin') { if (q < 0.03) rangs[floor(y)].push({ x, y, g: 'caillou1', k: 0.35 + q * 8, p: 0, c: 0 }); continue; }
      if (s === 'rive') { if (q < 0.12) rangs[floor(y)].push({ x, y, g: D.roseaux ? 'roseaux' : 'touffe2', k: 0.8 + q * 3, p: q * 90, c: 1 }); continue; }
      const f = des(floor(x / 7), floor(y / 7), 5);
      if (q < 0.52) rangs[floor(y)].push({ x, y, g: `touffe${1 + floor(q * 5.7)}`, k: 0.75 + 0.6 * des(i, j, 4), p: q * 30, c: 1 });
      else if (q > (f > 0.62 ? 0.8 : 0.965)) rangs[floor(y)].push({ x, y, g: `fleurs${1 + floor(des(floor(x / 5), floor(y / 6), 6) * 4)}`, k: 0.8 + 0.5 * des(i, j, 4), p: q * 50, c: 1 });
    }
    for (const r of rangs) r.sort((a, b) => a.y - b.y);
    arbres = terrain.decor.map(e => ({ ...e, p: des(e.x, e.y, 8) * 9 }));
  }

  const vue = (x, y, z = 0) => projeter(cam, LE, x, y, z);
  const brume = d => { const k = borne((d - 30) / 65, 0, 1); return 1 - exp(-max(0, d - amb.loin[0]) * amb.loin[1]) * (1 - k * k * (3 - 2 * k)); };
  /** Image posée au sol ; vent = balancement du haut. */
  function image(page, g, x, y, k, { z = 0, vent = 0, miroir = 1, a = 0, sx = 1, sy = 1, coupe = 0 } = {}) {
    const [X, Y, s] = vue(x, y, z), w = k * s, l = g.x0 * w * miroir * sx, r = (g.x0 + g.l) * w * miroir * sx, h = g.y0 * w * sy, b = (g.y0 + g.h) * w * sy, dx = vent * w;
    P.mode = 0; P.page = page; P.fixer();
    if (coupe > 0.02) { // le pied reste, pour voir l'obstacle ; tout le haut s'efface
      const A = P.alpha, ys = [g.y0, max(g.y0, -2 / k), max(g.y0, -0.7 / k), g.y0 + g.h]; let p, q;
      ys.forEach((y, i) => { const f = (y - g.y0) / g.h, v = g.v0 + (g.v1 - g.v0) * f, d = dx * (1 - f); P.alpha = i < 2 ? A * (1 - 0.92 * coupe) : A; P.fixer(); const b = P.s(X + l + d, Y + y * w, g.u0, v), c = P.s(X + r + d, Y + y * w, g.u1, v); if (i) { P.tri(p, q, c); P.tri(p, c, b); } p = b; q = c; });
      P.alpha = A; return;
    }
    if (a) { const c = cos(a), n = sin(a), f = (u, v) => [X + c * u - n * v, Y + n * u + c * v]; P.quad(...f(l, h), ...f(r, h), ...f(r, b), ...f(l, b), g.u0, g.v0, g.u1, g.v1); } else P.quad(X + l + dx, Y + h, X + r + dx, Y + h, X + r, Y + b, X + l, Y + b, g.u0, g.v0, g.u1, g.v1);
  }
  const lueur = (x, y, z, r, coul, alpha, dur = 0) => { const [X, Y, s] = vue(x, y, z); P.mode = 2; P.add = 1; P.teinte = rgb(coul); P.alpha = alpha; P.params(dur); P.fixer(); P.rect(X - r * s, Y - r * s, r * s * 2, r * s * 2); };

  function ombreDe(g, e, k) { // silhouette couchée sur le sol
    const [X, Y, s, d] = vue(e.x, e.y); if (d > 34) return; const w = k * s, pente = cam.h / d, m = e.m ?? 1, H = g.y0 * w, dx = -H * amb.ombre[0], dy = -H * amb.ombre[1] * pente, l = g.x0 * w * m, r = (g.x0 + g.l) * w * m, b = min(0.1, g.y0 + g.h) * w * 0.3;
    P.mode = 0; P.page = DECOR; P.alpha = 0.85; P.teinte = BLANC; P.fixer(); P.quad(X + l + dx, Y + dy, X + r + dx, Y + dy, X + r, Y + b, X + l, Y + b, g.u0, g.v0, g.u1, g.v1);
  }

  /**
   * Dessine une image. V = { cam, betes, objets, icones, heros, dt }.
   * bete : { p: clé, a: acteur, x, y, r, alpha, teinte, eclair, force }.
   */
  function rendre(V) {
    const { betes, heros } = V, dt = V.dt; t += dt; Object.assign(cam, V.cam);
    P.debut(); LAMPES.length = 0;
    const visX = (x, d, m) => abs(x - cam.x) * cam.s * cam.d / d < LE / 2 + m * cam.s * cam.d / d, pro = y => cam.d + cam.y - y, dMax = V.loin ?? 46;
    const B = betes.filter(b => { const d = pro(b.y); return d > 1.2 && d < dMax && visX(b.x, d, 2.4 * b.r) && pages[b.p]; }), A = arbres.filter(e => { const d = pro(e.y); return d > 1.6 && d < dMax + 24 && visX(e.x, d, 4.5 * e.k) && D[e.t]; }), X = (V.objets ?? []).filter(o => { const d = pro(o.y); return d > 1.6 && d < dMax && visX(o.x, d, 1.5); });

    P.passe('ombres');
    for (const e of A) if (!e.plat) ombreDe(D[e.t], e, e.k);
    for (const b of B) { const q = pages[b.p], [x, y, s, d] = vue(b.x, b.y); if (d > 30 || b.eau > 0.4) continue; const S = s * b.r, p = cam.h / d; P.raz(); P.mode = 2; P.alpha = 0.8 * (b.alpha ?? 1); P.params(0); P.fixer(); const l = q.m.long * 1.15 * S * (1 - 0.3 * min(1, b.a.saut)); P.rect(x - l, y - l * p * 0.95, l * 2, l * p * 1.9); if (d < 22) dessiner(P, BETES + q.i, q.m, b.a, { x, y, s: S, r: b.r, pente: p, ombre: { x: amb.ombre[0], y: amb.ombre[1] }, alpha: 0.8 * (b.alpha ?? 1) }); }
    for (const o of X) { const [x, y, s, d] = vue(o.x, o.y), l = 0.42 * s * (o.k ?? 1) * (o.l ?? 1), p = cam.h / d; P.raz(); P.mode = 2; P.alpha = 0.75; P.params(0); P.fixer(); P.rect(x - l, y - l * p, l * 2, l * p * 2); }

    if (amb.nuit) {
      P.passe('lumieres'); P.raz(); lueur(heros.x, heros.y, 0.6, 7.5, '#aab8ff', 0.75);
      for (const e of A) { const q = LUEURS[e.t]; if (q) lueur(e.x, e.y, q[2] * e.k, q[1] * e.k * 1.35, q[0], 0.75 + 0.1 * sin(t * 1.3 + e.p)); }
      for (const b of B) { const c = pages[b.p].m.corps; if (c.lueur) lueur(b.x, b.y, 1.4 * b.r, 3 * b.r, c.lueur, 0.5 * (b.lampe ?? 1)); }
      for (const q of ambiants) if (q.type === 'luciole') lueur(q.x, q.y, q.z, 1.3, '#d9ff9a', 0.5 * q.v);
      for (const o of X) if (o.lueur) lueur(o.x, o.y, 0.4, 1.9, o.lueur, 0.6);
    }

    P.passe('fond'); P.raz(); { const h = max(96, cam.hz * 1.28), l = h * 8; bandes.forEach((b, i) => { const f = [0.05, 0.11, 0.2][i], x0 = -(((cam.x * cam.s * f + i * 517) % l) + l) % l, y = cam.hz - h * 0.965 + [0.05, 0.03, 0.02][i] * h; P.mode = 0; P.page = LOIN; P.brume = [0.24, 0.13, 0.05][i]; P.fixer(); for (let x = x0; x < LE; x += l) P.quad(x, y, x + l, y, x + l, y + h, x, y + h, 0, b.v0, 1, b.v1); });
      P.raz(); P.mode = 6; P.brume = 1; const y0 = cam.hz - h * 0.2, y1 = cam.hz + h * 0.09; P.alpha = 0; P.fixer(); const a = P.s(0, y0, 0, 0), b = P.s(LE, y0, 0, 0); P.alpha = 1; P.fixer(); const c = P.s(LE, y1, 0, 0), e = P.s(0, y1, 0, 0); P.tri(a, b, c); P.tri(a, c, e); }

    P.passe('monde');
    for (const q of V.sol ?? []) marque(q);
    // File triée : arbres, bêtes, objets ; les touffes s'intercalent rang par rang
    O.length = 0; for (const e of A) O.push([e.y - (e.plat ? 40 : 0), 0, e]); for (const b of B) O.push([b.y, 1, b]); for (const o of X) O.push([o.y + (o.devant ?? 0), 2, o]); for (const q of particules) O.push([q.y + 0.05, 3, q]);
    O.sort((a, b) => a[0] - b[0]);
    const vent = (x, y, p) => (sin(t * 1.7 + x * 0.33 + p * 0.3) * 0.5 + sin(t * 2.9 + x * 0.7 + y * 0.4 + p) * 0.28 + 0.2) * 0.11 * amb.vent;
    const gene = B.filter(b => b.a.v > 0.3 || b === V.moi).slice(0, 8); let k = 0;
    const r0 = max(0, floor(cam.y + cam.d - 36)), r1 = min(terrain.H, floor(cam.y + cam.d - 2.2));
    const jusque = y => { while (k < O.length && O[k][0] < y) poser(O[k++]); };
    for (let r = r0; r <= r1; r++) for (const e of rangs[r]) {
      const d = pro(e.y); if (d < 2.4) break; if (!visX(e.x, d, 1) || (d > 24 && (e.p * 7 % 1) < (d - 24) / 14 && e.g[0] !== 'h')) continue;
      jusque(e.y); let v = e.c ? vent(e.x, e.y, e.p) : 0; if (e.c) for (const b of gene) { const dx = e.x - b.x, dy = e.y - b.y; if (abs(dx) < 1.2 && abs(dy) < 0.8) v += (dx > 0 ? 1 : -1) * 0.5 * (1.2 - abs(dx)); }
      P.raz(); P.brume = brume(d) * 0.9; if (d < 5) P.alpha = borne((d - 2.4) / 2.6, 0, 1); if (V.fermer && e.y > heros.y + 0.15 && e.y < heros.y + 5 && abs(e.x - cam.x) < 3.4) P.alpha *= e.g[0] === 't' ? 0.6 : 0.2; image(DECOR, D[e.g], e.x, e.y, e.k, { vent: v, miroir: e.p % 1 < 0.5 ? -1 : 1 });
    }
    jusque(1e9);
    function poser([, type, e]) {
      const d = pro(e.y); P.raz(); P.brume = brume(d);
      if (type === 0) {
        const g = D[e.t], devant = heros && !e.plat && (V.fermer ? e.y > heros.y - 0.2 && abs(e.x - cam.x) < 5 + g.l * e.k * 0.5 : g.h * e.k > 1.6 && e.y > heros.y + 0.3 && abs(e.x - heros.x) < (g.h * e.k > 2.2 ? 7 : 2.5) + g.l * e.k * 0.5); e.coupe = devant ? min(1, (e.coupe ?? 1) + dt * 4) : max(0, (e.coupe ?? 0) - dt * 4); if (d < 6) P.alpha *= borne((d - 1.6) / 3, 0, 1);
        if (e.teinte) P.teinte = rgb(e.teinte); const v = /^(arbre|geant|buisson|roseaux|totem)/.test(e.t) && region !== 'crocs' ? vent(e.x, e.y, e.p) * 0.55 * g.h * 0.25 + (e.choc ?? 0) * sin(t * 34) * 0.12 : 0; image(DECOR, g, e.x, e.y, e.k * (1 + (e.choc ?? 0) * 0.04), { vent: v, miroir: e.m ?? 1, coupe: e.coupe });
        const l = e.a?.n > 0 && d < dMax && (e.a.geant === undefined ? V.baies : V.fruits), F = g.boules; P.alpha *= 1 - 0.92 * e.coupe; // dans le feuillage, ils bougent et s'effacent avec lui
        if (l && F) for (let i = 0; i < e.a.n; i++) { const [bx, by, br] = F[(floor(e.p) + i) % F.length], a = des(e.p, i, 3) * PI, q = br * (0.25 + 0.5 * des(e.p, i, 7)), y = by + sin(a) * q; image(OBJETS, G[l[i % l.length]], e.x + ((bx + cos(a) * q) * (e.m ?? 1) + v * y / g.y0) * e.k, e.y, e.a.geant ? 0.62 : e.a.geant === false ? 0.46 : 0.34, { z: max(0.06, -y * e.k - 0.15), a: sin(t * 1.5 + i) * 0.12 }); }
        const q = LUEURS[e.t]; if (q && (amb.nuit || e.t === 'feu')) lueur(e.x, e.y, q[2] * e.k, q[1] * e.k * 0.8, q[0], 0.26 + 0.06 * sin(t * (e.t === 'feu' ? 9 : 1.6) + e.p));
      } else if (type === 1) {
        const q = pages[e.p], [x, y0, s] = vue(e.x, e.y), n = e.eau ?? 0, y = y0 + n * q.m.sol * 0.62 * s * e.r; if (n) { P.eau = y0 - 0.02 * s; P.fond = max(1, 0.34 * s * e.r); } if (e.aura) { lueur(e.x, e.y, 0.75 * e.r, 1.9 * e.r, e.aura, 0.42); P.raz(); P.brume = brume(d); }
        dessiner(P, BETES + q.i, q.m, e.a, { x, y, s: s * e.r, r: e.r, pente: cam.h / d, teinte: e.teinte, alpha: e.alpha, brume: brume(d), eclair: e.eclair ? rgb(e.eclair) : BLANC, force: e.force ?? 0, reperes: e.reperes });
        if (n) { P.eau = 1e9; remous(e, q.m.long, n, d); }
        if (amb.nuit) for (const [X, Y, S, c] of LAMPES.splice(0)) { P.mode = 2; P.add = 1; P.teinte = rgb(c); P.alpha = 0.34 * (e.lampe ?? 1); P.params(0); P.fixer(); P.rect(X - S * 0.9, Y - S * 0.9, S * 1.8, S * 1.8); } else LAMPES.length = 0;
      } else if (type === 2) { if (e.lueur) { lueur(e.x, e.y, (e.z ?? 0) + 0.35, 0.95 * (e.k ?? 1), e.lueur, 0.5 + 0.15 * sin(t * 4 + e.x)); P.raz(); P.brume = brume(d); } P.alpha = e.alpha ?? 1; if (e.teinte) P.teinte = rgb(e.teinte); image(e.decor ? DECOR : OBJETS, (e.decor ? D : G)[e.g], e.x, e.y, e.k ?? 1, { z: e.z ?? 0, a: e.a ?? 0, sx: e.sx ?? 1, miroir: e.m ?? 1 }); }
      else grain(e, d);
    }
    animerAmbiants(dt);
    P.raz(); premierPlan(V.fermer ?? 0);
    P.passe('dessus'); P.raz(); for (const i of V.icones ?? []) icone(i);
    P.fin(cam, amb, t);
  }

  /** L'eau se ride autour de ce qui nage. */
  function remous(e, long, n, d) {
    const [X, Y, s] = vue(e.x, e.y), p = cam.h / d; P.raz(); P.mode = 4; P.teinte = rgb('#ffffff'); P.brume = brume(d);
    for (const [k, a] of [[1, 0.75], [1.3 + 0.12 * sin(t * 2.2 + e.x), 0.32]]) { const r = long * e.r * s * 1.02 * k; P.alpha = a * n; P.params(0.9, 0.035 / k, 1); P.fixer(); P.rect(X - r, Y - r * p * 0.95, r * 2, r * p * 1.9); } P.raz();
  }
  /** Marques au sol : zone de lumière, ombre d'un rocher qui tombe, passage d'un troupeau. */
  function marque(q) {
    const d = pro2(q.y); if (d < 2) return; P.raz(); P.brume = brume(d); P.teinte = rgb(q.coul); P.alpha = q.alpha;
    if (q.type === 'bande') { // des chevrons qui filent dans le sens de la course
      const f = (x, y) => vue(x, y).slice(0, 2), y0 = q.y - q.large, y1 = q.y + q.large, g = LE / cam.s * 0.75, x0 = cam.x - g, x1 = cam.x + g; P.mode = 6; P.fixer(); P.quad(...f(x0, y0), ...f(x1, y0), ...f(x1, y1), ...f(x0, y1), 0, 0, 1, 1);
      P.alpha = min(1, q.alpha * 2.4); P.fixer(); const pas = 3.4, l = q.sens * 1.3; for (let x = floor(x0 / pas) * pas + ((t * 5 * q.sens) % pas); x < x1; x += pas) for (const [a, b] of [[q.y - q.large * 0.7, q.y], [q.y + q.large * 0.7, q.y]]) P.quad(...f(x, a), ...f(x + 0.9 * q.sens, a), ...f(x + 0.9 * q.sens + l, b), ...f(x + l, b), 0, 0, 1, 1);
    } else { const [X, Y, s] = vue(q.x, q.y), r = q.r * s, p = cam.h / d, halo = q.type === 'halo'; P.mode = halo ? 4 : 2; P.add = +halo; if (halo) P.params(0.93, 0.022, 1); else P.params(0.4); P.fixer(); P.rect(X - r, Y - r * p, r * 2, r * p * 2); }
    P.raz();
  }

  function icone(i) { // bulle ou pictogramme au-dessus d'une bête, jamais assombri par l'ambiance
    const [X, Y, s] = i.ecran ? [i.x, i.y, 1] : vue(i.x, i.y, i.z ?? 0), k = i.ecran ? i.k : (i.k ?? 0.5) * s ** 0.55 * 7.2, a = i.a ?? 0, f = (g, x, y, q, r = a) => { const c = cos(r), n = sin(r), l = g.x0 * q, R = (g.x0 + g.l) * q, h = g.y0 * q, b = (g.y0 + g.h) * q, p = (u, v) => [x + c * u - n * v, y + n * u + c * v]; P.mode = 0; P.page = OBJETS; P.fixer(); P.quad(...p(l, h), ...p(R, h), ...p(R, b), ...p(l, b), g.u0, g.v0, g.u1, g.v1); };
    P.raz(); P.alpha = i.alpha ?? 1; if (i.teinte) P.teinte = rgb(i.teinte);
    if (i.bulle) { P.teinte = i.fond ? rgb(i.fond) : BLANC; f(G.bulle, X, Y, k); P.teinte = BLANC; const n = i.bulle.length; i.bulle.forEach((g, j) => { const q = typeof g === 'string' ? { g } : g; if (q.teinte) P.teinte = rgb(q.teinte); else P.teinte = BLANC; if (q.g && (G[q.g] || D[q.g])) { const e = G[q.g], w = k * (n > 1 ? 0.62 : 0.86); f(e, X + (j - (n - 1) / 2) * k * 0.78, Y - k * 1.11 - (e.y0 + e.h / 2) * w, w, q.a ?? 0); } }); } else f(G[i.g], X, Y, k);
  }
  function grain(q, d) { // particule
    const a = min(1, q.t * 4, (q.vie - q.t) * 3 / max(0.3, q.vie)); if (q.type === 'lueur') { lueur(q.x, q.y, q.z, q.r, q.coul, a * (q.alpha ?? 0.8), 1); return; }
    if (q.type === 'onde') { const [X, Y, s, dd] = vue(q.x, q.y), k = q.t / q.vie, r = q.r * s * (0.25 + k * 0.75), p = cam.h / dd * 1.05; P.mode = 4; P.teinte = rgb(q.coul); P.alpha = (1 - k) * 0.85; P.params(0.9, 0.09 * (1 - k) + 0.012, 1); P.fixer(); P.rect(X - r, Y - r * p, r * 2, r * p * 2); return; }
    P.teinte = rgb(q.coul); P.alpha = a * (q.alpha ?? 1); P.brume = brume(d); image(OBJETS, G[q.type], q.x, q.y, q.r * (q.type === 'poudre' ? 1 + q.t / q.vie * 1.2 : 1), { z: q.z, a: q.a });
  }
  function particule(q) { if (particules.length < 260) particules.push({ vx: 0, vy: 0, vz: 0, g: 0, t: 0, vie: 0.8, a: random() * 6, va: 0, r: 0.3, coul: '#ffffff', type: 'etincelle', z: 0.4, frein: 0, ...q }); }
  function vivre(dt) { for (let i = particules.length - 1; i >= 0; i--) { const q = particules[i]; q.t += dt; if (q.t > q.vie) { particules.splice(i, 1); continue; } q.vz -= q.g * dt; const f = 1 - q.frein * dt; q.vx *= f; q.vy *= f; q.vz *= q.g ? 1 : f; q.x += q.vx * dt; q.y += q.vy * dt; q.z = max(0, q.z + q.vz * dt); q.a += q.va * dt; } }

  // Vie de l'air : pollen, papillons, lucioles, poussière, brume
  function animerAmbiants(dt) {
    vivre(dt); const N = { prairie: 26, bois: 34, crocs: 30, marais: 26 }[region];
    while (ambiants.length < N) { const i = ambiants.length, r = random(); ambiants.push({ x: cam.x + (random() - 0.5) * 34, y: cam.y + 6 - random() * 24, z: 0.4 + random() * 3, p: random() * 9, v: 1, type: region === 'bois' ? (r < 0.75 ? 'luciole' : 'spore') : region === 'crocs' ? (r < 0.7 ? 'poussiere' : 'braise') : i % 5 === 0 ? 'papillon' : region === 'marais' && r < 0.4 ? 'brume' : 'pollen', coul: ['#ff8fb5', '#ffd257', '#8fd0ff', '#ffffff', '#c58bff'][i % 5] }); }
    for (const q of ambiants) {
      q.p += dt; const L = 20; if (q.x < cam.x - L) q.x += L * 2; if (q.x > cam.x + L) q.x -= L * 2; if (q.y > cam.y + 8) q.y -= 26; if (q.y < cam.y - 18) q.y += 26; const d = pro2(q.y); if (d < 3) continue; P.raz();
      if (q.type === 'papillon') { q.x += cos(q.p * 0.7 + q.v) * dt * 1.4; q.y += sin(q.p * 0.9) * dt * 0.9; const z = 1.1 + sin(q.p * 2.1) * 0.5, b = abs(sin(q.p * 11)) * 0.9 + 0.1; P.teinte = rgb(q.coul); for (const m of [1, -1]) image(OBJETS, G.aile, q.x, q.y, 0.34, { z, sx: b, miroir: m, a: sin(q.p * 2) * 0.2 }); }
      else if (q.type === 'luciole') { q.x += cos(q.p * 0.5 + q.z * 3) * dt * 0.6; q.y += sin(q.p * 0.6) * dt * 0.4; q.v = max(0, sin(q.p * 1.6)) ** 0.6; const z = q.z + sin(q.p) * 0.3; lueur(q.x, q.y, z, 0.55, '#c9ff7a', 0.75 * q.v); lueur(q.x, q.y, z, 0.12, '#ffffff', q.v); }
      else if (q.type === 'spore') { q.z += dt * 0.14; if (q.z > 4) q.z = 0.2; lueur(q.x + sin(q.p) * 0.3, q.y, q.z, 0.14, '#8ff0ff', 0.7); }
      else if (q.type === 'pollen') { q.x += dt * 0.5; const z = q.z + sin(q.p * 0.8) * 0.4; lueur(q.x, q.y, z, 0.13, '#fff3b8', 0.5 + 0.3 * sin(q.p * 2)); }
      else if (q.type === 'poussiere') { q.x += dt * 2.2; P.teinte = rgb('#f7cf9c'); P.alpha = 0.16; image(OBJETS, G.poudre, q.x, q.y, 1.5 + q.z * 0.7, { z: 0.3 }); }
      else if (q.type === 'braise') { q.x += dt * 0.7; q.z += dt * 0.5; if (q.z > 4) q.z = 0.2; lueur(q.x, q.y, q.z, 0.12, '#ffb45a', 0.8 * abs(sin(q.p * 3))); }
      else { q.x += dt * 0.3; P.teinte = rgb('#fff4f6'); P.alpha = 0.2; image(OBJETS, G.poudre, q.x, q.y, 5, { z: 0.2, sx: 1.6, sy: 0.4 }); }
    }
  }
  const pro2 = y => cam.d + cam.y - y;
  function premierPlan(ferme) { // herbes floues au tout premier plan et rayons de lumière
    const f = 1.75, pas = 860, x0 = -((cam.x * cam.s * f) % (pas * 2)); P.raz();
    for (let i = -2; i < LE / pas + 3; i++) { const q = des(i + 2 * floor(cam.x * cam.s * f / (pas * 2)), 3, 1), g = D[i & 1 ? 'devant1' : 'devant2'], k = 34 + q * 12, X = x0 + i * pas + q * 200, Y = HE + 58 - 12 * q + ferme * 160; if (X < -300 || X > LE + 300) continue; const bord = borne((abs(X - LE / 2) - LE * 0.27) / 120, 0, 1); if (bord <= 0) continue; /* seulement dans les coins : jamais entre toi et ta bête */ P.mode = 0; P.page = DECOR; P.alpha = 0.95 * bord; P.fixer(); const v = sin(t * 1.1 + i) * 5 * amb.vent; P.quad(X + g.x0 * k + v, Y + g.y0 * k, X + (g.x0 + g.l) * k + v, Y + g.y0 * k, X + (g.x0 + g.l) * k, Y + (g.y0 + g.h) * k, X + g.x0 * k, Y + (g.y0 + g.h) * k, g.u0, g.v0, g.u1, g.v1); }
    if (region !== 'crocs') for (let i = 0; i < 4; i++) { const g = G.rayon, X = LE * (0.12 + i * 0.27) - (cam.x * 6) % 60, l = 46 + i * 17, b = 90, a = (0.055 + 0.035 * sin(t * 0.4 + i * 2)) * (region === 'bois' ? 1.5 : 1); P.mode = 0; P.page = OBJETS; P.add = 1; P.alpha = a; P.teinte = rgb(region === 'bois' ? '#9fc4ff' : '#fff2c0'); P.fixer(); P.quad(X - 30, -10, X - 30 + l, -10, X + b + l * 1.7, HE * 0.86, X + b, HE * 0.86, g.u0, g.v0, g.u1, g.v1); }
    P.raz();
  }

  return {
    P, cam, particule, preparer, habiller, rendre, vue, taille(l, h, r) { LE = l; HE = h; P.ratio = r; P.taille(l, h, r); }, secouer: e => { e.choc = 1; }, get arbres() { return arbres; }, get region() { return region; }, get plan() { return plan; },
    squelette: cle => pages[cle]?.m, reposer: cle => reposer(pages[cle].m),
    /** Pictogramme ou objet, sur une toile ordinaire : k = points par unité (un objet fait environ une unité). */
    picto(c, nom, x, y, k, a = 0) { const g = G[nom], W = planche.width, h = planche.height; if (!g) return; c.save(); c.translate(x, y); if (a) c.rotate(a); c.drawImage(planche, g.u0 * W, g.v0 * h, (g.u1 - g.u0) * W, (g.v1 - g.v0) * h, g.x0 * k, g.y0 * k, g.l * k, g.h * k); c.restore(); },
    decor: t => D[t],
    /** Portraits d'une bête, un par humeur, sur des toiles ordinaires, pour les menus. À faire avant preparer(). */
    portraits(cle, corps, id, humeurs) {
      const l = portraits[cle] ??= {}, manque = humeurs.filter(h => !l[h]); if (!manque.length) return l;
      const T = 200, m = peindre(corps, 130, 1024), A = { ...AMBIANCES[id], monde: [130, 80], nuit: null, vignette: 0 }, avant = [LE, HE, P.ratio ?? 1], [hx, hy, hr] = m.dos[5], s = T / max(2.3, hr * 4.1);
      P.envoyer(BETES, m.toile); m.toile.width = 0; P.taille(T, T, 1);
      for (const humeur of manque) {
        const a = acteur(1); for (let i = 0; i < 40; i++) animer(a, m, { vx: 0, vy: 0, sens: 1, humeur, regard: { x: 1, y: 0.1 }, r: 1 }, 1 / 30); a.tCligne = 1;
        P.debut(); P.passe('monde'); dessiner(P, BETES, m, a, { x: T * 0.47 - hx * s, y: T * 0.56 + (m.sol - hy) * s, s, r: 1, pente: 0.3 }); P.fin({ x: 60, y: 40, s: 40, hz: T * 0.62, h: 4, d: 14 }, A, 3);
        const t = Object.assign(document.createElement('canvas'), { width: T, height: T }); t.getContext('2d').drawImage(toile, 0, 0); l[humeur] = t;
      }
      P.taille(...avant); return l;
    },
  };
}
