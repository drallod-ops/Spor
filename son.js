// Bruitages, voix et musique fabriqués en direct : aucun fichier audio.
import { NATURE } from './regions.js';

const { min, max, random, floor } = Math;
let ctx, bruits, zik, bruitBlanc, minuteur, prochaine = 0, pasZik = 0, motif = null;
export const reglages = { musique: true, bruits: true };
let niveau = 1, region = 'eau', tendu = false;
/** Où l'on se trouve et à quelle taille : la musique suit. */
export const ambiance = (n, r = 'eau') => { niveau = n; if (r !== region) { region = r; motif = null; } };
/** Pendant un combat, la musique s'emballe. */
export const tension = v => { tendu = v; };

// iOS n'autorise le son qu'après un toucher, et le coupe quand on quitte l'appli.
export function reveiller() {
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  if (!ctx) {
    ctx = new AC();
    bruits = ctx.createGain(); zik = ctx.createGain();
    const doux = ctx.createDynamicsCompressor(); doux.threshold.value = -14; doux.ratio.value = 6; doux.connect(ctx.destination); // plusieurs bruits à la fois ne saturent pas
    bruits.connect(doux);
    const echo = ctx.createDelay(1), retour = ctx.createGain();
    echo.delayTime.value = 0.36; retour.gain.value = 0.35;
    zik.connect(doux); zik.connect(echo); echo.connect(retour); retour.connect(echo); retour.connect(doux);
    bruitBlanc = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); const d = bruitBlanc.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = random() * 2 - 1;
    regler();
    minuteur ??= setInterval(composer, 200);
  }
  if (ctx.state !== 'running') ctx.resume().catch(() => {});
}
export const endormir = () => { if (ctx?.state === 'running') ctx.suspend().catch(() => {}); };
export function regler() { if (ctx) { bruits.gain.value = reglages.bruits ? 0.7 : 0; zik.gain.value = reglages.musique ? 0.2 : 0; } }

function note(sortie, f1, f2, duree, vol, type = 'sine', quand = ctx.currentTime) {
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f1, quand);
  o.frequency.exponentialRampToValueAtTime(max(20, f2), quand + duree);
  g.gain.setValueAtTime(0.0001, quand);
  g.gain.exponentialRampToValueAtTime(vol, quand + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, quand + duree);
  o.connect(g).connect(sortie); o.start(quand); o.stop(quand + duree + 0.02);
}
function souffle(duree, vol, f1, f2, retard = 0, sortie = bruits, quand = ctx.currentTime) {
  const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(), t = quand + retard;
  s.buffer = bruitBlanc; s.loop = true; f.type = 'bandpass'; f.Q.value = 1.2;
  g.gain.setValueAtTime(vol, t); g.gain.linearRampToValueAtTime(0, t + duree);
  f.frequency.setValueAtTime(f1, t); f.frequency.exponentialRampToValueAtTime(f2, t + duree);
  s.connect(f).connect(g).connect(sortie); s.start(t, random() * 0.5); s.stop(t + duree);
}
const suite = (notes, ecart, duree, vol, type) => notes.forEach((f, i) => note(bruits, f, f, duree, vol, type, ctx.currentTime + i * ecart));
const coupSourd = (f, vol, duree = 0.2) => { note(bruits, f, f * 0.3, duree, vol); souffle(0.07, vol * 0.8, 1800, 500); };

let gamme = 0, dernier = 0;
const SONS = {
  miam() { // la note monte quand on enchaîne
    gamme = ctx.currentTime - dernier < 1.2 ? min(gamme + 1, 11) : 0; dernier = ctx.currentTime;
    const f = 330 * 2 ** ([0, 2, 4, 7, 9][gamme % 5] / 12 + floor(gamme / 5)); note(bruits, f * 0.7, f * 1.25, 0.11, 0.35);
  },
  gobe() { note(bruits, 420, 110, 0.2, 0.6); note(bruits, 160, 620, 0.12, 0.35, 'sine', ctx.currentTime + 0.17); },
  bond() { souffle(0.28, 0.6, 500, 2200); note(bruits, 180, 520, 0.18, 0.3); },
  mal() { note(bruits, 300, 90, 0.25, 0.6, 'triangle'); souffle(0.12, 0.6, 900, 300); },
  touche() { note(bruits, 240, 130, 0.1, 0.4, 'triangle'); },
  bloque() { note(bruits, 1300, 900, 0.12, 0.25, 'triangle'); note(bruits, 520, 380, 0.16, 0.3, 'triangle'); },
  pop() { note(bruits, 200, 900, 0.1, 0.5); souffle(0.18, 0.5, 1600, 500); },
  zap() { for (let i = 0; i < 5; i++) note(bruits, 900 + random() * 1200, 200, 0.07, 0.16, 'sawtooth', ctx.currentTime + i * 0.045); },
  pouet() { note(bruits, 230, 120, 0.32, 0.28, 'sawtooth'); },
  alerte() { suite([520, 390], 0.12, 0.12, 0.35, 'triangle'); },
  soin() { suite([660, 880], 0.08, 0.16, 0.25); },
  trouve() { suite([523, 659, 784, 1047, 1319], 0.08, 0.3, 0.3, 'triangle'); },
  niveau() { suite([392, 523, 659, 784, 1047, 784, 1047, 1319], 0.1, 0.35, 0.35, 'triangle'); },
  mort() { suite([440, 370, 311, 220], 0.17, 0.35, 0.4, 'triangle'); },
  chant() { [[392, 523], [523, 659], [659, 880]].forEach(([a, b], i) => note(bruits, a, b, 0.34, 0.4, 'sine', ctx.currentTime + i * 0.26)); [[784, 988], [988, 784]].forEach(([a, b], i) => note(bruits, a, b, 0.3, 0.14, 'sine', ctx.currentTime + 1.15 + i * 0.24)); },
  danse() { suite([523, 659, 784, 659, 880, 784, 1047, 1319], 0.24, 0.32, 0.3, 'triangle'); },
  // Face-à-face
  duel() { coupSourd(150, 0.7, 0.35); souffle(0.5, 0.25, 300, 2400, 0.05); suite([196, 294], 0.13, 0.4, 0.3, 'triangle'); },
  coup() { coupSourd(210, 0.75); },
  grosCoup() { coupSourd(150, 0.95, 0.32); souffle(0.22, 0.6, 700, 160, 0.03); note(bruits, 900, 300, 0.12, 0.2, 'square'); },
  gronde() { souffle(2.6, 1, 150, 70); for (let i = 0; i < 13; i++) note(bruits, 66 + random() * 26, 32, 0.16, 0.5, 'sine', ctx.currentTime + 0.15 + i * 0.18); }, // des sabots, ou la montagne
  cor() { for (const t of [0, 0.4]) for (const f of [196, 294, 392]) note(bruits, f, f * 1.03, 0.34 + t, 0.17, 'sawtooth', ctx.currentTime + t); }, // l'alarme du village
  plouf() { souffle(0.32, 0.55, 1100, 260); note(bruits, 330, 90, 0.2, 0.35); },
  rocher() { coupSourd(105, 0.8, 0.34); souffle(0.3, 0.7, 620, 180); },
  fouette() { souffle(0.16, 0.55, 900, 3200); },
  esquive() { souffle(0.2, 0.45, 2600, 900); note(bruits, 420, 700, 0.12, 0.2); },
  parfait() { suite([659, 988, 1319], 0.05, 0.22, 0.35, 'triangle'); },
  bien() { suite([523, 659], 0.06, 0.16, 0.3, 'triangle'); },
  fier() { suite([392, 523, 784], 0.07, 0.24, 0.32, 'square'); coupSourd(120, 0.4, 0.3); },
  coeur() { suite([784, 1175], 0.07, 0.18, 0.2); },
  ami() { suite([523, 659, 784, 1047, 1319, 1568], 0.075, 0.42, 0.3, 'triangle'); suite([262, 330, 392], 0.075, 0.6, 0.2); },
  soumis() { suite([523, 392, 330, 262], 0.09, 0.3, 0.32, 'square'); coupSourd(100, 0.7, 0.45); },
  aterre() { coupSourd(90, 1, 0.5); souffle(0.45, 0.5, 500, 120, 0.05); suite([392, 523, 659], 0.09, 0.3, 0.25, 'triangle'); },
  sonne() { for (let i = 0; i < 4; i++) note(bruits, 1500 - i * 160, 1320 - i * 160, 0.16, 0.16, 'sine', ctx.currentTime + i * 0.1); },
  chante() { suite([587, 740, 880], 0.07, 0.2, 0.26); },
  'geste-haut'() { note(bruits, 523, 784, 0.2, 0.36, 'triangle'); },
  'geste-bas'() { note(bruits, 392, 262, 0.22, 0.4, 'triangle'); },
  'geste-avant'() { note(bruits, 659, 660, 0.18, 0.34, 'triangle'); note(bruits, 330, 330, 0.18, 0.2, 'triangle'); },
  'geste-arriere'() { note(bruits, 440, 440, 0.18, 0.34, 'triangle'); note(bruits, 220, 220, 0.18, 0.24, 'triangle'); },
  'geste-tap'() { note(bruits, 1047, 1047, 0.2, 0.3); },
  tic() { note(bruits, 880, 700, 0.05, 0.22, 'triangle'); },
  argent() { suite([1319, 1760], 0.07, 0.22, 0.2, 'triangle'); },
  ruade() { souffle(0.25, 0.5, 400, 1400); note(bruits, 180, 330, 0.2, 0.35, 'sawtooth'); },
  rate() { suite([300, 220], 0.1, 0.18, 0.4, 'triangle'); },
  frappe() { note(bruits, 320, 80, 0.14, 0.6, 'triangle'); souffle(0.1, 0.5, 1400, 400); },
  cri() { note(bruits, 150, 420, 0.25, 0.4, 'sawtooth'); note(bruits, 420, 130, 0.5, 0.45, 'sawtooth', ctx.currentTime + 0.22); souffle(0.5, 0.35, 600, 1500, 0.1); },
  secoue() { for (let i = 0; i < 3; i++) souffle(0.12, 0.35, 2600, 1200, i * 0.09); },
  dodo() { suite([523, 440, 392, 330], 0.4, 0.6, 0.25); },
  releve() { suite([330, 247, 392, 523], 0.09, 0.2, 0.4, 'triangle'); },
  clic() { note(bruits, 500, 760, 0.07, 0.3); },
  pose() { note(bruits, 260, 640, 0.1, 0.4); },
  ote() { note(bruits, 640, 240, 0.12, 0.35); },
};
export function jouer(nom) { if (ctx?.state === 'running' && reglages.bruits) SONS[nom]?.(); }

// ───────────── Voix ─────────────
// Chaque espèce baragouine à sa hauteur ; l'air de la phrase dit l'intention. [demi-tons], durée d'une syllabe, volume
const AIRS = {
  question: [[0, 2, 7], 0.12, 0.8], content: [[0, 4, 7, 12], 0.09, 0.8], rire: [[7, 4, 7, 4, 5, 2], 0.085, 0.8], peur: [[12, 10, 13, 9], 0.07, 0.8], attaque: [[-3, -8], 0.17, 1.2], rumeur: [[0, 5, 2, 7, 4, 0], 0.085, 0.7],
  menace: [[-5, -7, -4], 0.17, 1.1], appel: [[0, 5], 0.16, 0.9], ouverture: [[3, 0], 0.1, 0.5], danse: [[0, 4, 7], 0.12, 0.7], regard: [[2], 0.3, 0.35], defi: [[-2, -2, 3], 0.12, 1.1], offre: [[0, 3, 5, 3, 7], 0.1, 0.8],
};
const VOYELLES = [[800, 1250], [520, 1850], [330, 2350], [500, 900], [360, 760]]; // a é i o ou
export function voix(espece, air = 'question') {
  if (ctx?.state !== 'running' || !reglages.bruits) return;
  const r = NATURE[espece]?.r ?? 1, [tons, d, fort] = AIRS[air] ?? AIRS.question, base = 390 / r ** 1.15, t0 = ctx.currentTime + 0.02;
  tons.forEach((ton, i) => {
    const f = base * 2 ** ((ton + random() - 0.5) / 12), t = t0 + i * d, o = ctx.createOscillator(), g = ctx.createGain(), [a, b] = VOYELLES[random() * 5 | 0], k = 1.25 / r ** 0.3;
    o.type = 'sawtooth'; o.frequency.setValueAtTime(f * 0.94, t); o.frequency.linearRampToValueAtTime(f * 1.04, t + d * 0.4); o.frequency.linearRampToValueAtTime(f * (i === tons.length - 1 && ton > 5 ? 1.12 : 0.96), t + d * 0.95);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.62 * fort, t + 0.018); g.gain.linearRampToValueAtTime(0.0001, t + d * 0.96);
    for (const [F, q, v] of [[a, 5, 1], [b, 8, 0.7]]) { const p = ctx.createBiquadFilter(), w = ctx.createGain(); p.type = 'bandpass'; p.frequency.value = F * k; p.Q.value = q; w.gain.value = v; o.connect(p).connect(w).connect(g); }
    g.connect(bruits); o.start(t); o.stop(t + d);
  });
}

// ───────────── Musique ─────────────
// Un petit thème est tiré au sort, répété, varié, puis changé : on le reconnaît sans s'en lasser.
const LIEUX = {
  eau: { base: 130.8, accords: [0, 9, 5, 7], gamme: [12, 14, 16, 19, 21, 24, 26, 28], pas: 0.29, son: 'triangle', dense: 0.5 },
  prairie: { base: 146.8, accords: [0, 5, 9, 7], gamme: [12, 14, 16, 19, 21, 24, 26, 28], pas: 0.235, son: 'triangle', dense: 0.56, pluck: true },
  bois: { base: 110, accords: [0, 8, 3, 10], gamme: [12, 15, 17, 19, 22, 24, 27, 29], pas: 0.34, son: 'sine', dense: 0.42 },
  crocs: { base: 98, accords: [0, 0, 3, 5], gamme: [12, 15, 17, 18, 19, 22, 24, 27], pas: 0.22, son: 'triangle', dense: 0.46, tambours: true },
  marais: { base: 116.5, accords: [0, 2, 9, 7], gamme: [12, 14, 16, 18, 19, 23, 24, 26], pas: 0.25, son: 'triangle', dense: 0.5, balance: 0.33, pluck: true },
};
const tambour = (q, f, v) => note(zik, f, f * 0.42, 0.24, v, 'sine', q), chic = (q, v) => souffle(0.05, v, 6500, 5000, 0, zik, q);
function theme(l) { let i = 3; return Array.from({ length: 16 }, (_, k) => { if (random() > (k % 4 === 0 ? 0.85 : k % 2 ? l.dense * 0.6 : l.dense)) return null; i = max(0, min(7, i + floor(random() * 5) - 2)); return i; }); }
function composer() {
  if (ctx.state !== 'running' || !reglages.musique) { prochaine = 0; return; }
  if (prochaine < ctx.currentTime) prochaine = ctx.currentTime + 0.1;
  const l = LIEUX[region] ?? LIEUX.eau;
  while (prochaine < ctx.currentTime + 0.5) {
    if (!motif || pasZik % 128 === 0) motif = theme(l);
    const p = pasZik % 16, base = l.base * 2 ** ([0, 2, 3, 5, 7][niveau - 1] / 12), accord = l.accords[floor(pasZik / 16) % 4], f = d => base * 2 ** (d / 12), q = prochaine + (p % 2 && l.balance ? l.pas * l.balance * 0.5 : 0);
    if (p === 0) for (const d of [0, 7, 12]) note(zik, f(accord + d), f(accord + d), l.pas * 15.5, tendu ? 0.13 : 0.2, 'sine', q);
    if (tendu) { note(zik, f(accord - 12), f(accord - 12), 0.17, p % 4 ? 0.32 : 0.6, 'triangle', q); if (p % 4 === 0) tambour(q, 150, 1); if (p % 4 === 2) chic(q, 0.8); if (p % 8 === 6) tambour(q, 230, 0.6); }
    else { if (p % 8 === 0) note(zik, f(accord - 12), f(accord - 12), l.pas * 5, 0.5, 'triangle', q); if (l.tambours) { if (p === 0 || p === 6 || p === 10) tambour(q, 130, 0.8); if (p % 4 === 2) chic(q, 0.35); } if (l.pluck && p % 4 === 2) for (const d of [7, 12]) note(zik, f(accord + d), f(accord + d), 0.2, 0.2, 'triangle', q); }
    let i = motif[p]; if (floor(pasZik / 16) % 4 === 3 && i !== null && random() < 0.4) i = max(0, min(7, i + (random() < 0.5 ? 1 : -1))); // la dernière reprise varie un peu
    if (i !== null && (!tendu || p % 2 === 0)) { const d = l.gamme[i]; note(zik, f(d), f(d), l.son === 'sine' ? 1.1 : 0.55, 0.36, l.son, q); if (niveau > 3 && p % 4 === 0) note(zik, f(d + 12), f(d + 12), 0.4, 0.09, 'sine', q); }
    pasZik++; prochaine += l.pas * (tendu ? 0.8 : 1);
  }
}
